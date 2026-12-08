// ============================================================================
// Imports
// ============================================================================
import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { products, formatPrice } from './data/products.js';

// === Scene, Renderer & IBL ===

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf1f0ec);
scene.fog = new THREE.Fog(0xf1f0ec, 20, 44);

export const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(0, 1.6, 8);
camera.lookAt(0, 1.4, -6);

export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const mountTarget = document.getElementById('app') || document.body;
mountTarget.appendChild(renderer.domElement);

// Procedural PBR Image-Based Lighting (IBL) via RoomEnvironment
const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.65;
pmremGenerator.dispose();

export const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0px';
labelRenderer.domElement.style.left = '0px';
labelRenderer.domElement.style.pointerEvents = 'none';
mountTarget.appendChild(labelRenderer.domElement);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

// === Procedural PBR Texture Generators ===

/**
 * Deterministic PRNG for repeatable procedural textures.
 * @param {number} seed
 * @returns {() => number}
 */
function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates seamless 1024x1024 terrazzo floor color and roughness textures.
 * @returns {{ map: THREE.CanvasTexture, roughnessMap: THREE.CanvasTexture }}
 */
function createTerrazzoFloorTextures() {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  // Warm light-stone base
  cCtx.fillStyle = '#e6e4df';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#6b6b6b';
  rCtx.fillRect(0, 0, size, size);

  const rand = createSeededRandom(42);
  const chipColors = ['#d2cfc8', '#bab5ac', '#8f969e', '#c9b9a3', '#f2f0ec', '#646b73'];

  // Subtle terrazzo mineral flecks
  for (let i = 0; i < 3200; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const radius = 1.2 + rand() * 4.5;
    const color = chipColors[Math.floor(rand() * chipColors.length)];

    cCtx.fillStyle = color;
    cCtx.beginPath();
    cCtx.ellipse(x, y, radius, radius * (0.6 + rand() * 0.7), rand() * Math.PI, 0, Math.PI * 2);
    cCtx.fill();

    // Mineral chips slightly glossier than cement matrix
    rCtx.fillStyle = rand() > 0.5 ? '#4e4e4e' : '#7a7a7a';
    rCtx.beginPath();
    rCtx.arc(x, y, radius, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine architectural tile grout lines (2x2 tiles per texture repeat)
  const tileStep = size / 2;
  cCtx.strokeStyle = '#cbc8c0';
  cCtx.lineWidth = 3;
  rCtx.strokeStyle = '#d4d4d4';
  rCtx.lineWidth = 4;

  for (let g = 0; g <= size; g += tileStep) {
    cCtx.beginPath();
    cCtx.moveTo(g, 0);
    cCtx.lineTo(g, size);
    cCtx.stroke();

    cCtx.beginPath();
    cCtx.moveTo(0, g);
    cCtx.lineTo(size, g);
    cCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(g, 0);
    rCtx.lineTo(g, size);
    rCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(0, g);
    rCtx.lineTo(size, g);
    rCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(12, 12);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(12, 12);

  return { map, roughnessMap };
}

/**
 * Generates a 512x512 warm white-oak wood-grain texture for retail shelves and counter.
 * @returns {THREE.CanvasTexture}
 */
function createWoodShelfTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#b6895b');
  grad.addColorStop(0.5, '#a87b4f');
  grad.addColorStop(1, '#9c6f44');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const rand = createSeededRandom(108);
  for (let i = 0; i < 240; i += 1) {
    const y = rand() * size;
    const thickness = 0.6 + rand() * 2.2;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(112, 74, 40, 0.22)' : 'rgba(205, 165, 118, 0.2)';
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.33,
      y + (rand() - 0.5) * 14,
      size * 0.66,
      y + (rand() - 0.5) * 14,
      size,
      y + (rand() - 0.5) * 6
    );
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

/**
 * Creates a crisp backlit showroom wall poster texture.
 * @param {string} title
 * @param {string} subtitle
 * @param {string} accentHex
 * @returns {THREE.CanvasTexture}
 */
function createWallPosterTexture(title, subtitle, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  const bgGrad = ctx.createLinearGradient(0, 0, 0, 768);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 768);

  // Architectural geometric glow ring
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(256, 310, 115, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 535);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 256, 580);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const woodTexture = createWoodShelfTexture();

// === Store Architecture, Ceiling & Lighting ===

// Polished Terrazzo Floor (40 × 40)
const { map: terrazzoMap, roughnessMap: terrazzoRoughnessMap } = createTerrazzoFloorTextures();
const floorGeometry = new THREE.PlaneGeometry(40, 40);
const floorMaterial = new THREE.MeshStandardMaterial({
  map: terrazzoMap,
  roughnessMap: terrazzoRoughnessMap,
  roughness: 0.42,
  metalness: 0.08,
});
const floor = new THREE.Mesh(floorGeometry, floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Two-Tone Architectural Perimeter Walls (40 × 40, height = 5)
const upperWallMaterial = new THREE.MeshStandardMaterial({
  color: 0xf4f3ef,
  roughness: 0.88,
  metalness: 0.02,
});
const wainscotMaterial = new THREE.MeshStandardMaterial({
  color: 0x26303d,
  roughness: 0.72,
  metalness: 0.1,
});
const baseboardMaterial = new THREE.MeshStandardMaterial({
  color: 0x94a3b8,
  roughness: 0.28,
  metalness: 0.75,
});

const wallHeight = 5;
const wainscotHeight = 1.1;
const storeSize = 40;
const wallThickness = 0.3;

const wallConfigs = [
  { w: storeSize, d: wallThickness, x: 0, z: -storeSize / 2, rotY: 0 },
  { w: storeSize, d: wallThickness, x: 0, z: storeSize / 2, rotY: 0 },
  { w: wallThickness, d: storeSize, x: -storeSize / 2, z: 0, rotY: 0 },
  { w: wallThickness, d: storeSize, x: storeSize / 2, z: 0, rotY: 0 },
];

wallConfigs.forEach(({ w, d, x, z }) => {
  // Upper warm off-white wall
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), upperWallMaterial);
  upper.position.set(x, wallHeight / 2, z);
  upper.receiveShadow = true;
  scene.add(upper);

  // Lower charcoal wainscoting band (slightly proud of upper wall)
  const wainscotW = w === storeSize ? storeSize : d + 0.04;
  const wainscotD = d === storeSize ? storeSize : w + 0.04;
  const wainscot = new THREE.Mesh(
    new THREE.BoxGeometry(
      w === storeSize ? storeSize : wallThickness + 0.04,
      wainscotHeight,
      d === storeSize ? storeSize : wallThickness + 0.04
    ),
    wainscotMaterial
  );
  wainscot.position.set(x, wainscotHeight / 2, z);
  wainscot.receiveShadow = true;
  scene.add(wainscot);

  // Brushed metal trim cap along wainscoting top (y = 1.1) and baseboard (y = 0.05)
  [0.05, wainscotHeight + 0.015].forEach((trimY) => {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(
        w === storeSize ? storeSize : wallThickness + 0.06,
        0.04,
        d === storeSize ? storeSize : wallThickness + 0.06
      ),
      baseboardMaterial
    );
    trim.position.set(x, trimY, z);
    scene.add(trim);
  });
  void wainscotW;
  void wainscotD;
});

