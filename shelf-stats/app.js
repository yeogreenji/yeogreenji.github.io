// Shelf Stats — reading stats from a Goodreads / StoryGraph CSV, all in the browser.
(() => {
'use strict';
const PRO_PRODUCT_ID = window.SHELF_PRO_PRODUCT_ID || '';
const $ = id => document.getElementById(id);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
let BOOKS = [];

function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
function toBooks(rows) {
  const h = rows[0].map(x => x.trim().toLowerCase()); const col = (...names) => names.map(n => h.indexOf(n)).find(i => i >= 0);
  const cT = col('title'), cA = col('author', 'authors'), cR = col('my rating', 'star rating'), cP = col('number of pages', 'pages'),
        cD = col('date read', 'last date read', 'read dates'), cS = col('exclusive shelf', 'read status'), cY = col('year published', 'original publication year');
  if (cT == null) throw new Error('No "Title" column found. Is this a Goodreads or StoryGraph export?');
  const parseDate = s => { if (!s) return null; s = s.trim().split('-')[0].trim(); const m = s.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]); const d = new Date(s); return isNaN(d) ? null : d; };
  return rows.slice(1).map(r => ({title: (r[cT] || '').trim(), author: (r[cA] || '').split(',')[0].trim(), rating: parseFloat(r[cR]) || 0, pages: parseInt(r[cP]) || 0,
    date: parseDate(r[cD]), shelf: (r[cS] || 'read').trim().toLowerCase()})).filter(b => b.title && (b.shelf === 'read' || b.shelf === ''));
}
function load(text, save = true) {
  try { BOOKS = toBooks(parseCSV(text)); } catch (e) { $('status').textContent = e.message; return; }
  if (!BOOKS.length) { $('status').textContent = 'No read books found in that file.'; return; }
  if (save) try { localStorage.setItem('shelf-csv', text.length < 4e6 ? text : ''); } catch (e) {}
  const years = [...new Set(BOOKS.filter(b => b.date).map(b => b.date.getFullYear()))].sort((a, b) => b - a);
  $('year').innerHTML = years.map(y => `<option>${y}</option>`).join('') + '<option value="all">All time</option>';
  $('y2').innerHTML = years.map(y => `<option>${y}</option>`).join('');
  $('status').textContent = BOOKS.length + ' read books loaded.'; $('out').hidden = false; render();
}
// ---------- charts ----------
function bars(cv, labels, values, opt = {}) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, pad = 34, max = Math.max(1, ...values);
  g.clearRect(0, 0, W, H); g.font = '13px system-ui'; g.textAlign = 'center';
  const bw = (W - pad * 2) / values.length;
  values.forEach((v, i) => { const h = (H - pad * 2) * v / max, x = pad + i * bw + bw * .15, y = H - pad - h;
    g.fillStyle = opt.colors ? opt.colors[i] : css('--bar'); g.beginPath(); g.roundRect ? g.roundRect(x, y, bw * .7, h, 6) : g.rect(x, y, bw * .7, h); g.fill();
    g.fillStyle = css('--fg'); if (v) g.fillText(String(v), x + bw * .35, y - 6); g.fillStyle = css('--muted'); g.fillText(labels[i], x + bw * .35, H - pad + 18); });
}
function render() {
  const yv = $('year').value, inYear = b => yv === 'all' ? true : b.date && b.date.getFullYear() === +yv;
  const L = BOOKS.filter(inYear), rated = L.filter(b => b.rating > 0), pages = L.reduce((s, b) => s + b.pages, 0), goal = +$('goal').value || 1;
  $('k-books').textContent = L.length; $('k-pages').textContent = pages.toLocaleString('en-US');
  $('k-rate').textContent = rated.length ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(2) : '–';
  $('k-goal').textContent = yv === 'all' ? '–' : Math.round(100 * L.length / goal) + '%';
  const m = Array(12).fill(0); L.forEach(b => b.date && m[b.date.getMonth()]++); bars($('c-month'), MON, m);
  const years = [...new Set(BOOKS.filter(b => b.date).map(b => b.date.getFullYear()))].sort().slice(-10);
  bars($('c-year'), years.map(String), years.map(y => BOOKS.filter(b => b.date && b.date.getFullYear() === y).length));
  bars($('c-rate'), ['1★', '2★', '3★', '4★', '5★'], [1, 2, 3, 4, 5].map(r => L.filter(b => Math.round(b.rating) === r).length));
  const au = {}; L.forEach(b => b.author && (au[b.author] = (au[b.author] || 0) + 1));
  $('authors').innerHTML = Object.entries(au).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([a, n]) => `<tr><td>${esc(a)}</td><td>${n} book${n > 1 ? 's' : ''}</td></tr>`).join('') || '<tr><td class="muted">No authors</td></tr>';
  const wp = L.filter(b => b.pages).sort((a, b) => b.pages - a.pages);
  $('extremes').innerHTML = wp.length ? `<tr><td>Longest</td><td>${esc(wp[0].title)}</td><td>${wp[0].pages} pages</td></tr><tr><td>Shortest</td><td>${esc(wp[wp.length - 1].title)}</td><td>${wp[wp.length - 1].pages} pages</td></tr>` : '<tr><td class="muted">No page counts in this file</td></tr>';
  card(yv, L, pages, rated, au); compare();
}
const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const THEMES = {
  midnight: {name: 'Midnight', free: true, bg: ['#2b2148', '#5b4a8b'], fg: '#ffffff', accent: '#ffd36e', soft: '#e9e3ff', font: 'system-ui', deco: 'stars'},
  paper: {name: 'Paper', bg: ['#f7f1e3', '#efe4cc'], fg: '#2b2520', accent: '#c0392b', soft: '#6b5e52', font: 'Georgia, serif', deco: 'lines'},
  sunset: {name: 'Sunset', bg: ['#ff9a6b', '#c2477a'], fg: '#ffffff', accent: '#fff3b0', soft: '#ffe6ea', font: 'system-ui', deco: 'sun'},
  forest: {name: 'Forest', bg: ['#1f3b2d', '#3f6b4f'], fg: '#f4f1e6', accent: '#e8c36a', soft: '#cfe3d2', font: 'Georgia, serif', deco: 'leaves'},
  mint: {name: 'Mint', bg: ['#e9f7f1', '#d3efe4'], fg: '#14342b', accent: '#0f8a68', soft: '#4c6b62', font: 'system-ui', deco: 'dots'},
  noir: {name: 'Noir', bg: ['#0f0f10', '#26262a'], fg: '#f5f5f5', accent: '#ff4d6d', soft: '#b5b5bd', font: 'Georgia, serif', deco: 'spines'}
};
let THEME = 'midnight';
function deco(g, t, W, H) {
  g.save(); g.globalAlpha = .18; g.fillStyle = t.accent; g.strokeStyle = t.accent; let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  if (t.deco === 'stars') for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(r() * W, r() * H, 2 + r() * 4, 0, 7); g.fill(); }
  if (t.deco === 'lines') { g.lineWidth = 2; for (let y = 120; y < H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.globalAlpha = .35; g.strokeStyle = '#d9534f'; g.beginPath(); g.moveTo(110, 0); g.lineTo(110, H); g.stroke(); }
  if (t.deco === 'sun') { g.globalAlpha = .22; g.beginPath(); g.arc(W / 2, H * .62, W * .55, 0, 7); g.fill(); }
  if (t.deco === 'leaves') for (let i = 0; i < 26; i++) { g.save(); g.translate(r() * W, r() * H); g.rotate(r() * 6); g.beginPath(); g.ellipse(0, 0, 40, 16, 0, 0, 7); g.fill(); g.restore(); }
  if (t.deco === 'dots') for (let x = 40; x < W; x += 60) for (let y = 40; y < H; y += 60) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  if (t.deco === 'spines') { g.globalAlpha = .35; let x = 0; while (x < W) { const w = 30 + r() * 50, h = 50 + r() * 50; g.fillStyle = ['#ff4d6d', '#f5f5f5', '#8a8a93', '#c9a227'][Math.floor(r() * 4)]; g.fillRect(x, H - h, w - 6, h); x += w; } }
  g.restore();
}
function card(yv, L, pages, rated, au) {
  const cv = $('c-card'), g = cv.getContext('2d'), post = $('fmt') && $('fmt').value === 'post', W = 1080, H = post ? 1350 : 1920;
  cv.width = W; cv.height = H; const t = THEMES[THEME] || THEMES.midnight, k = H / 1920, F = (w, px) => `${w} ${Math.round(px)}px ${t.font}`;
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, t.bg[0]); grd.addColorStop(1, t.bg[1]); g.fillStyle = grd; g.fillRect(0, 0, W, H); deco(g, t, W, H);
  g.textAlign = 'center'; g.fillStyle = t.soft; g.font = F(600, 58 * k + 6); g.fillText('MY YEAR IN BOOKS', W / 2, 200 * k);
  g.fillStyle = t.fg; g.font = F(800, 150 * k + 10); g.fillText(yv === 'all' ? 'ALL TIME' : yv, W / 2, 360 * k + 10);
  const avg = rated.length ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(1) + '★' : '–';
  const stats = [[String(L.length), 'books read'], [pages.toLocaleString('en-US'), 'pages turned'], [avg, 'average rating']];
  stats.forEach(([big, small], i) => { const y = (640 + i * 290) * k; g.font = F(800, 170 * k + 14); g.fillStyle = t.accent; g.fillText(big, W / 2, y); g.font = F(500, 50 * k + 4); g.fillStyle = t.soft; g.fillText(small, W / 2, y + 70 * k); });
  // month strip
  const m = Array(12).fill(0); L.forEach(b => b.date && m[b.date.getMonth()]++); const mx = Math.max(1, ...m), bx = 140, bw = (W - 280) / 12, by = 1470 * k, bh = 150 * k;
  m.forEach((v, i) => { const h = bh * v / mx; g.fillStyle = t.accent; g.globalAlpha = .85; g.fillRect(bx + i * bw + bw * .2, by + bh - h, bw * .6, h); g.globalAlpha = 1; g.fillStyle = t.soft; g.font = F(500, 24 * k + 6); g.fillText(MON[i][0], bx + i * bw + bw * .5, by + bh + 34 * k + 6); });
  const top = Object.entries(au).sort((a, b) => b[1] - a[1])[0];
  if (top) { g.font = F(500, 42 * k + 6); g.fillStyle = t.soft; g.fillText('Most read author', W / 2, 1735 * k); g.font = F(700, 58 * k + 6); g.fillStyle = t.fg; g.fillText(top[0].slice(0, 28), W / 2, 1805 * k); }
  if (!isPro()) {
    g.font = F(500, 32); g.fillStyle = t.soft; g.globalAlpha = .8; g.fillText('yeogreenji.github.io/shelf-stats', W / 2, H - 40); g.globalAlpha = 1;
    if (!t.free) { g.save(); g.translate(W / 2, H / 2); g.rotate(-.5); g.font = F(800, 140); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillText('PREVIEW', 0, 0); g.restore(); }
  }
  document.querySelectorAll('#themes button').forEach(b => b.classList.toggle('primary', b.dataset.t === THEME));
}
function compare() {
  const box = $('cmp'); if (!isPro()) { box.textContent = 'Unlock Pro to compare years.'; return; }
  $('pro').classList.remove('lock'); const a = $('year').value, b = $('y2').value; if (a === 'all') { box.textContent = 'Pick a single year above.'; return; }
  const f = y => BOOKS.filter(x => x.date && x.date.getFullYear() === +y), A = f(a), B = f(b), pg = L => L.reduce((s, x) => s + x.pages, 0);
  box.textContent = `${a}: ${A.length} books, ${pg(A).toLocaleString('en-US')} pages · ${b}: ${B.length} books, ${pg(B).toLocaleString('en-US')} pages · change ${A.length - B.length >= 0 ? '+' : ''}${A.length - B.length} books`;
}
// ---------- Pro ----------
function isPro() { try { return localStorage.getItem('shelf-pro') === '1'; } catch (e) { return false; } }
async function activate() {
  const key = $('lic').value.trim(); if (!key) return; if (!PRO_PRODUCT_ID) { $('licmsg').textContent = 'Pro opens soon.'; return; }
  $('licmsg').textContent = 'Checking…';
  try { const r = await fetch('https://api.gumroad.com/v2/licenses/verify', {method: 'POST', body: new URLSearchParams({product_id: PRO_PRODUCT_ID, license_key: key, increment_uses_count: 'false'})});
    const j = await r.json(), ok = j.success && !(j.purchase && (j.purchase.subscription_cancelled_at || j.purchase.subscription_failed_at || j.purchase.refunded));
    if (ok) { localStorage.setItem('shelf-pro', '1'); $('licmsg').textContent = 'Pro is active.'; render(); } else $('licmsg').textContent = 'That key is not active.';
  } catch (e) { $('licmsg').textContent = 'Could not reach Gumroad.'; }
}
// ---------- sample ----------
function sample() {
  const authors = ['A. Rivers', 'M. Okafor', 'J. Lindqvist', 'S. Park', 'R. Moreau', 'T. Alvarez', 'K. Brennan', 'L. Novak'];
  let csv = 'Title,Author,My Rating,Number of Pages,Date Read,Exclusive Shelf\n', s = 3;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let y = 2023; y <= 2026; y++) for (let i = 0; i < 14 + (y - 2023) * 5; i++) { const mo = Math.floor(rnd() * 12) + 1, d = Math.floor(rnd() * 27) + 1;
    csv += `"Sample Book ${y}-${i + 1}","${authors[Math.floor(rnd() * authors.length)]}",${1 + Math.floor(rnd() * 5)},${180 + Math.floor(rnd() * 420)},${y}/${String(mo).padStart(2, '0')}/${String(d).padStart(2, '0')},read\n`; }
  load(csv, false);
}
// ---------- wire ----------
const drop = $('drop'), file = $('file');
drop.onclick = () => file.click(); drop.onkeydown = e => (e.key === 'Enter' || e.key === ' ') && file.click();
drop.ondragover = e => { e.preventDefault(); drop.classList.add('on'); }; drop.ondragleave = () => drop.classList.remove('on');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('on'); const f = e.dataTransfer.files[0]; f && f.text().then(load); };
file.onchange = () => file.files[0] && file.files[0].text().then(load);
$('demo').onclick = sample; $('themes').innerHTML = Object.entries(THEMES).map(([k, t]) => `<button data-t="${k}">${t.name}${t.free ? '' : ' 🔒'}</button>`).join(''); $('themes').onclick = e => { const b = e.target.closest('button'); if (b) { THEME = b.dataset.t; render(); } }; $('fmt').onchange = render; $('year').onchange = render; $('goal').oninput = render; $('y2').onchange = compare; $('activate').onclick = activate;
$('save').onclick = () => { if (!isPro() && !THEMES[THEME].free) { $('licmsg').textContent = 'This theme is part of the Card Pack. Midnight is free.'; $('lic').focus(); return; } const a = document.createElement('a'); a.href = $('c-card').toDataURL('image/png'); a.download = 'year-in-books-' + THEME + '.png'; a.click(); };
try { const t = localStorage.getItem('shelf-csv'); if (t) load(t); } catch (e) {}
})();
