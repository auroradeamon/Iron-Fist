/* ============================================================
   IRON FIST — Universal Gamepad / Bluetooth Controller Support
   Supports Xbox, PlayStation, Switch Pro, Backbone/Kishi mobile
   controllers & generic USB/Bluetooth HID pads (P1 & P2).
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  var DEADZONE = 0.36;
  var prevState = [
    { buttons: {}, left: false, right: false, up: false, down: false, guard: false },
    { buttons: {}, left: false, right: false, up: false, down: false, guard: false }
  ];
  var slotIndices = [null, null]; // Maps stable gamepad.index -> player slot 0 (P1) or 1 (P2)
  var connectedCount = 0;
  var statusCb = null;
  var actionCb = null;
  var dirCb = null;
  var navCb = null;
  var running = false;

  function btnPressed(gp, idx) {
    if (!gp.buttons || !gp.buttons[idx]) return false;
    var b = gp.buttons[idx];
    return !!(b.pressed || b.value > 0.45);
  }

  function pollPad(gp, slot) {
    var prev = prevState[slot];
    var axX = gp.axes && gp.axes.length > 0 ? gp.axes[0] : 0;
    var axY = gp.axes && gp.axes.length > 1 ? gp.axes[1] : 0;

    var left = btnPressed(gp, 14) || axX < -DEADZONE;
    var right = btnPressed(gp, 15) || axX > DEADZONE;
    var up = btnPressed(gp, 12) || axY < -0.52;
    var down = btnPressed(gp, 13) || axY > DEADZONE;
    var guard = btnPressed(gp, 4); // L1 / LB

    if (dirCb) {
      if (left !== prev.left) dirCb(slot, 'left', left);
      if (right !== prev.right) dirCb(slot, 'right', right);
      if (up !== prev.up) dirCb(slot, 'up', up);
      if (down !== prev.down) dirCb(slot, 'down', down);
      if (guard !== prev.guard) dirCb(slot, 'guard', guard);
    }

    // Navigation edge triggers (Title / Select / Pause)
    if (navCb) {
      if (left && !prev.left) navCb(slot, 'left');
      if (right && !prev.right) navCb(slot, 'right');
      if (up && !prev.up) navCb(slot, 'up');
      if (down && !prev.down) navCb(slot, 'down');
    }

    // Tekken-style 4-button mapping:
    // X/Square(2)=LP, Y/Triangle(3)=RP, A/Cross(0)=LK, B/Circle(1)=RK
    // R1/RB(5)=Throw, L2/R2(6,7)=Rage Art, Start(9)=Pause/Confirm, Back(8)=Moves/Back
    var map = [
      { idx: 2, act: 'lp', nav: null },
      { idx: 3, act: 'rp', nav: null },
      { idx: 0, act: 'lk', nav: 'confirm' },
      { idx: 1, act: 'rk', nav: 'back' },
      { idx: 5, act: 'throw', nav: null },
      { idx: 6, act: 'rage', nav: null },
      { idx: 7, act: 'rage', nav: null },
      { idx: 9, act: null, nav: 'start' },
      { idx: 8, act: null, nav: 'select' }
    ];

    for (var i = 0; i < map.length; i++) {
      var m = map[i];
      var isDown = btnPressed(gp, m.idx);
      var wasDown = !!prev.buttons[m.idx];
      if (isDown && !wasDown) {
        if (actionCb && m.act) actionCb(slot, m.act);
        if (navCb && m.nav) navCb(slot, m.nav);
      }
      prev.buttons[m.idx] = isDown;
    }

    prev.left = left;
    prev.right = right;
    prev.up = up;
    prev.down = down;
    prev.guard = guard;
  }

  function resetSlot(slot) {
    var p = prevState[slot];
    if (dirCb && (p.left || p.right || p.up || p.down || p.guard)) {
      dirCb(slot, 'left', false);
      dirCb(slot, 'right', false);
      dirCb(slot, 'up', false);
      dirCb(slot, 'down', false);
      dirCb(slot, 'guard', false);
    }
    prevState[slot] = { buttons: {}, left: false, right: false, up: false, down: false, guard: false };
    slotIndices[slot] = null;
  }

  function syncSlots(pads) {
    var byIndex = {};
    var ids = [];
    for (var i = 0; i < pads.length; i++) {
      var gp = pads[i];
      if (gp && gp.connected) {
        byIndex[gp.index] = gp;
        ids.push(gp.index);
      }
    }
    // Release disconnected controllers without swapping the remaining player's slot
    for (var s = 0; s < 2; s++) {
      if (slotIndices[s] !== null && !byIndex[slotIndices[s]]) {
        resetSlot(s);
      }
    }
    // Assign newly connected controllers to first free slot (0 = P1, 1 = P2)
    for (var j = 0; j < ids.length; j++) {
      var gid = ids[j];
      if (slotIndices[0] === gid || slotIndices[1] === gid) continue;
      if (slotIndices[0] === null) slotIndices[0] = gid;
      else if (slotIndices[1] === null) slotIndices[1] = gid;
    }
    return [
      slotIndices[0] !== null ? byIndex[slotIndices[0]] : null,
      slotIndices[1] !== null ? byIndex[slotIndices[1]] : null
    ];
  }

  function loop() {
    if (!running) return;
    var rawPads = navigator.getGamepads ? navigator.getGamepads() : [];
    var assigned = syncSlots(rawPads);
    var active = assigned.filter(Boolean);
    if (active.length !== connectedCount) {
      connectedCount = active.length;
      if (statusCb) statusCb(connectedCount, active.map(function (p) { return p.id; }));
    }
    if (assigned[0]) pollPad(assigned[0], 0);
    if (assigned[1]) pollPad(assigned[1], 1);
    requestAnimationFrame(loop);
  }

  IF.Gamepad = {
    start: function (cbs) {
      cbs = cbs || {};
      statusCb = cbs.onStatus || null;
      actionCb = cbs.onAction || null;
      dirCb = cbs.onDir || null;
      navCb = cbs.onNav || null;
      if (!running) {
        running = true;
        window.addEventListener('gamepadconnected', function (e) {
          if (statusCb) {
            var pads = navigator.getGamepads ? Array.prototype.filter.call(navigator.getGamepads(), function (p) { return p && p.connected; }) : [e.gamepad];
            connectedCount = pads.length;
            statusCb(connectedCount, pads.map(function (p) { return p.id; }));
          }
        });
        window.addEventListener('gamepaddisconnected', function () {
          if (statusCb) {
            var pads = navigator.getGamepads ? Array.prototype.filter.call(navigator.getGamepads(), function (p) { return p && p.connected; }) : [];
            connectedCount = pads.length;
            statusCb(connectedCount, pads.map(function (p) { return p.id; }));
          }
        });
        requestAnimationFrame(loop);
      }
    },
    getCount: function () { return connectedCount; }
  };
})(window.IronFist);
