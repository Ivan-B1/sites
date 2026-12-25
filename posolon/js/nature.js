/* Посолонь. Живая часть: деревья из листьев, лес-двойники, вода с отражением. */
(function () {
  'use strict';
  const P = self.P, GL = P.GL, SH = P.SH, M4 = P.M4, { clamp } = P;

  /* ── Дерево высотой 1: ветки-трубки и карточки с листвой, всегда повёрнутые к зрителю ── */
  P.makeTree = function (sp, seed) {
    const r = P.rng(seed * 97 + sp * 13 + 5), C = [], Q = [], N = [], T = [], V = []; let n = 0; const I = [];
    const cell = (k, x, y) => [((k % 4) + .004 + x * .992) / 4, (Math.floor(k / 4) + .004 + y * .992) / 3];
    const push = (c, q, nn, t, v) => { C.push(c[0], c[1], c[2]); Q.push(q[0], q[1], q[2], q[3]); N.push(Math.round(nn[0] * 127), Math.round(nn[1] * 127), Math.round(nn[2] * 127), 0); T.push(t[0], t[1]); V.push(v[0], v[1], v[2], v[3]); return n++; };
    const card = (c, nn, s, k, ao, roll, flex) => { P.norm(nn); const co = Math.cos(roll), si = Math.sin(roll), hue = r(), i = n; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) push(c, [(x * co - y * si) * s / 2, (x * si + y * co) * s / 2, flex === undefined ? 1 : flex, 1], nn, cell(k, x * .5 + .5, .5 - y * .5), [ao, hue, 0, 0]); I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const bark = (a, b, ra, rb, k, m) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); P.norm(d); let u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], v = P.cross(d, u); P.norm(v); u = P.cross(v, d); m = m || 6; const i0 = n; for (let i = 0; i <= m; i++) { const q = i / m * 6.28318, c = Math.cos(q), s = Math.sin(q), nn = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s]; for (const [p, rr, y] of [[a, ra, 0], [b, rb, 1]]) push([p[0] + nn[0] * rr, p[1] + nn[1] * rr, p[2] + nn[2] * rr], [0, 0, p[1], 0], nn, cell(11, (k + .03 + .94 * i / m) / 3, .02 + .96 * (y ? clamp(l * 2.2, .1, 1) : 0)), [.75, .5, 0, 0]); } for (let i = 0; i < m; i++) { const q = i0 + i * 2; I.push(q, q + 2, q + 3, q, q + 3, q + 1); } };
    const sph = () => { const y = r() * 2 - 1, a = r() * 6.28318, k = Math.sqrt(1 - y * y); return [k * Math.cos(a), y, k * Math.sin(a)]; }; const S = P.SPEC[sp] || P.SPEC[5];
    // крона из долей: точки на поверхности каждой доли
    const lobes = (L, per, size, cells, cen, roll, sq) => { for (const o of L) for (let i = 0; i < per * o[6]; i++) { const d = sph(); if (d[1] < -.55 && r() < .75) d[1] *= -1; const k = .45 + .75 * Math.sqrt(r()), c = [o[0] + d[0] * o[3] * k, o[1] + d[1] * o[4] * k, o[2] + d[2] * o[3] * k], out = [c[0] - cen[0], (c[1] - cen[1]) * .85, c[2] - cen[2]]; P.norm(out); const dn = Math.hypot((c[0] - cen[0]) / S.r, (c[1] - cen[1]) / S.ry, (c[2] - cen[2]) / S.r); const ao = clamp(.15 + .74 * P.smooth(.38, 1.04, dn) + .18 * out[1], .10, 1); card(c, [d[0] * .55 + out[0] * .75 + (r() - .5) * .6, d[1] * .55 + out[1] * .75 + .14 + (r() - .5) * .6, d[2] * .55 + out[2] * .75 + (r() - .5) * .6], size * (.8 + r() * .45), cells[Math.floor(r() * cells.length)], ao, roll === undefined ? r() * 6.283 : (r() - .5) * roll); } };
    if (sp === 0 || sp === 3) {
      const cen = [0, S.c, 0], L = [], sx = .88 + r() * .24, sz = .88 + r() * .24; for (let i = 0; i < 17; i++) { const a = i * 2.39996 + r() * .5, y = (i + .5) / 17, q = Math.pow(Math.sin((.14 + y * .80) * Math.PI), .75); L.push([Math.cos(a) * (.185 + .085 * r()) * q * sx, .335 + y * .53 + (r() - .5) * .05, Math.sin(a) * (.185 + .085 * r()) * q * sz, .118 * (.8 + r() * .5), .098 * (.8 + r() * .5), 0, 1]); } L.push([0, .56, 0, .17, .2, 0, 1.2]); lobes(L, 17, .160, sp ? [2] : [0, 1, 0], cen); bark([0, -.02, 0], [.006, .30, .004], .030, .021, 0, 7); for (let i = 0; i < 10; i++) { const o = L[i]; bark([.005, .22 + i * .02, .003], [o[0] * .9, o[1], o[2] * .9], .013, .004, 0, 4); }
    } else if (sp === 1) {
      const cen = [0, S.c, 0], L = []; for (let i = 0; i < 15; i++) { const y = (i + .5) / 15, a = i * 2.39996 + r() * .6, q = Math.pow(Math.sin((.16 + y * .80) * Math.PI), .8) * (1.12 - y * .35); L.push([Math.cos(a) * (.105 + .05 * r()) * q, .32 + y * .62, Math.sin(a) * (.105 + .05 * r()) * q, .082 * (.8 + r() * .5), .085 * (.8 + r() * .5), 0, 1]); } L.push([0, .60, 0, .09, .24, 0, 1.2]); lobes(L, 11, .135, [3, 1, 3], cen, .4); for (let i = 0; i < 34; i++) { const a = i * 2.4 + r(), y = .30 + .42 * r(), q = .19 * Math.pow(Math.sin(clamp((y - .16) / .84, .05, .95) * Math.PI), .7) * (.75 + .4 * r()); card([Math.cos(a) * q, y, Math.sin(a) * q], [Math.cos(a), .15, Math.sin(a)], .165 * (.85 + r() * .4), 3, clamp(.5 + .5 * (q / .2), .3, 1), (r() - .5) * .25); } bark([0, -.02, 0], [.010, .45, .004], .0165, .011, 1, 7); bark([.010, .45, .004], [.004, .90, -.006], .011, .003, 1, 5); for (let i = 0; i < 9; i++) { const o = L[i + 1]; bark([.008, .27 + i * .062, .003], [o[0], o[1] + .03, o[2]], .006, .002, 1, 4); }
    } else if (sp === 2) {
      const cen = [0, S.c - .06, 0], L = [[0, .90, 0, .115, .055, 0, .9], [.09, .80, .03, .115, .05, 0, .9], [-.10, .82, -.03, .115, .05, 0, .9], [.02, .74, -.11, .11, .045, 0, .8], [-.05, .70, .11, .11, .045, 0, .8], [.11, .65, -.05, .09, .04, 0, .55], [-.12, .60, .02, .085, .035, 0, .45]]; lobes(L, 24, .135, [4, 5], cen, 1.6); bark([0, -.02, 0], [.012, .45, .0], .019, .015, 2, 7); bark([.012, .45, 0], [.0, .88, .0], .015, .006, 2, 6); for (let i = 1; i < 7; i++) { const o = L[i]; bark([.006, o[1] - .06, 0], [o[0] * .9, o[1] - .005, o[2] * .9], .0075, .003, 2, 4); }
    } else if (sp === 4) {
      bark([0, -.02, 0], [0, .95, 0], .017, .003, 0, 6); for (let i = 0; i < 15; i++) { const y = .10 + .84 * i / 14, R = .205 * Math.pow(1 - y, .82) + .012, m = Math.max(3, Math.round(9 - i * .42)); for (let k = 0; k < m; k++) { const a = k / m * 6.283 + i * 1.3 + r() * .4, d = [Math.cos(a), .28, Math.sin(a)]; card([d[0] * R * .62, y - .012, d[2] * R * .62], d.slice(), (.10 + R * .72) * (.9 + r() * .25), 6, clamp(.45 + .5 * y + .05, .3, 1), (r() - .5) * .35); } } card([0, .965, 0], [0, 1, 0], .085, 6, 1, 0);
    } else if (sp === 5 || sp === 6) {
      for (let i = 0; i < 17; i++) { const d = sph(); d[1] = Math.abs(d[1]) * .95 + .02; const k = .60 + .34 * r(), c = [d[0] * .44 * k, .14 + d[1] * .56 * k, d[2] * .44 * k]; card(c, [d[0], d[1] + .3, d[2]], .54 * (.82 + r() * .35), sp === 6 && i % 2 ? (seed % 2 ? 8 : 9) : 7, clamp(.42 + .58 * d[1], .3, 1), sp === 6 && i % 2 ? (r() - .5) : r() * 6.283); }
    } else if (sp === 7) { for (let i = 0; i < 3; i++) card([(r() - .5) * .2, .46, (r() - .5) * .2], [(r() - .5), 1, (r() - .5)], 1.0 * (.9 + r() * .3), 10, .8, (r() - .5) * .12); }
    else if (sp === 10) { for (let i = 0; i < 9; i++) { const d = sph(), y = .30 + .62 * (i / 8); card([d[0] * .16, y, d[2] * .16], [d[0], .5, d[2]], .52 * (1.1 - y * .35) * (.9 + r() * .25), i % 3 ? 7 : 1, clamp(.45 + .55 * y, .3, 1)); } }
    else { for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); card([Math.cos(a) * .3, .26 + r() * .08, Math.sin(a) * .3], [Math.cos(a) * .4, 1, Math.sin(a) * .4], .78, sp === 8 ? 8 : 9, .8, (r() - .5) * 1.4); } }
    const uv = new Uint16Array(T.length); T.forEach((x, i) => { uv[i] = Math.round(clamp(x, 0, 1) * 65535); }); const vv = new Uint8Array(V.length); V.forEach((x, i) => { vv[i] = Math.round(clamp(x, 0, 1) * 255); });
    return { n, C: new Float32Array(C), Q: new Float32Array(Q), N: new Int8Array(N), T: uv, V: vv, I: new Uint32Array(I) };
  };

  /* ── шейдеры листвы ── */
  const LV = `
layout(location=0) in vec3 aC; layout(location=1) in vec4 aQ; layout(location=2) in vec4 aN; layout(location=3) in vec2 aT; layout(location=4) in vec4 aV;
layout(location=5) in vec4 iP; layout(location=6) in vec4 iQ; // место и поворот; высота, оттенок, порода
uniform vec4 uFace; uniform mat4 uM; out vec3 vP; out vec3 vN; out vec2 vT; flat out vec4 vV; out float vK; out float vG;
void main(){ vG=0.; float c=cos(iP.w),s=sin(iP.w); vec3 q=vec3(aC.x*c+aC.z*s,aC.y,-aC.x*s+aC.z*c)*iQ.x; vec3 w=iP.xyz+q; float t=eye.w; float ph=iP.x*.13+iP.z*.17; float am=m3.x*iQ.x*(.010+.006*sin(t*.31+ph))*aC.y*aC.y; w.x+=am*(sin(t*1.1+ph)+.5*sin(t*2.3+ph*2.)); w.z+=am*.6*cos(t*.9+ph);
 if(aQ.w>.5){ vec3 d=uFace.w>.5?uFace.xyz:normalize(eye.xyz-w); vec3 up=abs(d.y)>.985?vec3(0,0,-1):vec3(0,1,0); vec3 R=normalize(cross(up,d)),U=cross(d,R); float fl=.05*m3.x*sin(t*2.6+w.x*1.7+w.y*2.1+aV.y*6.); vec2 k=vec2(aQ.x-aQ.y*fl,aQ.y+aQ.x*fl)*iQ.x; vec3 of=R*k.x+U*k.y; w+=of+d*iQ.x*.02; vec3 nn=vec3(aN.x*c+aN.z*s,aN.y,-aN.x*s+aN.z*c); vG=dot(of,nn)/max(length(of),1e-4); }
 vP=w; vN=vec3(aN.x*c+aN.z*s,aN.y,-aN.x*s+aN.z*c); vT=aT; vV=vec4(aV.x,aV.y,iQ.y,iQ.z); vK=aQ.w;
#ifdef DEPTH
 gl_Position=uM*vec4(w,1.);
#else
 gl_Position=VP*vec4(w,1.); if(m1.w>.5&&iQ.w==m1.w) gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;
  const TINT = `float gCon=0.; vec3 tintOf(vec3 a,float t,float sp){ float g=t*2.-1.; vec3 k=vec3(1.+.16*g,1.+.05*g,1.+.10*g); float l=dot(a,vec3(.3,.6,.1)); a=mix(vec3(l),a,sp>2.5&&sp<3.5?.84:.70)*vec3(.92,.88,.96); if(sp>.5&&sp<1.5) k=mix(k,vec3(2.3,1.28,.62),smoothstep(.90,.985,t)); if(sp<.5) k=mix(k,vec3(1.5,1.10,.7),smoothstep(.90,.99,t)*.8); if(sp>2.5&&sp<3.5) k=mix(vec3(.80,.85,.8),vec3(.98,1.35,1.2),t); return a*k*(.86+.28*fract(t*7.3)); }
