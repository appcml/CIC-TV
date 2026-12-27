// ═══════════════════════════════════════════════════════════════
// monitor.js — CIC TV v11
// - Conversión automática HTTP -> HTTPS + validación fetch con timeout
// - Carga completa sin perder canales HTTP + rescate por nombre
// - Mejoras móviles (buscador, 3 columnas, scroll infinito, toast/footer)
// - Botón "Ocultar y siguiente" en errores
// ═══════════════════════════════════════════════════════════════

var MON = {
  checkMs:    30 * 60 * 1000,
  ocultosKey: 'cicCanalesOcultos',
  statusKey:  'cicCanalStatus',
  urlCacheMs: 10 * 60 * 1000,
  fetchTimeoutMs: 4500,
};

var canalesOcultos = {};
var canalStatus    = {};
var GITHUB_RAW     = 'https://raw.githubusercontent.com/appcml/CIC-TV/main/';
var _urlCheckCache = {}; // url -> { ok, upgraded, reason, ts }

// ════════════════════════════════════
// UTILIDADES DE URL + VALIDACIÓN FETCH CON TIMEOUT
// ════════════════════════════════════
function esIpPuraMon(url) {
  return /^https?:\/\/\d+\.\d+\.\d+\.\d+/i.test((url || '').trim());
}