// Framed Backlit Showroom Wall Posters on Back Wall (z = -19.8)
const posterConfigs = [
  { x: -6.5, title: 'STUDIO ACOUSTICS', subtitle: 'Spatial Audio Series', accent: '#38bdf8' },
  { x: 0, title: 'FLAGSHIP 2026', subtitle: 'Designed for Everyday', accent: '#10b981' },
  { x: 6.5, title: 'SMART LIVING', subtitle: 'Ambient Home Tech', accent: '#f59e0b' },
];

const posterFrameMat = new THREE.MeshStandardMaterial({
  color: 0x1e293b,
  metalness: 0.7,
  roughness: 0.25,
});

posterConfigs.forEach(({ x, title, subtitle, accent }) => {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.0, 0.08), posterFrameMat);
  frame.position.set(x, 2.75, -19.8);
  scene.add(frame);

  const posterTex = createWallPosterTexture(title, subtitle, accent);
  const posterMat = new THREE.MeshStandardMaterial({
    map: posterTex,
    emissiveMap: posterTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.8), posterMat);
  poster.position.set(x, 2.75, -19.75);
  scene.add(poster);
});

// Architectural Ceiling (y = 5.0), Beams & 6 Recessed Linear LED Troffers
const ceiling = new THREE.Mesh(
  new THREE.PlaneGeometry(storeSize, storeSize),
  new THREE.MeshStandardMaterial({ color: 0xf1f0ec, roughness: 0.9, metalness: 0.02 })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = 5.0;
scene.add(ceiling);

const beamMaterial = new THREE.MeshStandardMaterial({
  color: 0x2c3540,
  roughness: 0.55,
  metalness: 0.25,
});
[-12, -6, 0, 6, 12].forEach((beamZ) => {
  const beam = new THREE.Mesh(new THREE.BoxGeometry(storeSize, 0.22, 0.28), beamMaterial);
  beam.position.set(0, 4.89, beamZ);
  scene.add(beam);
});

const ledPanelMaterial = new THREE.MeshStandardMaterial({
  color: 0xfff6e8,
  emissive: 0xfff4e0,
  emissiveIntensity: 1.4,
  roughness: 0.2,
});
const trofferHousingMat = new THREE.MeshStandardMaterial({
  color: 0x2c3540,
  metalness: 0.6,
  roughness: 0.35,
});

const ledPositions = [
  [-4, -6],
  [4, -6],
  [-4, -1],
  [4, -1],
  [-4, 4],
  [4, 4],
];

ledPositions.forEach(([lx, lz]) => {
  const housing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.65), trofferHousingMat);
  housing.position.set(lx, 4.96, lz);
  scene.add(housing);

  const ledPanel = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.5), ledPanelMaterial);
  ledPanel.rotation.x = Math.PI / 2;
  ledPanel.position.set(lx, 4.915, lz);
  scene.add(ledPanel);

  // Warm-neutral retail light aligned beneath each ceiling troffer
  const trofferLight = new THREE.PointLight(0xfff5e6, 2.2, 16, 1.4);
  trofferLight.position.set(lx, 4.4, lz);
  scene.add(trofferLight);
});

