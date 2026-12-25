/* Посолонь. Пять домов. План этажа — это ряды квартир; из них получаются отрезки фасада, а каждый дом рисует их по-своему. */
(function (root) {
  'use strict';
  const P = root.P, M = P.M, { Frame, F_FRONT, F_BACK, F_LEFT, F_RIGHT, F_TOP, F_BOTTOM } = P;
  const FH = 3.3, GH = 4.8, DEP = 18, FD = P.FLAT_D;
  P.FH = FH; P.GH = GH;
  const KIND = { living: 1, bed: 2, kid: 3, studio: 4, lobby: 6, corr: 7, shop: 8, core: 9 };
  P.KIND = KIND;
  const ALL = 63, OPEN = F_FRONT | F_LEFT | F_RIGHT | F_TOP | F_BOTTOM;

  /* ── Описание домов ─────────────────────────────────────── */
  const rows = (n, front, back, xa, xb, x) => Array.from({ length: n }, () => Object.assign({ front, back, xa, xb, ox: 0, oz: 0 }, x || {}));
  P.HOUSES = [
    { id: 'rassvet', name: 'Рассвет', phi: -76, R: 67, hour: 7, L: 32.4, ppm: 232, style: 'frame',
      floors: [].concat(rows(3, ['-C2', 'M1', 'S', 'C2'], ['-C2', 'core5.4', 'M1', 'C2'], -16.2, 16.2), rows(3, ['-C2', 'S', 'C2'], ['-C2', 'core5.4', 'C2'], -9, 16.2), rows(2, ['S', 'C2'], ['-C2', 'core5.4'], .9, 16.2)) },
    { id: 'utro', name: 'Утро', phi: -38, R: 66, hour: 9.8, L: 32.4, ppm: 218, style: 'wood',
      floors: [].concat(rows(9, ['-C2', 'M1', 'S', 'C2'], ['-C2', 'M1', 'core5.4', 'C2'], -16.2, 16.2), rows(3, ['-C3', 'S', 'C3'], ['-C2', 'M1', 'core5.4', 'C2'], -16.2, 16.2)) },
    { id: 'polden', name: 'Полдень', phi: 0, R: 62, hour: 12, L: 25.1, ppm: 264, style: 'wave',
      floors: [].concat(rows(16, null, null, -12.55, 12.55, { arm: ['-C2', 'M1'] }), rows(5, null, null, -12.55, 12.55, { arm: ['-C4'] })) },
    { id: 'vecher', name: 'Вечер', phi: 38, R: 67, hour: 14.2, L: 27, ppm: 224, style: 'brick',
      floors: [].concat(rows(3, ['-C2', 'M1', 'C2'], ['-C2', 'core7.2', 'C2'], -13.5, 13.5, { ox: -1.2, oz: .4 }), rows(4, ['-C2', 'M1', 'C2'], ['-C2', 'core7.2', 'C2'], -13.5, 13.5, { ox: 1.5, oz: 1.9 }), rows(4, ['-C2', 'M1', 'C2'], ['-C2', 'core7.2', 'C2'], -13.5, 13.5, { ox: -1.5, oz: -.6 }), rows(3, ['-C3', 'C3'], ['-C2', 'core7.2', 'C2'], -13.5, 13.5, { ox: .6, oz: 1.0 })) },
    { id: 'zakat', name: 'Закат', phi: 76, R: 67, hour: 17, L: 32.4, ppm: 238, style: 'ribbon',
      floors: [].concat(rows(3, ['-C2', 'S', 'M1', 'C2'], ['-C2', 'M1', 'core5.4', 'C2'], -16.2, 16.2), rows(3, ['-C2', 'S', 'C2'], ['-C2', 'core5.4', 'C2'], -16.2, 9), rows(2, ['-C2', 'S'], ['core5.4', 'C2'], -16.2, -.9)) }
  ];

  /* ── Из плана этажа — отрезки фасада по кругу ───────────── */
  function parse(s) { if (s.startsWith('core')) return { core: true, w: +s.slice(4) }; const m = s[0] === '-'; const T = P.TYPES[m ? s.slice(1) : s]; return { T, m, w: T.w }; }
  function opsFront(t) { // проёмы парадной стороны в координатах отрезка
    return t.T.front.map(o => { const r = t.T.rooms[o.room]; return t.m ? { x0: t.w - o.x1, x1: t.w - o.x0, k: o.k, room: o.room, rk: r[5], rx: t.w - r[3], rw: r[3] - r[1], rd: r[4] - r[2] } : { x0: o.x0, x1: o.x1, k: o.k, room: o.room, rk: r[5], rx: r[1], rw: r[3] - r[1], rd: r[4] - r[2] }; }).sort((a, b) => a.x0 - b.x0);
  }
  function opsSide(t, rev) { // проёмы торца; rev — отсчёт от коридора к фасаду
    return t.T.side.map(o => { const r = t.T.rooms[o.room]; return rev ? { x0: FD - o.x1, x1: FD - o.x0, k: o.k, room: o.room, rk: r[5], rx: FD - r[4], rw: r[4] - r[2], rd: r[3] - r[1], side: true } : { x0: o.x0, x1: o.x1, k: o.k, room: o.room, rk: r[5], rx: r[2], rw: r[4] - r[2], rd: r[3] - r[1], side: true }; }).sort((a, b) => a.x0 - b.x0);
  }
  function addUnit(ctx, t, F, fl, back) {
    const h = ctx.h, u = { n: P.units.length, house: ctx.hi, floor: fl.f, type: t.T.id, mirror: t.m, F, back, y: fl.y, h: fl.h, w: t.w };
    P.units.push(u); h.units.push(u); return u;
  }
  /* список отрезков этажа: {F, w, kind: front|side|corr|core|blank, ops, unit} — F стоит на полу этажа */
  function segments(ctx, fl) {
    const S = [], B = ctx.F, y = fl.y;
    const mk = (row, F, back) => { let u = 0; const out = []; for (const s of row) { const t = parse(s), G = F.sub(u); if (t.core) { S.push({ F: G, w: t.w, kind: 'core', ops: [] }); out.push(null); } else { const un = addUnit(ctx, t, G, fl, back); S.push({ F: G, w: t.w, kind: 'front', ops: opsFront(t), unit: un, t }); out.push({ t, un }); } u += t.w; } return out; };
    const side = (F, e, rev) => { if (e && e.t.T.corner) S.push({ F, w: FD, kind: 'side', ops: opsSide(e.t, rev), unit: e.un, t: e.t }); else S.push({ F, w: FD, kind: 'blank', ops: [], unit: e && e.un }); };
    if (fl.arm) { // башня: четыре «крыла» вокруг лифтов
      const s = ctx.h.L, c = [B.sub(-s / 2, y, 0)]; for (let i = 1; i < 4; i++) { const p = c[i - 1].sub(s, 0, 0); c.push(new Frame(p.x, p.y, p.z, -p.nx, -p.nz)); }
      const ends = c.map((F, i) => mk(fl.arm, F, i === 2 ? 2 : i ? 1 : 0));
      for (let i = 0; i < 4; i++) side(c[i].sub(s - FD), ends[(i + 1) % 4][0], true);
      return S;
    }
    const X = fl.ox, Z = fl.oz, w = fl.xb - fl.xa;
    const Ff = B.sub(fl.xa + X, y, Z), r0 = B.sub(fl.xb + X, y, Z), Fr = new Frame(r0.x, r0.y, r0.z, -r0.nx, -r0.nz), b0 = Fr.sub(DEP), Fb = new Frame(b0.x, b0.y, b0.z, -b0.nx, -b0.nz), l0 = Fb.sub(w), Fl = new Frame(l0.x, l0.y, l0.z, -l0.nx, -l0.nz);
    const f = mk(fl.front, Ff, 0), b = mk(fl.back, Fb, 2), lastf = f[f.length - 1], lastb = b[b.length - 1];
    side(Fr, lastf, false); S.push({ F: Fr.sub(8), w: 2, kind: 'corr', ops: [{ x0: .5, x1: 1.5, k: 'win', rk: 'corr', rx: 0, rw: 2, rd: 9 }] }); side(Fr.sub(10), b[0], true);
    side(Fl, lastb, false); S.push({ F: Fl.sub(8), w: 2, kind: 'corr', ops: [{ x0: .5, x1: 1.5, k: 'win', rk: 'corr', rx: 0, rw: 2, rd: 9 }] }); side(Fl.sub(10), f[0], true);
    fl.box = { Ff, Fr, Fb, Fl, w };
    return S;
  }

  /* ── Общие детали ───────────────────────────────────────── */
  function wall(m, F, w, y0, y1, H, o) { // стена с дырами
    let u = 0; for (const h of H) { m.sheet(F, u, h.x0, y0, y1, o); m.sheet(F, h.x0, h.x1, y0, h.y0, o); m.sheet(F, h.x0, h.x1, h.y1, y1, o); u = h.x1; } m.sheet(F, u, w, y0, y1, o);
  }
  function reveal(m, F, h, o0, o1, mt) { // откосы
    const k = m.mat; if (mt !== undefined) m.mat = mt;
    m.quad(F.at(h.x0, h.y0, o1), F.at(h.x0, h.y0, o0), F.at(h.x0, h.y1, o0), F.at(h.x0, h.y1, o1), F.tx, 0, F.tz);
    m.quad(F.at(h.x1, h.y0, o0), F.at(h.x1, h.y0, o1), F.at(h.x1, h.y1, o1), F.at(h.x1, h.y1, o0), -F.tx, 0, -F.tz);
    m.slab(F, h.x0, h.x1, o0, o1, h.y0, true); m.slab(F, h.x0, h.x1, o0, o1, h.y1, false); m.mat = k;
  }
  /* рама: бруски с лицом и внутренними гранями; o — наружная плоскость рамы */
  function sash(m, F, x0, x1, y0, y1, o, n, b, dep, tr) {
    b = b || .07; dep = dep || .08; const i = o - dep;
    m.box(F, x0, x0 + b, y0, y1, i, o, F_FRONT | F_RIGHT); m.box(F, x1 - b, x1, y0, y1, i, o, F_FRONT | F_LEFT); m.box(F, x0 + b, x1 - b, y1 - b, y1, i, o, F_FRONT | F_BOTTOM); m.box(F, x0 + b, x1 - b, y0, y0 + b, i, o, F_FRONT | F_TOP);
    for (let k = 1; k < n; k++) { const x = x0 + (x1 - x0) * k / n; m.box(F, x - b * .5, x + b * .5, y0 + b, y1 - b, i, o, F_FRONT | F_LEFT | F_RIGHT); }
    if (tr) m.box(F, x0 + b, x1 - b, tr - b * .4, tr + b * .4, i, o, F_FRONT | F_TOP | F_BOTTOM);
  }
  function pane(c, F, x0, x1, y0, y1, o, op, unit) {
    c.g.u = unit ? unit.n : 0; const seed = unit ? (unit.n * 7 + (op.room || 0) * 3 + (op.side ? 1 : 0)) : Math.floor(c.r() * 255);
    c.g.pane(F, x0, x1, y0, y1, o, op.rx, op.rw, op.rd, KIND[op.rk] || 1, seed, 0);
  }
  /* окно целиком: откос, рама, стекло */
  function win(c, F, h, op, unit, rev, o) {
    const m = c.m, k = m.mat; reveal(m, F, h, o.face - rev, o.face, o.jamb); m.mat = o.frame === undefined ? M.bronze : o.frame;
    const w = h.x1 - h.x0, n = o.n || Math.max(1, Math.round(w / 1.05)); sash(m, F, h.x0, h.x1, h.y0, h.y1, o.face - rev + .08, n, o.b, .08, o.tr);
    pane(c, F, h.x0 + .03, h.x1 - .03, h.y0 + .03, h.y1 - .03, o.face - rev + .005, op, unit); m.mat = k;
  }
  /* стеклянное ограждение с поручнем */
  function rail(c, F, u0, u1, y, o, h, cap) {
    h = h || 1.1; c.t.u = c.m.u; c.t.sheet(F, u0, u1, y + .06, y + h, o); const m = c.m, k = m.mat, l = m.lod; m.lod = 1; m.mat = cap === undefined ? M.bronze : cap; m.box(F, u0, u1, y + h, y + h + .05, o - .035, o + .035, ALL & ~(F_LEFT | F_RIGHT)); m.box(F, u0, u1, y, y + .07, o - .025, o + .025, F_FRONT | F_BACK | F_TOP); m.mat = k; m.lod = l;
  }
  /* вещи на балконе: кресла, столик, горшки */
  function props(c, F, u0, u1, y, o0, o1) {
    const m = c.m, r = c.r, k = m.mat, l = m.lod, t0 = m.tint; m.lod = 1; const w = u1 - u0, dep = o1 - o0; if (w < 1.4) { m.lod = l; return; }
    const pot = (u, o, s) => { m.mat = M.paint; m.tint = r() < .5 ? 3 : 4; const p = F.at(u, y, o); m.cyl(p[0], p[1], p[1] + .42 * s, p[2], .15 * s, .2 * s, 6, 0); const q = r(); c.gr.push([p[0], p[1] + .36 * s, p[2], (q < .7 ? 1.0 : .75) * s, q < .7 ? 10 : q < .85 ? 7 : 9, m.u]); };
    const chair = (u, o) => { m.mat = M.paint; m.tint = c.seat; m.box(F, u - .3, u + .3, y + .28, y + .42, o - .3, o + .3, ALL); m.box(F, u - .3, u + .3, y + .42, y + .82, o - .34, o - .22, ALL); };
    const q = r(); if (q < .78) { const a = u0 + .5 + r() * Math.max(0, w - 2.6); chair(a, o0 + dep * .45); if (w > 2.4) { m.mat = M.paint; m.tint = 5; const p = F.at(a + .75, y, o0 + dep * .5); m.cyl(p[0], p[1] + .42, p[1] + .47, p[2], .27, .27, 8, 2); m.cyl(p[0], p[1], p[1] + .42, p[2], .03, .03, 4, 0); chair(a + 1.5, o0 + dep * .45); } }
    if (r() < .7) pot(u1 - .35, o0 + dep * .7, .8 + r() * .6); if (r() < .45) pot(u0 + .3, o0 + dep * .72, .7 + r() * .5);
    m.mat = k; m.lod = l; m.tint = t0;
  }
  /* зелёный ящик с кустами */
  function planter(m, F, u0, u1, y, o0, o1, h, r, mt) {
    const k = m.mat; m.mat = mt === undefined ? M.concrete : mt; m.box(F, u0, u1, y, y + h, o0, o1, ALL & ~F_BOTTOM); const n = Math.max(1, Math.round((u1 - u0) / .72)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const p = F.at(u0 + (i + .5 + (r() - .5) * .3) * w, y + h - .08, (o0 + o1) / 2), q = r(); m.gr.push([p[0], p[1], p[2], .72 + r() * .42, q < .62 ? 5 : q < .8 ? 6 : 7, 0]); } m.mat = k; }
  function boxAt(m, F, u, o, w, d, y0, y1, mask) { m.box(F, u - w / 2, u + w / 2, y0, y1, o - d / 2, o + d / 2, mask === undefined ? ALL & ~F_BOTTOM : mask); }
  /* первый этаж: колонны, витрины, парадный вход посередине парадной стороны */
  function ground(c, B, o) {
    const m = c.m, { Ff, Fr, Fb, Fl, w } = B, H = GH - .5, st = o.pier, r = c.r;
    const run = (F, W, entry) => {
      const n = Math.max(2, Math.round(W / 3.6)), s = W / n; m.mat = o.wall; m.u = 0;
      for (let i = 0; i < n; i++) {
        const a = i * s, h = { x0: a + st / 2, x1: a + s - st / 2, y0: .12, y1: H - .45 }, mid = entry && Math.abs(a + s / 2 - W / 2) < s * .75; m.mat = o.wall;
        wall(m, F.sub(a), s, 0, H, [{ x0: st / 2, x1: s - st / 2, y0: h.y0, y1: h.y1 }], 0);
        const op = { rk: mid ? 'lobby' : 'shop', rx: Math.floor(i / 2) * 2 * s, rw: s * 2, rd: 7 }; win(c, F, h, op, null, .35, { face: 0, n: mid ? 4 : 2, frame: o.frame, jamb: o.wall, tr: h.y1 - .75 });
      }
    };
    run(Ff, w, true); run(Fr, DEP, false); run(Fb, w, false); run(Fl, DEP, false);
    // козырёк входа
    const e = w / 2; m.mat = o.canopy; m.box(Ff, e - 3.4, e + 3.4, 3.35, 3.6, 0, 3.2, ALL); m.mat = M.glow; m.slab(Ff, e - 3.0, e + 3.0, .4, 2.9, 3.34, false); m.mat = o.frame; for (const s of [-3.1, 3.1]) m.box(Ff, e + s - .08, e + s + .08, 0, 3.35, 2.8, 2.96, ALL);
    m.mat = M.granite; m.box(Ff, e - 3.8, e + 3.8, -.02, .12, 0, 3.6, ALL & ~F_BOTTOM);
    for (const s of [-4.9, 4.9]) planter(m, Ff, e + s - 1.0, e + s + 1.0, 0, 1.2, 2.2, .55, r, M.granite);
  }
  /* кровля: парапет, гравий, техника */
  function roof(c, B, y, o) {
    const m = c.m, { Ff, w } = B, r = c.r, t = .3, p = o.par === undefined ? .9 : o.par, G = Ff.sub(0, y - Ff.y + (c.F.y || 0), 0); m.u = 0;
    m.mat = o.mat; m.box(G, 0, w, 0, p, -t, 0, ALL & ~F_BOTTOM); m.box(G, 0, w, 0, p, -DEP, -DEP + t, ALL & ~F_BOTTOM); m.box(G, 0, t, 0, p, -DEP + t, -t, ALL & ~(F_BOTTOM | F_FRONT | F_BACK)); m.box(G, w - t, w, 0, p, -DEP + t, -t, ALL & ~(F_BOTTOM | F_FRONT | F_BACK));
    m.mat = M.sedum; m.slab(G, t, w - t, -DEP + t, -t, .25, true);
    if (o.head !== false) { m.mat = o.headmat === undefined ? o.mat : o.headmat; const hx = o.hx === undefined ? w * .62 : o.hx; m.box(G, hx - 3.2, hx + 3.2, .25, 3.3, -14.2, -9.2, ALL & ~F_BOTTOM); m.mat = M.dark; m.box(G, hx - 3.45, hx + 3.45, 3.3, 3.5, -14.5, -8.9, ALL); m.mat = M.white; m.lod = 1; for (let i = 0; i < 5; i++) { const x = r.range(2, w - 2), z = -r.range(3, 16); if (Math.abs(x - hx) > 5) { m.tint = 118 + r.int(20); m.box(G, x - .8, x + .8, .25, 1.35, z - .6, z + .6, ALL & ~F_BOTTOM); m.mat = M.dark; m.box(G, x - .6, x + .6, 1.35, 1.42, z - .45, z + .45, ALL & ~F_BOTTOM); m.mat = M.white; } } m.lod = 0; m.tint = 128; }
  }
  /* терраса на уступе: настил, ящики с зеленью, пергола, шезлонги */
  function terrace(c, G, w, d, open, o) { // G: рамка у задней-левой точки: u вдоль 0..w, o от 0 до d (к двору)
    const m = c.m, r = c.r; m.u = 0; m.lod = 0; m.mat = M.deck; m.slab(G, 0, w, 0, d, .06, true);
    planter(m, G, .5, w - .5, 0, d - 1.1, d - .45, .5, r, o.plant); if (open) planter(m, open > 0 ? new Frame(...G.at(w - .45, 0, .5), G.nx, G.nz) : new Frame(...G.at(.45, 0, d - 1.2), -G.nx, -G.nz), 0, d - 1.8, 0, -.65 * 0, .62, .5, r, o.plant);
    // пергола
    const px = w * .5, pz = d * .34, pw = Math.min(5.2, w - 1.6), pd = 3.8, h = 2.75; m.mat = o.wood ? M.wood : M.bronze; for (const a of [-1, 1]) for (const b of [-1, 1]) boxAt(m, G, px + a * pw / 2, pz + b * pd / 2, .14, .14, .06, h, ALL & ~(F_BOTTOM | F_TOP)); for (const b of [-1, 1]) m.box(G, px - pw / 2 - .2, px + pw / 2 + .2, h, h + .18, pz + b * pd / 2 - .06, pz + b * pd / 2 + .06, ALL); const n = Math.round(pw / .42); for (let i = 0; i <= n; i++) { const x = px - pw / 2 + pw * i / n; m.box(G, x - .035, x + .035, h + .18, h + .3, pz - pd / 2 - .25, pz + pd / 2 + .25, ALL); }
    m.lod = 1; m.mat = M.paint; m.tint = c.seat; m.box(G, px - 1.6, px + 1.2, .06, .42, pz - 1.4, pz - .55, ALL & ~F_BOTTOM); m.box(G, px - 1.6, px + 1.2, .42, .8, pz - 1.55, pz - 1.3, ALL & ~F_BOTTOM); m.box(G, px - 1.6, px - .75, .06, .42, pz - .55, pz + .9, ALL & ~F_BOTTOM); m.tint = 5; m.box(G, px - .3, px + .9, .3, .36, pz + .1, pz + .8, ALL); for (let i = 0; i < 2; i++) { const x = w * (.3 + .32 * i), z = d * .68; m.tint = 1; m.box(G, x - .35, x + .35, .22, .34, z - .9, z + .6, ALL); m.quad(G.at(x - .35, .34, z - .6), G.at(x + .35, .34, z - .6), G.at(x + .35, .85, z - 1.1), G.at(x - .35, .85, z - 1.1), G.nx * .6, .8, G.nz * .6); }
    for (let i = 0; i < 3; i++) { const p = G.at(r.range(.8, w - .8), .06, r.range(.8, d - 1.6)); m.mat = M.paint; m.tint = 4; m.cyl(p[0], p[1], p[1] + .55, p[2], .24, .32, 7, 0); m.gr.push([p[0], p[1] + .45, p[2], 1.5 + r() * .5, 10, 0]); } m.lod = 0; m.tint = 128;
  }

  /* ── «Рассвет»: каменная сетка глубоких лоджий, уступы к озеру ── */
  function frameHouse(c) {
    const m = c.m, LG = 1.5, sl = .42; let prev = null;
    c.fl.forEach((fl, i) => {
      const S = segments(c, fl), top = i === c.fl.length - 1, H = fl.h;
      for (const s of S) {
        const F = s.F, fr = s.kind === 'front'; m.u = s.unit ? s.unit.n : 0; m.tint = 128;
        if (fr) {
          m.mat = M.plaster; const hs = s.ops.map(o => ({ x0: o.x0, x1: o.x1, y0: .06, y1: 2.72, op: o })); wall(m, F, s.w, 0, H, hs, 0); for (const h of hs) win(c, F, h, h.op, s.unit, .22, { face: 0, jamb: M.plaster });
          // лоджия: пол, потолок, рёбра
          m.mat = M.stone; m.box(F, 0, s.w, -sl + .02, .04, LG - .02, LG, F_FRONT); m.mat = M.deck; m.slab(F, 0, s.w, 0, LG, .04, true); m.mat = M.soffit; m.slab(F, 0, s.w, 0, LG, H - sl + .02, false);
          m.mat = M.stone; m.sheet(F, 0, s.w, H - sl + .02, H + .04, LG); const cut = [0]; for (let k = 1; k < hs.length; k++) cut.push((hs[k - 1].x1 + hs[k].x0) / 2); cut.push(s.w);
          for (let k = 0; k < cut.length; k++) { const x = cut[k], a = k === 0 ? 0 : k === cut.length - 1 ? x - .24 : x - .2, b = k === 0 ? .24 : k === cut.length - 1 ? x : x + .2; m.box(F, a, b, .04, H - sl + .02, 0, LG, F_FRONT | F_LEFT | F_RIGHT); }
          for (let k = 1; k < cut.length; k++) { const a = cut[k - 1] + .22, b = cut[k] - .22; rail(c, F, a, b, .04, LG - .16, 1.08); if (hs[k - 1].op.k === 'pan') props(c, F, a + .1, b - .1, .04, .15, LG - .25); }
        } else if (s.kind === 'core') { m.mat = M.stone; const hs = [{ x0: 1.2, x1: 2.1, y0: .5, y1: 2.6 }, { x0: s.w - 2.1, x1: s.w - 1.2, y0: .5, y1: 2.6 }]; wall(m, F, s.w, -sl, H - sl, hs, LG - .5); for (const h of hs) win(c, F, h, { rk: 'core', rx: 0, rw: s.w, rd: 4 }, null, .3, { face: LG - .5 }); m.box(F, 0, .02, -sl, H - sl, 0, LG - .5, F_LEFT); m.box(F, s.w - .02, s.w, -sl, H - sl, 0, LG - .5, F_RIGHT); }
        else { m.mat = M.stone; const hs = s.ops.map(o => ({ x0: o.x0, x1: o.x1, y0: o.rk === 'corr' ? .3 : .5, y1: 2.72, op: o })); wall(m, F, s.w, -sl, H - sl, hs, 0); for (const h of hs) win(c, F, h, h.op, s.unit, .3, { face: 0, jamb: M.stone }); }
      }
      if (i === 0 || top) { // пояс над первым этажом и карниз
      }
      const nx = c.fl[i + 1];
      if (nx && nx.xa !== fl.xa) { const w = nx.xa - fl.xa, G = fl.box.Ff.sub(0, H, -DEP); terrace(c, G, w, DEP + LG, 0, { plant: M.stone, wood: true }); m.mat = M.stone; m.box(fl.box.Ff, 0, w, H - .02, H + .5, LG - .3, LG, ALL & ~F_BOTTOM); m.box(fl.box.Ff, 0, .3, H - .02, H + .5, -DEP - LG, LG - .3, ALL & ~F_BOTTOM); m.box(fl.box.Ff, .3, w, H - .02, H + .5, -DEP - LG, -DEP - LG + .3, ALL & ~F_BOTTOM); m.mat = M.deck; m.slab(fl.box.Ff, .3, w, -DEP - LG, -DEP, H + .05, true); rail(c, fl.box.Ff, .3, w, H + .5, LG - .15, .6); }
    });
    const T = c.fl[c.fl.length - 1], B = Object.assign({}, T.box), y = T.y + T.h; m.u = 0; m.mat = M.stone; // козырёк-рама последнего этажа
    for (const [F, s] of [[T.box.Ff, 1], [T.box.Fb, 1]]) { m.box(F, 0, T.box.w, T.h - .4, T.h + .02, 0, LG, ALL & ~F_BACK); }
    roof(c, { Ff: B.Ff.sub(0, 0, 0), w: B.w }, y, { mat: M.stone, hx: B.w * .4 });
    ground(c, { Ff: c.fl[0].box.Ff.sub(0, -GH, 0), Fr: c.fl[0].box.Fr.sub(0, -GH), Fb: c.fl[0].box.Fb.sub(0, -GH), Fl: c.fl[0].box.Fl.sub(0, -GH), w: c.fl[0].box.w }, { wall: M.stone, frame: M.bronze, pier: .9, canopy: M.stone });
    const g = c.fl[0].box; m.mat = M.stone; for (const F of [g.Ff, g.Fb]) m.box(F, 0, g.w, -.45, .03, 0, LG, F_FRONT | F_BOTTOM | F_LEFT | F_RIGHT);
    for (const F of [g.Fr, g.Fl]) m.sheet(F, 0, DEP, -.5, -.4, 0);
    m.mat = M.stone; for (const F of [g.Ff, g.Fb]) { const n = Math.round(g.w / 5.4); for (let k = 0; k <= n; k++) { const x = P.clamp(g.w * k / n, .35, g.w - .35); if (Math.abs(x - g.w / 2) > 2.9) m.box(F, x - .3, x + .3, -GH, -.45, LG - .62, LG - .02, ALL & ~(F_TOP | F_BOTTOM)); } }
  }

  /* ── «Утро»: дерево, белые плиты вокруг, раздвижные реечные ставни ── */
  function louver(m, F, u0, u1, y0, y1, o) { const w = u1 - u0, n = Math.round(w / .125); m.mat = M.wood; m.box(F, u0, u1, y0, y0 + .07, o - .04, o + .04, ALL); m.box(F, u0, u1, y1 - .07, y1, o - .04, o + .04, ALL); for (let i = 0; i <= n; i++) { const x = u0 + .025 + (w - .05) * i / n; m.tint = 118 + ((i * 37) % 20); m.box(F, x - .022, x + .022, y0 + .07, y1 - .07, o - .035, o + .035, F_FRONT | F_LEFT | F_RIGHT | F_BACK); } m.tint = 128; }
  function woodHouse(c) {
    const m = c.m, BD = 1.55, r = c.r;
    c.fl.forEach((fl, i) => {
      const S = segments(c, fl), H = fl.h, { Ff, Fr, Fb, Fl, w } = fl.box, up = i >= 9;
      // плита-балкон вокруг всего дома
      m.u = 0; m.tint = 128; const t = .26;
      for (const [F, W] of [[Ff, w], [Fr, DEP], [Fb, w], [Fl, DEP]]) { m.mat = M.white; m.sheet(F, -BD, W + BD, -t, .03, BD); const A = F.at(-BD, .03, BD), B = F.at(W + BD, .03, BD), C = F.at(W, .03, 0), D = F.at(0, .03, 0); m.mat = M.deck; m.quad(A, B, C, D, 0, 1, 0); m.mat = M.soffit; const e = -t; m.quad(F.at(0, e, 0), F.at(W, e, 0), F.at(W + BD, e, BD), F.at(-BD, e, BD), 0, -1, 0); rail(c, F, -BD + .1, W + BD - .1, .03, BD - .1, 1.05, M.white); }
      for (const s of S) {
        const F = s.F; m.u = s.unit ? s.unit.n : 0; m.mat = M.wood; m.tint = 120 + Math.floor(P.hash(i, s.w * 10, 3) * 16);
        if (s.kind === 'core') { m.mat = M.plaster; const hs = [{ x0: 1.5, x1: s.w - 1.5, y0: .1, y1: 2.8 }]; wall(m, F, s.w, 0, H - t, hs, 0); win(c, F, hs[0], { rk: 'core', rx: 0, rw: s.w, rd: 4 }, null, .2, { face: 0, n: 3 }); continue; }
        const hs = s.ops.map(o => ({ x0: o.x0 - (o.k === 'win' && o.rk !== 'corr' ? .1 : 0), x1: o.x1 + (o.k === 'win' && o.rk !== 'corr' ? .1 : 0), y0: .08, y1: 2.8, op: o })); wall(m, F, s.w, 0, H - t, hs, 0); for (const h of hs) win(c, F, h, h.op, s.unit, .16, { face: 0, jamb: M.dark });
        // ставни: у каждой квартиры свои положения
        for (const h of hs) { const q = r(); if (s.kind === 'corr') continue; if (q < .62) { const a = P.clamp((h.x0 + h.x1) / 2 + (r() - .5) * 2.6, .9, s.w - .9); louver(m, F, a - .8, a + .8, .06, H - t - .02, BD - .26); m.mat = M.wood; } if (q < .16 && h.x0 > 1.8) louver(m, F, h.x0 - 1.7, h.x0 - .1, .06, H - t - .02, BD - .34); }
        const pan = hs.find(h => h.op.k === 'pan'); if (pan) props(c, F, pan.x0 - .2, pan.x1 + .2, .03, .15, BD - .45);
        // перегородка между балконами соседей
        if (s.kind === 'front') { m.mat = M.white; m.lod = 1; m.box(F, -.03, .03, .03, 2.0, .05, BD - .3, ALL); m.lod = 0; }
      }
    });
    // верхняя плита и деревянная беседка на крыше
    const T = c.fl[c.fl.length - 1], y = T.y + T.h, G = T.box.Ff.sub(0, T.h, 0), w = T.box.w; m.u = 0; m.tint = 128;
    for (const [F0, W] of [[T.box.Ff, w], [T.box.Fr, DEP], [T.box.Fb, w], [T.box.Fl, DEP]]) { const F = F0.sub(0, T.h); m.mat = M.white; m.sheet(F, -BD, W + BD, -.26, .35, BD); m.mat = M.soffit; m.quad(F.at(0, -.26, 0), F.at(W, -.26, 0), F.at(W + BD, -.26, BD), F.at(-BD, -.26, BD), 0, -1, 0); m.mat = M.white; m.quad(F.at(-BD, .35, BD), F.at(W + BD, .35, BD), F.at(W + BD - .4, .35, BD - .4), F.at(-BD + .4, .35, BD - .4), 0, 1, 0); }
    m.mat = M.sedum; m.slab(G, -BD + .3, w + BD - .3, -DEP - BD + .3, BD - .3, .3, true); m.mat = M.deck; m.slab(G, 5, w - 5, -11, -2, .36, true);
    m.mat = M.plaster; m.box(G, 9, 15.4, .3, 3.5, -15.6, -10.4, ALL & ~F_BOTTOM); m.mat = M.wood; for (let x = 5; x <= w - 5 + .01; x += (w - 10) / 5) for (const z of [-10.6, -6.4, -2.2]) m.box(G, x - .1, x + .1, .36, 3.3, z - .1, z + .1, ALL & ~(F_BOTTOM | F_TOP)); for (const z of [-10.6, -6.4, -2.2]) m.box(G, 4.4, w - 4.4, 3.3, 3.56, z - .08, z + .08, ALL); for (let x = 4.6; x < w - 4.5; x += .62) m.box(G, x - .05, x + .05, 3.56, 3.74, -11.2, -1.6, ALL);
    for (let k = 0; k < 7; k++) planter(m, G, 5.4 + k * 3.1, 7.6 + k * 3.1, .36, -1.9, -1.2, .5, r, M.white);
    ground(c, { Ff: c.fl[0].box.Ff.sub(0, -GH, 0), Fr: c.fl[0].box.Fr.sub(0, -GH), Fb: c.fl[0].box.Fb.sub(0, -GH), Fl: c.fl[0].box.Fl.sub(0, -GH), w }, { wall: M.wood, frame: M.dark, pier: .7, canopy: M.white });
    for (const [F, W] of [[c.fl[0].box.Ff, w], [c.fl[0].box.Fb, w]]) { m.mat = M.white; const n = 7; for (let k = 0; k <= n; k++) { const x = P.clamp(W * k / n, -.0, W); if (Math.abs(x - W / 2) > 3) m.box(F, x - .16, x + .16, -GH, -.26, BD - .5, BD - .18, ALL & ~(F_TOP | F_BOTTOM)); } }
  }

  /* ── «Полдень»: белая башня с волнами балконов и солнечным кольцом ── */
  function waveHouse(c) {
    const m = c.m, L = c.h.L, r = c.r, N = 128, cx = 0, cz = -L / 2, B = c.F; const pt = (th, f, off) => { const co = Math.cos(th), si = Math.sin(th), p = 12, k = L / 2 / Math.pow(Math.pow(Math.abs(co), p) + Math.pow(Math.abs(si), p), 1 / p); const R = k + off; return [cx + si * R, cz + co * R]; };
    const wave = (th, f) => Math.max(1.0, 2.35 + 1.25 * Math.sin(2 * th + f * .36 + .4) + .85 * Math.sin(3 * th - f * .25 + 1.1) + .35 * Math.sin(5 * th + f * .30));
    const ring = (f, y, ins) => { const A = []; for (let i = 0; i < N; i++) { const th = i / N * Math.PI * 2, q = pt(th, f, wave(th, f) - ins), w = B.at(q[0], y, q[1]); A.push(w); } return A; };
    const normals = A => A.map((p, i) => { const a = A[(i + N - 1) % N], b = A[(i + 1) % N], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); return [-dz / l, 0, dx / l]; });
    const plate = (f, y, t, railOn) => { // волнистая плита: верх, кромка, низ
      const O = ring(f, y, 0), O2 = ring(f, y - .06, -.03), O3 = ring(f, y - t + .05, -.03), U = ring(f, y - t, .06), nn = normals(O); m.u = 0; m.tint = 128;
      const core = []; for (let i = 0; i < N; i++) { const q = pt(i / N * Math.PI * 2, f, -1.3); core.push(B.at(q[0], y, q[1])); } const core2 = core.map(p => [p[0], y + B.y - t, p[2]]);
      m.mat = M.white; m.ribbon(O2, O, nn.map(n => [n[0] * .7, .7, n[2] * .7]), true); m.ribbon(O3, O2, nn, true); m.ribbon(U, O3, nn.map(n => [n[0] * .7, -.7, n[2] * .7]), true);
      m.mat = M.deck; m.ribbon(O, core, O.map(() => [0, 1, 0]), true); m.mat = M.soffit; m.ribbon(core2, U, O.map(() => [0, -1, 0]), true);
      if (railOn) { const a = ring(f, y + .05, .12), b = ring(f, y + 1.08, .12), k = normals(a); c.t.u = 0; c.t.ribbon(a, b, k, true); m.lod = 1; m.mat = M.white; const b2 = ring(f, y + 1.13, .12), bi = ring(f, y + 1.13, .17); m.ribbon(b, b2, k, true); m.ribbon(b2, bi, b2.map(() => [0, 1, 0]), true); m.ribbon(bi, ring(f, y + 1.08, .17), k.map(n => [-n[0], 0, -n[2]]), true); m.lod = 0; }
    };
    c.fl.forEach((fl, i) => {
      const S = segments(c, fl), H = fl.h; plate(i, fl.y, .3, true);
      for (const s of S) {
        const F = s.F; m.u = s.unit ? s.unit.n : 0; m.tint = 128; const hs = s.ops.map(o => ({ x0: o.x0 - (o.k === 'win' ? .25 : 0), x1: o.x1 + (o.k === 'win' ? .25 : 0), y0: .06, y1: 2.86, op: o })); m.mat = M.white; wall(m, F, s.w, 0, H - .3, hs, 0); for (const h of hs) win(c, F, h, h.op, s.unit, .18, { face: 0, jamb: M.white, frame: M.dark });
        const pan = hs.find(h => h.op.k === 'pan'); if (pan) props(c, F, pan.x0 - .3, pan.x1 + .3, .02, .15, 1.0);
        if (s.kind === 'front' && i % 1 === 0) { m.lod = 1; m.mat = M.wood; m.box(F, -.04, .04, 0, H - .3, .02, .9, ALL); m.lod = 0; }
      }
    });
    // корона: верхняя плита, сад, большое кольцо
    const T = c.fl[c.fl.length - 1], y = T.y + T.h, n = c.fl.length; plate(n, y, .34, false); m.u = 0; const G = B.sub(0, y, 0); m.mat = M.sedum; const hub = []; for (let i = 0; i < N; i++) { const q = pt(i / N * 6.28318530718, n, wave(i / N * 6.28318530718, n) - .5), p = B.at(q[0], 0, q[1]); hub.push([p[0], p[2]]); } m.poly(hub, y + .06, true);
    m.mat = M.white; m.box(G, -5.4, 5.4, .05, 4.2, cz - 5.4, cz + 5.4, ALL & ~F_BOTTOM); m.mat = M.dark; for (const [F, w] of [[G.sub(-5.4, 0, cz + 5.4), 10.8], [new Frame(...G.at(5.4, 0, cz + 5.4), -G.nx, -G.nz), 10.8], [new Frame(...G.at(5.4, 0, cz - 5.4), -G.tx, -G.tz), 10.8], [new Frame(...G.at(-5.4, 0, cz - 5.4), G.nx, G.nz), 10.8]]) { for (let k = 0; k < 3; k++) { const h = { x0: .7 + k * 3.2, x1: 3.7 + k * 3.2, y0: .4, y1: 3.4 }; m.mat = M.dark; sash(m, F, h.x0, h.x1, h.y0, h.y1, .06, 2); c.g.u = 0; c.g.pane(F, h.x0, h.x1, h.y0, h.y1, .015, 0, 10.8, 5, KIND.lobby, 40 + k, 0); } }
    const Ctr = G.at(0, 0, cz), RR = 13.6, hy = 6.6; m.nl = 120; m.mat = M.white; m.torus(Ctr[0], Ctr[1] + hy, Ctr[2], RR, .55, [1, 0, 0], [0, 0, 1], 72, 10); m.mat = M.lamp; m.nl = 255; m.torus(Ctr[0], Ctr[1] + hy - .08, Ctr[2], RR - .62, .13, [1, 0, 0], [0, 0, 1], 72, 6); m.nl = 0;
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2831853, a2 = a + .12; m.mat = M.white; m.tube([Ctr[0] + Math.cos(a) * (RR - 1.6), Ctr[1], Ctr[2] + Math.sin(a) * (RR - 1.6)], [Ctr[0] + Math.cos(a2) * RR, Ctr[1] + hy, Ctr[2] + Math.sin(a2) * RR], .13, 6); }
    c.roofTrees = []; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2831853 + .3, R = 9.6 + (k % 3) * .7; c.roofTrees.push([Ctr[0] + Math.cos(a) * R, Ctr[1] + .1, Ctr[2] + Math.sin(a) * R, 3.0 + (k * 7 % 5) * .35]); }
    // первый этаж: стеклянный, с колоннами под волной
    const s = L, C0 = B.sub(-s / 2, 0, 0), cc = [C0]; for (let i = 1; i < 4; i++) { const p = cc[i - 1].sub(s, 0, 0); cc.push(new Frame(p.x, p.y, p.z, -p.nx, -p.nz)); }
    cc.forEach((F, i) => { const k = 7, st = s / k; for (let j = 0; j < k; j++) { const mid = i === 0 && j === 3; m.mat = M.white; const h = { x0: j * st + .22, x1: (j + 1) * st - .22, y0: .12, y1: GH - .75 }; wall(m, F.sub(j * st), st, 0, GH - .3, [{ x0: .22, x1: st - .22, y0: h.y0, y1: h.y1 }], 0); win(c, F, h, { rk: mid || i === 0 ? 'lobby' : 'shop', rx: Math.floor(j / 2) * 2 * st, rw: st * 2, rd: 7 }, null, .3, { face: 0, n: mid ? 4 : 2, frame: M.dark, jamb: M.white, tr: h.y1 - .8 }); } });
    m.mat = M.white; for (let k = 0; k < 20; k++) { const th = k / 20 * 6.2831853 + .157, q = pt(th, 0, wave(th, 0) - .7), p = B.at(q[0], 0, q[1]); if (Math.abs(q[0]) < 3 && q[1] > 0) continue; m.cyl(p[0], p[1], p[1] + GH - .3, p[2], .2, .2, 10, 0); }
    m.mat = M.granite; m.box(B, -4.2, 4.2, -.02, .12, 0, 4.6, ALL & ~F_BOTTOM); for (const q of [-5.8, 5.8]) planter(m, B, q - 1.2, q + 1.2, 0, 2.8, 3.8, .55, r, M.granite); m.mat = M.glow; m.slab(B, -3, 3, .4, 2.6, GH - .32, false);
  }

  /* ── «Вечер»: кирпич, бронза, сдвинутые блоки ── */
  function brickHouse(c) {
    const m = c.m, r = c.r; let last = null;
    c.fl.forEach((fl, i) => {
      const nx = c.fl[i + 1], pv = c.fl[i - 1], endB = !nx || nx.ox !== fl.ox, newB = !pv || pv.ox !== fl.ox, S = segments(c, fl), H = fl.h, b = fl.box, w = b.w;
      for (const s of S) {
        const F = s.F; m.u = s.unit ? s.unit.n : 0; m.tint = 122 + Math.floor(P.hash(i, Math.round(s.w * 10), 9) * 12); m.mat = M.brick; const yb = newB && i ? .0 : 0, yt = H;
        if (s.kind === 'core') { const hs = [{ x0: 2.2, x1: s.w - 2.2, y0: .3, y1: 2.7 }]; wall(m, F, s.w, yb, yt, hs, 0); win(c, F, hs[0], { rk: 'core', rx: 0, rw: s.w, rd: 4 }, null, .38, { face: 0, jamb: M.brick, n: 2 }); continue; }
        if (!s.ops.length) { wall(m, F, s.w, yb, yt, [], 0); continue; }
        const hs = s.ops.map(o => ({ x0: o.x0, x1: o.x1, y0: o.k === 'pan' ? .06 : .42, y1: 2.7, op: o })); wall(m, F, s.w, yb, yt, hs, 0);
        for (const h of hs) {
          win(c, F, h, h.op, s.unit, h.op.k === 'pan' ? .2 : .38, { face: 0, jamb: h.op.k === 'pan' ? M.bronze : M.brick, tr: h.op.k === 'pan' ? 0 : 0 });
          if (h.op.k !== 'pan') { m.mat = M.brickv; m.sheet(F, h.x0 - .18, h.x1 + .18, h.y1, h.y1 + .3, .025); m.box(F, h.x0 - .18, h.x1 + .18, h.y1, h.y1 + .02, 0, .025, F_BOTTOM); m.mat = M.bronze; m.box(F, h.x0 - .06, h.x1 + .06, h.y0 - .07, h.y0, -.3, .06, ALL & ~F_BACK); m.mat = M.brick; if (h.op.rk !== 'corr' && r() < .35) { c.t.u = m.u; c.t.sheet(F, h.x0, h.x1, h.y0, h.y0 + .75, .04); m.lod = 1; m.mat = M.bronze; m.box(F, h.x0, h.x1, h.y0 + .75, h.y0 + .79, .01, .07, ALL & ~F_BACK); m.lod = 0; m.mat = M.brick; } }
          else { // бронзовый короб-балкон
            const a = h.x0 - .35, e = h.x1 + .35, d = 1.55, tt = .1, y1 = 2.95; m.mat = M.bronze; m.box(F, a, e, -.2, .02, 0, d, ALL & ~F_BACK); m.box(F, a, e, y1 - tt, y1, 0, d, ALL & ~F_BACK); m.box(F, a, a + tt, .02, y1 - tt, 0, d, F_FRONT | F_LEFT | F_RIGHT); m.box(F, e - tt, e, .02, y1 - tt, 0, d, F_FRONT | F_LEFT | F_RIGHT); m.mat = M.soffit; m.slab(F, a + tt, e - tt, 0, d - .02, y1 - tt - .005, false); m.mat = M.deck; m.slab(F, a + tt, e - tt, 0, d - .02, .03, true); rail(c, F, a + tt, e - tt, .03, d - .06, 1.05); props(c, F, a + .3, e - .3, .03, .15, d - .25); m.mat = M.brick;
          }
        }
      }
      if (endB) { // теневой пояс и терраса там, где следующий блок сдвинут
        m.u = 0; m.tint = 128; const y = H; m.mat = M.bronze; for (const [F, W] of [[b.Ff, w], [b.Fr, DEP], [b.Fb, w], [b.Fl, DEP]]) m.box(F, -.06, W + .06, H - .22, H + .02, -.3, .06, F_FRONT | F_TOP | F_BOTTOM | F_LEFT | F_RIGHT);
        m.mat = nx ? M.sedum : M.sedum; m.slab(b.Ff, 0, w, -DEP, 0, H + .02, true);
        if (nx) { m.mat = M.soffit; m.slab(b.Ff.sub(nx.ox - fl.ox, 0, nx.oz - fl.oz), 0, w, -DEP, 0, H + .02, false); const dx = nx.ox - fl.ox, dz = nx.oz - fl.oz; if (dx > .4) planter(m, new Frame(...b.Ff.at(.7, H + .02, -1.2), -b.Ff.nx, -b.Ff.nz), 0, DEP - 2.4, 0, -.35, .35, .3, r, M.bronze); if (dx < -.4) planter(m, new Frame(...b.Ff.at(w - .7, H + .02, -1.2), -b.Ff.nx, -b.Ff.nz), 0, DEP - 2.4, 0, -.35, .35, .3, r, M.bronze); if (dz < -1) planter(m, b.Ff, 1, w - 1, H + .02, -.9, -.2, .3, r, M.bronze); if (dz > 1) planter(m, b.Fb, 1, w - 1, H + .02, -.9, -.2, .3, r, M.bronze); }
      }
    });
    const T = c.fl[c.fl.length - 1], y = T.y + T.h, w = T.box.w; m.tint = 128; roof(c, { Ff: T.box.Ff, w }, y, { mat: M.brick, headmat: M.bronze, par: 1.1, hx: w * .5 });
    // первый этаж: кирпичная аркада
    const g = c.fl[0].box; ground(c, { Ff: g.Ff.sub(0, -GH, -.9), Fr: new Frame(...g.Fr.at(.9, -GH, -.9), g.Fr.tx, g.Fr.tz), Fb: g.Fb.sub(.0, -GH, -.9), Fl: new Frame(...g.Fl.at(.9, -GH, -.9), g.Fl.tx, g.Fl.tz), w }, { wall: M.brick, frame: M.bronze, pier: .8, canopy: M.bronze }, true);
    m.mat = M.soffit; m.slab(g.Ff, 0, w, -DEP, 0, -.5, false); m.u = 0;
    for (const [F, W] of [[g.Ff, w], [g.Fb, w], [g.Fr, DEP], [g.Fl, DEP]]) { const n = Math.round(W / 3.9), s = W / n, seg = 10; for (let k = 0; k < n; k++) { const x0 = k * s + .42, x1 = (k + 1) * s - .42, rx = (x1 - x0) / 2, xm = (x0 + x1) / 2, spr = -GH + 2.6, ry = 1.35; m.mat = M.brick; m.sheet(F, k * s, x0, -GH, 0, 0); m.sheet(F, x1, (k + 1) * s, -GH, 0, 0); m.quad(F.at(x0, -GH, 0), F.at(x0, -GH, -.6), F.at(x0, spr, -.6), F.at(x0, spr, 0), F.tx, 0, F.tz); m.quad(F.at(x1, -GH, -.6), F.at(x1, -GH, 0), F.at(x1, spr, 0), F.at(x1, spr, -.6), -F.tx, 0, -F.tz);
        for (let j = 0; j < seg; j++) { const a0 = Math.PI * (1 - j / seg), a1 = Math.PI * (1 - (j + 1) / seg), u0 = xm + Math.cos(a0) * rx, u1 = xm + Math.cos(a1) * rx, v0 = spr + Math.sin(a0) * ry, v1 = spr + Math.sin(a1) * ry; m.mat = M.brick; m.quad(F.at(u0, v0, 0), F.at(u1, v1, 0), F.at(u1, 0, 0), F.at(u0, 0, 0), F.nx, 0, F.nz); const na = (a0 + a1) / 2; m.quad(F.at(u0, v0, -.6), F.at(u1, v1, -.6), F.at(u1, v1, 0), F.at(u0, v0, 0), -F.tx * Math.cos(na), -Math.sin(na), -F.tz * Math.cos(na)); m.mat = M.brickv; const k2 = 1.2; m.quad(F.at(u0, v0, .03), F.at(u1, v1, .03), F.at(xm + Math.cos(a1) * rx * k2, spr + Math.sin(a1) * ry * k2, .03), F.at(xm + Math.cos(a0) * rx * k2, spr + Math.sin(a0) * ry * k2, .03), F.nx, 0, F.nz); } }
      m.mat = M.bronze; m.box(F, -.05, W + .05, -.12, .03, -.1, .07, F_FRONT | F_TOP | F_BOTTOM); }
  }

  /* ── «Закат»: медные ленты с круглыми углами ── */
  function ribbonHouse(c) {
    const m = c.m, BD = 1.7, RAD = 3.4, r = c.r;
    const loop = (xa, xb, o, y) => { // скруглённый контур вокруг прямоугольника этажа
      const x0 = xa - o, x1 = xb + o, z1 = o, z0 = -DEP - o, R = RAD + (o - BD), K = 9, A = []; const arc = (cx, cz, a0) => { for (let i = 0; i <= K; i++) { const a = a0 - i / K * Math.PI / 2; A.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); } };
      arc(x1 - R, z1 - R, Math.PI / 2); arc(x1 - R, z0 + R, 0); arc(x0 + R, z0 + R, -Math.PI / 2); arc(x0 + R, z1 - R, -Math.PI); return A.map(p => c.F.at(p[0], y, p[1]));
    };
    const nor = A => A.map((p, i) => { const n = A.length, a = A[(i + n - 1) % n], b = A[(i + 1) % n], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [-dz / l, 0, dx / l]; });
    const band = (fl, y, y0, y1, cover) => { // медная лента: от y0 до y1 относительно пола
      const a = loop(fl.xa, fl.xb, BD, y + y0), b = loop(fl.xa, fl.xb, BD, y + y1), n = nor(a), i1 = loop(fl.xa, fl.xb, BD - .16, y + y1), i0 = loop(fl.xa, fl.xb, BD - .16, y + .03), in2 = loop(fl.xa, fl.xb, 0.01, y + .03), in3 = loop(fl.xa, fl.xb, 0.01, y + y0); m.u = 0; m.tint = 128;
      m.mat = M.copper; m.ribbon(a, b, n, true); m.mat = M.bronze; m.ribbon(b, i1, b.map(() => [0, 1, 0]), true); m.mat = M.copper; m.ribbon(i1, i0, n.map(q => [-q[0], 0, -q[2]]), true); m.mat = cover ? M.sedum : M.deck; m.ribbon(i0, in2, i0.map(() => [0, 1, 0]), true); m.mat = M.soffit; m.ribbon(in3, a, a.map(() => [0, -1, 0]), true);
      // тонкие рёбра на ленте
      m.lod = 1; m.mat = M.bronze; for (let i = 0; i < a.length; i++) { const p = a[i], q = a[(i + 1) % a.length], L = Math.hypot(q[0] - p[0], q[2] - p[2]), k = Math.max(1, Math.round(L / 1.2)); for (let j = 0; j < k; j++) { const t = j / k, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t, N = n[i], F = new Frame(x, y, z, N[2], -N[0]); m.box(F, -.018, .018, y0 + .02, y1 - .02, 0, .035, F_FRONT | F_LEFT | F_RIGHT); } } m.lod = 0;
    };
    c.fl.forEach((fl, i) => {
      const S = segments(c, fl), H = fl.h, pv = c.fl[i - 1]; band(fl, fl.y, -.34, .52);
      { const a = loop(fl.xa, fl.xb, BD - .08, fl.y + .52), b = loop(fl.xa, fl.xb, BD - .08, fl.y + 1.06), n = nor(a); c.t.u = 0; c.t.ribbon(a, b, n, true); m.lod = 1; m.mat = M.bronze; const b2 = loop(fl.xa, fl.xb, BD - .05, fl.y + 1.09), b3 = loop(fl.xa, fl.xb, BD - .11, fl.y + 1.09); m.ribbon(b2, b3, b2.map(() => [0, 1, 0]), true); m.ribbon(loop(fl.xa, fl.xb, BD - .05, fl.y + 1.04), b2, n, true); m.lod = 0; }
      for (const s of S) {
        const F = s.F; m.u = s.unit ? s.unit.n : 0; m.tint = 128; m.mat = M.plaster; if (s.kind === 'core') { const hs = [{ x0: 1.2, x1: s.w - 1.2, y0: .1, y1: 2.8 }]; wall(m, F, s.w, 0, H - .3, hs, 0); win(c, F, hs[0], { rk: 'core', rx: 0, rw: s.w, rd: 4 }, null, .2, { face: 0, n: 3, jamb: M.dark }); continue; }
        const hs = s.ops.map(o => ({ x0: o.x0 - (o.k === 'win' && o.rk !== 'corr' ? .35 : 0), x1: o.x1 + (o.k === 'win' && o.rk !== 'corr' ? .35 : 0), y0: .06, y1: 2.82, op: o })); wall(m, F, s.w, 0, H - .3, hs, 0); for (const h of hs) win(c, F, h, h.op, s.unit, .16, { face: 0, jamb: M.dark, frame: M.dark });
        const pan = hs.find(h => h.op.k === 'pan'); if (pan) props(c, F, pan.x0 - .2, pan.x1 + .2, .03, .15, BD - .4); if (s.kind === 'front') { m.lod = 1; m.mat = M.bronze; m.box(F, -.03, .03, .03, 2.2, .04, BD - .25, ALL); m.lod = 0; }
      }
      const nx = c.fl[i + 1]; if (nx && nx.xb !== fl.xb) { const w = fl.xb - nx.xb, G = c.F.sub(nx.xb, fl.y + H, -DEP); terrace(c, G, w, DEP, 1, { plant: M.copper }); const f2 = { xa: nx.xb - BD, xb: fl.xb }; m.mat = M.deck; m.slab(c.F.sub(0, fl.y + H), nx.xb, fl.xb, 0, .02, .05, true); }
      if (!nx || nx.xb !== fl.xb) band({ xa: fl.xa, xb: fl.xb }, fl.y + H, -.34, .52, !nx); // лента-парапет на уступе и наверху
    });
    const T = c.fl[c.fl.length - 1], y = T.y + T.h, w = T.box.w; m.u = 0; m.mat = M.sedum; m.slab(T.box.Ff.sub(0, T.h), 0, w, -DEP, 0, .06, true); m.mat = M.copper; const Q = T.box.Ff.sub(0, T.h); { const cx = w * .45, cz = -10, R = 3.6, p = Q.at(cx, 0, cz); m.cyl(p[0], y + c.F.y, y + c.F.y + 3.0, p[2], R, R, 28, 1); m.mat = M.dark; m.cyl(p[0], y + c.F.y + 3.0, y + c.F.y + 3.15, p[2], R + .35, R + .35, 28, 2); } m.mat = M.white; m.lod = 1; m.box(Q, w - 4, w - 2.2, .06, 1.2, -6, -4.6, ALL & ~F_BOTTOM); m.lod = 0;
    ground(c, { Ff: c.fl[0].box.Ff.sub(0, -GH, 0), Fr: c.fl[0].box.Fr.sub(0, -GH), Fb: c.fl[0].box.Fb.sub(0, -GH), Fl: c.fl[0].box.Fl.sub(0, -GH), w: c.fl[0].box.w }, { wall: M.plaster, frame: M.dark, pier: .6, canopy: M.copper });
    const g = c.fl[0]; m.mat = M.bronze; const pil = loop(g.xa, g.xb, BD - .5, 0); for (let i = 0; i < pil.length; i += 3) { const p = pil[i]; m.cyl(p[0], 0, GH - .34, p[2], .17, .17, 8, 0); } for (const F of [g.box.Ff, g.box.Fb]) for (let k = 1; k < 6; k++) { const x = g.box.w * k / 6; if (Math.abs(x - g.box.w / 2) > 3.2) { const p = F.at(x, -GH, BD - .5); m.cyl(p[0], 0, GH - .34, p[2], .17, .17, 8, 0); } }
  }

  /* ── Сборка ─────────────────────────────────────────────── */
  P.buildHouses = function () {
    P.units = [null]; const out = [];
    P.HOUSES.forEach((h, hi) => {
      const a = h.phi * Math.PI / 180, s = Math.sin(a), co = Math.cos(a), F = new Frame(s * h.R, 0, -co * h.R, co, s); h.F = F; h.units = []; h.nf = h.floors.length;
      const M0 = new P.Mesh(60000); M0.gr = []; const c = { h, hi, F, gr: M0.gr, m: M0, g: new P.Glass(), t: new P.Mesh(4000), r: P.rng(1000 + hi * 77), seat: [6, 1, 7, 8, 9][hi], fl: h.floors.map((f, i) => Object.assign({}, f, { f: i + 2, y: GH + i * FH, h: FH })) };
      ({ frame: frameHouse, wood: woodHouse, wave: waveHouse, brick: brickHouse, ribbon: ribbonHouse })[h.style](c);
      h.top = GH + h.nf * FH; out.push({ id: h.id, solid: c.m.done(), glass: c.g.done(), rail: c.t.done(), roofTrees: c.roofTrees || [], greens: M0.gr, fl: c.fl.map(f => ({ xa: f.xa, xb: f.xb, ox: f.ox, oz: f.oz })) });
    });
    return out;
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
