function _regenerator() {
/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */var e,t,r = "function" == typeof Symbol ? Symbol : {},n = r.iterator || "@@iterator",o = r.toStringTag || "@@toStringTag";function i(r, n, o, i) {var c = n && n.prototype instanceof Generator ? n : Generator,u = Object.create(c.prototype);return _regeneratorDefine2(u, "_invoke", function (r, n, o) {var i,c,u,f = 0,p = o || [],y = !1,G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) {return i = t, c = 0, u = e, G.n = r, a;} };function d(r, n) {for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) {var o,i = p[t],d = G.p,l = i[2];r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0));}if (o || r > 1) return a;throw y = !0, n;}return function (o, p, l) {if (f > 1) throw TypeError("Generator is already running");for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) {i || (c ? (c > 1 && (G.n = c < 3 ? -1 : u), d(c, u)) : G.v = u);try {if (f = 2, i) {if (c || (o = "next"), t = i[o]) {if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object");if (!t.done) return t;u = t.value, c < 2 && (c = 0);} else 1 === c && (t = i.return) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1);i = e;} else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break;} catch (t) {i = e, c = 1, u = t;} finally {f = 1;}}return { value: t, done: y };};}(r, o, i), !0), u;}var a = {};function Generator() {}function GeneratorFunction() {}function GeneratorFunctionPrototype() {}t = Object.getPrototypeOf;var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () {return this;}), t),u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c);function f(e) {return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e;}return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () {return this;}), _regeneratorDefine2(u, "toString", function () {return "[object Generator]";}), (_regenerator = function _regenerator() {return { w: i, m: f };})();}function _regeneratorDefine2(e, r, n, t) {var i = Object.defineProperty;try {i({}, "", {});} catch (e) {i = 0;}_regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) {function o(r, n) {_regeneratorDefine2(e, r, function (e) {return this._invoke(r, n, e);});}r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2));}, _regeneratorDefine2(e, r, n, t);}function asyncGeneratorStep(n, t, e, r, o, a, c) {try {var i = n[a](c),u = i.value;} catch (n) {return void e(n);}i.done ? t(u) : Promise.resolve(u).then(r, o);}function _asyncToGenerator(n) {return function () {var t = this,e = arguments;return new Promise(function (r, o) {var a = n.apply(t, e);function _next(n) {asyncGeneratorStep(a, r, o, _next, _throw, "next", n);}function _throw(n) {asyncGeneratorStep(a, r, o, _next, _throw, "throw", n);}_next(void 0);});};} // ═══════════════════════════════════════════════════════════════
// monitor.js — CIC TV v11
// - Conversión automática HTTP -> HTTPS + validación fetch con timeout
// - Carga completa sin perder canales HTTP + rescate por nombre
// - Mejoras móviles (buscador, 3 columnas, scroll infinito, toast/footer)
// - Botón "Ocultar y siguiente" en errores
// ═══════════════════════════════════════════════════════════════
var MON = {
  checkMs: 30 * 60 * 1000,
  ocultosKey: 'cicCanalesOcultos',
  statusKey: 'cicCanalStatus',
  urlCacheMs: 10 * 60 * 1000,
  fetchTimeoutMs: 4500
};

var canalesOcultos = {};
var canalStatus = {};
var GITHUB_RAW = 'https://raw.githubusercontent.com/appcml/CIC-TV/main/';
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
 */function
validarUrlConTimeout(_x, _x2) {return _validarUrlConTimeout.apply(this, arguments);}function _validarUrlConTimeout() {_validarUrlConTimeout = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee5(url, timeoutMs) {var ms, target, ahora, cached,












      intentar, _intentar, resultado, res, resNoCors, rsn, _t2, _t3;return _regenerator().w(function (_context5) {while (1) switch (_context5.p = _context5.n) {case 0:_intentar = function _intentar3() {_intentar = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee4(mode, method) {var ctrl, timer, opts, res, _t;return _regenerator().w(function (_context4) {while (1) switch (_context4.p = _context4.n) {case 0:
                    ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
                    timer = setTimeout(function () {
                      if (ctrl) ctrl.abort();
                    }, ms);_context4.p = 1;

                    opts = {
                      method: method,
                      mode: mode,
                      cache: 'no-store',
                      redirect: 'follow'
                    };
                    if (method === 'GET' && mode === 'cors') {
                      opts.headers = { 'Range': 'bytes=0-1024' };
                    }
                    if (ctrl) opts.signal = ctrl.signal;_context4.n = 2;return (
                      fetch(target, opts));case 2:res = _context4.v;
                    clearTimeout(timer);return _context4.a(2,
                    res);case 3:_context4.p = 3;
                    _t = _context4.v;
                    clearTimeout(timer);throw (
                      _t);case 4:return _context4.a(2);}}, _callee4, null, [[1, 3]]);}));return _intentar.apply(this, arguments);};intentar = function _intentar2(_x1, _x10) {return _intentar.apply(this, arguments);};ms = timeoutMs || MON.fetchTimeoutMs;target = String(url || '').trim();if (/^https?:\/\//i.test(target)) {_context5.n = 1;break;}return _context5.a(2, { ok: false, status: 0, reason: 'invalid-url' });case 1:ahora = Date.now();cached = _urlCheckCache[target];if (!(cached && ahora - cached.ts < MON.urlCacheMs)) {_context5.n = 2;break;}return _context5.a(2, cached);case 2:_context5.p = 2;_context5.n = 3;return (





            intentar('cors', 'GET'));case 3:res = _context5.v;
          if (res && (res.ok || res.status === 206 || res.status === 304)) {
            resultado = { ok: true, status: res.status, reason: 'cors-ok', ts: ahora };
          } else {
            resultado = { ok: false, status: res ? res.status : 0, reason: 'http-' + (res ? res.status : 0), ts: ahora };
          }_context5.n = 8;break;case 4:_context5.p = 4;
          _t2 = _context5.v;if (!(
          _t2 && _t2.name === 'AbortError')) {_context5.n = 5;break;}
          resultado = { ok: false, status: 0, reason: 'timeout', ts: ahora };_context5.n = 8;break;case 5:_context5.p = 5;_context5.n = 6;return (



            intentar('no-cors', 'GET'));case 6:resNoCors = _context5.v;
          if (resNoCors && resNoCors.type === 'opaque') {
            resultado = { ok: true, status: 0, reason: 'opaque-reachable', ts: ahora };
          } else {
            resultado = { ok: false, status: 0, reason: 'unreachable', ts: ahora };
          }_context5.n = 8;break;case 7:_context5.p = 7;
          _t3 = _context5.v;
          rsn = _t3 && _t3.name === 'AbortError' ? 'timeout' : 'network-error';
          resultado = { ok: false, status: 0, reason: rsn, ts: ahora };case 8:




          _urlCheckCache[target] = resultado;return _context5.a(2,
          resultado);}}, _callee5, null, [[5, 7], [2, 4]]);}));return _validarUrlConTimeout.apply(this, arguments);}