vec3 leafLight(vec3 alb,vec3 n,vec3 V,float ao,float lit,float thin){ float nl=dot(n,sun.xyz); float d=clamp(nl*.62+.38,0.,1.); float tr=pow(max(dot(-V,sun.xyz),0.),3.)*.9+.16*max(-nl,0.); if(m1.x>.001){ float sn=gCon>.5?m1.x*smoothstep(.02,.80,n.y)*.95:m1.x*(.78+.22*smoothstep(-.2,.6,n.y)); float lu=dot(alb,vec3(.3,.6,.1)); alb=mix(alb,gCon>.5?vec3(.74,.79,.87)*mix(.70,1.08,smoothstep(.01,.07,lu)):mix(vec3(.17,.145,.135),vec3(.78,.83,.91),smoothstep(.018,.085,lu))*(.62+.42*ao),sn*.95); thin*=1.-m1.x; } vec3 amb=mix(ambS.rgb,ambU.rgb,clamp(n.y*.5+.5,0.,1.)); vec3 c=alb*(sunC.rgb*lit*(d*d*1.05*mix(.6,1.,ao))+amb*ao*1.02+ambD.rgb*.25); c+=alb*vec3(1.25,1.15,.45)*sunC.rgb*lit*tr*thin*.55*mix(.4,1.,ao); return c; }
`;
  const LF = SH.C + SH.SHADOW + TINT + `
