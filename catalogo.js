// ═══════════════════════════════════════════════════════════════
// catalogo.js — CIC TV (Catálogo de Películas y Series)
// Carga peliculas.json y series.json (local primero, luego GitHub)
// Soporta MP4 directo, HLS 24/7, subtítulos SRT->VTT y episodios
// ═══════════════════════════════════════════════════════════════

(function() {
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
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  function totalCatFavs() {
    return Object.keys(state.favs).length;
  }

  function syncCatCounters() {
    var mCount = state.movies.length;
    var sCount = state.series.length;
    var setTxt = function(id, v) {
      var el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    setTxt('cn-movies', mCount || '1181');
    setTxt('cn-series', sCount || '1577');
    setTxt('cnt-movies-hdr', mCount ? mCount : '');
    setTxt('cnt-series-hdr', sCount ? sCount : '');
  }

  async function fetchJsonConFallback(filename) {
    var localPaths = ['./' + filename, '/' + filename];
    for (var i = 0; i < localPaths.length; i++) {
      try {
        var r = await fetch(localPaths[i], { cache: 'default' });
        if (r.ok) {
          var ct = (r.headers.get('content-type') || '').toLowerCase();
          if (ct.indexOf('json') !== -1 || ct.indexOf('octet-stream') !== -1 || ct === '') {
            return await r.json();
          }
        }
      } catch (e) {}
    }
    var res = await fetch(GITHUB_RAW + filename, { cache: 'default' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' al cargar ' + filename);
    return await res.json();
  }

  async function cargarPeliculas() {
    if (state.moviesLoaded || state.loadingMovies) return state.movies;
    state.loadingMovies = true;
    state.cacheError = '';
    try {
      var data = await fetchJsonConFallback('peliculas.json');
      var list = Array.isArray(data) ? data : (data.movies || []);
      state.movies = list.filter(function(m) {
        return m && m.id && m.title && safeHttpUrl(m.videoUrl);
      });
      state.moviesLoaded = true;
      syncCatCounters();
      if (state.activeMode === 'movies') renderCatalogo();
      if (typeof showToast === 'function' && state.activeMode === 'movies') {
        showToast('🎬 ' + state.movies.length + ' películas cargadas');
      }
    } catch (e) {
      state.cacheError = e.message || 'No se pudo cargar el catálogo de películas';
      console.warn('[Catalogo] Error peliculas.json:', e);
      if (state.activeMode === 'movies') renderCatalogo();
    } finally {
      state.loadingMovies = false;
    }
    return state.movies;
  }

  async function cargarSeries() {
    if (state.seriesLoaded || state.loadingSeries) return state.series;
    state.loadingSeries = true;
    state.cacheError = '';
    try {
      var data = await fetchJsonConFallback('series.json');
      var list = Array.isArray(data) ? data : (data.series || []);
      state.series = list.filter(function(s) {
        if (!s || !s.id || !s.title || !Array.isArray(s.seasons)) return false;
        return s.seasons.some(function(se) {
          return Array.isArray(se.episodes) && se.episodes.some(function(ep) {
            return ep && safeHttpUrl(ep.videoUrl);
          });
        });
      });
      state.seriesLoaded = true;
      syncCatCounters();
      if (state.activeMode === 'series') renderCatalogo();
      if (typeof showToast === 'function' && state.activeMode === 'series') {
        showToast('🎞 ' + state.series.length + ' series cargadas');
      }
    } catch (e) {
      state.cacheError = e.message || 'No se pudo cargar el catálogo de series';
      console.warn('[Catalogo] Error series.json:', e);
      if (state.activeMode === 'series') renderCatalogo();
    } finally {
      state.loadingSeries = false;
    }
    return state.series;
  }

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
    return ep0 ? (ep0.videoUrl || '') : '';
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

    var res = src.filter(function(item) {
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
          (item.title || '') + ' ' +
          (item.genre || '') + ' ' +
          (item.year || '') + ' ' +
          (item.language || '') + ' ' +
          (item.synopsis || '')
        ).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }

      return true;
    });

    // Priorizar Español con póster HD, luego Subtitulado ES, luego Inglés con póster HD
    if (!q) {
      res.sort(function(a, b) {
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
      '.cat-chips-row { display: flex; gap: 5px; overflow-x: auto; scrollbar-width: none; padding-bottom: 1px; -webkit-overflow-scrolling: touch; }',
      '.cat-chips-row::-webkit-scrollbar { display: none; }',
      '.cat-chip { flex-shrink: 0; padding: 4px 10px; border-radius: 14px; border: 1px solid var(--border); background: var(--bg3); color: var(--text2); font-size: 11px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: all .15s; }',
      '.cat-chip:hover { border-color: var(--accent); color: var(--text); }',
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
      'body.cat-mode-active.cat-playing .player-zone { display: flex !important; flex-direction: column !important; flex-shrink: 0 !important; height: clamp(190px, 38vh, 330px) !important; overflow: hidden !important; position: relative !important; z-index: 10 !important; }',
      'html.force-desktop body.cat-mode-active.cat-playing .player-zone { display: flex !important; flex-direction: row !important; height: clamp(200px, 40vh, 350px) !important; overflow: hidden !important; }',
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
      'body.cat-mode-active #cat-wrap { display: flex !important; }',
      'body.cat-mode-active #rec-bar { display: none !important; }'
    ].join('\n');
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
      document.getElementById('cpb-eps').onclick = function() {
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
        sc.addEventListener('scroll', function() {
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
      modal.addEventListener('click', function(e) {
        if (e.target === modal) cerrarDetalle();
      });
      document.body.appendChild(modal);
    }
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
    var langKeys = Object.keys(langCounts).sort(function(a, b) {
      var ia = langOrder.indexOf(a);
      var ib = langOrder.indexOf(b);
      if (ia === -1 && ib === -1) return langCounts[b] - langCounts[a];
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

    var lHtml = '<button class="cat-chip lang' + (state.lang === 'all' ? ' active' : '') + '" data-lang="all">🌐 Todos (' + src.length + ')</button>';
    lHtml += '<button class="cat-chip lang' + (state.lang === 'favs' ? ' active' : '') + '" data-lang="favs">⭐ Favoritos (' + totalCatFavs() + ')</button>';
    langKeys.forEach(function(lg) {
      lHtml += '<button class="cat-chip lang' + (state.lang === lg ? ' active' : '') + '" data-lang="' + escHtml(lg) + '">' + escHtml(lg) + ' (' + langCounts[lg] + ')</button>';
    });
    langsEl.innerHTML = lHtml;
    langsEl.onclick = function(e) {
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
    var gKeys = Object.keys(genreCounts).sort(function(a, b) {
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
    gKeys.forEach(function(gk) {
      gHtml += '<button class="cat-chip' + (state.genre === gk ? ' active' : '') + '" data-genre="' + escHtml(gk) + '">' + escHtml(gk) + ' (' + genreCounts[gk] + ')</button>';
    });
    genresEl.innerHTML = gHtml;
    genresEl.onclick = function(e) {
      var actBtn = e.target.closest('[data-action]');
      if (actBtn) {
        var act = actBtn.getAttribute('data-action');
        if (act === 'verify') verificarEnlacesCatalogo();
        else if (act === 'hidedead') { state.hideDead = !state.hideDead; renderCatalogo(); }
        return;
      }
      var btn = e.target.closest('[data-genre]');
      if (!btn) return;
      state.genre = btn.getAttribute('data-genre');
      renderCatalogo();
    };
  }

  function buildCardHtml(item) {
    var isSeries = state.activeMode === 'series';
    var img = safeHttpUrl(item.image);
    var fav = isCatFav(item.id);
    var isEs = item.language === 'Español' || item.language === 'Subtitulado ES';
    var epCount = isSeries ? contarEpisodios(item) : 0;
    var isDead = estaMarcadoCaido(item);

    var badges = '';
    if (isDead) badges += '<span class="pcard-badge dead">⚠️ Caído</span>';
    if (isEs) badges += '<span class="pcard-badge es">' + (item.language === 'Subtitulado ES' ? 'SUB ES' : 'ES') + '</span>';
    if (isSeries && epCount > 1) badges += '<span class="pcard-badge">' + epCount + ' eps</span>';

    var fbIcon = isSeries ? '🎞' : '🎬';
    var safeTitle = escHtml(item.title);
    var posterHtml = img
      ? '<img class="pcard-poster" src="' + escHtml(img) + '" alt="' + safeTitle + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.style.display=\'none\';var fb=this.nextElementSibling;if(fb)fb.style.display=\'flex\';">' +
        '<div class="pcard-fb" style="display:none;"><span>' + fbIcon + '</span>' + safeTitle.slice(0, 28) + '</div>'
      : '<div class="pcard-fb"><span>' + fbIcon + '</span>' + safeTitle.slice(0, 28) + '</div>';

    var metaParts = [];
    if (item.year) metaParts.push(item.year);
    if (!isSeries && item.durationLabel) metaParts.push(item.durationLabel);
    else if (isSeries) metaParts.push(epCount > 1 ? epCount + ' capítulos' : '1 capítulo');

    var infoLabel = (isSeries && epCount > 1) ? '📑 ' + epCount : 'ℹ';
    var infoTitle = (isSeries && epCount > 1) ? 'Ver capítulos y detalles' : 'Ver sinopsis y detalles';

    return (
      '<div class="pcard' + (isDead ? ' is-dead' : '') + '" data-cid="' + escHtml(item.id) + '" title="Clic para reproducir ' + safeTitle + '">' +
        '<div class="pcard-poster-wrap">' +
          posterHtml +
          '<div class="pcard-scrim"></div>' +
          '<div class="pcard-play-ov"><div class="pcard-play-circle">▶</div></div>' +
          '<div class="pcard-badges">' + badges + '</div>' +
          '<button type="button" class="pcard-fav' + (fav ? ' on' : '') + '" data-cfav="' + escHtml(item.id) + '" title="Favorito">' + (fav ? '⭐' : '☆') + '</button>' +
          '<button type="button" class="pcard-info-btn" data-cinfo="' + escHtml(item.id) + '" title="' + infoTitle + '">' + infoLabel + '</button>' +
        '</div>' +
        '<div class="pcard-info">' +
          '<div class="pcard-title" title="' + safeTitle + '">' + safeTitle + '</div>' +
          '<div class="pcard-meta">' + escHtml(metaParts.join(' · ') || genreBase(item.genre)) + '</div>' +
        '</div>' +
      '</div>'
    );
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

    grid.onclick = function(e) {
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
      if (btnEl) { btnEl.classList.remove('on'); btnEl.textContent = '☆'; }
      if (typeof showToast === 'function') showToast('Quitado de favoritos del catálogo');
    } else {
      state.favs[id] = true;
      if (btnEl) { btnEl.classList.add('on'); btnEl.textContent = '⭐'; }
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
      grid.querySelectorAll('.pcard.cat-active').forEach(function(el) {
        el.classList.remove('cat-active');
      });
    }
    if (cardEl) cardEl.classList.add('cat-active');
    else if (id) {
      var match = document.querySelector('.pcard[data-cid="' + CSS.escape(id) + '"]');
      if (match) match.classList.add('cat-active');
    }
  }

  function reproducirDirectoPorId(id, cardEl) {
    var item = buscarItemPorId(id);
    if (!item) return;
    marcarCardActiva(cardEl, id);
    var isSeries = state.activeMode === 'series';
    if (!isSeries) {
      state.currentDetail = Object.assign({}, item, { _isSeries: false });
      reproducirPelicula(item);
    } else {
      var flatEps = [];
      (item.seasons || []).forEach(function(se) {
        (se.episodes || []).forEach(function(ep) {
          if (ep && safeHttpUrl(ep.videoUrl)) flatEps.push(ep);
        });
      });
      if (!flatEps.length) {
        if (typeof showToast === 'function') showToast('⚠️ Sin capítulos disponibles');
        return;
      }
      state.currentDetail = Object.assign({}, item, { _isSeries: true });
      reproducirEpisodio(item, flatEps, 0);
    }
  }

  function abrirDetallePorId(id) {
    var item = buscarItemPorId(id);
    if (!item) return;
    abrirDetalle(item, state.activeMode === 'series');
  }

  function abrirDetalle(item, isSeries) {
    state.currentDetail = item;
    var modal = document.getElementById('cat-modal');
    var dlg = document.getElementById('cat-dialog');
    if (!modal || !dlg) return;

    var img = safeHttpUrl(item.image);
    var posterHtml = img
      ? '<img class="cat-dialog-poster" src="' + escHtml(img) + '" alt="' + escHtml(item.title) + '" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'">'
      : '<div class="cat-dialog-poster-fb">' + (isSeries ? '🎞' : '🎬') + '</div>';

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
      (item.seasons || []).forEach(function(se) {
        (se.episodes || []).forEach(function(ep) {
          if (ep && safeHttpUrl(ep.videoUrl)) {
            eps.push({ season: se.number || 1, ep: ep });
          }
        });
      });

      bodyHtml +=
        '<div class="cat-dialog-actions">' +
          '<button type="button" class="cat-btn-play" id="cat-play-first-btn">▶ ' + (eps.length > 1 ? 'Ver Capítulo 1' : 'Reproducir ahora') + '</button>' +
          '<button type="button" class="cat-btn-sec" id="cat-fav-detail-btn">' + (fav ? '⭐ Favorito' : '☆ Guardar') + '</button>' +
        '</div>';

      bodyHtml += '<div style="font-size:12px;font-weight:700;color:var(--text);">Capítulos disponibles (' + eps.length + ')</div>';
      bodyHtml += '<div class="cat-ep-list">';
      eps.forEach(function(entry, idx) {
        var ep = entry.ep;
        bodyHtml +=
          '<button type="button" class="cat-ep-item" data-ep-idx="' + idx + '">' +
            '<div class="cat-ep-num">' + escHtml(ep.number || (idx + 1)) + '</div>' +
            '<div class="cat-ep-info">' +
              '<div class="cat-ep-title">' + escHtml(ep.title || ('Capítulo ' + (idx + 1))) + '</div>' +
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
      favDetailBtn.onclick = function() {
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
      if (pmBtn) pmBtn.onclick = function() {
        reproducirPelicula(item);
        cerrarDetalle();
      };
    } else {
      var flatEps = [];
      (item.seasons || []).forEach(function(se) {
        (se.episodes || []).forEach(function(ep) {
          if (ep && safeHttpUrl(ep.videoUrl)) flatEps.push(ep);
        });
      });

      var pfBtn = document.getElementById('cat-play-first-btn');
      if (pfBtn && flatEps.length) pfBtn.onclick = function() {
        reproducirEpisodio(item, flatEps, 0);
        cerrarDetalle();
      };

      dlg.querySelectorAll('[data-ep-idx]').forEach(function(el) {
        el.onclick = function() {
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
      vp.querySelectorAll('track').forEach(function(t) { t.remove(); });
    }
    if (state.activeVttUrl) {
      try { URL.revokeObjectURL(state.activeVttUrl); } catch (e) {}
      state.activeVttUrl = null;
    }
  }

  function srtAVtt(srtText) {
    var text = String(srtText || '').replace(/\r+/g, '');
    text = text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
    return 'WEBVTT\n\n' + text.trim();
  }

  async function cargarSubtitulosSrt(tracks) {
    limpiarSubtitulos();
    if (!Array.isArray(tracks) || !tracks.length) return;
    var vp = document.getElementById('vp');
    if (!vp) return;
    var t = tracks[0];
    var url = safeHttpUrl(t && t.url);
    if (!url) return;
    try {
      var res = await fetch(url);
      if (!res.ok) return;
      var srt = await res.text();
      if (!srt || srt.length < 10) return;
      var vtt = srtAVtt(srt);
      var blob = new Blob([vtt], { type: 'text/vtt' });
      state.activeVttUrl = URL.createObjectURL(blob);
      var tr = document.createElement('track');
      tr.kind = 'subtitles';
      tr.label = t.label || 'Español';
      tr.srclang = t.lang || 'es';
      tr.src = state.activeVttUrl;
      tr.default = true;
      vp.appendChild(tr);
    } catch (e) {
      console.warn('[Catalogo] No se pudo cargar subtítulo SRT:', e);
    }
  }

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
    if (ch.subtitleTracks.length) cargarSubtitulosSrt(ch.subtitleTracks);
    else limpiarSubtitulos();
  }

  function reproducirEpisodio(series, episodes, epIndex) {
    var ep = episodes[epIndex];
    if (!ep) return;
    state.currentSeriesCtx = { series: series, episodes: episodes, epIndex: epIndex };
    limpiarSubtitulos();
    var ch = {
      id: ep.id || (series.id + '_ep' + (epIndex + 1)),
      name: series.title + (episodes.length > 1 ? ' · Cap. ' + (ep.number || (epIndex + 1)) : ''),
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
      epsBtn.textContent = hasMulti
        ? '📑 Cap. ' + (ctx.epIndex + 1) + '/' + ctx.episodes.length
        : 'ℹ Detalles';
    }
  }

  function cerrarReproductorCatalogo() {
    document.body.classList.remove('cat-playing');
    limpiarSubtitulos();
    if (typeof hlsObj !== 'undefined' && hlsObj) {
      try { hlsObj.destroy(); } catch (e) {}
      hlsObj = null;
    }
    var vp = document.getElementById('vp');
    if (vp) {
      try { vp.pause(); vp.src = ''; vp.load(); } catch (e) {}
    }
    var ld = document.getElementById('ld');
    var er = document.getElementById('er');
    if (ld) ld.classList.remove('show');
    if (er) er.classList.remove('show');
  }

  function iniciarReproduccionCatalogo(ch) {
    if (typeof audioDesbloqueado !== 'undefined') audioDesbloqueado = true;
    try { localStorage.setItem('cicAutoplayOk', '1'); } catch (e) {}

    document.body.classList.add('cat-playing');
    actualizarBarraReproduccion(ch);

    if (typeof curCh !== 'undefined') curCh = ch;
    var pname = document.getElementById('pname');
    if (pname) pname.textContent = ch.name;

    var lb = document.getElementById('liveBadge');
    if (lb) {
      var isLive = ch.isHls === true;
      lb.textContent = ch.type === 'series' ? (isLive ? 'SERIE 24/7' : 'SERIE') : (isLive ? 'CINE 24/7' : 'PELÍCULA');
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
    var toggle = function(id, cls, on) {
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
    if (isSeries) cargarSeries();
    else cargarPeliculas();
  }

  function salirModoCatalogo() {
    state.activeMode = null;
    state.currentSeriesCtx = null;
    limpiarSubtitulos();
    document.body.classList.remove('cat-mode-active');
    document.body.classList.remove('cat-playing');
    ['sb-movies', 'sb-series', 'tab-movies', 'tab-series'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) el.classList.remove('active');
    });
    ['hbt-movies', 'hbt-series'].forEach(function(id) {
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
      vp.addEventListener('ended', function() {
        if (state.currentSeriesCtx && state.currentSeriesCtx.epIndex + 1 < state.currentSeriesCtx.episodes.length) {
          if (typeof showToast === 'function') showToast('⏭ Siguiente capítulo...');
          siguienteEpisodioSiAplica();
        }
      });
    }

    // Precargar contadores silenciosamente en segundo plano (sin bloquear TV)
    setTimeout(function() {
      cargarPeliculas();
    }, 3500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCatalogo);
  } else {
    initCatalogo();
  }

  async function verificarEnlacesCatalogo() {
    if (state.verifying || !window.CICLinkGuard) return;
    var lote = state.filtered.slice(0, Math.max(24, Math.min(state.rendered, 48)));
    if (!lote.length) return;
    state.verifying = true;
    var btn = document.getElementById('cat-verify-btn');
    if (btn) btn.textContent = '⏳ 0/' + lote.length;
    if (typeof showToast === 'function') showToast('🔍 Verificando ' + lote.length + ' enlaces...');

    await window.CICLinkGuard.verificarLote(
      lote,
      obtenerUrlPrincipal,
      function(done, total, it, ok) {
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
      function(total, dead) {
        state.verifying = false;
        if (typeof showToast === 'function') {
          showToast('✅ ' + (total - dead) + ' funcionando · ⚠️ ' + dead + ' caídos');
        }
        renderFiltros();
      }
    );
  }

  // API pública usada por index.html
  window.CICCatalogo = {
    activar: activarModoCatalogo,
    salir: salirModoCatalogo,
    estaActivo: function() { return !!state.activeMode; },
    buscar: buscarEnCatalogo,
    siguienteEpisodio: siguienteEpisodioSiAplica,
    anteriorEpisodio: anteriorEpisodioSiAplica,
    cerrarDetalle: cerrarDetalle,
    cargarPeliculas: cargarPeliculas,
    cargarSeries: cargarSeries,
    limpiarSubtitulos: limpiarSubtitulos,
    verificarVisibles: verificarEnlacesCatalogo,
    obtenerStats: function() {
      return { peliculas: state.movies.length, series: state.series.length };
    }
  };
})();
