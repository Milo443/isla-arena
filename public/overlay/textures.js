import * as THREE from '/vendor/three/three.module.js';

const BAYER_2X2 = [
  [0, 2],
  [3, 1],
];

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return { c, g };
}

function makePixelTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = 1;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function px(g, x, y, color, w = 1, h = 1) {
  g.fillStyle = color;
  g.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function hash2(x, y, seed = 1) {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

export function createPastelEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#f7f0dc');

  const topMat = new THREE.MeshBasicMaterial({ color: '#bae6fd' });
  const top = new THREE.Mesh(new THREE.SphereGeometry(12, 12, 8), topMat);
  top.position.set(0, 14, 0);
  envScene.add(top);

  const sunMat = new THREE.MeshBasicMaterial({ color: '#ffe8a8' });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 8), sunMat);
  sun.position.set(10, 10, 10);
  envScene.add(sun);

  const pinkMat = new THREE.MeshBasicMaterial({ color: '#ffd1e3' });
  const pink = new THREE.Mesh(new THREE.SphereGeometry(8, 10, 8), pinkMat);
  pink.position.set(-12, 2, -6);
  envScene.add(pink);

  const bounceMat = new THREE.MeshBasicMaterial({ color: '#b7f0a8' });
  const bounce = new THREE.Mesh(new THREE.SphereGeometry(12, 10, 8), bounceMat);
  bounce.position.set(0, -14, 0);
  envScene.add(bounce);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  topMat.dispose();
  sunMat.dispose();
  pinkMat.dispose();
  bounceMat.dispose();
  return rt.texture;
}

