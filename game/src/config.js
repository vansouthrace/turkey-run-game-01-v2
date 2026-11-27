/* config.js — every number that tunes Feathered Fugitive lives here:
   canvas size, the 6 stages (name, speed, spawn mix, palette) and tuning. */

/* ---- canvas + world ---- */
const VIEW_W = 960;
const VIEW_H = 540;
const GROUND_Y = 470;

/* ---- the 6 stages: farmyard dawn -> forest freedom ---- */
const STAGES = [
  {
    name: 'FARMYARD DAWN', sub: 'Farmer Gus just lit the oven. RUN!',
    speed: 265, spawnEvery: 1.32,
    mix: { fence: 0.46, hay: 0.28, knife: 0.06, oven: 0.05, dog: 0.00, corn: 0.15 },
    sky: ['#ffd98a', '#ff9e5e', '#c96f3f'], hills: '#8a6b3a', far: '#6d8f4e',
    ground: '#b98a4e', groundDark: '#96692f', accent: '#e2574c',
  },
  {
    name: 'THE BARN', sub: 'Hay bales, hanging tools — and the first flying knives.',
    speed: 300, spawnEvery: 1.12,
    mix: { fence: 0.30, hay: 0.30, knife: 0.15, oven: 0.07, dog: 0.00, corn: 0.15 },
    sky: ['#e8b06a', '#b45a34', '#5e2f1d'], hills: '#5d4326', far: '#4d5a2e',
    ground: '#8a5f30', groundDark: '#6e4a22', accent: '#d8a24a',
  },
  {
    name: 'CORNFIELD CHASE', sub: 'The guard dog is loose. Corn everywhere — grab it!',
    speed: 335, spawnEvery: 0.92,
    mix: { fence: 0.24, hay: 0.22, knife: 0.16, oven: 0.08, dog: 0.14, corn: 0.16 },
    sky: ['#ffe9a0', '#ffb347', '#e08a3c'], hills: '#7d9b3f', far: '#5d7f33',
    ground: '#c99a4a', groundDark: '#a87c33', accent: '#f2c230',
  },
  {
    name: 'ORCHARD DASH', sub: 'Apples fall, knives fly. Keep your feathers on.',
    speed: 370, spawnEvery: 0.84,
    mix: { fence: 0.22, hay: 0.18, knife: 0.24, oven: 0.08, dog: 0.12, corn: 0.16 },
    sky: ['#ffc98a', '#ff8a5e', '#a34a3c'], hills: '#6f7f35', far: '#46602a',
    ground: '#a87c40', groundDark: '#86622c', accent: '#c94f43',
  },
  {
    name: 'FARMHOUSE KITCHEN', sub: 'The oven is HOT and the knives are everywhere.',
    speed: 405, spawnEvery: 0.76,
    mix: { fence: 0.14, hay: 0.12, knife: 0.26, oven: 0.22, dog: 0.10, corn: 0.16 },
    sky: ['#f7c489', '#d97b4a', '#7a3b22'], hills: '#6b4a30', far: '#54331f',
    ground: '#9a6a38', groundDark: '#7c5227', accent: '#ff7a3c',
  },
  {
    name: 'FOREST FREEDOM', sub: 'One last sprint through the pines. Freedom smells like rain.',
    speed: 445, spawnEvery: 0.70,
    mix: { fence: 0.18, hay: 0.14, knife: 0.22, oven: 0.14, dog: 0.16, corn: 0.16 },
    sky: ['#bfe3ff', '#7fb5e0', '#3f7a9e'], hills: '#3f6b4f', far: '#2c5238',
    ground: '#7a8a4a', groundDark: '#5d6e35', accent: '#8fd14f',
  },
];

/* ---- tuning ---- */
const TUNING = {
  gravity: 2350,          /* px / s^2 */
  jumpVelocity: -820,     /* first jump */
  doubleJumpVelocity: -720,
  groundY: 470,           /* ground line in world pixels */
  playerX: 180,           /* turkey's fixed screen x */
  baseGap: 130,           /* farmer gap at run start (px) */
  maxGap: 240,            /* farmer can never fall further back than this */
  catchGap: 6,            /* gap at/below this = caught */
  hitGapLoss: 52,         /* gap lost when an obstacle hits the turkey */
  cornGapGain: 10,        /* gap gained per corn cob */
  dashSpeed: 620,         /* extra scroll speed while dashing */
  dashTime: 0.55,         /* seconds of dash */
  dashCooldown: 2.4,      /* seconds between dashes */
  invulnTime: 1.6,        /* seconds of mercy after a hit */
  shieldTime: 9,          /* apron shield duration (s) */
  boostTime: 5,           /* golden feather duration (s) */
  decoyTime: 6,           /* straw decoy duration (s) */
  stageLength: 380,       /* metres per stage */
  pointsPerMetre: 2,
  cornPoints: 100,
  stageBonus: 500,
};

/* ---- power-up catalogue (id -> display) ---- */
const POWERUPS = {
  corn:   { label: 'Corn',        icon: '🌽', points: 100 },
  feather:{ label: 'Golden Feather — 2× score, speed!', icon: '🪶', points: 150 },
  apron:  { label: 'Apron Shield — blocks one hit!',    icon: '🛡️', points: 150 },
  decoy:  { label: 'Straw Decoy — Gus chases the fake!', icon: '🎭', points: 200 },
};

/* ---- enemy / hazard catalogue (id -> behaviour) ---- */
const HAZARDS = {
  fence: { label: 'Fence',        h: 52,  w: 26, kind: 'ground' },
  hay:   { label: 'Hay bale',     h: 58,  w: 54, kind: 'ground' },
  oven:  { label: 'Hot oven',     h: 96,  w: 74, kind: 'ground' },
  knife: { label: 'Carving knife',h: 18,  w: 56, kind: 'flying' },
  dog:   { label: 'Guard dog',    h: 46,  w: 64, kind: 'chaser' },
};

/* ---- tiny helpers shared by every module ---- */
const STAGE_COUNT = STAGES.length;
const TOTAL_DISTANCE = STAGE_COUNT * TUNING.stageLength;
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }
