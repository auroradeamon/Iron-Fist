/* ============================================================
   IRON FIST — Procedural Web Audio Synthesizer (No External Files)
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  var ctx = null;
  var noiseBuffer = null;
  var sfxOn = true;
  var bgmOn = true;
  var bgmTimer = null;
  var bgmStep = 0;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // Reusable white noise buffer
      var len = ctx.sampleRate * 1.2;
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    if (!sfxOn) return;
    var ac = ensure();
    if (!ac) return;
    var t = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, filterFreq, vol, type, delay) {
    if (!sfxOn) return;
    var ac = ensure();
    if (!ac || !noiseBuffer) return;
    var t = ac.currentTime + (delay || 0);
    var src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    var filter = ac.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.setValueAtTime(filterFreq || 800, t);
    filter.Q.setValueAtTime(1.2, t);
    var gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol || 0.22, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  IF.Audio = {
    unlock: ensure,
    setSfx: function (v) { sfxOn = !!v; },
    setBgm: function (v) {
      bgmOn = !!v;
      if (!bgmOn) IF.Audio.stopBgm();
    },
    isSfxOn: function () { return sfxOn; },
    isBgmOn: function () { return bgmOn; },

    uiMove: function () {
      tone(520, 680, 0.05, 'triangle', 0.07);
    },
    uiConfirm: function () {
      tone(380, 620, 0.09, 'sawtooth', 0.09);
      tone(760, 1020, 0.14, 'triangle', 0.1, 0.04);
    },
    uiBack: function () {
      tone(340, 180, 0.09, 'triangle', 0.09);
    },
    whiff: function (heavy) {
      noise(heavy ? 0.14 : 0.08, heavy ? 520 : 1200, heavy ? 0.13 : 0.08, 'bandpass');
    },
    hitLight: function () {
      tone(190, 65, 0.09, 'triangle', 0.28);
      noise(0.07, 1600, 0.22, 'bandpass');
    },
    hitHeavy: function () {
      tone(150, 38, 0.18, 'sawtooth', 0.32);
      tone(92, 30, 0.2, 'sine', 0.38);
      noise(0.14, 980, 0.32, 'lowpass');
    },
    hitLaunch: function () {
      tone(180, 560, 0.16, 'sawtooth', 0.22);
      tone(110, 38, 0.22, 'sine', 0.36);
      noise(0.15, 1400, 0.28, 'bandpass');
    },
    hitCounter: function () {
      tone(660, 160, 0.14, 'square', 0.2);
      tone(120, 32, 0.24, 'sine', 0.42);
      noise(0.16, 2200, 0.3, 'highpass');
    },
    block: function () {
      tone(420, 190, 0.08, 'square', 0.16);
      noise(0.06, 2600, 0.16, 'bandpass');
    },
    wallSplat: function () {
      tone(110, 28, 0.26, 'sine', 0.42);
      noise(0.2, 420, 0.34, 'lowpass');
    },
    throwSlam: function () {
      tone(130, 26, 0.34, 'sine', 0.46);
      noise(0.26, 360, 0.36, 'lowpass');
    },
    rageStart: function () {
      tone(90, 320, 0.32, 'sawtooth', 0.22);
      tone(180, 640, 0.34, 'triangle', 0.18, 0.05);
      noise(0.35, 900, 0.22, 'bandpass');
    },
    ko: function () {
      tone(140, 26, 0.65, 'sine', 0.5);
      tone(280, 70, 0.45, 'sawtooth', 0.2);
      noise(0.42, 700, 0.35, 'lowpass');
      tone(523.25, 523.25, 0.35, 'triangle', 0.14, 0.08);
      tone(659.25, 659.25, 0.45, 'triangle', 0.14, 0.16);
    },
    roundStart: function () {
      tone(220, 220, 0.16, 'sawtooth', 0.12);
      tone(330, 440, 0.24, 'triangle', 0.14, 0.14);
    },
    fightBell: function () {
      tone(880, 860, 0.42, 'triangle', 0.2);
      tone(1320, 1290, 0.35, 'sine', 0.12);
      tone(1760, 1720, 0.28, 'sine', 0.08);
    },
    dash: function () {
      noise(0.08, 700, 0.09, 'highpass');
    },

    // Driving arcade bassline/percussion loop
    startBgm: function () {
      if (!bgmOn || bgmTimer) return;
      ensure();
      var bassNotes = [55, 55, 65.4, 55, 73.4, 65.4, 49, 55];
      var leadNotes = [220, 0, 261.6, 293.7, 329.6, 0, 261.6, 196];
      bgmTimer = setInterval(function () {
        if (!bgmOn || !ctx || ctx.state !== 'running') return;
        var s = bgmStep % 16;
        var t = ctx.currentTime;
        // Kick on 0, 4, 8, 12
        if (s % 4 === 0) {
          var k = ctx.createOscillator();
          var kg = ctx.createGain();
          k.type = 'sine';
          k.frequency.setValueAtTime(118, t);
          k.frequency.exponentialRampToValueAtTime(34, t + 0.11);
          kg.gain.setValueAtTime(0.11, t);
          kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
          k.connect(kg); kg.connect(ctx.destination);
          k.start(t); k.stop(t + 0.14);
        }
        // Hi-hat on off-beats
        if (s % 2 === 1 && noiseBuffer) {
          var ns = ctx.createBufferSource();
          ns.buffer = noiseBuffer;
          var hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(6200, t);
          var ng = ctx.createGain();
          ng.gain.setValueAtTime(0.028, t);
          ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
          ns.connect(hp); hp.connect(ng); ng.connect(ctx.destination);
          ns.start(t); ns.stop(t + 0.05);
        }
        // Bass pulse
        if (s % 2 === 0) {
          var bf = bassNotes[(s / 2) % bassNotes.length];
          var b = ctx.createOscillator();
          var bg = ctx.createGain();
          var lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(280, t);
          b.type = 'sawtooth';
          b.frequency.setValueAtTime(bf, t);
          bg.gain.setValueAtTime(0.055, t);
          bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
          b.connect(lp); lp.connect(bg); bg.connect(ctx.destination);
          b.start(t); b.stop(t + 0.17);
        }
        // Synth motif
        var lf = leadNotes[s % leadNotes.length];
        if (lf > 0 && s % 2 === 0) {
          var l = ctx.createOscillator();
          var lg = ctx.createGain();
          l.type = 'triangle';
          l.frequency.setValueAtTime(lf, t);
          lg.gain.setValueAtTime(0.02, t);
          lg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
          l.connect(lg); lg.connect(ctx.destination);
          l.start(t); l.stop(t + 0.14);
        }
        bgmStep++;
      }, 125);
    },
    stopBgm: function () {
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = null;
      }
    }
  };
})(window.IronFist);
