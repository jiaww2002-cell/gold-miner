// Ear Canal Geometry & Level Definitions for "黄金矿工"

const CanalGeometry = {
  WIDTH: 960,
  HEIGHT: 580,
  EXIT_X: 92,
  EARDRUM_X: 838,

  // Organic gently S-curved ear canal centerline & half-width
  centerY(x) {
    const t = Math.max(0, Math.min(1, x / this.WIDTH));
    return 292 + Math.sin(t * Math.PI * 1.45 - 0.35) * 26 - Math.sin(t * Math.PI * 2.5) * 8;
  },

  halfHeight(x) {
    const t = Math.max(0, Math.min(1, x / this.WIDTH));
    // Funnel wider at outer entrance (left), gentle isthmus in middle, soft recess near eardrum
    const entranceFlare = Math.pow(Math.max(0, 1 - t * 3.1), 2.1) * 95;
    const isthmus = -Math.sin(Math.max(0, (t - 0.18) * Math.PI * 1.15)) * 18;
    const drumTaper = t > 0.84 ? Math.pow((t - 0.84) / 0.16, 1.8) * 34 : 0;
    return Math.max(76, 118 + entranceFlare + isthmus - drumTaper);
  },

  topY(x) {
    return this.centerY(x) - this.halfHeight(x);
  },

  bottomY(x) {
    return this.centerY(x) + this.halfHeight(x);
  },

  // Eardrum curve X given Y (slightly angled membrane)
  eardrumX(y) {
    const cy = this.centerY(this.EARDRUM_X);
    const dy = (y - cy) / 115;
    return this.EARDRUM_X + dy * 22 - dy * dy * 18;
  }
};

// Deterministic-friendly helper for organic lumpy polygon vertices
function generateWaxShape(type, rx, ry, seed = Math.random() * 1000) {
  const pts = [];
  const count = type === 'flake' ? 14 : type === 'crumb' ? 8 : 16;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    let rMod = 1;
    if (type === 'flake') {
      // Thin curved crescent-like sheet
      const wave = Math.sin(a * 2 + seed) * 0.14 + Math.cos(a * 3 - seed * 0.7) * 0.08;
      rMod = 0.92 + wave;
    } else if (type === 'hard') {
      // Lumpy compacted nugget / ear-canal cast
      rMod =
        0.88 +
        Math.sin(a * 3 + seed) * 0.14 +
        Math.cos(a * 5 - seed * 1.3) * 0.08 +
        Math.sin(a * 2 + seed * 0.4) * 0.08;
    } else if (type === 'soft') {
      // Plump smooth waxy blob
      rMod = 0.9 + Math.sin(a * 3 + seed) * 0.12 + Math.cos(a * 4 + seed) * 0.06;
    } else {
      // Crumb
      rMod = 0.8 + Math.sin(a * 3 + seed) * 0.2;
    }
    const px = Math.cos(a) * rx * rMod;
    const py = Math.sin(a) * ry * rMod;
    pts.push({ x: px, y: py });
  }
  return pts;
}

// Color palettes matching realistic ASMR earwax shades (warm gold, honey, amber, espresso)
const WAX_PALETTES = {
  flake: [
    { base: '#f0d28b', hi: '#fff1c7', shade: '#b98c3f', rim: '#8f6524' },
    { base: '#e5be70', hi: '#fae5ad', shade: '#a87b30', rim: '#7c5519' }
  ],
  crumb: [
    { base: '#edd08e', hi: '#fff3ce', shade: '#b58a3e', rim: '#876222' },
    { base: '#dfb15b', hi: '#fae0a0', shade: '#9e6d22', rim: '#704910' }
  ],
  soft: [
    { base: '#dda032', hi: '#ffd978', shade: '#9b5e11', rim: '#6b3c07' },
    { base: '#cf8e26', hi: '#f7c861', shade: '#8d500d', rim: '#5e3205' }
  ],
  hard: [
    { base: '#9e5316', hi: '#d98a36', shade: '#592706', rim: '#3b1702' },
    { base: '#874212', hi: '#c97828', shade: '#481d04', rim: '#2e1001' }
  ]
};

