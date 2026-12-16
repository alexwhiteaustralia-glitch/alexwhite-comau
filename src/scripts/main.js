import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fields = [];
let paused = false;

/* ---------- Noise (2D/3D simplex, compact) ---------- */
const perm = new Uint8Array(512);
{
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  let s = 1999;
  for (let i = 255; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
}
const G3 = [[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
function noise3(x, y, z) {
  const F3 = 1 / 3, G = 1 / 6;
  const s = (x + y + z) * F3;
  const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
  const t = (i + j + k) * G;
  const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
  let i1, j1, k1, i2, j2, k2;
  if (x0 >= y0) {
    if (y0 >= z0) { i1=1; j1=0; k1=0; i2=1; j2=1; k2=0; }
    else if (x0 >= z0) { i1=1; j1=0; k1=0; i2=1; j2=0; k2=1; }
    else { i1=0; j1=0; k1=1; i2=1; j2=0; k2=1; }
  } else {
    if (y0 < z0) { i1=0; j1=0; k1=1; i2=0; j2=1; k2=1; }
    else if (x0 < z0) { i1=0; j1=1; k1=0; i2=0; j2=1; k2=1; }
    else { i1=0; j1=1; k1=0; i2=1; j2=1; k2=0; }
  }
  const pts = [
    [x0, y0, z0, 0, 0, 0],
    [x0 - i1 + G, y0 - j1 + G, z0 - k1 + G, i1, j1, k1],
    [x0 - i2 + 2 * G, y0 - j2 + 2 * G, z0 - k2 + 2 * G, i2, j2, k2],
    [x0 - 1 + 3 * G, y0 - 1 + 3 * G, z0 - 1 + 3 * G, 1, 1, 1],
  ];
  const ii = i & 255, jj = j & 255, kk = k & 255;
  let n = 0;
  for (const [px, py, pz, a, b, c] of pts) {
    let tt = 0.6 - px * px - py * py - pz * pz;
    if (tt > 0) {
      const g = G3[perm[ii + a + perm[jj + b + perm[kk + c]]] % 12];
      tt *= tt;
      n += tt * tt * (g[0] * px + g[1] * py + g[2] * pz);
    }
  }
  return 32 * n;
}

/* ---------- Contour field: marching squares over drifting noise ---------- */
const PRESETS = {
  hero: { color: [44, 90, 105], alpha: 0.34, cell: 12, scale: 0.0022, levels: 14, speed: 0.022, pointer: true },
  land: { color: [221, 228, 223], alpha: 0.16, cell: 14, scale: 0.0016, levels: 11, speed: 0.012, pointer: false },
};

function contourField(canvas) {
  const cfg = PRESETS[canvas.dataset.contours];
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, cols = 0, rows = 0, field = new Float32Array(0);
  let dpr = 1, visible = true, running = false, t = Math.random() * 10;
  const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };

  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    cols = Math.ceil(w / cfg.cell) + 1;
    rows = Math.ceil(h / cfg.cell) + 1;
    field = new Float32Array(cols * rows);
    draw();
  }

  function sample() {
    const { cell, scale } = cfg;
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cell, py = y * cell;
        let v = noise3(px * scale, py * scale, t) * 0.75 + noise3(px * scale * 2.3, py * scale * 2.3, t * 1.4) * 0.25;
        if (cfg.pointer) {
          const dx = px - pointer.x, dy = py - pointer.y;
          v += 0.55 * Math.exp(-(dx * dx + dy * dy) / 26000);
        }
        field[y * cols + x] = v;
      }
    }
  }

  function draw() {
    sample();
    const { cell, levels, color, alpha } = cfg;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    for (let l = 0; l < levels; l++) {
      const iso = -0.9 + (1.8 * (l + 0.5)) / levels;
      const major = l % 4 === 1;
      ctx.strokeStyle = `rgba(${color[0]},${color[1]},${color[2]},${major ? alpha * 1.7 : alpha})`;
      ctx.lineWidth = major ? 1.4 : 1;
      ctx.beginPath();
      for (let y = 0; y < rows - 1; y++) {
        for (let x = 0; x < cols - 1; x++) {
          const a = field[y * cols + x], b = field[y * cols + x + 1];
          const c = field[(y + 1) * cols + x + 1], d = field[(y + 1) * cols + x];
          const idx = (a > iso) | ((b > iso) << 1) | ((c > iso) << 2) | ((d > iso) << 3);
          if (idx === 0 || idx === 15) continue;
          const x0 = x * cell, y0 = y * cell;
          const top = [x0 + cell * ((iso - a) / (b - a)), y0];
          const right = [x0 + cell, y0 + cell * ((iso - b) / (c - b))];
          const bottom = [x0 + cell * ((iso - d) / (c - d)), y0 + cell];
          const left = [x0, y0 + cell * ((iso - a) / (d - a))];
          const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
          switch (idx) {
            case 1: case 14: seg(left, top); break;
            case 2: case 13: seg(top, right); break;
            case 3: case 12: seg(left, right); break;
            case 4: case 11: seg(right, bottom); break;
            case 5: seg(left, top); seg(right, bottom); break;
            case 6: case 9: seg(top, bottom); break;
            case 7: case 8: seg(left, bottom); break;
            case 10: seg(top, right); seg(bottom, left); break;
          }
        }
      }
      ctx.stroke();
    }
  }

  let last = 0;
  function loop(now) {
    if (!visible || paused) { running = false; return; }
    const dt = Math.min((now - (last || now)) / 1000, 0.05);
    last = now;
    t += dt * cfg.speed * 4;
    draw();
    requestAnimationFrame(loop);
  }
  function start() {
    if (reduceMotion || paused || running) return;
    running = true; last = 0;
    requestAnimationFrame(loop);
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(canvas);

  if (cfg.pointer && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
    const host = canvas.parentElement;
    host.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - r.left; pointer.ty = e.clientY - r.top;
      if (pointer.x < -1000) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
    });
    host.addEventListener('pointerleave', () => { pointer.tx = -9999; pointer.ty = -9999; });
  }

  resize();
  start();
  fields.push({ start });
}

