'use strict';
// The page is one long shot. The scroll position is the clock: every tick reads it and places everything.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const site = self.site = { S: {}, blobs: [], N: 72 }; // shared with shop.js

{
const stage = $('#stage'), pot = $('#pot'), plb = $('#plb'), film = $('#film'), fx = film.getContext('2d'), word = $('#word'), letters = $$('#word img');
const macro = $('#macro'), macroPic = $('#macro img'), pale = $('#pale'), rail = $('#rail'), worlds = $$('.world'), desk = $('#desk'), nav = $('#nav'), thread = $('#thread');
const clock = $('#clock'), veil = $('#veil'), tags = $$('#tags li'), track = $('.track'), form = $('#form'), dots = $$('#dots button'), drops = $$('#drops i');
const scale = $('.scale'), plate = $('.scale i'), shown = $('.scale output'), dial = $('.dial'), trace = $('#trace path');
const sc = site.sc = new Scene($('#gl')), S = site.S, N = site.N;
let W = 1, H = 1, V = 1, tall = true, sharp = 1, hasGL = false, fall = null, texts = [], pz = { s: 1, x: 0, y: 0 };
let Y = scrollY, time = 0, intro = 0, kind = 0;

// ---------- measuring
const IDS = ['top', 'ball', 'inside', 'brew', 'close', 'facts', 'kinds', 'pour', 'order', 'after'];
function layout() {
  W = root.clientWidth; H = stage.clientHeight; V = innerHeight; tall = W < 760 || W / H < 1;
  for (const id of IDS) { const r = $('#' + id).getBoundingClientRect(); S[id] = { top: r.top + scrollY, h: r.height }; }
  resize();
  // the teapot photograph: whole width on a phone, whole height on a wide screen
  const s = tall ? Math.min(W / 941, H / 1700) : H / 1672 * 1.12; pz = { s, x: (W - 941 * s) / 2 + (tall ? 0 : W * .13), y: tall ? Math.max(H * .07, (H - 1672 * s) * .42) : H - 1672 * s };
  pot.style.transform = `translate(${pz.x}px,${pz.y}px) scale(${s})`;
  const ww = letters.reduce((n, l) => n + l.naturalWidth - 122, 0), k = tall ? Math.min(W * .955 / ww, H * .3 / 550) : Math.min(W * .93 / ww, H * .5 / 550);
  letters.forEach(l => { l.style.height = l.naturalHeight * k + 'px'; l.style.margin = `0 ${-61 * k}px`; }); word.style.top = (tall ? H * .165 : H * .13) + 'px';
  worlds.forEach(w => w.dataset.on && dress(w, true)); drawn = '';
  furnish();
  const pin = $('#order .pin').getBoundingClientRect(), sh = $('.shelf').getBoundingClientRect(); site.shelf = { x: sh.left - pin.left, y: sh.top - pin.top, w: sh.width, h: sh.height };
  $$('#desk i').forEach(e => e.style.setProperty('--hz', (site.shelf.y + site.shelf.h * (tall ? .84 : .74)) / H * 100 + '%'));
  tags.forEach(e => e._w = e.offsetWidth); Object.assign(site, { W, H, V, tall });
}
const resize = () => sc.size(W, H, Math.min(devicePixelRatio || 1, W < 760 ? 2 : 1.75, 2600 / Math.max(W, H)) * sharp);
const P = id => (Y - S[id].top) / Math.max(S[id].h - V, V * .35); // 0..1 while a section is pinned
const I = id => (Y + V - S[id].top) / V;                          // 0..1 while it is on its way in

// ---------- the bloom, one picture per step of the scroll
const blobs = site.blobs, live = new Map, busy = new Set; let drawn = '';
const frame = async i => { if (!blobs[i]) blobs[i] = fetch(`seq/${String(i).padStart(2, '0')}.webp`).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => blobs[i] = b).catch(() => { blobs[i] = null; }); return blobs[i]; };
async function pull() { // rough steps first, so a fast flick still has something to show; then the pictures further down
  const order = []; for (const st of [8, 4, 2, 1]) for (let i = 0; i < N; i += st) if (!order.includes(i)) order.push(i); order.push(N - 1); let k = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (k < order.length) await frame(order[k++]); }));
  wake(); worlds.forEach(w => dress(w)); for (const n of ['steam-g', 'steam-m', 'steam-a', 'steam-z', 'steam-p', 'steam-n', 'stream', 'stream-m']) if (hasGL) sc.pic(n);
}
function warm(c) { // keep a short run of decoded pictures around the current one
  for (const [i, b] of live) if (Math.abs(i - c) > 11 && i % 24 && i !== N - 1) { b.close?.(); live.delete(i); }
  for (let d = 0; d <= 9; d++) for (const i of d ? [c + d, c - d] : [c]) if (i >= 0 && i < N && !live.has(i) && blobs[i] instanceof Blob && !busy.has(i) && busy.size < 5) { busy.add(i); createImageBitmap(blobs[i]).then(b => live.set(i, b)).catch(() => { }).finally(() => busy.delete(i)); }
}
function show(f) {
  f = clamp(f, 0, N - 1); const i = Math.floor(f), t = f - i; warm(Math.round(f)); let a = live.get(i), b = live.get(Math.min(i + 1, N - 1)), key = f.toFixed(2);
  if (!a) { let best = null, bd = 99; for (const [k] of live) if (Math.abs(k - f) < bd) { bd = Math.abs(k - f); best = k; } if (best === null) return; a = live.get(best); b = null; key = 'n' + best; }
  else if (!b) key = 'h' + i;
  if (drawn === key) return; drawn = key; fx.globalAlpha = 1; fx.drawImage(a, 0, 0, 720, 1279); if (b && t > .02) { fx.globalAlpha = t; fx.drawImage(b, 0, 0, 720, 1279); }
}
const dress = (e, again) => { if (!e.dataset.on || again) { e.dataset.on = 1; e.style.backgroundImage = `url(img/${e.dataset.k}-${tall ? 't' : 'w'}.webp)`; } };
const wake = () => { if (!macroPic.src) macroPic.src = macroPic.dataset.src; };

