// First-Person 360° Photorealistic Circular Endoscope Engine for "黄金矿工"

class EarMinerEngine {
  constructor(canvas, audio, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.cb = callbacks || {};

    this.S = CanalGeometry.SIZE;
    this.CX = CanalGeometry.CX;
    this.CY = CanalGeometry.CY;
    this.TCX = CanalGeometry.TUNNEL_CX;
    this.TCY = CanalGeometry.TUNNEL_CY;

    this.tool = 'scoop';
    this.lightMode = 0; // 0: natural warm LED, 1: crisp clinical white, 2: golden amber

    this.pointer = { x: this.TCX, y: this.TCY + 75, down: false, inside: false };
    this.toolPos = { x: this.TCX, y: this.TCY + 75, vx: 0, vy: 0 };
    this.jawOpen = 1.0;
    this.grabbedWax = null;
    this.grabbedHair = null;
    this.grabOffset = { x: 0, y: 0 };
    this.scoopedWax = null;
    this.swabDirty = 0; // 0..1 cotton swab tip turns golden as it wipes ear oil!

    this.level = null;
    this.waxes = [];
    this.coarseHairs = [];
    this.oilStains = [];
    this.extractedList = [];
    this.initialTotalWeight = 1;
    this.extractedWeight = 0;
    this.coinsEarned = 0;
    this.comfort = 100;
    this.mood = 'calm'; // 'calm' | 'enjoy' | 'ecstatic' | 'ouch' | 'fail'
    this.moodTimer = 0;
    this.completed = false;
    this.failed = false;

    this.time = 0;
    this.shake = 0;
    this.particles = [];
    this.droplets = [];
    this.floatingTexts = [];
    this.wallBlushes = [];
    this.lastDropEmit = 0;
    this.lastHintTime = 0;
    this.wallBumpCooldown = 0;
    this.extractGraceTimer = 0;
    this.touchSettleGrace = 0;
    this.isTouchActive = false;
    this.touchRaw = { x: this.TCX, y: this.TCY + 75 };
    this.smoothSpeed = 0;
    this.forceLevel = 0; // 0..1 live hand force indicator for user control

    // Generate live swaying rim hairs around the 360° canal entrance
    this.rimHairs = this._generateRimHairs();

    // Bake photorealistic circular ear canal base & foreground flesh overlay onto offscreen canvases
    this.bgCanvas = this._bakeTunnelBase();
    this.fgFleshCanvas = this._bakeForegroundFleshOverhang();

    this._raf = null;
    this._lastTs = 0;
    this._bindEvents();
  }

