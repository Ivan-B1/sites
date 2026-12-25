'use strict';
// The box you fill yourself, the words on its lid, and every sound on the page.
{
const KEY = 'facet-box', form = $('#form'), done = $('#done'), cells = $('#cells'), gold = $('#gold'), sum = $('#sum'), cost = $('#cost'), START = [0, 1, 2, 1, 2, 0, 2, 0, 1], PRICE = 270;
const AT = [[318, 640], [565, 683], [812, 723], [262, 818], [514, 870], [777, 914], [195, 1011], [466, 1067], [738, 1113]], WORDS = [['рубин', 'рубина', 'рубинов'], ['изумруд', 'изумруда', 'изумрудов'], ['янтарь', 'янтаря', 'янтарей']];
let kinds = START.slice(), wait = Array(9).fill(0), shut = 0, touched = false;
try { const o = JSON.parse(localStorage[KEY] || '{}'); if (Array.isArray(o.k) && o.k.length === 9 && o.k.every(v => v === 0 || v === 1 || v === 2)) kinds = o.k; if (typeof o.t === 'string') gold.value = o.t.slice(0, 18); } catch { }
const keep = () => { try { localStorage[KEY] = JSON.stringify({ k: kinds, t: gold.value }); } catch { } };
kinds.forEach((k, i) => site.cells.set([k, k, 1], i * 3));
const plural = (n, w) => n + ' ' + w[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 1 : 2];
const buttons = AT.map((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.onclick = () => { touched = true; turn(i, (kinds[i] + 1) % 3); }; cells.append(b); return b; });
const count = () => { const n = [0, 0, 0]; kinds.forEach(k => n[k]++); if (touched) sum.textContent = n.map((v, i) => v ? plural(v, WORDS[i]) : '').filter(Boolean).join(', '); cost.textContent = (9 * PRICE).toLocaleString('ru-RU') + ' ₽'; buttons.forEach((b, i) => b.setAttribute('aria-label', `Место ${i + 1}: ${NAMES[kinds[i]].toLowerCase()}. Сменить вкус`)); };
const turn = (i, k, late = 0) => { if (k === kinds[i]) return; const o = i * 3; site.cells[o] = kinds[i]; site.cells[o + 1] = k; site.cells[o + 2] = 0; wait[i] = late; kinds[i] = k; count(); keep(); setTimeout(() => ting(k * 2 + i % 3), late * 1000); };
$('#fill').innerHTML = '<span>Вся коробка</span>' + NAMES.map((n, i) => `<button type="button" aria-label="Все девять: ${n.toLowerCase()}">${site.paint(i)}</button>`).join('') + `<button type="button">Смесь</button>`;
$$('#fill button').forEach((b, j) => b.onclick = () => { touched = true; const to = j < 3 ? Array(9).fill(j) : START; to.forEach((k, i) => turn(i, k, (i % 3 + Math.floor(i / 3)) * .07)); count(); });

// words for the lid: the stone's drawing and one line of gold
const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 820; const c = cv.getContext('2d');
const letter = () => { const s = gold.value.trim() || 'Фасет'; c.clearRect(0, 0, 1024, 820); c.save(); c.translate(512, 250); c.rotate(Math.PI / 12); c.scale(.92, .92); c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.lineJoin = 'round'; $$('#load path').forEach(p => c.stroke(new Path2D(p.getAttribute('d')))); c.restore(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let z = 190; const f = () => c.font = `${z}px Forum, Lora0, Georgia, serif`; f(); const w = c.measureText(s).width; if (w > 840) { z *= 840 / w; f(); } c.fillText(s, 512, 540); site.sc?.text(cv); };
gold.addEventListener('input', () => { letter(); keep(); site.nudge?.(); });

// a phone keyboard takes half the screen: hold the page's height still and keep the lid in sight
{ let back = 0; const phone = matchMedia('(hover:none) and (max-aspect-ratio:1/1)'); gold.addEventListener('focus', () => { clearTimeout(back); if (!phone.matches || !site.sc) return; root.style.setProperty('--u', $('.pin').clientHeight / 100 + 'px'); site.typing = true; root.classList.add('typing'); layout(); }); gold.addEventListener('blur', () => { if (!site.typing) return; back = setTimeout(() => { site.typing = false; root.classList.remove('typing'); root.style.removeProperty('--u'); layout(); const y = site.S.box.top + site.S.box.h - V; if (Math.abs(scrollY - y) > V * .6) scrollTo(0, y); }, 260); }); gold.addEventListener('keydown', e => { if (e.key === 'Enter' && site.typing) { e.preventDefault(); gold.blur(); } }); }

site.placed = () => { if (!site.typing) form.style.top = ''; const f = getComputedStyle(form); if (!site.typing) site.panel = wide ? 0 : Math.max(form.offsetHeight, 200) + parseFloat(f.bottom || 0) + 4; const r = site.R.box(), k = r[2] / 1024, d = 214 * k; if (site.typing) form.style.top = r[1] + 596 * k + 'px'; buttons.forEach((b, i) => { b.style.cssText = `left:${r[0] + AT[i][0] * k - d / 2}px;top:${r[1] + (AT[i][1] - 6) * k - d / 2}px;width:${d}px;height:${d}px`; }); };
site.open = () => { site.placed(); letter(); document.fonts?.ready.then(letter); };
let was = 0;
site.step = dt => { for (let i = 0; i < 9; i++) { const o = i * 3 + 2; if (wait[i] > 0) { wait[i] -= dt; continue; } if (site.cells[o] < 1) site.cells[o] = Math.min(1, site.cells[o] + dt / .62); } const to = shut; if (site.lid !== to) { site.lid = to > site.lid ? Math.min(to, site.lid + dt * (.35 + site.lid * 1.7)) : Math.max(to, site.lid - dt * 1.25); if (site.lid === 1 && was < 1) thud(); } was = site.lid; site.busy = site.lid !== to || site.cells.some((v, i) => i % 3 === 2 && v < 1); snapAt(); };
form.addEventListener('submit', e => { e.preventDefault(); if (shut) return; shut = 1; wakeSound(); gold.blur(); form.inert = cells.inert = true; form.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }); setTimeout(() => { form.style.visibility = 'hidden'; done.hidden = false; done.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 }); $('#again').focus({ preventScroll: true }); }, calm ? 300 : 1500); if (calm) site.lid = 1; });
$('#again').onclick = () => { shut = 0; done.hidden = true; form.style.visibility = ''; form.inert = cells.inert = false; form.getAnimations().forEach(a => a.cancel()); form.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 }); $('#buy').focus({ preventScroll: true }); };

