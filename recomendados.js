function _regenerator() {
/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */var e,t,r = "function" == typeof Symbol ? Symbol : {},n = r.iterator || "@@iterator",o = r.toStringTag || "@@toStringTag";function i(r, n, o, i) {var c = n && n.prototype instanceof Generator ? n : Generator,u = Object.create(c.prototype);return _regeneratorDefine2(u, "_invoke", function (r, n, o) {var i,c,u,f = 0,p = o || [],y = !1,G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) {return i = t, c = 0, u = e, G.n = r, a;} };function d(r, n) {for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) {var o,i = p[t],d = G.p,l = i[2];r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0));}if (o || r > 1) return a;throw y = !0, n;}return function (o, p, l) {if (f > 1) throw TypeError("Generator is already running");for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) {i || (c ? (c > 1 && (G.n = c < 3 ? -1 : u), d(c, u)) : G.v = u);try {if (f = 2, i) {if (c || (o = "next"), t = i[o]) {if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object");if (!t.done) return t;u = t.value, c < 2 && (c = 0);} else 1 === c && (t = i.return) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1);i = e;} else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break;} catch (t) {i = e, c = 1, u = t;} finally {f = 1;}}return { value: t, done: y };};}(r, o, i), !0), u;}var a = {};function Generator() {}function GeneratorFunction() {}function GeneratorFunctionPrototype() {}t = Object.getPrototypeOf;var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () {return this;}), t),u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c);function f(e) {return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e;}return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () {return this;}), _regeneratorDefine2(u, "toString", function () {return "[object Generator]";}), (_regenerator = function _regenerator() {return { w: i, m: f };})();}function _regeneratorDefine2(e, r, n, t) {var i = Object.defineProperty;try {i({}, "", {});} catch (e) {i = 0;}_regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) {function o(r, n) {_regeneratorDefine2(e, r, function (e) {return this._invoke(r, n, e);});}r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2));}, _regeneratorDefine2(e, r, n, t);}function asyncGeneratorStep(n, t, e, r, o, a, c) {try {var i = n[a](c),u = i.value;} catch (n) {return void e(n);}i.done ? t(u) : Promise.resolve(u).then(r, o);}function _asyncToGenerator(n) {return function () {var t = this,e = arguments;return new Promise(function (r, o) {var a = n.apply(t, e);function _next(n) {asyncGeneratorStep(a, r, o, _next, _throw, "next", n);}function _throw(n) {asyncGeneratorStep(a, r, o, _next, _throw, "throw", n);}_next(void 0);});};} // ═══════════════════════════════════════════════════════════════
// recomendados.js — CIC TV v4
// Barra de recomendaciones con carrusel infinito
// Incluye: partidos de fútbol, canales favoritos, frecuentes
// ═══════════════════════════════════════════════════════════════
var REC = {
  tickerMs: 8000, // avance automático cada 8s
  visibles: 6 // ítems visibles simultáneamente
};

var recItems = [];
var recIdx = 0;
var recAutoTmr = null;

// ════════════════════════════════════
// ARRANQUE
// ════════════════════════════════════
window.addEventListener('load', function () {
  setTimeout(arrancar, 2500);
});function

arrancar() {return _arrancar.apply(this, arguments);}function _arrancar() {_arrancar = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {return _regenerator().w(function (_context) {while (1) switch (_context.n) {case 0:
          buildItems();
          renderBar();
          startAuto();
          // Reconstruir cada 5 min (llegan nuevos canales)
          setInterval(function () {buildItems();renderBar();}, 5 * 60 * 1000);
          // Buscar partidos en vivo
          buscarPartidos();
          setInterval(buscarPartidos, 10 * 60 * 1000);case 1:return _context.a(2);}}, _callee);}));return _arrancar.apply(this, arguments);}


// ════════════════════════════════════
// CONSTRUIR ÍTEMS
// Prioridad: EN VIVO → Favoritos → Frecuentes → Recomendados por categoría
// ════════════════════════════════════
function buildItems() {
  var items = [];
  var src = typeof allTV !== 'undefined' ? allTV : [];
  var favIds = JSON.parse(localStorage.getItem('cicFavs3') || '[]');
  var vistas = JSON.parse(localStorage.getItem('cicVistas') || '{}');

  // 1. Favoritos marcados
  favIds.forEach(function (id) {
    var ch = src.find(function (c) {return c.id === id;});
    if (!ch) return;
    items.push({
      tipo: 'fav',
      label: ch.name,
      sub: '⭐ Favorito · ' + ch.cat,
      emoji: '⭐',
      logo: ch.logo || '',
      accion: function (closure_ch) {return function () {if (closure_ch.type === 'radio') {setMode('radio');} else {if (typeof setMode === 'function') setMode('tv');}playFromSide(closure_ch.id);};}(ch),
      ch: ch
    });
  });

  // 2. Canales más vistos (historial local)
  var vistos = Object.entries(vistas).
  sort(function (a, b) {return b[1] - a[1];}).
  slice(0, 5);
  vistos.forEach(function (entry) {
    var id = entry[0],n = entry[1];
    var ch = src.find(function (c) {return c.id === id;});
    if (!ch) return;
    if (favIds.indexOf(id) !== -1) return; // ya está en favoritos
    items.push({
      tipo: 'frecuente',
      label: ch.name,
      sub: '📺 ' + n + ' vistas · ' + ch.cat,
      emoji: '🔥',
      logo: ch.logo || '',
      accion: function (closure_ch) {return function () {if (closure_ch.type === 'radio') {setMode('radio');} else {if (typeof setMode === 'function') setMode('tv');}playFromSide(closure_ch.id);};}(ch),
      ch: ch
    });
  });

  // 3. Canales deportivos destacados
  var deportes = src.filter(function (c) {return c.cat === 'Deportes';}).slice(0, 10);
  deportes.forEach(function (ch) {
    if (items.find(function (i) {return i.ch && i.ch.id === ch.id;})) return;
    items.push({
      tipo: 'deporte',
      label: ch.name,
      sub: '⚽ Deportes · ' + (ch.co || ''),
      emoji: '⚽',
      logo: ch.logo || '',
      accion: function (closure_ch) {return function () {if (closure_ch.type === 'radio') {setMode('radio');} else {if (typeof setMode === 'function') setMode('tv');}playFromSide(closure_ch.id);};}(ch),
      ch: ch
    });
  });

  // 4. Noticias destacadas
  var noticias = src.filter(function (c) {return c.cat === 'Noticias';}).slice(0, 8);
  noticias.forEach(function (ch) {
    if (items.find(function (i) {return i.ch && i.ch.id === ch.id;})) return;
    items.push({
      tipo: 'noticia',
      label: ch.name,
      sub: '📰 Noticias · ' + (ch.co || ''),
      emoji: '📰',
      logo: ch.logo || '',
      accion: function (closure_ch) {return function () {if (closure_ch.type === 'radio') {setMode('radio');} else {if (typeof setMode === 'function') setMode('tv');}playFromSide(closure_ch.id);};}(ch),
      ch: ch
    });
  });

  // 5. Si hay muy pocos, completar con más canales variados
  if (items.length < 10) {
    src.slice(0, 30).forEach(function (ch) {
      if (items.find(function (i) {return i.ch && i.ch.id === ch.id;})) return;
      items.push({
        tipo: 'canal',
        label: ch.name,
        sub: ch.cat + ' · ' + (ch.co || ''),
        emoji: '📺',
        logo: ch.logo || '',
        accion: function (closure_ch) {return function () {if (closure_ch.type === 'radio') {setMode('radio');} else {if (typeof setMode === 'function') setMode('tv');}playFromSide(closure_ch.id);};}(ch),
        ch: ch
      });
    });
  }

  recItems = items;
}

// ════════════════════════════════════
// BUSCAR PARTIDOS EN VIVO (Claude API)
// ════════════════════════════════════
function buscarPartidos() {return _buscarPartidos.apply(this, arguments);}function _buscarPartidos() {_buscarPartidos = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {var hoy, response, data, texto, match, partidos, itemsPartidos, _t;return _regenerator().w(function (_context2) {while (1) switch (_context2.p = _context2.n) {case 0:_context2.p = 0;

          hoy = new Date().toLocaleDateString('es-ES', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
          });_context2.n = 1;return (
            fetch('https://api.anthropic.com/v1/messages', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 1000,
                tools: [{ type: 'web_search_20250305', name: 'web_search' }],
                system: 'Busca partidos de fútbol en vivo HOY. Responde SOLO con JSON válido sin markdown. ' +
                'Formato: [{"hora":"HH:MM","nombre":"Equipo A vs Equipo B","liga":"Liga","enVivo":true}]',
                messages: [{
                  role: 'user',
                  content: 'Partidos de fútbol en vivo hoy ' + hoy + '. Dame máximo 8 partidos, especialmente de ligas de Sudamérica y Europa.'
                }]
              })
            }));case 1:response = _context2.v;_context2.n = 2;return (

            response.json());case 2:data = _context2.v;
          texto = (data.content || []).map(function (b) {return b.text || '';}).join('');
          match = texto.match(/\[[\s\S]*\]/);if (
          match) {_context2.n = 3;break;}return _context2.a(2);case 3:

          partidos = JSON.parse(match[0]);if (!(
          !Array.isArray(partidos) || !partidos.length)) {_context2.n = 4;break;}return _context2.a(2);case 4:

          // Insertar partidos al inicio de recItems
          itemsPartidos = partidos.map(function (p) {
            return {
              tipo: p.enVivo ? 'vivo' : 'partido',
              label: p.nombre,
              sub: (p.enVivo ? '🔴 EN VIVO · ' : '⏰ ' + p.hora + ' · ') + p.liga,
              emoji: '⚽',
              logo: '',
              accion: function accion() {buscarCanalPartido(p.nombre);},
              partido: p
            };
          });

          // Mezclar: partidos primero, luego el resto
          recItems = itemsPartidos.concat(
            recItems.filter(function (i) {return !i.partido;})
          );
          renderBar();
          console.log('[Rec] ' + partidos.length + ' partidos cargados');_context2.n = 6;break;case 5:_context2.p = 5;
          _t = _context2.v;
          console.log('[Rec] Sin partidos: ' + _t.message);case 6:return _context2.a(2);}}, _callee2, null, [[0, 5]]);}));return _buscarPartidos.apply(this, arguments);}



