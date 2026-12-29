function _toConsumableArray(r) {var a = _iterableToArray(r);return a === r ? _arrayLikeToArray(r) : a || _unsupportedIterableToArray(r) || _nonIterableSpread();}function _nonIterableSpread() {throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");}function _unsupportedIterableToArray(r, a) {if (r) {if ("string" == typeof r) return _arrayLikeToArray(r, a);var t = {}.toString.call(r).slice(8, -1);return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;}}function _iterableToArray(r) {var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r;if (null != e) {for (var t, o = [], a = e.call(r); !(t = a.next()).done;) o.push(t.value);return o;}}function _arrayLikeToArray(r, a) {(null == a || a > r.length) && (a = r.length);for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];return n;}function _regenerator() {
/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */var e,t,r = "function" == typeof Symbol ? Symbol : {},n = r.iterator || "@@iterator",o = r.toStringTag || "@@toStringTag";function i(r, n, o, i) {var c = n && n.prototype instanceof Generator ? n : Generator,u = Object.create(c.prototype);return _regeneratorDefine2(u, "_invoke", function (r, n, o) {var i,c,u,f = 0,p = o || [],y = !1,G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) {return i = t, c = 0, u = e, G.n = r, a;} };function d(r, n) {for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) {var o,i = p[t],d = G.p,l = i[2];r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0));}if (o || r > 1) return a;throw y = !0, n;}return function (o, p, l) {if (f > 1) throw TypeError("Generator is already running");for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) {i || (c ? (c > 1 && (G.n = c < 3 ? -1 : u), d(c, u)) : G.v = u);try {if (f = 2, i) {if (c || (o = "next"), t = i[o]) {if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object");if (!t.done) return t;u = t.value, c < 2 && (c = 0);} else 1 === c && (t = i.return) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1);i = e;} else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break;} catch (t) {i = e, c = 1, u = t;} finally {f = 1;}}return { value: t, done: y };};}(r, o, i), !0), u;}var a = {};function Generator() {}function GeneratorFunction() {}function GeneratorFunctionPrototype() {}t = Object.getPrototypeOf;var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () {return this;}), t),u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c);function f(e) {return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e;}return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () {return this;}), _regeneratorDefine2(u, "toString", function () {return "[object Generator]";}), (_regenerator = function _regenerator() {return { w: i, m: f };})();}function _regeneratorDefine2(e, r, n, t) {var i = Object.defineProperty;try {i({}, "", {});} catch (e) {i = 0;}_regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) {function o(r, n) {_regeneratorDefine2(e, r, function (e) {return this._invoke(r, n, e);});}r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2));}, _regeneratorDefine2(e, r, n, t);}function asyncGeneratorStep(n, t, e, r, o, a, c) {try {var i = n[a](c),u = i.value;} catch (n) {return void e(n);}i.done ? t(u) : Promise.resolve(u).then(r, o);}function _asyncToGenerator(n) {return function () {var t = this,e = arguments;return new Promise(function (r, o) {var a = n.apply(t, e);function _next(n) {asyncGeneratorStep(a, r, o, _next, _throw, "next", n);}function _throw(n) {asyncGeneratorStep(a, r, o, _next, _throw, "throw", n);}_next(void 0);});};} // ═══════════════════════════════════════════════════════════
// auth.js — CIC TV
// Sistema de registro, login y sincronización con Supabase
// ═══════════════════════════════════════════════════════════
var SB = {
  url: 'https://jrmzywlfmgobhwsoaogx.supabase.co',
  key: 'sb_publishable_YidKlw3onv8xWFwAKRatsg_fkkH1ZPO'
};

// Estado de sesión
var sbUser = null;
var sbSession = null;

// ════════════════════════════════════
// INICIALIZAR
// ════════════════════════════════════
window.addEventListener('load', function () {
  setTimeout(initAuth, 500);
});function

initAuth() {return _initAuth.apply(this, arguments);}function _initAuth() {_initAuth = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {var saved, ok, _t;return _regenerator().w(function (_context) {while (1) switch (_context.p = _context.n) {case 0:
          // Restaurar sesión guardada
          saved = localStorage.getItem('cic_session');if (!
          saved) {_context.n = 6;break;}_context.p = 1;

          sbSession = JSON.parse(saved);
          sbUser = sbSession.user;
          // Verificar que el token sigue válido
          _context.n = 2;return verificarSesion();case 2:ok = _context.v;if (!
          ok) {_context.n = 3;break;}
          onLogin(sbUser);_context.n = 4;break;case 3:_context.n = 4;return (


            refrescarToken());case 4:_context.n = 6;break;case 5:_context.p = 5;

          _t = _context.v;
          localStorage.removeItem('cic_session');case 6:


          renderAuthBtn();case 7:return _context.a(2);}}, _callee, null, [[1, 5]]);}));return _initAuth.apply(this, arguments);}


// ════════════════════════════════════
// RENDER BOTÓN AUTH EN HEADER
// ════════════════════════════════════
function renderAuthBtn() {
  var header = document.querySelector('.hd-right') || document.querySelector('header');
  if (!header) return;

  // Crear o actualizar botón de usuario
  var existing = document.getElementById('auth-btn-wrap');
  if (existing) existing.remove();

  var wrap = document.createElement('div');
  wrap.id = 'auth-btn-wrap';
  wrap.style.cssText = 'display:flex;align-items:center;gap:8px;margin-left:8px;';

  if (sbUser) {var _sbUser$user_metadata, _sbUser$email;
    var nombre = ((_sbUser$user_metadata = sbUser.user_metadata) === null || _sbUser$user_metadata === void 0 ? void 0 : _sbUser$user_metadata.nombre) || ((_sbUser$email = sbUser.email) === null || _sbUser$email === void 0 ? void 0 : _sbUser$email.split('@')[0]) || 'Usuario';
    wrap.innerHTML =
    '<button onclick="abrirPerfil()" style="' +
    'background:rgba(230,63,110,0.15);border:1px solid var(--accent);' +
    'color:var(--text);padding:4px 10px;border-radius:20px;cursor:pointer;' +
    'font-size:11px;display:flex;align-items:center;gap:6px;white-space:nowrap;">' +
    '<span style="width:22px;height:22px;border-radius:50%;background:var(--accent);' +
    'color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;">' +
    nombre[0].toUpperCase() + '</span>' +
    '<span>' + nombre + '</span>' +
    '</button>';
  } else {
    wrap.innerHTML =
    '<button onclick="abrirModal(\'login\')" style="' +
    'background:rgba(230,63,110,0.15);border:1px solid var(--accent);' +
    'color:var(--text);padding:5px 12px;border-radius:20px;cursor:pointer;' +
    'font-size:11px;white-space:nowrap;">' +
    '👤 Iniciar sesión' +
    '</button>';
  }

  // Insertar antes del botón de actualizar
  var btnRefresh = document.getElementById('btnRefresh') || header.lastElementChild;
  if (btnRefresh && btnRefresh.parentNode === header) {
    header.insertBefore(wrap, btnRefresh);
  } else {
    header.appendChild(wrap);
  }
}

// ════════════════════════════════════
// MODAL DE AUTH
// ════════════════════════════════════
function abrirModal(modo) {
  // Eliminar modal anterior si existe
  var old = document.getElementById('auth-modal');
  if (old) old.remove();

  var modal = document.createElement('div');
  modal.id = 'auth-modal';
  modal.style.cssText =
  'position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:99999;' +
  'display:flex;align-items:center;justify-content:center;padding:20px;' +
  'backdrop-filter:blur(4px);';

  modal.innerHTML = "\n    <div style=\"background:var(--bg2,#1a1a2e);border:1px solid var(--accent,#e63f6e);\n      border-radius:16px;width:100%;max-width:380px;padding:28px;position:relative;\">\n\n      <!-- Cerrar -->\n      <button onclick=\"cerrarModal()\" style=\"position:absolute;top:12px;right:14px;\n        background:none;border:none;color:var(--text2,#9090b0);font-size:18px;cursor:pointer;\">\u2715</button>\n\n      <!-- Logo -->\n      <div style=\"text-align:center;margin-bottom:20px;\">\n        <div style=\"font-size:28px;font-weight:800;color:var(--accent,#e63f6e);\">CIC TV</div>\n        <div style=\"font-size:12px;color:var(--text2,#9090b0);margin-top:4px;\">Sincroniza tus canales favoritos</div>\n      </div>\n\n      <!-- Tabs -->\n      <div style=\"display:flex;border-bottom:1px solid var(--border,rgba(255,255,255,0.1));margin-bottom:20px;\">\n        <button id=\"tab-login\" onclick=\"switchTab('login')\" style=\"flex:1;padding:8px;background:none;border:none;\n          color:".concat(
















    modo === 'login' ? 'var(--accent,#e63f6e)' : 'var(--text2,#9090b0)', ";\n          border-bottom:2px solid ").concat(
    modo === 'login' ? 'var(--accent,#e63f6e)' : 'transparent', ";\n          cursor:pointer;font-size:13px;font-weight:600;transition:all .2s;\">\n          Iniciar sesi\xF3n\n        </button>\n        <button id=\"tab-register\" onclick=\"switchTab('register')\" style=\"flex:1;padding:8px;background:none;border:none;\n          color:").concat(




    modo === 'register' ? 'var(--accent,#e63f6e)' : 'var(--text2,#9090b0)', ";\n          border-bottom:2px solid ").concat(
    modo === 'register' ? 'var(--accent,#e63f6e)' : 'transparent', ";\n          cursor:pointer;font-size:13px;font-weight:600;transition:all .2s;\">\n          Registrarse\n        </button>\n      </div>\n\n      <!-- Formulario Login -->\n      <div id=\"form-login\" style=\"display:").concat(






    modo === 'login' ? 'block' : 'none', "\">\n        <div style=\"margin-bottom:14px;\">\n          <input id=\"login-email\" type=\"email\" placeholder=\"Correo electr\xF3nico\"\n            style=\"width:100%;padding:11px 14px;border-radius:10px;border:1px solid var(--border,rgba(255,255,255,0.15));\n            background:var(--bg3,rgba(255,255,255,0.05));color:var(--text,#f0f0f8);font-size:14px;outline:none;box-sizing:border-box;\"\n            onkeydown=\"if(event.key==='Enter')doLogin()\">\n        </div>\n        <div style=\"margin-bottom:18px;position:relative;\">\n          <input id=\"login-pass\" type=\"password\" placeholder=\"Contrase\xF1a\"\n            style=\"width:100%;padding:11px 14px;border-radius:10px;border:1px solid var(--border,rgba(255,255,255,0.15));\n            background:var(--bg3,rgba(255,255,255,0.05));color:var(--text,#f0f0f8);font-size:14px;outline:none;box-sizing:border-box;\"\n            onkeydown=\"if(event.key==='Enter')doLogin()\">\n        </div>\n        <button onclick=\"doLogin()\" id=\"btn-login\"\n          style=\"width:100%;padding:12px;background:var(--accent,#e63f6e);color:#fff;border:none;\n          border-radius:10px;font-size:14px;font-weight:700;cursor:pointer;transition:opacity .2s;\">\n          Iniciar sesi\xF3n\n        </button>\n        <div style=\"text-align:center;margin-top:12px;\">\n          <button onclick=\"doReset()\" style=\"background:none;border:none;color:var(--text2,#9090b0);\n            font-size:12px;cursor:pointer;text-decoration:underline;\">\n            \xBFOlvidaste tu contrase\xF1a?\n          </button>\n        </div>\n      </div>\n\n      <!-- Formulario Registro -->\n      <div id=\"form-register\" style=\"display:").concat(


























    modo === 'register' ? 'block' : 'none', "\">\n        <div style=\"margin-bottom:12px;\">\n          <input id=\"reg-nombre\" type=\"text\" placeholder=\"Tu nombre\"\n            style=\"width:100%;padding:11px 14px;border-radius:10px;border:1px solid var(--border,rgba(255,255,255,0.15));\n            background:var(--bg3,rgba(255,255,255,0.05));color:var(--text,#f0f0f8);font-size:14px;outline:none;box-sizing:border-box;\"\n            onkeydown=\"if(event.key==='Enter')doRegister()\">\n        </div>\n        <div style=\"margin-bottom:12px;\">\n          <input id=\"reg-email\" type=\"email\" placeholder=\"Correo electr\xF3nico\"\n            style=\"width:100%;padding:11px 14px;border-radius:10px;border:1px solid var(--border,rgba(255,255,255,0.15));\n            background:var(--bg3,rgba(255,255,255,0.05));color:var(--text,#f0f0f8);font-size:14px;outline:none;box-sizing:border-box;\"\n            onkeydown=\"if(event.key==='Enter')doRegister()\">\n        </div>\n        <div style=\"margin-bottom:18px;\">\n          <input id=\"reg-pass\" type=\"password\" placeholder=\"Contrase\xF1a (m\xEDn. 6 caracteres)\"\n            style=\"width:100%;padding:11px 14px;border-radius:10px;border:1px solid var(--border,rgba(255,255,255,0.15));\n            background:var(--bg3,rgba(255,255,255,0.05));color:var(--text,#f0f0f8);font-size:14px;outline:none;box-sizing:border-box;\"\n            onkeydown=\"if(event.key==='Enter')doRegister()\">\n        </div>\n        <button onclick=\"doRegister()\" id=\"btn-register\"\n          style=\"width:100%;padding:12px;background:var(--accent,#e63f6e);color:#fff;border:none;\n          border-radius:10px;font-size:14px;font-weight:700;cursor:pointer;transition:opacity .2s;\">\n          Crear cuenta\n        </button>\n      </div>\n\n      <!-- Mensaje de error/\xE9xito -->\n      <div id=\"auth-msg\" style=\"margin-top:14px;padding:10px 14px;border-radius:8px;\n        font-size:13px;text-align:center;display:none;\"></div>\n\n      <!-- Beneficios -->\n      <div style=\"margin-top:18px;padding:12px;background:rgba(230,63,110,0.08);\n        border-radius:10px;border:1px solid rgba(230,63,110,0.2);\">\n        <div style=\"font-size:11px;color:var(--text2,#9090b0);line-height:1.7;\">\n          \u2705 Favoritos sincronizados en todos tus dispositivos<br>\n          \u2705 Historial de canales vistos<br>\n          \u2705 Tus preferencias siempre disponibles<br>\n          \u2705 100% gratis\n        </div>\n      </div>\n    </div>\n  ");










































  document.body.appendChild(modal);
  // Cerrar al hacer clic fuera
  modal.addEventListener('click', function (e) {
    if (e.target === modal) cerrarModal();
  });
  // Focus en primer campo
  setTimeout(function () {
    var inp = document.getElementById(modo === 'login' ? 'login-email' : 'reg-nombre');
    if (inp) inp.focus();
  }, 100);
}

function switchTab(tab) {
  var isLogin = tab === 'login';
  document.getElementById('form-login').style.display = isLogin ? 'block' : 'none';
  document.getElementById('form-register').style.display = isLogin ? 'none' : 'block';
  var tL = document.getElementById('tab-login');
  var tR = document.getElementById('tab-register');
  if (tL) {tL.style.color = isLogin ? 'var(--accent,#e63f6e)' : 'var(--text2,#9090b0)';tL.style.borderBottom = isLogin ? '2px solid var(--accent,#e63f6e)' : '2px solid transparent';}
  if (tR) {tR.style.color = !isLogin ? 'var(--accent,#e63f6e)' : 'var(--text2,#9090b0)';tR.style.borderBottom = !isLogin ? '2px solid var(--accent,#e63f6e)' : '2px solid transparent';}
  mostrarAuthMsg('', '');
}

function cerrarModal() {
  var m = document.getElementById('auth-modal');
  if (m) m.remove();
}

function mostrarAuthMsg(msg, tipo) {
  var el = document.getElementById('auth-msg');
  if (!el) return;
  if (!msg) {el.style.display = 'none';return;}
  el.style.display = 'block';
  el.style.background = tipo === 'error' ? 'rgba(255,60,60,0.15)' : 'rgba(0,200,100,0.15)';
  el.style.color = tipo === 'error' ? '#ff6b6b' : '#00c864';
  el.style.border = '1px solid ' + (tipo === 'error' ? 'rgba(255,60,60,0.3)' : 'rgba(0,200,100,0.3)');
  el.textContent = msg;
}

function setBtnLoading(id, loading) {
  var btn = document.getElementById(id);
  if (!btn) return;
  btn.disabled = loading;
  btn.style.opacity = loading ? '0.6' : '1';
  if (loading) {
    if (btn.textContent !== '⏳ Procesando...') btn._texto = btn.textContent;
    btn.textContent = '⏳ Procesando...';
  } else if (btn._texto) btn.textContent = btn._texto;
}

// ════════════════════════════════════
// REGISTRO
// ════════════════════════════════════
function doRegister() {return _doRegister.apply(this, arguments);}function _doRegister() {_doRegister = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {var _document$getElementB2, _document$getElementB3, _document$getElementB4;var nombre, email, pass, res, msg, loginRes, session;return _regenerator().w(function (_context2) {while (1) switch (_context2.n) {case 0:
          nombre = (((_document$getElementB2 = document.getElementById('reg-nombre')) === null || _document$getElementB2 === void 0 ? void 0 : _document$getElementB2.value) || '').trim();
          email = (((_document$getElementB3 = document.getElementById('reg-email')) === null || _document$getElementB3 === void 0 ? void 0 : _document$getElementB3.value) || '').trim();
          pass = (((_document$getElementB4 = document.getElementById('reg-pass')) === null || _document$getElementB4 === void 0 ? void 0 : _document$getElementB4.value) || '').trim();if (

          nombre) {_context2.n = 1;break;}mostrarAuthMsg('Ingresa tu nombre', 'error');return _context2.a(2);case 1:if (!(
          !email || !email.includes('@'))) {_context2.n = 2;break;}mostrarAuthMsg('Correo inválido', 'error');return _context2.a(2);case 2:if (!(
          pass.length < 6)) {_context2.n = 3;break;}mostrarAuthMsg('La contraseña debe tener al menos 6 caracteres', 'error');return _context2.a(2);case 3:

          setBtnLoading('btn-register', true);_context2.n = 4;return (

            sbFetch('/auth/v1/signup', {
              email: email, password: pass,
              data: { nombre: nombre }
            }));case 4:res = _context2.v;if (!

          res.error) {_context2.n = 5;break;}
          setBtnLoading('btn-register', false);
          msg = res.error.message || 'Error al registrarse';
          if (msg.includes('already registered')) msg = 'Este correo ya está registrado — intenta iniciar sesión';
          mostrarAuthMsg(msg, 'error');return _context2.a(2);case 5:_context2.n = 6;return (




            sbFetch('/auth/v1/token?grant_type=password', {
              email: email, password: pass
            }));case 6:loginRes = _context2.v;

          setBtnLoading('btn-register', false);if (!(

          loginRes.access_token || loginRes.session)) {_context2.n = 7;break;}
          session = loginRes.access_token ? loginRes : loginRes.session;
          guardarSesion(session);
          onLogin(session.user || loginRes.user);
          cerrarModal();
          if (typeof showToast === 'function') showToast('¡Bienvenido a CIC TV, ' + nombre + '! 🎉');return _context2.a(2);case 7:



          // Cuenta creada — redirigir a login
          mostrarAuthMsg(loginRes.error && /not confirmed/i.test(loginRes.error.message) ?
          '✅ ¡Cuenta creada! Confirma tu correo con el enlace que te enviamos y luego inicia sesión.' :
          '✅ ¡Cuenta creada! Ahora inicia sesión.', 'ok');
          setTimeout(function () {switchTab('login');}, 1500);case 8:return _context2.a(2);}}, _callee2);}));return _doRegister.apply(this, arguments);}


