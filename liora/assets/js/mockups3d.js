import * as THREE from 'three';
import { setupScene, createJar, toggleLid, JAR } from './jar3d.js';

// Cenas inspiradas nos posts da marca (@liora.artesanal).
export const SCENES = [
  { key: 'torre', title: 'Torre de sabores', text: 'Potes empilhados em equilíbrio, com as frutas de cada sabor no ar, sobre fundo creme e mármore. Clique para soltar e reempilhar. Arraste para girar.' },
  { key: 'maos', title: 'Quatro sabores amazônicos', text: 'A pilha 2×2 dos posts: cupuaçu, araçá-boi, pitaya e uva sobre o tecido oliva. Clique para levantar a fileira de cima.' },
  { key: 'mesa', title: 'Pote aberto', text: 'Tampa encostada, colher com geleia e frutas sobre o mármore. Clique para a colher mergulhar no pote.' },
];

const tl = new THREE.TextureLoader();
const fruitTex = {};
function fruit(id) {
  if (!fruitTex[id]) { const t = tl.load(`assets/img/fruta-${id}.webp`); t.colorSpace = THREE.SRGBColorSpace; fruitTex[id] = t; }
  return fruitTex[id];
}
function sprite(id, size, aspect = 0.55) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fruit(id), transparent: true, depthWrite: false }));
  s.scale.set(size, size * aspect, 1); return s;
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const marble = () => canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#efebe4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(${120 + Math.random() * 40},${118 + Math.random() * 30},${112 + Math.random() * 30},${0.12 + Math.random() * 0.25})`;
    g.lineWidth = 0.6 + Math.random() * 2.4; g.beginPath();
    let x = Math.random() * w; let y = 0; g.moveTo(x, y);
    while (y < h) { x += (Math.random() - 0.5) * 70; y += 20 + Math.random() * 40; g.lineTo(x, y); }
    g.stroke();
  }
});
const fabric = (hex) => canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(0, y, w, 1); }
  for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(x, 0, 1, h); }
});
const wallGrad = (a, b) => canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, w, h); });