export function createSkyTexture(mode = 'day') {
  const W = 180;
  const H = 320;
  const { c, g } = makeCanvas(W, H);

  let stops;
  if (mode === 'starfall') {
    stops = ['#1a1040', '#311a6e', '#58258f', '#8e2d9e', '#d6529c', '#f5a5c4', '#fde68a'];
  } else if (mode === 'sunset') {
    stops = ['#3b2a6e', '#6f367a', '#a8447a', '#e0676d', '#fb923c', '#fdba74', '#fef08a'];
  } else if (mode === 'sakura_storm') {
    stops = ['#6d28d9', '#9333ea', '#c084fc', '#e879f9', '#f472b6', '#fbcfe8', '#ffe4e6'];
  } else {
    stops = ['#3ba8f5', '#5ec0fa', '#84d8fc', '#bceeff', '#e9dcf7', '#fbd5ea', '#ffe2ce'];
  }

  // Ordered 2x2 Bayer dithered sky bands (gentle Minish Cap pastel transition)
  for (let y = 0; y < H; y++) {
    const t = (y / (H - 1)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(t));
    const frac = t - i;
    const soft = Math.max(0, Math.min(1, (frac - 0.25) / 0.5));
    for (let x = 0; x < W; x++) {
      const thresh = (BAYER_2X2[y & 1][x & 1] + 0.5) / 4;
      g.fillStyle = soft > thresh ? stops[i + 1] : stops[i];
      g.fillRect(x, y, 1, 1);
    }
  }

  const drawPixelCloud = (cx, cy, s, topCol, shadeCol) => {
    const puffs = [
      [-14 * s, 3 * s, 9 * s],
      [-4 * s, -3 * s, 12 * s],
      [8 * s, 0, 10 * s],
      [16 * s, 4 * s, 7 * s],
    ];
    for (let y = Math.floor(cy - 18 * s); y <= Math.ceil(cy + 14 * s); y++) {
      for (let x = Math.floor(cx - 28 * s); x <= Math.ceil(cx + 28 * s); x++) {
        let inside = false;
        for (const [ox, oy, r] of puffs) {
          if (Math.hypot(x - (cx + ox), y - (cy + oy)) <= r) {
            inside = true;
            break;
          }
        }
        if (!inside) continue;
        px(g, x, y, y > cy + 4 * s ? shadeCol : topCol);
      }
    }
  };

  if (mode === 'day') {
    const sx = 136;
    const sy = 64;
    for (let y = sy - 22; y <= sy + 22; y++) {
      for (let x = sx - 22; x <= sx + 22; x++) {
        const d = Math.hypot(x - sx, y - sy);
        if (d < 9.5) px(g, x, y, '#fffef2');
        else if (d < 14 && (d < 12 || BAYER_2X2[y & 1][x & 1] < 2)) px(g, x, y, '#fff4bf');
        else if (d < 19 && BAYER_2X2[y & 1][x & 1] === 0) px(g, x, y, '#d9f0ff');
      }
    }
    drawPixelCloud(34, 92, 0.9, '#fffdf7', '#e0f2fe');
    drawPixelCloud(146, 118, 0.72, '#fffdf7', '#e0f2fe');
    drawPixelCloud(74, 212, 1.05, '#fffdf7', '#f5e1f7');
    drawPixelCloud(150, 242, 0.85, '#fffdf7', '#fce7f3');
    drawPixelCloud(28, 255, 0.82, '#fffdf7', '#fce7f3');
  } else if (mode === 'sunset') {
    // Large glowing golden setting sun
    const sx = 90;
    const sy = 190;
    for (let y = sy - 38; y <= sy + 38; y++) {
      for (let x = sx - 38; x <= sx + 38; x++) {
        const d = Math.hypot(x - sx, y - sy);
        if (d < 18) px(g, x, y, '#fff7bd');
        else if (d < 26 && (d < 22 || BAYER_2X2[y & 1][x & 1] < 2)) px(g, x, y, '#fdba74');
        else if (d < 34 && BAYER_2X2[y & 1][x & 1] === 0) px(g, x, y, '#fb923c');
      }
    }
    drawPixelCloud(36, 98, 0.92, '#fde68a', '#f97316');
    drawPixelCloud(142, 112, 0.85, '#fed7aa', '#ec4899');
    drawPixelCloud(130, 240, 0.95, '#ffedd5', '#f97316');
    drawPixelCloud(40, 256, 0.88, '#fed7aa', '#e11d48');
  } else if (mode === 'sakura_storm') {
    // Dreamy glowing sakura swirl streaks
    for (let i = 0; i < 42; i++) {
      const rx = Math.floor(hash2(i, 5, 11) * W);
      const ry = Math.floor(hash2(i, 6, 11) * H);
      px(g, rx, ry, i % 2 === 0 ? '#ffffff' : '#ffb3d1', 2 + (i % 3), 1);
      if (i % 4 === 0) px(g, rx + 2, ry + 1, '#f472b6', 2, 1);
    }
    drawPixelCloud(38, 102, 0.95, '#ffe4f1', '#e879f9');
    drawPixelCloud(144, 126, 0.85, '#fdf2f8', '#c084fc');
    drawPixelCloud(68, 226, 1.05, '#ffe4f1', '#f472b6');
    drawPixelCloud(142, 248, 0.9, '#fff1f2', '#e879f9');
  } else {
    // Starfall: pastel pixel aurora ribbon + crescent moon + crisp pixel stars
    for (let x = 0; x < W; x++) {
      const ay = Math.round(92 + Math.sin(x * 0.065) * 16 + Math.cos(x * 0.03) * 8);
      for (let dy = -12; dy <= 12; dy++) {
        const y = ay + dy;
        const ad = Math.abs(dy);
        if (ad < 4 && BAYER_2X2[y & 1][x & 1] < 3) px(g, x, y, '#67e8f9');
        else if (ad < 8 && BAYER_2X2[y & 1][x & 1] < 2) px(g, x, y, '#a78bfa');
        else if (ad < 12 && BAYER_2X2[y & 1][x & 1] === 0) px(g, x, y, '#f472b6');
      }
    }

    // Crisp pixel crescent moon
    const mx = 138;
    const my = 62;
    for (let y = my - 16; y <= my + 16; y++) {
      for (let x = mx - 16; x <= mx + 16; x++) {
        const d1 = Math.hypot(x - mx, y - my);
        const d2 = Math.hypot(x - (mx - 6), y - (my - 3));
        if (d1 < 13 && d2 > 10.5) px(g, x, y, '#fff9c4');
        else if (d1 < 15 && d2 > 11 && BAYER_2X2[y & 1][x & 1] < 2) px(g, x, y, '#fde047');
      }
    }

    for (let i = 0; i < 68; i++) {
      const x = Math.floor(hash2(i, 1, 9) * W);
      const y = Math.floor(hash2(i, 2, 9) * (H * 0.78));
      const color = i % 3 === 0 ? '#fef08a' : i % 4 === 0 ? '#a5f3fc' : '#ffffff';
      if (i % 6 === 0) {
        px(g, x, y, '#ffffff');
        px(g, x - 1, y, color);
        px(g, x + 1, y, color);
        px(g, x, y - 1, color);
        px(g, x, y + 1, color);
      } else {
        px(g, x, y, color);
      }
    }
  }

  return makePixelTex(c, 1, 1, true);
}

