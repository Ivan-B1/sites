'use strict';
// The film: one canvas behind the page, and a scroll position that says which moment to draw.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mixA = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, NAMES = ['Рубин', 'Изумруд', 'Янтарь'];
const KIND = [
  { id: 'ruby', pic: 'berry', deep: [.085, 0, .009], hot: [1, .05, .12], fill: [.62, .03, .085], wet: .6, see: .25, c0: [.985, .865, .845], c1: [.90, .62, .61], sh: [.40, .07, .10], dark: '#4a0611', cloth: [.7, .03, .07], tint: ['#d4213c', '#8d0d20', '#5b0713'] },
  { id: 'emerald', pic: 'emerald', deep: [0, .048, .010], hot: [.13, .70, .10], fill: [.34, .40, .09], wet: 1.1, see: .3, c0: [.89, .93, .77], c1: [.64, .75, .48], sh: [.10, .20, .06], dark: '#12310f', cloth: [.03, .42, .15], tint: ['#2c9c46', '#0f6427', '#073d17'] },
  { id: 'amber', pic: 'amber', deep: [.20, .062, .004], hot: [1.6, .70, .08], fill: [.80, .34, .05], wet: .14, see: .8, c0: [.995, .88, .68], c1: [.93, .68, .36], sh: [.36, .16, .02], dark: '#4a2203', cloth: [.30, .26, .25], tint: ['#f2a02c', '#c26f0c', '#8b4704'] }];
const site = self.site = { Y: 0, cur: 0, S: {}, heat: 0, cells: new Float32Array(27), lid: 0, face: 0 };
const paint = k => { const c = KIND[k].tint; let i = 0; return `<svg viewBox="-104 -104 208 208" aria-hidden="true">${ROSE.replace(/<path /g, () => `<path fill="${c[[1, 0, 1, 2, 1, 2][i++ % 6]]}" `)}</svg>`; };
site.paint = paint; $('#mark').innerHTML = ROSE; $('#pick').innerHTML = NAMES.map((n, i) => `<button type="button" role="radio" aria-checked="${!i}" tabindex="${i ? -1 : 0}">${paint(i)}${n}</button>`).join('');

let W = 1, V = 1, H = 1, wide = false, sharp = 1, sc = null; const S = site.S, ids = $$('main>section').map(s => s.id), gl = $('#gl');
const layout = () => { W = root.clientWidth; V = $('.pin').clientHeight || innerHeight; H = gl.clientHeight || V; wide = W >= V; for (const id of ids) { const e = $('#' + id); S[id] = { top: e.offsetTop, h: e.offsetHeight }; } sc?.size(W, H, Math.min(devicePixelRatio || 1, W < 760 ? 2 : 1.6, 2600 / Math.max(W, H)) * sharp); site.placed?.(); };
const P = id => (site.Y - S[id].top) / Math.max(S[id].h - V, 1), T = id => clamp((site.Y - S[id].top) / V + 1); // how far through a section; how far it has come up into view

// ---- where each photo lies. All return [x, y, w, h] on screen
const lay = (w, h, k, ix, iy, x, y) => [x - ix * k, y - iy * k, w * k, h * k], zoom = (r, x, y, k) => [x - (x - r[0]) * k, y - (y - r[1]) * k, r[2] * k, r[3] * k], lerpR = (a, b, t) => mixA(a, b, t);
const R = site.R = {
  trio: () => wide ? lay(1024, 1536, V * 1.26 / 1536, 500, 950, Math.max(W * .69, W - V * .426), V * .60) : lay(1024, 1536, Math.max(W / 1024, V * .47 / 1098) * 1.01, 505, 950, W * .5, V * .53),
  low: () => { const k = Math.max(W / 1536, V * .98 / 1024) * 1.02; return [(W - 1536 * k) / 2, Math.max(V * 1.24 - 1024 * k, V * .42 - 279 * k), 1536 * k, 1024 * k]; },
  hero: () => wide ? R.low() : lay(1024, 1536, Math.max(W / 1024, V * .47 / 1080) * 1.01, 512, 960, W * .5, V * .535),
  room: () => lay(1024, 1536, V / 1536, 512, 0, W * .5, 0),
  top: () => wide ? lay(1024, 1536, V * 1.06 / 1536, 512, 770, W * .70, V * .56) : lay(1024, 1536, Math.min(W / 1024, (V * .665 - 68) / 1300), 512, 0, W * .5, 68),
  fly: () => lay(1024, 1536, Math.max(wide ? 0 : W / 1024, V / 1536) * (wide ? 1.1 : 1), 512, 768, W * .5, V * .5),
  box: () => { if (wide) { const k = Math.min(V * 1.02 / 1400, W * .56 / 1070); return lay(1024, 1536, k, 520, 745, W * .70, V * .53); } if (site.typing) return lay(1024, 1536, W / 1050, 520, 108, W * .5, 58); const k = Math.min(W / 1210, Math.max(V - site.panel - 84, 150) / 1262); return lay(1024, 1536, k, 520, 108, W * .5, 58 + Math.max(0, (V - site.panel - 58 - 1262 * k) * .45)); } };
site.panel = 300;

