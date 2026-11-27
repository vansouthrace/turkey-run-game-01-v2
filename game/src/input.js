/* input.js — keyboard + mouse/touch input. One object, one job:
   remember what the player pressed, and hand the game clean intents. */

const Input = {
  keys: {},
  jumpQueued: false,   /* edge-triggered: consumed by the game loop */
  dashQueued: false,
  duckHeld: false,
  anyPressed: false,
  onFirstGesture: null, /* set by main.js: unlock audio on first input */
  onRestartKey: null,   /* set by main.js: R restarts from an end screen */
  onPauseKey: null,     /* set by main.js: P / Esc toggles pause */
  onMuteKey: null,      /* set by main.js: M toggles mute */

  init() {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys[e.code] = true;
      this.anyPressed = true;
      if (this.onFirstGesture) this.onFirstGesture();
      if (e.code === 'KeyR') { if (this.onRestartKey) this.onRestartKey(); return; }
      if (e.code === 'KeyP' || e.code === 'Escape') { if (this.onPauseKey) this.onPauseKey(); return; }
      if (e.code === 'KeyM') { if (this.onMuteKey) this.onMuteKey(); return; }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.jumpQueued = true;
        e.preventDefault();
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
        this.dashQueued = true;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.duckHeld = true;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.duckHeld = false;
    });

    /* Mouse: clicking the canvas jumps; buttons handle the rest. */
    const canvas = document.getElementById('game');
    canvas.addEventListener('pointerdown', (e) => {
      this.anyPressed = true;
      if (this.onFirstGesture) this.onFirstGesture();
      if (e.button === 0) this.jumpQueued = true;
      if (e.button === 2) this.dashQueued = true;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); });
    };
    bind('btn-jump', () => { this.jumpQueued = true; if (this.onFirstGesture) this.onFirstGesture(); });
    bind('btn-dash', () => { this.dashQueued = true; });
    const duckBtn = document.getElementById('btn-duck');
    if (duckBtn) {
      duckBtn.addEventListener('pointerdown', () => { this.duckHeld = true; });
      duckBtn.addEventListener('pointerup', () => { this.duckHeld = false; });
      duckBtn.addEventListener('pointerleave', () => { this.duckHeld = false; });
    }
  },

  consumeJump() { const j = this.jumpQueued; this.jumpQueued = false; return j; },
  consumeDash() { const d = this.dashQueued; this.dashQueued = false; return d; },
  isDucking() { return this.duckHeld || !!this.keys['ArrowDown'] || !!this.keys['KeyS']; },
  pressed(code) { return !!this.keys[code]; },
};