// Ambient & Soft Overhead Directional Lighting
const ambientLight = new THREE.AmbientLight(0xfff9f2, 0.45);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xfff6ea, 0.85);
directionalLight.position.set(6, 12, 8);
directionalLight.castShadow = true;
directionalLight.shadow.mapSize.width = 2048;
directionalLight.shadow.mapSize.height = 2048;
directionalLight.shadow.camera.left = -15;
directionalLight.shadow.camera.right = 15;
directionalLight.shadow.camera.top = 15;
directionalLight.shadow.camera.bottom = -15;
directionalLight.shadow.camera.near = 0.5;
directionalLight.shadow.camera.far = 40;
directionalLight.shadow.bias = -0.0005;
scene.add(directionalLight);

/**
 * Adds a warm retail accent light over a display rack.
 * @param {number} x
 * @param {number} z
 * @returns {THREE.PointLight}
 */
function addRackAccentLight(x, z) {
  const light = new THREE.PointLight(0xfff5e6, 1.5, 10, 1.5);
  light.position.set(x, 3.35, z + 0.6);
  scene.add(light);
  return light;
}

addRackAccentLight(-4, -6);
addRackAccentLight(4, -6);

// === Display Racks & Aisle Signage ===

/**
 * Generates a high-DPI canvas texture for an aisle category sign.
 * @param {string} label - Category text to render.
 * @returns {THREE.CanvasTexture}
 */
function createAisleSignTexture(label) {
  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = 1024 * scale;
  canvas.height = 176 * scale;

  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 1024, 176);

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 168, 1024, 8);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 62px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 512, 86);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return texture;
}

/**
 * Creates a 3-tier white-oak display rack with metal trim strips, 4 posts, and floating sign.
 * @param {number} x
 * @param {number} z
 * @param {number} [rotY=0]
 * @param {string} [categoryLabel='']
 * @returns {THREE.Group}
 */
function createRack(x, z, rotY = 0, categoryLabel = '') {
  const rackGroup = new THREE.Group();
  rackGroup.position.set(x, 0, z);
  rackGroup.rotation.y = rotY;

  const shelfGeometry = new THREE.BoxGeometry(3, 0.1, 0.6);
  const shelfMaterial = new THREE.MeshStandardMaterial({
    map: woodTexture,
    roughness: 0.45,
    metalness: 0.05,
  });

  const trimGeometry = new THREE.BoxGeometry(3.0, 0.025, 0.02);
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: 0xc5a880,
    metalness: 0.75,
    roughness: 0.25,
  });

  // 3 horizontal oak shelves (surface tops at y = 0.85, 1.65, 2.45)
  for (let level = 0; level < 3; level += 1) {
    const shelfY = 0.8 + level * 0.8;
    const shelf = new THREE.Mesh(shelfGeometry, shelfMaterial);
    shelf.position.y = shelfY;
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    rackGroup.add(shelf);

    // Brushed metal front shelf trim strip
    const trim = new THREE.Mesh(trimGeometry, trimMaterial);
    trim.position.set(0, shelfY + 0.037, 0.305);
    rackGroup.add(trim);
  }

  // 4 vertical dark-metal support posts
  const postGeometry = new THREE.BoxGeometry(0.08, 2.6, 0.08);
  const postMaterial = new THREE.MeshStandardMaterial({
    color: 0x2c3e50,
    metalness: 0.65,
    roughness: 0.28,
  });

  const postOffsets = [
    [-1.46, -0.26],
    [1.46, -0.26],
    [-1.46, 0.26],
    [1.46, 0.26],
  ];

  postOffsets.forEach(([px, pz]) => {
    const post = new THREE.Mesh(postGeometry, postMaterial);
    post.position.set(px, 1.3, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    rackGroup.add(post);
  });

  // Floating aisle sign above the rack
  if (categoryLabel) {
    const signTexture = createAisleSignTexture(categoryLabel);
    const signGeometry = new THREE.PlaneGeometry(2.6, 0.45);
    const signMaterial = new THREE.MeshBasicMaterial({
      map: signTexture,
      side: THREE.DoubleSide,
    });
    const signMesh = new THREE.Mesh(signGeometry, signMaterial);
    signMesh.position.set(0, 3.05, 0);
    rackGroup.add(signMesh);
  }

  scene.add(rackGroup);
  return rackGroup;
}

export const racks = [
  createRack(-4, -6, 0, 'Audio & Wearables'),
  createRack(4, -6, 0, 'Smart Home & Accessories'),
];

// === Boutique Interior Props (Checkout Counter & Planters) ===

const collisionBoxes = [
  { x: racks[0].position.x, z: racks[0].position.z, halfW: 1.5, halfD: 0.3 },
  { x: racks[1].position.x, z: racks[1].position.z, halfW: 1.5, halfD: 0.3 },
];