in vec3 vP; in vec3 vN; in vec2 vT; flat in vec4 vV; in float vK; in float vG; uniform sampler2D uLeaf; uniform sampler2D uAO; uniform vec4 uAOr;
#ifdef CAPTURE
layout(location=0) out vec4 o; layout(location=1) out vec4 o1;
#else
out vec4 o;
#endif
void main(){ vec4 t=texture(uLeaf,vT); { vec3 lo=texture(uLeaf,vT,3.6).rgb; t.rgb=max(lo+(t.rgb-lo)*1.75,lo*.25); } float a=t.a; vec2 dx=dFdx(vT)*vec2(2048.,1536.),dy=dFdy(vT)*vec2(2048.,1536.); float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))); a*=1.+lod*.22;
#ifdef CAPTURE
 if(a<.45) discard; vec3 n=normalize(vN); float sh=vK>.5?1.:.8; o=vec4(t.rgb*(.90+.16*vV.y),1.); o1=vec4(n*.5+.5,clamp(vV.x*sh+vG*.26*step(.5,vK),.05,1.));
#else
 gCon=(vV.w>1.5&&vV.w<2.5)||vV.w>3.5?1.:0.; if(m1.x>.01&&gCon<.5&&vK>.5&&fract(vV.y*7.7+vV.x*3.1)<m1.x*.60) discard; a=clamp((a-.5-(1.-gCon)*m1.x*.22*vK)/max(fwidth(a),.08)+.5,0.,1.); if(a<(m4.z>.5?.08:.5)) discard; vec3 n=normalize(vN),V=normalize(eye.xyz-vP); vec3 alb=t.rgb*t.rgb*(.84+.30*vV.y); if(vK>.5) alb=tintOf(alb,vV.z,vV.w); float ao=clamp(vV.x+vG*.30*step(.5,vK),.06,1.); float g=1.; { vec2 q=(vP.xz-uAOr.xy)*uAOr.z; if(all(greaterThan(q,vec2(.01)))&&all(lessThan(q,vec2(.99)))) g=mix(texture(uAO,vec2(q.x,q.y*.5)).r,1.,.45); }
 float lit=shade(vP+sun.xyz*.55,n); vec3 c=leafLight(alb,n,V,ao*g,lit,vK); float nl=0.; { vec2 q=(vP.xz-uAOr.xy)*uAOr.z; if(all(greaterThan(q,vec2(.01)))&&all(lessThan(q,vec2(.99)))) nl=texture(uAO,vec2(q.x,q.y*.5+.5)).r; } c+=alb*vec3(1.,.66,.36)*nl*nl*m2.w*3.2*ao*exp(-max(vP.y,0.)*.16); c=fogged(c,vP); o=vec4(tone(c),a);
#endif
}`;
  const LD = `in vec2 vT; uniform sampler2D uLeaf; void main(){ if(texture(uLeaf,vT).a<.42) discard; }`;

  /* ── двойники: снимки дерева с 8×8 сторон, смешиваются три ближайших ── */
  const OCT = `
vec3 octDir(vec2 e){ e=vec2(e.x+e.y,e.x-e.y)*.5; vec3 v=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y); return normalize(v); }
vec2 octUv(vec3 d){ d/=abs(d.x)+abs(d.y)+abs(d.z); return vec2(d.x+d.z,d.x-d.z); }
void frame(vec3 d,out vec3 R,out vec3 U){ vec3 up=abs(d.y)>.985?vec3(0,0,-1):vec3(0,1,0); R=normalize(cross(up,d)); U=cross(d,R); }`;
  const IV = SH.G + OCT + `
