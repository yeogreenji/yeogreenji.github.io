// Sketch Shorts — turn a short script into a hand-drawn vertical video, entirely in the browser.
(() => {
'use strict';
const W = 1080, H = 1920, FPS = 30;
const PRO_PRODUCT_ID = window.SKETCH_PRO_PRODUCT_ID || 'Es2yvn9PE9OAHYreUaV0Gg==';   // Gumroad product id for the Pro membership
const FREE_EXPORTS_PER_DAY = 3;
const $ = id => document.getElementById(id);
const cv = $('stage'), ctx = cv.getContext('2d');
cv.width = W; cv.height = H;
const gen = rough.generator();
const svgNS = 'http://www.w3.org/2000/svg';
const meas = document.createElementNS(svgNS, 'svg'); meas.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.appendChild(meas);
const measPath = document.createElementNS(svgNS, 'path'); meas.appendChild(measPath);
const pathLen = d => { measPath.setAttribute('d', d); try { return measPath.getTotalLength() || 1; } catch (e) { return 1; } };

const THEMES = {
  paper: {bg: '#f7f1e3', ink: '#1d2a33', accent: '#c2410c', soft: '#55606a', grain: .09},
  white: {bg: '#ffffff', ink: '#16202a', accent: '#2563eb', soft: '#5b6670', grain: .05},
  chalk: {bg: '#1f2d27', ink: '#f2f2ea', accent: '#f2c94c', soft: '#b9c7bf', grain: .14},
  blueprint: {bg: '#16406b', ink: '#eaf3ff', accent: '#ffd166', soft: '#a9c4e4', grain: .12, dark: 1, grid: 'rgba(255,255,255,.10)'},
  notebook: {bg: '#fbfaf5', ink: '#1d2a33', accent: '#d64545', soft: '#5b6670', grain: .06, lines: 1},
  sunset: {bg: '#ffe1c7', ink: '#3b1f2b', accent: '#e4572e', soft: '#7a4b55', grain: .08},
  mint: {bg: '#e6f6ef', ink: '#123b30', accent: '#0f8a68', soft: '#4c6b62', grain: .06},
};
// ---------- doodle icons (drawn in a 300x300 box) ----------
const ICONS = {
  money: g => [g.rectangle(20, 70, 260, 160, {}), g.circle(150, 150, 90, {}), g.path('M150 115 v70 M132 128 q18 -14 36 0 q-36 22 0 44 q18 6 36 -8', {})],
  clock: g => [g.circle(150, 150, 240, {}), g.line(150, 150, 150, 70, {}), g.line(150, 150, 205, 175, {})],
  heart: g => [g.path('M150 250 C40 170 40 60 110 60 C140 60 150 90 150 100 C150 90 160 60 190 60 C260 60 260 170 150 250 Z', {})],
  check: g => [g.rectangle(40, 40, 220, 220, {}), g.linearPath([[85, 155], [135, 205], [225, 95]], {})],
  book: g => [g.path('M150 80 Q90 50 30 70 V250 Q90 230 150 255 Q210 230 270 250 V70 Q210 50 150 80 Z', {}), g.line(150, 80, 150, 255, {})],
  house: g => [g.rectangle(60, 140, 180, 140, {}), g.linearPath([[40, 150], [150, 40], [260, 150]], {}), g.rectangle(130, 200, 40, 80, {})],
  bulb: g => [g.circle(150, 120, 150, {}), g.rectangle(115, 195, 70, 50, {}), g.line(120, 260, 180, 260, {}), g.line(150, 15, 150, -10, {}), g.line(60, 50, 40, 30, {}), g.line(240, 50, 260, 30, {})],
  up: g => [g.linearPath([[30, 250], [110, 170], [160, 210], [260, 80]], {}), g.linearPath([[200, 80], [260, 80], [260, 140]], {})],
  down: g => [g.linearPath([[30, 70], [110, 150], [160, 110], [260, 240]], {}), g.linearPath([[200, 240], [260, 240], [260, 180]], {})],
  star: g => [g.polygon([[150, 20], [185, 110], [280, 115], [205, 175], [235, 270], [150, 215], [65, 270], [95, 175], [20, 115], [115, 110]], {})],
  person: g => [g.circle(150, 70, 90, {}), g.line(150, 115, 150, 210, {}), g.line(150, 210, 100, 290, {}), g.line(150, 210, 200, 290, {}), g.line(150, 145, 80, 190, {}), g.line(150, 145, 220, 190, {})],
  warning: g => [g.polygon([[150, 30], [280, 260], [20, 260]], {}), g.line(150, 100, 150, 185, {}), g.circle(150, 222, 14, {})],
  calendar: g => [g.rectangle(30, 60, 240, 210, {}), g.line(30, 115, 270, 115, {}), g.line(90, 35, 90, 85, {}), g.line(210, 35, 210, 85, {}), g.linearPath([[100, 190], [140, 225], [205, 150]], {})],
};
const KEYWORDS = [
  ['money', /\$|€|£|money|cash|pay|paid|debt|loan|save|saving|budget|price|cost|income|salary|interest|dollar|card/i],
  ['clock', /time|minute|hour|second|fast|slow|late|wait/i],
  ['calendar', /day|week|month|year|daily|weekly|monthly|schedule|plan/i],
  ['heart', /love|like|friend|happy|feel|heart|kind/i],
  ['book', /read|book|learn|study|course|lesson/i],
  ['house', /home|house|rent|room|apartment/i],
  ['bulb', /idea|tip|hack|secret|trick|why|how/i],
  ['up', /grow|more|increase|rise|up|gain|win|better/i],
  ['down', /less|lose|drop|down|fall|decline|worse/i],
  ['warning', /stop|never|don'?t|avoid|mistake|wrong|danger|careful/i],
  ['check', /done|yes|step|rule|habit|check|finish|start/i],
  ['person', /you|people|someone|everyone|me|i /i],
];
const pickIcon = text => (KEYWORDS.find(([, re]) => re.test(text)) || ['star'])[0];

// ---------- script -> scenes ----------
const NUM_RE = /^([^\d\-]*?)(-?\d[\d,]*(?:\.\d+)?)(\s?%|[kKmM]\b)?(.*)$/;
function parse(text, speed) {
  const lines = text.split(/\n/).map(s => s.trim()).filter(Boolean).slice(0, 30);
  const scenes = []; let t = 0;
  lines.forEach((line, i) => {
    let kind = 'text', title = line, num = null;
    if (line.startsWith('#')) { kind = 'title'; title = line.replace(/^#+\s*/, ''); }
    else { const m = line.match(NUM_RE); if (m && m[2].replace(/[,\.]/g, '').length >= 2 && line.indexOf(m[2]) < 4) { kind = 'number'; num = {pre: m[1], val: parseFloat(m[2].replace(/,/g, '')), dec: (m[2].split('.')[1] || '').length, suf: (m[3] || ''), rest: m[4].trim()}; } }
    const words = line.split(/\s+/).length;
    const dur = Math.min(6, Math.max(1.8, 1.0 + words * 0.32)) / speed;
    scenes.push({i, kind, text: title, num, icon: pickIcon(line), t0: t, dur});
    t += dur;
  });
  return {scenes, total: t + 0.6};
}

// ---------- rendering helpers ----------
let seedBase = 7;
function iconPaths(name, seed, theme) {
  const opts = {seed, roughness: 1.5, stroke: theme.ink, strokeWidth: 7};
  const ds = [];
  ICONS[name](new Proxy(gen, {get: (g, k) => (...a) => { const last = a[a.length - 1]; Object.assign(last, opts); return g[k](...a); }}))
    .forEach(dr => gen.toPaths(dr).forEach(p => { if (p.d) ds.push({d: p.d, len: pathLen(p.d), path: new Path2D(p.d)}); }));
  return ds;
}
function drawProgressive(paths, p, color, width) {
  const total = paths.reduce((s, x) => s + x.len, 0); let budget = total * p;
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const x of paths) { if (budget <= 0) break; const seg = Math.min(x.len, budget); ctx.setLineDash([seg, x.len + 10]); ctx.stroke(x.path); budget -= x.len; }
  ctx.setLineDash([]);
}
function wrap(text, font, maxW) {
  ctx.font = font; const words = text.split(/\s+/); const out = []; let cur = '';
  for (const w of words) { const test = cur ? cur + ' ' + w : w; if (ctx.measureText(test).width > maxW && cur) { out.push(cur); cur = w; } else cur = test; }
  if (cur) out.push(cur); return out;
}
function writeText(lines, x, y, lh, font, color, p) {   // "handwriting" reveal, line by line, left to right
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const widths = lines.map(l => ctx.measureText(l).width), total = widths.reduce((a, b) => a + b, 0) || 1;
  let budget = total * p;
  lines.forEach((l, i) => { const w = widths[i], lx = x - w / 2, ly = y + i * lh; const show = Math.max(0, Math.min(w, budget)); budget -= w;
    if (show <= 0) return; ctx.save(); ctx.beginPath(); ctx.rect(lx - 10, ly - lh, show + 20, lh * 1.4); ctx.clip(); ctx.fillText(l, lx, ly); ctx.restore(); });
}
const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const grainCanvas = (() => { const c = document.createElement('canvas'); c.width = 360; c.height = 640; const g = c.getContext('2d'); const im = g.createImageData(360, 640);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return c; })();

// ---------- frame ----------
let PROJ = null;
function build() {
  const theme = THEMES[$('theme').value];
  const speed = parseFloat($('speed').value);
  const {scenes, total} = parse($('script').value, speed);
  scenes.forEach((s, k) => {
    s.iconPaths = s.kind === 'title' ? [] : iconPaths(s.icon, 40 + k * 13, theme);
    s.underline = (() => { const ds = []; gen.toPaths(gen.line(300, 0, 780, 6, {seed: 99 + k, roughness: 2, stroke: theme.accent, strokeWidth: 8})).forEach(p => ds.push({d: p.d, len: pathLen(p.d), path: new Path2D(p.d)})); return ds; })();
  });
  PROJ = {scenes, total, theme, pro: isPro()};
  $('dur').textContent = total.toFixed(1) + ' s · ' + scenes.length + ' scenes';
}
function frame(T) {
  const {scenes, theme, total} = PROJ;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = theme.bg; ctx.fillRect(0, 0, W, H);
  if (theme.grid) { ctx.save(); ctx.strokeStyle = theme.grid; ctx.lineWidth = 2; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } ctx.restore(); }
  if (theme.lines) { ctx.save(); ctx.strokeStyle = 'rgba(80,120,190,.22)'; ctx.lineWidth = 2; for (let y = 140; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } ctx.strokeStyle = 'rgba(214,69,69,.45)'; ctx.beginPath(); ctx.moveTo(110, 0); ctx.lineTo(110, H); ctx.stroke(); ctx.restore(); }
  const s = scenes.find(x => T >= x.t0 && T < x.t0 + x.dur) || scenes[scenes.length - 1];
  if (s) {
    const lt = T - s.t0, p = lt / s.dur, inP = ease(lt / 0.35), outP = T > s.t0 + s.dur - 0.25 && s !== scenes[scenes.length - 1] ? (s.t0 + s.dur - T) / 0.25 : 1;
    const z = 1 + 0.04 * p;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(inP, outP));
    ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2 + (1 - inP) * 40);
    if (s.kind === 'title') {
      const lines = wrap(s.text, '700 150px Caveat', 920);
      writeText(lines, W / 2, 880 - (lines.length - 1) * 80, 165, '700 150px Caveat', theme.ink, Math.min(1, lt / (s.dur * .55)));
      ctx.save(); ctx.translate(0, 940 + (lines.length - 1) * 85); drawProgressive(s.underline, Math.min(1, Math.max(0, (lt - s.dur * .45) / (s.dur * .3))), theme.accent, 8); ctx.restore();
    } else {
      // icon
      ctx.save(); ctx.translate(W / 2 - 210, 360); ctx.scale(1.4, 1.4); drawProgressive(s.iconPaths, Math.min(1, lt / Math.min(1.1, s.dur * .5)), theme.ink, 7); ctx.restore();
      if (s.kind === 'number') {
        const n = s.num, v = n.val * ease(lt / Math.min(1.4, s.dur * .6));
        const txt = n.pre + v.toLocaleString('en-US', {minimumFractionDigits: n.dec, maximumFractionDigits: n.dec}) + n.suf;
        ctx.font = '700 230px Caveat'; ctx.fillStyle = theme.accent; ctx.textAlign = 'center'; ctx.fillText(txt, W / 2, 1050);
        if (n.rest) { const lines = wrap(n.rest, '400 84px Patrick', 900); writeText(lines, W / 2, 1220, 100, '400 84px Patrick', theme.ink, Math.min(1, Math.max(0, (lt - .4) / (s.dur * .5)))); }
      } else {
        const big = s.text.length < 40, font = big ? '700 128px Caveat' : '400 86px Patrick', lh = big ? 140 : 104;
        const lines = wrap(s.text, font, 920);
        writeText(lines, W / 2, 1060, lh, font, theme.ink, Math.min(1, lt / (s.dur * .6)));
      }
    }
    ctx.restore();
  }
  // paper grain
  ctx.save(); ctx.globalAlpha = theme.grain; ctx.globalCompositeOperation = (theme === THEMES.chalk || theme.dark) ? 'screen' : 'multiply';
  ctx.drawImage(grainCanvas, (Math.floor(T * 7.5) % 3) * -20, 0, W + 60, H); ctx.restore();
  // progress dots
  ctx.fillStyle = theme.soft; scenes.forEach((x, k) => { ctx.globalAlpha = x === s ? .9 : .25; ctx.beginPath(); ctx.arc(W / 2 + (k - (scenes.length - 1) / 2) * 26, H - 150, 7, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
  if (!PROJ.pro) { ctx.font = '400 40px Patrick'; ctx.fillStyle = theme.soft; ctx.textAlign = 'center'; ctx.fillText('made with Sketch Shorts · yeogreenji.github.io/sketch-shorts', W / 2, H - 70); }
}

// ---------- sound: original music + effects, synthesized live (no samples, no licensing) ----------
let ACTX = null, MASTER = null;
function actx() { if (!ACTX) ACTX = new (window.AudioContext || window.webkitAudioContext)(); return ACTX; }
const MOODS = {
  upbeat: {bpm: 112, wave: 'triangle', prog: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]},
  calm: {bpm: 78, wave: 'sine', prog: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]]},
  lofi: {bpm: 70, wave: 'triangle', prog: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]]}
};
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(ctx, out, t, f, d, v, type, f2) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
}
function stopSound() { if (MASTER) { try { MASTER.gain.cancelScheduledValues(0); MASTER.gain.value = 0; MASTER.disconnect(); } catch (e) {} MASTER = null; } }
function startSound(out) {
  const mood = ($('sound') || {}).value || 'upbeat'; if (mood === 'off') return;
  const ctx = actx(); stopSound(); const t0 = ctx.currentTime + 0.03, total = PROJ.total;
  MASTER = ctx.createGain(); MASTER.gain.setValueAtTime(1.5, t0); MASTER.gain.setValueAtTime(1.5, t0 + Math.max(0, total - 1)); MASTER.gain.linearRampToValueAtTime(0.0001, t0 + total); MASTER.connect(out);
  const M = MOODS[mood], step = 60 / M.bpm / 2;
  for (let k = 0; k * step < total - 0.3; k++) {
    const t = t0 + k * step, ch = M.prog[Math.floor(k / 8) % M.prog.length];
    tone(ctx, MASTER, t, hz(ch[[0, 2, 1, 2][k % 4]] + 12), mood === 'calm' ? 0.6 : 0.32, k % 8 === 0 ? 0.09 : 0.06, M.wave);
    if (k % 4 === 0) tone(ctx, MASTER, t, hz(ch[0] - 12), 0.45, 0.16, 'sine');
    if (mood === 'lofi' && k % 2 === 1) tone(ctx, MASTER, t, 5200, 0.03, 0.02, 'square');
  }
  for (const sc of PROJ.scenes) {
    const t = t0 + sc.t0;
    if (sc.kind === 'title') { tone(ctx, MASTER, t, 520, 0.5, 0.12, 'sine', 1040); }
    else tone(ctx, MASTER, t, 1100, 0.09, 0.12, 'sine', 500);              // pop on every new scene
    if (sc.kind === 'number') { for (let i = 0; i < 8; i++) tone(ctx, MASTER, t + 0.15 + i * 0.07, 1800, 0.02, 0.05, 'square'); tone(ctx, MASTER, t + 0.8, 1568, 0.9, 0.1, 'sine'); }
  }
}