// ---------- drifting leaves and petals
const drift = Array.from({ length: 26 }, () => ({ x: rnd(), y: rnd(), z: rnd(), s: rnd(), a: [rnd() - .5, rnd() - .5, rnd() - .5], v: .25 + rnd() * .6, ph: rnd() * 6.28, b: rnd() }));
const DRY = [6, 4, 6, 5, 4], KIND = [
  { cell: [2, 3, 2], wid: .32, len: 1.25, tint: [1, .72, .5] },
  { cell: [0, 1, 0], wid: .46, len: 1.15, tint: [.95, .5, .95] },
  { cell: [7, 7, 7], blossom: 1 }];
function petals(n, sy, a, look) {
  for (let i = 0; i < n; i++) {
    const d = drift[i], near = d.z > .76, z = near ? 620 + d.s * 260 : -500 + d.z * 700, span = 1.5, l = look(i), u = Math.min(W, H * 1.1);
    const py = ((d.y * span - sy * (.35 + d.z * .75) + time * .012 * d.v) % span + span) % span - .25, q = Q.axis(...d.a, time * d.v * .55 + sy * 5 * d.v + d.ph);
    // petals fade where there are words to read
    const hush = tall ? (py > .66 ? .2 : py < .28 ? .35 : 1) : (d.x < .5 && py > .06 && py < .8 ? .2 : d.x > .5 && +tags[2].style.opacity > .2 && py > .1 && py < .8 ? .2 : 1);
    const lane = near ? .30 : .62, side = d.x < .5 ? d.x * lane : 1 - (1 - d.x) * lane; // the middle stays clear for the product
    const o = { x: side * W + Math.sin(time * .3 * d.v + d.ph) * 14, y: py * H, z, s: u * (.12 + d.s * .085) * (near ? .85 : 1), q, len: l.len || 1.15, wid: l.wid || .4, bend: .4 + d.b * .9, curl: l.curl || -.3, cup: .5, ruf: .12, cell: l.cell, seed: d.b, tint: l.tint, twist: l.twist || 0, p1: .62, p2: .74, soft: near ? .85 : .06 + (1 - d.z) * .22, a: a * (near ? .8 : 1) * hush };
    if (!l.blossom) { sc.add(o); continue; }
    for (let k = 0; k < 5; k++) sc.add({ ...o, s: o.s * .52, len: 1, wid: .74, bend: .5, cup: .35, curl: -.4, p1: .62, p2: .42, q: Q.mul(q, Q.axis(0, 0, 1, k * 1.2566)) });
    for (let k = 0; k < 3; k++) sc.add({ ...o, s: o.s * .13, len: 1, wid: .9, cell: 3, tint: [1, .85, .4], q: Q.mul(q, Q.axis(0, 0, 1, k * 2.1)), z: z + o.s * .05 });
  }
}

// ---------- the ball's journey up to the teapot: [scroll, x, y, radius, open, apart, spin, lean]
function keys() {
  const t = S, at = (id, p) => t[id].top + p * Math.max(t[id].h - V, V * .35), px = pz.x + 494 * pz.s, py = pz.y + 1196 * pz.s, pr = 104 * pz.s;
  return tall ? [
    [0, W * .5, H * .45, Math.min(W * .39, H * .21), 0, 0, 0, .1], [at('ball', -.1), W * .62, H * .32, Math.min(W * .74, H * .355), 0, 0, 5.5, .22], [at('ball', .8), W * .57, H * .32, Math.min(W * .74, H * .355), 0, 0, 6.5, .3],
    [at('inside', .12), W * .5, H * .5, Math.min(W * .27, H * .155), 1, 0, 7.9, .95], [at('inside', .22), W * .5, H * .5, Math.min(W * .27, H * .155), 1, 0, 8.3, .9], [at('inside', .46), W * .325, H * .52, Math.min(W * .225, H * .116), 1, 1, 9.0, .40], [at('inside', .76), W * .325, H * .52, Math.min(W * .225, H * .116), 1, 1, 10.4, .40],
    [at('inside', .97), W * .5, H * .5, Math.min(W * .26, H * .155), .92, 0, 11.3, .5], [at('inside', 1.32), W * .5, H * .52, Math.min(W * .22, H * .13), 0, 0, 12.1, .3], [at('brew', .1), px, py, pr, 0, 0, 12.566, 0], [at('brew', .2), px, py, pr, 0, 0, 12.566, 0]] : [
    [0, W * .5, H * .63, H * .25, 0, 0, 0, .1], [at('ball', -.1), W * .77, H * .5, Math.min(H * .56, W * .36), 0, 0, 5.5, .22], [at('ball', .8), W * .77, H * .5, Math.min(H * .56, W * .36), 0, 0, 6.5, .3],
    [at('inside', .12), W * .6, H * .54, H * .23, 1, 0, 7.9, .9], [at('inside', .22), W * .6, H * .54, H * .23, 1, 0, 8.3, .85], [at('inside', .46), W * .56, H * .505, H * .15, 1, 1, 9.0, .35], [at('inside', .76), W * .56, H * .505, H * .15, 1, 1, 10.4, .35],
    [at('inside', .97), W * .58, H * .52, H * .21, .92, 0, 11.3, .5], [at('inside', 1.32), W * .58, H * .52, H * .18, 0, 0, 12.1, .3], [at('brew', .1), px, py, pr, 0, 0, 12.566, 0], [at('brew', .2), px, py, pr, 0, 0, 12.566, 0]];
}
function pose() { const k = keys(); let i = 0; while (i < k.length - 2 && Y > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], t = ease((Y - a[0]) / Math.max(b[0] - a[0], 1)); return a.map((v, j) => mix(v, b[j], t)); }