layout(location=5) in vec4 iP; layout(location=6) in vec4 iQ; uniform vec4 uFace; uniform mat4 uM; uniform float uN;
out vec2 vA; out vec2 vB; out vec2 vC; flat out vec3 vW; flat out vec3 vL; out vec3 vP; flat out vec4 vD; flat out vec2 vRt; out vec2 vq;
vec2 uvOf(vec2 cell,vec3 e,vec3 p,out float x){ vec3 d=octDir(cell/(uN-1.)*2.-1.); vec3 R,U; frame(d,R,U); float t=-dot(e,d)/min(dot(p-e,d),-1e-3); vec3 h=e+(p-e)*t; if(uFace.w>.5) h=p-uFace.xyz*(dot(p,d)/max(dot(uFace.xyz,d),1e-3)); return (cell+clamp(vec2(dot(h,R),dot(h,U))/1.16+.5,.004,.996))/uN; }
void main(){ vec2 k=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.:-1.,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.:-1.); float s=iQ.x,c=cos(iP.w),sn=sin(iP.w); vec3 cen=iP.xyz+vec3(0,s*.5,0); float ph=iP.x*.13+iP.z*.17; cen.x+=m3.x*s*.003*sin(eye.w*1.1+ph);
 vec3 dir=uFace.w>.5?uFace.xyz:normalize(eye.xyz-cen); vec3 R,U; vec3 up=abs(dir.y)>.985?vec3(0,0,-1):vec3(0,1,0); R=normalize(cross(up,dir)); U=cross(dir,R); vec3 w=cen+(R*k.x+U*k.y)*s*.58; vP=w; vq=k;
 // в систему дерева
 vec3 e=(eye.xyz-cen)/s; e=vec3(e.x*c-e.z*sn,e.y,e.x*sn+e.z*c); vec3 p=(w-cen)/s; p=vec3(p.x*c-p.z*sn,p.y,p.x*sn+p.z*c); vec3 d=dir; d=vec3(d.x*c-d.z*sn,d.y,d.x*sn+d.z*c);
#ifdef DEPTH
 vec3 dq=normalize(vec3(uFace.x*c-uFace.z*sn,uFace.y,uFace.x*sn+uFace.z*c)); d=dq;
#endif
 d.y=max(d.y,.02); vec2 g=(octUv(normalize(d))*.5+.5)*(uN-1.); vec2 b=min(floor(g),uN-2.),f=g-b; vec2 m=f.x>f.y?vec2(1,0):vec2(0,1); float hi=max(f.x,f.y),lo=min(f.x,f.y); vW=vec3(1.-hi,hi-lo,lo); float x;
#ifdef DEPTH
 { vec3 dd; for(int i=0;i<3;i++){ vec2 cell=i==0?b:i==1?b+m:b+1.; dd=octDir(cell/(uN-1.)*2.-1.); vec3 R1,U1; frame(dd,R1,U1); vec3 h=p-d*(dot(p,dd)/max(dot(d,dd),1e-3)); vec2 uv=(cell+clamp(vec2(dot(h,R1),dot(h,U1))/1.16+.5,.004,.996))/uN; if(i==0) vA=uv; else if(i==1) vB=uv; else vC=uv; } }
#else
 vA=uvOf(b,e,p,x); vB=uvOf(b+m,e,p,x); vC=uvOf(b+1.,e,p,x);
#endif
 vL=vec3(iQ.z,iQ.y,s); vD=vec4(dir,s); vRt=vec2(c,sn);
#ifdef DEPTH
 gl_Position=uM*vec4(w,1.);
#else
 gl_Position=VP*vec4(w,1.);
#endif
}`;
  const IF = SH.C + SH.SHADOW + TINT + `
