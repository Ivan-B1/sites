'use strict';
// The 3D part of the page: a tea ball, a flower of bent petals, a glass bowl, a tea tin.
// Everything is measured in screen pixels. x runs right, y down, z towards the viewer.

// ---------- small maths
const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(20261);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const ease = t => (t = clamp(t), t * t * (3 - 2 * t));

const Q = { // turns, as quaternions; here y points up
  axis(x, y, z, a) { const l = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / l; return [x * s, y * s, z * s, Math.cos(a / 2)]; },
  mul(a, b) {
    return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  },
  rot(q, v) {
    const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
  },
  basis(y, z) { // the turn that sends local Y along y and local Z towards z
    const n = v => { const l = Math.hypot(...v) || 1; return v.map(e => e / l); };
    const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    y = n(y); const x = n(X(y, z)); z = X(x, y);
    const t = x[0] + y[1] + z[2]; let s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    if (x[0] > y[1] && x[0] > z[2]) { s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    if (y[1] > z[2]) { s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
  }
};

// ---------- shaders
const HEAD = `#version 300 es
precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
vec3 turn(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
const vec3 KEY = vec3(-.5376,.6061,.5865), RIM = vec3(.8198,.2562,-.5124);
const vec3 LU = vec3(.7372,.0,.6757), LV = vec3(.4096,.7957,-.4468); // the light's own right and up
`;
const PROJ = `
uniform vec2 view, eye; const float F = 1500.; // eye: the point on the screen that is looked at straight on
vec4 proj(vec3 p){ float w = max((F-p.z)/F, .05); vec2 h = view*.5; return vec4((p.x-eye.x+(eye.x-h.x)*w)/h.x, (p.y+eye.y+(h.y-eye.y)*w)/h.y, clamp(-p.z/2600.,-.98,.98)*w, w); }
`;
const TONE = `
vec3 film(vec3 x){ return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.), vec3(1./2.2)); }
`;
const SHADE = `
uniform sampler2DShadow dark; uniform vec4 lamp; // lamp: middle and reach of the shadowed group
float lit(vec3 p, vec3 n){
  vec3 d = (p + n*lamp.w*.010 - lamp.xyz)/lamp.w, s = vec3(dot(d,LU), dot(d,LV), -dot(d,KEY))*.5+.5;
  if(lamp.w < 1. || s.x < .01 || s.y < .01 || s.x > .99 || s.y > .99) return 1.;
  s.z -= .0022; const float r = 1.7/1024.; float a = 0.;
  a += texture(dark, s+vec3(-.94,-.40,0)*r); a += texture(dark, s+vec3(.94,-.34,0)*r); a += texture(dark, s+vec3(-.10,.98,0)*r);
  a += texture(dark, s+vec3(.35,-.98,0)*r*1.6); a += texture(dark, s+vec3(-.72,.62,0)*r*1.7); a += texture(dark, s+vec3(.86,.66,0)*r*1.7);
  return a/6.;
}
`;
const ENV = `
float pane(vec2 p, vec2 c, vec2 h, float s){ vec2 d = abs(p-c)-h; return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y)); }
vec3 room(vec3 r, float s){ // what a shiny thing sees: a tall window on the left, a warm strip on the right
  vec2 p = vec2(atan(r.x, r.z), asin(clamp(r.y,-1.,1.)));
  float w = pane(p, vec2(-1.18,.22), vec2(.42,.62), s); w *= 1.-(1.-smoothstep(.0,.03+s*.4,abs(p.x+1.18)))*.75*(1.-s*2.); w *= 1.-(1.-smoothstep(.0,.03+s*.4,abs(p.y-.22)))*.75*(1.-s*2.);
  return vec3(1.,.97,.90)*w*2.6 + vec3(1.,.80,.52)*pane(p, vec2(1.42,.1), vec2(.13,.95), s)*1.9 + vec3(.55,.75,.58)*smoothstep(.5,1.4,p.y)*.5;
}
`;

const BALL_VS = HEAD + PROJ + `
in vec3 dir; uniform samplerCube bark; uniform vec4 q, at; uniform vec3 aim; out vec3 n, l, wp;
void main(){
  float h = dot(textureLod(bark,dir,4.2).rgb, vec3(.33)); l = dir; n = turn(q,dir); vec3 p = n*(.935+.21*h)*at.w; wp = vec3(at.x,-at.y,at.z)+p;
  gl_Position = aim.x > .5 ? vec4(dot(wp-vec3(aim.yz,0.),LU),0.,0.,1.) : proj(wp);
}`;
const BALL_FS = HEAD + TONE + SHADE + `
in vec3 n, l, wp; uniform samplerCube bark; uniform float alpha, near; uniform vec4 q; out vec4 o;
void main(){
  vec3 c = texture(bark,l).rgb, N = normalize(n); const vec3 W = vec3(.33); const float e = .012; float h = dot(c,W);
  vec3 A = normalize(cross(l, abs(l.y)<.9 ? vec3(0,1,0) : vec3(1,0,0))), B = cross(l,A);
  float hx = dot(texture(bark,l+A*e).rgb,W)-dot(texture(bark,l-A*e).rgb,W), hy = dot(texture(bark,l+B*e).rgb,W)-dot(texture(bark,l-B*e).rgb,W);
  N = normalize(N - turn(q, A*hx+B*hy)*mix(1.7,1.05,near)); // softer relief close up
  c = pow(c,vec3(2.1)); c = mix(vec3(dot(c,vec3(.4,.5,.1))),c,.80)*vec3(1.06,.95,1.);
  float s = lit(wp,normalize(n)), k = max((dot(N,KEY)+.18)/1.18,0.)*mix(.12,1.,s), r = pow(max(dot(N,RIM),0.),1.5), z = max(normalize(n).z,0.), ao = smoothstep(.02,.45,h);
  vec3 L = vec3(1.,.95,.84)*k*2.25 + vec3(.55,.8,.5)*(.13+.10*N.y) + vec3(1.,.78,.42)*r*2.6;
  float g = pow(max(dot(N,normalize(KEY+vec3(0,0,1))),0.),26.);
  c = c*L*mix(.35,1.,ao) + vec3(1.,.95,.8)*g*.10*h*s; c *= mix(.5,1.,smoothstep(0.,.5,z));
  o = vec4(film(c)*alpha, alpha);
}`;
const DEPTH_FS = `#version 300 es
precision mediump float; void main(){}`;

const LEAF_VS = HEAD + PROJ + `
in vec2 uv; in vec4 a0, a1, a2, a3, a4, a5; // place+size, turn, length width bend cup, picture twist blur alpha, tint white, curl ruffle outline
uniform vec4 lamp; uniform float shadowing; out vec2 t; out vec3 n, tu, tv, wp; flat out vec4 k, tint; flat out float cell;
float side(float v, vec2 p){ float m = p.x/(p.x+p.y); return pow(v+.004,p.x)*pow(max(1.-v,0.),p.y)/(pow(m,p.x)*pow(1.-m,p.y)); }
void main(){
  float v = clamp(uv.y,.004,.996), u = uv.x, len = a2.x, cup = a2.w, seed = fract(a3.x)*37.; vec2 c = vec2(0); float dt = v/9.;
  for(int i=0;i<9;i++){ float s = (float(i)+.5)*dt, a = a2.z*s + a5.x*s*s*s; c += vec2(cos(a),sin(a))*dt; } // the middle line
  float a = a2.z*v + a5.x*v*v*v, tw = a3.y*v; vec3 T = vec3(0,cos(a),sin(a)), N0 = vec3(0,-sin(a),cos(a)), X = vec3(cos(tw),0,0)+N0*sin(tw); N0 = N0*cos(tw)-vec3(sin(tw),0,0);
  float w = a2.y*.5*side(v,a5.zw), dw = (a2.y*.5*side(min(v+.01,.998),a5.zw)-w)/.01, wave = sin(v*9.+seed)+.5*sin(v*21.+seed*3.), dwave = 9.*cos(v*9.+seed)+10.5*cos(v*21.+seed*3.);
  float b = cup*(u*u-.3) + a5.y*u*u*u*wave + a5.y*.5*u*u*cos(v*7.+seed*2.), bu = 2.*cup*u + 3.*a5.y*u*u*wave + a5.y*u*cos(v*7.+seed*2.);
  vec3 P = vec3(0,c*len) + X*u*w + N0*b*w, U = X+N0*bu, V = T*len + X*u*dw + N0*(b*dw + w*a5.y*u*u*u*dwave + u*w*a3.y);
  n = turn(a1,normalize(cross(U,V))); tu = turn(a1,normalize(U)); tv = turn(a1,normalize(V)); t = vec2(u,v); k = a3; cell = floor(a3.x); tint = a4;
  wp = vec3(a0.x,-a0.y,a0.z) + turn(a1,P)*a0.w;
  if(shadowing > .5){ vec3 d = (wp-lamp.xyz)/lamp.w; gl_Position = vec4(dot(d,LU),dot(d,LV),-dot(d,KEY),1.); } else gl_Position = proj(wp);
}`;
const LEAF_FS = HEAD + TONE + SHADE + `
in vec2 t; in vec3 n, tu, tv, wp; flat in vec4 k, tint; flat in float cell; uniform sampler2DArray skin, relief; out vec4 o;
void main(){
  vec3 at = vec3(t.x*.49+.5, t.y, cell), c = texture(skin,at,k.z*3.).rgb, r = texture(relief,at,k.z*2.).rgb; c = pow(c,vec3(2.2));
  c = mix(c, vec3(pow(dot(c,vec3(.45,.45,.1)),.8)*1.5), tint.a)*tint.rgb;
  float face = gl_FrontFacing ? 1. : -1.; vec3 N = normalize(n); N = normalize(N - (tu*(r.r-.502)*2.6 + tv*(r.g-.502)*2.0)*(face > 0. ? 1. : .7))*face;
  float s = k.z > .01 ? 1. : lit(wp,normalize(n)*face), nl = dot(N,KEY), d = max((nl+.16)/1.16,0.)*mix(.06,1.,s), thru = max(-nl+.10,0.)*r.b*mix(.10,1.,s), rim = pow(max(dot(N,RIM),0.),1.6);
  float ao = mix(.26,1.,smoothstep(0.,.50,t.y))*(1.-.18*t.x*t.x), sheen = pow(1.-abs(N.z),3.), top = max(c.r,max(c.g,c.b))+.03; vec3 deep = c*c/top; // light through a petal comes out richer
  vec3 x = c*(vec3(1.,.95,.86)*d*2.15 + vec3(.62,.74,.60)*(.25+.15*N.y)*ao + vec3(1.,.80,.50)*rim*.85*ao) + deep*vec3(1.,.93,.78)*thru*2.7;
  x += c*sheen*.30*ao + vec3(1.,.96,.88)*pow(max(dot(N,normalize(KEY+vec3(0,0,1))),0.),34.)*.13*s; x *= mix(.62,1.,ao);
  float a = k.w; if(k.z > .01){ float e = min(1.-abs(t.x), min(t.y,1.-t.y)*3.); a *= smoothstep(0.,k.z,e); }
  if(a < .004) discard; o = vec4(film(x)*a, a);
}`;

const FORM_VS = HEAD + PROJ + `
in vec3 pos, nor; in vec2 uv; uniform vec4 q, at, lamp; uniform vec3 size; uniform float kind, level, time, shadowing, flip; out vec3 n, wp, lp; out vec2 t;
float bowl(float y){ y = clamp(y,0.,1.); return .955*pow(clamp(1.-pow(1.-y/.62,2.)*step(y,.62)*.93,0.,1.),.5)*mix(1.,.985,smoothstep(.62,1.,y)); }
void main(){
  vec3 p = pos, m = nor; t = uv;
  if(kind > 3.5 && kind < 4.5){ float y = mix(0.,level,uv.y), r = bowl(y); if(uv.x > 1.5){ y = level + sin(pos.x*9.+time*3.)*.004+sin(pos.z*11.-time*2.3)*.004; r = bowl(level)*length(pos.xz); m = vec3(0,1,0); } else { float e = .01; m = normalize(vec3(pos.x, -(bowl(y+e)-bowl(y-e))/(2.*e)/1.05, pos.z)); } vec2 d = length(pos.xz) > .001 ? normalize(pos.xz) : vec2(0); p = vec3(d.x*r*.93, .13+y*1.03, d.y*r*.93); }
  if(kind > 4.5 && kind < 5.5){ float y = pos.y, r = 1.+.16*sin(y*17.+time*21.+pos.x)+.10*sin(y*41.+time*33.); p = vec3(pos.x*r,pos.y,pos.z*r); }
  lp = p; p *= size; m = normalize(m/size); p = turn(q,p); n = turn(q,m); wp = vec3(at.x,-at.y,at.z)+p*at.w;
  if(flip > 0.){ wp.y = -2.*flip-wp.y; n.y = -n.y; }
  if(shadowing > .5){ vec3 d = (wp-lamp.xyz)/lamp.w; gl_Position = vec4(dot(d,LU),dot(d,LV),-dot(d,KEY),1.); } else gl_Position = proj(wp);
}`;
// kind: 1 painted tin, 2 brass, 3 glass, 4 tea, 5 falling water, 6 inside of the tin
const FORM_FS = HEAD + TONE + SHADE + ENV + `
in vec3 n, wp, lp; in vec2 t; uniform float kind, alpha, swap, level, flip, ground, pale, back, from; uniform vec3 tone; uniform sampler2D labelA, labelB; uniform vec4 q; out vec4 o;
void main(){
  float face = gl_FrontFacing == (flip <= 0.) ? 1. : -1.; vec3 N = normalize(n)*face, R = reflect(vec3(0,0,-1),N); float nv = clamp(N.z,0.,1.), fr = pow(1.-nv,4.), a = alpha; vec3 x;
  if(kind < 1.5 || kind > 5.5){
    vec3 c; if(kind > 5.5) c = vec3(.030,.026,.018); else {
      float turnd = mod(t.x*6.28319+from,6.28319)-3.14159; vec3 A = texture(labelA,t).rgb, B = texture(labelB,t).rgb; c = pow(mix(A,B,smoothstep(-.02,.02,swap-(3.14159-turnd))),vec3(2.2)); }
    float s = lit(wp,N), d = max((dot(N,KEY)+.25)/1.25,0.)*mix(.25,1.,s);
    x = c*(vec3(1.,.96,.88)*d*1.75 + vec3(.55,.66,.55)*(.24+.10*N.y) + vec3(1.,.8,.5)*pow(max(dot(N,RIM),0.),1.5)*1.2) + room(R,.30)*(.055+.35*fr)*(kind > 5.5 ? .1 : 1.);
  } else if(kind < 2.5){
    float s = lit(wp,N), brush = .92+.08*sin(atan(lp.z,lp.x)*160.); vec3 c = pow(tone,vec3(2.2));
    x = c*(room(R,.20)*1.05*brush + vec3(1.,.95,.86)*max(dot(N,KEY),0.)*mix(.3,1.,s)*.85 + .16+.12*N.y);
  } else if(kind < 3.5){ // glass: nearly nothing in the middle, a dark seam and the window at the edges
    float e = pow(1.-nv,3.2); vec3 w = room(R,.05); float l = dot(w,vec3(.33)); vec3 seam = mix(vec3(.60,.66,.52),vec3(.17,.30,.20),pale);
    a = clamp(e*.60+.022,0.,1.); vec3 c = seam*a*(face > 0. ? 1. : .8); float hl = clamp(l*.42,0.,1.)*(face > 0. ? .95 : .35); c = c*(1.-hl)+vec3(1.,.99,.94)*hl; a = a+hl*(1.-a); o = vec4(c,a)*alpha; return;
  } else if(kind < 4.5){
    float top = step(1.5,t.x), y = lp.y; vec3 deep = pow(tone,vec3(1.35)), c = mix(deep,tone,smoothstep(.1,.95,nv)); c = mix(c, tone*1.18+.05, (1.-top)*smoothstep(.55,.0,y/(.13+level))*.55);
    c = mix(c, tone*1.10+vec3(.07,.06,.03), top); a = back > .5 ? .74 : mix(mix(.62,.30,nv), .40, top); vec3 w = room(R,.08); float l = dot(w,vec3(.33))*mix(.10,.32,top); c = c*(1.-l)+vec3(1.,.97,.86)*l; a = min(a+l,1.);
    o = vec4(c*a,a)*alpha; return;
  } else { float e = pow(1.-nv,1.6); vec3 w = room(R,.12); float l = clamp(dot(w,vec3(.33))*.5+.25*nv,0.,1.); vec3 seam = vec3(.36,.52,.42); a = clamp(e*.6+.12,0.,1.); vec3 c = seam*a*(1.-l)+vec3(1.)*l; a = a+l*(1.-a); o = vec4(c,a)*alpha; return; }
  if(flip > 0.) a *= .30*exp(-(-wp.y-ground)/70.*1.0)*step(ground,-wp.y);
  o = vec4(film(x)*a, a);
}`;

const SPOT_VS = HEAD + PROJ + `
in vec2 uv; in vec4 a0, a1, a2; out vec2 t; flat out vec4 c; flat out vec2 k;
void main(){ t = uv*2.-1.; t.x = uv.x; t.y = uv.y*2.-1.; c = a1; k = a2.xy; gl_Position = proj(vec3(a0.x+t.x*a0.z, -a0.y+t.y*a0.w, a2.z)); }`;
// k.x: 0 soft shadow, 1 soft light, 2 bubble, 3 ripple
const SPOT_FS = HEAD + `
in vec2 t; flat in vec4 c; flat in vec2 k; out vec4 o;
void main(){
  float r = length(t); if(r > 1.) discard;
  if(k.x > 2.5){ float g = smoothstep(.70,.88,r)*(1.-smoothstep(.90,1.,r)); o = vec4(c.rgb,1.)*g*c.a; return; } // a ripple
  if(k.x < 1.5){ float f = pow(1.-r,2.)*(1.+2.*r); o = vec4(c.rgb*c.a*f, c.a*f*(k.x < .5 ? 1. : k.y)); return; }
  float z = sqrt(max(1.-r*r,0.)), blur = k.y, w = max(fwidth(r)*1.2, blur); float ring = smoothstep(.70-blur,.93,r)*(1.-smoothstep(1.-w,1.,r));
  float hot = exp(-pow(length((t-vec2(-.38,.42))/vec2(.24,.16)),2.)), low = exp(-pow((r-.76)/.10,2.))*smoothstep(-.2,.9,dot(normalize(t+1e-4),vec2(.62,-.78)));
  vec3 x = c.rgb*ring*.72 + vec3(1.,.96,.84)*hot*(1.-blur) + vec3(1.,.82,.42)*low*.85; float a = clamp(ring*.40+hot*.9*(1.-blur)+low*.35+.05*z*z,0.,1.)*(1.-smoothstep(1.-w,1.,r)); o = vec4(min(x,vec3(1.))*c.a, a*c.a);
}`;

const PATCH_VS = `#version 300 es
precision highp float; in vec4 p; uniform vec2 view; out vec2 t; void main(){ t = p.zw; gl_Position = vec4(p.x/view.x*2.-1., 1.-p.y/view.y*2., 0., 1.); }`;
// a still photograph that moves: the same picture slides along in two copies that take turns
const PATCH_FS = `#version 300 es
precision highp float; in vec2 t; uniform sampler2D pic, veil; uniform float time, alpha, kind; out vec4 o;
void main(){
  vec4 c; float m = texture(veil,t).r;
  if(kind < .5){ float p = fract(time*.085), q = fract(p+.5), sway = sin(t.y*7.+time*.55)*.010+sin(t.y*15.-time*.4)*.004;
    vec2 d = vec2(sway, .125); c = mix(texture(pic, t+d*(p-.5)), texture(pic, t+d*(q-.5)), abs(2.*p-1.)); }
  else { float p = fract(time*1.15), q = fract(p+.5), wob = sin(t.y*30.-time*13.)*.05; c = mix(texture(pic, vec2(t.x+wob, t.y-.16*(p-.5))), texture(pic, vec2(t.x+wob, t.y-.16*(q-.5))), abs(2.*p-1.)); }
  o = vec4(c.rgb,1.)*m*alpha;
}`;

const CELLS = 9, CW = 192, CH = 512, STRIDE = 24, MAX = 330;

class Scene {
  constructor(canvas) {
    this.c = canvas; this.solid = []; this.haze = []; this.balls = []; this.spots = []; this.patches = []; this.forms = []; this.pics = {}; this.labels = [null, null];
    this.data = new Float32Array(STRIDE * MAX); this.spotData = new Float32Array(12 * 140); this.ready = false; this.lamp = null; this.time = 0; this.blank = 0;
  }
  async init(step = () => { }) {
    const gl = this.gl = this.c.getContext('webgl2', { alpha: true, antialias: true, depth: true, powerPreference: 'high-performance' }); if (!gl) throw 0;
    this.c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ready = false; }); this.c.addEventListener('webglcontextrestored', () => this.build());
    const [ball, skin, relief] = await Promise.all(['ball', 'petal', 'relief'].map(n => this.fetch(`img/${n}.webp`).then(b => { step(); return b; })));
    const cut = (img, n, f) => Promise.all(Array.from({ length: n }, (_, i) => createImageBitmap(img, ...f(i))));
    this.faces = await cut(ball, 6, i => [i % 3 * 512, (i / 3 | 0) * 512, 512, 512]);
    this.skins = await cut(skin, CELLS, i => [i * CW, 0, CW, CH]); this.reliefs = await cut(relief, CELLS, i => [i * CW, 0, CW, CH]);
    [ball, skin, relief].forEach(b => b.close?.()); this.build();
  }
  async fetch(url) {
    const r = await fetch(url); if (!r.ok) throw 0; const b = await r.blob();
    try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { return createImageBitmap(b); }
  }
  // a picture loaded when it is first asked for
  pic(name) { if (!this.pics[name]) { const p = this.pics[name] = { tex: null, img: null }; this.fetch(`img/${name}.webp`).then(i => { p.img = i; if (this.ready) this.upload(p); }).catch(() => { }); } return this.pics[name].tex; }
  upload(p) { const gl = this.gl; p.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.img); this.soft(gl.TEXTURE_2D, false); }
  soft(t, mips) { const gl = this.gl; if (mips) gl.generateMipmap(t); gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(t, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(t, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  label(i, canvas) { // the tin's wrapper, drawn on a canvas by the shop
    this.labels[i] = canvas; if (!this.ready) return; const gl = this.gl; gl.activeTexture(gl.TEXTURE4 + i); gl.bindTexture(gl.TEXTURE_2D, this.labelTex[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); this.soft(gl.TEXTURE_2D, true); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  build() {
    const gl = this.gl; this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u };
    };
    this.P = { ball: prog(BALL_VS, BALL_FS), leaf: prog(LEAF_VS, LEAF_FS), leafDark: prog(LEAF_VS, DEPTH_FS), form: prog(FORM_VS, FORM_FS), formDark: prog(FORM_VS, DEPTH_FS), spot: prog(SPOT_VS, SPOT_FS), patch: prog(PATCH_VS, PATCH_FS) };
    const at = (p, name, n, stride, off, div) => { const a = gl.getAttribLocation(p.p, name); if (a < 0) return; gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, stride, off); if (div) gl.vertexAttribDivisor(a, 1); };
    const mesh = (verts, idx) => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); return { vao, n: idx.length }; };
    const net = (nu, nv, k = 0) => { const ix = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k + j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } return ix; };
    const grid = (nu, nv, f) => { const a = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) a.push(...f(i / nu, j / nv)); return mesh(a, net(nu, nv)); };
    const sphere = (nu, nv) => { const m = grid(nu, nv, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI; return [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)]; }); at(this.P.ball, 'dir', 3, 0, 0); return m; };
    this.sphere = sphere(180, 110); this.bead = sphere(72, 44);
    // petals: one strip, drawn many times
    const strip = p => { const m = grid(8, 26, (u, v) => [u * 2 - 1, v]); at(p, 'uv', 2, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); for (let i = 0; i < 6; i++) at(p, 'a' + i, 4, STRIDE * 4, i * 16, 1); return m; };
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); this.leaf = strip(this.P.leaf); this.leafDark = strip(this.P.leafDark);
    this.slot = [0, 1, 2, 3, 4, 5].map(i => gl.getAttribLocation(this.P.leaf.p, 'a' + i));
    // turned shapes: a list of [radius, height, texture height], split wherever an edge is sharp
    const lathe = (parts, nu = 72) => {
      const a = [], ix = []; let k = 0;
      for (const pts of parts) {
        pts.forEach((p, j) => { const q = pts[Math.max(j - 1, 0)], r = pts[Math.min(j + 1, pts.length - 1)], dr = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dr, dy) || 1; for (let i = 0; i <= nu; i++) { const t = i / nu * Math.PI * 2 - Math.PI, s = Math.sin(t), c = Math.cos(t); a.push(p[0] * s, p[1], p[0] * c, dy / l * s, -dr / l, dy / l * c, p[3] ?? i / nu, p[2] ?? 0); } });
        ix.push(...net(nu, pts.length - 1, k)); k += pts.length * (nu + 1);
      }
      const m = mesh(a, ix); at(this.P.form, 'pos', 3, 32, 0); at(this.P.form, 'nor', 3, 32, 12); at(this.P.form, 'uv', 2, 32, 24); return m;
    };
    const arc = (r, y, e, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = mix(a, b, i / n); return [r + Math.cos(t) * e, y + Math.sin(t) * e]; });
    const curve = (p, k = 6) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, p.length - 1)]; for (let j = 0; j < k; j++) { const t = j / k; o.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } } o.push(p[p.length - 1]); return o; };
    const inside = y => .955 * Math.sqrt(clamp(1 - (y < .62 ? Math.pow(1 - y / .62, 2) * .93 : 0))) * mix(1, .985, clamp((y - .62) / .38)) * .945; // the same as bowl() in the shader
    const v = p => p.map(q => [q[0], q[1], 1 - clamp((q[1] + 1) / 2)]), H = Math.PI / 2;
    this.shape = {
      tin: lathe([v([[0, -1], [.90, -1]]), v([...arc(.94, -.94, .06, -H, 0), [1, -.5], [1, 0], [1, .5], [1, .985]]), v([[1, .985], [.965, 1]])]),
      hollow: lathe([[[.965, 1], [.955, .4], [.955, -.92]], [[.955, -.92], [0, -.92]]]),
      lid: lathe([[[1.022, 0], [1.03, .015], [1.03, .34]], [...arc(.965, .345, .065, 0, H), [.80, .418], [.4, .43], [0, .434]], [[0, .02], [1.02, .02]]]),
      cord: lathe([arc(1.012, 0, .026, -Math.PI, Math.PI, 10)], 96),
      bowl: lathe([[[0, 0], [.40, 0]], curve([[.40, 0], [.445, .012], [.47, .045], [.61, .11], [.79, .265], [.91, .46], [.975, .67], [.995, .86], [.992, 1.03], [.982, 1.20]]), arc(.962, 1.200, .020, 0, Math.PI, 8), [...Array.from({ length: 29 }, (_, i) => { const y = 1.03 * Math.pow(1 - i / 28, 1.6); return [inside(y), .125 + y * 1.04]; }), [0, .12]]], 128),
      tea: lathe([[[0, 0, 0], ...Array.from({ length: 29 }, (_, i) => [1, 0, Math.pow(i / 28, 1.6)])], Array.from({ length: 8 }, (_, i) => [1 - i / 7, 0, 1, 2])], 128),
      water: lathe([Array.from({ length: 41 }, (_, i) => [1, i / 40, i / 40])], 24)
    };
    // soft round spots
    this.spotMesh = grid(1, 1, (u, w) => [u * 2 - 1, w]); at(this.P.spot, 'uv', 2, 0, 0); this.spotBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.spotBuf); gl.bufferData(gl.ARRAY_BUFFER, this.spotData.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) at(this.P.spot, 'a' + i, 4, 48, i * 16, 1);
    this.patchVao = gl.createVertexArray(); gl.bindVertexArray(this.patchVao); this.patchBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.patchBuf); gl.bufferData(gl.ARRAY_BUFFER, 4096, gl.DYNAMIC_DRAW); at(this.P.patch, 'p', 4, 0, 0); gl.bindVertexArray(null);
    // pictures
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, gl.createTexture()); this.faces.forEach((f, i) => gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f)); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    [this.skins, this.reliefs].forEach((set, k) => { gl.activeTexture(gl.TEXTURE1 + k); gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 6, gl.RGBA8, CW, CH, CELLS); set.forEach((b, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, CW, CH, 1, gl.RGBA, gl.UNSIGNED_BYTE, b)); this.soft(gl.TEXTURE_2D_ARRAY, true); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); });
    // the shadow picture, seen from the lamp
    gl.activeTexture(gl.TEXTURE3); const dark = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, dark); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1024, 1024); for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, w);
    this.darkRoom = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.darkRoom); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dark, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.labelTex = [gl.createTexture(), gl.createTexture()];
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); this.ready = true;
    this.labels.forEach((c, i) => c && this.label(i, c)); for (const n in this.pics) if (this.pics[n].img) this.upload(this.pics[n]);
  }
  size(w, h, d) { this.w = w; this.h = h; const W = Math.round(w * d), H = Math.round(h * d); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } }

  // ---------- what to draw this time
  add(o) { if (this.solid.length + this.haze.length < MAX && (o.a ?? 1) > .004 && o.s > .3) (o.soft ? this.haze : this.solid).push(o); }
  ball(o) { if (o.r > .5 && (o.a ?? 1) > .004) this.balls.push(o); }
  spot(o) { if (this.spots.length < 140 && o.a > .004) this.spots.push(o); }
  patch(o) { this.patches.push(o); }
  form(o) { if ((o.a ?? 1) > .004) this.forms.push(o); }

  fill(list, off) { const d = this.data; let k = off * STRIDE; for (const o of list) { const t = o.tint; d[k] = o.x; d[k + 1] = o.y; d[k + 2] = o.z || 0; d[k + 3] = o.s; d.set(o.q, k + 4); d[k + 8] = o.len; d[k + 9] = o.wid; d[k + 10] = o.bend; d[k + 11] = o.cup || 0; d[k + 12] = o.cell + (o.seed || 0) * .99; d[k + 13] = o.twist || 0; d[k + 14] = o.soft || 0; d[k + 15] = o.a ?? 1; d[k + 16] = t ? t[0] : 1; d[k + 17] = t ? t[1] : 1; d[k + 18] = t ? t[2] : 1; d[k + 19] = o.white || 0; d[k + 20] = o.curl || 0; d[k + 21] = o.ruf || 0; d[k + 22] = o.p1 || .55; d[k + 23] = o.p2 || .72; k += STRIDE; } }
  drawForm(o, dark, flip = 0, back = 0) {
    const gl = this.gl, P = dark ? this.P.formDark : this.P.form, u = P.u, m = this.shape[o.shape], s = o.size || [1, 1, 1]; gl.useProgram(P.p);
    gl.uniform2f(u.view, this.w, this.h); gl.uniform2fv(u.eye, this.at); gl.uniform4fv(u.q, o.q); gl.uniform4f(u.at, o.x, o.y, o.z || 0, o.r); gl.uniform3f(u.size, s[0], s[1], s[2]); gl.uniform1f(u.kind, o.kind); gl.uniform1f(u.level, o.level ?? 1); gl.uniform1f(u.time, this.time); gl.uniform1f(u.shadowing, dark ? 1 : 0); gl.uniform1f(u.flip, flip); const L = this.lamp; gl.uniform4f(u.lamp, L ? L.x : 0, L ? -L.y : 0, L ? L.z || 0 : 0, L ? L.r : 0);
    if (!dark) { gl.uniform1f(u.alpha, o.a ?? 1); gl.uniform1f(u.swap, o.swap ?? -9); gl.uniform1f(u.from, o.from || 0); gl.uniform1f(u.ground, flip); gl.uniform1f(u.pale, o.pale || 0); gl.uniform1f(u.back, back); gl.uniform3fv(u.tone, o.tone || [1, 1, 1]); gl.uniform1i(u.dark, 3); gl.uniform1i(u.labelA, 4); gl.uniform1i(u.labelB, 5); }
    gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
  }
  drawSpots(list) {
    if (!list.length) return; const gl = this.gl, d = this.spotData, u = this.P.spot.u; let k = 0; for (const o of list) { d.set([o.x, o.y, o.w, o.h ?? o.w, ...(o.c || [0, 0, 0]), o.a, o.kind || 0, o.k || 0, o.z || 0, 0], k); k += 12; }
    gl.useProgram(this.P.spot.p); gl.uniform2f(u.view, this.w, this.h); gl.uniform2fv(u.eye, this.at); gl.bindVertexArray(this.spotMesh.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.spotBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, k); gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, list.length);
  }
  draw() {
    const gl = this.gl; if (!this.ready) return this.clear(); const n = this.solid.length, m = this.haze.length, any = n + m + this.balls.length + this.spots.length + this.patches.length + this.forms.length;
    if (!any) { if (!this.blank) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.blank = 1; } return; } this.blank = 0; this.at = this.eye || [this.w / 2, this.h / 2];
    this.haze.sort((a, b) => a.z - b.z); this.fill(this.solid, 0); this.fill(this.haze, n);
    if (n + m) { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, (n + m) * STRIDE); }
    const L = this.lamp, lamp = u => gl.uniform4f(u, L ? L.x : 0, L ? -L.y : 0, L ? L.z || 0 : 0, L ? L.r : 0), opaque = this.forms.filter(o => o.kind < 2.5 || o.kind > 5.5), clear = this.forms.filter(o => o.kind > 2.5 && o.kind < 5.5);
    gl.depthMask(true);
    if (L) { // shadows first
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.darkRoom); gl.viewport(0, 0, 1024, 1024); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND);
      if (n) { gl.useProgram(this.P.leafDark.p); lamp(this.P.leafDark.u.lamp); gl.uniform1f(this.P.leafDark.u.shadowing, 1); gl.bindVertexArray(this.leafDark.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.leafDark.n, gl.UNSIGNED_SHORT, 0, n); }
      opaque.forEach(o => this.drawForm(o, true)); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, this.c.width, this.c.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (this.patches.length) { // living photographs lie under everything
      const u = this.P.patch.u; gl.useProgram(this.P.patch.p); gl.disable(gl.DEPTH_TEST); gl.uniform2f(u.view, this.w, this.h); gl.uniform1i(u.pic, 6); gl.uniform1i(u.veil, 7); gl.uniform1f(u.time, this.time); gl.bindVertexArray(this.patchVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.patchBuf);
      for (const o of this.patches) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, o.veil); gl.uniform1f(u.alpha, o.a); gl.uniform1f(u.kind, o.kind || 0); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(o.p)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, o.p.length / 4); }
      gl.enable(gl.DEPTH_TEST);
    }
    gl.depthMask(false); this.drawSpots(this.spots.filter(o => (o.kind || 0) < 2)); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); for (const k of [3, 4]) for (const o of clear) if (o.kind === k) this.drawForm(o, false, 0, 1); gl.disable(gl.CULL_FACE); gl.depthMask(true);
    for (const o of opaque) if (o.flip) { gl.depthMask(false); this.drawForm(o, false, o.flip); gl.depthMask(true); }
    if (this.balls.length) {
      const u = this.P.ball.u; gl.useProgram(this.P.ball.p); gl.uniform2f(u.view, this.w, this.h); gl.uniform2fv(u.eye, this.at); gl.uniform1i(u.bark, 0); gl.uniform1i(u.dark, 3); lamp(u.lamp); gl.uniform3f(u.aim, 0, 0, 0); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      for (const b of this.balls) { const s = b.r > 60 ? this.sphere : this.bead; gl.uniform4fv(u.q, b.q); gl.uniform4f(u.at, b.x, b.y, b.z || 0, b.r); gl.uniform1f(u.alpha, b.a ?? 1); gl.uniform1f(u.near, b.near || 0); gl.bindVertexArray(s.vao); gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0); } gl.disable(gl.CULL_FACE);
    }
    opaque.forEach(o => this.drawForm(o));
    const leaves = () => { const u = this.P.leaf.u; gl.useProgram(this.P.leaf.p); gl.uniform2f(u.view, this.w, this.h); gl.uniform2fv(u.eye, this.at); gl.uniform1i(u.skin, 1); gl.uniform1i(u.relief, 2); gl.uniform1i(u.dark, 3); lamp(u.lamp); gl.uniform1f(u.shadowing, 0); gl.bindVertexArray(this.leaf.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); };
    if (n) { leaves(); gl.drawElementsInstanced(gl.TRIANGLES, this.leaf.n, gl.UNSIGNED_SHORT, 0, n); }
    gl.depthMask(false);
    if (clear.length) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); for (const k of [5, 4, 3]) for (const o of clear) if (o.kind === k) this.drawForm(o); gl.disable(gl.CULL_FACE); }
    if (m) { leaves(); const to = o => this.slot.forEach((a, i) => gl.vertexAttribPointer(a, 4, gl.FLOAT, false, STRIDE * 4, o * STRIDE * 4 + i * 16)); to(n); gl.drawElementsInstanced(gl.TRIANGLES, this.leaf.n, gl.UNSIGNED_SHORT, 0, m); to(0); }
    this.drawSpots(this.spots.filter(o => o.kind >= 2)); gl.depthMask(true); this.clear();
  }
  clear() { for (const l of [this.solid, this.haze, this.balls, this.spots, this.patches, this.forms]) l.length = 0; this.lamp = this.eye = null; }
}