function convertirHttpAHttps(url) {
  var u = String(url || '').trim();
  if (!/^http:\/\//i.test(u)) return u;
  if (esIpPuraMon(u)) return u; // Una IP numérica pura no tiene certificado SSL válido
  return 'https://' + u.slice(7);
}

/**
 * Valida si una URL es accesible usando fetch con AbortController + timeout.
 * - Intenta primero mode: 'cors' para detectar errores HTTP reales (404, 403, 500).
 * - Si el servidor no envía cabeceras CORS (TypeError), hace un fallback rápido
 *   con mode: 'no-cors' para confirmar conectividad TCP/TLS/HTTP.
 */
async function validarUrlConTimeout(url, timeoutMs) {
  var ms = timeoutMs || MON.fetchTimeoutMs;
  var target = String(url || '').trim();
  if (!/^https?:\/\//i.test(target)) {
    return { ok: false, status: 0, reason: 'invalid-url' };
  }

  var ahora = Date.now();
  var cached = _urlCheckCache[target];
  if (cached && (ahora - cached.ts) < MON.urlCacheMs) {
    return cached;
  }

  async function intentar(mode, method) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function() {
      if (ctrl) ctrl.abort();
    }, ms);
    try {
      var opts = {
        method: method,
        mode: mode,
        cache: 'no-store',
        redirect: 'follow',
      };
      if (method === 'GET' && mode === 'cors') {
        opts.headers = { 'Range': 'bytes=0-1024' };
      }
      if (ctrl) opts.signal = ctrl.signal;
      var res = await fetch(target, opts);
      clearTimeout(timer);
      return res;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  var resultado;
  try {
    var res = await intentar('cors', 'GET');
    if (res && (res.ok || res.status === 206 || res.status === 304)) {
      resultado = { ok: true, status: res.status, reason: 'cors-ok', ts: ahora };
    } else {
      resultado = { ok: false, status: res ? res.status : 0, reason: 'http-' + (res ? res.status : 0), ts: ahora };
    }
  } catch (err) {
    if (err && err.name === 'AbortError') {
      resultado = { ok: false, status: 0, reason: 'timeout', ts: ahora };
    } else {
      // Probable bloqueo CORS en servidor válido -> verificar conectividad con no-cors
      try {
        var resNoCors = await intentar('no-cors', 'GET');
        if (resNoCors && resNoCors.type === 'opaque') {
          resultado = { ok: true, status: 0, reason: 'opaque-reachable', ts: ahora };
        } else {
          resultado = { ok: false, status: 0, reason: 'unreachable', ts: ahora };
        }
      } catch (err2) {
        var rsn = (err2 && err2.name === 'AbortError') ? 'timeout' : 'network-error';
        resultado = { ok: false, status: 0, reason: rsn, ts: ahora };
      }
    }
  }

  _urlCheckCache[target] = resultado;
  return resultado;
}

/**
 * Convierte automáticamente HTTP -> HTTPS (cuando el host no es una IP numérica)
 * y valida con fetch + timeout si el enlace es accesible antes de reproducirlo.
 */
async function convertirYValidarHttps(url, timeoutMs) {
  var original = String(url || '').trim();
  if (!original) return { url: '', upgraded: false, accessible: false, reason: 'empty' };

  if (/^http:\/\//i.test(original)) {
    if (!esIpPuraMon(original)) {
      var httpsUrl = convertirHttpAHttps(original);
      var checkHttps = await validarUrlConTimeout(httpsUrl, timeoutMs || 3800);
      if (checkHttps.ok) {
        monLog('HTTP -> HTTPS verificado: ' + httpsUrl.slice(0, 60));
        return {
          url: httpsUrl,
          originalUrl: original,
          upgraded: true,
          accessible: true,
          reason: checkHttps.reason
        };
      }
      monLog('HTTPS no accesible (' + checkHttps.reason + '), manteniendo fallback HTTP: ' + original.slice(0, 55));
      return {
        url: original,
        originalUrl: original,
        upgraded: false,
        accessible: false,
        reason: 'https-failed-' + checkHttps.reason
      };
    }
    return {
      url: original,
      originalUrl: original,
      upgraded: false,
      accessible: null,
      reason: 'raw-ip-no-ssl'
    };
  }

  var check = await validarUrlConTimeout(original, timeoutMs || MON.fetchTimeoutMs);
  return {
    url: original,
    originalUrl: original,
    upgraded: false,
    accessible: check.ok,
    reason: check.reason
  };
}

// Exponer utilidades globalmente para index.html y consola
window.convertirHttpAHttps   = convertirHttpAHttps;
window.validarUrlConTimeout  = validarUrlConTimeout;
window.convertirYValidarHttps = convertirYValidarHttps;

// ════════════════════════════════════
// DETECTOR DE ENLACES CAÍDOS (CICLinkGuard) — TV, Radio, Cine, Series
// Persiste fallos en localStorage con TTL de 24 h para reintentar más adelante
// ════════════════════════════════════
var CIC_DEAD_KEY = 'cicLinksCaidos';
var CIC_DEAD_TTL = 24 * 60 * 60 * 1000;
var _deadLinks = {};
try { _deadLinks = JSON.parse(localStorage.getItem(CIC_DEAD_KEY) || '{}'); } catch(e) { _deadLinks = {}; }

function _guardarDeadLinks() {
  try { localStorage.setItem(CIC_DEAD_KEY, JSON.stringify(_deadLinks)); } catch(e) {}
}

function _normDeadKey(url) {
  return String(url || '').trim().toLowerCase();
}

var CICLinkGuard = {
  marcarCaido: function(url, reason) {
    var k = _normDeadKey(url);
    if (!k) return;
    _deadLinks[k] = { reason: String(reason || 'offline'), ts: Date.now() };
    _guardarDeadLinks();
  },
  marcarOk: function(url) {
    var k = _normDeadKey(url);
    if (!k || !_deadLinks[k]) return;
    delete _deadLinks[k];
    _guardarDeadLinks();
  },
  estaCaido: function(url) {
    var k = _normDeadKey(url);
    var entry = _deadLinks[k];
    if (!entry) return null;
    if ((Date.now() - (entry.ts || 0)) > CIC_DEAD_TTL) {
      delete _deadLinks[k];
      _guardarDeadLinks();
      return null;
    }
    return entry;
  },
  totalCaidos: function() {
    var n = 0;
    var now = Date.now();
    Object.keys(_deadLinks).forEach(function(k) {
      if ((now - (_deadLinks[k].ts || 0)) <= CIC_DEAD_TTL) n++;
      else delete _deadLinks[k];
    });
    return n;
  },
  limpiarCaidos: function() {
    _deadLinks = {};
    try { localStorage.removeItem(CIC_DEAD_KEY); } catch(e) {}
    _urlCheckCache = {};
  },
  verificarLote: async function(items, getUrl, onProgress, onDone) {
    var total = items.length;
    var done = 0;
    var dead = 0;
    var idx = 0;
    var concurrency = 6;

    async function worker() {
      while (idx < total) {
        var curIdx = idx++;
        var it = items[curIdx];
        var url = getUrl(it);
        var ok = false;
        var reason = 'offline';
        if (url && /^https?:\/\//i.test(url)) {
          var isVod = /\.(mp4|webm|mkv|mov)(\?|#|$)/i.test(url);
          var checkUrl = /^http:\/\//i.test(url) && !esIpPuraMon(url) ? convertirHttpAHttps(url) : url;
          var res = await validarUrlConTimeout(checkUrl, isVod ? 4200 : 3500);
          ok = !!res.ok;
          reason = res.reason || 'offline';
          if (ok) CICLinkGuard.marcarOk(url);
          else { CICLinkGuard.marcarCaido(url, reason); dead++; }
        } else {
          CICLinkGuard.marcarCaido(url, 'invalid');
          dead++;
        }
        done++;
        if (typeof onProgress === 'function') onProgress(done, total, it, ok, reason, dead);
      }
    }

    var workers = [];
    for (var w = 0; w < concurrency; w++) workers.push(worker());
    await Promise.all(workers);
    if (typeof onDone === 'function') onDone(total, dead);
    return { total: total, dead: dead };
  }
};
window.CICLinkGuard = CICLinkGuard;

// ════════════════════════════════════
// NORMALIZACIÓN Y RESCATE HTTP -> HTTPS
// ════════════════════════════════════
function normalizarNombreMon(name) {
  if (!name) return '';
  var n = String(name).toLowerCase()
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\([^\)]*\)/g, ' ')
    .replace(/\b(1080p|720p|480p|360p|fhd|uhd|4k|hd|sd)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '');
  return n.length >= 4 ? n : '';
}

