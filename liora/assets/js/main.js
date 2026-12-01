import { MONO, WORD, LOGO_VIEWBOX } from './brand.js';
import { FLAVORS } from './flavors.js';

const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
document.documentElement.classList.add('js');

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(pointer: coarse)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';

/* ---------- logos (vetores dos rótulos) ---------- */
const svg = (vb, inner, extra = '') => `<svg xmlns="${NS}" viewBox="${vb}" ${extra} aria-hidden="true">${inner}</svg>`;
const LOGOS = {
  full: () => svg(LOGO_VIEWBOX, `<path fill="currentColor" d="${MONO.d}"/><path fill="currentColor" d="${WORD.d}"/>`),
  mono: () => svg(MONO.viewBox, `<path fill="currentColor" d="${MONO.d}"/>`),
};
$$('[data-logo]').forEach((el) => { el.innerHTML = LOGOS[el.dataset.logo](); });
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="lioraGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0e4d6"/><stop offset=".35" stop-color="#beb49b"/><stop offset=".65" stop-color="#e1d7bb"/><stop offset="1" stop-color="#cdc9a9"/></linearGradient></defs></svg>`);
const subpaths = (d) => d.split(/(?=M )/).map((s) => s.trim()).filter((s) => s.length > 40);

/* ---------- rolagem suave ---------- */
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ duration: 1.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}
const nav = $('.nav');
function closeMenu() { nav.classList.remove('is-open'); document.documentElement.style.overflow = ''; lenis?.start(); }
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const t = $(a.getAttribute('href')); if (!t) return;
  e.preventDefault(); closeMenu();
  lenis ? lenis.scrollTo(t, { duration: 1.6 }) : t.scrollIntoView();
}));
$('.nav__menu').addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  $('.nav__menu').setAttribute('aria-expanded', open);
  document.documentElement.style.overflow = open ? 'hidden' : '';
  open ? lenis?.stop() : lenis?.start();
});
ScrollTrigger.create({ start: 80, onToggle: (s) => nav.classList.toggle('is-scrolled', s.isActive) });
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  if (!nav.classList.contains('is-open')) nav.classList.toggle('is-hidden', y > lastY && y > 400);
  lastY = y;
}, { passive: true });
['conceito', 'marca', 'sabores', 'rotulo', 'mockups', 'prateleira'].forEach((id, i, arr) => {
  const link = $(`.nav__links a[href="#${id}"]`);
  ScrollTrigger.create({ trigger: `#${id}`, endTrigger: arr[i + 1] ? `#${arr[i + 1]}` : '#creditos', start: 'top 50%', end: 'top 50%', onToggle: (s) => link.classList.toggle('is-active', s.isActive) });
});
gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

/* ---------- cursor ---------- */
const pointer = { nx: 0, ny: 0 };
addEventListener('pointermove', (e) => { pointer.nx = (e.clientX / innerWidth) * 2 - 1; pointer.ny = (e.clientY / innerHeight) * 2 - 1; });
if (fine) {
  const cur = $('.cursor'); const label = $('.cursor__label');
  const dx = gsap.quickTo('.cursor__dot', 'x', { duration: 0.08 }); const dy = gsap.quickTo('.cursor__dot', 'y', { duration: 0.08 });
  const rx = gsap.quickTo('.cursor__ring', 'x', { duration: 0.45, ease: 'power3' }); const ry = gsap.quickTo('.cursor__ring', 'y', { duration: 0.45, ease: 'power3' });
  addEventListener('pointermove', (e) => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
  const sel = 'a, button, [data-cursor], [data-tilt], canvas, .fcard';
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest(sel); if (!t) return;
    const txt = t.closest('[data-cursor]')?.dataset.cursor ?? '';
    label.textContent = txt; cur.classList.add('is-hover'); cur.classList.toggle('no-label', !txt);
  });
  document.addEventListener('pointerout', (e) => { const t = e.target.closest(sel); if (t && !t.contains(e.relatedTarget)) cur.classList.remove('is-hover'); });
}

/* ---------- texto ---------- */
const splits = $$('[data-split]').map((el) => {
  const txt = el.textContent.trim(); el.setAttribute('aria-label', txt);
  el.innerHTML = txt.split(/\s+/).map((w) => `<span class="split-line" aria-hidden="true"><span>${w}</span></span>`).join(' ');
  return { el, words: $$('.split-line > span', el) };
});
$$('[data-words]').forEach((el) => { el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' '); });

/* ---------- toast ---------- */
const toast = $('#toast'); let tt;
function showToast(t) { toast.textContent = t; toast.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('is-on'), 1800); }