export function createGrassTopTexture() {
  const S = 160;
  const cx = 80;
  const cy = 80;
  const { c, g } = makeCanvas(S, S);

  // Minish Cap emerald meadow bands with subtle 2x2 Bayer dither
  const grassRamp = ['#9be854', '#76d947', '#58c03c', '#3fa139', '#2e7c35'];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.hypot(dx, dy);
      const lightShift = (-dx - dy) * 0.08;
      const t = Math.max(0, Math.min(1, (d + lightShift) / 86));
      const scaled = t * (grassRamp.length - 1);
      const idx = Math.min(grassRamp.length - 2, Math.floor(scaled));
      const frac = scaled - idx;
      const thresh = (BAYER_2X2[y & 1][x & 1] + 0.5) / 4;
      px(g, x, y, frac > thresh ? grassRamp[idx + 1] : grassRamp[idx]);
    }
  }

  // Soft darker grass patches for Minish Cap organic feel
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996;
    const d = 16 + Math.sqrt(i / 24) * 58;
    const pxX = Math.floor(cx + Math.cos(a) * d);
    const pxY = Math.floor(cy + Math.sin(a) * d);
    const col = i % 2 === 0 ? '#a8f062' : '#3d9937';
    px(g, pxX - 2, pxY - 1, col, 4, 2);
    px(g, pxX - 1, pxY - 2, col, 2, 4);
  }

  // Embedded circular Hyrule cobblestone ring (tight, soft, organic Minish Cap paving!)
  const stoneCount = 44;
  for (let i = 0; i < stoneCount; i++) {
    const ang = (Math.PI * 2 * i) / stoneCount;
    const rad = i % 2 === 0 ? 52.5 : 54.5;
    const bx = Math.round(cx + Math.cos(ang) * rad);
    const by = Math.round(cy + Math.sin(ang) * rad);
    // Soft olive-umber border embedded in grass
    px(g, bx - 2, by - 3, '#6b7d45', 5, 6);
    px(g, bx - 3, by - 2, '#6b7d45', 6, 4);
    // Warm cream pebble face
    px(g, bx - 2, by - 2, '#f2e4c2', 4, 4);
    // Tiny top-left highlight & bottom shade
    px(g, bx - 2, by - 2, '#fff9e6', 3, 1);
    px(g, bx - 1, by + 1, '#d9c396', 3, 1);
  }

  // Subtle dashed outer golden meadow edge ring
  for (let i = 0; i < 40; i++) {
    if (i % 2 === 1) continue;
    const a = (Math.PI * 2 * i) / 40;
    const rx = Math.floor(cx + Math.cos(a) * 66);
    const ry = Math.floor(cy + Math.sin(a) * 66);
    px(g, rx - 1, ry - 1, '#e8ffd0', 2, 2);
  }

  // Center inlaid Minish golden-sakura medallion
  for (let y = cy - 16; y <= cy + 16; y++) {
    for (let x = cx - 16; x <= cx + 16; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= 15.5 && d >= 13) px(g, x, y, '#8f6948');
      else if (d < 13 && d >= 10) px(g, x, y, '#f4e4bd');
      else if (d < 10) px(g, x, y, '#8fd962');
    }
  }
  // 5-petal pixel sakura blossom in the center
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const pbx = Math.round(cx + Math.cos(a) * 6);
    const pby = Math.round(cy + Math.sin(a) * 6);
    px(g, pbx - 2, pby - 2, '#ff8fab', 5, 5);
    px(g, pbx - 1, pby - 2, '#ffd1e3', 3, 2);
    px(g, pbx - 1, pby + 2, '#e05885', 3, 1);
  }
  px(g, cx - 2, cy - 2, '#fde047', 4, 4);
  px(g, cx - 1, cy - 1, '#fff9bd', 2, 2);

  // Hand-pixelled Minish grass tufts
  for (let i = 0; i < 48; i++) {
    const a = i * 1.97;
    const d = 20 + ((i * 23) % 52);
    if (d > 48 && d < 59) continue; // keep cobblestones clean
    const tx = Math.floor(cx + Math.cos(a) * d);
    const ty = Math.floor(cy + Math.sin(a) * d);
    px(g, tx, ty + 1, '#266b2f', 3, 1);
    px(g, tx - 1, ty, '#358c38', 1, 1);
    px(g, tx + 1, ty - 1, '#4db541', 1, 2);
    px(g, tx + 3, ty, '#9be854', 1, 1);
  }

  // Tiny 4-pixel Minish wildflowers
  const flowerColors = ['#fffdf5', '#ff9ebb', '#fde047', '#a5f3fc'];
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24 + 0.13;
    const d = i % 2 === 0 ? 63 : 38;
    const fx = Math.floor(cx + Math.cos(a) * d);
    const fy = Math.floor(cy + Math.sin(a) * d);
    const col = flowerColors[i % flowerColors.length];
    px(g, fx, fy + 1, '#266b2f', 1, 1);
    px(g, fx - 1, fy, col, 1, 1);
    px(g, fx + 1, fy, col, 1, 1);
    px(g, fx, fy - 1, col, 1, 1);
    px(g, fx, fy, '#f59e0b', 1, 1);
  }

  return makePixelTex(c, 1, 1, true);
}

