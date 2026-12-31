import * as THREE from '/vendor/three/three.module.js';
import {
  createBombTexture,
  createCapeTexture,
  createChestTexture,
  createChibiFaceTexture,
  createChibiHairTexture,
  createChibiTunicTexture,
  createCliffSideTexture,
  createCottageRoofTexture,
  createCottageWallTexture,
  createCrystalTexture,
  createGrassTopTexture,
  createIceTopTexture,
  createLanternWindowTexture,
  createMiniMeadowTexture,
  createMistTexture,
  createMushroomCapTexture,
  createPastelEnvMap,
  createSakuraFoliageTexture,
  createSkyTexture,
  createSlimeTexture,
  createSoftShadowTexture,
  createSparkleTexture,
  createStoneBrickTexture,
  createWaterfallTexture,
  createWoodBarkTexture,
} from '/overlay/textures.js';

const WIDTH = 1080;
const HEIGHT = 1920;
const MAX_RADIUS = 6.4;
const MIN_RADIUS = 1.9;

const BOT_NAMES = [
  'MochiChan',
  'LunaSakura',
  'NekoTurbo',
  'KiraCloud',
  'YukiStar',
  'BobaPop',
  'HanaMini',
  'SoraCute',
  'MimiFlash',
  'PochiVIP',
  'KokoBean',
  'TaroBerry',
  'AoiBeam',
  'RikoSpark',
  'NoriPlay',
  'ChibiMax',
];

const OUTFIT_PALETTE = [
  '#ff8fab', // sakura pink
  '#67c6f5', // sky blue
  '#7ee0b8', // mint
  '#b69cff', // lavender
  '#ffd166', // honey yellow
  '#ffa97a', // peach
  '#f497c6', // bubblegum
  '#89b4fa', // periwinkle
  '#6ee7d2', // aqua
  '#fb7185', // strawberry
];

const HAIR_PALETTE = [
  '#5d4037', // warm cocoa
  '#ff9ebb', // sakura pink
  '#9c89d9', // lilac
  '#6fb8f2', // sky blue
  '#f7d08a', // honey blonde
  '#3e2c41', // berry plum
  '#f4a282', // coral peach
  '#64c4a7', // mint tea
];

const EYE_PALETTE = ['#4f46e5', '#db2777', '#0284c7', '#059669', '#9333ea', '#d97706'];
const VOICE_PITCHES = [640, 590, 540, 500, 460, 425, 385, 350];
const ACCESSORIES = ['cat', 'bunny', 'bear', 'sprout', 'star', 'halo', 'ribbon'];

const CHAT_COLOR_MAP = {
  rosa: '#ff8fab',
  azul: '#67c6f5',
  verde: '#7ee0b8',
  morado: '#b69cff',
  amarillo: '#ffd166',
  naranja: '#ffa97a',
  rojo: '#fb7185',
  cian: '#6ee7d2',
};

const THEME_LIGHTING = {
  day: {
    fog: '#c9e6ff',
    hemiSky: '#fffdf8',
    hemiGround: '#c89bc0',
    hemiInt: 0.62,
    sunCol: '#fff1cc',
    sunInt: 1.25,
    rimCol: '#ff99c8',
    rimInt: 0.48,
    petalSpeed: 1.0,
    exposure: 0.9,
  },
  sunset: {
    fog: '#f7c5a8',
    hemiSky: '#ffe4b5',
    hemiGround: '#b56c8a',
    hemiInt: 0.68,
    sunCol: '#ffb36b',
    sunInt: 1.38,
    rimCol: '#f472b6',
    rimInt: 0.65,
    petalSpeed: 1.35,
    exposure: 0.92,
  },
  sakura_storm: {
    fog: '#f4c7e8',
    hemiSky: '#fce7f3',
    hemiGround: '#a855f7',
    hemiInt: 0.72,
    sunCol: '#ffd1dc',
    sunInt: 1.2,
    rimCol: '#c084fc',
    rimInt: 0.78,
    petalSpeed: 2.5,
    exposure: 0.93,
  },
  starfall: {
    fog: '#5e3c8c',
    hemiSky: '#c4b5fd',
    hemiGround: '#3b1d5e',
    hemiInt: 0.74,
    sunCol: '#fef08a',
    sunInt: 1.15,
    rimCol: '#67e8f9',
    rimInt: 0.72,
    petalSpeed: 1.75,
    exposure: 0.98,
  },
};

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function hashPick(arr, seed) {
  return arr[hashString(seed) % arr.length];
}

function initials(name) {
  const clean = (name || '?').replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]/g, '');
  return (clean.slice(0, 2) || '?').toUpperCase();
}