// ---------- the pale world: a ball that is weighed, timed and brewed three times
let room = null, bead = [], reach = 0, load = 0, loadV = 0, litTicks = -1, wasOn = false, wasLit = 0;
const TEA = [[.80, .43, .05], [.88, .57, .12], [.94, .69, .22], [.96, .80, .38]];
for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, l = document.createElementNS('http://www.w3.org/2000/svg', 'line'), r = i % 15 ? 84 : 78; for (const [k, v] of [['x1', Math.sin(a) * r], ['y1', -Math.cos(a) * r], ['x2', Math.sin(a) * 91], ['y2', -Math.cos(a) * 91]]) l.setAttribute(k, v.toFixed(2)); dial.append(l); }
for (let i = 1; i <= 4; i++) { const a = i / 4 * Math.PI * 2, e = document.createElementNS('http://www.w3.org/2000/svg', 'text'); e.setAttribute('x', (Math.sin(a) * 107).toFixed(1)); e.setAttribute('y', (-Math.cos(a) * 107).toFixed(1)); e.textContent = i; dial.append(e); }
const ticks = $$('.dial line'), nums = $$('.dial text');
function furnish() {
  const o = rail.getBoundingClientRect(), a = plate.getBoundingClientRect(), b = dial.getBoundingClientRect(), R = tall ? Math.min(W * .40, H * .20) : H * .28;
  room = { x1: a.left + a.width / 2 - o.left, y1: a.top - o.top - load * .5, r1: tall ? Math.min(W * .25, H * .135) : H * .17, x2: b.left + b.width / 2 - o.left, y2: b.top + b.height / 2 - o.top, r2: b.width * .168, x3: W * (2 + (tall ? .5 : .72)), y3: tall ? H * .88 : H * .84, R };
  bead = []; let d = '', len = 0, was = null; for (let i = 0; i <= 420; i++) { const p = mix(-.05, .70, i / 420), k = ride(p); if (was) len += Math.hypot(k.x - was.x, k.y - was.y); bead.push([p, len]); d += `${i ? 'L' : 'M'}${k.x.toFixed(1)} ${k.y.toFixed(1)}`; was = k; }
  reach = len; trace.setAttribute('d', d); trace.style.strokeDasharray = `${len} ${len + 9}`;
}
function ride(p) { // where the ball is, in the long room three screens wide
  const { x1, y1, r1, x2, y2, r2, x3, y3, R } = room, sit = y1 - r1 * .985, hop = (a, b, t, h) => { const e = ease(t); return { e, x: mix(a[0], b[0], e), y: mix(a[1], b[1], e) - 4 * h * e * (1 - e) }; };
  if (p < .17) { const t = clamp((p + .05) / .115), u = (t - .60) / .40, f = t < .60 ? (t / .60) ** 2 : 1 - .15 * 4 * u * (1 - u) * (1 - u * .4); return { x: x1, y: mix(-r1 * 1.8, sit, f), r: r1, open: 0, lean: .12, roll: 0, spin: p * 5, on: t > .59 }; }
  if (p < .31) { const h = hop([x1, sit], [x2, y2], (p - .17) / .14, H * (tall ? .26 : .54)); return { ...h, r: mix(r1, r2 * 1.55, h.e), open: 0, lean: mix(.12, 1.42, h.e), roll: h.e * 6.2832, spin: .85, on: p < .178 }; }
  if (p < .57) { const o = ease((p - .305) / .215); return { x: x2, y: y2, r: r2 * mix(1.55, 1, ease(o * 2.2)), open: o, lean: 1.42, roll: 0, spin: .85 + o * 1.1 }; }
  const h = hop([x2, y2], [x3, y3 - R * .50], (p - .57) / .13, H * (tall ? .30 : .62)); return { ...h, r: mix(r2, R * .30, h.e), open: 1, lean: mix(1.42, .30, ease(h.e * 1.3)), roll: Math.sin(h.e * Math.PI) * .5, spin: 1.95 + h.e * 2.2 + Math.max(p - .7, 0) * 2.5 };
}
function railway(p, dt) {
  const k = ride(p), sx = W * (ease((p - .16) / .16) + ease((p - .565) / .15)), { x3, y3, R } = room, gone = 1 - ease((I('kinds') - .10) / .20);
  rail.style.transform = track.style.transform = `translate3d(${(-sx).toFixed(1)}px,0,0)`; op(track, ease((I('facts') - .60) / .28) * (1 - ease((I('kinds') - .08) / .30)));
  // the thread runs behind the ball
  let len = 0; if (p >= .70) len = reach; else for (let i = 1; i < bead.length; i++) if (bead[i][0] >= p) { len = mix(bead[i - 1][1], bead[i][1], clamp((p - bead[i - 1][0]) / (bead[i][0] - bead[i - 1][0]))); break; }
  trace.style.strokeDashoffset = (reach - len).toFixed(1);
  // the scale answers by itself, like a real one
  const aim = k.on ? 9 : 0; if (calm) load = aim; else { loadV += ((aim - load) * 120 - loadV * 13) * dt; load += loadV * dt; } shown.textContent = Math.max(0, Math.abs(load - aim) < .04 ? aim : load).toFixed(1).replace('.', ','); plate.style.transform = `translateY(${(load * .5).toFixed(2)}px)`;
  if (k.on && !wasOn) site.pluck?.(2); wasOn = k.on;
  const n = Math.round(clamp((p - .31) / .21) * 60); if (n !== litTicks) { const q = Math.floor(n / 15); if (q > Math.floor(litTicks / 15) && q) site.pluck?.([5, 6, 7, 8][q - 1]); litTicks = n; ticks.forEach((t, i) => t.classList.toggle('lit', i < n)); nums.forEach((t, i) => t.classList.toggle('lit', n >= (i + 1) * 15)); }
  // brewed once, topped up three times
  const c = clamp((p - .745) / .072, 0, 3), i = Math.min(Math.floor(c), 2), t = c - i, down = ease(t / .42), up = ease((t - .46) / .48), sunk = ease((p - .682) / .025), lv = c > 0 ? mix(mix(.78, .36, down), .78, up) : mix(.60, .78, sunk); drops.forEach((e, j) => e.classList.toggle('lit', c >= j + .9)); const topped = Math.floor(c + .1); if (topped > wasLit) site.pluck?.(topped + 6); wasLit = topped;
  if (!hasGL) { place(fall, k.x - sx, k.y, k.r, (1 - ease((p - .33) / .1)) * gone); return; }
  const g = Q.mul(Q.axis(0, 0, 1, -k.roll), Q.mul(Q.axis(1, 0, 0, k.lean), Q.axis(0, 1, 0, k.spin))), x = k.x - sx, bx = x3 - sx;
  sc.eye = [x, H / 2]; // look straight at whatever is moving, so glass and scale never lean
  if (x > -R * 2 && x < W + R * 2) {
    if (p < .3) { const far = clamp((room.y1 - k.r * .985 - k.y) / k.r); sc.spot({ x: room.x1 - sx, y: room.y1 + 3, w: k.r * mix(.78, 1.1, far), h: k.r * .11, a: .55 * (1 - far) * gone, c: [.03, .09, .04] }); }
    const core = 1 - ease((k.open - .05) / .22); if (core > .02) sc.ball({ x, y: k.y, r: k.r * mix(.62, 1, core), q: g, a: gone });
    if (k.open > .004) bouquet(sc, { x, y: k.y, r: k.r, g, open: k.open, grow: ease((k.open - .04) / .44), a: gone });
    if (k.open <= .004) sc.lamp = { x, y: k.y, z: 0, r: k.r * 1.6 };
  }
  if (bx > -R * 1.4 && bx < W + R * 1.4 && gone > 0) {
    const tilt = Q.axis(1, 0, 0, .30), tone = c > 0 ? TEA[i].map((v, j) => mix(v, TEA[i + 1][j], up)) : [.93, .90, .72].map((v, j) => mix(v, TEA[0][j], ease((p - .69) / .05))), strong = c > 0 ? 1 : mix(.45, 1, sunk);
    sc.spot({ x: bx, y: y3 + R * .09, w: R * 1.08, h: R * .30, a: .36 * gone, c: [.05, .12, .05] }); sc.spot({ x: bx + R * .34, y: y3 + R * .11, w: R * 1.05, h: R * .25, a: .5 * strong * gone, c: tone.map(v => Math.min(v * 1.12, 1)), kind: 1, k: .6 });
    sc.form({ shape: 'bowl', kind: 3, x: bx, y: y3, r: R, q: tilt, pale: 1, a: gone }); sc.form({ shape: 'tea', kind: 4, x: bx, y: y3, r: R, q: tilt, level: lv, tone, a: strong * gone });
    const flow = up > .01 && up < .985 ? ease((t - .46) / .05) * (1 - ease((t - .88) / .06)) : 0; if (flow > .02) { const top = y3 - R * (.13 + lv * 1.03) * .955; sc.form({ shape: 'water', kind: 5, x: bx + R * .34, y: top, r: 1, size: [R * .038 * flow, top + 60, R * .038 * flow], q: [0, 0, 0, 1], a: gone });
      for (let j = 0; j < 3; j++) { const u = (time * .8 + j / 3) % 1; sc.spot({ x: bx + R * .34, y: top, w: R * (.05 + u * .34), h: R * (.05 + u * .34) * .30, c: [1, .97, .84], a: (1 - u) * .75 * flow * gone, kind: 3 }); }
      for (let j = 0; j < 7; j++) { const d = drift[j + 14], u = (time * (.7 + d.v) + d.ph) % 1; sc.spot({ x: bx + R * (.34 + (d.x - .5) * .30 * (.4 + u)), y: top + R * (d.y - .4) * .07 + R * .10 * u, w: R * (.012 + d.s * .02), c: [1, .92, .66], a: Math.sin(u * Math.PI) * flow * gone, kind: 2, k: .02 }); } }
    for (let j = 0; j < 14; j++) { const d = drift[j], u = (d.y + time * (.05 + d.v * .10)) % 1, h = u * lv, w = Math.sqrt(clamp(h + .08)) * .72, bxx = (d.x * 2 - 1) * w, a = Math.min(u * 6, (1 - u) * 5, 1) * (flow > 0 ? 1 : .75) * strong * gone; sc.spot({ x: bx + bxx * R + Math.sin(time * 1.3 + d.ph) * 2, y: y3 - R * (.16 + h * 1.0) * .955, z: 0, w: R * (.010 + d.s * .016), c: [1, .86, .5], a, kind: 2, k: .02 }); }
  }
}

