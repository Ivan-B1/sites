'use strict';
// The order: a tin that is filled in front of you. Then the brewing timer, music and small sounds.
{
const sc = site.sc, form = $('#form'), done = $('#done'), buy = $('#buy'), shelf = $('.shelf'), money = n => n.toLocaleString('ru-RU') + ' ₽';
const SLOTS = [[1.56, .66], [2.16, .10], [1.78, -.66], [.66, 1.24], [2.04, 1.12], [-.80, 1.26]], calmNote = done.textContent; // where the balls lie, in tin widths
let q = 3, flavour = 0, mode = 'idle', since = 0, printed = [], turning = null, ang = -.16, spin = 0, held = null, wait = 0;
const paper = $$('#desk i'); paper[0].classList.add('now');
const beads = SLOTS.map((p, i) => ({ p, here: false, t: 9, roll: rnd() * 6, i }));

// ---------- the form
const say = t => { done.textContent = t; };
function tally() { $('#q').textContent = q; $('#sum').textContent = money(q * 320); if (mode !== 'idle') { mode = 'idle'; since = 0; beads.forEach(b => { b.here = false; b.t = 9; }); } buy.textContent = 'Заказать'; say(calmNote); clearTimeout(wait); wait = setTimeout(print, 180); paper.forEach((e, i) => e.classList.toggle('now', i === flavour)); }
$('#less').onclick = () => { q = Math.max(1, q - 1); tally(); pluck(4); };
$('#more').onclick = () => { q = Math.min(30, q + 1); tally(); pluck(6); };
form.onchange = () => { flavour = +form.k.value; tally(); pluck([5, 7, 8][flavour]); };
form.onsubmit = e => {
  e.preventDefault(); if (mode === 'packing') return; if (mode === 'done') return tally();
  const text = `${TINS[flavour].name}, ${q} ${plural(q, 'бутон', 'бутона', 'бутонов')}, ${money(q * 320)}. Это демо, поэтому заказ никуда не ушёл.`;
  mode = 'packing'; since = 0; buy.textContent = 'Собираем…'; site.packed = () => { mode = 'done'; buy.textContent = 'Собрать ещё одну'; say(text); [5, 7, 8, 10].forEach((n, i) => pluck(n, i * .11)); }; if (!site.gl || calm) site.packed();
};
$('#pick').addEventListener('click', () => { form.k.value = String(site.kind || 0); form.onchange(); });
self.claude?.hot?.snapshot?.(() => ({ q, k: form.k.value })); self.claude?.hot?.ready?.(d => { if (d.q) { q = d.q; form.k.value = d.k; flavour = +d.k; tally(); } });

// ---------- the tin
function print() { // the wrapper carries the flavour and the number of balls
  if (!site.gl || !sc.ready) return; const key = flavour + '/' + q; if (printed[0] === key && !turning) return;
  if (turning) { wait = setTimeout(print, 200); return; }
  if (!printed[0] || printed[0].split('/')[0] === String(flavour) || calm) { sc.label(0, wrapper(flavour, q)); printed[0] = key; return; }
  sc.label(1, wrapper(flavour, q)); printed[1] = key; const near = ang - Math.round(ang / 6.28319) * 6.28319; turning = { from: near, by: 6.28319 - near - .16, t: 0 }; ang = near; // a new flavour: the tin turns round once and comes back in new paint
}
for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) shelf.addEventListener(n, v => {
  if (n === 'pointerdown') held = { id: v.pointerId, x: v.clientX, t: performance.now() }; if (!held || held.id !== v.pointerId) return;
  if (n === 'pointermove') { const dx = (v.clientX - held.x) * .011, now = performance.now(); if (!turning) { ang += dx; spin = mix(spin, dx / Math.max((now - held.t) / 1000, .004), .4); } held.x = v.clientX; held.t = now; } else if (n !== 'pointerdown') { spin = clamp(spin, -8, 8); held = null; }
});
const bounce = t => t >= 1 ? 1 : t < .58 ? (t / .58) ** 2 : 1 - .11 * 4 * ((t - .58) / .42) * (1 - (t - .58) / .42);
site.shop = (a, dt) => {
  if (!printed[0]) print(); site.busy = mode === 'packing' || !!turning || !!held || Math.abs(spin) > .3 || a < 1 || beads.some(b => b.t < .7); const { x, y, w, h } = site.shelf, tall = site.tall, R = Math.min(h / (tall ? 3.75 : 4.6), w * (tall ? .222 : .19)), up = 1.2, tilt = .17, cx = x + w * (tall ? .355 : .42), base = y + h * (tall ? .885 : .80), rise = (1 - a) * R * .5, time = site.time; since += dt;
  // turning by hand, by itself, or to show new paint
  let swap = -9, from = 0; if (turning) { turning.t = Math.min(turning.t + dt / 1.05, 1); const e = ease(turning.t); ang = turning.from + turning.by * e; swap = ang - turning.from; from = turning.from; if (turning.t >= 1) { sc.label(0, sc.labels[1]); printed[0] = printed[1]; turning = null; swap = -9; ang = -.16; print(); } }
  else if (!held) { ang += spin * dt; spin *= Math.exp(-dt * 2.2); const home = Math.round((ang + .16) / 6.28319) * 6.28319 - .16; if (Math.abs(spin) < .5) ang += (home + Math.sin(time * .5) * .10 - ang) * Math.min(dt * 1.5, 1); }
  // packing: the lid goes up, the balls jump in, the lid comes back
  const n = Math.min(q, SLOTS.length), T = mode === 'packing' ? since : -1, end = .40 + n * .17 + .50, lift = T < 0 ? 0 : ease(T / .38) * (1 - ease((T - end) / .40)); if (mode === 'packing' && T > end + .40) { spin = 7.5; since = 0; beads.forEach(b => { b.here = false; b.t = 9; }); site.packed(); }
  const qt = Q.mul(Q.axis(1, 0, 0, tilt), Q.axis(0, 1, 0, ang)), my = base - up * R + rise, mouth = [cx, my - up * R * Math.cos(tilt), up * R * Math.sin(tilt)], size = [1, up, 1], flip = base + rise - R * .02;
  sc.eye = [cx + R * .4, my]; sc.lamp = { x: cx + R * .8, y: my + R * .1, z: 0, r: R * 3.4 };
  sc.spot({ x: cx + R * .22, y: base + rise + R * .05, w: R * 1.75, h: R * .36, a: .80 * a });
  const tin = { shape: 'tin', kind: 1, x: cx, y: my, r: R, q: qt, size, a, swap, from };
  sc.form(tin); if (lift > .01) sc.form({ shape: 'hollow', kind: 6, x: cx, y: my, r: R, q: qt, size, a });
  const lq = Q.mul(Q.axis(0, 0, 1, -.42 * lift), qt); sc.form({ shape: 'lid', kind: 2, x: mouth[0] - R * .55 * lift, y: mouth[1] - R * 1.15 * lift, z: mouth[2] - R * .5 * lift, r: R, q: lq, tone: [.80, .60, .28], a });
  if (mode === 'done') { const t = ease(since * 2 - .5); sc.form({ shape: 'cord', kind: 2, x: cx, y: my + R * .02, r: R, q: qt, size: [1, 1, 1], tone: [.93, .66, .22], a: a * t }); }
  // the balls next to it
  for (const b of beads) {
    const want = b.i < n && mode !== 'done' && a > .55; if (want !== b.here && mode !== 'packing') { b.here = want; b.t = calm ? 9 : -b.i * .07; } b.t += dt; const r = R * .37, [px, pz] = b.p, gx = cx + px * R * (tall ? .98 : 1), gz = pz * R, gy = base + gz * Math.sin(tilt) * .9 - r * .96;
    let bx = gx, by = gy, bz = gz, sc_ = 1, roll = b.roll, sh = 1; const t = b.t;
    if (b.here) { const f = bounce(clamp(t / .62)); by = mix(gy - R * 4.2, gy, f); sh = f; if (t < 0) continue; } else { const f = clamp(t / .30); sc_ = 1 - ease(f); by -= f * R * .6; if (f >= 1) continue; }
    if (T >= 0) { const u = clamp((T - .36 - b.i * .17) / .50); if (u >= 1) continue; if (u > 0) { const e = u * u * (3 - 2 * u); bx = mix(gx, cx, e); bz = mix(gz, mouth[2] * .2, e); by = mix(gy, mouth[1] + R * .9, e) - 4 * R * 1.55 * e * (1 - e); roll += e * 6; sh = 1 - u; if (u > .97 && !b.hit) { b.hit = 1; pluck(3 + b.i); } } else b.hit = 0; }
    sc.spot({ x: bx + r * .15, y: gy + r * .93 + rise, w: r * 1.35, h: r * .42, a: .75 * a * sh * sc_ }); sc.ball({ x: bx, y: by + rise, z: bz, r: r * sc_, q: Q.mul(Q.axis(0, 0, 1, -roll), Q.axis(.4, 1, .2, b.roll * 2)), a });
  }
};