// ════════════════════════════════════
// LOGIN
// ════════════════════════════════════
function doLogin() {return _doLogin.apply(this, arguments);}function _doLogin() {_doLogin = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3() {var _document$getElementB5, _document$getElementB6;var email, pass, res, msg, session;return _regenerator().w(function (_context3) {while (1) switch (_context3.n) {case 0:
          email = (((_document$getElementB5 = document.getElementById('login-email')) === null || _document$getElementB5 === void 0 ? void 0 : _document$getElementB5.value) || '').trim();
          pass = (((_document$getElementB6 = document.getElementById('login-pass')) === null || _document$getElementB6 === void 0 ? void 0 : _document$getElementB6.value) || '').trim();if (

          email) {_context3.n = 1;break;}mostrarAuthMsg('Ingresa tu correo', 'error');return _context3.a(2);case 1:if (
          pass) {_context3.n = 2;break;}mostrarAuthMsg('Ingresa tu contraseña', 'error');return _context3.a(2);case 2:

          setBtnLoading('btn-login', true);_context3.n = 3;return (

            sbFetch('/auth/v1/token?grant_type=password', {
              email: email, password: pass
            }));case 3:res = _context3.v;

          setBtnLoading('btn-login', false);if (!

          res.error) {_context3.n = 4;break;}
          msg = res.error.message || 'Error al iniciar sesión';
          if (msg.includes('Invalid login') || msg.includes('invalid_credentials')) {
            msg = 'Correo o contraseña incorrectos';
          } else if (msg.includes('Email not confirmed')) {
            // Intentar confirmar automáticamente via admin
            msg = 'Falta confirmar tu correo. Abre el mensaje que te enviamos y presiona el enlace (revisa también en spam).';
          } else if (msg.includes('Too many requests')) {
            msg = 'Demasiados intentos. Espera unos minutos.';
          }
          mostrarAuthMsg(msg, 'error');
          setBtnLoading('btn-login', false);return _context3.a(2);case 4:if (!(




          !res.access_token && !res.session)) {_context3.n = 5;break;}
          mostrarAuthMsg('Error al iniciar sesión. Intenta de nuevo.', 'error');
          setBtnLoading('btn-login', false);return _context3.a(2);case 5:



          session = res.access_token ? res : res.session;
          guardarSesion(session);
          onLogin(session.user || res.user);
          cerrarModal();
          if (typeof showToast === 'function') showToast('¡Bienvenido de vuelta! 👋');case 6:return _context3.a(2);}}, _callee3);}));return _doLogin.apply(this, arguments);}


