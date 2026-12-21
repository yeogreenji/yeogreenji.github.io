// node render.js out_dir [app_url] [stills=1.0,2.5]
// Draws every frame of the Sketch Shorts page at the times in out_dir/timing.json (from voice_timing.py),
// writes out_dir/frames/*.jpg (or stills/), and out_dir/captions.page.srt from the page's own caption code
// so the two caption files can be compared. Then:
//   ffmpeg -framerate 30 -i frames/%05d.jpg -i voice.wav -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -shortest out.mp4
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const out = process.argv[2], url = process.argv[3] || 'https://yeogreenji.github.io/sketch-shorts/', only = process.argv[4];
const screen = JSON.parse(fs.readFileSync(path.join(out, 'screen.json'), 'utf8'));
const tm = JSON.parse(fs.readFileSync(path.join(out, 'timing.json'), 'utf8'));
const FPS = 30;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({viewport: {width: 1200, height: 900}});
  await p.goto(url, {waitUntil: 'networkidle'});
  const srt = await p.evaluate(async ({screen, tm, wm}) => {
    document.getElementById('theme').value = 'white';
    document.getElementById('speed').value = '1';
    await document.fonts.load('700 100px Caveat'); await document.fonts.load('400 40px Patrick');
    localStorage.setItem('ss-pro', '1');                    // our own renders: no 12-scene free cap
    window.SketchShorts.build(screen.join('\n'), true);
    window.SketchShorts.applyVoiceTiming(tm);
    window.SketchShorts.project.wm = wm;                    // keep the "made with Sketch Shorts" line unless WM=0
    window.__cv = document.getElementById('stage');
    return window.SketchShorts.srt();
  }, {screen, tm, wm: process.env.WM !== '0'});
  fs.writeFileSync(path.join(out, 'captions.page.srt'), srt);
  const dir = path.join(out, only ? 'stills' : 'frames');
  fs.mkdirSync(dir, {recursive: true});
  const times = only ? only.split(',').map(Number) : [...Array(Math.ceil(tm.total * FPS)).keys()].map(i => i / FPS);
  for (let i = 0; i < times.length; i += 15) {
    const jpgs = await p.evaluate(ts => ts.map(T => { window.SketchShorts.frame(T); return window.__cv.toDataURL('image/jpeg', 0.9); }), times.slice(i, i + 15));
    jpgs.forEach((d, k) => fs.writeFileSync(path.join(dir, String(i + k).padStart(5, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')));
  }
  console.log(times.length, 'frames ->', dir);
  await b.close();
})();
