/* Посолонь. Данные о квартирах: цена, сторона света, часы прямого солнца. Всё вымышлено, но солнце считается честно. */
(function (root) {
  'use strict';
  const P = root.P, FULL = Math.PI * 2;
  const DIR = ['север', 'северо-восток', 'восток', 'юго-восток', 'юг', 'юго-запад', 'запад', 'северо-запад'];
  const az = F => (Math.atan2(F.nx, -F.nz) + FULL) % FULL, dirOf = a => DIR[Math.round(a / (Math.PI / 4)) % 8];
  P.ABOUT = {
    rassvet: ['Встречает солнце первым', 'Каменная сетка глубоких лоджий и сады на уступах. Дом спускается к озеру, чтобы никому не закрывать воду.'],
    utro: ['Свет для завтрака', 'Дерево, белые балконы по кругу и реечные ставни: сдвинул, и в комнате прохладно.'],
    polden: ['Солнце с девяти до трёх', 'Самый высокий. Балконы идут волной, на крыше сад под солнечным кольцом.'],
    vecher: ['Тёплый кирпич и длинные тени', 'Блоки сдвинуты, как книги в стопке. На сдвигах растут террасы.'],
    zakat: ['Последний луч достаётся ему', 'Медные ленты с круглыми углами. На закате весь дом горит.']
  };
  P.initData = function () {
    /* коробки домов для проверки тени */
    P.BLOCKS = []; P.HOUSES.forEach((h, hi) => { const D = h.style === 'wave' ? h.L : 18; let i = 0; while (i < h.floors.length) { let j = i; const f = h.floors[i]; while (j < h.floors.length && h.floors[j].xa === f.xa && h.floors[j].xb === f.xb && h.floors[j].ox === f.ox && h.floors[j].oz === f.oz) j++; P.BLOCKS.push({ hi, F: h.F, x0: f.xa + f.ox, x1: f.xb + f.ox, z0: f.oz - D, z1: f.oz, y0: i ? P.GH + i * P.FH : 0, y1: P.GH + j * P.FH }); i = j; } });
    let n = 0; for (const u of P.units) if (u) {
      const h = P.HOUSES[u.house], T = P.TYPES[u.type], a = az(u.F); u.t = T; u.id = u.n; u.area = T.net; u.az = a; u.dirs = [dirOf(a)]; if (T.corner) { const s = (a + (u.mirror ? 1 : -1) * Math.PI / 2 + FULL) % FULL; u.dirs.push(dirOf(s)); } // угловая: второй фасад
      const r = P.hash(u.n, 7, 3), k = 1 + .0065 * (u.floor - 2) + (u.back ? -.05 : .035) + (T.corner ? .02 : 0); u.price = Math.round(T.net * h.ppm * k * (1 - (T.net - 38) * .0011) / 50) * 50; // тысяч рублей
      u.free = r > .24; u.num = ++n; u.lake = !u.back; u.sun = P.sunHours(u); u.hours = u.sun.reduce((s, q) => s + q[1] - q[0], 0); u.when = u.sun.length ? (u.sun[0][0] + u.sun[u.sun.length - 1][1]) / 2 : 0; }
    P.HOUSES.forEach(h => { h.free = h.units.filter(u => u.free); h.from = Math.min(...h.free.map(u => u.price)); });
  };
  /* точка внутри какого-нибудь дома (с запасом pad)? */
  P.inHouse = function (p, pad) { for (const b of P.BLOCKS) { const F = b.F, dx = p[0] - F.x, dz = p[2] - F.z, u = dx * F.tx + dz * F.tz, o = dx * F.nx + dz * F.nz; if (u > b.x0 - pad && u < b.x1 + pad && o > b.z0 - pad && o < b.z1 + pad && p[1] > b.y0 - pad && p[1] < b.y1 + pad) return b; } return null; };
  /* видно ли точку c из глаза e, не мешает ли соседний дом */
  P.sees = function (e, c) { const d = [c[0] - e[0], c[1] - e[1], c[2] - e[2]], L = Math.hypot(d[0], d[1], d[2]), n = Math.ceil(L / 1.2); for (let i = 0; i < n; i++) { const k = i / n; if (L * (1 - k) < 3.6) break; if (P.inHouse([e[0] + d[0] * k, e[1] + d[1] * k, e[2] + d[2] * k], i < 3 ? 2.2 : .5)) return false; } return true; };
  /* луч из окна гостиной к солнцу: упёрся в соседний дом — тень */
  P.blocked = function (p, d, own) { for (const b of P.BLOCKS) { const F = b.F, dx = p[0] - F.x, dz = p[2] - F.z, o = [dx * F.tx + dz * F.tz, p[1], dx * F.nx + dz * F.nz], v = [d[0] * F.tx + d[2] * F.tz, d[1], d[0] * F.nx + d[2] * F.nz], lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1]; let t0 = .05, t1 = 900; for (let k = 0; k < 3; k++) { if (Math.abs(v[k]) < 1e-6) { if (o[k] < lo[k] || o[k] > hi[k]) { t0 = 2; t1 = 1; } continue; } let a = (lo[k] - o[k]) / v[k], c = (hi[k] - o[k]) / v[k]; if (a > c) [a, c] = [c, a]; if (a > t0) t0 = a; if (c < t1) t1 = c; } if (t0 < t1) return true; } return false; };
  P.windows = function (u) { const T = P.TYPES[u.type], W = []; const add = (x, side) => { if (side) { const X = u.mirror ? 0 : u.w, F = u.F, s = u.mirror ? -1 : 1, q = F.at(X + s * .35, 1.5, -x); W.push({ p: q, n: [F.tx * s, 0, F.tz * s] }); } else W.push({ p: u.F.at(u.mirror ? u.w - x : x, 1.5, .35), n: [u.F.nx, 0, u.F.nz] }); }; const lr = T.front.find(o => o.k === 'pan').room; for (const o of T.front) if (o.room === lr) add((o.x0 + o.x1) / 2); for (const o of T.side) add((o.x0 + o.x1) / 2, true); return W; };
  P.sunHours = function (u) { const W = P.windows(u), out = []; let on = null; for (let t = 6.4; t <= 17.6; t += 1 / 6) { const d = P.sunDir(t), lit = W.some(w => w.n[0] * d[0] + w.n[2] * d[2] > .12 && !P.blocked(w.p, d)); if (lit && on === null) on = t; if (!lit && on !== null) { if (t - on > .3) out.push([on, t]); on = null; } } if (on !== null) out.push([on, 17.6]); return out; };
  P.fmtT = t => { t = ((t % 24) + 24) % 24; let h = Math.floor(t), m = Math.round((t - h) * 60); if (m === 60) { h = (h + 1) % 24; m = 0; } return h + ':' + String(m).padStart(2, '0'); };
  P.fmtP = k => (Math.round(k / 100) / 10).toFixed(1).replace('.', ',').replace(',0', '') + ' млн ₽';
  P.fmtA = a => String(a).replace('.', ',') + ' м²';
  P.plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
  /* план квартиры чертежом: стены, окна, двери, мебель */
  P.planSVG = function (u, o) {
    o = o || {}; const T = P.TYPES[u.type], W = T.w, D = P.FLAT_D, E = P.WALL, S = 40, m = u.mirror, X = x => (m ? W - x : x) * S, rect = (x0, d0, x1, d1, c) => `<rect class="${c}" x="${Math.min(X(x0), X(x1)).toFixed(1)}" y="${((D - d1) * S).toFixed(1)}" width="${((x1 - x0) * S).toFixed(1)}" height="${((d1 - d0) * S).toFixed(1)}"/>`; let s = rect(0, 0, W, D, 'pw');
    for (const r of T.rooms) if (r[5] !== 'hall') s += rect(r[1], r[2], r[3], r[4], 'pr'); for (const h of T.hall) s += rect(h[0], h[1], h[2], h[3], 'pr'); for (const d of T.doors) s += rect(d[0], d[1], d[2], d[3], d[4] === 'e' ? 'pe' : 'pr'); for (const q of T.front) s += rect(q.x0, .06, q.x1, E - .06, 'pg'); for (const q of T.side) s += rect(W - E + .06, q.x0, W - .06, q.x1, 'pg'); const p = T.front.filter(q => q.k === 'pan'); s += rect(p[0].x0 - .35, -1.55, p[p.length - 1].x1 + .35, 0, 'pb');
    for (const f of o.fp || []) { const a = Math.atan2(f.s, f.c) * 180 / Math.PI, x = X(f.x), y = (D + f.z) * S, w = f.w * S, d = f.d * S, tr = `transform="rotate(${(m ? a : -a).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"`; if (f.t === 'rug' || f.t === 'rugr') continue; s += /round|plant|lamp|seat/.test(f.t) ? `<ellipse class="pf" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(w / 2).toFixed(1)}" ry="${(d / 2).toFixed(1)}"/>` : `<rect class="pf" ${tr} x="${(x - w / 2).toFixed(1)}" y="${(y - d / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${d.toFixed(1)}" rx="3"/>`; }
    return `<svg class="plan" viewBox="-6 -6 ${W * S + 12} ${(D + 1.6) * S + 12}" role="img" aria-label="План квартиры">${s}</svg>`;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
