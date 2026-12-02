// PinBatch — bulk Pinterest pin images from rows of text, in the browser.
(() => {
'use strict';
const PRO_PRODUCT_ID = window.PINBATCH_PRO_PRODUCT_ID || '';
const FREE_LIMIT = 5, W = 1000, H = 1500;
const $ = id => document.getElementById(id);
let photo = null, canvases = [];
const FONTS = {sans: 'system-ui, -apple-system, "Segoe UI", sans-serif', serif: 'Georgia, "Times New Roman", serif', hand: 'Caveat, "Comic Sans MS", cursive', condensed: '"Arial Narrow", "Roboto Condensed", Impact, sans-serif', mono: 'ui-monospace, Menlo, Consolas, monospace'};
let FONT = FONTS.sans;
const FREE_TPL = ['block', 'split', 'note', 'minimal'];
const isPro = () => { try { return localStorage.getItem('pinbatch-pro') === '1'; } catch (e) { return false; } };

function rows() { return $('rows').value.split('\n').map(l => l.split(/\t|\|/).map(s => s.trim())).filter(r => r[0]); }
function wrap(g, text, maxW) { const words = text.split(/\s+/), out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
function fitTitle(g, text, maxW, maxLines, start, weight = 800) { let size = start, lines;
  do { g.font = `${weight} ${size}px ${FONT}`; lines = wrap(g, text, maxW); size -= 4; } while ((lines.length > maxLines || lines.some(l => g.measureText(l).width > maxW)) && size > 40);
  return {lines, size: size + 4}; }
function draw(cv, [title, sub = '', label = ''], o) {
  const g = cv.getContext('2d'); cv.width = W; cv.height = H;
  g.fillStyle = o.bg; g.fillRect(0, 0, W, H);
  if (photo) { const r = Math.max(W / photo.width, H / photo.height); g.drawImage(photo, (W - photo.width * r) / 2, (H - photo.height * r) / 2, photo.width * r, photo.height * r);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, H); }
  const fg = photo ? '#fff' : o.fg; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const label_ = (y, color, bg) => { if (!label) return; g.font = `700 38px ${FONT}`; const w = g.measureText(label).width + 60; g.fillStyle = bg; g.beginPath(); g.roundRect(W / 2 - w / 2, y - 52, w, 76, 38); g.fill(); g.fillStyle = color; g.fillText(label, W / 2, y); };
  if (o.tpl === 'block') {
    label_(260, '#fff', o.ac);
    const {lines, size} = fitTitle(g, title, 860, 4, 120); g.fillStyle = fg; lines.forEach((l, i) => g.fillText(l, W / 2, 470 + i * size * 1.1));
    const y = 470 + lines.length * size * 1.1 + 40; g.fillStyle = o.ac; g.fillRect(W / 2 - 80, y, 160, 10);
    g.font = `500 50px ${FONT}`; g.fillStyle = fg; wrap(g, sub, 820).slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, y + 110 + i * 64));
  } else if (o.tpl === 'split') {
    g.fillStyle = o.ac; g.fillRect(0, 520, W, 560);
    label_(380, o.ac, '#fff');
    const {lines, size} = fitTitle(g, title, 880, 4, 110); g.fillStyle = '#fff'; const top = 800 - (lines.length - 1) * size * .55; lines.forEach((l, i) => g.fillText(l, W / 2, top + i * size * 1.1));
    g.font = `500 48px ${FONT}`; g.fillStyle = fg; wrap(g, sub, 820).slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, 1200 + i * 62));
  } else if (o.tpl === 'note') {
    g.strokeStyle = 'rgba(80,120,180,.18)'; g.lineWidth = 2; for (let y = 160; y < H; y += 70) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = 'rgba(200,60,60,.35)'; g.beginPath(); g.moveTo(120, 0); g.lineTo(120, H); g.stroke();
    g.textAlign = 'left'; g.fillStyle = o.ac; g.font = `700 40px ${FONT}`; if (label) g.fillText(label, 170, 300);
    const {lines, size} = fitTitle(g, title, 760, 5, 110); g.fillStyle = fg; lines.forEach((l, i) => g.fillText(l, 170, 440 + i * size * 1.12));
    g.font = `500 48px ${FONT}`; g.fillStyle = o.ac; wrap(g, sub, 740).slice(0, 3).forEach((l, i) => g.fillText(l, 170, 480 + lines.length * size * 1.12 + 60 + i * 62));
  } else if (o.tpl === 'frame') {
    g.strokeStyle = o.ac; g.lineWidth = 14; g.strokeRect(50, 50, W - 100, H - 100); g.lineWidth = 3; g.strokeRect(80, 80, W - 160, H - 160);
    label_(300, '#fff', o.ac);
    const {lines, size} = fitTitle(g, title, 780, 5, 110); g.fillStyle = fg; const top = 720 - (lines.length - 1) * size * .55; lines.forEach((l, i) => g.fillText(l, W / 2, top + i * size * 1.1));
    g.font = `500 46px ${FONT}`; g.fillStyle = o.ac; wrap(g, sub, 740).slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, top + lines.length * size * 1.1 + 50 + i * 60));
  } else if (o.tpl === 'topband') {
    g.fillStyle = o.ac; g.fillRect(0, 0, W, 420);
    g.fillStyle = '#fff'; g.font = `800 64px ${FONT}`; if (label) g.fillText(label, W / 2, 250);
    const {lines, size} = fitTitle(g, title, 860, 5, 112); g.fillStyle = fg; lines.forEach((l, i) => g.fillText(l, W / 2, 600 + i * size * 1.1));
    g.font = `500 48px ${FONT}`; g.fillStyle = fg; g.globalAlpha = .8; wrap(g, sub, 820).slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, 640 + lines.length * size * 1.1 + 40 + i * 62)); g.globalAlpha = 1;
  } else if (o.tpl === 'circle') {
    g.fillStyle = o.ac; g.beginPath(); g.arc(W / 2, 700, 430, 0, 7); g.fill();
    const {lines, size} = fitTitle(g, title, 680, 5, 100); g.fillStyle = '#fff'; const top = 700 - (lines.length - 1) * size * .55 + size * .3; lines.forEach((l, i) => g.fillText(l, W / 2, top + i * size * 1.08));
    label_(220, o.ac, photo ? '#fff' : o.bg === '#ffffff' ? '#f2f2f2' : '#fff');
    g.font = `500 48px ${FONT}`; g.fillStyle = fg; wrap(g, sub, 820).slice(0, 3).forEach((l, i) => g.fillText(l, W / 2, 1230 + i * 62));
  } else if (o.tpl === 'checklist') {
    g.textAlign = 'left'; g.fillStyle = o.ac; g.font = `700 40px ${FONT}`; if (label) g.fillText(label, 110, 230);
    const {lines, size} = fitTitle(g, title, 800, 4, 104); g.fillStyle = fg; lines.forEach((l, i) => g.fillText(l, 110, 370 + i * size * 1.1));
    const items = sub.split(/[,;·]\s*/).filter(Boolean).slice(0, 6); let y = 420 + lines.length * size * 1.1 + 40;
    g.font = `500 50px ${FONT}`; items.forEach(it => { g.strokeStyle = o.ac; g.lineWidth = 6; g.strokeRect(110, y - 42, 50, 50); g.beginPath(); g.moveTo(120, y - 18); g.lineTo(134, y - 2); g.lineTo(156, y - 36); g.stroke(); g.fillStyle = fg; g.fillText(it.slice(0, 32), 190, y); y += 86; });
  } else if (o.tpl === 'magazine') {
    g.fillStyle = o.ac; g.fillRect(80, 300, 18, 640);
    g.textAlign = 'left'; g.font = `700 38px ${FONT}`; g.fillStyle = o.ac; if (label) g.fillText(label.toUpperCase(), 130, 340);
    const {lines, size} = fitTitle(g, title, 800, 6, 118, 900); g.fillStyle = fg; lines.forEach((l, i) => g.fillText(l, 130, 460 + i * size * 1.05));
    g.font = `italic 400 48px ${FONT}`; g.fillStyle = fg; g.globalAlpha = .75; wrap(g, sub, 780).slice(0, 3).forEach((l, i) => g.fillText(l, 130, 520 + lines.length * size * 1.05 + i * 62)); g.globalAlpha = 1;
  } else if (o.tpl === 'card') {
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.roundRect(96, 836, W - 180, 520, 36); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(80, 820, W - 160, 520, 36); g.fill();
    g.fillStyle = o.ac; g.font = `800 150px ${FONT}`; g.fillText(label || '★', W / 2, 520);
    const {lines, size} = fitTitle(g, title, 760, 3, 84); g.fillStyle = '#1f2328'; lines.forEach((l, i) => g.fillText(l, W / 2, 960 + i * size * 1.1));
    g.font = `500 42px ${FONT}`; g.fillStyle = '#57606a'; wrap(g, sub, 740).slice(0, 2).forEach((l, i) => g.fillText(l, W / 2, 990 + lines.length * size * 1.1 + i * 56));
  } else {
    const {lines, size} = fitTitle(g, title, 820, 5, 96, 700); g.fillStyle = fg; const top = 700 - (lines.length - 1) * size * .55; lines.forEach((l, i) => g.fillText(l, W / 2, top + i * size * 1.15));
    g.font = `400 44px ${FONT}`; g.fillStyle = o.ac; wrap(g, sub, 780).slice(0, 2).forEach((l, i) => g.fillText(l, W / 2, top + lines.length * size * 1.15 + 50 + i * 58));
  }
  g.textAlign = 'center'; g.font = `600 40px ${FONT}`; g.fillStyle = photo ? '#fff' : o.fg; g.globalAlpha = .8; g.fillText(o.foot, W / 2, H - 90); g.globalAlpha = 1;
  if (!isPro() && !FREE_TPL.includes(o.tpl)) { g.save(); g.translate(W / 2, H / 2); g.rotate(-.5); g.font = `800 150px ${FONTS.sans}`; g.fillStyle = 'rgba(0,0,0,.16)'; g.fillText('PREVIEW', 0, 0); g.restore(); }
  if (!isPro()) { g.font = `400 22px ${FONT}`; g.fillStyle = 'rgba(0,0,0,.35)'; if (photo) g.fillStyle = 'rgba(255,255,255,.6)'; g.textAlign = 'right'; g.fillText('PinBatch', W - 24, H - 22); }
}
function make() {
  FONT = FONTS[$('font').value] || FONTS.sans; if (!isPro() && $('font').value !== 'sans' && $('font').value !== 'serif') FONT = FONTS[$('font').value];
  const o = {tpl: $('tpl').value, bg: $('bg').value, ac: $('ac').value, fg: $('fg').value, foot: $('foot').value};
  let R = rows(); const capped = !isPro() && R.length > FREE_LIMIT; if (capped) R = R.slice(0, FREE_LIMIT);
  $('grid').innerHTML = ''; canvases = R.map(r => { const c = document.createElement('canvas'); draw(c, r, o); $('grid').appendChild(c); return {c, name: slug(r[0])}; });
  $('msg').textContent = canvases.length + ' pins' + (capped ? ' (free plan: first ' + FREE_LIMIT + ' rows)' : '') + (!isPro() && !FREE_TPL.includes(o.tpl) ? ' · this template is in PinBatch Lifetime (preview only)' : '');
}
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'pin';
// ---- minimal ZIP writer (stored, no compression) ----
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) { const parts = [], central = []; let off = 0; const enc = new TextEncoder();
  for (const f of files) { const name = enc.encode(f.name), crc = crc32(f.data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint32(14, crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, f.data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), name); off += 30 + name.length + f.data.length; }
  const csize = central.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], {type: 'application/zip'}); }