// ---- light: follows a hand, otherwise wanders, and turns with the page
const lamp = [0, 0], aim = [0, 0]; let hand = 0, lastT = 0;
const light = (t, dt) => { const w = Math.exp(-(t - hand) / 1.6), s = calm ? 0 : 1; const x = mix(Math.sin(t * .43) * .34 * s + Math.sin(site.Y / V * 1.7) * .28, aim[0], w), y = mix(Math.cos(t * .31) * .16 * s - .04, aim[1], w), k = 1 - Math.exp(-dt * 5); lamp[0] += (x - lamp[0]) * k; lamp[1] += (y - lamp[1]) * k; return lamp; };

// ---- scenes
const LIDO = [[262, 114], [1058, 256]], RIM = [[213, 455], [995, 592], [866, 1216], [-2, 1062]], A0 = 1.78;
const lidAt = a => [RIM[0], RIM[1], ...[1, 0].map(i => { const h = RIM[i], f = RIM[3 - i], o = LIDO[i], c = Math.cos(A0), s = Math.sin(A0), u = [f[0] - h[0], f[1] - h[1]], v = [(o[0] - h[0] - c * u[0]) / s, (o[1] - h[1] - c * u[1]) / s]; return [h[0] + Math.cos(a) * u[0] + Math.sin(a) * v[0], h[1] + Math.cos(a) * u[1] + Math.sin(a) * v[1]]; })];
let flip = { a: 0, b: 0, t: 9 };
const DARK0 = [.06, .006, .01], DARK1 = [.02, 0, .003], RED0 = [.42, .03, .05], RED1 = [.10, 0, .01];
const glass = { x: 0, y: 0 }; // the loupe: where the hand has pulled it, relative to its own walk
const hero = (Y, t, L, on) => {
  const r0 = R.hero(), z = sm(.25, 1.3, Y), n = wide ? 'low' : 'port', m = wide ? 'low_m' : 'port_m', K = wide ? r0[2] / 1536 : r0[2] / 1340, at = (x, y) => wide ? [r0[0] + x * K, r0[1] + y * K] : [r0[0] + (x - 300) * K, r0[1] + 530 * r0[2] / 1024 + y * K], c0 = at(1065, 560);
  const r = zoom(r0, c0[0], c0[1], (1 + z * (wide ? .10 : .13)) * (1 + .012 * Math.sin(t * .2))), kz = r[2] / r0[2];
  const dawn = sm(0, 1, on), l = [L[0] + (1 - dawn) * -1.1, L[1] + (1 - dawn) * .5], o = { L: l, P: [-L[0] * .012, L[1] * .008], time: t, expo: (.12 + .88 * dawn) * (1 - .24 * sm(.55, 1.1, Y)) };
  sc.plate(n, m, r, o); const wa = 1 - sm(.24, .55, Y);
  if (wa > 0) { const a = wide ? 648 / 1928 : 808 / 1213, w = wide ? Math.min(W * .94, V * .50 / a) : Math.min(W - 40, V * .31 / a), y = wide ? V * .115 : Math.max(74, at(0, 190)[1] - w * a), c = zoom([(W - w) / 2, y - Y * V * .16, w, w * a], W / 2, V * .5, 1 + z * .3); sc.word(wide ? 'word_l' : 'word_p', c, { L: l, lo: [.12, .002, .016], hi: [.74, .085, .13], on: on * 1.15 - .1, time: t, alpha: wa }); sc.plate(n, m, r, { ...o, fg: 1, clip: c }); }
  const g = sm(.42, .86, Y); if (g <= 0 || !sc.has('macro', 'macro_m')) return;
  const q = clamp((Y - .5) / 1.75), rad = (wide ? Math.min(V * .235, W * .15) : Math.min(W * .27, V * .17)) * (.55 + .45 * g), X = mix(850, 1180, q), Z = (wide ? 500 : 545) + 55 * Math.sin(q * 5.2 - .4), p = at(X, Z), x = c0[0] + (p[0] - c0[0]) * kz + glass.x, y = c0[1] + (p[1] - c0[1]) * kz + glass.y + (1 - g) * V * .16;
  const u = X + glass.x / K / kz, v = Z + glass.y / K / kz, d = HM[6] * u + HM[7] * v + 1, mx = clamp((HM[0] * u + HM[1] * v + HM[2]) / d, 190, 834), my = clamp((HM[3] * u + HM[4] * v + HM[5]) / d, 330, 1300), k = rad / (wide ? 250 : 215);
  sc.lens(x, y, rad); sc.plate('macro', 'macro_m', [x - mx * k, y - my * k, 1024 * k, 1536 * k], { L: [L[0] * .7 + mix(-.30, .30, q), L[1] * .6], time: t, twk: 1.3, only: 0, fac: .55, grad: .5, expo: 1.12, alpha: Math.min(1, g * 2.5) }); sc.lensEnd(x, y, rad, L, Math.min(1, g * 2.5));
};
const HM = [-2.46016,0.98633,1392.03,-1.34527,-1.24235,1290.08,-0.00228542,0.000447743];
const kindOf = k => ({ deep: k.deep, hot: k.hot, fill: k.fill, wet: k.wet, see: k.see });
const spin = i => { const u = Math.max(0, .84 - i); return -7.6 * u * u / (u + .07); };
let stack = null; const turn = { a: 0, v: 0, on: 0 }, Q = Math.PI / 2; // the sweet turns under a finger and settles on one of its four broad sides
const swing = dt => { if (turn.on) { turn.on = Math.max(0, turn.on - dt); return; } if (!turn.a && !turn.v) return; const i = P('inside'), to = i > .8 && i < 1.05 ? 0 : Math.round((turn.a + turn.v * .25) / Q) * Q; turn.v += ((to - turn.a) * 26 - turn.v * 7.2) * dt; turn.a += turn.v * dt; if (Math.abs(to - turn.a) < .002 && Math.abs(turn.v) < .01) { turn.a = to; turn.v = 0; } };
const fa = new Float32Array(176), disc = new Float32Array(24); let turnOf = null; // each facet has its own number in the queue: from the crown down, round and round
const back = x => { const q = clamp(x) - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; };
const facets = (u, bloom, t) => { turnOf ??= sc.fac.map(f => (1 - f.c[1] / 1.47) * .74 + (Math.atan2(f.c[0], f.c[2]) / Math.PI * .5 + .5) * .26); sc.fac.forEach((f, j) => { const a = (u * 1.42 - turnOf[j]) / .42, h = (j * .618) % 1, k = clamp(a); fa[j * 4] = .135 * back(k) * (k > 0 ? 1 : 0) + bloom * (.50 + .34 * f.c[1] / 1.47 + .10 * h); fa[j * 4 + 1] = bloom * (.30 + .28 * h) * (h > .5 ? 1 : -.7) + Math.sin(k * Math.PI) * .16; fa[j * 4 + 2] = Math.sin(t * .9 + h * 20) * .012 * (k + bloom); fa[j * 4 + 3] = Math.exp(-(((k - .45) / .22) ** 2)) + bloom * .35; }); };
const room = (i, v, t, L) => {
  const u = sm(.13, .265, i) - sm(.735, .83, i), s = sm(.345, .47, i) - sm(.655, .755, i), bloom = sm(.225, .325, i) * (1 - sm(.375, .47, i)) + .8 * sm(.65, .705, i) * (1 - sm(.72, .775, i)), o = sm(.915, .99, i), c = sm(.95, 1, i), r = lerpR(R.room(), R.trio(), o), k = r[2] / 1024;
  if (c < 1) sc.room({ c0: mixA([.70, .05, .08], [.03, 0, .006], sm(.90, .99, i)), c1: mixA([.19, .006, .018], [.012, 0, .003], sm(.90, .99, i)), sc: [.09, 0, .01], pool: [wide ? .6 : .5, .44, wide ? 1.05 : .95], sd: [W * mix(wide ? .62 : .5, wide ? .56 : .29, s), V * .90, V * (wide ? .17 : .11) * (1 + bloom * .4), .85 * (1 - o) * (1 - .35 * s)], time: t });
  if (c > 0) sc.plate('cut', 'cut_m', cutR(v), { L: [L[0], L[1]], P: [-L[0] * .01, L[1] * .008], time: t, alpha: c, grad: 0, band: [.075, .06], fade: 3 }); const ga = 1 - sm(-1.62, -1.38, v); if (ga <= 0) return;
  const px0 = wide ? V * .205 : Math.min(V * .16, W * .30), pxs = wide ? Math.min(V * .130, W * .115) : Math.min(W * .215, V * .104), px = mix(px0, pxs, s) * (1 - (wide ? .10 : .20) * bloom), el = mix(mix(.25, .33, s), .456, o), cx = mix(W * (wide ? .62 : .5), W * (wide ? .52 : .29), s), cy = mix(V * (wide ? .625 : .60), V * (wide ? .535 : .555) + px * .80, s) + Math.sin(t * .8) * V * .005 * (1 - o);
  const at = mixA([(cx - r[0]) / k, (cy - r[1]) / k], [506, 974], o), pk = mix(px / k, 189.7, o), ry = spin(i) + turn.a, lean = (1 - sm(.80, .89, i)) * .08 * (1 - s * .6), O = Studio.ROT(ry, lean * Math.sin(i * 19), lean * Math.cos(i * 13)), dk = sm(.90, .99, i);
  const parts = [], F = wide ? [-1.72, -1.24, -.68, -.18, 1.40, 1.80] : [-2.0, -1.42, -.76, -.14, 1.62, 2.10], Y = F.map((y, j) => y * s + Math.sin(t * .7 + j * 1.9) * .018 * s), gap = Math.max(Y[2] - Y[1], 0);
  if (o > 0) for (const [e, a, x, z] of [[-1, -.586, -.442, .769], [1, .846, .713, .932]]) { const q = { O: Studio.ROT(a * o), T: [x * o, 0, z * o], alpha: ga }; parts.push({ m: 'skin', cut: e, ...q }, { m: 'cap', kind: 6, ...q }); }
  else if (u > 0 || bloom > 0 || s > 0) {
    facets(u, bloom, t); [[Y[0] + .05, .98, 1, 0], [Y[1] + .28, .88, 1, 0], [Y[2] + .66, .88, 1, 1], [Y[3] + 1.05, .80, 1, 0], [Y[4] + .55, .92, .8, 0], [0, 0, 0, 0]].forEach((q, j) => disc.set(q, j * 4)); const tw = j => Studio.ROT(ry + s * [.10, -.16, .12, -.08][j] * Math.sin(t * .35 + j * 2) + s * [.2, -.1, .25, 0][j], lean * Math.sin(i * 19), lean * Math.cos(i * 13)), f = clamp(s * 1.6 - .45);
    parts.push({ m: 'base', kind: 5, T: [0, Y[0], 0], me: 0, O: tw(0) }, { m: 'low', kind: 3, T: [0, Y[1], 0], me: 1, O: tw(1), gold: sm(.02, .2, s) }, { m: 'mid', kind: 4, T: [0, Y[2], 0], me: 2, O: tw(1), drip: clamp(gap * 2.6) }, { m: 'high', kind: 3, T: [0, Y[3], 0], me: 3, O: tw(3) }); if (gap > .01) parts.push({ m: 'syrup', kind: 7, T: [0, Y[1] + .452, 0], me: 1, O: tw(1) }); if (s > .02) parts.push({ m: 'chips', kind: 8, chip: s, me: 9, T: [0, (Y[1] + Y[3]) / 2 + .55, 0] });
    parts.push({ m: 'skin', burst: 1, gold: f > 0 ? 0 : 1, T: [0, Y[4], 0] }, { m: 'back', burst: 1, T: [0, Y[4], 0] }); if (f > 0) parts.push({ m: 'skin', burst: 1, foil: Math.max(f, .01), T: [0, Y[4] + (Y[5] - Y[4]) * f / Math.max(s, .01) * s, 0] }); sc.gapNow = gap;
  } else parts.push({ m: 'skin' });
  sc.gem(r, parts, { at, px: pk, el, Dc: 7, L, O, time: t, ...kindOf(KIND[0]), room0: mixA(RED0, DARK0, dk), room1: mixA(RED1, DARK1, dk), fa, disc, gap });
  stack = s > .45 ? { x: cx, y: cy, u: px, el, a: s, Y } : null;
  const bl = i > .885 && i < .935 ? sm(.885, .912, i) : 0; site.blade(bl, 1 - sm(.915, .932, i), cx, cy - px * 1.62, px * 2.1);
};
const cutR = v => { const r = R.trio(), q = clamp(v, -1, 1.1); return zoom(r, r[0] + r[2] * .5, r[1] + r[3] * .62, 1 + .05 * sm(-.2, 1, q)); };
const taste = (t, L, al, zoomK = 1) => { const f = flip, r0 = R.trio(), r = zoom(r0, r0[0] + r0[2] * .488, r0[1] + r0[3] * .62, zoomK), a = KIND[f.a], b = KIND[f.b]; sc.plate(f.t < 1 ? a.pic : b.pic, 'trio_m', r, { b: f.t < 1 ? b.pic : null, flip: f.t * 1.12, L, P: [-L[0] * .012, L[1] * .008], time: t, alpha: al, glow: f.t < .5 ? a.cloth : b.cloth }); };
const melt = (e, t, L) => { const k = KIND[site.cur], r = R.room(), q = r[2] / 1024, x = W * (wide ? .67 : .5), y = V * (wide ? .72 : .735), m = site.heat, px = (wide ? Math.min(V * .27, W * .17) : Math.min(W * .275, V * .16)) * (1 - (wide ? .06 : .24) * sm(.25, 1, m)); sc.room({ c0: k.c0, c1: k.c1, sc: k.sh, pool: [x / W, .52, .82], sd: [x, y + px * .06, px * (1.12 + m * .62), .72], time: t }); sc.gem(r, [{ m: 'skin' }], { at: [(x - r[0]) / q, (y - r[1]) / q], px: px / q, el: .30, Dc: 7, L, O: Studio.ROT(.32 + (1 - sm(-.3, .4, e)) * -1.6 + L[0] * .25 + turn.a), time: t, ...kindOf(k), melt: m, amb: .42, room0: k.c0, room1: k.c1 }); };
const stuffR = n => { const r = R.top(); return zoom(r, r[0] + r[2] * .5, r[1] + r[3] * .5, mix(1.06, 1, sm(-.6, .25, n)) + sm(.88, 1.25, n) * .12); };
const stuff = (n, t, L, al) => sc.plate('top', 'top_m', stuffR(n), { L, P: [-L[0] * .01, L[1] * .008], time: t, expo: al, twk: 1.2, fade: 3.2, grad: 0, band: [.075, .045] });
let FLY = null, FD = null; const TOPG = { ruby: [388, 458, 387], emerald: [290, 903, 404], amber: [720, 838, 388] }, CELL = [[318, 640, 205], [565, 683, 208], [812, 723, 205]];
const fly = (f, u, w, t, L) => {
  const r = R.fly(), k = r[2] / 1024, q = clamp(f, -.3, 1.3); sc.dust('fly_bg', zoom(wide ? [0, (V - W * 1.5) / 2, W, W * 1.5] : r, W / 2, V / 2, 1.1 + q * .12), sm(.15, .8, u) * (1 - sm(.1, .9, w))); sc.dust('fly_dust', zoom(r, W / 2, V * .5 - q * V * .5, 1 + q * .25), sm(.3, 1, u) * (1 - sm(.2, .8, w))); if (!FD || !sc.has('fly_at')) return;
  const tr = stuffR(1.2), br = R.box(), g = Math.sin(t * .5) * .012;
  for (const [n, X, Y, sw, sh, cx, cy, z, sp] of FD) {
    const gem = n[0] !== 'c' && n[0] !== 'g', d = q - .34; let x = wide ? W * (.5 + (cx - .5) * (gem ? 1.0 : 1.28)) : W * .5 + (cx - .5) * r[2] * (gem ? .66 : .86), y = r[1] + cy * r[3], s = k * (gem && !wide ? .70 : 1) * (1 + d * (z - 1) * .55), a = d * sp + g * (gem ? 1 : 2), al = 1;
    if (wide && gem) { x = W * { ruby: .24, emerald: .56, amber: .82 }[n]; y = V * { ruby: .36, emerald: .33, amber: .62 }[n]; s *= 1.1; }
    x += (cx - .5) * d * (z - .6) * W * .5; y -= d * z * V * (gem ? .34 : .85); y += Math.sin(t * .7 + cx * 20) * V * .004 * z;
    if (gem) { const o = TOPG[n], c = CELL[{ ruby: 0, emerald: 1, amber: 2 }[n]], e = sm(.05, 1, u), h = sm(0, 1, w), kt = tr[2] / 1024, kb = br[2] / 1024; x = mix(tr[0] + o[0] * kt, x, e); y = mix(tr[1] + o[1] * kt, y, e) - Math.sin(e * Math.PI) * V * .05; s = mix(o[2] * kt / sw, s, e); a *= e; x = mix(x, br[0] + c[0] * kb, h); y = mix(y, br[1] + c[1] * kb, h * h); s = mix(s, c[2] * kb / sw, h); a *= 1 - h; al = sm(0, .12, u) * (1 - sm(.9, 1, w)); }
    else { al = sm(.25, .9, u) * (1 - sm(.1, .7, w)); y += (1 - sm(0, 1, u)) * V * .35 * z; }
    if (al > 0 && y > -sh * s && y < H + sh * s) sc.piece('fly_at', [n, X, Y, sw, sh], x, y, s, a, { alpha: al, gem: gem ? 1 : 0, L, soft: Math.max(0, Math.abs(z - 1) * 1.2 - .4 + Math.max(0, d) * (z - 1) * 2) * (gem ? 0 : 1) }); }
};
const box = (b, t, L, al) => { if (!sc.has('box_r', 'box_e', 'box_a')) return; const r = R.box(); sc.plate('box', 'box_m', r, { L, P: [-L[0] * .006, L[1] * .004], time: t, alpha: al, wide: 1, cells: site.cells, twk: 1.1, grad: 0, expo: 1.12 }); const a = mix(A0, 0, site.lid), q = lidAt(a), up = (q[1][0] - q[0][0]) * (q[2][1] - q[1][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[1][0]) < 0; sc.lid(r, q, { face: up ? 0 : 1, lit: up ? .55 + .45 * Math.sin(a) + L[0] * .12 : .75 + .5 * Math.cos(a) + L[0] * .12, alpha: al, L, time: t }); };

// ---- one frame
const ZONE = { top: () => wide ? ['low', 'low_m', 'word_l'] : ['port', 'port_m', 'word_p'], macro: () => ['macro', 'macro_m'], inside: () => ['leaf', 'jam', 'jamc', 'gan'], halves: () => ['cut', 'cut_m', 'berry', 'trio_m'], taste: () => ['berry', 'emerald', 'amber', 'trio_m'], melt: () => ['leaf', 'jam', 'jamc', 'gan'], stuff: () => ['top', 'top_m'], fly: () => ['fly_at', 'fly_bg', 'fly_dust'], box: () => ['box', 'box_m', 'box_r', 'box_e', 'box_a', 'lid'], after: () => [] };
const here = () => { let j = 0; ids.forEach((id, i) => { if (site.Y >= S[id].top - V * .6) j = i; }); return j; };
let zone = -1; const stock = () => { const j = here(); if (j === zone) return; zone = j; const near = new Set, keep = new Set; ids.forEach((id, i) => ZONE[id]().forEach(n => { if (i >= j - 1 && i <= j + 2) near.add(n); if (i >= j - 2 && i <= j + 3) keep.add(n); })); for (const n in sc.tx) if (!keep.has(n)) sc.drop(n); near.forEach(n => sc.load(n)); };
const draw = (t, L, on) => {
  const h = P('top'), m = P('macro'), i = P('inside'), v = P('halves'), k = P('taste'), e = P('melt'), n = P('stuff'), f = P('fly'), b = P('box'), ti = T('inside'), te = T('melt'), tn = T('stuff'), tf = T('fly'), tb = T('box'); sc.begin(); stack = null; site.blade(0);
  if (ti < 1) hero((site.Y - S.top.top) / V, t, L, on);
  if (ti > 0 && v < 1 && T('taste') < 1) { const w = ti < 1; if (w) sc.open(ti * 1.04, W * (wide ? .69 : .5), V * .55, [.9, .28, .24]); room(i, v, t, L); if (w) sc.shutEnd(); }
  const X = clamp((v - .70) / .30); if (X > 0 && te < 1) { const w = X < 1, r = R.trio(); if (w) sc.open(X * 1.04, r[0] + r[2] * .49, r[1] + r[2] * .95, [.9, .28, .24]); taste(t, L, 1); if (w) sc.shutEnd(); }
  if (te > 0 && tn < 1) { const w = te < 1; if (w) sc.open(te * 1.04, W * (wide ? .67 : .5), V * .6, KIND[site.cur].hot.map(c => c * .8)); melt(e, t, L); if (w) sc.shutEnd(); }
  if (tn > 0 && tf < .7) { const w = tn < 1; if (w) sc.open(tn * 1.04, W * (wide ? .67 : .5), V * .6, KIND[site.cur].hot.map(c => c * .6)); stuff(n, t, L, 1 - sm(0, .55, tf)); if (w) sc.shutEnd(); }
  const wf = sm(.80, 1, f) * .45 + tb * .55; if (tf > 0 && tb < 1) { if (wf > .5) box(b, t, L, sm(.5, .95, wf)); fly(f, tf, wf, t, L); } else if (tb >= 1) box(b, t, L, 1);
  root.classList.toggle('pale', te > .52 && tn < .5);
};

// ---- words over the film
const says = $$('[data-t]').map(el => { const [a, b] = el.dataset.t.split(',').map(Number); return { el, a, b, id: el.closest('section').id, k: -1, o: -1 }; });
const words = on => { for (const s of says) { const p = P(s.id), w = Math.min(.09, 70 / Math.max(S[s.id].h / V * 100 - 100, 60) * .22), k = +Math.min(sm(s.a, s.a + w, p), s.id === 'top' ? sm(.35, 1, on) : 1).toFixed(3), o = +(1 - sm(s.b - w * .7, s.b, p)).toFixed(3); if (k === s.k && o === s.o) continue; s.k = k; s.o = o; s.el.style.visibility = k > 0 && o > 0 ? 'visible' : 'hidden'; s.el.style.setProperty('--k', k); s.el.style.opacity = o; } };
const blade = document.createElement('div'); blade.id = 'blade'; blade.setAttribute('aria-hidden', 'true'); $('#inside .pin').append(blade); blade.style.cssText = 'left:0;top:0;width:2px;visibility:hidden;background:linear-gradient(#ffe9c400,#ffe9c4 30%,#fff 92%,#ffe9c400);box-shadow:0 0 16px 2px #ffcf8a88;transform-origin:top'; let bv = 0;
site.blade = (k, o = 0, x = 0, y = 0, h = 0) => { if (!k && !bv) return; bv = k; blade.style.visibility = k ? 'visible' : 'hidden'; if (!k) return; blade.style.height = h + 'px'; blade.style.opacity = o; blade.style.transform = `translate(${x - 1}px,${y}px) scaleY(${k})`; };
const tags = $$('#layers li'), notes = $$('#notes li'), marks = $$('#mark path'); let tv = 0, nv = 0, mk = -1;
const pins = { macro: $('#macro .pin'), taste: $('#taste .pin') }; let sv = -1, tv2 = -1;
const labels = () => {
  { const m = P('macro'), s = +(sm(-.7, -.15, m) * (1 - sm(.80, 1, m))).toFixed(2); if (s !== sv) { sv = s; pins.macro.style.setProperty('--s', s); } const q = +(sm(.42, .78, T('taste')) * (1 - sm(0, .4, T('melt')))).toFixed(2); if (q !== tv2) { tv2 = q; pins.taste.style.opacity = q; } }
  if (stack) { tv = 1; const q = stack, X = [5, 4, 3, 2, 1, 0], mid = [.05, .28, .66, 1.05, .52, 1.36], rr = [.96, .9, .94, .74, 1.10, .5]; let was = -99; tags.forEach((el, j) => { const l = X[j], h = q.Y[l] + mid[l], yy = q.y - h * Math.cos(q.el) * q.u / (1 - h * Math.sin(q.el) / 7), x = wide ? q.x + q.u * 1.75 : W * .575, y = Math.max(yy, was + (V < 480 ? 25 : V < 620 ? 34 : wide ? 64 : 44)), a = sm(.62 + j * .045, .78 + j * .045, q.a); was = y; el.style.visibility = 'visible'; el.style.opacity = a; el.style.setProperty('--w', Math.max(10, (x - q.x - q.u * rr[l] - 2) * a) + 'px'); el.style.transform = `translate(${x}px,${y - 14}px)`; }); } else if (tv) { tv = 0; tags.forEach(el => el.style.visibility = 'hidden'); }
  const n = P('stuff'), a = sm(.02, .16, n) * (1 - sm(.88, .98, n)); if (a > 0 && V > 480) { nv = 1; const r = stuffR(n); notes.forEach((el, j) => { const [u, v, d] = el.dataset.a.split(',').map(Number); el.className = ['up', 'down', 'left', 'right'][d]; el.style.visibility = 'visible'; el.style.opacity = sm(j * .15, .5 + j * .15, a); el.style.transform = `translate(${r[0] + u * r[2]}px,${r[1] + v * r[3]}px)`; }); } else if (nv) { nv = 0; notes.forEach(el => el.style.visibility = 'hidden'); }
  const c = Math.round(clamp(site.Y / Math.max(S.after.top - V * .5, 1)) * marks.length); if (c !== mk) { mk = c; marks.forEach((p, i) => p.classList.toggle('on', i < c)); }
};

// ---- flavours: scrolling passes through all three, a tap goes straight to one
const picks = $$('#pick button'), arts = $$('#taste article'), STOP = [.14, .5, .86];
const pick = i => { if (i === site.cur) return; flip = { a: site.cur, b: i, t: calm ? 9 : 0 }; site.cur = i; picks.forEach((b, j) => { b.setAttribute('aria-checked', j === i); b.tabIndex = j === i ? 0 : -1; }); arts.forEach((a, j) => a.classList.toggle('on', j === i)); root.style.setProperty('--dark', KIND[i].dark); site.ting?.(i); };
arts[0].classList.add('on'); root.style.setProperty('--dark', KIND[0].dark);
const choose = (i, focus) => { const y = S.taste.top + STOP[i] * (S.taste.h - V); scrollTo(0, y); site.Y = y; pick(i); if (focus) picks[i].focus({ preventScroll: true }); };
picks.forEach((b, i) => { b.onclick = () => choose(i); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); choose((i + d + 3) % 3, true); } }; });
{ let x0 = null, y0 = 0; const pin = $('#taste .pin'); pin.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true }); pin.addEventListener('touchend', e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0; if (Math.abs(dx) > 54 && Math.abs(dx) > 1.6 * Math.abs(t.clientY - y0)) choose(clamp(site.cur - Math.sign(dx), 0, 2)); x0 = null; }, { passive: true }); }

