/* render.js — everything drawn on the canvas: parallax stage scenery,
   the turkey, Farmer Gus, the guard dog, hazards, pickups, particles
   and floating score text. All art is drawn with canvas paths (no images). */

const Render = {
  ctx: null,
  canvas: null,

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  },

  draw() {
    const ctx = this.ctx;
    const st = World.stage();
    ctx.save();
    if (World.shake > 0) {
      ctx.translate(rand(-World.shake, World.shake) * 0.5, rand(-World.shake, World.shake) * 0.5);
    }
    this.drawSky(ctx, st);
    this.drawScenery(ctx, st);
    this.drawGround(ctx, st);
    this.drawPickups(ctx);
    this.drawHazards(ctx);
    this.drawDog(ctx);
    this.drawFarmer(ctx);
    this.drawTurkey(ctx);
    this.drawParticles(ctx);
    this.drawFloaters(ctx);
    ctx.restore();
    if (World.flash > 0) {
      ctx.fillStyle = 'rgba(255,40,40,' + (World.flash * 0.45).toFixed(3) + ')';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    /* Red edge pulse while Farmer Gus is breathing down the turkey's neck. */
    if (World.state === 'playing' && World.gap < 55) {
      const pulse = 0.10 + 0.10 * Math.sin(World.time * 8);
      const g = ctx.createLinearGradient(0, 0, 140, 0);
      g.addColorStop(0, 'rgba(255,40,40,' + pulse.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,40,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 140, VIEW_H);
    }
    if (World.state === 'title') this.drawTitleBackdrop(ctx);
  },

  /* ---- background ---- */
  drawSky(ctx, st) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, st.sky[0]);
    g.addColorStop(0.55, st.sky[1]);
    g.addColorStop(1, st.sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    /* sun / moon */
    ctx.fillStyle = World.stageIndex >= 4 ? '#fff2c9' : '#fff8d0';
    ctx.beginPath();
    ctx.arc(820, 74, 34, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,208,0.35)';
    ctx.beginPath();
    ctx.arc(820, 74, 48, 0, 6.2832);
    ctx.fill();
    /* clouds */
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const c of World.clouds) this.cloud(ctx, c.x, c.y, c.s);
    /* far hills */
    ctx.fillStyle = st.far;
    ctx.beginPath();
    ctx.moveTo(0, 400);
    for (let x = 0; x <= VIEW_W; x += 60) {
      ctx.lineTo(x, 396 - Math.sin((x + World.distance * 9) * 0.006) * 26);
    }
    ctx.lineTo(VIEW_W, GROUND_Y);
    ctx.lineTo(0, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  },

  cloud(ctx, x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, 20 * s, 0, 6.2832);
    ctx.arc(x + 22 * s, y + 4 * s, 15 * s, 0, 6.2832);
    ctx.arc(x - 22 * s, y + 5 * s, 14 * s, 0, 6.2832);
    ctx.fill();
  },

  drawScenery(ctx, st) {
    /* Parallax props: trees, fences, barns — placed by distance seed. */
    ctx.save();
    const off = (World.distance * 60) % 240;
    for (let i = -1; i < 5; i++) {
      const x = i * 240 - off + 60;
      const kind = (i + Math.floor(World.distance * 60 / 240) + 10) % 3;
      if (kind === 0) this.tree(ctx, x, GROUND_Y, st);
      else if (kind === 1) this.barn(ctx, x, GROUND_Y, st);
      else this.fenceRow(ctx, x, GROUND_Y, st);
    }
    ctx.restore();
  },

  tree(ctx, x, groundY, st) {
    ctx.fillStyle = '#6b4a26';
    ctx.fillRect(x - 5, groundY - 70, 10, 70);
    ctx.fillStyle = st.far;
    ctx.beginPath();
    ctx.arc(x, groundY - 88, 30, 0, 6.2832);
    ctx.arc(x - 22, groundY - 66, 20, 0, 6.2832);
    ctx.arc(x + 22, groundY - 66, 20, 0, 6.2832);
    ctx.fill();
  },

  barn(ctx, x, groundY, st) {
    ctx.fillStyle = '#8a3b22';
    ctx.fillRect(x - 55, groundY - 92, 110, 92);
    ctx.fillStyle = '#6e2d18';
    ctx.beginPath();
    ctx.moveTo(x - 62, groundY - 92);
    ctx.lineTo(x, groundY - 128);
    ctx.lineTo(x + 62, groundY - 92);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8d8a8';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 18, groundY - 52, 36, 52);
    ctx.beginPath();
    ctx.moveTo(x - 18, groundY - 52); ctx.lineTo(x + 18, groundY);
    ctx.moveTo(x + 18, groundY - 52); ctx.lineTo(x - 18, groundY);
    ctx.stroke();
  },

  fenceRow(ctx, x, groundY, st) {
    ctx.strokeStyle = '#7a5a30';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 40, groundY - 34); ctx.lineTo(x + 40, groundY - 34);
    ctx.moveTo(x - 40, groundY - 18); ctx.lineTo(x + 40, groundY - 18);
    ctx.stroke();
    ctx.fillStyle = '#7a5a30';
    ctx.fillRect(x - 42, groundY - 44, 7, 44);
    ctx.fillRect(x + 35, groundY - 44, 7, 44);
  },

  drawGround(ctx, st) {
    ctx.fillStyle = st.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = st.groundDark;
    ctx.fillRect(0, GROUND_Y, VIEW_W, 8);
    /* moving dirt speckles */
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    const off = (World.distance * 60) % 46;
    for (let x = -off; x < VIEW_W; x += 46) {
      ctx.fillRect(x, GROUND_Y + 22, 14, 4);
      ctx.fillRect(x + 20, GROUND_Y + 46, 10, 4);
    }
  },

  /* ---- actors ---- */
  drawTurkey(ctx) {
    const t = World.turkey;
    if (t.invuln > 0 && Math.floor(World.time * 14) % 2 === 0) return; /* blink */
    ctx.save();
    ctx.translate(t.x, t.y);
    /* Soft warm halo so the brown turkey never melts into a brown barn. */
    const halo = ctx.createRadialGradient(0, -28, 6, 0, -28, 62);
    halo.addColorStop(0, 'rgba(255,240,200,0.34)');
    halo.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -28, 62, 0, 6.2832);
    ctx.fill();
    const squash = t.y >= GROUND_Y - 1 ? 1 + Math.sin(t.runPhase * 2) * 0.04 : 1;
    ctx.scale(1, squash);
    if (t.ducking) ctx.scale(1.25, 0.62);

    /* tail feathers (fanned) */
    ctx.fillStyle = '#8a5a2e';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.beginPath();
      ctx.ellipse(-26, -34, 7, 22, 0, 0, 6.2832);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#c98a3e';
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.rotate(i * 0.3);
      ctx.beginPath();
      ctx.ellipse(-24, -30, 5, 17, 0, 0, 6.2832);
      ctx.fill();
      ctx.restore();
    }
    /* body */
    ctx.fillStyle = '#6e4423';
    ctx.beginPath();
    ctx.ellipse(0, -26, 24, 26, 0, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = '#8a5a2e';
    ctx.beginPath();
    ctx.ellipse(2, -22, 17, 18, 0, 0, 6.2832);
    ctx.fill();
    /* wing (flaps when jumping) */
    const flap = t.flap > 0 ? -0.9 : Math.sin(t.runPhase * 2) * 0.25;
    ctx.save();
    ctx.translate(-4, -28);
    ctx.rotate(flap);
    ctx.fillStyle = '#a8703a';
    ctx.beginPath();
    ctx.ellipse(-12, 0, 16, 9, -0.4, 0, 6.2832);
    ctx.fill();
    ctx.restore();
    /* head + beak + wattle */
    ctx.fillStyle = '#7a4a2a';
    ctx.beginPath();
    ctx.arc(20, -56, 13, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = '#e2574c';
    ctx.beginPath();
    ctx.arc(24, -46, 5, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(30, -58); ctx.lineTo(44, -54); ctx.lineTo(30, -50);
    ctx.closePath();
    ctx.fill();
    /* eye */
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(23, -60, 4.5, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath(); ctx.arc(24, -60, 2.2, 0, 6.2832); ctx.fill();
    /* legs */
    const legSwing = t.y >= GROUND_Y - 1 ? Math.sin(t.runPhase * 2) * 8 : 4;
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -6); ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(8, -6); ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    /* shield ring */
    if (t.shield > 0) {
      ctx.strokeStyle = 'rgba(159,216,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -30, 46 + Math.sin(World.time * 5) * 3, 0, 6.2832);
      ctx.stroke();
    }
    /* boost glow */
    if (t.boost > 0) {
      ctx.strokeStyle = 'rgba(255,210,62,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -30, 40, 0, 6.2832);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawFarmer(ctx) {
    const f = World.farmer;
    const x = f.x;
    if (x < -80) return;
    ctx.save();
    ctx.translate(x, GROUND_Y);
    const swing = Math.sin(f.runPhase * 2) * 9;
    /* legs */
    ctx.strokeStyle = '#3a4a6b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-4, -52); ctx.lineTo(-4 + swing, 0);
    ctx.moveTo(6, -52); ctx.lineTo(6 - swing, 0);
    ctx.stroke();
    /* body: red flannel shirt + overalls */
    ctx.fillStyle = '#c94f43';
    ctx.fillRect(-16, -96, 32, 46);
    ctx.fillStyle = '#3a4a6b';
    ctx.fillRect(-14, -62, 28, 14);
    /* arms pumping */
    ctx.strokeStyle = '#c94f43';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(12, -88); ctx.lineTo(26, -70 - swing * 0.5);
    ctx.moveTo(-12, -88); ctx.lineTo(-24, -70 + swing * 0.5);
    ctx.stroke();
    /* head + straw hat */
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(0, -108, 13, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.fillRect(-20, -122, 40, 5);
    ctx.beginPath();
    ctx.ellipse(0, -122, 12, 7, 0, 3.1416, 0);
    ctx.fill();
    /* angry brows when close */
    if (World.gap < 60) {
      ctx.strokeStyle = '#1c1c1c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -114); ctx.lineTo(-2, -111);
      ctx.moveTo(8, -114); ctx.lineTo(2, -111);
      ctx.stroke();
    }
    /* "!" when very close */
    if (World.gap < 40) {
      ctx.fillStyle = '#ff4d4d';
      ctx.font = '900 26px Trebuchet MS, sans-serif';
      ctx.fillText('!', 14, -128);
    }
    ctx.restore();
  },

  drawDog(ctx) {
    const d = World.dog;
    if (!d) return;
    ctx.save();
    ctx.translate(d.x, d.y);
    const swing = Math.sin(d.runPhase * 2) * 7;
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-16, -20); ctx.lineTo(-16 + swing, 0);
    ctx.moveTo(16, -20); ctx.lineTo(16 - swing, 0);
    ctx.stroke();
    /* body */
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath();
    ctx.ellipse(0, -26, 30, 16, 0, 0, 6.2832);
    ctx.fill();
    /* tail */
    ctx.strokeStyle = '#7a4a26';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-28, -34);
    ctx.quadraticCurveTo(-40, -48, -34, -56);
    ctx.stroke();
    /* head + ears + snout */
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath(); ctx.arc(30, -38, 12, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath();
    ctx.moveTo(22, -48); ctx.lineTo(26, -60); ctx.lineTo(30, -48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath(); ctx.ellipse(42, -34, 8, 5, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath(); ctx.arc(33, -40, 2, 0, 6.2832); ctx.fill();
    ctx.restore();
  },

  drawHazards(ctx) {
    for (const h of World.hazards) {
      if (h.kind === 'fence') this.drawFenceHazard(ctx, h);
      else if (h.kind === 'hay') this.drawHay(ctx, h);
      else if (h.kind === 'oven') this.drawOven(ctx, h);
      else if (h.kind === 'knife') this.drawKnife(ctx, h);
    }
  },

  drawFenceHazard(ctx, h) {
    ctx.fillStyle = '#7a5a30';
    ctx.fillRect(h.x, h.y, 6, h.h);
    ctx.fillRect(h.x + h.w - 6, h.y, 6, h.h);
    ctx.fillRect(h.x, h.y + 10, h.w, 7);
    ctx.fillRect(h.x, h.y + 30, h.w, 7);
  },

  drawHay(ctx, h) {
    ctx.fillStyle = '#d8a24a';
    ctx.beginPath();
    ctx.arc(h.x + h.w / 2, h.y + h.h / 2, h.w / 2, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = '#a87c33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(h.x + h.w / 2, h.y + h.h / 2, h.w / 2 - 6, 0, 6.2832);
    ctx.stroke();
    ctx.strokeStyle = '#b98a3a';
    ctx.beginPath();
    ctx.moveTo(h.x + 8, h.y + 14); ctx.lineTo(h.x + h.w - 8, h.y + 20);
    ctx.moveTo(h.x + 6, h.y + 34); ctx.lineTo(h.x + h.w - 6, h.y + 28);
    ctx.stroke();
  },

  drawOven(ctx, h) {
    /* A hot farmhouse oven, door glowing, heat shimmer above it. */
    ctx.fillStyle = '#3c3c44';
    ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.fillStyle = '#565660';
    ctx.fillRect(h.x, h.y, h.w, 12);
    ctx.fillStyle = '#ff7a3c';
    ctx.fillRect(h.x + 10, h.y + 26, h.w - 20, 34);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(h.x + 14, h.y + 30, h.w - 28, 12);
    ctx.fillStyle = '#2a2a30';
    ctx.fillRect(h.x + 10, h.y + 68, h.w - 20, 6);
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.arc(h.x + h.w / 2, h.y + 80, 4, 0, 6.2832);
    ctx.fill();
    /* heat shimmer */
    ctx.strokeStyle = 'rgba(255,122,60,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const hx = h.x + 14 + i * 22;
      ctx.beginPath();
      ctx.moveTo(hx, h.y - 4);
      ctx.quadraticCurveTo(hx + 5, h.y - 14, hx, h.y - 24);
      ctx.stroke();
    }
  },

  drawKnife(ctx, h) {
    ctx.save();
    ctx.translate(h.x + h.w / 2, h.y);
    ctx.rotate(Math.sin(h.bob) * 0.5);
    /* blade */
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(-26, -6); ctx.lineTo(14, -6); ctx.lineTo(28, 0); ctx.lineTo(14, 6); ctx.lineTo(-26, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b9c4d0';
    ctx.beginPath();
    ctx.moveTo(-26, 0); ctx.lineTo(14, 0); ctx.lineTo(28, 0); ctx.lineTo(14, 6); ctx.lineTo(-26, 6);
    ctx.closePath();
    ctx.fill();
    /* handle */
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-34, -7, 12, 14);
    ctx.restore();
    /* motion streak */
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(h.x + h.w + 6, h.y - 4);
    ctx.lineTo(h.x + h.w + 34, h.y - 4);
    ctx.moveTo(h.x + h.w + 6, h.y + 4);
    ctx.lineTo(h.x + h.w + 26, h.y + 4);
    ctx.stroke();
  },

  drawPickups(ctx) {
    for (const p of World.pickups) {
      const y = p.y + Math.sin(p.bob) * 6;
      if (p.kind === 'corn') this.drawCorn(ctx, p.x, y);
      else if (p.kind === 'feather') this.drawFeather(ctx, p.x, y);
      else if (p.kind === 'apron') this.drawApron(ctx, p.x, y);
      else if (p.kind === 'decoy') this.drawDecoy(ctx, p.x, y);
    }
  },

  drawCorn(ctx, x, y) {
    ctx.fillStyle = 'rgba(255,210,62,0.35)';
    ctx.beginPath(); ctx.arc(x, y, 22, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.ellipse(x, y, 10, 16, 0.3, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = '#f2b705';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(x + i * 6 - 2, y - 12, 4, 24);
    }
    ctx.fillStyle = '#7fae4a';
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 12); ctx.lineTo(x - 14, y + 24); ctx.lineTo(x + 2, y + 18);
    ctx.closePath();
    ctx.fill();
  },

  drawFeather(ctx, x, y) {
    ctx.fillStyle = 'rgba(255,210,62,0.4)';
    ctx.beginPath(); ctx.arc(x, y, 24, 0, 6.2832); ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.6);
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 18, 0, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 20); ctx.stroke();
    ctx.restore();
  },

  drawApron(ctx, x, y) {
    ctx.fillStyle = 'rgba(159,216,255,0.4)';
    ctx.beginPath(); ctx.arc(x, y, 24, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 14); ctx.lineTo(x + 12, y - 14);
    ctx.lineTo(x + 16, y + 14); ctx.lineTo(x - 16, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c94f43';
    ctx.fillRect(x - 12, y - 2, 24, 4);
    ctx.fillStyle = '#c94f43';
    ctx.beginPath(); ctx.arc(x, y + 6, 4, 0, 6.2832); ctx.fill();
  },

  drawDecoy(ctx, x, y) {
    /* A little straw turkey — Gus can't tell it from the real thing. */
    ctx.fillStyle = 'rgba(232,180,255,0.4)';
    ctx.beginPath(); ctx.arc(x, y, 24, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#d8b25e';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 14, 12, 0, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 12, y - 8, 7, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(x + 18, y - 10); ctx.lineTo(x + 26, y - 7); ctx.lineTo(x + 18, y - 4);
    ctx.closePath();
    ctx.fill();
  },

  drawParticles(ctx) {
    for (const p of World.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.kind === 'feather') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, 6.2832);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, 6.2832);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  },

  drawFloaters(ctx) {
    ctx.font = '900 16px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    for (const f of World.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  },

  drawTitleBackdrop(ctx) {
    /* A soft vignette behind the title panel so the panel text pops. */
    const g = ctx.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, 120, VIEW_W / 2, VIEW_H / 2, 480);
    g.addColorStop(0, 'rgba(20,10,2,0)');
    g.addColorStop(1, 'rgba(20,10,2,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  },
};