// ---------- wipes: every new world opens like a flower
const vis = (e, on) => { const v = on ? 'visible' : 'hidden'; if (e._v !== v) e.style.visibility = e._v = v; };
const op = (e, o) => { o = Math.round(clamp(o) * 1000) / 1000; if (e._o !== o) e.style.opacity = e._o = o; vis(e, o > 0); };
const place = (e, x, y, r, a) => { if (e) { op(e, a); e.style.transform = `translate(${x - r}px,${y - r}px) scale(${r / 250})`; } };
function hole(e, r, x, y) { // 0 closed, 1 opening, 2 covers the screen
  r = clamp(r); const far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.02, on = r > .004; vis(e, on); if (!on) return 0; if (r > .996) { if (e._c !== 'none') e.style.clipPath = e._c = 'none'; return 2; }
  const deep = .30 * (1 - r) * (1 - r), R = r * far / (1 - deep * .4), turn = (1 - r) * .8, p = []; for (let i = 0; i < 112; i++) { const a = i / 112 * Math.PI * 2, k = 1 - deep * (1 - Math.pow(Math.abs(Math.cos(a * 4)), .62)); p.push(`${(x + Math.sin(a + turn) * R * k).toFixed(1)}px ${(y - Math.cos(a + turn) * R * k).toFixed(1)}px`); }
  e._c = ''; e.style.clipPath = `polygon(${p.join()})`; return 1;
}