/**
 * Convierte automáticamente HTTP -> HTTPS (cuando el host no es una IP numérica)
 * y valida con fetch + timeout si el enlace es accesible antes de reproducirlo.
 */function
convertirYValidarHttps(_x3, _x4) {return _convertirYValidarHttps.apply(this, arguments);}function _convertirYValidarHttps() {_convertirYValidarHttps = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee6(url, timeoutMs) {var original, httpsUrl, checkHttps, check;return _regenerator().w(function (_context6) {while (1) switch (_context6.n) {case 0:
          original = String(url || '').trim();if (
          original) {_context6.n = 1;break;}return _context6.a(2, { url: '', upgraded: false, accessible: false, reason: 'empty' });case 1:if (!

          /^http:\/\//i.test(original)) {_context6.n = 5;break;}if (
          esIpPuraMon(original)) {_context6.n = 4;break;}
          httpsUrl = convertirHttpAHttps(original);_context6.n = 2;return (
            validarUrlConTimeout(httpsUrl, timeoutMs || 3800));case 2:checkHttps = _context6.v;if (!
          checkHttps.ok) {_context6.n = 3;break;}
          monLog('HTTP -> HTTPS verificado: ' + httpsUrl.slice(0, 60));return _context6.a(2,
          {
            url: httpsUrl,
            originalUrl: original,
            upgraded: true,
            accessible: true,
            reason: checkHttps.reason
          });case 3:

          monLog('HTTPS no accesible (' + checkHttps.reason + '), manteniendo fallback HTTP: ' + original.slice(0, 55));return _context6.a(2,
          {
            url: original,
            originalUrl: original,
            upgraded: false,
            accessible: false,
            reason: 'https-failed-' + checkHttps.reason
          });case 4:return _context6.a(2,

          {
            url: original,
            originalUrl: original,
            upgraded: false,
            accessible: null,
            reason: 'raw-ip-no-ssl'
          });case 5:_context6.n = 6;return (


            validarUrlConTimeout(original, timeoutMs || MON.fetchTimeoutMs));case 6:check = _context6.v;return _context6.a(2,
          {
            url: original,
            originalUrl: original,
            upgraded: false,
            accessible: check.ok,
            reason: check.reason
          });}}, _callee6);}));return _convertirYValidarHttps.apply(this, arguments);}


