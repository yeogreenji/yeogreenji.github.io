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
function card(yv, L, pages, rated, au) {
  const cv = $('c-card'), g = cv.getContext('2d'), W = 1080, H = 1920;
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#2b2148'); grd.addColorStop(1, '#5b4a8b'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 64px system-ui'; g.fillText('MY YEAR IN BOOKS', W / 2, 220);
  g.font = '800 150px system-ui'; g.fillText(yv === 'all' ? 'ALL TIME' : yv, W / 2, 390);
  const stat = (y, big, small) => { g.font = '800 200px system-ui'; g.fillStyle = '#ffd36e'; g.fillText(big, W / 2, y); g.font = '500 54px system-ui'; g.fillStyle = '#e9e3ff'; g.fillText(small, W / 2, y + 80); };
  stat(700, String(L.length), 'books read'); stat(1020, pages.toLocaleString('en-US'), 'pages turned');
  const avg = rated.length ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(1) + '★' : '–'; stat(1340, avg, 'average rating');
  const top = Object.entries(au).sort((a, b) => b[1] - a[1])[0];
  if (top) { g.font = '500 50px system-ui'; g.fillStyle = '#e9e3ff'; g.fillText('Most read author', W / 2, 1560); g.font = '700 64px system-ui'; g.fillStyle = '#fff'; g.fillText(top[0].slice(0, 28), W / 2, 1640); }
  if (!isPro()) { g.font = '500 36px system-ui'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText('yeogreenji.github.io/shelf-stats', W / 2, H - 80); }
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
$('demo').onclick = sample; $('year').onchange = render; $('goal').oninput = render; $('y2').onchange = compare; $('activate').onclick = activate;
$('save').onclick = () => { const a = document.createElement('a'); a.href = $('c-card').toDataURL('image/png'); a.download = 'year-in-books.png'; a.click(); };
try { const t = localStorage.getItem('shelf-csv'); if (t) load(t); } catch (e) {}
})();