// ---------- preview & export ----------
let raf = 0, playing = false;
function play() {
  cancelAnimationFrame(raf); build(); try { const c = actx(); c.resume(); startSound(c.destination); } catch (e) {} const start = performance.now(); playing = true;
  const step = now => { const T = (now - start) / 1000; frame(Math.min(T, PROJ.total)); if (T < PROJ.total && playing) raf = requestAnimationFrame(step); else playing = false; };
  raf = requestAnimationFrame(step);
}
function pickMime() { return ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp9', 'video/webm'].find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || ''; }
function quota() { const k = 'ss-exports-' + new Date().toISOString().slice(0, 10); let n = 0; try { n = +localStorage.getItem(k) || 0; } catch (e) {} return {k, n}; }
async function exportVideo() {
  build();
  if (!PROJ.pro) { const q = quota(); if (q.n >= FREE_EXPORTS_PER_DAY) { $('msg').textContent = 'Free plan: ' + FREE_EXPORTS_PER_DAY + ' exports a day. Pro removes the limit and the watermark.'; return; } }
  const mime = pickMime(); if (!mime || !cv.captureStream) { $('msg').textContent = 'Your browser cannot record video. Please use a recent Chrome, Edge or Firefox.'; return; }
  let stream = cv.captureStream(FPS); let dest = null; try { const c = actx(); await c.resume(); if ((($('sound') || {}).value || 'upbeat') !== 'off') { dest = c.createMediaStreamDestination(); stream = new MediaStream([...stream.getVideoTracks(), ...dest.stream.getAudioTracks()]); } } catch (e) { dest = null; }
  const rec = new MediaRecorder(stream, {mimeType: mime, videoBitsPerSecond: 8e6}); const chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const done = new Promise(r => rec.onstop = r);
  $('msg').textContent = 'Recording… keep this tab open (' + PROJ.total.toFixed(0) + ' s).'; $('export').disabled = true;
  rec.start(250); cancelAnimationFrame(raf); playing = false; stopSound(); if (dest) startSound(dest);
  const start = performance.now();
  await new Promise(r => { const step = now => { const T = (now - start) / 1000; frame(Math.min(T, PROJ.total)); if (T < PROJ.total + .2) requestAnimationFrame(step); else r(); }; requestAnimationFrame(step); });
  rec.stop(); await done; $('export').disabled = false;
  const blob = new Blob(chunks, {type: mime.split(';')[0]}), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'sketch-short.' + (mime.includes('mp4') ? 'mp4' : 'webm'); a.click();
  if (!PROJ.pro) { const q = quota(); try { localStorage.setItem(q.k, q.n + 1); } catch (e) {} }
  $('msg').textContent = 'Saved ' + a.download + (mime.includes('webm') ? ' (WebM plays on YouTube and TikTok uploads).' : '.');
}
// ---------- Pro licence (Gumroad) ----------
function isPro() { try { return localStorage.getItem('ss-pro') === '1'; } catch (e) { return false; } }
async function activate() {
  const key = $('lic').value.trim(); if (!key) return;
  if (!PRO_PRODUCT_ID) { $('licmsg').textContent = 'Pro opens soon.'; return; }
  $('licmsg').textContent = 'Checking…';
  try {
    const r = await fetch('https://api.gumroad.com/v2/licenses/verify', {method: 'POST', body: new URLSearchParams({product_id: PRO_PRODUCT_ID, license_key: key, increment_uses_count: 'false'})});
    const j = await r.json(); const ok = j.success && !(j.purchase && (j.purchase.subscription_cancelled_at || j.purchase.subscription_failed_at || j.purchase.refunded));
    if (ok) { localStorage.setItem('ss-pro', '1'); $('licmsg').textContent = 'Pro is active on this browser.'; build(); frame(0); }
    else $('licmsg').textContent = 'That key is not active.';
  } catch (e) { $('licmsg').textContent = 'Could not reach Gumroad. Try again.'; }
}
// ---------- wire up ----------
['theme', 'speed'].forEach(id => $(id).addEventListener('change', () => { build(); frame(0.9); }));
$('script').addEventListener('input', () => { clearTimeout(window._t); window._t = setTimeout(() => { build(); frame(0.9); }, 300); });
$('play').onclick = play; $('export').onclick = exportVideo; $('activate').onclick = activate;
document.querySelectorAll('[data-sample]').forEach(b => b.onclick = () => { $('script').value = b.dataset.sample.replace(/\\n/g, '\n'); build(); play(); });
try { const saved = localStorage.getItem('ss-script'); if (saved) $('script').value = saved; } catch (e) {}
$('script').addEventListener('change', () => { try { localStorage.setItem('ss-script', $('script').value); } catch (e) {} });
document.fonts.ready.then(() => { build(); frame(0.9); });
window.SketchShorts = {build, frame, get project() { return PROJ; }};
})();