/* ---------- loader ---------- */
const loaderMark = $('#loaderMark');
loaderMark.innerHTML = svg(MONO.viewBox, subpaths(MONO.d).map((d) => `<path class="stroke" d="${d}"/>`).join('') + `<path class="full" d="${MONO.d}"/>`);
const strokes = $$('path.stroke', loaderMark);
strokes.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
const loadTl = gsap.timeline()
  .to(strokes, { strokeDashoffset: 0, duration: reduce ? 0.01 : 1.5, ease: 'power2.inOut', stagger: { amount: 0.6 } })
  .to('.loader__word', { opacity: 1, letterSpacing: '.36em', duration: 0.8 }, '-=0.6');

/* ---------- hero 3D ---------- */
let current = 3; // morango
const hero = $('.hero');
const picker = $('#heroPicker');
picker.innerHTML = FLAVORS.map((f, i) => `<button role="radio" aria-checked="${i === current}" class="${i === current ? 'is-active' : ''}" style="--c:${f.band}" aria-label="${f.name}" data-i="${i}"></button>`).join('');
let heroApi = null;
function pickFlavor(i) {
  if (i === current && heroApi) return;
  current = i; const f = FLAVORS[i];
  $$('button', picker).forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-checked', k === i); });
  hero.style.setProperty('--flavor', f.band);
  $('#heroFlavorIdx').textContent = String(i + 1).padStart(2, '0');
  $('#heroFlavorName').textContent = f.name;
  const front = $('#heroFruit'); const back = $('#heroFruitBack');
  gsap.to([front, back], { opacity: 0, y: 30, duration: 0.35, ease: 'power2.in', onComplete: () => {
    front.src = back.src = `assets/img/fruta-${f.id}.webp`;
    gsap.to(front, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out' });
    gsap.to(back, { opacity: 0.38, y: 0, duration: 1.2, ease: 'expo.out' });
  } });
  heroApi?.setFlavor(f);
}
picker.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pickFlavor(+b.dataset.i); });

const ready = Promise.all([new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))), document.fonts?.ready]);
ready.then(async () => {
  try { heroApi = await import('./hero3d.js').then((m) => m.initHero($('#heroCanvas'), pointer, FLAVORS[current])); }
  catch (err) { console.warn('3D indisponível', err); hero.classList.add('hero--nogl'); }
  loadTl.then(() => {
    gsap.timeline({ onComplete: () => { $('#loader').remove(); document.body.classList.remove('is-loading'); lenis?.start(); } })
      .to('#loaderMark path.full', { opacity: 1, duration: 0.5 })
      .to(strokes, { opacity: 0, duration: 0.4 }, '<')
      .to('#loader', { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '+=0.3')
      .add(intro, '-=0.6');
  });
});
function intro() {
  heroApi?.intro();
  const h = splits.find((s) => s.el.classList.contains('hero__title'));
  gsap.fromTo(h.words, { yPercent: 110 }, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.06 });
  gsap.to('.hero .reveal', { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12, delay: 0.3 });
  gsap.from('.hf img', { opacity: 0, y: 60, scale: 0.9, duration: 1.6, ease: 'expo.out', stagger: 0.1 });
}
// paralaxe do hero (mouse + rolagem)
if (!reduce) {
  gsap.ticker.add(() => {
    gsap.set('#hfFront', { x: pointer.nx * -26, y: pointer.ny * -16 });
    gsap.set('#hfBack', { x: pointer.nx * 14, y: pointer.ny * 10 });
    gsap.set('.hero__damask', { x: pointer.nx * 8, y: pointer.ny * 6 });
  });
}
gsap.to('.hero__content', { y: -100, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero__fruits', { yPercent: 30, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', onUpdate: (s) => heroApi?.setScroll(s.progress) });