// ---- warmth of a finger
const hold = $('#hold'), deg = $('#deg'), mt = $('#mt'), mp = $('#mp'); let warm = 0, mood = 0, dv = 0;
const MOOD = [['Тает при 34°.', 'Палец почти такой же тёплый. Прижмите конфету и подождите.'], ['Вот и всё.', 'Поэтому её не жуют. Отпустите, и время пойдёт назад.']];
hold.addEventListener('pointerdown', e => { warm = 1; site.wake?.(); try { hold.setPointerCapture(e.pointerId); } catch { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) hold.addEventListener(n, () => warm = 0); hold.addEventListener('contextmenu', e => e.preventDefault()); hold.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); warm = 1; } }); hold.addEventListener('keyup', () => warm = 0);
const thaw = dt => { const e = P('melt'); if (e < -.8 || e > 1.6) { site.heat = 0; return; } const base = sm(.80, 1.12, e) * .8, k = warm ? 1 : base; site.heat = k > site.heat ? Math.min(k, site.heat + dt / (warm ? 2.7 : .8)) : Math.max(k, site.heat - dt / 1.9); const d = Math.round(20 + 14 * Math.pow(site.heat, .8)); if (d !== dv) { dv = d; deg.textContent = d + '°'; } const m = site.heat > .93 ? 1 : site.heat < .5 ? 0 : mood; if (m !== mood) { mood = m; mt.innerHTML = MOOD[m][0].replace(/ (\S+)$/, '&nbsp;$1'); mp.textContent = MOOD[m][1]; } };