function createWaxPiece(cfg) {
  const type = cfg.type;
  const rx = cfg.rx;
  const ry = cfg.ry;
  const paletteList = WAX_PALETTES[type];
  const palette = paletteList[Math.floor(Math.random() * paletteList.length)];
  const seed = Math.random() * 999;

  // Position relative to walls if specified
  let x = cfg.x;
  let y = cfg.y;
  if (cfg.wall === 'top') {
    y = CanalGeometry.topY(x) + ry * (cfg.embed ?? 0.65);
  } else if (cfg.wall === 'bottom') {
    y = CanalGeometry.bottomY(x) - ry * (cfg.embed ?? 0.65);
  } else if (cfg.yOffset !== undefined) {
    y = CanalGeometry.centerY(x) + cfg.yOffset;
  }

  // Approximate realistic "gold weight" in milligrams
  const area = Math.PI * rx * ry;
  const density = type === 'hard' ? 0.014 : type === 'soft' ? 0.0095 : type === 'flake' ? 0.0045 : 0.0035;
  const weightMg = Math.max(0.6, +(area * density).toFixed(1));

  const initAdhesion =
    cfg.adhesion !== undefined
      ? cfg.adhesion
      : type === 'hard'
      ? 1.0
      : type === 'flake'
      ? 0.65
      : type === 'soft'
      ? 0.55
      : 0.08;

  const initHardness =
    cfg.hardness !== undefined
      ? cfg.hardness
      : type === 'hard'
      ? 0.92
      : type === 'flake'
      ? 0.35
      : type === 'soft'
      ? 0.2
      : 0.1;

  // Generate subtle surface bumps/speckles inside the piece for realistic organic texture
  const textureDots = [];
  const dotCount = type === 'crumb' ? 2 : type === 'flake' ? 6 : 12;
  for (let i = 0; i < dotCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * 0.62;
    textureDots.push({
      x: Math.cos(a) * rx * d,
      y: Math.sin(a) * ry * d,
      r: 1.5 + Math.random() * (type === 'hard' ? 6 : 3.5),
      dark: Math.random() > 0.45
    });
  }

  return {
    id: 'w_' + Math.random().toString(36).slice(2, 9),
    type,
    name:
      cfg.name ||
      (type === 'hard'
        ? '硬核狗头金'
        : type === 'soft'
        ? '琥珀软金团'
        : type === 'flake'
        ? '薄片金箔'
        : '微细金砂'),
    x,
    y,
    vx: 0,
    vy: 0,
    rx,
    ry,
    angle: cfg.angle || 0,
    vAngle: 0,
    wall: cfg.wall || null,
    anchorX: x,
    anchorY: y,
    adhesion: initAdhesion,
    maxAdhesion: Math.max(0.1, initAdhesion),
    hardness: initHardness,
    wetness: 0, // 0..1 from softening drops
    fizzTimer: 0,
    points: generateWaxShape(type, rx, ry, seed),
    textureDots,
    palette,
    weightMg,
    extracted: false,
    extractAnim: 0,
    tugOffsetX: 0,
    tugOffsetY: 0,
    peelProgress: 0, // visual lift curl for flakes
    highlightFlash: 0
  };
}

function addCrumbCluster(list, cx, cy, count, spreadX = 48, spreadY = 30) {
  for (let i = 0; i < count; i++) {
    const x = cx + (Math.random() - 0.5) * spreadX * 2;
    const top = CanalGeometry.topY(x) + 12;
    const bot = CanalGeometry.bottomY(x) - 12;
    const y = Math.max(top, Math.min(bot, cy + (Math.random() - 0.5) * spreadY * 2));
    const r = 4.5 + Math.random() * 5.2;
    list.push(
      createWaxPiece({
        type: 'crumb',
        x,
        y,
        rx: r * (0.9 + Math.random() * 0.35),
        ry: r * (0.85 + Math.random() * 0.3),
        angle: Math.random() * Math.PI * 2,
        adhesion: Math.random() * 0.14
      })
    );
  }
}

