// Shelf Stats — your Goodreads / StoryGraph export as a cover shelf, all in the browser.
(() => {
'use strict';
const PRO_PRODUCT_ID = window.SHELF_PRO_PRODUCT_ID || 'f_2HROxhBUYN9LoJ5LWDRQ==';
const $ = id => document.getElementById(id);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
let BOOKS = [], IS_SAMPLE = true;

// ---------- CSV ----------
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
        cD = col('date read', 'last date read', 'read dates'), cS = col('exclusive shelf', 'read status'),
        cI13 = col('isbn13', 'isbn/uid'), cI = col('isbn'), cC = col('cover');
  if (cT == null) throw new Error('No "Title" column found. Is this a Goodreads or StoryGraph export?');
  const parseDate = s => { if (!s) return null; s = s.trim().split('-')[0].trim(); const m = s.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]); const d = new Date(s); return isNaN(d) ? null : d; };
  const isbn = r => { for (const c of [cI13, cI]) { if (c == null) continue; const v = (r[c] || '').replace(/[^0-9X]/gi, ''); if (v.length === 13 || v.length === 10) return v; } return ''; };
  return rows.slice(1).map(r => ({title: (r[cT] || '').trim(), author: (r[cA] || '').split(',')[0].trim(), rating: parseFloat(r[cR]) || 0, pages: parseInt(r[cP]) || 0,
    date: parseDate(r[cD]), shelf: (r[cS] || 'read').trim().toLowerCase(), isbn: isbn(r), cover: cC != null ? (r[cC] || '').trim() : ''}))
    .filter(b => b.title && (b.shelf === 'read' || b.shelf === ''));
}

// ---------- covers ----------
const PALETTE = ['#2f3e46', '#7a2e2e', '#3d5a40', '#8a5a2b', '#2b3a67', '#5b3a5e', '#1f4e4a', '#6b4f3a', '#9b3d2f', '#33443c', '#4a3b6b', '#7d6b3d'];
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const shortTitle = t => t.replace(/\s*[(:;].*$/, '').slice(0, 60);
function coverURL(b) {
  if (b.cover && /^id:\d+$/.test(b.cover)) return `https://covers.openlibrary.org/b/id/${b.cover.slice(3)}-M.jpg`;
  if (b.isbn) return `https://covers.openlibrary.org/b/isbn/${b.isbn}-M.jpg?default=false`;
  return '';
}
function coverEl(b) {
  const d = document.createElement('div'); d.className = 'cv'; d.style.setProperty('--c', PALETTE[hash(b.title) % PALETTE.length]);
  d.title = b.title + (b.author ? ' — ' + b.author : '');
  d.innerHTML = `<div class="t">${esc(shortTitle(b.title))}</div><div class="a">${esc(b.author)}</div>`;
  const u = coverURL(b);
  if (u) { const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.referrerPolicy = 'no-referrer';
    im.onload = () => { if (im.naturalWidth > 8) im.classList.add('ok'); else im.remove(); }; im.onerror = () => im.remove(); im.src = u; d.appendChild(im); }
  return d;
}

// ---------- load ----------
// In January and February the year worth looking back on is still last year.
const wrapYear = (now = new Date()) => now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
function load(text, save = true, sample = false) {
  let list; try { list = toBooks(parseCSV(text)); } catch (e) { $('status').textContent = e.message; return; }
  if (!list.length) { $('status').textContent = 'No read books found in that file.'; return; }
  BOOKS = list; IS_SAMPLE = sample;
  if (save) try { localStorage.setItem('shelf-csv', text.length < 4e6 ? text : ''); } catch (e) {}
  const years = [...new Set(BOOKS.filter(b => b.date).map(b => b.date.getFullYear()))].sort((a, b) => b - a);
  $('year').innerHTML = years.map(y => `<option>${y}</option>`).join('') + '<option value="all">All time</option>';
  $('y2').innerHTML = years.map(y => `<option>${y}</option>`).join('');
  // Open on the year people are wrapping up, not on a new year with a book or two in it.
  const yi = Math.max(0, years.indexOf(wrapYear())); if (years.length) $('year').selectedIndex = yi;
  if (years.length > 1) $('y2').selectedIndex = yi + 1 < years.length ? yi + 1 : yi - 1;
  $('src').innerHTML = sample ? 'Showing an <b>example library</b> of 45 classics. Open your export to see yours.'
    : `<b>Your library</b>: ${BOOKS.length} read books. <a href="#" id="reset">Show the example instead</a>`;
  $('res-title').textContent = sample ? 'The example shelf' : 'Your shelf';
  if (!sample) { $('status').textContent = ''; const r = $('reset'); r && (r.onclick = e => { e.preventDefault(); try { localStorage.removeItem('shelf-csv'); } catch (x) {} sampleLoad(); }); }
  wall(); render();
  if (!sample) document.getElementById('shelf').scrollIntoView({behavior: 'smooth'});
}
function wall() {
  const w = $('wall'); w.innerHTML = '';
  const withC = BOOKS.filter(b => coverURL(b)), pick = (withC.length >= 18 ? withC : BOOKS).slice().sort((a, b) => (b.date || 0) - (a.date || 0)).slice(0, 24);
  pick.forEach(b => w.appendChild(coverEl(b)));
  $('tag-n').textContent = BOOKS.length; $('tag-n').nextSibling.textContent = IS_SAMPLE ? 'books on the example shelf' : 'books on your shelf';
}

// ---------- charts ----------
function bars(cv, labels, values, hi = -1) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, padL = 8, padB = 40, padT = 34, max = Math.max(1, ...values);
  g.clearRect(0, 0, W, H); const ink = css('--ink'), mut = css('--muted'), ox = css('--ox'), line = css('--line');
  g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, H - padB + .5); g.lineTo(W, H - padB + .5); g.stroke();
  const bw = (W - padL * 2) / values.length;
  values.forEach((v, i) => { const h = (H - padB - padT) * v / max, x = padL + i * bw + bw * .18, y = H - padB - h, w = bw * .64;
    g.fillStyle = i === hi ? ox : ink; g.globalAlpha = i === hi ? 1 : .82; g.fillRect(x, y, w, h); g.globalAlpha = 1;
    g.textAlign = 'center'; if (v) { g.fillStyle = i === hi ? ox : ink; g.font = '600 20px Fraunces, serif'; g.fillText(String(v), x + w / 2, y - 10); }
    g.fillStyle = mut; g.font = '500 15px "IBM Plex Mono", monospace'; g.fillText(labels[i], x + w / 2, H - padB + 26); });
}

