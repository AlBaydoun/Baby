/* Animal Friends — the game loop.
 * Animals wander on their own; a tap makes one call out, say its name and
 * show off a little dance. Nothing else can go wrong: every tap anywhere on
 * the screen does something friendly. */
(function (global) {
  'use strict';

  var SPARKS = ['⭐', '✨', '🌟', '💫', '💛', '🎵', '🎶'];

  var bg, play, fx, hint, startEl, sceneBar, soundBtn;
  var W = 0, H = 0;
  var actors = [];
  var current = null;
  var lastTs = 0;
  var rafId = null;

  /* ---- building ------------------------------------------------------- */

  function makeActor(def, index, count) {
    var el = document.createElement('div');
    el.className = 'animal';
    el.style.setProperty('--s', def.size);
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', def.name);

    var hopDur = def.gait === 'hop' ? 1.05 : 0.62;
    el.innerHTML =
      '<div class="bubble">' + def.name + '</div>' +
      '<div class="face"><div class="wrap">' +
      '<svg class="gait-' + def.gait + '" viewBox="0 0 220 180" style="--hop:' + hopDur + 's" ' +
      'xmlns="http://www.w3.org/2000/svg">' + ART[def.art]() + '</svg>' +
      '</div></div>';
    play.appendChild(el);

    var air = def.lane === 'air';
    var a = {
      def: def,
      el: el,
      face: el.querySelector('.face'),
      wrap: el.querySelector('.wrap'),
      svg: el.querySelector('svg'),
      bubble: el.querySelector('.bubble'),
      air: air,
      x: 0, y: 0, yOff: 0,
      dir: Math.random() < 0.5 ? -1 : 1,
      speed: def.speed * (0.85 + Math.random() * 0.3),
      mode: 'walk',
      timer: 1 + Math.random() * 4,
      phase: Math.random(),
      hopDur: hopDur,
      hopHeight: 0,
      floatAmp: 0,
      lastTap: 0,
      celTimeout: 0,
      z: 0,
      w: 0, h: 0
    };

    a.index = index;
    a.jitter = Math.random() * 0.024 - 0.012;
    /* stride the starting slots so neighbouring animals in the cast list do
       not spawn shoulder to shoulder */
    a.xr = ((index * 3) % count + 0.5) / count + (Math.random() * 0.08 - 0.04);
    a.turnLock = 0;

    el.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      tap(a, ev);
    });

    return a;
  }

  function buildScene(id) {
    current = id;
    document.body.dataset.scene = id;
    bg.innerHTML = SCENERY[id];
    play.innerHTML = '';
    var cast = SCENES[id].cast;
    actors = cast.map(function (def, i) { return makeActor(def, i, cast.length); });
    layout(true);
    Array.prototype.forEach.call(sceneBar.children, function (b) {
      b.classList.toggle('active', b.dataset.scene === id);
    });
  }

  /* ---- layout --------------------------------------------------------- */

  /* Depth lanes keep the crowd readable. A tall screen has more room below
     the horizon, so it gets more lanes and the animals stack instead of
     jostling for the same strip of grass. */
  function assignLanes() {
    var tall = H > W * 1.05;
    var lanes = tall ? 6 : 4;
    var gap = tall ? 0.062 : 0.093;
    actors.forEach(function (a) {
      a.yr = a.air
        ? 0.3 + (a.index % 3) * 0.075
        : 0.56 + (a.index % lanes) * gap + a.jitter;
    });
  }

  function layout(initial) {
    var oldW = W;
    W = play.clientWidth;
    H = play.clientHeight;
    assignLanes();
    actors.forEach(function (a) {
      a.w = a.el.offsetWidth;
      a.h = a.el.offsetHeight;
      a.hopHeight = a.h * 0.42;
      a.floatAmp = Math.min(H * 0.05, a.h * 0.3);
      if (initial) a.x = W * a.xr;
      else if (oldW) a.x = a.x * (W / oldW);
      a.y = H * a.yr;
      clampX(a);
      apply(a);
    });
  }

  function clampX(a) {
    var half = a.w * 0.44;
    if (a.x < half) { a.x = half; a.dir = 1; }
    if (a.x > W - half) { a.x = W - half; a.dir = -1; }
  }

  /* feet are drawn at y = 168 on the 180-tall stage, so the sprite has to sit
     that little bit lower for the animal to stand on the ground line */
  var FOOT = 168 / 180;

  function apply(a) {
    a.el.style.transform =
      'translate3d(' + (a.x - a.w / 2).toFixed(1) + 'px,' +
      (a.y - a.h * FOOT - a.yOff).toFixed(1) + 'px,0)';
    a.face.style.transform = 'scaleX(' + a.dir + ')';
    var z = Math.round(a.air ? 10 : a.y);
    if (z !== a.z) { a.z = z; a.el.style.zIndex = z; }
  }

  function setIdle(a, idle) {
    a.svg.classList.toggle('resting', idle);
  }

  /* a hopper that stops mid-jump must come back down, not hang in the air */
  function land(a) {
    if (a.def.gait !== 'hop') return;
    a.phase = 0;
    a.yOff = 0;
  }

  /* ---- movement ------------------------------------------------------- */

  function step(a, dt) {
    if (a.mode === 'celebrate') {
      a.timer -= dt;
      if (a.timer <= 0) { a.mode = 'walk'; a.timer = 2 + Math.random() * 4; setIdle(a, false); }
    } else if (a.mode === 'rest') {
      a.timer -= dt;
      if (a.timer <= 0) { a.mode = 'walk'; a.timer = 3 + Math.random() * 5; setIdle(a, false); }
    } else {
      if (a.def.gait === 'hop') {
        a.phase += dt / a.hopDur;
        while (a.phase >= 1) a.phase -= 1;
        var lift = Math.sin(a.phase * Math.PI);
        a.yOff = lift * a.hopHeight;
        a.x += a.dir * a.speed * dt * (0.3 + 1.4 * lift);
      } else if (a.air) {
        a.phase += dt * 0.55;
        a.yOff = Math.sin(a.phase * Math.PI * 2) * a.floatAmp;
        a.x += a.dir * a.speed * dt;
      } else {
        a.x += a.dir * a.speed * dt;
      }

      a.timer -= dt;
      if (a.timer <= 0) {
        var r = Math.random();
        if (!a.air && r < 0.32) {
          a.mode = 'rest';
          a.timer = 1.5 + Math.random() * 3;
          land(a);
          setIdle(a, true);
        } else {
          if (r < 0.62) a.dir *= -1;
          a.timer = 2.5 + Math.random() * 4;
        }
      }
    }
    clampX(a);
    apply(a);
  }

  /* Neighbours on the same lane turn away from each other rather than walking
     through one another, which keeps the scene from clumping into a pile. */
  function keepApart(dt) {
    for (var i = 0; i < actors.length; i++) {
      var a = actors[i];
      a.turnLock -= dt;
      for (var j = i + 1; j < actors.length; j++) {
        var b = actors[j];
        if (a.air !== b.air) continue;
        if (Math.abs(a.y - b.y) > Math.min(a.h, b.h) * 0.3) continue;
        if (Math.abs(a.x - b.x) > (a.w + b.w) * 0.32) continue;
        var left = a.x <= b.x ? a : b;
        var right = left === a ? b : a;
        if (left.mode === 'walk' && left.dir > 0 && left.turnLock <= 0) {
          left.dir = -1; left.turnLock = 1.2;
        }
        if (right.mode === 'walk' && right.dir < 0 && right.turnLock <= 0) {
          right.dir = 1; right.turnLock = 1.2;
        }
      }
    }
  }

  function frame(ts) {
    var dt = Math.min(0.05, (ts - lastTs) / 1000) || 0;
    lastTs = ts;
    keepApart(dt);
    for (var i = 0; i < actors.length; i++) step(actors[i], dt);
    rafId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (rafId) return;
    lastTs = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  /* ---- tapping -------------------------------------------------------- */

  function tap(a, ev) {
    var now = performance.now();
    if (now - a.lastTap < 280) return;
    a.lastTap = now;

    Sound.unlock();
    var dur = Sound.play(a.def.sound);
    Sound.say(a.def.name, Math.min(dur + 0.15, 1.7));

    a.bubble.classList.remove('show');
    void a.bubble.offsetWidth;
    a.bubble.classList.add('show');

    var cel = 'cel-' + a.def.cel;
    a.wrap.classList.remove(cel);
    void a.wrap.offsetWidth;
    a.wrap.classList.add(cel);
    clearTimeout(a.celTimeout);
    a.celTimeout = setTimeout(function () { a.wrap.classList.remove(cel); }, 1700);

    a.mode = 'celebrate';
    a.timer = 1.6;
    land(a);
    setIdle(a, true);

    var rect = a.el.getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height * 0.35, 8);
    ring(ev ? ev.clientX : rect.left + rect.width / 2, ev ? ev.clientY : rect.top);

    if (navigator.vibrate) { try { navigator.vibrate(18); } catch (e) {} }
    hideHint();
  }

  function burst(x, y, n) {
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.className = 'spark';
      s.textContent = SPARKS[(Math.random() * SPARKS.length) | 0];
      var ang = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      var dist = 60 + Math.random() * 90;
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(0) + 'px');
      s.style.setProperty('--dy', (Math.sin(ang) * dist - 30).toFixed(0) + 'px');
      s.style.setProperty('--rot', ((Math.random() * 120 - 60) | 0) + 'deg');
      fx.appendChild(s);
      remove(s, 950);
    }
  }

  function ring(x, y) {
    var r = document.createElement('div');
    r.className = 'ring';
    r.style.left = x + 'px';
    r.style.top = y + 'px';
    fx.appendChild(r);
    remove(r, 650);
  }

  function remove(node, ms) {
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, ms);
  }

  function hideHint() {
    if (hint && !hint.classList.contains('gone')) hint.classList.add('gone');
  }

  /* ---- controls ------------------------------------------------------- */

  function buildControls() {
    Object.keys(SCENES).forEach(function (id) {
      var b = document.createElement('button');
      b.className = 'scene-btn';
      b.dataset.scene = id;
      b.innerHTML = '<span class="ic">' + SCENES[id].icon + '</span>' + SCENES[id].label;
      b.setAttribute('aria-label', SCENES[id].label);
      b.addEventListener('click', function () {
        if (id === current) return;
        Sound.unlock();
        Sound.play('chime');
        play.style.opacity = '0';
        bg.style.opacity = '0';
        setTimeout(function () {
          buildScene(id);
          play.style.opacity = '';
          bg.style.opacity = '';
        }, 240);
      });
      sceneBar.appendChild(b);
    });

    soundBtn.addEventListener('click', function () {
      var muted = !Sound.isMuted();
      Sound.setMuted(muted);
      soundBtn.textContent = muted ? '🔇' : '🔊';
      soundBtn.classList.toggle('off', muted);
      if (!muted) { Sound.unlock(); Sound.play('pop'); }
    });

    var fullBtn = document.getElementById('btn-full');
    fullBtn.addEventListener('click', function () {
      var d = document, e = d.documentElement;
      try {
        if (!d.fullscreenElement && !d.webkitFullscreenElement) {
          (e.requestFullscreen || e.webkitRequestFullscreen || function () {}).call(e);
        } else {
          (d.exitFullscreen || d.webkitExitFullscreen || function () {}).call(d);
        }
      } catch (err) { /* not available everywhere, and that is fine */ }
    });
  }

  /* ---- boot ----------------------------------------------------------- */

  function init() {
    bg = document.getElementById('bg');
    play = document.getElementById('play');
    fx = document.getElementById('fx');
    hint = document.getElementById('hint');
    startEl = document.getElementById('start');
    sceneBar = document.getElementById('scenes');
    soundBtn = document.getElementById('btn-sound');

    buildControls();
    buildScene('farm');
    startLoop();

    document.getElementById('start-btn').addEventListener('click', function () {
      Sound.unlock();
      Sound.play('chime');
      startEl.classList.add('gone');
      setTimeout(function () { startEl.style.display = 'none'; }, 500);
    });

    /* a tap on the grass or sky is rewarded too, never ignored */
    document.getElementById('app').addEventListener('pointerdown', function (ev) {
      if (ev.target.closest('.animal, button')) return;
      Sound.unlock();
      Sound.play('pop');
      burst(ev.clientX, ev.clientY, 4);
    });

    var resizeTimer;
    global.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { layout(false); }, 120);
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop(); else startLoop();
    });

    /* keep small fingers from zooming, selecting or opening menus */
    ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick'].forEach(function (e) {
      document.addEventListener(e, function (ev) { ev.preventDefault(); }, { passive: false });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
