'use strict';
// Everything you see behind the text is drawn here: photos that answer to light, the cut-stone name, a drawn bonbon, flying pieces and the lid.
const Studio = (() => {
const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
const NOISE = `float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const FULL = HEAD + 'void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}';

// ---- a photo. A,B colour without highlights; M helper planes: slope x, slope y | shine, matter | order, depth
const PLATE = HEAD + NOISE + `
uniform sampler2D A,B,M,T,C0,C1,C2;uniform vec3 cell[9];uniform vec4 R;uniform vec2 S,L,P;uniform float tall,flip,expo,fg,time,alpha,wide,rub,fade,twk,fac,only,grad;uniform vec2 band;uniform vec3 glow;out vec4 o;
float pl(vec2 q,float i,float j){return texture(M,q+vec2(i*.5,j/3.)).r;}
float v2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
vec3 kind(float k,vec2 q){return k<.5?textureLod(C0,q,0.).rgb:k<1.5?textureLod(C1,q,0.).rgb:textureLod(C2,q,0.).rgb;}
vec3 leaf(vec3 c,vec2 id,float t,float w){float g=smoothstep(.10,.24,c.r-c.b)*smoothstep(.02,.1,c.g-c.b)*smoothstep(.44,.66,c.r)*smoothstep(.52,.66,c.g/(c.r+.001))*smoothstep(.56,.42,c.b/(c.r+.001))*smoothstep(1.,.9,c.g/(c.r+.001));float n=v2(id),k=pow(max(0.,sin(n*61.+dot(L,vec2(9.,7.)+n*6.)+t*.7)),18.);g*=w;return c+g*(k*1.5*vec3(1.,.82,.46)*twk+c*.18*sin(n*20.+L.x*5.));}
void main(){vec2 px=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y),p=(px-R.xy)/R.zw,s=px/S;float dx=max(-p.x,p.x-1.),f=1.;
 if(wide>.5)f=exp(-max(p.y-tall,0.)*9.)*exp(min(p.y,0.)*3.);else{f=exp(-max(dx,0.)*fade)*exp(-max(p.y-tall,0.)*3.2);}
 vec2 q=p;q.x=q.x<0.?band.x*(1.-exp(q.x/band.x)):q.x>1.?1.-band.y*(1.-exp((1.-q.x)/band.y)):q.x;q.y=q.y>tall?tall-(q.y-tall)*.62:q.y<0.?-q.y*.7:q.y;
 vec2 K=vec2(1.,1./tall),z=clamp(q*K,.004,.996)*vec2(.5,1./3.);float dep=pl(z,1.,2.);vec2 sh=P*(dep-.42);q=clamp(q+sh,vec2(0.),vec2(1.,tall));z=clamp(q*K,.004,.996)*vec2(.5,1./3.);
 vec2 N=vec2(pl(z,0.,0.),pl(z,1.,0.))*3.-1.5;float shine=pl(z,0.,1.),mt=pl(z,1.,1.),gem=smoothstep(.62,.88,mt);N+=gem*grad*(vec2(q.x,-q.y)-vec2(.5,-.5));float cloth=smoothstep(.06,.45,mt)*(1.-gem),cut=fac*smoothstep(.90,.97,mt);
 if(wide>.5){vec2 w=(p+sh+vec2(.4296875,0.))*vec2(1./1.859375,1.);q=vec2(clamp(w.x,0.,1.),clamp(q.y,0.,tall));if(p.x<0.||p.x>1.){N=vec2(0.);shine=0.;cloth=1.;gem=0.;}}
 vec2 id=q*vec2(300.,450.);float lw=mix(1.,gem,only);float far=wide>.5?0.:clamp((max(dx,0.)-.02)*16.,0.,4.5);vec3 c=leaf(texture(A,q*K,far).rgb,id,time,lw);float fl=0.;
 if(flip>0.){float k=pl(z,0.,2.),t=smoothstep(k,k+.055,flip);c=mix(c,leaf(texture(B,q*K,far).rgb,id,time,lw),t);fl=exp(-pow((flip-k-.03)/.032,2.))*step(flip,1.1);}
 if(wide>.5&&p.x>0.&&p.x<1.){int i=int(floor(pl(z,0.,2.)*10.+.5))-1;vec2 cq=vec2(clamp(p.x+sh.x,0.,1.),((p.y+sh.y)*1536.-528.)/704.);if(i>=0&&i<9&&gem>.02&&cq.y>0.&&cq.y<1.){vec3 e=cell[i];float k=.5+.35*N.x+.25*N.y,t=smoothstep(k-.05,k+.05,e.z*1.5-.25);vec3 a=leaf(kind(e.x,cq),id,time,1.),b=leaf(kind(e.y,cq),id,time,1.);c=mix(c,mix(a,b,t),smoothstep(.02,.3,gem));fl=exp(-pow((e.z*1.5-.25-k)/.09,2.))*step(.01,e.z)*step(e.z,.99);}}
 vec2 l=L;float r=max(exp(-dot(N-vec2(-.58,.45)-l,N-vec2(-.58,.45)-l)/.10),exp(-dot(N-vec2(.50,.60)-l,N-vec2(.50,.60)-l)/.085));
 float mv=smoothstep(.03,.3,length(l)),e=clamp(length(fwidth(N))*2.2,0.,1.);
 float a=shine*mix(1.,.10+1.05*smoothstep(.08,.75,r),mv*gem);{float hh=smoothstep(.40,.98,r)*smoothstep(-.12,.42,N.y);a=max(a,gem*mv*hh*(.16+.46*hh*hh)*cut);}
 c+=a*vec3(1.,.975,.965);c+=gem*e*r*.35*mv*cut*vec3(1.,.8,.75);c+=c*gem*r*.5*mv*cut;
 c+=fl*(gem*(vec3(.24,.225,.22)+c*1.1)+cloth*(c*1.7+glow*.05));
 if(rub>0.){vec3 t=texture(T,vec2(s.x,s.y)).xyz;vec2 d=t.xy*2.-1.;float g=h1(floor(px*.6))*.5+.75;float w=dot(d,normalize(vec2(.62,-.78)));c*=max(1.+cloth*rub*g*t.z*(w*1.5-.25),.12);c+=cloth*rub*g*g*t.z*max(w,0.)*glow*.17;}
 c*=1.+cloth*dot(N,l)*1.1;c*=expo*f;c+=(h1(px+fract(time)*61.)-.5)*.016;
 float al=alpha;if(fg>.5)al*=smoothstep(.05,.32,mt)*step(-.0,p.y);o=vec4(max(c,0.)*al,al);}`;

// ---- the name: a slope map of bevelled letters under the same lamp
const WORD = HEAD + NOISE + `uniform sampler2D A;uniform vec4 R;uniform vec2 S,L;uniform vec3 lo,hi;uniform float on,time,alpha;out vec4 o;
void main(){vec2 px=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y),p=(px-R.xy)/R.zw;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)discard;vec4 t=texture(A,p);vec2 n=t.rg*2.-1.;
 vec3 N=normalize(vec3(n*1.25,.62)),l=normalize(vec3(-.55+L.x*1.5,-.85-L.y*.9,.62));float d=dot(N,l),w=on*1.5-p.x*.5;w=smoothstep(0.,.45,w);
 float band=exp(-pow((p.x+n.x*.10+p.y*.12-fract(time*.07)*2.2+.5)/.07,2.));vec3 c=mix(lo,hi,smoothstep(-.35,.95,d));c+=pow(max(d,0.),14.)*vec3(1.,.86,.8)*.55+band*(.25+max(d,0.))*vec3(1.,.8,.74)*.42;
 c*=.55+.45*smoothstep(1.05,.1,p.y);c*=.92+.16*h1(floor(px));float a=t.b*alpha*w;o=vec4(c*a,a);}`;

// ---- a plain coloured room with a soft pool of light and a shadow on the floor
const ROOM = HEAD + NOISE + `uniform vec2 S;uniform vec3 c0,c1,sc;uniform vec4 sd;uniform vec3 pool;uniform float alpha,time;out vec4 o;
void main(){vec2 px=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y),p=px/S;float a=S.x/S.y;vec2 q=(p-pool.xy)*vec2(a,1.);vec3 c=mix(c0,c1,smoothstep(0.,1.,length(q)/pool.z));
 if(sd.w>0.){vec2 e=(px-sd.xy)/vec2(sd.z,sd.z*.20);float k=exp(-dot(e,e)*1.1)*.75+exp(-dot(e,e)*.32)*.35;c=mix(c,sc,clamp(k*sd.w,0.,1.));}
 c+=(h1(px+fract(time)*61.)-.5)*.014;o=vec4(c*alpha,alpha);}`;

// ---- one flying piece, cut out of a photo
const PIECE_V = HEAD + 'uniform vec4 R,U;uniform vec2 S;uniform vec3 rot;out vec2 v,w;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);v=U.xy+q*U.zw;w=q;vec2 p=(q-.5)*R.zw;p=vec2(p.x*rot.x-p.y*rot.y,p.x*rot.y+p.y*rot.x);p+=R.xy;gl_Position=vec4(p.x/S.x*2.-1.,1.-p.y/S.y*2.,0.,1.);}';
const PIECE_F = HEAD + `uniform sampler2D A;uniform float alpha,soft,gem,expo;uniform vec2 L;in vec2 v,w;out vec4 o;
void main(){vec4 c=texture(A,v,soft);float s=max(min(c.r,min(c.g,c.b))-.03,0.);vec2 n=(w-.5)*vec2(1.7,-1.7);float r=exp(-dot(n-vec2(-.4,.2)-L,n-vec2(-.4,.2)-L)/.5)+exp(-dot(n-vec2(.45,.25)-L,n-vec2(.45,.25)-L)/.4);c.rgb+=gem*s*(r-1.)*.8;c.rgb*=1.+(1.-gem)*(L.x*n.x+L.y*n.y)*.8;c.rgb=max(c.rgb,0.)*expo;o=vec4(c.rgb*c.a,c.a)*alpha;}`;
const DUST = HEAD + `uniform sampler2D A;uniform vec4 R;uniform vec2 S;uniform float alpha,time;out vec4 o;void main(){vec2 p=(vec2(gl_FragCoord.x,S.y-gl_FragCoord.y)-R.xy)/R.zw;vec2 q=abs(fract(p*.5+.0)*2.-1.);q=1.-q;vec3 c=texture(A,q).rgb;o=vec4(c*alpha,0.);}`;

// ---- the lid: a sheet of black board on a hinge, with words in gold
const LID_V = HEAD + 'uniform vec3 C[4];uniform vec2 S;uniform vec4 R;out vec3 v;void main(){int i=gl_VertexID;vec2 uv=vec2(i==1||i==2,i>=2);vec3 c=C[i];v=vec3(uv,1.)*c.z;vec2 p=R.xy+c.xy*R.z;gl_Position=vec4(p.x/S.x*2.-1.,1.-p.y/S.y*2.,0.,1.);}';
const LID_F = HEAD + NOISE + `uniform sampler2D A,W;uniform float face,lit,alpha,time;uniform vec2 L;in vec3 v;out vec4 o;
void main(){vec2 p=v.xy/v.z;vec3 c=texture(A,p).rgb*(face>.5?1.35:1.)*lit;vec2 q=face>.5?p:vec2(p.x,1.-p.y);float e=min(min(p.x,1.-p.x)*1.2,min(p.y,1.-p.y));c+=exp(-e*190.)*.055*lit;
 vec2 tx=1./vec2(textureSize(W,0));float a=texture(W,q).a;vec2 g=vec2(texture(W,q+vec2(tx.x*1.5,0.)).a-texture(W,q-vec2(tx.x*1.5,0.)).a,texture(W,q+vec2(0.,tx.y*1.5)).a-texture(W,q-vec2(0.,tx.y*1.5)).a);
 float n=vn(vec3(q*vec2(90.,60.),3.)),b=exp(-pow((q.x+q.y*.35-.65-L.x*.9)/.28,2.));vec3 au=mix(vec3(.42,.25,.08),vec3(1.,.80,.44),clamp(.30+.45*b+.5*(n-.5)+dot(g,vec2(-.7,-.8)),0.,1.));au+=b*pow(n,5.)*vec3(1.,.9,.7)*1.6;
 c=mix(c,au*(.62+.38*lit),a);c+=(h1(gl_FragCoord.xy)-.5)*.012;o=vec4(c*alpha,alpha);}`;

// ---- facets that open like shutters, used to pass from one world into the next
const FAN_V = HEAD + 'layout(location=0)in vec2 a;layout(location=1)in vec2 c;layout(location=2)in float d;uniform float t;uniform vec4 R;uniform vec2 S;out float k;void main(){float s=clamp((t-d*.55)/.45,0.,1.);s=s*s*(3.-2.*s);s*=step(.035,s);k=s;vec2 p=R.xy+(c+(a-c)*s*1.012)*R.zw;gl_Position=vec4(p.x/S.x*2.-1.,1.-p.y/S.y*2.,0.,1.);}';
const FAN_F = HEAD + 'in float k;uniform vec3 col;out vec4 o;void main(){float a=(1.-k)*(1.-k)*step(.001,k);o=vec4(col*a*.34,0.);}';

// ---- a jeweller's loupe: a brass ring; what shows inside is the close photo
const RING = HEAD + NOISE + `uniform vec2 S,L;uniform vec3 C;uniform float hole,alpha;out vec4 o;
void main(){vec2 px=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y),d=(px-C.xy)/C.z;float r=length(d);if(hole>.5){if(r>1.02)discard;o=vec4(1.);return;}if(r>1.9)discard;float aa=1.5/C.z,w=.085;vec2 u=d/max(r,1e-3);
 float ring=smoothstep(1.-aa,1.+aa,r)*smoothstep(1.+w+aa,1.+w-aa,r),t=clamp((r-1.)/w,0.,1.)*2.-1.;vec3 N=normalize(vec3(u*t*1.1,sqrt(max(1.-t*t,0.))+.15)),l=normalize(vec3(-.6+L.x,-.75-L.y,.55));float k=dot(N,l),s=pow(max(k,0.),26.),e=pow(max(dot(N,normalize(vec3(.7+L.x,.45,.35))),0.),12.);float gr=vn(vec3(atan(u.y,u.x)*90.,r*240.,2.))*.06;
 vec3 br=vec3(.20,.085,.02)+vec3(.62,.36,.12)*max(k,0.)+vec3(1.,.86,.6)*(s*1.1+e*.35)-gr;br*=.55+.45*smoothstep(1.,.35,abs(t));
 float sd=smoothstep(1.75,1.,length(d-vec2(.05,.16)))*.62*step(1.,r),in0=smoothstep(1.+aa,1.-aa,r);float vig=in0*(pow(r,7.)*.72+.05),gl=in0*smoothstep(.93,.90,r)*smoothstep(.10,.55,dot(u,normalize(vec2(-.62-L.x,-.78)))-.45)*smoothstep(.70,.90,r)*.34;
 float a=max(ring,max(sd*(1.-in0),vig));vec3 c=br*ring+vec3(1.,.95,.9)*gl;a=mix(a,1.,0.);o=vec4(c,a)*alpha;}`;

// ---- the drawn bonbon
const MESH_V = HEAD + NOISE + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aA;layout(location=3)in vec3 aC;layout(location=4)in vec3 aE;
uniform mat3 O;uniform vec3 T;uniform float el,Dc,melt,burst,time,lift,foil,drip,chip,gap;uniform vec4 F,R,fa[44],PL[45];uniform vec2 S;uniform sampler2D jamT;uniform int kind;
out vec3 vP,vN,vA,vO,vC,vV,vE,vW;out float vG;const float H=1.47;
mat3 ax(vec3 a,float t){float c=cos(t),s=sin(t);return mat3(c+a.x*a.x*(1.-c),a.y*a.x*(1.-c)+a.z*s,a.z*a.x*(1.-c)-a.y*s,a.x*a.y*(1.-c)-a.z*s,c+a.y*a.y*(1.-c),a.z*a.y*(1.-c)+a.x*s,a.x*a.z*(1.-c)+a.y*s,a.y*a.z*(1.-c)-a.x*s,c+a.z*a.z*(1.-c));}
vec3 warm(vec3 p){float m=melt;vec3 u=normalize(p/vec3(1.,H,1.)+vec3(0.,1e-4,0.));p=mix(p,u*vec3(.985,H*.97,.985),smoothstep(0.,.34,m));float th=atan(p.z,p.x),k=length(u.xz),s=smoothstep(.12,1.,m);
 float n=sin(th*2.+.6)*.42+sin(th*3.+1.3)*.36+sin(th*5.-.7)*.22;float R=1.+s*(.20+(.42+.40*n)*k*k*k);return vec3(p.x*R,p.y*(1.-.67*s)+s*.05*sin(u.y*3.14),p.z*R);}
void main(){vec3 p=aP,n=aN,a=aA,c=aC;vG=0.;
 if(melt>0.){vec3 t=normalize(cross(aN,abs(aN.y)<.9?vec3(0,1,0):vec3(1,0,0))),b=cross(aN,t);vec3 q=warm(p),q1=warm(p+t*.02),q2=warm(p+b*.02);p=q;n=normalize(cross(q1-q,q2-q));if(dot(n,aN)<0.&&aN.y>.1)n=-n;a=normalize(mix(a,n,smoothstep(0.,.3,melt)));}
 if(burst>0.){int i=int(aE.y+.5);vec4 f=fa[i]*(1.-smoothstep(0.,.8,foil));vec3 d=PL[i].xyz;mat3 m=ax(normalize(vec3(d.z,0.,-d.x)+vec3(1e-5,0.,0.)),f.y);p=m*(p-c)+c+d*f.x;p.y+=f.z;n=m*n;a=m*a;vG=f.w;}
 if(foil>0.){p+=normalize(aP+vec3(0.,.2,0.))*(.012+foil*(.10+.07*(vn(aP*4.+time*.2)-.4)));}
 if(kind==4){float h=mix(textureLod(jamT,vec2(aE.y*3.,aP.y*.5),1.).b,textureLod(jamT,aP.xz*.5,1.).b,aE.x);p+=n*(h-.45)*.045;p.y-=aE.z*drip;}
 if(kind==8){float r=aE.y,k=smoothstep(0.,1.,clamp(chip*1.5-r*.5,0.,1.)),z=time*(.25+r*.5)+r*40.;mat3 m=ax(normalize(vec3(sin(r*91.),cos(r*57.),sin(r*33.)+.2)),z);p=m*(aP-aC)*smoothstep(0.,.25,k);n=m*n;p+=vec3(aC.x*(.75+k*.42),aC.y+sin(time*.4+r*20.)*.03,aC.z*(.75+k*.55));}
 if(kind==7){ // syrup drawn out between two layers, then snapping
  float sn=.10+.55*aE.y,t=aP.y,y0=0.,y1=gap,k=clamp(gap/sn,0.,1.),br=smoothstep(sn,sn+.10,gap),r=aC.z,u=abs(t*2.-1.);float w=mix(1.,.06,k*(1.-u*u*u));float up=step(.5,t),len=mix(gap*.5,up>.5?.10+.07*sin(br*3.14):.035,br);float y=up>.5?y1-(1.-t)*2.*len:t*2.*len;float tip=1.-u;w=mix(w,up>.5?(.30+.55*sqrt(max(0.,1.-pow(abs(tip-.72)/.28,2.)))*step(.44,tip)+.7*pow(u,6.))*sqrt(max(0.,1.-pow(tip,9.))):1.35*sqrt(max(0.,1.-tip*tip)),br);p=vec3(aC.x+aP.x*r*w,y,aC.y+aP.z*r*w);n=normalize(vec3(aP.x,up>.5?-.2:.35,aP.z));}
 vO=aP;vC=aC;vE=aE;p.y+=lift;p=O*p+T;if(kind==8&&p.x>.8)p.x=.8+.35*(1.-exp((.8-p.x)*2.));vW=p;n=O*n;a=O*a;float s=sin(el),co=cos(el);mat3 X=mat3(1,0,0,0,co,s,0,-s,co);p=X*p;vP=p;vN=X*n;vA=X*a;vV=vec3(0.,0.,Dc)-p;float w=1.-p.z/Dc;vec2 q=(R.xy+F.xy*R.z)*w+vec2(p.x,-p.y)*F.z*R.z;gl_Position=vec4(q.x/S.x*2.-w,w-q.y/S.y*2.,-p.z*.08,w);}`;