// ---------- render ----------
function render() {
  const yv = $('year').value, inYear = b => yv === 'all' ? true : b.date && b.date.getFullYear() === +yv;
  const L = BOOKS.filter(inYear), rated = L.filter(b => b.rating > 0), pages = L.reduce((s, b) => s + b.pages, 0), goal = +$('goal').value || 1;
  $('k-books').textContent = L.length; $('k-pages').textContent = pages.toLocaleString('en-US');
  let days = 365; if (yv === 'all') { const ds = BOOKS.filter(b => b.date).map(b => +b.date); days = ds.length ? Math.max(30, (Math.max(...ds) - Math.min(...ds)) / 864e5) : 365; }
  else if (+yv === new Date().getFullYear()) days = Math.max(1, (Date.now() - new Date(+yv, 0, 1)) / 864e5);
  $('k-day').textContent = Math.round(pages / days);
  $('k-rate').textContent = rated.length ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(2) : '–';
  const gp = yv === 'all' ? null : Math.round(100 * L.length / goal); $('k-goal').textContent = gp == null ? '–' : gp + '%'; $('k-goalbar').style.width = (gp == null ? 0 : Math.min(100, gp)) + '%';
  // timeline
  const tl = $('timeline'); tl.innerHTML = '';
  const groups = yv === 'all'
    ? [...new Set(BOOKS.filter(b => b.date).map(b => b.date.getFullYear()))].sort((a, b) => b - a).map(y => [String(y), BOOKS.filter(b => b.date && b.date.getFullYear() === y)])
    : MON.map((m, i) => [m, L.filter(b => b.date && b.date.getMonth() === i)]);
  groups.forEach(([lab, list]) => { const r = document.createElement('div'); r.className = 'mrow';
    r.innerHTML = `<div class="m">${lab}<b>${list.length}</b></div><div class="books"></div>`; const bx = r.querySelector('.books');
    if (!list.length) bx.innerHTML = '<span class="empty">—</span>';
    list.sort((a, b) => a.date - b.date).forEach(b => bx.appendChild(coverEl(b))); tl.appendChild(r); });
  // years
  const years = [...new Set(BOOKS.filter(b => b.date).map(b => b.date.getFullYear()))].sort().slice(-8);
  const yc = years.map(y => BOOKS.filter(b => b.date && b.date.getFullYear() === y).length);
  bars($('c-year'), years.map(String), yc, years.indexOf(+yv));
  const best = years[yc.indexOf(Math.max(...yc))]; $('yr-note').textContent = years.length ? `Your biggest year: ${best}, with ${Math.max(...yc)} books.` : '';
  const rc = [1, 2, 3, 4, 5].map(r => L.filter(b => Math.round(b.rating) === r).length);
  bars($('c-rate'), ['1★', '2★', '3★', '4★', '5★'], rc, rc.indexOf(Math.max(...rc)));
  $('rt-note').textContent = rated.length ? `${rc[4]} five-star read${rc[4] === 1 ? '' : 's'} out of ${rated.length} rated.` : 'No ratings in this file.';
  // authors
  const au = {}; L.forEach(b => b.author && (au[b.author] = (au[b.author] || 0) + 1));
  const top = Object.entries(au).sort((a, b) => b[1] - a[1]).slice(0, 6);
  $('authors').innerHTML = top.map(([a, n], i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><span>${esc(a)}</span><span class="c">${n} book${n > 1 ? 's' : ''}</span></li>`).join('') || '<li><span></span><span>No authors in this file</span></li>';
  // extremes
  const wp = L.filter(b => b.pages).sort((a, b) => b.pages - a.pages), ex = $('extremes'); ex.innerHTML = '';
  if (wp.length) [['Longest', wp[0]], ['Shortest', wp[wp.length - 1]]].forEach(([k, b]) => { const x = document.createElement('div'); x.className = 'x';
    x.appendChild(coverEl(b)); const t = document.createElement('div'); t.innerHTML = `<small>${k}</small><strong>${esc(shortTitle(b.title))}</strong><span>${esc(b.author)} · ${b.pages.toLocaleString('en-US')} pages</span>`; x.appendChild(t); ex.appendChild(x); });
  else ex.innerHTML = '<p class="sub">No page counts in this file.</p>';
  card(yv, L, pages, rated, au); compare();
}

// ---------- Year in Books card ----------
const THEMES = {
  midnight: {name: 'Midnight', free: true, bg: '#14182b', fg: '#f4f1ea', accent: '#e9c46a', soft: '#a8adc4', serif: true},
  paper: {name: 'Paper', bg: '#f3eee3', fg: '#1d1a15', accent: '#8c2232', soft: '#6b6355', serif: true},
  oxblood: {name: 'Oxblood', bg: '#5c1621', fg: '#fbf3ea', accent: '#f2c6a0', soft: '#e0b3ad', serif: true},
  forest: {name: 'Forest', bg: '#1f3329', fg: '#f1eee2', accent: '#d9b25f', soft: '#a9bfae', serif: true},
  blush: {name: 'Blush', bg: '#f6dcd4', fg: '#3a1d1d', accent: '#b23a48', soft: '#7d5555', serif: false},
  noir: {name: 'Noir', bg: '#0c0c0d', fg: '#f5f5f5', accent: '#ff5a5f', soft: '#9a9aa2', serif: false}
};
let THEME = 'midnight', CARD_TOKEN = 0;
const imgCache = {};
function loadImg(u) {
  if (!imgCache[u]) imgCache[u] = new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.referrerPolicy = 'no-referrer';
    im.onload = () => res(im.naturalWidth > 8 ? im : null); im.onerror = () => res(null); im.src = u; setTimeout(() => res(null), 8000); });
  return imgCache[u];
}
async function card(yv, L, pages, rated, au) {
  const tok = ++CARD_TOKEN, cv = $('c-card'), post = $('fmt').value === 'post', W = 1080, H = post ? 1350 : 1920;
  const t = THEMES[THEME] || THEMES.midnight, SER = t.serif ? 'Fraunces, Georgia, serif' : '"IBM Plex Sans", system-ui, sans-serif';
  const list = L.slice().sort((a, b) => (a.date || 0) - (b.date || 0)), cols = 6, rowsMax = post ? 2 : 3, shown = list.slice(0, cols * rowsMax);
  const imgs = await Promise.all(shown.map(b => coverURL(b) ? loadImg(coverURL(b)) : Promise.resolve(null)));
  if (tok !== CARD_TOKEN) return;
  const draw = useImgs => {
    cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = t.bg; g.fillRect(0, 0, W, H);
    g.textAlign = 'left'; g.fillStyle = t.soft; g.font = `500 30px "IBM Plex Mono", monospace`; g.fillText('MY YEAR IN BOOKS', 80, 130);
    g.fillStyle = t.fg; g.font = `800 ${post ? 150 : 190}px ${SER}`; g.fillText(yv === 'all' ? 'All time' : yv, 72, post ? 290 : 330);
    // cover mosaic
    const top = post ? 350 : 400, gap = 14, cw = (W - 160 - gap * (cols - 1)) / cols, ch = cw * 1.5;
    shown.forEach((b, i) => { const x = 80 + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap), im = useImgs && imgs[i];
      if (im) g.drawImage(im, x, y, cw, ch);
      else { g.fillStyle = PALETTE[hash(b.title) % PALETTE.length]; g.fillRect(x, y, cw, ch); g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `600 17px ${SER}`;
        wrap(g, shortTitle(b.title), x + 12, y + 30, cw - 20, 21, 4); }
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, y, 5, ch); });
    const rows = Math.max(1, Math.ceil(shown.length / cols)), after = top + rows * (ch + gap) + (L.length > shown.length ? 0 : 0);
    if (L.length > shown.length) { g.fillStyle = t.soft; g.font = `500 26px "IBM Plex Mono", monospace`; g.fillText(`+ ${L.length - shown.length} more`, 80, after + 26); }
    // stats
    const sy = after + (post ? 90 : 130), avg = rated.length ? (rated.reduce((s, b) => s + b.rating, 0) / rated.length).toFixed(1) : '–';
    [[String(L.length), 'books'], [pages >= 10000 ? (pages / 1000).toFixed(1) + 'k' : pages.toLocaleString('en-US'), 'pages'], [avg + (rated.length ? '★' : ''), 'avg rating']].forEach(([big, small], i) => {
      const x = 80 + i * 320; g.fillStyle = t.accent; g.font = `800 ${post ? 96 : 120}px ${SER}`; g.fillText(big, x, sy + (post ? 70 : 90));
      g.fillStyle = t.soft; g.font = `500 28px "IBM Plex Mono", monospace`; g.fillText(small.toUpperCase(), x + 4, sy + (post ? 116 : 140)); });
    // month strip
    if (!post) { const m = Array(12).fill(0); L.forEach(b => b.date && m[b.date.getMonth()]++); const mx = Math.max(1, ...m), by = sy + 230, bh = 130, bw = (W - 160) / 12;
      m.forEach((v, i) => { const h = Math.max(v ? 8 : 2, bh * v / mx); g.fillStyle = v === mx && v ? t.accent : t.fg; g.globalAlpha = v === mx && v ? 1 : .55; g.fillRect(80 + i * bw + 6, by + bh - h, bw - 12, h); g.globalAlpha = 1;
        g.fillStyle = t.soft; g.font = `500 22px "IBM Plex Mono", monospace`; g.textAlign = 'center'; g.fillText(MON[i][0], 80 + i * bw + bw / 2, by + bh + 34); g.textAlign = 'left'; }); }
    const ta = Object.entries(au).sort((a, b) => b[1] - a[1])[0];
    if (ta) { g.fillStyle = t.soft; g.font = `500 26px "IBM Plex Mono", monospace`; g.fillText('MOST-READ AUTHOR', 80, H - (post ? 120 : 170)); g.fillStyle = t.fg; g.font = `700 50px ${SER}`; g.fillText(ta[0].slice(0, 30), 80, H - (post ? 62 : 108)); }
    if (!isPro()) { g.textAlign = 'right'; g.font = '500 24px "IBM Plex Mono", monospace'; g.fillStyle = t.soft; g.globalAlpha = .85; g.fillText('shelf stats · yeogreenji.github.io', W - 80, H - 36); g.globalAlpha = 1; g.textAlign = 'left';
      if (!t.free) { g.save(); g.translate(W / 2, H / 2); g.rotate(-.45); g.textAlign = 'center'; g.font = `800 150px ${SER}`; g.fillStyle = 'rgba(127,127,127,.28)'; g.fillText('PREVIEW', 0, 0); g.restore(); } }
  };
  draw(true);
  try { cv.toDataURL(); } catch (e) { draw(false); }
  document.querySelectorAll('#themes button').forEach(b => b.classList.toggle('on', b.dataset.t === THEME));
}
function wrap(g, text, x, y, w, lh, max) { const words = text.split(' '); let line = '', n = 0;
  for (const wd of words) { const tst = line ? line + ' ' + wd : wd; if (g.measureText(tst).width > w && line) { g.fillText(line, x, y + n * lh); line = wd; if (++n >= max) return; } else line = tst; }
  if (line) g.fillText(line, x, y + n * lh); }
const packLink = (medium, label) => `<a href="https://studioyeodan.gumroad.com/l/shelf-stats-card-pack?wanted=true&utm_source=shelf-stats&utm_medium=${medium}&utm_campaign=shelf_stats_app" target="_blank" rel="noopener">${label}</a>`;
function compare() {
  const box = $('cmp');
  if (!isPro()) {
    const a = $('year').value, b = $('y2').value, n = y => BOOKS.filter(x => x.date && x.date.getFullYear() === +y).length, books = c => c + (c === 1 ? ' book' : ' books');
    if (a === 'all' || !b || a === b) box.textContent = 'Pick two different years to compare them. Included in the Card Pack.';
    else box.innerHTML = `${+a}: ${books(n(a))}. ${+b}: ${books(n(b))}. ${packLink('compare', 'See pages and the change side by side, $4 once')}`;
    return;
  }
  $('pro').classList.remove('lock'); const a = $('year').value, b = $('y2').value; if (a === 'all') { box.textContent = 'Pick a single year above.'; return; }
  const f = y => BOOKS.filter(x => x.date && x.date.getFullYear() === +y), A = f(a), B = f(b), pg = L => L.reduce((s, x) => s + x.pages, 0);
  box.textContent = `${a}: ${A.length} books, ${pg(A).toLocaleString('en-US')} pages · ${b}: ${B.length} books, ${pg(B).toLocaleString('en-US')} pages · change ${A.length - B.length >= 0 ? '+' : ''}${A.length - B.length} books`;
}

// ---------- Pro ----------
function isPro() { try { return localStorage.getItem('shelf-pro') === '1'; } catch (e) { return false; } }
async function activate() {
  const key = $('lic').value.trim(); if (!key) return; if (!PRO_PRODUCT_ID) { $('licmsg').textContent = 'The Card Pack opens soon.'; return; }
  $('licmsg').textContent = 'Checking…';
  try { const r = await fetch('https://api.gumroad.com/v2/licenses/verify', {method: 'POST', body: new URLSearchParams({product_id: PRO_PRODUCT_ID, license_key: key, increment_uses_count: 'false'})});
    const j = await r.json(), ok = j.success && !(j.purchase && (j.purchase.subscription_cancelled_at || j.purchase.subscription_failed_at || j.purchase.refunded));
    if (ok) { localStorage.setItem('shelf-pro', '1'); $('licmsg').textContent = 'Card Pack is active.'; render(); } else $('licmsg').textContent = 'That key is not active.';
  } catch (e) { $('licmsg').textContent = 'Could not reach Gumroad.'; }
}

// ---------- example library (real titles, Open Library cover ids) ----------
const SAMPLE = [["Pride and Prejudice", "Jane Austen", "9780141439518", 480], ["Frankenstein", "Mary Shelley", "9780141439471", 273], ["Dracula", "Bram Stoker", "9780141439846", 488], ["Jane Eyre", "Charlotte Brontë", "9780141441146", 624], ["Wuthering Heights", "Emily Brontë", "9780141439556", 416], ["Great Expectations", "Charles Dickens", "9780141439563", 544], ["Emma", "Jane Austen", "9780141439587", 474], ["Persuasion", "Jane Austen", "9780141439686", 249], ["Middlemarch", "George Eliot", "9780141439549", 880], ["Moby-Dick", "Herman Melville", "9780142437247", 720], ["Crime and Punishment", "Fyodor Dostoevsky", "9780143058144", 720], ["Anna Karenina", "Leo Tolstoy", "9780143035008", 864], ["The Picture of Dorian Gray", "Oscar Wilde", "9780141439570", 254], ["Little Women", "Louisa May Alcott", "9780147514011", 512], ["A Tale of Two Cities", "Charles Dickens", "9780141439600", 489], ["Sense and Sensibility", "Jane Austen", "9780141439662", 409], ["Northanger Abbey", "Jane Austen", "9780141439792", 251], ["The Count of Monte Cristo", "Alexandre Dumas", "9780140449266", 1276], ["Heart of Darkness", "Joseph Conrad", "9780141441672", 128], ["The Metamorphosis", "Franz Kafka", "9780553213690", 201], ["The Great Gatsby", "F. Scott Fitzgerald", "9780743273565", 180], ["The War of the Worlds", "H. G. Wells", "9780141441030", 192], ["Alice's Adventures in Wonderland", "Lewis Carroll", "9780141439761", 239], ["Treasure Island", "Robert Louis Stevenson", "9780141321004", 240], ["Mrs Dalloway", "Virginia Woolf", "9780156628709", 194], ["The Age of Innocence", "Edith Wharton", "9780140189704", 301], ["The Secret Garden", "Frances Hodgson Burnett", "9780141321066", 288], ["Anne of Green Gables", "L. M. Montgomery", "9780141321592", 400], ["The Hound of the Baskervilles", "Arthur Conan Doyle", "9780141034324", 256], ["The Awakening", "Kate Chopin", "9780486277868", 116], ["A Room with a View", "E. M. Forster", "9780141183299", 256], ["The Wind in the Willows", "Kenneth Grahame", "9780143039099", 240], ["Bleak House", "Charles Dickens", "9780141439723", 1036], ["Les Misérables", "Victor Hugo", "9780140444308", 1232], ["The Scarlet Letter", "Nathaniel Hawthorne", "9780142437261", 238], ["Siddhartha", "Hermann Hesse", "9780553208849", 152], ["To the Lighthouse", "Virginia Woolf", "9780156907392", 209], ["The Moonstone", "Wilkie Collins", "9780140434088", 528], ["Tess of the d'Urbervilles", "Thomas Hardy", "9780141439594", 518], ["The Woman in White", "Wilkie Collins", "9780141439617", 672], ["Robinson Crusoe", "Daniel Defoe", "9780141439822", 320], ["Gulliver's Travels", "Jonathan Swift", "9780141439495", 362], ["Don Quixote", "Miguel de Cervantes", "9780060934347", 992], ["North and South", "Elizabeth Gaskell", "9780140434248", 452], ["The Odyssey", "Homer", "9780140268867", 560]];
function sampleLoad() {
  let csv = 'Title,Author,My Rating,Number of Pages,Date Read,Exclusive Shelf,ISBN13\n', s = 11;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280, now = new Date(), cy = wrapYear(now);
  SAMPLE.forEach(([t, a, isbn, pages], i) => {
    const y = i < 26 ? cy : i < 38 ? cy - 1 : i < 44 ? cy - 2 : cy - 3;
    const lastM = y === now.getFullYear() ? now.getMonth() : 11, mo = Math.floor(rnd() * (lastM + 1)), d = 1 + Math.floor(rnd() * 27);
    const r = [5, 4, 4, 5, 3, 4, 5, 4, 2, 4][Math.floor(rnd() * 10)];
    csv += `"${t.replace(/"/g, '""')}","${a}",${r},${pages || 250},${y}/${String(mo + 1).padStart(2, '0')}/${String(d).padStart(2, '0')},read,${isbn}\n`;
  });
  load(csv, false, true);
}