// ════════════════════════════════════
// RESET CONTRASEÑA
// ════════════════════════════════════
function doReset() {return _doReset.apply(this, arguments);}function _doReset() {_doReset = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee4() {var _document$getElementB7;var email, res;return _regenerator().w(function (_context4) {while (1) switch (_context4.n) {case 0:
          email = (((_document$getElementB7 = document.getElementById('login-email')) === null || _document$getElementB7 === void 0 ? void 0 : _document$getElementB7.value) || '').trim();if (
          email) {_context4.n = 1;break;}mostrarAuthMsg('Ingresa tu correo primero', 'error');return _context4.a(2);case 1:_context4.n = 2;return (
            sbFetch('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email: email }));case 2:res = _context4.v;if (!
          res.error) {_context4.n = 3;break;}mostrarAuthMsg('Error: ' + res.error.message, 'error');return _context4.a(2);case 3:
          mostrarAuthMsg('✅ Revisa tu correo para restablecer tu contraseña', 'ok');case 4:return _context4.a(2);}}, _callee4);}));return _doReset.apply(this, arguments);}


// ════════════════════════════════════
// LOGOUT
// ════════════════════════════════════
function doLogout() {return _doLogout.apply(this, arguments);}function _doLogout() {_doLogout = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee5() {return _regenerator().w(function (_context5) {while (1) switch (_context5.n) {case 0:if (!(
          sbSession !== null && sbSession !== void 0 && sbSession.access_token)) {_context5.n = 1;break;}_context5.n = 1;return (
            sbFetch('/auth/v1/logout', {}, 'POST', sbSession.access_token));case 1:

          localStorage.removeItem('cic_session');
          sbUser = sbSession = null;
          onLogout();
          cerrarPerfil();
          renderAuthBtn();
          if (typeof showToast === 'function') showToast('Sesión cerrada');case 2:return _context5.a(2);}}, _callee5);}));return _doLogout.apply(this, arguments);}


