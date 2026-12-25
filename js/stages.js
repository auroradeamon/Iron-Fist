/* ============================================================
   IRON FIST — 4 Animated Perspective Fighting Stages
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  var petals = [];
  for (var i = 0; i < 28; i++) {
    petals.push({
      x: Math.random(), y: Math.random(),
      s: 0.4 + Math.random() * 0.8,
      sp: 0.04 + Math.random() * 0.06,
      ph: Math.random() * Math.PI * 2
    });
  }

  function drawPerspectiveFloor(ctx, w, h, groundY, camX, floorColor, lineColor, accent) {
    var fg = ctx.createLinearGradient(0, groundY - 26, 0, h);
    fg.addColorStop(0, '#0f1422');
    fg.addColorStop(0.18, floorColor);
    fg.addColorStop(1, '#060810');
    ctx.fillStyle = fg;
    ctx.fillRect(0, groundY - 26, w, h - groundY + 26);

    // Horizon edge bar
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(0, groundY - 26, w, 3);
    ctx.globalAlpha = 1;

    // Perspective grid lines converging to center horizon
    var vanishX = w * 0.5 - (camX || 0) * 0.12;
    var vanishY = groundY - 120;
    ctx.save();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.4;
    for (var i = -10; i <= 10; i++) {
      var bx = w * 0.5 + i * 160 - (camX || 0) * 0.7;
      var t = (groundY - 26 - vanishY) / (h - vanishY);
      var tx = vanishX + (bx - vanishX) * t;
      ctx.beginPath();
      ctx.moveTo(tx, groundY - 26);
      ctx.lineTo(bx, h);
      ctx.stroke();
    }
    // Horizontal depth bands
    for (var d = 0; d < 5; d++) {
      var y = groundY - 18 + Math.pow(d / 4, 1.5) * (h - groundY + 12);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  IF.drawStage = function (ctx, stage, w, h, groundY, camX, time, stageLeft, stageRight, worldToScreenX) {
    var id = stage.id;
    var px = -(camX || 0) * 0.18;

    if (id === 'dojo') {
      // Midnight Dojo under full moon
      var sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, '#070f28');
      sky.addColorStop(0.55, '#13244b');
      sky.addColorStop(1, '#261b2f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, groundY);

      // Moon
      var mx = w * 0.52 + px * 0.3;
      var my = h * 0.24;
      var mg = ctx.createRadialGradient(mx, my, 20, mx, my, 175);
      mg.addColorStop(0, 'rgba(235, 246, 255, 0.92)');
      mg.addColorStop(0.32, 'rgba(180, 220, 255, 0.35)');
      mg.addColorStop(1, 'transparent');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(mx, my, 175, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eff6ff';
      ctx.beginPath(); ctx.arc(mx, my, 58, 0, Math.PI * 2); ctx.fill();

      // Distant mountains
      ctx.fillStyle = '#0f1b38';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      for (var m = -1; m <= 6; m++) {
        ctx.lineTo(m * 280 + px * 0.5, groundY - 120 - (m % 2) * 70);
        ctx.lineTo(m * 280 + 140 + px * 0.5, groundY - 70);
      }
      ctx.lineTo(w, groundY);
      ctx.fill();

      // Torii Gate silhouette
      var gx = w * 0.5 + px;
      ctx.fillStyle = '#3d141e';
      ctx.fillRect(gx - 150, groundY - 255, 22, 235);
      ctx.fillRect(gx + 128, groundY - 255, 22, 235);
      ctx.fillStyle = '#6c1b29';
      ctx.fillRect(gx - 195, groundY - 266, 390, 22);
      ctx.fillRect(gx - 168, groundY - 224, 336, 14);

      // Glowing Paper Lanterns
      [-320, -190, 190, 320].forEach(function (off, idx) {
        var lx = w * 0.5 + off + px * 1.1;
        var ly = groundY - 135 + Math.sin(time * 2 + idx) * 3;
        var lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 58);
        lg.addColorStop(0, 'rgba(255, 165, 85, 0.72)');
        lg.addColorStop(1, 'transparent');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(lx, ly, 58, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff9c47';
        ctx.beginPath(); ctx.ellipse(lx, ly, 11, 15, 0, 0, Math.PI * 2); ctx.fill();
      });

      drawPerspectiveFloor(ctx, w, h, groundY, camX, '#2c1e1e', 'rgba(255,190,150,0.1)', '#c44536');

      // Drifting sakura petals
      ctx.fillStyle = '#ffc7d9';
      petals.forEach(function (p) {
        var pxp = ((p.x + time * p.sp * 0.6) % 1.1 - 0.05) * w;
        var pyp = ((p.y + time * p.sp) % 1) * groundY;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(pxp + Math.sin(time * 2 + p.ph) * 14, pyp, 4 * p.s, 2.2 * p.s, time + p.ph, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    } else if (id === 'rooftop') {
      // Cyberpunk Neon Rooftop
      var rsky = ctx.createLinearGradient(0, 0, 0, groundY);
      rsky.addColorStop(0, '#070417');
      rsky.addColorStop(0.55, '#190f3d');
      rsky.addColorStop(1, '#361547');
      ctx.fillStyle = rsky;
      ctx.fillRect(0, 0, w, groundY);

      // Subtle night stars & glowing twilight moon
      ctx.fillStyle = 'rgba(220,240,255,0.55)';
      for (var st = 0; st < 32; st++) {
        var stx = ((st * 197 + 40) % 1000) / 1000 * w;
        var sty = ((st * 113 + 22) % 450) / 1000 * groundY;
        ctx.fillRect(stx, sty, st % 3 === 0 ? 2 : 1.3, st % 3 === 0 ? 2 : 1.3);
      }
      var rmx = w * 0.78 + px * 0.2;
      var rmy = h * 0.24;
      var rmg = ctx.createRadialGradient(rmx, rmy, 12, rmx, rmy, 130);
      rmg.addColorStop(0, 'rgba(130, 235, 255, 0.55)');
      rmg.addColorStop(0.4, 'rgba(255, 65, 165, 0.16)');
      rmg.addColorStop(1, 'transparent');
      ctx.fillStyle = rmg;
      ctx.beginPath(); ctx.arc(rmx, rmy, 130, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9f8ff';
      ctx.beginPath(); ctx.arc(rmx, rmy, 28, 0, Math.PI * 2); ctx.fill();

      // Skyline skyscrapers
      for (var b = 0; b < 18; b++) {
        var bw = 65 + (b % 3) * 32;
        var bh = 150 + ((b * 73) % 245);
        var bx = b * 110 - 180 + px * 0.8;
        ctx.fillStyle = b % 2 === 0 ? '#0d1024' : '#14132e';
        ctx.fillRect(bx, groundY - bh, bw, bh);
        // Neon strip
        ctx.fillStyle = b % 3 === 0 ? '#1de9f2' : (b % 3 === 1 ? '#ff3cac' : '#a855f7');
        ctx.globalAlpha = 0.52 + Math.sin(time * 2.5 + b) * 0.16;
        ctx.fillRect(bx + 4, groundY - bh + 12, bw - 8, 4);
        // Windows
        ctx.fillStyle = 'rgba(255,220,160,0.22)';
        for (var wy = groundY - bh + 32; wy < groundY - 40; wy += 24) {
          for (var wx = bx + 10; wx < bx + bw - 14; wx += 18) {
            if ((wx + wy + b) % 5 !== 0) ctx.fillRect(wx, wy, 7, 9);
          }
        }
        ctx.globalAlpha = 1;
      }

      // Sweeping Searchlights
      [-1, 1].forEach(function (dir, idx) {
        ctx.save();
        var ang = Math.sin(time * 0.7 + idx * 1.8) * 0.35;
        ctx.translate(w * (0.5 + dir * 0.35), groundY - 26);
        ctx.rotate(ang);
        var sl = ctx.createLinearGradient(0, 0, 0, -480);
        sl.addColorStop(0, idx === 0 ? 'rgba(40,230,255,0.24)' : 'rgba(255,65,160,0.22)');
        sl.addColorStop(1, 'transparent');
        ctx.fillStyle = sl;
        ctx.beginPath();
        ctx.moveTo(-18, 0); ctx.lineTo(-95, -480); ctx.lineTo(95, -480); ctx.lineTo(18, 0);
        ctx.fill();
        ctx.restore();
      });

      drawPerspectiveFloor(ctx, w, h, groundY, camX, '#171d32', 'rgba(72,235,255,0.2)', '#ff3cac');
    } else if (id === 'harbor') {
      // Sunset Harbor Pier
      var hsky = ctx.createLinearGradient(0, 0, 0, groundY);
      hsky.addColorStop(0, '#1e2752');
      hsky.addColorStop(0.35, '#8c3b4a');
      hsky.addColorStop(0.7, '#e8783e');
      hsky.addColorStop(1, '#ffd06b');
      ctx.fillStyle = hsky;
      ctx.fillRect(0, 0, w, groundY);

      // Setting Sun
      var sx = w * 0.5 + px * 0.2;
      var sy = groundY - 62;
      var sg = ctx.createRadialGradient(sx, sy, 20, sx, sy, 210);
      sg.addColorStop(0, '#fff7cc');
      sg.addColorStop(0.32, 'rgba(255,190,90,0.65)');
      sg.addColorStop(1, 'transparent');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, 210, 0, Math.PI * 2); ctx.fill();

      // Harbor Water shimmer band
      ctx.fillStyle = '#252647';
      ctx.fillRect(0, groundY - 78, w, 56);
      ctx.fillStyle = 'rgba(255, 200, 100, 0.45)';
      for (var rw = 0; rw < 14; rw++) {
        var rww = 90 + Math.sin(time * 3 + rw) * 28;
        ctx.fillRect(sx - rww * 0.5, groundY - 74 + rw * 4, rww, 2);
      }

      // Cranes silhouettes
      ctx.fillStyle = '#2b1b2b';
      [-280, 320].forEach(function (off) {
        var cx = w * 0.5 + off + px * 0.6;
        ctx.fillRect(cx - 10, groundY - 220, 20, 195);
        ctx.fillRect(cx - 90, groundY - 210, 190, 12);
        ctx.fillRect(cx + 60, groundY - 210, 4, 80);
      });

      drawPerspectiveFloor(ctx, w, h, groundY, camX, '#2c222a', 'rgba(255,190,115,0.16)', '#ff9e4d');
    } else {
      // Grand Championship Arena
      var asky = ctx.createLinearGradient(0, 0, 0, groundY);
      asky.addColorStop(0, '#050812');
      asky.addColorStop(0.6, '#0d1936');
      asky.addColorStop(1, '#1a2440');
      ctx.fillStyle = asky;
      ctx.fillRect(0, 0, w, groundY);

      // Overhead Stadium Floodlight beams
      for (var fl = -2; fl <= 2; fl++) {
        var fx = w * 0.5 + fl * 180 + px * 0.4;
        var beam = ctx.createLinearGradient(fx, 0, fx, groundY);
        beam.addColorStop(0, 'rgba(210,235,255,0.34)');
        beam.addColorStop(1, 'transparent');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(fx - 14, 0);
        ctx.lineTo(fx - 110, groundY);
        ctx.lineTo(fx + 110, groundY);
        ctx.lineTo(fx + 14, 0);
        ctx.fill();
      }

      // Roaring crowd silhouettes
      ctx.fillStyle = '#090d1a';
      for (var c = 0; c < 42; c++) {
        var ccx = c * (w / 40) + Math.sin(c * 2.1) * 8;
        var bob = Math.abs(Math.sin(time * 5 + c * 1.3)) * 5;
        ctx.beginPath();
        ctx.arc(ccx, groundY - 58 - bob, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(ccx - 10, groundY - 50 - bob, 20, 30);
      }

      // Ring ropes / Banner
      ctx.fillStyle = '#c92336';
      ctx.fillRect(0, groundY - 40, w, 14);
      ctx.fillStyle = '#ffd24c';
      ctx.globalAlpha = 0.7;
      ctx.fillRect(0, groundY - 35, w, 2);
      ctx.globalAlpha = 1;

      drawPerspectiveFloor(ctx, w, h, groundY, camX, '#1b2238', 'rgba(255,215,90,0.16)', '#ffd24c');
    }

    // Subtle Arena Corner Wall Markers (visual cues for Wall Splat!)
    if (worldToScreenX) {
      var lx = worldToScreenX(stageLeft);
      var rx = worldToScreenX(stageRight);
      ctx.save();
      ctx.strokeStyle = stage.accent;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(lx, groundY - 220); ctx.lineTo(lx, groundY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx, groundY - 220); ctx.lineTo(rx, groundY); ctx.stroke();
      ctx.restore();
    }
  };
})(window.IronFist);
