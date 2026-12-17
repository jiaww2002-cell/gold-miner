// First-Person 360° Circular Endoscope Geometry, Customer Profiles & Multi-Stage Levels

const CanalGeometry = {
  SIZE: 680,
  CX: 340,
  CY: 340,
  LENS_R: 326,
  TUNNEL_CX: 342,
  TUNNEL_CY: 368,
  CANAL_R: 186,
  EXTRACT_R: 212,
  EARDRUM_R: 78,

  distFromTunnel(x, y) {
    return Math.hypot(x - this.TUNNEL_CX, y - this.TUNNEL_CY);
  },

  angleFromTunnel(x, y) {
    return Math.atan2(y - this.TUNNEL_CY, x - this.TUNNEL_CX);
  }
};

function generateCraggyPoly(type, rx, ry, seed = Math.random() * 1000) {
  const pts = [];
  const count = type === 'crumb' ? 9 : type === 'wall_skin' ? 20 : 26;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const n1 = Math.sin(a * 3 + seed * 1.1) * 0.14;
    const n2 = Math.cos(a * 5 - seed * 0.7) * 0.11;
    const n3 = Math.sin(a * 9 + seed * 2.3) * 0.075;
    const jag = type === 'crumb' ? Math.cos(a * 7 + seed) * 0.14 : Math.sin(a * 13 - seed * 1.7) * 0.055;
    const rMod = Math.max(0.58, 0.9 + n1 + n2 + n3 + jag);

    let px = Math.cos(a) * rx * rMod;
    let py = Math.sin(a) * ry * rMod;

    if (type === 'wall_skin' || type === 'wall_plaque') {
      py += (px * px) / (rx * (type === 'wall_plaque' ? 3.8 : 3.4));
    }
    pts.push({ x: px, y: py });
  }
  return pts;
}

const WAX_PALETTES = {
  crust: [
    { hi: '#f7efc9', mid: '#e2cb77', low: '#b8913b', dark: '#542a0e', rim: '#6b3b14' },
    { hi: '#f2e4b0', mid: '#d8ba61', low: '#a77e2c', dark: '#472009', rim: '#5e310f' }
  ],
  wall_skin: [
    { hi: '#fbf5dc', mid: '#eadba4', low: '#c7aa63', dark: '#7c5924', rim: '#8f6b32' },
    { hi: '#f7ecc9', mid: '#e0c984', low: '#b9964a', dark: '#6d4a1b', rim: '#825b26' }
  ],
  // Big thick golden-brown slabs plastered tightly onto the curved ear canal wall (MUST scrape up with Ear Scoop first!)
  wall_plaque: [
    { hi: '#f2d98d', mid: '#cfa245', low: '#96631c', dark: '#4a2509', rim: '#5e320d' },
    { hi: '#ebd082', mid: '#c49137', low: '#885616', dark: '#421e07', rim: '#562a0b' }
  ],
  plug: [
    { hi: '#d6a44b', mid: '#9e5c1f', low: '#612d0b', dark: '#2d1103', rim: '#3c1805' },
    { hi: '#cfa048', mid: '#8b4b17', low: '#522308', dark: '#260e02', rim: '#331404' }
  ],
  crumb: [
    { hi: '#faf2d2', mid: '#e5cf84', low: '#b99546', dark: '#6c4819', rim: '#7c5622' },
    { hi: '#f1dfb0', mid: '#d4b35d', low: '#9e7529', dark: '#56340c', rim: '#694012' }
  ]
};