// ════════════════════════════════════
// PANEL DE PERFIL
// ════════════════════════════════════
function abrirPerfil() {var _sbUser$email2;
  var old = document.getElementById('perfil-panel');
  if (old) {old.remove();return;}

  var meta = (sbUser === null || sbUser === void 0 ? void 0 : sbUser.user_metadata) || (sbUser === null || sbUser === void 0 ? void 0 : sbUser.raw_user_meta_data) || {};
  var nombre = meta.nombre || meta.name || meta.full_name || (sbUser === null || sbUser === void 0 || (_sbUser$email2 = sbUser.email) === null || _sbUser$email2 === void 0 ? void 0 : _sbUser$email2.split('@')[0]) || 'Usuario';
  var email = (sbUser === null || sbUser === void 0 ? void 0 : sbUser.email) || '';

  var panel = document.createElement('div');
  panel.id = 'perfil-panel';
  panel.style.cssText =
  'position:fixed;top:56px;right:12px;z-index:9999;' +
  'background:var(--bg2,#1a1a2e);border:1px solid var(--accent,#e63f6e);' +
  'border-radius:14px;padding:18px;width:240px;' +
  'box-shadow:0 8px 32px rgba(0,0,0,0.4);';

  panel.innerHTML = "\n    <div style=\"display:flex;align-items:center;gap:10px;margin-bottom:14px;\">\n      <div style=\"width:38px;height:38px;border-radius:50%;background:var(--accent,#e63f6e);\n        color:#fff;display:flex;align-items:center;justify-content:center;\n        font-size:16px;font-weight:700;flex-shrink:0;\">\n        ".concat(




    nombre[0].toUpperCase(), "\n      </div>\n      <div style=\"overflow:hidden;\">\n        <div style=\"font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\">").concat(


    nombre, "</div>\n        <div style=\"font-size:11px;color:var(--text2,#9090b0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\">").concat(
    email, "</div>\n      </div>\n    </div>\n    <hr style=\"border:none;border-top:1px solid var(--border,rgba(255,255,255,0.1));margin:0 0 12px;\">\n    <div style=\"display:flex;flex-direction:column;gap:6px;\">\n      <button onclick=\"sincronizarFavoritos()\" style=\"width:100%;padding:9px;background:rgba(230,63,110,0.1);\n        border:1px solid rgba(230,63,110,0.3);border-radius:8px;color:var(--text,#f0f0f8);\n        font-size:12px;cursor:pointer;text-align:left;\">\n        \uD83D\uDD04 Sincronizar favoritos\n      </button>\n      <button onclick=\"verEstadisticas()\" style=\"width:100%;padding:9px;background:rgba(255,255,255,0.05);\n        border:1px solid var(--border,rgba(255,255,255,0.1));border-radius:8px;color:var(--text,#f0f0f8);\n        font-size:12px;cursor:pointer;text-align:left;\">\n        \uD83D\uDCCA Mis estad\xEDsticas\n      </button>\n      <button onclick=\"doLogout()\" style=\"width:100%;padding:9px;background:rgba(255,60,60,0.1);\n        border:1px solid rgba(255,60,60,0.3);border-radius:8px;color:#ff6b6b;\n        font-size:12px;cursor:pointer;text-align:left;\">\n        \uD83D\uDEAA Cerrar sesi\xF3n\n      </button>\n    </div>\n    <div id=\"perfil-stats\" style=\"margin-top:12px;font-size:11px;color:var(--text2,#9090b0);\"></div>\n  ");























  document.body.appendChild(panel);
  cargarEstadisticasPerfil();

  // Cerrar al hacer clic fuera
  setTimeout(function () {
    document.addEventListener('click', function cerrarFuera(e) {var _document$getElementB;
      if (!panel.contains(e.target) && !((_document$getElementB = document.getElementById('auth-btn-wrap')) !== null && _document$getElementB !== void 0 && _document$getElementB.contains(e.target))) {
        panel.remove();
        document.removeEventListener('click', cerrarFuera);
      }
    });
  }, 100);
}