const MESH_F = HEAD + NOISE + `
in vec3 vP,vN,vA,vO,vC,vV,vE,vW;in float vG;uniform sampler2D leafT,jamT,jamC,ganT;uniform vec4 disc[6];uniform float foil,gold,me;uniform mat3 O;uniform vec3 deep,hot,fill,room0,room1;uniform vec2 L;uniform float el,cut,melt,burst,alpha,time,gleam,see,wet,amb;uniform vec4 PL[45];uniform int kind;out vec4 o;const float H=1.47;
float lamp(vec3 d,vec3 l,vec3 u,vec2 s,float e){l=normalize(l);vec3 r=normalize(cross(u,l));u=cross(l,r);float k=dot(d,l);if(k<=.02)return 0.;vec2 q=abs(vec2(dot(d,r),dot(d,u))/k);vec2 t=smoothstep(s+e,s-e,q);float g=clamp(dot(d,u)/k/s.y*.5+.5,0.,1.)*.6+clamp(dot(d,r)/k/s.x*.5+.5,0.,1.)*.4;return t.x*t.y*(.24+.90*g*g);}
vec3 env(vec3 d){vec3 c=mix(room1,room0,smoothstep(-.8,.7,d.y+d.z*.25))*.9*amb;float x=L.x*.75,y=L.y*.55;
 float a=lamp(d,vec3(-.80+x,.58+y,.06),vec3(0,1,0),vec2(.42,.62),.16+melt*.3),b=lamp(d,vec3(.66+x,.70+y,-.10),vec3(0,1,0),vec2(.36,.46),.14+melt*.3),t=lamp(d,vec3(.05+x*.6,.95,.42+y),vec3(0,0,1),vec2(.55,.16),.1);return c+vec3(1.,.96,.94)*(a*8.5+b*7.+t*4.);}
vec3 tone(vec3 c){return 1.-exp(-c*1.25);}
void main(){if(cut!=0.&&vO.x*cut<0.)discard;vec3 V=normalize(vV),N=normalize(vN);mat3 X;{float s=sin(el),co=cos(el);X=mat3(1,0,0,0,co,s,0,-s,co);}mat3 W=X*O;int k=kind<0?int(vE.z+.5):kind;vec3 c;float al=alpha;
 vec3 key=normalize(vec3(-.5+L.x,.8+L.y*.5,.62));
 if(k==0){ // glaze
  float d=vE.x,sm=smoothstep(0.,.35,melt),bw=.030;N=normalize(N+W*(vO-vC)*.20*(1.-sm));float bv=smoothstep(bw,0.,d)*(1.-sm);N=normalize(mix(N,normalize(N+normalize(vA)),bv*.95));
  N=normalize(N+(vec3(vn(vO*46.),vn(vO*46.+9.),vn(vO*46.+19.))-.5)*.007);
  if(dot(N,V)<0.)N=reflect(N,V);float nv=max(dot(N,V),0.),fr=.045+.955*pow(1.-nv,5.);vec3 R=reflect(-V,N);float wr=clamp(dot(N,key)*.5+.5,0.,1.);
  float en=vn(vO*3.1+vC*2.);float eg=(exp(-d/.0055)*(.12+.72*en*en)+exp(-d/.04)*.11+exp(-d/.16)*.07)*(1.-sm);vec3 ro=vO,rd=transpose(W)*refract(-V,N,.68);float t1=9.,t2=9.;for(int i=0;i<45;i++){float q=dot(PL[i].xyz,rd);if(q>1e-3){float t=(PL[i].w-dot(PL[i].xyz,ro))/q;if(t<t1){t2=t1;t1=t;}else if(t<t2)t2=t;}}
  eg*=1.+vG*2.2;float back=exp(-(t2-t1)*13.)*exp(-t1*.55)*see*(1.-sm);
  c=deep*(.50+1.05*wr)+hot*(eg*(.22+.95*wr)+back*.42+pow(1.-nv,2.5)*.15+sm*.07*wr);
  vec3 sp=vO*74.+rd*2.;float g=h3(floor(sp)),q=length(fract(sp)-.5);c+=step(.987,g)*smoothstep(.42,.1,q)*hot*(.9+2.*pow(max(0.,sin(g*900.+dot(L,vec2(8.))+time)),6.));
  c+=env(R)*(fr*1.5+.022)*gleam;
  vec3 u=normalize(vO-vec3(0.,.12,0.));float ph=acos(clamp(u.y,-1.,1.))/1.52;vec2 dirv=normalize(u.xz+1e-5);vec2 uv=.5+.5*ph*dirv;vec3 lf=textureLod(leafT,uv,.3).rgb;float ga=smoothstep(.3,.7,lf.b)*step(ph,1.);if(foil>0.){if(ga<.5)discard;}else ga*=gold;
  if(ga>0.){vec2 nn=lf.rg*2.-1.;vec3 tx=normalize(vec3(1.,0.,0.)-u*u.x),tz=cross(tx,u);vec3 G=normalize(N+W*(tx*nn.x+tz*nn.y)*1.7);vec3 rr=reflect(-V,G);float g1=clamp(dot(G,key)*.5+.5,0.,1.),g2=pow(max(dot(G,normalize(V+key)),0.),7.),g3=pow(max(dot(G,normalize(V+vec3(.8,.35,.2))),0.),9.);vec3 gc=mix(vec3(.20,.085,.012),vec3(.86,.52,.13),smoothstep(.30,.92,g1))+vec3(1.,.80,.42)*(g2*1.25+g3*.8)+vec3(1.,.72,.3)*env(rr)*.07;c=mix(c,gc,ga);if(foil>0.)c=(gc*vec3(1.08,.95,.72)+vec3(.10,.012,.006))*(gl_FrontFacing?1.:.55);}
  c*=mix(.42,1.,smoothstep(-.02,.42,vO.y*(1.-melt*.6)+melt*.25));
 }else if(k==1||k==2){ // the lining of a lifted facet, and its broken edge: a thread of glaze, then dark chocolate
  N=gl_FrontFacing?N:-N;float g=textureLod(ganT,vO.xz*.9+vO.y*.7,0.).b;if(k==1)N=normalize(N+(texture(ganT,vO.xz*.9+vO.y*.7).rgr-.5)*vec3(.35,.35,0.));float nv=max(dot(N,V),0.);vec3 R=reflect(-V,N);float wr=clamp(dot(N,key)*.6+.4,0.,1.);vec3 ch=vec3(.115,.047,.027)*(.5+.8*g);
  if(k==1){c=ch*(.30+1.5*wr*wr)+vec3(1.,.9,.82)*pow(max(dot(N,normalize(V+key)),0.),26.)*.16+env(R)*(.012+.16*pow(1.-nv,5.));c+=ch*room0*.9;}
  else{float z=vE.x;vec3 gz=hot*(.42+.75*wr+vG*.9)+env(R)*.03;c=mix(gz,ch*(.35+1.3*wr)+env(R)*.018,smoothstep(.26,.36,z));c+=vec3(.45,.22,.13)*exp(-pow((z-.38)/.05,2.))*.35*(.3+wr);}
 }else{ // fillings
  mat3 iX=transpose(X);vec3 kW=iX*key,nW=iX*N,on=transpose(W)*N;int kk=k;float cap=vE.x,rel=1.;vec2 u1,u2;vec3 t1,b1;
  if(k==6){float y=vO.y,wob=(vn(vec3(vO.z*5.,1.,2.))-.5)*.05,ed=vE.x;kk=ed<.045?5:(y+wob>.47&&y+wob<.90)?4:3;if(ed>.045&&ed<.058)kk=9;cap=0.;u1=vO.zy*vec2(-.5,.5);t1=vec3(0,0,-1);b1=vec3(0,1,0);}
  else{u1=vec2(vE.y*3.,vO.y*.5);t1=normalize(vec3(vO.z,0.,-vO.x)+1e-5);b1=normalize(cross(on,t1));if(b1.y<0.)b1=-b1;}
  if(k==7||k==8){cap=0.;u1=vO.xy*.5;t1=vec3(1,0,0);b1=vec3(0,1,0);} u2=vO.xz*.5;
  vec3 m,al2;
  if(kk==4||kk==7){m=mix(texture(jamT,u1).rgb,texture(jamT,u2).rgb,cap);al2=mix(texture(jamC,u1).rgb,texture(jamC,u2).rgb,cap);al2*=al2;if(k==6){al2*=.55;rel=.42;m.rg=mix(vec2(.5),m.rg,.6);}if(k==7){m=vec3(.5,.5,.8);al2=vec3(.42,.012,.05);}if(k!=6)rel=wet*1.9;}
  else{m=mix(texture(ganT,u1).rgb,texture(ganT,u2).rgb,cap);float tone0=.55+.80*m.b;al2=(kk==5?vec3(.066,.026,.016):kk==9?vec3(.21,.11,.062):vec3(.170,.078,.043))*tone0;rel=kk==5?.10:mix(.62,.34,cap);if(k==8)al2=vC.z>0.?vec3(.09,.036,.021):vec3(.15,.065,.034);}
  vec2 sl=(m.rg-.5)*2.;vec3 dn=mix(t1*sl.x+b1*sl.y,vec3(sl.x,0.,sl.y),cap);N=normalize(N-W*dn*rel);if(dot(N,V)<0.)N=normalize(N-2.*dot(N,V)*V);nW=iX*N;
  // what the other layers take away: open sky, and the lamp itself
  float sky=1.,sh=1.;vec3 bn=vec3(0.);for(int i=0;i<6;i++){vec4 q=disc[i];if(q.y<=0.||abs(float(i)-me)<.5)continue;float h=q.x-vW.y,ah=abs(h),f=q.y*q.y/(q.y*q.y+h*h*1.4)*smoothstep(q.y+ah*1.3+.2,q.y*.35,length(vW.xz)),fc=clamp(nW.y*sign(h)*.6+.4,0.,1.);sky*=1.-.86*f*fc*q.z;bn+=q.w*f*fc*vec3(.62,.03,.07);if(h>.015)sh*=1.-q.z*smoothstep(q.y+.08+h*.30,q.y-.08-h*.30,length(vW.xz+kW.xz/kW.y*h));}
  float nv=max(dot(N,V),0.),kd=dot(N,key),d1=max(kd*.86+.14,0.);vec3 R=reflect(-V,N),hv=normalize(V+key);float rim=pow(max(dot(N,normalize(vec3(.86,.18,-.48))),0.),1.5);
  vec3 lit=vec3(1.,.95,.90)*2.05*d1*sh+(mix(room1,room0,nW.y*.5+.5)*1.5+vec3(.20,.17,.17))*sky+bn*.9+vec3(1.,.62,.52)*rim*.75;
  if(kk==4||kk==7){float fr=.05+.95*pow(1.-nv,5.);c=al2*lit*1.12+vec3(.55,.008,.045)*(pow(1.-nv,2.)*.38+max(-kd,0.)*.10)*(.4+.6*sky);c+=env(R)*fr*(k==6?.12:.95)*mix(.35,1.,sh)*sky;c+=(k==6?.35:1.)*vec3(1.,.96,.95)*(pow(max(dot(N,hv),0.),190.)*2.6*sh+pow(max(dot(N,normalize(V+vec3(.75,.35,.25))),0.),150.)*1.1*sky);
   if(cap>.5&&k==4)c*=.92;}
  else{float sp=kk==5?.30:.105,ex=kk==5?46.:15.;
   if(kk==3&&k==3&&cap>.35){float st=vn(vO*5.+3.)*.65+vn(vO*17.)*.35,edge=length(vO.xz);float s2=smoothstep(.50,.60,st+(.86-edge)*.12)*smoothstep(.93,.80,edge)*step(me,1.5)*gold;al2=mix(al2,vec3(.26,.010,.028),s2*.85);sp=mix(sp,.9,s2);ex=mix(ex,120.,s2);} // raspberry left on the lower ganache
   c=al2*lit+vec3(1.,.93,.86)*(pow(max(dot(N,hv),0.),ex)*sp*sh)+env(R)*(kk==5?.030:.010)*sky*(1.+6.*pow(1.-nv,4.));c+=al2*pow(1.-nv,3.)*.9*sky;}
 }
 c=tone(c);c+=(h1(gl_FragCoord.xy)-.5)*.01;o=vec4(c*al,al);}`;

