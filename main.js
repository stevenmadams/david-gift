// Each .scene is a tall section with a sticky stage. Scrolling through it rips
// a sheet of wrapping paper (drawn on canvas) that is lying over the photo.

const RED = '#c4161c', GREEN = '#14532f', WHITE = '#f3f3f1';
const PAPERS = {
  red:    { base: RED, a: WHITE, b: GREEN },
  green:  { base: GREEN, a: WHITE, b: RED },
  stripe: { base: WHITE, a: RED, b: GREEN, stripes: true },
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);
const span = (v, a, b) => clamp((v - a) / (b - a));

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 1D noise in -1..1
function wobble(rand) {
  const v = Array.from({ length: 512 }, () => rand() * 2 - 1);
  return x => {
    const i = Math.floor(x), f = ease(x - i);
    return v[i & 511] * (1 - f) + v[(i + 1) & 511] * f;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/* ---------- Wrapping paper ---------- */

// Christmas motifs, each about 1 unit tall and centred on 0,0
const TREE = new Path2D('M0 -.4 L.17 -.17 L.09 -.17 L.25 .06 L.14 .06 L.33 .33 L.06 .33 L.06 .46 L-.06 .46 L-.06 .33 L-.33 .33 L-.14 .06 L-.25 .06 L-.09 -.17 L-.17 -.17 Z');
const STAR = new Path2D('M0 -.54 L.035 -.45 L.13 -.445 L.057 -.385 L.08 -.29 L0 -.343 L-.08 -.29 L-.057 -.385 L-.13 -.445 L-.035 -.45 Z');
const HOLLY = new Path2D('M0 0 Q.06 -.1 .04 -.19 Q.14 -.15 .2 -.23 Q.24 -.13 .36 -.17 Q.35 -.07 .5 0 Q.35 .05 .36 .15 Q.24 .1 .2 .2 Q.14 .12 .04 .16 Q.06 .08 0 0 Z');
const CANE = new Path2D('M.1 .46 L.1 -.2 A.17 .17 0 0 0 -.24 -.2 L-.24 -.12');
const FLAKE = new Path2D('M0 0 L0 -.46 M0 -.2 L-.12 -.32 M0 -.2 L.12 -.32 M0 -.34 L-.08 -.42 M0 -.34 L.08 -.42');

const MOTIFS = [
  function tree(g, c) {
    g.fillStyle = c.a; g.fill(TREE);
    g.fillStyle = c.b; g.fill(STAR);
    for (const [x, y] of [[0, -.12], [-.08, .04], [.1, .12], [-.14, .24], [.03, .25]]) {
      g.beginPath(); g.arc(x, y, .028, 0, 7); g.fill();
    }
  },
  function snowflake(g, c) {
    g.strokeStyle = c.a; g.lineWidth = .045; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { g.stroke(FLAKE); g.rotate(Math.PI / 3); }
  },
  function cane(g, c) {
    g.lineCap = 'round'; g.strokeStyle = c.a; g.lineWidth = .15; g.stroke(CANE);
    g.lineCap = 'butt'; g.strokeStyle = RED; g.setLineDash([.07, .11]); g.stroke(CANE);
    g.setLineDash([]);
  },
  function holly(g, c) {
    const leaf = c.base === GREEN ? c.a : c.b, berry = c.base === GREEN ? c.b : c.a;
    g.fillStyle = leaf;
    for (const turn of [.45, Math.PI - .45]) {
      g.save(); g.rotate(turn); g.fill(HOLLY);
      g.strokeStyle = c.base; g.lineWidth = .025;
      g.beginPath(); g.moveTo(.08, 0); g.lineTo(.4, 0); g.stroke(); g.restore();
    }
    g.fillStyle = berry;
    for (const [x, y] of [[-.075, -.06], [.075, -.06], [0, -.18]]) {
      g.beginPath(); g.arc(x, y, .078, 0, 7); g.fill();
    }
  },
  function bauble(g, c) {
    g.fillStyle = c.a; g.beginPath(); g.arc(0, .08, .3, 0, 7); g.fill();
    g.fillRect(-.075, -.31, .15, .12);
    g.strokeStyle = c.a; g.lineWidth = .035; g.beginPath(); g.arc(0, -.36, .06, 0, 7); g.stroke();
    g.save(); g.beginPath(); g.arc(0, .08, .3, 0, 7); g.clip();
    g.fillStyle = c.b; g.fillRect(-.4, .0, .8, .16); g.restore();
  },
];

function drawPaper(w, h, dpr, colours, rand) {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = colours.base;
  g.fillRect(0, 0, w, h);

  if (colours.stripes) {
    // Candy stripes: a wide red band with a thin green line between
    const wide = clamp(Math.min(w, h) / dpr / 7, 56, 96) * dpr;
    g.save();
    g.rotate(-Math.PI / 4);
    for (let x = -h; x < w + h; x += wide * 2) {
      g.fillStyle = colours.a; g.fillRect(x, -h, wide, (w + h) * 2);
      g.fillStyle = colours.b; g.fillRect(x + wide * 1.43, -h, wide * .14, (w + h) * 2);
    }
    g.restore();
  } else {
    const step = clamp(Math.min(w, h) / dpr / 4.6, 82, 140) * dpr;
    for (let row = 0, y = step * .35; y < h + step; y += step * .86, row++) {
      for (let col = 0, x = (row % 2) * step * .5; x < w + step; x += step, col++) {
        g.save();
        g.translate(x, y);
        g.rotate((rand() - .5) * .5);
        g.scale(step * .66, step * .66);
        MOTIFS[(col + row * 2) % MOTIFS.length](g, colours);
        g.restore();
      }
    }
  }

  // Fold creases: a lit side and a shaded side
  for (let i = 0; i < 7; i++) {
    const across = i % 2, len = Math.max(w, h) * 1.5;
    g.save();
    g.translate(rand() * w, rand() * h);
    g.rotate((across ? Math.PI / 2 : 0) + (rand() - .5) * .5);
    const r = (40 + rand() * 90) * dpr;
    const s = g.createLinearGradient(-r, 0, r, 0);
    s.addColorStop(0, 'rgba(255,255,255,0)');
    s.addColorStop(.495, 'rgba(255,255,255,.17)');
    s.addColorStop(.505, 'rgba(0,0,0,.24)');
    s.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = s;
    g.fillRect(-r, -len, r * 2, len * 2);
    g.restore();
  }
  return c;
}

/* ---------- A sheet that tears in two ---------- */

// Everything is worked out as if the rip runs top to bottom. For a rip that
// runs across, the axes are swapped when drawing.
class Sheet {
  constructor(scene) {
    this.scene = scene;
    this.canvas = scene.querySelector('.paper');
    this.tear = scene.dataset.tear;
    this.colours = PAPERS[scene.dataset.paper];
    this.seed = 11 + [...document.querySelectorAll('.scene')].indexOf(scene) * 97;
  }

  build() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (this.ready && w === this.cssW && h === this.cssH) return;
    this.cssW = w; this.cssH = h;
    const dpr = this.dpr = Math.min(devicePixelRatio || 1, w > 900 ? 1.5 : 2);
    const W = this.canvas.width = Math.round(w * dpr);
    const H = this.canvas.height = Math.round(h * dpr);
    const rand = random(this.seed);
    const paper = drawPaper(W, H, dpr, this.colours, rand);
    this.g = this.canvas.getContext('2d');
    this.ready = true;
    this.last = null;

    if (this.tear === 'none') { this.g.drawImage(paper, 0, 0); return; }

    this.swap = this.tear === 'across';
    const A = this.A = this.swap ? H : W;   // across the rip
    const L = this.L = this.swap ? W : H;   // along the rip
    if (this.swap) {
      this.whole = makeCanvas(A, L);
      const g = this.whole.getContext('2d');
      g.setTransform(0, 1, 1, 0, 0, 0);
      g.drawImage(paper, 0, 0);
    } else this.whole = paper;

    const big = wobble(rand), mid = wobble(rand), small = wobble(rand), tiny = wobble(rand);
    const lean = A * .09 * (this.seed % 2 ? 1 : -1);
    // the straight line the rip roughly follows, and the ragged line it really takes
    this.line = y => A / 2 + lean * (1 - 2 * y / L);
    this.centre = y => this.line(y)
      + (big(y / dpr / 170) * 20 + mid(y / dpr / 38) * 10 + small(y / dpr / 11) * 4 + tiny(y / dpr / 3) * 1.6) * dpr;

    // Where each edge comes to rest: a torn border stays around the photo
    const photoW = this.tear === 'down' && !('fill' in this.scene.dataset) ? Math.min(W, H * .5631) : A;
    const border = this.tear === 'across' ? A * .085
      : (this.tear === 'open' ? clamp(w * .045, 16, 64) : w > 760 ? 40 : 20) * dpr;
    this.rest = (A - photoW) / 2 + border;

    this.left = this.half(-1, wobble(rand), wobble(rand));
    this.right = this.half(1, wobble(rand), wobble(rand));
  }

  // One half of the sheet with a rough white torn edge and its own shadow
  half(side, n1, n2) {
    const { A, L, dpr, centre } = this;
    const c = makeCanvas(A, L), g = c.getContext('2d');
    const far = side < 0 ? -60 * dpr : A + 60 * dpr;
    const trace = offset => {
      const p = new Path2D();
      p.moveTo(far, -60 * dpr);
      for (let y = -60 * dpr; y <= L + 60 * dpr; y += 2 * dpr) p.lineTo(centre(y) - side * offset(y / dpr), y);
      p.lineTo(far, L + 60 * dpr);
      p.closePath();
      return p;
    };
    const fringe = y => (9 + n1(y / 26) * 8 + n2(y / 6) * 2.5) * dpr;
    const outer = trace(fringe);
    g.save();
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 26 * dpr;
    g.fillStyle = '#f3f3f1';
    g.fill(outer);
    g.restore();

    // fibres in the torn white core
    g.save();
    g.clip(outer);
    g.strokeStyle = 'rgba(0,0,0,.13)';
    g.lineWidth = dpr * .7;
    g.beginPath();
    for (let y = 0; y < L; y += 5 * dpr) {
      const x = centre(y) - side * fringe(y / dpr);
      g.moveTo(x, y);
      g.lineTo(x + side * (3 + Math.abs(n2(y / dpr / 3)) * 9) * dpr, y + n1(y / dpr / 4) * 5 * dpr);
    }
    g.stroke();
    g.restore();

    const inner = trace(y => (-6 + n2(y / 13 + 40) * 5 + n1(y / 4 + 9) * 1.5) * dpr);
    g.save();
    g.clip(inner);
    g.drawImage(this.whole, 0, 0);
    // the edge lifts towards you, so it catches light
    g.lineJoin = 'round';
    for (const [width, alpha] of [[60, .06], [34, .08], [14, .1]]) {
      g.strokeStyle = `rgba(255,255,255,${alpha})`;
      g.lineWidth = width * dpr;
      g.stroke(inner);
    }
    g.restore();
    return c;
  }

  // q: 0 = whole, 1 = fully ripped
  draw(q) {
    if (!this.ready || this.tear === 'none' || q === this.last) return;
    this.last = q;
    const { g, A, L, dpr } = this;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.swap) g.setTransform(0, 1, 1, 0, 0, 0);
    if (q <= 0) { g.drawImage(this.whole, 0, 0); return; }

    // a longer, gentler rip when the paper has far to travel, so the print doesn't shear
    const tail = Math.max(.85, A / L * .95), s = Math.max(1, Math.round(1.5 * dpr));
    for (let y = 0; y < L; y += s) {
      const n = Math.min(s, L - y);
      const t = ease(clamp((q * (1 + tail) - y / L) / tail));
      const c = this.line(y);
      const l = Math.round(t * (c - this.rest)), r = Math.round(t * (A - this.rest - c));
      if (l + r < 2) { g.drawImage(this.whole, 0, y, A, n, 0, y, A, n); continue; }
      g.drawImage(this.left, 0, y, A, n, -l, y, A, n);
      g.drawImage(this.right, 0, y, A, n, r, y, A, n);
    }
  }

  // Canvases are big, so only keep them for scenes near the screen
  drop() {
    if (!this.ready) return;
    this.ready = false;
    this.whole = this.left = this.right = null;
    this.canvas.width = this.canvas.height = 0;
  }
}

