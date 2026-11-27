/* main.js — game loop, screen state machine, HUD updates and buttons.
   Owns the animation frame; World owns the simulation, Render owns drawing. */

const Game = {
  canvas: null,
  lastTs: 0,
  hudEls: {},
  started: false,
  endShown: false, /* guard: show the end screen exactly once per run */

  init() {
    this.canvas = document.getElementById('game');
    Render.init(this.canvas);
    Input.init();
    Input.onFirstGesture = () => { AudioEngine.ensure(); };
    Input.onRestartKey = () => {
      if (World.state === 'caught' || World.state === 'escaped') this.startRun();
    };
    Input.onPauseKey = () => this.togglePause();
    Input.onMuteKey = () => {
      const m = AudioEngine.toggleMute();
      this.showToast(m ? '🔇 MUTED' : '🔊 SOUND ON');
    };

    this.hudEls = {
      hud: document.getElementById('hud'),
      score: document.getElementById('hud-score'),
      distance: document.getElementById('hud-distance'),
      lives: document.getElementById('hud-lives'),
      stage: document.getElementById('hud-stage'),
      stageFill: document.getElementById('stage-fill'),
      dangerFill: document.getElementById('danger-fill'),
      powers: document.getElementById('hud-powers'),
      banner: document.getElementById('banner'),
      title: document.getElementById('title-screen'),
      end: document.getElementById('end-screen'),
      endKicker: document.getElementById('end-kicker'),
      endTitle: document.getElementById('end-title'),
      endText: document.getElementById('end-text'),
      endStats: document.getElementById('end-stats'),
      pause: document.getElementById('pause-screen'),
    };

    document.getElementById('start-btn').addEventListener('click', () => this.startRun());
    document.getElementById('restart-btn').addEventListener('click', () => this.startRun());
    document.getElementById('resume-btn').addEventListener('click', () => this.togglePause());

    /* Title screen: idle turkey on the farm, farmer lurking behind. */
    World.state = 'title';
    World.reset();
    World.state = 'title';
    World.gap = 120;
    World.farmer.x = World.turkey.x - World.gap - 46;
    this.showTitle();

    /* Screenshot posing (?shot=title|play|end|caught) — see shots.js. */
    Shots.apply();

    requestAnimationFrame((ts) => this.loop(ts));
  },

  startRun() {
    AudioEngine.ensure();
    AudioEngine.gobble();
    AudioEngine.startMusic();
    World.reset();
    this.endShown = false;
    this.hideOverlays();
    this.hudEls.hud.classList.remove('hidden');
    this.started = true;
  },

  showTitle() {
    this.hideOverlays();
    this.hudEls.title.classList.remove('hidden');
    this.hudEls.hud.classList.add('hidden');
  },

  hideOverlays() {
    this.hudEls.title.classList.add('hidden');
    this.hudEls.end.classList.add('hidden');
    this.hudEls.pause.classList.add('hidden');
    this.hudEls.banner.classList.add('hidden');
  },

  togglePause() {
    if (World.state === 'playing') {
      World.prevState = 'playing';
      World.state = 'paused';
      this.hudEls.pause.classList.remove('hidden');
      AudioEngine.stopMusic();
    } else if (World.state === 'paused') {
      World.state = 'playing';
      this.hudEls.pause.classList.add('hidden');
      AudioEngine.startMusic();
    }
  },

  showToast(text) {
    const b = this.hudEls.banner;
    b.innerHTML = '<div class="small">' + text + '</div>';
    b.classList.remove('hidden');
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
    setTimeout(() => { if (World.state === 'playing') b.classList.add('hidden'); }, 1200);
  },

  showEndScreen() {
    if (this.endShown) return;
    this.endShown = true;
    const escaped = World.state === 'escaped';
    this.hudEls.endKicker.textContent = escaped ? 'ESCAPED!' : 'CAUGHT!';
    this.hudEls.endTitle.textContent = escaped
      ? 'FREE AT LAST!'
      : 'DINNER IS SERVED';
    this.hudEls.endText.textContent = escaped
      ? 'You outran Farmer Gus, the oven, the knives and the guard dog — all six stages. The forest is yours, and Thanksgiving is somebody else\u2019s problem now.'
      : (World.endSource === 'farmer'
        ? 'Farmer Gus finally got his hands on you. The oven was already hot.'
        : 'The farm got the better of you this time. Shake off those feathers and run again.');
    const best = Math.max(this.bestScore(), Math.floor(World.score));
    localStorage.setItem('ff-best-score', String(best));
    this.hudEls.endStats.innerHTML =
      '<div class="stat"><b>' + Math.floor(World.score) + '</b><span>SCORE</span></div>' +
      '<div class="stat"><b>' + Math.floor(World.distance) + ' m</b><span>DISTANCE</span></div>' +
      '<div class="stat"><b>' + World.corn + '</b><span>CORN 🌽</span></div>' +
      '<div class="stat"><b>Stage ' + (World.stageIndex + 1) + ' / 6</b><span>REACHED</span></div>' +
      '<div class="stat"><b>' + best + '</b><span>BEST</span></div>';
    this.hudEls.end.classList.remove('hidden');
  },

  bestScore() {
    try { return parseInt(localStorage.getItem('ff-best-score') || '0', 10) || 0; }
    catch (e) { return 0; }
  },

  /* ---- HUD ---- */
  updateHud() {
    const el = this.hudEls;
    el.score.textContent = 'SCORE ' + Math.floor(World.score);
    el.distance.textContent = Math.floor(World.distance) + ' m';
    el.lives.textContent = '♥'.repeat(Math.max(0, World.lives)) +
      '♡'.repeat(Math.max(0, 3 - World.lives));
    const st = World.stage();
    el.stage.textContent = 'STAGE ' + (World.stageIndex + 1) + ' · ' + st.name;
    el.stageFill.style.width =
      (100 * World.stageDistance / TUNING.stageLength).toFixed(1) + '%';
    /* Danger bar: full = Gus is right behind you. */
    const danger = 1 - World.gap / TUNING.maxGap;
    el.dangerFill.style.width = (100 * danger).toFixed(1) + '%';
    const t = World.turkey;
    let icons = '';
    if (t.shield > 0) icons += '🛡️';
    if (t.boost > 0) icons += '🪶';
    if (t.decoy > 0) icons += '🎭';
    if (t.dashCd > 0) icons += '⏳';
    el.powers.textContent = icons;

    /* Stage banner */
    if (World.bannerText && World.bannerTimer > 0) {
      el.banner.innerHTML =
        '<div class="big">' + World.bannerText.big + '</div>' +
        '<div class="small">' + World.bannerText.small + '</div>';
      el.banner.classList.remove('hidden');
    } else {
      el.banner.classList.add('hidden');
    }
  },

  /* ---- frame loop (delta-time) ---- */
  loop(ts) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000 || 0.016));
    this.lastTs = ts;

    /* The end screen must appear whenever a run ends, however the run
       ended — even if the state changed outside the playing branch. */
    if ((World.state === 'caught' || World.state === 'escaped') && !this.endShown) {
      this.showEndScreen();
    }

    if (World.state === 'playing') {
      if (Input.consumeJump()) World.tryJump();
      if (Input.consumeDash()) World.tryDash();
      Shots.autopilotStep();
      World.update(dt);
      if (World.state === 'caught' || World.state === 'escaped') {
        this.showEndScreen();
      }
    } else if (World.state === 'title') {
      /* Idle animation on the title screen: turkey bobs, farmer paces. */
      World.time += dt;
      World.turkey.runPhase += dt * 2;
      World.farmer.runPhase += dt * 3;
      World.farmer.x = World.turkey.x - World.gap - 46 + Math.sin(World.time * 0.8) * 8;
      for (const c of World.clouds) {
        c.x -= c.v * dt;
        if (c.x < -90) { c.x = VIEW_W + 60; c.y = rand(30, 150); }
      }
      if (Input.consumeJump() || Input.pressed('Enter')) {
        /* Jump / click / Enter on the title screen starts the run.
           (M, P and R deliberately do NOT start it.) */
        Input.anyPressed = false;
        this.startRun();
        return;
      }
    } else if (World.state === 'paused') {
      /* Frozen frame; nothing updates. */
    } else {
      /* End screens: keep particles drifting for a lively backdrop. */
      World.updateParticles(dt);
    }

    if (World.state === 'playing' || World.state === 'paused' ||
        World.state === 'caught' || World.state === 'escaped') {
      this.updateHud();
    }
    Render.draw();
  },
};

window.addEventListener('DOMContentLoaded', () => Game.init());
