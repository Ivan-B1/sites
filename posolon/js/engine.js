/* Посолонь. Движок: порядок проходов, тени, отражения, сборка кадра. */
(function () {
  'use strict';
  const P = self.P, GL = P.GL, SH = P.SH, M4 = P.M4; let gl;

  /* таблица материалов: цвет A + слой, цвет B + повтор (1/м), [гладкость, металл, рельеф, контраст] */
  const MT = [
    ['plaster', [.76, .72, .65], 0, [.66, .62, .55], 1 / 3, [.12, 0, .35, .9]], ['stone', [.70, .60, .46], 1, [.55, .44, .31], 1 / 2.4, [.22, 0, .5, 1.1]], ['wood', [.52, .29, .13], 2, [.30, .15, .065], 1 / 1.6, [.20, 0, .8, 1.3]], ['deck', [.44, .29, .17], 3, [.30, .185, .105], 1 / 1.44, [.16, 0, .7, 1.2]],
    ['brick', [.40, .145, .080], 4, [.44, .36, .28], 1 / 2, [.10, 0, .8, 1.25]], ['bronze', [.115, .082, .058], 5, [.080, .056, .040], 1 / 1.5, [.55, 0, .3, .7]], ['copper', [.72, .36, .20], 6, [.50, .22, .11], 1 / 2.4, [.52, 1, .35, 1.1]], ['concrete', [.54, .52, .49], 7, [.45, .44, .41], 1 / 4, [.14, 0, .4, 1]],
    ['pave', [.62, .57, .49], 8, [.50, .46, .39], 1 / 2.4, [.16, 0, .5, 1.1]], ['granite', [.30, .29, .285], 9, [.21, .205, .20], 1 / 2.2, [.24, 0, .7, 1.2]], ['asphalt', [.095, .096, .102], 10, [.068, .070, .076], 1 / 4, [.16, 0, .4, 1.2]], ['grass', [.068, .112, .030], 11, [.122, .160, .048], 1 / 3.2, [.05, 0, .7, 1.3]],
    ['soil', [.13, .085, .055], 12, [.085, .055, .036], 1 / 2, [.05, 0, .8, 1.2]], ['sand', [.66, .54, .37], 13, [.56, .45, .30], 1 / 3, [.06, 0, .5, 1]], ['sedum', [.105, .140, .055], 14, [.235, .175, .100], 1 / 2.6, [.05, 0, .8, 1.3]], ['rubber', [.60, .30, .14], 15, [.52, .25, .11], 1 / 2, [.10, 0, .2, .7]],
    ['court', [.12, .26, .22], 15, [.10, .23, .19], 1 / 2, [.14, 0, .1, .5]], ['gold', [1.0, .72, .32], 5, [.95, .64, .26], 1, [.80, 1, .1, .3]], ['white', [.84, .83, .80], 0, [.78, .77, .74], 1 / 3, [.30, 0, .2, .7]], ['bed', [.10, .16, .14], 13, [.08, .12, .11], 1 / 4, [.05, 0, .3, .8]],
    ['hedge', [.045, .085, .024], 16, [.105, .150, .046], 1 / 1.1, [.12, 0, 1.0, 1.0]], ['paint', [1, 1, 1], 0, [1, 1, 1], 1, [.30, 0, .1, .2]], ['line', [.80, .80, .78], 10, [.72, .72, .70], 1 / 3, [.14, 0, .2, .5]], ['soffit', [.58, .36, .185], 2, [.44, .26, .125], 1 / 1.6, [.16, 0, .5, .9]],
    ['dark', [.050, .050, .054], 5, [.038, .038, .042], 1, [.50, 0, .2, .5]], ['forest', [.040, .070, .024], 17, [.082, .112, .038], 1 / 95, [.03, 0, 1.4, 1.5]], ['lamp', [.90, .86, .78], 0, [.9, .86, .78], 1, [.2, 0, 0, 0]], ['rock', [.32, .30, .27], 7, [.24, .23, .21], 1 / 5, [.1, 0, 1, 1.4]],
    ['glow', [.80, .74, .64], 0, [.8, .74, .64], 1, [.2, 0, 0, 0]], ['brickv', [.35, .12, .066], 4, [.40, .33, .26], 1 / 2, [.10, 0, .8, 1.25]], ['field', [.17, .185, .075], 11, [.27, .235, .115], 1 / 9, [.04, 0, .5, 1.2]], ['pool', [.30, .52, .52], 8, [.26, .46, .47], 1 / 2.4, [.3, 0, .2, .6]]
  ];
  const PAL = P.PAL = [[.80, .78, .74], [.72, .66, .56], [.30, .31, .33], [.62, .60, .56], [.46, .24, .14], [.36, .22, .12], [.58, .44, .28], [.32, .38, .30], [.62, .30, .18], [.50, .16, .10], [.86, .84, .80], [.20, .26, .34], [.72, .52, .16], [.10, .10, .11], [.55, .56, .58], [.34, .06, .05], [.10, .18, .32], [.75, .74, .72], [.22, .30, .24], [.42, .33, .24], [.70, .18, .10], [.10, .34, .42], [.88, .62, .20], [.60, .70, .66], [.26, .16, .10], [.80, .70, .62], [.16, .14, .13], [.44, .46, .40], [.92, .90, .86], [.52, .40, .30], [.24, .30, .42], [.66, .58, .52]];

  class Engine {
    constructor(cv, q) {
      this.cv = cv; this.q = Object.assign({ shadow: 2048, shadow1: 1024, msaa: 4, scale: 1, env: 128, reflect: .5, bloom: true }, q || {});
      gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!self.KEEP }); if (!gl) throw new Error('нет WebGL2');
      GL.init(gl); GL.aniso = gl.getExtension('EXT_texture_filter_anisotropic'); GL.maxAniso = GL.aniso ? gl.getParameter(GL.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1; gl.getExtension('KHR_parallel_shader_compile');
      this.time = 16.2; this.snow = 0; this.sel = 0; this.hide = 0; this.selK = 0; this.clock = 0; this.layers = []; this.focus = null; this.shDirty = 3; this.envDirty = 6; this.blur = 0; this.blurC = [.5, .5]; this.blurV = [0, 0]; this.vig = .55;
      this.L = P.daylight(this.time); this.glob = new Float32Array(48 + 4 * 14);
      this.emptyVAO = gl.createVertexArray(); this.ubo = [0, 1, 2].map(() => { const b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, b); gl.bufferData(gl.UNIFORM_BUFFER, this.glob.byteLength, gl.DYNAMIC_DRAW); return b; });
      const pr = (n, v, f, d) => (this.pr[n] = GL.program(v, f, n, d)); this.pr = {};
      pr('mat', SH.fsV, SH.matF); pr('solid', SH.solidV, SH.solidF); pr('ground', SH.solidV, SH.solidF, ['GROUND']); pr('inst', SH.solidV, SH.solidF, ['INST']); pr('depth', SH.depthV, SH.depthF); pr('depthI', SH.depthV, SH.depthF, ['INST']); pr('glass', SH.glassV, SH.glassF); pr('rail', SH.solidV, SH.railF); pr('sky', SH.skyV, SH.skyF);
      pr('bright', SH.fsV, SH.brightF); pr('down', SH.fsV, SH.downF); pr('up', SH.fsV, SH.upF); pr('post', SH.fsV, SH.postF);
    }
    program(n) { const o = this.pr[n]; if (!o.u) GL.ready(o); if (this.cur !== o) { gl.useProgram(o.p); this.cur = o; } return o.u; }

    /* ── материалы ── */
    makeMaterials() {
      const S = 512, N = SH.MATS, T = this.matT = GL.tex(S, S, { target: gl.TEXTURE_2D_ARRAY, layers: N, mips: true, wrap: gl.REPEAT, aniso: 8 }); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, S, S); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); const u = this.program('mat'); gl.bindVertexArray(this.emptyVAO);
      for (let i = 0; i < N; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T.t, 0, i); gl.uniform1i(u.uL, i); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.bindTexture(gl.TEXTURE_2D_ARRAY, T.t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      this.mA = new Float32Array(128); this.mB = new Float32Array(128); this.mP = new Float32Array(128); MT.forEach((m, i) => { this.mA.set([...m[1], m[2]], i * 4); this.mB.set([...m[3], m[4]], i * 4); this.mP.set(m[5], i * 4); }); this.pal = new Float32Array(96); PAL.forEach((c, i) => this.pal.set(c, i * 3));
    }
    /* сетка из построителя → буферы */
    upload(d) { const a = [[0, d.pos, 3, gl.FLOAT], [1, d.nrm, 4, gl.BYTE, true], [2, d.col, 4, gl.UNSIGNED_BYTE, true], [3, d.unit, 1, gl.UNSIGNED_SHORT, false, true]]; const o = GL.vao(a, d.idx); o.base = d.base; return o; }
    uploadGlass(d) { return GL.vao([[0, d.pos, 3, gl.FLOAT], [1, d.nrm, 4, gl.BYTE, true], [2, d.room, 2, gl.SHORT], [3, d.unit, 1, gl.UNSIGNED_SHORT, false, true], [4, d.meta, 4, gl.UNSIGNED_BYTE, true], [5, d.win, 4, gl.UNSIGNED_BYTE, true]], d.idx); }

    init() {
      this.makeMaterials();
      this.s0 = this.mkShadow(this.q.shadow); this.s1 = this.mkShadow(this.q.shadow1); this.sm0 = new Float32Array(16); this.sm1 = new Float32Array(16);
      const E = this.q.env; this.envL = Math.floor(Math.log2(E)) + 1; const cube = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, this.envL, gl.RGBA8, E, E); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }; this.envT = cube(); this.envW = cube(); // читаем из одного, пишем в другой
      this.envF = gl.createFramebuffer(); this.envD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.envD); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, E, E);
      this.unitD = new Uint8Array(32 * 32 * 4); this.unitT = GL.tex(32, 32, { min: gl.NEAREST, mag: gl.NEAREST }); this.unitDirty = true;
      this.white = GL.tex(1, 1, { min: gl.NEAREST }); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 0, 255, 255]));
      this.roomT = this.white; this.aoT = this.white; this.aoR = [0, 0, 0, 0]; this.cloudT = null;
    }
    mkShadow(n) { const t = GL.tex(n, n, { format: gl.DEPTH_COMPONENT24, compare: true }); return { t, n, f: GL.fbo(null, t) }; }

    resize(w, h, dpr) {
      this.cw = w; this.ch = h; const k = this.q.scale * dpr; const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (this.W === W && this.H === H) return; this.W = W; this.H = H; this.cv.width = W; this.cv.height = H;
      if (this.rt) { for (const t of this.rt.tex) gl.deleteTexture(t.t); for (const f of this.rt.fb) { if (f.rb) gl.deleteRenderbuffer(f.rb); gl.deleteFramebuffer(f); } for (const r of this.rt.rb) gl.deleteRenderbuffer(r); }
      const rt = this.rt = { tex: [], fb: [], rb: [] }, T = (w, h, o) => { const t = GL.tex(w, h, o); rt.tex.push(t); return t; }, F = (t, d) => { const f = GL.fbo(t, d); rt.fb.push(f); return f; };
      const c = rt.color = T(W, H); rt.res = F(c, this.q.msaa ? null : {}); if (!this.q.msaa) rt.ms = rt.res; else {
        const f = rt.ms = gl.createFramebuffer(); rt.fb.push(f); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const s = Math.min(this.q.msaa, gl.getParameter(gl.MAX_SAMPLES)); for (const [fm, at] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); rt.rb.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fm, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); } }
      rt.bl = []; let bw = W, bh = H; for (let i = 0; i < 5; i++) { bw = Math.max(2, bw >> (i ? 1 : 2)); bh = Math.max(2, bh >> (i ? 1 : 2)); const t = T(bw, bh); rt.bl.push({ t, f: F(t) }); }
      const r = this.q.reflect; if (r) { const t = T(Math.max(2, W * r | 0), Math.max(2, H * r | 0)); rt.refl = { t, f: F(t, {}) }; } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    setTime(t) { const o = this.L; this.time = t; this.L = P.daylight(t); const a = o.dir, b = this.L.dir; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 1e-5) this.shDirty = 3; const d = Math.abs(t - (this.envTime === undefined ? -9 : this.envTime)); if (d > .04 && !this.envDirty) { this.envDirty = 6; this.envTime = t; } }
    setFocus(f) { const a = this.focus; if (a === f || (a && f && Math.abs(a[0] - f[0]) + Math.abs(a[1] - f[1]) + Math.abs(a[2] - f[2]) + Math.abs(a[3] - f[3]) < .01)) return; this.focus = f; this.shDirty |= 2; }

    globals(i, VP, eye, night) {
      const g = this.glob, L = this.L; g.set(VP, 0); g.set(this.sm0, 16); g.set(this.sm1, 32); let k = 48; const v = (...a) => { g.set(a, k); k += 4; };
      v(eye[0], eye[1], eye[2], this.clock); v(...L.dir, L.night); v(...L.sun, L.ex * (this.exK || 1)); v(...L.zen, L.star); v(...L.hor, this.fog || .00030); v(...L.glow, .0045); v(...L.U, 0); v(...L.S, 0); v(...L.D, 0); v(this.snow, this.focus && this.sh1ok ? 1 : 0, this.sel, this.hide); v(this.W, this.H, L.lit, L.lamp); v(this.wind === undefined ? 1 : this.wind, 0, this.selK, 0); v(this.s0.n, this.s1.n, this.pass === 'main' && this.q.msaa ? 1 : 0, 0);
      gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo[i]); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, g); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo[i]);
    }
    bind(u, t, T, unit) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(T || gl.TEXTURE_2D, t); if (u) gl.uniform1i(u, unit); }
    common(u, rot) { this.bind(u.uS0, this.s0.t.t, gl.TEXTURE_2D, 0); this.bind(u.uS1, this.s1.t.t, gl.TEXTURE_2D, 1); if (u.uEnv) this.bind(u.uEnv, this.envT, gl.TEXTURE_CUBE_MAP, 2); if (u.uMat) { this.bind(u.uMat, this.matT.t, gl.TEXTURE_2D_ARRAY, 3); gl.uniform4fv(u.mA, this.mA); gl.uniform4fv(u.mB, this.mB); gl.uniform4fv(u.mP, this.mP); gl.uniform3fv(u.pal, this.pal); } if (u.uRot) gl.uniform2f(u.uRot, rot ? rot[0] : 1, rot ? rot[1] : 0); if (u.uAO) { this.bind(u.uAO, this.aoT.t, gl.TEXTURE_2D, 4); gl.uniform4f(u.uAOr, ...this.aoR); } }

    /* ── тени ── */
    shadowMatrix(c, R, Hh, out) { // коробка вдоль луча, прижатая к цилиндру радиуса R и высоты Hh
      const s = this.L.dir, V = M4.look([c[0] + s[0] * 500, c[1] + s[1] * 500, c[2] + s[2] * 500], c, [0, 1, 0]), el = Math.asin(P.clamp(s[1], .01, 1)), hy = R * Math.sin(el), up = Hh * Math.cos(el), O = M4.ortho(-R, R, -hy - 1, hy + up + 1, 20, 1100), m = M4.mul(O, V), B = new Float32Array([.5, 0, 0, 0, 0, .5, 0, 0, 0, 0, .5, 0, .5, .5, .5, 1]); M4.mul(B, m, out); return m;
    }
    shadows() {
      if (!this.shDirty) return; if (this.shEvery > 1 && !(this.shDirty & 4) && ++this.shWait < this.shEvery) return; this.shWait = 0; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 2.5); gl.colorMask(false, false, false, false);
      const go = (S, m, near) => { gl.bindFramebuffer(gl.FRAMEBUFFER, S.f); gl.viewport(0, 0, S.n, S.n); gl.clear(gl.DEPTH_BUFFER_BIT); this.drawDepth(m, near); };
      if (this.shDirty & 1) go(this.s0, this.shadowMatrix([0, 0, -4], 158, 84, this.sm0), 0);
      if (this.focus && (this.shDirty & 2)) { const f = this.focus; go(this.s1, this.shadowMatrix([f[0], f[1], f[2]], f[3], f[4] || f[3], this.sm1), 1); this.sh1ok = true; }
      gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL); this.shDirty = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    drawDepth(m, near) { let u = this.program('depth'); gl.uniformMatrix4fv(u.uM, false, m); gl.uniform1f(u.uHide, this.hide); for (const l of this.layers) if (l.depth) { l.depth(this, m, near); this.program('depth'); } }

    /* ── отражения в стёклах: куб вокруг двора, по одной грани за кадр ── */
    envStep(all) {
      if (!this.envDirty) return; if (!all && this.shEvery > 1 && (this.envSkip = !this.envSkip)) return; let k = all ? 6 : 1; const D = [[1, 0, 0, 0, -1, 0], [-1, 0, 0, 0, -1, 0], [0, 1, 0, 0, 0, 1], [0, -1, 0, 0, 0, -1], [0, 0, 1, 0, -1, 0], [0, 0, -1, 0, -1, 0]], e = [0, 16, 6], E = this.q.env;
      while (k-- && this.envDirty) { const i = 6 - this.envDirty, d = D[i]; gl.bindFramebuffer(gl.FRAMEBUFFER, this.envF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, this.envW, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.envD); gl.viewport(0, 0, E, E);
        const VP = M4.mul(M4.persp(Math.PI / 2, 1, 1, 4000), M4.look(e, [e[0] + d[0], e[1] + d[1], e[2] + d[2]], [d[3], d[4], d[5]])); this.scene(1, VP, e, 'env'); this.envDirty--; }
      if (!this.envDirty) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.envW); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); [this.envT, this.envW] = [this.envW, this.envT]; } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    /* один проход сцены */
    scene(i, VP, eye, pass, skyVP) {
      this.pass = pass; this.globals(i, VP, eye); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      const v = { VP, eye, pass }; for (const l of this.layers) if (l.draw) l.draw(this, v);
      // небо — последним из непрозрачного
      const u = this.program('sky'); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.uniformMatrix4fv(u.uInv, false, M4.inv(skyVP || VP)); const L = this.L; gl.uniform1f(u.uHasCl, this.cloudT ? 1 : 0); this.bind(u.uCl, (this.cloudT || this.white).t, gl.TEXTURE_2D, 5); if (u.uCc) gl.uniform4f(u.uCc, L.cl[0], L.cl[1], L.cl[2], L.cl[3]); if (u.uCs) gl.uniform4f(u.uCs, L.cw[0], L.cw[1], L.cw[2], L.cl[4]); if (u.uMoon) gl.uniform4f(u.uMoon, ...P.MOON, 0); gl.bindVertexArray(this.emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.CULL_FACE); for (const l of this.layers) if (l.blend) l.blend(this, v); gl.depthMask(true); gl.disable(gl.BLEND);
    }

    render(cam) { // cam: {eye, at, up?, fov, near, far}
      const W = this.W, H = this.H, rt = this.rt; if (this.unitDirty) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.unitT.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 32, 32, gl.RGBA, gl.UNSIGNED_BYTE, this.unitD); this.unitDirty = false; }
      this.shadows(); this.envStep(this.envDirty === 6 && !this.envOnce); this.envOnce = true;
      const as = W / H, PR = M4.persp(cam.fov, as, cam.near || .5, cam.far || 14000); PR[8] = -(cam.sx || 0); PR[9] = -(cam.sy || 0); const V = M4.look(cam.eye, cam.at, cam.up), VP = this.VP = M4.mul(PR, V); this.cam = cam; this.V = V; this.PR = PR;
      for (const l of this.layers) if (l.pre) l.pre(this, cam);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rt.ms); gl.viewport(0, 0, W, H); this.scene(0, VP, cam.eye, 'main');
      if (rt.ms !== rt.res) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.res); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
      this.post();
    }
    post() {
      const rt = this.rt; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.bindVertexArray(this.emptyVAO); const tri = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }; let u; const B = rt.bl;
      if (this.q.bloom) { u = this.program('bright'); this.bind(u.uT, rt.color.t, gl.TEXTURE_2D, 0); gl.uniform2f(u.uPx, 1 / this.W, 1 / this.H); tri(B[0].f, B[0].t.w, B[0].t.h); u = this.program('down'); for (let i = 1; i < B.length; i++) { this.bind(u.uT, B[i - 1].t.t, gl.TEXTURE_2D, 0); gl.uniform2f(u.uPx, 1 / B[i - 1].t.w, 1 / B[i - 1].t.h); tri(B[i].f, B[i].t.w, B[i].t.h); }
        u = this.program('up'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B.length - 1; i > 0; i--) { this.bind(u.uT, B[i].t.t, gl.TEXTURE_2D, 0); gl.uniform2f(u.uPx, 1 / B[i].t.w, 1 / B[i].t.h); gl.uniform1f(u.uK, .85); tri(B[i - 1].f, B[i - 1].t.w, B[i - 1].t.h); } gl.disable(gl.BLEND); }
      u = this.program('post'); this.bind(u.uT, rt.color.t, gl.TEXTURE_2D, 0); this.bind(u.uB, B[0].t.t, gl.TEXTURE_2D, 1); gl.uniform4f(u.uP, this.blur, this.vig, this.blurV[0], this.blurV[1]); gl.uniform2f(u.uC, this.blurC[0], this.blurC[1]); gl.uniform2f(u.uPx, 1 / this.W, 1 / this.H); gl.uniform1f(u.uBl, this.q.bloom ? .55 : 0); tri(null, this.W, this.H);
    }
    project(p) { const q = M4.pt(this.VP, p[0], p[1], p[2]); return { x: (q[0] / q[3] * .5 + .5) * this.cw, y: (.5 - q[1] / q[3] * .5) * this.ch, w: q[3] }; }
    ray(x, y) { const I = M4.inv(this.VP), a = M4.pt(I, x / this.cw * 2 - 1, 1 - y / this.ch * 2, 1); const e = this.cam.eye, d = [a[0] / a[3] - e[0], a[1] / a[3] - e[1], a[2] / a[3] - e[2]]; P.norm(d); return { o: e, d }; }
  }
  P.Engine = Engine;

  /* запечённый свет: приращения байтов, сжатые deflate; раскладываем по вершинам в том же порядке, что и при запекании */
  P.loadLight = async function (url, solids) {
    const n = solids.reduce((s, d) => s + d.n, 0), r = await fetch(url); if (!r.ok) throw new Error(url); const t = atob((await r.json()).z), q = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) q[i] = t.charCodeAt(i); const b = new Uint8Array(await new Response(new Blob([q]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); if (b.length !== n * 2) throw new Error('свет не от этой сцены: ' + b.length / 2 + ' и ' + n);
    let pa = 0, pn = 0, k = 0; for (const d of solids) for (let i = 0; i < d.n; i++, k++) { pa = (pa + b[k]) & 255; pn = (pn + b[n + k]) & 255; d.col[i * 4 + 1] = pa; const q = d.col[i * 4 + 2]; d.col[i * 4 + 2] = q > pn ? q : pn; }
  };
  /* слой двора и рельефа */
  P.yardLayer = function (E, Y, T) {
    const g = E.upload(Y.ground), s = E.upload(Y.solid), r = E.upload(Y.rail), w = E.uploadGlass(Y.glass), t = E.upload(T);
    return {
      draw(E, v) { let u = E.program('solid'); E.common(u); gl.bindVertexArray(s.v); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_INT, 0); u = E.program('glass'); E.common(u); E.bind(u.uRoom, E.roomT.t, gl.TEXTURE_2D, 5); E.bind(u.uUnit, E.unitT.t, gl.TEXTURE_2D, 6); gl.bindVertexArray(w.v); gl.drawElements(gl.TRIANGLES, w.n, gl.UNSIGNED_INT, 0); u = E.program('ground'); E.common(u); if (v.pass !== 'reflect') { gl.bindVertexArray(g.v); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); } gl.bindVertexArray(t.v); gl.drawElements(gl.TRIANGLES, t.n, gl.UNSIGNED_INT, 0); },
      blend(E, v) { if (v.pass === 'env') return; const u = E.program('rail'); E.common(u); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(r.v); gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, 0); gl.enable(gl.CULL_FACE); },
      depth(E, m, near) { gl.bindVertexArray(s.v); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_INT, 0); }
    };
  };
  /* слой домов */
  P.houseLayer = function (E, H) {
    const it = H.map((h, i) => { const a = P.HOUSES[i].phi * Math.PI / 180, q = P.HOUSES[i], D = q.style === 'wave' ? q.L : 18, m = new P.Mesh(600); m.mat = 0; // глухая середина этажей: без неё солнце светило бы сквозь дом
      m.box(q.F, q.floors[0].xa + 2, q.floors[0].xb - 2, .4, P.GH, -D + 2, -2); q.floors.forEach((f, k) => { const y = P.GH + k * P.FH; m.box(q.F, f.xa + f.ox + 1.1, f.xb + f.ox - 1.1, y, y + P.FH, f.oz - D + 1.1, f.oz - 1.1); }); const oc = m.done(), step = oc.idx.length / (q.floors.length + 1); const c = q.F.at(0, q.top / 2, -D / 2); return { c, R: Math.hypot(q.L / 2 + 5, D / 2 + 5, q.top / 2 + 7), o: E.upload(oc), step, fl: q.floors.length, s: E.upload(h.solid), g: E.uploadGlass(h.glass), r: E.upload(h.rail), rot: [Math.cos(a), Math.sin(a)] }; });
    return {
      it, draw(E, v) { let u = E.program('solid'); E.common(u); const see = v.pass === 'env' ? it : it.filter(h => P.NATURE.seen(v.VP, h.c[0], h.c[1], h.c[2], h.R)); for (const h of see) { gl.uniform2f(u.uRot, h.rot[0], h.rot[1]); gl.bindVertexArray(h.s.v); gl.drawElements(gl.TRIANGLES, v.pass === 'main' ? h.s.n : h.s.base, gl.UNSIGNED_INT, 0); } u = E.program('glass'); E.common(u); E.bind(u.uRoom, E.roomT.t, gl.TEXTURE_2D, 5); E.bind(u.uUnit, E.unitT.t, gl.TEXTURE_2D, 6); for (const h of see) { gl.bindVertexArray(h.g.v); gl.drawElements(gl.TRIANGLES, h.g.n, gl.UNSIGNED_INT, 0); } },
      blend(E, v) { if (v.pass === 'env') return; const u = E.program('rail'); E.common(u); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); for (const h of it) { if (!P.NATURE.seen(v.VP, h.c[0], h.c[1], h.c[2], h.R)) continue; gl.bindVertexArray(h.r.v); gl.drawElements(gl.TRIANGLES, h.r.n, gl.UNSIGNED_INT, 0); } gl.enable(gl.CULL_FACE); },
      depth(E, m, near) { for (const h of it) { gl.bindVertexArray(h.s.v); gl.drawElements(gl.TRIANGLES, near ? h.s.n : h.s.base, gl.UNSIGNED_INT, 0); } const u = E.hide ? P.units[E.hide] : null; it.forEach((h, i) => { gl.bindVertexArray(h.o.v); const cut = u && u.house === i ? u.floor - 1 : h.fl + 1; if (cut) gl.drawElements(gl.TRIANGLES, Math.min(cut, h.fl + 1) * h.step, gl.UNSIGNED_INT, 0); if (cut < h.fl) gl.drawElements(gl.TRIANGLES, (h.fl - cut) * h.step, gl.UNSIGNED_INT, (cut + 1) * h.step * 4); }); }
    };
  };
})();