// ---- sound: glass, a snap, a lid. Heard only while the music is on
let ctx = null, tune = null, on = false, fade = 0; const mus = $('#music');
const wakeSound = site.wake = () => { if (!on) return; try { ctx = ctx || new (self.AudioContext || self.webkitAudioContext)(); ctx.resume?.(); } catch { } };
const env = (g, t, a, v, d) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19]; // the notes the music is written in, from D
const ting = site.ting = i => { if (!on) return; wakeSound(); if (!ctx) return; const t = ctx.currentTime + .01, f = 587.33 * 2 ** (SCALE[i % 9] / 12); for (const [m, v, d] of [[1, .05, 1.5], [2.76, .022, .7], [5.4, .010, .32]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m; env(g, t, .003, v, d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + .1); } };
const noise = (len, hp, lp, v, d) => { if (!on || !ctx) return; const t = ctx.currentTime + .005, n = ctx.sampleRate * len | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), h = ctx.createBiquadFilter(), l = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; h.type = 'highpass'; h.frequency.value = hp; l.type = 'lowpass'; l.frequency.value = lp; env(g, t, .001, v, d); s.connect(h).connect(l).connect(g).connect(ctx.destination); s.start(t); };
const snap = () => { wakeSound(); noise(.05, 1800, 9000, .34, .03); setTimeout(() => noise(.08, 700, 4200, .22, .06), 16); }, thud = () => { wakeSound(); noise(.2, 40, 320, .5, .14); noise(.05, 900, 3000, .08, .03); };
let side = 0; const snapAt = () => { const i = (site.Y - site.S.inside.top) / (site.S.inside.h - V), s = i > .873 && i < 1.4 ? 1 : 0; if (s && !side) snap(); side = s; };
mus.onclick = () => { on = !on; mus.setAttribute('aria-pressed', on); mus.setAttribute('aria-label', on ? 'Выключить музыку' : 'Включить музыку'); wakeSound(); tune = tune || Object.assign(new Audio('audio/velvet.mp3'), { loop: true, volume: 0 }); if (on) tune.play().catch(() => { on = false; mus.setAttribute('aria-pressed', 'false'); }); clearInterval(fade); fade = setInterval(() => { const to = on ? .8 : 0; tune.volume = clamp(tune.volume + Math.sign(to - tune.volume) * .04); if (Math.abs(tune.volume - to) < .05) { tune.volume = to; clearInterval(fade); if (!on) tune.pause(); } }, 40); };
document.addEventListener('visibilitychange', () => { if (!tune || !on) return; document.hidden ? tune.pause() : tune.play().catch(() => { }); });
count(); site.placed();
}
