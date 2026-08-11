/* Animal Friends — sound engine.
 * Every sound is synthesised with the Web Audio API, so the game needs
 * no audio files and works completely offline. */
(function (global) {
  'use strict';

  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var muted = false;
  var curves = {};

  function init() {
    if (ctx) return ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 20;
    comp.ratio.value = 8;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;

    master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(comp);
    comp.connect(ctx.destination);

    // 2 seconds of white noise, reused by every breathy / growly sound.
    var len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function unlock() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function distortion(amount) {
    if (curves[amount]) return curves[amount];
    var n = 1024;
    var curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
    }
    curves[amount] = curve;
    return curve;
  }

  function ramp(param, points, t0) {
    param.setValueAtTime(points[0][1], t0 + points[0][0]);
    for (var i = 1; i < points.length; i++) {
      param.linearRampToValueAtTime(points[i][1], t0 + points[i][0]);
    }
  }

  /* One synth voice. Options:
   *   type    'sine' | 'square' | 'sawtooth' | 'triangle' | 'noise'
   *   pitch   [[time, hz], ...]
   *   amp     [[time, gain], ...]   (last entry sets the length)
   *   filter  { type, freq: hz | [[t,hz],...], Q }
   *   vibrato { rate, depth }       wobble in the pitch
   *   tremolo { rate, depth }       wobble in the volume
   *   shaper  number                grit / growl
   *   pan     -1 .. 1                                                    */
  function layer(t0, o) {
    if (!ctx) return 0;
    var dur = o.amp[o.amp.length - 1][0];
    var src;

    if (o.type === 'noise') {
      src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      src.playbackRate.value = o.rate || 1;
    } else {
      src = ctx.createOscillator();
      src.type = o.type || 'sawtooth';
      ramp(src.frequency, o.pitch, t0);
    }

    var node = src;

    if (o.filter) {
      var f = ctx.createBiquadFilter();
      f.type = o.filter.type;
      f.Q.value = o.filter.Q || 1;
      if (Array.isArray(o.filter.freq)) ramp(f.frequency, o.filter.freq, t0);
      else f.frequency.setValueAtTime(o.filter.freq, t0);
      node.connect(f);
      node = f;
    }

    if (o.filter2) {
      var f2 = ctx.createBiquadFilter();
      f2.type = o.filter2.type;
      f2.Q.value = o.filter2.Q || 1;
      f2.frequency.setValueAtTime(o.filter2.freq, t0);
      node.connect(f2);
      node = f2;
    }

    if (o.shaper) {
      var ws = ctx.createWaveShaper();
      ws.curve = distortion(o.shaper);
      node.connect(ws);
      node = ws;
    }

    var g = ctx.createGain();
    g.gain.value = 0;
    ramp(g.gain, o.amp, t0);
    node.connect(g);
    var out = g;

    if (o.tremolo) {
      var tl = ctx.createOscillator();
      tl.frequency.value = o.tremolo.rate;
      var tg = ctx.createGain();
      tg.gain.value = o.tremolo.depth;
      tl.connect(tg);
      tg.connect(g.gain);
      tl.start(t0);
      tl.stop(t0 + dur + 0.1);
    }

    if (o.vibrato && src.frequency) {
      var vl = ctx.createOscillator();
      vl.frequency.value = o.vibrato.rate;
      var vg = ctx.createGain();
      vg.gain.value = o.vibrato.depth;
      vl.connect(vg);
      vg.connect(src.frequency);
      vl.start(t0);
      vl.stop(t0 + dur + 0.1);
    }

    if (o.pan !== undefined && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = o.pan;
      g.connect(p);
      out = p;
    }

    out.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.1);
    return dur;
  }

  /* ---- the animals ---------------------------------------------------- */

  var voices = {

    cow: function (t) {
      layer(t, {
        type: 'sawtooth',
        pitch: [[0, 140], [0.18, 172], [0.62, 165], [1.05, 122], [1.3, 104]],
        amp: [[0, 0], [0.14, 0.5], [0.9, 0.44], [1.3, 0]],
        filter: { type: 'lowpass', freq: [[0, 620], [0.35, 1250], [1.3, 460]], Q: 3 },
        vibrato: { rate: 6, depth: 4 }
      });
      layer(t, {
        type: 'noise',
        amp: [[0, 0], [0.2, 0.05], [1.1, 0.04], [1.3, 0]],
        filter: { type: 'bandpass', freq: 700, Q: 1 }
      });
      return 1.35;
    },

    sheep: function (t) {
      layer(t, {
        type: 'sawtooth',
        pitch: [[0, 430], [0.12, 392], [0.75, 356], [0.95, 330]],
        amp: [[0, 0], [0.07, 0.34], [0.7, 0.3], [0.95, 0]],
        filter: { type: 'lowpass', freq: 2600, Q: 2 },
        filter2: { type: 'bandpass', freq: 1050, Q: 1.2 },
        tremolo: { rate: 13, depth: 0.4 }
      });
      return 1;
    },

    pig: function (t) {
      function grunt(at, f) {
        layer(at, {
          type: 'sawtooth',
          pitch: [[0, f * 1.25], [0.05, f], [0.17, f * 0.78]],
          amp: [[0, 0], [0.02, 0.42], [0.17, 0]],
          filter: { type: 'lowpass', freq: 850, Q: 2 },
          shaper: 14
        });
        layer(at, {
          type: 'noise',
          amp: [[0, 0], [0.01, 0.14], [0.12, 0]],
          filter: { type: 'bandpass', freq: 1400, Q: 1 }
        });
      }
      grunt(t, 205);
      grunt(t + 0.24, 188);
      grunt(t + 0.47, 172);
      return 0.7;
    },

    horse: function (t) {
      layer(t, {
        type: 'sawtooth',
        pitch: [[0, 620], [0.14, 700], [0.5, 470], [0.95, 300], [1.15, 250]],
        amp: [[0, 0], [0.06, 0.36], [0.9, 0.3], [1.15, 0]],
        filter: { type: 'bandpass', freq: [[0, 1600], [1.15, 900]], Q: 2 },
        tremolo: { rate: 21, depth: 0.45 },
        shaper: 8
      });
      layer(t + 1.05, {
        type: 'noise',
        amp: [[0, 0], [0.04, 0.28], [0.35, 0]],
        filter: { type: 'lowpass', freq: 620, Q: 1 },
        tremolo: { rate: 32, depth: 0.5 }
      });
      return 1.45;
    },

    duck: function (t) {
      function quack(at, f, v) {
        layer(at, {
          type: 'sawtooth',
          pitch: [[0, f * 1.1], [0.05, f], [0.15, f * 0.78]],
          amp: [[0, 0], [0.015, v], [0.15, 0]],
          filter: { type: 'bandpass', freq: 1050, Q: 5 },
          shaper: 10
        });
      }
      quack(t, 350, 0.52);
      quack(t + 0.21, 330, 0.46);
      quack(t + 0.4, 305, 0.38);
      return 0.6;
    },

    hen: function (t) {
      function cluck(at, f, v) {
        layer(at, {
          type: 'square',
          pitch: [[0, f], [0.06, f * 0.68]],
          amp: [[0, 0], [0.01, v], [0.09, 0]],
          filter: { type: 'bandpass', freq: 1700, Q: 4 }
        });
      }
      cluck(t, 980, 0.24);
      cluck(t + 0.17, 900, 0.24);
      layer(t + 0.36, {
        type: 'sawtooth',
        pitch: [[0, 780], [0.09, 1180], [0.34, 620]],
        amp: [[0, 0], [0.03, 0.3], [0.34, 0]],
        filter: { type: 'bandpass', freq: 1900, Q: 3 },
        tremolo: { rate: 26, depth: 0.35 },
        shaper: 12
      });
      return 0.75;
    },

    dog: function (t) {
      function woof(at, f, v) {
        layer(at, {
          type: 'noise',
          amp: [[0, 0], [0.006, v * 0.8], [0.1, 0]],
          filter: { type: 'bandpass', freq: 950, Q: 1.4 }
        });
        layer(at, {
          type: 'sawtooth',
          pitch: [[0, f * 1.5], [0.045, f], [0.17, f * 0.76]],
          amp: [[0, 0], [0.012, v], [0.17, 0]],
          filter: { type: 'lowpass', freq: 1500, Q: 2 },
          shaper: 16
        });
      }
      woof(t, 215, 0.45);
      woof(t + 0.3, 200, 0.4);
      return 0.55;
    },

    cat: function (t) {
      layer(t, {
        type: 'sawtooth',
        pitch: [[0, 520], [0.13, 790], [0.36, 740], [0.62, 560], [0.75, 470]],
        amp: [[0, 0], [0.07, 0.46], [0.5, 0.4], [0.78, 0]],
        filter: { type: 'bandpass', freq: [[0, 900], [0.3, 1900], [0.78, 800]], Q: 3 },
        vibrato: { rate: 11, depth: 9 }
      });
      layer(t, {
        type: 'sine',
        pitch: [[0, 1040], [0.13, 1580], [0.62, 1120], [0.75, 940]],
        amp: [[0, 0], [0.08, 0.12], [0.75, 0]]
      });
      return 0.85;
    },

    lion: function (t) {
      layer(t, {
        type: 'sawtooth',
        pitch: [[0, 130], [0.25, 98], [1.0, 84], [1.45, 68]],
        amp: [[0, 0], [0.18, 0.4], [1.05, 0.35], [1.5, 0]],
        filter: { type: 'lowpass', freq: [[0, 420], [0.45, 950], [1.5, 300]], Q: 4 },
        tremolo: { rate: 27, depth: 0.3 },
        shaper: 26
      });
      layer(t, {
        type: 'noise',
        amp: [[0, 0], [0.2, 0.17], [1.1, 0.14], [1.5, 0]],
        filter: { type: 'lowpass', freq: 800, Q: 1 },
        tremolo: { rate: 31, depth: 0.4 }
      });
      return 1.55;
    },

    elephant: function (t) {
      layer(t, {
        type: 'sawtooth',
        pitch: [[0, 300], [0.16, 540], [0.55, 575], [0.95, 430], [1.2, 300]],
        amp: [[0, 0], [0.09, 0.4], [0.9, 0.34], [1.2, 0]],
        filter: { type: 'bandpass', freq: [[0, 800], [0.5, 1300], [1.2, 700]], Q: 4 },
        vibrato: { rate: 7, depth: 16 },
        shaper: 18
      });
      layer(t + 0.05, {
        type: 'noise',
        amp: [[0, 0], [0.1, 0.1], [1.0, 0.06], [1.15, 0]],
        filter: { type: 'bandpass', freq: 2200, Q: 2 }
      });
      return 1.3;
    },

    monkey: function (t) {
      function whoop(at, f) {
        layer(at, {
          type: 'sine',
          pitch: [[0, f * 0.55], [0.11, f], [0.2, f * 0.92], [0.3, f * 0.7]],
          amp: [[0, 0], [0.04, 0.5], [0.22, 0.42], [0.32, 0]],
          filter: { type: 'bandpass', freq: 1200, Q: 2 }
        });
      }
      whoop(t, 780);
      whoop(t + 0.34, 880);
      whoop(t + 0.66, 960);
      return 1;
    },

    frog: function (t) {
      function croak(at, f) {
        layer(at, {
          type: 'square',
          pitch: [[0, f], [0.12, f * 0.82], [0.3, f * 0.72]],
          amp: [[0, 0], [0.03, 0.19], [0.28, 0.16], [0.34, 0]],
          filter: { type: 'lowpass', freq: 700, Q: 3 },
          tremolo: { rate: 24, depth: 0.34 },
          shaper: 12
        });
      }
      croak(t, 190);
      croak(t + 0.42, 165);
      return 0.8;
    },

    snake: function (t) {
      layer(t, {
        type: 'noise',
        amp: [[0, 0], [0.25, 0.28], [0.9, 0.24], [1.25, 0]],
        filter: { type: 'highpass', freq: 3200, Q: 1 },
        filter2: { type: 'bandpass', freq: 5200, Q: 1.5 },
        tremolo: { rate: 5, depth: 0.08 }
      });
      return 1.3;
    },

    parrot: function (t) {
      function squawk(at, f, v) {
        layer(at, {
          type: 'sawtooth',
          pitch: [[0, f * 0.7], [0.07, f], [0.3, f * 0.6]],
          amp: [[0, 0], [0.03, v], [0.3, 0]],
          filter: { type: 'bandpass', freq: 2100, Q: 3 },
          tremolo: { rate: 30, depth: 0.4 },
          shaper: 22
        });
      }
      squawk(t, 1250, 0.28);
      squawk(t + 0.36, 1450, 0.24);
      layer(t + 0.75, {
        type: 'sine',
        pitch: [[0, 1600], [0.12, 2600], [0.26, 1900]],
        amp: [[0, 0], [0.04, 0.16], [0.26, 0]]
      });
      return 1.05;
    },

    owl: function (t) {
      function hoot(at) {
        layer(at, {
          type: 'sine',
          pitch: [[0, 360], [0.1, 400], [0.45, 384]],
          amp: [[0, 0], [0.12, 0.34], [0.34, 0.3], [0.5, 0]],
          filter: { type: 'lowpass', freq: 900, Q: 1 },
          vibrato: { rate: 5.5, depth: 5 }
        });
      }
      hoot(t);
      hoot(t + 0.62);
      return 1.15;
    },

    /* ---- interface sounds --------------------------------------------- */

    pop: function (t) {
      layer(t, {
        type: 'sine',
        pitch: [[0, 620], [0.09, 1180]],
        amp: [[0, 0], [0.012, 0.3], [0.12, 0]]
      });
      return 0.15;
    },

    chime: function (t) {
      [784, 988, 1319].forEach(function (f, i) {
        layer(t + i * 0.09, {
          type: 'sine',
          pitch: [[0, f], [0.45, f]],
          amp: [[0, 0], [0.015, 0.22], [0.45, 0]]
        });
      });
      return 0.7;
    }
  };

  /* ---- public api ----------------------------------------------------- */

  function play(name) {
    if (muted) return 0;
    unlock();
    if (!ctx || !voices[name]) return 0;
    return voices[name](ctx.currentTime + 0.02);
  }

  var voice = null;
  function pickVoice() {
    if (!global.speechSynthesis) return null;
    var list = global.speechSynthesis.getVoices() || [];
    var en = list.filter(function (v) { return /^en/i.test(v.lang); });
    var nice = en.filter(function (v) { return /female|samantha|karen|zira|google/i.test(v.name); });
    return nice[0] || en[0] || list[0] || null;
  }
  if (global.speechSynthesis) {
    global.speechSynthesis.onvoiceschanged = function () { voice = pickVoice(); };
  }

  /* Says the animal's name a moment after its sound, so toddlers hear the
   * word paired with the noise. Silently does nothing where unsupported. */
  function say(text, delay) {
    if (muted || !global.speechSynthesis) return;
    setTimeout(function () {
      if (muted) return;
      try {
        if (!voice) voice = pickVoice();
        var u = new SpeechSynthesisUtterance(text);
        if (voice) u.voice = voice;
        u.rate = 0.8;
        u.pitch = 1.35;
        u.volume = 1;
        global.speechSynthesis.cancel();
        global.speechSynthesis.speak(u);
      } catch (e) { /* speech is a bonus, never a requirement */ }
    }, Math.max(0, (delay || 0) * 1000));
  }

  global.Sound = {
    unlock: unlock,
    play: play,
    say: say,
    isMuted: function () { return muted; },
    setMuted: function (v) {
      muted = !!v;
      if (muted && global.speechSynthesis) {
        try { global.speechSynthesis.cancel(); } catch (e) {}
      }
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.02);
    }
  };
})(window);
