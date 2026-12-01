import * as THREE from 'three';
import { setupScene, createJar, toggleLid } from './jar3d.js';

export function initShelf(canvas, flavors, onInfo) {
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) throw new Error('WebGL indisponível');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
  const scene = setupScene(renderer);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const rig = new THREE.Group(); scene.add(rig);

  // fundo de damasco e prateleira de madeira escura
  const tl = new THREE.TextureLoader();
  const dm = tl.load('assets/img/damasco.webp'); dm.colorSpace = THREE.SRGBColorSpace; dm.wrapS = dm.wrapT = THREE.RepeatWrapping; dm.repeat.set(3, 2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), new THREE.MeshStandardMaterial({ map: dm, roughness: 0.95 }));
  wall.position.set(0, 3, -2.6); rig.add(wall);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 64); grad.addColorStop(0, '#5b3d26'); grad.addColorStop(1, '#3a2617'); g.fillStyle = grad; g.fillRect(0, 0, 1024, 64);
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(20,10,4,${Math.random() * 0.3})`; g.lineWidth = Math.random() * 2; g.beginPath(); const y = Math.random() * 64; g.moveTo(0, y); g.bezierCurveTo(300, y + 4, 700, y - 4, 1024, y); g.stroke(); }
  const wood = new THREE.CanvasTexture(c); wood.colorSpace = THREE.SRGBColorSpace;
  const plank = new THREE.Mesh(new THREE.BoxGeometry(24, 0.35, 3.6), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.6 }));
  plank.position.set(0, -0.18, 0); plank.receiveShadow = true; rig.add(plank);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(24, 0.05, 0.05), new THREE.MeshPhysicalMaterial({ color: 0xcdb98a, metalness: 1, roughness: 0.3 }));
  edge.position.set(0, 0, 1.8); rig.add(edge);

  const jars = flavors.map((f, i) => {
    const j = createJar(f, renderer);
    j.position.x = (i - (flavors.length - 1) / 2) * 2.55;
    j.rotation.y = (Math.random() - 0.5) * 0.4;
    j.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    j.userData.baseY = 0; j.userData.lift = 0; j.userData.index = i;
    rig.add(j); return j;
  });
  const spot = new THREE.SpotLight(0xffe6b8, 0, 9, 0.45, 0.6, 1.2); spot.position.set(0, 6, 3); rig.add(spot, spot.target);

  const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
  let hover = null; const drag = { down: false, x: 0, moved: 0 }; let yaw = 0; let vyaw = 0; let pan = 0; let panMax = 0;
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(jars, true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !jars.includes(o)) o = o.parent; return o;
  };
  const setHover = (j) => {
    if (j === hover) return; hover = j;
    onInfo(j ? j.userData.flavor : null, j?.userData.open);
    if (j) { spot.target.position.copy(j.position); spot.position.set(j.position.x, 6, 3); window.gsap.to(spot, { intensity: 40, duration: 0.5 }); }
    else window.gsap.to(spot, { intensity: 0, duration: 0.5 });
  };
  canvas.addEventListener('pointermove', (e) => {
    if (drag.down) { const dx = e.clientX - drag.x; drag.x = e.clientX; drag.moved += Math.abs(dx); if (panMax > 0) pan = THREE.MathUtils.clamp(pan - dx * 0.02, -panMax, panMax); else vyaw = dx * 0.0025; return; }
    setHover(pick(e));
  });
  canvas.addEventListener('pointerdown', (e) => { drag.down = true; drag.x = e.clientX; drag.moved = 0; });
  addEventListener('pointerup', (e) => {
    if (!drag.down) return; drag.down = false;
    if (drag.moved < 6 && e.target === canvas) { const j = pick(e); if (j) { setHover(j); toggleLid(j); onInfo(j.userData.flavor, j.userData.open); } }
  });
  canvas.addEventListener('pointerleave', () => { if (!drag.down) setHover(null); });

  function layout() {
    const w = canvas.clientWidth; const h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // enquadra os 7 potes na largura
    const width = camera.aspect < 1 ? 7.5 : 19; panMax = Math.max(0, (17.5 - width) / 2); pan = THREE.MathUtils.clamp(pan, -panMax, panMax); const dist = (width / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.aspect;
    camera.position.set(0, 2.4 + Math.max(0, dist * 0.06), Math.max(camera.aspect < 1 ? 9 : 12, dist + 2));
    camera.lookAt(0, 1.1, 0);
    camera.updateProjectionMatrix();
  }
  layout(); addEventListener('resize', layout);

  let active = false; const clock = new THREE.Clock();
  (function frame() {
    requestAnimationFrame(frame);
    clock.getDelta(); if (!active || document.hidden) return;
    const t = clock.elapsedTime;
    if (!drag.down) { vyaw *= 0.92; yaw += (0 - yaw) * 0.02; }
    yaw = THREE.MathUtils.clamp(yaw + vyaw, -0.45, 0.45);
    rig.rotation.y = yaw;
    rig.position.x += (-pan - rig.position.x) * 0.12;
    jars.forEach((j) => {
      const target = j === hover ? 0.35 : 0;
      j.userData.lift += (target - j.userData.lift) * 0.12;
      j.position.y = j.userData.lift;
      if (j === hover) j.rotation.y += 0.01; else j.rotation.y += Math.sin(t * 0.4 + j.userData.index) * 0.0008;
    });
    renderer.render(scene, camera);
  })();
  return { setActive(v) { active = v; } };
}