/* ---------- revelações ---------- */
splits.forEach(({ el, words }) => {
  if (el.classList.contains('hero__title')) return;
  gsap.fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
});
$$('.reveal').forEach((el) => { if (el.closest('.hero')) return; gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }); });
gsap.to('.concept__text .w', { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.concept__text', start: 'top 80%', end: 'bottom 50%', scrub: true } });
gsap.from('.pillar', { y: 80, opacity: 0, rotationX: -20, duration: 1.3, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.pillars', start: 'top 85%', once: true } });
gsap.from('.sig', { y: 60, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.system', start: 'top 80%', once: true } });

/* ---------- tilt ---------- */
if (fine && !reduce) {
  $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width; const py = (e.clientY - r.top) / r.height;
      gsap.to(el, { rotationY: (px - 0.5) * 16, rotationX: -(py - 0.5) * 16, transformPerspective: 1000, duration: 0.6, ease: 'power3.out' });
      el.style.setProperty('--gx', `${px * 100}%`); el.style.setProperty('--gy', `${py * 100}%`);
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { rotationX: 0, rotationY: 0, duration: 1.2, ease: 'elastic.out(1,.5)' }));
  });
}

/* ---------- construção do logo ---------- */
(function build() {
  const host = $('#buildLogo');
  const parts = subpaths(MONO.d);
  // ordena por área: letra (menor, central) → ornamentos → aros (maiores)
  const box = (d) => { const n = d.match(/-?\d+\.?\d*/g).map(Number); const xs = n.filter((_, i) => !(i % 2)); const ys = n.filter((_, i) => i % 2); return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2 }; };
  const info = parts.map((d, i) => ({ d, i, ...box(d) }));
  const C = { x: 51.8, y: 26.7 };
  const rings = info.filter((p) => p.w > 30);
  const letter = info.filter((p) => p.w <= 30 && Math.hypot(p.cx - C.x, p.cy - C.y) < 4 && p.w < 12);
  const orn = info.filter((p) => !rings.includes(p) && !letter.includes(p));
  host.innerHTML = svg(LOGO_VIEWBOX, `
    <circle class="b-guide b-g1" cx="51.8" cy="26.7" r="21"/><line class="b-guide b-g2" x1="28" x2="76" y1="26.7" y2="26.7"/><line class="b-guide b-g3" x1="51.8" x2="51.8" y1="4" y2="50"/>
    ${letter.map((p) => `<path class="b-stroke b-l" d="${p.d}"/>`).join('')}
    ${orn.map((p) => `<path class="b-stroke b-o" d="${p.d}"/>`).join('')}
    ${rings.map((p) => `<path class="b-stroke b-r" d="${p.d}"/>`).join('')}
    <path class="b-fill b-mono" d="${MONO.d}"/>
    <clipPath id="wordClip"><rect class="b-clip" x="26" y="47" width="0" height="30"/></clipPath>
    <g clip-path="url(#wordClip)"><path class="b-fill" d="${WORD.d}"/></g>`);
  const q = (s) => $$(s, host);
  [...q('.b-stroke')].forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
  gsap.set(q('.b-mono'), { opacity: 0 }); gsap.set(q('.b-guide'), { opacity: 0 });
  gsap.set(host, { y: 60, scale: 1.25 });
  const steps = $$('.tale__step'); let cur = 0;
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
    trigger: '.build', start: 'top top', end: () => `+=${innerHeight * 3.6}`, pin: '.build__pin', scrub: 0.8,
    onUpdate: (s) => { const i = Math.min(3, Math.floor(s.progress * 4 * 0.9999)); if (i !== cur) { cur = i; steps.forEach((el, k) => el.classList.toggle('is-active', k === i)); } gsap.set('.build__bar span', { scaleX: s.progress }); },
  } });
  tl.to(q('.b-guide'), { opacity: 1, duration: 0.3 }, 0)
    .to(q('.b-l'), { strokeDashoffset: 0, duration: 0.7 }, 0.1)
    .to(q('.b-o'), { strokeDashoffset: 0, duration: 1.2, stagger: { amount: 0.6 } }, 1)
    .to(q('.b-guide'), { opacity: 0, duration: 0.3 }, 1.6)
    .to(q('.b-r'), { strokeDashoffset: 0, duration: 0.8, stagger: 0.15 }, 2.05)
    .to(q('.b-mono'), { opacity: 1, duration: 0.5 }, 2.7)
    .to(q('.b-stroke'), { opacity: 0, duration: 0.4 }, 2.9)
    .to(host, { y: 0, scale: 1, duration: 0.6 }, 3.05)
    .to(q('.b-clip'), { attr: { width: 52 }, duration: 0.7 }, 3.25)
    .to({}, { duration: 0.2 });
})();

/* ---------- paleta ---------- */
$('#flavorColors').innerHTML = FLAVORS.map((f) => `<button class="chip" style="--c:${f.band};--t:#f0e4d6" data-hex="${f.band.toUpperCase()}"><img src="assets/img/fruta-${f.id}.webp" alt="" loading="lazy"><b>${f.name}</b><span>${f.band.toUpperCase()}</span></button>`).join('');
$$('.chip').forEach((c) => c.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(c.dataset.hex); showToast(`${c.dataset.hex} copiado`); } catch { showToast(c.dataset.hex); }
}));
gsap.from('.flavor-colors .chip', { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: '.flavor-colors', start: 'top 88%', once: true } });