/**
 * Creates a modern oak-and-matte-slate checkout counter with POS terminal and desk sign.
 * @param {number} x
 * @param {number} z
 */
function createCheckoutCounter(x, z) {
  const counterGroup = new THREE.Group();
  counterGroup.position.set(x, 0, z);

  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x26303d,
    roughness: 0.55,
    metalness: 0.15,
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: woodTexture,
    roughness: 0.45,
    metalness: 0.05,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.78,
    roughness: 0.22,
  });

  // Main slate counter base (2.8 x 1.0 x 0.8)
  const baseBody = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 0.8), slateMat);
  baseBody.position.y = 0.5;
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  counterGroup.add(baseBody);

  // Oak waterfall countertop (2.86 x 0.05 x 0.85, top at y = 1.05)
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.05, 0.85), oakMat);
  counterTop.position.y = 1.025;
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  counterGroup.add(counterTop);

  // Brushed metal toe-kick
  const toeKick = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.08, 0.76), metalMat);
  toeKick.position.y = 0.04;
  counterGroup.add(toeKick);

  // Countertop display mat
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.01, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
  );
  matMesh.position.set(-0.55, 1.055, 0);
  counterGroup.add(matMesh);

  // Sleek POS terminal stand & glowing screen
  const posStand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.22, 16), metalMat);
  posStand.position.set(0.55, 1.16, -0.05);
  counterGroup.add(posStand);

  const posBezel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.02), slateMat);
  posBezel.position.set(0.55, 1.28, -0.04);
  posBezel.rotation.x = -0.25;
  counterGroup.add(posBezel);

  const posScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.2),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
      roughness: 0.15,
    })
  );
  posScreen.position.set(0.55, 1.28, -0.028);
  posScreen.rotation.x = -0.25;
  counterGroup.add(posScreen);

  // Subtle "CHECKOUT" desk sign on front face
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const sCtx = signCanvas.getContext('2d');
  sCtx.fillStyle = '#1e293b';
  sCtx.fillRect(0, 0, 512, 128);
  sCtx.strokeStyle = '#c5a880';
  sCtx.lineWidth = 4;
  sCtx.strokeRect(6, 6, 500, 116);
  sCtx.fillStyle = '#f8fafc';
  sCtx.font = '700 44px system-ui, -apple-system, sans-serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('CHECKOUT', 256, 64);

  const deskSignTex = new THREE.CanvasTexture(signCanvas);
  deskSignTex.colorSpace = THREE.SRGBColorSpace;
  const deskSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.21),
    new THREE.MeshBasicMaterial({ map: deskSignTex })
  );
  deskSign.position.set(0, 0.65, 0.405);
  counterGroup.add(deskSign);

  scene.add(counterGroup);
  collisionBoxes.push({ x, z, halfW: 1.4, halfD: 0.425 });
}

/**
 * Creates a minimalist matte-ceramic planter with lush multi-leaf foliage.
 * @param {number} x
 * @param {number} z
 */
function createIndoorPlanter(x, z) {
  const planterGroup = new THREE.Group();
  planterGroup.position.set(x, 0, z);

  const potMat = new THREE.MeshStandardMaterial({
    color: 0xe8e6e1,
    roughness: 0.7,
    metalness: 0.05,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f26,
    roughness: 0.95,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x2d6a4f,
    roughness: 0.55,
    metalness: 0.05,
  });
  const lightLeafMat = new THREE.MeshStandardMaterial({
    color: 0x40916c,
    roughness: 0.5,
    metalness: 0.05,
  });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 24), potMat);
  pot.position.y = 0.275;
  pot.castShadow = true;
  pot.receiveShadow = true;
  planterGroup.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 20), soilMat);
  soil.position.y = 0.53;
  planterGroup.add(soil);

  // Multi-leaf architectural foliage cluster
  const leafCount = 9;
  for (let i = 0; i < leafCount; i += 1) {
    const angle = (i / leafCount) * Math.PI * 2;
    const tilt = 0.25 + (i % 3) * 0.18;
    const height = 0.55 + (i % 2) * 0.18;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, height, 6),
      i % 2 === 0 ? leafMat : lightLeafMat
    );
    leaf.position.set(Math.cos(angle) * 0.12, 0.55 + height * 0.35, Math.sin(angle) * 0.12);
    leaf.rotation.z = -Math.cos(angle) * tilt;
    leaf.rotation.x = Math.sin(angle) * tilt;
    leaf.castShadow = true;
    planterGroup.add(leaf);
  }

  scene.add(planterGroup);
  collisionBoxes.push({ x, z, halfW: 0.38, halfD: 0.38 });
}

createCheckoutCounter(0, 3.2);
[
  [-7.5, -6],
  [7.5, -6],
  [-7.5, 3.2],
  [7.5, 3.2],
].forEach(([px, pz]) => createIndoorPlanter(px, pz));

// === 3D Product Placement & Price Tags ===

export const interactableProducts = [];
const gltfLoader = new GLTFLoader();

/**
 * Enables shadow casting and receiving on all meshes within a 3D object hierarchy.
 * @param {THREE.Object3D} root
 */
