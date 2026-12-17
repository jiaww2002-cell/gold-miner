// Main UI Controller, Outer Ear Depth Map & Realistic Specimen Tray for "黄金矿工"

(function () {
  const TOOL_META = {
    scoop: { name: '环形耳勺', hint: '按住贴着耳壁慢慢刮松粘死的大块耳屎，刮松后换夹子夹出' },
    forceps: { name: '精密耳镊', hint: '拔除粗毛，并把耳勺刮松的粘壁大耳屎与软化结石整块夹出' },
    drops: { name: '软化滴剂', hint: '按住向硬结石喷洒起泡，大幅软化老矿' },
    suction: { name: '负压微吸', hint: '按住开启强劲吸力，靠近碎屑一键吸光' },
    swab: { name: '医用棉签', hint: '按住轻擦耳道内的黄色油渍，直至干净闪亮' },
    feather: { name: '鹅毛棒', hint: '轻柔滑过外圈粉红耳壁，恢复顾客满意度' }
  };

  const MOOD_META = {
    calm: { label: '😌 放松配合', cls: 'calm' },
    enjoy: { label: '🥰 好舒服~', cls: 'enjoy' },
    ecstatic: { label: '🤩 爽翻了！通透！', cls: 'ecstatic' },
    ouch: { label: '😣 嘶…轻一点！', cls: 'ouch' },
    fail: { label: '😫 疼死了不采了！', cls: 'fail' }
  };

  const LIGHT_NAMES = ['💡 柔光', '💡 临床亮光', '💡 暖金光'];

  // DOM Elements
  const gameCanvas = document.getElementById('gameCanvas');
  const trayCanvas = document.getElementById('trayCanvas');
  const earMapCanvas = document.getElementById('earMapCanvas');
  const earMapDepth = document.getElementById('earMapDepth');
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

  const coinTotal = document.getElementById('coinTotal');
  const stepGuideText = document.getElementById('stepGuideText');
  const cntHairs = document.getElementById('cntHairs');
  const cntWax = document.getElementById('cntWax');
  const cntOil = document.getElementById('cntOil');
  const custAvatar = document.getElementById('custAvatar');
  const custName = document.getElementById('custName');
  const custMoodBadge = document.getElementById('custMoodBadge');
  const custQuote = document.getElementById('custQuote');

  // Victory Modal Elements
  const victoryModal = document.getElementById('victoryModal');
  const repWeight = document.getElementById('repWeight');
  const repCoins = document.getElementById('repCoins');
  const repComfort = document.getElementById('repComfort');
  const repRank = document.getElementById('repRank');
  const btnReplay = document.getElementById('btnReplay');
  const btnNextLevel = document.getElementById('btnNextLevel');

  // Fail Modal Elements
  const failModal = document.getElementById('failModal');
  const failClean = document.getElementById('failClean');
  const failComfort = document.getElementById('failComfort');
  const btnRetryFail = document.getElementById('btnRetryFail');

  // Sculpted Human Ear Silhouette + Real-time Endoscope Probe Depth Map
  class OuterEarMap {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.W = canvas.width;
      this.H = canvas.height;
      this.cleanPct = 0;
      this.comfort = 100;
      this.t = 0;
      this._loop();
    }

    setState(cleanPct, comfort) {
      this.cleanPct = cleanPct;
      this.comfort = comfort;
    }

    _loop() {
      const tick = () => {
        this.t += 0.04;
        this._draw();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }

    _draw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.W, this.H);

      // 1. Sculpted Outer Human Ear Silhouette on Left (x=18..105) + Ear Canal Cutaway to Right (x=96..294)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(96, 36);
      // Helix arch
      ctx.bezierCurveTo(84, 8, 44, 6, 26, 26);
      // Outer left rim -> Earlobe
      ctx.bezierCurveTo(10, 46, 12, 84, 24, 114);
      ctx.bezierCurveTo(36, 138, 72, 142, 88, 122);
      ctx.bezierCurveTo(96, 112, 102, 106, 114, 104);
      // Lower cutaway ear canal housing
      ctx.bezierCurveTo(165, 102, 232, 104, 276, 98);
      ctx.bezierCurveTo(302, 92, 304, 52, 276, 46);
      // Upper cutaway ear canal housing
      ctx.bezierCurveTo(232, 40, 165, 42, 114, 40);
      ctx.closePath();

      const skinGrad = ctx.createLinearGradient(16, 12, 290, 130);
      skinGrad.addColorStop(0, '#f8cfb4');
      skinGrad.addColorStop(0.35, '#e8a887');
      skinGrad.addColorStop(0.85, '#c97e61');
      skinGrad.addColorStop(1, '#a65e48');
      ctx.fillStyle = skinGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 224, 198, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Helix inner fold & Antihelix curves on outer ear
      ctx.beginPath();
      ctx.moveTo(86, 36);
      ctx.bezierCurveTo(74, 18, 46, 18, 34, 34);
      ctx.bezierCurveTo(22, 50, 24, 82, 34, 104);
      ctx.strokeStyle = 'rgba(138, 62, 42, 0.38)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(78, 44);
      ctx.bezierCurveTo(64, 32, 46, 36, 42, 56);
      ctx.bezierCurveTo(38, 76, 44, 96, 62, 104);
      ctx.strokeStyle = 'rgba(255, 228, 206, 0.48)';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // 2. Inner Ear Canal Tunnel Cutout (x=72..276)
      ctx.beginPath();
      ctx.moveTo(72, 56);
      ctx.bezierCurveTo(126, 54, 210, 56, 268, 54);
      ctx.quadraticCurveTo(286, 72, 268, 90);
      ctx.bezierCurveTo(210, 88, 126, 90, 72, 88);
      ctx.bezierCurveTo(54, 82, 54, 62, 72, 56);
      ctx.closePath();

      const tunnelGrad = ctx.createLinearGradient(68, 72, 282, 72);
      tunnelGrad.addColorStop(0, '#9c4b3f');
      tunnelGrad.addColorStop(0.55, '#bd6456');
      tunnelGrad.addColorStop(1, '#7a332e');
      ctx.fillStyle = tunnelGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(85, 26, 20, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Remaining wax mass indicator inside mini canal (shrinks as you clean!)
      const remainRatio = Math.max(0, 1 - this.cleanPct / 100);
      if (remainRatio > 0.02) {
        const wx = 175 + (1 - remainRatio) * 65;
        const wrx = 18 + remainRatio * 48;
        ctx.beginPath();
        ctx.ellipse(wx, 72, wrx, 12, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(226, 188, 86, 0.78)';
        ctx.fill();
      }

      // Tiny pearlescent Eardrum at deep right end
      ctx.beginPath();
      ctx.ellipse(273, 72, 6, 17, -0.15, 0, Math.PI * 2);
      ctx.fillStyle = '#f5d4cb';
      ctx.fill();

      // 3. Live Endoscope Camera Probe & LED Beam advancing deeper into the ear!
      const probeX = 116 + (this.cleanPct / 100) * 124;
      // Sleek probe line entering from left ear opening
      ctx.beginPath();
      ctx.moveTo(4, 76);
      ctx.lineTo(probeX, 72);
      ctx.strokeStyle = '#d7e2ec';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Cone of endoscope light from probe tip
      const beam = ctx.createLinearGradient(probeX, 72, probeX + 42, 72);
      beam.addColorStop(0, 'rgba(255, 240, 180, 0.55)');
      beam.addColorStop(1, 'rgba(255, 240, 180, 0)');
      ctx.beginPath();
      ctx.moveTo(probeX, 72);
      ctx.lineTo(probeX + 44, 54);
      ctx.lineTo(probeX + 44, 90);
      ctx.closePath();
      ctx.fillStyle = beam;
      ctx.fill();

      // Glowing camera tip dot (turns red pulse if satisfaction gets low!)
      const pulse = 3.5 + Math.sin(this.t * 3) * 1.2;
      ctx.beginPath();
      ctx.arc(probeX, 72, pulse, 0, Math.PI * 2);
      ctx.fillStyle = this.comfort <= 55 ? '#ff6b6b' : '#ffe27a';
      ctx.fill();

      // Crisp subtle labels
      ctx.font = '10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillStyle = 'rgba(255, 236, 214, 0.72)';
      ctx.fillText('耳廓', 36, 134);
      ctx.fillText('鼓膜', 266, 114);

      ctx.restore();
    }
  }

  // Specimen Tray Renderer (shows exact hyper-detailed baked wax sprites dropping onto brass velvet dish!)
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
      const scale =
        wax.type === 'plug'
          ? 0.38
          : wax.type === 'wall_plaque'
          ? 0.46
          : wax.type === 'crust'
          ? 0.45
          : wax.type === 'wall_skin'
          ? 0.52
          : 0.85;
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * (wax.type === 'plug' ? 32 : 66);
      const targetX = this.W * 0.5 + Math.cos(angle) * dist * 1.2;
      const targetY = this.H * 0.52 + Math.sin(angle) * dist * 0.68;

      this.items.push({
        wax,
        scale,
        x: targetX,
        y: targetY - 36,
        targetY,
        vy: 0,
        rot: (Math.random() - 0.5) * 1.5,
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

      const dishGrad = ctx.createRadialGradient(
        this.W * 0.5,
        this.H * 0.48,
        14,
        this.W * 0.5,
        this.H * 0.52,
        136
      );
      dishGrad.addColorStop(0, '#362720');
      dishGrad.addColorStop(0.76, '#1f1613');
      dishGrad.addColorStop(1, '#120d0b');

      ctx.beginPath();
      ctx.ellipse(this.W * 0.5, this.H * 0.52, 134, 86, 0, 0, Math.PI * 2);
      ctx.fillStyle = dishGrad;
      ctx.fill();

      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(230, 178, 84, 0.55)';
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(this.W * 0.5, this.H * 0.52, 124, 78, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.2)';
      ctx.stroke();

      for (const it of this.items) {
        const w = it.wax;
        ctx.save();
        ctx.translate(it.x, it.y);
        ctx.rotate(it.rot);
        ctx.scale(it.scale, it.scale);

        if (w.sprite) {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetX = 3;
          ctx.shadowOffsetY = 5;
          ctx.drawImage(w.sprite, -w.spriteOx, -w.spriteOy);
        }
        ctx.restore();
      }
    }
  }

  function computeRank(weightMg, comfort) {
    if (weightMg >= 380 && comfort >= 85) return '传奇掘金王';
    if (weightMg >= 240 && comfort >= 80) return '黄金采耳大师';
    if (weightMg >= 130) return '金牌掘金手';
    if (weightMg >= 50) return '熟练采耳师';
    return '见习矿工';
  }

  let toastTimer = null;
  function showToast(msg) {
    toastBanner.textContent = msg;
    toastBanner.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.classList.remove('show');
    }, 3200);
  }

  const audio = new ASMRAudio();
  const tray = new SpecimenTray(trayCanvas);
  const earMap = new OuterEarMap(earMapCanvas);
  let currentLevelIdx = 0;
  let savedCoins = 0;
  try {
    savedCoins = Number(localStorage.getItem('gold_miner_coins') || '0') || 0;
  } catch (_) {}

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

      if (coinTotal) coinTotal.textContent = `${savedCoins + (data.coins || 0)} 💰`;

      hudDepth.textContent = `探头深度 ${data.depthMm.toFixed(1)}mm`;
      if (earMapDepth) {
        const zone = data.depthMm < 14 ? '外耳道浅层' : data.depthMm < 20 ? '耳道中段' : '临近鼓膜';
        earMapDepth.textContent = `${zone} ${data.depthMm.toFixed(1)}mm`;
      }
      earMap.setState(data.cleanPct, data.comfort);

      // Update live Customer Mood Badge
      if (data.mood && MOOD_META[data.mood] && custMoodBadge) {
        const m = MOOD_META[data.mood];
        custMoodBadge.textContent = m.label;
        custMoodBadge.className = `mood-badge ${m.cls}`;
      }

      // Update live 4-step "解压挖耳屎" Guide Bar & highlight recommended tool!
      if (data.guide) {
        const g = data.guide;
        if (stepGuideText) stepGuideText.textContent = g.stepText;
        if (cntHairs) {
          cntHairs.textContent = `粗毛 ${g.hairsDone}/${g.hairsTotal}`;
          cntHairs.classList.toggle('done', g.hairsDone >= g.hairsTotal);
        }
        if (cntWax) {
          cntWax.textContent = `耳垢 ${g.waxDone}/${g.waxTotal}`;
          cntWax.classList.toggle('done', g.waxDone >= g.waxTotal);
        }
        if (cntOil) {
          cntOil.textContent = `油渍 ${g.oilDone}/${g.oilTotal}`;
          cntOil.classList.toggle('done', g.oilDone >= g.oilTotal);
        }
        toolBtns.forEach((b) => {
          b.classList.toggle('recommended', b.dataset.tool === g.recommendedTool);
        });
      }

      goldWeight.textContent = `${data.totalWeight.toFixed(1)} mg`;
      pieceCount.textContent = `${data.pieces} 块`;
      maxPiece.textContent = `${data.maxPiece.toFixed(1)} mg`;
      minerRank.textContent = computeRank(data.totalWeight, data.comfort);
    },
    onComplete: (summary) => {
      savedCoins += summary.coins || 0;
      try {
        localStorage.setItem('gold_miner_coins', String(savedCoins));
      } catch (_) {}
      if (coinTotal) coinTotal.textContent = `${savedCoins} 💰`;
      repWeight.textContent = `${summary.totalWeight.toFixed(1)} mg`;
      if (repCoins) repCoins.textContent = `+${summary.coins || 0} 💰`;
      repComfort.textContent = `${summary.comfort}%`;
      repRank.textContent = computeRank(summary.totalWeight, summary.comfort);
      btnNextLevel.textContent =
        currentLevelIdx < LEVELS.length - 1 ? '接待下一位顾客 →' : '再来一局随机盲盒 →';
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
    if (lv.customer) {
      if (custAvatar) custAvatar.textContent = lv.customer.avatar;
      if (custName) custName.textContent = lv.customer.name;
      if (custQuote) custQuote.textContent = lv.customer.quote;
    }
    victoryModal.classList.add('hidden');
    failModal.classList.add('hidden');
    tray.clear();
    engine.loadLevel(lv);
    // Auto-select Step 1 tool (forceps for coarse hairs if present, else scoop)
    selectTool(engine.coarseHairs.length > 0 ? 'forceps' : 'scoop');
    showToast(`欢迎 ${lv.customer ? lv.customer.name : lv.title}！按顶部步骤轻松清理~`);
  }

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

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (e.key === '1') selectTool('scoop');
    else if (e.key === '2') selectTool('forceps');
    else if (e.key === '3') selectTool('drops');
    else if (e.key === '4') selectTool('suction');
    else if (e.key === '5') selectTool('swab');
    else if (e.key === '6') selectTool('feather');
    else if (e.key.toLowerCase() === 'r') loadLevelByIndex(currentLevelIdx);
    else if (e.key.toLowerCase() === 'm') btnAudio.click();
  });

  selectTool('scoop');
  loadLevelByIndex(0);
  engine.start();
})();
