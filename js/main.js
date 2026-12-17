// Main UI Controller & Golden Specimen Tray Renderer for "黄金矿工"

(function () {
  const TOOL_META = {
    scoop: { name: '环形耳勺', hint: '按住沿耳壁刮剥薄片，撬松后向左拖出' },
    forceps: { name: '精密耳镊', hint: '对准矿块按住夹紧，稳稳向左整块拔出' },
    drops: { name: '软化滴剂', hint: '按住向硬块喷洒起泡，软化顽固老矿' },
    suction: { name: '负压微吸', hint: '按住开启吸力，靠近金砂碎屑一键吸光' },
    feather: { name: '鹅毛棒', hint: '轻柔滑过耳道壁，安抚并恢复顾客满意度' }
  };

  const LIGHT_NAMES = ['💡 柔光', '💡 临床亮光', '💡 暖金光'];

  // DOM Elements
  const gameCanvas = document.getElementById('gameCanvas');
  const trayCanvas = document.getElementById('trayCanvas');
  const levelSelect = document.getElementById('levelSelect');
  const cleanFill = document.getElementById('cleanFill');
  const cleanPct = document.getElementById('cleanPct');
  const comfortFill = document.getElementById('comfortFill');
  const comfortPct = document.getElementById('comfortPct');
  const hudDepth = document.getElementById('hudDepth');
  const hudToolName = document.getElementById('hudToolName');
  const hudActionHint = document.getElementById('hudActionHint');
  const toastBanner = document.getElementById('toastBanner');
  const goldWeight = document.getElementById('goldWeight');
  const pieceCount = document.getElementById('pieceCount');
  const maxPiece = document.getElementById('maxPiece');
  const minerRank = document.getElementById('minerRank');
  const levelDiff = document.getElementById('levelDiff');
  const levelStory = document.getElementById('levelStory');
  const trayEmptyHint = document.getElementById('trayEmptyHint');
  const btnAudio = document.getElementById('btnAudio');
  const btnLight = document.getElementById('btnLight');
  const btnReset = document.getElementById('btnReset');
  const toolBtns = Array.from(document.querySelectorAll('.tool-btn'));

  // Victory Modal Elements
  const victoryModal = document.getElementById('victoryModal');
  const repWeight = document.getElementById('repWeight');
  const repPieces = document.getElementById('repPieces');
  const repComfort = document.getElementById('repComfort');
  const repRank = document.getElementById('repRank');
  const btnReplay = document.getElementById('btnReplay');
  const btnNextLevel = document.getElementById('btnNextLevel');

  // Fail Modal Elements
  const failModal = document.getElementById('failModal');
  const failClean = document.getElementById('failClean');
  const failComfort = document.getElementById('failComfort');
  const btnRetryFail = document.getElementById('btnRetryFail');

  // Specimen Tray Renderer
  class SpecimenTray {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.W = canvas.width;
      this.H = canvas.height;
      this.items = [];
      this._animLoop();
    }

    clear() {
      this.items = [];
      trayEmptyHint.classList.remove('hidden');
    }

    addItem(wax) {
      trayEmptyHint.classList.add('hidden');
      // Scale down proportionally so even a colossal nugget fits nicely on the velvet dish
      const scale = wax.type === 'hard' ? 0.56 : wax.type === 'soft' ? 0.65 : wax.type === 'flake' ? 0.68 : 0.95;
      // Pick a nice resting spot inside the circular dish
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * (wax.type === 'hard' ? 42 : 76);
      const targetX = this.W * 0.5 + Math.cos(angle) * dist * 1.15;
      const targetY = this.H * 0.52 + Math.sin(angle) * dist * 0.72;

      this.items.push({
        wax,
        scale,
        x: targetX,
        y: targetY - 40,
        targetY,
        vy: 0,
        rot: (Math.random() - 0.5) * 1.2,
        settled: false,
        flash: 1.0
      });
    }

    _animLoop() {
      const step = () => {
        this._update();
        this._draw();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    _update() {
      for (const it of this.items) {
        if (!it.settled) {
          it.vy += 1.4;
          it.y += it.vy;
          if (it.y >= it.targetY) {
            it.y = it.targetY;
            it.vy *= -0.35;
            if (Math.abs(it.vy) < 1.1) {
              it.vy = 0;
              it.settled = true;
            }
          }
        }
        if (it.flash > 0) it.flash = Math.max(0, it.flash - 0.04);
      }
    }

    _draw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.W, this.H);

      // Velvet collector dish background
      const dishGrad = ctx.createRadialGradient(
        this.W * 0.5,
        this.H * 0.48,
        16,
        this.W * 0.5,
        this.H * 0.52,
        142
      );
      dishGrad.addColorStop(0, '#362720');
      dishGrad.addColorStop(0.76, '#1f1613');
      dishGrad.addColorStop(1, '#120d0b');

      ctx.beginPath();
      ctx.ellipse(this.W * 0.5, this.H * 0.52, 136, 98, 0, 0, Math.PI * 2);
      ctx.fillStyle = dishGrad;
      ctx.fill();

      // Brushed brass tray rim
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(230, 178, 84, 0.55)';
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(this.W * 0.5, this.H * 0.52, 126, 89, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.2)';
      ctx.stroke();

      // Draw every collected golden specimen
      for (const it of this.items) {
        const w = it.wax;
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.rot);
        ctx.scale(it.scale, it.scale);

        // Shadow
        ctx.save();
        ctx.translate(3, 5);
        this._tracePoly(ctx, w.points);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fill();
        ctx.restore();

        // Body
        this._tracePoly(ctx, w.points);
        const g = ctx.createRadialGradient(-w.rx * 0.25, -w.ry * 0.25, 2, 0, 0, Math.max(w.rx, w.ry));
        g.addColorStop(0, w.palette.hi);
        g.addColorStop(0.6, w.palette.base);
        g.addColorStop(1, w.palette.shade);
        ctx.fillStyle = g;
        ctx.fill();

        ctx.strokeStyle = it.flash > 0.1 ? `rgba(255, 244, 180, ${0.4 + it.flash * 0.6})` : w.palette.rim;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Specular golden shine
        ctx.beginPath();
        ctx.ellipse(-w.rx * 0.25, -w.ry * 0.25, w.rx * 0.34, w.ry * 0.2, -0.35, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 248, 220, 0.35)';
        ctx.fill();

        ctx.restore();
      }
    }

    _tracePoly(ctx, pts) {
      if (!pts || pts.length < 3) return;
      ctx.beginPath();
      const len = pts.length;
      ctx.moveTo((pts[len - 1].x + pts[0].x) * 0.5, (pts[len - 1].y + pts[0].y) * 0.5);
      for (let i = 0; i < len; i++) {
        const p = pts[i];
        const n = pts[(i + 1) % len];
        ctx.quadraticCurveTo(p.x, p.y, (p.x + n.x) * 0.5, (p.y + n.y) * 0.5);
      }
      ctx.closePath();
    }
  }

  function computeRank(weightMg, comfort) {
    if (weightMg >= 260 && comfort >= 85) return '传奇掘金王';
    if (weightMg >= 160 && comfort >= 80) return '黄金采耳大师';
    if (weightMg >= 80) return '金牌掘金手';
    if (weightMg >= 30) return '熟练采耳师';
    return '见习矿工';
  }

  // Toast Notification
  let toastTimer = null;
  function showToast(msg) {
    toastBanner.textContent = msg;
    toastBanner.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.classList.remove('show');
    }, 3000);
  }

  // Initialize Core Systems
  const audio = new ASMRAudio();
  const tray = new SpecimenTray(trayCanvas);
  let currentLevelIdx = 0;

  const engine = new EarMinerEngine(gameCanvas, audio, {
    onHint: (msg) => showToast(msg),
    onExtract: (wax) => tray.addItem(wax),
    onHudUpdate: (data) => {
      cleanFill.style.width = `${data.cleanPct}%`;
      cleanPct.textContent = `${data.cleanPct}%`;

      comfortFill.style.width = `${data.comfort}%`;
      comfortPct.textContent = `${data.comfort}%`;
      comfortFill.classList.remove('warn', 'danger');
      if (data.comfort <= 55) comfortFill.classList.add('danger');
      else if (data.comfort < 78) comfortFill.classList.add('warn');

      hudDepth.textContent = `焦距 ${data.depthMm.toFixed(1)}mm`;
      goldWeight.textContent = `${data.totalWeight.toFixed(1)} mg`;
      pieceCount.textContent = `${data.pieces} 块`;
      maxPiece.textContent = `${data.maxPiece.toFixed(1)} mg`;
      minerRank.textContent = computeRank(data.totalWeight, data.comfort);
    },
    onComplete: (summary) => {
      repWeight.textContent = `${summary.totalWeight.toFixed(1)} mg`;
      repPieces.textContent = `${summary.pieces} 块`;
      repComfort.textContent = `${summary.comfort}%`;
      repRank.textContent = computeRank(summary.totalWeight, summary.comfort);
      btnNextLevel.textContent =
        currentLevelIdx < LEVELS.length - 1 ? '前往下一矿区 →' : '再来一局随机盲盒 →';
      setTimeout(() => {
        victoryModal.classList.remove('hidden');
      }, 450);
    },
    onFail: (summary) => {
      failClean.textContent = `${summary.cleanPct}%`;
      failComfort.textContent = `${summary.comfort}%`;
      failModal.classList.remove('hidden');
    }
  });

  // Populate Level Dropdown
  LEVELS.forEach((lv, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = lv.title;
    levelSelect.appendChild(opt);
  });

  function selectTool(toolKey) {
    engine.setTool(toolKey);
    toolBtns.forEach((b) => {
      b.classList.toggle('active', b.dataset.tool === toolKey);
    });
    const meta = TOOL_META[toolKey];
    if (meta) {
      hudToolName.textContent = meta.name;
      hudActionHint.textContent = meta.hint;
    }
  }

  function loadLevelByIndex(idx) {
    currentLevelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    levelSelect.value = String(currentLevelIdx);
    const lv = LEVELS[currentLevelIdx];
    levelDiff.textContent = lv.difficulty;
    levelStory.textContent = lv.story;
    victoryModal.classList.add('hidden');
    failModal.classList.add('hidden');
    tray.clear();
    engine.loadLevel(lv);
    showToast(`已进入 ${lv.title}，祝你开采解压！`);
  }

  // Event Listeners
  toolBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.ensureInit();
      selectTool(btn.dataset.tool);
    });
  });

  levelSelect.addEventListener('change', (e) => {
    loadLevelByIndex(Number(e.target.value));
  });

  btnAudio.addEventListener('click', () => {
    const next = !audio.enabled;
    audio.setEnabled(next);
    btnAudio.textContent = next ? '🔊 音效开' : '🔇 音效关';
    if (next) audio.playForcepsClick(false);
  });

  btnLight.addEventListener('click', () => {
    const mode = engine.cycleLightMode();
    btnLight.textContent = LIGHT_NAMES[mode];
  });

  btnReset.addEventListener('click', () => {
    loadLevelByIndex(currentLevelIdx);
  });

  btnReplay.addEventListener('click', () => {
    loadLevelByIndex(currentLevelIdx);
  });

  btnRetryFail.addEventListener('click', () => {
    loadLevelByIndex(currentLevelIdx);
  });

  btnNextLevel.addEventListener('click', () => {
    if (currentLevelIdx < LEVELS.length - 1) {
      loadLevelByIndex(currentLevelIdx + 1);
    } else {
      loadLevelByIndex(LEVELS.length - 1);
    }
  });

  // Keyboard shortcuts (1-5 switch tools, R reset, M mute)
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (e.key === '1') selectTool('scoop');
    else if (e.key === '2') selectTool('forceps');
    else if (e.key === '3') selectTool('drops');
    else if (e.key === '4') selectTool('suction');
    else if (e.key === '5') selectTool('feather');
    else if (e.key.toLowerCase() === 'r') loadLevelByIndex(currentLevelIdx);
    else if (e.key.toLowerCase() === 'm') btnAudio.click();
  });

  // Boot Game!
  selectTool('scoop');
  loadLevelByIndex(0);
  engine.start();
})();