function cerrarPerfil() {
  var p = document.getElementById('perfil-panel');
  if (p) p.remove();
}function

cargarEstadisticasPerfil() {return _cargarEstadisticasPerfil.apply(this, arguments);}function _cargarEstadisticasPerfil() {_cargarEstadisticasPerfil = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee6() {var _favs$, _hist$;var el, favs, hist, nFavs, nHist;return _regenerator().w(function (_context6) {while (1) switch (_context6.n) {case 0:if (
          sbUser) {_context6.n = 1;break;}return _context6.a(2);case 1:
          el = document.getElementById('perfil-stats');if (
          el) {_context6.n = 2;break;}return _context6.a(2);case 2:_context6.n = 3;return (
            sbGet('/rest/v1/favoritos?select=count', true));case 3:favs = _context6.v;_context6.n = 4;return (
            sbGet('/rest/v1/historial?select=count', true));case 4:hist = _context6.v;
          nFavs = (favs === null || favs === void 0 || (_favs$ = favs[0]) === null || _favs$ === void 0 ? void 0 : _favs$.count) || 0;
          nHist = (hist === null || hist === void 0 || (_hist$ = hist[0]) === null || _hist$ === void 0 ? void 0 : _hist$.count) || 0;
          el.innerHTML = '⭐ ' + nFavs + ' favoritos &nbsp;·&nbsp; 📺 ' + nHist + ' canales vistos';case 5:return _context6.a(2);}}, _callee6);}));return _cargarEstadisticasPerfil.apply(this, arguments);}function