function enableShadows(root) {
  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/**
 * Creates a sleek circular brushed-metal display puck riser for merchandising products.
 * @returns {THREE.Mesh}
 */
function createDisplayRiser() {
  const riser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.19, 0.02, 28),
    new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.8,
      roughness: 0.22,
    })
  );
  riser.position.y = 0.01;
  riser.castShadow = true;
  riser.receiveShadow = true;
  return riser;
}

/**
 * Builds a procedural 3D fallback product group resting cleanly on y = 0.
 * @param {import('./data/products.js').Product} product
 * @returns {THREE.Group}
 */
function createProceduralProductMesh(product) {
  const group = new THREE.Group();
  const primaryMat = new THREE.MeshStandardMaterial({
    color: product.fallbackColor,
    roughness: 0.32,
    metalness: 0.3,
  });
  const darkAccentMat = new THREE.MeshStandardMaterial({
    color: 0x1e242b,
    roughness: 0.42,
    metalness: 0.35,
  });

  switch (product.id) {
    case 'p1': {
      const headband = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.022, 12, 28, Math.PI),
        primaryMat
      );
      headband.position.y = 0.2;
      group.add(headband);

      const cupGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.045, 24);
      const cushionGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.02, 24);

      [-1, 1].forEach((side) => {
        const cup = new THREE.Mesh(cupGeo, primaryMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(side * 0.14, 0.14, 0);
        group.add(cup);

        const cushion = new THREE.Mesh(cushionGeo, darkAccentMat);
        cushion.rotation.z = Math.PI / 2;
        cushion.position.set(side * 0.115, 0.14, 0);
        group.add(cushion);
      });
      break;
    }

    case 'p2': {
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.1, 0.024, 10, 24),
        darkAccentMat
      );
      strap.rotation.y = Math.PI / 2;
      strap.position.y = 0.125;
      group.add(strap);

      const watchCase = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.13, 0.045),
        primaryMat
      );
      watchCase.position.set(0, 0.15, 0.09);
      group.add(watchCase);

      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.11, 0.01),
        darkAccentMat
      );
      bezel.position.set(0, 0.15, 0.115);
      group.add(bezel);
      break;
    }

    case 'p3': {
      const caseBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.12, 0.1),
        primaryMat
      );
      caseBody.position.y = 0.06;
      group.add(caseBody);

      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 0.18, 16),
        primaryMat
      );
      lid.rotation.z = Math.PI / 2;
      lid.position.y = 0.12;
      group.add(lid);

      const stemGeo = new THREE.CylinderGeometry(0.014, 0.01, 0.09, 12);
      [-0.045, 0.045].forEach((offsetX, idx) => {
        const stem = new THREE.Mesh(stemGeo, darkAccentMat);
        stem.position.set(offsetX, 0.18, 0.01);
        stem.rotation.z = idx === 0 ? 0.25 : -0.25;
        group.add(stem);
      });
      break;
    }

    case 'p4': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.13, 0.34, 28),
        primaryMat
      );
      body.position.y = 0.17;
      group.add(body);

      const glowMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      const statusRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.01, 10, 28),
        glowMat
      );
      statusRing.rotation.x = Math.PI / 2;
      statusRing.position.y = 0.342;
      group.add(statusRing);
      break;
    }

    case 'p5': {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.14, 0.03, 28),
        primaryMat
      );
      base.position.y = 0.015;
      group.add(base);

      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.36, 12),
        darkAccentMat
      );
      arm.position.set(-0.04, 0.19, -0.02);
      arm.rotation.z = -0.22;
      group.add(arm);

      const lightBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.022, 0.045),
        primaryMat
      );
      lightBar.position.set(0.06, 0.36, 0);
      group.add(lightBar);
      break;
    }

    case 'p6': {
      const dockBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.13, 0.035, 24),
        darkAccentMat
      );
      dockBase.position.y = 0.0175;
      group.add(dockBase);

      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.02, 0.18, 12),
        primaryMat
      );
      neck.position.set(0, 0.11, -0.02);
      neck.rotation.x = 0.25;
      group.add(neck);

      const puck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.022, 24),
        primaryMat
      );
      puck.position.set(0, 0.21, 0.01);
      puck.rotation.x = Math.PI / 2 - 0.35;
      group.add(puck);
      break;
    }

    default: {
      const fallbackBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        primaryMat
      );
      fallbackBox.position.y = 0.14;
      group.add(fallbackBox);
      break;
    }
  }

  enableShadows(group);
  return group;
}

/**
 * Registers a placed product object with a display riser, metadata, price placard, and scene attachment.
 * @param {THREE.Object3D} productContent
 * @param {import('./data/products.js').Product} product
 * @param {number} x
 * @param {number} y
 * @param {number} z
 */
