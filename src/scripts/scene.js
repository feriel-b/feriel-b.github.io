import {
  BufferAttribute, BufferGeometry, Group, PerspectiveCamera, Points, PointsMaterial, Scene, Vector3, WebGLRenderer,
} from 'three';

// Latent-space background: one point cloud per project. Purely decorative; the cards carry the content.
const COLORS = [0xe23c64, 0x2a5be0, 0x0e9f78, 0xd9921a, 0x7b3fd8, 0x1a8fd6, 0xc2410c, 0x4d7c0f];

export function initScene(canvasHost, cards, labelHost) {
  let renderer = null;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    canvasHost.remove(); // no WebGL: skip the 3D layer, keep the word/card interactions below
  }
  const gl = !!renderer;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (gl) {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    canvasHost.appendChild(renderer.domElement);
  }

  const scene = new Scene();
  const camera = new PerspectiveCamera(50, 1, 0.1, 200);
  camera.position.set(0, 0, 28);
  const group = new Group();
  scene.add(group);

  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return u - 3; };

  const clusters = cards.map((card, i) => {
    if (!gl) {
      const label = document.createElement('button'); // detached: only used by the readout chips
      label.addEventListener('click', () => {
        card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        card.querySelector('details').open = true;
      });
      return { card, label, tags: card.dataset.tags.split('|'), target: 0 };
    }
    const n = 360, arr = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      arr[k * 3] = gauss() * 1.1;
      arr[k * 3 + 1] = gauss() * 0.95;
      arr[k * 3 + 2] = gauss() * 1.1;
    }
    // Opening animation: every point starts as random noise and converges to its cluster.
    const from = new Float32Array(n * 3);
    for (let k = 0; k < n * 3; k++) from[k] = (rnd() - 0.5) * 40;
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(reduce ? arr : from.slice(), 3));
    const mat = new PointsMaterial({ size: 0.2, color: COLORS[i % COLORS.length], transparent: true, opacity: 0.85, depthWrite: false });
    const pts = new Points(geo, mat);
    group.add(pts);
    const label = document.createElement('button');
    label.className = 'plabel';
    label.tabIndex = -1; // the cards are the keyboard path; labels are a mouse shortcut
    label.textContent = card.dataset.name;
    label.addEventListener('click', () => {
      card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      card.querySelector('details').open = true;
    });
    labelHost.appendChild(label);
    return { card, mat, label, geo, pts, from, to: arr, tags: card.dataset.tags.split('|'), level: 0, target: 0 };
  });

  // Highlight state is driven by the cards (hover), the hero words (hover on mouse, tap/click on touch)
  // and a readout line under the headline, so the effect is visible without scrolling.
  let hoverId = null, clusterId = null, hoverTag = null, stickyTag = null;
  const matches = document.getElementById('matches');
  const words = [...document.querySelectorAll('[data-tag]')];
  const refresh = () => {
    const tag = hoverTag || stickyTag;
    const id = hoverId || clusterId;
    clusters.forEach((c) => {
      const on = id ? c.card.dataset.id === id : tag ? c.tags.includes(tag) : false;
      const any = id || tag;
      c.target = on ? 1 : any ? -1 : 0;
      c.card.classList.toggle('hit', !!on && (!!tag || !!clusterId) && !hoverId);
      c.card.classList.toggle('dim', c.target === -1 && !!tag && !id);
      c.label.classList.toggle('active', on);
    });
    words.forEach((w) => { w.classList.toggle('on', w.dataset.tag === tag); w.setAttribute('aria-pressed', String(w.dataset.tag === stickyTag)); });
    if (matches) {
      matches.textContent = '';
      if (tag) {
        const hits = clusters.filter((c) => c.tags.includes(tag));
        const lead = document.createElement('span'); lead.textContent = `${tag}: `; matches.appendChild(lead);
        hits.forEach((c) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'mchip'; b.textContent = c.card.dataset.name;
          b.addEventListener('click', () => c.label.click());
          matches.appendChild(b);
        });
      }
    }
  };
  cards.forEach((card) => {
    card.addEventListener('mouseenter', () => { hoverId = card.dataset.id; refresh(); });
    card.addEventListener('mouseleave', () => { hoverId = null; refresh(); });
  });
  words.forEach((w) => {
    w.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hoverTag = w.dataset.tag; refresh(); } });
    w.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hoverTag = null; refresh(); } });
    w.addEventListener('click', () => { stickyTag = stickyTag === w.dataset.tag ? null : w.dataset.tag; refresh(); });
    w.addEventListener('focus', () => { if (w.matches(':focus-visible')) { hoverTag = w.dataset.tag; refresh(); } });
    w.addEventListener('blur', () => { hoverTag = null; refresh(); });
  });

  if (!gl) return; // everything below is the 3D layer

  let mx = 0, my = 0, px = -1, py = -1, mouseOn = false;
  addEventListener('pointermove', (e) => {
    mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
    mouseOn = e.pointerType === 'mouse'; px = e.clientX; py = e.clientY;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouseOn = false; }, { passive: true });
  // Mouse over a cluster (screen-space distance to its centre) highlights it and its card.
  function pickCluster() {
    let best = null, bestScore = 1;
    if (mouseOn && innerWidth >= 700) clusters.forEach((c) => {
      const score = Math.hypot(px - c.sx, py - c.sy) / c.sr;
      if (score < bestScore) { bestScore = score; best = c; }
    });
    const id = best ? best.card.dataset.id : null;
    if (id !== clusterId) { clusterId = id; refresh(); document.body.style.cursor = id ? 'pointer' : ''; }
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let t = 0;
  let prog = reduce ? 1 : 0;
  const t0 = performance.now();
  function frame() {
    t += reduce ? 0 : 0.0016;
    // The clusters orbit on an ellipse around the hero name, in the screen plane, so they never pass behind the text.
    const W = innerWidth, H = innerHeight, small = W < 700;
    const ppu = (H / 2) / (28 * Math.tan(25 * Math.PI / 180)); // pixels per world unit at z = 0
    // Clusters orbit on the free right-hand side (desktop) or along the bottom edge (phones); the hero text is on the left.
    const rx = small ? W * 0.4 : W * 0.15, ry = small ? H * 0.06 : H * 0.4;
    const cx = (small ? W * 0.5 : W * 0.8) + mx * 20, cy = (small ? H * 0.9 : H * 0.5) + my * 14;
    const k = small ? 0.5 : 0.9;
    clusters.forEach((c, i) => {
      const a = (i / clusters.length) * Math.PI * 2 + t * 0.6;
      c.sx = cx + rx * Math.cos(a); c.sy = cy + ry * Math.sin(a);
      c.pts.position.set((c.sx - W / 2) / ppu, -(c.sy - H / 2) / ppu, 0);
      c.pts.scale.setScalar(k);
      c.pts.rotation.y = t * 2 + i; c.pts.rotation.x = 0.3;
      c.sr = Math.max(40, 2.4 * ppu * k);
      c.level += (c.target - c.level) * 0.12;
      c.mat.opacity = 0.5 + c.level * 0.45 - (c.level < 0 ? -c.level * 0.55 : 0);
      c.mat.size = 0.2 + Math.max(c.level, 0) * 0.14;
      c.label.style.transform = `translate(${c.sx}px, ${c.sy - 40}px) translate(-50%,-100%)`;
      c.label.style.display = small ? 'none' : '';
    });
    pickCluster();
    if (prog < 1) {
      prog = Math.min(1, (performance.now() - t0) / 2200);
      const e = 1 - Math.pow(1 - prog, 3);
      clusters.forEach((c) => {
        const pos = c.geo.attributes.position.array;
        for (let k = 0; k < pos.length; k++) pos[k] = c.from[k] + (c.to[k] - c.from[k]) * e;
        c.geo.attributes.position.needsUpdate = true;
      });
      clusters.forEach((c) => { c.label.style.opacity = String(Math.max(0, (prog - 0.6) / 0.4)); });
    }
    renderer.render(scene, camera);
    if (!reduce) requestAnimationFrame(frame);
  }
  frame();
  if (reduce) addEventListener('pointermove', () => frame(), { passive: true });
}