// ---------- sound: a soft plucked string made on the spot. Heard only when the music is on, except the timer's bell
let ctx = null, tune = null, playing = false; const mus = $('#music');
const wakeSound = () => { try { ctx = ctx || new (self.AudioContext || self.webkitAudioContext)(); ctx.resume?.(); } catch { } };
// n counts steps of the scale the music is written in: D E F# A B
function pluck(n, delay = 0, always) { if (!ctx || !(playing || always)) return; const t = ctx.currentTime + delay, f = 293.66 * Math.pow(2, Math.floor(n / 5) + [0, 2, 4, 7, 9][n % 5] / 12); for (const [m, v, d] of [[1, .16, 1.5], [2, .05, .7], [3.01, .025, .35]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(always ? v * 2 : v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + .05); } }
site.pluck = pluck;
const setMusic = on => { playing = on; mus.setAttribute('aria-pressed', on); mus.setAttribute('aria-label', on ? 'Выключить музыку' : 'Включить музыку'); };
let fade = 0; const level = (to, then) => { clearInterval(fade); const from = tune.volume, t0 = performance.now(); fade = setInterval(() => { const k = clamp((performance.now() - t0) / 700); tune.volume = clamp(mix(from, to, k)); if (k === 1) { clearInterval(fade); then?.(); } }, 40); };
mus.onclick = () => { wakeSound(); if (!tune) { tune = new Audio('audio/tea.mp3'); tune.loop = true; tune.volume = 0; } if (playing) { setMusic(false); level(0, () => tune.pause()); } else { setMusic(true); tune.play().then(() => level(.6)).catch(() => setMusic(false)); } };
document.addEventListener('visibilitychange', () => { if (tune && playing) document.hidden ? tune.pause() : tune.play().catch(() => setMusic(false)); });

// ---------- the timer: a flower on the screen opens as slowly as the real one
const left = $('#left'), go = $('#go'), bud = $('#bud'), bx = bud.getContext('2d'), LONG = 240; let until = 0, beat = 0, lock = null, pics = new Map, last = '';
async function bloom(f) { // f 0..1 over the whole film
  const k = f * (site.N - 1), i = Math.floor(k), j = Math.min(i + 1, site.N - 1), key = k.toFixed(2); if (key === last) return;
  for (const n of [i, j]) if (!pics.has(n)) { const b = await site.frame(n); if (!b) return; if (!pics.has(n)) pics.set(n, await createImageBitmap(b, 208, 672, 340, 340)); }
  for (const [n, p] of pics) if (n !== i && n !== j) { p.close?.(); pics.delete(n); } if (!pics.has(i) || !pics.has(j)) return; last = key;
  bx.globalAlpha = 1; bx.drawImage(pics.get(i), 0, 0, 420, 420); if (k > i) { bx.globalAlpha = k - i; bx.drawImage(pics.get(j), 0, 0, 420, 420); }
}
const face = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, stop = text => { clearInterval(beat); beat = 0; go.textContent = text; lock?.release?.().catch(() => { }); lock = null; };
go.onclick = async () => {
  if (beat) { stop('Запустить'); left.textContent = face(LONG); bloom(0); return; }
  wakeSound(); until = Date.now() + LONG * 1000; go.textContent = 'Сбросить'; left.textContent = face(LONG);
  beat = setInterval(() => { const ms = Math.max(0, until - Date.now()), s = Math.ceil(ms / 1000); left.textContent = s ? face(s) : 'Готово'; bloom(1 - ms / LONG / 1000).catch(() => { }); if (!s) { stop('Ещё раз'); [5, 7, 8, 10, 8, 10, 12].forEach((n, i) => pluck(n, i * .22, true)); navigator.vibrate?.([180, 90, 180, 90, 320]); } }, 120);
  try { lock = await navigator.wakeLock?.request('screen'); } catch { }
};
site.open = () => { print(); document.fonts.ready.then(() => { printed[0] = ''; print(); }); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); bloom(0).catch(() => { }); } }, { rootMargin: '150%' }).observe(bud); };
Object.assign(site, { tune: () => tune, state: () => ({ q, flavour, mode, ang, printed: [...printed] }) });
}