in vec2 vA; in vec2 vB; in vec2 vC; flat in vec3 vW; flat in vec3 vL; in vec3 vP; flat in vec4 vD; flat in vec2 vRt; in vec2 vq; out vec4 o; uniform sampler2DArray uIA,uIN;
void main(){ float L=vL.x; vec4 a=texture(uIA,vec3(vA,L)),b=texture(uIA,vec3(vB,L)),c=texture(uIA,vec3(vC,L)); vec3 w=vW*vec3(a.a,b.a,c.a); float al=w.x+w.y+w.z; if(al<.25) discard; vec3 t=(a.rgb*w.x+b.rgb*w.y+c.rgb*w.z)/al; vec4 n4=(texture(uIN,vec3(vA,L))*w.x+texture(uIN,vec3(vB,L))*w.y+texture(uIN,vec3(vC,L))*w.z)/al; vec3 n=n4.xyz*2.-1.; n=normalize(vec3(n.x*vRt.x+n.z*vRt.y,n.y,-n.x*vRt.y+n.z*vRt.x)+1e-4);
 float A=clamp((al-.5)/max(fwidth(al),.10)+.5,0.,1.); if(A<(m4.z>.5?.06:.5)) discard; float d1=vnoise(vq*17.+vL.y*61.),d2=vnoise(vq*37.+vL.y*23.); gCon=(L>1.5&&L<2.5)||L>3.5?1.:0.; al+=((d1-.5)*.34+(d2-.5)*.22)-(1.-gCon)*m1.x*(.10+.62*smoothstep(.35,.75,vnoise(vq*29.+vL.y*41.))); A=clamp((al-.5)/max(fwidth(al),.10)+.5,0.,1.); if(A<(m4.z>.5?.06:.5)) discard; n=normalize(n+vec3(d1-.5,d2-.5,d1-d2)*.85); t*=.80+.42*d1*d2+.12*d2; vec3 V=normalize(eye.xyz-vP); vec3 p=vP+vD.xyz*vD.w*.24*sqrt(max(0.,1.-dot(vq,vq))); float r=length(p.xz); float lit=r<158.?shade(p+sun.xyz*.7,n):1.; vec3 alb=tintOf(t*t,vL.y,L); float ao=n4.a; if(r>120.) ao*=mix(.62,1.,smoothstep(0.,vL.z*.7,p.y-(vP.y-vq.y*vD.w*.5))); vec3 col=leafLight(alb,n,V,ao,lit,.85); col=fogged(col,vP); o=vec4(tone(col),A); }`;
  const ID = `in vec2 vA; in vec2 vB; in vec2 vC; flat in vec3 vW; flat in vec3 vL; uniform sampler2DArray uIA; void main(){ float a=texture(uIA,vec3(vA,vL.x)).a*vW.x+texture(uIA,vec3(vB,vL.x)).a*vW.y+texture(uIA,vec3(vC,vL.x)).a*vW.z; if(a<.4) discard; }`;
  const CPF = `in vec2 vUv; layout(location=0) out vec4 o; layout(location=1) out vec4 o1; uniform sampler2D uT,uU; void main(){ vec4 s=vec4(0.),n=vec4(0.); vec2 px=.5/vec2(textureSize(uT,0)); for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2){ vec2 u=vUv+vec2(x,y)*px; vec4 c=texture(uT,u); s+=vec4(c.rgb*c.a,c.a); n+=texture(uU,u)*c.a; } o=vec4(s.a>0.?s.rgb/s.a:vec3(.32,.42,.17),s.a*.25); o1=s.a>0.?n/s.a:vec4(.5,.8,.5,.6); }`;

  P.NATURE = class {
    constructor(E, q) { this.E = E; this.q = Object.assign({ frames: 8, px: 128, near: 95 }, q || {}); const g = SH.G; const pr = (n, v, f, d) => (E.pr[n] = GL.program(v, f, n, d)); pr('leaf', g + LV, LF); pr('leafC', g + LV, LF, ['CAPTURE']); pr('leafD', g + LV, LD, ['DEPTH']); pr('imp', IV, IF); pr('impD', IV, ID, ['DEPTH']); pr('impC', SH.fsV, CPF); pr('water', WV, WF); }
    async load(url) { this.leafT = await GL.image(url, { mips: true, aniso: 4 }); }

    /* снимки всех пород в два слоистых атласа */
    capture() {
      const E = this.E, gl = E.gl, { frames: F, px } = this.q, S = F * px, big = S * 2, K = 5; this.IA = GL.tex(S, S, { target: gl.TEXTURE_2D_ARRAY, layers: K, mips: true }); this.IN = GL.tex(S, S, { target: gl.TEXTURE_2D_ARRAY, layers: K, mips: true });
      const a = GL.tex(big, big), b = GL.tex(big, big), f = GL.fbo(a, {}, b), f2 = gl.createFramebuffer(), one = gl.createBuffer(); this.mesh = this.mesh || []; const I = new Float32Array([0, 0, 0, 0, 1, .5, 0, 0]);
      for (let sp = 0; sp < K; sp++) {
        const T = P.makeTree(sp, 1), v = this.vao(T, I, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, big, big); gl.clearBufferfv(gl.COLOR, 0, [.32, .42, .17, 0]); gl.clearBufferfv(gl.COLOR, 1, [.5, .8, .5, .6]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
        for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) { const ex = i / (F - 1) * 2 - 1, ey = j / (F - 1) * 2 - 1, X = (ex + ey) / 2, Z = (ex - ey) / 2, d = P.norm([X, 1 - Math.abs(X) - Math.abs(Z), Z]), c = [0, .5, 0], up = Math.abs(d[1]) > .985 ? [0, 0, -1] : [0, 1, 0], VPm = M4.mul(M4.ortho(-.58, .58, -.58, .58, 0, 6), M4.look([d[0] * 3, .5 + d[1] * 3, d[2] * 3], c, up)); gl.viewport(i * px * 2, j * px * 2, px * 2, px * 2); const w = E.wind, ck = E.clock; E.wind = 0; E.globals(2, VPm, [d[0] * 3, .5 + d[1] * 3, d[2] * 3]); E.wind = w; const u = E.program('leafC'); E.bind(u.uLeaf, this.leafT.t, gl.TEXTURE_2D, 5); gl.uniform4f(u.uFace, d[0], d[1], d[2], 1); gl.bindVertexArray(v.v); gl.drawElements(gl.TRIANGLES, T.I.length, gl.UNSIGNED_INT, 0); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.IA.t, 0, sp); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, this.IN.t, 0, sp); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.viewport(0, 0, S, S); gl.disable(gl.DEPTH_TEST); const u = E.program('impC'); E.bind(u.uT, a.t, gl.TEXTURE_2D, 0); E.bind(u.uU, b.t, gl.TEXTURE_2D, 1); gl.bindVertexArray(E.emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); for (const x of v.bufs) gl.deleteBuffer(x); gl.deleteVertexArray(v.v);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(f.rb); gl.deleteFramebuffer(f2); gl.deleteTexture(a.t); gl.deleteTexture(b.t); for (const t of [this.IA, this.IN]) { gl.bindTexture(t.T, t.t); gl.generateMipmap(t.T); gl.texParameterf(t.T, gl.TEXTURE_MAX_LOD, 3.6); if (GL.aniso) gl.texParameterf(t.T, GL.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 2); }
    }
    vao(T, inst, div) { const gl = this.E.gl, v = GL.vao([[0, T.C, 3, gl.FLOAT], [1, T.Q, 4, gl.FLOAT], [2, T.N, 4, gl.BYTE, true], [3, T.T, 2, gl.UNSIGNED_SHORT, true], [4, T.V, 4, gl.UNSIGNED_BYTE, true]], T.I); gl.bindVertexArray(v.v); const b = v.ib = gl.createBuffer(); v.bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, inst, div ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); for (const [l, o] of [[5, 0], [6, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); return v; }
    impVao(data) { const gl = this.E.gl, v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); for (const [l, o] of [[5, 0], [6, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null); return { v, b }; }

    /* yard — деревья двора (рядом сеткой, вдали двойником), forest — лес, small — кусты и цветы */
    setTrees(yard, forest) {
      const pack = L => { const d = new Float32Array(L.length * 8); L.forEach((t, i) => d.set([t.x, t.y, t.z, t.a, t.s, t.t, t.sp, t.u || 0], i * 8)); return d; };
      this.yard = yard.filter(t => t.sp < 5); this.small = yard.filter(t => t.sp >= 5);
      this.meshes = []; for (let sp = 0; sp < 5; sp++) for (let k = 0; k < 2; k++) { const T = P.makeTree(sp, k + 1), v = this.vao(T, new Float32Array(8 * 96), 0); this.meshes.push({ sp, k, T, v, n: 0, buf: new Float32Array(8 * 96) }); }
      this.bush = []; for (const sp of [5, 6, 7, 8, 9, 10]) for (let k = 0; k < 2; k++) { const L = this.small.filter((t, i) => t.sp === sp && (i & 1) === k); if (!L.length) continue; const T = P.makeTree(sp, k + 1); this.bush.push({ T, v: this.vao(T, pack(L), 1), n: L.length, L, sp }); }
      this.yBuf = new Float32Array(this.yard.length * 8); this.yImp = this.impVao(this.yBuf); this.yN = 0;
      // лес разложен по клеткам, чтобы не рисовать то, что за спиной
      const cells = new Map(); for (const t of forest) { const r = Math.hypot(t.x, t.z), a = Math.atan2(t.x, -t.z) + Math.PI, k = (r < 210 ? 0 : r < 420 ? 1 : r < 760 ? 2 : 3) * 24 + Math.min(23, Math.floor(a / 6.28319 * 24)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }
      const L = []; this.cells = []; for (const [k, c] of [...cells].sort((a, b) => a[0] - b[0])) { let x = 0, y = 0, z = 0; for (const t of c) { x += t.x; y += t.y; z += t.z; } x /= c.length; y /= c.length; z /= c.length; let R = 0; for (const t of c) R = Math.max(R, Math.hypot(t.x - x, t.z - z) + t.s); this.cells.push({ o: L.length, n: c.length, x, y: y + 6, z, R, near: k < 24 }); L.push(...c); } this.fImp = this.impVao(pack(L)); this.fN = L.length;
      this.lod = null;
    }
    /* раз в кадр: кто рядом — рисуем листьями, остальных двойниками */
    select(eye) {
      const E = this.E, C = this.clear, dt = Math.min(.1, Math.max(0, E.clock - (this.ck || 0))); this.ck = E.clock; let busy = false; // деревья между глазом и квартирой расступаются
      if (C || this.hid) { this.hid = false; const seg = (t, p) => { const cx = t.x, cy = t.y + t.s * .58, cz = t.z, d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; let k = ((cx - eye[0]) * d[0] + (cy - eye[1]) * d[1] + (cz - eye[2]) * d[2]) / l; if (k < -.1 || k > 1.1) return 1e9; k = Math.max(0, Math.min(1, k)); const x = eye[0] + d[0] * k - cx, z = eye[2] + d[2] * k - cz; let y = Math.abs(eye[1] + d[1] * k - cy); y = Math.max(0, y - t.s * .32); return Math.hypot(x, y, z) - t.s * .30 - C.r * k; }; for (const t of this.yard) { const w = C && (seg(t, C.p) < .4 || C.q && seg(t, C.q) < .4) ? 1 : 0, h = t.h || 0; if (h !== w) { t.h = w > h ? Math.min(1, h + dt * 1.7) : Math.max(0, h - dt * 1.7); busy = true; } if (t.h) this.hid = true; } }
      if (!busy && this.lod && Math.hypot(eye[0] - this.lod[0], eye[1] - this.lod[1], eye[2] - this.lod[2]) < 1.5) return; this.lod = eye.slice(); for (const m of this.meshes) m.n = 0; let n = 0; const R = this.q.near;
      this.yard.forEach((t, i) => { let s = t.s; if (t.h) { const k = 1 - t.h; s *= k * k * (3 - 2 * k); if (s < .02) return; } const d = Math.hypot(t.x - eye[0], t.y + t.s * .5 - eye[1], t.z - eye[2]), m = this.meshes[t.sp * 2 + (i & 1)]; if (d < R && m.n < 96) m.buf.set([t.x, t.y, t.z, t.a, s, t.t, t.sp, 0], m.n++ * 8); else this.yBuf.set([t.x, t.y, t.z, t.a, s, t.t, t.sp, 0], n++ * 8); }); this.yN = n; const gl = E.gl; for (const m of this.meshes) if (m.n) { gl.bindBuffer(gl.ARRAY_BUFFER, m.v.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.buf, 0, m.n * 8); } if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.yImp.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.yBuf, 0, n * 8); }
    }
    static seen(VP, x, y, z, R) { const p = i => { const a = VP[3] + 0, s = i & 1 ? -1 : 1, k = i >> 1; return [VP[3] + s * VP[k], VP[7] + s * VP[4 + k], VP[11] + s * VP[8 + k], VP[15] + s * VP[12 + k]]; }; for (let i = 0; i < 4; i++) { const q = p(i), l = Math.hypot(q[0], q[1], q[2]); if (q[0] * x + q[1] * y + q[2] * z + q[3] < -R * l) return false; } const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15]; return w > -R; }
    range(imp, o, n) { const gl = this.E.gl; gl.bindVertexArray(imp.v); gl.bindBuffer(gl.ARRAY_BUFFER, imp.b); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, o * 32); gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 32, o * 32 + 16); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); }
    impU(u, face) { const E = this.E, gl = E.gl; E.bind(u.uIA, this.IA.t, gl.TEXTURE_2D_ARRAY, 5); if (u.uIN) E.bind(u.uIN, this.IN.t, gl.TEXTURE_2D_ARRAY, 6); gl.uniform1f(u.uN, this.q.frames); gl.uniform4f(u.uFace, ...(face || [0, 0, 0, 0])); }

    draw(E, v) {
      const gl = E.gl, main = v.pass === 'main'; if (main) this.select(v.eye); gl.disable(gl.CULL_FACE); const a2c = main && E.q.msaa; if (a2c) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, false);
      if (v.pass !== 'env') { const u = E.program('leaf'); E.common(u); E.bind(u.uLeaf, this.leafT.t, gl.TEXTURE_2D, 5); gl.uniform4f(u.uFace, 0, 0, 0, 0); if (main) for (const m of this.meshes) if (m.n) { gl.bindVertexArray(m.v.v); gl.drawElementsInstanced(gl.TRIANGLES, m.T.I.length, gl.UNSIGNED_INT, 0, m.n); } if (main) for (const b of this.bush) { if (E.farView && b.sp > 6 && this.q.near < 90) continue; gl.bindVertexArray(b.v.v); gl.drawElementsInstanced(gl.TRIANGLES, b.T.I.length, gl.UNSIGNED_INT, 0, b.n); } }
      const u = E.program('imp'); E.common(u); this.impU(u); if (main) { if (this.yN) this.range(this.yImp, 0, this.yN); } else this.range(this.yImpAll || (this.yImpAll = this.impVao(this.allYard())), 0, this.yard.length);
      let o = -1, n = 0; const flush = () => { if (n) this.range(this.fImp, o, n); n = 0; }; const S = P.NATURE.seen; for (const c of this.cells) { if (v.pass === 'env' && c.o > 5200) break; if (S(v.VP, c.x, c.y, c.z, c.R)) { if (n && o + n === c.o) n += c.n; else { flush(); o = c.o; n = c.n; } } } flush();
      gl.colorMask(true, true, true, true); if (a2c) gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.CULL_FACE);
    }
    allYard() { const d = new Float32Array(this.yard.length * 8); this.yard.forEach((t, i) => d.set([t.x, t.y, t.z, t.a, t.s, t.t, t.sp, 0], i * 8)); return d; }
    depth(E, m, near) {
      const gl = E.gl, s = E.L.dir; gl.disable(gl.CULL_FACE); let u;
      if (near || !this.yImpAll) this.yImpAll = this.yImpAll || this.impVao(this.allYard());
      u = E.program('leafD'); E.bind(u.uLeaf, this.leafT.t, gl.TEXTURE_2D, 5); gl.uniformMatrix4fv(u.uM, false, m); gl.uniform4f(u.uFace, s[0], s[1], s[2], 1); for (const b of this.bush) if (b.sp < 7) { gl.bindVertexArray(b.v.v); gl.drawElementsInstanced(gl.TRIANGLES, b.T.I.length, gl.UNSIGNED_INT, 0, b.n); }
      u = E.program('impD'); this.impU(u, [s[0], s[1], s[2], 1]); gl.uniformMatrix4fv(u.uM, false, m); this.range(this.yImpAll, 0, this.yard.length); let n = 0; for (const c of this.cells) if (c.near) n = Math.max(n, c.o + c.n); if (n) this.range(this.fImp, 0, n); gl.enable(gl.CULL_FACE);
    }
  };

  /* ── вода: зеркальный проход + рябь ── */
  const WV = SH.G + `layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; out vec3 vP; out vec4 vS; flat out float vK; void main(){ vP=aP; vK=aN.x; gl_Position=VP*vec4(aP,1.); vS=gl_Position; }`;
  const WF = SH.C + SH.SHADOW + `