function esCanalReproducible(ch) {
  if (!ch || !ch.url || !ch.name) return false;
  var u = String(ch.url).trim().toLowerCase();
  var n = String(ch.name).toLowerCase();
  if (!/^https?:\/\//.test(u)) return false;
  if (ch.vivo === false) return false;
  if ((ch.fallos || 0) >= 2) return false;
  if (n.indexOf('[geo-blocked]') !== -1 || n.indexOf('[not 24/7]') !== -1 || n.indexOf('[offline]') !== -1) return false;
  if (/(:8000\/play\/|:9005\/play\/|:2000\/play\/|:4000\/play\/|:2080\/cdn2\/|token=4444|megogo\.xyz|\[cachebuster\])/.test(u)) return false;
  return true;
}

function puntajeCanal(ch) {
  var u = ((ch && ch.url) || '').toLowerCase();
  var pts = 0;
  if (u.indexOf('https://') === 0) pts += 6;
  if (/jmp2\.uk|amagi\.tv|wurl\.tv|ottera\.tv|tubi\.io|pluto\.tv|akamaized\.net|cloudfront\.net|rtve\.es|france24/.test(u)) pts += 4;
  if (/^(CL|MX|AR|CO|PE|ES|EC|VE|UY|PY|BO|DO|CR|PA|GT|HN|SV|NI|CU|PR)$/i.test(ch.co || '')) pts += 2;
  return pts;
}

function buscarEquivalentesHttps(ch) {
  var key = normalizarNombreMon(ch.name);
  if (!key || typeof allTV === 'undefined') return [];
  var co = (ch.co || '').toUpperCase();
  var matches = [];
  for (var i = 0; i < allTV.length; i++) {
    var cand = allTV[i];
    if (!cand || !cand.url || cand.url === ch.url) continue;
    if (cand.url.toLowerCase().indexOf('https://') !== 0) continue;
    if (normalizarNombreMon(cand.name) !== key) continue;
    if (co && cand.co && cand.co.toUpperCase() !== co) continue;
    matches.push(cand);
  }
  matches.sort(function(a, b) { return puntajeCanal(b) - puntajeCanal(a); });
  return matches.map(function(m) { return m.url; });
}

function prepararCanalParaReproducir(ch) {
  if (!ch || !ch.url || ch.type === 'radio' || ch.type === 'movie' || ch.type === 'series') return ch;
  var original = ch._urlOriginal || ch.url;
  ch._urlOriginal = original;

  var candidatos = [];
  var agregados = {};
  function addUrl(u) {
    if (!u || agregados[u]) return;
    if (typeof urlsIntentadas !== 'undefined' && Array.isArray(urlsIntentadas) && urlsIntentadas.indexOf(u) !== -1) return;
    agregados[u] = true;
    candidatos.push(u);
  }

  if (/^http:\/\//i.test(original)) {
    var eqHttps = buscarEquivalentesHttps(ch);
    for (var i = 0; i < eqHttps.length; i++) addUrl(eqHttps[i]);

    if (!esIpPuraMon(original)) {
      addUrl(convertirHttpAHttps(original));
    }

    addUrl(original);
  } else {
    addUrl(original);
    if (Array.isArray(ch.urls)) {
      for (var j = 0; j < ch.urls.length; j++) addUrl(ch.urls[j]);
    }
  }

  if (candidatos.length) {
    ch.url = candidatos[0];
    ch._urlActual = candidatos[0];
    ch.urls = candidatos;
  }
  return ch;
}

// ════════════════════════════════════
// ESTILOS MÓVIL + BUSCADOR + FOOTER/TOAST + BOTÓN OCULTAR
// ════════════════════════════════════
function inyectarMejorasUI() {
  if (!document.getElementById('cic-mobile-fix-style')) {
    var st = document.createElement('style');
    st.id = 'cic-mobile-fix-style';
    st.textContent = [
      'html, body { max-width: 100vw !important; overflow-x: hidden !important; }',
      '.sw { position: relative !important; }',
      '#cic-search-clear { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.12); border: none; color: #ccc; width: 22px; height: 22px; border-radius: 50%; cursor: pointer; font-size: 12px; display: none; align-items: center; justify-content: center; line-height: 1; z-index: 3; }',
      '#cic-search-clear.vis { display: flex; }',
      /* Evitar que toast quede tapado por el footer */
      '.toast { bottom: 38px !important; z-index: 9999 !important; max-width: 92vw !important; text-align: center !important; }',
      /* Quitar fondo gris/icono feo en WebView Android mientras carga */
      '#vp { background: #000 !important; }',
      'footer { padding: 4px 10px !important; gap: 10px !important; flex-wrap: nowrap !important; }',
      '@media (max-width: 600px) {',
      '  header { flex-wrap: wrap !important; height: auto !important; min-height: 48px !important; padding: 6px 8px !important; gap: 6px !important; max-width: 100vw !important; box-sizing: border-box !important; }',
      '  .sw { order: 3 !important; flex: 1 1 100% !important; width: 100% !important; min-width: 0 !important; }',
      '  #search { width: 100% !important; min-height: 36px !important; font-size: 14px !important; padding: 8px 34px 8px 32px !important; box-sizing: border-box !important; }',
      '  .hbts { margin-left: auto !important; gap: 4px !important; flex-wrap: nowrap !important; overflow-x: auto !important; scrollbar-width: none !important; }',
      '  .hbts::-webkit-scrollbar { display: none !important; }',
      '  .hbt { width: auto !important; min-width: 28px !important; height: 29px !important; padding: 0 7px !important; font-size: 11px !important; flex-shrink: 0 !important; }',
      '  .body, main, .player-zone, .player-col, .bottom-zone, .fbar-wrap, .grid-zone { max-width: 100% !important; overflow-x: hidden !important; }',
      '  .grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 6px !important; padding: 6px 8px 110px !important; width: 100% !important; box-sizing: border-box !important; }',
      '  .card { min-width: 0 !important; width: 100% !important; }',
      '  footer { font-size: 9px !important; gap: 8px !important; padding: 3px 6px !important; }',
      '  footer a, footer span { font-size: 9px !important; white-space: nowrap !important; }',
      '}'
    ].join('\n');
    document.head.appendChild(st);
  }

  var searchInp = document.getElementById('search');
  if (searchInp && searchInp.parentNode && !document.getElementById('cic-search-clear')) {
    var clr = document.createElement('button');
    clr.id = 'cic-search-clear';
    clr.type = 'button';
    clr.title = 'Limpiar búsqueda';
    clr.textContent = '✕';
    clr.onclick = function() {
      searchInp.value = '';
      clr.classList.remove('vis');
      if (typeof doSearch === 'function') doSearch();
      searchInp.focus();
    };
    searchInp.parentNode.appendChild(clr);
    searchInp.addEventListener('input', function() {
      clr.classList.toggle('vis', searchInp.value.length > 0);
    });
  }

  var erBtns = document.querySelector('#er .ebtns');
  if (erBtns && !document.getElementById('cic-hide-next-btn')) {
    var btnOcultar = document.createElement('button');
    btnOcultar.id = 'cic-hide-next-btn';
    btnOcultar.className = 'skip';
    btnOcultar.textContent = '🚫 Ocultar y siguiente';
    btnOcultar.onclick = function() { ocultarCanalActualYSiguiente(); };
    erBtns.appendChild(btnOcultar);
  }
}

function ocultarCanalActualYSiguiente() {
  if (typeof curCh !== 'undefined' && curCh) {
    var key = curCh.id || curCh.url;
    canalesOcultos[key] = true;
    guardarStatus();
    if (typeof allTV !== 'undefined') {
      allTV = allTV.filter(function(c) { return (c.id || c.url) !== key; });
    }
    if (typeof showToast === 'function') showToast('🚫 Canal ocultado');
    if (typeof applyFilter === 'function') applyFilter();
    if (typeof renderSideList === 'function' && !window.isFavMode) renderSideList();
    if (typeof updateAll === 'function') updateAll();
  }
  if (typeof nextCh === 'function') nextCh();
}

// ════════════════════════════════════
// GRID CON SCROLL INFINITO (SIN LÍMITE 80/300)
// ════════════════════════════════════
function instalarGridInfinito() {
  var BATCH_SIZE = 120;
  var renderedCount = 0;

  function buildCardHTML(ch, isR) {
    var isFav  = (typeof favs !== 'undefined') && favs.indexOf(ch.id) !== -1;
    var isPlay = (typeof gridActive !== 'undefined') && gridActive && gridActive.id === ch.id;
    var pc = isPlay ? (isR ? ' rplaying' : ' playing') : '';
    var dc = isR ? ' rd' : '';
    var fc = isR ? ' rfb' : '';
    var fb = isR ? '📻' : (ch.name || 'TV').slice(0, 3).toUpperCase();
    var safeName = String(ch.name || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    var logoHtml = ch.logo
      ? '<img class="clogo" src="' + ch.logo + '" alt="' + safeName + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + fc + '\',\'' + fb + '\')">'
      : '<div class="cfb' + fc + '">' + fb + '</div>';
    var coFlag = ch.co ? ' &middot; ' + ((typeof CFLAGS !== 'undefined' && CFLAGS[ch.co]) || '') + ch.co : '';
    var favHTML = '<button class="favbtn' + (isFav ? ' on' : '') + '" onclick="toggleFav(event,\'' + ch.id + '\')">' + (isFav ? '⭐' : '☆') + '</button>';
    return '<div class="card' + pc + '" onclick="playFromGrid(\'' + ch.id + '\')" id="cd-' + ch.id + '">'
      + logoHtml
      + '<div class="ldot' + dc + '"></div>'
      + '<div class="cinfo"><div class="cname" title="' + safeName + '">' + safeName + '</div>'
      + '<div class="ccat">' + (ch.cat || 'General') + coFlag + '</div></div>'
      + favHTML + '</div>';
  }

  function appendNextBatch() {
    var grid = document.getElementById('grid');
    if (!grid || typeof filtered === 'undefined') return;
    if (renderedCount >= filtered.length) return;

    var oldBtn = document.getElementById('cic-load-more-wrap');
    if (oldBtn && oldBtn.parentNode) oldBtn.parentNode.removeChild(oldBtn);

    var isR = (typeof curMode !== 'undefined') && curMode === 'radio';
    var end = Math.min(renderedCount + BATCH_SIZE, filtered.length);
    var html = '';
    for (var i = renderedCount; i < end; i++) {
      html += buildCardHTML(filtered[i], isR);
    }
    grid.insertAdjacentHTML('beforeend', html);
    renderedCount = end;

    if (renderedCount < filtered.length) {
      var wrap = document.createElement('div');
      wrap.id = 'cic-load-more-wrap';
      wrap.style.cssText = 'grid-column:1/-1;text-align:center;padding:12px 8px;';
      wrap.innerHTML = '<button type="button" style="background:var(--bg3);color:var(--text);border:1px solid var(--border);padding:8px 16px;border-radius:16px;font-size:12px;cursor:pointer;">⬇ Mostrar más (' + renderedCount + ' de ' + filtered.length + ')</button>';
      wrap.querySelector('button').onclick = function() { appendNextBatch(); };
      grid.appendChild(wrap);
    }
  }

  window.renderGrid = function() {
    var grid = document.getElementById('grid');
    if (!grid) return;
    if (typeof filtered === 'undefined' || !filtered.length) {
      grid.innerHTML = '<div class="empty">📭 Sin resultados</div>';
      renderedCount = 0;
      return;
    }
    grid.innerHTML = '';
    renderedCount = 0;
    appendNextBatch();
  };

  var gz = document.querySelector('.grid-zone');
  if (gz && !gz._cicInfiniteBound) {
    gz._cicInfiniteBound = true;
    gz.addEventListener('scroll', function() {
      if (gz.scrollTop + gz.clientHeight >= gz.scrollHeight - 280) {
        appendNextBatch();
      }
    }, { passive: true });
  }
}

// ════════════════════════════════════
// HOOKS SOBRE playVideo Y showErr
// ════════════════════════════════════
function instalarHooksReproductor() {
  if (typeof window.showErr === 'function' && !window.showErr._cicWrapped) {
    var origShowErr = window.showErr;
    window.showErr = function() {
      if (typeof curCh !== 'undefined' && curCh && curCh.url) {
        CICLinkGuard.marcarCaido(curCh.url, 'playback-error');
        if (typeof showToast === 'function' && (curCh.type === 'movie' || curCh.type === 'series')) {
          showToast('⚠️ Enlace caído detectado');
        }
      }
      var res = origShowErr.apply(this, arguments);
      if (typeof intentosReemplazo !== 'undefined' && intentosReemplazo === 0) {
        guardarStatus();
      }
      return res;
    };
    window.showErr._cicWrapped = true;
  }

  if (typeof window.playVideo === 'function' && !window.playVideo._cicWrapped) {
    var origPlayVideo = window.playVideo;
    window.playVideo = function(ch) {
      var preparado = prepararCanalParaReproducir(ch);
      return origPlayVideo.call(this, preparado);
    };
    window.playVideo._cicWrapped = true;
  }

  var vp = document.getElementById('vp');
  if (vp && !vp._cicGuardBound) {
    vp._cicGuardBound = true;
    vp.addEventListener('playing', function() {
      if (typeof curCh !== 'undefined' && curCh && curCh.url) CICLinkGuard.marcarOk(curCh.url);
    });
  }

  var ap = document.getElementById('ap');
  if (ap && !ap._cicGuardBound) {
    ap._cicGuardBound = true;
    ap.addEventListener('playing', function() {
      if (typeof curCh !== 'undefined' && curCh && curCh.url) CICLinkGuard.marcarOk(curCh.url);
    });
    ap.addEventListener('error', function() {
      if (!ap.src || ap.src === window.location.href) return;
      if (typeof curCh !== 'undefined' && curCh && curCh.type === 'radio') {
        CICLinkGuard.marcarCaido(curCh.url, 'radio-error');
        if (typeof showToast === 'function') showToast('⚠️ Radio caída: ' + curCh.name);
      }
    });
  }
}

// ════════════════════════════════════
// ARRANQUE
// ════════════════════════════════════
function iniciarMonitor() {
  if (window._cicMonitorIniciado) return;
  window._cicMonitorIniciado = true;

  try { canalesOcultos = JSON.parse(localStorage.getItem(MON.ocultosKey) || '{}'); } catch(e) { canalesOcultos = {}; }
  try { canalStatus    = JSON.parse(localStorage.getItem(MON.statusKey)  || '{}'); } catch(e) { canalStatus = {}; }

  inyectarMejorasUI();
  instalarGridInfinito();
  instalarHooksReproductor();

  setTimeout(function() {
    aplicarOcultos();
    cargarTodosLosCanales();
    cargarRadiosJSON();

    setInterval(function() {
      cargarTodosLosCanales();
      cargarRadiosJSON();
    }, MON.checkMs);
  }, 1500);
}

if (document.readyState === 'complete') {
  iniciarMonitor();
} else {
  window.addEventListener('load', iniciarMonitor);
}

// ════════════════════════════════════
// CARGAR TODOS LOS CANALES (local primero, luego GitHub)
// ════════════════════════════════════
async function fetchListaJson(nombre) {
  try {
    var rLocal = await fetch('./' + nombre, { cache: 'no-store', headers: { 'Accept': 'application/json' } });
    if (rLocal.ok) return await rLocal.json();
  } catch (e) {}
  var rGit = await fetch(GITHUB_RAW + nombre, { cache: 'no-store', headers: { 'Accept': 'application/json' } });
  if (rGit.ok) return await rGit.json();
  return null;
}

async function cargarTodosLosCanales() {
  var urls  = new Set(allTV.map(function(c){ return c.url; }));
  var total = 0;

  try {
    var data = window._LITE_MODE ? null : await fetchListaJson('canales.json');
    if (data) {
      var lista = data.canales || [];
      lista.forEach(function(ch) {
        if (!esCanalReproducible(ch)) return;
        var key = ch.id || ch.url;
        if (canalesOcultos[key] || canalesOcultos[ch.url]) return;
        if (urls.has(ch.url)) return;
        ch.type = ch.type || 'tv';
        allTV.push(ch);
        urls.add(ch.url);
        total++;
      });
      monLog('canales.json: ' + total + ' canales cargados');
    }
  } catch(e) {
    monLog('Error canales.json: ' + e.message);
  }

  if (typeof allTV !== 'undefined' && allTV.length) {
    allTV = allTV.filter(function(ch) {
      var key = ch.id || ch.url;
      if (canalesOcultos[key] || canalesOcultos[ch.url]) return false;
      return esCanalReproducible(ch);
    });
    allTV.sort(function(a, b) {
      return puntajeCanal(b) - puntajeCanal(a);
    });
  }

  if (total > 0) {
    if (typeof updateAll      === 'function') setTimeout(updateAll, 150);
    if (typeof applyFilter    === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) setTimeout(applyFilter, 200);
    if (typeof renderSideList === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) setTimeout(renderSideList, 250);
    if (typeof showToast      === 'function') showToast('📡 ' + allTV.length + ' canales listos');
    if ((window.isFavMode || window._favPendingRefresh) && typeof showFavs === 'function') {
      window._favPendingRefresh = false;
      setTimeout(showFavs, 400);
    }
  }
}

function cargarCanalesJSON() { return cargarTodosLosCanales(); }

// ════════════════════════════════════
// CARGAR radios.json
// ════════════════════════════════════
async function cargarRadiosJSON() {
  try {
    var data = window._LITE_MODE ? null : await fetchListaJson('radios.json');
    if (!data || !data.radios || !data.radios.length) return;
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
      monLog(agregadas + ' radios nuevas cargadas');
      if (typeof updateAll === 'function') setTimeout(updateAll, 200);
      if (typeof applyFilter === 'function' && typeof curMode !== 'undefined' && curMode === 'radio') setTimeout(applyFilter, 250);
      if ((window.isFavMode || window._favPendingRefresh) && typeof showFavs === 'function') {
        window._favPendingRefresh = false;
        setTimeout(showFavs, 400);
      }
    }
  } catch(e) { monLog('radios.json: ' + e.message); }
}

// ════════════════════════════════════
// APLICAR OCULTOS AL INICIO
// ════════════════════════════════════
function aplicarOcultos() {
  if (!Object.keys(canalesOcultos).length) return;
  var antes = allTV.length;
  allTV = allTV.filter(function(c) {
    return !canalesOcultos[c.id || c.url] && !canalesOcultos[c.url];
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
        if (typeof applyFilter    === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) applyFilter();
        if (typeof renderSideList === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) renderSideList();
        if (typeof updateAll      === 'function') updateAll();
      }, 400);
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
    'Noticias':       'https://iptv-org.github.io/iptv/categories/news.m3u',
    'Deportes':       'https://iptv-org.github.io/iptv/categories/sports.m3u',
    'Películas':      'https://iptv-org.github.io/iptv/categories/movies.m3u',
    'Música':         'https://iptv-org.github.io/iptv/categories/music.m3u',
    'Infantil':       'https://iptv-org.github.io/iptv/categories/kids.m3u',
    'Documentales':   'https://iptv-org.github.io/iptv/categories/documentary.m3u',
    'Entretenimiento':'https://iptv-org.github.io/iptv/categories/entertainment.m3u',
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
      if (c.url.toLowerCase().indexOf('https://') !== 0) return false;
      var cn = c.name.toLowerCase();
      return palabras.some(function(p){ return cn.indexOf(p) !== -1; });
    });
    if (match) {
      allTV.unshift({ id:(ch.id||'x')+'_alt', name:ch.name, cat:ch.cat, co:ch.co, type:ch.type||'tv', logo:ch.logo||match.logo||'', url:match.url });
      monLog('Reemplazo HTTPS: ' + ch.name);
      if (typeof applyFilter    === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) setTimeout(applyFilter, 180);
      if (typeof renderSideList === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) setTimeout(renderSideList, 200);
      if (typeof updateAll      === 'function') setTimeout(updateAll, 250);
      if (typeof showToast      === 'function') showToast('✅ Señal HTTPS encontrada: ' + ch.name);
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
  CICLinkGuard.limpiarCaidos();
  localStorage.removeItem(MON.ocultosKey);
  localStorage.removeItem(MON.statusKey);
  console.log('[Monitor] Reset OK — recarga');
};
window.cicRecargarCanales = function() { cargarTodosLosCanales(); cargarRadiosJSON(); };
window.cicVerificarEnlacesVisibles = async function() {
  if (window.CICCatalogo && window.CICCatalogo.estaActivo()) {
    if (typeof window.CICCatalogo.verificarVisibles === 'function') return window.CICCatalogo.verificarVisibles();
    return;
  }
  if (typeof filtered === 'undefined' || !Array.isArray(filtered) || !filtered.length) return;
  var lote = filtered.slice(0, 24);
  if (typeof showToast === 'function') showToast('🔍 Verificando ' + lote.length + ' enlaces...');
  var res = await CICLinkGuard.verificarLote(lote, function(c) { return c.url; }, function(done, total, it, ok) {
    if (!ok) {
      var k = it.id || it.url;
      if (canalStatus) canalStatus[k] = { fallos: 3, vivo: false };
    }
  });
  guardarStatus();
  if (typeof showToast === 'function') showToast('✅ Listo: ' + (res.total - res.dead) + ' ok · ⚠️ ' + res.dead + ' caídos');
};
