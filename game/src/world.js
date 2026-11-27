/* world.js — the simulation: the turkey, the farmer, hazards, power-ups,
   particles, stage progression and collisions. No drawing here. */

const World = {
  /* ---- state ---- */
  state: 'title',           /* title | playing | stageclear | caught | escaped | paused */
  prevState: 'playing',
  time: 0,
  distance: 0,              /* metres run in total */
  stageIndex: 0,
  stageDistance: 0,         /* metres run inside the current stage */
  score: 0,
  corn: 0,
  lives: 3,
  gap: TUNING.baseGap,      /* px between turkey and Farmer Gus */
  speed: 0,                 /* current scroll speed px/s */
  shake: 0,                 /* screen-shake magnitude, decays */
  flash: 0,                 /* red flash alpha after a hit */
  spawnTimer: 0,
  powerTimer: 0,            /* power-up spawn timer */
  bannerTimer: 0,
  bannerText: null,

  /* ---- the turkey ---- */
  turkey: {
    x: TUNING.playerX, y: GROUND_Y, vy: 0,
    w: 54, h: 62, jumps: 0, ducking: false,
    invuln: 0, dash: 0, dashCd: 0,
    shield: 0, boost: 0, decoy: 0,
    runPhase: 0, flap: 0,
  },

  /* ---- the farmer (chaser) ---- */
  farmer: { x: 0, runPhase: 0, angry: 0 },

  /* ---- the guard dog ---- */
  dog: null,                /* {x, y, vy, leapCd} when active, else null */

  hazards: [],              /* {kind, x, y, w, h, passed, bob} */
  pickups: [],              /* {kind, x, y, taken, bob} */
  particles: [],            /* {x, y, vx, vy, life, maxLife, size, color, kind} */
  floaters: [],             /* {x, y, text, life, color} */
  clouds: [],               /* parallax clouds {x, y, s, v} */
  scenery: [],              /* parallax props {x, kind} */

  /* ---- lifecycle ---- */
  reset() {
    this.state = 'playing';
    this.time = 0; this.distance = 0;
    this.stageIndex = 0; this.stageDistance = 0;
    this.score = 0; this.corn = 0; this.lives = 3;
    this.gap = TUNING.baseGap;
    this.shake = 0; this.flash = 0;
    this.spawnTimer = 0.9; this.powerTimer = 4;
    this.bannerTimer = 0; this.bannerText = null;
    const t = this.turkey;
    t.y = GROUND_Y; t.vy = 0; t.jumps = 0; t.ducking = false;
    t.invuln = 0; t.dash = 0; t.dashCd = 0;
    t.shield = 0; t.boost = 0; t.decoy = 0; t.runPhase = 0; t.flap = 0;
    this.farmer.x = t.x - this.gap; this.farmer.runPhase = 0; this.farmer.angry = 0;
    this.dog = null;
    this.hazards = []; this.pickups = []; this.particles = []; this.floaters = [];
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({ x: rand(0, VIEW_W), y: rand(30, 150), s: rand(0.6, 1.4), v: rand(6, 16) });
    }
    this.scenery = [];
    this.showBanner('STAGE 1 · FARMYARD DAWN', 'Farmer Gus just lit the oven. RUN!', 2.2);
  },

  stage() { return STAGES[this.stageIndex]; },

  showBanner(big, small, secs) {
    this.bannerText = { big, small };
    this.bannerTimer = secs || 2;
  },

  /* ---- particles & floating text ---- */
  burst(x, y, n, color, kind) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y,
        vx: rand(-160, 160), vy: rand(-260, -40),
        life: rand(0.4, 0.9), maxLife: 0.9,
        size: rand(3, 8), color,
        kind: kind || 'feather',
      });
    }
  },
  dust(x, y) {
    this.particles.push({
      x: x + rand(-6, 6), y,
      vx: rand(-70, -10), vy: rand(-50, -5),
      life: rand(0.25, 0.5), maxLife: 0.5,
      size: rand(4, 9), color: 'rgba(210,180,130,0.55)', kind: 'dust',
    });
  },
  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 1.1, color: color || '#ffe9a8' });
  },

  /* ---- spawning ---- */
  pickFromMix(mix) {
    let r = Math.random(), acc = 0;
    for (const k of Object.keys(mix)) { acc += mix[k]; if (r <= acc) return k; }
    return 'fence';
  },

  spawnHazard() {
    const st = this.stage();
    const kind = this.pickFromMix(st.mix);
    const def = HAZARDS[kind];
    const x = VIEW_W + rand(40, 160);
    if (kind === 'knife') {
      /* Flying carving knife at head height — duck under it! */
      this.hazards.push({
        kind, x, y: GROUND_Y - rand(58, 92), w: def.w, h: def.h,
        passed: false, bob: rand(0, 6.28), spin: rand(2.5, 4.5),
      });
      AudioEngine.knifeWhoosh();
      return;
    }
    if (kind === 'dog') {
      if (!this.dog) {
        this.dog = { x: VIEW_W + 60, y: GROUND_Y, vy: 0, leapCd: rand(0.6, 1.2), runPhase: 0 };
        AudioEngine.bark();
      }
      return;
    }
    if (kind === 'corn') { this.spawnPickup('corn', x); return; }
    this.hazards.push({
      kind, x, y: GROUND_Y - def.h, w: def.w, h: def.h,
      passed: false, bob: 0, spin: 0,
    });
  },

  spawnPickup(kind, x) {
    const px = x || VIEW_W + rand(60, 200);
    const kinds = kind ? [kind] : ['corn', 'corn', 'corn', 'feather', 'apron', 'decoy'];
    const k = kinds[Math.floor(Math.random() * kinds.length)];
    this.pickups.push({
      kind: k, x: px, y: GROUND_Y - rand(70, 150), taken: false, bob: rand(0, 6.28),
    });
  },

  /* ---- player actions ---- */
  tryJump() {
    const t = this.turkey;
    if (this.state !== 'playing') return;
    if (t.jumps === 0) {
      t.vy = TUNING.jumpVelocity; t.jumps = 1; t.flap = 0.25;
      AudioEngine.jump();
      this.dust(t.x, GROUND_Y);
    } else if (t.jumps === 1) {
      t.vy = TUNING.doubleJumpVelocity; t.jumps = 2; t.flap = 0.3;
      AudioEngine.jump();
      this.burst(t.x, t.y + 30, 5, '#fff3d6', 'feather');
    }
  },

  tryDash() {
    const t = this.turkey;
    if (this.state !== 'playing' || t.dashCd > 0) return;
    t.dash = TUNING.dashTime; t.dashCd = TUNING.dashCooldown;
    this.gap = Math.min(TUNING.maxGap, this.gap + 26);
    AudioEngine.dash();
    this.burst(t.x - 20, t.y + 20, 6, '#ffd23e', 'dust');
  },

  /* ---- damage / catch ---- */
  hurt(source) {
    const t = this.turkey;
    if (t.invuln > 0 || this.state !== 'playing') return;
    if (t.shield > 0) {
      t.shield = 0;
      t.invuln = TUNING.invulnTime;
      this.floater(t.x, t.y - 70, 'SHIELD SAVED YOU!', '#9fd8ff');
      AudioEngine.power();
      this.burst(t.x, t.y, 10, '#9fd8ff', 'feather');
      return;
    }
    this.lives -= 1;
    this.gap = Math.max(30, this.gap - TUNING.hitGapLoss);
    this.shake = 14; this.flash = 0.55;
    t.invuln = TUNING.invulnTime;
    AudioEngine.hit();
    this.burst(t.x, t.y, 14, '#ffffff', 'feather');
    this.burst(t.x, t.y, 8, '#e2574c', 'feather');
    this.floater(t.x, t.y - 70, source === 'farmer' ? 'CAUGHT BY GUS!' : 'OUCH!', '#ff8f9e');
    if (this.lives <= 0) this.endRun(false, source);
  },

  caughtByFarmer() {
    this.farmer.angry = 1;
    AudioEngine.caught();
    this.hurt('farmer');
    if (this.state === 'playing') {
      /* Survived the grab (a life left): Gus shoves the turkey forward. */
      this.gap = 110;
      this.turkey.x = TUNING.playerX;
    }
  },

  endRun(escaped, source) {
    if (escaped) {
      this.state = 'escaped';
      this.score += TUNING.stageBonus * 2;
      AudioEngine.escaped();
      AudioEngine.stopMusic();
      this.burst(this.turkey.x, this.turkey.y, 30, '#ffd23e', 'feather');
      this.burst(this.turkey.x, this.turkey.y, 20, '#8fd14f', 'feather');
    } else {
      this.state = 'caught';
      AudioEngine.caught();
      AudioEngine.stopMusic();
    }
    this.endSource = source || '';
  },

  /* ---- per-frame update (delta time) ---- */
  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.4);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    for (const c of this.clouds) {
      c.x -= c.v * dt;
      if (c.x < -90) { c.x = VIEW_W + 60; c.y = rand(30, 150); }
    }
    this.updateParticles(dt);
    if (this.state !== 'playing') return;

    const st = this.stage();
    const t = this.turkey;

    /* speed: stage base, +dash, +boost */
    let speed = st.speed;
    if (t.dash > 0) { speed += TUNING.dashSpeed; t.dash -= dt; }
    if (t.boost > 0) speed *= 1.22;
    this.speed = speed;

    /* distance + score */
    const metres = (speed * dt) / 14;
    this.distance += metres;
    this.stageDistance += metres;
    this.score += metres * TUNING.pointsPerMetre * (t.boost > 0 ? 2 : 1);

    /* stage progression */
    if (this.stageDistance >= TUNING.stageLength) {
      if (this.stageIndex >= STAGE_COUNT - 1) {
        this.endRun(true);
        return;
      }
      this.stageIndex += 1;
      this.stageDistance = 0;
      this.score += TUNING.stageBonus;
      this.gap = Math.min(TUNING.maxGap, this.gap + 40);
      AudioEngine.stageClear();
      const ns = this.stage();
      this.showBanner('STAGE ' + (this.stageIndex + 1) + ' · ' + ns.name, ns.sub, 2.4);
      this.hazards = [];
      this.dog = null;
    }

    /* the farmer: gap shrinks slowly, faster when the turkey is hurt/slow.
       Corn (+10 each) and dashes (+26) are what keep him at bay — the
       gap is a slow dread, not a timer: hits are the real danger. */
    const pressure = 3.5 + this.stageIndex * 0.9 - (t.decoy > 0 ? 22 : 0);
    this.gap -= pressure * dt;
    if (t.boost > 0) this.gap += 14 * dt;
    this.gap = clamp(this.gap, 0, TUNING.maxGap);
    this.farmer.x = t.x - this.gap - 46;
    this.farmer.runPhase += dt * (10 + this.stageIndex);
    if (this.gap <= TUNING.catchGap) this.caughtByFarmer();

    /* turkey physics */
    t.runPhase += dt * (speed / 34);
    if (t.flap > 0) t.flap -= dt;
    if (t.invuln > 0) t.invuln -= dt;
    if (t.dashCd > 0) t.dashCd -= dt;
    if (t.shield > 0) t.shield -= dt;
    if (t.boost > 0) t.boost -= dt;
    if (t.decoy > 0) t.decoy -= dt;
    t.ducking = Input.isDucking() && t.y >= GROUND_Y - 1;
    t.vy += TUNING.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) { t.y = GROUND_Y; t.vy = 0; t.jumps = 0; }
    if (t.y === GROUND_Y && Math.floor(t.runPhase) % 2 === 0 && Math.random() < 0.35) {
      this.dust(t.x - 18, GROUND_Y);
    }

    /* guard dog AI: runs in, leaps at the turkey, gives up and falls back */
    if (this.dog) {
      const d = this.dog;
      d.runPhase += dt * 14;
      d.x -= (speed * 0.55 + 60) * dt; /* dog is faster than the scroll */
      d.leapCd -= dt;
      if (d.leapCd <= 0 && d.x - t.x < 190 && d.x - t.x > 40 && d.y >= GROUND_Y - 1) {
        d.vy = -560; d.leapCd = rand(1.1, 1.8);
        AudioEngine.bark();
      }
      d.vy += TUNING.gravity * dt;
      d.y += d.vy * dt;
      if (d.y >= GROUND_Y) { d.y = GROUND_Y; d.vy = 0; }
      if (d.x < -90) this.dog = null;
      else if (this.overlaps(t, d.x - 28, d.y - 44, 56, 44)) this.hurt('dog');
    }

    /* spawning */
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnHazard();
      this.spawnTimer = st.spawnEvery * rand(0.85, 1.25);
    }
    this.powerTimer -= dt;
    if (this.powerTimer <= 0) {
      this.spawnPickup();
      this.powerTimer = rand(5.5, 8.5);
    }

    /* hazards move + collide */
    for (const h of this.hazards) {
      h.x -= speed * dt;
      h.bob += dt * 6;
      if (h.kind === 'knife') h.y += Math.sin(h.bob) * 22 * dt;
      if (!h.passed && h.x + h.w < t.x - 30) {
        h.passed = true;
        this.score += 25;
        this.floater(t.x + 20, t.y - 60, '+25', '#cfe8ff');
      }
      if (this.hazardHitsTurkey(h)) this.hurt(h.kind);
    }
    this.hazards = this.hazards.filter((h) => h.x > -140);

    /* pickups move + collect */
    for (const p of this.pickups) {
      p.x -= speed * dt;
      p.bob += dt * 5;
      if (!p.taken && this.pickupHitsTurkey(p)) this.collectPickup(p);
    }
    this.pickups = this.pickups.filter((p) => p.x > -80 && !p.taken);
  },

  updateParticles(dt) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'feather' ? 320 : 140) * dt;
      p.vx *= 0.98;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.life -= dt; f.y -= 34 * dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  },

  /* ---- collision helpers ---- */
  turkeyBox() {
    const t = this.turkey;
    const h = t.ducking ? 34 : t.h;
    return { x: t.x - 24, y: t.y - h, w: 48, h };
  },
  overlaps(t, x, y, w, h) {
    const b = this.turkeyBox();
    return b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y;
  },
  hazardHitsTurkey(h) {
    const t = this.turkey;
    if (t.invuln > 0) return false;
    /* A dash burst smashes straight through ground hazards — that's the point of it. */
    if (t.dash > 0 && h.kind !== 'knife') return false;
    if (h.kind === 'knife') {
      /* Knife flies at head height: ducking saves you, jumping into it hurts. */
      if (t.ducking) return false;
      return this.overlaps(t, h.x, h.y - h.h / 2, h.w, h.h);
    }
    if (h.kind === 'oven') {
      /* Ovens are hot on top too: only a clean jump clears them. */
      return this.overlaps(t, h.x + 4, h.y, h.w - 8, h.h);
    }
    return this.overlaps(t, h.x + 3, h.y, h.w - 6, h.h);
  },
  pickupHitsTurkey(p) {
    const t = this.turkey;
    const py = p.y + Math.sin(p.bob) * 6;
    return this.overlaps(t, p.x - 18, py - 18, 36, 36);
  },

  collectPickup(p) {
    p.taken = true;
    const t = this.turkey;
    if (p.kind === 'corn') {
      this.corn += 1;
      this.score += TUNING.cornPoints;
      this.gap = Math.min(TUNING.maxGap, this.gap + TUNING.cornGapGain);
      AudioEngine.pickup();
      this.floater(p.x, p.y - 30, '+100 🌽', '#ffe9a8');
    } else if (p.kind === 'feather') {
      t.boost = TUNING.boostTime;
      this.score += POWERUPS.feather.points;
      AudioEngine.power();
      this.floater(p.x, p.y - 30, 'GOLDEN FEATHER! 2× SCORE', '#ffd23e');
      this.burst(t.x, t.y, 10, '#ffd23e', 'feather');
    } else if (p.kind === 'apron') {
      t.shield = TUNING.shieldTime;
      this.score += POWERUPS.apron.points;
      AudioEngine.power();
      this.floater(p.x, p.y - 30, 'APRON SHIELD!', '#9fd8ff');
    } else if (p.kind === 'decoy') {
      t.decoy = TUNING.decoyTime;
      this.score += POWERUPS.decoy.points;
      AudioEngine.power();
      this.floater(p.x, p.y - 30, 'STRAW DECOY! GUS IS FOOLED', '#e8b4ff');
      this.burst(this.farmer.x, GROUND_Y - 60, 8, '#e8b4ff', 'feather');
    }
  },
};