// ---------- photographs that keep moving: steam rises, tea falls
const cover = (iw, ih, z, side) => { const s = Math.max(W / iw, H / ih), x = (W - iw * s) * side, y = (H - ih * s) / 2; return (a, b) => [W / 2 + (x + a * s - W / 2) * z, H / 2 + (y + b * s - H / 2) * z]; };
function sheet(pic, veil, a, at, x0, y0, x1, y1) { if (a < .01) return; const t = sc.pic(pic), m = sc.pic(veil); if (!t || !m) return; const [l, u] = at(x0, y0), [r, d] = at(x1, y1); sc.patch({ tex: t, veil: m, a, p: [l, u, 0, 0, r, u, 1, 0, l, d, 0, 1, r, d, 1, 1] }); }
const inWorld = z => { const c = tall ? cover(900, 1949, z, .5) : cover(1920, 1080, z, .5); return tall ? (x, y) => c((x + .5) * .9554, (y + 60) * .9554) : (x, y) => c((x + 1152) * .8047, (y - 330) * .8047); };
const inPour = z => { const c = tall ? cover(942, 2040, z, .5) : cover(1920, 1080, z, 1); return tall ? (x, y) => c(x + 1, y + 60) : (x, y) => c((x + 1690) * .7298, (y - 40) * .7298); };
const FALL = [[575, 357, 424], [590, 352, 416], [640, 336, 400], [690, 326, 387], [740, 320, 370], [790, 317, 360], [840, 310, 354], [890, 306, 345], [940, 300, 340], [990, 296, 334], [1040, 292, 331], [1056, 291, 330]];

// ---------- a hand on the ball
let own = 0, push = 0, held = null, tapAt = -1e9, hit = [0, 0, 0];
for (const e of $$('.pin.turn')) {
  e.addEventListener('pointerdown', v => { if (v.button) return; held = { id: v.pointerId, x: v.clientX, y: v.clientY, t: performance.now(), far: 0 }; push = 0; });
  e.addEventListener('pointermove', v => { if (!held || held.id !== v.pointerId) return; const dx = v.clientX - held.x, now = performance.now(), dt = Math.max((now - held.t) / 1000, .004); held.far += Math.abs(dx); own += dx * .0095; push = mix(push, dx * .0095 / dt, .4); held.x = v.clientX; held.t = now; });
  const drop = v => { if (!held || held.id !== v.pointerId) return; if (v.type === 'pointerup' && held.far < 7 && e.parentNode.id === 'top' && Math.hypot(v.clientX - hit[0], v.clientY - hit[1]) < hit[2] * 1.15 && performance.now() - tapAt > 3600) { tapAt = performance.now(); site.pluck?.(0); } if (performance.now() - held.t > 90) push = 0; push = clamp(push, -9, 9); held = null; };
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(n, drop);
}
{ // the long room moves sideways, so a sideways swipe should move it
  const e = $('#facts .pin'); let h = null, v0 = 0; e.style.touchAction = 'pan-y';
  e.addEventListener('pointerdown', v => { slide = 0; if (v.pointerType !== 'mouse') h = { id: v.pointerId, x: v.clientX, t: performance.now() }; });
  e.addEventListener('pointermove', v => { if (!h || h.id !== v.pointerId) return; const now = performance.now(), dy = (h.x - v.clientX) * (S.facts.h - V) / W / 2.3; scrollBy(0, dy); v0 = mix(v0, dy / Math.max((now - h.t) / 1000, .004), .4); h.x = v.clientX; h.t = now; });
  for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, v => { if (h && h.id === v.pointerId) { slide = n === 'pointerup' && performance.now() - h.t < 80 ? clamp(v0, -4 * V, 4 * V) : 0; h = null; v0 = 0; } });
}
let mx = 0, my = 0, tx = 0, ty = 0; if (matchMedia('(hover:hover) and (pointer:fine)').matches) addEventListener('pointermove', e => { tx = e.clientX / W * 2 - 1; ty = e.clientY / H * 2 - 1; }, { passive: true });

