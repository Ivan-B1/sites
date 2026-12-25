/* Посолонь. Квартира, которая выезжает из дома: мебель, запечённый свет, живое солнце через окна. */
(function () {
  'use strict';
  const P = self.P, GL = P.GL, SH = P.SH, M4 = P.M4;
  const V = SH.G + `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aC; uniform mat4 uW; uniform vec4 uK; uniform vec2 uS; out vec3 vL; out vec3 vP; out vec3 vN; out vec3 vM; out vec2 vT; flat out vec3 vC; flat out int vF; flat out float vE; flat out float vG;
void main(){ vec3 p=aP; vG=aN.w*127.; if(vG>75.) p.y=min(p.y,uK.x); vL=p; vM=aN.xyz; vP=(uW*vec4(p,1.)).xyz; vN=mat3(uW)*aN.xyz; vT=aT/uS; vC=aC.rgb*aC.rgb; int f=int(aC.a*255.+.5); vF=f/8; vE=float(f%8)/7.; gl_Position=VP*vec4(vP,1.); }`;
  const F = SH.C + SH.SHADOW + SH.ENV + `
in vec3 vL; in vec3 vP; in vec3 vN; in vec3 vM; in vec2 vT; flat in vec3 vC; flat in int vF; flat in float vE; flat in float vG; out vec4 o; uniform sampler2D uLm; uniform vec4 uK; uniform vec3 uExt; uniform float uIn;
float gr(vec2 p,float a){ return vnoise(vec2(p.x*a*14.,p.y*a*.9))*.6+vnoise(vec2(p.x*a*41.,p.y*a*2.1))*.4; }
void main(){ if(vG>25.&&vG<75.&&vL.y>uK.x) discard; vec3 N=normalize(vN),V=normalize(eye.xyz-vP); if(vF==13||vF==3){ if(dot(N,V)<0.) N=-N; } vec3 a=abs(vM); vec2 uv=a.y>.6?vL.xz:a.x>a.z?vL.zy:vL.xy; vec2 fw=fwidth(uv); float px=max(fw.x,fw.y); vec3 c=vC; float gl=.10,rf=0.;
 if(vF==1){ vec2 q=vec2(uv.x/.145,uv.y/1.35); float r=floor(q.x); q.y+=h11(r*3.1)*7.; vec2 id=vec2(r,floor(q.y)),f=fract(q); float t=h21(id); float g=gr(vec2(uv.x,uv.y+t*9.),4.); float j=smoothstep(0.,.03+px*7.,f.x)*smoothstep(0.,.03+px*7.,1.-f.x)*smoothstep(0.,.003+px,f.y); c*=(.80+.34*t)*(.86+.28*g)*mix(.62,1.,mix(1.,j,clamp(1.2-px*22.,0.,1.))); gl=.34; }
 else if(vF==2){ vec2 q=uv/vec2(.3,.6); vec2 f=fract(q); float t=h21(floor(q)); float w=.012+px*3.; float j=smoothstep(0.,w,f.x)*smoothstep(0.,w,1.-f.x)*smoothstep(0.,w*.5,f.y)*smoothstep(0.,w*.5,1.-f.y); c*=(.92+.14*t)*mix(.72,1.,j); gl=.55; }
 else if(vF==3){ float w=vnoise(uv*260.)*.5+vnoise(uv*90.)*.5; c*=mix(1.,.86+.28*w,clamp(1.3-px*60.,0.,1.)); gl=.02; }
 else if(vF==4){ vec2 q=uv; float s=sin(q.x*21.)*sin(q.y*21.); float l=smoothstep(.0,.25,abs(s))*.12; c*=(.86+l+.14*vnoise(q*120.)); gl=0.; }
 else if(vF==5){ vec2 q=a.y>.6?vL.xz:a.x>a.z?vec2(vL.z,vL.y):vL.xy; c*=.80+.38*gr(q,2.4); gl=.22; }
 else if(vF==6){ float m=fbm2(uv*3.+fbm2(uv*7.)*1.4); c*=.92+.10*m; c=mix(c,c*.72,smoothstep(.03,.0,abs(m-.5))*.7); gl=.5; }
 else if(vF==9){ c=uExt; } else if(vF==10){ c*=.92+.14*fbm2(uv*2.); } else if(vF==12){ vec2 q=vec2(uv.y/.12,uv.x); float f=fract(q.x); c*=(.82+.3*h11(floor(q.x)))*mix(.55,1.,smoothstep(0.,.07+px*8.,f)); } else if(vF==11){ rf=.75; gl=1.; } else if(vF==14){ gl=.7; rf=.05; } else if(vF==13) gl=.25;
 vec4 d=texture(uLm,vec2(vT.x,vT.y*.5)); float l=texture(uLm,vec2(vT.x,vT.y*.5+.5)).g; vec3 D=d.rgb*d.rgb*1.1; float Lm=l*l*2.4; if(vF==16){ D=vec3(.42); Lm=.22; }
 float ndl=dot(N,sun.xyz); float lit=ndl>0.?shade(vP+N*.01,N):0.; float am=dot(ambU.rgb,vec3(.3,.5,.2)); vec3 amb=mix(ambU.rgb,vec3(am)*vec3(1.06,1.,.92),.62)*1.75; D=mix(D,D*D*.62+D*.42,uIn);
 vec3 warm=vec3(1.,.72,.44); vec3 E=amb*D+sunC.rgb*max(ndl,0.)*lit*.92+warm*Lm*uK.y; if(vF==9||vF==10){ E=mix(ambS.rgb,ambU.rgb,clamp(N.y,0.,1.))*(N.y<-.5?.25:.75)+sunC.rgb*max(ndl,0.)*lit; } if(vF==15) E=vec3(am)*.8+.02;
 vec3 col=c*E; vec3 R=reflect(-V,N); float fr=pow(1.-max(dot(N,V),0.),5.); if(rf>0.||gl>.3){ vec3 e=mix(envc(R,3.),vec3(am)*1.2+warm*uK.y*.12,.5)*(.35+.65*D.g); col=mix(col,e,rf+fr*gl*.45); } vec3 H=normalize(V+sun.xyz); col+=sunC.rgb*lit*pow(max(dot(N,H),0.),12.+gl*180.)*gl*gl*.9;
 float em=0.; if(vF==8){ float k=vE*uK.y; col=c*(E*.5)+vec3(1.,.80,.52)*k*1.35*(.75+.25*dot(N,V)); em=k*.30; } if(vF==14) col+=vec3(.25,.35,.5)*vE*uK.y*.6;
 col=fogged(col,vP); o=vec4(tone(col),em); }`;
  const GV = SH.G + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uW; uniform vec4 uK; out vec3 vP; out vec3 vN; out float vY; void main(){ vY=aP.y; vP=(uW*vec4(aP,1.)).xyz; vN=mat3(uW)*aN; gl_Position=VP*vec4(vP,1.); }`;
  const GF = SH.C + SH.ENV + `in vec3 vP; in vec3 vN; in float vY; uniform vec4 uK; out vec4 o; void main(){ if(vY>uK.x&&vY>1.2) discard; vec3 N=normalize(vN),V=normalize(vP-eye.xyz); if(dot(N,V)>0.) N=-N; float c=max(-dot(V,N),0.),F=.05+.7*pow(1.-c,4.); vec3 e=envc(reflect(V,N),1.); float a=.05+F*.8; o=vec4(tone(fogged((vec3(.6,.75,.72)*ambS.rgb*.05+e*F)/a,vP)),a*uK.w); }`;
  const DV = `layout(location=0) in vec3 aP; uniform mat4 uM,uW; void main(){ gl_Position=uM*uW*vec4(aP,1.); }`, DF = `void main(){}`;
  const EXT = { frame: [.70, .60, .46], wood: [.50, .28, .13], wave: [.84, .83, .80], brick: [.36, .135, .078], ribbon: [.74, .70, .63] };

  P.Doll = class {
    constructor(E) { this.E = E; this.cache = {}; this.open = 0; this.unit = null; this.cut = P.CUT; this.lamp = 0; this.inside = 0; this.dy = 0; E.pr.doll = GL.program(V, F, 'doll'); E.pr.dollG = GL.program(GV, GF, 'dollG'); E.pr.dollD = GL.program(DV, DF, 'dollD'); }
    async load(id) {
      if (this.cache[id]) return this.cache[id]; const E = this.E, gl = E.gl, o = P.buildFlat(id), c = {}; const t = P.TYPES[id];
      const g = [], gn = []; for (const p of o.glass) for (const k of [0, 1, 2, 0, 2, 3]) { g.push(...p.q[k]); gn.push(...p.n); } c.g = GL.vao([[0, new Float32Array(g), 3, gl.FLOAT], [1, new Float32Array(gn), 3, gl.FLOAT]]); c.gn = g.length / 3;
      // потолок — отдельным куском в конце
      const n = o.n, pos = new Float32Array(n * 3 + 12), nrm = new Int8Array(n * 4 + 16), uv = new Float32Array(n * 2 + 8), col = new Uint8Array(n * 4 + 16), idx = new Uint32Array(o.idx.length + 6); pos.set(o.pos); nrm.set(o.nrm); uv.set(o.uv); col.set(o.col); idx.set(o.idx); const D = P.FLAT_D, y = P.CUT; [[0, y, 0], [0, y, -D], [t.w, y, -D], [t.w, y, 0]].forEach((p, i) => { pos.set(p, (n + i) * 3); nrm.set([0, -127, 0, 0], (n + i) * 4); col.set([235, 232, 226, 16 * 8], (n + i) * 4); }); idx.set([n, n + 1, n + 2, n, n + 2, n + 3], o.idx.length);
      c.v = GL.vao([[0, pos, 3, gl.FLOAT], [1, nrm, 4, gl.BYTE, true], [2, uv, 2, gl.FLOAT], [3, col, 4, gl.UNSIGNED_BYTE, true]], idx); c.n = o.idx.length; c.S = [o.W, o.H]; c.w = t.w; c.fp = o.fp; c.t = await GL.image('data/flat_' + id + '.webp', { mips: false }); return this.cache[id] = c;
    }
    /* квартира u: место в доме → место снаружи */
    async set(u) { this.unit = u || null; if (!u) { this.c = null; return; } const c = await this.load(u.type); if (this.unit !== u) return; this.c = c; const m = new P.Mesh(40), F = u.F, H = 3.05, w = u.w, D = P.FLAT_D; m.mat = P.M.concrete; const q = (a, b, c2, d, nx, ny, nz, g) => { const i = m.quad(a, b, c2, d, nx, ny, nz); g.forEach((v, k) => { m.col[(i + k) * 4 + 1] = v; m.col[(i + k) * 4 + 2] = 40; }); }; q(F.at(0, 0, -D), F.at(w, 0, -D), F.at(w, H, -D), F.at(0, H, -D), F.nx, 0, F.nz, [40, 40, 30, 30]); const L = !(u.t.corner && u.mirror), R = !(u.t.corner && !u.mirror); if (L) q(F.at(.01, 0, 0), F.at(.01, 0, -D), F.at(.01, H, -D), F.at(.01, H, 0), F.tx, 0, F.tz, [170, 40, 30, 140]); if (R) q(F.at(w - .01, 0, -D), F.at(w - .01, 0, 0), F.at(w - .01, H, 0), F.at(w - .01, H, -D), -F.tx, 0, -F.tz, [40, 170, 140, 30]); q(F.at(0, .01, 0), F.at(w, .01, 0), F.at(w, .01, -D), F.at(0, .01, -D), 0, 1, 0, [180, 180, 40, 40]); q(F.at(0, H, -D), F.at(w, H, -D), F.at(w, H, 0), F.at(0, H, 0), 0, -1, 0, [30, 30, 120, 120]); if (this.hole) { const gl = this.E.gl; this.hole.bufs.forEach(b => gl.deleteBuffer(b)); gl.deleteVertexArray(this.hole.v); } this.hole = this.E.upload(m.done()); }
    matrix() {
      const u = this.unit, F = u.F, k = this.open, m = u.mirror, w = this.c ? this.c.w : u.w; const s = P.smooth(0, .62, k), up = P.smooth(.35, 1, k), out = s * 13.5, y = F.y + .04 + (this.dy || 0) + up * Math.max(0, 17 - F.y); // сперва наружу, потом вверх
      const O = F.at(m ? w : 0, 0, out), sx = m ? -1 : 1; return this.W = new Float32Array([F.tx * sx, 0, F.tz * sx, 0, 0, 1, 0, 0, F.nx, 0, F.nz, 0, O[0], y, O[2], 1]);
    }
    local(x, y, z) { const q = M4.pt(this.W || this.matrix(), x, y, z); return [q[0], q[1], q[2]]; }
    get active() { return !!(this.c && this.unit); }
    draw(E, v) { if (!this.active || v.pass === 'env') return; const gl = E.gl, c = this.c; if (this.hole && this.open > .001) { const u = E.program('solid'); E.common(u); gl.bindVertexArray(this.hole.v); gl.drawElements(gl.TRIANGLES, this.hole.n, gl.UNSIGNED_INT, 0); } const u = E.program('doll'); E.common(u); this.matrix(); gl.uniformMatrix4fv(u.uW, false, this.W); gl.uniform4f(u.uK, this.cut, Math.max(this.lamp, E.L.lamp) * (1 + .5 * E.L.night), 0, 1); gl.uniform2f(u.uS, c.S[0], c.S[1]); gl.uniform3f(u.uExt, ...EXT[P.HOUSES[this.unit.house].style]); gl.uniform1f(u.uIn, this.inside); E.bind(u.uLm, c.t.t, gl.TEXTURE_2D, 5); gl.bindVertexArray(c.v.v); if (this.unit.mirror) gl.frontFace(gl.CW); gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, c.n + (this.inside > .02 ? 6 : 0), gl.UNSIGNED_INT, 0); gl.enable(gl.CULL_FACE); gl.frontFace(gl.CCW); }
    blend(E, v) { if (!this.active || v.pass !== 'main') return; const gl = E.gl, c = this.c, u = E.program('dollG'); E.common(u); gl.uniformMatrix4fv(u.uW, false, this.W); gl.uniform4f(u.uK, this.cut, 0, 0, 1); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(c.g.v); gl.drawArrays(gl.TRIANGLES, 0, c.gn); gl.enable(gl.CULL_FACE); }
    depth(E, m, near) { if (!this.active || !near) return; const gl = E.gl, c = this.c, u = E.program('dollD'); this.matrix(); gl.uniformMatrix4fv(u.uM, false, m); gl.uniformMatrix4fv(u.uW, false, this.W); gl.disable(gl.CULL_FACE); gl.bindVertexArray(c.v.v); gl.drawElements(gl.TRIANGLES, c.n + 6, gl.UNSIGNED_INT, 0); gl.enable(gl.CULL_FACE); }
  };
})();
