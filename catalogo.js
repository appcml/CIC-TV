function _regenerator() {
/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */var e,t,r = "function" == typeof Symbol ? Symbol : {},n = r.iterator || "@@iterator",o = r.toStringTag || "@@toStringTag";function i(r, n, o, i) {var c = n && n.prototype instanceof Generator ? n : Generator,u = Object.create(c.prototype);return _regeneratorDefine2(u, "_invoke", function (r, n, o) {var i,c,u,f = 0,p = o || [],y = !1,G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) {return i = t, c = 0, u = e, G.n = r, a;} };function d(r, n) {for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) {var o,i = p[t],d = G.p,l = i[2];r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0));}if (o || r > 1) return a;throw y = !0, n;}return function (o, p, l) {if (f > 1) throw TypeError("Generator is already running");for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) {i || (c ? (c > 1 && (G.n = c < 3 ? -1 : u), d(c, u)) : G.v = u);try {if (f = 2, i) {if (c || (o = "next"), t = i[o]) {if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object");if (!t.done) return t;u = t.value, c < 2 && (c = 0);} else 1 === c && (t = i.return) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1);i = e;} else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break;} catch (t) {i = e, c = 1, u = t;} finally {f = 1;}}return { value: t, done: y };};}(r, o, i), !0), u;}var a = {};function Generator() {}function GeneratorFunction() {}function GeneratorFunctionPrototype() {}t = Object.getPrototypeOf;var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () {return this;}), t),u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c);function f(e) {return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e;}return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () {return this;}), _regeneratorDefine2(u, "toString", function () {return "[object Generator]";}), (_regenerator = function _regenerator() {return { w: i, m: f };})();}function _regeneratorDefine2(e, r, n, t) {var i = Object.defineProperty;try {i({}, "", {});} catch (e) {i = 0;}_regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) {function o(r, n) {_regeneratorDefine2(e, r, function (e) {return this._invoke(r, n, e);});}r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2));}, _regeneratorDefine2(e, r, n, t);}function asyncGeneratorStep(n, t, e, r, o, a, c) {try {var i = n[a](c),u = i.value;} catch (n) {return void e(n);}i.done ? t(u) : Promise.resolve(u).then(r, o);}function _asyncToGenerator(n) {return function () {var t = this,e = arguments;return new Promise(function (r, o) {var a = n.apply(t, e);function _next(n) {asyncGeneratorStep(a, r, o, _next, _throw, "next", n);}function _throw(n) {asyncGeneratorStep(a, r, o, _next, _throw, "throw", n);}_next(void 0);});};} // ═══════════════════════════════════════════════════════════════
// catalogo.js — CIC TV (Catálogo de Películas y Series)
// Carga peliculas.json y series.json (local primero, luego GitHub)
// Soporta MP4 directo, HLS 24/7, subtítulos SRT->VTT y episodios
// ═══════════════════════════════════════════════════════════════
(function () {
  var GITHUB_RAW = 'https://raw.githubusercontent.com/appcml/CIC-TV/main/';
  var CAT_FAVS_KEY = 'cicCatalogoFavs';
  var BATCH_SIZE = 48;

  var state = {
    movies: [],
    series: [],
    moviesLoaded: false,
    seriesLoaded: false,
    loadingMovies: false,
    loadingSeries: false,
    activeMode: null, // 'movies' | 'series' | null
    genre: 'all',
    lang: 'all',
    search: '',
    filtered: [],
    rendered: 0,
    favs: {},
    currentDetail: null,
    currentSeriesCtx: null, // { series, episodes, epIndex }
    activeVttUrl: null,
    cacheError: '',
    hideDead: false,
    verifying: false
  };

  try {
    state.favs = JSON.parse(localStorage.getItem(CAT_FAVS_KEY) || '{}');
  } catch (e) {
    state.favs = {};
  }

  function escHtml(str) {
    return String(str == null ? '' : str).
    replace(/&/g, '&amp;').
    replace(/</g, '&lt;').
    replace(/>/g, '&gt;').
    replace(/"/g, '&quot;').
    replace(/'/g, '&#39;');
  }

  function safeHttpUrl(url) {
    var u = String(url || '').trim();
    if (/^https?:\/\//i.test(u)) return u;
    return '';
  }

  function guardarFavs() {
    try {
      localStorage.setItem(CAT_FAVS_KEY, JSON.stringify(state.favs));
    } catch (e) {}
  }

  function isCatFav(id) {
    return !!state.favs[id];
  }

  // Solo los favoritos de la sección que se está viendo
  function totalCatFavs() {
    var pre = state.activeMode === 'series' ? 'ser-' : 'mov-';
    return Object.keys(state.favs).filter(function (id) {return id.indexOf(pre) === 0;}).length;
  }
  function verFavoritos() {
    if (!state.activeMode) return;
    state.lang = 'favs';
    state.genre = 'all';
    renderFiltros();
    renderCatalogo();
  }

  function syncCatCounters() {
    var mCount = state.movies.length;
    var sCount = state.series.length;
    var setTxt = function setTxt(id, v) {
      var el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    setTxt('cn-movies', mCount || '1181');
    setTxt('cn-series', sCount || '1577');
    setTxt('cnt-movies-hdr', mCount ? mCount : '');
    setTxt('cnt-series-hdr', sCount ? sCount : '');
  }function

  fetchJsonConFallback(_x) {return _fetchJsonConFallback.apply(this, arguments);}function _fetchJsonConFallback() {_fetchJsonConFallback = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee(filename) {var localPaths, i, r, ct, res, _t;return _regenerator().w(function (_context) {while (1) switch (_context.p = _context.n) {case 0:
            localPaths = ['./' + filename, '/' + filename];
            i = 0;case 1:if (!(i < localPaths.length)) {_context.n = 8;break;}_context.p = 2;_context.n = 3;return (

              fetch(localPaths[i], { cache: 'default' }));case 3:r = _context.v;if (!
            r.ok) {_context.n = 5;break;}
            ct = (r.headers.get('content-type') || '').toLowerCase();if (!(
            ct.indexOf('json') !== -1 || ct.indexOf('octet-stream') !== -1 || ct === '')) {_context.n = 5;break;}_context.n = 4;return (
              r.json());case 4:return _context.a(2, _context.v);case 5:_context.n = 7;break;case 6:_context.p = 6;


            _t = _context.v;case 7:i++;_context.n = 1;break;case 8:_context.n = 9;return (

              fetch(GITHUB_RAW + filename, { cache: 'default' }));case 9:res = _context.v;if (
            res.ok) {_context.n = 10;break;}throw new Error('HTTP ' + res.status + ' al cargar ' + filename);case 10:_context.n = 11;return (
              res.json());case 11:return _context.a(2, _context.v);}}, _callee, null, [[2, 6]]);}));return _fetchJsonConFallback.apply(this, arguments);}function


  cargarPeliculas() {return _cargarPeliculas.apply(this, arguments);}function _cargarPeliculas() {_cargarPeliculas = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {var data, list, _t2;return _regenerator().w(function (_context2) {while (1) switch (_context2.p = _context2.n) {case 0:if (!(
            state.moviesLoaded || state.loadingMovies)) {_context2.n = 1;break;}return _context2.a(2, state.movies);case 1:
            state.loadingMovies = true;
            state.cacheError = '';_context2.p = 2;_context2.n = 3;return (

              fetchJsonConFallback('peliculas.json'));case 3:data = _context2.v;
            list = Array.isArray(data) ? data : data.movies || [];
            state.movies = list.filter(function (m) {
              return m && m.id && m.title && safeHttpUrl(m.videoUrl);
            });
            state.moviesLoaded = true;
            syncCatCounters();
            if (state.activeMode === 'movies') renderCatalogo();
            if (typeof showToast === 'function' && state.activeMode === 'movies') {
              showToast('🎬 ' + state.movies.length + ' películas cargadas');
            }_context2.n = 5;break;case 4:_context2.p = 4;
            _t2 = _context2.v;
            state.cacheError = _t2.message || 'No se pudo cargar el catálogo de películas';
            console.warn('[Catalogo] Error peliculas.json:', _t2);
            if (state.activeMode === 'movies') renderCatalogo();case 5:_context2.p = 5;

            state.loadingMovies = false;return _context2.f(5);case 6:return _context2.a(2,

            state.movies);}}, _callee2, null, [[2, 4, 5, 6]]);}));return _cargarPeliculas.apply(this, arguments);}function


  cargarSeries() {return _cargarSeries.apply(this, arguments);}function _cargarSeries() {_cargarSeries = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3() {var data, list, _t3;return _regenerator().w(function (_context3) {while (1) switch (_context3.p = _context3.n) {case 0:if (!(
            state.seriesLoaded || state.loadingSeries)) {_context3.n = 1;break;}return _context3.a(2, state.series);case 1:
            state.loadingSeries = true;
            state.cacheError = '';_context3.p = 2;_context3.n = 3;return (

              fetchJsonConFallback('series.json'));case 3:data = _context3.v;
            list = Array.isArray(data) ? data : data.series || [];
            state.series = list.filter(function (s) {
              if (!s || !s.id || !s.title || !Array.isArray(s.seasons)) return false;
              return s.seasons.some(function (se) {
                return Array.isArray(se.episodes) && se.episodes.some(function (ep) {
                  return ep && safeHttpUrl(ep.videoUrl);
                });
              });
            });
            state.seriesLoaded = true;
            syncCatCounters();
            if (state.activeMode === 'series') renderCatalogo();
            if (typeof showToast === 'function' && state.activeMode === 'series') {
              showToast('🎞 ' + state.series.length + ' series cargadas');
            }_context3.n = 5;break;case 4:_context3.p = 4;
            _t3 = _context3.v;
            state.cacheError = _t3.message || 'No se pudo cargar el catálogo de series';
            console.warn('[Catalogo] Error series.json:', _t3);
            if (state.activeMode === 'series') renderCatalogo();case 5:_context3.p = 5;

            state.loadingSeries = false;return _context3.f(5);case 6:return _context3.a(2,

            state.series);}}, _callee3, null, [[2, 4, 5, 6]]);}));return _cargarSeries.apply(this, arguments);}


  function genreBase(raw) {
    return String(raw || 'General').split('·')[0].trim() || 'General';
  }

  function contarEpisodios(series) {
    if (!series || !Array.isArray(series.seasons)) return 0;
    var n = 0;
    for (var i = 0; i < series.seasons.length; i++) {
      var eps = series.seasons[i].episodes;
      if (Array.isArray(eps)) n += eps.length;
    }
    return n;
  }

  function obtenerListaActiva() {
    return state.activeMode === 'series' ? state.series : state.movies;
  }

  function tienePosterHD(img) {
    return !!img && /^https:\/\//i.test(img) && String(img).toLowerCase().indexOf('archive.org') === -1;
  }

  function obtenerUrlPrincipal(item) {
    if (!item) return '';
    if (item.videoUrl) return item.videoUrl;
    var ep0 = item.seasons && item.seasons[0] && item.seasons[0].episodes && item.seasons[0].episodes[0];
    return ep0 ? ep0.videoUrl || '' : '';
  }

  function estaMarcadoCaido(item) {
    if (!window.CICLinkGuard) return false;
    return !!window.CICLinkGuard.estaCaido(obtenerUrlPrincipal(item));
  }

  function filtrarItems() {
    var src = obtenerListaActiva();
    var q = (state.search || '').toLowerCase().trim();
    var langF = state.lang;
    var genreF = state.genre;

    var res = src.filter(function (item) {
      if (state.hideDead && estaMarcadoCaido(item)) return false;

      if (langF === 'favs') {
        if (!isCatFav(item.id)) return false;
      } else if (langF !== 'all') {
        if ((item.language || '') !== langF) return false;
      }

      if (genreF !== 'all') {
        if (genreF === '__anime__') {
          if (!/anime/i.test((item.genre || '') + ' ' + (item.title || ''))) return false;
        } else if (genreBase(item.genre) !== genreF) {
          return false;
        }
      }

      if (q) {
        var hay = (
        (item.title || '') + ' ' + (
        item.genre || '') + ' ' + (
        item.year || '') + ' ' + (
        item.language || '') + ' ' + (
        item.synopsis || '')).
        toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }

      return true;
    });

    // Priorizar Español con póster HD, luego Subtitulado ES, luego Inglés con póster HD
    if (!q) {
      res.sort(function (a, b) {
        var scoreA = (a.language === 'Español' ? 100 : a.language === 'Subtitulado ES' ? 60 : a.language === 'Inglés' ? 20 : 0) + (tienePosterHD(a.image) ? 15 : a.image ? 5 : 0);
        var scoreB = (b.language === 'Español' ? 100 : b.language === 'Subtitulado ES' ? 60 : b.language === 'Inglés' ? 20 : 0) + (tienePosterHD(b.image) ? 15 : b.image ? 5 : 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return (b.year || 0) - (a.year || 0);
      });
    }

    state.filtered = res;
    return res;
  }

  function inyectarEstilosCatalogo() {
    if (document.getElementById('cic-cat-style')) return;
    var st = document.createElement('style');
    st.id = 'cic-cat-style';
    st.textContent = [
    '#cat-wrap { display: none; flex: 1; min-height: 0; flex-direction: column; overflow: hidden; }',
    '#cat-wrap.show { display: flex; }',
    '.cat-filters { flex-shrink: 0; background: var(--bg2); border-bottom: 1px solid var(--border); padding: 6px 8px; display: flex; flex-direction: column; gap: 5px; }',
    '.cat-chips-row { display: flex; gap: 5px; overflow-x: auto; padding-bottom: 3px; -webkit-overflow-scrolling: touch; }',
    // Barra deslizante visible para llegar a todos los géneros (también en modo lite)
    '.cat-filters .cat-chips-row::-webkit-scrollbar, html.lite .cat-filters .cat-chips-row::-webkit-scrollbar { display: block !important; height: 9px; }',
    '.cat-filters .cat-chips-row::-webkit-scrollbar-track { background: rgba(255,255,255,0.07); border-radius: 5px; }',
    '.cat-filters .cat-chips-row::-webkit-scrollbar-thumb { background: var(--accent); border-radius: 5px; }',
    '@supports (-moz-appearance: none) { .cat-filters .cat-chips-row { scrollbar-width: thin; scrollbar-color: var(--accent) transparent; } }',
    '.cat-chip { flex-shrink: 0; padding: 4px 10px; border-radius: 14px; border: 1px solid var(--border); background: var(--bg3); color: var(--text2); font-size: 11px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: all .15s; }',
    '.cat-chip:hover { border-color: var(--accent); color: var(--text); }',
    '.pcard-nota { position: absolute; left: 6px; bottom: 8px; z-index: 3; padding: 2px 7px; border-radius: 6px; background: rgba(0,0,0,0.78); color: #ffd23f; font-size: 11px; font-weight: 700; pointer-events: none; }',
    '.cat-chip.active { background: var(--accent); color: #fff; border-color: var(--accent); }',
    '.cat-chip.lang.active { background: rgba(255,153,0,0.22); color: #ffb347; border-color: #ff9900; }',
    '.cat-grid-scroll { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; }',
    '.cat-hd { display: flex; align-items: center; justify-content: space-between; padding: 8px 10px 4px; gap: 8px; }',
    '.cat-hd h2 { font-family: "Syne", sans-serif; font-weight: 700; font-size: 14px; color: var(--text); }',
    '.cat-hd span { font-size: 11px; color: var(--text2); white-space: nowrap; }',
    '.cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 10px; padding: 6px 10px 100px; }',
    '@media (max-width: 600px) { .cat-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; padding: 6px 8px 110px; } }',
    '.pcard { position: relative; background: var(--bg2); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; cursor: pointer; display: flex; flex-direction: column; transition: transform .15s, border-color .15s; min-width: 0; }',
    '.pcard:hover { transform: translateY(-2px); border-color: rgba(230,63,110,0.55); }',
    '.pcard:active { transform: scale(0.97); }',
    '.pcard-poster-wrap { position: relative; width: 100%; aspect-ratio: 2 / 3; background: #14141f; overflow: hidden; }',
    '.pcard-poster-wrap.is-live { aspect-ratio: 16 / 10; background: radial-gradient(circle at 50% 45%, #23233a 0%, #0f0f18 100%); }',
    '@supports not (aspect-ratio: 1) { .pcard-poster-wrap { height: 0; padding-top: 150%; } .pcard-poster-wrap.is-live { padding-top: 62.5%; } .pcard-poster, .pcard-fb { position: absolute; top: 0; left: 0; } .cat-dialog-poster, .cat-dialog-poster-fb { height: 138px; } }',
    '.pcard-poster { width: 100%; height: 100%; object-fit: cover; display: block; }',
    '.pcard-poster.is-logo { object-fit: contain; padding: 14px 12px; }',
    '.pcard-fb { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 8px; text-align: center; background: linear-gradient(155deg, #1b1b2d, #0f0f18); color: var(--text2); font-size: 11px; font-weight: 600; gap: 6px; }',
    '.pcard-fb span { font-size: 26px; opacity: .7; }',
    '.pcard-scrim { position: absolute; top: auto; right: 0; bottom: 0; left: 0; height: 52%; background: linear-gradient(to top, rgba(10,10,15,0.92), transparent); pointer-events: none; }',
    '.pcard-badges { position: absolute; top: 5px; left: 5px; display: flex; flex-direction: column; gap: 3px; z-index: 2; }',
    '.pcard-badge { font-size: 9px; font-weight: 700; padding: 2px 5px; border-radius: 4px; background: rgba(10,10,15,0.82); color: #fff; border: 1px solid rgba(255,255,255,0.14); letter-spacing: 0.2px; }',
    '.pcard-badge.es { background: rgba(230,63,110,0.9); border-color: transparent; }',
    '.pcard-badge.live { background: rgba(255,153,0,0.92); color: #000; border-color: transparent; }',
    '.pcard-badge.dead { background: rgba(220,38,38,0.92); color: #fff; border-color: transparent; }',
    '.pcard-badge.ok { background: rgba(22,163,74,0.9); color: #fff; border-color: transparent; }',
    '.pcard.is-dead { opacity: 0.58; border-color: rgba(220,38,38,0.55); }',
    '.cat-chip.verify { background: rgba(56,189,248,0.14); border-color: rgba(56,189,248,0.45); color: #7dd3fc; }',
    '.cat-chip.hidedead.active { background: rgba(220,38,38,0.22); border-color: #ef4444; color: #fca5a5; }',
    '.pcard-fav { position: absolute; top: 5px; right: 5px; width: 24px; height: 24px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.22); background: rgba(10,10,15,0.82); color: #ddd; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; z-index: 3; }',
    '.pcard-fav.on { color: #ffcc00; border-color: #ffcc00; }',
    '.pcard-info-btn { position: absolute; bottom: 6px; right: 6px; height: 22px; min-width: 22px; padding: 0 5px; border-radius: 11px; border: 1px solid rgba(255,255,255,0.25); background: rgba(10,10,15,0.84); color: #fff; font-size: 10px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 2px; z-index: 3; }',
    '.pcard-info-btn:hover { background: var(--accent); border-color: var(--accent); }',
    '.pcard-play-ov { position: absolute; top:0;right:0;bottom:0;left:0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.25); opacity: 0; transition: opacity .15s; pointer-events: none; z-index: 2; }',
    '.pcard:hover .pcard-play-ov { opacity: 1; }',
    '.pcard-play-circle { width: 42px; height: 42px; border-radius: 50%; background: rgba(230,63,110,0.92); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 16px; box-shadow: 0 4px 16px rgba(0,0,0,0.5); padding-left: 2px; }',
    '.pcard.cat-active { border-color: var(--accent2); box-shadow: 0 0 0 1px var(--accent2); }',
    '.pcard-info { padding: 6px 7px 7px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }',
    '.pcard-title { font-size: 11px; font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.pcard-meta { font-size: 9.5px; color: var(--text2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.cat-empty { grid-column: 1 / -1; text-align: center; padding: 36px 16px; color: var(--text2); font-size: 13px; }',
    '.cat-more-wrap { grid-column: 1 / -1; text-align: center; padding: 12px 8px; }',
    '.cat-more-btn { background: var(--bg3); color: var(--text); border: 1px solid var(--border); padding: 9px 18px; border-radius: 20px; font-size: 12px; font-weight: 500; cursor: pointer; }',
    '.cat-more-btn:hover { border-color: var(--accent); color: var(--accent); }',
    /* Barra compacta de reproducción para películas/series */
    '#cat-player-bar { display: none; flex-shrink: 0; background: #141422; border-bottom: 1px solid var(--border); padding: 6px 10px; align-items: center; gap: 6px; z-index: 20; overflow-x: auto; scrollbar-width: none; }',
    '#cat-player-bar::-webkit-scrollbar { display: none; }',
    'body.cat-mode-active.cat-playing #cat-player-bar { display: flex; }',
    '.cpb-title { font-size: 11.5px; font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 80px; }',
    '.cpb-btn { flex-shrink: 0; padding: 5px 10px; border-radius: 7px; border: 1px solid var(--border); background: var(--bg3); color: var(--text); font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }',
    '.cpb-btn:hover { border-color: var(--accent); color: var(--accent); }',
    '.cpb-btn.primary { background: rgba(255,153,0,0.18); border-color: #ff9900; color: #ffb347; }',
    '.cpb-btn.close { background: rgba(230,63,110,0.16); border-color: rgba(230,63,110,0.5); color: #ff7aa2; }',
    /* Modal detalle película / serie */
    '#cat-modal { position: fixed; top:0;right:0;bottom:0;left:0; background: rgba(5,5,10,0.82); backdrop-filter: blur(6px); z-index: 5000; display: none; align-items: flex-end; justify-content: center; padding: 0; }',
    '@media (min-width: 641px) { #cat-modal { align-items: center; padding: 20px; } }',
    '#cat-modal.show { display: flex; }',
    '.cat-dialog { width: 100%; max-width: 680px; max-height: 88vh; background: #12121b; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px 16px 0 0; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 -10px 40px rgba(0,0,0,0.65); }',
    '@media (min-width: 641px) { .cat-dialog { border-radius: 16px; } }',
    '.cat-dialog-hd { display: flex; gap: 14px; padding: 14px 14px 12px; border-bottom: 1px solid var(--border); position: relative; }',
    '.cat-dialog-poster { width: 92px; aspect-ratio: 2 / 3; border-radius: 8px; object-fit: cover; background: #1a1a2a; flex-shrink: 0; }',
    '.cat-dialog-poster-fb { width: 92px; aspect-ratio: 2 / 3; border-radius: 8px; background: #1a1a2a; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 32px; color: var(--text2); }',
    '.cat-dialog-meta { flex: 1; min-width: 0; padding-right: 28px; display: flex; flex-direction: column; gap: 5px; }',
    '.cat-dialog-title { font-family: "Syne", sans-serif; font-size: 17px; font-weight: 800; color: var(--text); line-height: 1.2; }',
    '.cat-dialog-tags { display: flex; flex-wrap: wrap; gap: 5px; font-size: 11px; color: var(--text2); }',
    '.cat-dialog-tag { background: var(--bg3); border: 1px solid var(--border); padding: 2px 7px; border-radius: 6px; font-size: 10.5px; color: var(--text); }',
    '.cat-dialog-close { position: absolute; top: 10px; right: 10px; width: 30px; height: 30px; border-radius: 50%; border: 1px solid var(--border); background: var(--bg3); color: var(--text); font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; }',
    '.cat-dialog-body { flex: 1; overflow-y: auto; padding: 12px 14px 20px; display: flex; flex-direction: column; gap: 12px; }',
    '.cat-dialog-syn { font-size: 12.5px; line-height: 1.5; color: #c4c4d8; }',
    '.cat-dialog-actions { display: flex; gap: 8px; flex-wrap: wrap; }',
    '.cat-btn-play { flex: 1; min-width: 160px; padding: 11px 16px; border-radius: 10px; border: none; background: var(--accent); color: #fff; font-weight: 700; font-size: 13px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px; }',
    '.cat-btn-play:hover { filter: brightness(1.08); }',
    '.cat-btn-sec { padding: 11px 14px; border-radius: 10px; border: 1px solid var(--border); background: var(--bg3); color: var(--text); font-size: 12.5px; font-weight: 600; cursor: pointer; }',
    '.cat-ep-list { display: flex; flex-direction: column; gap: 6px; }',
    '.cat-ep-item { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 9px; background: var(--bg3); border: 1px solid var(--border); cursor: pointer; transition: border-color .15s, background .15s; text-align: left; width: 100%; }',
    '.cat-ep-item:hover { border-color: var(--accent); background: #202032; }',
    '.cat-ep-item.active { border-color: #ff9900; background: rgba(255,153,0,0.12); }',
    '.cat-ep-num { width: 28px; height: 28px; border-radius: 7px; background: rgba(230,63,110,0.16); color: var(--accent); font-size: 11px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }',
    '.cat-ep-info { flex: 1; min-width: 0; }',
    '.cat-ep-title { font-size: 12px; font-weight: 600; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.cat-ep-dur { font-size: 10px; color: var(--text2); margin-top: 1px; }',
    '.cat-ep-play { color: var(--accent); font-size: 14px; flex-shrink: 0; }',
    '/* Ajustes de tabs en móvil para 4 opciones */',
    '@media (max-width: 600px) {',
    '  .mode-tabs { height: 40px !important; }',
    '  .mtab { font-size: 11px !important; padding: 6px 2px !important; white-space: nowrap !important; }',
    '  .bottom-zone { display: flex !important; flex-direction: column !important; flex: 1 !important; min-height: 0 !important; overflow: hidden !important; }',
    '}',
    '/* Modo Películas/Series: ocultar reproductor vacío para mostrar todo el catálogo */',
    'body.cat-mode-active .player-zone { display: none !important; }',
    'body.cat-mode-active.cat-playing .player-zone { display: flex !important; flex-direction: column !important; flex-shrink: 0 !important; height: 330px !important; height: clamp(190px, 38vh, 330px) !important; overflow: hidden !important; position: relative !important; z-index: 10 !important; }',
    'html.force-desktop body.cat-mode-active.cat-playing .player-zone { display: flex !important; flex-direction: row !important; height: 350px !important; height: clamp(200px, 40vh, 350px) !important; overflow: hidden !important; }',
    'body.cat-mode-active.cat-playing .player-col, html.force-desktop body.cat-mode-active.cat-playing .player-col { flex: 1 !important; width: 100% !important; height: 100% !important; max-height: none !important; min-height: 0 !important; display: flex !important; flex-direction: column !important; overflow: hidden !important; }',
    'body.cat-mode-active.cat-playing .video-ratio, html.force-desktop body.cat-mode-active.cat-playing .video-ratio { flex: 1 !important; width: 100% !important; height: auto !important; min-height: 0 !important; padding-bottom: 0 !important; position: relative !important; overflow: hidden !important; }',
    'body.cat-mode-active.cat-playing .video-ratio video, html.force-desktop body.cat-mode-active.cat-playing .video-ratio video { position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important; object-fit: contain !important; }',
    '@media (max-width: 600px) {',
    '  body.cat-mode-active.cat-playing .player-zone { height: auto !important; }',
    '  body.cat-mode-active.cat-playing .player-col { height: auto !important; }',
    '  body.cat-mode-active.cat-playing .video-ratio { flex: none !important; height: 0 !important; padding-bottom: 56.25% !important; }',
    '}',
    'body.cat-mode-active .bottom-zone { display: flex !important; flex-direction: column !important; flex: 1 !important; min-height: 0 !important; overflow: hidden !important; position: relative !important; z-index: 5 !important; background: var(--bg) !important; }',
    'body.cat-mode-active #ad-desktop { display: none !important; }',
    'body.cat-mode-active .ch-side { display: none !important; }',
    'body.cat-mode-active .fbar-wrap, body.cat-mode-active .grid-zone { display: none !important; }',
    'body.cat-mode-active #cat-wrap { display: flex !important; }'].
    join('\n');
    document.head.appendChild(st);
  }

  function asegurarContenedoresDOM() {
    var bottomZone = document.querySelector('.bottom-zone');
    if (bottomZone && !document.getElementById('cat-player-bar')) {
      var pbar = document.createElement('div');
      pbar.id = 'cat-player-bar';
      pbar.innerHTML =
      '<span class="cpb-title" id="cpb-title">—</span>' +
      '<button type="button" class="cpb-btn" id="cpb-prev" title="Capítulo anterior">◀</button>' +
      '<button type="button" class="cpb-btn primary" id="cpb-eps" title="Ver capítulos / detalles">📑 Detalles</button>' +
      '<button type="button" class="cpb-btn" id="cpb-next" title="Siguiente capítulo">▶</button>' +
      '<button type="button" class="cpb-btn close" id="cpb-close" title="Volver al catálogo">✕ Cerrar</button>';
      bottomZone.parentNode.insertBefore(pbar, bottomZone);

      document.getElementById('cpb-prev').onclick = anteriorEpisodioSiAplica;
      document.getElementById('cpb-next').onclick = siguienteEpisodioSiAplica;
      document.getElementById('cpb-eps').onclick = function () {
        if (state.currentSeriesCtx && state.currentSeriesCtx.series) {
          abrirDetalle(state.currentSeriesCtx.series, true);
        } else if (state.currentDetail) {
          abrirDetalle(state.currentDetail, state.currentDetail._isSeries === true);
        }
      };
      document.getElementById('cpb-close').onclick = cerrarReproductorCatalogo;
    }

    if (bottomZone && !document.getElementById('cat-wrap')) {
      var wrap = document.createElement('div');
      wrap.id = 'cat-wrap';
      wrap.innerHTML =
      '<div class="cat-filters">' +
      '<div class="cat-chips-row" id="cat-langs"></div>' +
      '<div class="cat-chips-row" id="cat-genres"></div>' +
      '</div>' +
      '<div class="cat-grid-scroll" id="cat-scroll">' +
      '<div class="cat-hd">' +
      '<h2 id="cat-title">🎬 Películas</h2>' +
      '<span id="cat-count">Cargando...</span>' +
      '</div>' +
      '<div class="cat-grid" id="cat-grid"></div>' +
      '</div>';
      bottomZone.appendChild(wrap);

      var sc = document.getElementById('cat-scroll');
      if (sc) {
        sc.addEventListener('scroll', function () {
          if (state.activeMode && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 360) {
            appendNextBatch();
          }
        }, { passive: true });
      }
    }

    if (!document.getElementById('cat-modal')) {
      var modal = document.createElement('div');
      modal.id = 'cat-modal';
      modal.innerHTML = '<div class="cat-dialog" id="cat-dialog"></div>';
      modal.addEventListener('click', function (e) {
        if (e.target === modal) cerrarDetalle();
      });
      document.body.appendChild(modal);
    }
  }

  // En el PC, la rueda del mouse mueve la fila hacia los lados
  function ruedaHorizontal(fila) {
    if (fila._rueda) return;
    fila._rueda = true;
    fila.addEventListener('wheel', function (e) {
      if (fila.scrollWidth <= fila.clientWidth || !e.deltaY) return;
      fila.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 40 : 1);
      e.preventDefault();
    }, { passive: false });
  }

  function renderFiltros() {
    var langsEl = document.getElementById('cat-langs');
    var genresEl = document.getElementById('cat-genres');
    if (!langsEl || !genresEl) return;

    var src = obtenerListaActiva();
    var langCounts = {};
    var genreCounts = {};
    var liveCount = 0;

    for (var i = 0; i < src.length; i++) {
      var it = src[i];
      var lg = it.language || 'Otro';
      langCounts[lg] = (langCounts[lg] || 0) + 1;
      var gb = genreBase(it.genre);
      genreCounts[gb] = (genreCounts[gb] || 0) + 1;
      if (it.isHls === true || String(it.genre || '').indexOf('24/7') !== -1 || String(it.genre || '').toLowerCase().indexOf('en vivo') !== -1) {
        liveCount++;
      }
    }

    // Idiomas
    var langOrder = ['Español', 'Subtitulado ES', 'Inglés', 'Portugués', 'Italiano', 'Francés'];
    var langKeys = Object.keys(langCounts).sort(function (a, b) {
      var ia = langOrder.indexOf(a);
      var ib = langOrder.indexOf(b);
      if (ia === -1 && ib === -1) return langCounts[b] - langCounts[a];
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

    var lHtml = '<button class="cat-chip lang' + (state.lang === 'all' ? ' active' : '') + '" data-lang="all">🌐 Todos (' + src.length + ')</button>';
    lHtml += '<button class="cat-chip lang' + (state.lang === 'favs' ? ' active' : '') + '" data-lang="favs">⭐ Favoritos (' + totalCatFavs() + ')</button>';
    langKeys.forEach(function (lg) {
      lHtml += '<button class="cat-chip lang' + (state.lang === lg ? ' active' : '') + '" data-lang="' + escHtml(lg) + '">' + escHtml(lg) + ' (' + langCounts[lg] + ')</button>';
    });
    ruedaHorizontal(langsEl);
    ruedaHorizontal(genresEl);
    langsEl.innerHTML = lHtml;
    langsEl.onclick = function (e) {
      var btn = e.target.closest('[data-lang]');
      if (!btn) return;
      state.lang = btn.getAttribute('data-lang');
      renderCatalogo();
    };

    // Géneros
    var animeCount = 0;
    for (var ai = 0; ai < src.length; ai++) {
      if (/anime/i.test((src[ai].genre || '') + ' ' + (src[ai].title || ''))) animeCount++;
    }
    var gKeys = Object.keys(genreCounts).sort(function (a, b) {
      return genreCounts[b] - genreCounts[a];
    });
    var deadVisibleCount = 0;
    for (var di = 0; di < src.length; di++) {
      if (estaMarcadoCaido(src[di])) deadVisibleCount++;
    }
    var gHtml = '<button class="cat-chip verify" id="cat-verify-btn" data-action="verify">' + (state.verifying ? '⏳ Verificando...' : '🔍 Verificar enlaces') + '</button>';
    if (deadVisibleCount > 0 || state.hideDead) {
      gHtml += '<button class="cat-chip hidedead' + (state.hideDead ? ' active' : '') + '" data-action="hidedead">🚫 Ocultar caídos (' + deadVisibleCount + ')</button>';
    }
    gHtml += '<button class="cat-chip' + (state.genre === 'all' ? ' active' : '') + '" data-genre="all">📋 Todos los géneros</button>';
    if (animeCount > 0) {
      gHtml += '<button class="cat-chip' + (state.genre === '__anime__' ? ' active' : '') + '" data-genre="__anime__">⛩ Anime (' + animeCount + ')</button>';
    }
    gKeys.forEach(function (gk) {
      gHtml += '<button class="cat-chip' + (state.genre === gk ? ' active' : '') + '" data-genre="' + escHtml(gk) + '">' + escHtml(gk) + ' (' + genreCounts[gk] + ')</button>';
    });
    genresEl.innerHTML = gHtml;
    genresEl.onclick = function (e) {
      var actBtn = e.target.closest('[data-action]');
      if (actBtn) {
        var act = actBtn.getAttribute('data-action');
        if (act === 'verify') verificarEnlacesCatalogo();else
        if (act === 'hidedead') {state.hideDead = !state.hideDead;renderCatalogo();}
        return;
      }
      var btn = e.target.closest('[data-genre]');
      if (!btn) return;
      state.genre = btn.getAttribute('data-genre');
      renderCatalogo();
    };
  }

  // Notas de TMDB que prepara GitHub (puntuaciones.json)
  var notas = null, pidiendoNotas = false;
  function cargarNotas() {
    if (notas || pidiendoNotas || !window.fetch) return;
    pidiendoNotas = true;
    fetch('puntuaciones.json').then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (d) {
      if (!d) return;
      notas = d;
      // Solo se agrega la nota a las carátulas ya dibujadas, sin mover la pantalla
      Array.prototype.forEach.call(document.querySelectorAll('#cat-grid .pcard[data-cid]'), function (card) {
        var p = d[card.getAttribute('data-cid')], marco = card.querySelector('.pcard-poster-wrap');
        if (!p || !marco || marco.querySelector('.pcard-nota')) return;
        var s = document.createElement('span');
        s.className = 'pcard-nota';
        s.title = p[1] + ' votos en TMDB';
        s.textContent = '★ ' + p[0].toFixed(1).replace('.', ',');
        marco.appendChild(s);
      });
    }).catch(function () {});
  }

  function buildCardHtml(item) {
    cargarNotas();
    var isSeries = esSerie(item.id);
    var img = safeHttpUrl(item.image);
    var fav = isCatFav(item.id);
    var epCount = isSeries ? contarEpisodios(item) : 0;
    var isDead = estaMarcadoCaido(item);

    var badges = '';
    if (isDead) badges += '<span class="pcard-badge dead">⚠️ Caído</span>';
    var idioma = { 'Español': 'ESPAÑOL', 'Subtitulado ES': 'SUB ESPAÑOL', 'Inglés': 'INGLÉS', 'Japonés': 'JAPONÉS',
      'Portugués': 'PORTUGUÉS', 'Francés': 'FRANCÉS', 'Italiano': 'ITALIANO' }[item.language];
    var p = notas && notas[item.id];
    var estrella = p ? '<span class="pcard-nota" title="' + p[1] + ' votos en TMDB">★ ' + String(p[0].toFixed(1)).replace('.', ',') + '</span>' : '';
    if (idioma) badges += '<span class="pcard-badge' + (/ESPAÑOL/.test(idioma) ? ' es' : '') + '">' + idioma + '</span>';
    if (isSeries && epCount > 1) badges += '<span class="pcard-badge">' + epCount + ' eps</span>';

    var fbIcon = isSeries ? '🎞' : '🎬';
    var safeTitle = escHtml(item.title);
    var posterHtml = img ?
    '<img class="pcard-poster" src="' + escHtml(img) + '" alt="' + safeTitle + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.display=\'none\';var fb=this.nextElementSibling;if(fb)fb.style.display=\'flex\';">' +
    '<div class="pcard-fb" style="display:none;"><span>' + fbIcon + '</span>' + safeTitle.slice(0, 28) + '</div>' :
    '<div class="pcard-fb"><span>' + fbIcon + '</span>' + safeTitle.slice(0, 28) + '</div>';

    var metaParts = [];
    if (item.year) metaParts.push(item.year);
    if (!isSeries && item.durationLabel) metaParts.push(item.durationLabel);else
    if (isSeries) metaParts.push(epCount > 1 ? epCount + ' capítulos' : '1 capítulo');

    var infoLabel = isSeries && epCount > 1 ? '📑 ' + epCount : 'ℹ';
    var infoTitle = isSeries && epCount > 1 ? 'Ver capítulos y detalles' : 'Ver sinopsis y detalles';

    return (
      '<div class="pcard' + (isDead ? ' is-dead' : '') + '" data-cid="' + escHtml(item.id) + '" title="Clic para reproducir ' + safeTitle + '">' +
      '<div class="pcard-poster-wrap">' +
      posterHtml +
      '<div class="pcard-scrim"></div>' +
      '<div class="pcard-play-ov"><div class="pcard-play-circle">▶</div></div>' +
      '<div class="pcard-badges">' + badges + '</div>' +
      estrella +
      '<button type="button" class="pcard-fav' + (fav ? ' on' : '') + '" data-cfav="' + escHtml(item.id) + '" title="Favorito">' + (fav ? '⭐' : '☆') + '</button>' +
      '<button type="button" class="pcard-info-btn" data-cinfo="' + escHtml(item.id) + '" title="' + infoTitle + '">' + infoLabel + '</button>' +
      '</div>' +
      '<div class="pcard-info">' +
      '<div class="pcard-title" title="' + safeTitle + '">' + safeTitle + '</div>' +
      '<div class="pcard-meta">' + escHtml(metaParts.join(' · ') || genreBase(item.genre)) + '</div>' +
      '</div>' +
      '</div>');

  }

  function appendNextBatch() {
    var grid = document.getElementById('cat-grid');
    if (!grid || state.rendered >= state.filtered.length) return;

    var oldBtn = document.getElementById('cat-more-wrap');
    if (oldBtn && oldBtn.parentNode) oldBtn.parentNode.removeChild(oldBtn);

    var end = Math.min(state.rendered + BATCH_SIZE, state.filtered.length);
    var html = '';
    for (var i = state.rendered; i < end; i++) {
      html += buildCardHtml(state.filtered[i]);
    }
    grid.insertAdjacentHTML('beforeend', html);
    state.rendered = end;

    if (state.rendered < state.filtered.length) {
      var wrap = document.createElement('div');
      wrap.id = 'cat-more-wrap';
      wrap.className = 'cat-more-wrap';
      wrap.innerHTML = '<button type="button" class="cat-more-btn">⬇ Cargar más (' + state.rendered + ' de ' + state.filtered.length + ')</button>';
      wrap.querySelector('button').onclick = appendNextBatch;
      grid.appendChild(wrap);
    }
  }

  function renderCatalogo() {
    if (!state.activeMode) return;
    asegurarContenedoresDOM();

    var titleEl = document.getElementById('cat-title');
    var countEl = document.getElementById('cat-count');
    var grid = document.getElementById('cat-grid');
    if (!grid) return;

    var isSeries = state.activeMode === 'series';
    setTimeout(pintarRecomendados, 0);
    setTimeout(pintarContinuar, 0);
    if (titleEl) titleEl.textContent = isSeries ? '🎞 Catálogo de Series' : '🎬 Catálogo de Películas';

    var isLoading = isSeries ? state.loadingSeries : state.loadingMovies;
    var isLoaded = isSeries ? state.seriesLoaded : state.moviesLoaded;

    if (isLoading && !isLoaded) {
      if (countEl) countEl.textContent = 'Cargando...';
      grid.innerHTML = '<div class="cat-empty">⏳ Cargando ' + (isSeries ? 'series' : 'películas') + '...</div>';
      return;
    }

    if (state.cacheError && !obtenerListaActiva().length) {
      if (countEl) countEl.textContent = 'Error';
      grid.innerHTML = '<div class="cat-empty">⚠️ ' + escHtml(state.cacheError) + '</div>';
      return;
    }

    renderFiltros();
    var list = filtrarItems();
    if (countEl) countEl.textContent = list.length + (isSeries ? ' series' : ' películas');

    grid.innerHTML = '';
    state.rendered = 0;

    if (!list.length) {
      grid.innerHTML = '<div class="cat-empty">📭 Sin resultados con ese filtro</div>';
      return;
    }

    grid.onclick = function (e) {
      var favBtn = e.target.closest('[data-cfav]');
      if (favBtn) {
        e.stopPropagation();
        var fid = favBtn.getAttribute('data-cfav');
        toggleCatFav(fid, favBtn);
        return;
      }
      var infoBtn = e.target.closest('[data-cinfo]');
      if (infoBtn) {
        e.stopPropagation();
        abrirDetallePorId(infoBtn.getAttribute('data-cinfo'));
        return;
      }
      var card = e.target.closest('[data-cid]');
      if (card) {
        var cid = card.getAttribute('data-cid');
        reproducirDirectoPorId(cid, card);
      }
    };

    appendNextBatch();
    var sc = document.getElementById('cat-scroll');
    if (sc) sc.scrollTop = 0;
  }

  function toggleCatFav(id, btnEl) {
    if (state.favs[id]) {
      delete state.favs[id];
      if (btnEl) {btnEl.classList.remove('on');btnEl.textContent = '☆';}
      if (typeof showToast === 'function') showToast('Quitado de favoritos del catálogo');
    } else {
      state.favs[id] = true;
      if (btnEl) {btnEl.classList.add('on');btnEl.textContent = '⭐';}
      if (typeof showToast === 'function') showToast('⭐ Guardado en favoritos');
    }
    guardarFavs();
    if (state.lang === 'favs') renderCatalogo();
  }

  function buscarItemPorId(id) {
    var src = obtenerListaActiva();
    for (var i = 0; i < src.length; i++) {
      if (src[i].id === id) return src[i];
    }
    return null;
  }

  function marcarCardActiva(cardEl, id) {
    var grid = document.getElementById('cat-grid');
    if (grid) {
      grid.querySelectorAll('.pcard.cat-active').forEach(function (el) {
        el.classList.remove('cat-active');
      });
    }
    if (cardEl) cardEl.classList.add('cat-active');else
    if (id) {
      var match = document.querySelector('.pcard[data-cid="' + CSS.escape(id) + '"]');
      if (match) match.classList.add('cat-active');
    }
  }

  function esSerie(id) {
    return String(id).indexOf('ser-') === 0;
  }
  // Carga la lista que falte y avisa al terminar
  function cargarAmbos(listo) {
    if (!state.moviesLoaded && !state.loadingMovies) cargarPeliculas().then(listo);
    if (!state.seriesLoaded && !state.loadingSeries) cargarSeries().then(listo);
  }
  function buscarEnTodo(id) {
    var l = esSerie(id) ? state.series : state.movies;
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  // Datos de una película o serie para la lista general de favoritos
  function datosDe(id) {
    var x = buscarEnTodo(id);
    if (!x) {cargarAmbos(function () {});return null;}
    var url = x.videoUrl || '';
    (x.seasons || []).forEach(function (se) {
      (se.episodes || []).forEach(function (ep) {if (!url && ep && ep.videoUrl) url = ep.videoUrl;});
    });
    return { id: id, name: x.title, url: url, cat: x.genre || (esSerie(id) ? 'Series' : 'Películas'), co: '', logo: safeHttpUrl(x.image), type: esSerie(id) ? 'series' : 'movie' };
  }

  function reproducirDirectoPorId(id, cardEl) {
    var item = buscarItemPorId(id);
    if (!item) {
      // Favorito del otro tipo: se pasa a su sección
      if (buscarEnTodo(id)) abrirRecomendado(esSerie(id) ? 'series' : 'movies', id);
      return;
    }
    marcarCardActiva(cardEl, id);
    var isSeries = state.activeMode === 'series';
    if (!isSeries) {
      state.currentDetail = Object.assign({}, item, { _isSeries: false });
      reproducirPelicula(item);
    } else {
      var flatEps = [];
      (item.seasons || []).forEach(function (se) {
        (se.episodes || []).forEach(function (ep) {
          if (ep && safeHttpUrl(ep.videoUrl)) flatEps.push(ep);
        });
      });
      if (!flatEps.length) {
        if (typeof showToast === 'function') showToast('⚠️ Sin capítulos disponibles');
        return;
      }
      state.currentDetail = Object.assign({}, item, { _isSeries: true });
      reproducirEpisodio(item, flatEps, capGuardado(item.id, flatEps.length));
    }
  }

  function abrirDetallePorId(id) {
    var item = buscarEnTodo(id);
    if (!item) return;
    abrirDetalle(item, esSerie(id));
  }

  function abrirDetalle(item, isSeries) {
    state.currentDetail = item;
    var modal = document.getElementById('cat-modal');
    var dlg = document.getElementById('cat-dialog');
    if (!modal || !dlg) return;

    var img = safeHttpUrl(item.image);
    var posterHtml = img ?
    '<img class="cat-dialog-poster" src="' + escHtml(img) + '" alt="' + escHtml(item.title) + '" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'">' :
    '<div class="cat-dialog-poster-fb">' + (isSeries ? '🎞' : '🎬') + '</div>';

    var tags = [];
    if (item.year) tags.push('<span class="cat-dialog-tag">' + escHtml(item.year) + '</span>');
    if (item.language) tags.push('<span class="cat-dialog-tag">' + escHtml(item.language) + '</span>');
    if (item.ageRating) tags.push('<span class="cat-dialog-tag">' + escHtml(item.ageRating) + '</span>');
    if (!isSeries && item.durationLabel) tags.push('<span class="cat-dialog-tag">⏱ ' + escHtml(item.durationLabel) + '</span>');
    if (item.genre) tags.push('<span class="cat-dialog-tag">' + escHtml(item.genre) + '</span>');

    var bodyHtml = '';
    if (item.synopsis) {
      bodyHtml += '<p class="cat-dialog-syn">' + escHtml(item.synopsis) + '</p>';
    }

    var fav = isCatFav(item.id);
    if (!isSeries) {
      var hasSubs = Array.isArray(item.subtitleTracks) && item.subtitleTracks.length > 0;
      bodyHtml +=
      '<div class="cat-dialog-actions">' +
      '<button type="button" class="cat-btn-play" id="cat-play-movie-btn">▶ Reproducir película</button>' +
      '<button type="button" class="cat-btn-sec" id="cat-fav-detail-btn">' + (fav ? '⭐ Favorito' : '☆ Guardar') + '</button>' +
      '</div>';
      if (hasSubs) {
        bodyHtml += '<div style="font-size:11px;color:#ffb347;">💬 Incluye subtítulos (' + item.subtitleTracks.length + ')</div>';
      }
    } else {
      var eps = [];
      (item.seasons || []).forEach(function (se) {
        (se.episodes || []).forEach(function (ep) {
          if (ep && safeHttpUrl(ep.videoUrl)) {
            eps.push({ season: se.number || 1, ep: ep });
          }
        });
      });

      bodyHtml +=
      '<div class="cat-dialog-actions">' +
      '<button type="button" class="cat-btn-play" id="cat-play-first-btn">▶ ' + (eps.length > 1 ? (capGuardado(item.id, eps.length) ? 'Continuar Cap. ' + (capGuardado(item.id, eps.length) + 1) : 'Ver Capítulo 1') : 'Reproducir ahora') + '</button>' +
      '<button type="button" class="cat-btn-sec" id="cat-fav-detail-btn">' + (fav ? '⭐ Favorito' : '☆ Guardar') + '</button>' +
      '</div>';

      bodyHtml += '<div style="font-size:12px;font-weight:700;color:var(--text);">Capítulos disponibles (' + eps.length + ')</div>';
      bodyHtml += '<div class="cat-ep-list">';
      eps.forEach(function (entry, idx) {
        var ep = entry.ep;
        bodyHtml +=
        '<button type="button" class="cat-ep-item" data-ep-idx="' + idx + '">' +
        '<div class="cat-ep-num">' + escHtml(ep.number || idx + 1) + '</div>' +
        '<div class="cat-ep-info">' +
        '<div class="cat-ep-title">' + escHtml(ep.title || 'Capítulo ' + (idx + 1)) + '</div>' +
        '<div class="cat-ep-dur">' + escHtml(ep.durationLabel || 'Reproducir') + '</div>' +
        '</div>' +
        '<span class="cat-ep-play">▶</span>' +
        '</button>';
      });
      bodyHtml += '</div>';
    }

    dlg.innerHTML =
    '<div class="cat-dialog-hd">' +
    posterHtml +
    '<div class="cat-dialog-meta">' +
    '<div class="cat-dialog-title">' + escHtml(item.title) + '</div>' +
    '<div class="cat-dialog-tags">' + tags.join('') + '</div>' +
    '</div>' +
    '<button type="button" class="cat-dialog-close" id="cat-close-btn">✕</button>' +
    '</div>' +
    '<div class="cat-dialog-body">' + bodyHtml + '</div>';

    modal.classList.add('show');

    var closeBtn = document.getElementById('cat-close-btn');
    if (closeBtn) closeBtn.onclick = cerrarDetalle;

    var favDetailBtn = document.getElementById('cat-fav-detail-btn');
    if (favDetailBtn) {
      favDetailBtn.onclick = function () {
        toggleCatFav(item.id);
        var nowFav = isCatFav(item.id);
        favDetailBtn.textContent = nowFav ? '⭐ Favorito' : '☆ Guardar';
        var cardFav = document.querySelector('[data-cfav="' + CSS.escape(item.id) + '"]');
        if (cardFav) {
          cardFav.classList.toggle('on', nowFav);
          cardFav.textContent = nowFav ? '⭐' : '☆';
        }
      };
    }

    if (!isSeries) {
      var pmBtn = document.getElementById('cat-play-movie-btn');
      if (pmBtn) pmBtn.onclick = function () {
        reproducirPelicula(item);
        cerrarDetalle();
      };
    } else {
      var flatEps = [];
      (item.seasons || []).forEach(function (se) {
        (se.episodes || []).forEach(function (ep) {
          if (ep && safeHttpUrl(ep.videoUrl)) flatEps.push(ep);
        });
      });

      var pfBtn = document.getElementById('cat-play-first-btn');
      if (pfBtn && flatEps.length) pfBtn.onclick = function () {
        reproducirEpisodio(item, flatEps, capGuardado(item.id, flatEps.length));
        cerrarDetalle();
      };

      dlg.querySelectorAll('[data-ep-idx]').forEach(function (el) {
        el.onclick = function () {
          var idx = parseInt(el.getAttribute('data-ep-idx'), 10) || 0;
          reproducirEpisodio(item, flatEps, idx);
          cerrarDetalle();
        };
      });
    }
  }

  function cerrarDetalle() {
    var modal = document.getElementById('cat-modal');
    if (modal) modal.classList.remove('show');
  }

  function limpiarSubtitulos() {
    var vp = document.getElementById('vp');
    if (vp) {
      vp.querySelectorAll('track').forEach(function (t) {t.remove();});
    }
    if (state.activeVttUrl) {
      try {URL.revokeObjectURL(state.activeVttUrl);} catch (e) {}
      state.activeVttUrl = null;
    }
  }

  function srtAVtt(srtText) {
    var text = String(srtText || '').replace(/\r+/g, '');
    text = text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
    return 'WEBVTT\n\n' + text.trim();
  }function

  cargarSubtitulosSrt(_x2) {return _cargarSubtitulosSrt.apply(this, arguments);}function _cargarSubtitulosSrt() {_cargarSubtitulosSrt = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee4(tracks) {var vp, t, url, res, srt, vtt, blob, tr, _t4;return _regenerator().w(function (_context4) {while (1) switch (_context4.p = _context4.n) {case 0:
            limpiarSubtitulos();if (!(
            !Array.isArray(tracks) || !tracks.length)) {_context4.n = 1;break;}return _context4.a(2);case 1:
            vp = document.getElementById('vp');if (
            vp) {_context4.n = 2;break;}return _context4.a(2);case 2:
            t = tracks[0];
            url = safeHttpUrl(t && t.url);if (
            url) {_context4.n = 3;break;}return _context4.a(2);case 3:_context4.p = 3;_context4.n = 4;return (

              fetch(url));case 4:res = _context4.v;if (
            res.ok) {_context4.n = 5;break;}return _context4.a(2);case 5:_context4.n = 6;return (
              res.text());case 6:srt = _context4.v;if (!(
            !srt || srt.length < 10)) {_context4.n = 7;break;}return _context4.a(2);case 7:
            vtt = srtAVtt(srt);
            blob = new Blob([vtt], { type: 'text/vtt' });
            state.activeVttUrl = URL.createObjectURL(blob);
            tr = document.createElement('track');
            tr.kind = 'subtitles';
            tr.label = t.label || 'Español';
            tr.srclang = t.lang || 'es';
            tr.src = state.activeVttUrl;
            tr.default = true;
            vp.appendChild(tr);_context4.n = 9;break;case 8:_context4.p = 8;
            _t4 = _context4.v;
            console.warn('[Catalogo] No se pudo cargar subtítulo SRT:', _t4);case 9:return _context4.a(2);}}, _callee4, null, [[3, 8]]);}));return _cargarSubtitulosSrt.apply(this, arguments);}



  function reproducirPelicula(movie) {
    state.currentSeriesCtx = null;
    var ch = {
      id: movie.id,
      name: movie.title + (movie.year ? ' (' + movie.year + ')' : ''),
      url: movie.videoUrl,
      isHls: movie.isHls === true || /\.m3u8(\?|#|$)/i.test(movie.videoUrl),
      type: 'movie',
      cat: movie.genre || 'Películas',
      logo: movie.image || '',
      subtitleTracks: movie.subtitleTracks || []
    };
    iniciarReproduccionCatalogo(ch);
    if (ch.subtitleTracks.length) cargarSubtitulosSrt(ch.subtitleTracks);else
    limpiarSubtitulos();
  }

  function reproducirEpisodio(series, episodes, epIndex) {
    var ep = episodes[epIndex];
    if (!ep) return;
    state.currentSeriesCtx = { series: series, episodes: episodes, epIndex: epIndex };
    limpiarSubtitulos();
    var ch = {
      id: ep.id || series.id + '_ep' + (epIndex + 1),
      name: series.title + (episodes.length > 1 ? ' · Cap. ' + (ep.number || epIndex + 1) : ''),
      url: ep.videoUrl,
      isHls: ep.isHls === true || /\.m3u8(\?|#|$)/i.test(ep.videoUrl),
      type: 'series',
      cat: series.genre || 'Series',
      logo: series.image || ''
    };
    iniciarReproduccionCatalogo(ch);
  }

  function actualizarBarraReproduccion(ch) {
    var titleEl = document.getElementById('cpb-title');
    var prevBtn = document.getElementById('cpb-prev');
    var nextBtn = document.getElementById('cpb-next');
    var epsBtn = document.getElementById('cpb-eps');
    if (titleEl) titleEl.textContent = ch.name || 'Reproduciendo';

    var ctx = state.currentSeriesCtx;
    var hasMulti = ctx && ctx.episodes && ctx.episodes.length > 1;
    if (prevBtn) prevBtn.style.display = hasMulti ? 'inline-block' : 'none';
    if (nextBtn) nextBtn.style.display = hasMulti ? 'inline-block' : 'none';
    if (epsBtn) {
      epsBtn.textContent = hasMulti ?
      '📑 Cap. ' + (ctx.epIndex + 1) + '/' + ctx.episodes.length :
      'ℹ Detalles';
    }
  }

  function cerrarReproductorCatalogo() {
    if (window._cicContinuar) window._cicContinuar.cerrado();
    document.body.classList.remove('cat-playing');
    limpiarSubtitulos();
    if (typeof hlsObj !== 'undefined' && hlsObj) {
      try {hlsObj.destroy();} catch (e) {}
      hlsObj = null;
    }
    var vp = document.getElementById('vp');
    if (vp) {
      try {vp.pause();vp.src = '';vp.load();} catch (e) {}
    }
    var ld = document.getElementById('ld');
    var er = document.getElementById('er');
    if (ld) ld.classList.remove('show');
    if (er) er.classList.remove('show');
  }

  function iniciarReproduccionCatalogo(ch) {
    if (typeof audioDesbloqueado !== 'undefined') audioDesbloqueado = true;
    try {localStorage.setItem('cicAutoplayOk', '1');} catch (e) {}

    document.body.classList.add('cat-playing');
    actualizarBarraReproduccion(ch);

    if (typeof curCh !== 'undefined') curCh = ch;
    var pname = document.getElementById('pname');
    if (pname) pname.textContent = ch.name;

    var lb = document.getElementById('liveBadge');
    if (lb) {
      var isLive = ch.isHls === true;
      lb.textContent = ch.type === 'series' ? isLive ? 'SERIE 24/7' : 'SERIE' : isLive ? 'CINE 24/7' : 'PELÍCULA';
      lb.style.background = '#ff9900';
      lb.style.color = '#000';
    }

    var vr = document.getElementById('vr');
    var az = document.getElementById('audioZone');
    if (vr) vr.style.display = 'block';
    if (az) az.classList.remove('show');

    if (typeof playVideo === 'function') {
      playVideo(ch);
    }
    if (typeof showToast === 'function') showToast('▶ ' + ch.name);
  }

  function activarModoCatalogo(mode) {
    inyectarEstilosCatalogo();
    asegurarContenedoresDOM();

    state.activeMode = mode; // 'movies' | 'series'
    state.genre = 'all';
    state.lang = 'all';
    state.search = '';
    var searchInp = document.getElementById('search');
    if (searchInp) searchInp.value = '';

    document.body.classList.add('cat-mode-active');

    var isSeries = mode === 'series';
    if (typeof curMode !== 'undefined') curMode = mode;

    // Limpiar activos en header / sidebar / mobile tabs
    var toggle = function toggle(id, cls, on) {
      var el = document.getElementById(id);
      if (el) el.classList.toggle(cls, on);
    };
    toggle('sb-tv', 'active', false);
    toggle('sb-radio', 'active', false);
    toggle('sb-radio', 'ron', false);
    toggle('sb-movies', 'active', !isSeries);
    toggle('sb-series', 'active', isSeries);

    toggle('hbt-tv', 'on', false);
    toggle('hbt-radio', 'ron', false);
    toggle('hbt-movies', 'on', !isSeries);
    toggle('hbt-series', 'on', isSeries);

    toggle('tab-tv', 'active', false);
    toggle('tab-radio', 'active', false);
    toggle('tab-movies', 'active', !isSeries);
    toggle('tab-series', 'active', isSeries);

    var vr = document.getElementById('vr');
    var az = document.getElementById('audioZone');
    if (vr) vr.style.display = 'block';
    if (az) az.classList.remove('show');

    var lb = document.getElementById('liveBadge');
    if (lb) {
      lb.textContent = isSeries ? 'SERIES' : 'PELÍCULAS';
      lb.style.background = '#ff9900';
      lb.style.color = '#000';
    }

    renderCatalogo();
    if (isSeries) cargarSeries();else
    cargarPeliculas();
  }

  function salirModoCatalogo() {
    state.activeMode = null;
    state.currentSeriesCtx = null;
    limpiarSubtitulos();
    document.body.classList.remove('cat-mode-active');
    document.body.classList.remove('cat-playing');
    ['sb-movies', 'sb-series', 'tab-movies', 'tab-series'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.classList.remove('active');
    });
    ['hbt-movies', 'hbt-series'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.classList.remove('on');
    });
  }

  function buscarEnCatalogo(q) {
    if (!state.activeMode) return false;
    state.search = q || '';
    renderCatalogo();
    return true;
  }

  function siguienteEpisodioSiAplica() {
    if (!state.currentSeriesCtx) return false;
    var ctx = state.currentSeriesCtx;
    if (ctx.epIndex + 1 < ctx.episodes.length) {
      reproducirEpisodio(ctx.series, ctx.episodes, ctx.epIndex + 1);
      return true;
    }
    return false;
  }

  function anteriorEpisodioSiAplica() {
    if (!state.currentSeriesCtx) return false;
    var ctx = state.currentSeriesCtx;
    if (ctx.epIndex - 1 >= 0) {
      reproducirEpisodio(ctx.series, ctx.episodes, ctx.epIndex - 1);
      return true;
    }
    return false;
  }

  function initCatalogo() {
    inyectarEstilosCatalogo();
    asegurarContenedoresDOM();
    syncCatCounters();

    // Auto-avanzar al siguiente episodio al terminar MP4 de una serie
    var vp = document.getElementById('vp');
    if (vp && !vp._cicCatEndedBound) {
      vp._cicCatEndedBound = true;
      vp.addEventListener('ended', function () {
        if (state.currentSeriesCtx && state.currentSeriesCtx.epIndex + 1 < state.currentSeriesCtx.episodes.length) {
          if (typeof showToast === 'function') showToast('⏭ Siguiente capítulo...');
          siguienteEpisodioSiAplica();
        }
      });
    }

    // Precargar contadores silenciosamente en segundo plano (sin bloquear TV)
    setTimeout(function () {
      cargarPeliculas();
    }, 3500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCatalogo);
  } else {
    initCatalogo();
  }function

  verificarEnlacesCatalogo() {return _verificarEnlacesCatalogo.apply(this, arguments);}function _verificarEnlacesCatalogo() {_verificarEnlacesCatalogo = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee5() {var lote, btn;return _regenerator().w(function (_context5) {while (1) switch (_context5.n) {case 0:if (!(
            state.verifying || !window.CICLinkGuard)) {_context5.n = 1;break;}return _context5.a(2);case 1:
            lote = state.filtered.slice(0, Math.max(24, Math.min(state.rendered, 48)));if (
            lote.length) {_context5.n = 2;break;}return _context5.a(2);case 2:
            state.verifying = true;
            btn = document.getElementById('cat-verify-btn');
            if (btn) btn.textContent = '⏳ 0/' + lote.length;
            if (typeof showToast === 'function') showToast('🔍 Verificando ' + lote.length + ' enlaces...');_context5.n = 3;return (

              window.CICLinkGuard.verificarLote(
                lote,
                obtenerUrlPrincipal,
                function (done, total, it, ok) {
                  if (btn) btn.textContent = '⏳ ' + done + '/' + total;
                  var card = document.querySelector('.pcard[data-cid="' + CSS.escape(it.id) + '"]');
                  if (card) {
                    card.classList.toggle('is-dead', !ok);
                    var badges = card.querySelector('.pcard-badges');
                    if (badges) {
                      var oldDead = badges.querySelector('.pcard-badge.dead');
                      var oldOk = badges.querySelector('.pcard-badge.ok');
                      if (oldDead) oldDead.remove();
                      if (oldOk) oldOk.remove();
                      var sp = document.createElement('span');
                      sp.className = 'pcard-badge ' + (ok ? 'ok' : 'dead');
                      sp.textContent = ok ? '✓ OK' : '⚠️ Caído';
                      badges.insertBefore(sp, badges.firstChild);
                    }
                  }
                },
                function (total, dead) {
                  state.verifying = false;
                  if (typeof showToast === 'function') {
                    showToast('✅ ' + (total - dead) + ' funcionando · ⚠️ ' + dead + ' caídos');
                  }
                  renderFiltros();
                }
              ));case 3:return _context5.a(2);}}, _callee5);}));return _verificarEnlacesCatalogo.apply(this, arguments);}


  // Qué película o capítulo se está viendo (para "Continuar viendo")
  function reproduccionActual() {
    var c = state.currentSeriesCtx;
    if (c) return { modo: 'series', id: c.series.id, ep: c.epIndex, clave: c.series.id + '#' + c.epIndex };
    if (typeof curCh !== 'undefined' && curCh && curCh.type === 'movie') {
      return { modo: 'movies', id: curCh.id, ep: 0, clave: curCh.id };
    }
    return null;
  }

  // Vuelve a abrir lo guardado. Devuelve false mientras el catálogo no ha cargado
  function reanudarCatalogo(g) {
    if (state.activeMode !== g.modo) return false;
    var item = buscarItemPorId(g.id);
    if (!item) return false;
    if (g.modo === 'movies') {
      state.currentDetail = item;
      reproducirPelicula(item);
      return true;
    }
    var eps = [];
    (item.seasons || []).forEach(function (se) {
      (se.episodes || []).forEach(function (ep) {
        if (ep && safeHttpUrl(ep.videoUrl)) eps.push(ep);
      });
    });
    if (!eps.length) return false;
    state.currentDetail = item;
    reproducirEpisodio(item, eps, Math.min(g.ep || 0, eps.length - 1));
    return true;
  }

  // ── Recomendados según lo que ve el usuario ──────────
  var TEMAS = {
    accion: /acci[oó]n|action|batalla|battle|lucha|pelea|fight|ninja|samur|guerrer|warrior|combat/i,
    aventura: /aventura|adventure|viaje|journey|quest|tesoro|treasure/i,
    fantasia: /fantas[ií]a|fantasy|magia|magic|dragon|drag[oó]n/i,
    ficcion: /ciencia ficci[oó]n|sci-?fi|space|espacial|robot|mecha|alien|futur/i,
    terror: /terror|horror|suspenso|thriller|zombi|vampir|monstr|monster|ghost|fantasma/i,
    crimen: /crimen|crime|detective|polic[ií]a|police|murder|asesin|misterio|mystery/i,
    comedia: /comedia|comedy|humor|sitcom|funny|divertid/i,
    western: /western|cowboy|vaquero|oeste/i,
    romance: /romance|romantic|\blove\b|amor/i,
    infantil: /infantil|dibujos|kids|children|ni[ñn]os|cartoon/i
  };
  function rasgos(x) {
    if (x._rasgos) return x._rasgos;
    var texto = x.title + ' ' + (x.genre || '') + ' ' + (x.synopsis || '');
    var base = String(x.genre || '').split('·')[0].trim();
    var t = [], k;
    for (k in TEMAS) { if (TEMAS[k].test(texto)) t.push(k); }
    x._rasgos = {
      anime: /anime/i.test(x.title + ' ' + (x.genre || '')),
      base: /^(Series|Cine) (Cl[aá]sic|en Vivo)/.test(base) ? '' : base,
      temas: t
    };
    return x._rasgos;
  }

  function parecido(a, b) {
    var ra = rasgos(a), rb = rasgos(b), p = 0;
    if (ra.anime !== rb.anime) p -= 4;else if (ra.anime) p += 6;
    if (ra.base && ra.base === rb.base) p += 4;
    ra.temas.forEach(function (t) { if (rb.temas.indexOf(t) !== -1) p += 3; });
    if (p <= 0) return 0; // sin nada en común no se recomienda
    if (a.language === b.language) p += 2;else if (b.language === 'Español') p += 1;
    return p;
  }

  function calcularRecomendados(vistos, max) {
    var todo = state.series.map(function (x) { return { x: x, modo: 'series' }; }).
    concat(state.movies.map(function (x) { return { x: x, modo: 'movies' }; }));
    var porId = {};
    todo.forEach(function (e) { porId[e.modo + ':' + e.x.id] = e.x; });
    var semillas = vistos.map(function (v) { return porId[v.modo + ':' + v.id]; }).filter(Boolean).slice(0, 8);
    if (!semillas.length) return null;
    var ya = {};
    vistos.forEach(function (v) { ya[v.modo + ':' + v.id] = true; });
    var infantil = rasgos(semillas[0]).temas.indexOf('infantil') !== -1;
    var lista = [];
    todo.forEach(function (e) {
      if (ya[e.modo + ':' + e.x.id]) return;
      var r = rasgos(e.x);
      if (infantil && r.temas.indexOf('infantil') === -1 && !r.anime) return;
      var p = 0;
      // Lo último visto pesa más que lo antiguo
      semillas.forEach(function (s, i) { p += parecido(s, e.x) * (i === 0 ? 3 : 1 / (i + 1)); });
      if (p > 0 && e.x.image) lista.push({ x: e.x, modo: e.modo, p: p });
    });
    lista.sort(function (a, b) { return b.p - a.p; });
    var nombres = {};
    lista = lista.filter(function (e) {
      var n = e.x.title.toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').trim();
      if (nombres[n]) return false;
      nombres[n] = true;
      return true;
    });
    return { porque: semillas[0].title, lista: lista.slice(0, max) };
  }

  function pintarRecomendados() {
    var grid = document.getElementById('cat-grid');
    if (!grid || !state.activeMode) return;
    var caja = document.getElementById('cat-reco');
    var vistos = [];
    try {vistos = JSON.parse(localStorage.getItem('cicGustos')) || [];} catch (e) {}
    // Puede haber visto del otro tipo: cargar esa lista también
    if (vistos.length) {
      if (!state.seriesLoaded && !state.loadingSeries) cargarSeries().then(pintarRecomendados);
      if (!state.moviesLoaded && !state.loadingMovies) cargarPeliculas().then(pintarRecomendados);
    }
    var r = vistos.length ? calcularRecomendados(vistos, 500) : null;
    if (r) r.lista = r.lista.filter(function (e) {return e.modo === state.activeMode;}).slice(0, 14);
    if (!r || !r.lista.length || state.search || state.lang === 'favs') {
      if (caja) caja.parentNode.removeChild(caja);
      return;
    }
    if (!caja) {
      caja = document.createElement('div');
      caja.id = 'cat-reco';
      caja.style.cssText = 'flex:0 0 auto;width:100%;box-sizing:border-box;padding:0 10px 10px;min-width:0';
      grid.parentNode.insertBefore(caja, grid);
    }
    caja.innerHTML = '<div style="font-size:13px;font-weight:700;margin:4px 0 8px">✨ Porque viste ' + escHtml(r.porque) + '</div>' +
    '<div style="display:flex;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:6px">' +
    r.lista.map(function (e) {
      return '<button type="button" data-rm="' + e.modo + '" data-rid="' + escHtml(e.x.id) + '" title="' + escHtml(e.x.title) + '" ' +
      'style="flex:0 0 104px;width:104px;min-width:0;overflow:hidden;margin-right:8px;padding:0;border:0;background:none;color:inherit;cursor:pointer;text-align:left">' +
      '<img src="' + escHtml(safeHttpUrl(e.x.image)) + '" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:104px;height:148px;object-fit:cover;border-radius:8px;background:#1b1b2a;display:block">' +
      '<span style="display:block;font-size:10.5px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (e.modo === 'series' ? '🎞 ' : '🎬 ') + escHtml(e.x.title) + '</span></button>';
    }).join('') + '</div>';
    caja.onclick = function (ev) {
      var b = ev.target.closest('[data-rid]');
      if (b) abrirRecomendado(b.getAttribute('data-rm'), b.getAttribute('data-rid'));
    };
  }

  function abrirRecomendado(modo, id) {
    if (state.activeMode !== modo && typeof setMode === 'function') setMode(modo);
    var visto = modo === 'series' ? leerCaps()['series:' + id] : null;
    reanudarCatalogo({ modo: modo, id: id, ep: visto ? visto.e : 0 });
  }

  // Favoritos llegados desde otro equipo
  function recargarFavoritos() {
    try {state.favs = JSON.parse(localStorage.getItem(CAT_FAVS_KEY) || '{}');} catch (e) {return;}
    mudarMovidas();
    if (!state.activeMode) return;
    renderFiltros();
    if (state.lang === 'favs') renderCatalogo();
  }

  // Lo que antes estaba en Series y ahora está en Cine conserva favorito y avance
  function mudarMovidas() {
    if (!state.moviesLoaded || !state.seriesLoaded) return;
    var caps = leerCaps(), avance = {}, ultimo = null, cambio = false;
    try {avance = JSON.parse(localStorage.getItem('cicAvance')) || {};} catch (e) {}
    try {ultimo = JSON.parse(localStorage.getItem('cicUltimo'));} catch (e) {}
    function nuevoId(id) {
      if (!esSerie(id) || buscarEnTodo(id)) return '';
      var m = 'mov-' + id.slice(4);
      return buscarEnTodo(m) ? m : '';
    }
    Object.keys(state.favs).forEach(function (id) {
      var m = nuevoId(id);
      if (!m) return;
      delete state.favs[id];
      state.favs[m] = true;
      cambio = true;
    });
    if (cambio) guardarFavs();
    Object.keys(caps).forEach(function (k) {
      if (k.indexOf('series:') !== 0) return;
      var id = k.slice(7), m = nuevoId(id);
      if (!m) return;
      if (!caps['movies:' + m]) caps['movies:' + m] = { e: 0, f: caps[k].f, fin: caps[k].fin };
      delete caps[k];
      if (avance[id + '#0']) {avance[m] = avance[id + '#0'];delete avance[id + '#0'];}
      cambio = true;
    });
    if (ultimo && ultimo.modo === 'series' && nuevoId(ultimo.id)) {
      var u = nuevoId(ultimo.id);
      localStorage.setItem('cicUltimo', JSON.stringify({ modo: 'movies', id: u, ep: 0, clave: u }));
    }
    if (!cambio) return;
    localStorage.setItem('cicCaps', JSON.stringify(caps));
    localStorage.setItem('cicAvance', JSON.stringify(avance));
  }

  // ── Continuar viendo ─────────────────────────────────
  function leerCaps() {
    try {return JSON.parse(localStorage.getItem('cicCaps')) || {};} catch (e) {return {};}
  }
  // Capítulo por el que iba una serie (0 si no la ha visto)
  function capGuardado(id, total) {
    var c = leerCaps()['series:' + id];
    return c && !c.fin ? Math.max(0, Math.min(c.e || 0, total - 1)) : 0;
  }
  function pintarContinuar() {
    var grid = document.getElementById('cat-grid');
    if (!grid || !state.activeMode) return;
    var caja = document.getElementById('cat-cont');
    mudarMovidas();
    var caps = leerCaps(), avance = {};
    try {avance = JSON.parse(localStorage.getItem('cicAvance')) || {};} catch (e) {}
    var claves = Object.keys(caps).filter(function (k) {return !caps[k].fin && k.indexOf(state.activeMode + ':') === 0;});
    claves.sort(function (a, b) {return caps[b].f - caps[a].f;});
    claves = claves.slice(0, 10);
    // Puede haber visto del otro tipo: cargar esa lista también
    var falta = function (modo) {return claves.some(function (k) {return k.indexOf(modo + ':') === 0;});};
    if (falta('series') && !state.seriesLoaded && !state.loadingSeries) cargarSeries().then(pintarContinuar);
    if (falta('movies') && !state.moviesLoaded && !state.loadingMovies) cargarPeliculas().then(pintarContinuar);
    var lista = [];
    claves.forEach(function (k) {
      var modo = k.slice(0, k.indexOf(':')), id = k.slice(k.indexOf(':') + 1);
      var x = (modo === 'series' ? state.series : state.movies).filter(function (y) {return y.id === id;})[0];
      if (!x) return;
      var c = caps[k], p = avance[modo === 'series' ? id + '#' + c.e : id];
      var min = p ? Math.floor(p.t / 60) + ':' + (p.t % 60 < 10 ? '0' : '') + p.t % 60 : '';
      var donde = (modo === 'series' ? 'Cap. ' + (c.e + 1) + (min ? ' · ' : '') : '') + min;
      lista.push({ modo: modo, x: x, donde: donde });
    });
    if (!lista.length || state.search || state.lang === 'favs') {
      if (caja) caja.parentNode.removeChild(caja);
      return;
    }
    if (!caja) {
      caja = document.createElement('div');
      caja.id = 'cat-cont';
      caja.style.cssText = 'flex:0 0 auto;width:100%;box-sizing:border-box;padding:0 10px 10px;min-width:0';
    }
    var reco = document.getElementById('cat-reco');
    grid.parentNode.insertBefore(caja, reco || grid);
    caja.innerHTML = '<div style="font-size:13px;font-weight:700;margin:6px 0">▶ Continuar viendo</div>' +
    '<div style="display:flex;overflow-x:auto;-webkit-overflow-scrolling:touch">' + lista.map(function (e) {
      return '<button type="button" data-rm="' + e.modo + '" data-rid="' + escHtml(e.x.id) + '" title="' + escHtml(e.x.title) + '" ' +
      'style="flex:0 0 104px;width:104px;min-width:0;overflow:hidden;margin-right:8px;padding:0;border:0;background:none;color:inherit;cursor:pointer;text-align:left">' +
      '<img src="' + escHtml(safeHttpUrl(e.x.image)) + '" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:104px;height:148px;object-fit:cover;border-radius:8px;background:#1b1b2a;display:block">' +
      '<span style="display:block;font-size:10.5px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (e.modo === 'series' ? '🎞 ' : '🎬 ') + escHtml(e.x.title) + '</span>' +
      '<span style="display:block;font-size:10.5px;color:#ff6f9a;font-weight:700">' + e.donde + '</span></button>';
    }).join('') + '</div>';
    caja.onclick = function (ev) {
      var b = ev.target.closest('[data-rid]');
      if (b) abrirRecomendado(b.getAttribute('data-rm'), b.getAttribute('data-rid'));
    };
  }

  // Entrega las recomendaciones a la barra superior y a la pantalla final
  function pedirRecomendados(max, listo, intentos) {
    var vistos = [];
    try {vistos = JSON.parse(localStorage.getItem('cicGustos')) || [];} catch (e) {}
    if (!vistos.length) return;
    if (!state.seriesLoaded || !state.moviesLoaded) {
      if (!state.seriesLoaded && !state.loadingSeries) cargarSeries();
      if (!state.moviesLoaded && !state.loadingMovies) cargarPeliculas();
      if ((intentos || 0) < 60) setTimeout(function () {pedirRecomendados(max, listo, (intentos || 0) + 1);}, 500);
      return;
    }
    var r = calcularRecomendados(vistos, max);
    if (!r) return;
    listo(r.lista.map(function (e) {
      return { modo: e.modo, id: e.x.id, titulo: e.x.title, imagen: safeHttpUrl(e.x.image) };
    }), r.porque);
  }

  // API pública usada por index.html
  window.CICCatalogo = {
    activar: activarModoCatalogo,
    salir: salirModoCatalogo,
    estaActivo: function estaActivo() {return !!state.activeMode;},
    buscar: buscarEnCatalogo,
    actual: reproduccionActual,
    reanudar: reanudarCatalogo,
    recomendar: pintarRecomendados,
    recargarFavoritos: recargarFavoritos,
    datos: datosDe,
    verFavoritos: verFavoritos,
    continuar: pintarContinuar,
    recomendados: pedirRecomendados,
    abrir: abrirRecomendado,
    siguienteEpisodio: siguienteEpisodioSiAplica,
    anteriorEpisodio: anteriorEpisodioSiAplica,
    cerrarDetalle: cerrarDetalle,
    cargarPeliculas: cargarPeliculas,
    cargarSeries: cargarSeries,
    limpiarSubtitulos: limpiarSubtitulos,
    verificarVisibles: verificarEnlacesCatalogo,
    obtenerStats: function obtenerStats() {
      return { peliculas: state.movies.length, series: state.series.length };
    }
  };
})();
