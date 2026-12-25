/* ============================================================
   IRON FIST — Skeletal Keyframe Poses
   Coordinates are relative to fighter feet (0, 0), facing +X.
   Angles are in radians. Upper/lower limbs use (hip->knee->foot)
   and (shoulder->elbow->hand) joint angles from straight down (+Y).
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  // Helper: define a clean martial arts pose
  // hipY: height of pelvis above ground (negative = up)
  // torsoLean: angle leaning forward (+ = lean right/toward opponent)
  // Limb angles: 0 = pointing straight down, + = toward opponent (+X), - = backward (-X)
  IF.POSES = {
    idle: {
      hipX: 0, hipY: -82, torso: 0.18, head: -0.09, expr: 'focus',
      bThigh: -0.44, bShin: -0.14, fThigh: 0.48, fShin: 0.04,
      bArm: 0.92, bFore: 2.48, fArm: 1.18, fFore: 2.38
    },
    walk_a: {
      hipX: 2, hipY: -84, torso: 0.2, head: -0.08, expr: 'focus',
      bThigh: -0.45, bShin: -0.35, fThigh: 0.42, fShin: 0.14,
      bArm: 0.65, bFore: 2.05, fArm: 1.15, fFore: 2.25
    },
    walk_b: {
      hipX: -2, hipY: -88, torso: 0.12, head: -0.05, expr: 'focus',
      bThigh: 0.22, bShin: -0.06, fThigh: -0.14, fShin: -0.22,
      bArm: 0.85, bFore: 2.15, fArm: 0.92, fFore: 2.2
    },
    crouch: {
      hipX: -4, hipY: -54, torso: 0.42, head: -0.22, expr: 'focus',
      bThigh: -0.92, bShin: -0.05, fThigh: 1.02, fShin: -0.12,
      bArm: 0.95, bFore: 2.25, fArm: 1.25, fFore: 2.4
    },
    jump: {
      hipX: 0, hipY: -98, torso: 0.22, head: -0.08, expr: 'focus',
      bThigh: -0.55, bShin: -1.15, fThigh: 0.85, fShin: 0.05,
      bArm: 0.55, bFore: 1.9, fArm: 1.25, fFore: 2.2
    },
    dash_f: {
      hipX: 8, hipY: -80, torso: 0.45, head: -0.25, expr: 'focus',
      bThigh: -0.62, bShin: -0.22, fThigh: 0.58, fShin: 0.12,
      bArm: -0.35, bFore: 1.2, fArm: 1.2, fFore: 2.1
    },
    dash_b: {
      hipX: -8, hipY: -78, torso: -0.22, head: 0.18, expr: 'focus',
      bThigh: -0.42, bShin: -0.25, fThigh: 0.62, fShin: 0.24,
      bArm: 0.9, bFore: 2.3, fArm: 1.15, fFore: 2.3
    },
    guard_high: {
      hipX: -8, hipY: -84, torso: -0.08, head: 0.08, expr: 'brace',
      bThigh: -0.4, bShin: -0.24, fThigh: 0.34, fShin: 0.04,
      bArm: 1.38, bFore: 2.6, fArm: 1.56, fFore: 2.74
    },
    guard_low: {
      hipX: -8, hipY: -54, torso: 0.18, head: 0.05, expr: 'brace',
      bThigh: -0.96, bShin: -0.1, fThigh: 0.92, fShin: -0.18,
      bArm: 1.22, bFore: 2.45, fArm: 1.48, fFore: 2.65
    },
    lp1: {
      hipX: 12, hipY: -84, torso: 0.28, head: -0.14, expr: 'shout',
      bThigh: -0.5, bShin: -0.2, fThigh: 0.44, fShin: 0.12,
      bArm: 0.42, bFore: 1.98, fArm: 1.62, fFore: 1.66
    },
    lp2: {
      hipX: 16, hipY: -83, torso: 0.36, head: -0.16, expr: 'shout',
      bThigh: -0.56, bShin: -0.22, fThigh: 0.5, fShin: 0.12,
      bArm: 1.62, bFore: 1.64, fArm: 0.2, fFore: 1.88
    },
    rp1: {
      hipX: 18, hipY: -82, torso: 0.46, head: -0.22, expr: 'shout',
      bThigh: -0.62, bShin: -0.28, fThigh: 0.52, fShin: 0.1,
      bArm: 1.65, bFore: 1.72, fArm: 0.12, fFore: 1.9
    },
    rp_heavy: {
      hipX: 24, hipY: -78, torso: 0.58, head: -0.26, expr: 'shout',
      bThigh: -0.74, bShin: -0.34, fThigh: 0.62, fShin: 0.08,
      bArm: 1.76, bFore: 1.82, fArm: -0.38, fFore: 1.25
    },
    launcher: {
      hipX: 16, hipY: -88, torso: 0.14, head: -0.18, expr: 'shout',
      bThigh: -0.45, bShin: -0.24, fThigh: 0.58, fShin: 0.04,
      bArm: 2.38, bFore: 2.82, fArm: 0.1, fFore: 1.65
    },
    lk1: {
      hipX: 8, hipY: -88, torso: -0.24, head: 0.16, expr: 'shout',
      bThigh: -0.1, bShin: -0.08, fThigh: 1.56, fShin: 1.52,
      bArm: 0.18, bFore: 1.8, fArm: 0.85, fFore: 2.15
    },
    low_poke: {
      hipX: 10, hipY: -62, torso: -0.1, head: 0.06, expr: 'shout',
      bThigh: -0.4, bShin: -0.4, fThigh: 1.28, fShin: 1.05,
      bArm: 0.45, bFore: 1.9, fArm: 0.92, fFore: 2.1
    },
    rk1: {
      hipX: 10, hipY: -90, torso: -0.46, head: 0.28, expr: 'shout',
      bThigh: -0.14, bShin: -0.12, fThigh: 1.95, fShin: 1.92,
      bArm: -0.2, bFore: 1.55, fArm: 0.72, fFore: 1.95
    },
    rk_high: {
      hipX: 8, hipY: -92, torso: -0.58, head: 0.34, expr: 'shout',
      bThigh: -0.06, bShin: -0.08, fThigh: 2.28, fShin: 2.22,
      bArm: -0.42, bFore: 1.2, fArm: 0.6, fFore: 1.85
    },
    sweep: {
      hipX: 16, hipY: -36, torso: -0.42, head: 0.28, expr: 'shout',
      bThigh: -0.78, bShin: -0.55, fThigh: 1.48, fShin: 1.42,
      bArm: -0.35, bFore: 0.4, fArm: 0.65, fFore: 1.9
    },
    air_kick: {
      hipX: 6, hipY: -92, torso: -0.28, head: 0.16, expr: 'shout',
      bThigh: -0.4, bShin: -1.15, fThigh: 1.58, fShin: 1.5,
      bArm: -0.2, bFore: 1.6, fArm: 0.95, fFore: 2.1
    },
    throw_grab: {
      hipX: 20, hipY: -80, torso: 0.42, head: -0.18, expr: 'shout',
      bThigh: -0.58, bShin: -0.24, fThigh: 0.56, fShin: 0.08,
      bArm: 1.42, bFore: 1.95, fArm: 1.66, fFore: 2.02
    },
    rage_rush: {
      hipX: 28, hipY: -82, torso: 0.54, head: -0.24, expr: 'shout',
      bThigh: -0.75, bShin: -0.36, fThigh: 0.68, fShin: 0.14,
      bArm: 1.92, bFore: 2.05, fArm: 1.55, fFore: 1.6
    },
    hit_high: {
      hipX: -12, hipY: -84, torso: -0.44, head: -0.42, expr: 'hurt',
      bThigh: -0.48, bShin: -0.22, fThigh: 0.3, fShin: -0.04,
      bArm: 0.3, bFore: 1.6, fArm: 0.85, fFore: 1.3
    },
    hit_mid: {
      hipX: -14, hipY: -76, torso: 0.54, head: 0.25, expr: 'hurt',
      bThigh: -0.52, bShin: -0.28, fThigh: 0.36, fShin: -0.08,
      bArm: 0.55, bFore: 1.3, fArm: 0.9, fFore: 1.5
    },
    hit_low: {
      hipX: -10, hipY: -62, torso: 0.38, head: 0.22, expr: 'hurt',
      bThigh: -0.72, bShin: -0.18, fThigh: 0.42, fShin: -0.22,
      bArm: 0.6, bFore: 1.4, fArm: 1.0, fFore: 1.35
    },
    juggle: {
      hipX: -6, hipY: -82, torso: -1.15, head: -0.4, expr: 'hurt',
      bThigh: 0.4, bShin: -0.6, fThigh: 0.9, fShin: 0.1,
      bArm: -0.6, bFore: 0.9, fArm: -0.2, fFore: 0.5
    },
    wall_splat: {
      hipX: -4, hipY: -86, torso: -0.12, head: -0.35, expr: 'hurt',
      bThigh: -0.18, bShin: -0.18, fThigh: 0.22, fShin: -0.18,
      bArm: -0.9, bFore: -0.3, fArm: 0.8, fFore: 0.3
    },
    knockdown: {
      hipX: -10, hipY: -18, torso: -1.52, head: -0.12, expr: 'ko',
      bThigh: 1.52, bShin: 1.48, fThigh: 1.32, fShin: 1.68,
      bArm: -1.25, bFore: -0.8, fArm: -1.55, fFore: -1.2
    },
    victory: {
      hipX: 0, hipY: -90, torso: -0.06, head: -0.02, expr: 'win',
      bThigh: -0.22, bShin: -0.14, fThigh: 0.28, fShin: 0.08,
      bArm: 0.35, bFore: 1.7, fArm: 2.65, fFore: 2.85
    }
  };

  var KEYS = [
    'hipX', 'hipY', 'torso', 'head',
    'bThigh', 'bShin', 'fThigh', 'fShin',
    'bArm', 'bFore', 'fArm', 'fFore'
  ];

  IF.clonePose = function (p) {
    var out = {};
    for (var i = 0; i < KEYS.length; i++) out[KEYS[i]] = p[KEYS[i]];
    out.expr = p.expr || 'focus';
    return out;
  };

  IF.lerpPose = function (cur, target, alpha) {
    var out = {};
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      out[k] = cur[k] + (target[k] - cur[k]) * alpha;
    }
    out.expr = target.expr || cur.expr || 'focus';
    return out;
  };
})(window.IronFist);
