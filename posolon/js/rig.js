/* Посолонь. Камера: вращение вокруг точки, взгляд из окна, перелёты по дуге. */
(function () {
  'use strict';
  const P = self.P, { clamp, mix, smooth } = P, TAU = Math.PI * 2;
  const near = (a, b) => { while (a - b > Math.PI) a -= TAU; while (a - b < -Math.PI) a += TAU; return a; };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, ease2 = t => t * t * t * (t * (t * 6 - 15) + 10);

  const WAYS = []; for (const u of [0, 12, 24, 38, 54, 74, 98]) for (const q of [0, 14, -14, 28, -28, 44, -44, 64, -64]) for (const k of [1, .4, 0]) WAYS.push([u, q, k]); WAYS.sort((a, b) => a[0] * .9 + Math.abs(a[1]) - a[2] * 22 - b[0] * .9 - Math.abs(b[1]) + b[2] * 22);

  P.Rig = class {
    constructor() { this.c = { x: 0, y: 14, z: -6, yaw: 0, pitch: .3, dist: 230, fov: .7, sx: 0, sy: 0 }; this.g = Object.assign({}, this.c); this.kind = 'orbit'; this.lim = { pitch: [.08, 1.2], dist: [60, 480] }; this.v = [0, 0]; this.fl = null; this.speed = 0; this.idle = 0; this.sway = 0; this.soft = 7; this.last = null; }
    /* из угловых координат — глаз и точка взгляда */
    pose(o, kind) { const cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), s = Math.sin(o.yaw), c = Math.cos(o.yaw); if ((kind || this.kind) === 'look') return { eye: [o.x, o.y, o.z], at: [o.x + s * cp * 10, o.y + sp * 10, o.z + c * cp * 10], fov: o.fov }; return { eye: [o.x + s * cp * o.dist, o.y + sp * o.dist, o.z + c * cp * o.dist], at: [o.x, o.y, o.z], fov: o.fov }; }
    view() { return this.now || this.pose(this.c); }
    /* сразу встать */
    jump(o, kind, lim) { Object.assign(this.g, o); this.c = Object.assign({}, this.g); this.kind = kind || 'orbit'; if (lim) this.lim = lim; this.v = [0, 0]; this.fl = null; this.now = null; this.idle = 0; }
    /* перелёт к новой точке; go — длительность, с */
    fly(o, kind, lim, T, opt) {
      opt = opt || {}; const a = this.view(), sh = { sx: this.c.sx, sy: this.c.sy }; this.kind = kind || 'orbit'; Object.assign(this.g, o); this.g.yaw = near(this.g.yaw, this.c.yaw); this.c = Object.assign({}, this.g); if (lim) this.lim = lim; this.v = [0, 0]; const b = this.pose(this.c), L = Math.hypot(b.eye[0] - a.eye[0], b.eye[1] - a.eye[1], b.eye[2] - a.eye[2]);
      if (this.still) T = .01; T = T || clamp(1.6 + L / 80, 1.8, 4.4); const d = [0, 1, 2].map(i => b.eye[i] - a.eye[i]), un = v => { const l = Math.hypot(v[0], v[2]) || 1; return [v[0] / l, 0, v[2] / l]; };
      // отходим от стены назад, а к новому месту подлетаем по направлению взгляда
      const ba = un([a.eye[0] - a.at[0], 0, a.eye[2] - a.at[2]]), bb = un([b.eye[0] - b.at[0], 0, b.eye[2] - b.at[2]]), ka = opt.lift === undefined ? Math.min(22, L * .16) : 0, kb = opt.lift === undefined ? Math.min(34, L * .24) : 0, sd = un([-d[2], 0, d[0]]);
      const mk = (up, side, bk = 1) => [[0, 1, 2].map(i => a.eye[i] + d[i] * (i === 1 ? .16 : .18) + ba[i] * ka * bk + sd[i] * side + (i === 1 ? up : 0)), [0, 1, 2].map(i => b.eye[i] - d[i] * (i === 1 ? .10 : .14) + bb[i] * kb * bk + sd[i] * side + (i === 1 ? up * .9 : 0))];
      let best = null, bc = 1e9; const base = Math.min(24, L * .09); if (opt.lift !== undefined) best = mk(opt.lift, 0); else for (const [up, side, bk] of WAYS) { const c = mk(base + up, side, bk), h = this.bad(a.eye, c[0], c[1], b.eye); if (h < bc) { bc = h; best = c; } if (!h) break; }
      this.fl = { t: 0, T, a, c1: best[0], c2: best[1], sh, L, turn: opt.turn }; return T;
    }
    /* сколько точек пути задевает дома или стрелку */
    bad(p0, p1, p2, p3) { let n = 0; for (let i = 2; i < 40; i++) { const e = i / 41, m = 1 - e, q = [0, 1, 2].map(k => m * m * m * p0[k] + 3 * m * m * e * p1[k] + 3 * m * e * e * p2[k] + e * e * e * p3[k]), pad = i < 5 || i > 36 ? 1.5 : 5; if (q[1] < 2.5) n += 3; if (q[1] < 47 && Math.hypot(q[0], q[2]) < 6) n += 4; for (const b of P.BLOCKS || []) { const F = b.F, dx = q[0] - F.x, dz = q[2] - F.z, u = dx * F.tx + dz * F.tz, o = dx * F.nx + dz * F.nz; if (u > b.x0 - pad && u < b.x1 + pad && o > b.z0 - pad && o < b.z1 + pad && q[1] < b.y1 + pad && q[1] > b.y0 - pad) n += 5; } } return n; }
    drag(dx, dy, W, H) { if (this.fl) return; this.idle = 0; const k = this.kind === 'look' ? this.g.fov / H : 2.6 / Math.max(520, Math.min(W, H) * 1.3), s = this.kind === 'look' ? 1 : -1; const ax = this.kind === 'look' ? dx * k * 1.15 : -dx * k, ay = this.kind === 'look' ? dy * k : dy * k; this.g.yaw += ax; this.g.pitch += this.kind === 'look' ? ay : ay; this.v = [ax, ay]; this.bound(); }
    zoom(f) { if (this.fl) return; this.idle = 0; if (this.kind === 'look') this.g.fov = clamp(this.g.fov * f, .5, 1.5); else this.g.dist = clamp(this.g.dist * f, this.lim.dist[0], this.lim.dist[1]); }
    bound() { const l = this.lim, g = this.g; g.pitch = clamp(g.pitch, l.pitch[0], l.pitch[1]); if (l.yaw) g.yaw = clamp(g.yaw, l.yaw[0], l.yaw[1]); }
    update(dt) {
      const g = this.g, c = this.c; this.idle += dt; if (this.fl) {
        const f = this.fl; f.t += dt / f.T; const t = clamp(f.t, 0, 1), e = ease2(t), q = this.pose(c), m = 1 - e, B = i => m * m * m * f.a.eye[i] + 3 * m * m * e * f.c1[i] + 3 * m * e * e * f.c2[i] + e * e * e * q.eye[i], eye = [B(0), B(1), B(2)], k = ease2(clamp(t * (f.turn || 1.18), 0, 1)), at = [0, 1, 2].map(i => mix(f.a.at[i], q.at[i], k)); // взгляд не должен проходить слишком близко к глазу
        const d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]); if (d < 4) { const n = [q.at[0] - q.eye[0], q.at[1] - q.eye[1], q.at[2] - q.eye[2]], l = Math.hypot(...n) || 1, w = (4 - d) / 4 * 4; for (let i = 0; i < 3; i++) at[i] += n[i] / l * w; } this.now = { eye, at, fov: mix(f.a.fov, q.fov, e) }; this.sh = [mix(f.sh.sx, c.sx, e), mix(f.sh.sy, c.sy, e)]; if (f.t >= 1) { this.fl = null; this.now = null; this.idle = 0; if (this.onland) { const h = this.onland; this.onland = null; h(); } }
      }
      if (!this.fl) { if (Math.abs(this.v[0]) + Math.abs(this.v[1]) > 1e-5 && !this.held) { g.yaw += this.v[0]; g.pitch += this.v[1]; const k = Math.exp(-dt * 4.5); this.v[0] *= k; this.v[1] *= k; this.bound(); } if (this.sway && this.idle > 2.5) g.yaw += this.sway * dt * smooth(2.5, 6, this.idle) * Math.cos((this.idle - 2.5) * .11); const k = 1 - Math.exp(-dt * this.soft); for (const n in g) c[n] += (g[n] - c[n]) * k; this.sh = [c.sx, c.sy]; }
      const p = this.view(); if (this.last && dt > 0) { const L = Math.hypot(p.eye[0] - this.last[0], p.eye[1] - this.last[1], p.eye[2] - this.last[2]) / dt, D = Math.hypot(p.at[0] - p.eye[0], p.at[1] - p.eye[1], p.at[2] - p.eye[2]); this.speed += (L / Math.max(D, 12) - this.speed) * Math.min(1, dt * 9); } this.last = p.eye.slice(); return p;
    }
  };

  /* светящийся контур: ломаная-труба */
  P.Outline = class {
    constructor(E) { this.E = E; this.k = 0; this.goal = 0; this.n = 0; const gl = E.gl; E.pr.line = P.GL.program(P.SH.G + 'layout(location=0) in vec3 aP; out vec3 vP; void main(){ vP=aP; gl_Position=VP*vec4(aP,1.); gl_Position.z-=.0004*gl_Position.w; }', P.SH.C + 'in vec3 vP; uniform vec4 uCol; out vec4 o; void main(){ float p=.86+.14*sin(eye.w*2.4-vP.y*.6); vec3 c=uCol.rgb*p; o=vec4(c*uCol.a,uCol.a*.9); }', 'line'); this.v = gl.createVertexArray(); this.b = gl.createBuffer(); this.i = gl.createBuffer(); gl.bindVertexArray(this.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.i); gl.bindVertexArray(null); }
    path(lines, r) { const m = new P.Mesh(800), gl = this.E.gl; for (const L of lines) for (let i = 0; i < L.length - 1; i++) { m.tube(L[i], L[i + 1], r, 6); m.ball(L[i][0], L[i][1], L[i][2], r, r, r, 6); if (i === L.length - 2) m.ball(L[i + 1][0], L[i + 1][1], L[i + 1][2], r, r, r, 6); } const d = m.done(); gl.bindVertexArray(this.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, d.pos, gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.idx, gl.DYNAMIC_DRAW); gl.bindVertexArray(null); this.n = d.idx.length; }
    flat(u) { const s = P.HOUSES[u.house].style, o = { frame: 1.62, wood: 1.68, wave: .5, brick: .14, ribbon: 1.82 }[s], y0 = s === 'wave' ? .10 : -.05, y1 = s === 'wave' ? 2.92 : 3.25, F = u.F, L = []; const ends = u.t.corner; const so = s === 'frame' ? .1 : s === 'brick' ? .14 : o; for (const y of [y0, y1]) { const p = [F.at(0, y, o), F.at(u.w, y, o)]; if (ends) { if (u.mirror) { p[0] = F.at(-so, y, o); p.unshift(F.at(-so, y, -8)); } else { p[1] = F.at(u.w + so, y, o); p.push(F.at(u.w + so, y, -8)); } } L.push(p); } const a = L[0], b = L[1]; L.push([a[0], b[0]], [a[a.length - 1], b[b.length - 1]]); this.path(L, .085); }
    floor(h, f) { const D = h.style === 'wave' ? h.L : 18, fl = h.floors[f], o = { frame: 1.7, wood: 1.75, wave: 3.4, brick: 1.75, ribbon: 1.9 }[h.style], y = P.GH + f * P.FH - .15, a = fl.xa + fl.ox - o, b = fl.xb + fl.ox + o, z1 = fl.oz + o, z0 = fl.oz - D - o, r = h.style === 'wave' ? 5 : h.style === 'ribbon' ? 3.4 : .3, P2 = []; for (const [cx, cz, q] of [[b - r, z1 - r, 0], [b - r, z0 + r, -1], [a + r, z0 + r, -2], [a + r, z1 - r, -3]]) for (let i = 0; i <= 6; i++) { const t = Math.PI / 2 * (1 + q - i / 6); P2.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]); } P2.push(P2[0]); this.path([P2.map(p => h.F.at(p[0], y, p[1]))], .19); }
    blend(E, v) { if (this.k < .01 || !this.n || v.pass !== 'main') return; const gl = E.gl, u = E.program('line'), L = E.L; gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.uniform4f(u.uCol, 1.0, .80, .42, this.k); gl.bindVertexArray(this.v); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_INT, 0); gl.enable(gl.CULL_FACE); }
  };
})();