export function createMiniMeadowTexture() {
  const S = 48;
  const cx = 24;
  const cy = 24;
  const { c, g } = makeCanvas(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < 10) px(g, x, y, '#9be854');
      else if (d < 18) px(g, x, y, BAYER_2X2[y & 1][x & 1] < 2 ? '#76d947' : '#58c03c');
      else px(g, x, y, '#3fa139');
    }
  }
  // Tiny grass & flower pixels
  [
    [12, 16, '#fffdf5'],
    [34, 14, '#ff9ebb'],
    [16, 34, '#fde047'],
    [32, 32, '#fffdf5'],
  ].forEach(([fx, fy, col]) => {
    px(g, fx - 1, fy, col);
    px(g, fx + 1, fy, col);
    px(g, fx, fy - 1, col);
    px(g, fx, fy, '#f59e0b');
  });
  return makePixelTex(c, 1, 1, true);
}

export function createCliffSideTexture() {
  const W = 64;
  const H = 64;
  const { c, g } = makeCanvas(W, H);

  // Classic Minish Cap terracotta cliff strata
  px(g, 0, 0, '#9e5735', W, H);
  const rows = [
    { y: 12, h: 12, top: '#e2a35d', mid: '#c47840', bot: '#7a402e', offset: 0 },
    { y: 24, h: 13, top: '#d89352', mid: '#b56838', bot: '#6e372b', offset: 8 },
    { y: 37, h: 13, top: '#c47c45', mid: '#9c5432', bot: '#5a2c29', offset: 4 },
    { y: 50, h: 14, top: '#9c5432', mid: '#7d402c', bot: '#4a2324', offset: 12 },
  ];

  for (const r of rows) {
    for (let bx = -16; bx < W + 16; bx += 16) {
      const x = bx + r.offset;
      px(g, x, r.y, '#52292a', 16, r.h); // dark crevice
      px(g, x + 1, r.y + 1, r.mid, 14, r.h - 2);
      px(g, x + 1, r.y + 1, r.top, 13, 2); // sunlit top bevel
      px(g, x + 1, r.y + 1, r.top, 2, r.h - 3);
      px(g, x + 1, r.y + r.h - 2, r.bot, 14, 1);
      px(g, x + 14, r.y + 2, r.bot, 1, r.h - 3);
    }
  }

  // Thick scalloped overhanging emerald grass lip
  for (let x = 0; x < W; x++) {
    const wave = Math.round(Math.sin((x / W) * Math.PI * 8) * 2.5);
    const lipH = 12 + wave;
    // Drop shadow row on cliff under grass overhang
    px(g, x, lipH, '#3f1e22', 1, 2);
    // Dark green bottom edge of grass lip
    px(g, x, 0, '#2e8034', 1, lipH);
    // Mid lush emerald
    px(g, x, 0, '#58c03c', 1, Math.max(1, lipH - 2));
    // Bright sunlit top edge
    px(g, x, 0, '#9be854', 1, 3);
  }

  return makePixelTex(c, 4, 1, true);
}

export function createWaterfallTexture() {
  const W = 32;
  const H = 64;
  const { c, g } = makeCanvas(W, H);

  px(g, 0, 0, '#2ea4e6', W, H);
  // Vertical aqua light bands
  px(g, 0, 0, '#1e78c8', 3, H);
  px(g, 29, 0, '#1e78c8', 3, H);
  px(g, 7, 0, '#62d1ff', 5, H);
  px(g, 19, 0, '#62d1ff', 6, H);
  px(g, 13, 0, '#aef0ff', 4, H);

  // Crisp vertical pixel foam dashes
  const dashes = [
    [4, 4, 2, 12],
    [10, 20, 3, 14],
    [15, 6, 2, 18],
    [22, 12, 3, 12],
    [8, 42, 2, 14],
    [14, 34, 3, 16],
    [24, 44, 2, 12],
    [20, 28, 2, 8],
  ];
  for (const [x, y, w, h] of dashes) {
    px(g, x, y, '#ffffff', w, h);
    px(g, x, y + h, '#c9f6ff', w, 2);
  }

  return makePixelTex(c, 1, 1, true);
}

export function createSakuraFoliageTexture() {
  const S = 48;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#ef739f', S, S);

  // Hand-clustered pixel sakura blossom puffs (classic Minish Cap canopy)
  const palette = ['#b33d72', '#d9578c', '#ef739f', '#ffb8cc', '#fff2f7'];
  for (let i = 0; i < 42; i++) {
    const cx = Math.floor(hash2(i, 1, 7) * S);
    const cy = Math.floor(hash2(i, 2, 7) * S);
    const r = 3 + (i % 3);
    // Shadow underside
    px(g, cx - r + 1, cy - r + 2, palette[0], r * 2 - 1, r * 2 - 1);
    px(g, cx - r, cy - r + 1, palette[1], r * 2, r * 2 - 2);
    px(g, cx - r, cy - r, palette[2], r * 2 - 1, r * 2 - 2);
    px(g, cx - r + 1, cy - r, palette[3], Math.max(2, r), Math.max(2, r - 1));
    if (i % 3 === 0) px(g, cx - 1, cy - r + 1, palette[4], 2, 1);
  }

  return makePixelTex(c, 2, 2, true);
}