/* ---------- sabores (rolagem horizontal) ---------- */
(function flavors() {
  const track = $('#flavorTrack');
  track.innerHTML = FLAVORS.map((f, i) => `<article class="fcard" style="--c:${f.band}" data-i="${i}">
    <span class="fcard__tag">${f.tag}</span><span class="fcard__n">${String(i + 1).padStart(2, '0')}</span>
    <img class="fcard__fruit" src="assets/img/fruta-${f.id}.webp" alt="${f.name}" loading="lazy">
    <div class="fcard__band"><b>${f.name}</b>${f.sub ? `<small>${f.sub}</small>` : ''}</div>
    <p>${f.text}</p></article>`).join('');
  const bg = $('.flavors__bg');
  const dist = () => Math.max(0, track.scrollWidth - innerWidth);
  const cards = $$('.fcard', track);
  const tween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: {
    trigger: '.flavors', start: 'top top', end: () => `+=${dist() + innerHeight * 0.3}`, pin: '.flavors__pin', scrub: 1, invalidateOnRefresh: true,
    onUpdate: (s) => { const i = Math.min(cards.length - 1, Math.round(s.progress * (cards.length - 1))); bg.style.setProperty('--flavor', FLAVORS[i].band); },
  } });
  cards.forEach((c) => {
    gsap.fromTo($('.fcard__fruit', c), { xPercent: 12, rotate: 6 }, { xPercent: -12, rotate: -4, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
    c.addEventListener('click', () => { pickFlavor(+c.dataset.i); lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo(0, 0); });
    c.dataset.cursor = 'ver no pote';
  });
})();

/* ---------- rótulo ---------- */
(function label() {
  const tabs = $('#labelTabs'); const pic = $('#labelPic'); const tip = $('#labelTip');
  tabs.innerHTML = FLAVORS.map((f, i) => `<button role="tab" data-i="${i}" class="${i === 3 ? 'is-active' : ''}">${f.name}</button>`).join('');
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', tabs).forEach((x) => x.classList.toggle('is-active', x === b));
    const f = FLAVORS[+b.dataset.i];
    gsap.to(pic, { opacity: 0, duration: 0.2, onComplete: () => { pic.src = `assets/img/rotulo-${f.id}.webp`; pic.alt = `Rótulo LIORA de geleia de ${f.name.toLowerCase()}`; gsap.to(pic, { opacity: 1, duration: 0.5 }); } });
  });
  $$('.hot').forEach((h) => {
    const show = () => { $$('.hot').forEach((x) => x.classList.toggle('is-active', x === h)); tip.textContent = h.dataset.tip; };
    h.addEventListener('mouseenter', show); h.addEventListener('focus', show); h.addEventListener('click', show);
  });
  gsap.from('.label-img', { y: 60, opacity: 0, rotationX: 18, transformPerspective: 1200, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.label-img', start: 'top 85%', once: true } });
})();

/* ---------- tipografia ---------- */
$('#typeTester').addEventListener('input', (e) => { if (e.target.textContent.length > 24) e.target.textContent = e.target.textContent.slice(0, 24); });

/* ---------- mockups 3D (sob demanda) ---------- */
const mockSec = $('#mockups'); let mockApi = null; let mockLoading = false;
new IntersectionObserver(async ([en]) => {
  if (en.isIntersecting && !mockApi && !mockLoading) {
    mockLoading = true;
    try {
      mockApi = await import('./mockups3d.js').then((m) => m.initMockups($('#mockCanvas'), FLAVORS, {
        onSelect: (i, sc) => {
          $$('#mockTabs button').forEach((b, k) => b.classList.toggle('is-active', k === i));
          $('#mockCaption').innerHTML = `<b>${sc.title}</b><span>${sc.text}</span>`;
          gsap.fromTo('#mockCaption', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' });
        },
      }));
    } catch (err) { console.warn(err); mockSec.classList.add('mock--nogl'); }
  }
  mockApi?.setActive(en.isIntersecting);
}, { rootMargin: '300px 0px' }).observe(mockSec);
$$('#mockTabs button').forEach((b) => b.addEventListener('click', () => mockApi?.select(+b.dataset.i)));

/* ---------- prateleira 3D (sob demanda) ---------- */
const shelfIdle = fine ? '<b>Passe o mouse num pote</b><span>Clique para abrir a tampa. Arraste para girar a prateleira.</span>' : '<b>Toque num pote</b><span>A tampa abre. Arraste para ver os outros sabores.</span>';
if (!fine) $('#shelfInfo').innerHTML = shelfIdle;
const shelf = $('#prateleira'); let shelfApi = null; let loading = false;
new IntersectionObserver(async ([en]) => {
  if (en.isIntersecting && !shelfApi && !loading) {
    loading = true;
    try {
      shelfApi = await import('./shelf3d.js').then((m) => m.initShelf($('#shelfCanvas'), FLAVORS, (f, open) => {
        const info = $('#shelfInfo');
        info.innerHTML = f ? `<b>${f.name}${f.sub ? ` <small style="font-size:.6em">${f.sub}</small>` : ''}</b><span>${f.text}${open ? ' Tampa aberta.' : ''}</span>` : shelfIdle;
      }));
    } catch (err) { console.warn(err); shelf.classList.add('shelf--nogl'); }
  }
  shelfApi?.setActive(en.isIntersecting);
}, { rootMargin: '300px 0px' }).observe(shelf);

ScrollTrigger.sort();
addEventListener('load', () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
