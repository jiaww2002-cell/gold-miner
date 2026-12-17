// Core Canvas Physics, Endoscope Renderer & Tactile Tool Engine for "黄金矿工"

class EarMinerEngine {
  constructor(canvas, audio, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;
    this.cb = callbacks || {};

    this.W = CanalGeometry.WIDTH;
    this.H = CanalGeometry.HEIGHT;

    this.tool = 'scoop'; // 'scoop' | 'forceps' | 'drops' | 'suction' | 'feather'
    this.lightMode = 0; // 0: warm soft, 1: bright clinical, 2: golden glow

    // Pointer & tool state
    this.pointer = { x: 240, y: 290, down: false, inside: false };
    this.toolPos = { x: 240, y: 290, vx: 0, vy: 0 };
    this.jawOpen = 1.0; // 1 = wide open, 0 = clamped
    this.grabbedWax = null;
    this.grabOffset = { x: 0, y: 0 };
    this.scoopedWax = null;

    // Level state
    this.level = null;
    this.waxes = [];
    this.extractedList = [];
    this.initialTotalWeight = 1;
    this.extractedWeight = 0;
    this.comfort = 100;
    this.completed = false;

    // Visual effects & organic environment
    this.time = 0;
    this.shake = 0;
    this.particles = [];
    this.droplets = [];
    this.floatingTexts = [];
    this.wallBlushes = [];
    this.hairs = this._generateEarHairs();
    this.skinMottles = this._generateSkinTexture();
    this.lastDropEmit = 0;
    this.lastHintTime = 0;
    this.wallBumpCooldown = 0;

    this._raf = null;
    this._lastTs = 0;

    this._bindEvents();
  }

  _generateEarHairs() {
    const hairs = [];
    for (let i = 0; i < 38; i++) {
      const isTop = i % 2 === 0;
      const x = 18 + Math.random() * 340;
      const baseY = isTop ? CanalGeometry.topY(x) - 2 : CanalGeometry.bottomY(x) + 2;
      const len = 14 + Math.random() * 24 * (1 - x / 420);
      const baseAngle = isTop
        ? Math.PI * 0.36 + (Math.random() - 0.5) * 0.45
        : -Math.PI * 0.36 + (Math.random() - 0.5) * 0.45;
      hairs.push({ x, baseY, len, baseAngle, bend: 0, vBend: 0, isTop });
    }
    return hairs;
  }

  _generateSkinTexture() {
    const spots = [];
    for (let i = 0; i < 65; i++) {
      const x = 40 + Math.random() * 790;
      const isTop = Math.random() > 0.5;
      const wallY = isTop ? CanalGeometry.topY(x) : CanalGeometry.bottomY(x);
      const y = wallY + (isTop ? -1 : 1) * (10 + Math.random() * 95);
      spots.push({
        x,
        y,
        rx: 18 + Math.random() * 44,
        ry: 8 + Math.random() * 18,
        alpha: 0.03 + Math.random() * 0.05,
        warm: Math.random() > 0.5
      });
    }
    return spots;
  }