function createWaxPiece(cfg) {
  const type = cfg.type;
  const rx = cfg.rx;
  const ry = cfg.ry;
  const seed = Math.random() * 9999;
  const palettes = WAX_PALETTES[type] || WAX_PALETTES.crust;
  const palette = palettes[Math.floor(Math.random() * palettes.length)];

  let x = cfg.x;
  let y = cfg.y;
  let angle = cfg.angle ?? (Math.random() - 0.5) * 0.8;

  if (cfg.polarAngle !== undefined && cfg.polarR !== undefined) {
    x = CanalGeometry.TUNNEL_CX + Math.cos(cfg.polarAngle) * cfg.polarR;
    y = CanalGeometry.TUNNEL_CY + Math.sin(cfg.polarAngle) * cfg.polarR;
    if ((type === 'wall_skin' || type === 'wall_plaque') && cfg.angle === undefined) {
      angle = cfg.polarAngle + Math.PI * 0.5;
    }
  }

  const area = Math.PI * rx * ry;
  const density =
    type === 'plug'
      ? 0.013
      : type === 'wall_plaque'
      ? 0.011
      : type === 'crust'
      ? 0.0075
      : type === 'wall_skin'
      ? 0.005
      : 0.0035;
  const weightMg = Math.max(0.6, +(area * density).toFixed(1));
  const layer = cfg.layer ?? (type === 'plug' ? 0 : type === 'crust' ? 1 : 2);

  const initAdhesion =
    cfg.adhesion !== undefined
      ? cfg.adhesion
      : type === 'plug'
      ? 1.0
      : type === 'wall_plaque'
      ? 1.0
      : type === 'crust'
      ? 0.68
      : type === 'wall_skin'
      ? 0.58
      : 0.08;

  const initHardness =
    cfg.hardness !== undefined
      ? cfg.hardness
      : type === 'plug'
      ? 0.9
      : type === 'wall_plaque'
      ? 0.65
      : type === 'crust'
      ? 0.42
      : type === 'wall_skin'
      ? 0.25
      : 0.1;

  const strata = [];
  const strataCount =
    type === 'crumb' ? 2 : type === 'wall_skin' ? 6 : type === 'wall_plaque' ? 12 : type === 'crust' ? 11 : 14;
  for (let i = 0; i < strataCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * 0.55;
    const srx = rx * (0.18 + Math.random() * 0.34);
    const sry = ry * (0.14 + Math.random() * 0.28);
    strata.push({
      x: Math.cos(a) * rx * d,
      y: Math.sin(a) * ry * d,
      rot: Math.random() * Math.PI * 2,
      pts: generateCraggyPoly('crumb', srx, sry, seed + i * 37),
      shade: Math.random()
    });
  }

  const cracks = [];
  const crackCount = type === 'crumb' ? 0 : type === 'wall_skin' ? 2 : 5;
  for (let i = 0; i < crackCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const len = Math.min(rx, ry) * (0.35 + Math.random() * 0.55);
    const sx = (Math.random() - 0.5) * rx * 0.7;
    const sy = (Math.random() - 0.5) * ry * 0.7;
    cracks.push({
      x1: sx,
      y1: sy,
      xm: sx + Math.cos(a + 0.3) * len * 0.5,
      ym: sy + Math.sin(a + 0.3) * len * 0.5,
      x2: sx + Math.cos(a) * len,
      y2: sy + Math.sin(a) * len,
      w: 1.1 + Math.random() * 2.2
    });
  }

  const glints = [];
  const glintCount = type === 'crumb' ? 1 : type === 'wall_skin' ? 3 : 6;
  for (let i = 0; i < glintCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 0.15 + Math.random() * 0.55;
    glints.push({
      x: Math.cos(a) * rx * d,
      y: Math.sin(a) * ry * d,
      r: 1.2 + Math.random() * 2.6
    });
  }

  return {
    id: 'w_' + Math.random().toString(36).slice(2, 9),
    type,
    name:
      cfg.name ||
      (type === 'plug'
        ? '深层巨型耳结石'
        : type === 'wall_plaque'
        ? '粘壁大块老耳屎'
        : type === 'crust'
        ? '酥脆叠层金鳞'
        : type === 'wall_skin'
        ? '贴壁老耳皮'
        : '干脆碎屑'),
    needsScoop: cfg.needsScoop ?? type === 'wall_plaque',
    scrapedLoose: false,
    polarAngle: cfg.polarAngle,
    layer,
    x,
    y,
    vx: 0,
    vy: 0,
    rx,
    ry,
    angle,
    vAngle: 0,
    anchorX: x,
    anchorY: y,
    adhesion: initAdhesion,
    maxAdhesion: Math.max(0.1, initAdhesion),
    hardness: initHardness,
    wetness: 0,
    fizzTimer: 0,
    crackLevel: 0,
    hasShedCrumbs: false,
    points: generateCraggyPoly(type, rx, ry, seed),
    strata,
    cracks,
    glints,
    palette,
    weightMg,
    extracted: false,
    tugOffsetX: 0,
    tugOffsetY: 0,
    highlightFlash: 0,
    sprite: null
  };
}