async function download() {
  if (!canvases.length) make();
  if (!isPro() && !FREE_TPL.includes($('tpl').value)) { $('msg').textContent = 'This template is part of PinBatch Lifetime ($9 one-time). The first 4 templates are free.'; return; }
  const seen = {}; const files = await Promise.all(canvases.map(async ({c, name}) => { seen[name] = (seen[name] || 0) + 1; const n = seen[name] > 1 ? name + '-' + seen[name] : name;
    const blob = await new Promise(r => c.toBlob(r, 'image/png')); return {name: n + '.png', data: new Uint8Array(await blob.arrayBuffer())}; }));
  const a = document.createElement('a'); a.href = URL.createObjectURL(zip(files)); a.download = 'pins.zip'; a.click();
}
async function activate() {
  const key = $('lic').value.trim(); if (!key) return; if (!PRO_PRODUCT_ID) { $('licmsg').textContent = 'Pro opens soon.'; return; }
  try { const r = await fetch('https://api.gumroad.com/v2/licenses/verify', {method: 'POST', body: new URLSearchParams({product_id: PRO_PRODUCT_ID, license_key: key, increment_uses_count: 'false'})});
    const j = await r.json(), ok = j.success && !(j.purchase && (j.purchase.subscription_cancelled_at || j.purchase.subscription_failed_at || j.purchase.refunded));
    if (ok) { localStorage.setItem('pinbatch-pro', '1'); $('licmsg').textContent = 'Pro is active.'; make(); } else $('licmsg').textContent = 'That key is not active.';
  } catch (e) { $('licmsg').textContent = 'Could not reach Gumroad.'; }
}
$('photo').onchange = () => { const f = $('photo').files[0]; if (!f) { photo = null; return make(); } const im = new Image(); im.onload = () => { photo = im; make(); }; im.src = URL.createObjectURL(f); };
['tpl', 'bg', 'ac', 'fg', 'foot'].forEach(id => $(id).addEventListener('input', make));
$('font').addEventListener('input', () => { (document.fonts && $('font').value === 'hand' ? document.fonts.load('700 60px Caveat') : Promise.resolve()).then(make, make); });
$('rows').addEventListener('input', () => { clearTimeout(window._t); window._t = setTimeout(make, 300); });
$('make').onclick = make; $('zip').onclick = download; $('activate').onclick = activate;
make();
})();