export function createWoodBarkTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#7d4830', S, S);
  for (let x = 0; x < S; x += 4) {
    px(g, x, 0, '#4e2a20', 1, S);
    px(g, x + 1, 0, '#a86a43', 1, S);
    px(g, x + 2, 0, '#8d5336', 2, S);
  }
  for (let i = 0; i < 14; i++) {
    const bx = Math.floor(hash2(i, 3, 5) * S);
    const by = Math.floor(hash2(i, 4, 5) * S);
    px(g, bx, by, '#4e2a20', 1, 4);
    px(g, bx + 1, by + 1, '#bf7d52', 1, 2);
  }
  return makePixelTex(c, 2, 2, true);
}

export function createStoneBrickTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#5d546e', S, S);
  for (let row = 0; row < 4; row++) {
    const y = row * 8;
    const off = (row % 2) * 8;
    for (let x = -8; x < S + 8; x += 16) {
      px(g, x + off + 1, y + 1, '#8c829e', 14, 6);
      px(g, x + off + 1, y + 1, '#b8aec7', 13, 1);
      px(g, x + off + 1, y + 6, '#6e6480', 14, 1);
    }
  }
  return makePixelTex(c, 1, 1, true);
}

export function createLanternWindowTexture() {
  const S = 16;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#fde047', S, S);
  px(g, 2, 2, '#fff9bd', 12, 12);
  px(g, 5, 5, '#ffffff', 6, 6);
  // Crisp dark wood shoji frame
  px(g, 0, 0, '#4f3224', S, 2);
  px(g, 0, S - 2, '#4f3224', S, 2);
  px(g, 0, 0, '#4f3224', 2, S);
  px(g, S - 2, 0, '#4f3224', 2, S);
  px(g, 7, 0, '#4f3224', 2, S);
  px(g, 0, 7, '#4f3224', S, 2);
  return makePixelTex(c, 1, 1, true);
}

export function createMushroomCapTexture(baseHex = '#e63963', shadeHex = '#a8224d') {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, baseHex, S, S);
  // Lower rim shadow band
  px(g, 0, 22, shadeHex, S, 10);
  for (let x = 0; x < S; x++) {
    if (BAYER_2X2[0][x & 1] === 0) px(g, x, 21, shadeHex, 1, 1);
  }
  // Crisp Minish Woods pixel polka dots
  const dots = [
    [6, 6, 4],
    [20, 5, 5],
    [13, 14, 5],
    [26, 17, 4],
    [4, 18, 4],
  ];
  for (const [dx, dy, r] of dots) {
    px(g, dx - 1, dy, '#fffdf5', r + 2, r);
    px(g, dx, dy - 1, '#fffdf5', r, r + 2);
    px(g, dx, dy + r - 1, '#fce7f3', r, 1);
  }
  return makePixelTex(c, 1, 1, true);
}

export function createChibiTunicTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  // Neutral bright base so Three.js multiplies cleanly with each fighter's outfitColor
  px(g, 0, 0, '#f2f2f2', S, S);
  // Subtle vertical cloth shading folds
  for (let x = 0; x < S; x += 8) {
    px(g, x, 0, '#dcdcdc', 2, S);
    px(g, x + 3, 0, '#ffffff', 2, S);
  }
  // Cute bottom hem trim
  px(g, 0, 2, '#d8d8d8', S, 2);
  px(g, 0, 4, '#ffffff', S, 1);
  // Classic Minish Cap / adventurer cozy leather belt + tiny golden buckle
  px(g, 0, 14, '#5e3a28', S, 3);
  px(g, 0, 15, '#7c4d35', S, 1);
  px(g, 14, 13, '#fbbf24', 4, 5);
  px(g, 15, 14, '#fff7b0', 2, 2);
  return makePixelTex(c, 1, 1, true);
}

export function createChibiHairTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  // Multiplied with hairColor
  px(g, 0, 0, '#ededed', S, S);
  for (let x = 0; x < S; x += 4) {
    px(g, x, 0, '#d6d6d6', 1, S);
  }
  // Glossy anime pixel hair halo band
  px(g, 0, 8, '#ffffff', S, 3);
  for (let x = 0; x < S; x += 4) {
    px(g, x, 11, '#f5f5f5', 2, 1);
  }
  // Soft shade near bottom tips
  px(g, 0, 26, '#c8c8c8', S, 6);
  return makePixelTex(c, 1, 1, true);
}