// ---------- every tick
let lw = root.clientWidth, mark = ['top', 0], t0 = 0, count = 0, spent = 0, quiet = 0, odd = false, slide = 0;
function tick(now) {
  requestAnimationFrame(tick); if (document.hidden) return;
  const busy = Math.abs(scrollY - Y) > .3 || held || Math.abs(push) > .03 || Math.abs(slide) > 1 || now - tapAt < 3800 || site.busy || intro < 1.6;
  if (!busy && quiet > 1.5 && (odd = !odd)) return; // nothing is touched: half the frames are enough, and the phone stays cool
  const raw = (now - t0) / 1000 || 0, dt = Math.min(raw, .05); t0 = now; quiet = busy ? 0 : quiet + raw; if (Math.abs(slide) > 20) { scrollBy(0, slide * dt); slide *= Math.exp(-dt * 3.2); } else slide = 0; if (!calm) time += dt; sc.time = site.time = time; site.dt = dt;
  const gap = scrollY - Y; Y = calm || Math.abs(gap) > V * 5 || Math.abs(gap) < .3 ? scrollY : Y + gap * (1 - Math.exp(-dt * 11)); if (root.classList.contains('on')) intro = calm ? 2 : Math.min(intro + dt / 1.5, 2);
  if (!held) { own += push * dt; push *= Math.exp(-dt * 2.4); own -= Math.round(own / 6.28319) * 6.28319; } mx += (tx - mx) * Math.min(dt * 5, 1); my += (ty - my) * Math.min(dt * 5, 1);
  paint(dt);
  // a slow phone gets a slightly softer picture instead of a jerky one
  if (raw < .25 && quiet < 1.5 && !self.SHARP) { spent += raw; if (++count === 60) { if (spent / count > .0255 && sharp > .56) { sharp *= .82; resize(); } count = spent = 0; } }
}
function paint(dt = .016) {
  const b = pose(), brew = P('brew'), facts = P('facts'), kinds = P('kinds'), out = Y >= S.after.top - 1, flowerX = pz.x + 494 * pz.s, flowerY = pz.y + 1110 * pz.s;
  Object.assign(site, { Y, I, P, own });
  // which world is on: each opens over the one before
  const cx = tall ? W * .5 : W * .68, cy = tall ? H * .56 : H * .6, cup = inPour(1)(376, 1130), glass = room ? [room.x3 - 2 * W, room.y3 - room.R * .62] : [W / 2, H * .7];
  const plan = [[macro, ease((I('close') - .28) / .62), flowerX, flowerY], [pale, ease((I('facts') - .02) / .93), W * .5, H * 1.02], [worlds[0], ease((I('kinds') - .06) / .92), ...glass], [worlds[1], ease((kinds - .27) / .13), cx, cy], [worlds[2], ease((kinds - .61) / .13), cx, cy], [worlds[3], ease((I('pour') - .06) / .90), cx, cy], [desk, ease((I('order') - .06) / .86), ...cup]];
  let top = -1; const w = plan.map(([e, r, x, y], i) => { const s = out ? 0 : hole(e, r, x, y); if (out) vis(e, false); if (s === 2) top = i; return s; }); plan.forEach(([e], i) => { if (i < top) vis(e, false); }); const now = i => w[i] === 2 && top === i, still = i => now(i) ? 1 - ease((plan[i + 1][1] - .03) / .16) : 0;
  if (I('close') > -.8) wake(); if (I('kinds') > -1.2) worlds.forEach(e => dress(e));
  const zoom = [[0, 0], [0, 0], ...[I('kinds') * .5, (kinds - .27) / .5, (kinds - .61) / .5, I('pour') * .45].map(t => 1.09 - .09 * clamp(t))]; if (w[0]) macroPic.style.transform = `scale(${(1.30 - .28 * clamp(I('close') / 2.2)).toFixed(4)})`; for (let i = 2; i < 6; i++) if (w[i]) plan[i][0].style.transform = zoom[i] > 1.0005 ? `scale(${zoom[i].toFixed(4)})` : 'none';

  // teapot
  const potA = ease((brew - .07) / .1), hidden = top >= 0 || out, bloom = clamp((brew - .2) / .56), f = ease(bloom) * .35 + bloom * .65; op(pot, hidden ? 0 : potA);
  if (live.size > 5 && (brew < -.9 || I('facts') > .2)) { for (const [i, p] of live) if (i % 24 && i !== N - 1) { p.close?.(); live.delete(i); } } // give the memory back once the teapot is behind
  if (potA > 0 && !hidden) { show(f * (N - 1)); op(plb, f); const s = Math.round(f * 240); clock.textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; if (hasGL) sheet('steam-g', 'steam-m', ease((f - .985) / .015) * (w[0] ? 0 : 1), (x, y) => [pz.x + x * pz.s, pz.y + y * pz.s], 110, -60, 730, 640); }
  // the woven word comes together, then parts around the ball
  const gone = ease((Y - V * .10) / (V * .80)); op(word, 1 - ease((gone - .55) / .45));
  if (gone < 1) letters.forEach((l, i) => { const e = calm ? 1 : 1 - Math.pow(1 - clamp(intro * 1.25 - i * .1), 4), d = i - 2, far = gone * W * .2; l.style.transform = `translate3d(${(d * far - mx * (6 + Math.abs(d) * 3)).toFixed(1)}px,${((1 - e) * H * (i % 2 ? -.45 : .5) + Math.sin(time * .7 + i * 1.3) * 3 - my * 5 - gone * V * (.12 + Math.abs(d) * .05)).toFixed(1)}px,0) rotate(${((1 - e) * (i % 2 ? 50 : -60) + d * gone * 14).toFixed(2)}deg) scale(${(1 + gone * .25).toFixed(3)})`; l.style.opacity = clamp(e * 1.6); });

  // the ball, up to the moment it touches the water
  const ballA = 1 - ease((brew - .15) / .05), arrive = calm ? 1 : ease(intro * 1.3);
  if (ballA > 0 && !hidden) {
    let [, x, y, r, open, sep, spin, lean] = b; const pt = (performance.now() - tapAt) / 3600, puff = pt < 1 && Y < V * .25 ? ease(Math.sin(pt * Math.PI) * 1.5) : 0, idle = 1 - clamp(brew * 8 + 1), mine = 1 - ease((P('inside') - .8) / .26);
    open = Math.max(open, puff); lean += puff * .8 + my * .10 * idle; r *= (1 - puff * .34) * mix(.88, 1, arrive); if (brew < 0) y += Math.sin(time * .8) * r * .02 * (1 - open);
    const g = Q.mul(Q.axis(1, 0, 0, lean), Q.mul(Q.axis(0, 0, 1, (tall ? -.10 : -.32) * sep), Q.axis(0, 1, 0, spin + time * .16 * idle + own * mine + mx * .16 * idle - (1 - arrive) * 2.4))), core = 1 - ease((open - .05) / .22); hit = [x, y, r];
    if (!hasGL) place(fall, x, y, r, ballA);
    else { if (core > .02) sc.ball({ x, y, r: r * mix(.62, 1, core), q: g, a: ballA * arrive, near: clamp((r / Math.min(W, H) - .42) / .2) }); if (open > .004) bouquet(sc, { x, y, r, g, open, sep, grow: ease((open - .04) / .44) }); }
    tags.forEach((e, i) => { const a = ease((sep - .62 - i * .06) / .2), side = !tall && i % 2; e.style.opacity = a; if (a > 0) { const c = Q.rot(g, [0, [2.15, .85, -.3, -1.95][i], 0]), lx = x + c[0] * r + (tall ? r * [1.0, 1.48, 1.06, 1.36][i] + 20 : r * [1.15, 1.6, .85, 1.7][i] + 66); e.style.setProperty('--w', (tall ? 12 : 48) + 'px'); e.style.transform = `translate(${Math.min(lx, W - e._w - 6).toFixed(1)}px,${(y - c[1] * r - 24).toFixed(1)}px)`; } });
  } else { tags.forEach(e => e.style.opacity = 0); if (!hidden || !(w[1] || now(1))) { const a = ease((I('order') - .62) / .3), q = site.shelf; if (a > 0 && !out) place(fall, q.x + q.w / 2, q.y + q.h * .55, Math.min(q.h * .36, q.w * .3), a); else place(fall, 0, 0, 1, 0); } }

  if (kinds > -.3 && w[5] < 2) kind = kinds < .33 ? 0 : kinds < .67 ? 1 : 2;
  // the flower close up, with air bubbles on their way
  if (hasGL && now(0) && !out) { const a = ease((I('close') - .92) / .2) * (1 - ease(I('facts') / .22)); if (a > 0) for (let i = 0; i < 26; i++) { const d = drift[i], sp = .035 + d.s * .06, u = ((d.y * 1.3 - time * sp - Y / V * (.25 + d.z * .5)) % 1.25 + 1.25) % 1.25 - .12, s = Math.min(W, H) * (.006 + Math.pow(d.b, 3) * .034) * (.7 + d.z * .6); sc.spot({ x: d.x * W + Math.sin(time * (1.1 + d.v) + d.ph) * 7, y: u * H, w: s, c: [1, .80, .42], a: a * (d.z > .8 ? .5 : .85), kind: 2, k: d.z > .8 ? .22 : .015 }); } }
  // the pale world
  if ((w[1] || now(1)) && w[2] !== 2 && !out) railway(facts, dt);
  if (hasGL) {
    const sy = Y / V, early = (1 - ease((brew + .12) / .14)) * arrive; if (early > 0) petals(tall ? 13 : 20, sy, early, i => ({ cell: DRY[i % 5], wid: DRY[i % 5] === 6 ? .26 : .34, len: 1.25, curl: .5, twist: DRY[i % 5] === 6 ? 2.6 : .9, tint: DRY[i % 5] === 6 ? [1.15, 1.05, .8] : null }));
    if (kinds > -.3 && w[5] < 2 && !out) { // three flavours, three weathers
      const K = KIND[kind], cut = Math.min(Math.abs(kinds - .33), Math.abs(kinds - .67)), a = ease((I('kinds') - .72) / .25) * ease(cut / .06) * (1 - ease(I('pour') / .3)); if (a > 0) petals(tall ? 15 : 24, sy, a, i => ({ ...K, cell: K.cell[i % 3] }));
    }
    for (let i = 0; i < 3; i++) sheet(['steam-g', 'steam-a', 'steam-z'][i], 'steam-m', still(i + 2), inWorld(zoom[i + 2]), 110, -60, 730, 640);
    const pouring = still(5); if (pouring > .01) { // tea on its way into the cup
      const at = inPour(zoom[5]); sheet('steam-p', 'steam-n', pouring, at, 20, -60, 600, 960); const t = sc.pic('stream'), m = sc.pic('stream-m'); if (t && m) sc.patch({ tex: t, veil: m, kind: 1, a: pouring, p: FALL.flatMap(([y, l, r]) => { const v = (y - 575) / 481; return [...at(l, y), 0, v, ...at(r, y), 1, v]; }) });
      for (let i = 0; i < 16; i++) { const d = drift[i], u = (d.y + time * (.10 + d.v * .16)) % 1, [x, y] = at(376 + (d.x - .5) * 330 * (1 - u * .1), 1330 - u * 205), s = pz.s * (3 + d.s * 6); sc.spot({ x: x + Math.sin(time * 2 + d.ph) * 2, y, w: s, c: [1, .82, .45], a: Math.min(u * 5, (1 - u) * 4, 1) * .8 * pouring, kind: 2, k: .03 }); }
    }
      if (w[6] && !out) site.shop?.(ease((I('order') - .62) / .34), dt); else site.busy = false;
    sc.draw();
  }
  op(form, ease((I('order') - .62) / .3)); op(veil, ease((b[3] / Math.min(W, H) - .42) / .2) * ballA); // keeps the bar readable while the ball fills the screen

  // words
  for (const o of texts) { const p = P(o.id), a = Math.min(o.a < -.99 ? 1 : ease((p - o.a) / o.w), 1 - ease((p - o.b + o.w) / o.w)), k = Math.round(a * 200) / 200 * (o.first ? clamp(intro * 1.5 - .9) : 1); if (k !== o.k) { o.k = k; o.e.style.opacity = k; o.e.style.transform = k < 1 ? `translateY(${((p < (o.a + o.b) / 2 ? 1 : -1) * (1 - k) * 34).toFixed(1)}px)` : 'none'; o.e.style.pointerEvents = k > .5 ? 'auto' : 'none'; o.e.style.visibility = k ? 'visible' : 'hidden'; } }
  const ink = I('facts') > .84 && I('kinds') < .70; nav.classList.toggle('ink', ink); nav.classList.toggle('off', S.after.top - Y < 96); nav.classList.toggle('shop', I('order') > .9);
  dots.forEach((d, i) => { const v = String(i === kind); if (d._p !== v) d.setAttribute('aria-pressed', d._p = v); }); thread.style.transform = `scaleY(${clamp(Y / (S.after.top + S.after.h - V)).toFixed(4)})`; site.kind = kind;
  if (root.clientWidth === lw) for (const id of IDS) if (Y + V / 2 >= S[id].top) mark = [id, (Y + V / 2 - S[id].top) / S[id].h];
}

