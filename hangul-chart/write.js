// Write-it-now pad for the Hangul chart pages. Stroke data: boxes of 100x100, one entry per stroke.
// A line is [x,y,x,y,...]; a circle is ["C",cx,cy,r], written from the top, counter-clockwise.
(function () {
  const S = {"ㄱ":[[20,20,80,20,80,85]],"ㄴ":[[25,15,25,80,85,80]],"ㄷ":[[20,20,80,20],[20,20,20,80,82,80]],"ㄹ":[[20,15,80,15,80,48],[20,48,80,48],[20,48,20,85,82,85]],"ㅁ":[[22,20,22,80],[22,20,78,20,78,80],[22,80,78,80]],"ㅂ":[[25,15,25,85],[75,15,75,85],[25,48,75,48],[25,85,75,85]],"ㅅ":[[50,15,18,85],[45,47,85,85]],"ㅇ":[["C",50,50,32]],"ㅈ":[[20,18,78,18,20,85],[52,48,85,85]],"ㅊ":[[50,4,50,18],[20,28,78,28,20,90],[52,57,85,90]],"ㅋ":[[20,18,80,18,80,85],[22,50,80,50]],"ㅌ":[[22,18,80,18],[22,50,78,50],[22,18,22,82,84,82]],"ㅍ":[[15,20,85,20],[35,20,35,80],[65,20,65,80],[12,80,88,80]],"ㅎ":[[50,4,50,17],[20,27,80,27],["C",50,63,22]],"ㅏ":[[45,10,45,90],[45,50,75,50]],"ㅑ":[[45,10,45,90],[45,38,75,38],[45,62,75,62]],"ㅓ":[[25,50,55,50],[55,10,55,90]],"ㅕ":[[25,38,55,38],[25,62,55,62],[55,10,55,90]],"ㅗ":[[50,30,50,62],[12,62,88,62]],"ㅛ":[[38,30,38,62],[62,30,62,62],[12,62,88,62]],"ㅜ":[[12,40,88,40],[50,40,50,76]],"ㅠ":[[12,40,88,40],[38,40,38,76],[62,40,62,76]],"ㅡ":[[12,50,88,50]],"ㅣ":[[50,10,50,90]],"ㅐ":[[32,10,32,90],[32,50,54,50],[70,10,70,90]],"ㅒ":[[32,10,32,90],[32,38,54,38],[32,62,54,62],[70,10,70,90]],"ㅔ":[[16,50,40,50],[40,10,40,90],[70,10,70,90]],"ㅖ":[[16,38,40,38],[16,62,40,62],[40,10,40,90],[70,10,70,90]],"ㅘ":[[32,40,32,66],[8,66,56,66],[70,10,70,90],[70,48,92,48]],"ㅙ":[[26,40,26,66],[5,66,46,66],[58,10,58,90],[58,48,75,48],[88,10,88,90]],"ㅚ":[[35,40,35,66],[8,66,62,66],[78,10,78,90]],"ㅝ":[[5,46,56,46],[30,46,30,78],[60,30,77,30],[77,10,77,90]],"ㅞ":[[4,50,44,50],[24,50,24,78],[48,32,63,32],[63,10,63,90],[88,10,88,90]],"ㅟ":[[8,46,62,46],[35,46,35,78],[78,10,78,90]],"ㅢ":[[8,58,62,58],[78,10,78,90]],"ㄲ":[[12.0,20,42.0,20,42.0,85],[60.0,20,90.0,20,90.0,85]],"ㄸ":[[12.0,20,42.0,20],[12.0,20,12.0,80,43.0,80],[60.0,20,90.0,20],[60.0,20,60.0,80,91.0,80]],"ㅃ":[[14.5,15,14.5,85],[39.5,15,39.5,85],[14.5,48,39.5,48],[14.5,85,39.5,85],[62.5,15,62.5,85],[87.5,15,87.5,85],[62.5,48,87.5,48],[62.5,85,87.5,85]],"ㅆ":[[27.0,15,11.0,85],[24.5,47,44.5,85],[75.0,15,59.0,85],[72.5,47,92.5,85]],"ㅉ":[[12.0,18,41.0,18,12.0,85],[28.0,48,44.5,85],[60.0,18,89.0,18,60.0,85],[76.0,48,92.5,85]]};
  const ORDER = [...document.querySelectorAll('td.n')].map(t => t.textContent.trim()).filter(c => S[c]);
  const box = document.getElementById('write'); if (!box || !ORDER.length) return;
  const T = {
    en: { start: n => `Start at dot ${n} and follow the arrow.`, dir: 'Right shape, other direction. Follow the arrow.', shape: n => `Not quite. Start at dot ${n} and trace the gray line to the end.`, circle: 'Go counter-clockwise from the top, all the way round.', good: (c, k, n) => `${c} done. ${k} of ${n} letters written.`, tap: 'Write' },
    es: { start: n => `Empieza en el punto ${n} y sigue la flecha.`, dir: 'La forma está bien, pero al revés. Sigue la flecha.', shape: n => `Casi. Empieza en el punto ${n} y repasa la línea gris hasta el final.`, circle: 'Empieza arriba y da toda la vuelta en sentido antihorario.', good: (c, k, n) => `${c} lista. Llevas ${k} de ${n} letras.`, tap: 'Escribir' },
    ja: { start: n => `${n}の点から矢印の向きに書きます。`, dir: '形は合っています。向きが逆なので、矢印のとおりに。', shape: n => `もう少し。${n}の点から灰色の線を最後までなぞります。`, circle: '上から反時計回りに、ぐるっと一周します。', good: (c, k, n) => `${c} が書けました。${n}文字中 ${k}文字。`, tap: '書く' }
  }[document.documentElement.lang] || null;
  if (!T) return;
  const $ = s => box.querySelector(s), NS = 'http://www.w3.org/2000/svg', svg = $('svg'), TOL = 24;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let cur = ORDER[0], step = 0, pts = null, live = null, timers = [];
  const done = new Set();
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
  const pairs = s => { const o = []; for (let i = 0; i < s.length; i += 2) o.push([s[i], s[i + 1]]); return o; };
  const circle = s => s[0] === 'C';
  // Sampled centre line of a stroke. Half-width circles (none today) would still work.
  const line = s => circle(s) ? Array.from({ length: 41 }, (_, i) => { const a = -Math.PI / 2 - i / 40 * 2 * Math.PI; return [s[1] + s[3] * Math.cos(a), s[2] + s[3] * Math.sin(a)]; }) : pairs(s);
  const d = p => 'M' + p.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('L');
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const near = (p, path) => Math.min(...path.map(q => dist(p, q)));
  function dot(s, n) {
    const p = line(s), a = p[0], g = el('g', { class: 'dot' });
    const q = circle(s) ? p[3] : p[1], L = dist(a, q) || 1, u = [(q[0] - a[0]) / L, (q[1] - a[1]) / L], t = [a[0] + u[0] * 17, a[1] + u[1] * 17];
    el('path', { d: `M${a}L${t}M${t[0] - u[0] * 5 - u[1] * 4},${t[1] - u[1] * 5 + u[0] * 4}L${t}L${t[0] - u[0] * 5 + u[1] * 4},${t[1] - u[1] * 5 - u[0] * 4}` }, g);
    el('circle', { cx: a[0], cy: a[1], r: 6 }, g); el('text', { x: a[0], y: a[1] + 3.2 }, g).textContent = n;
  }
  function draw() {
    svg.innerHTML = '';
    S[cur].forEach((s, i) => el('path', { class: i < step ? 'ink' : 'ghost', d: d(line(s)) }));
    if (step < S[cur].length) dot(S[cur][step], step + 1);
    live = el('path', { class: 'pen' });
  }
  const say = (t, ok) => { $('.msg').textContent = t; $('.msg').classList.toggle('ok', !!ok); };
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  function load(c, hint) { stop(); cur = c; step = 0; draw(); $('.ltr').textContent = c; const row = [...document.querySelectorAll('td.n')].find(t => t.textContent.trim() === c).parentNode.children; $('.rom').textContent = row[1].textContent; $('.tip').textContent = row[2].textContent; if (hint !== false) say(T.start(1)); }
  function demo() {
    stop(); step = 0; draw(); let t = 0;
    S[cur].forEach((s, i) => { timers.push(setTimeout(() => { if (!i) svg.querySelectorAll('.dot').forEach(x => x.remove()); const p = el('path', { class: 'ink', d: d(line(s)) }), L = p.getTotalLength();
      if (!still) { p.style.strokeDasharray = L; p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 480, easing: 'ease-in-out' }); } }, t)); t += 620; });
    timers.push(setTimeout(() => { step = 0; draw(); say(T.start(1)); }, t + 500));
  }
  function judge(u) {
    const s = S[cur][step], e = line(s), n = step + 1;
    if (circle(s)) {
      let area = 0; u.forEach((p, i) => { const q = u[(i + 1) % u.length]; area += p[0] * q[1] - q[0] * p[1]; });
      if (Math.max(...e.map(p => near(p, u))) > TOL) return T.circle;
      return area < 0 ? '' : T.circle;
    }
    const a = e[0], z = e[e.length - 1], A = u[0], Z = u[u.length - 1];
    if (dist(A, z) < TOL && dist(Z, a) < TOL && dist(a, z) > TOL) return T.dir;
    if (dist(A, a) > TOL || dist(A, a) > dist(A, z)) return T.start(n);
    if (dist(Z, z) > TOL || e.some(p => near(p, u) > TOL)) return T.shape(n);
    return '';
  }
  const at = ev => { const r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 120 - 10, (ev.clientY - r.top) / r.height * 120 - 10]; };
  svg.addEventListener('pointerdown', ev => { if (timers.length) { stop(); step = 0; draw(); } if (step >= S[cur].length) load(cur); pts = [at(ev)]; svg.setPointerCapture(ev.pointerId); ev.preventDefault(); });
  svg.addEventListener('pointermove', ev => { if (!pts) return; pts.push(at(ev)); live.setAttribute('d', d(pts)); });
  const end = () => {
    if (!pts) return; const u = []; pts.forEach((p, i) => { if (i) { const q = pts[i - 1], k = Math.ceil(dist(p, q) / 4); for (let j = 1; j < k; j++) u.push([q[0] + (p[0] - q[0]) * j / k, q[1] + (p[1] - q[1]) * j / k]); } u.push(p); }); pts = null;
    const bad = judge(u); if (bad) { draw(); say(bad); return; }
    step++; draw();
    if (step < S[cur].length) say(T.start(step + 1));
    else { done.add(cur); say(T.good(cur, done.size, ORDER.length), true); $('.after').hidden = false; }
  };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', () => { pts = null; draw(); });
  const go = k => load(ORDER[(ORDER.indexOf(cur) + k + ORDER.length) % ORDER.length]);
  $('.next').onclick = () => go(1); $('.prev').onclick = () => go(-1); $('.show').onclick = demo; $('.again').onclick = () => load(cur);
  document.querySelectorAll('td.n').forEach(t => { const c = t.textContent.trim(); if (!S[c]) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'pick'; b.textContent = c; b.setAttribute('aria-label', T.tap + ' ' + c); b.onclick = () => { load(c); box.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); }; t.textContent = ''; t.appendChild(b); });
  box.hidden = false; load(cur);
})();