document.querySelectorAll('canvas[data-contours]').forEach(contourField);

/* ---------- Pause control ---------- */
const toggle = document.querySelector('.motion-toggle');
if (toggle) {
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', paused ? 'Play background animation' : 'Pause background animation');
    if (!paused) fields.forEach((f) => f.start());
  });
}

/* ---------- Header state ---------- */
const header = document.querySelector('.site-header');
const setHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
setHeader();
window.addEventListener('scroll', setHeader, { passive: true });

/* ---------- Typed prompts ---------- */
document.querySelectorAll('[data-type]').forEach((card) => {
  const out = card.querySelector('.typed');
  const text = out.dataset.text;
  if (reduceMotion) { out.textContent = text; card.classList.add('is-done'); return; }
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    card.classList.add('is-typing');
    let i = 0;
    const step = () => {
      i++;
      out.textContent = text.slice(0, i);
      if (i < text.length) setTimeout(step, text[i - 1] === ',' || text[i - 1] === '.' ? 220 : 26 + Math.random() * 30);
      else setTimeout(() => card.classList.replace('is-typing', 'is-done'), 1800);
    };
    setTimeout(step, 350);
  }, { threshold: 0.8 });
  io.observe(card);
});

/* ---------- Motion (skipped entirely under reduced motion) ---------- */
if (!reduceMotion) {
  const lenis = new Lenis({ lerp: 0.11, anchors: { offset: -80 } });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  document.fonts.ready.then(() => {
    // Hero: the one orchestrated entrance
    const title = document.querySelector('[data-split]');
    const split = SplitText.create(title, { type: 'lines,words', linesClass: 'line', aria: 'auto' });
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.from(split.words, { yPercent: 110, duration: 1.3, stagger: 0.045 })
      .from('.hero-lede, .hero-actions', { y: 12, opacity: 0, filter: 'blur(4px)', duration: 0.9, stagger: 0.1, ease: 'power3.out' }, '-=0.85')
      .from('.contours[data-contours="hero"]', { opacity: 0, duration: 2, ease: 'power2.out' }, 0);

    // Collage tiles: arrive after the headline, then drift outward as you scroll
    const tiles = gsap.utils.toArray('[data-tile]');
    tl.from(tiles, { scale: 0.96, opacity: 0, y: 24, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.5);
    const drift = { 1: [90, -160, 8], 2: [140, -60, -6], 3: [60, 140, 14], 4: [-40, -140, -4] };
    tiles.forEach((tile) => {
      const [x, y, r] = drift[tile.dataset.tile];
      gsap.to(tile, {
        x, y, rotation: r, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.5 },
      });
    });

    // Interlude: the mark turns and the brackets open as you pass
    gsap.timeline({ scrollTrigger: { trigger: '.interlude', start: 'top bottom', end: 'bottom top', scrub: 0.6 } })
      .fromTo('.interlude .glyph', { rotation: -90 }, { rotation: 270, ease: 'none' }, 0)
      .fromTo('.br-l', { x: 60 }, { x: -50, ease: 'none' }, 0)
      .fromTo('.br-r', { x: -60 }, { x: 50, ease: 'none' }, 0);

    // Divider between the two paths draws as it enters
    const divider = document.querySelector('.paths-divider path');
    if (divider) {
      const len = divider.getTotalLength();
      gsap.set(divider, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(divider, {
        strokeDashoffset: 0, ease: 'none',
        scrollTrigger: { trigger: '.paths-grid', start: 'top 75%', end: 'bottom 60%', scrub: 0.6 },
      });
    }

    // MAPS: pin and travel sideways on wide screens
    const mm = gsap.matchMedia();
    mm.add('(min-width: 861px)', () => {
      const track = document.querySelector('.maps-track');
      const line = document.querySelector('.maps-line path');
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const svg = document.querySelector('.maps-line');
      const arrow = document.querySelector('.maps-arrow');
      const rail = document.querySelector('.maps-rail');
      const vb = svg.viewBox.baseVal;
      const pathLen = line.getTotalLength();

      // Sample the curve in on-screen pixels so the dash and the arrow agree
      let pts = [], cum = [], total = 1;
      const measure = () => {
        const s = svg.getBoundingClientRect(), r = rail.getBoundingClientRect();
        const sx = s.width / vb.width, sy = s.height / vb.height, ox = s.left - r.left, oy = s.top - r.top;
        pts = []; cum = [0];
        const N = 240;
        for (let i = 0; i <= N; i++) {
          const p = line.getPointAtLength((pathLen * i) / N);
          pts.push([ox + p.x * sx, oy + p.y * sy]);
          if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], (pts[i][1] - pts[i - 1][1])));
        }
        total = cum[N];
        line.style.strokeDasharray = total;
      };

      const tl2 = gsap.timeline({
        scrollTrigger: {
          trigger: '.maps-pin',
          start: 'top top',
          end: () => '+=' + (distance() + window.innerHeight * 0.4),
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
          onRefresh: () => { measure(); draw(); },
        },
      });
      tl2.to('.maps-rail', { x: () => -distance(), ease: 'none' }, 0);

      const draw = () => {
        if (!pts.length) measure();
        const p = tl2.progress();
        const target = p * total;
        line.style.strokeDashoffset = total - target;
        let i = 1;
        while (i < cum.length - 1 && cum[i] < target) i++;
        const seg = cum[i] - cum[i - 1] || 1;
        const t = Math.min(1, Math.max(0, (target - cum[i - 1]) / seg));
        const x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t;
        const y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
        const angle = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) * 180 / Math.PI;
        gsap.set(arrow, { x, y, rotation: angle, transformOrigin: '10px 14px', opacity: p > 0.005 ? 1 : 0 });
        // Each number lights up once the arrow has reached it
        steps.forEach((step, k) => { step.classList.toggle('is-lit', p > 0.005 && x >= numX[k]); });
      };
      const steps = gsap.utils.toArray('.maps-step');
      let numX = [];
      const measureNums = () => {
        const r = rail.getBoundingClientRect();
        numX = steps.map((s) => s.querySelector('.maps-num').getBoundingClientRect().left - r.left);
      };
      measureNums();
      ScrollTrigger.addEventListener('refresh', measureNums);
      tl2.eventCallback('onUpdate', draw);
      measure(); draw();

      gsap.utils.toArray('.maps-step').forEach((step) => {
        const num = step.querySelector('.maps-num');
        gsap.from(num, {
          yPercent: 60, opacity: 0, ease: 'power3.out',
          scrollTrigger: { trigger: num, containerAnimation: tl2, start: 'left 85%', end: 'left 55%', scrub: true },
        });
      });
    });

    // Stacked steps on narrow screens light up as they scroll in
    mm.add('(max-width: 860px)', () => {
      gsap.utils.toArray('.maps-step').forEach((step) => {
        ScrollTrigger.create({ trigger: step, start: 'top 70%', toggleClass: 'is-lit', end: 'max' });
      });
    });

    // Venus Bay title rises with the scroll
    gsap.from('[data-reveal]', {
      yPercent: 30, opacity: 0.2, ease: 'none',
      scrollTrigger: { trigger: '.land', start: 'top 85%', end: 'top 25%', scrub: 0.6 },
    });

    ScrollTrigger.refresh();
  });
}