function registerProductObject(productContent, product, x, y, z) {
  const productRoot = new THREE.Group();
  productRoot.position.set(x, y, z);
  productRoot.userData = { isProduct: true, data: product };

  // Display puck riser on the shelf surface, with product resting on top (+0.02)
  const riser = createDisplayRiser();
  productRoot.add(riser);

  productContent.position.y += 0.02;
  productRoot.add(productContent);

  interactableProducts.push(productRoot);

  const tagDiv = document.createElement('div');
  tagDiv.className = 'price-tag';
  tagDiv.textContent = formatPrice(product.price);

  const tagLabel = new CSS2DObject(tagDiv);
  tagLabel.position.set(0, -0.12, 0.32);
  productRoot.add(tagLabel);

  scene.add(productRoot);
}

/**
 * Loads a product's .glb model (with procedural fallback) and places it on its assigned rack shelf.
 * @param {import('./data/products.js').Product} product
 */
function placeProduct(product) {
  const { rackIndex, shelfLevel, offsetX } = product.rackPlacement;
  const targetRack = racks[rackIndex];
  if (!targetRack) return;

  const x = targetRack.position.x + offsetX;
  const y = 0.85 + shelfLevel * 0.8;
  const z = targetRack.position.z;

  gltfLoader.load(
    product.modelPath,
    (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 0.35 / maxDim;
      model.scale.setScalar(scale);

      const scaledBox = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);
      model.position.set(-center.x, -scaledBox.min.y, -center.z);

      const wrapper = new THREE.Group();
      wrapper.add(model);
      enableShadows(wrapper);
      registerProductObject(wrapper, product, x, y, z);
    },
    undefined,
    () => {
      const fallbackGroup = createProceduralProductMesh(product);
      registerProductObject(fallbackGroup, product, x, y, z);
    }
  );
}

products.forEach(placeProduct);

console.log(
  `[Shop Gallery] Three.js r${THREE.REVISION} | ${products.length} products queued (${products
    .map((p) => `${p.name}: ${formatPrice(p.price)}`)
    .join(', ')})`
);

// === First-Person Controls, Movement & Collision ===

export const controls = new PointerLockControls(camera, document.body);
scene.add(controls.object);

export let isModalOpen = false;
export function setModalOpen(value) {
  isModalOpen = Boolean(value);
}

const instructionsOverlay = document.getElementById('instructions-overlay');

function requestPointerLock() {
  if (!controls.isLocked && !isModalOpen) {
    controls.lock();
  }
}

if (instructionsOverlay) {
  instructionsOverlay.addEventListener('click', requestPointerLock);
}

renderer.domElement.addEventListener('click', () => {
  if (!controls.isLocked && !isModalOpen) {
    controls.lock();
  }
});

const move = {
  forward: false,
  backward: false,
  left: false,
  right: false,
};

function resetMovement() {
  move.forward = false;
  move.backward = false;
  move.left = false;
  move.right = false;
}

controls.addEventListener('lock', () => {
  if (instructionsOverlay) {
    instructionsOverlay.style.display = 'none';
  }
});

controls.addEventListener('unlock', () => {
  resetMovement();
  if (instructionsOverlay && !isModalOpen) {
    instructionsOverlay.style.display = 'flex';
  }
});

window.addEventListener('blur', resetMovement);

function handleKeyChange(event, isPressed) {
  switch (event.code) {
    case 'KeyW':
    case 'ArrowUp':
      move.forward = isPressed;
      break;
    case 'KeyS':
    case 'ArrowDown':
      move.backward = isPressed;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      move.left = isPressed;
      break;
    case 'KeyD':
    case 'ArrowRight':
      move.right = isPressed;
      break;
    default:
      break;
  }
}

document.addEventListener('keydown', (event) => handleKeyChange(event, true));
document.addEventListener('keyup', (event) => handleKeyChange(event, false));

const speed = 4;
const clock = new THREE.Clock();
const PLAYER_EYE_HEIGHT = 1.6;
const STORE_BOUND = 18.8;
const PLAYER_COLLISION_PADDING = 0.55;

/**
 * Updates first-person shopper position and resolves wall, rack, counter, and planter collisions.
 */
function updateMovement() {
  const delta = Math.min(clock.getDelta(), 0.1);
  if (!controls.isLocked) return;

  const forwardInput = Number(move.forward) - Number(move.backward);
  const rightInput = Number(move.right) - Number(move.left);

  if (forwardInput !== 0 || rightInput !== 0) {
    const length = Math.hypot(forwardInput, rightInput);
    const step = speed * delta;
    controls.moveForward((forwardInput / length) * step);
    controls.moveRight((rightInput / length) * step);
  }

  const pos = controls.object.position;
  pos.y = PLAYER_EYE_HEIGHT;

  // Clamp within perimeter walls
  pos.x = THREE.MathUtils.clamp(pos.x, -STORE_BOUND, STORE_BOUND);
  pos.z = THREE.MathUtils.clamp(pos.z, -STORE_BOUND, STORE_BOUND);

  // Slide smoothly around racks, checkout counter, and planters
  for (const box of collisionBoxes) {
    const paddedHalfW = box.halfW + PLAYER_COLLISION_PADDING;
    const paddedHalfD = box.halfD + PLAYER_COLLISION_PADDING;
    const dx = pos.x - box.x;
    const dz = pos.z - box.z;

    if (Math.abs(dx) < paddedHalfW && Math.abs(dz) < paddedHalfD) {
      const overlapX = paddedHalfW - Math.abs(dx);
      const overlapZ = paddedHalfD - Math.abs(dz);

      if (overlapX < overlapZ) {
        pos.x += dx >= 0 ? overlapX : -overlapX;
      } else {
        pos.z += dz >= 0 ? overlapZ : -overlapZ;
      }
    }
  }
}