// ---------- the flower hidden in the ball
// k 0 tea leaves, 1 amaranth, 2 calendula. e: how high a leaf stands when open; f: how far a petal leans out
const PARTS = [];
[[19, -.14, 2.5, .37], [17, .05, 2.24, .35], [15, .20, 1.92, .32], [12, .30, 1.50, .28]].forEach(([n, e, l, w], ring) => { for (let i = 0; i < n; i++) PARTS.push({ k: 0, ring, az: (i + ring * .5) / n * 6.2832 + (rnd() - .5) * .07, e: e + (rnd() - .5) * .05, len: l * (.84 + rnd() * .22), wid: w * (.9 + rnd() * .2), cell: (i + ring) % 3 ? 4 : 5, r: rnd() }); });
[[8, 1.04, .94, .42], [11, 1.26, 1.10, .45], [13, 1.48, 1.20, .46]].forEach(([n, f, l, w], ring) => { for (let i = 0; i < n; i++) PARTS.push({ k: 1, ring, az: (i + ring * .5) / n * 6.2832 + (rnd() - .5) * .10, f: f - (i & 1) * .07 + rnd() * .05, len: l * (.92 + rnd() * .14), wid: w, cell: i % 2, r: rnd() }); });
[[5, .05, .47, .20], [6, .17, .56, .24], [9, .42, .70, .25], [12, .72, .84, .26], [14, 1.00, .94, .27]].forEach(([n, f, l, w], ring) => { for (let i = 0; i < n; i++) PARTS.push({ k: 2, ring, az: (i + ring * .5) / n * 6.2832 + (rnd() - .5) * .16, f: f - (i & 1) * .08 + rnd() * .06, len: l * (.9 + rnd() * .18), wid: w, cell: 2 + i % 2, r: rnd() }); });