// Exponer utilidades globalmente para index.html y consola
window.convertirHttpAHttps = convertirHttpAHttps;
window.validarUrlConTimeout = validarUrlConTimeout;
window.convertirYValidarHttps = convertirYValidarHttps;

// ════════════════════════════════════
// DETECTOR DE ENLACES CAÍDOS (CICLinkGuard) — TV, Radio, Cine, Series
// Persiste fallos en localStorage con TTL de 24 h para reintentar más adelante
// ════════════════════════════════════
var CIC_DEAD_KEY = 'cicLinksCaidos';
var CIC_DEAD_TTL = 24 * 60 * 60 * 1000;
var _deadLinks = {};
try {_deadLinks = JSON.parse(localStorage.getItem(CIC_DEAD_KEY) || '{}');} catch (e) {_deadLinks = {};}

function _guardarDeadLinks() {
  try {localStorage.setItem(CIC_DEAD_KEY, JSON.stringify(_deadLinks));} catch (e) {}
}

function _normDeadKey(url) {
  return String(url || '').trim().toLowerCase();
}

var CICLinkGuard = {
  marcarCaido: function marcarCaido(url, reason) {
    var k = _normDeadKey(url);
    if (!k) return;
    _deadLinks[k] = { reason: String(reason || 'offline'), ts: Date.now() };
    _guardarDeadLinks();
  },
  marcarOk: function marcarOk(url) {
    var k = _normDeadKey(url);
    if (!k || !_deadLinks[k]) return;
    delete _deadLinks[k];
    _guardarDeadLinks();
  },
  estaCaido: function estaCaido(url) {
    var k = _normDeadKey(url);
    var entry = _deadLinks[k];
    if (!entry) return null;
    if (Date.now() - (entry.ts || 0) > CIC_DEAD_TTL) {
      delete _deadLinks[k];
      _guardarDeadLinks();
      return null;
    }
    return entry;
  },
  totalCaidos: function totalCaidos() {
    var n = 0;
    var now = Date.now();
    Object.keys(_deadLinks).forEach(function (k) {
      if (now - (_deadLinks[k].ts || 0) <= CIC_DEAD_TTL) n++;else
      delete _deadLinks[k];
    });
    return n;
  },
  limpiarCaidos: function limpiarCaidos() {
    _deadLinks = {};
    try {localStorage.removeItem(CIC_DEAD_KEY);} catch (e) {}
    _urlCheckCache = {};
  },
  verificarLote: function () {var _verificarLote = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2(items, getUrl, onProgress, onDone) {var total, done, dead, idx, concurrency,






        worker, _worker, workers, w;return _regenerator().w(function (_context2) {while (1) switch (_context2.n) {case 0:_worker = function _worker3() {_worker = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {var curIdx, it, url, ok, reason, isVod, checkUrl, res;return _regenerator().w(function (_context) {while (1) switch (_context.n) {case 0:if (!(
                      idx < total)) {_context.n = 4;break;}
                      curIdx = idx++;
                      it = items[curIdx];
                      url = getUrl(it);
                      ok = false;
                      reason = 'offline';if (!(
                      url && /^https?:\/\//i.test(url))) {_context.n = 2;break;}
                      isVod = /\.(mp4|webm|mkv|mov)(\?|#|$)/i.test(url);
                      checkUrl = /^http:\/\//i.test(url) && !esIpPuraMon(url) ? convertirHttpAHttps(url) : url;_context.n = 1;return (
                        validarUrlConTimeout(checkUrl, isVod ? 4200 : 3500));case 1:res = _context.v;
                      ok = !!res.ok;
                      reason = res.reason || 'offline';
                      if (ok) CICLinkGuard.marcarOk(url);else
                      {CICLinkGuard.marcarCaido(url, reason);dead++;}_context.n = 3;break;case 2:

                      CICLinkGuard.marcarCaido(url, 'invalid');
                      dead++;case 3:

                      done++;
                      if (typeof onProgress === 'function') onProgress(done, total, it, ok, reason, dead);_context.n = 0;break;case 4:return _context.a(2);}}, _callee);}));return _worker.apply(this, arguments);};worker = function _worker2() {return _worker.apply(this, arguments);};total = items.length;done = 0;dead = 0;idx = 0;concurrency = 6;



            workers = [];
            for (w = 0; w < concurrency; w++) workers.push(worker());_context2.n = 1;return (
              Promise.all(workers));case 1:
            if (typeof onDone === 'function') onDone(total, dead);return _context2.a(2,
            { total: total, dead: dead });}}, _callee2);}));function verificarLote(_x5, _x6, _x7, _x8) {return _verificarLote.apply(this, arguments);}return verificarLote;}()

};
window.CICLinkGuard = CICLinkGuard;