export function createChibiFaceTexture(variantIndex = 0, eyeColor = '#4f46e5') {
  const S = 64;
  const { c, g } = makeCanvas(S, S);

  // Warm porcelain peach pixel skin
  px(g, 0, 0, '#ffd6c0', S, S);
  // Subtle lower cheek/chin pixel shading
  px(g, 0, 44, '#f2b89f', S, 20);
  for (let x = 0; x < S; x++) {
    if (BAYER_2X2[0][x & 1] === 0) px(g, x, 43, '#f2b89f', 1, 1);
  }

  // Centered squarely at u = 0.5 (x = 32), facing +Z when head.rotation.y = -PI/2
  const fx = 32;
  const fy = 34;

  // Crisp rosy 4x2 pixel blush cheeks
  px(g, fx - 11, fy + 4, '#ff7aa2', 4, 2);
  px(g, fx - 10, fy + 5, '#ff9ebb', 2, 1);
  px(g, fx + 7, fy + 4, '#ff7aa2', 4, 2);
  px(g, fx + 8, fy + 5, '#ff9ebb', 2, 1);

  const [er, eg, eb] = hexToRgb(eyeColor);
  const irisBright = `rgb(${Math.min(255, er + 55)},${Math.min(255, eg + 55)},${Math.min(255, eb + 55)})`;

  const drawPixelEye = (ex, ey, isWink) => {
    if (isWink) {
      px(g, ex - 2, ey + 1, '#1f0f2b', 5, 1);
      px(g, ex - 3, ey + 2, '#1f0f2b', 1, 1);
      px(g, ex + 3, ey + 2, '#1f0f2b', 1, 1);
      return;
    }
    // Crisp dark upper anime lash
    px(g, ex - 3, ey - 3, '#170a24', 7, 2);
    px(g, ex - 4, ey - 2, '#170a24', 1, 2);
    px(g, ex + 4, ey - 2, '#170a24', 1, 1);
    // White sclera sides
    px(g, ex - 3, ey - 1, '#ffffff', 7, 5);
    // Colored iris block
    px(g, ex - 2, ey - 1, '#1a0c2b', 5, 2);
    px(g, ex - 2, ey + 1, eyeColor, 5, 2);
    px(g, ex - 1, ey + 3, irisBright, 3, 1);
    // Glossy dual catchlights
    px(g, ex - 2, ey - 1, '#ffffff', 2, 2);
    px(g, ex + 2, ey + 2, '#ffffff', 1, 1);
  };

  const v = variantIndex % 5;
  if (v === 4) {
    // Starry-eyed kawaii (★ ★ bright golden pixel stars!)
    const drawStarEye = (ex, ey) => {
      px(g, ex - 3, ey - 3, '#170a24', 7, 7);
      px(g, ex - 2, ey - 2, '#4c1d95', 5, 5);
      px(g, ex, ey - 2, '#fef08a', 1, 5);
      px(g, ex - 2, ey, '#fef08a', 5, 1);
      px(g, ex - 1, ey - 1, '#fde047', 3, 3);
      px(g, ex, ey, '#ffffff', 1, 1);
    };
    drawStarEye(fx - 6, fy);
    drawStarEye(fx + 5, fy);
  } else {
    drawPixelEye(fx - 6, fy, false);
    drawPixelEye(fx + 5, fy, v === 2);
  }

  // Tiny cute pixel eyebrows
  px(g, fx - 8, fy - 5, '#4c2c3d', 4, 1);
  px(g, fx + 4, fy - 5, '#4c2c3d', 4, 1);

  // Cute pixel mouth by variant
  if (v === 1) {
    // Cat mouth ω
    px(g, fx - 2, fy + 6, '#5c2138', 1, 1);
    px(g, fx - 1, fy + 7, '#5c2138', 1, 1);
    px(g, fx, fy + 6, '#5c2138', 1, 1);
    px(g, fx + 1, fy + 7, '#5c2138', 1, 1);
    px(g, fx + 2, fy + 6, '#5c2138', 1, 1);
  } else if (v === 3 || v === 4) {
    // Happy :D open pixel mouth
    px(g, fx - 2, fy + 5, '#5c2138', 4, 1);
    px(g, fx - 2, fy + 6, '#ff477e', 4, 2);
    px(g, fx - 1, fy + 8, '#5c2138', 2, 1);
  } else {
    // Sweet tiny smile
    px(g, fx - 2, fy + 6, '#5c2138', 1, 1);
    px(g, fx - 1, fy + 7, '#5c2138', 2, 1);
    px(g, fx + 1, fy + 6, '#5c2138', 1, 1);
  }

  return makePixelTex(c, 1, 1, true);
}