/* ---------- The gift card link ---------- */

// David's link looks like  .../#CARD/view/CODE/NUMBER/PIN/NUMBER/TOKEN .
// First the head shave link, then the SKALD card, then the head shave card's own
// number and the code the barber shop scans. Browsers never send the part
// after # to the server, and it isn't in this code, so only he has it.
const code = /^#([A-Z0-9]+)\/view\/([A-Za-z0-9_-]+)(?:\/(\d{16})\/(\d{4,8})(?:\/(\d{16})\/([0-9a-f]{32}))?)?$/.exec(location.hash);
if (code) {
  document.getElementById('nolink').remove();
  // the way back to the start belongs on the last page
  document.querySelector('.keepsake').append(document.getElementById('rewrap'));
} else {
  document.getElementById('keep').remove();
}
// Pasting a different link into an open tab only changes the part after #, so reload to use it
addEventListener('hashchange', () => location.reload());
const spaced = number => number.match(/.{4}/g).join(' ');
const skald = code?.[3] ? { number: spaced(code[3]), pin: code[4] } : null;
const shave = code?.[5] ? { number: spaced(code[5]), scan: `https://app.squareup.com/gift/balance/${code[6]}` } : null;
if (skald) {
  document.getElementById('skaldnumber').textContent = skald.number;
  document.getElementById('skaldpin').textContent = `PIN ${skald.pin}`;
} else {
  document.getElementById('skaldcard').remove();
}

