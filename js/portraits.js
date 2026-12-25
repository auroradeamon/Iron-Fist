/* ============================================================
   IRON FIST — High-Detail Procedural Character Portraits
   Renders slanted Tekken-style fighter bust portraits for the
   2×8 roster grid and in-game HUD.
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  IF.drawPortrait = function (canvas, fighter) {
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    var L = fighter.look;

    ctx.clearRect(0, 0, w, h);

    // Background diagonal studio gradient
    var bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, L.portraitBg[0]);
    bg.addColorStop(0.58, L.portraitBg[1]);
    bg.addColorStop(1, '#050812');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Diagonal teal rim glow stripe
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(w * 0.52, 0);
    ctx.lineTo(w * 0.86, 0);
    ctx.lineTo(w * 0.42, h);
    ctx.lineTo(w * 0.14, h);
    ctx.closePath();
    ctx.fill();

    // Accent halo behind head
    var halo = ctx.createRadialGradient(w * 0.5, h * 0.36, 4, w * 0.5, h * 0.36, w * 0.55);
    halo.addColorStop(0, L.fxColor + '55');
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    var cx = w * 0.5;
    var sw = w * (0.44 + (L.build - 1) * 0.25);

    // Back hair (for long/ponytail styles)
    if (L.hairStyle === 'long' || L.hairStyle === 'ponytail') {
      ctx.fillStyle = L.hair;
      ctx.beginPath();
      if (L.hairStyle === 'long') {
        ctx.ellipse(cx, h * 0.45, w * 0.33, h * 0.34, 0, 0, Math.PI * 2);
      } else {
        ctx.ellipse(cx + w * 0.22, h * 0.36, w * 0.12, h * 0.25, 0.28, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Shoulders / Outfit
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - sw, h + 6);
    ctx.quadraticCurveTo(cx - sw * 0.94, h * 0.72, cx - w * 0.2, h * 0.68);
    ctx.lineTo(cx + w * 0.2, h * 0.68);
    ctx.quadraticCurveTo(cx + sw * 0.94, h * 0.72, cx + sw, h + 6);
    ctx.closePath();

    var topGrad = ctx.createLinearGradient(cx - sw, h * 0.68, cx + sw, h);
    topGrad.addColorStop(0, L.topColor);
    topGrad.addColorStop(1, '#141926');
    ctx.fillStyle = topGrad;
    ctx.fill();

    // Collar / Lapel details
    ctx.fillStyle = L.skinShade;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.14, h * 0.67);
    ctx.lineTo(cx + w * 0.14, h * 0.67);
    ctx.lineTo(cx, h * 0.87);
    ctx.closePath();
    ctx.fill();

    // Accent trim V-shape
    ctx.strokeStyle = L.topAccent;
    ctx.lineWidth = Math.max(4, w * 0.055);
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.16, h * 0.66);
    ctx.lineTo(cx, h * 0.9);
    ctx.lineTo(cx + w * 0.16, h * 0.66);
    ctx.stroke();

    // Scarf / Hoodie rim
    if (L.scarf) {
      ctx.fillStyle = L.scarf;
      roundRect(ctx, cx - w * 0.24, h * 0.68, w * 0.48, h * 0.12, 8);
      ctx.fill();
    }
    if (L.topStyle === 'hoodie') {
      ctx.strokeStyle = L.topColor;
      ctx.lineWidth = w * 0.09;
      ctx.beginPath();
      ctx.arc(cx, h * 0.42, w * 0.34, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
    }
    ctx.restore();

    // Neck
    var neckGrad = ctx.createLinearGradient(cx - w * 0.12, h * 0.56, cx + w * 0.12, h * 0.68);
    neckGrad.addColorStop(0, L.skin);
    neckGrad.addColorStop(1, L.skinShade);
    ctx.fillStyle = neckGrad;
    ctx.fillRect(cx - w * 0.13, h * 0.55, w * 0.26, h * 0.18);

    // Jaw shadow under chin
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.6, w * 0.14, h * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head shape (varied slightly by build)
    var hw = w * (0.24 + (L.build - 1) * 0.06);
    var hh = h * 0.25;
    var hy = h * 0.41;

    // Ears
    ctx.fillStyle = L.skinShade;
    ctx.beginPath();
    ctx.ellipse(cx - hw * 0.98, hy + hh * 0.06, hw * 0.22, hh * 0.24, -0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + hw * 0.98, hy + hh * 0.06, hw * 0.22, hh * 0.24, 0.1, 0, Math.PI * 2);
    ctx.fill();

    var faceGrad = ctx.createRadialGradient(cx - hw * 0.28, hy - hh * 0.28, hw * 0.1, cx, hy, hh * 1.25);
    faceGrad.addColorStop(0, L.skin);
    faceGrad.addColorStop(0.75, L.skin);
    faceGrad.addColorStop(1, L.skinShade);
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(cx - hw, hy - hh * 0.2);
    ctx.quadraticCurveTo(cx - hw, hy - hh * 1.02, cx, hy - hh * 1.02);
    ctx.quadraticCurveTo(cx + hw, hy - hh * 1.02, cx + hw, hy - hh * 0.2);
    ctx.quadraticCurveTo(cx + hw * 0.96, hy + hh * 0.72, cx, hy + hh * 0.96);
    ctx.quadraticCurveTo(cx - hw * 0.96, hy + hh * 0.72, cx - hw, hy - hh * 0.2);
    ctx.closePath();
    ctx.fill();

    // Rim light on right edge of face
    ctx.strokeStyle = L.fxColor + '90';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + hw * 0.88, hy - hh * 0.3);
    ctx.quadraticCurveTo(cx + hw * 0.88, hy + hh * 0.6, cx + hw * 0.1, hy + hh * 0.9);
    ctx.stroke();

    // Beard / Stubble
    if (L.beard === 'full') {
      ctx.fillStyle = L.hair;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.92, hy + hh * 0.15);
      ctx.quadraticCurveTo(cx - hw * 0.85, hy + hh * 0.94, cx, hy + hh * 1.02);
      ctx.quadraticCurveTo(cx + hw * 0.85, hy + hh * 0.94, cx + hw * 0.92, hy + hh * 0.15);
      ctx.quadraticCurveTo(cx, hy + hh * 0.56, cx - hw * 0.92, hy + hh * 0.15);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (L.beard === 'stubble') {
      ctx.fillStyle = 'rgba(20,18,22,0.28)';
      ctx.beginPath();
      ctx.ellipse(cx, hy + hh * 0.66, hw * 0.72, hh * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Intense fighting eyebrows
    var browY = hy - hh * 0.16;
    ctx.strokeStyle = L.hair;
    ctx.lineWidth = Math.max(2.5, w * 0.026);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.66, browY - hh * 0.06);
    ctx.lineTo(cx - hw * 0.16, browY + hh * 0.05);
    ctx.moveTo(cx + hw * 0.66, browY - hh * 0.06);
    ctx.lineTo(cx + hw * 0.16, browY + hh * 0.05);
    ctx.stroke();

    // Eyes
    var eyeY = hy - hh * 0.01;
    var eyeOff = hw * 0.4;
    if (L.glasses) {
      ctx.fillStyle = '#111622';
      ctx.strokeStyle = '#d4dbe8';
      ctx.lineWidth = 2;
      roundRect(ctx, cx - hw * 0.76, eyeY - hh * 0.16, hw * 0.64, hh * 0.3, 4);
      ctx.fill(); ctx.stroke();
      roundRect(ctx, cx + hw * 0.12, eyeY - hh * 0.16, hw * 0.64, hh * 0.3, 4);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.12, eyeY - hh * 0.04);
      ctx.lineTo(cx + hw * 0.12, eyeY - hh * 0.04);
      ctx.stroke();
      // Glass reflection
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(cx - hw * 0.66, eyeY - hh * 0.12, hw * 0.14, hh * 0.22);
      ctx.fillRect(cx + hw * 0.22, eyeY - hh * 0.12, hw * 0.14, hh * 0.22);
    } else {
      [-1, 1].forEach(function (dir) {
        var ex = cx + dir * eyeOff;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, hw * 0.2, hh * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = L.eyes;
        ctx.beginPath();
        ctx.arc(ex, eyeY, hh * 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 1.5, eyeY - 1.5, hh * 0.025, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Nose
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = Math.max(1.6, w * 0.015);
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.04, hy + hh * 0.06);
    ctx.lineTo(cx + hw * 0.08, hy + hh * 0.34);
    ctx.lineTo(cx - hw * 0.08, hy + hh * 0.38);
    ctx.stroke();

    // Determined Mouth
    ctx.strokeStyle = '#6c3b34';
    ctx.lineWidth = Math.max(2, w * 0.018);
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.28, hy + hh * 0.6);
    ctx.quadraticCurveTo(cx, hy + hh * 0.56, cx + hw * 0.3, hy + hh * 0.62);
    ctx.stroke();

    // Hair Styles
    ctx.fillStyle = L.hair;
    ctx.beginPath();
    if (L.hairStyle === 'spiky') {
      ctx.moveTo(cx - hw * 1.05, hy - hh * 0.2);
      ctx.lineTo(cx - hw * 1.18, hy - hh * 0.78);
      ctx.lineTo(cx - hw * 0.7, hy - hh * 0.72);
      ctx.lineTo(cx - hw * 0.45, hy - hh * 1.32);
      ctx.lineTo(cx - hw * 0.08, hy - hh * 0.96);
      ctx.lineTo(cx + hw * 0.25, hy - hh * 1.38);
      ctx.lineTo(cx + hw * 0.58, hy - hh * 0.94);
      ctx.lineTo(cx + hw * 1.05, hy - hh * 1.18);
      ctx.lineTo(cx + hw * 1.05, hy - hh * 0.16);
      ctx.quadraticCurveTo(cx + hw * 0.4, hy - hh * 0.62, cx, hy - hh * 0.44);
      ctx.quadraticCurveTo(cx - hw * 0.5, hy - hh * 0.68, cx - hw * 1.05, hy - hh * 0.2);
      ctx.fill();
    } else if (L.hairStyle === 'messy') {
      ctx.moveTo(cx - hw * 1.05, hy - hh * 0.18);
      ctx.quadraticCurveTo(cx - hw * 1.15, hy - hh * 1.18, cx, hy - hh * 1.24);
      ctx.quadraticCurveTo(cx + hw * 1.2, hy - hh * 1.12, cx + hw * 1.06, hy - hh * 0.14);
      ctx.lineTo(cx + hw * 0.65, hy - hh * 0.34);
      ctx.lineTo(cx + hw * 0.22, hy - hh * 0.62);
      ctx.lineTo(cx - hw * 0.08, hy - hh * 0.26);
      ctx.lineTo(cx - hw * 0.55, hy - hh * 0.62);
      ctx.closePath();
      ctx.fill();
    } else if (L.hairStyle === 'swept') {
      ctx.moveTo(cx - hw * 1.02, hy - hh * 0.18);
      ctx.quadraticCurveTo(cx - hw * 1.08, hy - hh * 1.2, cx + hw * 0.1, hy - hh * 1.22);
      ctx.quadraticCurveTo(cx + hw * 1.22, hy - hh * 1.18, cx + hw * 1.05, hy - hh * 0.16);
      ctx.quadraticCurveTo(cx + hw * 0.45, hy - hh * 0.68, cx - hw * 0.2, hy - hh * 0.58);
      ctx.quadraticCurveTo(cx - hw * 0.72, hy - hh * 0.62, cx - hw * 1.02, hy - hh * 0.18);
      ctx.fill();
    } else if (L.hairStyle === 'bob_band') {
      ctx.moveTo(cx - hw * 1.18, hy + hh * 0.7);
      ctx.quadraticCurveTo(cx - hw * 1.22, hy - hh * 1.2, cx, hy - hh * 1.22);
      ctx.quadraticCurveTo(cx + hw * 1.22, hy - hh * 1.2, cx + hw * 1.18, hy + hh * 0.7);
      ctx.lineTo(cx + hw * 0.94, hy + hh * 0.62);
      ctx.lineTo(cx + hw * 0.92, hy - hh * 0.36);
      ctx.quadraticCurveTo(cx, hy - hh * 0.72, cx - hw * 0.92, hy - hh * 0.36);
      ctx.lineTo(cx - hw * 0.94, hy + hh * 0.62);
      ctx.closePath();
      ctx.fill();
    } else if (L.hairStyle === 'long' || L.hairStyle === 'ponytail') {
      ctx.moveTo(cx - hw * 1.08, hy - hh * 0.12);
      ctx.quadraticCurveTo(cx - hw * 1.15, hy - hh * 1.18, cx, hy - hh * 1.22);
      ctx.quadraticCurveTo(cx + hw * 1.15, hy - hh * 1.18, cx + hw * 1.08, hy - hh * 0.12);
      ctx.quadraticCurveTo(cx + hw * 0.45, hy - hh * 0.64, cx, hy - hh * 0.45);
      ctx.quadraticCurveTo(cx - hw * 0.45, hy - hh * 0.64, cx - hw * 1.08, hy - hh * 0.12);
      ctx.fill();
    } else if (L.hairStyle === 'buzz' || L.hairStyle === 'fade') {
      ctx.globalAlpha = 0.88;
      ctx.ellipse(cx, hy - hh * 0.56, hw * 0.96, hh * 0.46, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Headband if present
    if (L.headband) {
      ctx.fillStyle = L.headband;
      ctx.fillRect(cx - hw * 1.02, hy - hh * 0.58, hw * 2.04, hh * 0.18);
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - hw * 1.02, hy - hh * 0.58, hw * 2.04, hh * 0.18);
    }

    // Crisp bottom gradient vignette
    var vig = ctx.createLinearGradient(0, h * 0.68, 0, h);
    vig.addColorStop(0, 'transparent');
    vig.addColorStop(1, 'rgba(3,6,16,0.72)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
  };
})(window.IronFist);