verEstadisticas() {return _verEstadisticas.apply(this, arguments);}function _verEstadisticas() {_verEstadisticas = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee7() {var hist, msg;return _regenerator().w(function (_context7) {while (1) switch (_context7.n) {case 0:
          cerrarPerfil();if (
          sbUser) {_context7.n = 1;break;}return _context7.a(2);case 1:_context7.n = 2;return (
            sbGet('/rest/v1/historial?order=vistas.desc&limit=10'));case 2:hist = _context7.v;if (!(
          !hist || !hist.length)) {_context7.n = 3;break;}if (typeof showToast === 'function') showToast('Aún no tienes historial');return _context7.a(2);case 3:
          msg = 'Tus canales más vistos:\n' + hist.map(function (h, i) {
            return i + 1 + '. ' + h.canal_name + ' (' + h.vistas + ' vistas)';
          }).join('\n');
          alert(msg);case 4:return _context7.a(2);}}, _callee7);}));return _verEstadisticas.apply(this, arguments);}


// ════════════════════════════════════
// SINCRONIZACIÓN DE FAVORITOS
// ════════════════════════════════════
// La nube guarda los datos completos de cada canal, así se ve en cualquier equipo.
// cicNube recuerda qué había en la nube, para distinguir un favorito nuevo de uno borrado en otro equipo.
var _sincronizando = false;
var _ultimaSync = 0;

function sincronizarFavoritos(silencioso) {
  if (silencioso !== true) silencioso = false;
  if (!sbUser) { abrirModal('login'); return Promise.resolve(); }
  if (_sincronizando) return Promise.resolve();
  _sincronizando = true;
  _ultimaSync = Date.now();
  var usuario = sbUser.id;
  function avisar(t) { if (!silencioso && typeof showToast === 'function') showToast(t); }
  function fin() { _sincronizando = false; }

  return sbGet('/rest/v1/favoritos?select=canal_id,canal_name,canal_url,canal_cat,canal_co,canal_logo&user_id=eq.' + usuario)
    .then(function (nube) {
      if (!Array.isArray(nube)) { avisar('⚠️ No se pudo conectar con tus favoritos'); return; }
      var antes = {};
      try { antes = JSON.parse(localStorage.getItem('cicNube') || '{}'); } catch (e) {}
      var vistos = antes.usuario === usuario ? antes.ids : [];
      var enNube = nube.map(function (f) { return f.canal_id; });
      var locales = JSON.parse(localStorage.getItem('cicFavs3') || '[]');

      // Borrados en otro equipo: estaban en la nube y ya no están
      var quedan = locales.filter(function (id) { return !(vistos.indexOf(id) !== -1 && enNube.indexOf(id) === -1); });

      // Traer los de la nube, con nombre y enlace
      nube.forEach(function (f) {
        if (quedan.indexOf(f.canal_id) === -1) quedan.push(f.canal_id);
        if (!favsMeta[f.canal_id] && f.canal_url) {
          var radio = /^(rv|rd)/.test(f.canal_id) || /\.(mp3|aac)(\?|$)|streamtheworld|icecast/i.test(f.canal_url);
          saveFavMeta({ id: f.canal_id, name: f.canal_name, url: f.canal_url, cat: f.canal_cat,
                        co: f.canal_co, logo: f.canal_logo, type: radio ? 'radio' : 'tv' });
        }
      });

      favs.length = 0;
      Array.prototype.push.apply(favs, quedan);
      localStorage.setItem('cicFavs3', JSON.stringify(quedan));

      // Subir los que solo están en este equipo
      var todos = allTV.concat(allRadio);
      var subidas = quedan.filter(function (id) { return enNube.indexOf(id) === -1; }).map(function (id) {
        var ch = favsMeta[id] || todos.filter(function (c) { return c.id === id; })[0];
        return ch ? subirFavorito(ch, true) : null;
      });
      if (typeof updateAll === 'function') updateAll();
      if (typeof renderSideList === 'function' && !window.isFavMode) renderSideList();
      // Se anota lo que la nube confirma tener, para no tomar por borrado algo que no alcanzó a subir
      return Promise.all(subidas)
        .then(function () { return sbGet('/rest/v1/favoritos?select=canal_id&user_id=eq.' + usuario); })
        .then(function (final) {
          if (Array.isArray(final)) localStorage.setItem('cicNube',
            JSON.stringify({ usuario: usuario, ids: final.map(function (f) { return f.canal_id; }) }));
          avisar('✅ Favoritos sincronizados (' + quedan.length + ')');
        });
    })
    .then(fin, fin);
}

// Al volver a la app, traer los cambios hechos en otros equipos
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible' && sbUser && Date.now() - _ultimaSync > 60000) {
    refrescarToken();   // renueva la sesión (dura 1 hora) y vuelve a sincronizar
  }
});

