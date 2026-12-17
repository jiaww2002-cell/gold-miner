// First-Person 360° Circular Endoscope Geometry & Realistic Layered Earwax Levels

const CanalGeometry = {
  SIZE: 680,
  CX: 340,
  CY: 340,
  LENS_R: 326,
  // Tunnel cavity slightly below geometric center to recreate realistic upper flesh overhang
  TUNNEL_CX: 342,
  TUNNEL_CY: 368,
  CANAL_R: 186,
  EXTRACT_R: 232,
  EARDRUM_R: 78,

  distFromTunnel(x, y) {
    return Math.hypot(x - this.TUNNEL_CX, y - this.TUNNEL_CY);
  },

  angleFromTunnel(x, y) {
    return Math.atan2(y - this.TUNNEL_CY, x - this.TUNNEL_CX);
  }
};

// Realistic craggy, jagged, torn organic earwax polygon (NOT smooth ovals!)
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

    // Slight crescent bend for curved wall_skin pieces
    if (type === 'wall_skin') {
      py += (px * px) / (rx * 3.4);
    }
    pts.push({ x: px, y: py });
  }
  return pts;
}

// Color palettes sampled from authentic high-def earwax removal endoscope footage
const WAX_PALETTES = {
  // Dry flaky pale sulfur-yellow / ivory layered crust (like the livestream photo)
  crust: [
    { hi: '#f7efc9', mid: '#e2cb77', low: '#b8913b', dark: '#542a0e', rim: '#6b3b14' },
    { hi: '#f2e4b0', mid: '#d8ba61', low: '#a77e2c', dark: '#472009', rim: '#5e310f' }
  ],
  // Wall-clinging papery ivory-gold dead skin sheets
  wall_skin: [
    { hi: '#fbf5dc', mid: '#eadba4', low: '#c7aa63', dark: '#7c5924', rim: '#8f6b32' },
    { hi: '#f7ecc9', mid: '#e0c984', low: '#b9964a', dark: '#6d4a1b', rim: '#825b26' }
  ],
  // Deep compacted dark-amber / oxidized espresso earwax plug ("狗头金/耳结石")
  plug: [
    { hi: '#d6a44b', mid: '#9e5c1f', low: '#612d0b', dark: '#2d1103', rim: '#3c1805' },
    { hi: '#cfa048', mid: '#8b4b17', low: '#522308', dark: '#260e02', rim: '#331404' }
  ],
  // Loose dry flaky crumbs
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

  // Convenient polar placement inside circular ear canal
  if (cfg.polarAngle !== undefined && cfg.polarR !== undefined) {
    x = CanalGeometry.TUNNEL_CX + Math.cos(cfg.polarAngle) * cfg.polarR;
    y = CanalGeometry.TUNNEL_CY + Math.sin(cfg.polarAngle) * cfg.polarR;
    if (type === 'wall_skin' && cfg.angle === undefined) {
      angle = cfg.polarAngle + Math.PI * 0.5;
    }
  }

  const area = Math.PI * rx * ry;
  const density = type === 'plug' ? 0.013 : type === 'crust' ? 0.0075 : type === 'wall_skin' ? 0.005 : 0.0035;
  const weightMg = Math.max(0.6, +(area * density).toFixed(1));

  // Depth layer: 0 = deep near eardrum, 1 = mid tunnel, 2 = outer foreground
  const layer = cfg.layer ?? (type === 'plug' ? 0 : type === 'crust' ? 1 : type === 'wall_skin' ? 2 : 2);

  const initAdhesion =
    cfg.adhesion !== undefined
      ? cfg.adhesion
      : type === 'plug'
      ? 1.0
      : type === 'crust'
      ? 0.72
      : type === 'wall_skin'
      ? 0.62
      : 0.08;

  const initHardness =
    cfg.hardness !== undefined
      ? cfg.hardness
      : type === 'plug'
      ? 0.92
      : type === 'crust'
      ? 0.45
      : type === 'wall_skin'
      ? 0.28
      : 0.1;

  // Generate overlapping internal flaky strata & dark crevices for hyper-realistic texture
  const strata = [];
  const strataCount = type === 'crumb' ? 2 : type === 'wall_skin' ? 6 : type === 'crust' ? 11 : 14;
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
      shade: Math.random() // <0.3 dark crevice, <0.65 mid flake, >=0.65 bright dry top scale
    });
  }

  // Sharp dark fracture cracks across surface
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

  // Wet glistening white LED specular dots (iconic in real endoscope footage)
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
        : type === 'crust'
        ? '酥脆叠层金鳞'
        : type === 'wall_skin'
        ? '贴壁老耳皮'
        : '干脆碎屑'),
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
    crackLevel: 0, // 0..1 visual cracking/lifting as you pry!
    canSplit: cfg.canSplit ?? (type === 'crust' && rx >= 44),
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
    sprite: null // lazily baked high-detail offscreen canvas
  };
}

