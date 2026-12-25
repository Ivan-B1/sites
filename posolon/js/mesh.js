/* Посолонь. Построитель геометрии: один и тот же код работает в браузере и в Node (там по нему запекается свет). */
(function (root) {
  'use strict';
  const P = root.P = root.P || {};

  P.rng = function (seed) { // mulberry32
    let a = seed >>> 0;
    const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.range = (lo, hi) => lo + (hi - lo) * f();
    f.int = (n) => Math.floor(f() * n);
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    return f;
  };
  P.hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const clamp = P.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  P.mix = (a, b, t) => a + (b - a) * t;
  P.smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* Материалы: номер — это номер строки в таблице материалов движка */
  P.M = {
    plaster: 0, stone: 1, wood: 2, deck: 3, brick: 4, bronze: 5, copper: 6, concrete: 7, pave: 8, granite: 9, asphalt: 10, grass: 11, soil: 12, sand: 13,
    sedum: 14, rubber: 15, court: 16, gold: 17, white: 18, bed: 19, hedge: 20, paint: 21, line: 22, soffit: 23, dark: 24, forest: 25, lamp: 26, rock: 27, glow: 28, brickv: 29, field: 30, pool: 31
  };

  /* Рамка фасада: точка p — левый нижний угол, если смотреть на стену снаружи; t — вправо; n — наружу */
  class Frame {
    constructor(x, y, z, tx, tz) { this.x = x; this.y = y; this.z = z; this.tx = tx; this.tz = tz; this.nx = -tz; this.nz = tx; }
    at(u, y, o) { return [this.x + this.tx * u + this.nx * o, this.y + y, this.z + this.tz * u + this.nz * o]; }
    sub(u, y = 0, o = 0) { return new Frame(this.x + this.tx * u + this.nx * o, this.y + y, this.z + this.tz * u + this.nz * o, this.tx, this.tz); }
    turn(a) { const c = Math.cos(a), s = Math.sin(a); return new Frame(this.x, this.y, this.z, this.tx * c - this.tz * s, this.tx * s + this.tz * c); }
  }
  P.Frame = Frame;

  /* породы: доля радиуса кроны, центра и полувысоты от высоты дерева */
  P.SPEC = [
    { name: 'липа', r: .37, c: .62, ry: .37, k: .55 }, { name: 'берёза', r: .24, c: .62, ry: .36, k: .38 }, { name: 'сосна', r: .23, c: .74, ry: .24, k: .5 }, { name: 'клён', r: .38, c: .60, ry: .36, k: .5 }, { name: 'ель', r: .20, c: .50, ry: .48, k: .6 }, { name: 'куст', r: .62, c: .46, ry: .46, k: 1.4 }, { name: 'цветущий куст', r: .60, c: .46, ry: .46, k: 1.2 }
  ];

  const F_FRONT = 1, F_BACK = 2, F_LEFT = 4, F_RIGHT = 8, F_TOP = 16, F_BOTTOM = 32;
  Object.assign(P, { F_FRONT, F_BACK, F_LEFT, F_RIGHT, F_TOP, F_BOTTOM });

  /* Сплошная геометрия: позиция, нормаль, материал, оттенок, номер квартиры. Индексы двух слоёв: главное и мелочь */
  class Mesh {
    constructor(cap) {
      cap = cap || 4096; this.cap = cap; this.n = 0;
      this.pos = new Float32Array(cap * 3); this.nrm = new Int8Array(cap * 4); this.col = new Uint8Array(cap * 4); this.unit = new Uint16Array(cap);
      this.idx = [new Uint32Array(cap * 2), new Uint32Array(cap)]; this.cnt = [0, 0];
      this.lod = 0; this.mat = 0; this.tint = 128; this.u = 0; this.nl = 0; // nl — своё ночное свечение вершины
    }
    grow(k) {
      if (this.n + k <= this.cap) return;
      const c = Math.max(this.cap * 2, this.n + k);
      const g = (A, m) => { const B = new A.constructor(c * m); B.set(A); return B; };
      this.pos = g(this.pos, 3); this.nrm = g(this.nrm, 4); this.col = g(this.col, 4); this.unit = g(this.unit, 1); this.cap = c;
    }
    v(x, y, z, nx, ny, nz) {
      const i = this.n++, p = i * 3, q = i * 4;
      this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z;
      this.nrm[q] = Math.round(nx * 127); this.nrm[q + 1] = Math.round(ny * 127); this.nrm[q + 2] = Math.round(nz * 127); this.nrm[q + 3] = this.mat;
      this.col[q] = this.tint; this.col[q + 1] = 255; this.col[q + 2] = this.nl; this.col[q + 3] = 0; this.unit[i] = this.u;
      return i;
    }
    tri(a, b, c) {
      const l = this.lod; let A = this.idx[l]; const n = this.cnt[l];
      if (n + 3 > A.length) { const B = new Uint32Array(A.length * 2); B.set(A); A = this.idx[l] = B; }
      A[n] = a; A[n + 1] = b; A[n + 2] = c; this.cnt[l] = n + 3;
    }
    /* четырёхугольник против часовой стрелки, если смотреть с лицевой стороны */
    quad(a, b, c, d, nx, ny, nz) {
      this.grow(4); const i = this.v(a[0], a[1], a[2], nx, ny, nz); this.v(b[0], b[1], b[2], nx, ny, nz); this.v(c[0], c[1], c[2], nx, ny, nz); this.v(d[0], d[1], d[2], nx, ny, nz);
      this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3); return i;
    }
    /* то же, но нормаль считается сама */
    q(a, b, c, d) {
      const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
      return this.quad(a, b, c, d, nx / l, ny / l, nz / l);
    }
    /* лист на фасаде: u0..u1 × y0..y1 на выносе o, лицом наружу */
    sheet(F, u0, u1, y0, y1, o) { if (u1 - u0 < 1e-4 || y1 - y0 < 1e-4) return; this.quad(F.at(u0, y0, o), F.at(u1, y0, o), F.at(u1, y1, o), F.at(u0, y1, o), F.nx, 0, F.nz); }
    /* брус в рамке фасада */
    box(F, u0, u1, y0, y1, o0, o1, mask) {
      if (mask === undefined) mask = 63;
      const a = F.at(u0, y0, o0), b = F.at(u1, y0, o0), c = F.at(u1, y0, o1), d = F.at(u0, y0, o1), e = F.at(u0, y1, o0), f = F.at(u1, y1, o0), g = F.at(u1, y1, o1), h = F.at(u0, y1, o1);
      if (mask & F_FRONT) this.quad(d, c, g, h, F.nx, 0, F.nz);
      if (mask & F_BACK) this.quad(b, a, e, f, -F.nx, 0, -F.nz);
      if (mask & F_LEFT) this.quad(a, d, h, e, -F.tx, 0, -F.tz);
      if (mask & F_RIGHT) this.quad(c, b, f, g, F.tx, 0, F.tz);
      if (mask & F_TOP) this.quad(h, g, f, e, 0, 1, 0);
      if (mask & F_BOTTOM) this.quad(a, b, c, d, 0, -1, 0);
    }
    /* горизонтальный лист в рамке */
    slab(F, u0, u1, o0, o1, y, up) {
      const a = F.at(u0, y, o0), b = F.at(u1, y, o0), c = F.at(u1, y, o1), d = F.at(u0, y, o1);
      if (up) this.quad(d, c, b, a, 0, 1, 0); else this.quad(a, b, c, d, 0, -1, 0);
    }
    /* выпуклый многоугольник [[x,z]...] на высоте y; порядок любой */
    poly(pts, y, up) {
      let s = 0; const n = pts.length; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; }
      let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } cx /= n; cz /= n;
      this.grow(n + 1); const c = this.v(cx, y, cz, 0, up ? 1 : -1, 0), i0 = this.n; for (const p of pts) this.v(p[0], y, p[1], 0, up ? 1 : -1, 0);
      const flip = (s > 0) === up;
      for (let i = 0; i < n; i++) { const a = i0 + i, b = i0 + (i + 1) % n; flip ? this.tri(c, b, a) : this.tri(c, a, b); }
    }
    /* лента между двумя ломаными одинаковой длины; гладкие нормали по желанию */
    ribbon(A, B, N, closed) {
      const n = A.length, m = closed ? n : n - 1; this.grow(n * 2); const i0 = this.n;
      for (let i = 0; i < n; i++) { const k = N[i]; this.v(A[i][0], A[i][1], A[i][2], k[0], k[1], k[2]); this.v(B[i][0], B[i][1], B[i][2], k[0], k[1], k[2]); }
      for (let i = 0; i < m; i++) { const a = i0 + i * 2, b = i0 + ((i + 1) % n) * 2; this.tri(a, b, b + 1); this.tri(a, b + 1, a + 1); }
    }
    /* цилиндр/конус вдоль y */
    cyl(x, y0, y1, z, r0, r1, k, caps) {
      const A = [], B = [], N = []; const s = (r0 - r1) / Math.max(1e-6, Math.hypot(y1 - y0, r0 - r1));
      for (let i = 0; i < k; i++) { const a = -i / k * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); A.push([x + c * r0, y0, z + q * r0]); B.push([x + c * r1, y1, z + q * r1]); const m = Math.sqrt(1 - s * s); N.push([c * m, s, q * m]); }
      this.ribbon(A, B, N, true);
      if (caps !== 0) { if (r1 > 1e-3) this.poly(B.map(p => [p[0], p[2]]), y1, true); if (caps === 2) this.poly(A.map(p => [p[0], p[2]]), y0, false); }
    }
    /* труба между двумя точками */
    tube(a, b, r, k, r2) {
      if (r2 === undefined) r2 = r; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, X = [dx / l, dy / l, dz / l];
      let U = Math.abs(X[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let V = cross(X, U); norm(V); U = cross(V, X);
      const A = [], B = [], N = []; for (let i = 0; i < k; i++) { const t = i / k * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), n = [U[0] * c + V[0] * s, U[1] * c + V[1] * s, U[2] * c + V[2] * s]; N.push(n); A.push([a[0] + n[0] * r, a[1] + n[1] * r, a[2] + n[2] * r]); B.push([b[0] + n[0] * r2, b[1] + n[1] * r2, b[2] + n[2] * r2]); }
      this.ribbon(A, B, N, true);
    }
    /* шар/эллипсоид */
    ball(x, y, z, rx, ry, rz, k, lo) {
      const h = Math.max(3, k >> 1); this.grow((k + 1) * (h + 1)); const i0 = this.n; lo = lo === undefined ? -1 : lo; // lo: от какой высоты (−1 низ, 0 экватор)
      for (let j = 0; j <= h; j++) { const v = Math.asin(lo) + (Math.PI / 2 - Math.asin(lo)) * j / h, cv = Math.cos(v), sv = Math.sin(v); for (let i = 0; i <= k; i++) { const a = -i / k * Math.PI * 2, c = Math.cos(a) * cv, s = Math.sin(a) * cv; let nx = c / rx, ny = sv / ry, nz = s / rz; const l = Math.hypot(nx, ny, nz) || 1; this.v(x + c * rx, y + sv * ry, z + s * rz, nx / l, ny / l, nz / l); } }
      for (let j = 0; j < h; j++) for (let i = 0; i < k; i++) { const a = i0 + j * (k + 1) + i, b = a + 1, c = a + k + 1, d = c + 1; this.tri(a, b, d); this.tri(a, d, c); }
    }
    /* тор в плоскости с нормалью w */
    torus(x, y, z, R, r, U, V, n, k) {
      const W = cross(U, V); this.grow((n + 1) * (k + 1)); const i0 = this.n;
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), D = [U[0] * c + V[0] * s, U[1] * c + V[1] * s, U[2] * c + V[2] * s]; for (let j = 0; j <= k; j++) { const b = j / k * Math.PI * 2, e = Math.cos(b), f = Math.sin(b), N = [D[0] * e + W[0] * f, D[1] * e + W[1] * f, D[2] * e + W[2] * f]; this.v(x + D[0] * R + N[0] * r, y + D[1] * R + N[1] * r, z + D[2] * R + N[2] * r, N[0], N[1], N[2]); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i0 + i * (k + 1) + j, b = a + k + 1; this.tri(a, b, b + 1); this.tri(a, b + 1, a + 1); }
    }
    /* итог: сжатые массивы */
    done() {
      const n = this.n, m = this.cnt[0] + this.cnt[1], I = new Uint32Array(m); I.set(this.idx[0].subarray(0, this.cnt[0])); I.set(this.idx[1].subarray(0, this.cnt[1]), this.cnt[0]);
      return { n, pos: this.pos.slice(0, n * 3), nrm: this.nrm.slice(0, n * 4), col: this.col.slice(0, n * 4), unit: this.unit.slice(0, n), idx: I, base: this.cnt[0] };
    }
  }

  /* Стёкла: к позиции добавлена комната за окном (координаты в комнате, ширина, глубина, вид, зерно) */
  class Glass {
    constructor() { this.pos = []; this.nrm = []; this.unit = []; this.room = []; this.meta = []; this.win = []; this.idx = []; this.u = 0; this.n = 0; }
    /* окно u0..u1 × y0..y1 на выносе o; комната: rx — левый край комнаты в рамке, rw — ширина, rd — глубина, kind, seed */
    pane(F, u0, u1, y0, y1, o, rx, rw, rd, kind, seed, fl) {
      const i = this.n; fl = fl || 0;
      for (const [u, y] of [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]) { const p = F.at(u, y, o); this.pos.push(p[0], p[1], p[2]); this.nrm.push(Math.round(F.nx * 127), 0, Math.round(F.nz * 127), kind); this.unit.push(this.u); this.room.push(Math.round((u - rx) * 100), Math.round((y - fl) * 100)); this.meta.push(Math.round(rw * 10), Math.round(rd * 10), seed & 255, 0); this.win.push(...[u0 - rx, u1 - rx, y0 - fl, y1 - fl].map(q => Math.max(0, Math.min(255, Math.round(q * 10))))); this.n++; }
      this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    done() { return { n: this.n, pos: new Float32Array(this.pos), nrm: new Int8Array(this.nrm), unit: new Uint16Array(this.unit), room: new Int16Array(this.room), meta: new Uint8Array(this.meta), win: new Uint8Array(this.win), idx: new Uint32Array(this.idx) }; }
  }

  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; }
  Object.assign(P, { Mesh, Glass, cross, norm });
})(typeof globalThis !== 'undefined' ? globalThis : window);
