/* ============================================================
   IRON FIST — Roster (16 Original Normal Human Fighters),
   Stages, and Tekken-Style 4-Button Move Definitions
   ============================================================ */
window.IronFist = window.IronFist || {};

(function (IF) {
  'use strict';

  // 16 grounded, normal human martial artists arranged in a 2×8 slanted grid
  IF.ROSTER = [
    {
      id: 'kenji', name: 'KENJI', style: 'Shotokan Karate', country: 'Japan',
      stats: { power: 82, speed: 84, range: 78, tech: 86 },
      mods: { speed: 1.03, power: 1.02, reach: 1.0, hp: 1000, jump: 1.0, voicePitch: 1.0 },
      ai: { aggr: 0.58, block: 0.55, lowMix: 0.3, launch: 0.35, throwRate: 0.16 },
      look: {
        skin: '#eac2a1', skinShade: '#c6936f', hair: '#1d1d24', hairStyle: 'spiky',
        eyes: '#261e1a', build: 1.0, height: 1.0,
        topColor: '#e8edf5', topAccent: '#1e2738', topStyle: 'gi',
        pantsColor: '#1f2533', beltColor: '#c92336',
        gloveColor: '#c92336', bootColor: '#1b1f29',
        headband: null, beard: null, glasses: false, scarf: null,
        portraitBg: ['#0b6a86', '#0d1b36'], fxColor: '#4be8ff',
        rageName: 'THUNDER PALM BREAKER'
      }
    },
    {
      id: 'marcus', name: 'MARCUS', style: 'Heavyweight Boxing', country: 'USA',
      stats: { power: 92, speed: 78, range: 74, tech: 72 },
      mods: { speed: 0.96, power: 1.12, reach: 0.96, hp: 1080, jump: 0.94, voicePitch: 0.78 },
      ai: { aggr: 0.72, block: 0.45, lowMix: 0.18, launch: 0.3, throwRate: 0.22 },
      look: {
        skin: '#7b4f35', skinShade: '#57331f', hair: '#191412', hairStyle: 'fade',
        eyes: '#1e1612', build: 1.16, height: 1.04,
        topColor: '#b91f32', topAccent: '#f2c14e', topStyle: 'tank',
        pantsColor: '#1c202c', beltColor: '#f2c14e',
        gloveColor: '#d92836', bootColor: '#1c1f29',
        headband: null, beard: 'stubble', glasses: false, scarf: null,
        portraitBg: ['#8c2b3a', '#161124'], fxColor: '#ff9642',
        rageName: 'METEOR UPPERCUT'
      }
    },
    {
      id: 'hana', name: 'HANA', style: 'Wing Chun', country: 'Hong Kong',
      stats: { power: 68, speed: 96, range: 70, tech: 90 },
      mods: { speed: 1.14, power: 0.9, reach: 0.94, hp: 940, jump: 1.05, voicePitch: 1.38 },
      ai: { aggr: 0.66, block: 0.62, lowMix: 0.38, launch: 0.28, throwRate: 0.14 },
      look: {
        skin: '#f0cdb0', skinShade: '#cc9d7c', hair: '#1f1c24', hairStyle: 'bob_band',
        eyes: '#2a1d18', build: 0.87, height: 0.93,
        topColor: '#dce6f4', topAccent: '#2563a8', topStyle: 'vest',
        pantsColor: '#1c2c4a', beltColor: '#3a7bd5',
        gloveColor: '#2c6ec2', bootColor: '#1f232e',
        headband: '#eef5ff', beard: null, glasses: false, scarf: null,
        portraitBg: ['#1e6e9e', '#0e1934'], fxColor: '#7be8ff',
        rageName: 'CHAIN FLURRY'
      }
    },
    {
      id: 'dante', name: 'DANTE', style: 'Street Brawler', country: 'Italy',
      stats: { power: 94, speed: 68, range: 82, tech: 68 },
      mods: { speed: 0.91, power: 1.14, reach: 1.04, hp: 1090, jump: 0.92, voicePitch: 0.82 },
      ai: { aggr: 0.78, block: 0.36, lowMix: 0.25, launch: 0.42, throwRate: 0.28 },
      look: {
        skin: '#e5b794', skinShade: '#bc8762', hair: '#cfa15a', hairStyle: 'swept',
        eyes: '#2d3b42', build: 1.14, height: 1.05,
        topColor: '#2c2928', topAccent: '#d48d3b', topStyle: 'jacket',
        pantsColor: '#3a342e', beltColor: '#9c6626',
        gloveColor: '#4e3c2e', bootColor: '#1a1716',
        headband: null, beard: 'full', glasses: false, scarf: null,
        portraitBg: ['#8c5b22', '#17121c'], fxColor: '#ffbe4b',
        rageName: 'BRUISER IMPACT'
      }
    },
    {
      id: 'ren', name: 'REN', style: 'Jeet Kune Do', country: 'Singapore',
      stats: { power: 78, speed: 94, range: 82, tech: 84 },
      mods: { speed: 1.1, power: 0.98, reach: 1.02, hp: 980, jump: 1.08, voicePitch: 1.08 },
      ai: { aggr: 0.68, block: 0.5, lowMix: 0.34, launch: 0.38, throwRate: 0.14 },
      look: {
        skin: '#e2b58f', skinShade: '#ba8962', hair: '#181820', hairStyle: 'messy',
        eyes: '#1e1916', build: 0.96, height: 0.99,
        topColor: '#eab308', topAccent: '#18181f', topStyle: 'vest',
        pantsColor: '#18181f', beltColor: '#eab308',
        gloveColor: '#27272e', bootColor: '#17171d',
        headband: null, beard: null, glasses: false, scarf: '#d92836',
        portraitBg: ['#9a6c0f', '#121324'], fxColor: '#ffe04d',
        rageName: 'DRAGON INTERCEPT'
      }
    },
    {
      id: 'elena', name: 'ELENA', style: 'Kickboxing', country: 'Poland',
      stats: { power: 76, speed: 88, range: 88, tech: 85 },
      mods: { speed: 1.06, power: 0.97, reach: 1.06, hp: 960, jump: 1.04, voicePitch: 1.28 },
      ai: { aggr: 0.54, block: 0.64, lowMix: 0.42, launch: 0.34, throwRate: 0.15 },
      look: {
        skin: '#f2cfb8', skinShade: '#d09f83', hair: '#d8b46c', hairStyle: 'ponytail',
        eyes: '#335c75', build: 0.89, height: 0.97,
        topColor: '#261e36', topAccent: '#8e44ad', topStyle: 'jacket',
        pantsColor: '#1c1826', beltColor: '#a855f7',
        gloveColor: '#7e22ce', bootColor: '#181421',
        headband: null, beard: null, glasses: true, scarf: null,
        portraitBg: ['#5b2c7a', '#10142a'], fxColor: '#c77dff',
        rageName: 'VALKYRIE COMBINATION'
      }
    },
    {
      id: 'kai', name: 'KAI', style: 'Taekwondo', country: 'South Korea',
      stats: { power: 80, speed: 92, range: 94, tech: 80 },
      mods: { speed: 1.08, power: 1.0, reach: 1.09, hp: 990, jump: 1.1, voicePitch: 1.06 },
      ai: { aggr: 0.7, block: 0.44, lowMix: 0.44, launch: 0.44, throwRate: 0.12 },
      look: {
        skin: '#edd0b6', skinShade: '#c69e7d', hair: '#b83227', hairStyle: 'spiky',
        eyes: '#261c18', build: 0.98, height: 1.02,
        topColor: '#f1f5f9', topAccent: '#c0262d', topStyle: 'gi',
        pantsColor: '#f1f5f9', beltColor: '#1b1d24',
        gloveColor: '#c0262d', bootColor: '#c0262d',
        headband: null, beard: null, glasses: false, scarf: null,
        portraitBg: ['#99282d', '#11162c'], fxColor: '#ff6347',
        rageName: 'CRIMSON TORNADO KICK'
      }
    },
    {
      id: 'viktor', name: 'VIKTOR', style: 'Combat Sambo', country: 'Russia',
      stats: { power: 90, speed: 74, range: 80, tech: 82 },
      mods: { speed: 0.95, power: 1.1, reach: 1.02, hp: 1060, jump: 0.93, voicePitch: 0.74 },
      ai: { aggr: 0.62, block: 0.58, lowMix: 0.28, launch: 0.36, throwRate: 0.3 },
      look: {
        skin: '#dfc2ab', skinShade: '#b48f74', hair: '#9ba3b0', hairStyle: 'buzz',
        eyes: '#3c5461', build: 1.12, height: 1.04,
        topColor: '#3a4640', topAccent: '#7f8c83', topStyle: 'vest',
        pantsColor: '#252d29', beltColor: '#4c5b54',
        gloveColor: '#2f3532', bootColor: '#191d1b',
        headband: null, beard: 'stubble', glasses: false, scarf: null,
        portraitBg: ['#32595b', '#0d1522'], fxColor: '#7be3be',
        rageName: 'IRON SLEDGE BARRAGE'
      }
    },
    {
      id: 'maya', name: 'MAYA', style: 'Capoeira', country: 'Brazil',
      stats: { power: 72, speed: 95, range: 84, tech: 88 },
      mods: { speed: 1.12, power: 0.93, reach: 1.03, hp: 950, jump: 1.12, voicePitch: 1.32 },
      ai: { aggr: 0.66, block: 0.46, lowMix: 0.52, launch: 0.35, throwRate: 0.14 },
      look: {
        skin: '#c18762', skinShade: '#945d3b', hair: '#2a1b14', hairStyle: 'ponytail',
        eyes: '#241711', build: 0.88, height: 0.95,
        topColor: '#0e9aa7', topAccent: '#f6cd61', topStyle: 'tank',
        pantsColor: '#f5f2ea', beltColor: '#f6cd61',
        gloveColor: '#0e9aa7', bootColor: '#d99b38',
        headband: '#f6cd61', beard: null, glasses: false, scarf: null,
        portraitBg: ['#0d7e8c', '#101b2e'], fxColor: '#2de2e6',
        rageName: 'SOLAR MEIA-LUA'
      }
    },
    {
      id: 'tomas', name: 'TOMAS', style: 'Pro Wrestling', country: 'Mexico',
      stats: { power: 96, speed: 66, range: 78, tech: 78 },
      mods: { speed: 0.89, power: 1.15, reach: 1.02, hp: 1120, jump: 0.9, voicePitch: 0.72 },
      ai: { aggr: 0.65, block: 0.48, lowMix: 0.2, launch: 0.32, throwRate: 0.42 },
      look: {
        skin: '#cf9b74', skinShade: '#9e6c4a', hair: '#1d1613', hairStyle: 'swept',
        eyes: '#241a15', build: 1.2, height: 1.06,
        topColor: '#a61c2c', topAccent: '#f4c542', topStyle: 'tank',
        pantsColor: '#1f1c1d', beltColor: '#f4c542',
        gloveColor: '#f4c542', bootColor: '#8f1726',
        headband: null, beard: 'full', glasses: false, scarf: null,
        portraitBg: ['#8f202c', '#151220'], fxColor: '#ffd166',
        rageName: 'TITAN LARIAT SLAM'
      }
    },
    {
      id: 'leila', name: 'LEILA', style: 'Pencak Silat', country: 'Indonesia',
      stats: { power: 75, speed: 88, range: 80, tech: 92 },
      mods: { speed: 1.06, power: 0.96, reach: 1.0, hp: 960, jump: 1.03, voicePitch: 1.3 },
      ai: { aggr: 0.56, block: 0.68, lowMix: 0.42, launch: 0.32, throwRate: 0.2 },
      look: {
        skin: '#d5a078', skinShade: '#a8724e', hair: '#1b1416', hairStyle: 'long',
        eyes: '#231715', build: 0.88, height: 0.95,
        topColor: '#9b1c36', topAccent: '#f0b949', topStyle: 'vest',
        pantsColor: '#22181f', beltColor: '#f0b949',
        gloveColor: '#f0b949', bootColor: '#21181f',
        headband: null, beard: null, glasses: false, scarf: '#d92836',
        portraitBg: ['#7a1a35', '#11162a'], fxColor: '#ff7b89',
        rageName: 'CRIMSON LOTUS STRIKE'
      }
    },
    {
      id: 'nora', name: 'NORA', style: 'Savate', country: 'France',
      stats: { power: 74, speed: 90, range: 86, tech: 86 },
      mods: { speed: 1.07, power: 0.95, reach: 1.05, hp: 950, jump: 1.05, voicePitch: 1.34 },
      ai: { aggr: 0.58, block: 0.6, lowMix: 0.4, launch: 0.38, throwRate: 0.14 },
      look: {
        skin: '#f5d6c3', skinShade: '#d5a78b', hair: '#ebd299', hairStyle: 'long',
        eyes: '#3a6b9e', build: 0.86, height: 0.96,
        topColor: '#f1f4f9', topAccent: '#d94862', topStyle: 'coat',
        pantsColor: '#232836', beltColor: '#d94862',
        gloveColor: '#d94862', bootColor: '#1f2330',
        headband: null, beard: null, glasses: false, scarf: null,
        portraitBg: ['#6a3d5a', '#121830'], fxColor: '#ff8fb1',
        rageName: 'FLEUR DE KICK'
      }
    },
    {
      id: 'ray', name: 'RAY', style: 'Muay Thai', country: 'Thailand',
      stats: { power: 86, speed: 82, range: 84, tech: 80 },
      mods: { speed: 1.01, power: 1.06, reach: 1.04, hp: 1030, jump: 0.99, voicePitch: 0.92 },
      ai: { aggr: 0.74, block: 0.5, lowMix: 0.4, launch: 0.34, throwRate: 0.24 },
      look: {
        skin: '#d49d73', skinShade: '#a46f48', hair: '#181414', hairStyle: 'buzz',
        eyes: '#1e1613', build: 1.02, height: 1.01,
        topColor: '#c9a679', topAccent: '#c0262d', topStyle: 'bare_wraps',
        pantsColor: '#1c1d24', beltColor: '#eab308',
        gloveColor: '#e2dcd2', bootColor: '#e2dcd2',
        headband: '#d92836', beard: null, glasses: false, scarf: null,
        portraitBg: ['#80431c', '#121524'], fxColor: '#ff9233',
        rageName: 'EIGHT-LIMB ASSAULT'
      }
    },
    {
      id: 'sofia', name: 'SOFIA', style: 'Aikido', country: 'Spain',
      stats: { power: 70, speed: 86, range: 76, tech: 96 },
      mods: { speed: 1.05, power: 0.92, reach: 0.98, hp: 960, jump: 1.0, voicePitch: 1.26 },
      ai: { aggr: 0.44, block: 0.74, lowMix: 0.34, launch: 0.3, throwRate: 0.34 },
      look: {
        skin: '#efd0b6', skinShade: '#c69e80', hair: '#3b2820', hairStyle: 'bob_band',
        eyes: '#38573b', build: 0.87, height: 0.95,
        topColor: '#e8f1fb', topAccent: '#2b82c9', topStyle: 'gi',
        pantsColor: '#1d3252', beltColor: '#1c1e26',
        gloveColor: '#2b82c9', bootColor: '#1c202a',
        headband: '#2b82c9', beard: null, glasses: false, scarf: null,
        portraitBg: ['#195a8f', '#0d182d'], fxColor: '#69caff',
        rageName: 'TEMPEST REVERSAL'
      }
    },
    {
      id: 'omar', name: 'OMAR', style: 'Krav Maga', country: 'Morocco',
      stats: { power: 84, speed: 80, range: 78, tech: 88 },
      mods: { speed: 1.0, power: 1.04, reach: 1.0, hp: 1030, jump: 0.98, voicePitch: 0.88 },
      ai: { aggr: 0.64, block: 0.66, lowMix: 0.36, launch: 0.34, throwRate: 0.26 },
      look: {
        skin: '#cc9872', skinShade: '#9c6a47', hair: '#1d1816', hairStyle: 'buzz',
        eyes: '#211915', build: 1.04, height: 1.01,
        topColor: '#a63329', topAccent: '#263638', topStyle: 'hoodie',
        pantsColor: '#263033', beltColor: '#1a2022',
        gloveColor: '#2d3538', bootColor: '#1a1e20',
        headband: null, beard: 'full', glasses: false, scarf: '#2b8a82',
        portraitBg: ['#8c2a2a', '#111a26'], fxColor: '#4fd1c5',
        rageName: 'TACTICAL OVERDRIVE'
      }
    },
    {
      id: 'arthur', name: 'ARTHUR', style: 'Gentleman Boxer', country: 'UK',
      stats: { power: 80, speed: 82, range: 82, tech: 94 },
      mods: { speed: 1.02, power: 1.02, reach: 1.02, hp: 1000, jump: 0.96, voicePitch: 0.76 },
      ai: { aggr: 0.5, block: 0.72, lowMix: 0.26, launch: 0.36, throwRate: 0.22 },
      look: {
        skin: '#e7c5ad', skinShade: '#c19679', hair: '#cfd6de', hairStyle: 'swept',
        eyes: '#345269', build: 1.0, height: 1.02,
        topColor: '#3a3442', topAccent: '#a78bfa', topStyle: 'coat',
        pantsColor: '#22202a', beltColor: '#9b96a6',
        gloveColor: '#26232e', bootColor: '#18161d',
        headband: null, beard: 'full', glasses: true, scarf: null,
        portraitBg: ['#41475c', '#101424'], fxColor: '#a7c4ff',
        rageName: 'SOVEREIGN CHECKMATE'
      }
    }
  ];

  // 4 Richly Animated Perspective Stages
  IF.STAGES = [
    {
      id: 'dojo', name: 'MIDNIGHT DOJO',
      rimColor: '#98d8ff', floorColor: '#231b1c', accent: '#ff7066'
    },
    {
      id: 'rooftop', name: 'NEON ROOFTOP',
      rimColor: '#4ee8ff', floorColor: '#192033', accent: '#ff42a1'
    },
    {
      id: 'harbor', name: 'SUNSET HARBOR',
      rimColor: '#ffbf70', floorColor: '#2c2529', accent: '#ff8a3d'
    },
    {
      id: 'arena', name: 'GRAND ARENA',
      rimColor: '#e0eeff', floorColor: '#1b2235', accent: '#ffd24c'
    }
  ];

  /*
   * Core Tekken-Style Move Table
   * level: 'high' | 'mid' | 'low' | 'throw' | 'special'
   * startup/active/recovery in frames at 60Hz
   */
  IF.MOVES = {
    lp1: {
      id: 'lp1', name: 'Left Jab', input: 'LP (J)', level: 'high',
      startup: 6, active: 4, recovery: 9, dmg: 38, chip: 0,
      range: 112, hitY: -128, hitH: 38, knockX: 165, knockY: 0,
      hitstun: 14, blockstun: 9, pushBlock: 110, hitstop: 4,
      pose: 'lp1', cancelTo: ['lp2', 'rp2', 'lk1', 'rk1'], sm: 'punch',
      fx: 'light', rageGain: 6
    },
    lp2: {
      id: 'lp2', name: 'Double Jab', input: 'LP → LP', level: 'high',
      startup: 6, active: 4, recovery: 11, dmg: 44, chip: 0,
      range: 118, hitY: -128, hitH: 40, knockX: 195, knockY: 0,
      hitstun: 16, blockstun: 10, pushBlock: 125, hitstop: 5,
      pose: 'lp2', cancelTo: ['rp_fin', 'rk_launch', 'low_sweep'], sm: 'punch',
      fx: 'light', rageGain: 7
    },
    rp1: {
      id: 'rp1', name: 'Right Cross', input: 'RP (K)', level: 'mid',
      startup: 9, active: 5, recovery: 13, dmg: 62, chip: 4,
      range: 126, hitY: -116, hitH: 46, knockX: 250, knockY: 0,
      hitstun: 19, blockstun: 11, pushBlock: 150, hitstop: 6,
      pose: 'rp1', cancelTo: ['rk1', 'lk1', 'lp1'], sm: 'punch',
      fx: 'med', rageGain: 9
    },
    rp2: {
      id: 'rp2', name: '1-2 Cross', input: 'LP → RP', level: 'mid',
      startup: 8, active: 5, recovery: 13, dmg: 58, chip: 4,
      range: 126, hitY: -116, hitH: 46, knockX: 225, knockY: 0,
      hitstun: 19, blockstun: 11, pushBlock: 145, hitstop: 6,
      pose: 'rp1', cancelTo: ['rk_launch', 'low_sweep'], sm: 'punch',
      fx: 'med', rageGain: 9
    },
    rp_fin: {
      id: 'rp_fin', name: 'Power Hook', input: 'LP → LP → RP', level: 'mid',
      startup: 10, active: 6, recovery: 18, dmg: 92, chip: 8,
      range: 136, hitY: -118, hitH: 52, knockX: 520, knockY: -180,
      hitstun: 28, blockstun: 14, pushBlock: 220, hitstop: 9,
      pose: 'rp_heavy', cancelTo: [], sm: 'heavy', wallBounce: true,
      fx: 'heavy', rageGain: 12
    },
    launcher: {
      id: 'launcher', name: 'Rising Uppercut', input: 'F + RP', level: 'mid',
      startup: 12, active: 6, recovery: 21, dmg: 88, chip: 7,
      range: 130, hitY: -112, hitH: 70, knockX: 165, knockY: -590,
      hitstun: 36, blockstun: 13, pushBlock: 175, hitstop: 9,
      pose: 'launcher', cancelTo: [], sm: 'upper', launch: true,
      fx: 'launch', rageGain: 14
    },
    cr_rp: {
      id: 'cr_rp', name: 'Crouch Upper', input: 'D + RP', level: 'mid',
      startup: 10, active: 5, recovery: 17, dmg: 72, chip: 5,
      range: 118, hitY: -102, hitH: 58, knockX: 150, knockY: -510,
      hitstun: 32, blockstun: 12, pushBlock: 150, hitstop: 8,
      pose: 'launcher', cancelTo: [], sm: 'upper', launch: true,
      fx: 'launch', rageGain: 12
    },
    lk1: {
      id: 'lk1', name: 'Front Mid Kick', input: 'LK (U)', level: 'mid',
      startup: 10, active: 5, recovery: 14, dmg: 68, chip: 5,
      range: 142, hitY: -96, hitH: 48, knockX: 285, knockY: 0,
      hitstun: 20, blockstun: 12, pushBlock: 165, hitstop: 6,
      pose: 'lk1', cancelTo: ['rk1', 'rk_launch'], sm: 'kick',
      fx: 'med', rageGain: 9
    },
    low_poke: {
      id: 'low_poke', name: 'Low Shin Kick', input: 'D + LK', level: 'low',
      startup: 9, active: 5, recovery: 14, dmg: 52, chip: 3,
      range: 134, hitY: -36, hitH: 44, knockX: 180, knockY: 0,
      hitstun: 17, blockstun: 10, pushBlock: 120, hitstop: 5,
      pose: 'low_poke', cancelTo: ['low_sweep'], sm: 'low',
      fx: 'light', rageGain: 8
    },
    rk1: {
      id: 'rk1', name: 'Roundhouse Kick', input: 'RK (I)', level: 'high',
      startup: 12, active: 6, recovery: 18, dmg: 94, chip: 8,
      range: 156, hitY: -124, hitH: 54, knockX: 540, knockY: -165,
      hitstun: 28, blockstun: 14, pushBlock: 225, hitstop: 9,
      pose: 'rk1', cancelTo: [], sm: 'heavy_kick', wallBounce: true,
      fx: 'heavy', rageGain: 13
    },
    rk_launch: {
      id: 'rk_launch', name: 'Sky Kick', input: '1-2-RK / LK-RK', level: 'high',
      startup: 11, active: 6, recovery: 20, dmg: 90, chip: 7,
      range: 152, hitY: -126, hitH: 64, knockX: 210, knockY: -560,
      hitstun: 36, blockstun: 14, pushBlock: 190, hitstop: 9,
      pose: 'rk_high', cancelTo: [], sm: 'heavy_kick', launch: true,
      fx: 'launch', rageGain: 14
    },
    low_sweep: {
      id: 'low_sweep', name: 'Leg Sweep', input: 'D + RK', level: 'low',
      startup: 13, active: 6, recovery: 22, dmg: 82, chip: 5,
      range: 150, hitY: -28, hitH: 42, knockX: 230, knockY: -290,
      hitstun: 32, blockstun: 14, pushBlock: 160, hitstop: 8,
      pose: 'sweep', cancelTo: [], sm: 'low', knockdown: true,
      fx: 'heavy', rageGain: 12
    },
    air_kick: {
      id: 'air_kick', name: 'Jumping Kick', input: 'Air + K/U/I', level: 'mid',
      startup: 7, active: 14, recovery: 10, dmg: 76, chip: 6,
      range: 140, hitY: -78, hitH: 62, knockX: 300, knockY: -120,
      hitstun: 24, blockstun: 14, pushBlock: 150, hitstop: 7,
      pose: 'air_kick', cancelTo: [], sm: 'kick',
      fx: 'med', rageGain: 10
    },
    throw: {
      id: 'throw', name: 'Command Throw', input: 'L (or LP+RP)', level: 'throw',
      startup: 8, active: 6, recovery: 22, dmg: 145, chip: 0,
      range: 108, hitY: -115, hitH: 90, knockX: 520, knockY: -280,
      hitstun: 46, blockstun: 0, pushBlock: 0, hitstop: 12,
      pose: 'throw_grab', cancelTo: [], sm: 'heavy', knockdown: true,
      fx: 'heavy', rageGain: 16
    },
    rage_art: {
      id: 'rage_art', name: 'Heat / Rage Art', input: 'SPACE (Heat Full)', level: 'mid',
      startup: 14, active: 18, recovery: 20, dmg: 255, chip: 26,
      range: 200, hitY: -112, hitH: 120, knockX: 640, knockY: -320,
      hitstun: 54, blockstun: 18, pushBlock: 280, hitstop: 14,
      pose: 'rage_rush', cancelTo: [], sm: 'rage', wallBounce: true,
      fx: 'rage', rageGain: 0
    }
  };

  IF.MOVE_LIST_DISPLAY = [
    { name: 'Left Jab', cmd: 'J  (LP)', note: 'High · Fast' },
    { name: 'Right Cross', cmd: 'K  (RP)', note: 'Mid · Safe' },
    { name: 'Jab-Jab-Hook', cmd: 'J → J → K', note: 'High-High-Mid · Wall' },
    { name: '1-2-Sky Kick', cmd: 'J → K → I', note: 'Launcher Combo' },
    { name: 'Rising Uppercut', cmd: 'Forward + K', note: 'Mid · Launcher' },
    { name: 'Crouch Upper', cmd: 'S + K', note: 'Mid · Launcher' },
    { name: 'Front Mid Kick', cmd: 'U  (LK)', note: 'Mid · Poke' },
    { name: 'Low Shin Kick', cmd: 'S + U', note: 'Low · Fast' },
    { name: 'Roundhouse Kick', cmd: 'I  (RK)', note: 'High · Wall Splat' },
    { name: 'Leg Sweep', cmd: 'S + I', note: 'Low · Knockdown' },
    { name: 'Double Kick', cmd: 'U → I', note: 'Mid-High · Launcher' },
    { name: 'Command Throw', cmd: 'L  (or J+K)', note: 'Unblockable Grab' },
    { name: 'Heat / Rage Art', cmd: 'Space / O', note: 'Armor Finisher' }
  ];

  IF.getFighterById = function (id) {
    return IF.ROSTER.find(function (f) { return f.id === id; }) || IF.ROSTER[0];
  };
})(window.IronFist);