function addCrumbRing(list, count, minR = 30, maxR = 155, layer = 2) {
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

const LEVELS = [
  {
    id: 1,
    title: '① 直播同款 · 层叠金鳞塞',
    difficulty: '高能还原',
    story:
      '高度还原真实可视采耳直播名场面！圆孔耳道被一层层酥黄干脆的鳞片耳皮与深褐老垢塞得严严实实。先用【1 环形耳勺】从下边缘撬裂剥松，把大块干鳞拖出圆镜，再用【4 负压微吸】吸光碎屑！',
    build() {
      const list = [];
      // Deep hidden dark-brown core plug behind the flaky yellow crust
      list.push(
        createWaxPiece({
          type: 'plug',
          name: '深层褐金核心塞',
          x: CanalGeometry.TUNNEL_CX - 6,
          y: CanalGeometry.TUNNEL_CY - 8,
          rx: 78,
          ry: 68,
          layer: 0,
          adhesion: 0.85,
          hardness: 0.72
        })
      );
      // Mid overlapping dry jagged flaky yellow crusts (just like the reference photo!)
      list.push(
        createWaxPiece({
          type: 'crust',
          name: '酥黄主鳞片壳',
          x: CanalGeometry.TUNNEL_CX + 12,
          y: CanalGeometry.TUNNEL_CY + 6,
          rx: 74,
          ry: 52,
          angle: -0.25,
          layer: 1,
          adhesion: 0.65,
          hardness: 0.4
        })
      );
      list.push(
        createWaxPiece({
          type: 'crust',
          name: '上沿干脆叠层',
          x: CanalGeometry.TUNNEL_CX - 34,
          y: CanalGeometry.TUNNEL_CY - 38,
          rx: 62,
          ry: 42,
          angle: 0.35,
          layer: 1,
          adhesion: 0.62,
          hardness: 0.38
        })
      );
      list.push(
        createWaxPiece({
          type: 'crust',
          name: '右侧层叠黄垢',
          x: CanalGeometry.TUNNEL_CX + 58,
          y: CanalGeometry.TUNNEL_CY - 22,
          rx: 50,
          ry: 40,
          angle: -0.5,
          layer: 1,
          adhesion: 0.6,
          hardness: 0.36
        })
      );
      // Wall-clinging flaky dead skin strips hugging the pink circular rim
      const wallAngles = [-2.4, -0.7, 0.45, 1.35, 2.35];
      wallAngles.forEach((a, idx) => {
        list.push(
          createWaxPiece({
            type: 'wall_skin',
            polarAngle: a,
            polarR: 138 + (idx % 2) * 10,
            rx: 48 + Math.random() * 14,
            ry: 18 + Math.random() * 6,
            layer: 2,
            adhesion: 0.56
          })
        );
      });
      addCrumbRing(list, 14, 25, 148, 2);
      return list;
    }
  },
  {
    id: 2,
    title: '② 环壁死皮 · 360°剥壳爽局',
    difficulty: '强迫症狂喜',
    story:
      '整整一圈半透明微黄老死皮牢牢贴在粉嫩耳壁上！用【1 环形耳勺】或【2 精密耳镊】沿着圆周一片片掀开剥落，露出一整圈干净透亮的粉红耳道！',
    build() {
      const list = [];
      // 8 overlapping ring wall skins all around 360 degrees
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.15;
        list.push(
          createWaxPiece({
            type: 'wall_skin',
            name: '环壁整片老耳皮',
            polarAngle: a,
            polarR: 136 + (i % 2) * 8,
            rx: 56,
            ry: 21,
            layer: i % 2 === 0 ? 2 : 1,
            adhesion: 0.58
          })
        );
      }
      // Two crisp dry flakes tucked near center
      list.push(
        createWaxPiece({
          type: 'crust',
          x: CanalGeometry.TUNNEL_CX - 28,
          y: CanalGeometry.TUNNEL_CY + 14,
          rx: 56,
          ry: 38,
          layer: 1,
          adhesion: 0.58
        })
      );
      list.push(
        createWaxPiece({
          type: 'crust',
          x: CanalGeometry.TUNNEL_CX + 32,
          y: CanalGeometry.TUNNEL_CY - 16,
          rx: 52,
          ry: 36,
          layer: 0,
          adhesion: 0.62
        })
      );
      addCrumbRing(list, 16, 20, 152, 2);
      return list;
    }
  },
  {
    id: 3,
    title: '③ 深渊拔塞 · 巨型陈年狗头金',
    difficulty: '名场面整块拔出',
    story:
      '特大号高能预警！一块陈年黑褐巨型耳结石严严实实焊死在耳道中央！切忌硬扯（满意度跌到 40% 会失败）——先用【3 软化滴剂】喷泡软化，再用【1 耳勺】撬松四周，最后【2 精密耳镊】整块拔出，瞬间通透！',
    build() {
      const list = [];
      // COLOSSAL central impacted earwax plug blocking the whole eardrum
      list.push(
        createWaxPiece({
          type: 'plug',
          name: '巨型陈年狗头金塞',
          x: CanalGeometry.TUNNEL_CX,
          y: CanalGeometry.TUNNEL_CY,
          rx: 112,
          ry: 98,
          layer: 0,
          adhesion: 1.0,
          hardness: 0.96
        })
      );
      // Outer flaky dry cap partially covering the mega plug
      list.push(
        createWaxPiece({
          type: 'crust',
          name: '表层干裂脆盖',
          x: CanalGeometry.TUNNEL_CX + 18,
          y: CanalGeometry.TUNNEL_CY - 12,
          rx: 68,
          ry: 46,
          layer: 1,
          adhesion: 0.72,
          hardness: 0.45
        })
      );
      list.push(
        createWaxPiece({
          type: 'crust',
          name: '下缘焦黄硬片',
          x: CanalGeometry.TUNNEL_CX - 30,
          y: CanalGeometry.TUNNEL_CY + 34,
          rx: 58,
          ry: 36,
          layer: 1,
          adhesion: 0.68,
          hardness: 0.48
        })
      );
      // Rim dead skins
      [-2.1, -0.4, 0.9, 2.2].forEach((a) => {
        list.push(
          createWaxPiece({
            type: 'wall_skin',
            polarAngle: a,
            polarR: 142,
            rx: 50,
            ry: 18,
            layer: 2,
            adhesion: 0.62
          })
        );
      });
      addCrumbRing(list, 15, 35, 154, 2);
      return list;
    }
  },
  {
    id: 4,
    title: '④ 双核矿洞 · 焦糖硬壳叠层',
    difficulty: '进阶采耳大师',
    story:
      '两块紧挨着的焦糖褐硬核耳结石被大片干脆黄壳包裹着！注意别戳到敏感的粉红耳壁，灵活搭配【软化滴剂】+【耳勺】+【耳镊】+【鹅毛棒】，完美通关！',
    build() {
      const list = [];
      list.push(
        createWaxPiece({
          type: 'plug',
          name: '左翼焦糖老矿',
          x: CanalGeometry.TUNNEL_CX - 46,
          y: CanalGeometry.TUNNEL_CY - 16,
          rx: 76,
          ry: 68,
          layer: 0,
          adhesion: 0.95,
          hardness: 0.88
        })
      );
      list.push(
        createWaxPiece({
          type: 'plug',
          name: '右翼深褐硬核',
          x: CanalGeometry.TUNNEL_CX + 48,
          y: CanalGeometry.TUNNEL_CY + 22,
          rx: 74,
          ry: 64,
          layer: 0,
          adhesion: 0.95,
          hardness: 0.9
        })
      );
      list.push(
        createWaxPiece({
          type: 'crust',
          x: CanalGeometry.TUNNEL_CX,
          y: CanalGeometry.TUNNEL_CY - 44,
          rx: 68,
          ry: 40,
          layer: 1,
          adhesion: 0.72
        })
      );
      list.push(
        createWaxPiece({
          type: 'crust',
          x: CanalGeometry.TUNNEL_CX - 10,
          y: CanalGeometry.TUNNEL_CY + 46,
          rx: 66,
          ry: 38,
          layer: 1,
          adhesion: 0.7
        })
      );
      for (let i = 0; i < 6; i++) {
        list.push(
          createWaxPiece({
            type: 'wall_skin',
            polarAngle: (i / 6) * Math.PI * 2,
            polarR: 140,
            rx: 48,
            ry: 17,
            layer: 2,
            adhesion: 0.64
          })
        );
      }
      addCrumbRing(list, 18, 20, 155, 2);
      return list;
    }
  },
  {
    id: 5,
    title: '⑤ 传说百年矿 · 三重爆满封印',
    difficulty: '终极解压王',
    story:
      '全网最夸张的爆满级“百年老耳道”！三层立体叠加：满壁耳皮 + 层叠脆鳞 + 镇洞巨无霸黑金矿王！耐住性子层层瓦解，见证彻底清空后的极致爽感！',
    build() {
      const list = [];
      // Boss plug at bottom layer
      list.push(
        createWaxPiece({
          type: 'plug',
          name: '百年黑金矿王',
          x: CanalGeometry.TUNNEL_CX,
          y: CanalGeometry.TUNNEL_CY,
          rx: 122,
          ry: 108,
          layer: 0,
          adhesion: 1.0,
          hardness: 1.0
        })
      );
      // 4 dense overlapping mid crusts completely burying the boss
      const offsets = [
        { dx: -44, dy: -36, rx: 66, ry: 46 },
        { dx: 46, dy: -28, rx: 64, ry: 44 },
        { dx: -36, dy: 42, rx: 62, ry: 44 },
        { dx: 42, dy: 38, rx: 66, ry: 46 }
      ];
      offsets.forEach((o, i) => {
        list.push(
          createWaxPiece({
            type: 'crust',
            name: '百年酥脆矿壳',
            x: CanalGeometry.TUNNEL_CX + o.dx,
            y: CanalGeometry.TUNNEL_CY + o.dy,
            rx: o.rx,
            ry: o.ry,
            layer: 1,
            adhesion: 0.78,
            hardness: 0.52
          })
        );
      });
      // Full outer ring of wall skins
      for (let i = 0; i < 7; i++) {
        list.push(
          createWaxPiece({
            type: 'wall_skin',
            polarAngle: (i / 7) * Math.PI * 2 + 0.2,
            polarR: 142,
            rx: 52,
            ry: 19,
            layer: 2,
            adhesion: 0.68
          })
        );
      }
      addCrumbRing(list, 20, 18, 156, 2);
      return list;
    }
  },
  {
    id: 6,
    title: '∞ 随机直播盲盒耳道',
    difficulty: '无限重玩',
    story:
      '每次点“重置”都会随机生成全新堵塞程度与材质组合的真实耳道！永远不知道撬开表层脆鳞后，底下藏着多大的极品狗头金！',
    build() {
      const list = [];
      const plugCount = Math.random() > 0.45 ? 1 : 2;
      if (plugCount === 1) {
        list.push(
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
          list.push(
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
        list.push(
          createWaxPiece({
            type: 'crust',
            polarAngle: a,
            polarR: r,
            rx: 50 + Math.random() * 24,
            ry: 34 + Math.random() * 18,
            layer: 1,
            adhesion: 0.6 + Math.random() * 0.2
          })
        );
      }
      const wallCount = 5 + Math.floor(Math.random() * 3);
      for (let i = 0; i < wallCount; i++) {
        list.push(
          createWaxPiece({
            type: 'wall_skin',
            polarAngle: (i / wallCount) * Math.PI * 2 + Math.random() * 0.3,
            polarR: 136 + Math.random() * 10,
            rx: 44 + Math.random() * 16,
            ry: 16 + Math.random() * 6,
            layer: 2,
            adhesion: 0.55 + Math.random() * 0.15
          })
        );
      }
      addCrumbRing(list, 14 + Math.floor(Math.random() * 8), 20, 155, 2);
      return list;
    }
  }
];

window.CanalGeometry = CanalGeometry;
window.LEVELS = LEVELS;
window.createWaxPiece = createWaxPiece;