// === Render Loop ===

function animate() {
  requestAnimationFrame(animate);
  updateMovement();
  updateHoverRaycast();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

// === Raycasting, Hover Highlight & Product Info Modal ===

const raycaster = new THREE.Raycaster();
const centerCoords = new THREE.Vector2(0, 0);
const infoPanel = document.getElementById('info-panel');
const crosshair = document.getElementById('crosshair');
const PRODUCT_INTERACT_RANGE = 8;

let hoveredProduct = null;

/**
 * Highlights or unhighlights a product root group by cloning per-mesh materials on first hover.
 * @param {THREE.Object3D} productObj
 * @param {boolean} isHighlighted
 */
function setProductHighlight(productObj, isHighlighted) {
  if (!productObj) return;
  productObj.traverse((child) => {
    if (!child.isMesh || !child.material) return;

    if (!child.userData.clonedMat) {
      child.material = child.material.clone();
      child.userData.clonedMat = true;
      child.userData.origEmissive = child.material.emissive.getHex();
      child.userData.origEmissiveIntensity = child.material.emissiveIntensity;
    }

    if (isHighlighted) {
      child.material.emissive.setHex(0x1e3a5f);
      child.material.emissiveIntensity = 0.55;
    } else {
      child.material.emissive.setHex(child.userData.origEmissive ?? 0x000000);
      child.material.emissiveIntensity = child.userData.origEmissiveIntensity ?? 0;
    }
  });
}

/**
 * Walks up the parent chain from a raycast hit to find the root interactable product.
 * @param {THREE.Object3D} object
 * @returns {THREE.Object3D|null}
 */
function findProductFromIntersection(object) {
  let current = object;
  while (current) {
    if (current.userData?.isProduct) {
      return current;
    }
    current = current.parent;
  }
  return null;
}

/**
 * Returns the interactable product currently targeted by the center-screen reticle, if within reach.
 * @returns {THREE.Object3D|null}
 */
function getTargetedProduct() {
  raycaster.setFromCamera(centerCoords, camera);
  const intersects = raycaster.intersectObjects(interactableProducts, true);
  if (intersects.length === 0 || intersects[0].distance > PRODUCT_INTERACT_RANGE) {
    return null;
  }
  return findProductFromIntersection(intersects[0].object);
}

/**
 * Updates hover highlight state and crosshair indicator every frame.
 */
function updateHoverRaycast() {
  if (isModalOpen || !controls.isLocked) {
    if (hoveredProduct) {
      setProductHighlight(hoveredProduct, false);
      hoveredProduct = null;
    }
    crosshair?.classList.remove('crosshair--active');
    return;
  }

  const targetProduct = getTargetedProduct();
  if (targetProduct !== hoveredProduct) {
    if (hoveredProduct) {
      setProductHighlight(hoveredProduct, false);
    }
    if (targetProduct) {
      setProductHighlight(targetProduct, true);
    }
    hoveredProduct = targetProduct;
    crosshair?.classList.toggle('crosshair--active', Boolean(hoveredProduct));
  }
}

/**
 * Closes the Product Info Modal and resumes first-person pointer lock.
 */
export function closeProductInfo() {
  if (infoPanel) {
    infoPanel.style.display = 'none';
  }
  setModalOpen(false);
  controls.lock();
}

/**
 * Opens the Product Info Modal for the inspected product and unlocks the cursor.
 * @param {import('./data/products.js').Product} data
 */
export function showProductInfo(data) {
  if (!infoPanel) return;

  setModalOpen(true);

  if (hoveredProduct) {
    setProductHighlight(hoveredProduct, false);
    hoveredProduct = null;
  }
  crosshair?.classList.remove('crosshair--active');

  infoPanel.innerHTML = `
    <span class="info-badge">${data.category}</span>
    <h3 id="info-panel-title">${data.name}</h3>
    <p>${data.description}</p>
    <div class="info-price">${formatPrice(data.price)}</div>
    <div class="info-actions">
      <button id="add-to-cart-btn" type="button">Add to Cart</button>
      <button id="close-panel" type="button">Close</button>
    </div>
  `;

  infoPanel.style.display = 'block';
  controls.unlock();

  const addBtn = document.getElementById('add-to-cart-btn');
  addBtn?.addEventListener('click', () => {
    addToCart(data);
    closeProductInfo();
  });

  const closeBtn = document.getElementById('close-panel');
  closeBtn?.addEventListener('click', closeProductInfo);
}

document.addEventListener('click', () => {
  if (!controls.isLocked || isModalOpen) return;
  const targetProduct = hoveredProduct || getTargetedProduct();
  if (targetProduct) {
    showProductInfo(targetProduct.userData.data);
  }
});

document.addEventListener('keydown', (event) => {
  if (isModalOpen && event.code === 'Escape') {
    closeProductInfo();
    return;
  }
  if (controls.isLocked && !isModalOpen && event.code === 'KeyC') {
    controls.unlock();
  }
});

// === Shopping Cart State & HUD ===

const cart = [];
let isCartExpanded = true;
let toastTimer = null;

const cartHud = document.getElementById('cart-hud');
const cartToast = document.getElementById('cart-toast');

if (cartHud) {
  cartHud.addEventListener('click', (event) => {
    event.stopPropagation();
  });
}

/**
 * Displays a brief bottom-center confirmation toast.
 * @param {string} message
 */
function showToast(message) {
  if (!cartToast) return;
  cartToast.textContent = message;
  cartToast.classList.add('cart-toast--visible');

  if (toastTimer) {
    clearTimeout(toastTimer);
  }
  toastTimer = setTimeout(() => {
    cartToast.classList.remove('cart-toast--visible');
  }, 2400);
}

/**
 * Computes total item count and total price in the shopping cart.
 * @returns {{ totalItems: number, totalPrice: number }}
 */
export function getCartTotals() {
  return cart.reduce(
    (acc, entry) => {
      acc.totalItems += entry.quantity;
      acc.totalPrice += entry.product.price * entry.quantity;
      return acc;
    },
    { totalItems: 0, totalPrice: 0 }
  );
}

/**
 * Adds a product to the cart (or increments quantity if already present).
 * @param {import('./data/products.js').Product} product
 */
export function addToCart(product) {
  const existing = cart.find((entry) => entry.product.id === product.id);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({ product, quantity: 1 });
  }
  renderCartHud();
  showToast(`Added ${product.name} to cart`);
}