// ---- the clock
let last = 0, onAt = 0, frames = 0, spent = 0, still = 0, skip = 0, moved = 0;
const tick = ms => {
  requestAnimationFrame(tick); if (document.hidden || !sc) return; const t = ms / 1000, raw = t - last; if (moved + 1.6 < t && !warm && !site.busy && !turn.v && flip.t >= 1 && !self.SHARP) { if (skip ^= 1) return; } const dt = Math.min(raw, .05); last = t;
  if (raw < .25 && !self.SHARP && moved + 1.2 > t) { spent += raw; if (++frames === 50) { if (spent / frames > .0265 && sharp > .52) { sharp *= .82; layout(); } frames = spent = 0; } }
  const y = scrollY; if (Math.abs(y - site.Y) > .4) moved = t; site.Y = calm || Math.abs(y - site.Y) > V * 3 ? y : site.Y + (y - site.Y) * (1 - Math.exp(-dt * 15)); if (Math.abs(y - site.Y) < .3) site.Y = y;
  if (flip.t < 1) flip.t += dt / 1.25; site.step?.(dt, t); swing(dt); site.glassStep(dt); thaw(dt); stock(); const L = light(t, dt), on = calm ? 1 : clamp((t - onAt) / 2.4), k = P('taste'); if (k > -.2 && k < 1.2) pick(k < .33 ? 0 : k < .67 ? 1 : 2); else if (k <= -.2 && site.cur && site.Y < S.taste.top) { flip = { a: 0, b: 0, t: 9 }; pick(0); flip.t = 9; }
  root.classList.toggle('atbox', T('box') > .55 && T('after') < .9); if (T('after') < 1) { sc.settle(dt); draw(t, L, on); } words(on); labels();
};
const touch = (x, y) => { aim[0] = (x / W - .5) * 1.05; aim[1] = (.5 - y / V) * .55; hand = moved = performance.now() / 1000; };
site.glassStep = dt => { const k = 1 - Math.exp(-dt * 7), w = Math.exp(-(performance.now() / 1000 - hand) / 2.2), m = Math.min(W, V) * (wide ? .20 : .15); glass.x += (clamp(aim[0] * 1.6, -1, 1) * m * w - glass.x) * k; glass.y += (clamp(-aim[1] * 2.2, -1, 1) * m * .7 * w - glass.y) * k; };
{ let px = 0, py = 0, id = 0; const go = (x, y, first, el, held) => { touch(x, y); if (!first && held && el?.closest?.('#inside .pin,#melt .pin')) { const d = (x - px) * .0105; turn.a += d; turn.v = mix(turn.v, d * 60, .35); turn.on = .06; } if (!first && sc && el?.closest?.('.rub')) { const dx = x - px, dy = y - py, n = Math.min(6, Math.ceil(Math.hypot(dx, dy) / 16)); for (let i = 1; i <= n; i++) sc.rub((px + dx * i / n) / W, (py + dy * i / n) / H, dx, dy); } px = x; py = y; };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') go(e.clientX, e.clientY, !id++, e.target, e.buttons & 1); }, { passive: true }); addEventListener('touchstart', e => go(e.touches[0].clientX, e.touches[0].clientY, true), { passive: true }); addEventListener('touchmove', e => go(e.touches[0].clientX, e.touches[0].clientY, false, e.target, 1), { passive: true }); }

// ---- links: cut to black, wait for the pictures, open again
const DOOR = { top: 0, inside: .04, taste: STOP[0], stuff: .5, box: 1 };
const goTo = site.goTo = (id, p) => { const y = S[id].top + p * Math.max(S[id].h - V, 0); if (!sc) return $('#' + id).scrollIntoView(); const all = [gl, $('main')]; all.forEach(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })); setTimeout(() => { scrollTo(0, y); site.Y = y; stock(); Promise.race([Promise.all(ZONE[id]().map(n => sc.load(n))), new Promise(r => setTimeout(r, 3500))]).then(() => setTimeout(() => all.forEach(e => { e.getAnimations().forEach(a => a.cancel()); e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420 }); }), 60)); }, 190); };
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const id = a.hash.slice(1); if (id in DOOR) { e.preventDefault(); goTo(id, DOOR[id]); } }));
site.go = (id, p) => { const y = S[id].top + p * Math.max(S[id].h - V, 0); scrollTo(0, y); };