function addCrumbRing(list, count, minR = 28, maxR = 152, layer = 2) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = minR + Math.random() * (maxR - minR);
    const sz = 6 + Math.random() * 8.5;
    list.push(
      createWaxPiece({
        type: 'crumb',
        polarAngle: a,
        polarR: r,
        rx: sz * (0.9 + Math.random() * 0.55),
        ry: sz * (0.65 + Math.random() * 0.45),
        angle: Math.random() * Math.PI * 2,
        layer,
        adhesion: Math.random() * 0.14
      })
    );
  }
}

// Pluckable coarse blocking ear hairs (iconic step in "解压挖耳屎" mini-games!)
function createCoarseHairs(count) {
  const hairs = [];
  for (let i = 0; i < count; i++) {
    // Distribute mostly around left, bottom, and right entrance collar
    const baseArc = (i / Math.max(1, count)) * Math.PI * 1.55 - Math.PI * 0.18;
    const a = baseArc + (Math.random() - 0.5) * 0.25;
    const rootR = CanalGeometry.CANAL_R - 8 + Math.random() * 14;
    const rx = CanalGeometry.TUNNEL_CX + Math.cos(a) * rootR;
    const ry = CanalGeometry.TUNNEL_CY + Math.sin(a) * rootR;
    const len = 52 + Math.random() * 34;
    const inward = a + Math.PI + (Math.random() - 0.5) * 0.42;
    const tipX = rx + Math.cos(inward) * len;
    const tipY = ry + Math.sin(inward) * len;
    hairs.push({
      id: 'h_' + i + '_' + Math.random().toString(36).slice(2, 6),
      rootX: rx,
      rootY: ry,
      tipX,
      tipY,
      curveDir: (Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 14),
      len,
      thick: 2.3 + Math.random() * 1.1,
      plucked: false,
      pullStretch: 0,
      pullX: tipX,
      pullY: tipY
    });
  }
  return hairs;
}

// Oily ear-grease residue smudges wiped clean in the final Cotton Swab step!
function createOilStains(count) {
  const stains = [];
  for (let i = 0; i < count; i++) {
    const a = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
    const r = 45 + Math.random() * 98;
    stains.push({
      id: 'o_' + i,
      x: CanalGeometry.TUNNEL_CX + Math.cos(a) * r,
      y: CanalGeometry.TUNNEL_CY + Math.sin(a) * r,
      rx: 28 + Math.random() * 20,
      ry: 18 + Math.random() * 14,
      rot: Math.random() * Math.PI,
      opacity: 0.72 + Math.random() * 0.2,
      cleaned: false
    });
  }
  return stains;
}

