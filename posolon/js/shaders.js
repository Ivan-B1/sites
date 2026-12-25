/* Посолонь. Шейдеры. Все цвета внутри — линейные, свет в условных единицах. */
(function () {
  'use strict';
  const S = self.P.SH = {};

  /* общее: камера, солнце, небо, дымка, тени */
  S.G = `
layout(std140) uniform G{ mat4 VP; mat4 SM0; mat4 SM1; vec4 eye; vec4 sun; vec4 sunC; vec4 zen; vec4 hor; vec4 glow; vec4 ambU; vec4 ambS; vec4 ambD; vec4 m1; vec4 m2; vec4 m3; vec4 m4; };
// eye.w время, с; sun.w ночь; sunC.w экспозиция; zen.w звёзды; hor.w густота дымки; glow.w спад дымки по высоте
// m1: снег, вторая тень, выбранная квартира, спрятанная квартира; m2: ширина, высота, доля горящих окон, фонари; m3: ветер, фильтр, подсветка, облака; m4: размеры теней, отражение, —
`;
  S.C = S.G + `
const float PI=3.14159265;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fbm2(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 skyBase(vec3 v){ float y=max(v.y,0.); vec3 c=mix(hor.rgb,zen.rgb,1.-exp(-y*mix(4.6,3.0,sun.w))); float m=max(dot(v,sun.xyz),0.); float lo=exp(-y*4.5);
 c+=glow.rgb*(.42*pow(m,5.)*lo+.55*pow(m,28.)*(.35+.65*lo)+.5*pow(m,220.)); return c; }
vec3 fogColor(vec3 v){ v.y=max(v.y,0.)*.35+.015; return skyBase(normalize(v)); }
vec3 fogged(vec3 c,vec3 p){ vec3 d=p-eye.xyz; float l=length(d); vec3 v=d/l; float k=glow.w; float a=max(eye.y,0.)*k,b=(p.y-eye.y)*k; float h=exp(-a)*(abs(b)>1e-3?(1.-exp(-b))/b:1.); float f=1.-exp(-pow(l*hor.w*h,1.35)); return mix(c,fogColor(v),clamp(f,0.,1.)); }
vec3 untone(vec3 s){ vec3 y=min(pow(s,vec3(2.2)),vec3(.965)); vec3 a=2.43*y-2.51,b=.59*y-.03; return (-b-sqrt(max(b*b-4.*a*.14*y,0.)))/(2.*a)/(sunC.w*.56); }
vec3 tone(vec3 c){ c=max(c*sunC.w*.56,0.); vec3 x=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); float l=dot(x,vec3(.2126,.7152,.0722)); x=mix(vec3(l),x,1.08); return pow(clamp(x,0.,1.),vec3(1./2.2)); }
`;
  S.SHADOW = `
uniform sampler2DShadow uS0,uS1;
float pcf(sampler2DShadow s,vec3 q,float t){ float r=texture(s,q)*2.; r+=texture(s,q+vec3(t,.35*t,0)); r+=texture(s,q+vec3(-.35*t,t,0)); r+=texture(s,q+vec3(-t,-.35*t,0)); r+=texture(s,q+vec3(.35*t,-t,0)); return r/6.; }
float shade(vec3 p,vec3 n){ vec3 q;
 if(m1.y>.5){ q=(SM1*vec4(p+n*.035+sun.xyz*.03,1.)).xyz; if(q.x>.01&&q.y>.01&&q.x<.99&&q.y<.99&&q.z<1.) return pcf(uS1,q,1.15/m4.y); }
 q=(SM0*vec4(p+n*.12+sun.xyz*.08,1.)).xyz; if(q.x<.004||q.y<.004||q.x>.996||q.y>.996||q.z>1.) return 1.; return pcf(uS0,q,1.1/m4.x); }
`;
  S.ENV = `
uniform samplerCube uEnv;
vec3 envc(vec3 r,float lod){ return untone(textureLod(uEnv,r,lod).rgb); }
`;

  /* ── сплошные поверхности ── */
  S.solidV = S.G + `
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in uint aU;
#ifdef INST
layout(location=4) in vec4 iP; layout(location=5) in vec4 iQ;
#endif
uniform vec4 uOff; // общий сдвиг/масштаб
out vec3 vP; out vec3 vN; out vec3 vC; flat out int vM; flat out float vT; flat out uint vU;
void main(){ vec3 p=aP,n=aN.xyz;
#ifdef INST
 float c=cos(iP.w),s=sin(iP.w); p*=iQ.x; p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iP.xyz; n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
#endif
 vP=p; vN=n; vC=aC.yzw; vM=int(aN.w*127.+.5); vT=aC.x;
#ifdef INST
 if(vM==21&&aC.x*255.>199.5) vT=(iQ.y+.5)/255.;
#endif
 vU=aU; gl_Position=VP*vec4(p,1.); }`;

  S.solidF = S.C + S.SHADOW + S.ENV + `
in vec3 vP; in vec3 vN; in vec3 vC; flat in int vM; flat in float vT; flat in uint vU; out vec4 o;
uniform sampler2DArray uMat; uniform vec4 mA[32],mB[32],mP[32]; uniform vec3 pal[32]; uniform vec2 uRot; uniform sampler2D uAO; uniform vec4 uAOr;
void main(){
 if(m1.w>.5&&float(vU)==m1.w) discard;
 vec3 N=normalize(vN); vec3 dV=eye.xyz-vP; float dist=length(dV); vec3 V=dV/dist; if(!gl_FrontFacing) N=-N;
 int m=vM; vec4 A=mA[m],B=mB[m],Q=mP[m]; vec3 T,Bt; vec2 uv; vec2 xz=vP.xz;
 if(abs(N.y)>.7){ xz=vec2(xz.x*uRot.x+xz.y*uRot.y,-xz.x*uRot.y+xz.y*uRot.x); uv=vec2(xz.x,-xz.y); T=vec3(uRot.x,0,uRot.y); Bt=vec3(uRot.y,0,-uRot.x); }
 else { vec2 h=normalize(N.xz); T=vec3(h.y,0,-h.x); Bt=vec3(0,1,0); uv=vec2(dot(vP,T),vP.y); }
 if(m==29){ uv=uv.yx; }
 vec4 tx=texture(uMat,vec3(uv*B.w,A.w)); vec2 nm=(tx.ba*2.-1.)*Q.z; vec3 n=normalize(N+T*nm.x+Bt*nm.y);
 vec3 alb=mix(A.rgb,B.rgb,tx.r)*(1.+(tx.g-.5)*Q.w); float tint=.5+vT;
 if(m==21){ int k=int(vT*255.+.5); alb=pal[k>31?31:k]*(.94+.12*tx.g); tint=1.; } alb*=tint;
 float ao=vC.x,nl=vC.y,emis=0.,gw=step(.985,vC.y)*step(vP.y,1.);
#ifdef GROUND
 { vec2 g=(vP.xz-uAOr.xy)*uAOr.z; if(all(greaterThan(g,vec2(0.)))&&all(lessThan(g,vec2(1.)))){ float a0=texture(uAO,vec2(g.x,clamp(g.y,.002,.998)*.5)).r,a1=texture(uAO,vec2(g.x,clamp(g.y,.002,.998)*.5+.5)).r; vec2 e=min(g,1.-g); float k=smoothstep(0.,.04,min(e.x,e.y)); ao*=mix(1.,a0,k); nl+=a1*k; } }
 if(m==25){ float fl=vC.z,q=fbm2(vP.xz*.0035+3.),q2=fbm2(vP.xz*.03); vec4 t2=texture(uMat,vec3(uv*mB[30].w,mA[30].w)); vec3 fd=mix(mA[30].rgb,mB[30].rgb,smoothstep(.35,.65,q))*(.75+.5*t2.g)*(.85+.3*q2); alb=mix(alb*(.75+.5*q2),fd,smoothstep(.3,.7,fl)); n=normalize(mix(n,N,smoothstep(.3,.7,fl)*.7)); float hl=smoothstep(1800.,4200.,length(vP.xz)); if(hl>0.){ vec2 h=vP.xz*.0011+vP.y*.0006; float s0=fbm2(h),s1=fbm2(h+vec2(.16,0.)),s2=fbm2(h+vec2(0.,.16)); n=normalize(n+vec3(s0-s1,0.,s0-s2)*5.5*hl); float rk=smoothstep(.45,.72,s0+.12*(vP.y-300.)/300.); alb=mix(alb,mix(vec3(.052,.082,.040),vec3(.20,.18,.15),rk*smoothstep(160.,520.,vP.y)),hl); } }
 if(m==25||m==11){ float sh=smoothstep(-.55,-1.35,vP.y+(fbm2(vP.xz*.5)-.5)*.5); vec4 t3=texture(uMat,vec3(uv*mB[13].w,mA[13].w)); alb=mix(alb,mix(mA[13].rgb,mB[13].rgb,t3.r)*(.6+.6*t3.g)*mix(1.,.42,smoothstep(-1.4,-1.8,vP.y)),sh); }
 if(m==11){ float q=fbm2(vP.xz*.045),q2=fbm2(vP.xz*.35+7.); alb*=.72+.36*q+.34*q2; alb=mix(alb,alb*vec3(1.35,1.12,.62),smoothstep(.45,.72,q)*.38); }
#endif
 if(m==20){ alb*=.62+.75*tx.g; }
 float sn=0.;
 if(m1.x>.001){ float up=smoothstep(.35,.75,n.y); sn=up*m1.x*smoothstep(.25,.6,ao+.25); if(m==20) sn=max(sn,m1.x*(.55+.3*tx.g)); if(m==10||m==3) sn*=.55+.35*fbm2(vP.xz*.4); if(m==8||m==5) sn*=length(vP.xz)<23.1&&vP.y<.3?.06+.5*smoothstep(.58,.78,fbm2(vP.xz*.22+4.)):.22+.62*smoothstep(.35,.7,fbm2(vP.xz*.33)); alb=mix(alb,vec3(.80,.84,.90),sn); }
 float ndl=dot(n,sun.xyz),lit=0.; if(ndl>0.||m==20) lit=shade(vP,N);
 float dif=max(ndl,0.); if(m==20) dif=max(ndl*.7+.3,0.)*.8;
 vec3 amb=n.y>0.?mix(ambS.rgb,ambU.rgb,n.y):mix(ambS.rgb,ambD.rgb,-n.y); float a2=ao*mix(1.,.55+.45*ao,.6);
 vec3 bounce=ambD.rgb*(1.-ao)*.35; vec3 c=alb*(sunC.rgb*dif*lit+amb*a2+bounce);
 vec3 H=normalize(V+sun.xyz); float nh=max(dot(n,H),0.),fr=pow(1.-max(dot(n,V),0.),5.); float gl=mix(Q.x,.35,sn);
 if(Q.y>.5&&sn<.5){ vec3 r=reflect(-V,n); vec3 e=envc(r,mix(4.5,1.,gl)); vec3 F0=alb; c=alb*(sunC.rgb*dif*lit*.35+amb*a2*.35)+F0*e*(.75*ao+.1)+F0*sunC.rgb*lit*pow(nh,8.+gl*gl*220.)*(.6+gl*3.); }
 else { float sp=pow(nh,6.+gl*gl*180.)*gl*gl*1.4; c+=sunC.rgb*lit*dif*sp*.5; c+=fogColor(reflect(-V,n))*fr*gl*.22*ao; }
 vec3 warm=vec3(1.,.66,.36); c+=mix(vec3(dot(alb,vec3(.33))),alb,.8)*warm*nl*nl*2.7*m2.w;
 if(gw>.5){ c+=vec3(1.,.66,.34)*m2.w*1.25; emis=m2.w*.30; }
 if(m==26||m==28){ emis=m2.w; c=alb*(amb*a2+sunC.rgb*dif*lit)+vec3(1.,.70,.38)*m2.w*(m==26?7.:2.6); }
 if(m1.z>.5&&float(vU)==m1.z) c+=alb*vec3(1.,.72,.36)*m3.z*.55;
 c=fogged(c,vP); o=vec4(tone(c),clamp(emis*.9,0.,1.)); }`;

  /* только глубина */
  S.depthV = `
layout(location=0) in vec3 aP; layout(location=3) in uint aU;
#ifdef INST
layout(location=4) in vec4 iP; layout(location=5) in vec4 iQ;
#endif
uniform mat4 uM; flat out uint vU; void main(){ vec3 p=aP;
#ifdef INST
 float c=cos(iP.w),s=sin(iP.w); p*=iQ.x; p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iP.xyz;
#endif
 vU=aU; gl_Position=uM*vec4(p,1.); }`;
  S.depthF = `flat in uint vU; uniform float uHide; void main(){ if(uHide>.5&&float(vU)==uHide) discard; }`;

  /* ── окна: комната за стеклом считается лучом, мебель берётся с картинок ── */
  S.glassV = S.G + `
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec2 aR; layout(location=3) in uint aU; layout(location=4) in vec4 aM; layout(location=5) in vec4 aW;
out vec3 vP; flat out vec3 vN; out vec2 vR; flat out vec4 vD; flat out vec4 vW; flat out int vK; flat out uint vU;
void main(){ vP=aP; vN=aN.xyz; vK=int(aN.w*127.+.5); vR=aR*.01; vD=vec4(aM.xy*25.5,aM.z*255.,aM.w); vW=aW*25.5; vU=aU; gl_Position=VP*vec4(aP,1.); }`;
  S.glassF = S.C + S.SHADOW + S.ENV + `
in vec3 vP; flat in vec3 vN; in vec2 vR; flat in vec4 vD; flat in vec4 vW; flat in int vK; flat in uint vU; out vec4 o;
uniform sampler2D uRoom; uniform sampler2D uUnit;
void main(){
 if(m1.w>.5&&float(vU)==m1.w) discard;
 vec3 N=normalize(vN); vec3 d=vP-eye.xyz; float dist=length(d); vec3 V=d/dist; vec3 T=vec3(N.z,0,-N.x); float se=vD.z+float(vU)*.37;
 vec3 ro=vec3(vR,0.),rd=vec3(dot(V,T),V.y,-dot(V,N)); rd.z=max(rd.z,.02); float rw=vD.x,dp=min(vD.y,7.5),rh=vK==6||vK==8?4.2:2.9;
 vec3 tb=(vec3(rd.x>0.?rw:0.,rd.y>0.?rh:0.,dp)-ro)/rd; float t=min(tb.x,min(tb.y,tb.z)); vec3 h=ro+rd*t; vec3 rn=t==tb.z?vec3(0,0,-1):t==tb.x?vec3(-sign(rd.x),0,0):vec3(0,-sign(rd.y),0);
 float r1=h11(se),r2=h11(se+3.7),r3=h11(se+9.1);
 // картинка комнаты: снята камерой по центру окна, проецируем туда точку удара
 vec3 q=vec3(h.x/rw,h.y/rh,h.z/dp); if(r2>.5&&vK<6) q.x=1.-q.x; float cz=1.15; vec2 pj=(q.xy-.5)*cz/(cz+q.z*1.35)+.5;
 float var; int cell; if(vK==2) cell=4+int(r3*2.99); else if(vK==3) cell=7; else if(vK==6) cell=8; else if(vK==7||vK==9) cell=9; else if(vK==8) cell=10+int(r3*1.99); else if(vK==5) cell=3; else cell=int(r3*3.99);
 vec2 cl=vec2(cell%4,cell/4); vec2 uv=(cl+clamp(pj,.012,.988))/vec2(4.,6.); float lod=clamp(log2(max(fwidth(vR.x)/rw,fwidth(vR.y)/rh)*320.),0.,3.5); vec3 rm=textureLod(uRoom,uv,lod).rgb; float lk=textureLod(uRoom,uv+vec2(0.,.5),lod).g;
 vec3 al=rm*rm; float lampK=lk*lk*3.;
 // свет в комнате: небо из окна, солнечное пятно, лампа
 float sv=shade(vP,N); vec3 S=vec3(dot(sun.xyz,T),sun.y,dot(sun.xyz,N)); float day=exp(-h.z*.42); vec3 L=ambS.rgb*(.10+.55*day)+sunC.rgb*sv*max(S.z,0.)*.05;
 if(S.z>.02){ float k=h.z/S.z; vec2 w=h.xy+S.xy*k; vec2 e=min(w-vW.xz,vW.yw-w); L+=sunC.rgb*sv*smoothstep(-.02,.05,min(e.x,e.y))*max(dot(vec3(rn.xy,-rn.z),vec3(S.xy,S.z)),0.)*.8; }
 float on=step(r1,vK>=6?max(m2.z*1.5,.0):m2.z); if(vK==7||vK==9) on=m2.w; if(vK==6) on=max(m2.w,.25); if(vK==8) on=max(m2.w*.95,.18);
 vec4 uu=texelFetch(uUnit,ivec2(int(vU)&31,int(vU)>>5),0); on=max(on,uu.r); vec3 lc=mix(vec3(1.,.60,.28),vec3(1.,.80,.56),r2*r2); float lp=on*(.7+.5*r3);
 vec3 c=al*L+al*lc*lampK*lp*mix(1.5,1.15,m2.w);
 // шторы и тюль
 float cw=mix(.10,.34,r2)*(vW.y-vW.x),x0=vR.x-vW.x,x1=vW.y-vR.x; float cs=step(.25,r1)*step(float(vK),5.5); float fold=.72+.28*sin(vR.x*46.+sin(vR.x*17.+se)*1.7); float cu=cs*(smoothstep(.03,-.03,x0-cw)+smoothstep(.03,-.03,x1-cw*(.4+.8*r3))); cu=min(cu,1.); float tu=step(.72,r3)*step(float(vK),5.5)*.55*(.8+.2*sin(vR.x*70.));
 vec3 cc=mix(vec3(.62,.58,.52),mix(vec3(.42,.36,.30),vec3(.30,.33,.36),r1),step(.6,r2)); vec3 cl2=cc*fold*(ambS.rgb*.42+sunC.rgb*sv*max(S.z,0.)*.55)+cc*lc*lp*.30*mix(.5,1.,m2.w); c=mix(c,vec3(.8)*(ambS.rgb*.5+sunC.rgb*sv*max(S.z,0.)*.5)+lc*lp*.22,tu); c=mix(c,cl2,cu);
 // само стекло
 float cs2=max(-dot(V,N),0.); vec3 wob=vec3(vnoise(vP.xy*.55+se),vnoise(vP.zy*.55+se*1.3),0.)-.5; vec3 R=reflect(V,normalize(N+(T*wob.x+vec3(0,1,0)*wob.y)*.012)); float F=.085+.80*pow(1.-cs2,4.2); vec3 e=envc(R,.6);
 c=c*(1.-F)*vec3(.90,.95,.93)+e*F; vec3 H=normalize(sun.xyz-V); c+=sunC.rgb*sv*pow(max(dot(N,H),0.),900.)*14.*F;
 float em=lp*lampK*.0; if(uu.g>.01){ c+=vec3(1.,.72,.38)*(.25+.45*min(lampK,1.6))*uu.g*.85+vec3(1.,.66,.26)*smoothstep(.75,.95,uu.g)*1.1; em=uu.g*.22+smoothstep(.75,.95,uu.g)*.35; }
 float gl=clamp(dot(c,vec3(.3))*m2.w*.55,0.,.55); c=fogged(c,vP); o=vec4(tone(c),max(em,gl*on)); }`;

  /* ── стеклянные ограждения ── */
  S.railF = S.C + S.SHADOW + S.ENV + `
in vec3 vP; in vec3 vN; in vec3 vC; flat in int vM; flat in float vT; flat in uint vU; out vec4 o;
void main(){ if(m1.w>.5&&float(vU)==m1.w) discard; vec3 N=normalize(vN); vec3 V=normalize(vP-eye.xyz); if(dot(N,V)>0.) N=-N; float c=max(-dot(V,N),0.); float F=.06+.80*pow(1.-c,4.); vec3 R=reflect(V,N); vec3 e=envc(R,1.2); float sv=shade(vP,N); vec3 H=normalize(sun.xyz-V);
 vec3 tint=vec3(.55,.72,.70)*(ambS.rgb*.55+sunC.rgb*sv*.16); float a=.10+F*.75; vec3 col=(tint*.10+e*F)/a+sunC.rgb*sv*pow(max(dot(N,H),0.),500.)*3.; col=fogged(col,vP); o=vec4(tone(col),a); }`;

  /* ── небо ── */
  S.fsV = `out vec2 vUv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vUv=p*.5+.5; gl_Position=vec4(p,1.,1.); }`;
  S.skyV = S.G + `uniform mat4 uInv; out vec3 vD; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vec4 a=uInv*vec4(p,1.,1.); vD=a.xyz/a.w-eye.xyz; gl_Position=vec4(p,1.,1.); }`;
  S.skyF = S.C + `
in vec3 vD; out vec4 o; uniform sampler2D uCl; uniform float uHasCl; uniform vec4 uCc,uCs; uniform vec4 uMoon;
void main(){ vec3 v=normalize(vD); vec3 c=skyBase(v); float em=0.;
 float m=dot(v,sun.xyz); if(sun.w<.9){ float disc=smoothstep(.99990,.99997,m); c+=glow.rgb*disc*60.*(1.-sun.w); em=disc; }
 if(zen.w>.01&&v.y>0.){ vec2 g=vec2(atan(v.x,-v.z)*160.,asin(v.y)*160.); vec2 i=floor(g); vec2 r=h22(i); float s=h21(i+17.); float dd=length((fract(g)-.5-(r-.5)*.7)*vec2(max(.25,sqrt(1.-v.y*v.y)),1.)); float st=smoothstep(.10,.0,dd)*step(.955,s)*(s-.955)*22.*(.75+.25*sin(eye.w*3.+s*900.)); c+=vec3(.75,.85,1.)*st*zen.w*.5*smoothstep(0.,.25,v.y);
  float mm=dot(v,uMoon.xyz); float md=smoothstep(.99985,.99990,mm); float mt=.72+.28*vnoise(v.xy*260.); c+=vec3(.95,.95,.88)*zen.w*(md*mt*1.6+.10*pow(max(mm,0.),1400.)+.025*pow(max(mm,0.),90.)); em=max(em,md*zen.w*.4); }
 if(uHasCl>.5&&v.y>-.02){ float el=asin(clamp(v.y,0.,1.))/(PI*.5); vec2 uv=vec2(atan(v.x,-v.z)/(2.*PI)+.5+eye.w*.00022,1.-sqrt(el)*.985-.008); vec4 k=textureLod(uCl,uv,0.); vec3 k2=k.rgb*k.rgb*3.9; float L=dot(k2,uCs.rgb); vec3 cc=uCc.rgb*L*.95+uCs.a*mix(hor.rgb,zen.rgb,.5)*.85; float fa=smoothstep(0.,.10,v.y); cc=mix(mix(hor.rgb,cc,.55),cc,fa); float a=k.a*uCc.a*smoothstep(-.01,.05,v.y); float hz=exp(-max(v.y,0.)*9.); cc=mix(cc,fogColor(v),hz*.65); c=mix(c,cc,a); em*=1.-a; }
 if(v.y<0.) c=fogColor(v); c+=(h21(gl_FragCoord.xy)-.5)*.004; o=vec4(tone(c),em); }`;

  /* ── материалы: рисуются кодом один раз при загрузке ── */
  S.matF = `
in vec2 vUv; out vec4 o; uniform int uL;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float n(vec2 p,vec2 per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(mod(i,per)),h(mod(i+vec2(1,0),per)),f.x),mix(h(mod(i+vec2(0,1),per)),h(mod(i+1.,per)),f.x),f.y); }
float n(vec2 p,float per){ return n(p,vec2(per)); }
float fb(vec2 u,float f,int k){ float s=0.,a=.5,w=0.; for(int i=0;i<k;i++){ s+=a*n(u*f+float(i)*17.,f); w+=a; f*=2.; a*=.55; } return s/w; }
vec3 wo(vec2 u,float f){ vec2 p=u*f,i=floor(p); float d1=9.,d2=9.; vec2 id=vec2(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y),k=mod(c,f); vec2 r=c+.12+h2(k)*.76-p; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=k; } else if(d<d2) d2=d; } return vec3(sqrt(d1),sqrt(d2),h(id+3.1)); }
float bl(float x,float w){ return smoothstep(0.,w,x)*smoothstep(0.,w,1.-x); }
// x — смесь двух цветов, y — высота, z — яркость
vec3 L(vec2 u){
 if(uL==0){ float a=fb(u,4.,4),b=fb(u,64.,3); return vec3(a*.6+b*.25,.5+(b-.5)*.30,.5+(a-.5)*.35+(b-.5)*.18); }
 if(uL==1){ vec2 p=u*vec2(2.,4.); float r=floor(p.y); p.x+=.5*mod(r,2.); vec2 c=vec2(mod(floor(p.x),2.),r),f=fract(p); float j=bl(f.x,.012)*bl(f.y,.022); float s=n(vec2(u.x*6.+c.x*3.+h(c)*4.,u.y*64.),vec2(1e4,64.))*.6+n(vec2(u.x*20.,u.y*128.),vec2(20.,128.))*.4; float po=smoothstep(.74,.86,n(vec2(u.x*48.,u.y*160.),vec2(48.,160.))); return vec3(clamp(s*.9+po*.3,0.,1.),.25+.55*j-po*.18*j,(.36+.28*h(c+5.)+.10*s)*(.35+.65*j)-po*.10); }
 if(uL==2){ float k=10.; float x=u.x*k,b=floor(x),f=fract(x); float g=smoothstep(.0,.07,f)*smoothstep(0.,.07,1.-f); float t=h(vec2(b,3.)); float w=n(vec2(x*7.+t*31.,u.y*6.+t*9.),vec2(1e4,6.)),w2=n(vec2(x*22.+t*7.,u.y*14.),vec2(1e4,14.)); float gr=w*.6+w2*.4; return vec3(clamp(gr*.8+(1.-t)*.35-.1,0.,1.),.2+.6*g+gr*.10,(.32+.34*t+.12*gr)*(.25+.75*g)); }
 if(uL==3){ float k=10.; float y=u.y*k,b=floor(y),f=fract(y); float g=smoothstep(.0,.09,f)*smoothstep(0.,.09,1.-f); float t=h(vec2(b,8.)); float sh=fract(u.x*1.+t); float e=smoothstep(0.,.006,sh)*smoothstep(0.,.006,1.-sh); float w=n(vec2(u.x*6.,y*8.+t*31.),vec2(6.,1e4)),w2=n(vec2(u.x*16.,y*22.),vec2(16.,1e4)); float gr=w*.6+w2*.4; g*=e; return vec3(clamp(gr*.8+(1.-t)*.3-.1,0.,1.),.2+.6*g+gr*.10,(.34+.30*t+.12*gr)*(.3+.7*g)); }
 if(uL==4){ vec2 p=u*vec2(8.,26.); float r=floor(p.y); p.x+=.5*mod(r,2.); vec2 c=vec2(mod(floor(p.x),8.),r),f=fract(p); float j=smoothstep(.012,.05,f.x)*smoothstep(.012,.05,1.-f.x)*smoothstep(.05,.18,f.y)*smoothstep(.05,.18,1.-f.y); float t=h(c+1.),s=fb(u,40.,2); return vec3((1.-j)*.92,.18+.62*j+(s-.5)*.2*j,mix(.52,.26+.50*t+(s-.5)*.25,j)); }
 if(uL==5){ float s=n(vec2(u.x*160.,u.y*6.),vec2(160.,6.)); float b=fb(u,3.,3); return vec3(b,.5+(s-.5)*.12,.5+(b-.5)*.25+(s-.5)*.08); }
 if(uL==6){ float x=u.x*4.,f=fract(x),b=floor(x); float g=smoothstep(0.,.02,f)*smoothstep(0.,.02,1.-f); float a=fb(u,5.,5),d=fb(u+.37,12.,3); return vec3(clamp(a*1.2-.15+.15*h(vec2(b,1.)),0.,1.),.3+.5*g+(d-.5)*.10,(.38+.2*a+.12*h(vec2(b,2.)))*(.5+.5*g)); }
 if(uL==7){ float a=fb(u,3.,5),b=fb(u,40.,3); vec3 w=wo(u,26.); float po=smoothstep(.10,.05,w.x)*step(.72,w.z); return vec3(a,.5+(b-.5)*.20-po*.3,.5+(a-.5)*.5+(b-.5)*.18-po*.22); }
 if(uL==8){ vec2 p=u*vec2(4.,8.); float r=floor(p.y); p.x+=.5*mod(r,2.); vec2 c=vec2(mod(floor(p.x),4.),r),f=fract(p); float j=bl(f.x,.018)*bl(f.y,.034); float t=h(c+2.),s=fb(u,60.,3); return vec3(clamp(t*.7+(s-.5)*.5,0.,1.),.25+.5*j+(s-.5)*.08,(.38+.24*t+(s-.5)*.25)*(.4+.6*j)); }
 if(uL==9){ vec3 w=wo(u,18.); float j=smoothstep(.02,.16,w.y-w.x); float s=fb(u,90.,2); return vec3(w.z,.2+.55*j,(.30+.36*w.z+(s-.5)*.3)*(.35+.65*j)); }
 if(uL==10){ float s=fb(u,120.,2),a=fb(u,4.,4); float sp=smoothstep(.62,.8,s); return vec3(a,.5+(s-.5)*.5,.42+(a-.5)*.3+sp*.35); }
 if(uL==11){ float a=n(u*vec2(90.,24.)+n(u*12.,12.)*3.,vec2(90.,24.)),b=n(u.yx*vec2(100.,30.)+7.,vec2(100.,30.)),c=fb(u,7.,4); float g=max(a,b*.9); return vec3(clamp(c*.7+g*.4-.1,0.,1.),.2+g*.6,.20+g*.42+c*.18); }
 if(uL==12){ vec3 w=wo(u,34.); float s=fb(u,24.,3); return vec3(w.z,.3+.4*w.x+s*.3,.25+.35*w.z*s+.25*s); }
 if(uL==13){ float s=fb(u,110.,2),a=fb(u,5.,4); return vec3(a,.5+(s-.5)*.35,.5+(a-.5)*.35+(s-.5)*.30); }
 if(uL==14){ vec3 w=wo(u,16.),v=wo(u+.31,40.); float s=fb(u,5.,3); return vec3(clamp(w.z*.6+s*.5-.05,0.,1.),.65-.45*w.x-.2*v.x,.30+.35*(1.-v.x)+.25*(w.z-.5)); }
 if(uL==15){ vec3 w=wo(u,70.); return vec3(w.z,.5+.1*w.x,.40+.25*w.z); }
 if(uL==16){ float d=0.,e=0.,k=0.; for(int i=0;i<3;i++){ vec3 w=wo(u+float(i)*.37,11.+float(i)*5.); float a=w.z*6.28,l=smoothstep(.62,.10,w.x); if(l*(.55+.2*float(i))>d){ d=l*(.55+.2*float(i)); e=w.z; k=float(i); } } return vec3(e,.15+d*.75,.12+d*.62+.14*(e-.5)); }
 if(uL==17){ vec3 w=wo(u,14.),v=wo(u+.2,50.); float c=1.-smoothstep(.0,.62,w.x); return vec3(clamp(w.z*.8+.2*v.z,0.,1.),c*.8+(1.-v.x)*.12,(.18+.62*c)*(.8+.35*v.z)); }
 if(uL==18){ float s=0.; for(int i=0;i<26;i++){ float q=float(i); float a=(h(vec2(q,1.))-.5)*2.6+.6; float f=2.+floor(pow(h(vec2(q,2.)),1.6)*15.); vec2 k=floor(vec2(cos(a),sin(a))*f+.5); float l=max(length(k),1.); s+=sin(6.2831853*dot(k,u)+h(vec2(q,3.))*6.283)/l; } return vec3(.5,s*.25+.5,.5); }
 return vec3(.5); }
void main(){ float e=1./512.,G=uL==18?22.:1.4; vec3 a=L(vUv); float hx=L(fract(vUv+vec2(e,0.))).y-L(fract(vUv-vec2(e,0.)+1.)).y,hy=L(fract(vUv+vec2(0.,e))).y-L(fract(vUv-vec2(0.,e)+1.)).y; o=vec4(clamp(a.x,0.,1.),clamp(a.z,0.,1.),clamp(.5-hx*G,0.,1.),clamp(.5-hy*G,0.,1.)); }`;
  S.MATS = 19;

  /* ── сборка кадра: свечение, виньетка, смаз в полёте ── */
  S.brightF = `in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec3 s=vec3(0.); float w=0.; for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2){ vec4 c=texture(uT,vUv+vec2(x,y)*uPx); vec3 l=c.rgb*c.rgb; float k=c.a*1.2+smoothstep(.93,1.,max(c.r,max(c.g,c.b)))*.10; s+=l*k; } o=vec4(s*.25,1.); }`;
  S.downF = `in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; void main(){ vec3 s=texture(uT,vUv).rgb*4.; s+=texture(uT,vUv+uPx*vec2(1,1)).rgb+texture(uT,vUv+uPx*vec2(-1,1)).rgb+texture(uT,vUv+uPx*vec2(1,-1)).rgb+texture(uT,vUv+uPx*vec2(-1,-1)).rgb; o=vec4(s/8.,1.); }`;
  S.upF = `in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uK; void main(){ vec3 s=vec3(0.); s+=texture(uT,vUv+uPx*vec2(-1,0)).rgb+texture(uT,vUv+uPx*vec2(1,0)).rgb+texture(uT,vUv+uPx*vec2(0,1)).rgb+texture(uT,vUv+uPx*vec2(0,-1)).rgb; s+=2.*(texture(uT,vUv+uPx*vec2(-.5,.5)).rgb+texture(uT,vUv+uPx*vec2(.5,.5)).rgb+texture(uT,vUv+uPx*vec2(.5,-.5)).rgb+texture(uT,vUv+uPx*vec2(-.5,-.5)).rgb); o=vec4(s/12.*uK,1.); }`;
  S.postF = `in vec2 vUv; out vec4 o; uniform sampler2D uT,uB; uniform vec4 uP; uniform vec2 uC; uniform vec2 uPx; uniform float uBl;
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 fx(vec2 u){ vec3 m=texture(uT,u).rgb; vec3 a=texture(uT,u+vec2(-1,-1)*uPx).rgb,b=texture(uT,u+vec2(1,-1)*uPx).rgb,c=texture(uT,u+vec2(-1,1)*uPx).rgb,d=texture(uT,u+vec2(1,1)*uPx).rgb; const vec3 L=vec3(.299,.587,.114); float la=dot(a,L),lb=dot(b,L),lc=dot(c,L),ld=dot(d,L),lm=dot(m,L); float mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld))); if(mx-mn<.06) return m; vec2 dr=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld)); float rd=max((la+lb+lc+ld)*.03,.008),rc=1./(min(abs(dr.x),abs(dr.y))+rd); dr=clamp(dr*rc,-6.,6.)*uPx; vec3 A=.5*(texture(uT,u+dr*(1./3.-.5)).rgb+texture(uT,u+dr*(2./3.-.5)).rgb); vec3 B=A*.5+.25*(texture(uT,u-dr*.5).rgb+texture(uT,u+dr*.5).rgb); float lB=dot(B,L); return lB<mn||lB>mx?A:B; }
void main(){ vec3 c; vec2 d=vUv-uC; if(uP.x>.002){ float j=h21(gl_FragCoord.xy); c=vec3(0.); for(int i=0;i<9;i++){ float k=(float(i)+j)/9.-.5; c+=texture(uT,vUv-d*k*uP.x-uP.zw*k).rgb; } c/=9.; } else c=fx(vUv);
 c=c*c; c+=texture(uB,vUv).rgb*uBl; c=sqrt(c); vec2 q=vUv-.5; c*=1.-uP.y*dot(q,q); c+=(h21(gl_FragCoord.xy+.5)-.5)*.008; o=vec4(c,1.); }`;
})();