// ---- start
const flat = () => { sc = null; root.classList.remove('js', 'gl'); root.classList.add('flat', 'on'); const PIC = { top: matchMedia('(min-aspect-ratio:1/1)').matches ? 'low' : 'ruby', macro: 'macro', inside: 'fly', halves: 'cut', taste: 'ruby', melt: 'amber', stuff: 'top', fly: 'emerald', box: 'box' }; for (const k in PIC) $('#' + k + ' .pin').style.backgroundImage = `linear-gradient(#0b010366,#0b010300 40%,#0b0103a0),url(img/still-${PIC[k]}.webp)`; };
(async () => {
  const bar = $$('#load path'), num = $('#load b'), order = bar.map((_, i) => i).sort((a, b) => (a * 7 % 24) - (b * 7 % 24)); let done = 0, shown = 0; const all = () => clamp(done / jobs.length);
  try { sc = site.sc = new Studio(gl); } catch (e) { console.warn(e); return flat(); }
  root.classList.add('gl'); gl.addEventListener('webglcontextlost', e => { e.preventDefault(); sc = null; }); gl.addEventListener('webglcontextrestored', () => location.reload()); layout();
  fetch('img/fly.json').then(r => r.json()).then(j => { let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; FD = j.s.map(a => { const g = a[0][0], big = Math.max(a[3], a[4]); return [...a, g === 'c' ? .75 + big / 150 + rnd() * .25 : g === 'g' ? .7 + big / 90 + rnd() * .5 : { ruby: 1, emerald: .9, amber: 1.12 }[a[0]], (rnd() - .5) * (g === 'c' ? 2.6 : g === 'g' ? 5 : .7)]; }).sort((a, b) => a[7] - b[7]); });
  const first = [...ZONE.top(), ...ZONE.macro()], jobs = first.map(n => sc.load(n)); jobs.push(document.fonts?.load ? Promise.race([Promise.all([document.fonts.load('40px Forum', 'Ф'), document.fonts.load('17px Jost', 'Ф')]), new Promise(r => setTimeout(r, 2500))]).catch(() => 0) : 0); jobs.forEach(j => Promise.resolve(j).then(() => done++));
  await new Promise(r => { const t0 = performance.now(), run = () => { const lim = Math.min(all(), (performance.now() - t0) / 700); shown += (lim - shown) * .2; if (lim - shown < .01) shown = lim; const n = Math.floor(shown * 24 + .01); order.forEach((o, i) => { const on = i < n; bar[o].classList.toggle('on', on); if (on) bar[o].style.setProperty('--o', .35 + (o * 37 % 10) / 16); }); num.textContent = Math.round(shown * 100); shown >= 1 || performance.now() - t0 > 15000 ? r() : requestAnimationFrame(run); }; run(); });
  layout(); site.Y = scrollY; stock(); site.open?.(); onAt = performance.now() / 1000; moved = onAt; root.classList.add('on'); requestAnimationFrame(tick);
  for (const id of ids) for (const n of ZONE[id]()) await sc.blob(n).catch(() => 0); // the rest arrives quietly, in reading order
})();
let rz = 0, lw = 0; addEventListener('resize', () => { const w = root.clientWidth; clearTimeout(rz); rz = setTimeout(() => { layout(); moved = performance.now() / 1000; }, w === lw ? 160 : 60); lw = w; }); addEventListener('load', layout); document.fonts?.ready.then(() => sc && layout());
