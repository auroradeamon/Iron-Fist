/* ============================================================
   IRON FIST — UI Controller, Slanted 2×8 Character Select,
   Live Preview Canvases, HUD Sync, Keyboard & Touch Inputs
   ============================================================ */
(function (IF) {
  'use strict';

  var el = function (id) { return document.getElementById(id); };

  var titleScreen = el('titleScreen');
  var selectScreen = el('selectScreen');
  var fightHud = el('fightHud');
  var pauseModal = el('pauseModal');
  var resultModal = el('resultModal');
  var onlineModal = el('onlineModal');
  var emberCanvas = el('emberCanvas');

  var state = {
    screen: 'title', // title, select, fight
    mode: 'arcade',
    difficulty: 'normal',
    roundsToWin: 2,
    p1Idx: 0,
    p2Idx: 6,
    p1Ready: false,
    p2Ready: false,
    pickTurn: 1, // 1 or 2 for 2P local
    stageIdx: 3,
    announcerTimer: 0
  };

  var engine = IF.createEngine(el('gameCanvas'));
  var slotEls = [];
  var embers = [];
  for (var i = 0; i < 42; i++) {
    embers.push({
      x: Math.random(), y: Math.random(),
      vy: 0.04 + Math.random() * 0.09,
      vx: (Math.random() - 0.5) * 0.025,
      r: 1.2 + Math.random() * 2.4,
      hue: Math.random() < 0.7 ? '#ff5d38' : '#3ee6ff',
      alpha: 0.3 + Math.random() * 0.6
    });
  }

  // ==================== EMBER & PREVIEW LOOP ====================
  function resizeEmbers() {
    emberCanvas.width = window.innerWidth;
    emberCanvas.height = window.innerHeight;
  }
  resizeEmbers();
  window.addEventListener('resize', function () {
    resizeEmbers();
    engine.resize();
  });

  function renderPreview(canvas, fighter, facing, time, rim) {
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Floor glow disc
    var g = ctx.createRadialGradient(canvas.width * 0.5, 344, 12, canvas.width * 0.5, 344, 110);
    g.addColorStop(0, fighter.look.fxColor + '44');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(canvas.width * 0.5, 344, 110, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    IF.drawFighter(ctx, {
      def: fighter, index: facing === 1 ? 0 : 1,
      x: canvas.width * 0.5, y: 344, facing: facing,
      renderPose: IF.POSES.idle, state: 'idle', vx: 0, flashTimer: 0, heat: 0
    }, { scale: 1.56, groundY: 344, rimColor: rim, time: time, preview: true });
  }

  var uiTime = 0;
  function uiTick() {
    uiTime += 1 / 60;
    // Embers on Title & Select screens
    if (state.screen === 'title' || state.screen === 'select') {
      var ectx = emberCanvas.getContext('2d');
      var w = emberCanvas.width, h = emberCanvas.height;
      ectx.clearRect(0, 0, w, h);
      embers.forEach(function (em) {
        em.y -= em.vy / 60;
        em.x += em.vx / 60 + Math.sin(uiTime * 2 + em.r * 5) * 0.00025;
        if (em.y < -0.02) { em.y = 1.02; em.x = Math.random(); }
        if (em.x < -0.02) em.x = 1.02;
        if (em.x > 1.02) em.x = -0.02;
        ectx.fillStyle = em.hue;
        ectx.globalAlpha = em.alpha;
        ectx.beginPath();
        ectx.arc(em.x * w, em.y * h, em.r, 0, Math.PI * 2);
        ectx.fill();
      });
      ectx.globalAlpha = 1;
    }

    if (state.screen === 'select') {
      renderPreview(el('p1PreviewCanvas'), IF.ROSTER[state.p1Idx], 1, uiTime, '#4ee8ff');
      renderPreview(el('p2PreviewCanvas'), IF.ROSTER[state.p2Idx], -1, uiTime + 1.3, '#ff6884');
    }

    if (state.announcerTimer > 0) {
      state.announcerTimer -= 1 / 60;
      if (state.announcerTimer <= 0) el('announcer').classList.remove('show');
    }
    requestAnimationFrame(uiTick);
  }

  // ==================== BUILD ROSTER & STAGES ====================
  function buildRoster() {
    var grid = el('rosterGrid');
    grid.innerHTML = '';
    slotEls = [];
    IF.ROSTER.forEach(function (f, idx) {
      var slot = document.createElement('div');
      slot.className = 'roster-slot';
      var cv = document.createElement('canvas');
      cv.width = 160;
      cv.height = 200;
      IF.drawPortrait(cv, f);
      slot.appendChild(cv);

      var nameEl = document.createElement('div');
      nameEl.className = 'slot-name';
      nameEl.textContent = f.name;
      slot.appendChild(nameEl);

      var p1c = document.createElement('span');
      p1c.className = 'slot-cursor p1 hidden';
      p1c.textContent = 'P1';
      var p2c = document.createElement('span');
      p2c.className = 'slot-cursor p2 hidden';
      p2c.textContent = state.mode === 'local' ? 'P2' : 'CPU';
      slot.appendChild(p1c);
      slot.appendChild(p2c);

      slot.addEventListener('click', function () {
        IF.Audio.uiConfirm();
        if (state.mode === 'online_host') {
          state.p1Idx = idx;
          IF.Net.send({ t: 'pick', who: 1, idx: idx });
          refreshSelectUI();
        } else if (state.mode === 'online_guest') {
          state.p2Idx = idx;
          IF.Net.send({ t: 'pick', who: 2, idx: idx });
          refreshSelectUI();
        } else if (state.mode === 'local') {
          if (state.pickTurn === 1) {
            state.p1Idx = idx;
            state.pickTurn = 2;
          } else {
            state.p2Idx = idx;
            state.pickTurn = 1;
          }
          refreshSelectUI();
        } else {
          state.p1Idx = idx;
          if (state.p2Idx === state.p1Idx) state.p2Idx = (idx + 3) % IF.ROSTER.length;
          refreshSelectUI();
        }
      });

      slot.addEventListener('dblclick', function () {
        launchFight();
      });

      grid.appendChild(slot);
      slotEls.push({ root: slot, p1c: p1c, p2c: p2c });
    });

    // Stage Selector Pills
    var sp = el('stagePills');
    sp.innerHTML = '';
    IF.STAGES.forEach(function (st, idx) {
      var btn = document.createElement('button');
      btn.className = 'stage-pill' + (idx === state.stageIdx ? ' active' : '');
      btn.innerHTML = '<span>' + st.name + '</span>';
      btn.addEventListener('click', function () {
        if (state.mode === 'online_guest') return;
        state.stageIdx = idx;
        if (state.mode === 'online_host') IF.Net.send({ t: 'stage', idx: idx });
        IF.Audio.uiMove();
        refreshSelectUI();
      });
      sp.appendChild(btn);
    });

    refreshSelectUI();
  }

  function renderStats(container, fighter) {
    var s = fighter.stats;
    container.innerHTML =
      statRow('PWR', s.power) +
      statRow('SPD', s.speed) +
      statRow('RNG', s.range) +
      statRow('TEC', s.tech);
  }

  function statRow(label, val) {
    return '<div class="stat-row"><span>' + label + '</span><div class="stat-bar"><div class="stat-bar-fill" style="width:' + val + '%"></div></div></div>';
  }

  function refreshSelectUI() {
    var f1 = IF.ROSTER[state.p1Idx];
    var f2 = IF.ROSTER[state.p2Idx];
    el('p1Name').textContent = f1.name;
    el('p1Style').textContent = f1.style + ' · ' + f1.country;
    renderStats(el('p1Stats'), f1);
    el('p2Name').textContent = f2.name;
    el('p2Style').textContent = f2.style + ' · ' + f2.country;
    renderStats(el('p2Stats'), f2);
    var isOnline = state.mode === 'online_host' || state.mode === 'online_guest';
    el('p2Tag').textContent =
      state.mode === 'local' ? (state.p2Ready ? 'P2 READY ✓' : 'P2') :
      (isOnline ? 'P2 (ONLINE)' : 'CPU');
    var p1TagEl = document.querySelector('.preview-panel.p1 .preview-tag');
    if (p1TagEl) p1TagEl.textContent = (state.mode === 'local' && state.p1Ready) ? 'P1 READY ✓' : 'P1';

    el('selectSub').textContent =
      state.mode === 'online_host' ? 'ONLINE P2P · HOST (P1) · IF-' + IF.Net.roomCode :
      state.mode === 'online_guest' ? 'ONLINE P2P · GUEST (P2) · IF-' + IF.Net.roomCode :
      state.mode === 'arcade' ? 'ARCADE LADDER' :
      state.mode === 'local' ? '2P LOCAL VERSUS' :
      state.mode === 'practice' ? 'PRACTICE ARENA' :
      'VS CPU · ' + state.difficulty.toUpperCase();

    el('selectPrompt').textContent =
      state.mode === 'online_host' ? 'Pick your P1 fighter & Arena, then press FIGHT!' :
      state.mode === 'online_guest' ? 'Pick your P2 fighter — waiting for Host to start…' :
      state.mode === 'local'
        ? (IF.Gamepad && IF.Gamepad.getCount() >= 2
            ? ('PAD 1: ' + (state.p1Ready ? 'READY ✓' : 'Pick P1 (A/×)') + '  ·  PAD 2: ' + (state.p2Ready ? 'READY ✓' : 'Pick P2 (A/×)') + '  ·  Start = FIGHT')
            : (state.pickTurn === 1 ? 'Select Player 1 fighter (click, Enter, or PAD 1)' : 'Select Player 2 fighter (click, Enter, or PAD 2)'))
        : 'Click any fighter or use Arrows/WASD · Press FIGHT or Enter';

    el('confirmFightBtn').textContent = state.mode === 'online_guest' ? 'READY' : 'FIGHT';
    el('confirmFightBtn').disabled = (state.mode === 'online_guest');
    el('confirmFightBtn').style.opacity = (state.mode === 'online_guest') ? '0.6' : '1';

    slotEls.forEach(function (s, i) {
      s.root.classList.remove('sel-p1', 'sel-p2', 'sel-both');
      s.p1c.classList.add('hidden');
      s.p2c.classList.add('hidden');
      s.p2c.textContent = (state.mode === 'local' || isOnline) ? 'P2' : 'CPU';
      if (i === state.p1Idx && i === state.p2Idx) {
        s.root.classList.add('sel-both');
        s.p1c.classList.remove('hidden');
        s.p2c.classList.remove('hidden');
      } else if (i === state.p1Idx) {
        s.root.classList.add('sel-p1');
        s.p1c.classList.remove('hidden');
      } else if (i === state.p2Idx) {
        s.root.classList.add('sel-p2');
        s.p2c.classList.remove('hidden');
      }
    });

    var pills = el('stagePills').querySelectorAll('.stage-pill');
    pills.forEach(function (p, i) { p.classList.toggle('active', i === state.stageIdx); });
  }

  function buildMoveList() {
    var t1 = el('moveTableP1');
    t1.innerHTML = IF.MOVE_LIST_DISPLAY.map(function (m) {
      return '<tr><td><strong>' + m.name + '</strong> <span style="color:#93a7c8;font-size:10px">' + m.note + '</span></td><td>' + m.cmd + '</td></tr>';
    }).join('');
  }

  // ==================== SCREEN SWITCHING ====================
  function showScreen(name) {
    state.screen = name;
    titleScreen.classList.toggle('active', name === 'title');
    selectScreen.classList.toggle('active', name === 'select');
    fightHud.classList.toggle('hidden', name !== 'fight');
    emberCanvas.style.display = (name === 'title' || name === 'select') ? 'block' : 'none';
    pauseModal.classList.add('hidden');
    resultModal.classList.add('hidden');
    if (name === 'title') engine.startDemo();
  }

  function openSelect(mode) {
    IF.Audio.unlock();
    IF.Audio.uiConfirm();
    state.mode = mode || state.mode;
    state.pickTurn = 1;
    state.p1Ready = false;
    state.p2Ready = false;
    if (state.mode !== 'local' && state.p2Idx === state.p1Idx) {
      state.p2Idx = (state.p1Idx + 5) % IF.ROSTER.length;
    }
    showScreen('select');
    refreshSelectUI();
  }

  function launchFight(fromNet) {
    IF.Audio.unlock();
    IF.Audio.uiConfirm();
    if (state.mode === 'online_guest' && !fromNet) {
      IF.Net.send({ t: 'ready', idx: state.p2Idx });
      return;
    }
    if (state.mode === 'online_host' && !fromNet) {
      IF.Net.send({
        t: 'start',
        p1Idx: state.p1Idx,
        p2Idx: state.p2Idx,
        stageIdx: state.stageIdx,
        rounds: state.roundsToWin
      });
    }
    showScreen('fight');
    el('practicePanel').classList.toggle('hidden', state.mode !== 'practice');
    el('p2CtrlHint').classList.toggle('hidden', state.mode !== 'local');
    var isOnline = state.mode === 'online_host' || state.mode === 'online_guest';
    el('hudNetBadge').classList.toggle('hidden', !isOnline);
    if (isOnline) {
      el('hudNetBadge').textContent = (state.mode === 'online_host' ? 'P1 HOST' : 'P2 GUEST') + ' · ' + (IF.Net.pingMs || '--') + 'ms';
    }
    engine.startMatch({
      mode: state.mode,
      difficulty: state.difficulty,
      roundsToWin: state.roundsToWin,
      p1Id: IF.ROSTER[state.p1Idx].id,
      p2Id: IF.ROSTER[state.p2Idx].id,
      stage: IF.STAGES[state.stageIdx]
    });
    IF.Audio.startBgm();
  }

  // ==================== HUD CALLBACKS ====================
  function renderGems(container, won, total) {
    var html = '';
    for (var i = 0; i < total; i++) {
      html += '<span class="round-gem' + (i < won ? ' won' : '') + '"></span>';
    }
    container.innerHTML = html;
  }

  engine.setCallbacks({
    onMatchStart: function (eng) {
      el('hudP1Name').textContent = eng.f1.def.name;
      el('hudP1Style').textContent = eng.f1.def.style;
      el('hudP2Name').textContent = eng.f2.def.name;
      el('hudP2Style').textContent = eng.f2.def.style;
      el('moveListP1Title').textContent = eng.f1.def.name + ' — COMMANDS';
      IF.drawPortrait(el('hudP1Portrait'), eng.f1.def);
      IF.drawPortrait(el('hudP2Portrait'), eng.f2.def);
    },
    onAnnounce: function (main, sub, dur) {
      el('announcerMain').textContent = main;
      el('announcerSub').textContent = sub || '';
      el('announcer').classList.add('show');
      state.announcerTimer = dur || 1.2;
    },
    onCallout: function (idx, text) {
      var c = el(idx === 0 ? 'calloutP1' : 'calloutP2');
      if (text) {
        c.textContent = text;
        c.classList.add('show');
      } else {
        c.classList.remove('show');
      }
    },
    onHudUpdate: function (eng) {
      if (state.screen !== 'fight') return;
      var p1Pct = Math.max(0, (eng.f1.hp / eng.f1.maxHp) * 100);
      var p2Pct = Math.max(0, (eng.f2.hp / eng.f2.maxHp) * 100);
      var p1Tr = Math.max(0, (eng.f1.hpTrail / eng.f1.maxHp) * 100);
      var p2Tr = Math.max(0, (eng.f2.hpTrail / eng.f2.maxHp) * 100);

      var fill1 = el('hudP1Fill'), fill2 = el('hudP2Fill');
      fill1.style.width = p1Pct + '%';
      fill2.style.width = p2Pct + '%';
      el('hudP1Trail').style.width = p1Tr + '%';
      el('hudP2Trail').style.width = p2Tr + '%';

      fill1.className = 'hp-fill' + (p1Pct <= 30 ? ' rage' : (p1Pct <= 55 ? ' warn' : ''));
      fill2.className = 'hp-fill' + (p2Pct <= 30 ? ' rage' : (p2Pct <= 55 ? ' warn' : ''));

      var r1 = el('hudP1Rage'), r2 = el('hudP2Rage');
      var r1Ready = eng.f1.heat >= 100 || p1Pct <= 30;
      var r2Ready = eng.f2.heat >= 100 || p2Pct <= 30;
      r1.style.width = (r1Ready ? 100 : eng.f1.heat) + '%';
      r2.style.width = (r2Ready ? 100 : eng.f2.heat) + '%';
      r1.className = 'rage-fill' + (r1Ready ? ' ready' : '');
      r2.className = 'rage-fill' + (r2Ready ? ' ready' : '');
      el('hudP1RageLabel').textContent = r1Ready ? 'RAGE READY [SPACE]' : 'HEAT ' + Math.floor(eng.f1.heat) + '%';
      el('hudP2RageLabel').textContent = r2Ready ? 'RAGE READY' : 'HEAT ' + Math.floor(eng.f2.heat) + '%';

      el('hudRoundLabel').textContent = eng.mode === 'practice' ? 'PRACTICE' : ('ROUND ' + eng.roundNum);
      el('hudTimer').textContent = eng.mode === 'practice' ? '∞' : String(Math.ceil(eng.roundTime)).padStart(2, '0');
      renderGems(el('hudP1Gems'), eng.f1.roundsWon, eng.roundsToWin);
      renderGems(el('hudP2Gems'), eng.f2.roundsWon, eng.roundsToWin);

      // Combo displays
      var c1 = el('comboP1'), c2 = el('comboP2');
      if (eng.f1.comboHits >= 2) {
        c1.classList.add('show');
        el('comboP1Hits').textContent = eng.f1.comboHits;
        el('comboP1Dmg').textContent = eng.f1.comboDmg;
        el('comboP1Tag').textContent = eng.f1.comboHits >= 5 ? 'BRUTAL COMBO!' : (eng.f1.comboHits >= 3 ? 'GREAT!' : '');
      } else c1.classList.remove('show');

      if (eng.f2.comboHits >= 2) {
        c2.classList.add('show');
        el('comboP2Hits').textContent = eng.f2.comboHits;
        el('comboP2Dmg').textContent = eng.f2.comboDmg;
        el('comboP2Tag').textContent = eng.f2.comboHits >= 5 ? 'BRUTAL COMBO!' : (eng.f2.comboHits >= 3 ? 'GREAT!' : '');
      } else c2.classList.remove('show');

      // Practice telemetry
      if (eng.mode === 'practice') {
        var m = eng.f1.move;
        el('practiceInfo').innerHTML =
          'State: <strong>' + eng.f1.state.toUpperCase() + '</strong> · Dist: <strong>' + Math.round(Math.abs(eng.f1.x - eng.f2.x)) + '</strong><br>' +
          'Move: <strong>' + (m ? m.name + ' (' + m.level.toUpperCase() + ')' : '—') + '</strong><br>' +
          'Frame: <strong>' + (m ? (m.startup + 'f start · ' + m.dmg + ' dmg') : '—') + '</strong>';
      }
    },
    onMatchEnd: function (winner, eng) {
      var p1Won = winner === eng.f1;
      var isArcadeMore = eng.mode === 'arcade' && p1Won && eng.arcadeIndex + 1 < eng.arcadeOpponents.length;
      el('resultKicker').textContent =
        isArcadeMore ? ('STAGE ' + (eng.arcadeIndex + 1) + ' CLEARED!') :
        (eng.mode === 'arcade' && p1Won ? 'IRON FIST CHAMPION!' : 'MATCH COMPLETE');
      el('resultWinner').textContent = winner.def.name + ' WINS!';
      el('resultStats').innerHTML =
        '<div><strong>' + eng.f1.def.name + '</strong> Hits: ' + eng.f1.stats.hitsLanded + '</div>' +
        '<div><strong>' + eng.f2.def.name + '</strong> Hits: ' + eng.f2.stats.hitsLanded + '</div>' +
        '<div>Max Combo: ' + eng.f1.stats.maxCombo + '</div>' +
        '<div>Max Combo: ' + eng.f2.stats.maxCombo + '</div>' +
        '<div>Counters: ' + eng.f1.stats.counters + ' · Throws: ' + eng.f1.stats.throws + '</div>' +
        '<div>Blocks: ' + eng.f2.stats.blocks + ' · Throws: ' + eng.f2.stats.throws + '</div>';
      el('resultNextBtn').textContent = isArcadeMore ? 'NEXT OPPONENT →' : 'REMATCH';
      resultModal.classList.remove('hidden');
    }
  });

  // ==================== BUTTON EVENTS ====================
  document.querySelectorAll('.mode-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var m = btn.getAttribute('data-mode');
      if (m === 'online') {
        IF.Audio.unlock();
        IF.Audio.uiConfirm();
        onlineModal.classList.remove('hidden');
      } else {
        openSelect(m);
      }
    });
  });

  // ==================== ONLINE P2P LOBBY & SYNC ====================
  function updateNetStatus(info) {
    var dot = el('netDot');
    dot.className = 'net-dot ' + (info.status || '');
    el('netStatusText').textContent = info.msg || 'Ready.';
    el('netDisconnectBtn').classList.toggle('hidden', info.status !== 'connected' && info.status !== 'waiting');
    if (info.status === 'waiting' && info.code && info.code !== 'DIRECT') {
      el('hostCodeWrap').classList.remove('hidden');
      el('hostCodeValue').textContent = 'IF-' + info.code;
    }
  }

  IF.Net.on('status', updateNetStatus);
  IF.Net.on('ping', function (ms) {
    if (state.mode === 'online_host' || state.mode === 'online_guest') {
      el('hudNetBadge').textContent = (state.mode === 'online_host' ? 'P1 HOST' : 'P2 GUEST') + ' · ' + ms + 'ms';
    }
  });

  IF.Net.on('connected', function (info) {
    IF.Audio.uiConfirm();
    onlineModal.classList.add('hidden');
    state.mode = info.role === 'host' ? 'online_host' : 'online_guest';
    showScreen('select');
    refreshSelectUI();
    if (info.role === 'host') {
      IF.Net.send({ t: 'pick', who: 1, idx: state.p1Idx });
      IF.Net.send({ t: 'stage', idx: state.stageIdx });
    } else {
      IF.Net.send({ t: 'pick', who: 2, idx: state.p2Idx });
    }
  });

  IF.Net.on('disconnected', function () {
    if (state.mode === 'online_host' || state.mode === 'online_guest') {
      el('announcerMain').textContent = 'DISCONNECTED';
      el('announcerSub').textContent = 'OPPONENT LEFT THE MATCH';
      el('announcer').classList.add('show');
      state.announcerTimer = 2.4;
      el('hudNetBadge').textContent = 'OFFLINE';
    }
  });

  IF.Net.on('msg', function (msg) {
    if (msg.t === 'pick') {
      if (msg.who === 1) state.p1Idx = msg.idx;
      else state.p2Idx = msg.idx;
      refreshSelectUI();
    } else if (msg.t === 'stage') {
      state.stageIdx = msg.idx;
      refreshSelectUI();
    } else if (msg.t === 'ready') {
      el('selectPrompt').textContent = 'Opponent is READY! Click FIGHT to begin!';
    } else if (msg.t === 'start') {
      state.p1Idx = msg.p1Idx;
      state.p2Idx = msg.p2Idx;
      state.stageIdx = msg.stageIdx;
      state.roundsToWin = msg.rounds || 2;
      launchFight(true);
    } else if (msg.t === 'rematch') {
      resultModal.classList.add('hidden');
      launchFight(true);
    } else if (msg.t === 'in' && engine.mode === 'online_host') {
      engine.f2.input.left = !!msg.l;
      engine.f2.input.right = !!msg.r;
      engine.f2.input.up = !!msg.u;
      engine.f2.input.down = !!msg.d;
      engine.f2.input.guard = !!msg.g;
    } else if (msg.t === 'dash' && engine.mode === 'online_host') {
      engine.handleDashTap(1, msg.d);
    } else if (msg.t === 'btn' && engine.mode === 'online_host') {
      engine.triggerButton(1, msg.b);
    } else if (msg.t === 'st' && engine.mode === 'online_guest') {
      engine.applySnapshot(msg);
    } else if (msg.t === 'ann' && engine.mode === 'online_guest') {
      el('announcerMain').textContent = msg.m;
      el('announcerSub').textContent = msg.s || '';
      el('announcer').classList.add('show');
      state.announcerTimer = msg.d || 1.2;
      if (msg.sfx && IF.Audio[msg.sfx]) IF.Audio[msg.sfx]();
    } else if (msg.t === 'call' && engine.mode === 'online_guest') {
      var cc = el(msg.i === 0 ? 'calloutP1' : 'calloutP2');
      if (msg.txt) { cc.textContent = msg.txt; cc.classList.add('show'); engine.calloutTimers[msg.i] = 1.1; }
      else cc.classList.remove('show');
    } else if (msg.t === 'end' && engine.mode === 'online_guest') {
      engine.f1.stats = msg.s1 || engine.f1.stats;
      engine.f2.stats = msg.s2 || engine.f2.stats;
      var winner = msg.w === 0 ? engine.f1 : engine.f2;
      el('resultKicker').textContent = 'ONLINE MATCH COMPLETE';
      el('resultWinner').textContent = winner.def.name + ' WINS!';
      el('resultStats').innerHTML =
        '<div><strong>' + engine.f1.def.name + '</strong> Hits: ' + engine.f1.stats.hitsLanded + '</div>' +
        '<div><strong>' + engine.f2.def.name + '</strong> Hits: ' + engine.f2.stats.hitsLanded + '</div>' +
        '<div>Max Combo: ' + engine.f1.stats.maxCombo + '</div>' +
        '<div>Max Combo: ' + engine.f2.stats.maxCombo + '</div>';
      el('resultNextBtn').textContent = 'WAIT FOR HOST';
      resultModal.classList.remove('hidden');
    }
  });

  // Online modal buttons
  el('onlineCloseBtn').addEventListener('click', function () { onlineModal.classList.add('hidden'); });
  document.querySelectorAll('[data-otab]').forEach(function (t) {
    t.addEventListener('click', function () {
      var name = t.getAttribute('data-otab');
      document.querySelectorAll('[data-otab]').forEach(function (x) { x.classList.toggle('active', x === t); });
      el('otabRoom').classList.toggle('hidden', name !== 'room');
      el('otabDirect').classList.toggle('hidden', name !== 'direct');
    });
  });
  el('hostRoomBtn').addEventListener('click', function () { IF.Audio.unlock(); IF.Net.hostRoom(); });
  el('joinRoomBtn').addEventListener('click', function () { IF.Audio.unlock(); IF.Net.joinRoom(el('joinCodeInput').value); });
  el('joinCodeInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); IF.Net.joinRoom(this.value); }
  });
  el('copyCodeBtn').addEventListener('click', function () {
    if (navigator.clipboard) navigator.clipboard.writeText('IF-' + IF.Net.roomCode);
    this.textContent = 'COPIED!';
    var b = this; setTimeout(function () { b.textContent = 'COPY CODE'; }, 1200);
  });
  el('copyLinkBtn').addEventListener('click', function () {
    var link = IF.Net.buildInviteLink();
    if (navigator.clipboard) navigator.clipboard.writeText(link);
    this.textContent = 'COPIED!';
    var b = this; setTimeout(function () { b.textContent = 'COPY LINK'; }, 1200);
  });
  el('netDisconnectBtn').addEventListener('click', function () {
    IF.Net.disconnect();
    el('hostCodeWrap').classList.add('hidden');
  });

  // Direct SDP Fallback buttons
  el('directOfferBtn').addEventListener('click', function () {
    IF.Net.manualCreateOffer(function (err, code) {
      if (!err && code) el('directOfferOut').value = code;
    });
  });
  el('directCopyOfferBtn').addEventListener('click', function () {
    if (navigator.clipboard && el('directOfferOut').value) navigator.clipboard.writeText(el('directOfferOut').value);
    this.textContent = 'COPIED!'; var b = this; setTimeout(function () { b.textContent = 'COPY INVITE'; }, 1200);
  });
  el('directApplyAnswerBtn').addEventListener('click', function () {
    IF.Net.manualApplyAnswer(el('directAnswerIn').value);
  });
  el('directGenAnswerBtn').addEventListener('click', function () {
    IF.Net.manualAcceptOffer(el('directOfferIn').value, function (err, code) {
      if (!err && code) el('directAnswerOut').value = code;
    });
  });
  el('directCopyAnswerBtn').addEventListener('click', function () {
    if (navigator.clipboard && el('directAnswerOut').value) navigator.clipboard.writeText(el('directAnswerOut').value);
    this.textContent = 'COPIED!'; var b = this; setTimeout(function () { b.textContent = 'COPY REPLY'; }, 1200);
  });

  el('difficultyGroup').querySelectorAll('.pill').forEach(function (p) {
    p.addEventListener('click', function () {
      state.difficulty = p.getAttribute('data-diff');
      el('difficultyGroup').querySelectorAll('.pill').forEach(function (x) { x.classList.toggle('active', x === p); });
      IF.Audio.uiMove();
    });
  });

  el('roundsGroup').querySelectorAll('.pill').forEach(function (p) {
    p.addEventListener('click', function () {
      state.roundsToWin = parseInt(p.getAttribute('data-rounds'), 10);
      el('roundsGroup').querySelectorAll('.pill').forEach(function (x) { x.classList.toggle('active', x === p); });
      IF.Audio.uiMove();
    });
  });

  function syncAudioButtons() {
    var sfx = IF.Audio.isSfxOn();
    var bgm = IF.Audio.isBgmOn();
    el('titleSoundBtn').textContent = sfx ? 'SFX ON' : 'SFX OFF';
    el('titleMusicBtn').textContent = bgm ? 'BGM ON' : 'BGM OFF';
    el('selectSoundBtn').textContent = sfx ? 'SFX ON' : 'SFX OFF';
    el('optSfxBtn').textContent = sfx ? 'ON' : 'OFF';
    el('optSfxBtn').classList.toggle('active', sfx);
    el('optBgmBtn').textContent = bgm ? 'ON' : 'OFF';
    el('optBgmBtn').classList.toggle('active', bgm);
  }

  function toggleSfx() { IF.Audio.setSfx(!IF.Audio.isSfxOn()); syncAudioButtons(); }
  function toggleBgm() {
    IF.Audio.setBgm(!IF.Audio.isBgmOn());
    if (IF.Audio.isBgmOn() && state.screen === 'fight') IF.Audio.startBgm();
    syncAudioButtons();
  }

  el('titleSoundBtn').addEventListener('click', toggleSfx);
  el('titleMusicBtn').addEventListener('click', toggleBgm);
  el('selectSoundBtn').addEventListener('click', toggleSfx);
  el('optSfxBtn').addEventListener('click', toggleSfx);
  el('optBgmBtn').addEventListener('click', toggleBgm);

  el('optHitboxBtn').addEventListener('click', function () {
    engine.showBoxes = !engine.showBoxes;
    this.textContent = engine.showBoxes ? 'ON' : 'OFF';
    this.classList.toggle('active', engine.showBoxes);
    el('toggleHitboxesBtn').textContent = 'HITBOXES: ' + (engine.showBoxes ? 'ON' : 'OFF');
  });

  el('optShakeBtn').addEventListener('click', function () {
    engine.screenShakeOn = !engine.screenShakeOn;
    this.textContent = engine.screenShakeOn ? 'ON' : 'OFF';
    this.classList.toggle('active', engine.screenShakeOn);
  });

  el('selectBackBtn').addEventListener('click', function () {
    IF.Audio.uiBack();
    if (state.mode === 'online_host' || state.mode === 'online_guest') IF.Net.disconnect();
    showScreen('title');
  });
  el('randomBtn').addEventListener('click', function () {
    state.p1Idx = Math.floor(Math.random() * IF.ROSTER.length);
    state.p2Idx = (state.p1Idx + 1 + Math.floor(Math.random() * (IF.ROSTER.length - 1))) % IF.ROSTER.length;
    state.stageIdx = Math.floor(Math.random() * IF.STAGES.length);
    IF.Audio.uiConfirm();
    refreshSelectUI();
  });
  el('confirmFightBtn').addEventListener('click', launchFight);

  // Pause & Move List Modal
  function togglePause(tabName) {
    if (state.screen !== 'fight' || !resultModal.classList.contains('hidden')) return;
    var isOnline = state.mode === 'online_host' || state.mode === 'online_guest';
    if (!isOnline) engine.paused = !engine.paused;
    pauseModal.classList.toggle('hidden');
    if (!pauseModal.classList.contains('hidden') && tabName) switchTab(tabName);
  }
  function switchTab(name) {
    document.querySelectorAll('#pauseModal .modal-tab').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-tab') === name); });
    el('tabMoves').classList.toggle('hidden', name !== 'moves');
    el('tabControls').classList.toggle('hidden', name !== 'controls');
    el('tabAudio').classList.toggle('hidden', name !== 'audio');
  }
  document.querySelectorAll('#pauseModal .modal-tab').forEach(function (t) {
    t.addEventListener('click', function () { switchTab(t.getAttribute('data-tab')); });
  });
  el('hudPauseBtn').addEventListener('click', function () { togglePause('moves'); });
  el('hudMoveListBtn').addEventListener('click', function () { togglePause('moves'); });
  el('resumeBtn').addEventListener('click', function () { engine.paused = false; pauseModal.classList.add('hidden'); });
  el('modalCharSelectBtn').addEventListener('click', function () { engine.paused = false; pauseModal.classList.add('hidden'); openSelect(state.mode); });
  el('modalRestartBtn').addEventListener('click', function () { engine.paused = false; pauseModal.classList.add('hidden'); launchFight(); });
  el('modalTitleBtn').addEventListener('click', function () {
    engine.paused = false;
    IF.Audio.stopBgm();
    if (state.mode === 'online_host' || state.mode === 'online_guest') IF.Net.disconnect();
    showScreen('title');
  });

  // Practice buttons
  el('toggleHitboxesBtn').addEventListener('click', function () {
    engine.showBoxes = !engine.showBoxes;
    this.textContent = 'HITBOXES: ' + (engine.showBoxes ? 'ON' : 'OFF');
    el('optHitboxBtn').textContent = engine.showBoxes ? 'ON' : 'OFF';
    el('optHitboxBtn').classList.toggle('active', engine.showBoxes);
  });
  var blockModes = ['stand', 'low', 'auto', 'none'];
  el('toggleDummyBlockBtn').addEventListener('click', function () {
    var nxt = blockModes[(blockModes.indexOf(engine.dummyBlockMode) + 1) % blockModes.length];
    engine.dummyBlockMode = nxt;
    this.textContent = 'DUMMY: ' + nxt.toUpperCase();
  });
  el('resetPracticeBtn').addEventListener('click', function () {
    engine.resetRound(false);
  });

  // Result buttons
  el('resultNextBtn').addEventListener('click', function () {
    if (state.mode === 'online_guest') return;
    resultModal.classList.add('hidden');
    if (state.mode === 'online_host') {
      IF.Net.send({ t: 'rematch' });
      launchFight(true);
    } else if (engine.mode === 'arcade' && engine.f1.roundsWon >= engine.roundsToWin && engine.arcadeIndex + 1 < engine.arcadeOpponents.length) {
      engine.nextArcadeStage();
    } else {
      launchFight();
    }
  });
  el('resultSelectBtn').addEventListener('click', function () { openSelect(state.mode); });
  el('resultTitleBtn').addEventListener('click', function () {
    IF.Audio.stopBgm();
    if (state.mode === 'online_host' || state.mode === 'online_guest') IF.Net.disconnect();
    showScreen('title');
  });

  // ==================== KEYBOARD & TOUCH INPUTS ====================
  var keysDown = {};

  var guestInput = { l: false, r: false, u: false, d: false, g: false };
  function sendGuestInput() {
    IF.Net.send({ t: 'in', l: guestInput.l ? 1 : 0, r: guestInput.r ? 1 : 0, u: guestInput.u ? 1 : 0, d: guestInput.d ? 1 : 0, g: guestInput.g ? 1 : 0 });
  }

  function setInputDir(f, key, val) {
    if (state.mode === 'online_guest') {
      var prev = guestInput[key[0]];
      if (key === 'left') { if (val && !guestInput.l) IF.Net.send({ t: 'dash', d: -1 }); guestInput.l = val; }
      else if (key === 'right') { if (val && !guestInput.r) IF.Net.send({ t: 'dash', d: 1 }); guestInput.r = val; }
      else if (key === 'up') guestInput.u = val;
      else if (key === 'down') guestInput.d = val;
      else if (key === 'guard') guestInput.g = val;
      if (prev !== val) sendGuestInput();
      return;
    }
    if (key === 'left') { if (val && !f.input.left) engine.handleDashTap(f.index, -1); f.input.left = val; }
    else if (key === 'right') { if (val && !f.input.right) engine.handleDashTap(f.index, 1); f.input.right = val; }
    else if (key === 'up') f.input.up = val;
    else if (key === 'down') f.input.down = val;
    else if (key === 'guard') f.input.guard = val;
  }

  function fireLocalBtn(btn) {
    if (state.mode === 'online_guest') {
      IF.Net.send({ t: 'btn', b: btn });
    } else {
      engine.triggerButton(0, btn);
    }
  }

  window.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (!onlineModal.classList.contains('hidden')) {
      if (e.code === 'Escape') onlineModal.classList.add('hidden');
      return;
    }
    var code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].indexOf(code) !== -1) {
      e.preventDefault();
    }
    var repeat = !!keysDown[code];
    keysDown[code] = true;
    IF.Audio.unlock();

    if (state.screen === 'title' && !repeat) {
      if (code === 'Enter' || code === 'Space') openSelect('arcade');
      return;
    }

    if (state.screen === 'select' && !repeat) {
      var cur = ((state.mode === 'local' && state.pickTurn === 2) || state.mode === 'online_guest') ? 'p2Idx' : 'p1Idx';
      if (code === 'KeyD' || code === 'ArrowRight') {
        state[cur] = (state[cur] + 1) % 16;
        if (state.mode === 'online_host') IF.Net.send({ t: 'pick', who: 1, idx: state.p1Idx });
        else if (state.mode === 'online_guest') IF.Net.send({ t: 'pick', who: 2, idx: state.p2Idx });
        IF.Audio.uiMove(); refreshSelectUI();
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        state[cur] = (state[cur] + 15) % 16;
        if (state.mode === 'online_host') IF.Net.send({ t: 'pick', who: 1, idx: state.p1Idx });
        else if (state.mode === 'online_guest') IF.Net.send({ t: 'pick', who: 2, idx: state.p2Idx });
        IF.Audio.uiMove(); refreshSelectUI();
      } else if (code === 'KeyS' || code === 'ArrowDown' || code === 'KeyW' || code === 'ArrowUp') {
        state[cur] = (state[cur] + 8) % 16;
        if (state.mode === 'online_host') IF.Net.send({ t: 'pick', who: 1, idx: state.p1Idx });
        else if (state.mode === 'online_guest') IF.Net.send({ t: 'pick', who: 2, idx: state.p2Idx });
        IF.Audio.uiMove(); refreshSelectUI();
      } else if (code === 'Enter' || code === 'Space') {
        if (state.mode === 'local' && state.pickTurn === 1) { state.pickTurn = 2; IF.Audio.uiConfirm(); refreshSelectUI(); }
        else if (state.mode !== 'online_guest') launchFight();
      } else if (code === 'Escape') {
        if (state.mode === 'online_host' || state.mode === 'online_guest') IF.Net.disconnect();
        showScreen('title');
      }
      return;
    }

    if (state.screen === 'fight') {
      if ((code === 'Escape' || code === 'Tab') && !repeat) {
        togglePause('moves');
        return;
      }
      if (engine.paused) return;

      // P1 movement (WASD + Arrows in 1P and Online modes)
      if (code === 'KeyA' || (state.mode !== 'local' && code === 'ArrowLeft')) setInputDir(engine.f1, 'left', true);
      if (code === 'KeyD' || (state.mode !== 'local' && code === 'ArrowRight')) setInputDir(engine.f1, 'right', true);
      if (code === 'KeyW' || (state.mode !== 'local' && code === 'ArrowUp')) setInputDir(engine.f1, 'up', true);
      if (code === 'KeyS' || (state.mode !== 'local' && code === 'ArrowDown')) setInputDir(engine.f1, 'down', true);
      if (code === 'ShiftLeft' || code === 'ShiftRight') setInputDir(engine.f1, 'guard', true);

      if (!repeat) {
        if (code === 'KeyJ') {
          if (keysDown['KeyK']) fireLocalBtn('throw');
          else fireLocalBtn('lp');
        } else if (code === 'KeyK') {
          if (keysDown['KeyJ']) fireLocalBtn('throw');
          else fireLocalBtn('rp');
        } else if (code === 'KeyU') fireLocalBtn('lk');
        else if (code === 'KeyI') fireLocalBtn('rk');
        else if (code === 'KeyL') fireLocalBtn('throw');
        else if (code === 'Space' || code === 'KeyO') fireLocalBtn('rage');
      }

      // P2 controls (2P Local)
      if (state.mode === 'local') {
        if (code === 'ArrowLeft') setInputDir(engine.f2, 'left', true);
        if (code === 'ArrowRight') setInputDir(engine.f2, 'right', true);
        if (code === 'ArrowUp') setInputDir(engine.f2, 'up', true);
        if (code === 'ArrowDown') setInputDir(engine.f2, 'down', true);
        if (!repeat) {
          if (code === 'Numpad1' || code === 'KeyV') engine.triggerButton(1, 'lp');
          else if (code === 'Numpad2' || code === 'KeyB') engine.triggerButton(1, 'rp');
          else if (code === 'Numpad4' || code === 'KeyN') engine.triggerButton(1, 'lk');
          else if (code === 'Numpad5' || code === 'KeyM') engine.triggerButton(1, 'rk');
          else if (code === 'Numpad3' || code === 'Comma') engine.triggerButton(1, 'throw');
          else if (code === 'Numpad0' || code === 'Period') engine.triggerButton(1, 'rage');
        }
      }
    }
  });

  window.addEventListener('keyup', function (e) {
    var code = e.code;
    keysDown[code] = false;
    if (code === 'KeyA' || (state.mode !== 'local' && code === 'ArrowLeft')) setInputDir(engine.f1, 'left', false);
    if (code === 'KeyD' || (state.mode !== 'local' && code === 'ArrowRight')) setInputDir(engine.f1, 'right', false);
    if (code === 'KeyW' || (state.mode !== 'local' && code === 'ArrowUp')) setInputDir(engine.f1, 'up', false);
    if (code === 'KeyS' || (state.mode !== 'local' && code === 'ArrowDown')) setInputDir(engine.f1, 'down', false);
    if (code === 'ShiftLeft' || code === 'ShiftRight') setInputDir(engine.f1, 'guard', false);

    if (state.mode === 'local') {
      if (code === 'ArrowLeft') setInputDir(engine.f2, 'left', false);
      if (code === 'ArrowRight') setInputDir(engine.f2, 'right', false);
      if (code === 'ArrowUp') setInputDir(engine.f2, 'up', false);
      if (code === 'ArrowDown') setInputDir(engine.f2, 'down', false);
    }
  });

  // ==================== TOUCH CONTROLS TOGGLE ====================
  var touchMode = 'auto';
  try {
    var savedTouch = localStorage.getItem('ironfist_touch');
    if (savedTouch === 'on' || savedTouch === 'off' || savedTouch === 'auto') touchMode = savedTouch;
  } catch (e) {}

  function applyTouchMode() {
    document.body.classList.toggle('touch-on', touchMode === 'on');
    document.body.classList.toggle('touch-off', touchMode === 'off');
    var label = 'TOUCH: ' + touchMode.toUpperCase();
    var tb = el('titleTouchBtn');
    var ob = el('optTouchBtn');
    if (tb) { tb.textContent = label; tb.classList.toggle('active', touchMode === 'on'); }
    if (ob) { ob.textContent = touchMode.toUpperCase(); ob.classList.toggle('active', touchMode === 'on'); }
  }

  function cycleTouchMode() {
    var order = ['auto', 'on', 'off'];
    touchMode = order[(order.indexOf(touchMode) + 1) % order.length];
    try { localStorage.setItem('ironfist_touch', touchMode); } catch (e) {}
    applyTouchMode();
    IF.Audio.uiMove();
  }

  if (el('titleTouchBtn')) el('titleTouchBtn').addEventListener('click', cycleTouchMode);
  if (el('optTouchBtn')) el('optTouchBtn').addEventListener('click', cycleTouchMode);

  // ==================== FULLSCREEN (+ LANDSCAPE LOCK ON MOBILE) ====================
  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncFullscreenButtons() {
    var fs = isFullscreen();
    if (el('titleFullBtn')) el('titleFullBtn').textContent = fs ? '✕ EXIT FULL' : '⛶ FULLSCREEN';
    if (el('selectFullBtn')) el('selectFullBtn').textContent = fs ? '✕ EXIT' : '⛶ FULL';
    if (el('hudFullBtn')) el('hudFullBtn').textContent = fs ? '✕' : '⛶';
    if (el('mobileFullFab')) el('mobileFullFab').textContent = fs ? '✕' : '⛶';
    if (el('optFullBtn')) {
      el('optFullBtn').textContent = fs ? 'EXIT' : 'ENTER';
      el('optFullBtn').classList.toggle('active', fs);
    }
  }

  function toggleFullscreen() {
    IF.Audio.unlock();
    var docEl = document.documentElement;
    if (!isFullscreen()) {
      var req = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.msRequestFullscreen;
      if (req) {
        var p = req.call(docEl);
        if (p && p.then) {
          p.then(function () {
            if (screen.orientation && screen.orientation.lock) {
              screen.orientation.lock('landscape').catch(function () {});
            }
            setTimeout(function () { resizeEmbers(); engine.resize(); syncFullscreenButtons(); }, 150);
          }).catch(function () {});
        }
      }
    } else {
      var ex = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (ex) {
        var pe = ex.call(document);
        if (pe && pe.then) {
          pe.then(function () {
            setTimeout(function () { resizeEmbers(); engine.resize(); syncFullscreenButtons(); }, 120);
          }).catch(function () {});
        }
      }
    }
    setTimeout(syncFullscreenButtons, 180);
  }

  ['titleFullBtn', 'selectFullBtn', 'hudFullBtn', 'mobileFullFab', 'optFullBtn'].forEach(function (id) {
    if (el(id)) el(id).addEventListener('click', toggleFullscreen);
  });
  document.addEventListener('fullscreenchange', function () {
    syncFullscreenButtons();
    resizeEmbers();
    engine.resize();
  });
  document.addEventListener('webkitfullscreenchange', function () {
    syncFullscreenButtons();
    resizeEmbers();
    engine.resize();
  });

  // ==================== MOBILE MULTI-TOUCH CONTROLS ====================
  // Tracks active pointers so players can slide thumb for diagonal crouch-guard
  // AND hold guard + press attack simultaneously with two thumbs!
  var touchActiveDirs = {};
  var dpadEl = el('touchDpad');

  function updateDpadFromPointers(ev) {
    var rect = dpadEl.getBoundingClientRect();
    var dx = ev.clientX - (rect.left + rect.width * 0.5);
    var dy = ev.clientY - (rect.top + rect.height * 0.55);
    return {
      left: dx < -18,
      right: dx > 18,
      up: dy < -26,
      down: dy > 16
    };
  }

  function applyCombinedTouchDirs() {
    var l = false, r = false, u = false, d = false;
    Object.keys(touchActiveDirs).forEach(function (pid) {
      var p = touchActiveDirs[pid];
      if (p.left) l = true;
      if (p.right) r = true;
      if (p.up) u = true;
      if (p.down) d = true;
    });
    setInputDir(engine.f1, 'left', l);
    setInputDir(engine.f1, 'right', r);
    setInputDir(engine.f1, 'up', u);
    setInputDir(engine.f1, 'down', d);
    dpadEl.querySelector('[data-touch="left"]').classList.toggle('pressed', l);
    dpadEl.querySelector('[data-touch="right"]').classList.toggle('pressed', r);
    dpadEl.querySelector('[data-touch="up"]').classList.toggle('pressed', u);
    dpadEl.querySelector('[data-touch="down"]').classList.toggle('pressed', d);
  }

  if (dpadEl) {
    dpadEl.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      IF.Audio.unlock();
      if (dpadEl.setPointerCapture) try { dpadEl.setPointerCapture(e.pointerId); } catch (err) {}
      touchActiveDirs[e.pointerId] = updateDpadFromPointers(e);
      applyCombinedTouchDirs();
    });
    dpadEl.addEventListener('pointermove', function (e) {
      if (!touchActiveDirs[e.pointerId]) return;
      e.preventDefault();
      touchActiveDirs[e.pointerId] = updateDpadFromPointers(e);
      applyCombinedTouchDirs();
    });
    var endDpad = function (e) {
      if (!touchActiveDirs[e.pointerId]) return;
      e.preventDefault();
      delete touchActiveDirs[e.pointerId];
      applyCombinedTouchDirs();
    };
    dpadEl.addEventListener('pointerup', endDpad);
    dpadEl.addEventListener('pointercancel', endDpad);
  }

  document.querySelectorAll('#touchControls .touch-attacks button').forEach(function (b) {
    var t = b.getAttribute('data-touch');
    var down = function (e) {
      e.preventDefault();
      IF.Audio.unlock();
      b.classList.add('pressed');
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (err) {}
      if (t === 'guard') setInputDir(engine.f1, 'guard', true);
      else fireLocalBtn(t);
    };
    var up = function (e) {
      e.preventDefault();
      b.classList.remove('pressed');
      if (t === 'guard') setInputDir(engine.f1, 'guard', false);
    };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', up);
  });

  // ==================== GAMEPAD / BLUETOOTH CONTROLLER SUPPORT ====================
  if (IF.Gamepad) {
    IF.Gamepad.start({
      onStatus: function (count, names) {
        var b = el('padStatusBanner');
        var hb = el('hudPadBadge');
        var os = el('optPadStatus');
        if (count > 0) {
          var shortName = (names[0] || 'Controller').split('(')[0].trim().slice(0, 22);
          if (b) { b.textContent = '🎮 ' + count + ' CONTROLLER' + (count > 1 ? 'S' : '') + ' READY (' + shortName + ')'; b.classList.remove('hidden'); }
          if (hb) { hb.textContent = '🎮 PAD' + (count > 1 ? ' ×' + count : ''); hb.classList.remove('hidden'); }
          if (os) os.textContent = count + ' connected (' + shortName + ')';
        } else {
          if (b) b.classList.add('hidden');
          if (hb) hb.classList.add('hidden');
          if (os) os.textContent = 'None detected — press any button';
        }
        if (state.screen === 'select') refreshSelectUI();
      },
      onDir: function (slot, dir, val) {
        if (state.screen !== 'fight' || engine.paused) return;
        if (slot === 0) setInputDir(engine.f1, dir, val);
        else if (slot === 1 && state.mode === 'local') setInputDir(engine.f2, dir, val);
      },
      onAction: function (slot, act) {
        if (state.screen !== 'fight' || engine.paused) return;
        IF.Audio.unlock();
        if (slot === 0) fireLocalBtn(act);
        else if (slot === 1 && state.mode === 'local') engine.triggerButton(1, act);
      },
      onNav: function (slot, nav) {
        IF.Audio.unlock();
        var isLocal = state.mode === 'local';
        if (slot !== 0 && !isLocal) return;

        // Result modal rematch / back with either controller
        if (!resultModal.classList.contains('hidden')) {
          if (nav === 'confirm' || nav === 'start') {
            if (state.mode !== 'online_guest') el('resultNextBtn').click();
          } else if (nav === 'back') {
            openSelect(state.mode);
          }
          return;
        }

        // Pause modal navigation
        if (state.screen === 'fight' && engine.paused && !pauseModal.classList.contains('hidden')) {
          if (nav === 'start' || nav === 'back' || nav === 'select') togglePause('moves');
          return;
        }

        if (state.screen === 'title' && onlineModal.classList.contains('hidden')) {
          if (slot === 0 && (nav === 'start' || nav === 'confirm')) {
            openSelect(IF.Gamepad.getCount() >= 2 ? 'local' : 'arcade');
          }
        } else if (state.screen === 'select') {
          var targetKey = isLocal
            ? (slot === 1 ? 'p2Idx' : 'p1Idx')
            : (state.mode === 'online_guest' ? 'p2Idx' : 'p1Idx');

          if (nav === 'right') {
            state[targetKey] = (state[targetKey] + 1) % 16;
            if (isLocal) { if (slot === 0) state.p1Ready = false; else state.p2Ready = false; }
            IF.Audio.uiMove(); refreshSelectUI();
          } else if (nav === 'left') {
            state[targetKey] = (state[targetKey] + 15) % 16;
            if (isLocal) { if (slot === 0) state.p1Ready = false; else state.p2Ready = false; }
            IF.Audio.uiMove(); refreshSelectUI();
          } else if (nav === 'down' || nav === 'up') {
            state[targetKey] = (state[targetKey] + 8) % 16;
            if (isLocal) { if (slot === 0) state.p1Ready = false; else state.p2Ready = false; }
            IF.Audio.uiMove(); refreshSelectUI();
          } else if (nav === 'confirm') {
            if (isLocal) {
              if (slot === 0) state.p1Ready = true;
              else state.p2Ready = true;
              IF.Audio.uiConfirm();
              refreshSelectUI();
              if (IF.Gamepad.getCount() >= 2) {
                if (state.p1Ready && state.p2Ready) launchFight();
              } else {
                if (state.pickTurn === 1) { state.pickTurn = 2; refreshSelectUI(); }
                else launchFight();
              }
            } else if (state.mode === 'online_host') {
              IF.Net.send({ t: 'pick', who: 1, idx: state.p1Idx });
              launchFight();
            } else if (state.mode === 'online_guest') {
              IF.Net.send({ t: 'pick', who: 2, idx: state.p2Idx });
            } else {
              launchFight();
            }
          } else if (nav === 'start') {
            if (state.mode !== 'online_guest') launchFight();
          } else if (nav === 'back') {
            if (isLocal && (state.p1Ready || state.p2Ready)) {
              if (slot === 0) state.p1Ready = false;
              else state.p2Ready = false;
              IF.Audio.uiBack(); refreshSelectUI();
            } else {
              if (state.mode === 'online_host' || state.mode === 'online_guest') IF.Net.disconnect();
              showScreen('title');
            }
          }
        } else if (state.screen === 'fight') {
          if (nav === 'start' || nav === 'select') togglePause('moves');
        }
      }
    });
  }

  // Boot!
  buildRoster();
  buildMoveList();
  syncAudioButtons();
  applyTouchMode();
  syncFullscreenButtons();
  engine.startLoop();
  requestAnimationFrame(uiTick);

  // Auto-open Online Join modal if URL has ?room=IF-XXXXX
  try {
    var params = new URLSearchParams(window.location.search);
    var urlRoom = params.get('room');
    if (urlRoom) {
      el('joinCodeInput').value = urlRoom.toUpperCase();
      onlineModal.classList.remove('hidden');
    }
  } catch (e) {}
})(window.IronFist);