const LEVELS = [
  {
    id: 1,
    title: '① 新手浅矿 · 脆片金箔',
    difficulty: '入门解压',
    story:
      '耳道壁上贴着几片干爽酥脆的薄片金箔，还散落着细小金砂。先用【环形耳勺】沿着耳壁把薄片一片片刮松拖出，再用【负压微吸】把金砂吸得干干净净！',
    build() {
      const list = [];
      // Crisp wall flakes along top & bottom
      list.push(createWaxPiece({ type: 'flake', x: 260, wall: 'top', rx: 40, ry: 12, angle: 0.08, adhesion: 0.5 }));
      list.push(createWaxPiece({ type: 'flake', x: 420, wall: 'bottom', rx: 46, ry: 13, angle: -0.05, adhesion: 0.55 }));
      list.push(createWaxPiece({ type: 'flake', x: 560, wall: 'top', rx: 38, ry: 11, angle: -0.06, adhesion: 0.55 }));
      list.push(createWaxPiece({ type: 'flake', x: 670, wall: 'bottom', rx: 34, ry: 11, angle: 0.07, adhesion: 0.5 }));
      // Two small soft nuggets
      list.push(createWaxPiece({ type: 'soft', x: 350, yOffset: -22, rx: 22, ry: 17, adhesion: 0.35 }));
      list.push(createWaxPiece({ type: 'soft', x: 615, yOffset: 15, rx: 24, ry: 19, adhesion: 0.4 }));
      // Scattered crumbs
      addCrumbCluster(list, 310, CanalGeometry.centerY(310) + 35, 7, 65, 25);
      addCrumbCluster(list, 520, CanalGeometry.centerY(520) - 20, 7, 70, 32);
      return list;
    }
  },
  {
    id: 2,
    title: '② 琥珀矿脉 · 软糯金团',
    difficulty: '丝滑采耳',
    story:
      '油润饱满的琥珀软金团藏在耳道中段！用【环形耳勺】把贴壁的软团撬松，或者直接切换【精密耳镊】按住夹稳，整团往左侧耳道口丝滑拉出！',
    build() {
      const list = [];
      list.push(createWaxPiece({ type: 'flake', x: 240, wall: 'bottom', rx: 44, ry: 13, adhesion: 0.55 }));
      list.push(createWaxPiece({ type: 'soft', x: 340, wall: 'top', rx: 30, ry: 22, embed: 0.85, adhesion: 0.55 }));
      list.push(createWaxPiece({ type: 'soft', x: 465, yOffset: 24, rx: 34, ry: 26, adhesion: 0.6 }));
      list.push(createWaxPiece({ type: 'soft', x: 585, wall: 'top', rx: 32, ry: 24, embed: 0.88, adhesion: 0.62 }));
      list.push(createWaxPiece({ type: 'soft', x: 695, yOffset: -8, rx: 29, ry: 23, adhesion: 0.58 }));
      list.push(createWaxPiece({ type: 'flake', x: 520, wall: 'bottom', rx: 48, ry: 13, adhesion: 0.6 }));
      list.push(createWaxPiece({ type: 'flake', x: 730, wall: 'bottom', rx: 32, ry: 11, adhesion: 0.52 }));
      addCrumbCluster(list, 410, CanalGeometry.centerY(410), 9, 90, 40);
      addCrumbCluster(list, 660, CanalGeometry.centerY(660) + 20, 8, 70, 32);
      return list;
    }
  },
  {
    id: 3,
    title: '③ 深渊结石 · 巨型狗头金',
    difficulty: '名场面拔塞',
    story:
      '高能名场面预警！一块巨型陈年“狗头金”耳结石严严实实堵在鼓膜前！切忌生拉硬拽——先用【软化滴剂】喷洒起泡软化，再用【耳勺】撬松四周，最后【精密耳镊】整块拔出，见证鼓膜重见天日！',
    build() {
      const list = [];
      // Outer guardian flakes
      list.push(createWaxPiece({ type: 'flake', x: 280, wall: 'top', rx: 42, ry: 12, adhesion: 0.55 }));
      list.push(createWaxPiece({ type: 'flake', x: 380, wall: 'bottom', rx: 45, ry: 13, adhesion: 0.6 }));
      // Soft shoulder wax right in front of the mega plug
      list.push(createWaxPiece({ type: 'soft', x: 505, wall: 'top', rx: 28, ry: 20, embed: 0.85, adhesion: 0.55 }));
      // THE MEGA IMPACTED PLUG ("巨型狗头金")
      list.push(
        createWaxPiece({
          type: 'hard',
          name: '深渊巨型狗头金',
          x: 655,
          yOffset: 2,
          rx: 66,
          ry: 58,
          adhesion: 1.0,
          hardness: 0.95
        })
      );
      // Hidden crumbs behind & around
      addCrumbCluster(list, 450, CanalGeometry.centerY(450) + 15, 7, 70, 35);
      addCrumbCluster(list, 755, CanalGeometry.centerY(755), 8, 34, 42);
      return list;
    }
  },
  {
    id: 4,
    title: '④ 双层矿道 · 顽固硬壳',
    difficulty: '进阶大师',
    story:
      '上下耳壁结满了成片的老化薄壳，中段与深处各卡着一块高纯度硬核矿石。配合【软化滴剂】+【耳勺】+【精密耳镊】交替作业，享受层层剥离的极速爽感！',
    build() {
      const list = [];
      // Long wall crusts
      list.push(createWaxPiece({ type: 'flake', x: 235, wall: 'top', rx: 46, ry: 13, adhesion: 0.68 }));
      list.push(createWaxPiece({ type: 'flake', x: 350, wall: 'top', rx: 44, ry: 13, adhesion: 0.72 }));
      list.push(createWaxPiece({ type: 'flake', x: 270, wall: 'bottom', rx: 48, ry: 13, adhesion: 0.68 }));
      list.push(createWaxPiece({ type: 'flake', x: 530, wall: 'bottom', rx: 50, ry: 14, adhesion: 0.74 }));

      // Mid-canal hard nugget
      list.push(
        createWaxPiece({
          type: 'hard',
          name: '中段琥珀硬核',
          x: 445,
          yOffset: -6,
          rx: 46,
          ry: 38,
          adhesion: 0.92,
          hardness: 0.85
        })
      );
      // Deep hard nugget
      list.push(
        createWaxPiece({
          type: 'hard',
          name: '深层古金原石',
          x: 690,
          yOffset: 10,
          rx: 54,
          ry: 46,
          adhesion: 0.98,
          hardness: 0.92
        })
      );
      list.push(createWaxPiece({ type: 'soft', x: 585, wall: 'top', rx: 28, ry: 21, embed: 0.85, adhesion: 0.6 }));
      addCrumbCluster(list, 340, CanalGeometry.centerY(340), 7, 60, 35);
      addCrumbCluster(list, 610, CanalGeometry.centerY(610) + 12, 9, 70, 38);
      return list;
    }
  },
  {
    id: 5,
    title: '⑤ 传说金矿 · 百年陈酿',
    difficulty: '终极解压王',
    story:
      '传说级满载矿洞！从耳道入口到鼓膜前全线丰收：酥脆金箔、软糯琥珀团、细密金砂，以及压轴镇洞的“百年黄金矿王”！耐心软化、步步推进，来一场史诗级大丰收！',
    build() {
      const list = [];
      // Layered flakes top & bottom
      list.push(createWaxPiece({ type: 'flake', x: 225, wall: 'top', rx: 46, ry: 13, adhesion: 0.7 }));
      list.push(createWaxPiece({ type: 'flake', x: 355, wall: 'bottom', rx: 50, ry: 14, adhesion: 0.75 }));
      list.push(createWaxPiece({ type: 'flake', x: 475, wall: 'top', rx: 48, ry: 13, adhesion: 0.75 }));
      list.push(createWaxPiece({ type: 'flake', x: 610, wall: 'bottom', rx: 44, ry: 13, adhesion: 0.72 }));

      // Front soft cluster
      list.push(createWaxPiece({ type: 'soft', x: 310, yOffset: -18, rx: 30, ry: 24, adhesion: 0.6 }));
      list.push(createWaxPiece({ type: 'hard', name: '前哨黑金块', x: 460, yOffset: 18, rx: 42, ry: 34, adhesion: 0.9, hardness: 0.82 }));
      list.push(createWaxPiece({ type: 'soft', x: 575, yOffset: -24, rx: 28, ry: 22, adhesion: 0.62 }));

      // Colossal boss plug right before eardrum
      list.push(
        createWaxPiece({
          type: 'hard',
          name: '百年黄金矿王',
          x: 700,
          yOffset: 4,
          rx: 70,
          ry: 60,
          adhesion: 1.0,
          hardness: 1.0
        })
      );

      addCrumbCluster(list, 260, CanalGeometry.centerY(260) + 18, 8, 55, 34);
      addCrumbCluster(list, 540, CanalGeometry.centerY(540), 10, 80, 42);
      addCrumbCluster(list, 775, CanalGeometry.centerY(775), 6, 26, 36);
      return list;
    }
  },
  {
    id: 6,
    title: '∞ 随机盲盒矿洞',
    difficulty: '无限重玩',
    story:
      '每次进入都会随机生成全新的耳道矿脉组合——也许是成片薄脆金箔，也许藏着意想不到的巨无霸老矿石！随时点击“重置”刷新新耳道！',
    build() {
      const list = [];
      // 3-5 random wall flakes
      const flakeCount = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < flakeCount; i++) {
        const x = 220 + i * (490 / flakeCount) + (Math.random() - 0.5) * 45;
        list.push(
          createWaxPiece({
            type: 'flake',
            x,
            wall: i % 2 === 0 ? 'top' : 'bottom',
            rx: 34 + Math.random() * 18,
            ry: 10 + Math.random() * 4,
            adhesion: 0.5 + Math.random() * 0.25
          })
        );
      }
      // 2-3 soft lumps
      const softCount = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < softCount; i++) {
        const x = 290 + Math.random() * 360;
        list.push(
          createWaxPiece({
            type: 'soft',
            x,
            yOffset: (Math.random() - 0.5) * 70,
            rx: 22 + Math.random() * 14,
            ry: 18 + Math.random() * 11,
            adhesion: 0.45 + Math.random() * 0.25
          })
        );
      }
      // 1-2 big hard plugs
      const hardCount = 1 + (Math.random() > 0.45 ? 1 : 0);
      for (let i = 0; i < hardCount; i++) {
        const x = hardCount === 1 ? 620 + Math.random() * 75 : 450 + i * 225 + (Math.random() - 0.5) * 30;
        list.push(
          createWaxPiece({
            type: 'hard',
            name: i === hardCount - 1 ? '盲盒巨型狗头金' : '盲盒琥珀老矿',
            x,
            yOffset: (Math.random() - 0.5) * 32,
            rx: 44 + Math.random() * 24,
            ry: 36 + Math.random() * 22,
            adhesion: 0.88 + Math.random() * 0.12,
            hardness: 0.8 + Math.random() * 0.2
          })
        );
      }
      // Random crumbs
      addCrumbCluster(list, 350, CanalGeometry.centerY(350), 8 + Math.floor(Math.random() * 6), 110, 42);
      addCrumbCluster(list, 620, CanalGeometry.centerY(620), 7 + Math.floor(Math.random() * 6), 100, 42);
      return list;
    }
  }
];

window.CanalGeometry = CanalGeometry;
window.LEVELS = LEVELS;
window.createWaxPiece = createWaxPiece;