/**
 * Adjusts a cart item's quantity and removes it if quantity reaches 0.
 * @param {string} productId
 * @param {number} delta
 */
export function updateCartQuantity(productId, delta) {
  const index = cart.findIndex((entry) => entry.product.id === productId);
  if (index === -1) return;

  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1);
  }
  renderCartHud();
}

/**
 * Empties the shopping cart.
 */
export function clearCart() {
  cart.length = 0;
  renderCartHud();
}

/**
 * Renders the persistent top-right Shopping Cart HUD.
 */
export function renderCartHud() {
  if (!cartHud) return;

  const { totalItems, totalPrice } = getCartTotals();

  const itemsMarkup =
    cart.length === 0
      ? `<p class="cart-empty">Your cart is empty. Click any product to inspect &amp; add.</p>`
      : `
        <div class="cart-items">
          ${cart
            .map(
              ({ product, quantity }) => `
              <div class="cart-item" data-id="${product.id}">
                <div class="cart-item-info">
                  <div class="cart-item-name" title="${product.name}">${product.name}</div>
                  <div class="cart-item-price">${formatPrice(product.price)}</div>
                </div>
                <div class="cart-item-controls">
                  <button class="cart-qty-btn" type="button" data-action="dec" data-id="${product.id}" aria-label="Decrease quantity">-</button>
                  <span class="cart-item-qty">${quantity}</span>
                  <button class="cart-qty-btn" type="button" data-action="inc" data-id="${product.id}" aria-label="Increase quantity">+</button>
                  <button class="cart-remove-btn" type="button" data-action="remove" data-id="${product.id}" aria-label="Remove item">&times;</button>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
        <div class="cart-footer">
          <button class="cart-clear-btn" type="button" id="cart-clear-btn">Clear</button>
          <button class="cart-checkout-btn" type="button" id="cart-checkout-btn">Checkout</button>
        </div>
      `;

  cartHud.innerHTML = `
    <div class="cart-header">
      <div class="cart-header-left">
        <span class="cart-title">Cart</span>
        <span class="cart-count-badge">${totalItems}</span>
      </div>
      <div class="cart-header-right">
        <span class="cart-total">${formatPrice(totalPrice)}</span>
        <button class="cart-toggle-btn" type="button" id="cart-toggle-btn">
          ${isCartExpanded ? 'Collapse' : 'Expand'}
        </button>
      </div>
    </div>
    ${isCartExpanded ? `<div class="cart-body">${itemsMarkup}</div>` : ''}
  `;

  document.getElementById('cart-toggle-btn')?.addEventListener('click', () => {
    isCartExpanded = !isCartExpanded;
    renderCartHud();
  });

  cartHud.querySelectorAll('[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const { action, id } = btn.dataset;
      if (action === 'inc') updateCartQuantity(id, 1);
      else if (action === 'dec') updateCartQuantity(id, -1);
      else if (action === 'remove') updateCartQuantity(id, -Infinity);
    });
  });

  document.getElementById('cart-clear-btn')?.addEventListener('click', () => {
    clearCart();
    showToast('Cart cleared');
  });

  document.getElementById('cart-checkout-btn')?.addEventListener('click', () => {
    const summaryTotal = formatPrice(getCartTotals().totalPrice);
    clearCart();
    showToast(`Order placed! Total: ${summaryTotal}`);
  });
}

renderCartHud();

animate();