// ════════════════════════════════════
// NORMALIZACIÓN Y RESCATE HTTP -> HTTPS
// ════════════════════════════════════
function normalizarNombreMon(name) {
  if (!name) return '';
  var n = String(name).toLowerCase().
  replace(/\[[^\]]*\]/g, ' ').
  replace(/\([^\)]*\)/g, ' ').
  replace(/\b(1080p|720p|480p|360p|fhd|uhd|4k|hd|sd)\b/g, ' ').
  replace(/[^a-z0-9]/g, '');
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
  var u = (ch && ch.url || '').toLowerCase();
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
  matches.sort(function (a, b) {return puntajeCanal(b) - puntajeCanal(a);});
  return matches.map(function (m) {return m.url;});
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
    '}'].
    join('\n');
    document.head.appendChild(st);
  }

  var searchInp = document.getElementById('search');
  if (searchInp && searchInp.parentNode && !document.getElementById('cic-search-clear')) {
    var clr = document.createElement('button');
    clr.id = 'cic-search-clear';
    clr.type = 'button';
    clr.title = 'Limpiar búsqueda';
    clr.textContent = '✕';
    clr.onclick = function () {
      searchInp.value = '';
      clr.classList.remove('vis');
      if (typeof doSearch === 'function') doSearch();
      searchInp.focus();
    };
    searchInp.parentNode.appendChild(clr);
    searchInp.addEventListener('input', function () {
      clr.classList.toggle('vis', searchInp.value.length > 0);
    });
  }

  var erBtns = document.querySelector('#er .ebtns');
  if (erBtns && !document.getElementById('cic-hide-next-btn')) {
    var btnOcultar = document.createElement('button');
    btnOcultar.id = 'cic-hide-next-btn';
    btnOcultar.className = 'skip';
    btnOcultar.textContent = '🚫 Ocultar y siguiente';
    btnOcultar.onclick = function () {ocultarCanalActualYSiguiente();};
    erBtns.appendChild(btnOcultar);
  }
}