// Subir vista de canal a historial
function subirHistorial(_x) {return _subirHistorial.apply(this, arguments);}function _subirHistorial() {_subirHistorial = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee9(ch) {return _regenerator().w(function (_context9) {while (1) switch (_context9.n) {case 0:if (!(
          !sbUser || !ch)) {_context9.n = 1;break;}return _context9.a(2);case 1:_context9.n = 2;return (
            sbUpsert('/rest/v1/historial', {
              user_id: sbUser.id,
              canal_id: ch.id,
              canal_name: ch.name,
              canal_url: ch.url,
              canal_cat: ch.cat,
              canal_co: ch.co,
              canal_logo: ch.logo || '',
              vistas: 1,
              ultima_vista: new Date().toISOString()
            }, 'canal_id,user_id'));case 2:return _context9.a(2);}}, _callee9);}));return _subirHistorial.apply(this, arguments);}


// Subir cambio de favorito
function subirFavorito(_x2, _x3) {return _subirFavorito.apply(this, arguments);}function _subirFavorito() {_subirFavorito = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee0(ch, agregar) {return _regenerator().w(function (_context0) {while (1) switch (_context0.n) {case 0:if (!(
          !sbUser || !ch)) {_context0.n = 1;break;}return _context0.a(2);case 1:if (!
          agregar) {_context0.n = 3;break;}_context0.n = 2;return (
            sbUpsert('/rest/v1/favoritos', {
              user_id: sbUser.id,
              canal_id: ch.id,
              canal_name: ch.name,
              canal_url: ch.url,
              canal_cat: ch.cat,
              canal_co: ch.co,
              canal_logo: ch.logo || ''
            }, 'user_id,canal_id'));case 2:_context0.n = 4;break;case 3:_context0.n = 4;return (

            sbDelete('/rest/v1/favoritos?canal_id=eq.' + ch.id + '&user_id=eq.' + sbUser.id));case 4:return _context0.a(2);}}, _callee0);}));return _subirFavorito.apply(this, arguments);}



// ════════════════════════════════════
// EVENTOS DE LA APP
// ════════════════════════════════════
function onLogin(user) {
  sbUser = user;
  console.log('[Auth] Login exitoso:', user === null || user === void 0 ? void 0 : user.email);
  renderAuthBtn();
  // Sincronizar favoritos al hacer login
  setTimeout(sincronizarFavoritos, 2000);
}

function onLogout() {
  sbUser = sbSession = null;
  renderAuthBtn();
}

// ════════════════════════════════════
// HELPERS SUPABASE API
// ════════════════════════════════════
// Supabase informa los errores de cuenta como {error_code, msg}, sin "error":
// se traducen a {error:{message}} para que los mensajes lleguen a la pantalla
function leerRespuesta(res) {
  return res.text().then(function (texto) {
    var datos = {};
    try {datos = texto ? JSON.parse(texto) : {};} catch (e) {datos = {};}
    if (res.ok) return datos;
    var motivo = datos.msg || datos.error_description || datos.message ||
    datos.error && (datos.error.message || datos.error) || 'Error del servidor (' + res.status + ')';
    var codigo = datos.error_code || '';
    if (codigo === 'email_not_confirmed') motivo = 'Email not confirmed';
    if (codigo === 'invalid_credentials') motivo = 'Invalid login credentials';
    if (codigo === 'user_already_exists') motivo = 'already registered';
    if (res.status === 429) motivo = 'Too many requests';
    return { error: { message: String(motivo), code: codigo } };
  });
}
function sbFetch(_x4, _x5, _x6, _x7) {return _sbFetch.apply(this, arguments);}function _sbFetch() {_sbFetch = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee1(path, body, method, token) {var res, _t2;return _regenerator().w(function (_context1) {while (1) switch (_context1.p = _context1.n) {case 0:_context1.p = 0;_context1.n = 1;return (

            fetch(SB.url + path, {
              method: method || 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': SB.key,
                'Authorization': 'Bearer ' + (token || SB.key)
              },
              body: JSON.stringify(body)
            }));case 1:res = _context1.v;_context1.n = 2;return (
            leerRespuesta(res));case 2:return _context1.a(2, _context1.v);case 3:_context1.p = 3;
          _t2 = _context1.v;return _context1.a(2,
          { error: { message: 'No se pudo conectar con el servidor de cuentas. Intenta en unos minutos.' } });}}, _callee1, null, [[0, 3]]);}));return _sbFetch.apply(this, arguments);}function



sbGet(_x8, _x9) {return _sbGet.apply(this, arguments);}function _sbGet() {_sbGet = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee10(path, count) {var headers, res, _t3;return _regenerator().w(function (_context10) {while (1) switch (_context10.p = _context10.n) {case 0:_context10.p = 0;

          headers = {
            'apikey': SB.key,
            'Authorization': 'Bearer ' + ((sbSession === null || sbSession === void 0 ? void 0 : sbSession.access_token) || SB.key)
          };
          if (count) headers['Prefer'] = 'count=exact';_context10.n = 1;return (
            fetch(SB.url + path, { headers: headers }));case 1:res = _context10.v;_context10.n = 2;return (
            res.json());case 2:return _context10.a(2, _context10.v);case 3:_context10.p = 3;
          _t3 = _context10.v;return _context10.a(2, null);}}, _callee10, null, [[0, 3]]);}));return _sbGet.apply(this, arguments);}function


sbUpsert(_x0, _x1, _x10) {return _sbUpsert.apply(this, arguments);}function _sbUpsert() {_sbUpsert = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee11(path, data, onConflict) {var url, prefer, res, _t4;return _regenerator().w(function (_context11) {while (1) switch (_context11.p = _context11.n) {case 0:_context11.p = 0;

          // Supabase v2: on_conflict va en query param Y en el Prefer header
          url = SB.url + path;
          prefer = 'resolution=merge-duplicates,return=minimal';
          if (onConflict) {
            url += '?on_conflict=' + onConflict;
          }_context11.n = 1;return (
            fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': SB.key,
                'Authorization': 'Bearer ' + ((sbSession === null || sbSession === void 0 ? void 0 : sbSession.access_token) || SB.key),
                'Prefer': prefer
              },
              body: JSON.stringify(data)
            }));case 1:res = _context11.v;if (!(


          res.status === 409 || res.status === 403)) {_context11.n = 2;break;}return _context11.a(2);case 2:_context11.n = 4;break;case 3:_context11.p = 3;
          _t4 = _context11.v;case 4:return _context11.a(2);}}, _callee11, null, [[0, 3]]);}));return _sbUpsert.apply(this, arguments);}function