// ---- geometry of the bonbon: four broad facets, stars between them, a skirt of triangles, a small crown
function shape() {
  const V = [], at = (r, y, a) => { V.push([r * Math.sin(a * Math.PI / 180), y, r * Math.cos(a * Math.PI / 180)]); return V.length - 1; };
  const q = [0, 1, 2, 3], A = q.map(k => at(1, 0, 90 * k - 25)), B = q.map(k => at(1, 0, 90 * k + 25)), P = q.map(k => at(.985, .47, 90 * k - 26.5)), Q = q.map(k => at(.985, .47, 90 * k + 26.5)), M = q.map(k => at(.955, .80, 90 * k + 45)), C = q.map(k => at(.70, 1.12, 90 * k - 26)), D = q.map(k => at(.70, 1.12, 90 * k + 26)), K = q.map(k => at(.33, 1.40, 90 * k + 45)), top = at(0, 1.47, 0), F = [];
  for (const k of q) { const n = (k + 1) % 4, p = (k + 3) % 4; F.push([P[k], Q[k], D[k], C[k]], [Q[k], M[k], D[k]], [D[k], M[k], C[n]], [M[k], P[n], C[n]], [A[k], B[k], Q[k], P[k]], [Q[k], B[k], M[k]], [M[k], B[k], A[n]], [M[k], A[n], P[n]], [C[k], D[k], K[k], K[p]], [D[k], C[n], K[k]]); }
  for (const k of q) F.push([K[k], K[(k + 1) % 4], top]); // the crown
  return { V, F };
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => mul(a, 1 / (Math.hypot(...a) || 1)), mix3 = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
function build() {
  const { V, F } = shape(), planes = [], own = new Map(), polys = F.map((f, i) => { const p = f.map(j => V[j]), c = mul(p.reduce(add), 1 / p.length); let n = nrm(cross(sub(p[1], p[0]), sub(p[2], p[0]))); if (dot(n, sub(c, [0, .55, 0])) < 0) n = mul(n, -1); planes.push([...n, dot(n, c)]); f.forEach((a, k) => { const b = f[(k + 1) % f.length], key = Math.min(a, b) + '_' + Math.max(a, b); (own.get(key) || own.set(key, []).get(key)).push(i); }); return { p, c, n, f }; });
  planes.push([0, -1, 0, 0]);
  const skin = [], back = [], G = 4, push = (arr, p, n, a, c, d, r, m) => arr.push(...p, ...n, ...a, ...c, d, r, m);
  polys.forEach((o, i) => { const r = i; o.f.forEach((va, k) => { const vb = o.f[(k + 1) % o.f.length], a = V[va], b = V[vb], key = Math.min(va, vb) + '_' + Math.max(va, vb), ot = own.get(key).find(j => j !== i), an = ot === undefined ? [0, -1, 0] : polys[ot].n, e = nrm(sub(b, a)), dc = Math.hypot(...sub(sub(o.c, a), mul(e, dot(sub(o.c, a), e))));
      const P = (s, t) => add(o.c, add(mul(sub(a, o.c), s), mul(sub(b, o.c), t))), put = (s, t) => push(skin, P(s, t), o.n, an, o.c, dc * (1 - s - t), r, 0);
      for (let u = 0; u < G; u++) for (let v = 0; v < G - u; v++) { put(u / G, v / G); put((u + 1) / G, v / G); put(u / G, (v + 1) / G); if (u + v < G - 1) { put((u + 1) / G, v / G); put((u + 1) / G, (v + 1) / G); put(u / G, (v + 1) / G); } }
      const inn = p => add(mul(sub(p, o.n.map(x => x * .058)), 1), mul(sub(o.c, p), .055)), a2 = inn(a), b2 = inn(b), c2 = inn(o.c), wn = nrm(cross(sub(b, a), o.n)), W = dot(wn, sub(a, o.c)) < 0 ? mul(wn, -1) : wn;
      for (const p of [c2, b2, a2]) push(back, p, mul(o.n, -1), o.n, o.c, .2, r, 1);
      for (const [p, z] of [[a, 0], [b, 0], [b2, 1], [a, 0], [b2, 1], [a2, 1]]) push(back, p, W, o.n, o.c, z, r, 2); }); });
  // radius of the body at a height, seen from the axis
  const rad = (th, y) => { const x = Math.sin(th), z = Math.cos(th); let m = 9; for (const [a, b, c, d] of planes) { const q = a * x + c * z; if (q > 1e-4) m = Math.min(m, (d - b * y) / q); } return Math.max(m, 0); };
  // a filling: the inside of the shell between two heights, edges rounded as if by a warm knife
  const solid = (y0, y1, inset, p, drops) => { const n = 168, C = [0, (y0 + y1) / 2, 0], pl = planes.slice(0, 44).map(([a, b, c, d]) => [a, b, c, d - inset - b * C[1]]).concat([[0, 1, 0, y1 - C[1]], [0, -1, 0, C[1] - y0]]), f = [.0, .3, .56, .74, .85, .92, .965, .99], side = [0, .03, .08, .16, .26, .38, .5, .62, .74, .84, .92, .97, 1];
    const rows = [...f.map(k => [y0, k]), ...side.map(t => [y0 + (y1 - y0) * t, 1]), ...f.slice().reverse().map(k => [y1, k])], out = [], ix = [], P = [];
    rows.forEach(([y, k]) => { for (let j = 0; j <= n; j++) { const th = j / n * Math.PI * 2, r = Math.max(rad(th, Math.min(y, 1.44)) - inset, .02) * k; let d = nrm([r * Math.sin(th), y - C[1], r * Math.cos(th)]), sum = 0, m = [0, 0, 0]; const q = pl.map(v => Math.max(dot(v, d), 0) / v[3]); for (const v of q) sum += Math.pow(v, p); const t = Math.pow(sum, -1 / p); q.forEach((v, i) => { if (v > 0) { const w = Math.pow(v * t, p - 1) / pl[i][3]; m = add(m, mul(pl[i], w)); } }); m = nrm(m.slice(0, 3)); let x = add(C, mul(d, t)), fall = 0;
      if (drops) { const g = 1 + .022 * Math.sin(th * 3 + 1) + .016 * Math.sin(th * 7 + .4); x = [x[0] * g, x[1], x[2] * g]; const e = Math.max(0, 1 - (x[1] - y0) / (y1 - y0)), edge = Math.min(1, Math.hypot(x[0], x[2]) / .8); for (const [a, w, l] of drops) { let q = Math.abs(th - a); q = Math.min(q, Math.PI * 2 - q); const k = Math.exp(-((q / w) ** 2)); fall += l * k * e ** 1.4 * edge ** 6; x = [x[0] * (1 + .03 * k * e), x[1], x[2] * (1 + .03 * k * e)]; } }
      const c = Math.min(Math.max((Math.abs(m[1]) - .45) / .3, 0), 1); push(out, x, m, [0, 1, 0], C, c * c * (3 - 2 * c), j / n, fall); } });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); } return { v: out, ix }; };
  // crumbs, and threads of syrup
  const chips = []; { let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 54; i++) { const a = i * 2.39996 + R(), y = [-.95, -.35, .25, .75][i % 4] + (R() - .5) * .4, c = [Math.sin(a) * (.95 + R() * .5), y, Math.cos(a) * (.95 + R() * .5)], z = .012 + R() * R() * .05, v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(q => add(c, mul(add(q, [R() - .5, R() - .5, R() - .5]), z * (.6 + R() * .7)))); for (const t of [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]]) { const q = t.map(k => v[k]); let m = nrm(cross(sub(q[1], q[0]), sub(q[2], q[0]))); if (dot(m, sub(q[0], c)) < 0) m = mul(m, -1); for (const p of q) push(chips, p, m, [0, 1, 0], c, 0, (i * .618) % 1, 0); } } }
  const syrup = []; [[.62, .34, .040, .9], [-.30, .66, .050, .55], [.18, .74, .030, .15], [-.68, .22, .034, .75], [.74, -.10, .028, .35], [-.06, .40, .036, .4], [.36, -.62, .04, .6], [-.52, -.5, .036, .2]].forEach(([x, z, r, q]) => { const n = 10, m = 22, pt = (i, j) => [Math.sin(j / n * Math.PI * 2), i / m, Math.cos(j / n * Math.PI * 2)]; for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) push(syrup, pt(a, b), [0, 0, 1], [0, 1, 0], [x, z, r], 0, q, 0); });
  const cap = []; { const n = 40, m = 24, pt = (i, j) => { const y = i / n * 1.468, a = rad(0, y), b = rad(Math.PI, y), t = j / m; return [0, y, -b + (a + b) * t]; }; const ed = p => { let m = 9; for (const [a, b, c, d] of planes) { const l = Math.hypot(b, c); if (l > .2) m = Math.min(m, (d - b * p[1] - c * p[2]) / l); } return Math.max(m, 0); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [x, y] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) { const p = pt(x, y); push(cap, p, [1, 0, 0], [0, 1, 0], [0, .7, 0], ed(p), 0, 6); } }
  return { planes, skin, back, cap, chips, syrup, fac: polys.map(o => ({ c: o.c, n: o.n })), base: solid(0, .10, .012, 60), low: solid(.105, .46, .075, 26), mid: solid(.47, .845, .085, 13, [[.25, .10, .13], [6.05, .075, .07], [1.15, .08, .09], [2.3, .11, .15], [3.6, .09, .10], [4.7, .10, .14], [5.35, .06, .06]]), high: solid(.86, 1.39, .075, 34) };
}