export function initMockups(canvas, flavors, { onSelect }) {
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) throw new Error('WebGL indisponível');
  const F = Object.fromEntries(flavors.map((f) => [f.id, f]));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
  const scene = setupScene(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const target = new THREE.Vector3();

  const groups = [buildTower(), buildHands(), buildTable()];
  groups.forEach((g) => { g.root.visible = false; scene.add(g.root); g.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); });

  /* ---------- 1 · torre ---------- */
  function buildTower() {
    const root = new THREE.Group(); const spin = new THREE.Group(); root.add(spin);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ map: wallGrad('#f3ece2', '#e3d6c4') }));
    wall.position.set(0, 4, -6); root.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshStandardMaterial({ map: marble(), roughness: 0.25 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0; root.add(floor);
    const ids = ['cupuacu', 'morango', 'tangerina', 'abacaxi', 'uva'];
    const jars = ids.map((id, i) => {
      const j = createJar(F[id]); const h = JAR.H + 0.34;
      j.userData.rest = { x: (i % 2 ? 0.16 : -0.12) * (i ? 1 : 0), y: i * h, rz: (i ? (i % 2 ? -0.12 : 0.1) : 0), ry: i * 0.5 - 0.6 };
      j.userData.burst = { x: (i % 2 ? 1 : -1) * (0.6 + Math.random() * 0.8), y: i * (h + 0.9) + 0.4, rz: (Math.random() - 0.5) * 0.9 };
      spin.add(j); return j;
    });
    const fruits = [];
    const place = [['uva', -2.6, 8.2, 1.8], ['uva', 2.7, 8.6, 1.4], ['abacaxi', -3.0, 6.0, 2.0], ['abacaxi', 3.1, 5.6, 1.7], ['tangerina', -2.8, 4.1, 1.6], ['tangerina', 2.9, 3.6, 1.8], ['morango', -2.6, 2.2, 1.6], ['morango', 2.8, 1.8, 1.5], ['cupuacu', 2.4, 0.5, 1.3], ['araca', -2.5, 0.4, 1.2]];
    place.forEach(([id, x, y, s], k) => { const sp = sprite(id, s * 1.6); sp.position.set(x, y, (k % 3) - 1); sp.userData = { y, p: Math.random() * 6 }; spin.add(sp); fruits.push(sp); });
    let burst = false;
    const apply = (dur) => jars.forEach((j) => {
      const p = burst ? j.userData.burst : j.userData.rest;
      window.gsap.to(j.position, { x: p.x, y: p.y, duration: dur, ease: burst ? 'back.out(1.4)' : 'power3.inOut' });
      window.gsap.to(j.rotation, { z: p.rz, y: j.userData.rest.ry + (burst ? 0.6 : 0), duration: dur, ease: 'power3.inOut' });
    });
    return {
      root, spin, freeSpin: true, narrow: 0.95, cam: { pos: [0, 5.6, 25], target: [0, 5.0, 0] },
      reset() { burst = false; jars.forEach((j) => { const p = j.userData.rest; j.position.set(p.x, p.y, 0); j.rotation.set(0, p.ry, p.rz); }); },
      click() { burst = !burst; apply(1.2); },
      update(t) { fruits.forEach((f) => { f.position.y = f.userData.y + Math.sin(t * 0.8 + f.userData.p) * 0.15; f.material.rotation = Math.sin(t * 0.5 + f.userData.p) * 0.08; }); if (burst) jars.forEach((j, i) => { j.position.y = j.userData.burst.y + Math.sin(t + i) * 0.08; }); },
    };
  }

  /* ---------- 2 · mãos / pilha 2×2 ---------- */
  function buildHands() {
    const root = new THREE.Group(); const spin = new THREE.Group(); root.add(spin);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshStandardMaterial({ map: fabric('#6e6644'), roughness: 1 }));
    cloth.position.set(0, 2, -4); root.add(cloth);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.3, 64), new THREE.MeshStandardMaterial({ color: '#3c3a28', roughness: 0.9 }));
    base.position.y = -0.15; spin.add(base);
    spin.position.x = innerWidth > 900 ? 1.6 : 0; spin.position.y = innerWidth < 760 ? -0.6 : 0;
    const layout = [['cupuacu', -1.04, 0], ['araca', 1.04, 0], ['uva', -1.04, 1], ['pitaya', 1.04, 1]];
    const top = [];
    layout.forEach(([id, x, row]) => {
      const j = createJar(F[id]); j.position.set(x, row * (JAR.H + 0.36), 0); j.rotation.y = (Math.random() - 0.5) * 0.15;
      spin.add(j); if (row) top.push(j);
    });
    let up = false;
    return {
      root, spin, freeSpin: false, limit: 0.7, narrow: 1.45, cam: [0, 2.6, 15.5], camT: [0, 1.6, 0],
      reset() { up = false; top.forEach((j) => { j.position.y = JAR.H + 0.36; }); },
      click() { up = !up; top.forEach((j, i) => window.gsap.to(j.position, { y: JAR.H + 0.36 + (up ? 1.2 : 0), duration: 0.9, delay: i * 0.08, ease: up ? 'back.out(1.6)' : 'power3.inOut' })); },
    };
  }

  /* ---------- 3 · mesa / pote aberto ---------- */
  function buildTable() {
    const root = new THREE.Group(); const spin = new THREE.Group(); root.add(spin);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ map: wallGrad('#2a3328', '#17201e') }));
    wall.position.set(0, 4, -7); root.add(wall);
    const top = new THREE.Mesh(new THREE.BoxGeometry(30, 0.3, 44), new THREE.MeshStandardMaterial({ map: marble(), roughness: 0.2 }));
    top.position.set(0, -0.15, 12); root.add(top);
    const jar = createJar(F.morango); spin.add(jar);
    const lid = jar.userData.lid; jar.remove(lid); spin.add(lid);
    lid.position.set(1.9, 0.98, -0.3); lid.rotation.set(-0.15, 0, Math.PI / 2 - 0.25);
    const second = createJar(F.cupuacu); second.position.set(-2.4, 0, -1.4); second.rotation.y = 0.6; spin.add(second);
    // colher dourada com geleia
    const metal = new THREE.MeshPhysicalMaterial({ color: 0xcdb98a, metalness: 1, roughness: 0.22 });
    const spoon = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metal);
    bowl.scale.set(1, 0.45, 1.4); spoon.add(bowl);
    const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 2.2, 6, 12), metal);
    handle.rotation.x = Math.PI / 2 - 0.12; handle.position.set(0, 0.16, 1.55); spoon.add(handle);
    const dollop = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshPhysicalMaterial({ color: F.morango.jam, roughness: 0.2, clearcoat: 1 }));
    dollop.scale.set(1, 0.45, 1.3); dollop.position.y = 0.02; spoon.add(dollop);
    const rest = { x: 0.6, y: 0.1, z: 1.9, rx: 0, ry: -0.7 };
    spoon.position.set(rest.x, rest.y, rest.z); spoon.rotation.y = rest.ry; spin.add(spoon);
    [['morango', -1.1, 0.42, 1.7, 1.3], ['morango', 2.9, 0.42, 1.0, 1.1], ['cupuacu', -3.6, 0.45, 0.4, 1.4]].forEach(([id, x, y, z, s]) => { const sp = sprite(id, s * 1.5); sp.position.set(x, y, z); spin.add(sp); });
    let dip = false;
    return {
      root, spin, freeSpin: false, limit: 0.9, narrow: 1.7, cam: [0, 4.6, 13], camT: [0, 0.5, 0],
      reset() { dip = false; spoon.position.set(rest.x, rest.y, rest.z); spoon.rotation.set(0, rest.ry, 0); },
      click() {
        dip = !dip;
        window.gsap.to(spoon.position, dip ? { x: 0, y: 1.25, z: 0.1, duration: 1, ease: 'power3.inOut' } : { ...rest, duration: 1, ease: 'power3.inOut' });
        window.gsap.to(spoon.rotation, { x: dip ? -1.05 : 0, y: dip ? 0 : rest.ry, duration: 1, ease: 'power3.inOut' });
      },
    };
  }

  /* ---------- seleção e interação ---------- */
  let current = -1;
  function select(i) {
    if (i === current) return;
    if (current >= 0) groups[current].root.visible = false;
    current = i; const g = groups[i];
    g.reset(); g.root.visible = true; g.spin.rotation.set(0, 0, 0);
    const pos = g.cam.pos || g.cam; const tgt = g.cam.target || g.camT;
    const narrow = camera.aspect < 1;
    camera.position.set(pos[0], pos[1] * (narrow ? 1.25 : 1), pos[2] * (narrow ? g.narrow : 1)); target.set(...tgt);
    window.gsap.from(g.spin.rotation, { y: -0.9, duration: 1.4, ease: 'expo.out' });
    window.gsap.from(g.spin.scale, { x: 0.85, y: 0.85, z: 0.85, duration: 1.2, ease: 'expo.out' });
    onSelect?.(i, SCENES[i]);
  }
  const drag = { down: false, x: 0, moved: 0, v: 0 };
  canvas.addEventListener('pointerdown', (e) => { drag.down = true; drag.x = e.clientX; drag.moved = 0; });
  addEventListener('pointermove', (e) => { if (!drag.down) return; const dx = e.clientX - drag.x; drag.x = e.clientX; drag.moved += Math.abs(dx); drag.v = dx * 0.006; });
  addEventListener('pointerup', (e) => { if (drag.down && drag.moved < 6 && e.target === canvas) groups[current]?.click(); drag.down = false; });

  function layout() { const w = canvas.clientWidth; const h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 760 ? 40 : 30; camera.updateProjectionMatrix(); if (current >= 0) { const c = current; current = -1; select(c); } }
  layout(); addEventListener('resize', layout);

  let active = false; const clock = new THREE.Clock();
  (function frame() {
    requestAnimationFrame(frame); clock.getDelta();
    if (!active || document.hidden || current < 0) return;
    const t = clock.elapsedTime; const g = groups[current];
    if (!drag.down) drag.v *= 0.93;
    if (g.freeSpin) g.spin.rotation.y += drag.v + (drag.down ? 0 : 0.002);
    else { g.spin.rotation.y = THREE.MathUtils.clamp(g.spin.rotation.y + drag.v, -g.limit, g.limit); if (!drag.down) g.spin.rotation.y *= 0.985; }
    g.update?.(t);
    camera.lookAt(target);
    renderer.render(scene, camera);
  })();
  select(0);
  return { select, setActive(v) { active = v; } };
}