  _generateRimHairs() {
    const hairs = [];
    const count = 115;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
      // More dense on lower & side rims just like real endoscope shots
      const isTopDense = Math.sin(a) < -0.55;
      if (isTopDense && Math.random() < 0.45) continue;
      const r = CanalGeometry.CANAL_R - 4 + Math.random() * 24;
      const bx = this.TCX + Math.cos(a) * r;
      const by = this.TCY + Math.sin(a) * r;
      const len = 12 + Math.random() * 22;
      const inwardAngle = a + Math.PI + (Math.random() - 0.5) * 0.65;
      hairs.push({
        x: bx,
        y: by,
        len,
        baseAngle: inwardAngle,
        bend: 0,
        vBend: 0,
        shiny: Math.random() < 0.45,
        thick: 0.7 + Math.random() * 0.9
      });
    }
    return hairs;
  }

  // Offscreen photorealistic deep ear canal + curved pink walls + glistening rim texture
  _bakeTunnelBase() {
    const c = document.createElement('canvas');
    c.width = this.S;
    c.height = this.S;
    const ctx = c.getContext('2d');

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.CX, this.CY, CanalGeometry.LENS_R, 0, Math.PI * 2);
    ctx.clip();

    // Deep radial ear canal wall perspective gradient (bright luminous pink outside -> deep warm rose core)
    const rad = ctx.createRadialGradient(
      this.TCX,
      this.TCY,
      26,
      this.TCX,
      this.TCY,
      CanalGeometry.LENS_R + 18
    );
    rad.addColorStop(0, '#4f201e');
    rad.addColorStop(0.24, '#873d3a');
    rad.addColorStop(0.45, '#bd645c');
    rad.addColorStop(0.62, '#dc8174');
    rad.addColorStop(0.78, '#ee9b85');
    rad.addColorStop(0.92, '#f6b895');
    rad.addColorStop(1, '#f9cba3');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, this.S, this.S);

    // Subtle concentric organic skin folds tapering down into the dark tunnel
    for (let r = 90; r <= 235; r += 26) {
      ctx.beginPath();
      ctx.arc(this.TCX, this.TCY, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(110, 36, 32, 0.12)';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(this.TCX, this.TCY + 2, r + 3, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 224, 200, 0.11)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Wet specular mucosal streaks radiating along the inner pink tunnel walls
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const r1 = 105 + Math.random() * 75;
      const r2 = r1 + 18 + Math.random() * 34;
      ctx.beginPath();
      ctx.moveTo(this.TCX + Math.cos(a) * r1, this.TCY + Math.sin(a) * r1);
      ctx.lineTo(this.TCX + Math.cos(a) * r2, this.TCY + Math.sin(a) * r2);
      ctx.strokeStyle = `rgba(255, 238, 224, ${0.04 + Math.random() * 0.08})`;
      ctx.lineWidth = 2 + Math.random() * 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Organic fine skin micro-pores & glistening dry rim flecks around the tunnel collar
    for (let i = 0; i < 320; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = CanalGeometry.CANAL_R - 18 + (Math.random() - 0.35) * 44;
      const px = this.TCX + Math.cos(a) * r;
      const py = this.TCY + Math.sin(a) * r;
      const isGlint = Math.random() < 0.38;
      ctx.beginPath();
      ctx.arc(px, py, isGlint ? 0.9 + Math.random() * 1.6 : 1.2 + Math.random() * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = isGlint
        ? `rgba(255, 250, 238, ${0.25 + Math.random() * 0.45})`
        : `rgba(182, 146, 98, ${0.14 + Math.random() * 0.22})`;
      ctx.fill();
    }

    ctx.restore();
    return c;
  }

  // Soft out-of-focus foreground fleshy ear opening overhang (upper bright peach lobe + rosy lower rim)
  _bakeForegroundFleshOverhang() {
    const c = document.createElement('canvas');
    c.width = this.S;
    c.height = this.S;
    const ctx = c.getContext('2d');

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.CX, this.CY, CanalGeometry.LENS_R, 0, Math.PI * 2);
    ctx.clip();

    // Thick luminous upper skin overhang (matches the bright creamy-peach top third of real endoscope footage!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.S, 0);
    ctx.lineTo(this.S, 238);
    ctx.bezierCurveTo(this.S * 0.72, 192, this.S * 0.32, 198, 0, 252);
    ctx.closePath();

    const topGrad = ctx.createRadialGradient(this.CX - 10, 96, 20, this.CX, 150, 270);
    topGrad.addColorStop(0, '#ffd4a6');
    topGrad.addColorStop(0.45, '#f6b189');
    topGrad.addColorStop(0.82, '#e48d78');
    topGrad.addColorStop(1, 'rgba(218, 122, 108, 0.94)');
    ctx.fillStyle = topGrad;
    ctx.shadowColor = 'rgba(92, 28, 22, 0.45)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fill();

    // Creamy bright LED bounce highlight on the upper skin curve
    const topHi = ctx.createRadialGradient(this.CX - 22, 118, 10, this.CX - 10, 125, 165);
    topHi.addColorStop(0, 'rgba(255, 248, 232, 0.48)');
    topHi.addColorStop(0.6, 'rgba(255, 226, 192, 0.14)');
    topHi.addColorStop(1, 'rgba(255, 220, 180, 0)');
    ctx.fillStyle = topHi;
    ctx.fillRect(0, 0, this.S, 240);
    ctx.restore();

    // Soft rosy fleshy lower-left & lower-right cheek/canal rim frame
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.CX, this.CY, CanalGeometry.LENS_R + 4, 0, Math.PI * 2);
    ctx.arc(this.TCX, this.TCY, CanalGeometry.CANAL_R + 12, 0, Math.PI * 2, true);
    ctx.clip('evenodd');

    const rimGrad = ctx.createRadialGradient(
      this.TCX,
      this.TCY,
      CanalGeometry.CANAL_R + 6,
      this.CX,
      this.CY,
      CanalGeometry.LENS_R + 10
    );
    rimGrad.addColorStop(0, 'rgba(212, 112, 100, 0.08)');
    rimGrad.addColorStop(0.32, 'rgba(232, 132, 118, 0.72)');
    rimGrad.addColorStop(0.7, 'rgba(244, 156, 134, 0.94)');
    rimGrad.addColorStop(1, 'rgba(250, 186, 152, 0.98)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, this.S, this.S);
    ctx.restore();

    ctx.restore();
    return c;
  }

  // Bake each earwax piece into a hyper-detailed jagged, layered, flaky macro texture!
  _bakeWaxSprite(w) {
    const pad = 26;
    const bw = Math.ceil((w.rx + pad) * 2);
    const bh = Math.ceil((w.ry + pad) * 2);
    const c = document.createElement('canvas');
    c.width = bw;
    c.height = bh;
    const ctx = c.getContext('2d');
    const ox = bw * 0.5;
    const oy = bh * 0.5;

    ctx.save();
    ctx.translate(ox, oy);

    const traceJagged = (pts) => {
      if (!pts || pts.length < 3) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
    };

    // 1. Base irregular body fill (rich organic 3D shading)
    traceJagged(w.points);
    const bg = ctx.createRadialGradient(
      -w.rx * 0.22,
      -w.ry * 0.28,
      Math.max(2, w.rx * 0.08),
      0,
      0,
      Math.max(w.rx, w.ry) * 1.15
    );
    bg.addColorStop(0, w.palette.hi);
    bg.addColorStop(0.42, w.palette.mid);
    bg.addColorStop(0.8, w.palette.low);
    bg.addColorStop(1, w.palette.dark);
    ctx.fillStyle = bg;
    ctx.fill();

    // 2. Clip inside jagged contour for overlapping flaky strata, crevices, pores & wet glints
    ctx.save();
    ctx.clip();

    // Deep dark shadow cavities tucked inside the wax mass (gives huge 3D craggy realism like the photo!)
    for (const s of w.strata) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      traceJagged(s.pts);
      if (s.shade < 0.3) {
        // Dark hollow oxidized crevice
        ctx.fillStyle = w.palette.dark;
        ctx.globalAlpha = 0.72;
        ctx.fill();
      } else if (s.shade < 0.68) {
        // Overlapping mid-yellow scale with dark drop shadow underneath
        ctx.shadowColor = 'rgba(35, 14, 3, 0.55)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 3;
        ctx.fillStyle = w.palette.mid;
        ctx.globalAlpha = 0.86;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255, 245, 210, 0.35)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      } else {
        // Crisp bright dry top-peeling papery scale!
        ctx.shadowColor = 'rgba(42, 18, 4, 0.5)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 2.5;
        ctx.fillStyle = w.palette.hi;
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = w.palette.low;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sharp dark fracture lines across the crusty surface
    for (const cr of w.cracks) {
      ctx.beginPath();
      ctx.moveTo(cr.x1, cr.y1);
      ctx.quadraticCurveTo(cr.xm, cr.ym, cr.x2, cr.y2);
      ctx.strokeStyle = 'rgba(42, 16, 4, 0.62)';
      ctx.lineWidth = cr.w;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Highlight lip along crack edge
      ctx.beginPath();
      ctx.moveTo(cr.x1 + 1, cr.y1 - 1);
      ctx.quadraticCurveTo(cr.xm + 1, cr.ym - 1, cr.x2 + 1, cr.y2 - 1);
      ctx.strokeStyle = 'rgba(255, 248, 222, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Fine organic flaky macro-grain speckles
    const grainCount = Math.min(180, Math.floor((w.rx * w.ry) / 22));
    for (let i = 0; i < grainCount; i++) {
      const gx = (Math.random() - 0.5) * w.rx * 1.9;
      const gy = (Math.random() - 0.5) * w.ry * 1.9;
      const gr = 0.7 + Math.random() * 2.0;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fillStyle =
        Math.random() > 0.45
          ? `rgba(255, 248, 218, ${0.12 + Math.random() * 0.22})`
          : `rgba(54, 22, 6, ${0.14 + Math.random() * 0.22})`;
      ctx.fill();
    }

    // Crisp white wet LED pinpoint reflections (hyper-realistic macro endoscope cue!)
    for (const gl of w.glints) {
      ctx.beginPath();
      ctx.arc(gl.x, gl.y, gl.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 253, 245, 0.62)';
      ctx.fill();
    }

    ctx.restore();

    // 3. Sharp crisp jagged edge rim highlight & dark outline
    traceJagged(w.points);
    ctx.strokeStyle = w.palette.rim;
    ctx.lineWidth = w.type === 'crumb' ? 0.9 : 1.5;
    ctx.stroke();

    ctx.restore();
    w.sprite = c;
    w.spriteOx = ox;
    w.spriteOy = oy;
  }

  _clampInsideLens(x, y) {
    const dx = x - this.CX;
    const dy = y - this.CY;
    const d = Math.hypot(dx, dy);
    const maxR = CanalGeometry.LENS_R - 14;
    if (d > maxR) {
      return { x: this.CX + (dx / d) * maxR, y: this.CY + (dy / d) * maxR };
    }
    return { x, y };
  }

  _bindEvents() {
    const getPos = (e, isTouch) => {
      const rect = this.canvas.getBoundingClientRect();
      const src = isTouch && e.touches && e.touches.length ? e.touches[0] : e;
      const rx = ((src.clientX - rect.left) / rect.width) * this.S;
      const ry = ((src.clientY - rect.top) / rect.height) * this.S;

      if (isTouch) {
        this.touchRaw.x = rx;
        this.touchRaw.y = ry;
        // Shift tool tip above fingertip so finger never blocks view of earwax/eardrum!
        // Smoothly taper offset near very bottom so pulling down into the green safe exit is effortless.
        const bottomTaper = ry > 575 ? Math.max(0.25, 1 - (ry - 575) / 105) : 1;
        return this._clampInsideLens(rx, ry - 48 * bottomTaper);
      }
      return this._clampInsideLens(rx, ry);
    };

    const onDown = (e) => {
      const isTouch = !!(e.touches && e.touches.length);
      e.preventDefault();
      this.audio.ensureInit();
      this.isTouchActive = isTouch;
      const p = getPos(e, isTouch);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointer.inside = true;

      if (isTouch) {
        // Snap tool cleanly onto touched spot with ZERO teleport velocity spike so it never flies through the eardrum!
        this.toolPos.x = p.x;
        this.toolPos.y = p.y;
        this.toolPos.vx = 0;
        this.toolPos.vy = 0;
        this.smoothSpeed = 0;
        this.touchSettleGrace = 0.28;
      }

      this._onToolPress();
    };

    const onMove = (e) => {
      const isTouch = !!(e.touches && e.touches.length);
      if (isTouch) this.isTouchActive = true;
      const p = getPos(e, isTouch);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.inside = true;
    };

    const onUp = () => {
      if (this.pointer.down) {
        this.pointer.down = false;
        this._onToolRelease();
      }
    };

    const onLeave = () => {
      this.pointer.inside = false;
      if (this.pointer.down && !this.isTouchActive) {
        this.pointer.down = false;
        this._onToolRelease();
      }
    };

    this.canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    this.canvas.addEventListener('mouseleave', onLeave);

    this.canvas.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener(
      'touchmove',
      (e) => {
        if (this.pointer.down) {
          e.preventDefault();
          onMove(e);
        }
      },
      { passive: false }
    );
    window.addEventListener('touchend', onUp);
    window.addEventListener('touchcancel', onUp);
  }

  loadLevel(levelObj) {
    this.level = levelObj;
    const built = levelObj.build();
    this.waxes = Array.isArray(built) ? built : built.waxes || [];
    this.coarseHairs = Array.isArray(built) ? [] : built.coarseHairs || [];
    this.oilStains = Array.isArray(built) ? [] : built.oilStains || [];

    for (const w of this.waxes) {
      this._bakeWaxSprite(w);
    }
    this.extractedList = [];
    this.extractedWeight = 0;
    this.coinsEarned = 0;
    this.initialTotalWeight = Math.max(
      1,
      this.waxes.reduce((sum, w) => sum + w.weightMg, 0)
    );
    this.comfort = 100;
    this.mood = 'calm';
    this.moodTimer = 0;
    this.completed = false;
    this.failed = false;
    this.grabbedWax = null;
    this.grabbedHair = null;
    this.scoopedWax = null;
    this.swabDirty = 0;
    this.particles = [];
    this.droplets = [];
    this.floatingTexts = [];
    this.wallBlushes = [];
    this.extractGraceTimer = 0;
    this.touchSettleGrace = 0;
    this.smoothSpeed = 0;
    this.forceLevel = 0;
    this.audio.setSuctionActive(false);
    this._emitHud();
  }

  setTool(toolName) {
    if (this.tool === toolName) return;
    this._onToolRelease();
    this.tool = toolName;
    this.audio.setSuctionActive(false);
    this.audio.playForcepsClick(false);
  }

  cycleLightMode() {
    this.lightMode = (this.lightMode + 1) % 3;
    return this.lightMode;
  }

  start() {
    if (this._raf) return;
    this._lastTs = performance.now();
    const tick = (ts) => {
      const dt = Math.min(0.035, (ts - this._lastTs) / 1000);
      this._lastTs = ts;
      this.update(dt);
      this.render();
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _hint(msg) {
    const now = performance.now();
    if (now - this.lastHintTime < 2200) return;
    this.lastHintTime = now;
    if (this.cb.onHint) this.cb.onHint(msg);
  }

  _onToolPress() {
    if (this.failed || this.completed) return;
    if (this.tool === 'forceps') {
      this.audio.playForcepsClick(true);
      this._tryGrabForceps();
    } else if (this.tool === 'suction') {
      this.audio.setSuctionActive(true);
    } else if (this.tool === 'drops') {
      this._emitDroplet();
    }
  }

  _onToolRelease() {
    if (this.tool === 'forceps') {
      if (this.grabbedWax) {
        this.grabbedWax.tugOffsetX = 0;
        this.grabbedWax.tugOffsetY = 0;
        this.grabbedWax = null;
      }
      if (this.grabbedHair) {
        this.grabbedHair.pullStretch = 0;
        this.grabbedHair.pullX = this.grabbedHair.tipX;
        this.grabbedHair.pullY = this.grabbedHair.tipY;
        this.grabbedHair = null;
      }
      this.audio.playForcepsClick(false);
    }
    this.scoopedWax = null;
    this.audio.setSuctionActive(false);
  }

  _hitTestWax(x, y, wax, pad = 10) {
    const dx = x - (wax.x + wax.tugOffsetX);
    const dy = y - (wax.y + wax.tugOffsetY);
    const cos = Math.cos(-wax.angle);
    const sin = Math.sin(-wax.angle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    const rx = wax.rx + pad;
    const ry = wax.ry + pad;
    return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
  }

  // Pick topmost wax piece under (x, y); optional preferAdhered avoids tiny shed crumbs hijacking scoop mid-scrape!
  _findTopWaxAt(x, y, pad = 14, preferAdhered = false) {
    let best = null;
    let bestScore = -1e9;
    for (const w of this.waxes) {
      if (w.extracted) continue;
      if (!this._hitTestWax(x, y, w, pad)) continue;
      const dist = Math.hypot(x - w.x, y - w.y);
      let bonus = w.adhesion <= 0.08 ? 40 : 0;
      if (preferAdhered) {
        if (w.type === 'crumb') bonus = -180;
        else if (w.needsScoop && !w.scrapedLoose) bonus = 140;
        else if (w.adhesion > 0.08) bonus = 70;
      }
      const score = w.layer * 200 + bonus - dist;
      if (score > bestScore) {
        bestScore = score;
        best = w;
      }
    }
    return best;
  }

  _findCoarseHairAt(x, y, maxDist = 24) {
    let best = null;
    let bestD = maxDist;
    for (const h of this.coarseHairs) {
      if (h.plucked) continue;
      const dx = h.tipX - h.rootX;
      const dy = h.tipY - h.rootY;
      const lenSq = Math.max(1, dx * dx + dy * dy);
      const t = Math.max(0.15, Math.min(1, ((x - h.rootX) * dx + (y - h.rootY) * dy) / lenSq));
      const px = h.rootX + t * dx;
      const py = h.rootY + t * dy;
      const d = Math.hypot(x - px, y - py);
      if (d < bestD) {
        bestD = d;
        best = h;
      }
    }
    return best;
  }

  _tryGrabForceps() {
    // Generous grab tolerance on mobile touchscreens
    const hairDist = this.isTouchActive ? 38 : 26;
    const waxPad = this.isTouchActive ? 24 : 16;

    // 1. Check blocking coarse ear hairs first (classic "解压挖耳屎" step 1!)
    const hair = this._findCoarseHairAt(this.toolPos.x, this.toolPos.y, hairDist);
    if (hair) {
      this.grabbedHair = hair;
      hair.pullX = this.toolPos.x;
      hair.pullY = this.toolPos.y;
      return;
    }

    // 2. Otherwise grab topmost wax piece
    const best = this._findTopWaxAt(this.toolPos.x, this.toolPos.y, waxPad);
    if (best) {
      // Wall-plastered big earwax slabs MUST be slowly scraped loose with the Ring Ear Scoop first!
      if (best.needsScoop && !best.scrapedLoose && best.adhesion > 0.08) {
        best.highlightFlash = 1.0;
        this.audio.playForcepsClick(false);
        this._spawnFloatingText(best.x, best.y - 12, '粘太紧！先用耳勺刮松', '#ffd36e');
        this._hint('这块大耳屎紧紧粘在耳壁上夹不起来！先切【1 环形耳勺】慢慢刮松翘起，再换夹子夹出！');
        return;
      }

      this.grabbedWax = best;
      this.grabOffset.x = best.x - this.toolPos.x;
      this.grabOffset.y = best.y - this.toolPos.y;
      best.highlightFlash = 1.0;

      if (best.type === 'plug' && best.hardness > 0.55 && best.adhesion > 0.35) {
        this._hint('这块深层耳结石又硬又紧！先用【3 软化滴剂】喷泡软化，或【1 耳勺】撬松四周！');
      }
    }
  }

  _setMood(mood, duration = 2.0) {
    if (this.failed) {
      this.mood = 'fail';
      return;
    }
    this.mood = mood;
    this.moodTimer = duration;
  }

  _emitDroplet() {
    const tx = this.toolPos.x;
    const ty = this.toolPos.y - 6;
    for (let i = 0; i < 3; i++) {
      this.droplets.push({
        x: tx + (Math.random() - 0.5) * 14,
        y: ty + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 70,
        vy: -30 + (Math.random() - 0.5) * 50,
        r: 4 + Math.random() * 3,
        life: 0.45
      });
    }
    this.audio.playDropFizz();
  }

  // Spawn real interactive dry crumb flakes when cracking a crusty earwax sheet!
  _shedDryCrumbs(parentWax, count = 2) {
    if (parentWax.hasShedCrumbs) return;
    parentWax.hasShedCrumbs = true;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sz = 7 + Math.random() * 6;
      const crumb = createWaxPiece({
        type: 'crumb',
        x: parentWax.x + Math.cos(a) * (parentWax.rx * 0.45),
        y: parentWax.y + Math.sin(a) * (parentWax.ry * 0.45),
        rx: sz * 1.1,
        ry: sz * 0.78,
        layer: 2,
        adhesion: 0
      });
      crumb.vx = Math.cos(a) * (40 + Math.random() * 60);
      crumb.vy = Math.sin(a) * (40 + Math.random() * 60);
      this._bakeWaxSprite(crumb);
      this.waxes.push(crumb);
      this.initialTotalWeight += crumb.weightMg;
    }
  }

  _spawnParticles(x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (opts.minSpd ?? 20) + Math.random() * (opts.maxSpd ?? 95);
      this.particles.push({
        x: x + (Math.random() - 0.5) * (opts.spread ?? 12),
        y: y + (Math.random() - 0.5) * (opts.spread ?? 12),
        vx: Math.cos(a) * spd + (opts.biasX ?? 0),
        vy: Math.sin(a) * spd + (opts.biasY ?? 0),
        r: (opts.minR ?? 1.8) + Math.random() * (opts.maxR ?? 3.6),
        color: opts.color || '#f4e3a4',
        kind: opts.kind || 'flake', // 'flake' | 'bubble' | 'sparkle'
        rot: Math.random() * Math.PI * 2,
        life: (opts.life ?? 0.65) * (0.7 + Math.random() * 0.5),
        maxLife: opts.life ?? 0.65
      });
    }
  }

  _spawnFloatingText(x, y, text, color = '#ffe07d') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.35,
      maxLife: 1.35
    });
  }

  _addWallBlush(x, y, strength = 1.0) {
    this.wallBlushes.push({
      x,
      y,
      r: 28 + strength * 26,
      alpha: Math.min(0.7, 0.38 + strength * 0.25)
    });
  }

  _hurtComfort(amount, x, y, msg, floatLabel) {
    if (this.failed || this.completed) return;
    if (this.wallBumpCooldown > 0) return;
    this.wallBumpCooldown = 0.4;
    const roundedAmt = Math.max(1, Math.round(amount));
    this.comfort = Math.max(0, this.comfort - roundedAmt);
    this.audio.playBumpWall(roundedAmt >= 9);
    this._addWallBlush(x, y, roundedAmt / 6);
    this.shake = Math.max(this.shake, Math.min(11, roundedAmt * 0.6));
    this._setMood('ouch', 2.2);

    this._spawnFloatingText(
      Math.max(110, Math.min(this.S - 110, x)),
      Math.max(95, Math.min(this.S - 95, y - 14)),
      floatLabel || `-${roundedAmt}%`,
      roundedAmt >= 12 ? '#ff5c5c' : '#ff9a8a'
    );

    if (this.comfort <= 40) {
      this._triggerFail();
      return;
    }

    if (this.comfort <= 58) {
      this._hint('⚠️ 顾客满意度快跌到 40% 了！快切【6 鹅毛棒】轻抚耳壁恢复！');
    } else if (msg) {
      this._hint(msg);
    }
    this._emitHud();
  }

  _triggerFail() {
    if (this.failed) return;
    this.failed = true;
    this.mood = 'fail';
    this.pointer.down = false;
    this.grabbedWax = null;
    this.grabbedHair = null;
    this.scoopedWax = null;
    this.audio.setSuctionActive(false);
    this.audio.playFail();
    this.shake = 13;
    this._emitHud();
    if (this.cb.onFail) {
      this.cb.onFail({
        cleanPct: this.getCleanPercent(),
        comfort: Math.round(this.comfort)
      });
    }
  }

  // Bottom extraction corridor is 100% safe so pulling earwax out NEVER drops satisfaction!
  _isInSafeExitChannel(x, y) {
    const ang = CanalGeometry.angleFromTunnel(x, y); // straight down = +PI/2
    const diff = Math.abs(ang - Math.PI * 0.5);
    return diff <= 0.62;
  }

  _extractWax(w, viaSuction = false) {
    if (w.extracted) return;
    w.extracted = true;
    this.extractGraceTimer = 0.75; // Grace period so follow-through drag never triggers wall penalty!
    if (this.grabbedWax === w) this.grabbedWax = null;
    if (this.scoopedWax === w) this.scoopedWax = null;

    this.extractedList.push({
      type: w.type,
      name: w.name,
      weightMg: w.weightMg,
      rx: w.rx,
      ry: w.ry,
      points: w.points,
      palette: w.palette,
      sprite: w.sprite,
      spriteOx: w.spriteOx,
      spriteOy: w.spriteOy
    });
    this.extractedWeight = +(this.extractedWeight + w.weightMg).toFixed(1);
    const coins = Math.max(5, Math.round(w.weightMg * 0.8));
    this.coinsEarned += coins;

    if (viaSuction) {
      this.audio.playCrumbSuck();
      this._setMood('enjoy', 1.6);
      this._spawnParticles(this.toolPos.x, this.toolPos.y, 6, {
        color: w.palette.hi,
        minSpd: 18,
        maxSpd: 60,
        kind: 'sparkle',
        life: 0.45
      });
    } else {
      this.audio.playPopExtract(w.weightMg);
      if (w.weightMg >= 35 || w.type === 'plug') {
        this.shake = Math.max(this.shake, 10);
        this._setMood('ecstatic', 3.0);
        this._hint(`🎉 极度解压！整块拔出【${w.name}】+${w.weightMg} mg (+${coins}💰)`);
      } else {
        this._setMood('enjoy', 2.0);
      }
      this._spawnParticles(w.x, w.y, w.weightMg >= 30 ? 24 : 12, {
        color: '#ffe58f',
        minSpd: 40,
        maxSpd: 145,
        kind: 'sparkle',
        life: 0.85
      });
    }

    this._spawnFloatingText(
      Math.max(120, Math.min(this.S - 120, w.x)),
      Math.max(110, Math.min(this.S - 110, w.y - 10)),
      `+${w.weightMg.toFixed(1)} mg · +${coins}💰`,
      w.weightMg >= 25 ? '#ffd36e' : '#fff2c2'
    );

    if (this.cb.onExtract) {
      this.cb.onExtract(this.extractedList[this.extractedList.length - 1]);
    }
    this._emitHud();
    this._checkCompletion();
  }

  _checkCompletion() {
    if (this.completed || this.failed) return;
    const remBigWax = this.waxes.filter((w) => !w.extracted && w.type !== 'crumb').length;
    const remCrumbs = this.waxes.filter((w) => !w.extracted && w.type === 'crumb').length;
    const remHairs = this.coarseHairs.filter((h) => !h.plucked).length;
    const remOil = this.oilStains.filter((o) => !o.cleaned).length;

    if (remBigWax === 0 && remCrumbs === 0 && remHairs === 0 && remOil === 0) {
      this.completed = true;
      this.mood = 'ecstatic';
      this.audio.setSuctionActive(false);
      this.audio.playVictory();
      this._spawnParticles(this.TCX, this.TCY, 34, {
        color: '#fff6c4',
        minSpd: 35,
        maxSpd: 160,
        kind: 'sparkle',
        life: 1.25
      });
      if (this.cb.onComplete) {
        this.cb.onComplete({
          totalWeight: this.extractedWeight,
          pieces: this.extractedList.length,
          comfort: Math.round(this.comfort),
          coins: this.coinsEarned
        });
      }
    }
  }

  getCleanPercent() {
    const waxRemWeight = this.waxes.reduce((s, w) => s + (w.extracted ? 0 : w.weightMg), 0);
    const waxDone = Math.max(0, 1 - waxRemWeight / this.initialTotalWeight);

    const hTotal = this.coarseHairs.length;
    const hDone = hTotal ? this.coarseHairs.filter((h) => h.plucked).length / hTotal : 1;

    const oTotal = this.oilStains.length;
    const oDone = oTotal
      ? this.oilStains.reduce((s, o) => s + (o.cleaned ? 1 : Math.max(0, 1 - o.opacity / 0.8)), 0) / oTotal
      : 1;

    const combined = waxDone * 0.72 + hDone * 0.14 + oDone * 0.14;
    const allDone =
      this.waxes.every((w) => w.extracted) &&
      this.coarseHairs.every((h) => h.plucked) &&
      this.oilStains.every((o) => o.cleaned);
    if (allDone) return 100;
    return Math.min(99, Math.round(combined * 100));
  }

  // Live guided checklist + recommended tool (highlights Scoop -> Forceps combo!)
  getStepGuide() {
    const hairsTotal = this.coarseHairs.length;
    const hairsLeft = this.coarseHairs.filter((h) => !h.plucked).length;
    const stuckPlaques = this.waxes.filter((w) => !w.extracted && w.needsScoop && !w.scrapedLoose);
    const readyPlaques = this.waxes.filter((w) => !w.extracted && w.needsScoop && w.scrapedLoose);
    const hardNeedsSoften = this.waxes.filter((w) => !w.extracted && w.type === 'plug' && w.hardness > 0.45).length;
    const bigWaxLeft = this.waxes.filter((w) => !w.extracted && w.type !== 'crumb').length;
    const crumbsLeft = this.waxes.filter((w) => !w.extracted && w.type === 'crumb').length;
    const oilTotal = this.oilStains.length;
    const oilLeft = this.oilStains.filter((o) => !o.cleaned).length;

    let recommendedTool = 'scoop';
    let stepText = '自由清理耳道';

    if (this.comfort <= 62) {
      recommendedTool = 'feather';
      stepText = '紧急：用【6 鹅毛棒】轻抚恢复满意度！';
    } else if (hairsLeft > 0) {
      recommendedTool = 'forceps';
      stepText = `步骤 1/4：用【2 精密耳镊】拔除阻挡粗毛（剩 ${hairsLeft} 根）`;
    } else if (stuckPlaques.length > 0) {
      recommendedTool = 'scoop';
      stepText = `步骤 2/4：用【1 环形耳勺】慢慢刮松粘壁大块耳屎（剩 ${stuckPlaques.length} 块）`;
    } else if (readyPlaques.length > 0) {
      recommendedTool = 'forceps';
      stepText = `步骤 2/4：刮松啦！换【2 精密耳镊】把翘起的大耳屎整块夹出！（剩 ${readyPlaques.length} 块）`;
    } else if (bigWaxLeft > 0) {
      if (hardNeedsSoften > 0 && bigWaxLeft <= 2) {
        recommendedTool = 'drops';
        stepText = '步骤 2/4：用【3 软化滴剂】喷泡软化深层老结石！';
      } else {
        const hasLoosePlug = this.waxes.some(
          (w) => !w.extracted && w.type === 'plug' && (w.adhesion <= 0.25 || w.hardness <= 0.45)
        );
        recommendedTool = hasLoosePlug ? 'forceps' : 'scoop';
        stepText = hasLoosePlug
          ? `步骤 2/4：用【2 精密耳镊】整块拔出软化结石！（剩 ${bigWaxLeft} 块）`
          : `步骤 2/4：用【1 环形耳勺】撬松脆鳞/耳皮并拖出圆镜（剩 ${bigWaxLeft} 块）`;
      }
    } else if (crumbsLeft > 0) {
      recommendedTool = 'suction';
      stepText = `步骤 3/4：用【4 负压微吸】一键吸净残渣碎屑（剩 ${crumbsLeft} 颗）`;
    } else if (oilLeft > 0) {
      recommendedTool = 'swab';
      stepText = `步骤 4/4：用【5 医用棉签】擦净残余耳油收尾（剩 ${oilLeft} 处）`;
    } else {
      recommendedTool = 'feather';
      stepText = '✨ 完美洁净！耳道焕然一新！';
    }

    return {
      hairsDone: hairsTotal - hairsLeft,
      hairsTotal,
      waxDone: this.waxes.filter((w) => w.extracted).length,
      waxTotal: this.waxes.length,
      oilDone: oilTotal - oilLeft,
      oilTotal,
      recommendedTool,
      stepText
    };
  }

  getCurrentDepthMm() {
    const pct = this.getCleanPercent();
    return +(9.5 + (pct / 100) * 16.5).toFixed(1);
  }

  _isEardrumExposed() {
    for (const w of this.waxes) {
      if (w.extracted) continue;
      if (w.type === 'crumb') continue;
      if (this._hitTestWax(this.TCX, this.TCY, w, 12)) return false;
    }
    return true;
  }

  _emitHud() {
    if (this.cb.onHudUpdate) {
      this.cb.onHudUpdate({
        cleanPct: this.getCleanPercent(),
        comfort: Math.round(this.comfort),
        totalWeight: this.extractedWeight,
        pieces: this.extractedList.length,
        maxPiece: this.extractedList.reduce((m, p) => Math.max(m, p.weightMg), 0),
        depthMm: this.getCurrentDepthMm(),
        coins: this.coinsEarned,
        mood: this.mood,
        guide: this.getStepGuide()
      });
    }
  }

  update(dt) {
    this.time += dt;
    if (this.wallBumpCooldown > 0) this.wallBumpCooldown -= dt;
    if (this.extractGraceTimer > 0) this.extractGraceTimer -= dt;
    if (this.touchSettleGrace > 0) this.touchSettleGrace -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0 && !this.failed && !this.completed) {
        this.mood = this.comfort <= 60 ? 'ouch' : 'calm';
      }
    }

    // Clamp tool inside circular lens
    let targetX = this.pointer.x;
    let targetY = this.pointer.y;
    const dxL = targetX - this.CX;
    const dyL = targetY - this.CY;
    const dL = Math.hypot(dxL, dyL);
    if (dL > CanalGeometry.LENS_R - 14) {
      targetX = this.CX + (dxL / dL) * (CanalGeometry.LENS_R - 14);
      targetY = this.CY + (dyL / dL) * (CanalGeometry.LENS_R - 14);
    }

    // Smooth responsive tool tracking
    const isTugging = this.grabbedWax && this.grabbedWax.adhesion > 0.12;
    const followRate = isTugging ? 9.5 : 22;
    const prevX = this.toolPos.x;
    const prevY = this.toolPos.y;
    this.toolPos.x += (targetX - this.toolPos.x) * Math.min(1, dt * followRate);
    this.toolPos.y += (targetY - this.toolPos.y) * Math.min(1, dt * followRate);
    this.toolPos.vx = (this.toolPos.x - prevX) / Math.max(0.001, dt);
    this.toolPos.vy = (this.toolPos.y - prevY) / Math.max(0.001, dt);
    const toolSpeed = Math.hypot(this.toolPos.vx, this.toolPos.vy);
    // Low-pass filter speed & soften mobile touch jitter so finger drags feel smooth and fair
    this.smoothSpeed += (toolSpeed - this.smoothSpeed) * Math.min(1, dt * (this.isTouchActive ? 10 : 18));
    const effectiveSpeed = this.isTouchActive ? this.smoothSpeed * 0.62 : toolSpeed;

    // Smooth real-time hand force indicator (0..1) so player can visibly control speed & pressure
    const rawForce = this.pointer.down ? Math.min(1, effectiveSpeed / 540) : 0;
    this.forceLevel += (rawForce - this.forceLevel) * Math.min(1, dt * 11);

    // Animate forceps jaws
    const targetJaw = this.tool === 'forceps' && this.pointer.down ? 0.08 : 1.0;
    this.jawOpen += (targetJaw - this.jawOpen) * Math.min(1, dt * 18);

    // Sway rim hairs gently as tool passes
    for (const h of this.rimHairs) {
      const d = Math.hypot(this.toolPos.x - h.x, this.toolPos.y - h.y);
      if (d < 40) {
        h.vBend += ((40 - d) / 40) * (this.toolPos.vx * 0.0012 + this.toolPos.vy * 0.0012) * 20 * dt;
      }
      h.vBend += -h.bend * 26 * dt;
      h.vBend *= Math.pow(0.08, dt);
      h.bend = Math.max(-0.85, Math.min(0.85, h.bend + h.vBend));
    }

    // Depth-scaled sensitivity on bare pink ear canal skin:
    // The CLOSER to the eardrum (center) you touch bare pink skin, the MORE satisfaction is deducted!
    // Bottom safe exit corridor remains 100% penalty-free for pulling earwax out.
    if (
      !this.failed &&
      !this.completed &&
      this.extractGraceTimer <= 0 &&
      this.touchSettleGrace <= 0 &&
      this.pointer.down &&
      this.tool !== 'feather' &&
      this.tool !== 'drops' &&
      this.tool !== 'swab'
    ) {
      const carryingLoose =
        !!this.grabbedHair ||
        (this.grabbedWax && this.grabbedWax.adhesion <= 0.12) ||
        (this.scoopedWax && this.scoopedWax.adhesion <= 0.12);

      if (!carryingLoose) {
        const distT = CanalGeometry.distFromTunnel(this.toolPos.x, this.toolPos.y);
        const inSafeExit = this._isInSafeExitChannel(this.toolPos.x, this.toolPos.y) && distT >= CanalGeometry.CANAL_R - 22;
        const waxProtectPad = this.isTouchActive ? 26 : this.tool === 'scoop' ? 22 : 12;
        const touchingWax = !!this._findTopWaxAt(this.toolPos.x, this.toolPos.y, waxProtectPad);
        const touchingHair = !!this._findCoarseHairAt(this.toolPos.x, this.toolPos.y, this.isTouchActive ? 34 : 24);

        if (!inSafeExit && !touchingWax && !touchingHair && distT <= CanalGeometry.CANAL_R + 58) {
          // Closeness to eardrum: 0 at shallow outer rim (r=240) -> 1.0 right at eardrum (r<=72)
          const closeness = Math.max(0, Math.min(1, (240 - distT) / (240 - 72)));
          // Deeper skin near the eardrum is more sensitive; slightly gentler threshold on mobile touch
          const mobileBuf = this.isTouchActive ? 38 : 0;
          const speedThreshold = Math.max(85, 225 - closeness * 145) + mobileBuf;

          if (effectiveSpeed >= speedThreshold) {
            const forceBoost = Math.min(1.5, 0.85 + (effectiveSpeed - speedThreshold) / 360);
            if (distT < CanalGeometry.EARDRUM_R - 12 && this._isEardrumExposed()) {
              const dmg = Math.round((16 + closeness * 6) * forceBoost);
              this._hurtComfort(
                dmg,
                this.toolPos.x,
                this.toolPos.y,
                `💥 危险！碰到最敏感的鼓膜区域（-${dmg}%），快退出来！`,
                `鼓膜剧痛 -${dmg}%`
              );
            } else if (distT < 152) {
              const dmg = Math.round((6 + closeness * 10) * forceBoost);
              const label = closeness > 0.68 ? `临近鼓膜 -${dmg}%` : `深层耳壁 -${dmg}%`;
              this._hurtComfort(
                dmg,
                this.toolPos.x,
                this.toolPos.y,
                `越靠近鼓膜越敏感！碰到深层粉色耳壁（-${dmg}%），请放慢避开！`,
                label
              );
            } else {
              const dmg = Math.round((3 + closeness * 4) * forceBoost);
              this._hurtComfort(
                dmg,
                this.toolPos.x,
                this.toolPos.y,
                `擦到浅层外圈耳壁（-${dmg}%），控制力度轻一点~`,
                `浅层耳壁 -${dmg}%`
              );
            }
          }
        }
      }
    }

    if (!this.failed && !this.completed) {
      if (this.tool === 'scoop') this._updateScoop(dt, toolSpeed);
      else if (this.tool === 'forceps') this._updateForceps(dt, toolSpeed);
      else if (this.tool === 'drops') this._updateDrops(dt);
      else if (this.tool === 'suction') this._updateSuction(dt);
      else if (this.tool === 'swab') this._updateSwab(dt, toolSpeed);
      else if (this.tool === 'feather') this._updateFeather(dt, toolSpeed);
    }

    this._updateDroplets(dt);
    this._updateWaxes(dt);
    this._updateEffects(dt);

    if (Math.floor(this.time * 10) !== Math.floor((this.time - dt) * 10)) {
      this._emitHud();
    }
  }

  _updateScoop(dt, toolSpeed) {
    if (!this.pointer.down) {
      this.scoopedWax = null;
      return;
    }
    const tx = this.toolPos.x;
    const ty = this.toolPos.y;

    // Carry already-cradled loose wax smoothly outward toward camera lens exit!
    if (this.scoopedWax && !this.scoopedWax.extracted) {
      const w = this.scoopedWax;
      const dist = Math.hypot(w.x - tx, w.y - ty);
      if (dist < Math.max(66, w.rx + 36)) {
        const carry = Math.min(1, dt * 16);
        w.x += (tx - w.x) * carry;
        w.y += (ty - 4 - w.y) * carry;
        w.vx = this.toolPos.vx * 0.25;
        w.vy = this.toolPos.vy * 0.25;
        return;
      } else {
        this.scoopedWax = null;
      }
    }

    // Contact topmost wax piece under scoop (prioritize wall_plaque & adhered chunks over tiny crumbs)
    const w = this._findTopWaxAt(tx, ty, this.isTouchActive ? 25 : 18, true);
    if (!w) return;

    const moveFactor = Math.min(2.4, 0.35 + toolSpeed / 210);

    if (w.adhesion > 0.05) {
      // Slow, tactile peeling rate for big wall-plastered earwax slabs!
      let rate = 1.15 * moveFactor;
      if (w.type === 'plug') {
        rate = (0.24 + (1 - w.hardness) * 0.85) * moveFactor;
      } else if (w.needsScoop) {
        // Requires steady back-and-forth scraping with the Ring Ear Scoop to slowly peel off the wall!
        rate = (toolSpeed > 18 ? 0.42 + (1 - w.hardness) * 0.35 : 0.14) * moveFactor;
      }

      w.adhesion = Math.max(0, w.adhesion - rate * dt);
      w.crackLevel = Math.min(1, 1 - w.adhesion / w.maxAdhesion);
      w.highlightFlash = 0.7;

      // Shed crunchy flaky crumbs halfway through scraping a crusty sheet or big wall plaque!
      if ((w.type === 'crust' || w.type === 'wall_plaque') && w.crackLevel > 0.48 && !w.hasShedCrumbs) {
        this._shedDryCrumbs(w, 2);
        this.audio.playCrackCrunch(0.75);
      }

      if (toolSpeed > 20) {
        this.audio.playScrape(Math.min(1, toolSpeed / 300));
        if (Math.random() < 0.45) {
          this._spawnParticles(tx, ty, 2, {
            color: w.palette.hi,
            minSpd: 20,
            maxSpd: 75,
            life: 0.48
          });
        }
      }

      // Gently lift/peel inward toward center as player scrapes a wall plaque!
      if (w.needsScoop) {
        const inwardA = CanalGeometry.angleFromTunnel(w.anchorX, w.anchorY) + Math.PI;
        const lift = w.crackLevel * 12;
        w.tugOffsetX = Math.cos(inwardA) * lift + Math.max(-5, Math.min(5, this.toolPos.vx * 0.012));
        w.tugOffsetY = Math.sin(inwardA) * lift + Math.max(-5, Math.min(5, this.toolPos.vy * 0.012));
      } else {
        w.tugOffsetX = Math.max(-7, Math.min(7, this.toolPos.vx * 0.016));
        w.tugOffsetY = Math.max(-7, Math.min(7, this.toolPos.vy * 0.016));
      }

      if (w.adhesion <= 0.05) {
        w.adhesion = 0;
        w.tugOffsetX = 0;
        w.tugOffsetY = 0;
        this.audio.playCrackCrunch(w.type === 'plug' || w.needsScoop ? 1.2 : 0.9);
        this.audio.playPeelSnap(w.rx / 36);
        this.shake = Math.max(this.shake, w.type === 'plug' || w.needsScoop ? 6 : 3);
        this._spawnParticles(w.x, w.y, 14, {
          color: w.palette.hi,
          minSpd: 30,
          maxSpd: 105,
          life: 0.58
        });

        if (w.needsScoop) {
          // Pops visibly inward off the ear wall — now ready for Precision Forceps to clamp & pull out!
          w.scrapedLoose = true;
          const inwardA = CanalGeometry.angleFromTunnel(w.anchorX, w.anchorY) + Math.PI;
          w.x = w.anchorX + Math.cos(inwardA) * 18;
          w.y = w.anchorY + Math.sin(inwardA) * 18;
          this._setMood('enjoy', 2.2);
          this._spawnFloatingText(w.x, w.y - 12, '✨ 刮松啦！快换夹子夹出', '#8af5c0');
          this._hint(`🎉【${w.name}】已经刮松翘起！快切换【2 精密耳镊】把它整块夹出来！`);
          this._emitHud();
        } else if (w.type === 'plug') {
          this._hint('老矿结石撬松啦！换【2 精密耳镊】或拖到底部绿色出口拔出！');
          this.scoopedWax = w;
        } else {
          this.scoopedWax = w;
        }
      }
    } else {
      // Already scraped-loose big wall plaques wait for Precision Forceps to clamp cleanly!
      if (w.needsScoop && w.scrapedLoose) {
        if (toolSpeed > 30) {
          this._hint('这块大耳屎已经刮松翘起啦！切【2 精密耳镊】夹住拖向底部出口拔出！');
        }
        return;
      }
      // Small/regular loose pieces: cradle immediately on scoop
      this.scoopedWax = w;
      if (toolSpeed > 30) this.audio.playScrape(0.3);
    }
  }

  _updateForceps(dt, toolSpeed) {
    if (!this.pointer.down) return;

    // 1. Hair plucking physics! Stretch -> PING-PLUCK root out cleanly!
    if (this.grabbedHair && !this.grabbedHair.plucked) {
      const h = this.grabbedHair;
      h.pullX = this.toolPos.x;
      h.pullY = this.toolPos.y;
      const pullDist = Math.hypot(h.pullX - h.tipX, h.pullY - h.tipY);
      h.pullStretch = Math.min(1, pullDist / 36);
      if (pullDist >= 34) {
        h.plucked = true;
        this.grabbedHair = null;
        this.extractGraceTimer = 0.65;
        this.coinsEarned += 15;
        this.audio.playHairPluck();
        this._setMood('enjoy', 1.8);
        this._spawnParticles(h.rootX, h.rootY, 8, {
          color: '#fff4cf',
          kind: 'sparkle',
          minSpd: 18,
          maxSpd: 72,
          life: 0.55
        });
        this._spawnFloatingText(h.rootX, h.rootY - 8, '拔除粗毛 +15💰', '#ffe99d');
        this._emitHud();
        this._checkCompletion();
      }
      return;
    }

    if (!this.grabbedWax || this.grabbedWax.extracted) return;
    const w = this.grabbedWax;
    const desiredX = this.toolPos.x + this.grabOffset.x;
    const desiredY = this.toolPos.y + this.grabOffset.y;

    if (w.adhesion > 0.08) {
      const dx = desiredX - w.anchorX;
      const dy = desiredY - w.anchorY;
      const pullDist = Math.hypot(dx, dy);

      const resist = w.type === 'plug' ? 0.42 + w.hardness * 1.45 : 0.34;
      const maxStretch = w.type === 'plug' ? 30 : 24;

      w.tugOffsetX = Math.max(-maxStretch, Math.min(maxStretch, dx * 0.44));
      w.tugOffsetY = Math.max(-maxStretch, Math.min(maxStretch, dy * 0.44));
      w.crackLevel = Math.min(1, 1 - w.adhesion / w.maxAdhesion + pullDist / 120);

      if (pullDist > 12) {
        const pullPower = Math.min(2.2, pullDist / 38);
        this.audio.playStretch(Math.min(1, pullDist / 60));

        if (w.type === 'plug' && w.hardness > 0.52 && pullDist > 76) {
          this._hurtComfort(
            9,
            w.x,
            w.y,
            '硬扯把顾客弄疼啦！先用【3 软化滴剂】喷泡软化，再轻松整块拔出！'
          );
          w.tugOffsetX = 0;
          w.tugOffsetY = 0;
          this.grabbedWax = null;
          this.audio.playForcepsClick(false);
          return;
        }

        const loosenRate = (pullPower / resist) * (w.type === 'plug' ? 0.62 : 1.5);
        w.adhesion = Math.max(0, w.adhesion - loosenRate * dt);

        if (w.type === 'crust' && w.crackLevel > 0.5 && !w.hasShedCrumbs) {
          this._shedDryCrumbs(w, 2);
          this.audio.playCrackCrunch(0.7);
        }

        if (Math.random() < 0.28) {
          this._spawnParticles(w.x, w.y, 1, {
            color: w.palette.hi,
            minSpd: 18,
            maxSpd: 60,
            life: 0.45
          });
        }

        if (w.adhesion <= 0.08) {
          w.adhesion = 0;
          w.x += w.tugOffsetX;
          w.y += w.tugOffsetY;
          w.tugOffsetX = 0;
          w.tugOffsetY = 0;
          this.audio.playPeelSnap(w.rx / 30);
          this.audio.playCrackCrunch(1.1);
          this.shake = Math.max(this.shake, w.type === 'plug' ? 9 : 4);
          if (w.type === 'plug') {
            this._hint('💥 整块脱壳了！把它拖向圆形镜头边缘拔出来！');
          }
          this._spawnParticles(w.x, w.y, 15, {
            color: w.palette.hi,
            minSpd: 35,
            maxSpd: 120,
            life: 0.65
          });
        }
      }
    } else {
      // Completely free! Pull smoothly toward circular lens outer rim to extract!
      w.x += (desiredX - w.x) * Math.min(1, dt * 18);
      w.y += (desiredY - w.y) * Math.min(1, dt * 18);
      w.vx = this.toolPos.vx * 0.22;
      w.vy = this.toolPos.vy * 0.22;
      w.angle += (this.toolPos.vx * 0.0005) * dt;
      if (toolSpeed > 45 && w.rx > 40) {
        this.audio.playStretch(0.32);
      }
    }
  }

  _updateDrops(dt) {
    if (!this.pointer.down) return;
    if (this.time - this.lastDropEmit > 0.13) {
      this.lastDropEmit = this.time;
      this._emitDroplet();
    }
  }

  _updateDroplets(dt) {
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;

      const hitWax = this._findTopWaxAt(d.x, d.y, 16);
      if (hitWax) {
        hitWax.wetness = Math.min(1, hitWax.wetness + 0.22);
        hitWax.hardness = Math.max(0.12, hitWax.hardness - 0.17);
        hitWax.adhesion = Math.max(hitWax.type === 'plug' ? 0.2 : 0.08, hitWax.adhesion - 0.11);
        hitWax.fizzTimer = 2.8;
        hitWax.highlightFlash = 0.85;
        this.audio.playDropFizz();
        this._spawnParticles(d.x, d.y, 7, {
          color: '#e5faff',
          kind: 'bubble',
          minSpd: 10,
          maxSpd: 48,
          life: 0.8
        });
        if (hitWax.type === 'plug' && hitWax.hardness <= 0.35 && hitWax.wetness > 0.65) {
          this._hint('🫧 起泡软化到位！快用【2 精密耳镊】把大结石整块夹出来！');
        }
        this.droplets.splice(i, 1);
        continue;
      }

      if (d.life <= 0) {
        this._spawnParticles(d.x, d.y, 3, {
          color: '#d8f6ff',
          kind: 'bubble',
          minSpd: 8,
          maxSpd: 26,
          life: 0.45
        });
        this.droplets.splice(i, 1);
      }
    }
  }

  _updateSuction(dt) {
    if (!this.pointer.down) return;
    const tx = this.toolPos.x;
    const ty = this.toolPos.y;

    if (Math.random() < 0.7) {
      const a = Math.random() * Math.PI * 2;
      const dist = 42 + Math.random() * 58;
      const px = tx + Math.cos(a) * dist;
      const py = ty + Math.sin(a) * dist;
      this.particles.push({
        x: px,
        y: py,
        vx: (tx - px) * 5.2,
        vy: (ty - py) * 5.2,
        r: 1.5 + Math.random() * 1.4,
        color: 'rgba(186, 240, 255, 0.85)',
        kind: 'sparkle',
        life: 0.22,
        maxLife: 0.22
      });
    }

    for (const w of this.waxes) {
      if (w.extracted) continue;
      const dx = tx - w.x;
      const dy = ty - w.y;
      const dist = Math.hypot(dx, dy);

      if (w.type === 'crumb' && dist < 130) {
        w.adhesion = Math.max(0, w.adhesion - 2.6 * dt);
        const pull = (1 - dist / 140) * 540;
        w.vx += (dx / Math.max(1, dist)) * pull * dt * 5.5;
        w.vy += (dy / Math.max(1, dist)) * pull * dt * 5.5;
        if (dist < 24) {
          this._extractWax(w, true);
        }
      } else if ((w.type === 'wall_skin' || w.type === 'crust') && w.adhesion <= 0.08 && dist < 85 && w.rx < 45) {
        const pull = (1 - dist / 90) * 190;
        w.vx += (dx / Math.max(1, dist)) * pull * dt * 2.5;
        w.vy += (dy / Math.max(1, dist)) * pull * dt * 2.5;
        if (dist < 22) {
          this._extractWax(w, true);
        }
      }
    }
  }

  _updateSwab(dt, toolSpeed) {
    if (!this.pointer.down || toolSpeed < 12) return;
    const tx = this.toolPos.x;
    const ty = this.toolPos.y;
    let wipedAny = false;

    for (const st of this.oilStains) {
      if (st.cleaned) continue;
      const dist = Math.hypot(tx - st.x, ty - st.y);
      if (dist < Math.max(st.rx, st.ry) + 22) {
        wipedAny = true;
        const rate = (0.75 + Math.min(1.5, toolSpeed / 220)) * dt;
        st.opacity = Math.max(0, st.opacity - rate);
        this.swabDirty = Math.min(1, this.swabDirty + rate * 0.28);
        if (st.opacity <= 0.05) {
          st.opacity = 0;
          st.cleaned = true;
          this.coinsEarned += 20;
          this.audio.playSparkleClean();
          this._setMood('enjoy', 2.0);
          this._spawnParticles(st.x, st.y, 10, {
            color: '#fff9d6',
            kind: 'sparkle',
            minSpd: 15,
            maxSpd: 68,
            life: 0.7
          });
          this._spawnFloatingText(st.x, st.y - 6, '✨ 擦净 +20💰', '#b8f7d4');
          this._emitHud();
          this._checkCompletion();
        }
      }
    }

    if (wipedAny) {
      this.audio.playSwabWipe(Math.min(1, toolSpeed / 260));
      if (this.comfort < 100) {
        this.comfort = Math.min(100, this.comfort + dt * 3);
      }
    }
  }

  _updateFeather(dt, toolSpeed) {
    if (toolSpeed < 18) return;
    const distT = CanalGeometry.distFromTunnel(this.toolPos.x, this.toolPos.y);
    if (distT > 110 || this.pointer.down) {
      this.audio.playFeatherBrush(Math.min(1, toolSpeed / 300));
      if (this.comfort < 100) {
        this.comfort = Math.min(100, this.comfort + dt * 15);
        this._emitHud();
      }
      if (Math.random() < 0.35) {
        this._spawnParticles(this.toolPos.x, this.toolPos.y, 1, {
          color: '#ffe9b8',
          kind: 'sparkle',
          minSpd: 6,
          maxSpd: 26,
          life: 0.72
        });
      }
    }
  }

  _updateWaxes(dt) {
    for (const w of this.waxes) {
      if (w.extracted) continue;
      if (w.highlightFlash > 0) w.highlightFlash = Math.max(0, w.highlightFlash - dt * 2.5);

      if (w.fizzTimer > 0) {
        w.fizzTimer = Math.max(0, w.fizzTimer - dt);
        if (Math.random() < 0.25) {
          this._spawnParticles(
            w.x + (Math.random() - 0.5) * w.rx * 1.1,
            w.y + (Math.random() - 0.5) * w.ry * 1.1,
            1,
            {
              color: '#e2f9ff',
              kind: 'bubble',
              minSpd: 5,
              maxSpd: 22,
              life: 0.72
            }
          );
        }
      }

      if (w.adhesion <= 0.05) {
        if (this.grabbedWax !== w && this.scoopedWax !== w) {
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          w.vx *= Math.pow(0.03, dt);
          w.vy *= Math.pow(0.03, dt);
          w.angle += w.vAngle * dt;
          w.vAngle *= Math.pow(0.05, dt);
        }

        // Pull loose wax past the circular rim threshold -> EXTRACTED!
        const distFromCenter = CanalGeometry.distFromTunnel(w.x, w.y);
        if (distFromCenter > CanalGeometry.EXTRACT_R) {
          this._extractWax(w, false);
        }
      } else {
        if (this.grabbedWax !== w && !this.pointer.down) {
          w.tugOffsetX *= Math.pow(0.01, dt);
          w.tugOffsetY *= Math.pow(0.01, dt);
        }
      }
    }
  }

  _updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.2, dt);
      p.vy *= Math.pow(0.2, dt);
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.y -= 34 * dt;
      f.life -= dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.wallBlushes.length - 1; i >= 0; i--) {
      const b = this.wallBlushes[i];
      b.alpha -= dt * 0.55;
      if (b.alpha <= 0) this.wallBlushes.splice(i, 1);
    }
  }

  // ===================== RENDERING =====================
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.S, this.S);

    ctx.save();
    if (this.shake > 0.1) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // Clip everything inside the sleek circular endoscope lens!
    ctx.save();
    ctx.beginPath();
    ctx.arc(this.CX, this.CY, CanalGeometry.LENS_R, 0, Math.PI * 2);
    ctx.clip();

    // 1. Deep tunnel wall texture + subtle organic breathing
    const breathScale = 1 + Math.sin(this.time * 1.5) * 0.005;
    ctx.save();
    ctx.translate(this.TCX, this.TCY);
    ctx.scale(breathScale, breathScale);
    ctx.translate(-this.TCX, -this.TCY);
    ctx.drawImage(this.bgCanvas, 0, 0);
    ctx.restore();

    // 2. Pearlescent gleaming eardrum deep at the center of the tunnel
    this._drawCenterEardrum(ctx);

    // 2.5 Oily ear-grease smudges revealed under wax (wiped clean with Cotton Swab!)
    this._drawOilStains(ctx);

    // 3. Rim hairs lining the 360° canal collar + thick pluckable coarse blocking hairs
    this._drawRimHairs(ctx);
    this._drawCoarseHairs(ctx);

    // 4. Multi-layered realistic craggy earwax pieces (Layer 0 deep -> Layer 1 mid -> Layer 2 foreground)
    this._drawWaxes(ctx);

    // 5. Lush out-of-focus foreground fleshy ear skin overhang framing the tunnel (drawn gently around edge)
    ctx.drawImage(this.fgFleshCanvas, 0, 0);

    // 6. Wall blush ripples if poked too hard
    for (const b of this.wallBlushes) {
      const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r);
      g.addColorStop(0, `rgba(255, 58, 68, ${b.alpha})`);
      g.addColorStop(1, 'rgba(255, 58, 68, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Re-draw any piece currently being pulled OUTWARD over the foreground skin (so it zooms toward camera!)
    this._drawExitingWaxesOnTop(ctx);

    // 8. Softening droplets & ASMR particles
    this._drawDroplets(ctx);
    this._drawParticles(ctx);

    // 9. Realistic curved glossy dark-chrome tool entering from bottom of the lens!
    this._drawTool(ctx);

    // 10. Dynamic LED endoscope ring light & subtle lens bloom
    this._drawEndoscopeLighting(ctx);

    // 11. Safe bottom exit channel + force-controlled outer earwax rim indicator + live hand force meter + mobile touch guide
    this._drawSafeExitAndRimGuide(ctx);
    this._drawTouchGuide(ctx);
    this._drawForceIndicator(ctx);

    // 12. Floating +mg text
    this._drawFloatingTexts(ctx);

    ctx.restore(); // end lens clip

    // Sleek glowing white-gold circular endoscope bezel ring (just like the livestream lens!)
    ctx.beginPath();
    ctx.arc(this.CX, this.CY, CanalGeometry.LENS_R, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 248, 238, 0.92)';
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(this.CX, this.CY, CanalGeometry.LENS_R + 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 214, 128, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  _drawCenterEardrum(ctx) {
    const cx = this.TCX;
    const cy = this.TCY;
    const r = CanalGeometry.EARDRUM_R;
    const pulse = Math.sin(this.time * 2.0) * 1.2;

    ctx.save();
    // Translucent pearlescent pink-ivory tympanic membrane
    const grad = ctx.createRadialGradient(cx - 12, cy - 10, 6, cx, cy, r + 6);
    grad.addColorStop(0, '#fae6df');
    grad.addColorStop(0.42, '#e4b2a9');
    grad.addColorStop(0.78, '#b8726c');
    grad.addColorStop(1, '#7c3c3a');

    ctx.beginPath();
    ctx.ellipse(cx, cy, r + pulse * 0.5, r * 0.9 + pulse * 0.5, -0.18, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle malleus handle ridge
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 48);
    ctx.quadraticCurveTo(cx - 8, cy - 18, cx, cy + 4);
    ctx.strokeStyle = 'rgba(255, 242, 236, 0.55)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Classic ENT triangular "Cone of Light" (glimmers brighter as wax is removed!)
    const cleanFactor = 0.4 + (this.getCleanPercent() / 100) * 0.6;
    const cone = ctx.createLinearGradient(cx, cy + 4, cx + 42, cy + 44);
    cone.addColorStop(0, `rgba(255, 255, 250, ${0.72 * cleanFactor})`);
    cone.addColorStop(1, 'rgba(255, 245, 232, 0)');
    ctx.beginPath();
    ctx.moveTo(cx, cy + 4);
    ctx.lineTo(cx + 46, cy + 32);
    ctx.lineTo(cx + 24, cy + 52);
    ctx.closePath();
    ctx.fillStyle = cone;
    ctx.fill();

    ctx.restore();
  }

  _drawOilStains(ctx) {
    ctx.save();
    for (const st of this.oilStains) {
      if (st.cleaned || st.opacity <= 0.02) continue;
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.rotate(st.rot);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(st.rx, st.ry));
      g.addColorStop(0, `rgba(218, 168, 52, ${st.opacity * 0.72})`);
      g.addColorStop(0.58, `rgba(196, 138, 34, ${st.opacity * 0.48})`);
      g.addColorStop(1, 'rgba(196, 138, 34, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(-st.rx * 0.25, -st.ry * 0.2, st.rx * 0.28, st.ry * 0.16, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 248, 214, ${st.opacity * 0.42})`;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawCoarseHairs(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    const highlightHairs = this.tool === 'forceps';
    for (const h of this.coarseHairs) {
      if (h.plucked) continue;
      const isGrabbed = this.grabbedHair === h;
      const tx = isGrabbed ? h.pullX : h.tipX + Math.sin(this.time * 2 + h.rootX) * 1.6;
      const ty = isGrabbed ? h.pullY : h.tipY + Math.cos(this.time * 2 + h.rootY) * 1.6;
      const mx = (h.rootX + tx) * 0.5 + h.curveDir * (isGrabbed ? 0.2 : 1);
      const my = (h.rootY + ty) * 0.5 + h.curveDir * (isGrabbed ? 0.2 : 0.6);

      ctx.beginPath();
      ctx.arc(h.rootX, h.rootY, isGrabbed ? 4.8 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isGrabbed ? 'rgba(255, 224, 198, 0.78)' : 'rgba(116, 48, 36, 0.5)';
      ctx.fill();

      if (highlightHairs) {
        ctx.beginPath();
        ctx.moveTo(h.rootX, h.rootY);
        ctx.quadraticCurveTo(mx, my, tx, ty);
        ctx.strokeStyle = 'rgba(255, 232, 150, 0.35)';
        ctx.lineWidth = h.thick + 4;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(h.rootX, h.rootY);
      ctx.quadraticCurveTo(mx, my, tx, ty);
      ctx.strokeStyle = '#231610';
      ctx.lineWidth = h.thick;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(h.rootX, h.rootY);
      ctx.quadraticCurveTo(mx, my, tx, ty);
      ctx.strokeStyle = 'rgba(255, 235, 215, 0.28)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawRimHairs(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const h of this.rimHairs) {
      const ang = h.baseAngle + h.bend + Math.sin(this.time * 1.5 + h.x) * 0.025;
      const mx = h.x + Math.cos(ang) * h.len * 0.55;
      const my = h.y + Math.sin(ang) * h.len * 0.55;
      const tx = h.x + Math.cos(ang + 0.16) * h.len;
      const ty = h.y + Math.sin(ang + 0.16) * h.len;

      ctx.beginPath();
      ctx.moveTo(h.x, h.y);
      ctx.quadraticCurveTo(mx, my, tx, ty);
      ctx.strokeStyle = h.shiny ? 'rgba(255, 244, 224, 0.48)' : 'rgba(92, 54, 38, 0.38)';
      ctx.lineWidth = h.thick;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawWaxes(ctx) {
    const active = this.waxes
      .filter((w) => !w.extracted && w !== this.grabbedWax && w !== this.scoopedWax)
      .sort((a, b) => a.layer - b.layer);

    for (const w of active) {
      this._drawSingleWax(ctx, w);
    }
  }

  _drawExitingWaxesOnTop(ctx) {
    if (this.scoopedWax && !this.scoopedWax.extracted) {
      this._drawSingleWax(ctx, this.scoopedWax);
    }
    if (this.grabbedWax && !this.grabbedWax.extracted && this.grabbedWax !== this.scoopedWax) {
      this._drawSingleWax(ctx, this.grabbedWax);
    }
  }

  _drawSingleWax(ctx, w) {
    if (!w.sprite) this._bakeWaxSprite(w);

    const cx = w.x + w.tugOffsetX;
    const cy = w.y + w.tugOffsetY;

    // 3D depth zoom effect: when pulled outward toward the circular lens edge, wax grows BIGGER toward camera!
    const distT = CanalGeometry.distFromTunnel(cx, cy);
    let depthScale = 1.0;
    if (w.adhesion <= 0.08 && distT > 130) {
      depthScale = 1.0 + Math.min(0.45, ((distT - 130) / 110) * 0.45);
    } else if (w.crackLevel > 0.1) {
      // Slight lift toward camera while prying!
      depthScale = 1.0 + w.crackLevel * 0.08;
    }

    // Draw stretchy sticky adhesion strands when tugging off the canal wall!
    if (w.adhesion > 0.08 && (Math.abs(w.tugOffsetX) > 2 || Math.abs(w.tugOffsetY) > 2)) {
      ctx.save();
      const strands = w.type === 'plug' ? 6 : 3;
      for (let i = 0; i < strands; i++) {
        const a = (i / strands) * Math.PI * 2;
        const ax = w.anchorX + Math.cos(a) * w.rx * 0.45;
        const ay = w.anchorY + Math.sin(a) * w.ry * 0.45;
        const bx = cx + Math.cos(a) * w.rx * 0.35;
        const by = cy + Math.sin(a) * w.ry * 0.35;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + bx) * 0.5, (ay + by) * 0.5, bx, by);
        ctx.strokeStyle = 'rgba(232, 198, 114, 0.58)';
        ctx.lineWidth = Math.max(1.2, 4.0 * w.adhesion);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(w.angle);
    ctx.scale(depthScale, depthScale);

    // Deep hollow ambient-occlusion shadow behind the wax chunk (crucial for 3D craggy depth!)
    ctx.save();
    ctx.shadowColor = 'rgba(26, 8, 4, 0.72)';
    ctx.shadowBlur = w.adhesion <= 0.08 ? 22 : 12;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 7;
    ctx.drawImage(w.sprite, -w.spriteOx, -w.spriteOy);
    ctx.restore();

    // Wet/softened glistening sheen & micro-foam overlay from softening drops
    if (w.wetness > 0.06) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, w.rx * 0.85, w.ry * 0.85, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(205, 248, 255, ${w.wetness * 0.24})`;
      ctx.fill();
      ctx.restore();
    }

    // Subtle shimmer contour when a giant plug is softened OR a wall_plaque is scraped loose & ready for forceps!
    if (w.type === 'plug' && w.hardness <= 0.4 && w.adhesion > 0.05) {
      const pulse = 0.45 + 0.35 * Math.sin(this.time * 5);
      ctx.beginPath();
      ctx.moveTo(w.points[0].x, w.points[0].y);
      for (let i = 1; i < w.points.length; i++) ctx.lineTo(w.points[i].x, w.points[i].y);
      ctx.closePath();
      ctx.strokeStyle = `rgba(170, 242, 255, ${pulse})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else if (w.needsScoop && w.scrapedLoose && !w.extracted) {
      // Glowing emerald-gold contour signaling "刮松啦！快用夹子夹出来！"
      const pulse = 0.5 + 0.35 * Math.sin(this.time * 6);
      ctx.beginPath();
      ctx.moveTo(w.points[0].x, w.points[0].y);
      for (let i = 1; i < w.points.length; i++) ctx.lineTo(w.points[i].x, w.points[i].y);
      ctx.closePath();
      ctx.strokeStyle = `rgba(130, 245, 186, ${pulse})`;
      ctx.lineWidth = 3.0;
      ctx.stroke();
    } else if (w.needsScoop && !w.scrapedLoose && this.tool === 'scoop') {
      // Subtle warm guide outline when Ring Ear Scoop is active so player spots wall-stuck slabs immediately!
      const pulse = 0.32 + 0.25 * Math.sin(this.time * 4.5);
      ctx.beginPath();
      ctx.moveTo(w.points[0].x, w.points[0].y);
      for (let i = 1; i < w.points.length; i++) ctx.lineTo(w.points[i].x, w.points[i].y);
      ctx.closePath();
      ctx.strokeStyle = `rgba(255, 218, 118, ${pulse})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.restore();

    // Live scraping progress arc on wall_plaque while being slowly peeled up with the Ear Scoop!
    if (w.needsScoop && !w.scrapedLoose && w.crackLevel > 0.03 && w.crackLevel < 0.99) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 20, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * w.crackLevel);
      ctx.strokeStyle = '#ffd86e';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff5d1';
      ctx.fillText(`刮松 ${Math.round(w.crackLevel * 100)}%`, cx, cy + 4);
      ctx.restore();
    }
  }

  _drawDroplets(ctx) {
    for (const d of this.droplets) {
      ctx.save();
      const g = ctx.createRadialGradient(d.x - 1.5, d.y - 1.5, 0.5, d.x, d.y, d.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, 'rgba(182, 242, 255, 0.88)');
      g.addColorStop(1, 'rgba(100, 200, 240, 0.25)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawParticles(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'bubble') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(220, 250, 255, 0.5)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (p.kind === 'flake') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.65, p.r * 2, p.r * 1.3);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Glossy curved dark-chrome real endoscope tools entering from the bottom of the lens (matching the reference photo!)
  _drawTool(ctx) {
    const tx = this.toolPos.x;
    const ty = this.toolPos.y;
    // Shaft anchors naturally at the bottom-left edge of the circular endoscope lens
    const baseX = this.CX - 95 + (tx - this.CX) * 0.35;
    const baseY = this.S + 55;
    const angle = Math.atan2(ty - baseY, tx - baseX);
    const shaftLen = Math.hypot(tx - baseX, ty - baseY);

    ctx.save();

    // Realistic curved tool shadow cast onto canal/earwax
    ctx.save();
    ctx.translate(8, 12);
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(tx, ty);
    ctx.strokeStyle = 'rgba(24, 6, 3, 0.36)';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    ctx.translate(tx, ty);
    ctx.rotate(angle);

    if (this.tool === 'scoop') {
      // Glossy curved dark-gunmetal real ear scoop (inspired directly by the livestream screenshot!)
      this._drawChromeShaft(ctx, -shaftLen, -14, 10, '#a8adb5', '#343840');

      // Curved spoon bowl head
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(6, 0, 22, 13, 0, 0, Math.PI * 2);
      const spoonGrad = ctx.createRadialGradient(2, -4, 2, 6, 0, 24);
      spoonGrad.addColorStop(0, '#eef3f9');
      spoonGrad.addColorStop(0.28, '#959ba4');
      spoonGrad.addColorStop(0.68, '#4e5058');
      spoonGrad.addColorStop(1, '#26242a');
      ctx.fillStyle = spoonGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 248, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Concave scooped inner shadow + bright white LED pinpoint reflections!
      ctx.beginPath();
      ctx.ellipse(8, 1, 14, 7.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(24, 20, 26, 0.38)';
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(12, -5, 5, 2.2, -0.25, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fill();
      ctx.restore();
    } else if (this.tool === 'forceps') {
      // Precision ENT alligator forceps entering from bottom
      this._drawChromeShaft(ctx, -shaftLen, -10, 10, '#cfd6df', '#444b55');
      ctx.fillStyle = '#6f7784';
      ctx.fillRect(-14, -6, 10, 12);

      const spread = 0.08 + this.jawOpen * 0.44;
      // Upper jaw
      ctx.save();
      ctx.translate(-5, -2.5);
      ctx.rotate(-spread);
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(28, -1.8);
      ctx.lineTo(31, 2.5);
      ctx.lineTo(0, 2.8);
      ctx.closePath();
      ctx.fillStyle = '#dfe6ef';
      ctx.fill();
      ctx.strokeStyle = '#3f4752';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Lower jaw
      ctx.save();
      ctx.translate(-5, 2.5);
      ctx.rotate(spread);
      ctx.beginPath();
      ctx.moveTo(0, -2.8);
      ctx.lineTo(31, -2.5);
      ctx.lineTo(28, 1.8);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fillStyle = '#bcc5d0';
      ctx.fill();
      ctx.strokeStyle = '#3f4752';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    } else if (this.tool === 'drops') {
      // Translucent softening-drop cannula
      this._drawChromeShaft(ctx, -shaftLen, -20, 12, 'rgba(225, 248, 255, 0.8)', 'rgba(98, 178, 212, 0.7)');
      ctx.fillStyle = 'rgba(130, 228, 255, 0.58)';
      ctx.fillRect(-shaftLen, -4, shaftLen - 16, 8);
      ctx.beginPath();
      ctx.moveTo(-20, -6);
      ctx.lineTo(12, -2.2);
      ctx.lineTo(12, 2.2);
      ctx.lineTo(-20, 6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(224, 248, 255, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(110, 195, 228, 0.9)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      const dropR = this.pointer.down ? 5.2 : 3.6 + Math.sin(this.time * 4) * 0.5;
      ctx.beginPath();
      ctx.arc(15, 0, dropR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(195, 248, 255, 0.94)';
      ctx.fill();
    } else if (this.tool === 'suction') {
      // Stainless micro-suction tube
      this._drawChromeShaft(ctx, -shaftLen, 10, 11, '#d8e1ec', '#4b5562');
      ctx.beginPath();
      ctx.ellipse(11, 0, 4, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#12181f';
      ctx.fill();
      ctx.strokeStyle = '#f0f6fc';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (this.pointer.down) {
        for (let i = 0; i < 3; i++) {
          const phase = (this.time * 3.4 + i * 0.33) % 1;
          const dist = 56 * (1 - phase) + 14;
          ctx.beginPath();
          ctx.arc(12, 0, dist, -0.62, 0.62);
          ctx.strokeStyle = `rgba(155, 236, 255, ${(1 - phase) * 0.68})`;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }
    } else if (this.tool === 'swab') {
      // Classic "解压挖耳屎" Medical Cotton Swab — snowy white bud visibly turns golden-yellow as it wipes ear oil!
      this._drawChromeShaft(ctx, -shaftLen, -12, 6.5, '#f2e0be', '#b8945e');

      const d = this.swabDirty;
      const tipR = Math.round(252 - d * 24);
      const tipG = Math.round(250 - d * 68);
      const tipB = Math.round(244 - d * 168);
      const edgeR = Math.round(234 - d * 36);
      const edgeG = Math.round(228 - d * 88);
      const edgeB = Math.round(218 - d * 172);

      const cottonGrad = ctx.createRadialGradient(8, -4, 3, 6, 0, 24);
      cottonGrad.addColorStop(0, `rgb(${tipR}, ${tipG}, ${tipB})`);
      cottonGrad.addColorStop(0.7, `rgb(${edgeR}, ${edgeG}, ${edgeB})`);
      cottonGrad.addColorStop(1, `rgba(${edgeR - 20}, ${edgeG - 22}, ${edgeB - 20}, 0.92)`);

      ctx.beginPath();
      ctx.ellipse(6, 0, 23, 12.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = cottonGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = `rgba(${tipR}, ${tipG}, ${tipB}, 0.65)`;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(6 + i * 6, (i % 2) * 3, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (this.tool === 'feather') {
      this._drawChromeShaft(ctx, -shaftLen, -18, 7.5, '#e6c286', '#8d642e');
      const sway = Math.max(-0.35, Math.min(0.35, -this.toolPos.vx * 0.0007));
      ctx.rotate(sway);
      for (let i = -5; i <= 5; i++) {
        const a = i * 0.14;
        const len = 30 - Math.abs(i) * 2.2;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.quadraticCurveTo(0, i * 4, Math.cos(a) * len + 4, Math.sin(a) * len);
        ctx.strokeStyle = 'rgba(255, 250, 236, 0.78)';
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      const plumeGrad = ctx.createRadialGradient(8, 0, 3, 6, 0, 32);
      plumeGrad.addColorStop(0, '#fffdf8');
      plumeGrad.addColorStop(0.65, '#f9eed9');
      plumeGrad.addColorStop(1, 'rgba(245, 224, 185, 0.12)');
      ctx.beginPath();
      ctx.ellipse(4, 0, 24, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = plumeGrad;
      ctx.fill();
    }

    ctx.restore();
  }

  _drawChromeShaft(ctx, x1, x2, thickness, lightCol, darkCol) {
    const grad = ctx.createLinearGradient(0, -thickness * 0.5, 0, thickness * 0.5);
    grad.addColorStop(0, darkCol);
    grad.addColorStop(0.3, lightCol);
    grad.addColorStop(0.52, '#ffffff');
    grad.addColorStop(1, darkCol);
    ctx.fillStyle = grad;
    ctx.fillRect(x1, -thickness * 0.5, x2 - x1, thickness);
  }

  _drawEndoscopeLighting(ctx) {
    // Dynamic warm LED camera light following the tool tip
    const lx = this.toolPos.x;
    const ly = this.toolPos.y - 12;
    const radius = this.lightMode === 1 ? 330 : 280;

    ctx.save();
    const lightGrad = ctx.createRadialGradient(lx, ly, 12, lx, ly, radius);
    if (this.lightMode === 0) {
      lightGrad.addColorStop(0, 'rgba(255, 246, 228, 0.2)');
      lightGrad.addColorStop(0.5, 'rgba(255, 228, 195, 0.06)');
      lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (this.lightMode === 1) {
      lightGrad.addColorStop(0, 'rgba(245, 252, 255, 0.28)');
      lightGrad.addColorStop(0.55, 'rgba(232, 246, 255, 0.09)');
      lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      lightGrad.addColorStop(0, 'rgba(255, 214, 130, 0.24)');
      lightGrad.addColorStop(0.55, 'rgba(255, 190, 96, 0.07)');
      lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = lightGrad;
    ctx.fillRect(0, 0, this.S, this.S);
    ctx.restore();

    // Very soft edge lens glass sheen
    ctx.save();
    const vig = ctx.createRadialGradient(this.CX, this.CY, CanalGeometry.LENS_R * 0.84, this.CX, this.CY, CanalGeometry.LENS_R);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(255, 242, 228, 0.16)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.S, this.S);
    ctx.restore();
  }

  _drawSafeExitAndRimGuide(ctx) {
    const carrying =
      (this.grabbedWax && this.grabbedWax.adhesion <= 0.12) ||
      (this.scoopedWax && this.scoopedWax.adhesion <= 0.12);
    const safeStart = Math.PI * 0.5 - 0.58;
    const safeEnd = Math.PI * 0.5 + 0.58;

    ctx.save();

    // 1. Subtle outer-ring caution arc around earwax (EXCLUDING the bottom safe exit!)
    const distT = CanalGeometry.distFromTunnel(this.toolPos.x, this.toolPos.y);
    const nearSensitiveRim =
      !this._isInSafeExitChannel(this.toolPos.x, this.toolPos.y) &&
      distT > CanalGeometry.CANAL_R - 22 &&
      this.pointer.down &&
      this.tool !== 'feather' &&
      this.tool !== 'drops' &&
      this.tool !== 'swab';
    const rimAlpha = nearSensitiveRim ? 0.42 + this.forceLevel * 0.45 : 0.14;
    const rimColor =
      nearSensitiveRim && this.forceLevel > 0.42
        ? `rgba(255, 108, 108, ${rimAlpha})`
        : `rgba(255, 210, 186, ${rimAlpha})`;

    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.arc(this.TCX, this.TCY, CanalGeometry.CANAL_R + 2, safeEnd, safeStart + Math.PI * 2);
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = nearSensitiveRim ? 2.6 : 1.5;
    ctx.stroke();

    // 2. Bottom Safe Extraction Channel (golden-emerald glow arc — zero wall penalty!)
    const exitPulse = carrying ? 0.65 + 0.25 * Math.sin(this.time * 7) : 0.34;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(this.TCX, this.TCY, CanalGeometry.EXTRACT_R - 4, safeStart, safeEnd);
    ctx.strokeStyle = `rgba(128, 242, 184, ${exitPulse})`;
    ctx.lineWidth = carrying ? 4.5 : 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Soft glowing safe exit wedge at bottom edge
    const gx = this.TCX;
    const gy = this.TCY + CanalGeometry.EXTRACT_R + 18;
    const g = ctx.createRadialGradient(gx, gy, 8, gx, gy, 95);
    g.addColorStop(0, `rgba(116, 238, 176, ${carrying ? 0.3 : 0.14})`);
    g.addColorStop(1, 'rgba(116, 238, 176, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(gx, gy, 95, 0, Math.PI * 2);
    ctx.fill();

    // Crisp subtle bottom exit label right inside the safe corridor
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(218, 255, 234, ${carrying ? 0.95 : 0.68})`;
    ctx.fillText(carrying ? '⬇ 拖到这里安全拔出 ⬇' : '⬇ 安全出口（拉出不扣分）', this.TCX, this.TCY + CanalGeometry.EXTRACT_R + 22);

    ctx.restore();
  }

  // Mobile touch offset visual guide: faint ring at fingertip + dashed stem to unobstructed tool tip above!
  _drawTouchGuide(ctx) {
    if (!this.isTouchActive || !this.pointer.down || this.failed || this.completed) return;
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(this.touchRaw.x, this.touchRaw.y);
    ctx.lineTo(this.toolPos.x, this.toolPos.y);
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(this.touchRaw.x, this.touchRaw.y, 14, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.4)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // Real-time hand force gauge arc right near the tool tip so operator can control pressure smoothly!
  _drawForceIndicator(ctx) {
    if (!this.pointer.down || this.failed || this.completed) return;
    if (this.tool === 'feather' || this.tool === 'drops' || this.tool === 'swab') return;

    const f = Math.max(0.05, Math.min(1, this.forceLevel));
    const tx = this.toolPos.x;
    const ty = this.toolPos.y;
    const r = 28;
    const startA = -Math.PI * 0.85;
    const totalA = Math.PI * 0.7;

    let col = '#72e6a8'; // gentle green
    if (f >= 0.75) col = '#ff6b6b'; // too hard red
    else if (f >= 0.42) col = '#ffd36e'; // caution amber

    ctx.save();
    // Track background
    ctx.beginPath();
    ctx.arc(tx, ty, r, startA, startA + totalA);
    ctx.strokeStyle = 'rgba(20, 12, 8, 0.45)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Active force fill
    ctx.beginPath();
    ctx.arc(tx, ty, r, startA, startA + totalA * f);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  _drawFloatingTexts(ctx) {
    ctx.save();
    ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    for (const f of this.floatingTexts) {
      const a = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(22, 10, 4, 0.78)';
      ctx.fillText(f.text, f.x + 1.5, f.y + 1.5);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }
}

window.EarMinerEngine = EarMinerEngine;
