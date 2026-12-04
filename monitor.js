// ═══════════════════════════════════════════════════════════════
// monitor.js — CIC TV v9 (anti-offline / anti-bloqueados + móvil/APK)
// ═══════════════════════════════════════════════════════════════

var MON = {
  checkMs:    30 * 60 * 1000,
  ocultosKey: 'cicCanalesOcultos',
  statusKey:  'cicCanalStatus',
};

var canalesOcultos   = {};
var canalStatus      = {};
var GITHUB_RAW       = 'https://raw.githubusercontent.com/appcml/CIC-TV/main/';
var _cargandoCanales = false;
var _cargandoRadios  = false;
var _cargandoExtras  = false;
var _gridBatchSize   = 120;
var _gridShown       = 0;

function escHtmlMon(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ════════════════════════════════════
// 0. FILTRO ANTI-OFFLINE / ANTI-BLOQUEADOS
// ════════════════════════════════════
var _HTTPS_HOSTS_COMPAT = [
  'pluto.tv', 'amagi.tv', 'wurl.tv', 'akamaized.net',
  'cloudfront.net', 'jmp2.uk', 'ottera.tv', 'tubi.io'
];

function normalizarUrlCanal(url) {
  var u = (url || '').trim();
  if (u.indexOf('http://') === 0) {
    var low = u.toLowerCase();
    for (var i = 0; i < _HTTPS_HOSTS_COMPAT.length; i++) {
      if (low.indexOf(_HTTPS_HOSTS_COMPAT[i]) !== -1) {
        return 'https://' + u.slice(7);
      }
    }
  }
  return u;
}

function esCanalReproducible(ch) {
  if (!ch || !ch.url || !ch.name) return false;
  var key = ch.id || ch.url;
  if (canalesOcultos[key] || canalesOcultos[ch.url]) return false;
  if (ch.vivo === false) return false;
  if (ch.fallos && ch.fallos >= 2) return false;
  if (canalStatus[key] && canalStatus[key].fallos >= 2) return false;

  var nLow = String(ch.name).toLowerCase();
  if (nLow.indexOf('[geo-blocked]') !== -1 ||
      nLow.indexOf('(geo-blocked)') !== -1 ||
      nLow.indexOf('[not 24/7]') !== -1 ||
      nLow.indexOf('[offline]') !== -1) {
    return false;
  }

  ch.url = normalizarUrlCanal(ch.url);
  var uLow = ch.url.toLowerCase();
  if (uLow.indexOf('http://') !== 0 && uLow.indexOf('https://') !== 0) return false;

  if (uLow.indexOf(':8000/play/') !== -1 ||
      uLow.indexOf(':9005/play/') !== -1 ||
      uLow.indexOf(':2000/play/') !== -1 ||
      uLow.indexOf(':4000/play/') !== -1 ||
      uLow.indexOf(':2080/cdn2/') !== -1 ||
      uLow.indexOf('token=4444') !== -1 ||
      uLow.indexOf('megogo.xyz') !== -1 ||
      uLow.indexOf('[cachebuster]') !== -1) {
    return false;
  }

  // En HTTPS (GitHub Pages y APK Median), HTTP plano es bloqueado por Mixed Content
  if (window.location && window.location.protocol === 'https:' && uLow.indexOf('http://') === 0) {
    return false;
  }

  return true;
}

var _PAISES_PREF = {
  MX:1, ES:1, CL:1, AR:1, CO:1, PE:1, US:1, VE:1, EC:1,
  UY:1, PY:1, BO:1, DO:1, CR:1, GT:1, HN:1, PA:1, SV:1
};

function puntajeCanal(ch) {
  var p = 0;
  var u = (ch.url || '').toLowerCase();
  if (u.indexOf('jmp2.uk') !== -1 || u.indexOf('amagi.tv') !== -1 ||
      u.indexOf('wurl.tv') !== -1 || u.indexOf('ottera.tv') !== -1 ||
      u.indexOf('tubi.io') !== -1 || u.indexOf('pluto.tv') !== -1 ||
      u.indexOf('akamaized.net') !== -1 || u.indexOf('cloudfront.net') !== -1) {
    p += 4;
  }
  if (ch.co && _PAISES_PREF[ch.co]) p += 2;
  if (ch.cat === 'Novelas' || ch.cat === 'Películas' || ch.cat === 'Deportes') p += 1;
  return p;
}

function priorizarCanales() {
  if (!Array.isArray(allTV) || !allTV.length) return;
  allTV.sort(function(a, b) {
    return puntajeCanal(b) - puntajeCanal(a);
  });
}

// ════════════════════════════════════
// 1. AJUSTES DE PANTALLA, BUSCADOR MÓVIL Y BOTÓN OCULTAR
// ════════════════════════════════════
function aplicarAjustesMovil() {
  try {
    var vp = document.querySelector('meta[name="viewport"]');
    if (vp) {
      vp.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
    }
    if (window.innerWidth <= 900) {
      document.documentElement.classList.remove('force-desktop');
    }

    if (!document.getElementById('cic-mobile-fix')) {
      var st = document.createElement('style');
      st.id = 'cic-mobile-fix';
      st.textContent = [
        'html, body { width: 100%; max-width: 100%; overflow-x: hidden; }',
        'main, .body, .bottom-zone, .grid-zone { min-width: 0; max-width: 100%; }',
        '@media (max-width: 600px) {',
        '  html, body { width: 100vw !important; max-width: 100vw !important; overflow-x: hidden !important; touch-action: pan-y; }',
        '  body { height: 100vh; height: var(--app-height, 100vh); }',
        '  .body, main, .bottom-zone, .player-zone, .player-col, .fbar-wrap, .mode-tabs, .pbar { width: 100% !important; max-width: 100% !important; min-width: 0 !important; }',
        '  header { flex-wrap: wrap !important; height: auto !important; min-height: 48px !important; padding: 8px 10px !important; gap: 8px 6px !important; width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; }',
        '  .logo { font-size: 17px !important; margin-right: auto !important; }',
        '  .hbts { margin-left: 0 !important; display: flex !important; align-items: center; gap: 4px !important; flex-wrap: nowrap; max-width: 100%; }',
        '  .hbt { width: auto !important; min-width: 30px !important; height: 30px !important; padding: 0 7px !important; font-size: 12px !important; display: inline-flex !important; align-items: center; justify-content: center; gap: 3px; }',
        '  #cnt-tv-hdr, #cnt-radio-hdr { display: none !important; }',
        '  #auth-btn-wrap { margin-left: 2px !important; }',
        '  #auth-btn-wrap button { font-size: 10px !important; padding: 4px 7px !important; }',
        '  .sw { order: 10 !important; flex: 1 0 100% !important; width: 100% !important; max-width: 100% !important; margin: 0 !important; position: relative !important; }',
        '  .sw svg { left: 12px !important; width: 16px !important; height: 16px !important; }',
        '  #search { width: 100% !important; height: 40px !important; font-size: 16px !important; padding: 8px 36px 8px 36px !important; border-radius: 22px !important; }',
        '  #rec-bar { width: 100% !important; max-width: 100% !important; }',
        '  .grid-zone { overflow-x: hidden !important; width: 100% !important; }',
        '  .grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; width: 100% !important; max-width: 100% !important; gap: 8px !important; padding: 6px 8px 80px !important; box-sizing: border-box !important; }',
        '  .card { min-width: 0 !important; }',
        '  footer { flex-wrap: wrap !important; gap: 4px 10px !important; padding: 4px 8px !important; max-width: 100vw !important; }',
        '}'
      ].join('\n');
      document.head.appendChild(st);
    }

    var sw  = document.querySelector('.sw');
    var inp = document.getElementById('search');
    if (sw && inp && !document.getElementById('searchClear')) {
      var btn = document.createElement('button');
      btn.id = 'searchClear';
      btn.type = 'button';
      btn.title = 'Limpiar búsqueda';
      btn.textContent = '✕';
      btn.style.cssText = 'display:none;position:absolute;right:8px;top:50%;transform:translateY(-50%);background:rgba(255,255,255,0.14);border:none;color:var(--text,#f0f0f8);width:24px;height:24px;border-radius:50%;cursor:pointer;font-size:12px;line-height:24px;text-align:center;z-index:2;';
      btn.onclick = function() {
        inp.value = '';
        btn.style.display = 'none';
        if (typeof doSearch === 'function') doSearch();
        inp.focus();
      };
      inp.addEventListener('input', function() {
        btn.style.display = inp.value.length ? 'block' : 'none';
      });
      sw.appendChild(btn);
    }

    // Botón directo para ocultar un canal roto desde el aviso de error (#er)
    var ebtns = document.querySelector('#er .ebtns');
    if (ebtns && !document.getElementById('btnOcultarRoto')) {
      var bHide = document.createElement('button');
      bHide.id = 'btnOcultarRoto';
      bHide.type = 'button';
      bHide.className = 'skip';
      bHide.textContent = '🚫 Ocultar y siguiente';
      bHide.style.cssText = 'background:rgba(230,63,110,0.25);border:1px solid rgba(230,63,110,0.6);';
      bHide.onclick = function() {
        if (typeof curCh !== 'undefined' && curCh) {
          ocultarCanalDefinitivo(curCh);
        }
        var er = document.getElementById('er');
        if (er) er.classList.remove('show');
        if (typeof nextCh === 'function') nextCh();
      };
      ebtns.appendChild(bHide);
    }
  } catch (e) {
    monLog('Error ajuste móvil: ' + e.message);
  }
}

// ════════════════════════════════════
// 2. GRILLA SIN LÍMITE DE 80/300 CANALES (SCROLL INFINITO + BOTÓN)
// ════════════════════════════════════
function buildCardHTMLCustom(ch, isR) {
  var isFav  = typeof favs !== 'undefined' && favs.includes(ch.id);
  var isPlay = typeof gridActive !== 'undefined' && gridActive && gridActive.id === ch.id;
  var pc = isPlay ? (isR ? ' rplaying' : ' playing') : '';
  var dc = isR ? ' rd' : '';
  var fc = isR ? ' rfb' : '';
  var nombre = ch.name || 'TV';
  var nombreSafe = escHtmlMon(nombre);
  var fb = isR ? '📻' : escHtmlMon(nombre.slice(0, 3).toUpperCase());
  var logoHtml = ch.logo
    ? '<img class="clogo" src="' + escHtmlMon(ch.logo) + '" alt="' + nombreSafe + '" loading="lazy" decoding="async" onerror="imgFallback(this,\'' + fc + '\',\'' + fb + '\')">'
    : '<div class="cfb' + fc + '">' + fb + '</div>';
  var favHTML = '<button class="favbtn' + (isFav ? ' on' : '') + '" onclick="toggleFav(event,\'' + ch.id + '\')">' + (isFav ? '⭐' : '☆') + '</button>';
  var coFlag  = (typeof CFLAGS !== 'undefined' && CFLAGS[ch.co]) ? CFLAGS[ch.co] : '';
  return '<div class="card' + pc + '" onclick="playFromGrid(\'' + ch.id + '\')" id="cd-' + ch.id + '">'
    + logoHtml
    + '<div class="ldot' + dc + '"></div>'
    + '<div class="cinfo"><div class="cname" title="' + nombreSafe + '">' + nombreSafe + '</div>'
    + '<div class="ccat">' + escHtmlMon(ch.cat || 'General') + (ch.co ? ' &middot; ' + coFlag + escHtmlMon(ch.co) : '') + '</div></div>'
    + favHTML + '</div>';
}

function renderGridMoreButton(grid) {
  var old = document.getElementById('gridMoreWrap');
  if (old) old.remove();
  if (typeof filtered === 'undefined' || _gridShown >= filtered.length) return;
  var wrap = document.createElement('div');
  wrap.id = 'gridMoreWrap';
  wrap.style.cssText = 'grid-column:1/-1;text-align:center;padding:12px 8px;';
  wrap.innerHTML = '<button type="button" onclick="cargarMasGrid()" style="padding:9px 18px;border-radius:20px;border:1px solid var(--accent);background:rgba(230,63,110,0.18);color:var(--text);font-size:12px;font-weight:600;cursor:pointer;">⬇ Cargar más (' + _gridShown + ' de ' + filtered.length + ')</button>';
  grid.appendChild(wrap);
}

window.cargarMasGrid = function() {
  var grid = document.getElementById('grid');
  if (!grid || typeof filtered === 'undefined' || _gridShown >= filtered.length) return;
  var isR  = (typeof curMode !== 'undefined' && curMode === 'radio');
  var next = filtered.slice(_gridShown, _gridShown + _gridBatchSize);
  if (!next.length) return;

  var old = document.getElementById('gridMoreWrap');
  if (old) old.remove();

  var frag = document.createDocumentFragment();
  var tmp  = document.createElement('div');
  tmp.innerHTML = next.map(function(ch) { return buildCardHTMLCustom(ch, isR); }).join('');
  while (tmp.firstChild) frag.appendChild(tmp.firstChild);
  grid.appendChild(frag);

  _gridShown += next.length;
  renderGridMoreButton(grid);
};

window.renderGrid = function() {
  var grid = document.getElementById('grid');
  if (!grid || typeof filtered === 'undefined') return;
  var isR = (typeof curMode !== 'undefined' && curMode === 'radio');
  if (!filtered.length) {
    grid.innerHTML = '<div class="empty">📭 Sin resultados</div>';
    return;
  }

  _gridShown = Math.min(_gridBatchSize, filtered.length);
  var list = filtered.slice(0, _gridShown);
  grid.innerHTML = list.map(function(ch) { return buildCardHTMLCustom(ch, isR); }).join('');
  renderGridMoreButton(grid);

  if (!window._gridScrollBound) {
    window._gridScrollBound = true;
    var gz = document.querySelector('.grid-zone');
    if (gz) {
      gz.addEventListener('scroll', function() {
        if (_gridShown < filtered.length && gz.scrollTop + gz.clientHeight >= gz.scrollHeight - 260) {
          window.cargarMasGrid();
        }
      }, { passive: true });
    }
  }
};

// Cuando todas las alternativas fallan, registra el fallo para ocultarlo si persiste
if (typeof window.showErr === 'function' && !window._showErrWrapped) {
  window._showErrWrapped = true;
  var _origShowErr = window.showErr;
  window.showErr = function() {
    var chActual = (typeof curCh !== 'undefined') ? curCh : null;
    var intentos = (typeof intentosReemplazo !== 'undefined') ? intentosReemplazo : 0;
    var res = _origShowErr.apply(this, arguments);
    try {
      if (chActual && intentos >= 3) {
        registrarFallo(chActual);
      }
    } catch (e) {}
    return res;
  };
}

window.loadCountries      = async function() { return Promise.resolve(); };
window.loadRadiosExternas = async function() { return Promise.resolve(); };
window.refreshAll = function() {
  if (typeof showToast === 'function') showToast('↻ Actualizando canales...');
  cargarTodosLosCanales().finally(function() {
    cargarFuentesExtraTV();
  });
  cargarRadiosJSON();
};

aplicarAjustesMovil();
if (typeof applyFilter === 'function') applyFilter();

// ════════════════════════════════════
// 3. ARRANQUE DE CARGA COMPLETA Y LIMPIA
// ════════════════════════════════════
window.addEventListener('load', function() {
  aplicarAjustesMovil();
  try { canalesOcultos = JSON.parse(localStorage.getItem(MON.ocultosKey) || '{}'); } catch(e) { canalesOcultos = {}; }
  try { canalStatus    = JSON.parse(localStorage.getItem(MON.statusKey)  || '{}'); } catch(e) { canalStatus = {}; }

  setTimeout(function() {
    aplicarOcultos();
    cargarLite().finally(function() {
      cargarTodosLosCanales().finally(function() {
        cargarFuentesExtraTV();
      });
      cargarRadiosJSON();
    });
    setInterval(function() {
      cargarTodosLosCanales();
      cargarRadiosJSON();
    }, MON.checkMs);
  }, 200);
});

async function fetchConFallback(archivo, timeoutMs) {
  var bases = ['', GITHUB_RAW];
  var ms = timeoutMs || 60000;
  for (var i = 0; i < bases.length; i++) {
    var url = bases[i] + archivo;
    try {
      var res = typeof window._fetchTimeout === 'function'
        ? await window._fetchTimeout(url, ms, { cache: 'default' })
        : await fetch(url, { cache: 'default' });
      if (res && res.ok) {
        return await res.json();
      }
    } catch (e) {
      monLog('Fallback ' + archivo + ': ' + e.message);
    }
  }
  return null;
}

function refrescarInterfazCompleta() {
  if (typeof updateAll === 'function') updateAll();
  if (typeof applyFilter === 'function') applyFilter();
  if (typeof renderSideList === 'function' && !window.isFavMode) renderSideList();
  if ((window.isFavMode || window._favPendingRefresh) && typeof showFavs === 'function') {
    window._favPendingRefresh = false;
    setTimeout(showFavs, 300);
  }
}

async function cargarLite() {
  var urls  = new Set(allTV.map(function(c){ return c.url; }));
  var total = 0;

  var data = await fetchConFallback('canales-lite.json', 15000);
  if (data && Array.isArray(data.canales)) {
    data.canales.forEach(function(ch) {
      if (!esCanalReproducible(ch)) return;
      if (urls.has(ch.url)) return;
      ch.type = ch.type || 'tv';
      allTV.push(ch);
      urls.add(ch.url);
      total++;
    });
  }

  var dataR  = await fetchConFallback('radios-lite.json', 15000);
  var totalR = 0;
  if (dataR && Array.isArray(dataR.radios)) {
    var urlsR = new Set(allRadio.map(function(r){ return r.url; }));
    dataR.radios.forEach(function(rd) {
      if (!rd.url || !rd.name) return;
      if (urlsR.has(rd.url)) return;
      rd.type = 'radio';
      allRadio.push(rd);
      urlsR.add(rd.url);
      totalR++;
    });
  }

  if (total > 0 || totalR > 0) {
    priorizarCanales();
    refrescarInterfazCompleta();
    if (typeof showToast === 'function' && total > 0) showToast('▶ ' + total + ' canales listos');
  }
}

async function cargarTodosLosCanales() {
  if (_cargandoCanales) return;
  _cargandoCanales = true;
  try {
    var urls  = new Set(allTV.map(function(c){ return c.url; }));
    var total = 0;

    var data = await fetchConFallback('canales.json', 60000);
    if (data && Array.isArray(data.canales)) {
      data.canales.forEach(function(ch) {
        if (!esCanalReproducible(ch)) return;
        if (urls.has(ch.url)) return;
        ch.type = ch.type || 'tv';
        allTV.push(ch);
        urls.add(ch.url);
        total++;
      });
      monLog('canales.json: +' + total + ' canales limpios (total TV: ' + allTV.length + ')');
    }

    if (total > 0) {
      priorizarCanales();
      refrescarInterfazCompleta();
      var chload = document.getElementById('chload');
      if (chload) chload.classList.remove('show');
      if (typeof showToast === 'function') showToast('📡 ' + allTV.length + ' canales activos');
    }
  } finally {
    _cargandoCanales = false;
  }
}

function cargarCanalesJSON() { return cargarTodosLosCanales(); }

// Cargar fuentes extra verificadas en vivo (filtrando bloqueados/HTTP/caídos)
async function cargarFuentesExtraTV() {
  if (_cargandoExtras || typeof parseM3U !== 'function') return;
  _cargandoExtras = true;
  try {
    var BUDDY = 'https://raw.githubusercontent.com/BuddyChewChew/app-m3u-generator/main/playlists/';
    var fuentesTV = [
      { url: BUDDY + 'plutotv_es.m3u',                                                    co: 'ES' },
      { url: BUDDY + 'plutotv_mx.m3u',                                                    co: 'MX' },
      { url: BUDDY + 'plutotv_ar.m3u',                                                    co: 'AR' },
      { url: BUDDY + 'samsungtvplus_es.m3u',                                              co: 'ES' },
      { url: BUDDY + 'roku_all.m3u',                                                      co: 'US' },
      { url: BUDDY + 'tubi_all.m3u',                                                      co: 'US' },
      { url: 'https://iptv-org.github.io/iptv/languages/spa.m3u',                         co: 'INT' },
      { url: 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',       co: 'INT' },
      { url: 'https://www.tdtchannels.com/lists/tv.m3u8',                                 co: 'ES' },
      { url: 'https://rawcdn.githack.com/Alplox/json-teles/refs/heads/main/canales.m3u',  co: 'CL' },
      { url: 'https://m3u.cl/lista/LATAM.m3u',                                            co: 'LA' },
      { url: BUDDY + 'plutotv_all.m3u',                                                   co: 'INT' },
      { url: BUDDY + 'samsungtvplus_all.m3u',                                             co: 'INT' },
      { url: 'https://iptv-org.github.io/iptv/index.m3u',                                 co: 'INT' },
    ];

    var urlsEx     = new Set(allTV.map(function(x){ return x.url; }));
    var totalExtra = 0;

    for (var fi = 0; fi < fuentesTV.length; fi += 4) {
      var lote    = fuentesTV.slice(fi, fi + 4);
      var resLote = await Promise.allSettled(lote.map(async function(f) {
        try {
          var r = typeof window._fetchTimeout === 'function'
            ? await window._fetchTimeout(f.url, 20000, { cache: 'default' })
            : await fetch(f.url, { cache: 'default' });
          if (r && r.ok) {
            return parseM3U(await r.text(), f.co, 'tv');
          }
        } catch (e) {}
        return [];
      }));

      var agregadosLote = 0;
      resLote.forEach(function(res) {
        if (res.status === 'fulfilled' && Array.isArray(res.value)) {
          res.value.forEach(function(ch) {
            if (!esCanalReproducible(ch)) return;
            if (urlsEx.has(ch.url)) return;
            urlsEx.add(ch.url);
            allTV.push(ch);
            agregadosLote++;
          });
        }
      });

      if (agregadosLote > 0) {
        totalExtra += agregadosLote;
        priorizarCanales();
        refrescarInterfazCompleta();
      }
    }

    if (totalExtra > 0 && typeof showToast === 'function') {
      showToast('✓ ' + allTV.length + ' canales · ' + allRadio.length + ' radios');
    }

    if (typeof favs !== 'undefined' && typeof favsMeta !== 'undefined' && typeof saveFavMeta === 'function') {
      var _allLoaded = allTV.concat(allRadio);
      favs.forEach(function(id) {
        if (!favsMeta[id]) {
          var ch = _allLoaded.find(function(c){ return c.id === id; });
          if (ch) saveFavMeta(ch);
        }
      });
    }
  } finally {
    _cargandoExtras = false;
  }
}

async function cargarRadiosJSON() {
  if (_cargandoRadios) return;
  _cargandoRadios = true;
  try {
    var data = await fetchConFallback('radios.json', 60000);
    if (!data || !Array.isArray(data.radios) || !data.radios.length) return;
    var urls  = new Set(allRadio.map(function(r){ return r.url; }));
    var antes = allRadio.length;
    data.radios.forEach(function(rd) {
      if (!rd.url || !rd.name) return;
      if (urls.has(rd.url)) return;
      rd.type = 'radio';
      allRadio.push(rd);
      urls.add(rd.url);
    });
    var agregadas = allRadio.length - antes;
    if (agregadas > 0) {
      monLog(agregadas + ' radios nuevas (total Radio: ' + allRadio.length + ')');
      refrescarInterfazCompleta();
      if (typeof showToast === 'function') showToast('📻 ' + allRadio.length + ' radios disponibles');
    }
  } finally {
    _cargandoRadios = false;
  }
}

function aplicarOcultos() {
  if (typeof allTV === 'undefined' || !Array.isArray(allTV)) return;
  var antes = allTV.length;
  allTV = allTV.filter(esCanalReproducible);
  var n = antes - allTV.length;
  if (n > 0) monLog('Limpiados ' + n + ' canales no reproducibles/ocultos');
}

function ocultarCanalDefinitivo(ch) {
  if (!ch) return;
  var key = ch.id || ch.url;
  canalesOcultos[key] = true;
  if (ch.url) canalesOcultos[ch.url] = true;
  allTV = allTV.filter(function(c){
    return (c.id || c.url) !== key && c.url !== ch.url;
  });
  guardarStatus();
  refrescarInterfazCompleta();
  if (typeof showToast === 'function') showToast('🚫 Canal ocultado: ' + (ch.name || ''));
}

function registrarFallo(ch) {
  if (!ch) return;
  var key = ch.id || ch.url;
  if (!canalStatus[key]) canalStatus[key] = { fallos: 0 };
  canalStatus[key].fallos++;
  canalStatus[key].ts = Date.now();
  monLog('Fallo ' + canalStatus[key].fallos + '/2: ' + ch.name);

  if (canalStatus[key].fallos >= 2) {
    canalesOcultos[key] = true;
    if (ch.url) canalesOcultos[ch.url] = true;
    allTV = allTV.filter(function(c){ return (c.id || c.url) !== key && c.url !== ch.url; });
    monLog('Canal ocultado automáticamente: ' + ch.name);
    guardarStatus();
    buscarAlternativaFondo(ch);
    if (!window._monRenderPending) {
      window._monRenderPending = true;
      setTimeout(function() {
        window._monRenderPending = false;
        refrescarInterfazCompleta();
      }, 500);
    }
  } else {
    guardarStatus();
  }
}

async function buscarAlternativaFondo(ch) {
  var FUENTES_OK = {
    'Noticias':        'https://iptv-org.github.io/iptv/categories/news.m3u',
    'Deportes':        'https://iptv-org.github.io/iptv/categories/sports.m3u',
    'Películas':       'https://iptv-org.github.io/iptv/categories/movies.m3u',
    'Música':          'https://iptv-org.github.io/iptv/categories/music.m3u',
    'Infantil':        'https://iptv-org.github.io/iptv/categories/kids.m3u',
    'Documentales':    'https://iptv-org.github.io/iptv/categories/documentary.m3u',
    'Entretenimiento': 'https://iptv-org.github.io/iptv/categories/entertainment.m3u',
  };
  var nombre   = (ch.name || '').toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
  var palabras = nombre.split(/\s+/).filter(function(p){ return p.length > 2; });
  if (!palabras.length) return;
  var urlFuente = FUENTES_OK[ch.cat] || (ch.co ? 'https://iptv-org.github.io/iptv/countries/' + ch.co.toLowerCase() + '.m3u' : null);
  if (!urlFuente) return;
  try {
    var r = await fetch(urlFuente, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return;
    var candidatos = parsearM3URapido(await r.text());
    var match = candidatos.find(function(c) {
      if (!c.url || c.url === ch.url) return false;
      if (!esCanalReproducible({ name: c.name, url: c.url })) return false;
      if (allTV.find(function(x){ return x.url === c.url; })) return false;
      var cn = c.name.toLowerCase();
      return palabras.some(function(p){ return cn.indexOf(p) !== -1; });
    });
    if (match) {
      allTV.push({ id:(ch.id||'x')+'_alt', name:ch.name, cat:ch.cat, co:ch.co, type:ch.type||'tv', logo:ch.logo||match.logo||'', url:match.url });
      monLog('Reemplazo encontrado: ' + ch.name);
      refrescarInterfazCompleta();
      if (typeof showToast === 'function') showToast('✅ Canal actualizado: ' + ch.name);
    }
  } catch(e) { monLog('Sin reemplazo: ' + ch.name); }
}

function parsearM3URapido(txt) {
  var canales = [], cur = {};
  txt.split('\n').forEach(function(l) {
    l = l.trim();
    if (l.startsWith('#EXTINF')) {
      var nM = l.match(/tvg-name="([^"]*)"/);
      var lM = l.match(/tvg-logo="([^"]*)"/);
      cur = { name: nM ? nM[1] : l.split(',').pop().trim(), logo: lM ? lM[1] : '' };
    } else if (l && !l.startsWith('#') && cur.name) {
      cur.url = l; canales.push(Object.assign({}, cur)); cur = {};
    }
  });
  return canales;
}

function guardarStatus() {
  try {
    localStorage.setItem(MON.ocultosKey, JSON.stringify(canalesOcultos));
    localStorage.setItem(MON.statusKey,  JSON.stringify(canalStatus));
  } catch(e) {}
}

function monLog(msg) { console.log('[Monitor] ' + msg); }

window.cicVerificarSalud  = function() { monLog('TV: ' + allTV.length + ' | Radio: ' + allRadio.length); };
window.cicMostrarOcultos  = function() { console.log('[Monitor] Ocultos:', Object.keys(canalesOcultos).length); };
window.cicResetearOcultos = function() {
  canalesOcultos = {}; canalStatus = {};
  localStorage.removeItem(MON.ocultosKey);
  localStorage.removeItem(MON.statusKey);
  console.log('[Monitor] Reset OK — recarga');
};
window.cicRecargarCanales = function() { cargarTodosLosCanales(); cargarFuentesExtraTV(); cargarRadiosJSON(); };
