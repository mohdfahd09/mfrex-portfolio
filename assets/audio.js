/* MFREX UX-01E Stage 1 + 2: shared synthetic button sound effects (Stage 1) and manual ambient music (Stage 2).
   Web Audio only. SFX are synthesised; the one music file (assets/music) is fetched and decoded only after the user presses Play. No libraries or CDN. SFX preference defaults to ON for first-time visitors (Owner decision 2026-12-19);
   nothing plays on page load, the AudioContext is created only on the first user interaction, and a saved ON/OFF choice is always respected.
   Fails silently: if Web Audio or storage is unavailable, the page behaves exactly as before. */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;
  var SRC = document.currentScript && document.currentScript.src;
  var tools = document.querySelector('.tools');
  if (!AC || !tools) return;

  var KEY = 'mfrex-audio', GAIN = 0.12, THROTTLE = 45;
  var on = false, ctx = null, master = null, last = 0;
  var stats = { tick: 0, confirm: 0, pulse: 0 };

  on = true; /* first visit: ON. A stored explicit choice (true or false) overrides it. */
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && typeof saved.sfx === 'boolean') on = saved.sfx; } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ sfx: on })); } catch (e) {} }

  /* ---------- synthesis ---------- */
  function ensure() {
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = GAIN;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
      master.connect(lp); lp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended' && ctx.resume) { var r = ctx.resume(); if (r && r.catch) r.catch(function () {}); }
    return ctx;
  }
  function tone(f0, f1, t0, dur, type, peak) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  var PROFILE = {
    tick: function (t) { tone(1500, 1000, t, 0.05, 'sine', 0.8); },
    confirm: function (t) { tone(587, 587, t, 0.07, 'sine', 0.7); tone(880, 880, t + 0.07, 0.11, 'sine', 0.6); },
    pulse: function (t) { tone(196, 294, t, 0.16, 'sine', 0.9); tone(392, 588, t, 0.12, 'triangle', 0.22); }
  };
  function play(name) {
    if (!on || !PROFILE[name]) return;
    var now = Date.now(); if (now - last < THROTTLE) return; last = now;
    try { var c = ensure(); PROFILE[name](c.currentTime + 0.005); stats[name]++; } catch (e) {}
  }

  /* ---------- Stage 2: ambient music (Web Audio buffer). Default ON. It starts by itself only where the browser allows autoplay, otherwise after the
     first user interaction (no policy bypass). A saved manual Pause (OFF) always wins. One stream at a time across MFREX tabs (Web Locks, with a
     storage-lease fallback); Pause from any tab stops the playing tab. Tabs do not pause when hidden. ---------- */
  var MKEY = 'mfrex-music', LOCK = 'mfrex-music-owner', LEASE = 'mfrex-music-own', MSG = 'mfrex-music-msg';
  var MGAIN = 0.85, LS = 1.0, LE = 24.0; /* loop points: seconds inside the padded 25 s file */
  var TID = Math.random().toString(36).slice(2);
  var MURL = null; try { MURL = SRC ? new URL('music/B_R2_loop_23s_padded_128k.m4a', SRC).href : null; } catch (e) {}
  var mstate = 'idle', mbuf = null, msrc = null, mtok = 0, mt0 = 0, mpos0 = LS, mstartPos = LS, mstarts = 0, mseen = false, mpref = 'on';
  var mbtn = null, mlab = null, lockRel = null, hb = 0, rchk = 0, armed = false, bc = null;
  var mfp = null, sndT = 0, scOn = false, contChk = false, contFlag = false; /* shared load promise; Sound-panel activity time; navigation-continuation flags */
  var hasLocks = !!(navigator.locks && navigator.locks.request); /* Web Locks need a secure context (https or localhost) */
  function mrd() { try { var o = JSON.parse(localStorage.getItem(MKEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function mwr(p) { try { var o = mrd(); for (var k in p) o[k] = p[k]; localStorage.setItem(MKEY, JSON.stringify(o)); } catch (e) {} }
  var m0 = mrd(); mseen = m0.played === true || typeof m0.pos === 'number'; mpref = m0.pref === 'off' ? 'off' : 'on';
  try { bc = new BroadcastChannel('mfrex-music'); bc.onmessage = function (e) { monmsg(e.data); }; } catch (e) { bc = null; }
  function msend(m) {
    if (bc) { try { bc.postMessage(m); } catch (e) {} }
    else { try { localStorage.setItem(MSG, JSON.stringify({ m: m, n: Math.random() })); } catch (e) {} }
  }
  function msave() { var c = navigator.connection; return !!(c && c.saveData); } /* respect data-saver where supported */
  function cpos() { var len = LE - LS; return LS + ((((mpos0 - LS) + (ctx.currentTime - mt0)) % len) + len) % len; }
  function leaseOther() { try { var o = JSON.parse(localStorage.getItem(LEASE) || 'null'); return o && o.id !== TID && Date.now() - o.ts < 8000 ? o : null; } catch (e) { return null; } }
  function leaseSet() { try { localStorage.setItem(LEASE, JSON.stringify({ id: TID, ts: Date.now() })); } catch (e) {} }
  function acquire(manual, cb) { /* manual (a user press) takes over; automatic never interrupts playing music */
    if (hasLocks) {
      try {
        navigator.locks.request(LOCK, manual ? { steal: true } : { ifAvailable: true }, function (l) {
          if (!l) { cb(false); return; }
          cb(true);
          return new Promise(function (res) { lockRel = res; });
        }).catch(function () { mlost(); }); /* rejected when another tab steals the lock */
      } catch (e) { hasLocks = false; acquire(manual, cb); }
    } else if (!manual && leaseOther()) cb(false);
    else { leaseSet(); cb(true); }
  }
  function mrelease() {
    if (lockRel) { try { lockRel(); } catch (e) {} lockRel = null; }
    try { var o = JSON.parse(localStorage.getItem(LEASE) || 'null'); if (o && o.id === TID) localStorage.removeItem(LEASE); } catch (e) {}
  }
  function remoteActive(cb) {
    if (hasLocks && navigator.locks.query) {
      try { navigator.locks.query().then(function (q) { cb((q.held || []).some(function (l) { return l.name === LOCK; })); }, function () { cb(false); }); return; } catch (e) {}
    }
    cb(!!leaseOther());
  }
  function mhalt(fast) { /* silence this tab's sound only */
    mtok++; if (hb) { clearInterval(hb); hb = 0; }
    if (!msrc) return;
    var s = msrc, t = ctx.currentTime, f = fast ? 0.12 : 0.45; msrc = null;
    try { mwr({ pos: (function () { var len = LE - LS; return LS + ((((mpos0 - LS) + (t - mt0)) % len) + len) % len; })(), ts: Date.now() }); } catch (e) {}
    try { s._g.gain.cancelScheduledValues(t); s._g.gain.setValueAtTime(s._g.gain.value, t); s._g.gain.linearRampToValueAtTime(0, t + f); s.stop(t + f + 0.03); } catch (e) {}
  }
  function mfail() { mhalt(true); mrelease(); mstate = 'error'; msend({ t: 'state', playing: false }); paint(); }
  function mlost() { lockRel = null; if (mstate === 'playing' || mstate === 'loading') { mhalt(true); mstate = 'remote'; watch(); paint(); } }
  function watch() { /* a remote owner can vanish without notice (crash): recover instead of staying "remote" forever */
    if (rchk) clearInterval(rchk);
    rchk = setInterval(function () {
      if (mstate !== 'remote') { clearInterval(rchk); rchk = 0; return; }
      remoteActive(function (a) { if (!a && mstate === 'remote') { mstate = mpref === 'off' ? 'paused' : 'idle'; paint(); autoStart(); } });
    }, 4000);
  }
  function mbeat() { if (msrc) mwr({ pos: cpos(), ts: Date.now() }); if (!hasLocks) leaseSet(); }
  function mstart() {
    try {
      var c = ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime, p0 = mrd().pos;
      mstartPos = (typeof p0 === 'number' && p0 >= LS && p0 < LE) ? p0 : LS; /* continue from the last saved position */
      s.buffer = mbuf; s.loop = true; s.loopStart = LS; s.loopEnd = LE;
      var fi = (contFlag && performance.now() < 10000) ? 0.2 : 0.8; contFlag = false; /* short fade-in only for a genuine same-site page continuation */
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(MGAIN, t + fi);
      s.connect(g); g.connect(c.destination); s._g = g;
      s.onended = function () { try { g.disconnect(); } catch (e) {} };
      s.start(t, mstartPos); mt0 = t; mpos0 = mstartPos; msrc = s; mstate = 'playing'; mstarts++; mseen = true;
      mwr({ played: true, pos: mstartPos, ts: Date.now() });
      if (hb) clearInterval(hb); hb = setInterval(mbeat, 2000);
      msend({ t: 'state', playing: true });
    } catch (e) { return mfail(); }
    paint();
  }
  function mload() { /* one shared fetch+decode; reused by a prefetch and by the start */
    if (mbuf) return Promise.resolve(mbuf);
    if (mfp) return mfp;
    var c = ensure();
    mfp = fetch(MURL).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok2, no) { var p = c.decodeAudioData(ab, ok2, no); if (p && p.then) p.then(ok2, no); }); })
      .then(function (b) { if (b.duration < LE) throw 0; mbuf = b; return b; });
    mfp.catch(function () { mfp = null; });
    return mfp;
  }
  function isCont() { /* genuine navigation continuation: same-site link navigation right after music was playing */
    try {
      var n = performance.getEntriesByType('navigation')[0], r = mrd(), ref = document.referrer;
      return !!(n && n.type === 'navigate' && ref && new URL(ref).origin === location.origin && mpref !== 'off' && r.played === true && typeof r.ts === 'number' && Date.now() - r.ts < 6000);
    } catch (e) { return false; }
  }
  function mplay(manual) {
    if (mstate === 'playing' || mstate === 'loading' || mstate === 'error') return;
    if (manual) { mpref = 'on'; mwr({ pref: 'on' }); contFlag = false; }
    var c; try { c = ensure(); } catch (e) { return mfail(); }
    var tok = ++mtok; mstate = 'loading'; paint();
    acquire(manual, function (ok) {
      if (tok !== mtok) { if (ok) mrelease(); return; }
      if (!ok) { mstate = 'remote'; watch(); paint(); return; }
      if (mbuf) return mstart();
      if (!MURL || !window.fetch) return mfail();
      mload().then(function () { if (tok === mtok) mstart(); }).catch(function () { if (tok === mtok) mfail(); });
    });
  }
  function mpause() { /* manual Pause/OFF: global, saved, prevents automatic restart */
    var was = mstate === 'playing' || mstate === 'loading';
    mpref = 'off'; mwr({ pref: 'off' }); msend({ t: 'pause' });
    if (was) { mhalt(false); mrelease(); msend({ t: 'state', playing: false }); }
    mstate = 'paused'; paint();
  }
  function monmsg(m) {
    if (!m) return;
    if (m.t === 'pause') {
      mpref = 'off';
      if (mstate === 'playing' || mstate === 'loading') { mhalt(false); mrelease(); msend({ t: 'state', playing: false }); mstate = 'paused'; }
      else if (mstate === 'remote') mstate = 'paused';
      paint();
    } else if (m.t === 'state') {
      if (m.playing) { if (mstate !== 'playing' && mstate !== 'loading' && mstate !== 'error') { mstate = 'remote'; watch(); paint(); } }
      else if (mstate === 'remote') { mstate = mpref === 'off' ? 'paused' : 'idle'; paint(); if (m.gone) setTimeout(autoStart, 400); }
    }
  }
  function autoStart() { /* only when the browser already allows sound: never forces it */
    if (mpref === 'off' || mstate !== 'idle' || msave() || document.visibilityState !== 'visible' || !ctx || ctx.state !== 'running') return;
    mplay(false);
  }
  function gesture(e) { /* first eligible interaction. Interactions inside the Sound panel are left to its own controls. */
    if (!e.isTrusted || mpref === 'off' || mstate !== 'idle') return;
    var t = e.target; if (t && t.closest && t.closest('#snd')) { sndT = Date.now(); return; }
    if (e.type === 'keydown' && /^(Escape|Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) return;
    try { var r = ensure().resume(); if (r && r.then) r.then(autoStart, function () {}); } catch (x) {}
  }
  function armAuto() {
    if (mpref === 'off' || mstate !== 'idle' || msave()) return;
    var c; try { c = ensure(); } catch (e) { return; }
    if (!contChk) { contChk = true; contFlag = isCont(); }
    if (contFlag && MURL && window.fetch && document.visibilityState === 'visible') mload().catch(function () {}); /* only right after music was playing on this site: download overlaps the page load */
    if (!scOn) { scOn = true; c.addEventListener('statechange', function () { if (c.state === 'running' && Date.now() - sndT > 500) autoStart(); }); } /* no fixed timer: start as soon as the browser lets the context run */
    autoStart();
    if (!armed) { armed = true; ['click', 'touchend', 'keydown', 'pointerup'].forEach(function (ev) { document.addEventListener(ev, gesture, true); }); }
  }
  function mdata() {
    if (!mlab) return;
    var T = { playing: ['Pause music', 'Jeda muzik'], remote: ['Pause music', 'Jeda muzik'], loading: ['Loading...', 'Memuatkan...'], error: ['Music unavailable', 'Muzik tidak tersedia'] }[mstate] ||
            (mseen ? ['Resume music', 'Sambung muzik'] : ['Play music', 'Main muzik']);
    mlab.dataset.en = T[0]; mlab.dataset.bm = T[1]; mbtn.disabled = mstate === 'error';
  }

  /* ---------- control (one Sound button + disclosure) ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.snd{position:relative}' +
    '.sndbtn{display:flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0;border:1px solid rgba(192,199,209,.24);border-radius:3px;background:none;color:var(--silver);cursor:pointer;transition:border-color .2s,color .2s}' +
    '.sndbtn:hover,.sndbtn[aria-expanded=true]{border-color:var(--blue-hi);color:#fff}' +
    '.sndbtn svg{width:18px;height:18px}.sndbtn .w{display:none}.sndbtn[data-on=true] .w{display:inline}.sndbtn[data-on=true] .x{display:none}' +
    '.sndpanel{position:absolute;z-index:5;right:0;top:calc(100% + 10px);width:min(268px,calc(100vw - 32px));padding:8px;background:rgba(11,22,40,.97);border:1px solid rgba(192,199,209,.28);border-top-color:rgba(192,199,209,.45);border-radius:4px;box-shadow:0 18px 44px rgba(2,8,20,.55);color:var(--silver);text-align:left}' +
    '.sndsw{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:3px;background:none;color:var(--silver);font:500 15px/1.3 var(--display);letter-spacing:.02em;cursor:pointer;text-align:left}' +
    '.sndsw:hover{color:#fff;background:rgba(37,99,235,.3)}' +
    '.sndsw .st{min-width:40px;padding:3px 8px;border-radius:2px;background:rgba(192,199,209,.16);font:600 12px/1.4 var(--display);letter-spacing:.06em;text-align:center}' +
    '.sndsw[aria-checked=true] .st{background:var(--silver);color:var(--navy)}' +
    '.sndhint{margin:6px 12px 6px;font:13px/1.45 var(--body);color:var(--silver);opacity:.85}' +
    '.sndsw:disabled{opacity:.55;cursor:default}.sndsw:disabled:hover{color:var(--silver);background:none}' +
    '.sndbtn{position:relative}.sndbtn[data-music=true]::after{content:"";position:absolute;top:7px;right:7px;width:6px;height:6px;border-radius:50%;background:var(--blue-hi);animation:sndp 2.4s ease-in-out infinite}' +
    '@keyframes sndp{0%,100%{opacity:.4}50%{opacity:1}}@media (prefers-reduced-motion:reduce){.sndbtn[data-music=true]::after{animation:none}}';
  document.head.appendChild(css);

  var wrap = document.createElement('div'); wrap.className = 'snd'; wrap.id = 'snd';
  wrap.innerHTML =
    '<button type="button" class="sndbtn" id="sndbtn" aria-expanded="false" aria-controls="sndpanel" aria-label="Sound settings" data-lab-en="Sound settings" data-lab-bm="Tetapan bunyi">' +
      '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 7v4h3l4 3.5v-11L5 7z"/><path class="w" d="M12 6.2a4 4 0 0 1 0 5.6M14.2 4a7 7 0 0 1 0 10"/><path class="x" d="M12.5 7l4 4M16.5 7l-4 4"/></svg></button>' +
    '<div class="sndpanel" id="sndpanel" role="group" aria-label="Sound settings" data-lab-en="Sound settings" data-lab-bm="Tetapan bunyi" hidden>' +
      '<button type="button" class="sndsw" id="sndmusic"><span data-en="Play music" data-bm="Main muzik">Play music</span></button>' +
      '<p class="sndhint" data-en="Starts automatically when your browser allows, or after your first interaction. Pause keeps it off until you press Play." data-bm="Bermula secara automatik apabila pelayar membenarkan, atau selepas interaksi pertama anda. Jeda mematikannya sehingga anda menekan Main.">Starts automatically when your browser allows, or after your first interaction. Pause keeps it off until you press Play.</p>' +
      '<button type="button" class="sndsw" id="sndsw" role="switch" aria-checked="false"><span data-en="Sound effects" data-bm="Kesan bunyi">Sound effects</span><span class="st" data-en="Off" data-bm="Mati">Off</span></button>' +
      '<p class="sndhint" data-en="Plays a soft sound when you press controls. Nothing plays on page load or hover." data-bm="Bunyi lembut dimainkan apabila anda menekan kawalan. Tiada bunyi semasa halaman dimuat atau ketika hover.">Plays a soft sound when you press controls. Nothing plays on page load or hover.</p>' +
    '</div>';
  tools.appendChild(wrap);

  var btn = wrap.querySelector('#sndbtn'), panel = wrap.querySelector('#sndpanel'), sw = wrap.querySelector('#sndsw');
  var st = sw.querySelector('.st');
  mbtn = wrap.querySelector('#sndmusic'); mlab = mbtn.firstChild;
  function L() { return document.documentElement.lang === 'ms' ? 'bm' : 'en'; }
  function paint() {
    mdata();
    var l = L();
    wrap.querySelectorAll('[data-en]').forEach(function (el) { el.textContent = el.dataset[l]; });
    wrap.querySelectorAll('[data-lab-en]').forEach(function (el) { el.setAttribute('aria-label', el.dataset[l === 'bm' ? 'labBm' : 'labEn']); });
    st.textContent = on ? (l === 'bm' ? 'Hidup' : 'On') : (l === 'bm' ? 'Mati' : 'Off');
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    btn.dataset.on = on ? 'true' : 'false';
    btn.dataset.music = (mstate === 'playing' || mstate === 'remote') ? 'true' : 'false';
  }
  function setOpen(o) { panel.hidden = !o; btn.setAttribute('aria-expanded', o ? 'true' : 'false'); }
  paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  btn.addEventListener('click', function () { setOpen(panel.hidden); });
  sw.addEventListener('click', function () {
    on = !on; save(); paint();
    if (on) { try { ensure(); } catch (e) {} play('confirm'); }
  });
  mbtn.addEventListener('click', function () { if (mstate === 'playing' || mstate === 'remote' || mstate === 'loading') mpause(); else mplay(true); });
  window.addEventListener('pagehide', function () { /* same-tab navigation: save position and release; never delays navigation */
    if (mstate === 'playing' || mstate === 'loading') { mhalt(true); mrelease(); msend({ t: 'state', playing: false, gone: true }); mstate = 'idle'; }
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted && mstate === 'idle') init(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && mstate === 'idle') armAuto(); });
  window.addEventListener('storage', function (e) {
    if (e.key === MKEY) mpref = mrd().pref === 'off' ? 'off' : 'on';
    else if (e.key === MSG && !bc && e.newValue) { try { monmsg(JSON.parse(e.newValue).m); } catch (x) {} }
    else if (e.key === LEASE && !hasLocks && mstate === 'playing') { try { var o = JSON.parse(e.newValue || 'null'); if (o && o.id !== TID) mlost(); } catch (x) {} }
  });
  function init() { remoteActive(function (a) { if (a) { mstate = 'remote'; watch(); paint(); } else armAuto(); }); }
  init();
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); e.stopImmediatePropagation(); setOpen(false); btn.focus(); }
  }, true);
  document.addEventListener('click', function (e) { if (!panel.hidden && !wrap.contains(e.target)) setOpen(false); }, true);
  wrap.addEventListener('focusout', function (e) { if (!panel.hidden && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false); });

  /* ---------- hooks: activation only (click / Ctrl+K). Never on hover or focus. ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest || t.closest('#snd')) return;
    if (t.closest('#en,#bm,.node,a.cta[href^="#"]')) play('confirm');
    else if (t.closest('#open,.card')) play('pulse');
    else if (t.closest('.links a,.ddbtn,.ddmenu a,a.brand,#results button,.index a,.filters button,#pClose,a.cta,a.mini')) play('tick');
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.repeat || e.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && e.key && e.key.toLowerCase() === 'k') {
      if (!document.querySelector('dialog[open]')) play('pulse'); /* no pulse when Search is already open */
    } else if (e.key === 'Enter' && e.target && e.target.id === 'query' && document.querySelector('dialog[open]') &&
               document.querySelector('#results button')) play('tick'); /* palette Enter: one tick (mouse clicks on results tick separately) */
  }, true);

  window.MFAudio = { state: function () { return { sfx: on, ctx: ctx ? ctx.state : 'none', stats: stats,
    music: { state: mstate, pref: mpref, starts: mstarts, url: MURL, loaded: !!mbuf, locks: hasLocks, bc: !!bc, tid: TID, owner: !!lockRel, startPos: mstartPos,
      src: msrc ? { loop: msrc.loop, loopStart: msrc.loopStart, loopEnd: msrc.loopEnd } : null, pos: msrc ? cpos() : null } }; } };
})();
