/* CIC TV — Continuar viendo (películas y series) y ventana flotante */
(function () {
  var ULTIMO = 'cicUltimo', AVANCE = 'cicAvance';
  function leer(k, def) { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function borrar(k) {
    // Se anota cuándo se dejó, para que la nube no lo reabra
    if (k === ULTIMO && leer(ULTIMO, null)) guardar('cicUltimoF', Date.now());
    try { localStorage.removeItem(k); } catch (e) {}
  }

  var v = document.getElementById('vp');
  if (!v) return;
  var porReanudar = leer(ULTIMO, null);
  var inicial = porReanudar ? porReanudar.clave : '';
  var automatico = !!porReanudar, tocado = false, jugados = 0;
  var ubicado = '', ultimoGuardado = 0;

  function actual() {
    if (!document.body.classList.contains('cat-playing')) return null;
    return window.CICCatalogo && window.CICCatalogo.actual ? window.CICCatalogo.actual() : null;
  }

  // Lo visto antes de esta versión también cuenta
  (function () {
    var avance = leer(AVANCE, {}), caps = leer('cicCaps', {}), cambio = false;
    Object.keys(avance).sort(function (x, y) { return avance[x].f - avance[y].f; }).forEach(function (clave) {
      var m = clave.match(/^(.*)#(\d+)$/);
      var k = m ? 'series:' + m[1] : 'movies:' + clave;
      if (caps[k] && caps[k].f >= avance[clave].f) return;
      caps[k] = { e: m ? +m[2] : 0, f: avance[clave].f };
      cambio = true;
    });
    if (cambio) guardar('cicCaps', caps);
    var u = leer(ULTIMO, null);
    if (u && !leer('cicUltimoF', 0) && avance[u.clave]) guardar('cicUltimoF', avance[u.clave].f);
  })();

  // ── Guardar por dónde va ─────────────────────────────
  function anotar() {
    var a = actual();
    // Solo después de haber saltado al minuto guardado, para no pisarlo con 0
    if (!a || ubicado !== a.clave) return;
    var t = v.currentTime, d = v.duration;
    guardarUltimo(a);
    anotarCap(a);
    if (!isFinite(d) || !d || t < 5) return; // señales 24/7: no tienen minuto
    var lista = leer(AVANCE, {});
    if (t > d - 60) { delete lista[a.clave]; terminado(a); }
    else lista[a.clave] = { t: Math.floor(t), f: fecha(a, lista[a.clave]) };
    var claves = Object.keys(lista);
    if (claves.length > 200) {
      claves.sort(function (x, y) { return lista[x].f - lista[y].f; });
      delete lista[claves[0]];
    }
    guardar(AVANCE, lista);
  }

  function ubicar() {
    var a = actual();
    if (!a) {
      // Se está viendo TV en vivo: eso pasa a ser lo último
      if (!porReanudar && !document.body.classList.contains('cat-mode-active')) borrar(ULTIMO);
      return;
    }
    if (ubicado === a.clave) return;
    var p = leer(AVANCE, {})[a.clave];
    var d = v.duration;
    if (p && isFinite(d) && p.t < d - 60) {
      try { v.currentTime = p.t; } catch (e) {}
      var m = Math.floor(p.t / 60), s = p.t % 60;
      if (window.showToast) window.showToast('⏩ Continuando desde ' + m + ':' + (s < 10 ? '0' : '') + s);
    }
    ubicado = a.clave;
    guardarUltimo(a);
    anotarCap(a);
    if (window.CICCatalogo.continuar) window.CICCatalogo.continuar();
  }

  // ── Por dónde va cada serie o película ───────────────
  // Lo que se reabre solo no cuenta como "nuevo": así no tapa lo visto en otro equipo
  function fecha(a, antes) {
    return automatico && a.clave === inicial && antes && antes.f ? antes.f : Date.now();
  }
  function guardarUltimo(a) {
    guardar(ULTIMO, a);
    if (!(automatico && a.clave === inicial)) guardar('cicUltimoF', Date.now());
  }
  function anotarCap(a) {
    var l = leer('cicCaps', {}), k = a.modo + ':' + a.id;
    l[k] = { e: a.ep, f: fecha(a, l[k]) };
    guardar('cicCaps', l);
  }
  function terminado(a) {
    if (a.modo === 'series' && quedanMas()) return;
    var l = leer('cicCaps', {});
    l[a.modo + ':' + a.id] = { e: a.ep, f: Date.now(), fin: true };
    guardar('cicCaps', l);
  }

  // ── Gustos del usuario (para las recomendaciones) ────
  function anotarGusto() {
    var a = actual();
    if (a) {
      var l = leer('cicGustos', []);
      if (l[0] && l[0].id === a.id && l[0].modo === a.modo) return;
      l = l.filter(function (x) { return !(x.id === a.id && x.modo === a.modo); });
      l.unshift({ modo: a.modo, id: a.id });
      guardar('cicGustos', l.slice(0, 30));
      window.CICCatalogo.recomendar();
      if (window.actualizarRecCatalogo) window.actualizarRecCatalogo();
    } else if (typeof curCh !== 'undefined' && curCh && curCh.type === 'tv' && !document.body.classList.contains('cat-mode-active')) {
      var t = leer('cicGustosTV', []);
      if (t[0] && t[0].id === curCh.id) return;
      t.unshift({ id: curCh.id, cat: curCh.cat, co: curCh.co });
      guardar('cicGustosTV', t.slice(0, 20));
      if (window.buildItems && window.renderBar) { window.buildItems(); window.renderBar(); }
    }
  }

  // ── Botones de retroceder y adelantar 15 segundos ────
  var vr = document.getElementById('vr');
  var botones = [], ocultar = null;
  function hayMinutos() {
    return document.body.classList.contains('cat-playing') && isFinite(v.duration) && v.duration > 30;
  }
  function mostrar() {
    if (!hayMinutos()) return esconder();
    botones.forEach(function (b) { b.style.display = 'block'; });
    clearTimeout(ocultar);
    ocultar = setTimeout(function () { if (!v.paused) esconder(); }, 3500);
  }
  function esconder() { botones.forEach(function (b) { b.style.display = 'none'; }); }
  function saltar(seg) {
    if (!hayMinutos()) return;
    v.currentTime = Math.max(0, Math.min(v.duration - 1, v.currentTime + seg));
    ajustarIntro(v.currentTime);
    mostrar();
  }
  if (vr) {
    [[-15, 'left', '⟲ 15'], [15, 'right', '15 ⟳']].forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'salto' + (d[0] < 0 ? 'Atras' : 'Adelante');
      b.textContent = d[2];
      b.title = (d[0] < 0 ? 'Retroceder' : 'Adelantar') + ' 15 segundos';
      b.style.cssText = 'display:none;position:absolute;top:50%;margin-top:-28px;' + d[1] + ':18%;width:56px;height:56px;border-radius:50%;' +
        'border:2px solid rgba(255,255,255,.8);background:rgba(0,0,0,.55);color:#fff;font-size:13px;font-weight:700;cursor:pointer;z-index:6;padding:0';
      b.onclick = function (e) { e.stopPropagation(); saltar(d[0]); };
      vr.appendChild(b);
      botones.push(b);
    });
    vr.addEventListener('mousemove', mostrar);
    vr.addEventListener('touchstart', mostrar);
    v.addEventListener('pause', mostrar);
    v.addEventListener('playing', mostrar);
    v.addEventListener('emptied', esconder);
  }
  // Teclado o control remoto en pantalla completa
  document.addEventListener('keydown', function (e) {
    if (!document.body.classList.contains('is-fullscreen') || !hayMinutos()) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      saltar(e.key === 'ArrowLeft' ? -15 : 15);
    }
  }, true);

  // ── Series: "Omitir intro" y "Siguiente episodio" ────
  var INTRO = 'cicIntro';
  var SALTO_INTRO = 85;  // segundos, mientras no se sepa dónde termina la intro de la serie
  var VENTANA = 180;     // el botón aparece en los primeros 3 minutos
  var CREDITOS = 90;     // "Siguiente" aparece cuando faltan estos segundos
  var omitida = '', ajuste = null;

  function episodio() {
    var a = actual();
    if (!a || a.modo !== 'series' || !hayMinutos() || v.duration < 300) return null;
    // Una "serie" de un solo capítulo es una película: sin estos botones
    var caps = document.getElementById('cpb-eps');
    if (!caps || !/\d+\/\d+/.test(caps.textContent)) return null;
    return a;
  }
  function quedanMas() {
    var el = document.getElementById('cpb-eps');
    var m = el && el.textContent.match(/(\d+)\/(\d+)/);
    return !!m && +m[1] < +m[2];
  }
  // Si justo después de omitir se corrige con ±15 s, se recuerda ese punto
  function ajustarIntro(t) {
    if (!ajuste || Date.now() > ajuste.hasta) return;
    var l = leer(INTRO, {});
    l[ajuste.id] = Math.round(t);
    guardar(INTRO, l);
    ajuste.hasta = Date.now() + 15000;
  }
  function botonSerie(id, texto, alPulsar) {
    var b = document.createElement('button');
    b.type = 'button';
    b.id = id;
    b.textContent = texto;
    b.style.cssText = 'display:none;position:absolute;right:16px;bottom:64px;z-index:6;padding:9px 16px;border-radius:6px;' +
      'border:1px solid rgba(255,255,255,.85);background:rgba(10,10,16,.85);color:#fff;font-size:13px;font-weight:700;cursor:pointer';
    b.onclick = function (e) { e.stopPropagation(); alPulsar(); };
    if (vr) vr.appendChild(b);
    return b;
  }
  var bIntro = botonSerie('omitirIntro', 'Omitir intro ⏭', function () {
    var a = episodio();
    if (!a) return;
    var t = v.currentTime, fin = leer(INTRO, {})[a.id];
    var destino = Math.min(v.duration - 1, fin && fin > t + 3 ? fin : t + SALTO_INTRO);
    omitida = a.clave;
    ajuste = { id: a.id, hasta: Date.now() + 15000 };
    v.currentTime = destino;
    ajustarIntro(destino);
    revisarBotones();
    mostrar();
  });
  var bSiguiente = botonSerie('siguienteCap', 'Siguiente episodio ▶', function () {
    var a = episodio();
    if (!a) return;
    var lista = leer(AVANCE, {});
    delete lista[a.clave]; // ese capítulo ya se vio
    guardar(AVANCE, lista);
    ubicado = '';
    bSiguiente.style.display = 'none';
    window.CICCatalogo.siguienteEpisodio();
  });
  function revisarBotones() {
    var a = episodio(), intro = false, sig = false;
    if (a && !v.ended) {
      var t = v.currentTime, fin = leer(INTRO, {})[a.id];
      intro = omitida !== a.clave && t >= 1 && t < (fin ? fin - 3 : VENTANA);
      sig = v.duration - t <= CREDITOS && quedanMas();
    }
    bIntro.style.display = intro ? 'block' : 'none';
    bSiguiente.style.display = sig ? 'block' : 'none';
  }
  v.addEventListener('timeupdate', revisarBotones);
  v.addEventListener('seeked', revisarBotones);
  v.addEventListener('ended', revisarBotones);
  v.addEventListener('emptied', function () {
    omitida = '';
    ajuste = null;
    bIntro.style.display = 'none';
    bSiguiente.style.display = 'none';
  });

  // ── Al terminar: "Te puede interesar" ────────────────
  var fin = null;
  function quitarFin() {
    if (fin) { fin.parentNode.removeChild(fin); fin = null; }
  }
  function elemento(tag, estilo, texto) {
    var el = document.createElement(tag);
    el.style.cssText = estilo;
    if (texto) el.textContent = texto;
    return el;
  }
  function mostrarFin(lista) {
    if (!v.ended || !vr) return;
    quitarFin();
    esconder();
    var alto = Math.max(50, Math.min(200, Math.round(vr.clientHeight * 0.48)));
    var ancho = Math.round(alto * 0.7);
    fin = elemento('div', 'position:absolute;left:0;top:0;right:0;bottom:0;z-index:7;background:rgba(8,8,14,.94);color:#fff;overflow:auto;text-align:center;padding:8px;box-sizing:border-box');
    fin.id = 'cic-fin';
    fin.appendChild(elemento('div', 'font-size:15px;font-weight:700;margin:2px 0 8px', '✨ Te puede interesar'));
    var fila = elemento('div', 'display:flex;overflow-x:auto;-webkit-overflow-scrolling:touch');
    lista.forEach(function (x, i) {
      var b = elemento('button', 'flex:0 0 ' + ancho + 'px;width:' + ancho + 'px;min-width:0;overflow:hidden;padding:0;border:0;background:none;color:#fff;cursor:pointer;' +
        'margin:0 ' + (i === lista.length - 1 ? 'auto' : '5px') + ' 0 ' + (i === 0 ? 'auto' : '5px'));
      b.type = 'button';
      b.title = x.titulo;
      var img = elemento('img', 'width:' + ancho + 'px;height:' + alto + 'px;object-fit:cover;border-radius:8px;background:#1b1b2a;display:block');
      img.referrerPolicy = 'no-referrer';
      img.alt = '';
      img.src = x.imagen;
      b.appendChild(img);
      b.appendChild(elemento('span', 'display:block;font-size:10.5px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', x.titulo));
      b.onclick = function () { quitarFin(); window.CICCatalogo.abrir(x.modo, x.id); };
      fila.appendChild(b);
    });
    fin.appendChild(fila);
    var boton = 'margin:8px 4px 0;padding:6px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;font-size:12px;cursor:pointer';
    var otra = elemento('button', boton, '↺ Ver otra vez');
    otra.onclick = function () { quitarFin(); v.currentTime = 0; v.play(); };
    var cerrar = elemento('button', boton, '✕ Cerrar');
    cerrar.onclick = quitarFin;
    fin.appendChild(otra);
    fin.appendChild(cerrar);
    vr.appendChild(fin);
  }
  v.addEventListener('ended', function () {
    var a = actual();
    if (v.ended && a) terminado(a);
    // Si quedaba otro capítulo, la app ya lo está cargando y v.ended es falso
    if (!v.ended || !actual()) return;
    borrar(ULTIMO);
    window.CICCatalogo.recomendados(8, mostrarFin);
  });
  v.addEventListener('emptied', quitarFin);
  v.addEventListener('playing', quitarFin);

  v.addEventListener('playing', ubicar);
  // Al retomar: salta al minuto guardado apenas se conoce la duración, sin cargar antes el comienzo
  v.addEventListener('loadedmetadata', function () { if (actual()) ubicar(); });
  v.addEventListener('playing', anotarGusto);
  v.addEventListener('emptied', function () { ubicado = ''; });
  v.addEventListener('timeupdate', function () {
    if (Date.now() - ultimoGuardado < 5000) return;
    ultimoGuardado = Date.now();
    anotar();
  });
  v.addEventListener('pause', anotar);
  window.addEventListener('pagehide', anotar);
  document.addEventListener('visibilitychange', function () { if (document.hidden) anotar(); });
  var radio = document.getElementById('ap');
  if (radio) radio.addEventListener('playing', function () { if (!porReanudar) borrar(ULTIMO); });

  // ── Una sola lista de favoritos ──────────────────────
  // La estrella del reproductor, la de las carátulas y la lista general son lo mismo
  var DEL_CATALOGO = /^(mov|ser)-/;
  function serieDe(id) { return id.replace(/-ep\d+$/, ''); }
  function hayGeneral() { return typeof favs !== 'undefined' && typeof saveFavMeta === 'function'; }
  var firmaFavs = '';

  function unirFavoritos() {
    if (!hayGeneral() || !window.CICCatalogo || !window.CICCatalogo.datos) return;
    var cat = leer('cicCatalogoFavs', {}), puente = leer('cicPuente', {});
    var cambioCat = false, cambioGen = false, falta = false;
    function sacar(id) {
      var i = favs.indexOf(id);
      if (i === -1) return;
      favs.splice(i, 1);
      removeFavMeta(id);
      if (typeof subirFavorito === 'function') subirFavorito({ id: id }, false);
      cambioGen = true;
    }
    // Estrellas antiguas puestas sobre un capítulo: pasan a ser de la serie
    favs.slice().forEach(function (id) {
      if (!DEL_CATALOGO.test(id) || serieDe(id) === id) return;
      if (!puente[serieDe(id)] && !cat[serieDe(id)]) { cat[serieDe(id)] = true; cambioCat = true; }
      sacar(id);
    });
    var todos = {};
    favs.forEach(function (id) { if (DEL_CATALOGO.test(id)) todos[id] = true; });
    Object.keys(cat).forEach(function (id) { if (DEL_CATALOGO.test(id)) todos[id] = true; });
    var nuevo = {};
    Object.keys(todos).forEach(function (id) {
      var enGen = favs.indexOf(id) !== -1, enCat = !!cat[id];
      // Si ya estaba en las dos y ahora falta en una, es que el usuario lo quitó
      if (enGen && !enCat) {
        if (puente[id]) return sacar(id);
        cat[id] = true; cambioCat = true;
      } else if (!enGen && enCat && puente[id]) {
        delete cat[id]; cambioCat = true;
        return;
      }
      var meta = typeof favsMeta !== 'undefined' && favsMeta[id];
      if (enGen && meta && (meta.type === 'movie' || meta.type === 'series')) { nuevo[id] = 1; return; }
      var datos = window.CICCatalogo.datos(id);
      if (!datos) { falta = true; if (enGen) nuevo[id] = 1; return; }
      saveFavMeta(datos);
      if (!enGen) {
        favs.push(id);
        if (typeof subirFavorito === 'function') subirFavorito(datos, true);
      }
      cambioGen = true;
      nuevo[id] = 1;
    });
    guardar('cicPuente', nuevo);
    if (cambioCat) {
      guardar('cicCatalogoFavs', cat);
      window.CICCatalogo.recargarFavoritos();
      if (window._cicSincronizar) window._cicSincronizar();
    }
    if (cambioGen) {
      localStorage.setItem('cicFavs3', JSON.stringify(favs));
      if (typeof updateAll === 'function') updateAll();
      if (typeof isFavMode !== 'undefined' && isFavMode && !document.body.classList.contains('cat-mode-active')) showFavs();
      if (window.buildItems && window.renderBar) { window.buildItems(); window.renderBar(); }
    }
    firmaFavs = falta ? '' : firma();
  }
  function firma() {
    return (localStorage.getItem('cicFavs3') || '') + (localStorage.getItem('cicCatalogoFavs') || '');
  }
  setInterval(function () { if (firma() !== firmaFavs) unirFavoritos(); }, 1000);

  // Estrella del reproductor mientras se ve una película o serie
  var estrellaTV = window.togglePlayerFav, pintarTV = window.updatePlayerFavBtn;
  function pintarEstrella() {
    var a = actual(), btn = document.getElementById('playerFavBtn');
    if (!a || !btn) { if (pintarTV) pintarTV(); return; }
    var si = !!leer('cicCatalogoFavs', {})[a.id];
    btn.textContent = si ? '⭐' : '☆';
    btn.title = si ? 'Quitar de favoritos' : 'Agregar a favoritos';
    btn.classList.toggle('fav-on', si);
  }
  window.updatePlayerFavBtn = pintarEstrella;
  window.togglePlayerFav = function () {
    var a = actual();
    if (!a) { if (estrellaTV) estrellaTV(); return; }
    var cat = leer('cicCatalogoFavs', {});
    if (cat[a.id]) delete cat[a.id]; else cat[a.id] = true;
    guardar('cicCatalogoFavs', cat);
    window.CICCatalogo.recargarFavoritos();
    if (window.showToast) window.showToast(cat[a.id] ? '⭐ Guardado en favoritos' : 'Eliminado de favoritos');
    pintarEstrella();
    unirFavoritos();
    if (window._cicSincronizar) window._cicSincronizar();
  };
  v.addEventListener('playing', pintarEstrella);

  // Tocar una película o serie en las listas de TV la abre en su sección, donde quedó
  function abrirFavorito(id) {
    var base = serieDe(id), modo = base.indexOf('ser-') === 0 ? 'series' : 'movies';
    var c = leer('cicCaps', {})[modo + ':' + base];
    var ep = c && !c.fin ? c.e : 0;
    porReanudar = { modo: modo, id: base, ep: ep, clave: modo === 'series' ? base + '#' + ep : base };
    ubicado = '';
    automatico = false;
    reabrir();
  }
  ['playFromSide', 'playFromGrid'].forEach(function (nombre) {
    var original = window[nombre];
    if (!original) return;
    window[nombre] = function (id) {
      if (DEL_CATALOGO.test(id)) return abrirFavorito(id);
      return original.apply(this, arguments);
    };
  });

  // ── Favoritos separados por sección ──────────────────
  function esRadio(id) {
    var m = typeof favsMeta !== 'undefined' && favsMeta[id];
    return /^(rv|rd)/.test(id) || !!(m && m.type === 'radio');
  }
  function contarFavs() {
    var el = document.getElementById('cn-fav');
    if (!el || !hayGeneral()) return;
    var n;
    if (document.body.classList.contains('cat-mode-active')) {
      var chip = document.querySelector('[data-lang="favs"]');
      var m = chip && chip.textContent.match(/\((\d+)\)/);
      if (!m) return;
      n = m[1];
    } else {
      var radio = typeof curMode !== 'undefined' && curMode === 'radio';
      n = favs.filter(function (id) { return !DEL_CATALOGO.test(id) && esRadio(id) === radio; }).length;
    }
    if (el.textContent !== String(n)) el.textContent = n;
  }
  setInterval(contarFavs, 700);
  var verTodos = window.showFavs;
  if (verTodos) window.showFavs = function () {
    // En Cine o Series, la estrella filtra esa misma sección
    if (document.body.classList.contains('cat-mode-active')) { window.CICCatalogo.verFavoritos(); return; }
    verTodos.apply(this, arguments);
    var radio = curMode === 'radio';
    var lista = (window._favItemsCache || []).filter(function (c) {
      return !DEL_CATALOGO.test(c.id) && (c.type === 'radio' || esRadio(c.id)) === radio;
    });
    window._favItemsCache = lista;
    filtered = lista;
    var titulo = document.getElementById('stitle'), cuenta = document.getElementById('scnt');
    if (titulo) titulo.textContent = radio ? '⭐ Radios favoritas' : '⭐ Canales favoritos';
    if (cuenta) cuenta.textContent = lista.length + (lista.length === 1 ? ' guardado' : ' guardados');
    renderGrid();
    renderSideFromList(lista);
    contarFavs();
  };

  // ── Reabrir lo último al iniciar ─────────────────────
  window._cicContinuar = {
    pendiente: function () { return !!porReanudar; },
    cerrado: function () { porReanudar = null; borrar(ULTIMO); }
  };

  // ── El avance viaja con la cuenta a todos los equipos ──
  var sincronizando = false, conocido = '';
  function haySesion() {
    return typeof sbUser !== 'undefined' && sbUser && typeof sbSession !== 'undefined' && sbSession && sbSession.access_token;
  }
  // Favoritos de series y películas: se anota cuándo se marcó o quitó cada uno
  function anotarFavs() {
    var favs = leer('cicCatalogoFavs', {}), log = leer('cicFavLog', {});
    Object.keys(favs).forEach(function (id) { if (!log[id] || !log[id][0]) log[id] = [1, Date.now()]; });
    Object.keys(log).forEach(function (id) { if (log[id][0] && !favs[id]) log[id] = [0, Date.now()]; });
    guardar('cicFavLog', log);
    return log;
  }
  function fusionarFavs(nube) {
    var log = anotarFavs(), favs = leer('cicCatalogoFavs', {}), cambio = false;
    Object.keys(nube).forEach(function (id) {
      var n = nube[id];
      if (log[id] && log[id][1] >= n[1]) return;
      log[id] = n;
      if (!!favs[id] === !!n[0]) return;
      cambio = true;
      if (n[0]) favs[id] = true; else delete favs[id];
    });
    guardar('cicFavLog', log);
    if (!cambio) return;
    guardar('cicCatalogoFavs', favs);
    if (window.CICCatalogo && window.CICCatalogo.recargarFavoritos) window.CICCatalogo.recargarFavoritos();
  }
  function paqueteFavs() {
    var log = anotarFavs(), r = {};
    Object.keys(log).sort(function (x, y) { return log[y][1] - log[x][1]; }).slice(0, 80)
      .forEach(function (id) { r[id] = log[id]; });
    return r;
  }
  function paquete() {
    var caps = leer('cicCaps', {}), avance = leer(AVANCE, {}), r = {};
    // Solo lo más reciente: estos datos viajan dentro de la sesión
    Object.keys(caps).sort(function (x, y) { return caps[y].f - caps[x].f; }).slice(0, 15).forEach(function (k) {
      var c = caps[k], id = k.slice(k.indexOf(':') + 1);
      var p = avance[k.indexOf('series:') === 0 ? id + '#' + c.e : id];
      r[k] = { e: c.e, f: c.f };
      if (c.fin) r[k].fin = true;
      else if (p) r[k].t = p.t;
    });
    return { c: r, u: leer(ULTIMO, null), uf: leer('cicUltimoF', 0), f: paqueteFavs() };
  }
  function fusionar(nube) {
    var caps = leer('cicCaps', {}), avance = leer(AVANCE, {});
    Object.keys(nube.c || {}).forEach(function (k) {
      var n = nube.c[k];
      if (caps[k] && caps[k].f >= n.f) return;
      caps[k] = { e: n.e, f: n.f };
      if (n.fin) caps[k].fin = true;
      var id = k.slice(k.indexOf(':') + 1), clave = k.indexOf('series:') === 0 ? id + '#' + n.e : id;
      if (n.t) avance[clave] = { t: n.t, f: n.f };
      else delete avance[clave];
    });
    guardar('cicCaps', caps);
    guardar(AVANCE, avance);
    if ((nube.uf || 0) <= leer('cicUltimoF', 0)) return;
    guardar('cicUltimoF', nube.uf);
    if (nube.u) guardar(ULTIMO, nube.u);
    else try { localStorage.removeItem(ULTIMO); } catch (e) {}
    // Recién abierta la app y sin tocar nada: se abre lo último visto en el otro equipo
    if (nube.u && !tocado && Date.now() - abiertoEn < 30000) abrirDeNube(nube.u);
  }
  function abrirDeNube(u) {
    var a = actual();
    if (a && a.clave === u.clave) {
      var p = leer(AVANCE, {})[u.clave];
      if (p && Math.abs(v.currentTime - p.t) > 30) { try { v.currentTime = p.t; } catch (e) {} }
      return;
    }
    ubicado = '';
    inicial = u.clave;
    automatico = true;
    porReanudar = u;
    reabrir();
  }
  function sincronizar() {
    if (sincronizando || !haySesion() || !window.fetch) return;
    sincronizando = true;
    var usuario = sbUser.id;
    var cabeceras = { 'Content-Type': 'application/json', apikey: SB.key, Authorization: 'Bearer ' + sbSession.access_token };
    function fin() { sincronizando = false; }
    fetch(SB.url + '/auth/v1/user', { headers: cabeceras }).then(function (res) {
      if (res.status === 401 || res.status === 403) { if (window.refrescarToken) window.refrescarToken(); return null; }
      return res.ok ? res.json() : null;
    }).then(function (user) {
      if (!user || !user.id) return null;
      var antes = leer('cicNubeUsuario', '');
      if (antes && antes !== usuario) { // otra cuenta en este equipo: no mezclar
        ['cicCaps', AVANCE, ULTIMO, 'cicUltimoF', 'cicCatalogoFavs', 'cicFavLog', 'cicPuente'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      }
      guardar('cicNubeUsuario', usuario);
      var nube = (user.user_metadata && user.user_metadata.cic) || {};
      fusionarFavs(nube.f || {});
      fusionar(nube);
      if (antes && antes !== usuario && window.CICCatalogo.recargarFavoritos) window.CICCatalogo.recargarFavoritos();
      if (window.CICCatalogo && window.CICCatalogo.continuar) window.CICCatalogo.continuar();
      var mio = paquete(), texto = JSON.stringify(mio);
      conocido = usuario;
      if (texto === JSON.stringify({ c: nube.c || {}, u: nube.u || null, uf: nube.uf || 0, f: nube.f || {} })) return null;
      return fetch(SB.url + '/auth/v1/user', { method: 'PUT', headers: cabeceras, keepalive: true, body: JSON.stringify({ data: { cic: mio } }) });
    }).then(fin, fin);
  }
  var abiertoEn = Date.now();
  window._cicSincronizar = sincronizar;
  // Al tocar una estrella de serie o película, se sube enseguida
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-cfav], #cat-fav-detail-btn')) setTimeout(sincronizar, 500);
  }, true);
  var buscaSesion = setInterval(function () {
    if (haySesion() && conocido !== sbUser.id) sincronizar();
  }, 1500);
  setInterval(function () { if (!v.paused && actual()) sincronizar(); }, 60000);
  v.addEventListener('pause', function () { setTimeout(sincronizar, 300); });
  document.addEventListener('visibilitychange', sincronizar);
  ['mousedown', 'touchstart', 'keydown'].forEach(function (n) {
    document.addEventListener(n, function () { tocado = true; automatico = false; }, true);
  });
  v.addEventListener('timeupdate', function () { if (automatico && ++jugados > 480) automatico = false; });
  function cancelar() { porReanudar = null; }
  var reloj = null;
  function reabrir() {
    clearInterval(reloj);
    // Si el usuario toca algo antes, manda lo que él elija
    document.addEventListener('mousedown', cancelar, true);
    document.addEventListener('touchstart', cancelar, true);
    var intentos = 0, abierto = false;
    reloj = setInterval(function () {
      var cat = window.CICCatalogo;
      if (porReanudar && cat && cat.reanudar && window.setMode) {
        if (!abierto) { window.setMode(porReanudar.modo); abierto = true; }
        if (cat.reanudar(porReanudar)) porReanudar = null;
      }
      if (!porReanudar || ++intentos > 60) {
        porReanudar = null;
        clearInterval(reloj);
        document.removeEventListener('mousedown', cancelar, true);
        document.removeEventListener('touchstart', cancelar, true);
      }
    }, 500);
  }
  if (porReanudar) reabrir();

  // ── Señal intermitente (películas y series) ──────────
  v.preload = 'auto'; // descarga por adelantado todo lo que el navegador permita
  var RESERVA = 12;   // segundos que se juntan antes de seguir
  var espera = null, aviso = null, reintentos = 0, claveReintento = '';

  function reserva() {
    var b = v.buffered, t = v.currentTime, i;
    for (i = 0; i < b.length; i++) {
      if (b.start(i) <= t + 0.5 && b.end(i) >= t) return b.end(i) - t;
    }
    return 0;
  }
  function terminarEspera(seguir) {
    if (!espera) return;
    clearInterval(espera);
    espera = null;
    if (aviso) { aviso.parentNode.removeChild(aviso); aviso = null; }
    if (seguir) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  }
  function esperar() {
    if (espera || v.seeking || v.paused || v.currentTime < 1 || !hayMinutos() || !vr) return;
    v.pause(); // en pausa sigue descargando y después no se corta a cada rato
    aviso = elemento('div', 'position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:8;background:rgba(0,0,0,.75);color:#fff;' +
      'padding:5px 12px;border-radius:14px;font-size:12px;white-space:nowrap;pointer-events:none', '⏳ Señal lenta, juntando video…');
    vr.appendChild(aviso);
    var segundos = 0, antes = reserva(), quieto = 0;
    espera = setInterval(function () {
      segundos += 0.5;
      var r = reserva();
      var meta = Math.min(RESERVA, v.duration - v.currentTime - 1);
      if (r >= meta) return terminarEspera(true);
      quieto = r > antes + 0.1 ? 0 : quieto + 0.5;
      antes = r;
      aviso.textContent = '⏳ Señal lenta, juntando video… ' + Math.round(r) + ' s';
      if (quieto >= 15) { terminarEspera(false); reconectar(); } // no llega nada
      else if (segundos >= 30) terminarEspera(true);
    }, 500);
  }
  function reconectar() {
    var a = actual();
    if (!a || !v.currentSrc || v.currentSrc.indexOf('blob:') === 0) return; // las señales HLS se manejan aparte
    if (claveReintento !== a.clave) { claveReintento = a.clave; reintentos = 0; }
    if (reintentos >= 3) return;
    reintentos++;
    var t = v.currentTime;
    anotar();
    if (window.showToast) window.showToast('🔄 Reconectando…');
    v.addEventListener('loadedmetadata', function volver() {
      v.removeEventListener('loadedmetadata', volver);
      try { v.currentTime = t; } catch (e) {}
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
    v.load();
  }
  v.addEventListener('waiting', esperar);
  // Si el usuario le da play, se respeta
  v.addEventListener('play', function () { terminarEspera(false); });
  v.addEventListener('emptied', function () { terminarEspera(false); });
  v.addEventListener('error', function () {
    terminarEspera(false);
    if (v.error && v.error.code === 2) reconectar(); // 2 = se cortó la red
  });
  // Capítulo nuevo o repetido: vuelven los 3 intentos
  v.addEventListener('ended', function () { reintentos = 0; });

  // ── Ventana flotante (seguir viendo sobre otras apps) ─
  var estandar = document.pictureInPictureEnabled && v.requestPictureInPicture;
  var safari = v.webkitSupportsPresentationMode && v.webkitSupportsPresentationMode('picture-in-picture');
  if (!estandar && !safari) return; // el navegador no lo permite: no se muestra el botón

  function flotar() {
    if (safari && !estandar) { v.webkitSetPresentationMode('picture-in-picture'); return; }
    if (document.pictureInPictureElement) { document.exitPictureInPicture(); return; }
    var p = v.requestPictureInPicture();
    if (p && p.catch) p.catch(function () {
      if (window.showToast) window.showToast('⚠️ Primero reproduce un video');
    });
  }
  v.setAttribute('autopictureinpicture', '');
  if (navigator.mediaSession) {
    try {
      navigator.mediaSession.setActionHandler('enterpictureinpicture', function () {
        v.requestPictureInPicture().catch(function () {});
      });
    } catch (e) {}
  }
  var fs = document.getElementById('fsBtn');
  if (fs) {
    var b = document.createElement('button');
    b.className = 'pbt';
    b.id = 'pipBtn';
    b.title = 'Ventana flotante';
    b.textContent = '⧉';
    b.onclick = flotar;
    fs.parentNode.insertBefore(b, fs);
  }
})();