in vec3 vP; in vec4 vS; flat in float vK; out vec4 o; uniform sampler2D uRef,uShore; uniform sampler2DArray uMat; uniform float uHasR; uniform samplerCube uEnv; uniform vec4 uShR;
vec2 wv(vec2 p,float s,vec2 v){ return texture(uMat,vec3(p*s+v*eye.w,18.)).ba*2.-1.; }
void main(){ vec3 d=vP-eye.xyz; float dist=length(d); vec3 V=d/dist; bool lake=vK<.5; vec2 p=vP.xz; float fade=1./(1.+dist*dist*.000006); vec2 w=lake?(wv(p,.021,vec2(.006,.009))*.9+wv(p.yx,.057,vec2(-.011,.008))*.7+wv(p,.17,vec2(.02,.014))*.45*fade+wv(p.yx,.43,vec2(.03,-.02))*.30*fade*fade):(wv(p,.23,vec2(.02,.012))*.35+wv(p.yx,.61,vec2(-.03,.02))*.2)*fade; float cal=lake?.55+.75*fbm2(p*.012+eye.w*.01):1.; w*=cal*(lake?.105:.05)*mix(1.,.35,m1.x); vec3 N=normalize(vec3(w.x,1.,w.y)); float ice=lake?m1.x:0.;
 float cv=max(dot(-V,N),0.02); float F=.02+.98*pow(1.-cv,5.); F=mix(F,F*.72,smoothstep(50.,900.,dist)); vec2 sc=vS.xy/vS.w*.5+.5; vec2 off=w*vec2(1.,1.)*(lake?.55:.35)/(1.+dist*.006); vec3 R=reflect(V,N); R.y=abs(R.y); vec3 rf; if(uHasR>.5){ vec3 q=vec3(0.); float jt=h21(gl_FragCoord.xy)-.5,st=lake?.030/(1.+dist*.010):.006; for(int i=0;i<5;i++){ float k=(float(i)-2.+jt)*.5; q+=texture(uRef,clamp(vec2(sc.x+off.x*(.55+.25*k),1.-sc.y+off.y*.42+k*st),.002,.998)).rgb; } rf=untone(q*.2); } else rf=untone(textureLod(uEnv,R,1.).rgb);
 float sd=1.; if(lake){ vec2 g=(p-uShR.xy)*uShR.z; if(all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.)))) sd=texture(uShore,g).r; } vec3 deep=vec3(.016,.074,.086),shal=vec3(.095,.20,.165); vec3 bed=lake?mix(shal,deep,smoothstep(.0,.55,sd)):vec3(.16,.42,.44)*(.8+.35*(wv(p,.5,vec2(.03,.02)).x)); float lit=shade(vP,vec3(0,1,0)); vec3 body=bed*(ambU.rgb*.75+sunC.rgb*lit*max(sun.y,0.)*.55); if(!lake) body+=vec3(.2,.55,.6)*m2.w*.35;
 vec3 c=mix(body,rf,F); vec3 H=normalize(sun.xyz-V); vec3 N2=normalize(vec3(w.x*1.5,1.,w.y*1.5)); float sp=pow(max(dot(N2,H),0.),lake?620.:900.); c+=sunC.rgb*lit*sp*(lake?9.:5.)*F*3.;
 if(lake){ float e=smoothstep(.10,.0,sd); float fo=e*smoothstep(.45,.75,vnoise(p*1.3+eye.w*.25)+.25*sin(sd*160.-eye.w*1.1)); c=mix(c,vec3(.75)*(ambU.rgb*.6+sunC.rgb*lit*.3),fo*.28); }
 if(ice>.01){ float q=fbm2(p*.05),q2=fbm2(p*.6); float sn=smoothstep(.38,.62,q+.25*(q2-.5)); vec3 ic=mix(vec3(.30,.42,.48),vec3(.78,.83,.90),sn); float cr=smoothstep(.03,.0,abs(fbm2(p*.09+3.)-.5))*(1.-sn); ic=mix(ic,vec3(.7,.78,.85),cr*.6); vec3 ci=ic*(ambU.rgb*.9+sunC.rgb*lit*max(sun.y,0.)*1.0)+rf*F*(1.-sn)*.8; c=mix(c,ci,ice); }
 c=fogged(c,vP); o=vec4(tone(c),clamp(sp*lit*.6*(1.-ice),0.,.8)); }`;

  P.waterLayer = function (E, nat) {
    const gl = E.gl, m = new P.Mesh(2000); const Y = P.WATER; m.mat = 0; const q = (x0, z0, x1, z1, y, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, c = z0 + (z1 - z0) * j / n, d = z0 + (z1 - z0) * (j + 1) / n; m.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], 0, 1, 0); } }; q(-1250, -200, 1250, 1060, Y, 12);
    const ring = (cx, cz, r0, r1, y, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283185, b = (i + 1) / n * 6.283185, p = (r, t) => [cx + Math.cos(t) * r, y, cz + Math.sin(t) * r]; m.quad(p(r0, b), p(r1, b), p(r1, a), p(r0, a), 1, 0, 0); } }; ring(0, 0, 23.86, 27.0, -.06, 96); ring(P.BOWL[0], P.BOWL[2], .01, P.BOWL[3], P.BOWL[1], 32);
    const v = E.upload(m.done()); // карта расстояния до берега
    const S = 256, D = new Uint8Array(S * S), W = 700, x0 = -350, z0 = -200; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) D[j * S + i] = clamp(-P.shoreDist(x0 + (i + .5) / S * W, z0 + (j + .5) / S * W) / 26, 0, 1) * 255; const T = GL.tex(S, S, { format: gl.R8 }); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, S, S, gl.RED, gl.UNSIGNED_BYTE, D);
    // точки на озере: если ни одна не попала в кадр, зеркальный проход не нужен
    const LP = []; for (const r of [68, 78, 92, 112, 145, 200, 290, 430, 640, 940]) for (let a = 0; a < 360; a += 4) { const x = Math.sin(a * Math.PI / 180) * r, zz = -Math.cos(a * Math.PI / 180) * r; if (P.shoreDist(x, zz) < -1.5) LP.push([x, zz]); }
    const lake = VP => LP.some(p => { const x = VP[0] * p[0] + VP[4] * Y + VP[8] * p[1] + VP[12], y = VP[1] * p[0] + VP[5] * Y + VP[9] * p[1] + VP[13], w = VP[3] * p[0] + VP[7] * Y + VP[11] * p[1] + VP[15]; return w > 0 && Math.abs(x) < w * 1.08 && Math.abs(y) < w * 1.08; });
    return {
      pre(E, cam) { // зеркальная камера под водой
        const R = E.rt.refl; this.on = !!R && cam.eye[1] > Y + .2 && !E.noReflect && lake(E.VP); if (!this.on) return; const e = cam.eye, a = cam.at, me = [e[0], 2 * Y - e[1], e[2]], ma = [a[0], 2 * Y - a[1], a[2]]; const Vm = M4.look(me, ma, [0, 1, 0]); const PR = E.PR.slice(); PR[9] *= -1; const sky = M4.mul(PR, Vm); // наклонная ближняя плоскость по воде
        const n = [0, 1, 0], c = M4.pt(Vm, me[0], Y - .02, me[2]), nn = [Vm[4], Vm[5], Vm[6]], pl = [nn[0], nn[1], nn[2], -(nn[0] * c[0] + nn[1] * c[1] + nn[2] * c[2])]; const q = [(Math.sign(pl[0]) + PR[8]) / PR[0], (Math.sign(pl[1]) + PR[9]) / PR[5], -1, (1 + PR[10]) / PR[14]], k = 2 / (pl[0] * q[0] + pl[1] * q[1] + pl[2] * q[2] + pl[3] * q[3]); PR[2] = pl[0] * k; PR[6] = pl[1] * k; PR[10] = pl[2] * k + 1; PR[14] = pl[3] * k;
        const VPm = M4.mul(PR, Vm); gl.bindFramebuffer(gl.FRAMEBUFFER, R.f); gl.viewport(0, 0, R.t.w, R.t.h); E.scene(2, VPm, me, 'reflect', sky); },
      draw(E, w) { if (w.pass !== 'main') return; const u = E.program('water'); E.common(u); E.bind(u.uRef, (this.on ? E.rt.refl.t : E.white).t, gl.TEXTURE_2D, 5); E.bind(u.uShore, T.t, gl.TEXTURE_2D, 6); gl.uniform1f(u.uHasR, this.on ? 1 : 0); gl.uniform4f(u.uShR, x0, z0, 1 / W, 0); gl.bindVertexArray(v.v); gl.drawElements(gl.TRIANGLES, v.n, gl.UNSIGNED_INT, 0); }
    };
  };
})();