// Never show half a photo: each one stays hidden until it has fully arrived
for (const img of document.querySelectorAll('img[src]')) {
  if (img.complete) continue;
  img.classList.add('loading');
  const show = () => img.classList.remove('loading');
  img.addEventListener('load', show);
  img.addEventListener('error', show);
}

/* ---------- Scrolling ---------- */

const scenes = [...document.querySelectorAll('.scene')].map(el => ({
  el,
  sheet: new Sheet(el),
  stage: el.querySelector('.stage'),
  hold: +el.dataset.hold || 0,
  rip: +el.dataset.rip || .7,
  captions: [...el.querySelectorAll('[data-from]')],
  frames: [...el.querySelectorAll('.frames .photo')],
  pop: el.querySelector('.pop'),
  words: el.querySelector('.words'),
  tag: el.querySelector('.tag'),
  peek: el.querySelector('.peek'),
  near: false,
  p: null,
}));

function render(s, p) {
  let q = span(p, s.hold, s.rip);
  if (calm.matches) q = q > .3 ? 1 : 0;   // reduced motion: whole, then open
  s.sheet.draw(q);

  if (s.frames.length) {
    const frame = Math.min(s.frames.length - 1, Math.floor(span(p, s.rip, 1) * s.frames.length));
    s.frames.forEach((f, i) => f.classList.toggle('on', i === frame));
  }
  for (const c of s.captions) {
    c.classList.toggle('on', p >= +c.dataset.from && p < +(c.dataset.to ?? 2));
  }
  s.pop?.classList.toggle('on', q > .85);
  s.words?.classList.toggle('on', q > .3);
  s.tag?.style.setProperty('--drop', ease(span(p, .04, .4)) * 1.2);
  if (s.peek) {
    const out = 1 - ease(span(p, .06, .4));
    s.peek.style.setProperty('--lean', `${-112 * out}%`);
    s.peek.style.setProperty('--tilt', `${-14 * out}deg`);
  }
}

let queued = false;
const wake = () => { if (!queued) { queued = true; requestAnimationFrame(tick); } };

function tick() {
  queued = false;
  for (const s of scenes) {
    if (!s.near) continue;
    const box = s.el.getBoundingClientRect();
    const target = clamp(-box.top / (box.height - s.stage.clientHeight));
    // ease towards the scroll position so a mouse wheel doesn't tear in jerks
    if (s.p === null || calm.matches || Math.abs(target - s.p) < .0006) s.p = target;
    else { s.p += (target - s.p) * .22; wake(); }
    render(s, s.p);
  }
}

const watcher = new IntersectionObserver(entries => {
  for (const e of entries) {
    const s = scenes.find(s => s.el === e.target);
    s.near = e.isIntersecting;
    if (s.near) s.sheet.build();
    else { s.sheet.drop(); s.p = null; }
  }
  wake();
}, { rootMargin: '60% 0px' });
scenes.forEach(s => watcher.observe(s.el));

addEventListener('scroll', wake, { passive: true });
addEventListener('resize', () => {
  scenes.forEach(s => s.near && s.sheet.build());
  wake();
});

document.getElementById('rewrap').addEventListener('click', () => {
  scrollTo({ top: 0, behavior: 'instant' });
});
