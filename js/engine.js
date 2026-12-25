/* ============================================================
   IRON FIST — Core 2.5D Tekken-Style Combat Engine
   Fixed-timestep 60Hz logic with dynamic camera, hitstop,
   combo strings, high/mid/low guard, counter-hit, airborne
   juggles, wall splat, command throws, Heat/Rage Art, AI,
   attract demo mode, arcade ladder, and practice data.
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  var STAGE_LEFT = -560;
  var STAGE_RIGHT = 560;
  var GRAVITY = 1580;
  var FIXED_DT = 1 / 60;

  var engine = null;

  function makeFighter(def, x, facing, index, isAI) {
    return {
      def: def,
      index: index,
      isAI: !!isAI,
      x: x, y: 0, vx: 0, vy: 0,
      facing: facing,
      hp: def.mods.hp,
      maxHp: def.mods.hp,
      hpTrail: def.mods.hp,
      heat: 0,
      rageActive: false,
      roundsWon: 0,
      state: 'idle', // idle, walk, crouch, jump, dash, attack, block, hitstun, airborne, knockdown, wallsplat, throw_anim, victory, ko
      stateTimer: 0,
      move: null,
      moveFrame: 0,
      movePhase: '', // startup, active, recovery
      moveHit: false,
      queuedInput: null,
      comboHits: 0,
      comboDmg: 0,
      comboTimer: 0,
      comboScaled: 1.0,
      renderPose: IF.clonePose(IF.POSES.idle),
      flashTimer: 0,
      invuln: 0,
      armor: false,
      wallBounced: false,
      lastTapDir: 0,
      lastTapTime: 0,
      dashDir: 0,
      afterimages: [],
      aiTimer: 0,
      aiAction: 'idle',
      input: { left: false, right: false, up: false, down: false, guard: false },
      prevInput: { left: false, right: false, up: false, down: false },
      stats: { hitsLanded: 0, maxCombo: 0, counters: 0, throws: 0, blocks: 0 }
    };
  }

  function FighterEngine(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 1280;
    this.h = 720;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.mode = 'demo'; // demo, arcade, versus, local, practice
    this.difficulty = 'normal';
    this.roundsToWin = 2;
    this.stage = IF.STAGES[3];
    this.p1Id = 'kenji';
    this.p2Id = 'kai';
    this.arcadeOpponents = [];
    this.arcadeIndex = 0;

    this.paused = false;
    this.showBoxes = false;
    this.screenShakeOn = true;
    this.dummyBlockMode = 'stand'; // stand, low, auto, none

    this.roundNum = 1;
    this.roundTime = 60;
    this.phase = 'intro'; // intro, fight, ko, round_end, match_end
    this.phaseTimer = 0;
    this.hitstop = 0;
    this.slowMo = 1;
    this.shake = 0;
    this.camX = 0;
    this.camZoom = 1.0;
    this.cinemaDim = 0;
    this.cinemaZoomTarget = null;
    this.time = 0;
    this.accum = 0;
    this.lastTs = 0;
    this.netTick = 0;
    this.guestSnap = null;

    this.particles = [];
    this.rings = [];
    this.floatingTexts = [];
    this.calloutTimers = [0, 0];

    this.f1 = makeFighter(IF.getFighterById('kenji'), -210, 1, 0, true);
    this.f2 = makeFighter(IF.getFighterById('kai'), 210, -1, 1, true);
    this.roundStartTime = 0;
    this.callbacks = {};

    this.resize();
    this.startDemo();
  }

  FighterEngine.prototype.resize = function () {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
  };

  FighterEngine.prototype.setCallbacks = function (cbs) {
    this.callbacks = cbs || {};
  };

  FighterEngine.prototype.startDemo = function () {
    this.mode = 'demo';
    var pool = IF.ROSTER.slice();
    var a = pool[Math.floor(Math.random() * pool.length)];
    var b = pool[(IF.ROSTER.indexOf(a) + 3 + Math.floor(Math.random() * 8)) % pool.length];
    this.stage = IF.STAGES[Math.floor(Math.random() * IF.STAGES.length)];
    this.f1 = makeFighter(a, -180, 1, 0, true);
    this.f2 = makeFighter(b, 180, -1, 1, true);
    this.phase = 'fight';
    this.roundTime = 99;
    this.slowMo = 1;
    this.cinemaDim = 0;
    this.paused = false;
  };

  FighterEngine.prototype.startMatch = function (opts) {
    this.mode = opts.mode || 'versus';
    this.difficulty = opts.difficulty || 'normal';
    this.roundsToWin = opts.roundsToWin || 2;
    this.p1Id = opts.p1Id || 'kenji';
    this.p2Id = opts.p2Id || 'kai';
    this.stage = opts.stage || IF.STAGES[3];
    this.paused = false;

    if (this.mode === 'arcade') {
      var others = IF.ROSTER.filter(function (f) { return f.id !== this.p1Id; }, this);
      // Shuffle and pick 5 opponents
      for (var i = others.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = others[i]; others[i] = others[j]; others[j] = tmp;
      }
      this.arcadeOpponents = others.slice(0, 5);
      this.arcadeIndex = 0;
      this.p2Id = this.arcadeOpponents[0].id;
    }

    var p1Def = IF.getFighterById(this.p1Id);
    var p2Def = IF.getFighterById(this.p2Id);
    var isOnline = this.mode === 'online_host' || this.mode === 'online_guest';
    this.f1 = makeFighter(p1Def, -210, 1, 0, false);
    this.f2 = makeFighter(p2Def, 210, -1, 1, this.mode !== 'local' && !isOnline);
    this.guestSnap = null;
    this.netTick = 0;
    this.roundNum = 1;
    this.resetRound(true);

    if (this.callbacks.onMatchStart) this.callbacks.onMatchStart(this);
  };

  FighterEngine.prototype.nextArcadeStage = function () {
    this.arcadeIndex++;
    if (this.arcadeIndex >= this.arcadeOpponents.length) {
      return false;
    }
    this.p2Id = this.arcadeOpponents[this.arcadeIndex].id;
    this.stage = IF.STAGES[(this.arcadeIndex + 1) % IF.STAGES.length];
    var p1Def = IF.getFighterById(this.p1Id);
    var p2Def = IF.getFighterById(this.p2Id);
    this.f1 = makeFighter(p1Def, -210, 1, 0, false);
    this.f2 = makeFighter(p2Def, 210, -1, 1, true);
    this.roundNum = 1;
    this.resetRound(true);
    if (this.callbacks.onMatchStart) this.callbacks.onMatchStart(this);
    return true;
  };

  FighterEngine.prototype.resetRound = function (keepWins) {
    var w1 = keepWins ? this.f1.roundsWon : 0;
    var w2 = keepWins ? this.f2.roundsWon : 0;
    var s1 = this.f1.stats;
    var s2 = this.f2.stats;
    var isAI2 = this.mode !== 'local' && this.mode !== 'online_host' && this.mode !== 'online_guest';
    this.f1 = makeFighter(this.f1.def, -210, 1, 0, false);
    this.f2 = makeFighter(this.f2.def, 210, -1, 1, isAI2);
    this.f1.roundsWon = w1;
    this.f2.roundsWon = w2;
    this.f1.stats = keepWins ? s1 : this.f1.stats;
    this.f2.stats = keepWins ? s2 : this.f2.stats;
    this.particles = [];
    this.rings = [];
    this.floatingTexts = [];
    this.roundTime = this.mode === 'practice' ? 99 : 60;
    this.hitstop = 0;
    this.slowMo = 1;
    this.shake = 0;
    this.cinemaDim = 0;
    this.cinemaZoomTarget = null;
    this.camX = 0;
    this.camZoom = 1;

    if (this.mode === 'practice') {
      this.f1.heat = 100;
      this.f2.heat = 100;
      this.phase = 'fight';
      this.phaseTimer = 0;
      if (this.callbacks.onAnnounce) this.callbacks.onAnnounce('PRACTICE', this.stage.name, 1.0);
    } else {
      this.phase = 'intro';
      this.phaseTimer = 1.65;
      var sub = this.mode === 'arcade' ? ('STAGE ' + (this.arcadeIndex + 1) + ' / ' + this.arcadeOpponents.length) : this.stage.name;
      if (this.callbacks.onAnnounce) this.callbacks.onAnnounce('ROUND ' + this.roundNum, sub, 1.35);
      if (this.mode === 'online_host' && IF.Net) {
        IF.Net.send({ t: 'ann', m: 'ROUND ' + this.roundNum, s: sub, d: 1.35, sfx: 'roundStart' });
      }
      if (IF.Audio) IF.Audio.roundStart();
    }
  };

  // Trigger a Tekken-style attack button ('lp', 'rp', 'lk', 'rk', 'throw', 'rage')
  FighterEngine.prototype.triggerButton = function (idx, btn) {
    if (this.phase !== 'fight' || this.paused) return;
    var f = idx === 0 ? this.f1 : this.f2;
    var opp = idx === 0 ? this.f2 : this.f1;
    if (f.state === 'ko' || f.state === 'hitstun' || f.state === 'airborne' || f.state === 'knockdown' || f.state === 'wallsplat') return;

    var down = f.input.down;
    var forward = (f.facing === 1 && f.input.right) || (f.facing === -1 && f.input.left);

    // Handle active string chaining / buffering
    if (f.state === 'attack' && f.move) {
      if (f.moveFrame >= f.move.startup - 2) {
        f.queuedInput = btn;
      }
      return;
    }

    // Airborne kick
    if (f.y < -6) {
      if (btn === 'lk' || btn === 'rk' || btn === 'rp' || btn === 'lp') {
        this.startMove(f, 'air_kick');
      }
      return;
    }

    // Rage / Heat Art!
    if (btn === 'rage') {
      var canRage = f.heat >= 100 || f.hp <= f.maxHp * 0.3;
      if (canRage) {
        f.heat = 0;
        f.rageActive = true;
        f.armor = true;
        this.cinemaDim = 0.65;
        this.cinemaZoomTarget = { x: (f.x + opp.x) * 0.5, z: 1.32, timer: 0.52 };
        this.startMove(f, 'rage_art');
        this.ringBurst(f.x, f.y - 90, f.def.look.fxColor, 140);
        this.setCallout(f.index, f.def.look.rageName);
        if (IF.Audio) IF.Audio.rageStart();
      }
      return;
    }

    // Throw
    if (btn === 'throw') {
      this.startMove(f, 'throw');
      return;
    }

    // Grounded 4-button move selection
    var moveId = 'lp1';
    if (btn === 'lp') moveId = 'lp1';
    else if (btn === 'rp') {
      if (down) moveId = 'cr_rp';
      else if (forward) moveId = 'launcher';
      else moveId = 'rp1';
    } else if (btn === 'lk') {
      moveId = down ? 'low_poke' : 'lk1';
    } else if (btn === 'rk') {
      moveId = down ? 'low_sweep' : 'rk1';
    }
    this.startMove(f, moveId);
  };

  FighterEngine.prototype.startMove = function (f, moveId) {
    var m = IF.MOVES[moveId];
    if (!m) return;
    f.state = 'attack';
    f.move = m;
    f.moveFrame = 0;
    f.movePhase = 'startup';
    f.moveHit = false;
    f.queuedInput = null;
    // Slight forward step impulse for realistic martial arts lunge
    var step = m.id === 'rage_art' ? 320 : (m.id === 'rp_fin' || m.id === 'launcher' || m.id === 'rk1' ? 160 : 75);
    if (f.y >= 0) f.vx = f.facing * step;
    if (m.id === 'launcher' || m.id === 'rk_launch') f.vx = f.facing * 180;
    if (IF.Audio && this.mode !== 'demo') IF.Audio.whiff(m.fx === 'heavy' || m.fx === 'launch');
  };

  FighterEngine.prototype.tryChain = function (f) {
    if (!f.queuedInput || !f.move || !f.move.cancelTo || !f.move.cancelTo.length) return false;
    var btn = f.queuedInput;
    var nextId = null;
    if (f.move.id === 'lp1') {
      if (btn === 'lp') nextId = 'lp2';
      else if (btn === 'rp') nextId = 'rp2';
      else if (btn === 'lk') nextId = 'lk1';
      else if (btn === 'rk') nextId = 'rk1';
    } else if (f.move.id === 'lp2') {
      if (btn === 'rp') nextId = 'rp_fin';
      else if (btn === 'rk') nextId = f.input.down ? 'low_sweep' : 'rk_launch';
    } else if (f.move.id === 'rp2') {
      if (btn === 'rk') nextId = f.input.down ? 'low_sweep' : 'rk_launch';
    } else if (f.move.id === 'lk1') {
      if (btn === 'rk') nextId = 'rk_launch';
    } else if (f.move.id === 'low_poke') {
      if (btn === 'rk') nextId = 'low_sweep';
    } else if (f.move.id === 'rp1') {
      if (btn === 'rk') nextId = 'rk1';
      else if (btn === 'lk') nextId = 'lk1';
    }
    if (nextId && f.move.cancelTo.indexOf(nextId) !== -1) {
      this.startMove(f, nextId);
      return true;
    }
    return false;
  };

  FighterEngine.prototype.setCallout = function (idx, text) {
    this.calloutTimers[idx] = 1.15;
    if (this.callbacks.onCallout) this.callbacks.onCallout(idx, text);
    if (this.mode === 'online_host' && IF.Net) {
      IF.Net.send({ t: 'call', i: idx, txt: text });
    }
  };

  FighterEngine.prototype.spawnSparks = function (x, y, color, count, speed) {
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = (0.35 + Math.random() * 0.85) * (speed || 320);
      this.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.22 + Math.random() * 0.26,
        maxLife: 0.48,
        size: 2.5 + Math.random() * 4.5,
        color: color,
        grav: 520
      });
    }
  };

  FighterEngine.prototype.spawnDust = function (x, y, dir, count) {
    for (var i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y - 4,
        vx: (dir || 0) * 60 + (Math.random() - 0.5) * 90,
        vy: -30 - Math.random() * 65,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 6 + Math.random() * 8,
        color: 'rgba(215,220,235,0.45)',
        grav: -20
      });
    }
  };

  FighterEngine.prototype.ringBurst = function (x, y, color, maxR) {
    this.rings.push({ x: x, y: y, r: 10, maxR: maxR || 90, life: 0.28, maxLife: 0.28, color: color });
  };

  FighterEngine.prototype.stepAI = function (f, opp, dt) {
    var profile = f.def.ai;
    var diffMult = this.difficulty === 'easy' ? 0.52 : (this.difficulty === 'normal' ? 0.8 : (this.difficulty === 'hard' ? 1.05 : 1.28));
    if (this.mode === 'demo') diffMult = 0.88;

    var dist = Math.abs(opp.x - f.x);
    var dirToOpp = opp.x > f.x ? 1 : -1;

    // Practice dummy behavior
    if (this.mode === 'practice' && f.index === 1) {
      f.input.left = false; f.input.right = false; f.input.up = false; f.input.down = false; f.input.guard = false;
      if (this.dummyBlockMode === 'stand') f.input.guard = true;
      else if (this.dummyBlockMode === 'low') { f.input.guard = true; f.input.down = true; }
      else if (this.dummyBlockMode === 'auto' && opp.state === 'attack') {
        f.input.guard = true;
        f.input.down = opp.move && opp.move.level === 'low';
      }
      return;
    }

    f.aiTimer -= dt;

    // Reactive blocking against close incoming attacks
    if (opp.state === 'attack' && dist < 175 && Math.random() < profile.block * diffMult * dt * 10) {
      f.input.guard = true;
      f.input.down = !!(opp.move && opp.move.level === 'low' && Math.random() < 0.72 * diffMult);
      f.input.left = dirToOpp === 1;
      f.input.right = dirToOpp === -1;
      f.aiTimer = 0.22;
      return;
    }

    if (f.aiTimer <= 0) {
      f.input.left = false;
      f.input.right = false;
      f.input.down = false;
      f.input.up = false;
      f.input.guard = false;
      f.aiTimer = (0.14 + Math.random() * 0.26) / Math.max(0.7, diffMult);

      var roll = Math.random();
      if (dist > 220) {
        // Approach or dash in
        f.input.right = dirToOpp === 1;
        f.input.left = dirToOpp === -1;
        if (roll < 0.22) f.vx = dirToOpp * 420;
      } else if (dist > 130) {
        // Footsies range
        if (roll < profile.aggr * 0.65) {
          f.input.right = dirToOpp === 1;
          f.input.left = dirToOpp === -1;
          if (Math.random() < 0.45) this.triggerButton(f.index, Math.random() < 0.5 ? 'lk' : 'rk');
        } else if (roll < 0.78) {
          f.input.right = dirToOpp === 1;
          f.input.left = dirToOpp === -1;
        } else {
          // Backdash spacing
          f.input.left = dirToOpp === 1;
          f.input.right = dirToOpp === -1;
        }
      } else {
        // Close combat!
        if ((f.heat >= 100 || f.hp < f.maxHp * 0.28) && Math.random() < 0.14 * diffMult) {
          this.triggerButton(f.index, 'rage');
          return;
        }
        if (opp.state === 'block' && Math.random() < profile.throwRate * 0.85) {
          this.triggerButton(f.index, 'throw');
          return;
        }
        if (opp.state === 'airborne' && opp.y < -40) {
          this.triggerButton(f.index, Math.random() < 0.5 ? 'lp' : 'rp');
          return;
        }
        if (roll < profile.lowMix * 0.7) {
          f.input.down = true;
          this.triggerButton(f.index, Math.random() < 0.55 ? 'lk' : 'rk');
        } else if (roll < profile.lowMix * 0.7 + profile.launch * 0.5) {
          f.input.right = dirToOpp === 1;
          f.input.left = dirToOpp === -1;
          this.triggerButton(f.index, 'rp');
        } else if (roll < 0.78 * diffMult) {
          this.triggerButton(f.index, Math.random() < 0.5 ? 'lp' : 'rp');
        } else if (roll < 0.9) {
          f.input.left = dirToOpp === 1;
          f.input.right = dirToOpp === -1;
          f.input.guard = true;
        } else {
          f.input.down = true;
        }
      }
    }

    // AI string follow-up while attacking
    if (f.state === 'attack' && f.move && !f.queuedInput && Math.random() < 0.08 * diffMult) {
      if (f.move.id === 'lp1') f.queuedInput = Math.random() < 0.5 ? 'lp' : 'rp';
      else if (f.move.id === 'lp2') f.queuedInput = Math.random() < 0.55 ? 'rp' : 'rk';
      else if (f.move.id === 'rp2') f.queuedInput = 'rk';
      else if (f.move.id === 'lk1') f.queuedInput = 'rk';
    }
  };

  FighterEngine.prototype.handleDashTap = function (idx, dir) {
    if (this.phase !== 'fight') return;
    var f = idx === 0 ? this.f1 : this.f2;
    if (f.state !== 'idle' && f.state !== 'walk') return;
    var now = this.time;
    if (f.lastTapDir === dir && now - f.lastTapTime < 0.25) {
      f.state = 'dash';
      f.stateTimer = 0.2;
      f.dashDir = dir;
      f.vx = dir * 560 * f.def.mods.speed;
      this.spawnDust(f.x, 0, -dir, 6);
      if (IF.Audio && this.mode !== 'demo') IF.Audio.dash();
      f.lastTapDir = 0;
    } else {
      f.lastTapDir = dir;
      f.lastTapTime = now;
    }
  };

  FighterEngine.prototype.updateFighter = function (f, opp, dt) {
    if (f.isAI && this.phase === 'fight') this.stepAI(f, opp, dt);

    if (f.flashTimer > 0) f.flashTimer -= dt;
    if (f.invuln > 0) f.invuln -= dt;
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) {
        f.comboHits = 0;
        f.comboDmg = 0;
        f.comboScaled = 1.0;
      }
    }

    // Delayed white/red HP trail bar drain
    if (f.hpTrail > f.hp) {
      f.hpTrail = Math.max(f.hp, f.hpTrail - 260 * dt);
    } else {
      f.hpTrail = f.hp;
    }

    // Fade afterimages
    for (var ai = f.afterimages.length - 1; ai >= 0; ai--) {
      f.afterimages[ai].alpha -= dt * 4;
      if (f.afterimages[ai].alpha <= 0) f.afterimages.splice(ai, 1);
    }

    // Facing auto-correct when grounded & neutral
    if (f.y >= 0 && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'block')) {
      f.facing = opp.x >= f.x ? 1 : -1;
    }

    var moveInput = (f.input.right ? 1 : 0) - (f.input.left ? 1 : 0);
    var speed = 295 * f.def.mods.speed;

    if (f.state === 'dash') {
      f.stateTimer -= dt;
      f.afterimages.push({ x: f.x, y: f.y, facing: f.facing, pose: IF.clonePose(f.renderPose), alpha: 0.42 });
      f.vx *= 0.92;
      if (f.stateTimer <= 0) f.state = 'idle';
    } else if (f.state === 'attack' && f.move) {
      f.moveFrame += dt * 60;
      var m = f.move;
      f.vx *= 0.85;
      if (m.id === 'rage_art' && f.moveFrame < m.startup + m.active) {
        f.afterimages.push({ x: f.x, y: f.y, facing: f.facing, pose: IF.clonePose(f.renderPose), alpha: 0.36 });
      }
      if (f.moveFrame < m.startup) {
        f.movePhase = 'startup';
      } else if (f.moveFrame < m.startup + m.active) {
        f.movePhase = 'active';
        if (!f.moveHit) this.checkHit(f, opp);
      } else if (f.moveFrame < m.startup + m.active + m.recovery) {
        f.movePhase = 'recovery';
        if (f.moveHit && this.tryChain(f)) return;
      } else {
        var chained = this.tryChain(f);
        if (!chained) {
          f.state = f.input.down ? 'crouch' : 'idle';
          f.move = null;
          f.armor = false;
          f.rageActive = false;
        }
      }
    } else if (f.state === 'block' || f.state === 'hitstun' || f.state === 'wallsplat') {
      f.stateTimer -= dt;
      f.vx *= 0.86;
      if (f.stateTimer <= 0) {
        f.state = f.input.down ? 'crouch' : 'idle';
      }
    } else if (f.state === 'airborne') {
      // Juggle physics
      f.vx *= 0.992;
    } else if (f.state === 'knockdown') {
      f.stateTimer -= dt;
      f.vx *= 0.84;
      if (f.stateTimer <= 0 && this.phase === 'fight') {
        f.state = 'idle';
        f.invuln = 0.25;
        f.wallBounced = false;
      }
    } else if (f.state === 'victory' || f.state === 'ko') {
      f.vx *= 0.86;
    } else {
      // Neutral controllable states
      if (this.phase === 'fight') {
        if (f.y >= 0) {
          if (f.input.up) {
            f.vy = -700 * f.def.mods.jump;
            f.vx = moveInput * speed * 1.15;
            f.state = 'jump';
            this.spawnDust(f.x, 0, 0, 5);
          } else if (f.input.down) {
            f.state = 'crouch';
            f.vx *= 0.72;
          } else if (moveInput !== 0) {
            f.state = 'walk';
            var isBack = moveInput !== f.facing;
            f.vx = moveInput * (isBack ? speed * 0.82 : speed);
          } else {
            f.state = 'idle';
            f.vx *= 0.72;
          }
        } else {
          f.state = 'jump';
        }
      } else {
        f.vx *= 0.78;
        if (f.state === 'walk') f.state = 'idle';
      }
    }

    // Physics integration
    f.x += f.vx * dt;
    if (f.y < 0 || f.vy < 0) {
      f.vy += GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= 0) {
        f.y = 0;
        if (f.state === 'airborne') {
          f.state = 'knockdown';
          f.stateTimer = 0.78;
          f.vy = 0;
          this.spawnDust(f.x, 0, 0, 10);
          this.shake = Math.max(this.shake, 7);
          if (IF.Audio && this.mode !== 'demo') IF.Audio.hitLight();
        } else {
          f.vy = 0;
          if (f.state === 'jump' || f.state === 'attack') {
            if (f.state === 'attack') { f.move = null; f.armor = false; f.rageActive = false; }
            f.state = 'idle';
          }
        }
      }
    }

    // Arena Boundary Walls + WALL SPLAT mechanic!
    if (f.x < STAGE_LEFT) {
      f.x = STAGE_LEFT;
      if ((f.state === 'hitstun' || f.state === 'airborne') && f.vx < -340 && !f.wallBounced) {
        this.triggerWallSplat(f, 1);
      } else {
        f.vx = Math.max(0, f.vx * -0.15);
      }
    } else if (f.x > STAGE_RIGHT) {
      f.x = STAGE_RIGHT;
      if ((f.state === 'hitstun' || f.state === 'airborne') && f.vx > 340 && !f.wallBounced) {
        this.triggerWallSplat(f, -1);
      } else {
        f.vx = Math.min(0, f.vx * -0.15);
      }
    }

    // Pose interpolation target
    var targetPose = IF.POSES.idle;
    if (f.state === 'attack' && f.move) targetPose = IF.POSES[f.move.pose] || IF.POSES.lp1;
    else if (f.state === 'walk') targetPose = Math.floor(this.time * 10) % 2 === 0 ? IF.POSES.walk_a : IF.POSES.walk_b;
    else if (f.state === 'crouch') targetPose = IF.POSES.crouch;
    else if (f.state === 'jump') targetPose = IF.POSES.jump;
    else if (f.state === 'dash') targetPose = f.dashDir === f.facing ? IF.POSES.dash_f : IF.POSES.dash_b;
    else if (f.state === 'block') targetPose = f.input.down ? IF.POSES.guard_low : IF.POSES.guard_high;
    else if (f.state === 'hitstun') targetPose = f.lastHitLevel === 'low' ? IF.POSES.hit_low : (f.lastHitLevel === 'mid' ? IF.POSES.hit_mid : IF.POSES.hit_high);
    else if (f.state === 'airborne') targetPose = IF.POSES.juggle;
    else if (f.state === 'wallsplat') targetPose = IF.POSES.wall_splat;
    else if (f.state === 'knockdown' || f.state === 'ko') targetPose = IF.POSES.knockdown;
    else if (f.state === 'victory') targetPose = IF.POSES.victory;

    var lerpSpeed = f.state === 'attack' ? 0.42 : (f.state === 'hitstun' || f.state === 'block' ? 0.36 : 0.24);
    f.renderPose = IF.lerpPose(f.renderPose, targetPose, lerpSpeed);
  };

  FighterEngine.prototype.triggerWallSplat = function (f, bounceDir) {
    f.wallBounced = true;
    f.state = 'wallsplat';
    f.stateTimer = 0.62;
    f.vx = bounceDir * 140;
    f.vy = -120;
    f.hp = Math.max(1, f.hp - 22);
    this.shake = Math.max(this.shake, 14);
    this.spawnSparks(f.x, f.y - 95, '#ffda66', 14, 340);
    this.ringBurst(f.x, f.y - 95, '#ffd166', 110);
    this.setCallout(f.index === 0 ? 1 : 0, 'WALL SPLAT!');
    if (IF.Audio && this.mode !== 'demo') IF.Audio.wallSplat();
  };

  FighterEngine.prototype.checkHit = function (att, def) {
    if (def.invuln > 0 || def.state === 'knockdown' || def.state === 'ko') return;
    var m = att.move;
    var reach = m.range * (att.def.mods.reach || 1);
    var hx1 = att.facing === 1 ? att.x + 8 : att.x - 8 - reach;
    var hx2 = att.facing === 1 ? att.x + 8 + reach : att.x - 8;
    var hy1 = att.y + m.hitY - m.hitH * 0.5;
    var hy2 = att.y + m.hitY + m.hitH * 0.5;

    var isCrouching = def.state === 'crouch' || (def.state === 'block' && def.input.down);
    var hurtH = isCrouching ? 96 : 158;
    var dx1 = def.x - 32;
    var dx2 = def.x + 32;
    var dy1 = def.y - hurtH;
    var dy2 = def.y;

    if (hx2 < dx1 || hx1 > dx2 || hy2 < dy1 || hy1 > dy2) return;

    // High attacks whiff cleanly under crouching opponents (classic Tekken crush!)
    if (m.level === 'high' && isCrouching && def.state !== 'airborne') {
      return;
    }

    att.moveHit = true;

    // Determine if defender is holding back or guard button
    var holdingBack = (def.facing === 1 && def.input.left) || (def.facing === -1 && def.input.right) || def.input.guard;
    var canGuard = (def.state === 'idle' || def.state === 'walk' || def.state === 'crouch' || def.state === 'block') && def.y >= 0;
    var blocked = false;
    if (holdingBack && canGuard && m.level !== 'throw') {
      if (m.level === 'high') blocked = true;
      else if (m.level === 'mid' && !def.input.down) blocked = true;
      else if (m.level === 'low' && def.input.down) blocked = true;
    }

    var contactX = (att.x + def.x) * 0.5 + att.facing * 12;
    var contactY = def.y + Math.max(-135, Math.min(-28, m.hitY));

    if (blocked) {
      def.state = 'block';
      def.stateTimer = m.blockstun / 60;
      def.vx = att.facing * m.pushBlock;
      def.stats.blocks++;
      if (m.chip > 0 && def.hp > m.chip) def.hp -= m.chip;
      def.heat = Math.min(100, def.heat + 4);
      att.heat = Math.min(100, att.heat + 5);
      this.hitstop = Math.max(3, Math.floor(m.hitstop * 0.7));
      this.spawnSparks(contactX, contactY, '#9eeeff', 9, 240);
      this.ringBurst(contactX, contactY, '#7be8ff', 48);
      if (IF.Audio && this.mode !== 'demo') IF.Audio.block();
      return;
    }

    // Check Counter-Hit (struck during opponent's startup frames!)
    var isCounter = def.state === 'attack' && def.move && def.movePhase === 'startup';
    var isJuggle = def.state === 'airborne' || def.state === 'wallsplat';

    // Armor absorption (Heat / Rage Art super armor)
    if (def.armor && m.level !== 'throw') {
      def.hp = Math.max(1, def.hp - Math.round(m.dmg * 0.35));
      def.flashTimer = 0.08;
      this.spawnSparks(contactX, contactY, '#ffd166', 10, 260);
      if (IF.Audio && this.mode !== 'demo') IF.Audio.block();
      return;
    }

    // Combo tracking & damage scaling
    att.comboHits++;
    att.comboTimer = 1.4;
    var scale = att.comboHits === 1 ? 1.0 : Math.max(0.42, 1.0 - (att.comboHits - 1) * 0.13);
    var chMult = isCounter ? 1.25 : 1.0;
    var dmg = Math.round(m.dmg * att.def.mods.power * scale * chMult);
    att.comboDmg += dmg;
    att.stats.hitsLanded++;
    if (att.comboHits > att.stats.maxCombo) att.stats.maxCombo = att.comboHits;
    if (isCounter) att.stats.counters++;
    if (m.level === 'throw') att.stats.throws++;

    // Apply damage & Heat gain
    def.hp = Math.max(0, def.hp - dmg);
    def.flashTimer = 0.1;
    def.lastHitLevel = m.level;
    def.armor = false;
    def.rageActive = false;
    def.move = null;
    att.heat = Math.min(100, att.heat + (m.rageGain || 8));
    def.heat = Math.min(100, def.heat + Math.round(dmg * 0.14));

    // Hitstop, particles, shake, audio
    this.hitstop = m.hitstop + (isCounter ? 4 : 0);
    this.shake = Math.max(this.shake, m.fx === 'rage' ? 22 : (m.fx === 'heavy' || m.fx === 'launch' ? 14 : 6));

    var fxCol = isCounter ? '#ff3355' : (m.fx === 'rage' ? '#ff9d2e' : (m.fx === 'launch' ? '#ffe066' : att.def.look.fxColor));
    this.spawnSparks(contactX, contactY, fxCol, m.fx === 'light' ? 10 : (m.fx === 'rage' ? 28 : 18), m.fx === 'rage' ? 520 : 360);
    this.ringBurst(contactX, contactY, fxCol, m.fx === 'rage' ? 145 : (m.fx === 'heavy' || m.fx === 'launch' ? 96 : 58));

    if (m.level === 'throw') {
      def.state = 'airborne';
      def.vx = att.facing * m.knockX;
      def.vy = -340;
      this.setCallout(att.index, 'THROW!');
      if (IF.Audio && this.mode !== 'demo') IF.Audio.throwSlam();
    } else if (m.launch || isJuggle || m.knockdown || (isCounter && m.fx === 'heavy')) {
      def.state = 'airborne';
      def.vx = att.facing * (m.knockX || 210);
      def.vy = isJuggle ? -390 : (m.knockY || -470);
      if (m.launch) this.setCallout(att.index, 'LAUNCH!');
      else if (isCounter) this.setCallout(att.index, 'COUNTER!');
      if (IF.Audio && this.mode !== 'demo') {
        if (isCounter) IF.Audio.hitCounter();
        else if (m.launch) IF.Audio.hitLaunch();
        else IF.Audio.hitHeavy();
      }
    } else {
      def.state = 'hitstun';
      def.stateTimer = (m.hitstun + (isCounter ? 6 : 0)) / 60;
      def.vx = att.facing * m.knockX;
      if (isCounter) this.setCallout(att.index, 'COUNTER!');
      if (IF.Audio && this.mode !== 'demo') {
        if (isCounter) IF.Audio.hitCounter();
        else if (m.fx === 'heavy' || m.fx === 'rage') IF.Audio.hitHeavy();
        else IF.Audio.hitLight();
      }
    }

    if (m.fx === 'rage') {
      this.cinemaDim = 0.55;
      this.cinemaZoomTarget = { x: contactX, z: 1.28, timer: 0.4 };
    }

    // Floating damage pop
    this.floatingTexts.push({
      x: contactX, y: contactY - 14,
      text: '-' + dmg + (isCounter ? ' CH' : ''),
      color: isCounter ? '#ff4d6d' : (m.fx === 'rage' ? '#ffd166' : '#fff'),
      life: 0.65, maxLife: 0.65
    });

    // Check KO!
    if (def.hp <= 0) {
      if (this.mode === 'practice') {
        def.hp = def.maxHp;
      } else if (this.mode === 'demo') {
        this.startDemo();
      } else {
        this.triggerKO(att, def);
      }
    }
  };

  FighterEngine.prototype.triggerKO = function (winner, loser) {
    this.phase = 'ko';
    this.phaseTimer = 2.4;
    this.slowMo = 0.28;
    this.hitstop = 14;
    this.shake = 24;
    loser.state = 'airborne';
    loser.vx = winner.facing * 420;
    loser.vy = -340;
    winner.roundsWon++;
    this.cinemaZoomTarget = { x: (winner.x + loser.x) * 0.5, z: 1.28, timer: 1.6 };
    var call = winner.hp === winner.maxHp ? 'PERFECT!' : 'K.O.!';
    if (this.callbacks.onAnnounce) this.callbacks.onAnnounce(call, winner.def.name + ' WINS ROUND', 2.1);
    if (this.mode === 'online_host' && IF.Net) {
      IF.Net.send({ t: 'ann', m: call, s: winner.def.name + ' WINS ROUND', d: 2.1, sfx: 'ko' });
    }
    if (IF.Audio) IF.Audio.ko();
  };

  FighterEngine.prototype.update = function (dt) {
    if (this.paused) return;
    this.time += dt;

    if (this.cinemaDim > 0) this.cinemaDim = Math.max(0, this.cinemaDim - dt * 1.4);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 42);

    if (this.calloutTimers[0] > 0) {
      this.calloutTimers[0] -= dt;
      if (this.calloutTimers[0] <= 0 && this.callbacks.onCallout) this.callbacks.onCallout(0, '');
    }
    if (this.calloutTimers[1] > 0) {
      this.calloutTimers[1] -= dt;
      if (this.calloutTimers[1] <= 0 && this.callbacks.onCallout) this.callbacks.onCallout(1, '');
    }

    // Guest mode: render smoothly from Host's authoritative snapshots!
    if (this.mode === 'online_guest') {
      this.updateGuest(dt);
      return;
    }

    // Hitstop freeze frames (keep particles/camera alive slightly)
    if (this.hitstop > 0) {
      this.hitstop--;
      this.updateParticles(dt * 0.25);
      return;
    }

    var sdt = dt * this.slowMo;

    // Phase timers
    if (this.phase === 'intro') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'fight';
        if (this.callbacks.onAnnounce) this.callbacks.onAnnounce('FIGHT!', '', 0.85);
        if (this.mode === 'online_host' && IF.Net) {
          IF.Net.send({ t: 'ann', m: 'FIGHT!', s: '', d: 0.85, sfx: 'fightBell' });
        }
        if (IF.Audio) IF.Audio.fightBell();
      }
    } else if (this.phase === 'fight') {
      if (this.mode !== 'practice' && this.mode !== 'demo') {
        this.roundTime = Math.max(0, this.roundTime - dt);
        if (this.roundTime <= 0) {
          if (this.f1.hp >= this.f2.hp) this.triggerKO(this.f1, this.f2);
          else this.triggerKO(this.f2, this.f1);
        }
      } else if (this.mode === 'practice') {
        // Auto-heal dummy & player in practice when idle
        if (this.f2.state === 'idle' && this.f2.hp < this.f2.maxHp) this.f2.hp = Math.min(this.f2.maxHp, this.f2.hp + 260 * dt);
        if (this.f1.state === 'idle' && this.f1.hp < this.f1.maxHp) this.f1.hp = Math.min(this.f1.maxHp, this.f1.hp + 260 * dt);
      }
    } else if (this.phase === 'ko') {
      this.phaseTimer -= dt;
      if (this.phaseTimer < 1.3) {
        this.slowMo = Math.min(1, this.slowMo + dt * 1.4);
        var w = this.f1.hp > this.f2.hp ? this.f1 : this.f2;
        var l = w === this.f1 ? this.f2 : this.f1;
        if (w.state !== 'victory' && w.y >= 0) w.state = 'victory';
        if (l.y >= 0) l.state = 'ko';
      }
      if (this.phaseTimer <= 0) {
        if (this.f1.roundsWon >= this.roundsToWin || this.f2.roundsWon >= this.roundsToWin) {
          this.phase = 'match_end';
          if (this.callbacks.onMatchEnd) {
            this.callbacks.onMatchEnd(this.f1.roundsWon >= this.roundsToWin ? this.f1 : this.f2, this);
          }
          if (this.mode === 'online_host' && IF.Net) {
            IF.Net.send({
              t: 'end',
              w: this.f1.roundsWon >= this.roundsToWin ? 0 : 1,
              s1: this.f1.stats,
              s2: this.f2.stats
            });
          }
        } else {
          this.roundNum++;
          this.resetRound(true);
        }
      }
    }

    this.updateFighter(this.f1, this.f2, sdt);
    this.updateFighter(this.f2, this.f1, sdt);

    // Prevent fighter body overlap (pushbox separation)
    var minDist = 66;
    var diff = this.f2.x - this.f1.x;
    if (Math.abs(diff) < minDist && Math.abs(this.f1.y - this.f2.y) < 110) {
      var push = (minDist - Math.abs(diff)) * 0.5;
      var sign = diff >= 0 ? 1 : -1;
      this.f1.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.f1.x - sign * push));
      this.f2.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.f2.x + sign * push));
    }

    this.updateParticles(sdt);

    // Dynamic camera tracks midpoint & zooms smoothly on spacing / cinematics
    var targetX = (this.f1.x + this.f2.x) * 0.5;
    var dist = Math.abs(this.f1.x - this.f2.x);
    var targetZoom = Math.max(0.84, Math.min(1.16, 1.24 - dist / 1450));
    if (this.cinemaZoomTarget) {
      targetX = this.cinemaZoomTarget.x;
      targetZoom = this.cinemaZoomTarget.z;
      this.cinemaZoomTarget.timer -= dt;
      if (this.cinemaZoomTarget.timer <= 0) this.cinemaZoomTarget = null;
    }
    this.camX += (targetX - this.camX) * 0.12;
    this.camZoom += (targetZoom - this.camZoom) * 0.1;

    // Broadcast compact 30Hz state snapshot when acting as Online Host
    if (this.mode === 'online_host' && IF.Net && IF.Net.isConnected()) {
      this.netTick++;
      if (this.netTick % 2 === 0) {
        IF.Net.send(this.buildSnapshot());
      }
    }

    if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
  };

  function packFighter(f) {
    return {
      x: Math.round(f.x * 10) / 10,
      y: Math.round(f.y * 10) / 10,
      vx: Math.round(f.vx),
      f: f.facing,
      hp: Math.round(f.hp),
      ht: Math.round(f.hpTrail),
      he: Math.round(f.heat),
      rg: f.rageActive ? 1 : 0,
      rw: f.roundsWon,
      st: f.state,
      mv: f.move ? f.move.id : null,
      mp: f.movePhase || '',
      fl: f.flashTimer > 0 ? 1 : 0,
      ch: f.comboHits,
      cd: f.comboDmg,
      lh: f.lastHitLevel || '',
      dn: f.input.down ? 1 : 0,
      dd: f.dashDir || 0
    };
  }

  FighterEngine.prototype.buildSnapshot = function () {
    return {
      t: 'st',
      f1: packFighter(this.f1),
      f2: packFighter(this.f2),
      rn: this.roundNum,
      rt: Math.ceil(this.roundTime),
      ph: this.phase,
      sh: Math.round(this.shake),
      cd: Math.round(this.cinemaDim * 100) / 100,
      sm: Math.round(this.slowMo * 100) / 100
    };
  };

  FighterEngine.prototype.applySnapshot = function (snap) {
    if (this.mode !== 'online_guest' || !snap) return;
    this.guestSnap = snap;
    var apply = function (f, s) {
      var prevHp = f.hp;
      f.tx = s.x; f.ty = s.y;
      f.vx = s.vx; f.facing = s.f;
      f.hp = s.hp; f.hpTrail = s.ht; f.heat = s.he;
      f.rageActive = !!s.rg; f.roundsWon = s.rw;
      f.state = s.st; f.move = s.mv ? IF.MOVES[s.mv] : null;
      f.movePhase = s.mp || '';
      f.flashTimer = s.fl ? 0.08 : 0;
      f.comboHits = s.ch; f.comboDmg = s.cd;
      f.lastHitLevel = s.lh;
      f.dashDir = s.dd;
      f.input.down = !!s.dn;
      // Trigger crisp local hit sparks & SFX on HP drop
      if (s.hp < prevHp - 5) {
        var dmg = prevHp - s.hp;
        this.spawnSparks(s.x, s.y - 95, dmg >= 80 ? '#ff6644' : '#ffe066', dmg >= 80 ? 18 : 10, 340);
        this.ringBurst(s.x, s.y - 95, dmg >= 80 ? '#ff9d2e' : f.def.look.fxColor, dmg >= 80 ? 96 : 56);
        this.floatingTexts.push({ x: s.x, y: s.y - 115, text: '-' + dmg, color: dmg >= 80 ? '#ffd166' : '#fff', life: 0.65, maxLife: 0.65 });
        if (IF.Audio) {
          if (dmg >= 140) IF.Audio.hitHeavy();
          else IF.Audio.hitLight();
        }
      }
    }.bind(this);
    apply(this.f1, snap.f1);
    apply(this.f2, snap.f2);
    this.roundNum = snap.rn;
    this.roundTime = snap.rt;
    this.phase = snap.ph;
    this.shake = Math.max(this.shake, snap.sh || 0);
    this.cinemaDim = snap.cd || 0;
    this.slowMo = snap.sm || 1;
  };

  FighterEngine.prototype.updateGuest = function (dt) {
    [this.f1, this.f2].forEach(function (f) {
      if (f.tx !== undefined) {
        f.x += (f.tx - f.x) * 0.42;
        f.y += (f.ty - f.y) * 0.42;
      }
      if (f.flashTimer > 0) f.flashTimer -= dt;
      var targetPose = IF.POSES.idle;
      if (f.state === 'attack' && f.move) targetPose = IF.POSES[f.move.pose] || IF.POSES.lp1;
      else if (f.state === 'walk') targetPose = Math.floor(this.time * 10) % 2 === 0 ? IF.POSES.walk_a : IF.POSES.walk_b;
      else if (f.state === 'crouch') targetPose = IF.POSES.crouch;
      else if (f.state === 'jump') targetPose = IF.POSES.jump;
      else if (f.state === 'dash') targetPose = f.dashDir === f.facing ? IF.POSES.dash_f : IF.POSES.dash_b;
      else if (f.state === 'block') targetPose = f.input.down ? IF.POSES.guard_low : IF.POSES.guard_high;
      else if (f.state === 'hitstun') targetPose = f.lastHitLevel === 'low' ? IF.POSES.hit_low : (f.lastHitLevel === 'mid' ? IF.POSES.hit_mid : IF.POSES.hit_high);
      else if (f.state === 'airborne') targetPose = IF.POSES.juggle;
      else if (f.state === 'wallsplat') targetPose = IF.POSES.wall_splat;
      else if (f.state === 'knockdown' || f.state === 'ko') targetPose = IF.POSES.knockdown;
      else if (f.state === 'victory') targetPose = IF.POSES.victory;
      f.renderPose = IF.lerpPose(f.renderPose, targetPose, 0.38);
    }, this);

    this.updateParticles(dt);

    var targetX = (this.f1.x + this.f2.x) * 0.5;
    var dist = Math.abs(this.f1.x - this.f2.x);
    var targetZoom = Math.max(0.84, Math.min(1.16, 1.24 - dist / 1450));
    this.camX += (targetX - this.camX) * 0.14;
    this.camZoom += (targetZoom - this.camZoom) * 0.12;
    if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this);
  };

  FighterEngine.prototype.updateParticles = function (dt) {
    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (var r = this.rings.length - 1; r >= 0; r--) {
      var rg = this.rings[r];
      rg.life -= dt;
      rg.r += (rg.maxR - rg.r) * 0.24;
      if (rg.life <= 0) this.rings.splice(r, 1);
    }
    for (var t = this.floatingTexts.length - 1; t >= 0; t--) {
      var ft = this.floatingTexts[t];
      ft.life -= dt;
      ft.y -= 52 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(t, 1);
    }
  };

  FighterEngine.prototype.render = function () {
    var ctx = this.ctx;
    var w = this.w;
    var h = this.h;
    var scaleBase = Math.min(w / 1180, h / 680);
    var groundY = h * 0.84;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    var sx = (this.screenShakeOn && this.shake > 0.2) ? (Math.random() - 0.5) * this.shake : 0;
    var sy = (this.screenShakeOn && this.shake > 0.2) ? (Math.random() - 0.5) * this.shake : 0;

    var zoom = this.camZoom * scaleBase * 1.34;
    var worldToScreenX = function (wx) { return w * 0.5 + (wx - this.camX) * zoom; }.bind(this);

    // 1. Background & Perspective Stage
    IF.drawStage(ctx, this.stage, w, h, groundY, this.camX, this.time, STAGE_LEFT - 45, STAGE_RIGHT + 45, worldToScreenX);

    // 2. Cinematic dark dim during Rage Art
    if (this.cinemaDim > 0.01) {
      ctx.fillStyle = 'rgba(4, 6, 16, ' + this.cinemaDim.toFixed(2) + ')';
      ctx.fillRect(0, 0, w, h);
    }

    // 3. World Transform for Fighters & Combat FX
    ctx.save();
    ctx.translate(w * 0.5 + sx, groundY + sy);
    ctx.scale(zoom, zoom);
    ctx.translate(-this.camX, 0);

    // Dash / Rage afterimages
    [this.f1, this.f2].forEach(function (f) {
      f.afterimages.forEach(function (ag) {
        ctx.save();
        ctx.globalAlpha = ag.alpha * 0.5;
        IF.drawFighter(ctx, {
          def: f.def, index: f.index, x: ag.x, y: ag.y, facing: ag.facing,
          renderPose: ag.pose, state: 'dash', vx: 0, flashTimer: 0, heat: 0
        }, { noShadow: true, rimColor: f.def.look.fxColor, time: this.time });
        ctx.restore();
      }, this);
    }, this);

    // Draw fighters (attacker on top!)
    var first = this.f1.state === 'attack' ? this.f2 : this.f1;
    var second = first === this.f1 ? this.f2 : this.f1;
    IF.drawFighter(ctx, first, { groundY: 0, rimColor: this.stage.rimColor, time: this.time, showBoxes: this.showBoxes });
    IF.drawFighter(ctx, second, { groundY: 0, rimColor: this.stage.rimColor, time: this.time, showBoxes: this.showBoxes });

    // Shockwave rings
    this.rings.forEach(function (rg) {
      ctx.save();
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1, 6 * (rg.life / rg.maxLife));
      ctx.globalAlpha = rg.life / rg.maxLife;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Sparks & Dust particles
    this.particles.forEach(function (p) {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * (p.life / p.maxLife)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Floating damage numbers
    ctx.textAlign = 'center';
    this.floatingTexts.forEach(function (ft) {
      ctx.save();
      ctx.font = '900 italic 20px "Segoe UI", sans-serif';
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });

    ctx.restore();
    ctx.restore();
  };

  FighterEngine.prototype.startLoop = function () {
    var self = this;
    function frame(ts) {
      if (!self.lastTs) self.lastTs = ts;
      var delta = Math.min(0.05, (ts - self.lastTs) / 1000);
      self.lastTs = ts;
      self.accum += delta;
      while (self.accum >= FIXED_DT) {
        self.update(FIXED_DT);
        self.accum -= FIXED_DT;
      }
      self.render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };

  IF.createEngine = function (canvas) {
    engine = new FighterEngine(canvas);
    return engine;
  };
})(window.IronFist);