// Buscar canal donde se transmite el partido
function buscarCanalPartido(nombrePartido) {
  var src = typeof allTV !== 'undefined' ? allTV : [];
  var palabras = nombrePartido.toLowerCase().split(/[\s\-vs]+/).filter(function (p) {return p.length > 3;});
  // Buscar en canales deportivos
  var candidato = src.find(function (ch) {
    if (ch.cat !== 'Deportes') return false;
    var n = ch.name.toLowerCase();
    return palabras.some(function (p) {return n.indexOf(p) !== -1;});
  });
  if (candidato) {
    if (typeof playFromSide === 'function') playFromSide(candidato);
  } else {
    // Ir a categoría Deportes
    if (typeof setCat === 'function') setCat('Deportes');
    if (typeof showToast === 'function') showToast('⚽ Busca el partido en Deportes');
  }
}

// ════════════════════════════════════
// RENDER BARRA — CARRUSEL INFINITO
// Los ítems se muestran en ventana deslizante
// Al llegar al final, vuelve al inicio sin cortes
// ════════════════════════════════════
function renderBar() {
  var track = document.getElementById('rec-track');
  if (!track) return;
  if (!recItems.length) {
    track.innerHTML = '<div style="padding:0 14px;font-size:11px;color:#9090b0;">📺 Cargando canales...</div>';
    return;
  }

  // Crear lista circular: duplicar ítems para el efecto infinito
  var todos = recItems.concat(recItems); // duplicar para carrusel infinito

  track.innerHTML = todos.map(function (item, i) {
    var esActivo = i % recItems.length === recIdx;
    var bg = esActivo ?
    'background:rgba(230,63,110,0.18);border-bottom:2px solid #e63f6e;' :
    'border-bottom:2px solid transparent;';

    var dot = item.tipo === 'vivo' ?
    '<span style="width:7px;height:7px;border-radius:50%;background:#e63f6e;flex-shrink:0;margin-right:5px;animation:pulse 1.5s infinite;display:inline-block;"></span>' :
    '';

    var logoHtml = item.logo ?
    '<img src="' + item.logo + '" style="width:18px;height:18px;border-radius:3px;object-fit:contain;margin-right:5px;flex-shrink:0;" onerror="this.style.display=\'none\'">' :
    '<span style="margin-right:5px;font-size:12px;">' + item.emoji + '</span>';

    var colorSub = item.tipo === 'vivo' ? '#e63f6e' : item.tipo === 'partido' ? '#f0a500' : '#9090b0';

    return '<div class="rec-item" onclick="recClick(' + i % recItems.length + ')" ' +
    'style="display:inline-flex;align-items:center;padding:0 12px;height:35px;' +
    'cursor:pointer;flex-shrink:0;min-width:160px;max-width:240px;' +
    'border-right:1px solid rgba(255,255,255,0.06);' + bg +
    'transition:background .2s;">' +
    dot + logoHtml +
    '<span style="display:flex;flex-direction:column;line-height:1.2;overflow:hidden;">' +
    '<span style="font-size:11px;font-weight:500;color:#f0f0f8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:160px;">' + escapeHtml(item.label) + '</span>' +
    '<span style="font-size:9px;color:' + colorSub + ';white-space:nowrap;">' + escapeHtml(item.sub) + '</span>' +
    '</span></div>';
  }).join('');

  scrollToActive();
}

