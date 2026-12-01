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
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xe8f0e8, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1 });
const goldMat = () => new THREE.MeshPhysicalMaterial({ color: 0xcdb98a, metalness: 1, roughness: 0.28, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 1.2 });

/** Pote de 150 g: vidro, geleia, rótulo envolvente e tampa dourada. */
export function createJar(flavor, renderer) {
  const jar = new THREE.Group();
  const R = 1; const H = 2.05;
  const prof = [];
  prof.push(new THREE.Vector2(0.001, 0), new THREE.Vector2(R - 0.12, 0), new THREE.Vector2(R - 0.02, 0.05), new THREE.Vector2(R, 0.16));
  prof.push(new THREE.Vector2(R, H - 0.12));
  for (let i = 1; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); prof.push(new THREE.Vector2(0.86 + (R - 0.86) * Math.cos(a), H - 0.12 + Math.sin(a) * 0.14)); }
  prof.push(new THREE.Vector2(0.86, H + 0.2));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), glassMat());
  glass.renderOrder = 2; jar.add(glass);

  const jamProf = prof.slice(0, 5).map((v) => new THREE.Vector2(Math.max(0.001, v.x - 0.05), v.y + 0.04));
  jamProf[jamProf.length - 1].y = H - 0.22;
  jamProf.push(new THREE.Vector2(0.001, H - 0.2));
  const jamMat = new THREE.MeshPhysicalMaterial({ color: flavor.jam, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.45 });
  const jam = new THREE.Mesh(new THREE.LatheGeometry(jamProf, 64), jamMat);
  jar.add(jam);

  const LH = (2 * Math.PI * R) / (510.236 / 85.0394);
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTexture(flavor.id, renderer), roughness: 0.55, metalness: 0.05 });
  const label = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, LH, 128, 1, true), labelMat);
  label.position.y = 0.2 + LH / 2; label.rotation.y = -0.31 * Math.PI * 2;
  jar.add(label);

  const lid = new THREE.Group(); lid.position.y = H + 0.08;
  const gm = goldMat();
  const ridges = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.36, 120, 1, false), gm);
  ridges.position.y = 0.16; ridges.castShadow = true; lid.add(ridges);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.04, 16, 120), gm);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.34; lid.add(rim);
  const topMat = goldMat(); topMat.bumpMap = lidTop(); topMat.bumpScale = 3; topMat.roughnessMap = lidTop();
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.9, 96), topMat);
  top.rotation.x = -Math.PI / 2; top.position.y = 0.345; lid.add(top);
  jar.add(lid);

  jar.userData = { lid, label, labelMat, jamMat, open: false, flavor };
  return jar;
}

export function setFlavor(jar, flavor, renderer) {
  jar.userData.labelMat.map = labelTexture(flavor.id, renderer);
  jar.userData.labelMat.needsUpdate = true;
  jar.userData.jamMat.color.set(flavor.jam);
  jar.userData.flavor = flavor;
}

export function toggleLid(jar, force) {
  const { lid } = jar.userData;
  const open = force ?? !jar.userData.open; jar.userData.open = open;
  const g = window.gsap;
  g.to(lid.position, { y: open ? 3.1 : 2.13, x: open ? 0.5 : 0, duration: 1.1, ease: open ? 'power3.out' : 'power3.inOut' });
  g.to(lid.rotation, { y: open ? -Math.PI * 2 : 0, z: open ? -0.35 : 0, duration: 1.1, ease: 'power3.inOut' });
}