export function createSoftShadowTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x - 15.5, y - 15.5);
      if (d < 8) px(g, x, y, 'rgba(54, 28, 74, 0.45)');
      else if (d < 12) px(g, x, y, 'rgba(54, 28, 74, 0.24)');
      else if (d < 14 && BAYER_2X2[y & 1][x & 1] < 2) px(g, x, y, 'rgba(54, 28, 74, 0.14)');
    }
  }
  return makePixelTex(c, 1, 1, false);
}

export function createSparkleTexture() {
  const S = 16;
  const { c, g } = makeCanvas(S, S);
  // Crisp pixel 4-point star
  px(g, 7, 1, '#fef08a', 2, 14);
  px(g, 1, 7, '#fef08a', 14, 2);
  px(g, 6, 6, '#ffffff', 4, 4);
  px(g, 7, 4, '#ffffff', 2, 8);
  px(g, 4, 7, '#ffffff', 8, 2);
  return makePixelTex(c, 1, 1, true);
}

export function createMistTexture() {
  const S = 16;
  const { c, g } = makeCanvas(S, S);
  // Pure white & pale-aqua pixel puff (no dark shadow smudge!)
  px(g, 5, 3, '#e0f7ff', 6, 10);
  px(g, 3, 5, '#e0f7ff', 10, 6);
  px(g, 4, 4, '#ffffff', 8, 8);
  return makePixelTex(c, 1, 1, true);
}

export function createCottageWallTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  // Cozy Minish plaster walls
  px(g, 0, 0, '#fff3d6', S, S);
  px(g, 0, 26, '#c9b38f', S, 6); // stone foundation
  // Timber beams
  px(g, 0, 0, '#6e422e', 3, S);
  px(g, S - 3, 0, '#6e422e', 3, S);
  px(g, 0, 0, '#6e422e', S, 3);
  px(g, 0, 12, '#6e422e', S, 2);
  // Tiny arched wooden door
  px(g, 6, 16, '#4a291b', 8, 12);
  px(g, 7, 15, '#4a291b', 6, 1);
  px(g, 7, 17, '#8f5538', 6, 10);
  px(g, 11, 22, '#fbbf24', 1, 1); // gold doorknob
  // Warm glowing golden window
  px(g, 18, 15, '#4a291b', 9, 9);
  px(g, 19, 16, '#fef08a', 7, 7);
  px(g, 20, 17, '#ffffff', 3, 3);
  px(g, 22, 16, '#4a291b', 1, 7);
  px(g, 19, 19, '#4a291b', 7, 1);
  return makePixelTex(c, 1, 1, true);
}

export function createCottageRoofTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#d9485f', S, S);
  // Scalloped red-coral shingle rows
  for (let row = 0; row < 4; row++) {
    const y = row * 8;
    const off = (row % 2) * 4;
    for (let x = -8; x < S + 8; x += 8) {
      px(g, x + off, y, '#8f253c', 8, 8);
      px(g, x + off + 1, y + 1, '#e6556e', 6, 6);
      px(g, x + off + 1, y + 1, '#ff8fab', 5, 2);
      px(g, x + off + 1, y + 6, '#b8324d', 6, 1);
    }
  }
  return makePixelTex(c, 2, 1, true);
}

export function createCrystalTexture() {
  const S = 16;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#06b6d4', S, S);
  px(g, 0, 0, '#67e8f9', 8, 16);
  px(g, 2, 2, '#cffafe', 4, 10);
  px(g, 3, 3, '#ffffff', 2, 4);
  px(g, 10, 8, '#0891b2', 6, 8);
  return makePixelTex(c, 1, 1, true);
}

export function createIceTopTexture() {
  const S = 160;
  const cx = 80;
  const cy = 80;
  const { c, g } = makeCanvas(S, S);

  const iceRamp = ['#ecfeff', '#bae6fd', '#7dd3fc', '#38bdf8', '#0ea5e9'];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x - cx, y - cy);
      const t = Math.max(0, Math.min(1, d / 86));
      const sc = t * (iceRamp.length - 1);
      const i = Math.min(iceRamp.length - 2, Math.floor(sc));
      const frac = sc - i;
      const th = (BAYER_2X2[y & 1][x & 1] + 0.5) / 4;
      px(g, x, y, frac > th ? iceRamp[i + 1] : iceRamp[i]);
    }
  }

  // Sparkling crystal diagonal ice sheen
  for (let i = -30; i < S; i += 24) {
    for (let y = 0; y < S; y++) {
      const x = i + Math.floor(y * 0.55);
      if (x >= 0 && x < S) {
        px(g, x, y, '#f0f9ff', 3, 1);
        if (y % 2 === 0) px(g, x + 3, y, '#ffffff', 1, 1);
      }
    }
  }

  // Icy cobblestone ring
  for (let i = 0; i < 40; i++) {
    const ang = (Math.PI * 2 * i) / 40;
    const rad = i % 2 === 0 ? 52.5 : 54.5;
    const bx = Math.round(cx + Math.cos(ang) * rad);
    const by = Math.round(cy + Math.sin(ang) * rad);
    px(g, bx - 2, by - 3, '#0284c7', 5, 6);
    px(g, bx - 2, by - 2, '#e0f2fe', 4, 4);
    px(g, bx - 2, by - 2, '#ffffff', 3, 1);
  }

  // Center snowflake emblem
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    for (let r = 0; r <= 15; r++) {
      const sx = Math.round(cx + Math.cos(a) * r);
      const sy = Math.round(cy + Math.sin(a) * r);
      px(g, sx - 1, sy - 1, r % 2 === 0 ? '#ffffff' : '#bae6fd', 2, 2);
    }
  }
  px(g, cx - 3, cy - 3, '#ffffff', 6, 6);

  return makePixelTex(c, 1, 1, true);
}