setTimeout(calibrarAncho, 150);
// Ancho estimado por ítem (evita forced reflow)
var REC_ITEM_W = 185;

function scrollToActive() {
  var track = document.getElementById('rec-track');
  if (!track) return;
  // Usar requestAnimationFrame para no bloquear el hilo principal
  requestAnimationFrame(function () {
    var offset = recIdx * REC_ITEM_W;
    track.style.transform = 'translateX(-' + offset + 'px)';
    track.style.transition = 'transform 0.35s ease';
  });
}

// Calibrar ancho real al renderizar por primera vez
function calibrarAncho() {
  var track = document.getElementById('rec-track');
  if (!track) return;
  var item = track.querySelector('.rec-item');
  if (item) REC_ITEM_W = item.getBoundingClientRect().width || 185;
}

// ════════════════════════════════════
// NAVEGACIÓN — CARRUSEL INFINITO
// ════════════════════════════════════
function recNext() {
  if (!recItems.length) return;
  recIdx = (recIdx + 1) % recItems.length;

  var track = document.getElementById('rec-track');
  var items = track ? track.querySelectorAll('.rec-item') : [];

  // Si llegamos a la mitad (segunda copia), saltar al inicio sin animación
  if (recIdx === 0) {
    track.style.transition = 'none';
    track.style.transform = 'translateX(0)';
    // Forzar reflow
    track.offsetHeight;
    track.style.transition = 'transform 0.4s ease';
  }

  scrollToActive();
  resetAuto();
}

function recPrev() {
  if (!recItems.length) return;
  recIdx = (recIdx - 1 + recItems.length) % recItems.length;
  scrollToActive();
  resetAuto();
}

function recClick(idx) {
  var item = recItems[idx];
  if (!item || !item.accion) return;
  recIdx = idx;
  renderBar();
  item.accion();
}

// ════════════════════════════════════
// AUTO-AVANCE
// ════════════════════════════════════
function startAuto() {
  clearInterval(recAutoTmr);
  recAutoTmr = setInterval(recNext, REC.tickerMs);
}

function resetAuto() {
  clearInterval(recAutoTmr);
  recAutoTmr = setInterval(recNext, REC.tickerMs);
}

// ════════════════════════════════════
// HELPER
// ════════════════════════════════════
function escapeHtml(s) {
  if (!s) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function log(msg) {console.log('[Rec] ' + msg);}