function ocultarCanalActualYSiguiente() {
  if (typeof curCh !== 'undefined' && curCh) {
    var key = curCh.id || curCh.url;
    canalesOcultos[key] = true;
    guardarStatus();
    if (typeof allTV !== 'undefined') {
      allTV = allTV.filter(function (c) {return (c.id || c.url) !== key;});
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
    var isFav = typeof favs !== 'undefined' && favs.indexOf(ch.id) !== -1;
    var isPlay = typeof gridActive !== 'undefined' && gridActive && gridActive.id === ch.id;
    var pc = isPlay ? isR ? ' rplaying' : ' playing' : '';
    var dc = isR ? ' rd' : '';
    var fc = isR ? ' rfb' : '';
    var fb = isR ? '📻' : (ch.name || 'TV').slice(0, 3).toUpperCase();
    var safeName = String(ch.name || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    var logoHtml = ch.logo ?
    '<img class="clogo" src="' + ch.logo + '" alt="' + safeName + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="imgFallback(this,\'' + fc + '\',\'' + fb + '\')">' :
    '<div class="cfb' + fc + '">' + fb + '</div>';
    var coFlag = ch.co ? ' &middot; ' + (typeof CFLAGS !== 'undefined' && CFLAGS[ch.co] || '') + ch.co : '';
    var favHTML = '<button class="favbtn' + (isFav ? ' on' : '') + '" onclick="toggleFav(event,\'' + ch.id + '\')">' + (isFav ? '⭐' : '☆') + '</button>';
    return '<div class="card' + pc + '" onclick="playFromGrid(\'' + ch.id + '\')" id="cd-' + ch.id + '">' +
    logoHtml +
    '<div class="ldot' + dc + '"></div>' +
    '<div class="cinfo"><div class="cname" title="' + safeName + '">' + safeName + '</div>' +
    '<div class="ccat">' + (ch.cat || 'General') + coFlag + '</div></div>' +
    favHTML + '</div>';
  }

  function appendNextBatch() {
    var grid = document.getElementById('grid');
    if (!grid || typeof filtered === 'undefined') return;
    if (renderedCount >= filtered.length) return;

    var oldBtn = document.getElementById('cic-load-more-wrap');
    if (oldBtn && oldBtn.parentNode) oldBtn.parentNode.removeChild(oldBtn);

    var isR = typeof curMode !== 'undefined' && curMode === 'radio';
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
      wrap.querySelector('button').onclick = function () {appendNextBatch();};
      grid.appendChild(wrap);
    }
  }

  window.renderGrid = function () {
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
    gz.addEventListener('scroll', function () {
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
    window.showErr = function () {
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
    window.playVideo = function (ch) {
      var preparado = prepararCanalParaReproducir(ch);
      return origPlayVideo.call(this, preparado);
    };
    window.playVideo._cicWrapped = true;
  }

  var vp = document.getElementById('vp');
  if (vp && !vp._cicGuardBound) {
    vp._cicGuardBound = true;
    vp.addEventListener('playing', function () {
      if (typeof curCh !== 'undefined' && curCh && curCh.url) CICLinkGuard.marcarOk(curCh.url);
    });
  }

  var ap = document.getElementById('ap');
  if (ap && !ap._cicGuardBound) {
    ap._cicGuardBound = true;
    ap.addEventListener('playing', function () {
      if (typeof curCh !== 'undefined' && curCh && curCh.url) CICLinkGuard.marcarOk(curCh.url);
    });
    ap.addEventListener('error', function () {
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

  try {canalesOcultos = JSON.parse(localStorage.getItem(MON.ocultosKey) || '{}');} catch (e) {canalesOcultos = {};}
  try {canalStatus = JSON.parse(localStorage.getItem(MON.statusKey) || '{}');} catch (e) {canalStatus = {};}

  inyectarMejorasUI();
  instalarGridInfinito();
  instalarHooksReproductor();

  setTimeout(function () {
    aplicarOcultos();
    cargarTodosLosCanales();
    cargarRadiosJSON();

    setInterval(function () {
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
function fetchListaJson(_x9) {return _fetchListaJson.apply(this, arguments);}function _fetchListaJson() {_fetchListaJson = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee7(nombre) {var rLocal, rGit, _t4;return _regenerator().w(function (_context7) {while (1) switch (_context7.p = _context7.n) {case 0:_context7.p = 0;_context7.n = 1;return (

            fetch('./' + nombre, { cache: 'no-store', headers: { 'Accept': 'application/json' } }));case 1:rLocal = _context7.v;if (!
          rLocal.ok) {_context7.n = 3;break;}_context7.n = 2;return rLocal.json();case 2:return _context7.a(2, _context7.v);case 3:_context7.n = 5;break;case 4:_context7.p = 4;
          _t4 = _context7.v;case 5:_context7.n = 6;return (
            fetch(GITHUB_RAW + nombre, { cache: 'no-store', headers: { 'Accept': 'application/json' } }));case 6:rGit = _context7.v;if (!
          rGit.ok) {_context7.n = 8;break;}_context7.n = 7;return rGit.json();case 7:return _context7.a(2, _context7.v);case 8:return _context7.a(2,
          null);}}, _callee7, null, [[0, 4]]);}));return _fetchListaJson.apply(this, arguments);}function


cargarTodosLosCanales() {return _cargarTodosLosCanales.apply(this, arguments);}function _cargarTodosLosCanales() {_cargarTodosLosCanales = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee8() {var urls, total, data, lista, _t5, _t6;return _regenerator().w(function (_context8) {while (1) switch (_context8.p = _context8.n) {case 0:
          urls = new Set(allTV.map(function (c) {return c.url;}));
          total = 0;_context8.p = 1;if (!


          window._LITE_MODE) {_context8.n = 2;break;}_t5 = null;_context8.n = 4;break;case 2:_context8.n = 3;return fetchListaJson('canales.json');case 3:_t5 = _context8.v;case 4:data = _t5;
          if (data) {
            lista = data.canales || [];
            lista.forEach(function (ch) {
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
          }_context8.n = 6;break;case 5:_context8.p = 5;
          _t6 = _context8.v;
          monLog('Error canales.json: ' + _t6.message);case 6:


          if (typeof allTV !== 'undefined' && allTV.length) {
            allTV = allTV.filter(function (ch) {
              var key = ch.id || ch.url;
              if (canalesOcultos[key] || canalesOcultos[ch.url]) return false;
              return esCanalReproducible(ch);
            });
            allTV.sort(function (a, b) {
              return puntajeCanal(b) - puntajeCanal(a);
            });
          }

          if (total > 0) {
            if (typeof updateAll === 'function') setTimeout(updateAll, 150);
            if (typeof applyFilter === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) setTimeout(applyFilter, 200);
            if (typeof renderSideList === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) setTimeout(renderSideList, 250);
            if (typeof showToast === 'function') showToast('📡 ' + allTV.length + ' canales listos');
            if ((window.isFavMode || window._favPendingRefresh) && typeof showFavs === 'function') {
              window._favPendingRefresh = false;
              setTimeout(showFavs, 400);
            }
          }case 7:return _context8.a(2);}}, _callee8, null, [[1, 5]]);}));return _cargarTodosLosCanales.apply(this, arguments);}


function cargarCanalesJSON() {return cargarTodosLosCanales();}

// ════════════════════════════════════
// CARGAR radios.json
// ════════════════════════════════════
function cargarRadiosJSON() {return _cargarRadiosJSON.apply(this, arguments);}function _cargarRadiosJSON() {_cargarRadiosJSON = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee9() {var data, urls, antes, agregadas, _t7, _t8;return _regenerator().w(function (_context9) {while (1) switch (_context9.p = _context9.n) {case 0:_context9.p = 0;if (!

          window._LITE_MODE) {_context9.n = 1;break;}_t7 = null;_context9.n = 3;break;case 1:_context9.n = 2;return fetchListaJson('radios.json');case 2:_t7 = _context9.v;case 3:data = _t7;if (!(
          !data || !data.radios || !data.radios.length)) {_context9.n = 4;break;}return _context9.a(2);case 4:
          urls = new Set(allRadio.map(function (r) {return r.url;}));
          antes = allRadio.length;
          data.radios.forEach(function (rd) {
            if (!rd.url || !rd.name) return;
            if (urls.has(rd.url)) return;
            rd.type = 'radio';
            allRadio.push(rd);
            urls.add(rd.url);
          });
          agregadas = allRadio.length - antes;
          if (agregadas > 0) {
            monLog(agregadas + ' radios nuevas cargadas');
            if (typeof updateAll === 'function') setTimeout(updateAll, 200);
            if (typeof applyFilter === 'function' && typeof curMode !== 'undefined' && curMode === 'radio') setTimeout(applyFilter, 250);
            if ((window.isFavMode || window._favPendingRefresh) && typeof showFavs === 'function') {
              window._favPendingRefresh = false;
              setTimeout(showFavs, 400);
            }
          }_context9.n = 6;break;case 5:_context9.p = 5;
          _t8 = _context9.v;monLog('radios.json: ' + _t8.message);case 6:return _context9.a(2);}}, _callee9, null, [[0, 5]]);}));return _cargarRadiosJSON.apply(this, arguments);}


// ════════════════════════════════════
// APLICAR OCULTOS AL INICIO
// ════════════════════════════════════
function aplicarOcultos() {
  if (!Object.keys(canalesOcultos).length) return;
  var antes = allTV.length;
  allTV = allTV.filter(function (c) {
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
    allTV = allTV.filter(function (c) {return (c.id || c.url) !== key;});
    monLog('Canal ocultado: ' + ch.name);
    guardarStatus();
    buscarAlternativaFondo(ch);
    if (!window._monRenderPending) {
      window._monRenderPending = true;
      setTimeout(function () {
        window._monRenderPending = false;
        if (typeof applyFilter === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) applyFilter();
        if (typeof renderSideList === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) renderSideList();
        if (typeof updateAll === 'function') updateAll();
      }, 400);
    }
  } else {
    guardarStatus();
  }
}

// ════════════════════════════════════
// BUSCAR ALTERNATIVA EN FONDO
// ════════════════════════════════════
function buscarAlternativaFondo(_x0) {return _buscarAlternativaFondo.apply(this, arguments);}function _buscarAlternativaFondo() {_buscarAlternativaFondo = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee0(ch) {var FUENTES_OK, nombre, palabras, urlFuente, r, candidatos, match, _t9, _t0;return _regenerator().w(function (_context0) {while (1) switch (_context0.p = _context0.n) {case 0:
          FUENTES_OK = {
            'Noticias': 'https://iptv-org.github.io/iptv/categories/news.m3u',
            'Deportes': 'https://iptv-org.github.io/iptv/categories/sports.m3u',
            'Películas': 'https://iptv-org.github.io/iptv/categories/movies.m3u',
            'Música': 'https://iptv-org.github.io/iptv/categories/music.m3u',
            'Infantil': 'https://iptv-org.github.io/iptv/categories/kids.m3u',
            'Documentales': 'https://iptv-org.github.io/iptv/categories/documentary.m3u',
            'Entretenimiento': 'https://iptv-org.github.io/iptv/categories/entertainment.m3u'
          };
          nombre = (ch.name || '').toLowerCase().replace(/\s*\([^)]*\)/g, '').trim();
          palabras = nombre.split(/\s+/).filter(function (p) {return p.length > 2;});if (
          palabras.length) {_context0.n = 1;break;}return _context0.a(2);case 1:
          urlFuente = FUENTES_OK[ch.cat] || (ch.co ? 'https://iptv-org.github.io/iptv/countries/' + ch.co.toLowerCase() + '.m3u' : null);if (
          urlFuente) {_context0.n = 2;break;}return _context0.a(2);case 2:_context0.p = 2;_context0.n = 3;return (

            fetch(urlFuente, { signal: AbortSignal.timeout(10000) }));case 3:r = _context0.v;if (
          r.ok) {_context0.n = 4;break;}return _context0.a(2);case 4:_t9 =
          parsearM3URapido;_context0.n = 5;return r.text();case 5:candidatos = _t9(_context0.v);
          match = candidatos.find(function (c) {
            if (!c.url || c.url === ch.url) return false;
            if (allTV.find(function (x) {return x.url === c.url;})) return false;
            if (c.url.toLowerCase().indexOf('https://') !== 0) return false;
            var cn = c.name.toLowerCase();
            return palabras.some(function (p) {return cn.indexOf(p) !== -1;});
          });
          if (match) {
            allTV.unshift({ id: (ch.id || 'x') + '_alt', name: ch.name, cat: ch.cat, co: ch.co, type: ch.type || 'tv', logo: ch.logo || match.logo || '', url: match.url });
            monLog('Reemplazo HTTPS: ' + ch.name);
            if (typeof applyFilter === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) setTimeout(applyFilter, 180);
            if (typeof renderSideList === 'function' && !window.isFavMode && (!window.CICCatalogo || !window.CICCatalogo.estaActivo())) setTimeout(renderSideList, 200);
            if (typeof updateAll === 'function') setTimeout(updateAll, 250);
            if (typeof showToast === 'function') showToast('✅ Señal HTTPS encontrada: ' + ch.name);
          }_context0.n = 7;break;case 6:_context0.p = 6;
          _t0 = _context0.v;monLog('Sin reemplazo: ' + ch.name);case 7:return _context0.a(2);}}, _callee0, null, [[2, 6]]);}));return _buscarAlternativaFondo.apply(this, arguments);}


function parsearM3URapido(txt) {
  var canales = [],cur = {};
  txt.split('\n').forEach(function (l) {
    l = l.trim();
    if (l.startsWith('#EXTINF')) {
      var nM = l.match(/tvg-name="([^"]*)"/);
      var lM = l.match(/tvg-logo="([^"]*)"/);
      cur = { name: nM ? nM[1] : l.split(',').pop().trim(), logo: lM ? lM[1] : '' };
    } else if (l && !l.startsWith('#') && cur.name) {
      cur.url = l;canales.push(Object.assign({}, cur));cur = {};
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
    localStorage.setItem(MON.statusKey, JSON.stringify(canalStatus));
  } catch (e) {}
}
function monLog(msg) {console.log('[Monitor] ' + msg);}

window.cicVerificarSalud = function () {monLog('TV: ' + allTV.length + ' | Radio: ' + allRadio.length);};
window.cicMostrarOcultos = function () {console.log('[Monitor] Ocultos:', Object.keys(canalesOcultos).length);};
window.cicResetearOcultos = function () {
  canalesOcultos = {};canalStatus = {};
  CICLinkGuard.limpiarCaidos();
  localStorage.removeItem(MON.ocultosKey);
  localStorage.removeItem(MON.statusKey);
  console.log('[Monitor] Reset OK — recarga');
};
window.cicRecargarCanales = function () {cargarTodosLosCanales();cargarRadiosJSON();};
window.cicVerificarEnlacesVisibles = /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3() {var lote, res;return _regenerator().w(function (_context3) {while (1) switch (_context3.n) {case 0:if (!(
        window.CICCatalogo && window.CICCatalogo.estaActivo())) {_context3.n = 2;break;}if (!(
        typeof window.CICCatalogo.verificarVisibles === 'function')) {_context3.n = 1;break;}return _context3.a(2, window.CICCatalogo.verificarVisibles());case 1:return _context3.a(2);case 2:if (!(


        typeof filtered === 'undefined' || !Array.isArray(filtered) || !filtered.length)) {_context3.n = 3;break;}return _context3.a(2);case 3:
        lote = filtered.slice(0, 24);
        if (typeof showToast === 'function') showToast('🔍 Verificando ' + lote.length + ' enlaces...');_context3.n = 4;return (
          CICLinkGuard.verificarLote(lote, function (c) {return c.url;}, function (done, total, it, ok) {
            if (!ok) {
              var k = it.id || it.url;
              if (canalStatus) canalStatus[k] = { fallos: 3, vivo: false };
            }
          }));case 4:res = _context3.v;
        guardarStatus();
        if (typeof showToast === 'function') showToast('✅ Listo: ' + (res.total - res.dead) + ' ok · ⚠️ ' + res.dead + ' caídos');case 5:return _context3.a(2);}}, _callee3);}));