// ---------- jumps. A long glide past ten screens would only make people wait, so the page blinks instead
const goTo = (id, p, soft) => { const y = S[id].top + p * Math.max(S[id].h - V, V * .35); if (soft || calm) return scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); const all = [stage, sc.c, $('main')]; all.forEach(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, fill: 'forwards' })); setTimeout(() => { scrollTo(0, y); Y = y; setTimeout(() => all.forEach(e => { e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0 }, { opacity: 1 }], 380); }), 90); }, 170); };
const DOOR = { top: 0, inside: .56, brew: .24, kinds: .08, order: .02 };
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const id = a.hash.slice(1); if (!(id in DOOR)) return; e.preventDefault(); goTo(id, DOOR[id], a.id === 'pick'); }));
const STOP = [.08, .48, .9], pickKind = i => goTo('kinds', STOP[clamp(i, 0, 2)], true); dots.forEach((d, i) => d.onclick = () => pickKind(i));
{ let s = null; const e = $('#kinds .pin'); e.addEventListener('touchstart', v => { const t = v.touches[0]; s = v.touches.length === 1 ? [t.clientX, t.clientY] : null; }, { passive: true }); e.addEventListener('touchend', v => { if (!s) return; const t = v.changedTouches[0], dx = t.clientX - s[0], dy = t.clientY - s[1]; s = null; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.6) pickKind(kind - Math.sign(dx)); }, { passive: true }); }

