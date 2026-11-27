/* shots.js — screenshot posing. Reads ?shot= from the URL and stages the
   game into a photogenic state so real renders can be captured with a
   headless browser. Normal players never pass ?shot=, so this never
   affects real gameplay. */

const Shots = {
  apply() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (!shot) return;

    if (shot === 'title') {
      /* Title screen: idle farm scene, turkey + farmer visible. */
      World.state = 'title';
      World.gap = 120;
      World.farmer.x = World.turkey.x - World.gap - 46;
      Game.showTitle();
      return;
    }

    if (shot === 'play') {
      /* Mid-run, stage 3 (Cornfield), hazards + power-ups on screen.
         Hazards sit far right so they are still in frame when the
         screenshot lands ~1s after load; the farmer is pulled close
         enough to be fully visible at the left edge. */
      World.reset();
      World.stageIndex = 2;
      World.stageDistance = 190;
      World.distance = 2 * TUNING.stageLength + 190;
      World.score = 2450;
      World.corn = 12;
      World.lives = 3;
      World.gap = 105;
      World.farmer.x = World.turkey.x - World.gap - 46;
      World.spawnTimer = 2.5;
      World.turkey.boost = 3.2;
      World.turkey.y = GROUND_Y - 60;
      World.turkey.vy = -60;
      World.turkey.jumps = 1;
      World.turkey.flap = 0.3;
      World.hazards = [
        { kind: 'oven', x: 800, y: GROUND_Y - 96, w: 74, h: 96, passed: false, bob: 0, spin: 0 },
        { kind: 'knife', x: 960, y: GROUND_Y - 78, w: 56, h: 18, passed: false, bob: 1.2, spin: 3.5 },
        { kind: 'hay', x: 640, y: GROUND_Y - 58, w: 54, h: 58, passed: false, bob: 0, spin: 0 },
        { kind: 'fence', x: 1120, y: GROUND_Y - 52, w: 26, h: 52, passed: false, bob: 0, spin: 0 },
      ];
      World.dog = { x: 880, y: GROUND_Y - 40, vy: -220, leapCd: 1.2, runPhase: 2 };
      World.pickups = [
        { kind: 'corn', x: 680, y: GROUND_Y - 120, taken: false, bob: 0.5 },
        { kind: 'corn', x: 730, y: GROUND_Y - 100, taken: false, bob: 1.1 },
        { kind: 'feather', x: 830, y: GROUND_Y - 160, taken: false, bob: 2.0 },
      ];
      World.burst(World.turkey.x, World.turkey.y, 6, '#fff3d6', 'feather');
      World.floater(350, GROUND_Y - 160, '+100 🌽', '#ffe9a8');
      World.bannerText = null;
      World.bannerTimer = 0;
      Game.hideOverlays();
      Game.hudEls.hud.classList.remove('hidden');
      /* Autopilot: the turkey jumps on its own so the posed run survives. */
      Shots.autopilot = true;
      return;
    }

    if (shot === 'end' || shot === 'escaped') {
      /* Escaped end screen over a forest backdrop. */
      World.reset();
      World.state = 'escaped';
      World.stageIndex = 5;
      World.stageDistance = TUNING.stageLength;
      World.distance = TOTAL_DISTANCE;
      World.score = 12840;
      World.corn = 31;
      World.lives = 2;
      World.burst(World.turkey.x, World.turkey.y, 24, '#ffd23e', 'feather');
      Game.hideOverlays();
      Game.hudEls.hud.classList.remove('hidden');
      Game.showEndScreen();
      return;
    }

    if (shot === 'caught') {
      /* Caught end screen: Gus has the turkey, oven glowing behind. */
      World.reset();
      World.state = 'caught';
      World.endSource = 'farmer';
      World.stageIndex = 4;
      World.stageDistance = 210;
      World.distance = 4 * TUNING.stageLength + 210;
      World.score = 7310;
      World.corn = 18;
      World.lives = 0;
      World.gap = 40;
      World.turkey.invuln = 0; /* no blink — the caught turkey must be seen */
      World.farmer.x = World.turkey.x - World.gap - 46;
      World.hazards = [
        { kind: 'oven', x: 700, y: GROUND_Y - 96, w: 74, h: 96, passed: false, bob: 0, spin: 0 },
        { kind: 'knife', x: 850, y: GROUND_Y - 70, w: 56, h: 18, passed: false, bob: 0.8, spin: 3 },
      ];
      Game.hideOverlays();
      Game.hudEls.hud.classList.remove('hidden');
      Game.showEndScreen();
      return;
    }
  },

  autopilot: false,

  /* Called from the game loop while a posed play shot is running. */
  autopilotStep() {
    if (!this.autopilot || World.state !== 'playing') return;
    const t = World.turkey;
    for (const h of World.hazards) {
      const dx = h.x - t.x;
      if (dx > 0 && dx < 170 && t.y >= GROUND_Y - 1 && h.kind !== 'knife') {
        World.tryJump();
        return;
      }
      if (h.kind === 'knife' && dx > 0 && dx < 150) {
        /* Knives fly at head height — stay grounded and let them pass. */
        return;
      }
    }
    if (World.dog && World.dog.x - t.x > 0 && World.dog.x - t.x < 170 &&
        t.y >= GROUND_Y - 1) {
      World.tryJump();
    }
  },
};