export function createSlimeTexture() {
  const S = 64;
  const { c, g } = makeCanvas(S, S);
  // Glossy emerald-mint King Slime body
  px(g, 0, 0, '#22c55e', S, S);
  px(g, 0, 0, '#4ade80', S, 24);
  px(g, 0, 44, '#15803d', S, 20);
  // Top gelatin specular shine pixels
  px(g, 14, 10, '#dcfce7', 8, 4);
  px(g, 16, 8, '#ffffff', 4, 2);
  px(g, 42, 12, '#bbf7d0', 4, 3);

  // Grumpy-cute anime King Slime face centered at x = 32 (u = 0.5)
  const fx = 32;
  const fy = 34;
  // Rosy cheeks
  px(g, fx - 13, fy + 4, '#fb7185', 5, 3);
  px(g, fx + 8, fy + 4, '#fb7185', 5, 3);
  // Bold dark eyebrows
  px(g, fx - 10, fy - 7, '#0f3d23', 6, 2);
  px(g, fx - 5, fy - 5, '#0f3d23', 2, 2);
  px(g, fx + 4, fy - 7, '#0f3d23', 6, 2);
  px(g, fx + 3, fy - 5, '#0f3d23', 2, 2);
  // Big glossy slime eyes
  px(g, fx - 9, fy - 3, '#0b2919', 6, 7);
  px(g, fx - 8, fy - 2, '#ffffff', 2, 2);
  px(g, fx - 5, fy + 2, '#bbf7d0', 1, 1);

  px(g, fx + 3, fy - 3, '#0b2919', 6, 7);
  px(g, fx + 4, fy - 2, '#ffffff', 2, 2);
  px(g, fx + 7, fy + 2, '#bbf7d0', 1, 1);

  // Cute squiggly slime mouth
  px(g, fx - 4, fy + 7, '#0b2919', 2, 2);
  px(g, fx - 2, fy + 6, '#0b2919', 4, 2);
  px(g, fx + 2, fy + 7, '#0b2919', 2, 2);
  return makePixelTex(c, 1, 1, true);
}

export function createChestTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#9a5429', S, S);
  px(g, 0, 0, '#783c1b', S, 4);
  px(g, 0, 14, '#783c1b', S, 3);
  // Horizontal wood planks
  px(g, 2, 6, '#b86a35', 28, 6);
  px(g, 2, 20, '#b86a35', 28, 9);
  // Gold Zelda trim
  px(g, 0, 0, '#fbbf24', 3, S);
  px(g, S - 3, 0, '#fbbf24', 3, S);
  px(g, 0, 12, '#fbbf24', S, 4);
  px(g, 0, 29, '#fbbf24', S, 3);
  // Center golden lock clasp
  px(g, 12, 11, '#fde047', 8, 9);
  px(g, 13, 12, '#fff9c4', 6, 2);
  px(g, 15, 14, '#451a03', 2, 4);
  return makePixelTex(c, 1, 1, true);
}

export function createBombTexture() {
  const S = 32;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#312e81', S, S);
  px(g, 0, 0, '#4338ca', S, 16);
  px(g, 0, 24, '#1e1b4b', S, 8);
  // Glossy pixel shine dot
  px(g, 8, 6, '#93c5fd', 5, 5);
  px(g, 9, 7, '#ffffff', 3, 3);
  // Cute band stripe
  px(g, 0, 2, '#f59e0b', S, 3);
  return makePixelTex(c, 1, 1, true);
}

export function createCapeTexture() {
  const S = 16;
  const { c, g } = makeCanvas(S, S);
  px(g, 0, 0, '#e11d48', S, S);
  px(g, 0, 0, '#fb7185', 4, S);
  px(g, 12, 0, '#9f1239', 4, S);
  // Golden royal bottom trim
  px(g, 0, 12, '#fbbf24', S, 3);
  px(g, 0, 12, '#fef08a', S, 1);
  px(g, 0, 15, '#92400e', S, 1);
  return makePixelTex(c, 1, 1, true);
}