// ---------- start: the thread winds as things really arrive
texts = $$('[data-t]').map(e => { const [a, b] = e.dataset.t.split(',').map(Number), id = e.closest('section').id; return { e, a, b, id, first: id === 'top', w: { brew: .07, kinds: .07, close: .2, inside: .12, pour: .3 }[id] || .2, k: -1 }; });
const num = $('#load b'), skein = $('#skein path'), MORE = 3; let got = 0;
const step = () => { got++; const p = Math.min(Math.round(got / (jobs.length + MORE) * 100), 100); num.textContent = p; skein.style.setProperty('--p', p); };
const jobs = [sc.init(step).then(() => { hasGL = site.gl = true; }).catch(() => { root.classList.add('nogl'); $$('.flat').forEach(i => i.src = i.dataset.src); fall = new Image; fall.src = 'img/ballpic.webp'; fall.style.cssText = 'transform-origin:0 0;width:500px'; stage.append(fall); }), ...letters.map(l => l.decode().catch(() => { })), ...$$('#pot img').map(l => l.decode().catch(() => { })), frame(0), Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))])];
jobs.forEach(j => j.then(step));
Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 12000))]).then(() => { layout(); site.open?.(); root.classList.add('on'); requestAnimationFrame(tick); pull(); });
let rz; const again = () => { const turned = root.clientWidth !== lw, [id, f] = mark; layout(); if (turned) { scrollTo(0, S[id].top + f * S[id].h - V / 2); Y = scrollY; lw = root.clientWidth; } };
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(again, 120); }); layout();
Object.assign(site, { live, paint, layout, frame, go(id, p) { scrollTo(0, S[id].top + p * Math.max(S[id].h - V, V * .35)); Y = scrollY; } });
}
