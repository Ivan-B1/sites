/* Посолонь. Снег: хлопья живут в коробке вокруг камеры и считаются прямо в шейдере. */
(function () {
  'use strict';
  const P = self.P, SH = P.SH;
  const V = SH.C + `uniform vec4 uS; out float vA; void main(){ float i=float(gl_VertexID); vec3 r=vec3(h11(i*1.31+.7),h11(i*2.17+3.1),h11(i*3.73+5.9)); float B=uS.y; float sp=.9+1.3*h11(i*5.1); vec3 p=r*B; p.y-=eye.w*sp*1.5; p.x+=eye.w*.55+sin(eye.w*.7+i)*.8; p.z+=cos(eye.w*.55+i*1.7)*.8; p=mod(p-eye.xyz,vec3(B))-B*.5+eye.xyz; gl_Position=VP*vec4(p,1.); float d=length(p-eye.xyz); gl_PointSize=clamp(m2.y*.024*(.5+h11(i*7.7))/max(gl_Position.w,.4),1.,14.); vA=uS.x*smoothstep(B*.5,B*.28,d)*smoothstep(uS.z,uS.z+1.6,d)*step(i/uS.w,uS.x); }`;
  const F = SH.C + `in float vA; out vec4 o; void main(){ vec2 q=gl_PointCoord-.5; float a=smoothstep(.5,.12,length(q))*vA*.85; if(a<.01) discard; vec3 c=vec3(.92,.95,1.)*(ambU.rgb*1.05+sunC.rgb*.18+vec3(1.,.7,.4)*m2.w*.10); o=vec4(tone(c),a); }`;
  P.Snow = class {
    constructor(E, n) { this.E = E; this.n = n || 2600; E.pr.snow = P.GL.program(V, F, 'snow'); }
    blend(E, v) { if (E.snow < .02 || v.pass !== 'main') return; const gl = E.gl, u = E.program('snow'); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false); gl.uniform4f(u.uS, E.snow, 54, this.min || 0, this.n); gl.bindVertexArray(E.emptyVAO); gl.drawArrays(gl.POINTS, 0, this.n); }
  };
})();
