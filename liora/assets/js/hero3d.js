import * as THREE from 'three';
import { setupScene, createJar, setFlavor, toggleLid } from './jar3d.js';

export function initHero(canvas, pointer, flavor) {
  if (!(canvas.getContext('webgl2') || canvas.getContext('webgl'))) throw new Error('WebGL indisponível');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.5 : 2));
  const scene = setupScene(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 1.4, 11);

  const stage = new THREE.Group(); scene.add(stage);
  const jar = createJar(flavor, renderer);
  jar.position.y = -1.1;
  stage.add(jar);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.35 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -1.1; shadow.receiveShadow = true; stage.add(shadow);
  const glow = new THREE.PointLight(new THREE.Color(flavor.band), 14, 8, 1.6); glow.position.set(-1.6, 0.6, 2.4); scene.add(glow);

  // partículas douradas com profundidade de campo
  const N = innerWidth < 760 ? 140 : 320;
  const pos = new Float32Array(N * 3); const seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 10 - 1], i * 3); seed[i] = Math.random(); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float seed; uniform float uTime; uniform float uPx; varying float vB; varying float vA;
      void main(){ vec3 p = position; p.y += mod(uTime*(0.06+seed*0.1)+seed*9.0, 9.0) - 4.5; p.x += sin(uTime*0.3+seed*20.0)*0.2;
        vec4 mv = modelViewMatrix*vec4(p,1.0); float d = -mv.z; vB = clamp(abs(d-11.0)/5.0,0.0,1.0);
        vA = mix(0.8,0.15,vB)*(0.5+0.5*sin(uTime*(0.6+seed)+seed*30.0));
        gl_PointSize = (2.0+seed*3.0+vB*22.0)*uPx*(10.0/d); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `varying float vB; varying float vA; void main(){ float d = length(gl_PointCoord-0.5)*2.0; float a = 1.0-smoothstep(1.0-mix(0.15,0.9,vB),1.0,d); gl_FragColor = vec4(0.94,0.86,0.68,a*vA); }` });
  scene.add(new THREE.Points(pg, pm));

  const state = { rot: 0, vrot: 0.004, drag: false, lx: 0, moved: 0, scroll: 0, intro: 0 };
  canvas.addEventListener('pointerdown', (e) => { state.drag = true; state.lx = e.clientX; state.moved = 0; });
  addEventListener('pointermove', (e) => { if (!state.drag) return; const dx = e.clientX - state.lx; state.lx = e.clientX; state.moved += Math.abs(dx); state.vrot = dx * 0.006; });
  addEventListener('pointerup', () => { if (state.drag && state.moved < 6) toggleLid(jar); state.drag = false; });

  function layout() {
    const w = canvas.clientWidth; const h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const mobile = w < 760;
    stage.position.set(mobile ? 0.25 : 2.2 * Math.min(1.2, camera.aspect / 1.6), mobile ? 1.55 : 0, 0);
    stage.scale.setScalar(mobile ? 0.5 : 1);
  }
  layout(); addEventListener('resize', layout);

  let visible = true; new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  const clock = new THREE.Clock();
  (function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible || document.hidden) return;
    const t = clock.elapsedTime;
    if (!state.drag) state.vrot += (0.004 - state.vrot) * 0.02;
    state.rot += state.vrot;
    jar.rotation.y = state.rot;
    stage.rotation.x += ((pointer.ny || 0) * 0.12 + state.scroll * 0.5 - stage.rotation.x) * 0.05;
    stage.rotation.z += (-(pointer.nx || 0) * 0.05 - stage.rotation.z) * 0.05;
    jar.position.y = -1.1 + Math.sin(t * 0.8) * 0.06 - (1 - state.intro) * 3;
    pm.uniforms.uTime.value = t;
    renderer.render(scene, camera);
    void dt;
  })();

  return {
    intro() { const o = { v: 0 }; window.gsap.to(o, { v: 1, duration: 2, ease: 'expo.out', onUpdate: () => { state.intro = o.v; } }); state.vrot = 0.2; },
    setScroll(p) { state.scroll = p; },
    setFlavor(f) {
      toggleLid(jar, false);
      state.vrot = 0.32; // um giro rápido; o rótulo troca no meio
      setTimeout(() => { setFlavor(jar, f, renderer); window.gsap.to(glow.color, { r: new THREE.Color(f.band).r, g: new THREE.Color(f.band).g, b: new THREE.Color(f.band).b, duration: 0.8 }); }, 260);
    },
  };
}