function createStarGeometry(outerR = 0.34, innerR = 0.16, depth = 0.1) {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createSculptedIslandGeometry() {
  // Lathe profile normalized to radius 1.0 at the top rim
  const pts = [
    new THREE.Vector2(0.0, -3.9),
    new THREE.Vector2(0.24, -3.55),
    new THREE.Vector2(0.45, -2.75),
    new THREE.Vector2(0.68, -1.9),
    new THREE.Vector2(0.86, -1.15),
    new THREE.Vector2(0.95, -0.58),
    new THREE.Vector2(1.03, -0.22), // rounded overhanging turf lip
    new THREE.Vector2(1.02, 0.0),
    new THREE.Vector2(0.92, 0.02),
  ];
  return new THREE.LatheGeometry(pts, 48);
}

function createChibiTunicGeometry() {
  // Cozy bell-shaped hoodie/tunic Nendoroid silhouette
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.41, 0.02),
    new THREE.Vector2(0.44, 0.14),
    new THREE.Vector2(0.39, 0.42),
    new THREE.Vector2(0.3, 0.68),
    new THREE.Vector2(0.22, 0.78),
    new THREE.Vector2(0.0, 0.8),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

export class ArenaEngine {
  constructor(arenaCanvas, hudCanvas, audio, callbacks) {
    this.arenaCanvas = arenaCanvas;
    this.hudCanvas = hudCanvas;
    this.hudCtx = hudCanvas.getContext('2d');
    this.audio = audio;
    this.callbacks = callbacks || {};

    this.settings = {
      botsEnabled: true,
      minBots: 8,
      roundDurationSec: 75,
    };

    this.round = 1;
    this.phase = 'active';
    this.roundTimeLeft = this.settings.roundDurationSec;
    this.phaseTimer = 0;
    this.arenaRadius = MAX_RADIUS;
    this.targetRadius = MAX_RADIUS;
    this.lastShrinkBucket = 0;
    this.finalThreeAnnounced = false;
    this.lastCountdownSec = 4;

    this.fighters = [];
    this.fallingFighters = [];
    this.particles = [];
    this.shockwaves = [];
    this.beams = [];
    this.meteors = [];
    this.floatingTexts = [];
    this.clouds = [];
    this.petals = [];
    this.sparkles = [];
    this.mistPuffs = [];
    this.smokePuffs = [];
    this.pickups = [];
    this.vortices = [];
    this.bombs = [];
    this.chests = [];
    this.miniIslets = [];
    this.floatingCrystal = null;
    this.boss = null;
    this.avatarCache = new Map();
    this.faceTexCache = new Map();

    this.mode = 'classic';
    this.modifier = 'none';
    this.pendingForce = null;
    this.voteOpen = false;
    this.votes = { '1': 0, '2': 0, '3': 0 };
    this.bombSpawnTimer = 3.5;

    this.currentTheme = 'day';
    this.roundBaseTheme = 'day';
    this.themeOverrideTimer = 0;
    this.pickupSpawnTimer = 6.5;
    this.showcaseTimer = 18.0;

    // Smooth 3D cinematic camera director
    this.camPosCur = new THREE.Vector3(0, 15.8, 32.0);
    this.camTargetCur = new THREE.Vector3(0, -0.9, 0.2);
    this.cinematic = null;

    this.shakeMag = 0;
    this.slowMoTimer = 0;
    this.time = 0;
    this.lastFrame = 0;
    this.lastHudPush = 0;
    this.lastStatusPush = 0;
    this.rafId = null;

    this.streakKiller = null;
    this.streakCount = 0;
    this.streakTime = 0;

    this.tmpVec = new THREE.Vector3();

    this._initThree();
    this._initSharedAssets();
    this._initLighting();
    this._initIsland();
    this._initDioramaProps();
    this._initCloudsAndPetals();

    this.startRound(1);
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.skies = {
      day: createSkyTexture('day'),
      sunset: createSkyTexture('sunset'),
      sakura_storm: createSkyTexture('sakura_storm'),
      starfall: createSkyTexture('starfall'),
    };
    this.scene.background = this.skies.day;
    this.scene.fog = new THREE.Fog('#c9e6ff', 72, 155);

    // Heroic 3/4 diorama angle with generous margin for full island + all 4 mini-islets!
    this.camera = new THREE.PerspectiveCamera(44, WIDTH / HEIGHT, 0.2, 180);
    this.baseCamPos = new THREE.Vector3(0, 15.8, 32.0);
    this.baseCamTarget = new THREE.Vector3(0, -0.9, 0.2);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseCamTarget);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.arenaCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(WIDTH, HEIGHT, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene.environment = createPastelEnvMap(this.renderer);
    this.scene.environmentIntensity = 0.22;
  }

  _initSharedAssets() {
    this.shadowTex = createSoftShadowTexture();
    this.mistTex = createMistTexture();
    this.sparkleTex = createSparkleTexture();
    this.waterfallTex = createWaterfallTexture();
    this.grassTex = createGrassTopTexture();
    this.iceTex = createIceTopTexture();
    this.slimeTex = createSlimeTexture();
    this.chestTex = createChestTexture();
    this.bombTex = createBombTexture();
    this.capeTex = createCapeTexture();
    this.miniMeadowTex = createMiniMeadowTexture();
    this.cliffTex = createCliffSideTexture();
    this.sakuraTex = createSakuraFoliageTexture();
    this.woodTex = createWoodBarkTexture();
    this.stoneTex = createStoneBrickTexture();
    this.lanternWinTex = createLanternWindowTexture();
    this.tunicTex = createChibiTunicTexture();
    this.hairTex = createChibiHairTexture();
    this.cottageWallTex = createCottageWallTexture();
    this.cottageRoofTex = createCottageRoofTexture();
    this.crystalTex = createCrystalTexture();
    this.mushRedTex = createMushroomCapTexture('#e63963', '#a8224d');
    this.mushPurpleTex = createMushroomCapTexture('#8b5cf6', '#5b21b6');

    this.goldMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.32,
      roughness: 0.28,
      metalness: 0.55,
    });
    this.creamMat = new THREE.MeshStandardMaterial({
      color: '#fff8ee',
      roughness: 0.72,
      metalness: 0.02,
    });
    this.pinkInnerMat = new THREE.MeshStandardMaterial({
      color: '#ffb3c6',
      roughness: 0.7,
    });
    this.bootMat = new THREE.MeshStandardMaterial({
      color: '#5b3a63',
      roughness: 0.55,
      metalness: 0.05,
    });
    this.bubbleMat = new THREE.MeshPhysicalMaterial({
      color: '#bae6fd',
      emissive: '#f9a8d4',
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      depthWrite: false,
    });
    this.sparkleSpriteMat = new THREE.SpriteMaterial({
      map: this.sparkleTex,
      color: '#fff8d6',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.mistMat = new THREE.SpriteMaterial({
      map: this.mistTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });

    // Shared sculpted Nendoroid geometries
    this.geoTunic = createChibiTunicGeometry();
    this.geoScarf = new THREE.TorusGeometry(0.29, 0.085, 10, 22);
    this.geoScarf.rotateX(Math.PI / 2);
    this.geoHead = new THREE.SphereGeometry(0.56, 26, 22);
    this.geoHairCap = new THREE.SphereGeometry(0.59, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.58);
    this.geoHairBack = new THREE.SphereGeometry(0.56, 20, 14, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.52);
    this.geoBang = new THREE.ConeGeometry(0.19, 0.42, 8);
    this.geoBang.rotateX(Math.PI);
    this.geoSideLock = new THREE.CapsuleGeometry(0.095, 0.32, 6, 8);
    this.geoTwinBun = new THREE.SphereGeometry(0.21, 14, 12);
    this.geoFoot = new THREE.CapsuleGeometry(0.12, 0.1, 6, 8);
    this.geoFoot.rotateX(Math.PI / 2);
    this.geoHand = new THREE.SphereGeometry(0.12, 12, 10);

    // Cute plushie ears
    this.geoCatEar = new THREE.ConeGeometry(0.17, 0.34, 10);
    this.geoCatInner = new THREE.ConeGeometry(0.1, 0.22, 8);
    this.geoBunnyEar = new THREE.CapsuleGeometry(0.09, 0.34, 6, 10);
    this.geoBunnyInner = new THREE.CapsuleGeometry(0.048, 0.24, 4, 8);
    this.geoBearEar = new THREE.SphereGeometry(0.16, 12, 10);
    this.geoBearInner = new THREE.SphereGeometry(0.09, 10, 8);
    this.geoStem = new THREE.CylinderGeometry(0.025, 0.035, 0.24, 6);
    this.geoLeaf = new THREE.SphereGeometry(0.14, 10, 8);
    this.geoLeaf.scale(1.5, 0.32, 0.8);

    this.geoStar = createStarGeometry(0.28, 0.13, 0.09);
    this.geoHairStar = createStarGeometry(0.17, 0.08, 0.06);
    this.geoCrystal = new THREE.OctahedronGeometry(0.32, 0);
    this.geoCrystal.scale(0.8, 1.35, 0.8);
    this.geoHalo = new THREE.TorusGeometry(0.34, 0.045, 8, 20);
    this.geoHalo.rotateX(Math.PI / 2);
    this.geoRibbonWing = new THREE.SphereGeometry(0.16, 10, 8);
    this.geoRibbonWing.scale(1.25, 0.72, 0.55);
    this.geoAdventurerCap = new THREE.ConeGeometry(0.58, 0.82, 12);
    this.geoBubble = new THREE.SphereGeometry(0.95, 22, 18);
    this.geoCape = new THREE.PlaneGeometry(0.56, 0.72);
    this.geoTeamRing = new THREE.RingGeometry(0.72, 0.88, 24);
    this.geoTeamRing.rotateX(-Math.PI / 2);
    this.geoChestBox = new THREE.BoxGeometry(0.92, 0.66, 0.64);
    this.geoBombSphere = new THREE.SphereGeometry(0.42, 14, 12);
    this.geoSlimeBody = new THREE.SphereGeometry(1.55, 24, 18);
    this.geoSlimeBody.scale(1.12, 0.86, 1.12);
    this.geoCrownRing = new THREE.TorusGeometry(0.32, 0.065, 10, 22);
    this.geoCrownSpike = new THREE.ConeGeometry(0.1, 0.24, 6);
    this.geoCrownGem = new THREE.SphereGeometry(0.06, 8, 8);
    this.geoParticle = new THREE.SphereGeometry(0.12, 8, 6);
    this.geoShadowBlob = new THREE.PlaneGeometry(1.45, 1.45);
    this.geoShadowBlob.rotateX(-Math.PI / 2);
  }

  _getFaceMaterial(variantIdx, eyeColor) {
    const key = `${variantIdx % 5}_${eyeColor}`;
    if (!this.faceTexCache.has(key)) {
      const tex = createChibiFaceTexture(variantIdx % 5, eyeColor);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.48,
        metalness: 0.02,
      });
      this.faceTexCache.set(key, mat);
    }
    return this.faceTexCache.get(key);
  }

  _initLighting() {
    this.hemiLight = new THREE.HemisphereLight('#fffdf8', '#c89bc0', 0.62);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff1cc', 1.25);
    this.sunLight.position.set(12, 22, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 65;
    const s = 12;
    this.sunLight.shadow.camera.left = -s;
    this.sunLight.shadow.camera.right = s;
    this.sunLight.shadow.camera.top = s;
    this.sunLight.shadow.camera.bottom = -s;
    this.sunLight.shadow.bias = -0.0007;
    this.sunLight.shadow.radius = 2.5;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#ff99c8', 0.48);
    this.rimLight.position.set(-14, 10, -14);
    this.scene.add(this.rimLight);
  }

  setTheme(theme, durationSec = 0) {
    const target = THEME_LIGHTING[theme] ? theme : 'day';
    this.currentTheme = target;
    this.themeOverrideTimer = durationSec > 0 ? durationSec : 0;
    this.scene.background = this.skies[target];
    const cfg = THEME_LIGHTING[target];
    this.scene.fog.color.set(cfg.fog);
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiInt;
    this.sunLight.color.set(cfg.sunCol);
    this.sunLight.intensity = cfg.sunInt;
    this.rimLight.color.set(cfg.rimCol);
    this.rimLight.intensity = cfg.rimInt;
    this.renderer.toneMappingExposure = cfg.exposure;
  }

  triggerCinematic(opts) {
    this.cinematic = {
      targetFighter: opts.fighter || null,
      focusPos: opts.pos ? opts.pos.clone() : new THREE.Vector3(0, 0.8, 0),
      duration: opts.duration || 1.6,
      timer: opts.duration || 1.6,
      distance: opts.distance || 16.5,
      height: opts.height || 8.0,
      yawStart: opts.yawStart ?? -0.35,
      yawEnd: opts.yawEnd ?? 0.35,
    };
  }

  _initIsland() {
    this.islandGroup = new THREE.Group();
    this.scene.add(this.islandGroup);

    // Sculpted cliff underside + overhanging turf lip
    const cliffMat = new THREE.MeshStandardMaterial({
      map: this.cliffTex,
      roughness: 0.88,
      metalness: 0.02,
    });
    const cliffMesh = new THREE.Mesh(createSculptedIslandGeometry(), cliffMat);
    cliffMesh.receiveShadow = true;
    this.islandGroup.add(cliffMesh);

    // Painted spring meadow top disc (swaps to iceTex in Ice mode)
    const topGeo = new THREE.CircleGeometry(1.015, 52);
    topGeo.rotateX(-Math.PI / 2);
    this.topMat = new THREE.MeshStandardMaterial({
      map: this.grassTex,
      roughness: 0.86,
      metalness: 0.01,
    });
    const topDisc = new THREE.Mesh(topGeo, this.topMat);
    topDisc.position.y = 0.015;
    topDisc.receiveShadow = true;
    this.islandGroup.add(topDisc);

    // Cute miniature wooden posts along outer rim (skip gap around waterfall angle 1.22)
    const wfAngle = 1.22;
    const postGeo = new THREE.CylinderGeometry(0.028, 0.032, 0.14, 8);
    const postMat = new THREE.MeshStandardMaterial({ map: this.woodTex, roughness: 0.86 });
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + 0.15;
      const angDiff = Math.abs(Math.atan2(Math.sin(a - wfAngle), Math.cos(a - wfAngle)));
      if (angDiff < 0.36) continue;
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(Math.cos(a) * 0.94, 0.08, Math.sin(a) * 0.94);
      this.islandGroup.add(post);
    }

    // Dangling tiny floating pebbles below island
    const pebbleMat = new THREE.MeshStandardMaterial({ color: '#b57b63', roughness: 0.9 });
    const pebbleGeo = new THREE.DodecahedronGeometry(0.11, 0);
    [
      [-0.55, -2.9, 0.35, 1.0],
      [0.48, -3.2, -0.32, 0.85],
      [0.12, -4.45, 0.1, 1.2],
      [-0.2, -3.9, -0.5, 0.7],
    ].forEach(([x, y, z, sc]) => {
      const p = new THREE.Mesh(pebbleGeo, pebbleMat);
      p.position.set(x, y, z);
      p.scale.setScalar(sc);
      this.islandGroup.add(p);
    });

    // Subtle sakura-pink glowing boundary torus
    this.rimMat = new THREE.MeshStandardMaterial({
      color: '#ff9ebb',
      emissive: '#ff5d8f',
      emissiveIntensity: 0.25,
      roughness: 0.38,
      metalness: 0.08,
    });
    this.rimTorus = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.024, 10, 64), this.rimMat);
    this.rimTorus.rotation.x = Math.PI / 2;
    this.rimTorus.position.y = 0.028;
    this.islandGroup.add(this.rimTorus);

    // Animated Waterfall spilling cleanly with soft bottom fade into clouds
    const wfAlphaCanvas = document.createElement('canvas');
    wfAlphaCanvas.width = 16;
    wfAlphaCanvas.height = 128;
    const wag = wfAlphaCanvas.getContext('2d');
    const waGrad = wag.createLinearGradient(0, 0, 0, 128);
    waGrad.addColorStop(0.0, '#ffffff');
    waGrad.addColorStop(0.55, '#ffffff');
    waGrad.addColorStop(0.88, '#666666');
    waGrad.addColorStop(1.0, '#000000');
    wag.fillStyle = waGrad;
    wag.fillRect(0, 0, 16, 128);
    const wfAlphaTex = new THREE.CanvasTexture(wfAlphaCanvas);

    const wfGeo = new THREE.PlaneGeometry(0.32, 3.2, 1, 8);
    const wfMat = new THREE.MeshBasicMaterial({
      map: this.waterfallTex,
      alphaMap: wfAlphaTex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.waterfall = new THREE.Mesh(wfGeo, wfMat);
    this.waterfall.position.set(Math.cos(wfAngle) * 1.02, -1.62, Math.sin(wfAngle) * 1.02);
    this.waterfall.rotation.y = Math.atan2(Math.cos(wfAngle), Math.sin(wfAngle));
    this.islandGroup.add(this.waterfall);

    // Bright pixel-friendly crest cubes/puffs along waterfall top rim
    const crestMat = new THREE.MeshBasicMaterial({ color: '#f0fcff' });
    const foamGeo = new THREE.BoxGeometry(0.11, 0.08, 0.11);
    [-0.12, -0.04, 0.04, 0.12].forEach((offset, idx) => {
      const puff = new THREE.Mesh(foamGeo, crestMat);
      const tx = -Math.sin(wfAngle) * offset;
      const tz = Math.cos(wfAngle) * offset;
      puff.position.set(
        Math.cos(wfAngle) * 0.995 + tx,
        0.045 + (idx % 2) * 0.02,
        Math.sin(wfAngle) * 0.995 + tz,
      );
      puff.rotation.y = this.waterfall.rotation.y;
      this.islandGroup.add(puff);
    });

    // Soft mist puffs near waterfall bottom fade
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(this.mistMat.clone());
      sp.scale.setScalar(0.18 + Math.random() * 0.14);
      sp.position.set(
        Math.cos(wfAngle) * 1.04 + (Math.random() - 0.5) * 0.2,
        -3.15 + Math.random() * 0.5,
        Math.sin(wfAngle) * 1.04 + (Math.random() - 0.5) * 0.2,
      );
      this.islandGroup.add(sp);
      this.mistPuffs.push({ sprite: sp, baseY: -3.15, phase: Math.random() * Math.PI * 2 });
    }

    // Shrink warning ring (shows next targetRadius)
    const warnGeo = new THREE.RingGeometry(0.955, 1.0, 56);
    warnGeo.rotateX(-Math.PI / 2);
    this.warnRing = new THREE.Mesh(
      warnGeo,
      new THREE.MeshBasicMaterial({
        color: '#ff477e',
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
      }),
    );
    this.warnRing.position.y = 0.035;
    this.warnRing.visible = false;
    this.scene.add(this.warnRing);

    this.islandGroup.scale.set(this.arenaRadius, 1, this.arenaRadius);
  }

  _buildMiniIsletBase(radius, height) {
    const g = new THREE.Group();
    const cliffMat = new THREE.MeshStandardMaterial({
      map: this.cliffTex,
      roughness: 0.88,
    });
    const body = new THREE.Mesh(createSculptedIslandGeometry(), cliffMat);
    body.scale.set(radius, height * 0.34, radius);
    g.add(body);

    const topGeo = new THREE.CircleGeometry(radius * 1.01, 28);
    topGeo.rotateX(-Math.PI / 2);
    const topMat = new THREE.MeshStandardMaterial({
      map: this.miniMeadowTex,
      roughness: 0.88,
    });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 0.02;
    top.receiveShadow = true;
    g.add(top);
    return g;
  }

  _buildSakuraTree(scale = 1) {
    const g = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ map: this.woodTex, roughness: 0.92 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.65, 10), trunkMat);
    trunk.position.y = 0.82;
    trunk.rotation.z = 0.08;
    trunk.castShadow = true;
    g.add(trunk);

    const pLight = new THREE.MeshStandardMaterial({
      map: this.sakuraTex,
      color: '#fff2f7',
      roughness: 0.82,
    });
    const pMid = new THREE.MeshStandardMaterial({
      map: this.sakuraTex,
      color: '#ffe0ec',
      roughness: 0.84,
    });
    const pDeep = new THREE.MeshStandardMaterial({
      map: this.sakuraTex,
      color: '#ffb8cc',
      roughness: 0.86,
    });
    const puffs = [
      [0, 1.95, 0, 0.92, pMid],
      [-0.62, 1.72, 0.28, 0.62, pLight],
      [0.64, 1.78, -0.22, 0.64, pDeep],
      [0.12, 2.42, 0.2, 0.56, pLight],
      [-0.22, 1.85, -0.45, 0.55, pLight],
    ];
    for (const [x, y, z, r, mat] of puffs) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), mat);
      m.position.set(x, y, z);
      m.scale.set(1.06, 0.86, 1.04);
      m.castShadow = true;
      g.add(m);
    }
    g.scale.setScalar(scale);
    return g;
  }

  _buildLantern() {
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ map: this.stoneTex, roughness: 0.9 });
    const glow = new THREE.MeshStandardMaterial({
      map: this.lanternWinTex,
      emissive: '#f59e0b',
      emissiveMap: this.lanternWinTex,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 6), stone);
    base.position.y = 0.22;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), glow);
    lamp.position.y = 0.58;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.28, 6), stone);
    roof.position.y = 0.86;
    g.add(base, lamp, roof);
    return g;
  }

  _buildToriiGate() {
    const g = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: '#f45b69', roughness: 0.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#3b2848', roughness: 0.6 });

    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.75, 10), redMat);
    pL.position.set(-0.62, 0.88, 0);
    const pR = pL.clone();
    pR.position.x = 0.62;

    const beamLower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.16), redMat);
    beamLower.position.set(0, 1.4, 0);
    const beamTop = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 0.24), redMat);
    beamTop.position.set(0, 1.72, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.28), darkMat);
    cap.position.set(0, 1.84, 0);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.06), darkMat);
    tablet.position.set(0, 1.56, 0.09);

    g.add(pL, pR, beamLower, beamTop, cap, tablet);
    g.scale.setScalar(0.84);
    return g;
  }

  _buildMushroom(capTex, scale = 1) {
    const g = new THREE.Group();
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.15, 0.38, 10),
      this.creamMat,
    );
    stem.position.y = 0.19;
    g.add(stem);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.72 }),
    );
    cap.position.y = 0.34;
    g.add(cap);

    g.scale.setScalar(scale);
    return g;
  }

  _buildMinishCottage() {
    const g = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ map: this.cottageWallTex, roughness: 0.82 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 1.05), wallMat);
    walls.position.y = 0.46;
    walls.castShadow = true;
    g.add(walls);

    const roofMat = new THREE.MeshStandardMaterial({ map: this.cottageRoofTex, roughness: 0.72 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.78, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.26;
    roof.castShadow = true;
    g.add(roof);

    // Cute brick chimney with animated rising pixel smoke puffs
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.5, 0.24),
      new THREE.MeshStandardMaterial({ map: this.stoneTex, roughness: 0.88 }),
    );
    chimney.position.set(0.32, 1.32, -0.2);
    g.add(chimney);

    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Sprite(this.mistMat.clone());
      sp.position.set(0.32, 1.7 + i * 0.25, -0.2);
      sp.scale.setScalar(0.22);
      g.add(sp);
      this.smokePuffs.push({ sprite: sp, baseY: 1.62, baseX: 0.32, phase: i * 0.33 });
    }
    return g;
  }

  _initDioramaProps() {
    // 4 floating mini-islets balanced around the island with rich Minish Cap variety
    const specs = [
      { pos: [-4.6, 2.3, -6.2], r: 1.65, h: 1.2, prop: 'sakura' },
      { pos: [4.7, 2.5, -5.9], r: 1.6, h: 1.15, prop: 'torii' },
      { pos: [-4.5, -2.5, 4.1], r: 1.36, h: 1.05, prop: 'mushrooms' },
      { pos: [5.2, -2.9, 3.6], r: 1.42, h: 1.08, prop: 'cottage' },
    ];

    specs.forEach((s, idx) => {
      const islet = this._buildMiniIsletBase(s.r, s.h);
      if (s.prop === 'sakura') {
        const tree = this._buildSakuraTree(0.95);
        tree.position.set(-0.2, 0, -0.15);
        islet.add(tree);
        const lantern = this._buildLantern();
        lantern.position.set(0.85, 0, 0.6);
        islet.add(lantern);
      } else if (s.prop === 'torii') {
        const torii = this._buildToriiGate();
        torii.rotation.y = -0.35;
        islet.add(torii);
        const sapling = this._buildSakuraTree(0.55);
        sapling.position.set(0.8, 0, -0.55);
        islet.add(sapling);
      } else if (s.prop === 'mushrooms') {
        const m1 = this._buildMushroom(this.mushRedTex, 1.2);
        m1.position.set(-0.42, 0, 0.16);
        const m2 = this._buildMushroom(this.mushPurpleTex, 0.92);
        m2.position.set(0.46, 0, -0.14);
        islet.add(m1, m2);

        // Floating glowing cyan Minish Crystal/Rupee
        const crystalMat = new THREE.MeshStandardMaterial({
          map: this.crystalTex,
          emissive: '#22d3ee',
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.25,
        });
        const crystal = new THREE.Mesh(this.geoCrystal, crystalMat);
        crystal.position.set(0.02, 1.32, 0.0);
        const glow = new THREE.Sprite(this.sparkleSpriteMat);
        glow.scale.setScalar(0.95);
        crystal.add(glow);
        islet.add(crystal);
        this.floatingCrystal = { mesh: crystal, baseY: 1.32 };
      } else {
        const cottage = this._buildMinishCottage();
        cottage.position.set(-0.1, 0, -0.12);
        cottage.rotation.y = -0.45;
        islet.add(cottage);
        const lantern = this._buildLantern();
        lantern.scale.setScalar(0.75);
        lantern.position.set(0.8, 0, 0.52);
        islet.add(lantern);
      }

      islet.position.set(s.pos[0], s.pos[1], s.pos[2]);
      this.scene.add(islet);
      this.miniIslets.push({ mesh: islet, baseY: s.pos[1], phase: idx * 1.55 });
    });
  }

  _initCloudsAndPetals() {
    // Pure crisp white clouds matching the storybook pixel sky (no muddy grey spheres!)
    const cloudMat = new THREE.MeshBasicMaterial({
      color: '#fffef9',
    });
    const puffGeo = new THREE.SphereGeometry(1, 14, 12);

    // Sculpted clouds kept cleanly in the background sky (never hiding the island underside!)
    const cloudSpots = [
      [-10, 6.2, -14, 0.95],
      [9.5, 5.4, -15, 0.85],
      [-1.5, 7.6, -18, 1.1],
      [-12, -2.5, -16, 1.05],
      [11, -3.2, -14, 0.92],
      [0.5, -6.2, -18, 1.25],
    ];
    for (let i = 0; i < cloudSpots.length; i++) {
      const [cx, cy, cz, sc] = cloudSpots[i];
      const cloud = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const m = new THREE.Mesh(puffGeo, cloudMat);
        const rad = p === 1 ? 1.25 : 0.8 + (p % 2) * 0.2;
        m.scale.set(rad * 1.32, rad * 0.68, rad);
        m.position.set((p - 1.5) * 0.92, p === 1 ? 0.3 : 0, (p % 2) * 0.2);
        cloud.add(m);
      }
      cloud.position.set(cx, cy, cz);
      cloud.scale.setScalar(sc);
      this.scene.add(cloud);
      this.clouds.push({
        mesh: cloud,
        speed: 0.22 + (i % 3) * 0.14,
        bobPhase: i * 1.2,
        baseY: cy,
      });
    }

    // Soft fluttering sakura petals
    const petalGeo = new THREE.CircleGeometry(0.13, 6);
    petalGeo.scale(1.4, 0.72, 1);
    const petalMats = [
      new THREE.MeshBasicMaterial({ color: '#ff9ebb', side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color: '#ffc8dd', side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color: '#ff7aa2', side: THREE.DoubleSide }),
    ];
    for (let i = 0; i < 36; i++) {
      const mesh = new THREE.Mesh(petalGeo, petalMats[i % petalMats.length]);
      mesh.position.set(
        (Math.random() - 0.5) * 16,
        Math.random() * 10 - 2,
        (Math.random() - 0.5) * 12,
      );
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.scene.add(mesh);
      this.petals.push({
        mesh,
        vx: -0.45 - Math.random() * 0.55,
        vy: -0.4 - Math.random() * 0.45,
        vz: (Math.random() - 0.5) * 0.3,
        rotSpeed: 1.5 + Math.random() * 2.0,
      });
    }

    // Delicate small golden sparkles (kept outside main faces)
    for (let i = 0; i < 10; i++) {
      const sp = new THREE.Sprite(this.sparkleSpriteMat.clone());
      sp.material.opacity = 0.75;
      const a = (Math.PI * 2 * i) / 10;
      const d = 5.5 + (i % 3) * 1.8;
      sp.position.set(Math.cos(a) * d, 0.8 + (i % 4) * 1.4, Math.sin(a) * d - 2);
      sp.scale.setScalar(0.18 + (i % 2) * 0.1);
      this.scene.add(sp);
      this.sparkles.push({ sprite: sp, baseY: sp.position.y, phase: i * 0.9 });
    }
  }

  _createChibiMesh(userSeed, outfitColor, isClone, level = 1, styleShift = 0) {
    const group = new THREE.Group();
    const baseScale = isClone ? 0.58 : 0.94;
    const h = hashString(`${userSeed}_look_${styleShift}`);
    const hairColor = HAIR_PALETTE[h % HAIR_PALETTE.length];
    const eyeColor = EYE_PALETTE[(h >> 2) % EYE_PALETTE.length];
    const faceVariant = (h >> 4) % 5;
    const accessory = ACCESSORIES[(h >> 6) % ACCESSORIES.length];
    const hairStyle = (h >> 8) % 5; // 0: buns, 1: bob, 2: ponytail, 3: Minish cap, 4: twintails

    const bodyMat = new THREE.MeshStandardMaterial({
      map: this.tunicTex,
      color: outfitColor,
      roughness: 0.78,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      map: this.hairTex,
      color: hairColor,
      roughness: 0.68,
      metalness: 0.03,
    });
    const faceMat = this._getFaceMaterial(faceVariant, eyeColor);

    // Feathered soft ambient shadow blob
    const shadow = new THREE.Mesh(
      this.geoShadowBlob,
      new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, opacity: 0.72, depthWrite: false }),
    );
    shadow.position.y = 0.025;
    group.add(shadow);

    const rig = new THREE.Group();
    group.add(rig);

    // Nendoroid bell hoodie body
    const body = new THREE.Mesh(this.geoTunic, bodyMat);
    body.position.y = 0.14;
    body.castShadow = true;
    rig.add(body);

    // Cozy neck scarf
    const scarf = new THREE.Mesh(this.geoScarf, this.creamMat);
    scarf.position.y = 0.88;
    rig.add(scarf);

    // Oversized cute head (rotated -PI/2 so UV u=0.5 faces +Z forward!)
    const head = new THREE.Mesh(this.geoHead, faceMat);
    head.position.y = 1.38;
    head.rotation.y = -Math.PI / 2;
    head.castShadow = true;
    rig.add(head);

    // Sculpted anime hair cap & back (lifted slightly so eyes stay wide & cheerful!)
    const hairCap = new THREE.Mesh(this.geoHairCap, hairMat);
    hairCap.position.set(0, 1.48, -0.05);
    hairCap.rotation.x = -0.34;
    hairCap.castShadow = true;
    rig.add(hairCap);

    const hairBack = new THREE.Mesh(this.geoHairBack, hairMat);
    hairBack.position.set(0, 1.34, -0.15);
    hairBack.rotation.x = 0.35;
    rig.add(hairBack);

    // High cute front anime fringe bangs (leaving full sparkling eyes unobstructed!)
    [-0.25, 0, 0.25].forEach((bx, i) => {
      const bang = new THREE.Mesh(this.geoBang, hairMat);
      bang.position.set(bx, 1.82 + (i === 1 ? -0.02 : 0.02), 0.44);
      bang.rotation.x = -0.38;
      bang.rotation.z = bx * 0.28;
      bang.scale.set(i === 1 ? 0.95 : 0.85, i === 1 ? 0.68 : 0.78, 0.58);
      rig.add(bang);
    });

    // Cute side hair locks framing cheeks
    const lockL = new THREE.Mesh(this.geoSideLock, hairMat);
    lockL.position.set(-0.48, 1.28, 0.22);
    lockL.rotation.z = 0.14;
    const lockR = lockL.clone();
    lockR.position.x = 0.48;
    lockR.rotation.z = -0.14;
    rig.add(lockL, lockR);

    if (hairStyle === 0) {
      // Twin odango buns
      const bunL = new THREE.Mesh(this.geoTwinBun, hairMat);
      bunL.position.set(-0.46, 1.84, -0.22);
      const bunR = bunL.clone();
      bunR.position.x = 0.46;
      rig.add(bunL, bunR);
    } else if (hairStyle === 2) {
      // Back bouncy ponytail
      const tail = new THREE.Mesh(this.geoSideLock, hairMat);
      tail.position.set(0, 1.48, -0.58);
      tail.rotation.x = 0.65;
      tail.scale.set(1.35, 1.35, 1.25);
      rig.add(tail);
    } else if (hairStyle === 3) {
      // Cute Minish/Link adventurer cap!
      const capMat = new THREE.MeshStandardMaterial({ color: '#45b854', roughness: 0.72 });
      const cap = new THREE.Mesh(this.geoAdventurerCap, capMat);
      cap.position.set(0, 2.02, -0.26);
      cap.rotation.x = -0.68;
      const brim = new THREE.Mesh(this.geoScarf, this.creamMat);
      brim.scale.set(1.85, 0.9, 1.85);
      brim.position.set(0, 1.78, -0.02);
      const pom = new THREE.Mesh(this.geoBearEar, this.goldMat);
      pom.scale.setScalar(0.8);
      pom.position.set(0, 2.26, -0.62);
      rig.add(cap, brim, pom);
    } else if (hairStyle === 4) {
      // Adorable twintails
      const tL = new THREE.Mesh(this.geoSideLock, hairMat);
      tL.position.set(-0.56, 1.38, -0.18);
      tL.rotation.z = 0.36;
      tL.scale.set(1.2, 1.45, 1.2);
      const tR = tL.clone();
      tR.position.x = 0.56;
      tR.rotation.z = -0.36;
      rig.add(tL, tR);
    }

    // Plushie ears / accessories with pink inner detail
    if (accessory === 'cat') {
      const eL = new THREE.Mesh(this.geoCatEar, bodyMat);
      eL.position.set(-0.32, 1.98, 0.04);
      eL.rotation.z = 0.3;
      const inL = new THREE.Mesh(this.geoCatInner, this.pinkInnerMat);
      inL.position.set(0, -0.02, 0.06);
      eL.add(inL);
      const eR = eL.clone();
      eR.position.x = 0.32;
      eR.rotation.z = -0.3;
      rig.add(eL, eR);
    } else if (accessory === 'bunny') {
      const bL = new THREE.Mesh(this.geoBunnyEar, bodyMat);
      bL.position.set(-0.22, 2.12, -0.04);
      bL.rotation.z = 0.2;
      const inL = new THREE.Mesh(this.geoBunnyInner, this.pinkInnerMat);
      inL.position.set(0, 0, 0.055);
      bL.add(inL);
      const bR = bL.clone();
      bR.position.x = 0.22;
      bR.rotation.z = -0.2;
      rig.add(bL, bR);
    } else if (accessory === 'bear') {
      const rL = new THREE.Mesh(this.geoBearEar, bodyMat);
      rL.position.set(-0.38, 1.9, 0);
      const inL = new THREE.Mesh(this.geoBearInner, this.creamMat);
      inL.position.set(0, 0, 0.085);
      rL.add(inL);
      const rR = rL.clone();
      rR.position.x = 0.38;
      rig.add(rL, rR);
    } else if (accessory === 'sprout') {
      const stem = new THREE.Mesh(
        this.geoStem,
        new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.6 }),
      );
      stem.position.y = 2.04;
      const leafMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.55 });
      const leafL = new THREE.Mesh(this.geoLeaf, leafMat);
      leafL.position.set(-0.14, 2.15, 0);
      leafL.rotation.z = -0.35;
      const leafR = new THREE.Mesh(this.geoLeaf, leafMat);
      leafR.position.set(0.14, 2.15, 0);
      leafR.rotation.z = 0.35;
      rig.add(stem, leafL, leafR);
    } else if (accessory === 'halo') {
      const halo = new THREE.Mesh(this.geoHalo, this.goldMat);
      halo.position.set(0, 2.24, 0);
      rig.add(halo);
    } else if (accessory === 'ribbon') {
      const ribMat = new THREE.MeshStandardMaterial({ color: '#ff5d8f', roughness: 0.55 });
      const wL = new THREE.Mesh(this.geoRibbonWing, ribMat);
      wL.position.set(-0.18, 2.06, 0.08);
      wL.rotation.z = 0.25;
      const wR = wL.clone();
      wR.position.x = 0.18;
      wR.rotation.z = -0.25;
      const knot = new THREE.Mesh(this.geoBearInner, this.goldMat);
      knot.position.set(0, 2.06, 0.11);
      rig.add(wL, wR, knot);
    } else {
      const pin = new THREE.Mesh(this.geoHairStar, this.goldMat);
      pin.position.set(0.38, 1.82, 0.34);
      pin.rotation.z = -0.28;
      rig.add(pin);
    }

    // Little boots & hands
    const footL = new THREE.Mesh(this.geoFoot, this.bootMat);
    footL.position.set(-0.19, 0.12, 0.08);
    const footR = footL.clone();
    footR.position.x = 0.19;
    rig.add(footL, footR);

    const handMat = new THREE.MeshStandardMaterial({ color: '#ffe6da', roughness: 0.55 });
    const handL = new THREE.Mesh(this.geoHand, handMat);
    handL.position.set(-0.46, 0.62, 0.12);
    const handR = handL.clone();
    handR.position.x = 0.46;
    rig.add(handL, handR);

    // Tier 1: Glossy Magic Bubble Shield
    const bubble = new THREE.Mesh(this.geoBubble, this.bubbleMat);
    bubble.position.y = 1.05;
    bubble.visible = false;
    group.add(bubble);

    // Tier 2: 3 Orbiting Golden Anime Stars + soft glow
    const starOrbit = new THREE.Group();
    starOrbit.position.y = 0.92;
    starOrbit.visible = false;
    for (let i = 0; i < 3; i++) {
      const st = new THREE.Mesh(this.geoStar, this.goldMat);
      const a = (Math.PI * 2 * i) / 3;
      st.position.set(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02);
      const glow = new THREE.Sprite(this.sparkleSpriteMat);
      glow.scale.setScalar(0.85);
      st.add(glow);
      starOrbit.add(st);
    }
    group.add(starOrbit);

    // Tier 4: Jeweled 3D Golden Crown
    const crown = new THREE.Group();
    crown.position.y = 2.38;
    crown.visible = false;
    const cRing = new THREE.Mesh(this.geoCrownRing, this.goldMat);
    cRing.rotation.x = Math.PI / 2;
    crown.add(cRing);
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4;
      const sp = new THREE.Mesh(this.geoCrownSpike, this.goldMat);
      sp.position.set(Math.cos(a) * 0.28, 0.14, Math.sin(a) * 0.28);
      const gem = new THREE.Mesh(
        this.geoCrownGem,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ff5d8f' : '#38bdf8' }),
      );
      gem.position.set(Math.cos(a) * 0.32, 0.0, Math.sin(a) * 0.32);
      crown.add(sp, gem);
    }
    group.add(crown);

    // Persistent Progression: Lv 5+ Pixel Adventurer Cape
    const cape = new THREE.Mesh(
      this.geoCape,
      new THREE.MeshStandardMaterial({
        map: this.capeTex,
        side: THREE.DoubleSide,
        roughness: 0.72,
      }),
    );
    cape.position.set(0, 0.62, -0.4);
    cape.rotation.x = 0.28;
    cape.visible = !isClone && level >= 5;
    rig.add(cape);

    // Persistent Progression: Lv 15+ Legend Aura Sparkle
    const legendAura = new THREE.Sprite(this.sparkleSpriteMat);
    legendAura.position.set(0, 2.35, 0);
    legendAura.scale.setScalar(0.85);
    legendAura.visible = !isClone && level >= 15;
    group.add(legendAura);

    // Ground ring for Team color or Bounty ("SE BUSCA")
    const statusRingMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const statusRing = new THREE.Mesh(this.geoTeamRing, statusRingMat);
    statusRing.position.y = 0.04;
    statusRing.visible = false;
    group.add(statusRing);

    group.scale.setScalar(baseScale);

    return {
      group,
      rig,
      bodyMat,
      footL,
      footR,
      handL,
      handR,
      bubble,
      starOrbit,
      crown,
      cape,
      legendAura,
      statusRing,
      statusRingMat,
      shadow,
      baseScale,
    };
  }

  applySettings(next) {
    if (!next) return;
    if (typeof next.botsEnabled === 'boolean') this.settings.botsEnabled = next.botsEnabled;
    if (typeof next.minBots === 'number') this.settings.minBots = next.minBots;
    if (typeof next.roundDurationSec === 'number') {
      this.settings.roundDurationSec = next.roundDurationSec;
    }
  }

  start() {
    this.lastFrame = performance.now();
    const loop = (now) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.update(rawDt, now);
      this.renderer.render(this.scene, this.camera);
      this.renderHud();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  _clearFighterMeshes() {
    for (const f of this.fighters) {
      if (f.mesh) this.scene.remove(f.mesh.group);
    }
    for (const ff of this.fallingFighters) {
      if (ff.mesh) this.scene.remove(ff.mesh.group);
    }
    this.fallingFighters = [];
  }

  forceMode(mode, modifier = 'none') {
    this.pendingForce = { mode, modifier };
    this.startRound(this.round + 1);
  }

  triggerBonusRain() {
    this._banner('❤️ ¡META CUMPLIDA! LLUVIA DE BONUS', false);
    this.audio.playVictory();
    for (let i = 0; i < 5; i++) {
      this._spawnPickup(true);
    }
  }

  triggerChestForUser(user, progress) {
    if (!user) return;
    const f = this.ensureFighter(user);
    if (progress) this._applyProgressToFighter(f, progress);
    this._spawnChest(f);
  }

  pushContextBar() {
    if (typeof this.callbacks.onContextBar !== 'function') return;
    if (this.mode === 'boss' && this.boss && this.boss.alive) {
      this.callbacks.onContextBar({
        mode: 'boss',
        hp: Math.max(0, this.boss.hp),
        maxHp: this.boss.maxHp,
      });
    } else if (this.mode === 'teams' && this.phase === 'active') {
      const alive = this.aliveFighters().filter((f) => !f.isClone);
      const sakura = alive.filter((f) => f.team === 'sakura').length;
      const cielo = alive.filter((f) => f.team === 'cielo').length;
      this.callbacks.onContextBar({ mode: 'teams', sakura, cielo });
    } else if (this.voteOpen) {
      this.callbacks.onContextBar({ mode: 'vote', votes: { ...this.votes } });
    } else {
      this.callbacks.onContextBar({ mode: 'goal' });
    }
  }

  _pickVotedModifier() {
    const entries = [
      ['ice', this.votes['1']],
      ['low_gravity', this.votes['2']],
      ['bombs', this.votes['3']],
    ];
    entries.sort((a, b) => b[1] - a[1]);
    if (entries[0][1] > 0) return entries[0][0];
    const pool = ['ice', 'low_gravity', 'bombs'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  _clearBoss() {
    if (this.boss) {
      if (this.boss.group) this.scene.remove(this.boss.group);
      if (this.boss.slamRing) this.scene.remove(this.boss.slamRing);
      this.boss = null;
    }
  }

  _spawnBoss() {
    this._clearBoss();
    const group = new THREE.Group();
    const slimeMat = new THREE.MeshStandardMaterial({
      map: this.slimeTex,
      roughness: 0.25,
      metalness: 0.05,
    });
    const body = new THREE.Mesh(this.geoSlimeBody, slimeMat);
    body.position.y = 1.3;
    body.rotation.y = -Math.PI / 2;
    body.castShadow = true;
    group.add(body);

    // Giant golden crown sitting cleanly on top of King Slime
    const crown = new THREE.Group();
    crown.position.y = 2.92;
    crown.scale.setScalar(1.85);
    const cRing = new THREE.Mesh(this.geoCrownRing, this.goldMat);
    cRing.rotation.x = Math.PI / 2;
    crown.add(cRing);
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 2 * i) / 4;
      const sp = new THREE.Mesh(this.geoCrownSpike, this.goldMat);
      sp.position.set(Math.cos(a) * 0.28, 0.14, Math.sin(a) * 0.28);
      crown.add(sp);
    }
    group.add(crown);

    const slamGeo = new THREE.RingGeometry(0.4, 3.3, 36);
    slamGeo.rotateX(-Math.PI / 2);
    const slamRing = new THREE.Mesh(
      slamGeo,
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      }),
    );
    slamRing.position.set(0, 0.05, 0);
    slamRing.visible = false;
    this.scene.add(slamRing);
    this.scene.add(group);

    this.boss = {
      group,
      body,
      crown,
      slimeMat,
      slamRing,
      alive: true,
      x: 0,
      z: 0,
      radius: 1.75,
      hp: 2200,
      maxHp: 2200,
      slamTimer: 4.0,
      telegraph: 0,
      hitFlash: 0,
    };

    if (typeof this.callbacks.onTelemetry === 'function') {
      this.callbacks.onTelemetry({ type: 'boss_event', phase: 'spawn' });
    }
  }

  _damageBoss(dmg, source) {
    if (!this.boss || !this.boss.alive) return;
    this.boss.hp = Math.max(0, this.boss.hp - dmg);
    this.boss.hitFlash = 0.14;
    if (dmg >= 20) {
      this._addFloatingText(this.boss.x, 3.4, this.boss.z, `-${dmg}`, '#fde047', 26);
    }
    this.pushContextBar();
    if (this.boss.hp <= 0) {
      this.boss.alive = false;
      this._spawnBurst(this.boss.x, 1.8, this.boss.z, '#4ade80', 24, 6.2);
      this._spawnBurst(this.boss.x, 1.8, this.boss.z, '#fde047', 16, 6.8);
      this._shockwave(this.boss.x, this.boss.z, 5.5, '#fde047', 4.5, source);
      this.scene.remove(this.boss.group);
      this.scene.remove(this.boss.slamRing);
      this.boss = null;
      this.audio.playVictory();
      this.shakeMag = Math.max(this.shakeMag, 0.65);

      const survivors = this.aliveFighters().filter((f) => !f.isClone).map((f) => f.user);
      if (typeof this.callbacks.onTelemetry === 'function') {
        this.callbacks.onTelemetry({ type: 'boss_event', phase: 'defeated', survivors });
      }
      this._finishRound(this.aliveFighters()[0] || null, 'boss_win');
    }
  }

  _spawnChest(fighter) {
    const a = Math.random() * Math.PI * 2;
    const x = Math.max(-this.arenaRadius + 1.1, Math.min(this.arenaRadius - 1.1, fighter.x + Math.cos(a) * 1.1));
    const z = Math.max(-this.arenaRadius + 1.1, Math.min(this.arenaRadius - 1.1, fighter.z + Math.sin(a) * 1.1));
    const mesh = new THREE.Mesh(
      this.geoChestBox,
      new THREE.MeshStandardMaterial({ map: this.chestTex, roughness: 0.55 }),
    );
    mesh.position.set(x, 0.35, z);
    mesh.castShadow = true;
    const glow = new THREE.Sprite(this.sparkleSpriteMat);
    glow.position.y = 0.7;
    glow.scale.setScalar(1.0);
    mesh.add(glow);
    this.scene.add(mesh);
    this.chests.push({ mesh, fighter, x, z, timer: 1.35, wobble: 0 });
    this._addFloatingText(x, 1.5, z, '🎁 ¡COFRE!', '#d97706', 24);
    this.audio.playChestRoll();
  }

  _spawnBomb() {
    if (this.bombs.length >= 4 || this.arenaRadius < 2.2) return;
    const ang = Math.random() * Math.PI * 2;
    const d = Math.random() * this.arenaRadius * 0.7;
    const x = Math.cos(ang) * d;
    const z = Math.sin(ang) * d;
    const mat = new THREE.MeshStandardMaterial({ map: this.bombTex, roughness: 0.45 });
    const mesh = new THREE.Mesh(this.geoBombSphere, mat);
    mesh.position.set(x, 0.42, z);
    mesh.castShadow = true;
    const ringGeo = new THREE.RingGeometry(0.4, 2.5, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
    );
    ring.position.set(x, 0.05, z);
    this.scene.add(mesh, ring);
    this.bombs.push({ mesh, mat, ring, x, z, fuse: 1.9 });
  }

  _applyProgressToFighter(f, progress) {
    if (!progress) return;
    f.level = progress.level || 1;
    f.winStreak = progress.winStreak || 0;
    if (f.mesh) {
      f.mesh.cape.visible = !f.isClone && f.level >= 5;
      f.mesh.legendAura.visible = !f.isClone && f.level >= 15;
    }
    if (!f.isClone && !f.hasBounty && f.winStreak >= 2) {
      this._grantBounty(f);
    }
  }

  _grantBounty(f) {
    if (f.hasBounty || f.isClone) return;
    f.hasBounty = true;
    this._addFloatingText(f.x, 3.0, f.z, '👑 ¡SE BUSCA!', '#d97706', 28);
    if (typeof this.callbacks.onTelemetry === 'function') {
      this.callbacks.onTelemetry({ type: 'bounty_set', user: f.user, kills: f.kills });
    }
  }

  startRound(roundNum) {
    this.round = roundNum;
    this.phase = 'active';
    this.roundTimeLeft = this.settings.roundDurationSec;
    this.arenaRadius = MAX_RADIUS;
    this.targetRadius = MAX_RADIUS;
    this.lastShrinkBucket = 0;
    this.finalThreeAnnounced = false;
    this.phaseTimer = 0;
    this.slowMoTimer = 0;
    this.cinematic = null;
    this.streakKiller = null;
    this.streakCount = 0;
    this.floatingTexts = [];
    this.pickupSpawnTimer = 6.0;
    this.bombSpawnTimer = 3.2;

    // Smart Round Scheduler (with admin override support)
    if (this.pendingForce) {
      this.mode = this.pendingForce.mode;
      this.modifier = this.pendingForce.modifier || 'none';
      this.pendingForce = null;
    } else if (roundNum % 5 === 0) {
      this.mode = 'boss';
      this.modifier = 'none';
    } else if (roundNum % 3 === 0) {
      this.mode = 'teams';
      this.modifier = 'none';
    } else if (roundNum % 2 === 0) {
      this.mode = 'classic';
      this.modifier = this._pickVotedModifier();
    } else {
      this.mode = 'classic';
      this.modifier = 'none';
    }

    this.voteOpen = false;
    this.votes = { '1': 0, '2': 0, '3': 0 };

    // Dynamic ground & theme per mode/modifier
    this.topMat.map = this.modifier === 'ice' ? this.iceTex : this.grassTex;
    this.topMat.needsUpdate = true;

    if (this.mode === 'boss') {
      this.roundBaseTheme = 'starfall';
    } else if (this.modifier === 'ice') {
      this.roundBaseTheme = 'day';
    } else if (this.modifier === 'low_gravity') {
      this.roundBaseTheme = 'sakura_storm';
    } else {
      this.roundBaseTheme = roundNum % 2 === 1 ? 'day' : 'sunset';
    }
    this.setTheme(this.roundBaseTheme, 0);
    this.audio.setMusicMood(this.mode === 'boss' ? 'boss' : 'normal');

    this.meteors.forEach((m) => this.scene.remove(m.mesh, m.ring));
    this.meteors = [];
    this.beams.forEach((b) => this.scene.remove(b.mesh));
    this.beams = [];
    this.shockwaves.forEach((s) => this.scene.remove(s.mesh));
    this.shockwaves = [];
    this.pickups.forEach((p) => this.scene.remove(p.mesh));
    this.pickups = [];
    this.vortices.forEach((v) => this.scene.remove(v.mesh));
    this.vortices = [];
    this.bombs.forEach((b) => this.scene.remove(b.mesh, b.ring));
    this.bombs = [];
    this.chests.forEach((c) => this.scene.remove(c.mesh));
    this.chests = [];
    this._clearBoss();

    const prevHumans = this.fighters.filter((f) => !f.isBot && !f.isClone);
    const seen = new Set();
    const uniqueHumans = [];
    for (const h of prevHumans) {
      if (!seen.has(h.userId)) {
        seen.add(h.userId);
        uniqueHumans.push(h);
      }
    }

    this._clearFighterMeshes();
    this.fighters = [];

    uniqueHumans.slice(0, 12).forEach((h) => {
      const spawned = this._spawnFighter(h.user, false, false, null, h.level || 1, h.styleShift || 0);
      spawned.winStreak = h.winStreak || 0;
      if (spawned.winStreak >= 2) spawned.hasBounty = true;
    });

    this._fillBots();

    if (this.mode === 'teams') {
      this.fighters.forEach((f, idx) => {
        f.team = idx % 2 === 0 ? 'sakura' : 'cielo';
      });
      this._banner('🌸 EQUIPO SAKURA  VS  CIELO ☁️', false);
    } else if (this.mode === 'boss') {
      this._spawnBoss();
      this._banner('👑 ¡JEFE INVASOR: REY SLIME MINISH!', true);
    } else if (this.modifier !== 'none') {
      const label =
        this.modifier === 'ice'
          ? '❄️ ISLA DE HIELO'
          : this.modifier === 'low_gravity'
            ? '🌙 GRAVEDAD BAJA'
            : '💣 LLUVIA DE BOMBAS';
      this._banner(`RONDA #${this.round}: ${label}`, false);
      if (typeof this.callbacks.onTelemetry === 'function') {
        this.callbacks.onTelemetry({
          type: 'modifier_chosen',
          modifier: this.modifier,
          round: this.round,
        });
      }
    }

    if (typeof this.callbacks.onRoundOverlay === 'function') {
      this.callbacks.onRoundOverlay(null);
    }
    if (typeof this.callbacks.onTelemetry === 'function') {
      this.callbacks.onTelemetry({
        type: 'round_start',
        round: this.round,
        fighters: this.fighters.length,
        mode: this.mode,
        modifier: this.modifier,
      });
    }
    this.pushContextBar();
    this._pushHud(true);
  }

  _fillBots() {
    if (!this.settings.botsEnabled) return;
    const needed = Math.max(0, this.settings.minBots - this.aliveFighters().length);
    for (let i = 0; i < needed; i++) {
      const botName = BOT_NAMES[(this.round * 3 + this.fighters.length + i) % BOT_NAMES.length];
      const botId = `bot_${this.round}_${i}_${Math.random().toString(36).slice(2, 6)}`;
      this._spawnFighter(
        { userId: botId, username: botName, nickname: botName, avatarUrl: '' },
        true,
        false,
      );
    }
  }

  _getAvatarImage(url) {
    if (!url) return null;
    const existing = this.avatarCache.get(url);
    if (existing) return existing;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const entry = { img, loaded: false, failed: false };
    img.onload = () => { entry.loaded = true; };
    img.onerror = () => { entry.failed = true; };
    img.src = url;
    this.avatarCache.set(url, entry);
    return entry;
  }

  _spawnFighter(user, isBot, isClone, customPos, level = 1, styleShift = 0) {
    const baseRadius = isClone ? 0.44 : 0.62;
    const spawnDist = this.mode === 'boss'
      ? 2.8 + Math.random() * 2.2
      : this.arenaRadius * (0.25 + Math.random() * 0.45);
    const angle = Math.random() * Math.PI * 2;
    const x = customPos ? customPos.x : Math.cos(angle) * spawnDist;
    const z = customPos ? customPos.z : Math.sin(angle) * spawnDist;
    const color = hashPick(OUTFIT_PALETTE, user.userId || user.nickname || 'x');
    const vh = hashString(`${user.userId || user.nickname || 'x'}_voice`);
    const voiceProfile = {
      pitch: VOICE_PITCHES[vh % VOICE_PITCHES.length],
      formantScale: 0.88 + ((vh >> 3) % 7) * 0.05,
      inflection: (vh >> 6) % 3,
    };

    const mesh = this._createChibiMesh(user.userId || user.nickname || 'x', color, isClone, level, styleShift);
    mesh.group.position.set(x, 0, z);
    this.scene.add(mesh.group);

    let team = null;
    if (this.mode === 'teams') {
      const alive = this.aliveFighters().filter((f) => !f.isClone);
      const sak = alive.filter((f) => f.team === 'sakura').length;
      const cie = alive.filter((f) => f.team === 'cielo').length;
      team = sak <= cie ? 'sakura' : 'cielo';
    }

    const fighter = {
      id: isClone ? `${user.userId}_c_${Math.random().toString(36).slice(2, 6)}` : user.userId,
      userId: user.userId,
      user: { ...user },
      nickname: user.nickname || user.username || 'Chibi',
      color,
      isBot,
      isClone,
      alive: true,
      x,
      z,
      vx: (Math.random() - 0.5) * 1.8,
      vz: (Math.random() - 0.5) * 1.8,
      facing: Math.atan2(-x, -z),
      radius: baseRadius,
      baseRadius,
      sizeScale: 1.0,
      mass: isClone ? 0.65 : 1.0,
      shieldTimer: 0,
      sawTimer: 0,
      giantTimer: 0,
      hitFlash: 0,
      hopPhase: Math.random() * Math.PI * 2,
      squash: 1.0,
      jumpAnim: 0,
      airborneTimer: 0,
      cmdDashCd: 0,
      cmdJumpCd: 0,
      focusTargetName: null,
      focusTimer: 0,
      level,
      winStreak: 0,
      styleShift,
      team,
      hasBounty: false,
      kills: 0,
      lastHitBy: null,
      lastHitAt: 0,
      dashCooldown: 0.7 + Math.random() * 1.4,
      voiceProfile,
      mesh,
    };

    if (user.avatarUrl) this._getAvatarImage(user.avatarUrl);
    this.fighters.push(fighter);
    this._spawnBurst(x, 0.85, z, color, 6, 3.2);
    return fighter;
  }

  findMainFighter(userId) {
    return this.fighters.find((f) => !f.isClone && f.userId === userId) || null;
  }

  ensureFighter(user) {
    const f = this.findMainFighter(user.userId);
    if (f) {
      if (user.avatarUrl) {
        f.user.avatarUrl = user.avatarUrl;
        this._getAvatarImage(user.avatarUrl);
      }
      if (user.nickname) f.nickname = user.nickname;
      if (!f.alive && this.phase === 'active') {
        this._reviveFighter(f);
      }
      return f;
    }

    if (this.aliveFighters().length >= 22) {
      const bot = this.fighters.find((b) => b.alive && b.isBot);
      if (bot) {
        bot.alive = false;
        this.scene.remove(bot.mesh.group);
      }
    }
    return this._spawnFighter(user, false, false);
  }

  _reviveFighter(f) {
    const a = Math.random() * Math.PI * 2;
    const d = Math.min(this.arenaRadius * 0.4, 2.2);
    f.alive = true;
    f.x = Math.cos(a) * d;
    f.z = Math.sin(a) * d;
    f.vx = 0;
    f.vz = 0;
    f.shieldTimer = Math.max(f.shieldTimer, 6);
    f.mesh.group.visible = true;
    f.mesh.group.position.set(f.x, 0, f.z);
    f.mesh.group.rotation.set(0, f.facing, 0);
    if (!f.mesh.group.parent) this.scene.add(f.mesh.group);
    this._addFloatingText(f.x, 2.4, f.z, '✨ ¡REVIVE!', '#0284c7', 26);
    this._spawnBurst(f.x, 1.0, f.z, '#7dd3fc', 12, 4.5);
  }

  aliveFighters() {
    return this.fighters.filter((f) => f.alive);
  }

  _voiceFor(f) {
    if (!f || !f.voiceProfile) return null;
    const mod = f.giantTimer > 0 ? 0.76 : f.sizeScale < 0.85 ? 1.16 : 1.0;
    return {
      pitch: f.voiceProfile.pitch * mod,
      formantScale: f.voiceProfile.formantScale * (f.giantTimer > 0 ? 0.84 : 1.0),
      inflection: f.voiceProfile.inflection,
    };
  }

  handleAction(action) {
    if (!action || !action.user) return;
    if (action.command && action.command.kind === 'vote' && this.voteOpen) {
      const k = action.command.arg;
      if (k && this.votes[k] !== undefined) {
        this.votes[k] += 1;
        this.pushContextBar();
      }
      return;
    }

    if (this.phase !== 'active' && action.type === 'gift') {
      const g = this.ensureFighter(action.user);
      if (action.progress) this._applyProgressToFighter(g, action.progress);
      return;
    }
    const f = this.ensureFighter(action.user);
    if (action.progress) this._applyProgressToFighter(f, action.progress);

    if (action.type === 'join') {
      f.jumpAnim = 1.0;
      f.squash = 1.32;
      this._spawnBurst(f.x, 1.3, f.z, '#fde047', 12, 4.5);
      this._addFloatingText(f.x, 2.8, f.z, `👋 ¡Hola ${f.nickname}!`, '#7c3aed', 25);
      this.audio.playPowerup();
      return;
    }

    if (action.type === 'chat') {
      const cmd = action.command;
      if (cmd && cmd.kind === 'dash' && f.cmdDashCd <= 0) {
        f.cmdDashCd = 3.5;
        this._giveImpulseBoost(f, 8.2);
        f.squash = 1.38;
        this._spawnBurst(f.x, 0.8, f.z, '#fef08a', 8, 4.5);
        this._addFloatingText(f.x, 2.5, f.z, '💨 ¡DASH!', '#d97706', 25);
        this.audio.playDash();
        if (this.mode === 'boss' && this.boss && this.boss.alive) {
          this._damageBoss(22, f);
        }
      } else if (cmd && cmd.kind === 'jump' && f.cmdJumpCd <= 0) {
        f.cmdJumpCd = 3.5;
        f.jumpAnim = 1.0;
        f.airborneTimer = 0.85;
        this._addFloatingText(f.x, 2.8, f.z, '🦘 ¡SALTO!', '#0284c7', 25);
        this.audio.playJump();
      } else if (cmd && cmd.kind === 'focus') {
        f.focusTargetName = cmd.arg || null;
        f.focusTimer = 12;
        this._addFloatingText(f.x, 2.6, f.z, cmd.arg ? `🎯 ${cmd.arg}` : '🎯 ¡LÍDER!', '#e11d48', 24);
      } else if (cmd && cmd.kind === 'color' && cmd.arg && CHAT_COLOR_MAP[cmd.arg]) {
        f.color = CHAT_COLOR_MAP[cmd.arg];
        f.mesh.bodyMat.color.set(f.color);
        this._spawnBurst(f.x, 1.0, f.z, f.color, 8, 3.8);
        this._addFloatingText(f.x, 2.6, f.z, `🎨 ${cmd.arg.toUpperCase()}`, f.color, 23);
      } else if (cmd && cmd.kind === 'hat') {
        f.styleShift = (f.styleShift || 0) + 1;
        this.scene.remove(f.mesh.group);
        f.mesh = this._createChibiMesh(f.userId, f.color, false, f.level || 1, f.styleShift);
        f.mesh.group.position.set(f.x, 0, f.z);
        this.scene.add(f.mesh.group);
        this._spawnBurst(f.x, 1.5, f.z, '#f9a8d4', 10, 4.0);
        this._addFloatingText(f.x, 2.7, f.z, '🎩 ¡NUEVO LOOK!', '#9333ea', 24);
        this.audio.playPowerup();
      } else {
        this._giveImpulseBoost(f, 3.8);
        f.squash = 1.28;
        this._addFloatingText(f.x, 2.4, f.z, action.text ? action.text.slice(0, 18) : '¡HOLA!', '#341f4e', 22);
        this.audio.playBump(0.35, this._voiceFor(f));
      }
    } else if (action.type === 'like') {
      this._giveImpulseBoost(f, 4.4);
      f.sizeScale = Math.min(1.5, f.sizeScale + 0.04);
      f.squash = 1.25;
      this._spawnBurst(f.x, 0.9, f.z, '#ff5d8f', 6, 3.6);
      this._addFloatingText(f.x, 2.4, f.z, '💖 +TURBO', '#ff477e', 23);
      if (this.mode === 'boss' && this.boss && this.boss.alive) {
        this._damageBoss(20, f);
      }
    } else if (action.type === 'follow') {
      f.shieldTimer = Math.max(f.shieldTimer, 4.5);
      this._giveImpulseBoost(f, 4.6);
      this._addFloatingText(f.x, 2.5, f.z, '+FOLLOW 🫧', '#0284c7', 24);
      this.audio.playPowerup();
    } else if (action.type === 'gift') {
      this._applyGift(f, action);
      if (this.mode === 'boss' && this.boss && this.boss.alive) {
        const tier = action.tier || 1;
        const dmgMap = { 1: 65, 2: 140, 3: 260, 4: 480 };
        this._damageBoss(dmgMap[tier] || 65, f);
      }
      if ((action.tier || 1) === 2 || action.chest) {
        this._spawnChest(f);
      }
    }
  }

  _giveImpulseBoost(f, power) {
    const target = this._nearestEnemy(f);
    let dx = 0;
    let dz = -1;
    if (target) {
      dx = target.x - f.x;
      dz = target.z - f.z;
    } else {
      dx = -f.x;
      dz = -f.z;
    }
    const dist = Math.hypot(dx, dz) || 1;
    f.vx += (dx / dist) * power;
    f.vz += (dz / dist) * power;
  }

  _emitCutin(fighter, tier, kicker, title, duration) {
    if (typeof this.callbacks.onCutin === 'function') {
      this.callbacks.onCutin({
        tier,
        kicker,
        title,
        user: fighter.nickname,
        initials: initials(fighter.nickname),
        avatarUrl: fighter.user.avatarUrl || '',
        color: fighter.color,
        duration,
      });
    }
  }

  _spawnPickup(ignoreCap = false) {
    if (!ignoreCap && this.pickups.length >= 2) return;
    if (this.arenaRadius < 2.6) return;
    const ang = Math.random() * Math.PI * 2;
    const d = Math.random() * this.arenaRadius * 0.62;
    const x = Math.cos(ang) * d;
    const z = Math.sin(ang) * d;
    const isStar = Math.random() < 0.5;
    const mesh = new THREE.Mesh(
      isStar ? this.geoStar : this.geoCrystal,
      isStar
        ? this.goldMat
        : new THREE.MeshStandardMaterial({
            map: this.crystalTex,
            emissive: '#22d3ee',
            emissiveIntensity: 0.6,
            roughness: 0.2,
          }),
    );
    mesh.position.set(x, 0.85, z);
    const glow = new THREE.Sprite(this.sparkleSpriteMat);
    glow.scale.setScalar(0.95);
    mesh.add(glow);
    this.scene.add(mesh);
    this.pickups.push({ mesh, x, z, isStar, phase: Math.random() * Math.PI * 2 });
  }

  _spawnVortex(x, z, owner) {
    const geo = new THREE.RingGeometry(0.4, 2.2, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: '#c084fc',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.06, z);
    this.scene.add(mesh);
    this.vortices.push({ mesh, x, z, owner, life: 1.0, maxLife: 1.0 });
  }

  _applyGift(f, action) {
    const tier = action.tier || 1;
    if (!f.alive) this._reviveFighter(f);

    if (tier === 1) {
      f.sizeScale = Math.min(1.65, Math.max(f.sizeScale * 1.16, 1.22));
      f.mass = Math.min(2.6, f.mass + 0.3);
      f.shieldTimer = Math.max(f.shieldTimer, 8);
      f.squash = 1.34;
      this._shockwave(f.x, f.z, 2.7, '#7dd3fc', 4.8, f);
      this._spawnBurst(f.x, 1.2, f.z, '#ff8fab', 10, 4.2);
      this._addFloatingText(f.x, 2.6, f.z, '🫧 BURBUJA +25%', '#0284c7', 25);
      this.audio.playPowerup();
    } else if (tier === 2) {
      // Embiste Cometa + Sunset dynamic sky + quick zoom cut-in
      this.setTheme('sunset', 10);
      f.sawTimer = Math.max(f.sawTimer, 15);
      f.shieldTimer = Math.max(f.shieldTimer, 4.5);
      f.squash = 1.4;
      const target = this._nearestEnemy(f);
      if (target) {
        const dx = target.x - f.x;
        const dz = target.z - f.z;
        const dist = Math.hypot(dx, dz) || 1;
        f.vx = (dx / dist) * 11.5;
        f.vz = (dz / dist) * 11.5;
      }
      this._shockwave(f.x, f.z, 3.8, '#fbbf24', 7.8, f);
      this._spawnBurst(f.x, 1.1, f.z, '#fde047', 14, 5.2);
      this._emitCutin(f, 2, 'MOVIMIENTO ESPECIAL', '⭐ ¡EMBISTE COMETA!', 1.45);
      this.triggerCinematic({ fighter: f, duration: 1.3, distance: 18.5, height: 9.2, yawStart: -0.25, yawEnd: 0.25 });
      this._banner(`⭐ ${f.nickname}: EMBISTE COMETA`, false);
      this._addFloatingText(f.x, 2.8, f.z, '☄️ ¡COMETA!', '#d97706', 30);
      this.audio.playSaw();
      this.shakeMag = Math.max(this.shakeMag, 0.36);
    } else if (tier === 3) {
      // Vórtice Estelar + 5 Clones + Sakura Storm dynamic sky + orbit cinematic
      this.setTheme('sakura_storm', 14);
      const leader = this._findLeader(f);
      for (let i = 0; i < 5; i++) {
        const ang = (Math.PI * 2 * i) / 5;
        this._spawnFighter(f.user, false, true, {
          x: f.x + Math.cos(ang) * (f.radius + 0.65),
          z: f.z + Math.sin(ang) * (f.radius + 0.65),
        });
      }
      if (leader) {
        this._spawnVortex(leader.x, leader.z, f);
        this._spawnStarBeam(leader.x, leader.z);
        this._shockwave(leader.x, leader.z, 4.1, '#c084fc', 11.2, f);
        leader.vx += (Math.random() - 0.5) * 9.5;
        leader.vz += (Math.random() - 0.5) * 9.5;
        leader.hitFlash = 0.42;
        leader.squash = 0.68;
        this._addFloatingText(leader.x, 3.0, leader.z, '🌀 ¡VÓRTICE ESTELAR!', '#7c3aed', 32);
      }
      this._emitCutin(f, 3, 'TÉCNICA SECRETA', '🌀 VÓRTICE + 5 CLONES', 1.85);
      this.triggerCinematic({ fighter: f, duration: 2.0, distance: 17.0, height: 8.4, yawStart: -0.5, yawEnd: 0.5 });
      this._banner(`🌸 ${f.nickname}: TORMENTA SAKURA + CLONES`, false);
      this.audio.playLightning();
      this.shakeMag = Math.max(this.shakeMag, 0.52);
    } else if (tier === 4) {
      // DEFINITIVA: Supernova Lluvia Estelar + Starfall Aurora sky + dolly-orbit cinematic
      this.setTheme('starfall', 20);
      this.slowMoTimer = 1.5;
      f.giantTimer = Math.max(f.giantTimer, 20);
      f.shieldTimer = Math.max(f.shieldTimer, 20);
      f.sawTimer = Math.max(f.sawTimer, 20);
      f.sizeScale = 1.88;
      f.mass = 4.0;
      f.jumpAnim = 1.0; // Supernova leap slam!

      this._shockwave(f.x, f.z, 5.2, '#fde047', 12.5, f);
      this._shockwave(f.x, f.z, 4.4, '#ec4899', 8.5, f);
      this._spawnBurst(f.x, 1.5, f.z, '#fef08a', 20, 6.2);

      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * this.arenaRadius * 0.68;
        const tx = Math.cos(ang) * dist;
        const tz = Math.sin(ang) * dist;

        const mesh = new THREE.Mesh(this.geoStar, this.goldMat);
        mesh.scale.setScalar(2.2);
        mesh.position.set(tx + 3.2, 16, tz - 1.6);
        this.scene.add(mesh);

        const ringGeo = new THREE.RingGeometry(0.4, 0.7, 28);
        ringGeo.rotateX(-Math.PI / 2);
        const ring = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({ color: '#f472b6', transparent: true, opacity: 0.75, side: THREE.DoubleSide }),
        );
        ring.position.set(tx, 0.05, tz);
        this.scene.add(ring);

        this.meteors.push({ tx, tz, delay: i * 0.28, progress: 0, owner: f, mesh, ring });
      }
      this._emitCutin(f, 4, '✨ DEFINITIVA ✨', '🌟 SUPERNOVA ESTELAR', 2.35);
      this.triggerCinematic({ fighter: f, duration: 2.8, distance: 15.8, height: 7.4, yawStart: -0.75, yawEnd: 0.75 });
      this._banner(`🌟 LLUVIA ESTELAR DE ${f.nickname} 🌟`, true);
      this._addFloatingText(f.x, 3.8, f.z, '👑 COLOSO DORADO', '#d97706', 32);
      this.audio.playMeteor();
      this.shakeMag = Math.max(this.shakeMag, 0.72);
    }
  }

  _banner(text, apocalypse) {
    if (typeof this.callbacks.onBanner === 'function') {
      this.callbacks.onBanner(text, apocalypse);
    }
  }

  _spawnStarBeam(x, z) {
    const geo = new THREE.CylinderGeometry(0.65, 0.3, 20, 16, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 10, z);
    this.scene.add(mesh);
    this.beams.push({ mesh, life: 0.55, maxLife: 0.55 });
  }

  _shockwave(x, z, maxRadius, color, force, sourceFighter) {
    const geo = new THREE.RingGeometry(0.75, 1.0, 36);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.08, z);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, maxRadius, life: 0.5, maxLife: 0.5 });

    for (const other of this.fighters) {
      if (!other.alive || other === sourceFighter) continue;
      if (sourceFighter && other.userId === sourceFighter.userId) continue;
      const dx = other.x - x;
      const dz = other.z - z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist < maxRadius) {
        const falloff = 1 - dist / maxRadius;
        const shieldMod = other.giantTimer > 0 ? 0.08 : other.shieldTimer > 0 ? 0.38 : 1;
        other.vx += (dx / dist) * force * falloff * shieldMod;
        other.vz += (dz / dist) * force * falloff * shieldMod;
        other.hitFlash = 0.2;
        other.squash = 0.78;
        other.lastHitBy = sourceFighter;
        other.lastHitAt = this.time;
      }
    }
  }

  _spawnBurst(x, y, z, color, count, speed) {
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.geoParticle, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const up = 1.4 + Math.random() * 3.4;
      const sp = speed * (0.4 + Math.random() * 0.7);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: up,
        vz: Math.sin(a) * sp,
        life: 0.42 + Math.random() * 0.35,
        maxLife: 0.77,
      });
    }
  }

  _addFloatingText(x, y, z, text, color, size) {
    this.floatingTexts.push({
      x,
      y,
      z,
      text,
      color: color || '#341f4e',
      size: size || 22,
      life: 1.2,
      maxLife: 1.2,
    });
  }

  _nearestEnemy(f) {
    let best = null;
    let bestDist = Infinity;
    for (const o of this.fighters) {
      if (!o.alive || o === f || o.userId === f.userId) continue;
      const d = Math.hypot(o.x - f.x, o.z - f.z);
      if (d < bestDist) {
        bestDist = d;
        best = o;
      }
    }
    return best;
  }

  _findLeader(exclude) {
    const candidates = this.fighters.filter(
      (f) => f.alive && f !== exclude && f.userId !== exclude?.userId,
    );
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => b.kills - a.kills || b.sizeScale - a.sizeScale);
    return candidates[0];
  }

  update(rawDt, now) {
    this.time += rawDt;
    const slowScale = this.slowMoTimer > 0 ? 0.38 : 1;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
    }
    const dt = rawDt * slowScale;

    // Timed weather theme return to round base theme
    if (this.themeOverrideTimer > 0) {
      this.themeOverrideTimer -= rawDt;
      if (this.themeOverrideTimer <= 0) {
        this.setTheme(this.roundBaseTheme, 0);
      }
    }

    this.shakeMag = Math.max(0, this.shakeMag - rawDt * 2.0);
    if (this.streakTime > 0) {
      this.streakTime -= rawDt;
      if (this.streakTime <= 0) {
        this.streakCount = 0;
        this.streakKiller = null;
      }
    }

    // Animated waterfall scroll + mist puffs
    this.waterfallTex.offset.y += rawDt * 1.15;
    for (const mp of this.mistPuffs) {
      const t = (this.time * 0.9 + mp.phase) % 1;
      mp.sprite.position.y = mp.baseY + t * 1.1;
      mp.sprite.material.opacity = (1 - t) * 0.62;
      mp.sprite.scale.setScalar(0.2 + t * 0.34);
    }

    // Cottage chimney pixel smoke puffs
    for (const sp of this.smokePuffs) {
      const t = (this.time * 0.55 + sp.phase) % 1;
      sp.sprite.position.set(sp.baseX + Math.sin(t * 5) * 0.08, sp.baseY + t * 0.95, -0.2);
      sp.sprite.material.opacity = (1 - t) * 0.72;
      sp.sprite.scale.setScalar(0.16 + t * 0.24);
    }

    // Floating Minish cyan crystal bob & spin
    if (this.floatingCrystal) {
      this.floatingCrystal.mesh.position.y =
        this.floatingCrystal.baseY + Math.sin(this.time * 2.4) * 0.14;
      this.floatingCrystal.mesh.rotation.y += rawDt * 1.8;
    }

    // Smooth 3D Cinematic Camera Director
    const shX = this.shakeMag > 0.01 ? (Math.random() - 0.5) * this.shakeMag : 0;
    const shY = this.shakeMag > 0.01 ? (Math.random() - 0.5) * this.shakeMag : 0;
    let desiredPosX = this.baseCamPos.x + Math.sin(this.time * 0.24) * 0.9;
    let desiredPosY = this.baseCamPos.y + Math.sin(this.time * 0.38) * 0.25;
    let desiredPosZ = this.baseCamPos.z;
    let desiredTgtX = this.baseCamTarget.x;
    let desiredTgtY = this.baseCamTarget.y;
    let desiredTgtZ = this.baseCamTarget.z;

    if (this.cinematic) {
      this.cinematic.timer -= rawDt;
      const p = 1 - Math.max(0, this.cinematic.timer / this.cinematic.duration);
      const tf = this.cinematic.targetFighter;
      const fx = tf && tf.alive ? tf.x : this.cinematic.focusPos.x;
      const fz = tf && tf.alive ? tf.z : this.cinematic.focusPos.z;
      const yaw = this.cinematic.yawStart + (this.cinematic.yawEnd - this.cinematic.yawStart) * p;
      desiredPosX = fx + Math.sin(yaw) * this.cinematic.distance;
      desiredPosY = this.cinematic.height;
      desiredPosZ = fz + Math.cos(yaw) * this.cinematic.distance;
      desiredTgtX = fx;
      desiredTgtY = 0.85;
      desiredTgtZ = fz;
      if (this.cinematic.timer <= 0) {
        this.cinematic = null;
      }
    }

    const camLerp = Math.min(1, rawDt * 4.8);
    this.camPosCur.x += (desiredPosX - this.camPosCur.x) * camLerp;
    this.camPosCur.y += (desiredPosY - this.camPosCur.y) * camLerp;
    this.camPosCur.z += (desiredPosZ - this.camPosCur.z) * camLerp;
    this.camTargetCur.x += (desiredTgtX - this.camTargetCur.x) * camLerp;
    this.camTargetCur.y += (desiredTgtY - this.camTargetCur.y) * camLerp;
    this.camTargetCur.z += (desiredTgtZ - this.camTargetCur.z) * camLerp;

    this.camera.position.set(this.camPosCur.x + shX, this.camPosCur.y + shY, this.camPosCur.z);
    this.camera.lookAt(this.camTargetCur);

    // Floating mini-islets bobbing
    for (const item of this.miniIslets) {
      item.mesh.position.y = item.baseY + Math.sin(this.time * 0.85 + item.phase) * 0.24;
    }

    // Clouds drifting
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * rawDt;
      c.mesh.position.y = c.baseY + Math.sin(this.time * 0.55 + c.bobPhase) * 0.18;
      if (c.mesh.position.x > 20) c.mesh.position.x = -20;
    }

    // Dynamic petal storm speed based on active weather theme
    const petalMult = THEME_LIGHTING[this.currentTheme]?.petalSpeed ?? 1.0;
    for (const p of this.petals) {
      p.mesh.position.x += p.vx * petalMult * rawDt;
      p.mesh.position.y += p.vy * Math.max(1, petalMult * 0.65) * rawDt;
      p.mesh.position.z += (p.vz + Math.sin(this.time * 2 + p.rotSpeed) * 0.25) * rawDt;
      p.mesh.rotation.x += p.rotSpeed * petalMult * rawDt;
      p.mesh.rotation.y += p.rotSpeed * 0.8 * rawDt;
      if (p.mesh.position.y < -4 || p.mesh.position.x < -12) {
        p.mesh.position.set(10 + Math.random() * 4, 8 + Math.random() * 4, (Math.random() - 0.5) * 14);
      }
    }

    // Twinkling delicate golden sparkles
    for (const sp of this.sparkles) {
      sp.sprite.position.y = sp.baseY + Math.sin(this.time * 1.1 + sp.phase) * 0.22;
      const pulse = 0.14 + Math.abs(Math.sin(this.time * 2.1 + sp.phase)) * 0.16;
      sp.sprite.scale.setScalar(pulse);
    }

    // Update arena pickups (star / crystal bonus)
    if (this.phase === 'active') {
      this.pickupSpawnTimer -= rawDt;
      if (this.pickupSpawnTimer <= 0) {
        this.pickupSpawnTimer = 11.5;
        this._spawnPickup();
      }
      const aliveList = this.aliveFighters();
      this.pickups = this.pickups.filter((pk) => {
        pk.mesh.position.y = 0.8 + Math.sin(this.time * 3 + pk.phase) * 0.16;
        pk.mesh.rotation.y += rawDt * 2.4;
        for (const f of aliveList) {
          if (Math.hypot(f.x - pk.x, f.z - pk.z) < f.radius + 0.55) {
            this.scene.remove(pk.mesh);
            f.sizeScale = Math.min(1.65, f.sizeScale + 0.1);
            f.mass = Math.min(3.0, f.mass + 0.22);
            this._giveImpulseBoost(f, 3.8);
            this._spawnBurst(pk.x, 0.9, pk.z, pk.isStar ? '#fde047' : '#67e8f9', 10, 4.2);
            this._addFloatingText(f.x, 2.4, f.z, pk.isStar ? '⭐ ¡BONUS!' : '💎 ¡TURBO!', '#d97706', 24);
            this.audio.playPowerup();
            return false;
          }
        }
        return Math.hypot(pk.x, pk.z) < this.arenaRadius - 0.3;
      });

      // Auto-Showcase when 0 humans are present so scrollers always see lively action!
      const aliveHumans = aliveList.filter((f) => !f.isBot && !f.isClone);
      if (aliveHumans.length === 0 && aliveList.length > 0) {
        this.showcaseTimer -= rawDt;
        if (this.showcaseTimer <= 0) {
          this.showcaseTimer = 18.0;
          const star = aliveList[Math.floor(Math.random() * aliveList.length)];
          if (Math.random() < 0.5) {
            this._spawnChest(star);
          } else {
            star.sawTimer = Math.max(star.sawTimer, 10);
            this._giveImpulseBoost(star, 8.5);
            this._spawnBurst(star.x, 1.1, star.z, '#fde047', 12, 4.8);
            this._addFloatingText(star.x, 2.6, star.z, '⭐ ¡SHOW!', '#d97706', 24);
            this.audio.playSaw();
          }
        }
      }

      // Active gravity vortices (Tier 3)
      this.vortices = this.vortices.filter((v) => {
        v.life -= rawDt;
        v.mesh.rotation.z += rawDt * 6;
        const s = 0.5 + (v.life / v.maxLife) * 1.4;
        v.mesh.scale.set(s, 1, s);
        for (const f of aliveList) {
          if (f.userId === v.owner?.userId) continue;
          const dx = v.x - f.x;
          const dz = v.z - f.z;
          const dist = Math.hypot(dx, dz) || 1;
          if (dist < 4.2) {
            f.vx += (dx / dist) * 6.5 * dt;
            f.vz += (dz / dist) * 6.5 * dt;
          }
        }
        if (v.life <= 0) {
          this.scene.remove(v.mesh);
          return false;
        }
        return true;
      });
    }

    if (this.phase === 'active') {
      this.roundTimeLeft = Math.max(0, this.roundTimeLeft - rawDt);
      const elapsed = this.settings.roundDurationSec - this.roundTimeLeft;
      const shrinkBucket = Math.floor(elapsed / 10);
      if (shrinkBucket !== this.lastShrinkBucket) {
        this.lastShrinkBucket = shrinkBucket;
        const totalBuckets = Math.max(1, Math.ceil(this.settings.roundDurationSec / 10));
        const progress = Math.min(1, shrinkBucket / totalBuckets);
        this.targetRadius = MAX_RADIUS - (MAX_RADIUS - MIN_RADIUS) * progress;
      }
      this.arenaRadius += (this.targetRadius - this.arenaRadius) * Math.min(1, dt * 1.35);
      this.islandGroup.scale.set(this.arenaRadius, 1, this.arenaRadius);

      const urgent = this.roundTimeLeft < 16;
      this.rimMat.emissiveIntensity = urgent ? 0.5 + Math.sin(this.time * 10) * 0.3 : 0.22;
      this.rimMat.color.set(urgent ? '#ff477e' : '#ff9ebb');

      if (this.targetRadius < this.arenaRadius - 0.12) {
        this.warnRing.visible = true;
        this.warnRing.scale.set(this.targetRadius, 1, this.targetRadius);
      } else {
        this.warnRing.visible = false;
      }

      this._updateMeteors(dt);
      this._updateBoss(dt, rawDt);
      this._updateBombs(dt, rawDt);
      this._updateChests(rawDt);
      this._updateFighters(dt);
      this._checkRoundEnd();

      // Adaptive 8-bit chiptune mood
      if (this.mode === 'boss') {
        this.audio.setMusicMood('boss');
      } else if (this.roundTimeLeft <= 15 || this.aliveFighters().length <= 3) {
        this.audio.setMusicMood('urgent');
      } else {
        this.audio.setMusicMood('normal');
      }
    } else if (this.phase === 'celebration') {
      this.phaseTimer -= rawDt;
      this.warnRing.visible = false;
      const nextRound = this.round + 1;
      if (!this.voteOpen && !this.pendingForce && nextRound % 2 === 0 && nextRound % 3 !== 0 && nextRound % 5 !== 0) {
        this.voteOpen = true;
        this.votes = { '1': 0, '2': 0, '3': 0 };
        this.pushContextBar();
      }
      if (Math.random() < 0.18) {
        this._spawnBurst(
          (Math.random() - 0.5) * 6.5,
          2.0 + Math.random() * 2.0,
          (Math.random() - 0.5) * 6.5,
          OUTFIT_PALETTE[Math.floor(Math.random() * OUTFIT_PALETTE.length)],
          7,
          4.8,
        );
      }
      for (const f of this.aliveFighters()) {
        f.mesh.group.position.y = Math.abs(Math.sin(this.time * 7)) * 0.9;
        f.mesh.group.rotation.y += rawDt * 2.4;
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'countdown';
        this.phaseTimer = 3;
        this.lastCountdownSec = 4;
      }
    } else if (this.phase === 'countdown') {
      this.phaseTimer -= rawDt;
      const sec = Math.ceil(this.phaseTimer);
      if (sec > 0 && sec !== this.lastCountdownSec) {
        this.lastCountdownSec = sec;
        this.audio.playBeep(sec === 1);
        if (typeof this.callbacks.onRoundOverlay === 'function') {
          this.callbacks.onRoundOverlay({
            kicker: '✨ PREPARANDO LA ISLA ✨',
            title: `¡RONDA #${this.round + 1}!`,
            sub: `Comienza en ${sec}...`,
            initials: String(sec),
            avatarUrl: '',
            color: '#7dd3fc',
          });
        }
      }
      if (this.phaseTimer <= 0) {
        this.startRound(this.round + 1);
      }
    }

    // Tumbling fallen chibis
    this.fallingFighters = this.fallingFighters.filter((ff) => {
      ff.vy -= 16 * rawDt;
      ff.mesh.group.position.x += ff.vx * rawDt;
      ff.mesh.group.position.y += ff.vy * rawDt;
      ff.mesh.group.position.z += ff.vz * rawDt;
      ff.mesh.group.rotation.x += 5.5 * rawDt;
      ff.mesh.group.rotation.z += 4.2 * rawDt;
      ff.life -= rawDt;
      if (ff.life <= 0) {
        this.scene.remove(ff.mesh.group);
        return false;
      }
      return true;
    });

    // Particles
    this.particles = this.particles.filter((p) => {
      p.vy -= 9.5 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.life -= rawDt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        return false;
      }
      return true;
    });

    // Shockwaves
    this.shockwaves = this.shockwaves.filter((s) => {
      s.life -= rawDt;
      const t = 1 - s.life / s.maxLife;
      const rad = 0.3 + (s.maxRadius - 0.3) * t;
      s.mesh.scale.set(rad, 1, rad);
      s.mesh.material.opacity = Math.max(0, (1 - t) * 0.85);
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        return false;
      }
      return true;
    });

    // Star beams
    this.beams = this.beams.filter((b) => {
      b.life -= rawDt;
      const t = Math.max(0, b.life / b.maxLife);
      b.mesh.scale.set(0.6 + (1 - t) * 1.4, 1, 0.6 + (1 - t) * 1.4);
      b.mesh.material.opacity = t * 0.88;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        return false;
      }
      return true;
    });

    this.floatingTexts = this.floatingTexts.filter((ft) => {
      ft.y += rawDt * 1.2;
      ft.life -= rawDt;
      return ft.life > 0;
    });

    if (now - this.lastHudPush > 150) {
      this._pushHud(false);
      this.lastHudPush = now;
    }
    if (now - this.lastStatusPush > 1200) {
      this.lastStatusPush = now;
      if (typeof this.callbacks.onTelemetry === 'function') {
        this.callbacks.onTelemetry({
          type: 'arena_status',
          snapshot: {
            round: this.round,
            phase: this.phase,
            aliveCount: this.aliveFighters().length,
            totalFighters: this.fighters.filter((f) => !f.isClone).length,
            timeLeftSec: Math.ceil(this.roundTimeLeft),
            arenaRadiusPct: Math.round((this.arenaRadius / MAX_RADIUS) * 100),
          },
        });
      }
    }
  }

  _updateMeteors(dt) {
    const remaining = [];
    for (const m of this.meteors) {
      if (m.delay > 0) {
        m.delay -= dt;
        remaining.push(m);
        continue;
      }
      m.progress += dt * 1.9;
      m.mesh.rotation.z += dt * 6;
      m.mesh.rotation.y += dt * 4;
      m.mesh.position.set(
        m.tx + (1 - m.progress) * 3.5,
        (1 - m.progress) * 14 + 0.4,
        m.tz - (1 - m.progress) * 1.6,
      );
      const rScale = 0.6 + m.progress * 2.0;
      m.ring.scale.set(rScale, 1, rScale);

      if (m.progress >= 1) {
        this.scene.remove(m.mesh);
        this.scene.remove(m.ring);
        this._shockwave(m.tx, m.tz, 3.3, '#f472b6', 9.5, m.owner);
        this._spawnBurst(m.tx, 0.7, m.tz, '#fde047', 10, 5.2);
        this._spawnBurst(m.tx, 0.7, m.tz, '#f9a8d4', 8, 4.4);
        this.audio.playMeteor();
        this.shakeMag = Math.max(this.shakeMag, 0.48);
      } else {
        remaining.push(m);
      }
    }
    this.meteors = remaining;
  }

  _updateBoss(dt, rawDt) {
    const b = this.boss;
    if (!b || !b.alive) return;
    b.slamTimer -= rawDt;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - rawDt);

    // Cute menacing bounce (crown follows dome height cleanly!)
    const bounce = Math.abs(Math.sin(this.time * 2.8)) * 0.45;
    b.body.position.y = 1.3 + bounce + (b.telegraph > 0 ? Math.sin((1 - b.telegraph) * Math.PI) * 2.8 : 0);
    b.body.scale.set(
      1.12 + (bounce < 0.08 ? 0.14 : -0.05),
      0.86 + (bounce > 0.25 ? 0.14 : -0.08),
      1.12 + (bounce < 0.08 ? 0.14 : -0.05),
    );
    if (b.crown) {
      b.crown.position.y = b.body.position.y + 1.48 * b.body.scale.y;
      b.crown.rotation.y += rawDt * 1.4;
    }
    b.slimeMat.emissive.set(b.hitFlash > 0 ? '#ffffff' : b.telegraph > 0 ? '#ef4444' : '#000000');
    b.slimeMat.emissiveIntensity = b.hitFlash > 0 ? 0.22 : b.telegraph > 0 ? 0.28 : 0;

    if (b.slamTimer <= 0 && b.telegraph <= 0) {
      b.telegraph = 1.1;
      b.slamRing.visible = true;
    }
    if (b.telegraph > 0) {
      b.telegraph -= rawDt;
      const t = 1 - Math.max(0, b.telegraph / 1.1);
      b.slamRing.scale.setScalar(0.5 + t * 0.9);
      b.slamRing.material.opacity = 0.28 + t * 0.48;
      if (b.telegraph <= 0) {
        b.slamRing.visible = false;
        b.slamTimer = 4.6;
        this._shockwave(b.x, b.z, 4.4, '#4ade80', 8.2, null);
        this._spawnBurst(b.x, 0.7, b.z, '#86efac', 14, 5.2);
        this.audio.playBossSlam();
        this.shakeMag = Math.max(this.shakeMag, 0.52);
      }
    }

    // Cooperative collisions: fighters bounce off Boss and deal damage
    for (const f of this.aliveFighters()) {
      const dx = f.x - b.x;
      const dz = f.z - b.z;
      const dist = Math.hypot(dx, dz) || 1;
      const minDist = f.radius + b.radius;
      if (dist < minDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        f.x = b.x + nx * minDist;
        f.z = b.z + nz * minDist;
        f.vx += nx * 5.2;
        f.vz += nz * 5.2;
        f.hitFlash = 0.12;
        this._damageBoss(f.sawTimer > 0 ? 20 : f.giantTimer > 0 ? 35 : 10, f);
        this.audio.playBump(0.55, this._voiceFor(f));
      }
    }
  }

  _updateBombs(dt, rawDt) {
    if (this.modifier === 'bombs') {
      this.bombSpawnTimer -= rawDt;
      if (this.bombSpawnTimer <= 0) {
        this.bombSpawnTimer = 3.4;
        this._spawnBomb();
      }
    }
    this.bombs = this.bombs.filter((bm) => {
      bm.fuse -= rawDt;
      const pulse = 1 + Math.sin(this.time * (10 + (2 - bm.fuse) * 8)) * 0.12;
      bm.mesh.scale.setScalar(pulse);
      bm.mat.emissive.set(bm.fuse < 0.65 ? '#ef4444' : '#000000');
      bm.mat.emissiveIntensity = bm.fuse < 0.65 ? 0.6 : 0;
      bm.ring.material.opacity = 0.25 + (1 - Math.max(0, bm.fuse / 1.9)) * 0.45;
      if (bm.fuse <= 0) {
        this.scene.remove(bm.mesh, bm.ring);
        this._shockwave(bm.x, bm.z, 3.1, '#fb923c', 8.8, null);
        this._spawnBurst(bm.x, 0.7, bm.z, '#fde047', 12, 4.8);
        this._spawnBurst(bm.x, 0.7, bm.z, '#ef4444', 10, 4.2);
        this.audio.playBombBoom();
        this.shakeMag = Math.max(this.shakeMag, 0.4);
        return false;
      }
      return true;
    });
  }

  _updateChests(rawDt) {
    this.chests = this.chests.filter((ch) => {
      ch.timer -= rawDt;
      ch.wobble += rawDt * 22;
      ch.mesh.rotation.z = Math.sin(ch.wobble) * 0.24;
      ch.mesh.scale.setScalar(1 + Math.abs(Math.sin(ch.wobble * 0.5)) * 0.14);
      if (ch.timer <= 0) {
        this.scene.remove(ch.mesh);
        this.audio.playChestOpen();
        const f = ch.fighter;
        const roll = Math.floor(Math.random() * 4);
        let label = '⭐ Estrellas x2';
        if (roll === 0) {
          f.sawTimer = Math.max(f.sawTimer, 12);
          label = '⭐ Estrellas x2';
        } else if (roll === 1) {
          for (let i = 0; i < 3; i++) {
            const a = (Math.PI * 2 * i) / 3;
            this._spawnFighter(f.user, false, true, {
              x: f.x + Math.cos(a) * 0.9,
              z: f.z + Math.sin(a) * 0.9,
            });
          }
          label = '👯 3 Mini Clones';
        } else if (roll === 2) {
          f.giantTimer = Math.max(f.giantTimer, 8);
          f.sizeScale = Math.max(f.sizeScale, 1.55);
          f.mass = 3.2;
          label = '👑 Mini Coloso';
        } else {
          f.sizeScale = 0.72;
          f.shieldTimer = Math.max(f.shieldTimer, 10);
          this._giveImpulseBoost(f, 7.5);
          label = '🐭 Mini Turbo';
        }
        this._spawnBurst(ch.x, 0.9, ch.z, '#fde047', 16, 5.2);
        this._addFloatingText(ch.x, 1.8, ch.z, label, '#d97706', 26);
        if (typeof this.callbacks.onTelemetry === 'function') {
          this.callbacks.onTelemetry({ type: 'chest_opened', user: f.nickname, rewardLabel: label });
        }
        return false;
      }
      return true;
    });
  }

  _updateFighters(dt) {
    const alive = this.aliveFighters();

    for (const f of alive) {
      if (f.shieldTimer > 0) f.shieldTimer = Math.max(0, f.shieldTimer - dt);
      if (f.sawTimer > 0) f.sawTimer = Math.max(0, f.sawTimer - dt);
      if (f.cmdDashCd > 0) f.cmdDashCd = Math.max(0, f.cmdDashCd - dt);
      if (f.cmdJumpCd > 0) f.cmdJumpCd = Math.max(0, f.cmdJumpCd - dt);
      if (f.airborneTimer > 0) f.airborneTimer = Math.max(0, f.airborneTimer - dt);
      if (f.focusTimer > 0) {
        f.focusTimer = Math.max(0, f.focusTimer - dt);
        if (f.focusTimer === 0) f.focusTargetName = null;
      }
      if (f.giantTimer > 0) {
        f.giantTimer = Math.max(0, f.giantTimer - dt);
        if (f.giantTimer === 0) {
          f.sizeScale = Math.max(1.2, f.sizeScale * 0.65);
          f.mass = 1.6;
        }
      }
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
      f.squash += (1.0 - f.squash) * Math.min(1, dt * 10);
      f.radius = f.baseRadius * f.sizeScale;
      f.dashCooldown -= dt;

      const distCenter = Math.hypot(f.x, f.z);
      const edgeMargin = Math.max(0.45, this.arenaRadius - f.radius - 0.58);

      if (distCenter > edgeMargin) {
        const toCX = -f.x / (distCenter || 1);
        const toCZ = -f.z / (distCenter || 1);
        const urgency = Math.min(2.6, 1 + (distCenter - edgeMargin) / 0.8);
        f.vx += toCX * 8.6 * urgency * dt;
        f.vz += toCZ * 8.6 * urgency * dt;
      } else {
        let target = null;
        if (this.mode === 'boss' && this.boss && this.boss.alive) {
          target = this.boss;
        } else if (f.focusTimer > 0) {
          if (f.focusTargetName) {
            const needle = f.focusTargetName.toLowerCase();
            target = alive.find((o) => o !== f && o.nickname.toLowerCase().includes(needle)) || null;
          }
          if (!target) target = this._findLeader(f);
        } else {
          target = this._nearestEnemy(f);
        }

        if (target) {
          const dx = target.x - f.x;
          const dz = target.z - f.z;
          const d = Math.hypot(dx, dz) || 1;
          const seek = f.isClone ? 6.4 : 4.4;
          f.vx += (dx / d) * seek * dt;
          f.vz += (dz / d) * seek * dt;

          if (f.dashCooldown <= 0 && d < 4.2) {
            f.dashCooldown = 1.3 + Math.random() * 1.4;
            f.vx += (dx / d) * (3.6 + Math.random() * 2.0);
            f.vz += (dz / d) * (3.6 + Math.random() * 2.0);
            f.squash = 1.24;
          }
        } else {
          const toCX = -f.x / (distCenter || 1);
          const toCZ = -f.z / (distCenter || 1);
          f.vx += toCX * 3.4 * dt;
          f.vz += toCZ * 3.4 * dt;
        }
      }

      f.x += f.vx * dt;
      f.z += f.vz * dt;
      // Ice mode: super slippery Minish sliding!
      const friction = this.modifier === 'ice' ? 0.84 : 0.4;
      const damp = Math.pow(friction, dt);
      f.vx *= damp;
      f.vz *= damp;

      const sp = Math.hypot(f.vx, f.vz);
      if (sp > 12.5) {
        f.vx = (f.vx / sp) * 12.5;
        f.vz = (f.vz / sp) * 12.5;
      }

      if (sp > 0.25) {
        const targetAngle = Math.atan2(f.vx, f.vz);
        let diff = targetAngle - f.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        f.facing += diff * Math.min(1, dt * 9);
      }
      f.hopPhase += dt * (4 + sp * 2.1);
    }

    // Elastic collisions
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i];
      for (let j = i + 1; j < alive.length; j++) {
        const b = alive[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = a.radius + b.radius;
        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minDist - dist;
          const totalMass = a.mass + b.mass;
          a.x -= nx * overlap * (b.mass / totalMass);
          a.z -= nz * overlap * (b.mass / totalMass);
          b.x += nx * overlap * (a.mass / totalMass);
          b.z += nz * overlap * (a.mass / totalMass);

          if (a.userId === b.userId) continue;
          // No friendly knockback in Boss Raid or same-team rounds
          if (this.mode === 'boss') continue;
          if (this.mode === 'teams' && a.team && a.team === b.team) continue;
          if (a.airborneTimer > 0 || b.airborneTimer > 0) continue;

          const rvx = b.vx - a.vx;
          const rvz = b.vz - a.vz;
          const velN = rvx * nx + rvz * nz;
          if (velN > 0) continue;

          const jImp = (-1.9 * velN) / (1 / a.mass + 1 / b.mass);
          const gravBoost = this.modifier === 'low_gravity' ? 1.42 : 1.0;
          const aAtk = (a.sawTimer > 0 ? 2.1 : a.giantTimer > 0 ? 2.5 : 1.0) * gravBoost;
          const bAtk = (b.sawTimer > 0 ? 2.1 : b.giantTimer > 0 ? 2.5 : 1.0) * gravBoost;
          const aRes = a.giantTimer > 0 ? 0.1 : a.shieldTimer > 0 ? 0.45 : 1.0;
          const bRes = b.giantTimer > 0 ? 0.1 : b.shieldTimer > 0 ? 0.45 : 1.0;
          const bumpExtra = 2.1;
          const humanCount = alive.filter((x) => !x.isBot && !x.isClone).length;
          const lowPopActive = humanCount >= 1 && humanCount <= 4;
          const aVsBotMult = lowPopActive && !a.isBot && b.isBot ? 1.22 : lowPopActive && a.isBot && !b.isBot ? 0.82 : 1.0;
          const bVsBotMult = lowPopActive && !b.isBot && a.isBot ? 1.22 : lowPopActive && b.isBot && !a.isBot ? 0.82 : 1.0;

          a.vx -= nx * (jImp / a.mass + bumpExtra) * bAtk * aRes * bVsBotMult;
          a.vz -= nz * (jImp / a.mass + bumpExtra) * bAtk * aRes * bVsBotMult;
          b.vx += nx * (jImp / b.mass + bumpExtra) * aAtk * bRes * aVsBotMult;
          b.vz += nz * (jImp / b.mass + bumpExtra) * aAtk * bRes * aVsBotMult;

          a.hitFlash = 0.14;
          b.hitFlash = 0.14;
          a.squash = 0.8;
          b.squash = 0.8;
          a.lastHitBy = b;
          a.lastHitAt = this.time;
          b.lastHitBy = a;
          b.lastHitAt = this.time;

          const impact = Math.min(1, Math.abs(velN) / 7);
          if (impact > 0.22) {
            this._spawnBurst((a.x + b.x) / 2, 0.85, (a.z + b.z) / 2, '#fff5e4', 4, 3.0);
            const speaker = Math.random() < 0.5 ? a : b;
            this.audio.playBump(impact, this._voiceFor(speaker));
            if (a.sawTimer > 0 || b.sawTimer > 0 || a.giantTimer > 0 || b.giantTimer > 0) {
              this.shakeMag = Math.max(this.shakeMag, 0.2);
            }
          }
        }
      }
    }

    // Apply 3D transforms & check fall-off
    for (const f of alive) {
      const distCenter = Math.hypot(f.x, f.z);
      if (distCenter > this.arenaRadius + f.radius * 0.35) {
        if (f.giantTimer > 0) {
          const nx = -f.x / (distCenter || 1);
          const nz = -f.z / (distCenter || 1);
          f.x = -nx * (this.arenaRadius - f.radius * 0.55);
          f.z = -nz * (this.arenaRadius - f.radius * 0.55);
          f.vx = nx * 6.5;
          f.vz = nz * 6.5;
        } else {
          f.alive = false;
          this.fallingFighters.push({
            mesh: f.mesh,
            vx: f.vx * 0.8,
            vy: 2.8,
            vz: f.vz * 0.8,
            life: 1.15,
          });
          this._spawnBurst(f.x, 0.5, f.z, '#fffbff', 10, 3.8);
          this._spawnBurst(f.x, 0.65, f.z, '#fde047', 5, 3.2);
          this._addFloatingText(f.x, 1.9, f.z, `💫 KO ${f.nickname}`, '#ff477e', 24);
          this.audio.playKO();
          this.shakeMag = Math.max(this.shakeMag, 0.24);

          if (f.lastHitBy && this.time - f.lastHitAt < 4.5 && f.lastHitBy.userId !== f.userId) {
            const killer = this.findMainFighter(f.lastHitBy.userId) || f.lastHitBy;
            killer.kills += 1;
            const wasBounty = Boolean(f.hasBounty);
            if (wasBounty) {
              this._banner(`💰 ¡${killer.nickname} COBRÓ LA RECOMPENSA!`, false);
            }
            if (typeof this.callbacks.onTelemetry === 'function') {
              this.callbacks.onTelemetry({
                type: 'kill_event',
                killer: killer.user,
                victimName: f.nickname,
                isBotKiller: killer.isBot,
                wasBounty,
              });
            }
            if (killer.kills >= 3 && !killer.hasBounty) {
              this._grantBounty(killer);
            }
            if (this.streakKiller === killer.userId) {
              this.streakCount += 1;
            } else {
              this.streakKiller = killer.userId;
              this.streakCount = 1;
            }
            this.streakTime = 10;
            if (this.streakCount >= 3 && typeof this.callbacks.onTelemetry === 'function') {
              this.callbacks.onTelemetry({
                type: 'elimination_streak',
                round: this.round,
                killer: killer.nickname,
                count: this.streakCount,
              });
            }
          }
          continue;
        }
      }

      const m = f.mesh;
      let jumpOffset = 0;
      if (f.jumpAnim > 0) {
        f.jumpAnim = Math.max(0, f.jumpAnim - dt * 1.8);
        jumpOffset = Math.sin(f.jumpAnim * Math.PI) * 3.1;
      }
      const hopBase = this.modifier === 'low_gravity' ? 0.42 : 0.17;
      const hopY = Math.abs(Math.sin(f.hopPhase)) * hopBase + jumpOffset;
      m.group.position.set(f.x, 0, f.z);
      m.group.rotation.y = f.facing;
      const totalScale = m.baseScale * f.sizeScale;
      const invSq = 1 / Math.sqrt(Math.max(0.5, f.squash));
      m.group.scale.set(totalScale * invSq, totalScale * f.squash, totalScale * invSq);
      m.rig.position.y = hopY;
      m.rig.rotation.z = Math.sin(f.hopPhase) * 0.08;

      m.footL.position.z = Math.sin(f.hopPhase) * 0.12 + 0.06;
      m.footR.position.z = -Math.sin(f.hopPhase) * 0.12 + 0.06;
      m.handL.rotation.x = -Math.sin(f.hopPhase) * 0.45;
      m.handR.rotation.x = Math.sin(f.hopPhase) * 0.45;

      if (f.giantTimer > 0) {
        m.bodyMat.color.set('#fde047');
        m.bodyMat.emissive.set('#f59e0b');
        m.bodyMat.emissiveIntensity = 0.25;
      } else if (f.hitFlash > 0) {
        m.bodyMat.color.set('#ffffff');
        m.bodyMat.emissive.set('#ffffff');
        m.bodyMat.emissiveIntensity = 0.42;
      } else {
        m.bodyMat.color.set(f.color);
        m.bodyMat.emissive.set('#000000');
        m.bodyMat.emissiveIntensity = 0;
      }

      m.bubble.visible = f.shieldTimer > 0;
      m.starOrbit.visible = f.sawTimer > 0;
      if (f.sawTimer > 0) {
        m.starOrbit.rotation.y += dt * 6.5;
        m.starOrbit.children.forEach((st) => { st.rotation.y += dt * 5; });
      }
      m.crown.visible = f.giantTimer > 0;
      if (f.giantTimer > 0) {
        m.crown.position.y = 2.38 + Math.sin(this.time * 4) * 0.08;
        m.crown.rotation.y += dt * 2.4;
      }
      if (m.cape) {
        m.cape.rotation.x = 0.28 + Math.sin(f.hopPhase) * 0.18;
      }
      if (m.statusRing) {
        if (this.mode === 'teams' && f.team) {
          m.statusRing.visible = true;
          m.statusRingMat.color.set(f.team === 'sakura' ? '#ff7aa2' : '#38bdf8');
        } else if (f.hasBounty) {
          m.statusRing.visible = true;
          m.statusRingMat.color.set('#fbbf24');
          m.statusRingMat.opacity = 0.55 + Math.sin(this.time * 8) * 0.3;
        } else {
          m.statusRing.visible = false;
        }
      }
    }
  }

  _checkRoundEnd() {
    const alive = this.aliveFighters();
    this.pushContextBar();

    if (this.mode === 'boss') {
      if (this.roundTimeLeft <= 0 || alive.length === 0) {
        if (typeof this.callbacks.onTelemetry === 'function') {
          this.callbacks.onTelemetry({ type: 'boss_event', phase: 'failed' });
        }
        this._clearBoss();
        this._finishRound(alive[0] || null, 'boss_fail');
      }
      return;
    }

    if (this.mode === 'teams') {
      const mainAlive = alive.filter((f) => !f.isClone);
      const sak = mainAlive.filter((f) => f.team === 'sakura');
      const cie = mainAlive.filter((f) => f.team === 'cielo');
      if (sak.length === 0 || cie.length === 0 || this.roundTimeLeft <= 0) {
        const winTeam = sak.length >= cie.length ? 'sakura' : 'cielo';
        const winners = winTeam === 'sakura' ? sak : cie;
        if (typeof this.callbacks.onTelemetry === 'function') {
          this.callbacks.onTelemetry({
            type: 'team_winner',
            team: winTeam,
            round: this.round,
            survivors: winners.map((w) => w.user),
          });
        }
        this._finishRound(winners[0] || alive[0] || null, `team_${winTeam}`);
      }
      return;
    }

    const uniqueIds = new Set(alive.map((f) => f.userId));

    if (!this.finalThreeAnnounced && uniqueIds.size === 3 && this.fighters.length >= 4) {
      this.finalThreeAnnounced = true;
      const names = [];
      for (const f of alive) {
        if (!names.includes(f.nickname) && names.length < 3) names.push(f.nickname);
      }
      if (typeof this.callbacks.onTelemetry === 'function') {
        this.callbacks.onTelemetry({
          type: 'final_three',
          round: this.round,
          survivors: names,
        });
      }
    }

    if (uniqueIds.size <= 1 || this.roundTimeLeft <= 0) {
      let winner = alive[0] || null;
      if (alive.length > 1) {
        alive.sort((a, b) => b.kills - a.kills || b.mass - a.mass);
        winner = alive[0];
      }
      if (!winner && this.fighters.length > 0) {
        winner = this.fighters[this.fighters.length - 1];
      }
      this._finishRound(winner, 'classic');
    }
  }

  _finishRound(winner, reason = 'classic') {
    this.phase = 'celebration';
    this.phaseTimer = 4.6;
    this.audio.playVictory();
    this._clearBoss();

    if (reason === 'boss_win') {
      if (typeof this.callbacks.onRoundOverlay === 'function') {
        this.callbacks.onRoundOverlay({
          kicker: '👑 ¡JEFE DERROTADO! 👑',
          title: '¡VICTORIA DEL CHAT!',
          sub: 'Todos los sobrevivientes ganan corona y XP',
          initials: '🎉',
          avatarUrl: '',
          color: '#22c55e',
        });
      }
      this._pushHud(true);
      return;
    }

    if (reason === 'boss_fail') {
      if (typeof this.callbacks.onRoundOverlay === 'function') {
        this.callbacks.onRoundOverlay({
          kicker: 'REY SLIME ESCAPÓ',
          title: '¡CASI LO LOGRAN!',
          sub: 'La próxima vez únanse con más regalos',
          initials: '👑',
          avatarUrl: '',
          color: '#94a3b8',
        });
      }
      this._pushHud(true);
      return;
    }

    if (reason.startsWith('team_')) {
      const team = reason === 'team_sakura' ? 'SAKURA' : 'CIELO';
      const color = reason === 'team_sakura' ? '#ff7aa2' : '#38bdf8';
      const icon = reason === 'team_sakura' ? '🌸' : '☁️';
      if (typeof this.callbacks.onRoundOverlay === 'function') {
        this.callbacks.onRoundOverlay({
          kicker: `RONDA #${this.round} • EQUIPOS`,
          title: `¡EQUIPO ${team}!`,
          sub: '¡Victoria grupal en la Isla Kawaii!',
          initials: icon,
          avatarUrl: '',
          color,
        });
      }
      this._pushHud(true);
      return;
    }

    if (winner) {
      const mainWinner = this.findMainFighter(winner.userId) || winner;
      this.triggerCinematic({
        fighter: mainWinner,
        duration: 3.4,
        distance: 15.5,
        height: 7.2,
        yawStart: -0.6,
        yawEnd: 0.6,
      });
      if (typeof this.callbacks.onRoundOverlay === 'function') {
        this.callbacks.onRoundOverlay({
          kicker: `👑 CAMPEÓN RONDA #${this.round} 👑`,
          title: mainWinner.nickname,
          sub: `${mainWinner.kills} expulsiones • Siguiente ronda en breve`,
          initials: initials(mainWinner.nickname),
          avatarUrl: mainWinner.user.avatarUrl || '',
          color: mainWinner.color,
        });
      }
      if (typeof this.callbacks.onTelemetry === 'function') {
        this.callbacks.onTelemetry({
          type: 'round_winner',
          round: this.round,
          user: mainWinner.user,
          isBot: mainWinner.isBot,
          kills: mainWinner.kills,
        });
      }
    }
    this._pushHud(true);
  }

  _pushHud(force) {
    if (typeof this.callbacks.onHud !== 'function') return;
    this.callbacks.onHud({
      round: this.round,
      timeLeft: Math.ceil(this.roundTimeLeft),
      alive: this.aliveFighters().length,
      phase: this.phase,
      force,
    });
  }

  _projectToScreen(x, y, z) {
    this.tmpVec.set(x, y, z);
    this.tmpVec.project(this.camera);
    return {
      x: (this.tmpVec.x * 0.5 + 0.5) * WIDTH,
      y: (-this.tmpVec.y * 0.5 + 0.5) * HEIGHT,
      visible: this.tmpVec.z < 1,
    };
  }

  renderHud() {
    const ctx = this.hudCtx;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    const alive = this.aliveFighters().sort((a, b) => a.z - b.z);
    const placedBoxes = [];
    for (const f of alive) {
      if (f.isClone) continue;
      const headHeight = (f.giantTimer > 0 ? 2.75 : 2.25) * f.sizeScale;
      const pos = this._projectToScreen(f.x, headHeight, f.z);
      if (!pos.visible) continue;

      const teamPrefix = this.mode === 'teams' && f.team ? (f.team === 'sakura' ? '🌸 ' : '☁️ ') : '';
      const bountyPrefix = f.hasBounty ? '👑 ' : '';
      const lvSuffix = !f.isBot && f.level >= 2 ? ` Lv.${f.level}` : '';
      const killSuffix = f.kills > 0 ? ` ⭐${f.kills}` : '';
      const label = `${bountyPrefix}${teamPrefix}${f.nickname}${lvSuffix}${killSuffix}`;
      ctx.font = '800 16px ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      const avatarR = 11;
      const pillH = 28;
      const pillW = avatarR * 2 + 10 + tw + 12;
      const px = pos.x - pillW / 2;
      let py = pos.y - pillH / 2 - 12;

      // Gentle vertical de-overlap so name tags never stack unreadable
      for (const box of placedBoxes) {
        const horizOverlap = px < box.x + box.w + 4 && px + pillW + 4 > box.x;
        const vertOverlap = py < box.y + box.h + 2 && py + pillH + 2 > box.y;
        if (horizOverlap && vertOverlap) {
          py = box.y - pillH - 4;
        }
      }
      placedBoxes.push({ x: px, y: py, w: pillW, h: pillH });

      ctx.save();
      ctx.globalAlpha = f.isBot ? 0.86 : 1.0;
      ctx.fillStyle = f.hasBounty
        ? 'rgba(255, 250, 218, 0.96)'
        : f.isBot
          ? 'rgba(255, 253, 255, 0.82)'
          : 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = f.hasBounty || f.giantTimer > 0
        ? '#f59e0b'
        : this.mode === 'teams' && f.team
          ? f.team === 'sakura'
            ? '#ff7aa2'
            : '#38bdf8'
          : f.isBot
            ? 'rgba(180, 170, 200, 0.7)'
            : f.color;
      ctx.lineWidth = f.hasBounty || f.giantTimer > 0 ? 3 : 2;
      ctx.shadowColor = 'rgba(72, 34, 110, 0.16)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, 14);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      const ax = px + 4 + avatarR;
      const ay = py + pillH / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(ax, ay, avatarR - 1, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();

      const cached = f.user.avatarUrl ? this._getAvatarImage(f.user.avatarUrl) : null;
      if (cached && cached.loaded && !cached.failed) {
        ctx.drawImage(cached.img, ax - avatarR, ay - avatarR, avatarR * 2, avatarR * 2);
      } else {
        ctx.fillStyle = f.color;
        ctx.fillRect(ax - avatarR, ay - avatarR, avatarR * 2, avatarR * 2);
        ctx.fillStyle = '#341f4e';
        ctx.font = '900 10px ui-rounded, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initials(f.nickname), ax, ay + 0.5);
      }
      ctx.restore();

      ctx.fillStyle = f.isBot ? '#5a4d70' : '#341f4e';
      ctx.font = '800 16px ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + avatarR * 2 + 10, ay + 0.5);
      ctx.restore();
    }

    for (const ft of this.floatingTexts) {
      const p = this._projectToScreen(ft.x, ft.y, ft.z);
      if (!p.visible) continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.45);
      ctx.font = `900 ${ft.size}px ui-rounded, "Nunito", "Segoe UI", system-ui, sans-serif`;
      const halfW = ctx.measureText(ft.text).width / 2 + 24;
      const cx = Math.max(halfW, Math.min(WIDTH - halfW, p.x));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(ft.text, cx, p.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, cx, p.y);
      ctx.restore();
    }
  }
}