for (let i = 0; i < 7; i++) PARTS.push({ k: 3, ring: 0, az: i / 7 * 6.2832 + .3, f: .20 + (i & 1) * .08, len: .98, wid: .20, cell: 4 + (i & 1), r: rnd() }); // small leaves that hold the flower

// open: 0 leaves hug the ball, 1 spread; sep: how far the layers stand apart; grow: size of the flower
function bouquet(sc, { x, y, z = 0, r, g, open, sep = 0, grow, a = 1, kinds }) {
  for (const p of PARTS) {
    const c = Math.cos(p.az), s = Math.sin(p.az); let pos, q, len, bend, wid = p.wid, cup, curl, ruf, tint, p1, p2;
    if (p.k === 0) {
      const o = ease(open * 1.45 - (3 - p.ring) * .09 - p.r * .08), e = mix(0, p.e + sep * (.8 + p.ring * .12), o), Y = [c * Math.cos(e), Math.sin(e), s * Math.cos(e)], U = [-Y[1] * c, Math.cos(e), -Y[1] * s], hug = 1.075 + p.ring * .03, long = p.len * mix(p.ring === 0 ? 1.18 : 1.06, .82 + .08 * sep, o);
      q = Q.basis(Y, U); len = long; bend = mix(long / 1.10, .22 + p.r * .14 + sep * .38, o); curl = (.34 - p.ring * .09) * o; ruf = .10 * o; cup = mix(-.5, -.34, o); p1 = .62; p2 = .84;
      pos = [c * .06 * o, mix(-1.03 * hug, -.74 + p.ring * .075, o) - sep * 1.95, s * .06 * o]; wid *= mix(1.25, 1.06, o) * ease(open * 9 + .02);
      const dry = 1 - ease(open * 2.6 - .12); tint = [mix(1, 1.55, dry), mix(1, 1.02, dry), mix(1, .92, dry)]; // dry and golden while wrapped, green once it opens
    } else if (p.k === 3) {
      if (open < .3) continue; const o = ease((open - .3) / .4), Y = [c * Math.sin(p.f), Math.cos(p.f), s * Math.sin(p.f)]; q = Q.basis(Y, [-c, .2, -s]); len = p.len * o; bend = -.5; curl = -.3; cup = .6; ruf = .05; p1 = .5; p2 = .8; pos = [c * .05, -.72 - sep * 1.95, s * .05];
    } else {
      if (grow <= .01) continue; const o = ease(open * 1.45 - .2), f = p.f * mix(.12, 1, o), Y = [c * Math.sin(f), Math.cos(f), s * Math.sin(f)], I = [-c * Math.cos(f), Math.sin(f), -s * Math.cos(f)], am = p.k === 1; q = Q.basis(Y, I);
      len = p.len * mix(.45, 1, o); bend = (am ? .62 : .46) - p.r * .34; curl = am ? -.34 - p.r * .3 : -.20 - p.r * .3; cup = am ? .62 : .72; ruf = am ? .10 : .06; p1 = am ? .72 : .66; p2 = am ? .66 : .74;
      const b = am ? .17 : p.ring ? .06 : .015; pos = [c * b, (am ? mix(.16, .40, sep) - p.ring * .035 : mix(.50, 1.72, sep) - p.ring * .030) - (1 - o) * .42, s * b]; tint = kinds ? kinds[p.k] : am ? null : [1, .76, .55];
    }
    const w = Q.rot(g, pos); sc.add({ x: x + w[0] * r, y: y - w[1] * r, z: z + w[2] * r, s: r * (p.k ? grow : 1), q: Q.mul(g, q), len, wid, bend, cup, curl, ruf, p1, p2, cell: p.cell, seed: p.r, a, tint });
  }
  if (sep > .02) { // the thread
    const w = Q.rot(g, [0, -.30 * sep - .62 * (1 - sep), 0]), R = .74;
    for (let j = 0; j < 2; j++) { const v = [Math.cos(j * 3.1), 0, Math.sin(j * 3.1)], o = Q.rot(g, v.map(e => e * R)); sc.add({ x: x + (w[0] + o[0]) * r, y: y - (w[1] + o[1]) * r, z: z + (w[2] + o[2]) * r, s: r, q: Q.mul(g, Q.basis([-v[2], 0, v[0]], v.map(e => -e))), len: 3.35 * R, wid: .075, bend: 3.35, cup: 1.2, cell: 8, p1: .02, p2: .02, a: a * ease(sep * 3) }); }
  }
  sc.lamp = { x, y: y - r * (sep * -.2), z, r: r * mix(2.9, 3.7, sep) };
}

