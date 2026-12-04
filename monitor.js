// ═══════════════════════════════════════════════════════════════
// monitor.js — CIC TV v7 (optimizado para móvil y WebView/Median)
// ═══════════════════════════════════════════════════════════════

var MON = {
  checkMs:    30 * 60 * 1000,
  ocultosKey: 'cicCanalesOcultos',
  statusKey:  'cicCanalStatus',
};

var canalesOcultos = {};
var canalStatus    = {};
var GITHUB_RAW     = 'https://raw.githubusercontent.com/appcml/CIC-TV/main/';
var _cargandoCanales = false;
var _cargandoRadios  = false;

// ════════════════════════════════════
// ARRANQUE
// ════════════════════════════════════
window.addEventListener('load', function() {
  try { canalesOcultos = JSON.parse(localStorage.getItem(MON.ocultosKey) || '{}'); } catch(e) { canalesOcultos = {}; }
  try { canalStatus    = JSON.parse(localStorage.getItem(MON.statusKey)  || '{}'); } catch(e) { canalStatus = {}; }

  setTimeout(function() {
    aplicarOcultos();

    // 1. Cargar listas lite al instante (~200 canales/radios en < 1s)
    // 2. Inmediatamente después cargar los catálogos completos en segundo plano
    cargarLite().finally(function() {
      cargarTodosLosCanales();
      cargarRadiosJSON();
    });

    setInterval(function() {
      cargarTodosLosCanales();
      cargarRadiosJSON();
    }, MON.checkMs);
  }, 300);
});

// Helper: intenta cargar primero desde el mismo sitio (GitHub Pages) y si falla usa GitHub Raw
async function fetchJsonConFallback(archivo, timeoutMs) {
  var bases = ['', GITHUB_RAW];
  var ms = timeoutMs || 60000;

  for (var i = 0; i < bases.length; i++) {
    var url = bases[i] + archivo;
    try {
      var res;
      if (typeof window._fetchTimeout === 'function') {
        res = await window._fetchTimeout(url, ms, {
          cache: 'default',
          headers: { 'Accept': 'application/json' }
        });
      } else {
        res = await fetch(url, {
          cache: 'default',
          headers: { 'Accept': 'application/json' }
        });
      }
      if (res && res.ok) {
        return await res.json();
      }
    } catch(e) {
      monLog('Fallback para ' + archivo + ' (' + (bases[i] || 'local') + '): ' + e.message);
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

// ════════════════════════════════════
// CARGAR LITE (arranque rápido en móvil/APK)
// ════════════════════════════════════
async function cargarLite() {
  var urls = new Set(allTV.map(function(c){ return c.url; }));
  var total = 0;

  var data = await fetchJsonConFallback('canales-lite.json', 15000);
  if (data && Array.isArray(data.canales)) {
    data.canales.forEach(function(ch) {
      if (!ch.url || !ch.name) return;
      if (canalesOcultos[ch.id || ch.url]) return;
      if (urls.has(ch.url)) return;
      ch.type = ch.type || 'tv';
      allTV.push(ch);
      urls.add(ch.url);
      total++;
    });
    monLog('canales-lite.json: ' + total + ' canales cargados');
  }

  var dataR = await fetchJsonConFallback('radios-lite.json', 15000);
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
    if (totalR > 0) monLog('radios-lite.json: ' + totalR + ' radios cargadas');
  }

  if (total > 0 || totalR > 0) {
    refrescarInterfazCompleta();
    if (typeof showToast === 'function' && total > 0) showToast('▶ ' + total + ' canales listos');
  }
}

// ════════════════════════════════════
// CARGAR TODOS LOS CANALES (canales.json completo)
// ════════════════════════════════════
async function cargarTodosLosCanales() {
  if (_cargandoCanales) return;
  _cargandoCanales = true;

  try {
    var urls  = new Set(allTV.map(function(c){ return c.url; }));
    var total = 0;

    var data = await fetchJsonConFallback('canales.json', 60000);
    if (data && Array.isArray(data.canales)) {
      data.canales.forEach(function(ch) {
        if (!ch.url || !ch.name) return;
        if (canalesOcultos[ch.id || ch.url]) return;
        if (urls.has(ch.url)) return;
        if (/^http:\/\/\d+\.\d+\.\d+\.\d+/.test(ch.url)) return;
        ch.type = ch.type || 'tv';
        allTV.push(ch);
        urls.add(ch.url);
        total++;
      });
      monLog('canales.json: ' + total + ' canales nuevos (total TV: ' + allTV.length + ')');
    }

    if (total > 0) {
      refrescarInterfazCompleta();
      var chload = document.getElementById('chload');
      if (chload) chload.classList.remove('show');
      if (typeof showToast === 'function') showToast('📡 ' + allTV.length + ' canales de TV cargados');
    }
  } finally {
    _cargandoCanales = false;
  }
}

function cargarCanalesJSON() { return cargarTodosLosCanales(); }

// ════════════════════════════════════
// CARGAR radios.json COMPLETO
// ════════════════════════════════════
async function cargarRadiosJSON() {
  if (_cargandoRadios) return;
  _cargandoRadios = true;

  try {
    var data = await fetchJsonConFallback('radios.json', 60000);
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

// ════════════════════════════════════
// APLICAR OCULTOS AL INICIO
// ════════════════════════════════════
function aplicarOcultos() {
  if (!Object.keys(canalesOcultos).length) return;
  var antes = allTV.length;
  allTV = allTV.filter(function(c) {
    return !canalesOcultos[c.id || c.url];
  });
  var n = antes - allTV.length;
  if (n > 0) monLog('Ocultados ' + n + ' canales al inicio');
}

// ════════════════════════════════════
// REGISTRAR FALLO
// ════════════════════════════════════
function registrarFallo(ch) {
  if (!ch) return;
  var key = ch.id || ch.url;
  if (!canalStatus[key]) canalStatus[key] = { fallos: 0 };
  canalStatus[key].fallos++;
  canalStatus[key].ts = Date.now();
  monLog('Fallo ' + canalStatus[key].fallos + '/3: ' + ch.name);
  if (canalStatus[key].fallos >= 3) {
    canalesOcultos[key] = true;
    allTV = allTV.filter(function(c){ return (c.id || c.url) !== key; });
    monLog('Canal ocultado: ' + ch.name);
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

// ════════════════════════════════════
// BUSCAR ALTERNATIVA EN FONDO
// ════════════════════════════════════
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
      if (allTV.find(function(x){ return x.url === c.url; })) return false;
      if (/^http:\/\/\d+\.\d+\.\d+\.\d+/.test(c.url)) return false;
      var cn = c.name.toLowerCase();
      return palabras.some(function(p){ return cn.indexOf(p) !== -1; });
    });
    if (match) {
      allTV.push({ id:(ch.id||'x')+'_alt', name:ch.name, cat:ch.cat, co:ch.co, type:ch.type||'tv', logo:ch.logo||match.logo||'', url:match.url });
      monLog('Reemplazo: ' + ch.name);
      refrescarInterfazCompleta();
      if (typeof showToast === 'function') showToast('✅ Canal actualizado: ' + ch.name);
    }
  } catch(e) { monLog('Sin reemplazo: ' + ch.name); }
}

// ════════════════════════════════════
// PARSEAR M3U RÁPIDO
// ════════════════════════════════════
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

// ════════════════════════════════════
// UTILIDADES
// ════════════════════════════════════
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
window.cicRecargarCanales = function() { cargarTodosLosCanales(); cargarRadiosJSON(); };