class Studio {
  constructor(c) {
    this.c = c; const g = this.g = c.getContext('webgl2', { alpha: false, antialias: true, stencil: true, depth: true, powerPreference: 'high-performance' }); if (!g) throw Error('no webgl2'); this.tx = {}; this.want = []; this.size(1, 1, 1);
    this.pr = {}; const mk = (n, v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); } g.linkProgram(p); this.pr[n] = { p, u: {} }; };
    mk('plate', FULL, PLATE); mk('word', FULL, WORD); mk('room', FULL, ROOM); mk('piece', PIECE_V, PIECE_F); mk('dust', FULL, DUST); mk('lid', LID_V, LID_F); mk('fan', FAN_V, FAN_F); mk('ring', FULL, RING); mk('mesh', MESH_V, MESH_F);
    for (const n in this.pr) { const p = this.pr[n].p; if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw Error(n + ': ' + g.getProgramInfoLog(p) + g.getAttachedShaders(p).map(s => g.getShaderInfoLog(s)).join()); }
    this.empty = g.createVertexArray(); this.mesh = {}; const b = build(); this.planes = new Float32Array(b.planes.flat()); this.fac = b.fac; this.fa0 = new Float32Array(176);
    for (const k of ['skin', 'back', 'base', 'low', 'mid', 'high', 'cap', 'chips', 'syrup']) this.mesh[k] = this.vao(new Float32Array(b[k].v || b[k]), [3, 3, 3, 3, 3], b[k].ix);
    this.fan(); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    this.rubN = [40, 64]; this.rubF = new Float32Array(40 * 64 * 3); this.rubB = new Uint8Array(40 * 64 * 4); this.rubT = this.blank(40, 64); this.rubOn = 0; this.words = this.blank(1, 1);
    this.black = this.blank(1, 1);
  }
  vao(data, parts, ix) { const g = this.g, a = g.createVertexArray(), b = g.createBuffer(), st = parts.reduce((x, y) => x + y) * 4; g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW); let o = 0; parts.forEach((n, i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, st, o); o += n * 4; }); if (ix) { g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW); } g.bindVertexArray(null); return { a, n: ix ? ix.length : data.length / (st / 4), ix: !!ix }; }
  blank(w, h) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(w * h * 4)); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); return t; }
  size(w, h, d) { this.W = w; this.H = h; this.d = d; this.c.width = Math.round(w * d); this.c.height = Math.round(h * d); }
  // pictures arrive when they are about to be needed and leave when they are far behind
  blob(n) { return (this.bl = this.bl || {})[n] = this.bl[n] || fetch(`img/${n}.webp`).then(r => { if (!r.ok) throw Error(n); return r.blob(); }); }
  load(n) {
    let t = this.tx[n]; if (t) return t.wait; const g = this.g, one = n.endsWith('_m'), al = n === 'fly_at', rep = n === 'jam' || n === 'jamc' || n === 'gan'; t = this.tx[n] = { t: null };
    return t.wait = this.blob(n).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(b => { if (this.tx[n] !== t) return b.close(); const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); g.texImage2D(g.TEXTURE_2D, 0, one ? g.R8 : al ? g.RGBA : g.RGB8, one ? g.RED : al ? g.RGBA : g.RGB, g.UNSIGNED_BYTE, b);
      for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, rep ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); if (!one) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, one ? g.LINEAR : g.LINEAR_MIPMAP_LINEAR); t.t = x; t.w = b.width; t.h = b.height; b.close(); }).catch(() => { delete this.tx[n]; });
  }
  drop(n) { const t = this.tx[n]; if (!t || !t.t) return; this.g.deleteTexture(t.t); delete this.tx[n]; }
  has(...n) { return n.every(k => this.tx[k]?.t); }
  use(n) { const p = this.pr[n], g = this.g; if (this.cur !== p) { g.useProgram(p.p); this.cur = p; } this.unit = 0; return p; }
  set(o) { const g = this.g, p = this.cur; for (const k in o) { let u = p.u[k]; if (u === undefined) u = p.u[k] = g.getUniformLocation(p.p, k); if (!u) continue; const v = o[k]; if (typeof v === 'number') g.uniform1f(u, v); else if (v instanceof WebGLTexture) { g.activeTexture(g.TEXTURE0 + this.unit); g.bindTexture(g.TEXTURE_2D, v); g.uniform1i(u, this.unit++); } else if (v.length === 9) g.uniformMatrix3fv(u, false, v); else g['uniform' + v.length + 'fv'](u, v); } }
  tri(n = 3, mode) { const g = this.g; g.bindVertexArray(this.empty); g.drawArrays(mode ?? g.TRIANGLES, 0, n); }
  rect(r) { const d = this.d; return [r[0] * d, r[1] * d, r[2] * d, r[3] * d]; }
  get S() { return [this.c.width, this.c.height]; }
  begin() { const g = this.g; g.viewport(0, 0, this.c.width, this.c.height); g.disable(g.DEPTH_TEST); g.disable(g.STENCIL_TEST); g.clearColor(.02, 0, .004, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT); }
  plate(a, m, r, o = {}) { if (!this.has(a, m)) return false; const g = this.g, z = this.d; if (o.clip) { g.enable(g.SCISSOR_TEST); g.scissor(Math.floor(o.clip[0] * z), Math.floor(this.c.height - (o.clip[1] + o.clip[3]) * z), Math.ceil(o.clip[2] * z), Math.ceil(o.clip[3] * z)); } const b = o.b && this.has(o.b) ? o.b : a; this.use('plate'); this.set({ tall: o.wide || this.tx[a].w === 1024 ? this.tx[a].h / 1536 : 1, A: this.tx[a].t, B: this.tx[b].t, M: this.tx[m].t, T: this.rubT, R: this.rect(r), S: this.S, L: o.L || [0, 0], P: o.P || [0, 0], flip: b !== a ? o.flip || 0 : 0, expo: o.expo ?? 1, fg: o.fg || 0, time: o.time || 0, alpha: o.alpha ?? 1, wide: o.wide || 0, rub: this.rubOn > .003 ? 1 : 0, fade: o.fade ?? 2.4, twk: o.twk ?? 1, fac: o.fac ?? 1, grad: o.grad ?? .66, band: o.band || [.15, .05], only: o.only ?? 1, glow: o.glow || [.7, .03, .07] }); if (o.cells) { g.uniform3fv(g.getUniformLocation(this.cur.p, 'cell[0]'), o.cells); this.set({ C0: this.tx.box_r.t, C1: this.tx.box_e.t, C2: this.tx.box_a.t }); } this.tri(); if (o.clip) g.disable(g.SCISSOR_TEST); return true; }
  word(n, r, o) { if (!this.has(n)) return; const g = this.g, d = this.d; g.enable(g.SCISSOR_TEST); g.scissor(Math.floor(r[0] * d), Math.floor(this.c.height - (r[1] + r[3]) * d), Math.ceil(r[2] * d), Math.ceil(r[3] * d)); this.use('word'); this.set({ A: this.tx[n].t, R: this.rect(r), S: this.S, ...o }); this.tri(); g.disable(g.SCISSOR_TEST); }
  room(o) { this.use('room'); this.set({ S: this.S, alpha: 1, time: 0, sc: [0, 0, 0], ...o, sd: o.sd ? [o.sd[0] * this.d, o.sd[1] * this.d, o.sd[2] * this.d, o.sd[3]] : [0, 0, 1, 0] }); this.tri(); }
  piece(at, s, x, y, k, rot, o) { const t = this.tx[at], c = Math.cos(rot), q = Math.sin(rot), d = this.d; this.use('piece'); this.set({ A: t.t, U: [s[1] / t.w, s[2] / t.h, s[3] / t.w, s[4] / t.h], R: [x * d, y * d, s[3] * k * d, s[4] * k * d], rot: [c, q, 0], S: this.S, alpha: 1, soft: 0, gem: 0, expo: 1, L: [0, 0], ...o }); this.tri(4, this.g.TRIANGLE_STRIP); }
  dust(n, r, a) { if (!this.has(n) || a <= 0) return; this.use('dust'); this.set({ A: this.tx[n].t, R: this.rect(r), S: this.S, alpha: a }); this.tri(); }
  // corners: hinge left, hinge right, free right, free left, in photo pixels
  lid(r, q, o) { if (!this.has('lid')) return; const d = this.d, k = r[2] / 1024, [a, b, c, e] = q, x = (p, q, r, s) => { const u = [q[0] - p[0], q[1] - p[1]], v = [s[0] - r[0], s[1] - r[1]], z = u[0] * v[1] - u[1] * v[0]; return z ? ((r[0] - p[0]) * v[1] - (r[1] - p[1]) * v[0]) / z : .5; }; let s = x(a, c, b, e), t = x(b, e, a, c); s = Math.min(Math.max(s, .02), .98); t = Math.min(Math.max(t, .02), .98); const w = [1 / (1 - s), 1 / (1 - t), 1 / s, 1 / t], C = new Float32Array([...a, w[0], ...b, w[1], ...c, w[2], ...e, w[3]]); this.use('lid'); const g = this.g; g.uniform3fv(g.getUniformLocation(this.cur.p, 'C'), C); this.set({ A: this.tx.lid.t, W: this.words, S: this.S, R: [r[0] * d, r[1] * d, k * d, 0], ...o }); g.bindVertexArray(this.empty); g.drawArrays(g.TRIANGLE_FAN, 0, 4); }
  text(cv) { const g = this.g; g.bindTexture(g.TEXTURE_2D, this.words); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, cv); }
  // ---- velvet remembers a finger
  rub(x, y, dx, dy, r = .06) { const [n, m] = this.rubN, F = this.rubF, a = this.W / this.H, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, k = Math.min(1, l / 5); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u = ((i + .5) / n - x) * Math.min(a, 1), v = ((j + .5) / m - y) / Math.max(a, 1) * (a > 1 ? 1 : 1), q = Math.exp(-(u * u + v * v) / (r * r * .28)) * k; if (q < .01) continue; const o = (j * n + i) * 3; F[o] += (ux - F[o]) * q; F[o + 1] += (uy - F[o + 1]) * q; F[o + 2] += (1 - F[o + 2]) * q; } this.rubOn = 1; }
  settle(dt) { if (this.rubOn < .003) return; const F = this.rubF, B = this.rubB, k = Math.exp(-dt / 2.6), g = this.g; let mx = 0; for (let i = 0, j = 0; i < F.length; i += 3, j += 4) { F[i + 2] *= k; if (F[i + 2] > mx) mx = F[i + 2]; B[j] = F[i] * 127 + 128; B[j + 1] = F[i + 1] * 127 + 128; B[j + 2] = F[i + 2] * 255; B[j + 3] = 255; } this.rubOn = mx; g.bindTexture(g.TEXTURE_2D, this.rubT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, this.rubN[0], this.rubN[1], 0, g.RGBA, g.UNSIGNED_BYTE, B); }
  // ---- loupe: begin, draw the close photo, end
  lens(x, y, r) { const g = this.g, d = this.d; g.enable(g.STENCIL_TEST); g.stencilMask(255); g.clear(g.STENCIL_BUFFER_BIT); g.stencilFunc(g.ALWAYS, 1, 255); g.stencilOp(g.KEEP, g.KEEP, g.REPLACE); g.colorMask(false, false, false, false); this.use('ring'); this.set({ S: this.S, C: [x * d, y * d, r * d], hole: 1, alpha: 1, L: [0, 0] }); this.tri(); g.colorMask(true, true, true, true); g.stencilFunc(g.EQUAL, 1, 255); g.stencilOp(g.KEEP, g.KEEP, g.KEEP); }
  lensEnd(x, y, r, L, alpha) { const g = this.g, d = this.d; g.disable(g.STENCIL_TEST); this.use('ring'); this.set({ S: this.S, C: [x * d, y * d, r * d], hole: 0, alpha, L }); this.tri(); }
  // ---- shutters: the same pattern as the loading drawing, blown up over the whole screen
  fan() { const v = [], P = (r, a) => [r * Math.sin(a * Math.PI / 180), -r * Math.cos(a * Math.PI / 180)], rings = [[.0], [.34, 6, 0], [.86, 12, 15], [2.1, 12, 0], [7, 12, 15]], t = (a, b, c) => { const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], d = Math.min(Math.hypot(...m) / 2.6, 1) * .8 + ((Math.sin(m[0] * 12.9 + m[1] * 78.2) * 43758.5) % 1 + 1) % 1 * .2; for (const p of [a, b, c]) v.push(...p, ...m, d); };
    for (let i = 0; i < 6; i++) t([0, 0], P(.34, i * 60), P(.34, i * 60 + 60));
    for (let i = 0; i < 6; i++) { const a = i * 60; t(P(.34, a), P(.86, a + 15), P(.86, a - 15)); t(P(.34, a), P(.34, a + 60), P(.86, a + 15)); t(P(.34, a + 60), P(.86, a + 45), P(.86, a + 15)); }
    for (const [r0, o0, r1, o1] of [[.86, 15, 2.1, 0], [2.1, 0, 7, 15]]) for (let i = 0; i < 12; i++) { const a = i * 30; t(P(r0, a + o0), P(r1, a + o1 + (o1 ? 0 : 30)), P(r1, a + o1 + (o1 ? -30 : 0))); t(P(r0, a + o0), P(r0, a + o0 + 30), P(r1, a + o1 + (o1 ? 0 : 30))); }
    this.shut = this.vao(new Float32Array(v), [2, 2, 1]); }
  open(t, x, y, col) { const g = this.g, m = Math.max(this.W, this.H) * this.d * .5; g.enable(g.STENCIL_TEST); g.stencilMask(255); g.clear(g.STENCIL_BUFFER_BIT); g.stencilFunc(g.ALWAYS, 1, 255); g.stencilOp(g.KEEP, g.KEEP, g.REPLACE); g.colorMask(false, false, false, false); this.use('fan'); this.set({ t, S: this.S, R: [x * this.d, y * this.d, m, m], col }); g.bindVertexArray(this.shut.a); g.drawArrays(g.TRIANGLES, 0, this.shut.n); g.colorMask(true, true, true, true); g.stencilFunc(g.EQUAL, 1, 255); g.stencilOp(g.KEEP, g.KEEP, g.KEEP); this.fanArg = { t, S: this.S, R: [x * this.d, y * this.d, m, m], col }; }
  shutEnd() { const g = this.g; g.disable(g.STENCIL_TEST); this.use('fan'); this.set(this.fanArg); g.bindVertexArray(this.shut.a); g.drawArrays(g.TRIANGLES, 0, this.shut.n); }
  // ---- the bonbon. r: where the 1024 x 1536 picture frame lies on screen
  gem(r, parts, o) { if (!this.has('leaf', 'jam', 'jamc', 'gan')) return; const g = this.g; g.enable(g.DEPTH_TEST); g.depthMask(true); g.clear(g.DEPTH_BUFFER_BIT); this.use('mesh'); const k = r[2] / 1024, d = this.d, base = { leafT: this.tx.leaf.t, jamT: this.tx.jam.t, jamC: this.tx.jamc.t, ganT: this.tx.gan.t, foil: 0, gold: 1, drip: 0, chip: 0, gap: o.gap || 0, S: this.S, R: [r[0] * d, r[1] * d, k * d, 0], F: [...o.at, o.px, 0], el: o.el, Dc: o.Dc, L: o.L, deep: o.deep, hot: o.hot, fill: o.fill, room0: o.room0, room1: o.room1, time: o.time, gleam: o.gleam ?? 1, see: o.see ?? .4, wet: o.wet ?? .6, amb: o.amb ?? 1, melt: o.melt || 0, burst: 0, cut: 0, alpha: 1, lift: 0, T: [0, 0, 0], O: ROT(0, 0, 0) }; this.set(base); g.uniform4fv(g.getUniformLocation(this.cur.p, 'PL[0]'), this.planes); const loc = n => g.getUniformLocation(this.cur.p, n); g.uniform4fv(loc('fa[0]'), o.fa || this.fa0); g.uniform4fv(loc('disc[0]'), o.disc || new Float32Array(24)); const uk = g.getUniformLocation(this.cur.p, 'kind');
    for (const p of parts) { const m = this.mesh[p.m]; this.unit = 4; this.set({ O: p.O || o.O || base.O, T: p.T || [0, 0, 0], lift: p.lift || 0, burst: p.burst || 0, cut: p.cut || 0, alpha: p.alpha ?? o.alpha ?? 1, melt: p.melt ?? base.melt, foil: p.foil || 0, gold: p.gold ?? 1, drip: p.drip || 0, chip: p.chip || 0, me: p.me ?? 9 }); g.uniform1i(uk, p.kind ?? -1); g.bindVertexArray(m.a); m.ix ? g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0) : g.drawArrays(g.TRIANGLES, 0, m.n); }
    g.disable(g.DEPTH_TEST); }
}
// turn about y, then lean about x and z; column-major
const ROT = (y, x = 0, z = 0) => { const a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x), e = Math.cos(z), f = Math.sin(z), Y = [a, 0, -b, 0, 1, 0, b, 0, a], X = [1, 0, 0, 0, c, d, 0, -d, c], Z = [e, f, 0, -f, e, 0, 0, 0, 1], m = (p, q) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = p[j] * q[i * 3] + p[j + 3] * q[i * 3 + 1] + p[j + 6] * q[i * 3 + 2]; return o; }; return m(Z, m(X, Y)); };
Studio.ROT = ROT; Studio.shape = shape; return Studio;
})();