// ---------- wire ----------
const file = $('file');
$('pick').onclick = () => file.click();
file.onchange = () => file.files[0] && file.files[0].text().then(t => load(t));
let dc = 0;
addEventListener('dragenter', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { dc++; document.body.classList.add('dragging'); } });
addEventListener('dragleave', () => { if (--dc <= 0) { dc = 0; document.body.classList.remove('dragging'); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); dc = 0; document.body.classList.remove('dragging'); const f = e.dataTransfer.files[0]; f && f.text().then(t => load(t)); });
$('themes').innerHTML = Object.entries(THEMES).map(([k, t]) => `<button data-t="${k}" title="${t.name}${t.free ? ' (free)' : ' (Card Pack)'}" aria-label="${t.name}" style="background:linear-gradient(135deg,${t.bg} 55%,${t.accent} 55%)">${t.free ? '' : '<span class="lk">$</span>'}</button>`).join('');
$('themes').onclick = e => { const b = e.target.closest('button'); if (b) { THEME = b.dataset.t; render(); } };
$('fmt').onchange = render; $('year').onchange = render; $('goal').oninput = render; $('y2').onchange = compare; $('activate').onclick = activate;
$('save').onclick = () => { if (!isPro() && !THEMES[THEME].free) { $('licmsg').innerHTML = `The ${THEMES[THEME].name} theme is preview only. ${packLink('theme', 'Get all 6 themes without the PREVIEW mark, $4 once')}, or save this card in Midnight for free.`; return; }
  const a = document.createElement('a'); try { a.href = $('c-card').toDataURL('image/png'); } catch (e) { return; } a.download = 'year-in-books-' + THEME + '.png'; a.click(); };
let saved = ''; try { saved = localStorage.getItem('shelf-csv') || ''; } catch (e) {}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => BOOKS.length && render());
if (saved) load(saved, false); else sampleLoad();
})();