// ---------- the tin's wrapper: our own drawing, one per flavour, with the ordered number printed on it
const TINS = [
  { name: 'Календула', paint: '#d8760d', ink: '#1a2a12', leaf: '#f6b23e', heart: '#a94e06' },
  { name: 'Амарант', paint: '#961349', ink: '#ffe6ec', leaf: '#d8407f', heart: '#6d0a37' },
  { name: 'Жасмин', paint: '#ebe7d6', ink: '#17331f', leaf: '#ffffff', heart: '#c9ae4a' }];
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
function wrapper(kind, count) {
  const T = TINS[kind], W = 2048, H = 782, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  const font = (w, s) => { x.font = `${w} ${s}px Geologica, Reserve, sans-serif`; }, put = (t, px, y, sp = 0) => { x.letterSpacing = sp + 'px'; x.fillText(t, px + sp / 2, y); };
  const petal = (r0, r1, w) => { x.beginPath(); x.moveTo(0, -r0); x.bezierCurveTo(w, -mix(r0, r1, .30), w * .82, -mix(r0, r1, .78), 0, -r1); x.bezierCurveTo(-w * .82, -mix(r0, r1, .78), -w, -mix(r0, r1, .30), 0, -r0); x.closePath(); };
  const sprig = (px, y, s, flip) => { x.save(); x.translate(px, y); x.scale(s, flip * s); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(10, -30, 0, -62); x.stroke(); for (const [a, h, l] of [[-.85, -14, 34], [.85, -22, 34], [-.7, -36, 28], [.7, -42, 26], [0, -58, 26]]) { x.save(); x.translate(0, h); x.rotate(a); petal(0, l, 7); x.fill(); x.restore(); } x.restore(); };
  x.fillStyle = T.paint; x.fillRect(0, 0, W, H); x.textAlign = 'center';
  // a border of tea sprigs at both rims
  x.fillStyle = x.strokeStyle = T.ink; x.lineWidth = 2.5; x.globalAlpha = .85; const n = 32; for (let i = 0; i < n; i++) sprig((i + .5) * W / n, H - 34, .82, 1);
  x.fillRect(0, H - 30, W, 3); x.fillRect(0, 74, W, 3); x.globalAlpha = 1;
  for (const px of [W / 2]) { // front
    x.save(); x.translate(px, 262); for (const [k, r0, r1, w, off, col] of [[16, 60, 168, 24, 0, T.leaf], [12, 40, 122, 22, .5, T.paint], [9, 16, 80, 17, 0, T.leaf]]) for (let i = 0; i < k; i++) { x.save(); x.rotate((i + off) / k * Math.PI * 2); petal(r0, r1, w); x.fillStyle = col; x.fill(); x.strokeStyle = T.ink; x.lineWidth = 3.2; x.stroke(); x.beginPath(); x.moveTo(0, -mix(r0, r1, .16)); x.lineTo(0, -mix(r0, r1, .66)); x.lineWidth = 1.8; x.stroke(); x.restore(); }
    x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fillStyle = T.heart; x.fill(); x.lineWidth = 3.2; x.stroke(); x.restore();
    x.fillStyle = T.ink; font(600, 118); put('Бутон', px, 556, -5); font(400, 44); put(T.name, px, 614, 0); font(300, 32); put(`${count} ${plural(count, 'бутон', 'бутона', 'бутонов')}, ${count * 9} г`, px, 662, 0);
  }
  for (const px of [0, W]) { x.fillStyle = T.ink; font(300, 104); put('90 °C', px, 250, -4); put('4 мин', px, 372, -4); put('300 мл', px, 494, -4); font(400, 34); put('Залей и подожди.', px, 580, 0); }
  return c;
}