  _bindEvents() {
    const getPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * this.W,
        y: ((clientY - rect.top) / rect.height) * this.H
      };
    };

    const onDown = (e) => {
      e.preventDefault();
      this.audio.ensureInit();
      const p = getPos(e);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.down = true;
      this.pointer.inside = true;
      this._onToolPress();
    };

    const onMove = (e) => {
      const p = getPos(e);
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
      if (this.pointer.down) {
        this.pointer.down = false;
        this._onToolRelease();
      }
    };

    this.canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    this.canvas.addEventListener('mouseleave', onLeave);

    this.canvas.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('touchmove', (e) => {
      if (this.pointer.down) {
        e.preventDefault();
        onMove(e);
      }
    }, { passive: false });
    window.addEventListener('touchend', onUp);
  }

  loadLevel(levelObj) {
    this.level = levelObj;
    this.waxes = levelObj.build();
    this.extractedList = [];
    this.extractedWeight = 0;
    this.initialTotalWeight = Math.max(
      1,
      this.waxes.reduce((sum, w) => sum + w.weightMg, 0)
    );
    this.comfort = 100;
    this.completed = false;
    this.grabbedWax = null;
    this.scoopedWax = null;
    this.particles = [];
    this.droplets = [];
    this.floatingTexts = [];
    this.wallBlushes = [];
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

  _tryGrabForceps() {
    const tx = this.toolPos.x;
    const ty = this.toolPos.y;
    // Prioritize larger / grabbable pieces within jaw tip
    const priority = { hard: 4, soft: 3, flake: 2, crumb: 1 };
    let best = null;
    let bestScore = -1;

    for (const w of this.waxes) {
      if (w.extracted) continue;
      if (this._hitTestWax(tx, ty, w, 14)) {
        const dist = Math.hypot(tx - w.x, ty - w.y);
        const score = priority[w.type] * 100 - dist;
        if (score > bestScore) {
          bestScore = score;
          best = w;
        }
      }
    }

    if (best) {
      this.grabbedWax = best;
      this.grabOffset.x = best.x - tx;
      this.grabOffset.y = best.y - ty;
      best.highlightFlash = 1.0;

      if (best.type === 'hard' && best.hardness > 0.52 && best.adhesion > 0.35) {
        this._hint('这块老矿又硬又紧！先用【软化滴剂】喷泡软化，或用【耳勺】撬松边缘哦');
      }
    }
  }

  _emitDroplet() {
    const tx = this.toolPos.x + 8;
    const ty = this.toolPos.y + 4;
    for (let i = 0; i < 2; i++) {
      this.droplets.push({
        x: tx + (Math.random() - 0.5) * 6,
        y: ty + (Math.random() - 0.5) * 6,
        vx: 115 + Math.random() * 85,
        vy: (Math.random() - 0.5) * 55 + 18,
        r: 4 + Math.random() * 2.5,
        life: 0.75
      });
    }
    this.audio.playDropFizz();
  }

  _spawnParticles(x, y, count, opts = {}) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (opts.minSpd ?? 20) + Math.random() * (opts.maxSpd ?? 90);
      this.particles.push({
        x: x + (Math.random() - 0.5) * (opts.spread ?? 10),
        y: y + (Math.random() - 0.5) * (opts.spread ?? 10),
        vx: Math.cos(a) * spd + (opts.biasX ?? 0),
        vy: Math.sin(a) * spd + (opts.biasY ?? 0),
        r: (opts.minR ?? 1.8) + Math.random() * (opts.maxR ?? 3.2),
        color: opts.color || '#ffd984',
        kind: opts.kind || 'dust', // 'dust' | 'bubble' | 'sparkle'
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
    this.wallBlushes.push({ x, y, r: 22 + strength * 24, alpha: Math.min(0.65, 0.35 + strength * 0.25) });
  }

  _hurtComfort(amount, x, y, msg) {
    if (this.wallBumpCooldown > 0) return;
    this.wallBumpCooldown = 0.38;
    this.comfort = Math.max(15, this.comfort - amount);
    this.audio.playBumpWall(amount >= 5);
    this._addWallBlush(x, y, amount / 6);
    if (msg) this._hint(msg);
    this._emitHud();
  }

  _extractWax(w, viaSuction = false) {
    if (w.extracted) return;
    w.extracted = true;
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
      textureDots: w.textureDots
    });
    this.extractedWeight = +(this.extractedWeight + w.weightMg).toFixed(1);

    if (viaSuction) {
      this.audio.playCrumbSuck();
      this._spawnParticles(this.toolPos.x, this.toolPos.y, 6, {
        color: w.palette.hi,
        minSpd: 15,
        maxSpd: 55,
        kind: 'sparkle',
        life: 0.45
      });
    } else {
      this.audio.playPopExtract(w.weightMg);
      if (w.weightMg >= 25) {
        this.shake = Math.max(this.shake, 9);
        this._hint(`🎉 哇塞！整块拔出【${w.name}】+${w.weightMg} mg，太解压了！`);
      }
      this._spawnParticles(Math.max(40, w.x), w.y, w.weightMg >= 25 ? 24 : 12, {
        color: '#ffe07d',
        minSpd: 35,
        maxSpd: 140,
        kind: 'sparkle',
        life: 0.9
      });
    }

    this._spawnFloatingText(
      Math.max(85, Math.min(this.W - 110, w.x)),
      Math.max(60, w.y - 12),
      `+${w.weightMg.toFixed(1)} mg`,
      w.weightMg >= 20 ? '#ffd36e' : '#fff0be'
    );

    if (this.cb.onExtract) {
      this.cb.onExtract(this.extractedList[this.extractedList.length - 1]);
    }
    this._emitHud();
    this._checkCompletion();
  }

  _checkCompletion() {
    if (this.completed) return;
    const remaining = this.waxes.filter((w) => !w.extracted);
    const pct = this.getCleanPercent();
    if (remaining.length === 0 || pct >= 99) {
      // Auto-clear any microscopic leftover if 99%+
      this.completed = true;
      this.audio.setSuctionActive(false);
      this.audio.playVictory();
      if (this.cb.onComplete) {
        this.cb.onComplete({
          totalWeight: this.extractedWeight,
          pieces: this.extractedList.length,
          comfort: Math.round(this.comfort)
        });
      }
    }
  }

  getCleanPercent() {
    const remWeight = this.waxes.reduce((s, w) => s + (w.extracted ? 0 : w.weightMg), 0);
    const done = Math.max(0, 1 - remWeight / this.initialTotalWeight);
    const remCount = this.waxes.filter((w) => !w.extracted).length;
    if (remCount === 0) return 100;
    return Math.min(99, Math.round(done * 100));
  }

  _emitHud() {
    if (this.cb.onHudUpdate) {
      this.cb.onHudUpdate({
        cleanPct: this.getCleanPercent(),
        comfort: Math.round(this.comfort),
        totalWeight: this.extractedWeight,
        pieces: this.extractedList.length,
        maxPiece: this.extractedList.reduce((m, p) => Math.max(m, p.weightMg), 0),
        depthMm: +(Math.max(2.0, (this.toolPos.x / CanalGeometry.EARDRUM_X) * 26.5)).toFixed(1)
      });
    }
  }

  update(dt) {
    this.time += dt;
    if (this.wallBumpCooldown > 0) this.wallBumpCooldown -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);

    // Target tool position clamped gently to canal bounds
    let targetX = Math.max(18, Math.min(this.W - 60, this.pointer.x));
    let targetY = Math.max(36, Math.min(this.H - 36, this.pointer.y));

    // Prevent tool from penetrating deep beyond the eardrum
    const drumLimitX = CanalGeometry.eardrumX(targetY) - 10;
    if (targetX > drumLimitX) {
      if (this.tool !== 'feather' && targetX > drumLimitX + 6) {
        this._hurtComfort(6, drumLimitX, targetY, '哎呀！碰到敏感的鼓膜了，稍微往左退一点~');
      }
      targetX = drumLimitX;
    }

    // Check wall bump for rigid tools
    const topWall = CanalGeometry.topY(targetX);
    const botWall = CanalGeometry.bottomY(targetX);
    const wallMargin = this.tool === 'feather' ? 2 : 9;
    if (targetY < topWall + wallMargin) {
      if (this.tool !== 'feather' && targetY < topWall - 6 && this.pointer.down) {
        this._hurtComfort(3.5, targetX, topWall, '轻点轻点~ 刮到上耳道壁啦');
      }
      targetY = topWall + wallMargin;
    } else if (targetY > botWall - wallMargin) {
      if (this.tool !== 'feather' && targetY > botWall + 6 && this.pointer.down) {
        this._hurtComfort(3.5, targetX, botWall, '轻点轻点~ 刮到下耳道壁啦');
      }
      targetY = botWall - wallMargin;
    }

    // Smoothly follow pointer (heavier feel when tugging adhered wax)
    const followRate = this.grabbedWax && this.grabbedWax.adhesion > 0.15 ? 9 : 22;
    const prevX = this.toolPos.x;
    const prevY = this.toolPos.y;
    this.toolPos.x += (targetX - this.toolPos.x) * Math.min(1, dt * followRate);
    this.toolPos.y += (targetY - this.toolPos.y) * Math.min(1, dt * followRate);
    this.toolPos.vx = (this.toolPos.x - prevX) / Math.max(0.001, dt);
    this.toolPos.vy = (this.toolPos.y - prevY) / Math.max(0.001, dt);
    const toolSpeed = Math.hypot(this.toolPos.vx, this.toolPos.vy);

    // Animate forceps jaws
    const targetJaw = this.tool === 'forceps' && this.pointer.down ? 0.08 : 1.0;
    this.jawOpen += (targetJaw - this.jawOpen) * Math.min(1, dt * 18);

    // Update ear hair sway
    for (const h of this.hairs) {
      const dx = this.toolPos.x - h.x;
      const dy = this.toolPos.y - h.baseY;
      const d = Math.hypot(dx, dy);
      if (d < 42) {
        const push = ((42 - d) / 42) * (this.toolPos.vx * 0.0015);
        h.vBend += push * 22 * dt;
      }
      // Spring back to 0
      h.vBend += -h.bend * 28 * dt;
      h.vBend *= Math.pow(0.08, dt);
      h.bend = Math.max(-0.9, Math.min(0.9, h.bend + h.vBend));
    }

    // Active tool logic
    if (this.tool === 'scoop') this._updateScoop(dt, toolSpeed);
    else if (this.tool === 'forceps') this._updateForceps(dt, toolSpeed);
    else if (this.tool === 'drops') this._updateDrops(dt);
    else if (this.tool === 'suction') this._updateSuction(dt);
    else if (this.tool === 'feather') this._updateFeather(dt, toolSpeed);

    // Always update flying droplets & fizzing wax
    this._updateDroplets(dt);
    this._updateWaxes(dt);
    this._updateEffects(dt);

    // Update live depth HUD smoothly
    if (Math.floor(this.time * 12) !== Math.floor((this.time - dt) * 12)) {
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

    // If currently cradling a loose wax piece in the scoop, carry it smoothly
    if (this.scoopedWax && !this.scoopedWax.extracted) {
      const w = this.scoopedWax;
      const dist = Math.hypot(w.x - tx, w.y - ty);
      if (dist < Math.max(58, w.rx + 36)) {
        const carry = Math.min(1, dt * 16);
        w.x += (tx - 5 - w.x) * carry;
        w.y += (ty - w.y) * carry;
        w.vx = this.toolPos.vx * 0.3;
        w.vy = this.toolPos.vy * 0.3;
      } else {
        this.scoopedWax = null;
      }
    }

    // Contact & scraping against all waxes
    for (const w of this.waxes) {
      if (w.extracted) continue;
      if (!this._hitTestWax(tx, ty, w, 13)) continue;

      const moveFactor = Math.min(2.2, 0.35 + toolSpeed / 220);

      if (w.adhesion > 0.05) {
        // Scraping / peeling adhered wax
        const effectiveRate = w.type === 'hard'
          ? (0.28 + (1 - w.hardness) * 0.75) * moveFactor
          : 1.05 * moveFactor;

        w.adhesion = Math.max(0, w.adhesion - effectiveRate * dt);
        w.peelProgress = Math.min(1, 1 - w.adhesion / w.maxAdhesion);
        w.highlightFlash = 0.65;

        if (toolSpeed > 25) {
          this.audio.playScrape(Math.min(1, toolSpeed / 350));
          if (Math.random() < 0.35) {
            this._spawnParticles(tx, ty, 2, {
              color: w.palette.hi,
              minSpd: 15,
              maxSpd: 65,
              biasX: -25,
              life: 0.45
            });
          }
        }

        // Gentle wiggle while prying
        w.tugOffsetX = Math.max(-6, Math.min(6, this.toolPos.vx * 0.015));
        w.tugOffsetY = Math.max(-5, Math.min(5, this.toolPos.vy * 0.015));

        // Detached!
        if (w.adhesion <= 0.05) {
          w.adhesion = 0;
          w.wall = null;
          w.tugOffsetX = 0;
          w.tugOffsetY = 0;
          this.audio.playPeelSnap(w.rx / 35);
          this._spawnParticles(w.x, w.y, 10, {
            color: w.palette.hi,
            minSpd: 25,
            maxSpd: 90,
            life: 0.55
          });
          if (w.type === 'hard') {
            this.shake = Math.max(this.shake, 5);
            this._hint('老矿已经完全撬松！换【精密耳镊】整块夹出来，爽感翻倍！');
          } else if (!this.scoopedWax) {
            this.scoopedWax = w;
          }
        }
      } else {
        // Loose wax: push/scoop smoothly toward exit!
        if (!this.scoopedWax && w.type !== 'hard') {
          this.scoopedWax = w;
        }
        w.vx += this.toolPos.vx * 0.35 * dt * 10;
        w.vy += this.toolPos.vy * 0.35 * dt * 10;
        if (toolSpeed > 30) this.audio.playScrape(0.35);
      }
    }
  }

  _updateForceps(dt, toolSpeed) {
    if (!this.pointer.down || !this.grabbedWax || this.grabbedWax.extracted) return;
    const w = this.grabbedWax;
    const desiredX = this.toolPos.x + this.grabOffset.x;
    const desiredY = this.toolPos.y + this.grabOffset.y;

    if (w.adhesion > 0.08) {
      // Elastic resistance while peeling/pulling adhered wax!
      const dx = desiredX - w.anchorX;
      const dy = desiredY - w.anchorY;
      const pullDist = Math.hypot(dx, dy);

      // Softened/soft/flake pieces peel cleanly under pull
      const resist = w.type === 'hard' ? 0.45 + w.hardness * 1.45 : 0.35;
      const maxStretch = w.type === 'hard' ? 28 : 22;

      w.tugOffsetX = Math.max(-maxStretch, Math.min(maxStretch, dx * 0.42));
      w.tugOffsetY = Math.max(-maxStretch, Math.min(maxStretch, dy * 0.42));
      w.peelProgress = Math.min(1, 1 - w.adhesion / w.maxAdhesion + pullDist / 120);

      if (pullDist > 12) {
        const pullPower = Math.min(2.2, pullDist / 38);
        this.audio.playStretch(Math.min(1, pullDist / 60));

        // If super hard & dry and player yanks way too far -> slips + slight ouch
        if (w.type === 'hard' && w.hardness > 0.52 && pullDist > 78) {
          this._hurtComfort(
            4.5,
            w.x,
            w.y,
            '拉扯太疼啦！先用【3 软化滴剂】喷泡软化老矿，再轻松拔出！'
          );
          w.tugOffsetX = 0;
          w.tugOffsetY = 0;
          this.grabbedWax = null;
          this.audio.playForcepsClick(false);
          return;
        }

        // Reduce adhesion steadily as you tug!
        const loosenRate = (pullPower / resist) * (w.type === 'hard' ? 0.58 : 1.45);
        w.adhesion = Math.max(0, w.adhesion - loosenRate * dt);

        if (Math.random() < 0.25) {
          this._spawnParticles(w.x, w.y, 1, {
            color: w.palette.hi,
            minSpd: 15,
            maxSpd: 50,
            life: 0.4
          });
        }

        // DETACH POP!
        if (w.adhesion <= 0.08) {
          w.adhesion = 0;
          w.wall = null;
          w.x += w.tugOffsetX;
          w.y += w.tugOffsetY;
          w.tugOffsetX = 0;
          w.tugOffsetY = 0;
          this.audio.playPeelSnap(w.rx / 28);
          if (w.type === 'hard') {
            this.shake = Math.max(this.shake, 8);
            this._hint('松动脱壳啦！稳稳往左侧耳道口拉出整块大金矿！');
          }
          this._spawnParticles(w.x, w.y, 14, {
            color: w.palette.hi,
            minSpd: 35,
            maxSpd: 115,
            life: 0.65
          });
        }
      }
    } else {
      // Completely free! Carry smoothly inside the canal!
      const follow = 18;
      w.x += (desiredX - w.x) * Math.min(1, dt * follow);
      w.y += (desiredY - w.y) * Math.min(1, dt * follow);
      w.vx = this.toolPos.vx * 0.25;
      w.vy = this.toolPos.vy * 0.25;
      w.angle += (this.toolPos.vy * 0.0004 - w.angle * 0.6) * dt;
      if (toolSpeed > 45 && w.rx > 35) {
        this.audio.playStretch(0.35);
      }
    }
  }

  _updateDrops(dt) {
    if (!this.pointer.down) return;
    if (this.time - this.lastDropEmit > 0.14) {
      this.lastDropEmit = this.time;
      this._emitDroplet();
    }
  }

  _updateDroplets(dt) {
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 120 * dt;
      d.life -= dt;

      let hit = false;
      for (const w of this.waxes) {
        if (w.extracted) continue;
        if (this._hitTestWax(d.x, d.y, w, 12)) {
          hit = true;
          w.wetness = Math.min(1, w.wetness + 0.24);
          w.hardness = Math.max(0.12, w.hardness - 0.18);
          w.adhesion = Math.max(w.type === 'hard' ? 0.22 : 0.08, w.adhesion - 0.11);
          w.fizzTimer = 2.6;
          w.highlightFlash = 0.8;
          this.audio.playDropFizz();
          this._spawnParticles(d.x, d.y, 6, {
            color: '#c9f3ff',
            kind: 'bubble',
            minSpd: 12,
            maxSpd: 52,
            biasY: -18,
            life: 0.75
          });
          if (w.type === 'hard' && w.hardness <= 0.35 && w.wetness > 0.65) {
            this._hint('起泡软化完成！快用【2 精密耳镊】夹住整块拔出来！');
          }
          break;
        }
      }

      const top = CanalGeometry.topY(d.x);
      const bot = CanalGeometry.bottomY(d.x);
      if (hit || d.life <= 0 || d.y < top || d.y > bot || d.x > CanalGeometry.EARDRUM_X) {
        if (!hit && (d.y < top || d.y > bot)) {
          this._spawnParticles(d.x, Math.max(top, Math.min(bot, d.y)), 3, {
            color: '#bdefff',
            kind: 'bubble',
            minSpd: 8,
            maxSpd: 32,
            life: 0.45
          });
        }
        this.droplets.splice(i, 1);
      }
    }
  }

  _updateSuction(dt) {
    if (!this.pointer.down) return;
    const tx = this.toolPos.x + 6;
    const ty = this.toolPos.y;

    // Swirling suction air particles
    if (Math.random() < 0.65) {
      const a = (Math.random() - 0.5) * 1.4;
      const dist = 42 + Math.random() * 58;
      const px = tx + Math.cos(a) * dist;
      const py = ty + Math.sin(a) * dist;
      this.particles.push({
        x: px,
        y: py,
        vx: (tx - px) * 5.2,
        vy: (ty - py) * 5.2,
        r: 1.6 + Math.random() * 1.4,
        color: 'rgba(180, 238, 255, 0.85)',
        kind: 'sparkle',
        life: 0.24,
        maxLife: 0.24
      });
    }

    for (const w of this.waxes) {
      if (w.extracted) continue;
      const dx = tx - w.x;
      const dy = ty - w.y;
      const dist = Math.hypot(dx, dy);

      if (w.type === 'crumb' && dist < 135) {
        // Rapid vacuum pull!
        w.adhesion = Math.max(0, w.adhesion - 2.5 * dt);
        const pull = (1 - dist / 145) * 540;
        w.vx += (dx / Math.max(1, dist)) * pull * dt * 5.5;
        w.vy += (dy / Math.max(1, dist)) * pull * dt * 5.5;
        if (dist < 22) {
          this._extractWax(w, true);
        }
      } else if (w.type === 'flake' && w.adhesion <= 0.1 && dist < 95) {
        // Gently pull loose flakes toward nozzle
        const pull = (1 - dist / 100) * 180;
        w.vx += (dx / Math.max(1, dist)) * pull * dt * 2.5;
        w.vy += (dy / Math.max(1, dist)) * pull * dt * 2.5;
        if (dist < 20 && w.rx < 36) {
          this._extractWax(w, true);
        }
      }
    }
  }

  _updateFeather(dt, toolSpeed) {
    if (toolSpeed < 20) return;
    const tx = this.toolPos.x;
    const ty = this.toolPos.y;
    const top = CanalGeometry.topY(tx);
    const bot = CanalGeometry.bottomY(tx);
    const nearWall = ty - top < 48 || bot - ty < 48 || this.pointer.down;

    if (nearWall) {
      this.audio.playFeatherBrush(Math.min(1, toolSpeed / 320));
      if (this.comfort < 100) {
        this.comfort = Math.min(100, this.comfort + dt * 14);
        this._emitHud();
      }
      if (Math.random() < 0.35) {
        this._spawnParticles(tx + 8, ty, 1, {
          color: '#ffe8b6',
          kind: 'sparkle',
          minSpd: 6,
          maxSpd: 26,
          life: 0.75
        });
      }
    }

    // Gently dust loose crumbs leftward
    for (const w of this.waxes) {
      if (w.extracted || w.type !== 'crumb') continue;
      const dist = Math.hypot(tx - w.x, ty - w.y);
      if (dist < 38) {
        w.vx += this.toolPos.vx * 0.22 * dt * 8;
        w.vy += this.toolPos.vy * 0.22 * dt * 8;
      }
    }
  }

  _updateWaxes(dt) {
    for (const w of this.waxes) {
      if (w.extracted) continue;

      if (w.highlightFlash > 0) w.highlightFlash = Math.max(0, w.highlightFlash - dt * 2.5);

      // Active fizzing bubbles on softened wax
      if (w.fizzTimer > 0) {
        w.fizzTimer = Math.max(0, w.fizzTimer - dt);
        if (Math.random() < 0.22) {
          this._spawnParticles(
            w.x + (Math.random() - 0.5) * w.rx * 1.2,
            w.y + (Math.random() - 0.5) * w.ry * 1.1,
            1,
            {
              color: '#d8f6ff',
              kind: 'bubble',
              minSpd: 6,
              maxSpd: 24,
              biasY: -16,
              life: 0.7
            }
          );
        }
      }

      if (w.adhesion <= 0.05) {
        // Free-moving soft physics inside ear canal
        if (this.grabbedWax !== w) {
          w.x += w.vx * dt;
          w.y += w.vy * dt;
          w.vx *= Math.pow(0.03, dt);
          w.vy *= Math.pow(0.03, dt);
          w.angle += w.vAngle * dt;
          w.vAngle *= Math.pow(0.05, dt);
        }

        // Constrain softly within canal walls (unless exiting left!)
        if (w.x > CanalGeometry.EXIT_X) {
          const padY = Math.min(w.ry * 0.65, 34);
          const minY = CanalGeometry.topY(w.x) + padY;
          const maxY = CanalGeometry.bottomY(w.x) - padY;
          if (w.y < minY) {
            w.y = minY;
            w.vy = Math.abs(w.vy) * 0.2;
          } else if (w.y > maxY) {
            w.y = maxY;
            w.vy = -Math.abs(w.vy) * 0.2;
          }
          const maxX = CanalGeometry.eardrumX(w.y) - w.rx * 0.55;
          if (w.x > maxX) {
            w.x = maxX;
            w.vx = -Math.abs(w.vx) * 0.2;
          }
        }

        // Check extraction past left ear entrance!
        if (w.x < CanalGeometry.EXIT_X) {
          this._extractWax(w, false);
        }
      } else {
        // Gently spring tug offset back when not grabbed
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
    ctx.save();

    // Subtle extraction camera micro-shake
    if (this.shake > 0.1) {
      const sx = (Math.random() - 0.5) * this.shake;
      const sy = (Math.random() - 0.5) * this.shake;
      ctx.translate(sx, sy);
    }

    this._drawCanalBackground(ctx);
    this._drawEardrum(ctx);
    this._drawCanalWalls(ctx);
    this._drawEarHairs(ctx);
    this._drawExitZone(ctx);
    this._drawWaxes(ctx);
    this._drawDroplets(ctx);
    this._drawParticles(ctx);
    this._drawTool(ctx);
    this._drawEndoscopeLighting(ctx);
    this._drawFloatingTexts(ctx);

    ctx.restore();
  }

  _drawCanalBackground(ctx) {
    // Deep organic ear canal lumen gradient (warm rose-amber getting deeper near eardrum)
    const grad = ctx.createLinearGradient(0, 0, this.W, 0);
    grad.addColorStop(0, '#c67d69');
    grad.addColorStop(0.25, '#d48d77');
    grad.addColorStop(0.6, '#c47664');
    grad.addColorStop(0.88, '#a45749');
    grad.addColorStop(1, '#7a3b34');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.W, this.H);

    // Subtle curved depth rings inside the canal lumen for 3D tunnel perspective
    ctx.save();
    for (let x = 140; x <= 800; x += 72) {
      const cy = CanalGeometry.centerY(x);
      const hh = CanalGeometry.halfHeight(x);
      ctx.beginPath();
      ctx.ellipse(x, cy, 18, hh + 6, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.strokeStyle = 'rgba(110, 46, 36, 0.14)';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(x + 4, cy, 18, hh + 4, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.strokeStyle = 'rgba(255, 212, 185, 0.08)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawEardrum(ctx) {
    const cx = CanalGeometry.EARDRUM_X + 18;
    const cy = CanalGeometry.centerY(CanalGeometry.EARDRUM_X);
    const pulse = Math.sin(this.time * 2.1) * 1.4;

    ctx.save();
    // Pearlescent translucent tympanic membrane
    const drumGrad = ctx.createRadialGradient(cx - 18, cy - 12, 10, cx, cy, 118);
    drumGrad.addColorStop(0, '#fce9e2');
    drumGrad.addColorStop(0.35, '#ecc2b9');
    drumGrad.addColorStop(0.72, '#cc8e85');
    drumGrad.addColorStop(1, '#995750');

    ctx.beginPath();
    ctx.ellipse(cx + pulse * 0.4, cy, 52, 96, -0.12, 0, Math.PI * 2);
    ctx.fillStyle = drumGrad;
    ctx.fill();

    // Subtle malleus (hammer bone) ridge
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 64);
    ctx.quadraticCurveTo(cx - 10, cy - 20, cx - 2, cy + 4);
    ctx.strokeStyle = 'rgba(255, 240, 232, 0.55)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Classic ENT "Cone of Light" (光锥) — shines brighter when canal is clean!
    const cleanFactor = 0.45 + (this.getCleanPercent() / 100) * 0.55;
    const coneGrad = ctx.createLinearGradient(cx - 4, cy + 2, cx - 34, cy + 54);
    coneGrad.addColorStop(0, `rgba(255, 255, 248, ${0.65 * cleanFactor})`);
    coneGrad.addColorStop(1, 'rgba(255, 245, 230, 0)');
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy + 2);
    ctx.lineTo(cx - 34, cy + 48);
    ctx.lineTo(cx - 14, cy + 58);
    ctx.closePath();
    ctx.fillStyle = coneGrad;
    ctx.fill();

    // Rim shadow around eardrum annulus
    ctx.beginPath();
    ctx.ellipse(cx + pulse * 0.4, cy, 52, 96, -0.12, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(128, 52, 46, 0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  _drawCanalWalls(ctx) {
    const breath = Math.sin(this.time * 1.6) * 2.0;

    // Upper flesh wall
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.W, 0);
    for (let x = this.W; x >= 0; x -= 16) {
      ctx.lineTo(x, CanalGeometry.topY(x) + breath * Math.sin(x * 0.008));
    }
    ctx.closePath();

    const topGrad = ctx.createLinearGradient(0, 0, 0, 260);
    topGrad.addColorStop(0, '#5a2821');
    topGrad.addColorStop(0.55, '#9d4f43');
    topGrad.addColorStop(0.88, '#d98f79');
    topGrad.addColorStop(1, '#f0b29a');
    ctx.fillStyle = topGrad;
    ctx.fill();

    // Soft glossy inner rim on upper wall
    ctx.beginPath();
    for (let x = 0; x <= this.W; x += 16) {
      const y = CanalGeometry.topY(x) + breath * Math.sin(x * 0.008);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255, 221, 199, 0.35)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Lower flesh wall
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, this.H);
    ctx.lineTo(this.W, this.H);
    for (let x = this.W; x >= 0; x -= 16) {
      ctx.lineTo(x, CanalGeometry.bottomY(x) - breath * Math.sin(x * 0.008));
    }
    ctx.closePath();

    const botGrad = ctx.createLinearGradient(0, this.H, 0, this.H - 260);
    botGrad.addColorStop(0, '#54231d');
    botGrad.addColorStop(0.55, '#994c40');
    botGrad.addColorStop(0.88, '#d88c76');
    botGrad.addColorStop(1, '#f0b199');
    ctx.fillStyle = botGrad;
    ctx.fill();

    // Glossy inner rim on lower wall
    ctx.beginPath();
    for (let x = 0; x <= this.W; x += 16) {
      const y = CanalGeometry.bottomY(x) - breath * Math.sin(x * 0.008);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255, 221, 199, 0.32)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Subtle organic mottling on wall tissue
    ctx.save();
    for (const s of this.skinMottles) {
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = s.warm
        ? `rgba(255, 200, 170, ${s.alpha})`
        : `rgba(110, 38, 30, ${s.alpha})`;
      ctx.fill();
    }
    ctx.restore();

    // Sensitive bump blush ripples
    for (const b of this.wallBlushes) {
      const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
      g.addColorStop(0, `rgba(255, 78, 86, ${b.alpha})`);
      g.addColorStop(1, 'rgba(255, 78, 86, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawEarHairs(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const h of this.hairs) {
      const ang = h.baseAngle + h.bend + Math.sin(this.time * 1.4 + h.x) * 0.03;
      const midX = h.x + Math.cos(ang) * h.len * 0.55;
      const midY = h.baseY + Math.sin(ang) * h.len * 0.55;
      const tipX = h.x + Math.cos(ang + 0.18) * h.len;
      const tipY = h.baseY + Math.sin(ang + 0.18) * h.len;

      ctx.beginPath();
      ctx.moveTo(h.x, h.baseY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.strokeStyle = 'rgba(72, 42, 30, 0.34)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawExitZone(ctx) {
    // Subtle golden glow strip on left edge so player clearly sees extraction zone
    const g = ctx.createLinearGradient(0, 0, CanalGeometry.EXIT_X + 20, 0);
    g.addColorStop(0, 'rgba(255, 214, 110, 0.22)');
    g.addColorStop(0.7, 'rgba(255, 214, 110, 0.05)');
    g.addColorStop(1, 'rgba(255, 214, 110, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CanalGeometry.EXIT_X + 20, this.H);

    // Soft dashed extraction threshold line
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(CanalGeometry.EXIT_X, CanalGeometry.topY(CanalGeometry.EXIT_X) + 8);
    ctx.lineTo(CanalGeometry.EXIT_X, CanalGeometry.bottomY(CanalGeometry.EXIT_X) - 8);
    ctx.strokeStyle = 'rgba(255, 224, 140, 0.26)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  _drawWaxes(ctx) {
    // Render order: flakes -> hard plugs -> soft lumps -> crumbs on top
    const order = { flake: 1, hard: 2, soft: 3, crumb: 4 };
    const sorted = this.waxes
      .filter((w) => !w.extracted)
      .sort((a, b) => {
        if (a === this.grabbedWax) return 1;
        if (b === this.grabbedWax) return -1;
        return order[a.type] - order[b.type];
      });

    for (const w of sorted) {
      this._drawSingleWax(ctx, w);
    }
  }

  _drawSingleWax(ctx, w) {
    const cx = w.x + w.tugOffsetX;
    const cy = w.y + w.tugOffsetY;

    // Draw stretchy waxy adhesion strands when being tugged off wall!
    if (w.adhesion > 0.08 && (Math.abs(w.tugOffsetX) > 2 || Math.abs(w.tugOffsetY) > 2)) {
      ctx.save();
      const strands = w.type === 'hard' ? 5 : 3;
      for (let i = 0; i < strands; i++) {
        const spread = (i - (strands - 1) / 2) * (w.rx * 0.35);
        const ax = w.anchorX + spread * 0.6;
        const ay = w.anchorY + (w.wall === 'top' ? -w.ry * 0.4 : w.wall === 'bottom' ? w.ry * 0.4 : spread * 0.4);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.quadraticCurveTo((ax + cx) * 0.5, (ay + cy) * 0.5, cx + spread * 0.4, cy);
        ctx.strokeStyle = 'rgba(235, 185, 92, 0.55)';
        ctx.lineWidth = Math.max(1.2, 4.2 * w.adhesion);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(w.angle);

    // Subtle lift tilt when flake is peeling
    if (w.type === 'flake' && w.peelProgress > 0.05 && w.wall) {
      const dir = w.wall === 'top' ? 1 : -1;
      ctx.translate(0, dir * w.peelProgress * 6);
      ctx.rotate(-dir * w.peelProgress * 0.14);
    }

    // Soft ambient shadow beneath wax piece
    ctx.save();
    ctx.translate(4, 6);
    this._traceOrganicPoly(ctx, w.points);
    ctx.fillStyle = 'rgba(42, 16, 8, 0.34)';
    ctx.fill();
    ctx.restore();

    // Main wax body fill with organic 3D shading gradient
    this._traceOrganicPoly(ctx, w.points);
    const bodyGrad = ctx.createRadialGradient(
      -w.rx * 0.28,
      -w.ry * 0.32,
      Math.max(2, w.rx * 0.1),
      0,
      0,
      Math.max(w.rx, w.ry) * 1.15
    );
    bodyGrad.addColorStop(0, w.palette.hi);
    bodyGrad.addColorStop(0.55, w.palette.base);
    bodyGrad.addColorStop(1, w.palette.shade);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Clip inside shape for organic surface texture & wetness sheen
    ctx.save();
    ctx.clip();

    // Internal waxy speckles / ridges
    for (const d of w.textureDots) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = d.dark ? 'rgba(65, 28, 6, 0.22)' : 'rgba(255, 240, 195, 0.22)';
      ctx.fill();
    }

    // Wet/softened glistening aqua-gold coating from softening drops
    if (w.wetness > 0.05) {
      ctx.fillStyle = `rgba(182, 242, 255, ${w.wetness * 0.24})`;
      ctx.fillRect(-w.rx * 1.4, -w.ry * 1.4, w.rx * 2.8, w.ry * 2.8);
    }

    // Specular glossy highlight (stronger when wet or soft)
    const specAlpha = w.type === 'hard' ? 0.18 + w.wetness * 0.35 : 0.35 + w.wetness * 0.25;
    ctx.beginPath();
    ctx.ellipse(-w.rx * 0.28, -w.ry * 0.32, w.rx * 0.38, w.ry * 0.24, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 250, 232, ${specAlpha})`;
    ctx.fill();

    ctx.restore();

    // Crisp rim outline
    this._traceOrganicPoly(ctx, w.points);
    ctx.strokeStyle =
      w.highlightFlash > 0.1
        ? `rgba(255, 244, 185, ${0.4 + w.highlightFlash * 0.5})`
        : w.palette.rim;
    ctx.lineWidth = w.type === 'crumb' ? 1.0 : 1.7;
    ctx.stroke();

    // Helpful subtle shimmer ring on a softened big plug ready for forceps!
    if (w.type === 'hard' && w.hardness <= 0.4 && w.adhesion > 0.05) {
      const pulse = 0.45 + 0.35 * Math.sin(this.time * 5);
      this._traceOrganicPoly(ctx, w.points);
      ctx.strokeStyle = `rgba(166, 240, 255, ${pulse})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  _traceOrganicPoly(ctx, pts) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    const len = pts.length;
    const firstMidX = (pts[len - 1].x + pts[0].x) * 0.5;
    const firstMidY = (pts[len - 1].y + pts[0].y) * 0.5;
    ctx.moveTo(firstMidX, firstMidY);
    for (let i = 0; i < len; i++) {
      const p = pts[i];
      const next = pts[(i + 1) % len];
      const midX = (p.x + next.x) * 0.5;
      const midY = (p.y + next.y) * 0.5;
      ctx.quadraticCurveTo(p.x, p.y, midX, midY);
    }
    ctx.closePath();
  }

  _drawDroplets(ctx) {
    for (const d of this.droplets) {
      ctx.save();
      const g = ctx.createRadialGradient(d.x - 1.5, d.y - 1.5, 0.5, d.x, d.y, d.r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, 'rgba(170, 238, 255, 0.85)');
      g.addColorStop(1, 'rgba(90, 195, 235, 0.3)');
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
        ctx.fillStyle = 'rgba(208, 248, 255, 0.45)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawTool(ctx) {
    const tx = this.toolPos.x;
    const ty = this.toolPos.y;
    // Shaft comes smoothly from left canal entrance
    const baseX = -40;
    const baseY = CanalGeometry.centerY(20) + (ty - 290) * 0.42;
    const angle = Math.atan2(ty - baseY, tx - baseX);

    ctx.save();

    // Soft drop shadow cast by tool onto ear canal
    ctx.save();
    ctx.translate(6, 12);
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(tx, ty);
    ctx.strokeStyle = 'rgba(30, 10, 6, 0.28)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    ctx.translate(tx, ty);
    ctx.rotate(angle);

    const shaftLen = Math.hypot(tx - baseX, ty - baseY);

    if (this.tool === 'scoop') {
      // Metallic cylindrical shaft
      this._drawMetalShaft(ctx, -shaftLen, -14, 7.5, '#d6dde4', '#707b86');
      // Tapered neck
      this._drawMetalShaft(ctx, -16, -2, 4.5, '#e8eef5', '#87939f');
      // Iconic curved ring scoop loop (环形挖耳勺)
      ctx.beginPath();
      ctx.ellipse(9, 0, 13, 8.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#eef4fa';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(92, 104, 118, 0.7)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Subtle LED glint on scoop tip
      ctx.beginPath();
      ctx.arc(16, -3, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 252, 224, 0.9)';
      ctx.fill();
    } else if (this.tool === 'forceps') {
      // Sleek ENT alligator forceps shaft
      this._drawMetalShaft(ctx, -shaftLen, -10, 8.5, '#cfd6de', '#5f6a75');
      // Hinge collar
      ctx.fillStyle = '#8b96a3';
      ctx.fillRect(-14, -5.5, 10, 11);

      // Articulated serrated jaws!
      const spread = 0.08 + this.jawOpen * 0.44;
      // Upper jaw
      ctx.save();
      ctx.translate(-5, -2.5);
      ctx.rotate(-spread);
      ctx.beginPath();
      ctx.moveTo(0, -2.5);
      ctx.lineTo(24, -1.5);
      ctx.lineTo(27, 2.2);
      ctx.lineTo(0, 2.5);
      ctx.closePath();
      ctx.fillStyle = '#e5ecf2';
      ctx.fill();
      ctx.strokeStyle = '#5f6973';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Lower jaw
      ctx.save();
      ctx.translate(-5, 2.5);
      ctx.rotate(spread);
      ctx.beginPath();
      ctx.moveTo(0, -2.5);
      ctx.lineTo(27, -2.2);
      ctx.lineTo(24, 1.5);
      ctx.lineTo(0, 2.5);
      ctx.closePath();
      ctx.fillStyle = '#d3dce4';
      ctx.fill();
      ctx.strokeStyle = '#5f6973';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    } else if (this.tool === 'drops') {
      // Translucent glass/silicone dropper
      this._drawMetalShaft(ctx, -shaftLen, -22, 11, 'rgba(220, 246, 255, 0.72)', 'rgba(110, 185, 215, 0.65)');
      // Liquid column inside dropper
      ctx.fillStyle = 'rgba(128, 224, 255, 0.55)';
      ctx.fillRect(-shaftLen, -3.5, shaftLen - 16, 7);
      // Tapered nozzle tip
      ctx.beginPath();
      ctx.moveTo(-22, -5.5);
      ctx.lineTo(10, -2);
      ctx.lineTo(10, 2);
      ctx.lineTo(-22, 5.5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(218, 245, 255, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(120, 195, 225, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Hanging shimmer drop
      const dropR = this.pointer.down ? 4.8 : 3.4 + Math.sin(this.time * 4) * 0.5;
      ctx.beginPath();
      ctx.arc(13, 0, dropR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(180, 244, 255, 0.9)';
      ctx.fill();
    } else if (this.tool === 'suction') {
      // Stainless micro-suction cannula
      this._drawMetalShaft(ctx, -shaftLen, 8, 9.5, '#d5dee8', '#5c6976');
      // Dark hollow suction bore opening
      ctx.beginPath();
      ctx.ellipse(9, 0, 3.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#182128';
      ctx.fill();
      ctx.strokeStyle = '#eef5fc';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Active suction airflow arcs
      if (this.pointer.down) {
        for (let i = 0; i < 3; i++) {
          const phase = ((this.time * 3.2 + i * 0.33) % 1);
          const dist = 54 * (1 - phase) + 12;
          ctx.beginPath();
          ctx.arc(10, 0, dist, -0.58, 0.58);
          ctx.strokeStyle = `rgba(145, 232, 255, ${(1 - phase) * 0.65})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    } else if (this.tool === 'feather') {
      // Warm bamboo handle
      this._drawMetalShaft(ctx, -shaftLen, -18, 7, '#e2be82', '#946c34');
      // Fluffy goose feather plume!
      const sway = Math.max(-0.35, Math.min(0.35, -this.toolPos.vy * 0.0008));
      ctx.rotate(sway);
      const plumeGrad = ctx.createRadialGradient(8, 0, 3, 6, 0, 30);
      plumeGrad.addColorStop(0, '#fffdf7');
      plumeGrad.addColorStop(0.65, '#f8edd8');
      plumeGrad.addColorStop(1, 'rgba(245, 224, 185, 0.15)');

      for (let i = -5; i <= 5; i++) {
        const a = i * 0.14;
        const len = 28 - Math.abs(i) * 2.2;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.quadraticCurveTo(0, i * 3.8, Math.cos(a) * len + 4, Math.sin(a) * len);
        ctx.strokeStyle = 'rgba(255, 250, 236, 0.72)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(4, 0, 22, 13, 0, 0, Math.PI * 2);
      ctx.fillStyle = plumeGrad;
      ctx.fill();
    }

    ctx.restore();
  }

  _drawMetalShaft(ctx, x1, x2, thickness, lightCol, darkCol) {
    const grad = ctx.createLinearGradient(0, -thickness * 0.5, 0, thickness * 0.5);
    grad.addColorStop(0, darkCol);
    grad.addColorStop(0.32, lightCol);
    grad.addColorStop(0.55, '#ffffff');
    grad.addColorStop(1, darkCol);
    ctx.fillStyle = grad;
    ctx.fillRect(x1, -thickness * 0.5, x2 - x1, thickness);
  }

  _drawEndoscopeLighting(ctx) {
    // Dynamic warm LED spotlight centered around the tool tip
    const lx = this.toolPos.x + 28;
    const ly = this.toolPos.y;
    const radius = this.lightMode === 1 ? 410 : 340;

    ctx.save();
    const lightGrad = ctx.createRadialGradient(lx, ly, 16, lx, ly, radius);
    if (this.lightMode === 0) {
      lightGrad.addColorStop(0, 'rgba(255, 246, 226, 0.17)');
      lightGrad.addColorStop(0.5, 'rgba(255, 230, 195, 0.05)');
      lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else if (this.lightMode === 1) {
      lightGrad.addColorStop(0, 'rgba(242, 250, 255, 0.24)');
      lightGrad.addColorStop(0.55, 'rgba(230, 244, 255, 0.08)');
      lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      lightGrad.addColorStop(0, 'rgba(255, 214, 132, 0.22)');
      lightGrad.addColorStop(0.55, 'rgba(255, 190, 96, 0.06)');
      lightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = lightGrad;
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.restore();

    // Realistic dark circular endoscope lens vignette
    ctx.save();
    const vig = ctx.createRadialGradient(
      this.W * 0.5,
      this.H * 0.5,
      this.H * 0.42,
      this.W * 0.5,
      this.H * 0.5,
      this.W * 0.62
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.75, 'rgba(10, 4, 2, 0.28)');
    vig.addColorStop(1, 'rgba(6, 2, 1, 0.86)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.W, this.H);

    // Subtle endoscope crosshair reticle near center
    ctx.strokeStyle = 'rgba(255, 232, 190, 0.11)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(this.W * 0.5, this.H * 0.5, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawFloatingTexts(ctx) {
    ctx.save();
    ctx.font = 'bold 17px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    for (const f of this.floatingTexts) {
      const a = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(18, 10, 4, 0.72)';
      ctx.fillText(f.text, f.x + 1.5, f.y + 1.5);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }
}

window.EarMinerEngine = EarMinerEngine;