const LEVELS = [
  {
    id: 1,
    title: '① 直播同款 · 层叠金鳞塞',
    difficulty: '高能还原',
    customer: {
      name: '熬夜戴耳机的小陈',
      avatar: '🧑‍💻',
      quote: '“最近右耳闷得像塞了棉花，戴耳机听歌都闷闷的，麻烦帮我彻底清一下！”'
    },
    story:
      '【耳勺 + 夹子黄金配合】先用【2 精密耳镊】拔粗毛 → 用【1 环形耳勺】沿着耳壁把粘死的大块耳屎慢慢刮松翘起 → 再换【2 精密耳镊】整块夹出 → 【4 微吸】吸碎屑 + 【5 医用棉签】擦油收尾！',
    build() {
      const waxes = [];
      waxes.push(
        createWaxPiece({
          type: 'plug',
          name: '深层褐金核心塞',
          x: CanalGeometry.TUNNEL_CX - 6,
          y: CanalGeometry.TUNNEL_CY - 8,
          rx: 76,
          ry: 66,
          layer: 0,
          adhesion: 0.82,
          hardness: 0.68
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'crust',
          name: '酥黄主鳞片壳',
          x: CanalGeometry.TUNNEL_CX + 12,
          y: CanalGeometry.TUNNEL_CY + 6,
          rx: 74,
          ry: 52,
          angle: -0.25,
          layer: 1,
          adhesion: 0.62,
          hardness: 0.38
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'crust',
          name: '上沿干脆叠层',
          x: CanalGeometry.TUNNEL_CX - 34,
          y: CanalGeometry.TUNNEL_CY - 38,
          rx: 60,
          ry: 40,
          angle: 0.35,
          layer: 1,
          adhesion: 0.58,
          hardness: 0.36
        })
      );
      // Big thick earwax slabs plastered flush to the ear canal wall — MUST scrape up with Ring Ear Scoop first!
      waxes.push(
        createWaxPiece({
          type: 'wall_plaque',
          name: '左壁粘死大块耳屎',
          polarAngle: 2.85,
          polarR: 132,
          rx: 66,
          ry: 30,
          layer: 2,
          adhesion: 1.0
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'wall_plaque',
          name: '右壁粘死大块耳屎',
          polarAngle: -0.18,
          polarR: 132,
          rx: 68,
          ry: 31,
          layer: 2,
          adhesion: 1.0
        })
      );
      [-1.75, -0.85, 0.72].forEach((a, idx) => {
        waxes.push(
          createWaxPiece({
            type: 'wall_skin',
            polarAngle: a,
            polarR: 140 + (idx % 2) * 6,
            rx: 46 + Math.random() * 12,
            ry: 18 + Math.random() * 4,
            layer: 2,
            adhesion: 0.52
          })
        );
      });
      addCrumbRing(waxes, 12, 25, 148, 2);
      return {
        waxes,
        coarseHairs: createCoarseHairs(4),
        oilStains: createOilStains(5)
      };
    }
  },
  {
    id: 2,
    title: '② 环壁死皮 · 360°剥壳爽局',
    difficulty: '强迫症狂喜',
    customer: {
      name: '爱游泳的林小姐',
      avatar: '👧',
      quote: '“游完泳耳朵里面干巴巴起皮，一碰就痒，求帮我把整圈死皮剥干净！”'
    },
    story:
      '整整一圈半透明微黄老死皮贴在粉嫩耳壁上！先拔掉入口粗毛，再沿圆周一整片一整片掀开剥落，最后用【5 医用棉签】擦亮整个耳道！',
    build() {
      const waxes = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.15;
        const isBigPlaque = i === 0 || i === 3 || i === 5;
        waxes.push(
          createWaxPiece({
            type: isBigPlaque ? 'wall_plaque' : 'wall_skin',
            name: isBigPlaque ? '环壁粘死厚耳屎' : '环壁整片老耳皮',
            polarAngle: a,
            polarR: isBigPlaque ? 132 : 138 + (i % 2) * 6,
            rx: isBigPlaque ? 66 : 52,
            ry: isBigPlaque ? 29 : 20,
            layer: i % 2 === 0 ? 2 : 1,
            adhesion: isBigPlaque ? 1.0 : 0.54
          })
        );
      }
      waxes.push(
        createWaxPiece({
          type: 'crust',
          x: CanalGeometry.TUNNEL_CX - 28,
          y: CanalGeometry.TUNNEL_CY + 14,
          rx: 56,
          ry: 38,
          layer: 1,
          adhesion: 0.55
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'crust',
          x: CanalGeometry.TUNNEL_CX + 32,
          y: CanalGeometry.TUNNEL_CY - 16,
          rx: 52,
          ry: 36,
          layer: 0,
          adhesion: 0.58
        })
      );
      addCrumbRing(waxes, 14, 20, 150, 2);
      return {
        waxes,
        coarseHairs: createCoarseHairs(5),
        oilStains: createOilStains(6)
      };
    }
  },
  {
    id: 3,
    title: '③ 深渊拔塞 · 巨型陈年狗头金',
    difficulty: '名场面整块拔出',
    customer: {
      name: '五年没采耳的王叔',
      avatar: '🧔',
      quote: '“哎哟最近听人说话总像隔了堵墙，你快看看里头是不是堵了块大宝贝！”'
    },
    story:
      '特大号陈年黑褐耳结石焊死在耳道正中央！先拔粗毛 → 用【3 软化滴剂】喷泡软化 → 【1 耳勺】撬松边缘 → 【2 精密耳镊】整块拔出 → 【5 医用棉签】擦净油渍！',
    build() {
      const waxes = [];
      waxes.push(
        createWaxPiece({
          type: 'plug',
          name: '巨型陈年狗头金塞',
          x: CanalGeometry.TUNNEL_CX,
          y: CanalGeometry.TUNNEL_CY,
          rx: 110,
          ry: 96,
          layer: 0,
          adhesion: 1.0,
          hardness: 0.95
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'crust',
          name: '表层干裂脆盖',
          x: CanalGeometry.TUNNEL_CX + 18,
          y: CanalGeometry.TUNNEL_CY - 12,
          rx: 66,
          ry: 46,
          layer: 1,
          adhesion: 0.68,
          hardness: 0.44
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'crust',
          name: '下缘焦黄硬片',
          x: CanalGeometry.TUNNEL_CX - 30,
          y: CanalGeometry.TUNNEL_CY + 34,
          rx: 56,
          ry: 36,
          layer: 1,
          adhesion: 0.65,
          hardness: 0.46
        })
      );
      [-2.15, -0.35, 0.85, 2.45].forEach((a, idx) => {
        const isPlaque = idx === 0 || idx === 1;
        waxes.push(
          createWaxPiece({
            type: isPlaque ? 'wall_plaque' : 'wall_skin',
            name: isPlaque ? '耳壁厚贴老耳屎' : '贴壁老耳皮',
            polarAngle: a,
            polarR: isPlaque ? 134 : 142,
            rx: isPlaque ? 66 : 48,
            ry: isPlaque ? 28 : 18,
            layer: 2,
            adhesion: isPlaque ? 1.0 : 0.58
          })
        );
      });
      addCrumbRing(waxes, 14, 35, 152, 2);
      return {
        waxes,
        coarseHairs: createCoarseHairs(6),
        oilStains: createOilStains(6)
      };
    }
  },
  {
    id: 4,
    title: '④ 双核矿洞 · 焦糖硬壳叠层',
    difficulty: '进阶采耳大师',
    customer: {
      name: '工地归来的张哥',
      avatar: '👷',
      quote: '“灰尘混着耳油结成硬块了，手法一定要稳啊师傅，弄疼我可受不了！”'
    },
    story:
      '两块紧挨着的焦糖褐硬核结石藏在脆壳之下，入口杂毛丛生且油渍厚重！按步骤逐一攻克，别让顾客满意度掉到 40% 红线！',
    build() {
      const waxes = [];
      waxes.push(
        createWaxPiece({
          type: 'plug',
          name: '左翼焦糖老矿',
          x: CanalGeometry.TUNNEL_CX - 46,
          y: CanalGeometry.TUNNEL_CY - 16,
          rx: 74,
          ry: 66,
          layer: 0,
          adhesion: 0.94,
          hardness: 0.88
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'plug',
          name: '右翼深褐硬核',
          x: CanalGeometry.TUNNEL_CX + 48,
          y: CanalGeometry.TUNNEL_CY + 22,
          rx: 72,
          ry: 62,
          layer: 0,
          adhesion: 0.94,
          hardness: 0.9
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'crust',
          x: CanalGeometry.TUNNEL_CX,
          y: CanalGeometry.TUNNEL_CY - 44,
          rx: 66,
          ry: 38,
          layer: 1,
          adhesion: 0.68
        })
      );
      waxes.push(
        createWaxPiece({
          type: 'crust',
          x: CanalGeometry.TUNNEL_CX - 10,
          y: CanalGeometry.TUNNEL_CY + 46,
          rx: 64,
          ry: 38,
          layer: 1,
          adhesion: 0.66
        })
      );
      for (let i = 0; i < 6; i++) {
        const isPlaque = i === 0 || i === 2 || i === 4;
        waxes.push(
          createWaxPiece({
            type: isPlaque ? 'wall_plaque' : 'wall_skin',
            name: isPlaque ? '顽固粘壁大块垢' : '贴壁老耳皮',
            polarAngle: (i / 6) * Math.PI * 2,
            polarR: isPlaque ? 132 : 140,
            rx: isPlaque ? 68 : 46,
            ry: isPlaque ? 30 : 17,
            layer: 2,
            adhesion: isPlaque ? 1.0 : 0.6
          })
        );
      }
      addCrumbRing(waxes, 16, 20, 152, 2);
      return {
        waxes,
        coarseHairs: createCoarseHairs(6),
        oilStains: createOilStains(7)
      };
    }
  },
  {
    id: 5,
    title: '⑤ 传说百年矿 · 三重爆满封印',
    difficulty: '终极解压王',
    customer: {
      name: '十年未采耳的神秘贵宾',
      avatar: '🎩',
      quote: '“听说你是黄金矿工首席采耳师？今天只要帮我清干净，重金打赏！”'
    },
    story:
      '全套满配终极挑战：浓密杂毛 + 满壁耳皮 + 四片酥脆矿壳 + 镇洞百年黑金矿王 + 顽固耳油！清完那一刻爽到灵魂出窍！',
    build() {
      const waxes = [];
      waxes.push(
        createWaxPiece({
          type: 'plug',
          name: '百年黑金矿王',
          x: CanalGeometry.TUNNEL_CX,
          y: CanalGeometry.TUNNEL_CY,
          rx: 120,
          ry: 106,
          layer: 0,
          adhesion: 1.0,
          hardness: 1.0
        })
      );
      [
        { dx: -44, dy: -36, rx: 64, ry: 44 },
        { dx: 46, dy: -28, rx: 62, ry: 42 },
        { dx: -36, dy: 42, rx: 60, ry: 42 },
        { dx: 42, dy: 38, rx: 64, ry: 44 }
      ].forEach((o) => {
        waxes.push(
          createWaxPiece({
            type: 'crust',
            name: '百年酥脆矿壳',
            x: CanalGeometry.TUNNEL_CX + o.dx,
            y: CanalGeometry.TUNNEL_CY + o.dy,
            rx: o.rx,
            ry: o.ry,
            layer: 1,
            adhesion: 0.74,
            hardness: 0.5
          })
        );
      });
      for (let i = 0; i < 7; i++) {
        const isPlaque = i === 0 || i === 2 || i === 5;
        waxes.push(
          createWaxPiece({
            type: isPlaque ? 'wall_plaque' : 'wall_skin',
            name: isPlaque ? '百年贴壁巨型厚垢' : '贴壁老耳皮',
            polarAngle: (i / 7) * Math.PI * 2 + 0.2,
            polarR: isPlaque ? 132 : 142,
            rx: isPlaque ? 70 : 50,
            ry: isPlaque ? 30 : 18,
            layer: 2,
            adhesion: isPlaque ? 1.0 : 0.64
          })
        );
      }
      addCrumbRing(waxes, 18, 18, 154, 2);
      return {
        waxes,
        coarseHairs: createCoarseHairs(7),
        oilStains: createOilStains(8)
      };
    }
  },
  {
    id: 6,
    title: '∞ 随机直播盲盒耳道',
    difficulty: '无限重玩',
    customer: {
      name: '随机上门的神秘顾客',
      avatar: '🎁',
      quote: '“师傅随便发挥！我就想体验那种一瞬间耳朵通透的感觉！”'
    },
    story:
      '每次点“重置”都会接待一位新顾客并随机生成粗毛、脆鳞、老结石与油渍组合，无限次享受全套解压流程！',
    build() {
      const waxes = [];
      if (Math.random() > 0.45) {
        waxes.push(
          createWaxPiece({
            type: 'plug',
            name: '盲盒巨型耳结石',
            x: CanalGeometry.TUNNEL_CX + (Math.random() - 0.5) * 24,
            y: CanalGeometry.TUNNEL_CY + (Math.random() - 0.5) * 24,
            rx: 82 + Math.random() * 34,
            ry: 72 + Math.random() * 30,
            layer: 0,
            adhesion: 0.88 + Math.random() * 0.12,
            hardness: 0.78 + Math.random() * 0.22
          })
        );
      } else {
        for (let i = 0; i < 2; i++) {
          waxes.push(
            createWaxPiece({
              type: 'plug',
              name: i === 0 ? '盲盒左矿核' : '盲盒右矿核',
              x: CanalGeometry.TUNNEL_CX + (i === 0 ? -42 : 42),
              y: CanalGeometry.TUNNEL_CY + (Math.random() - 0.5) * 34,
              rx: 64 + Math.random() * 18,
              ry: 56 + Math.random() * 16,
              layer: 0,
              adhesion: 0.9,
              hardness: 0.85
            })
          );
        }
      }
      const crustCount = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < crustCount; i++) {
        const a = (i / crustCount) * Math.PI * 2 + Math.random() * 0.5;
        const r = 24 + Math.random() * 48;
        waxes.push(
          createWaxPiece({
            type: 'crust',
            polarAngle: a,
            polarR: r,
            rx: 50 + Math.random() * 24,
            ry: 34 + Math.random() * 18,
            layer: 1,
            adhesion: 0.6 + Math.random() * 0.18
          })
        );
      }
      const wallCount = 5 + Math.floor(Math.random() * 3);
      for (let i = 0; i < wallCount; i++) {
        const isPlaque = i < 3;
        waxes.push(
          createWaxPiece({
            type: isPlaque ? 'wall_plaque' : 'wall_skin',
            name: isPlaque ? '盲盒粘壁大块耳屎' : '贴壁老耳皮',
            polarAngle: (i / wallCount) * Math.PI * 2 + Math.random() * 0.25,
            polarR: isPlaque ? 132 : 138 + Math.random() * 8,
            rx: isPlaque ? 62 + Math.random() * 14 : 44 + Math.random() * 14,
            ry: isPlaque ? 26 + Math.random() * 6 : 16 + Math.random() * 6,
            layer: 2,
            adhesion: isPlaque ? 1.0 : 0.54 + Math.random() * 0.14
          })
        );
      }
      addCrumbRing(waxes, 14 + Math.floor(Math.random() * 6), 20, 152, 2);
      return {
        waxes,
        coarseHairs: createCoarseHairs(4 + Math.floor(Math.random() * 4)),
        oilStains: createOilStains(5 + Math.floor(Math.random() * 4))
      };
    }
  }
];

window.CanalGeometry = CanalGeometry;
window.LEVELS = LEVELS;
window.createWaxPiece = createWaxPiece;
