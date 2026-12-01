import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MONO } from './brand.js';

const loader = new THREE.TextureLoader();
const cache = {};
export function labelTexture(id, renderer) {
  if (!cache[id]) {
    const t = loader.load(`assets/img/rotulo-${id}.webp`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
    cache[id] = t;
  }
  return cache[id];
}

export function setupScene(renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  scene.add(new THREE.HemisphereLight(0xfff1d8, 0x17201e, 0.5));
  const key = new THREE.DirectionalLight(0xfff0d6, 2.4);
  key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 6, bottom: -4, near: 0.5, far: 30 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd8c79a, 2.2); rim.position.set(-4, 3, -4); scene.add(rim);
  return scene;
}

// tampa: disco dourado com o monograma em relevo
let lidTopTex = null;
function lidTop() {
  if (lidTopTex) return lidTopTex;
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#777'; g.fillRect(0, 0, 512, 512);
  const [x, y, w] = MONO.viewBox.split(' ').map(Number);
  g.save(); g.translate(256, 256); const s = 300 / w; g.scale(s, s); g.translate(-(x + w / 2), -(y + w / 2));
  g.fillStyle = '#c8c8c8'; g.fill(new Path2D(MONO.d)); g.restore();
  lidTopTex = new THREE.CanvasTexture(c);
  return lidTopTex;
}

// vidro sem transmissão (mais estável em celulares): reflexos fortes e corpo quase transparente
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe8f0e8, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 1.4, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1 });
const goldMat = () => new THREE.MeshPhysicalMaterial({ color: 0xcdb98a, metalness: 1, roughness: 0.28, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 1.2 });

// textura da geleia: pedaços de fruta e sementes vistos pelo vidro
function jamTexture(hex) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'); const base = new THREE.Color(hex);
  g.fillStyle = `#${base.getHexString()}`; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) {
    const k = base.clone().offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.25);
    g.fillStyle = `#${k.getHexString()}`; g.globalAlpha = 0.25 + Math.random() * 0.5;
    g.beginPath(); g.ellipse(Math.random() * 512, Math.random() * 256, 2 + Math.random() * 14, 1 + Math.random() * 6, Math.random() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 0.7; g.fillStyle = 'rgba(20,10,5,.8)';
  for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(Math.random() * 512, Math.random() * 256, Math.random() * 1.6 + 0.4, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1);
  return t;
}
let ribTex = null;
function ribs() {
  if (ribTex) return ribTex;
  const c = document.createElement('canvas'); c.width = 512; c.height = 8; const g = c.getContext('2d');
  for (let x = 0; x < 512; x += 4) { g.fillStyle = x % 8 ? '#555' : '#bbb'; g.fillRect(x, 0, 4, 8); }
  ribTex = new THREE.CanvasTexture(c); ribTex.wrapS = THREE.RepeatWrapping; ribTex.repeat.set(4, 1);
  return ribTex;
}

/** Pote de 150 g como nas fotos da marca: baixo e largo, rótulo em faixa no meio, tampa dourada frisada. */
export const JAR = { R: 1, H: 1.6 };
export function createJar(flavor, renderer) {
  const jar = new THREE.Group();
  const { R, H } = JAR;
  const prof = [new THREE.Vector2(0.001, 0), new THREE.Vector2(R - 0.1, 0), new THREE.Vector2(R - 0.02, 0.04), new THREE.Vector2(R, 0.12), new THREE.Vector2(R, H - 0.14)];
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); prof.push(new THREE.Vector2(0.9 + (R - 0.9) * Math.cos(a), H - 0.14 + Math.sin(a) * 0.1)); }
  prof.push(new THREE.Vector2(0.9, H + 0.08));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), glassMat());
  glass.renderOrder = 2; jar.add(glass);

  const jamProf = [new THREE.Vector2(0.001, 0.05), new THREE.Vector2(R - 0.13, 0.05), new THREE.Vector2(R - 0.045, 0.14), new THREE.Vector2(R - 0.045, H - 0.18), new THREE.Vector2(0.86, H - 0.08), new THREE.Vector2(0.001, H - 0.06)];
  const jamMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: jamTexture(flavor.jam), roughness: 0.32, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.3 });
  const jam = new THREE.Mesh(new THREE.LatheGeometry(jamProf, 64), jamMat);
  jar.add(jam);

  const LH = (2 * Math.PI * R) / (510.236 / 85.0394);
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTexture(flavor.id, renderer), roughness: 0.55, metalness: 0.05 });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, LH, 128, 1, true), labelMat);
  // de frente fica o painel “Geleia Artesanal” com a fruta, como nas fotos
  label.position.y = H * 0.47; label.rotation.y = -0.47 * Math.PI * 2;
  jar.add(label);

  const lid = new THREE.Group(); const lidY = H + 0.02; lid.position.y = lidY;
  const gm = goldMat();
  const sideMat = goldMat(); sideMat.bumpMap = ribs(); sideMat.bumpScale = 1.5;
  const side = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.3, 128, 1, true), sideMat);
  side.position.y = 0.15; side.castShadow = true; lid.add(side);
  const bevel = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 12, 128), gm);
  bevel.rotation.x = Math.PI / 2; bevel.position.y = 0.3; lid.add(bevel);
  const topMat = goldMat(); topMat.bumpMap = lidTop(); topMat.bumpScale = 2; topMat.roughnessMap = lidTop();
  const top = new THREE.Mesh(new THREE.CircleGeometry(R + 0.01, 96), topMat);
  top.rotation.x = -Math.PI / 2; top.position.y = 0.32; lid.add(top);
  const under = new THREE.Mesh(new THREE.CircleGeometry(R + 0.03, 64), new THREE.MeshStandardMaterial({ color: 0x8c7a52, metalness: 0.8, roughness: 0.4, side: THREE.DoubleSide }));
  under.rotation.x = Math.PI / 2; under.position.y = 0.0; lid.add(under);
  jar.add(lid);

  jar.userData = { lid, lidY, label, labelMat, jamMat, open: false, flavor };
  return jar;
}

export function setFlavor(jar, flavor, renderer) {
  jar.userData.labelMat.map = labelTexture(flavor.id, renderer);
  jar.userData.labelMat.needsUpdate = true;
  jar.userData.jamMat.map = jamTexture(flavor.jam); jar.userData.jamMat.needsUpdate = true;
  jar.userData.flavor = flavor;
}

export function toggleLid(jar, force) {
  const { lid, lidY } = jar.userData;
  const open = force ?? !jar.userData.open; jar.userData.open = open;
  const g = window.gsap;
  g.to(lid.position, { y: open ? lidY + 1 : lidY, x: open ? 0.5 : 0, duration: 1.1, ease: open ? 'power3.out' : 'power3.inOut' });
  g.to(lid.rotation, { y: open ? -Math.PI * 2 : 0, z: open ? -0.35 : 0, duration: 1.1, ease: 'power3.inOut' });
}
