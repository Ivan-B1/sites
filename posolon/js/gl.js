/* Посолонь. Маленькие помощники для WebGL2 и матриц. */
(function () {
  'use strict';
  const P = self.P;
  const GL = P.GL = {};
  let gl = null; GL.init = g => { gl = g; };

  GL.program = function (vs, fs, name, defs) {
    const head = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;precision highp sampler2DArray;precision highp samplerCube;\n' + (defs || []).map(d => '#define ' + d + '\n').join('');
    const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, head + s); gl.compileShader(o); return o; };
    const p = gl.createProgram(), a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    return { p, a, b, name, u: null };
  };
  /* проверка и адреса — отдельно, чтобы шейдеры собирались параллельно */
  GL.ready = function (o) {
    if (o.u) return o; const p = o.p;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const e = (gl.getShaderInfoLog(o.a) || '') + '\n' + (gl.getShaderInfoLog(o.b) || '') + '\n' + (gl.getProgramInfoLog(p) || ''); throw new Error('Шейдер ' + o.name + ': ' + e.slice(0, 1800)); }
    o.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const f = gl.getActiveUniform(p, i), k = f.name.replace(/\[0\]$/, ''), l = gl.getUniformLocation(p, f.name); if (l) o.u[k] = l; }
    const bi = gl.getUniformBlockIndex(p, 'G'); if (bi !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, bi, 0); gl.deleteShader(o.a); gl.deleteShader(o.b); return o;
  };
  /* attrs: [[loc, массив, размер, тип, нормировать, целое, делитель]] */
  GL.vao = function (attrs, idx) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); const bufs = [];
    for (const [loc, data, size, type, nrm, int, div] of attrs) { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); if (int) gl.vertexAttribIPointer(loc, size, type, 0, 0); else gl.vertexAttribPointer(loc, size, type, !!nrm, 0, 0); if (div) gl.vertexAttribDivisor(loc, div); }
    if (idx) { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); bufs.push(b); }
    gl.bindVertexArray(null); return { v, bufs, n: idx ? idx.length : 0 };
  };
  GL.tex = function (w, h, o) {
    o = o || {}; const t = gl.createTexture(), T = o.target || gl.TEXTURE_2D; gl.bindTexture(T, t);
    const lv = o.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; const I = o.format || gl.RGBA8;
    if (T === gl.TEXTURE_2D_ARRAY) gl.texStorage3D(T, lv, I, w, h, o.layers); else gl.texStorage2D(T, lv, I, w, h);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, o.min || (o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, o.mag || gl.LINEAR); const wr = o.wrap || gl.CLAMP_TO_EDGE; gl.texParameteri(T, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(T, gl.TEXTURE_WRAP_T, wr);
    if (o.compare) { gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
    if (o.aniso && GL.aniso) gl.texParameterf(T, GL.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, GL.maxAniso));
    return { t, w, h, T, lv };
  };
  /* картинка → текстура (без лишних преобразований цвета) */
  GL.image = async function (url, o) {
    o = o || {}; const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = await r.blob(); let im;
    try { im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(b); }); }
    const w = im.width, h = im.height, T = GL.tex(w, h, Object.assign({ mips: true }, o)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, im); if (o.mips !== false) gl.generateMipmap(gl.TEXTURE_2D); if (im.close) im.close(); return T;
  };
  GL.fbo = function (tex, depth, extra) {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (tex) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.t, 0); if (extra) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, extra.t, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); }
    if (depth) { if (depth.t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth.t, 0); else { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, tex.w, tex.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); f.rb = r; } }
    if (!tex) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); return f;
  };

  /* ── матрицы (по столбцам) ── */
  const M4 = P.M4 = {
    mul(a, b, o) { o = o || new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
    persp(fy, as, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / as; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
    ortho(l, r, b, t, n, f) { const o = new Float32Array(16); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
    look(e, c, u) { let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; P.norm(z); let x = P.cross(u || [0, 1, 0], z); P.norm(x); const y = P.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]); },
    inv(m) {
      const o = new Float32Array(16), a = m, b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6], b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14]; let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; d = 1 / d;
      o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d; o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d; o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d; o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d; return o;
    },
    /* точка → [x, y, z, w] */
    pt(m, x, y, z, w) { w = w === undefined ? 1 : w; return [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w]; }
  };
})();