sbDelete(_x11) {return _sbDelete.apply(this, arguments);}function _sbDelete() {_sbDelete = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee12(path) {var _t5;return _regenerator().w(function (_context12) {while (1) switch (_context12.p = _context12.n) {case 0:_context12.p = 0;_context12.n = 1;return (

            fetch(SB.url + path, {
              method: 'DELETE',
              headers: {
                'apikey': SB.key,
                'Authorization': 'Bearer ' + ((sbSession === null || sbSession === void 0 ? void 0 : sbSession.access_token) || SB.key)
              }
            }));case 1:_context12.n = 3;break;case 2:_context12.p = 2;
          _t5 = _context12.v;case 3:return _context12.a(2);}}, _callee12, null, [[0, 2]]);}));return _sbDelete.apply(this, arguments);}


function guardarSesion(session) {
  sbSession = session;
  sbUser = session.user;
  localStorage.setItem('cic_session', JSON.stringify(session));
}function

verificarSesion() {return _verificarSesion.apply(this, arguments);}function _verificarSesion() {_verificarSesion = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee13() {var res;return _regenerator().w(function (_context13) {while (1) switch (_context13.n) {case 0:if (
          sbSession !== null && sbSession !== void 0 && sbSession.access_token) {_context13.n = 1;break;}return _context13.a(2, false);case 1:_context13.n = 2;return (
            sbGet('/auth/v1/user'));case 2:res = _context13.v;return _context13.a(2,
          res && res.id && !res.error);}}, _callee13);}));return _verificarSesion.apply(this, arguments);}function


refrescarToken() {return _refrescarToken.apply(this, arguments);}function _refrescarToken() {_refrescarToken = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee14() {var res;return _regenerator().w(function (_context14) {while (1) switch (_context14.n) {case 0:if (
          sbSession !== null && sbSession !== void 0 && sbSession.refresh_token) {_context14.n = 1;break;}return _context14.a(2);case 1:_context14.n = 2;return (
            sbFetch('/auth/v1/token?grant_type=refresh_token', {
              refresh_token: sbSession.refresh_token
            }));case 2:res = _context14.v;
          if (res.access_token) {
            guardarSesion(res);
            onLogin(res.user);
          } else {
            localStorage.removeItem('cic_session');
            sbUser = sbSession = null;
            renderAuthBtn();
          }case 3:return _context14.a(2);}}, _callee14);}));return _refrescarToken.apply(this, arguments);}


// ════════════════════════════════════
// NUEVA CONTRASEÑA (al volver desde el correo de recuperación)
// ════════════════════════════════════
(function () {
  var hash = String(location.hash || '').replace(/^#/, '');
  if (!hash) return;
  var datos = {};
  hash.split('&').forEach(function (par) {
    var p = par.split('=');
    datos[p[0]] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
  });
  var vencido = datos.error_code === 'otp_expired';
  if (!vencido && !(datos.type === 'recovery' && datos.access_token)) return;
  // El código del enlace no debe quedar en la barra de direcciones
  if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);

  function mostrar() {
    if (vencido) {
      alert('El enlace del correo ya venció o ya se usó. Pide uno nuevo con "¿Olvidaste tu contraseña?".');
      return;
    }
    var fondo = document.createElement('div');
    fondo.id = 'cic-clave';
    fondo.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:100000;background:rgba(5,5,10,.92);display:flex;align-items:center;justify-content:center;padding:16px';
    var campo = 'display:block;width:100%;box-sizing:border-box;margin-top:10px;padding:11px;border-radius:9px;border:1px solid #333348;background:#1b1b2a;color:#fff;font-size:14px';
    fondo.innerHTML = '<form style="width:100%;max-width:320px;background:#12121c;border:1px solid #e63f6e;border-radius:14px;padding:22px;color:#fff">' +
      '<div style="font-size:17px;font-weight:700">Crea tu nueva contraseña</div>' +
      '<input type="password" id="cic-clave-1" autocomplete="new-password" placeholder="Nueva contraseña (mínimo 6)" style="' + campo + '">' +
      '<input type="password" id="cic-clave-2" autocomplete="new-password" placeholder="Repítela" style="' + campo + '">' +
      '<button type="submit" style="' + campo + ';background:#e63f6e;border:0;font-weight:700;cursor:pointer">Guardar</button>' +
      '<div id="cic-clave-msg" style="margin-top:10px;font-size:12px;color:#ff9ab5"></div></form>';
    document.body.appendChild(fondo);
    var msg = fondo.querySelector('#cic-clave-msg');
    fondo.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var a = fondo.querySelector('#cic-clave-1').value.trim();
      var b = fondo.querySelector('#cic-clave-2').value.trim();
      if (a.length < 6) { msg.textContent = 'Debe tener al menos 6 caracteres'; return; }
      if (a !== b) { msg.textContent = 'Las contraseñas no coinciden'; return; }
      msg.textContent = '⏳ Guardando...';
      sbFetch('/auth/v1/user', { password: a }, 'PUT', datos.access_token).then(function (r) {
        if (r.error) { msg.textContent = r.error.message; return; }
        msg.textContent = '✅ Listo. Ahora inicia sesión con tu nueva contraseña.';
        setTimeout(function () { fondo.parentNode.removeChild(fondo); }, 2500);
      });
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostrar);
  else mostrar();
})();
