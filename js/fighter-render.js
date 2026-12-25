/* ============================================================
   IRON FIST — Articulated 2.5D Shaded Fighter Renderer
   Draws realistic-proportion human martial artists with
   shaded limbs, muscle definition, dynamic outfits, flowing
   scarves/belts/hair, expressions, smear arcs, and rim light.
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  function joint(x, y, len, angle) {
    // angle 0 = straight down (+Y), + = forward (+X)
    return {
      x: x + Math.sin(angle) * len,
      y: y + Math.cos(angle) * len
    };
  }

  function drawCapsule(ctx, x1, y1, x2, y2, r1, r2, colorMain, colorShade, rim) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var ang = Math.atan2(dy, dx);
    var len = Math.hypot(dx, dy) || 0.001;

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(ang);

    var grad = ctx.createLinearGradient(0, -r1, 0, r1);
    grad.addColorStop(0, colorMain);
    grad.addColorStop(0.68, colorMain);
    grad.addColorStop(1, colorShade);

    ctx.beginPath();
    ctx.arc(0, 0, r1, Math.PI * 0.5, Math.PI * 1.5);
    ctx.lineTo(len, -r2);
    ctx.arc(len, 0, r2, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();

    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle crisp outline for readability over bright arenas
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(8,10,18,0.65)';
    ctx.stroke();

    if (rim) {
      ctx.beginPath();
      ctx.moveTo(0, -r1 + 1.2);
      ctx.lineTo(len, -r2 + 1.2);
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBoot(ctx, x, y, angle, color, accent, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-angle * 0.25);
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(8,10,18,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-7 * scale, -5 * scale);
    ctx.lineTo(15 * scale, -1 * scale);
    ctx.quadraticCurveTo(20 * scale, 5 * scale, 15 * scale, 9 * scale);
    ctx.lineTo(-9 * scale, 9 * scale);
    ctx.quadraticCurveTo(-11 * scale, 2 * scale, -7 * scale, -5 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-7 * scale, -4 * scale, 11 * scale, 3 * scale);
    ctx.restore();
  }

  function drawGlove(ctx, x, y, angle, color, skin, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-angle);
    // Wraps/gloves
    var g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 1, 0, 0, r * 1.3);
    g.addColorStop(0, '#ffffff38');
    g.addColorStop(0.25, color);
    g.addColorStop(1, '#11141e');
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(5,8,15,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(2, 0, r * 1.12, r * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Knuckle highlight
    ctx.fillStyle = skin;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(r * 0.4, -r * 0.1, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function shadeHex(hex, factor) {
    var h = hex.replace('#', '');
    if (h.length !== 6) return hex;
    var r = Math.max(0, Math.min(255, Math.round(parseInt(h.substr(0, 2), 16) * factor)));
    var g = Math.max(0, Math.min(255, Math.round(parseInt(h.substr(2, 2), 16) * factor)));
    var b = Math.max(0, Math.min(255, Math.round(parseInt(h.substr(4, 2), 16) * factor)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  IF.drawFighter = function (ctx, f, opts) {
    opts = opts || {};
    var def = f.def;
    var L = def.look;
    var pose = f.renderPose || IF.POSES.idle;
    var build = L.build || 1;
    var ht = L.height || 1;
    var scale = (opts.scale || 1) * ht;
    var rim = opts.rimColor || '#98dcff';
    var time = opts.time || 0;

    // Ground Contact Shadow (always pinned to stage floor)
    if (!opts.noShadow) {
      var groundY = opts.groundY !== undefined ? opts.groundY : 0;
      var elev = Math.max(0, groundY - f.y);
      var shScale = Math.max(0.35, 1 - elev / 380);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,' + (0.48 * shScale).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(f.x, groundY + 4, 48 * build * shScale * (opts.scale || 1), 12 * shScale * (opts.scale || 1), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(f.x, f.y);

    // Optional Rage / Heat Aura glow behind fighter
    if (f.rageActive || (f.heat >= 100 && !opts.preview)) {
      var auraR = 92 * scale;
      var auraCol = f.rageActive ? 'rgba(255, 70, 40,' : 'rgba(255, 180, 40,';
      var ag = ctx.createRadialGradient(0, -82 * scale, 10, 0, -82 * scale, auraR);
      var pulse = 0.28 + Math.sin(time * 12) * 0.08;
      ag.addColorStop(0, auraCol + (pulse + 0.12) + ')');
      ag.addColorStop(0.55, auraCol + (pulse * 0.6) + ')');
      ag.addColorStop(1, 'transparent');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.ellipse(0, -82 * scale, auraR * 0.72, auraR * 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flip horizontally to face opponent
    ctx.scale(f.facing * scale, scale);

    // Subtle breathing / bounce offset when idle
    var breath = (f.state === 'idle' || opts.preview) ? Math.sin(time * 4.2 + (f.index || 0)) * 2.8 : 0;

    // Slight flash on hit / block / armor
    var flashWhite = f.flashTimer > 0;
    var hipX = pose.hipX;
    var hipY = pose.hipY + breath * 0.7;

    var torsoLen = 48;
    var neckX = hipX + Math.sin(pose.torso) * torsoLen;
    var neckY = hipY - Math.cos(pose.torso) * torsoLen;
    var shoulderX = hipX + Math.sin(pose.torso) * (torsoLen - 8);
    var shoulderY = hipY - Math.cos(pose.torso) * (torsoLen - 8);

    // Joint calculations
    var thighLen = 43;
    var shinLen = 41;
    var armLen = 31;
    var foreLen = 29;

    var bKnee = joint(hipX - 4, hipY + 3, thighLen, pose.bThigh);
    var bFoot = joint(bKnee.x, bKnee.y, shinLen, pose.bShin);
    var fKnee = joint(hipX + 4, hipY + 3, thighLen, pose.fThigh);
    var fFoot = joint(fKnee.x, fKnee.y, shinLen, pose.fShin);

    var bShX = shoulderX - 7 * build;
    var bShY = shoulderY + 2;
    var fShX = shoulderX + 7 * build;
    var fShY = shoulderY + 2;

    var bElbow = joint(bShX, bShY, armLen, pose.bArm);
    var bHand = joint(bElbow.x, bElbow.y, foreLen, pose.bFore);
    var fElbow = joint(fShX, fShY, armLen, pose.fArm);
    var fHand = joint(fElbow.x, fElbow.y, foreLen, pose.fFore);

    var pantsMain = flashWhite ? '#fff' : L.pantsColor;
    var pantsBack = flashWhite ? '#dde' : shadeHex(L.pantsColor, 0.7);
    var topMain = flashWhite ? '#fff' : L.topColor;
    var topShade = flashWhite ? '#dde' : shadeHex(L.topColor, 0.68);
    var skinMain = flashWhite ? '#fff' : L.skin;
    var skinShade = flashWhite ? '#eee' : L.skinShade;
    var armIsSleeved = (L.topStyle === 'jacket' || L.topStyle === 'coat' || L.topStyle === 'hoodie');
    var upArmCol = armIsSleeved ? topMain : skinMain;
    var upArmShade = armIsSleeved ? topShade : skinShade;

    // Flowing scarf / headband tail / sash behind torso
    var wind = -Math.abs(f.vx || 0) * 0.04 - 8 + Math.sin(time * 7 + (f.index || 0)) * 5;
    if (L.scarf) {
      ctx.save();
      ctx.strokeStyle = L.scarf;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(neckX - 4, neckY + 4);
      ctx.quadraticCurveTo(neckX - 24 + wind, neckY + 18, neckX - 42 + wind * 1.4, neckY + 34 + Math.cos(time * 6) * 6);
      ctx.stroke();
      ctx.restore();
    }
    if (L.headband) {
      ctx.save();
      ctx.strokeStyle = L.headband;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      var hx0 = neckX + Math.sin(pose.torso + pose.head) * 16;
      var hy0 = neckY - Math.cos(pose.torso + pose.head) * 16;
      ctx.beginPath();
      ctx.moveTo(hx0 - 11, hy0 - 6);
      ctx.quadraticCurveTo(hx0 - 26 + wind * 0.7, hy0 - 2, hx0 - 38 + wind, hy0 + 8 + Math.sin(time * 8) * 4);
      ctx.stroke();
      ctx.restore();
    }

    // 1. Back Arm
    drawCapsule(ctx, bShX, bShY, bElbow.x, bElbow.y, 9.2 * build, 7.6 * build, shadeHex(armIsSleeved ? topMain : skinMain, 0.78), topShade, null);
    drawCapsule(ctx, bElbow.x, bElbow.y, bHand.x, bHand.y, 7.4 * build, 5.8 * build, shadeHex(L.topStyle === 'coat' ? topMain : skinMain, 0.8), skinShade, null);
    drawGlove(ctx, bHand.x, bHand.y, pose.bFore, shadeHex(L.gloveColor, 0.8), skinShade, 8.2 * build);

    // 2. Back Leg
    drawCapsule(ctx, hipX - 4, hipY + 2, bKnee.x, bKnee.y, 12.2 * build, 9.4 * build, pantsBack, shadeHex(L.pantsColor, 0.5), null);
    drawCapsule(ctx, bKnee.x, bKnee.y, bFoot.x, bFoot.y, 9.0 * build, 6.6 * build, pantsBack, shadeHex(L.pantsColor, 0.45), null);
    drawBoot(ctx, bFoot.x, bFoot.y, pose.bShin, shadeHex(L.bootColor, 0.78), L.topAccent, 0.95);

    // 3. Torso (layered athletic chest & outfit)
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(pose.torso);

    var chestW = 19 * build;
    var waistW = 13.5 * build;

    // Coat tails if coat style
    if (L.topStyle === 'coat') {
      ctx.fillStyle = topShade;
      ctx.beginPath();
      ctx.moveTo(-waistW - 2, -4);
      ctx.lineTo(-waistW - 14 + wind * 0.25, 28);
      ctx.lineTo(waistW + 6, 22);
      ctx.lineTo(waistW + 2, -4);
      ctx.closePath();
      ctx.fill();
    }

    // Main Torso body
    var torsoGrad = ctx.createLinearGradient(-chestW, -torsoLen, chestW, 0);
    torsoGrad.addColorStop(0, topShade);
    torsoGrad.addColorStop(0.55, topMain);
    torsoGrad.addColorStop(1, topMain);
    ctx.fillStyle = (L.topStyle === 'bare_wraps') ? skinMain : torsoGrad;
    ctx.strokeStyle = 'rgba(8,10,18,0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-waistW, 2);
    ctx.lineTo(-chestW, -torsoLen + 6);
    ctx.quadraticCurveTo(0, -torsoLen - 4, chestW, -torsoLen + 6);
    ctx.lineTo(waistW, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pectoral / V-lapel accent
    if (L.topStyle === 'bare_wraps') {
      ctx.strokeStyle = skinShade;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -34); ctx.lineTo(0, -4);
      ctx.moveTo(-11 * build, -24); ctx.lineTo(11 * build, -24);
      ctx.stroke();
    } else {
      ctx.fillStyle = L.topAccent;
      ctx.beginPath();
      ctx.moveTo(-4, -torsoLen + 2);
      ctx.lineTo(8 * build, -torsoLen + 3);
      ctx.lineTo(3, -12);
      ctx.lineTo(-4, -12);
      ctx.closePath();
      ctx.fill();
      if (L.topStyle === 'gi') {
        ctx.fillStyle = skinShade;
        ctx.beginPath();
        ctx.moveTo(0, -torsoLen + 2);
        ctx.lineTo(7 * build, -torsoLen + 2);
        ctx.lineTo(2, -torsoLen + 18);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Belt / Sash + fluttering tail
    ctx.fillStyle = L.beltColor;
    ctx.fillRect(-waistW - 1, -5, waistW * 2 + 2, 7);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-waistW - 1, -5, waistW * 2 + 2, 7);
    // Belt knot end
    ctx.strokeStyle = L.beltColor;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -1);
    ctx.quadraticCurveTo(-5 + wind * 0.25, 10, -10 + wind * 0.4, 18);
    ctx.stroke();

    // Rim light on front edge of torso
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(chestW - 1, -torsoLen + 8);
    ctx.lineTo(waistW - 1, 0);
    ctx.stroke();
    ctx.restore();

    // 4. Front Leg
    drawCapsule(ctx, hipX + 4, hipY + 3, fKnee.x, fKnee.y, 12.6 * build, 9.6 * build, pantsMain, shadeHex(L.pantsColor, 0.58), rim);
    drawCapsule(ctx, fKnee.x, fKnee.y, fFoot.x, fFoot.y, 9.2 * build, 6.8 * build, pantsMain, shadeHex(L.pantsColor, 0.55), rim);
    drawBoot(ctx, fFoot.x, fFoot.y, pose.fShin, L.bootColor, L.topAccent, 1.0);

    // 5. Head
    ctx.save();
    ctx.translate(neckX, neckY);
    ctx.rotate(pose.torso * 0.65 + pose.head);

    // Neck
    ctx.fillStyle = skinShade;
    ctx.fillRect(-6 * build, -10, 12 * build, 13);

    // Long hair back
    if (L.hairStyle === 'long' || L.hairStyle === 'ponytail') {
      ctx.fillStyle = L.hair;
      ctx.beginPath();
      if (L.hairStyle === 'ponytail') {
        ctx.ellipse(-14, -20 + Math.sin(time * 6) * 2, 11, 5.5, -0.5, 0, Math.PI * 2);
      } else {
        ctx.ellipse(-8, -12, 10, 18, 0.25, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // Cranium / Face
    ctx.fillStyle = skinMain;
    ctx.strokeStyle = 'rgba(8,10,18,0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(2, -21, 12.2, 14.2, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Beard
    if (L.beard === 'full') {
      ctx.fillStyle = L.hair;
      ctx.beginPath();
      ctx.arc(3.5, -17, 10.5, 0.08, Math.PI * 0.92);
      ctx.fill();
    } else if (L.beard === 'stubble') {
      ctx.fillStyle = 'rgba(20,18,22,0.28)';
      ctx.beginPath();
      ctx.arc(3.5, -16.5, 9.5, 0.1, Math.PI * 0.9);
      ctx.fill();
    }

    // Eyes / Sunglasses
    if (L.glasses) {
      ctx.fillStyle = '#0e131e';
      ctx.fillRect(2, -25, 11, 5.2);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(4, -24.5, 3, 2);
    } else {
      ctx.fillStyle = '#181822';
      if (pose.expr === 'ko') {
        ctx.strokeStyle = '#181822';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(5, -24); ctx.lineTo(10, -21);
        ctx.moveTo(10, -24); ctx.lineTo(5, -21);
        ctx.stroke();
      } else {
        ctx.fillRect(6, -24, 4.2, 2.8);
      }
      // Brow
      ctx.strokeStyle = L.hair;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, -26.5);
      ctx.lineTo(11, -25.2);
      ctx.stroke();
    }

    // Mouth expression
    ctx.strokeStyle = '#522623';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (pose.expr === 'shout' || pose.expr === 'hurt') {
      ctx.fillStyle = '#521b1e';
      ctx.ellipse(8.2, -14.2, 3.8, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose.expr === 'win') {
      ctx.arc(7, -15.5, 3.5, 0.1, Math.PI * 0.7);
      ctx.stroke();
    } else {
      ctx.moveTo(5, -14.5);
      ctx.lineTo(10.5, -14.5);
      ctx.stroke();
    }

    // Hair top
    ctx.fillStyle = L.hair;
    ctx.beginPath();
    if (L.hairStyle === 'spiky') {
      ctx.moveTo(-10, -24);
      ctx.lineTo(-15, -34);
      ctx.lineTo(-6, -33);
      ctx.lineTo(-3, -41);
      ctx.lineTo(3, -34);
      ctx.lineTo(9, -40);
      ctx.lineTo(13, -32);
      ctx.lineTo(12, -26);
      ctx.quadraticCurveTo(0, -30, -10, -24);
    } else if (L.hairStyle === 'messy') {
      ctx.moveTo(-11, -23);
      ctx.quadraticCurveTo(-13, -39, 1, -38);
      ctx.quadraticCurveTo(15, -37, 13, -24);
      ctx.lineTo(8, -28);
      ctx.lineTo(2, -26);
      ctx.lineTo(-4, -29);
      ctx.closePath();
    } else if (L.hairStyle === 'swept') {
      ctx.moveTo(-11, -23);
      ctx.quadraticCurveTo(-11, -38, 3, -37);
      ctx.quadraticCurveTo(15, -36, 13, -25);
      ctx.quadraticCurveTo(4, -30, -11, -23);
    } else if (L.hairStyle === 'bob_band') {
      ctx.moveTo(-13, -10);
      ctx.quadraticCurveTo(-15, -38, 2, -37);
      ctx.quadraticCurveTo(13, -36, 11, -26);
      ctx.lineTo(-1, -28);
      ctx.lineTo(-5, -11);
      ctx.closePath();
    } else if (L.hairStyle === 'long' || L.hairStyle === 'ponytail') {
      ctx.moveTo(-11, -22);
      ctx.quadraticCurveTo(-12, -38, 2, -37);
      ctx.quadraticCurveTo(14, -36, 12, -25);
      ctx.quadraticCurveTo(2, -29, -11, -22);
    } else {
      // buzz / fade
      ctx.ellipse(0.5, -27, 11.4, 8.2, 0.05, Math.PI, Math.PI * 2);
    }
    ctx.fill();

    // Headband wrap
    if (L.headband) {
      ctx.fillStyle = L.headband;
      ctx.fillRect(-10.5, -30, 22.5, 4);
    }
    ctx.restore();

    // 6. Front Arm
    drawCapsule(ctx, fShX, fShY, fElbow.x, fElbow.y, 9.6 * build, 7.8 * build, upArmCol, upArmShade, rim);
    drawCapsule(ctx, fElbow.x, fElbow.y, fHand.x, fHand.y, 7.6 * build, 6.0 * build, L.topStyle === 'coat' ? topMain : skinMain, skinShade, rim);
    drawGlove(ctx, fHand.x, fHand.y, pose.fFore, L.gloveColor, skinMain, 8.8 * build);

    // 7. Dynamic Motion Smear Arc during active strike frames
    if (f.state === 'attack' && f.move && f.movePhase === 'active') {
      ctx.save();
      ctx.strokeStyle = L.fxColor;
      ctx.lineWidth = f.move.fx === 'heavy' || f.move.fx === 'launch' || f.move.fx === 'rage' ? 14 : 8;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.52;
      if (f.move.sm === 'kick' || f.move.sm === 'heavy_kick') {
        ctx.beginPath();
        ctx.arc(hipX, hipY, 76, -1.1, 0.45);
        ctx.stroke();
      } else if (f.move.sm === 'low') {
        ctx.beginPath();
        ctx.arc(hipX + 8, -28, 66, -0.25, 0.9);
        ctx.stroke();
      } else if (f.move.sm === 'upper') {
        ctx.beginPath();
        ctx.arc(shoulderX + 20, shoulderY + 12, 68, 0.4, -1.35, true);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(shoulderX + 8, shoulderY + 4);
        ctx.lineTo(shoulderX + 86, shoulderY - 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    // 8. Optional Hitbox / Hurtbox Debug Overlay
    if (opts.showBoxes) {
      ctx.save();
      // Hurtbox
      var hurtH = f.state === 'crouch' || f.state === 'guard_low' ? 105 : 158;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      ctx.fillRect(f.x - 32, f.y - hurtH, 64, hurtH);
      ctx.strokeRect(f.x - 32, f.y - hurtH, 64, hurtH);
      // Active hitbox
      if (f.state === 'attack' && f.move && f.movePhase === 'active') {
        var r = f.move.range * (f.def.mods.reach || 1);
        var hx = f.facing === 1 ? f.x + 12 : f.x - 12 - r;
        var hy = f.y + f.move.hitY - f.move.hitH * 0.5;
        ctx.strokeStyle = 'rgba(255, 59, 82, 0.95)';
        ctx.fillStyle = 'rgba(255, 59, 82, 0.25)';
        ctx.fillRect(hx, hy, r, f.move.hitH);
        ctx.strokeRect(hx, hy, r, f.move.hitH);
      }
      ctx.restore();
    }
  };
})(window.IronFist);
