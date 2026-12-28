// Sketch Shorts — turn a short script into a hand-drawn video, entirely in the browser.
(() => {
'use strict';
const DW = 1080, DH = 1920, FPS = 30;          // design space (9:16). Other sizes scale this layout.
const PRO_PRODUCT_ID = window.SKETCH_PRO_PRODUCT_ID || 'Es2yvn9PE9OAHYreUaV0Gg==';   // Gumroad product id for the Pro membership
const FREE_EXPORTS_PER_DAY = 3, FREE_SCENES = 12, PRO_SCENES = 60;
const $ = id => document.getElementById(id);
const cv = $('stage'), ctx = cv.getContext('2d');
let W = DW, H = DH;
const gen = rough.generator();
const svgNS = 'http://www.w3.org/2000/svg';
const meas = document.createElementNS(svgNS, 'svg'); meas.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.appendChild(meas);
const measPath = document.createElementNS(svgNS, 'path'); meas.appendChild(measPath);
const pathLen = d => { measPath.setAttribute('d', d); try { return measPath.getTotalLength() || 1; } catch (e) { return 1; } };

const THEMES = {
  paper: {bg: '#f7f1e3', ink: '#1d2a33', accent: '#c2410c', soft: '#55606a', grain: .09},
  white: {bg: '#ffffff', ink: '#16202a', accent: '#2563eb', soft: '#5b6670', grain: .05},
  chalk: {bg: '#1f2d27', ink: '#f2f2ea', accent: '#f2c94c', soft: '#b9c7bf', grain: .14, dark: 1},
  blueprint: {bg: '#16406b', ink: '#eaf3ff', accent: '#ffd166', soft: '#a9c4e4', grain: .12, dark: 1, grid: 'rgba(255,255,255,.10)'},
  notebook: {bg: '#fbfaf5', ink: '#1d2a33', accent: '#d64545', soft: '#5b6670', grain: .06, lines: 1},
  sunset: {bg: '#ffe1c7', ink: '#3b1f2b', accent: '#e4572e', soft: '#7a4b55', grain: .08},
  mint: {bg: '#e6f6ef', ink: '#123b30', accent: '#0f8a68', soft: '#4c6b62', grain: .06},
  night: {bg: '#111827', ink: '#f9fafb', accent: '#f472b6', soft: '#9ca3af', grain: .1, dark: 1},
};
const SIZES = {'9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350], '16:9': [1920, 1080]};

// ---------- doodle icons (drawn in a 300x300 box) ----------
const ICONS = {
  money: g => [g.rectangle(20, 70, 260, 160, {}), g.circle(150, 150, 100, {}), g.path('M176 118 Q166 104 148 104 Q118 104 120 128 Q122 146 150 150 Q180 154 180 174 Q180 198 150 198 Q128 198 118 184', {}), g.path('M150 88 V212', {}), g.path('M48 92 l18 0 M48 92 l0 18 M252 208 l-18 0 M252 208 l0 -18', {})],
  clock: g => [g.circle(150, 150, 240, {}), g.line(150, 150, 150, 70, {}), g.line(150, 150, 205, 175, {})],
  heart: g => [g.path('M150 250 C40 170 40 60 110 60 C140 60 150 90 150 100 C150 90 160 60 190 60 C260 60 260 170 150 250 Z', {})],
  check: g => [g.rectangle(40, 40, 220, 220, {}), g.linearPath([[85, 155], [135, 205], [225, 95]], {})],
  book: g => [g.path('M150 80 Q90 50 30 70 V250 Q90 230 150 255 Q210 230 270 250 V70 Q210 50 150 80 Z', {}), g.line(150, 80, 150, 255, {})],
  house: g => [g.rectangle(60, 140, 180, 140, {}), g.linearPath([[40, 150], [150, 40], [260, 150]], {}), g.rectangle(130, 200, 40, 80, {})],
  bulb: g => [g.circle(150, 120, 150, {}), g.rectangle(115, 195, 70, 50, {}), g.line(120, 260, 180, 260, {}), g.line(150, 15, 150, -10, {}), g.line(60, 50, 40, 30, {}), g.line(240, 50, 260, 30, {})],
  up: g => [g.linearPath([[30, 250], [110, 170], [160, 210], [260, 80]], {}), g.linearPath([[200, 80], [260, 80], [260, 140]], {})],
  down: g => [g.linearPath([[30, 70], [110, 150], [160, 110], [260, 240]], {}), g.linearPath([[200, 240], [260, 240], [260, 180]], {})],
  star: g => [g.polygon([[150, 20], [185, 110], [280, 115], [205, 175], [235, 270], [150, 215], [65, 270], [95, 175], [20, 115], [115, 110]], {})],
  person: g => [g.circle(150, 95, 112, {}), g.path('M40 285 Q44 178 150 176 Q256 178 260 285', {}), g.path('M112 100 q6 -8 12 0 M176 100 q6 -8 12 0 M128 128 q22 16 44 0', {})],
  bank: g => [g.polygon([[150, 25], [275, 90], [25, 90]], {}), g.line(25, 105, 275, 105, {}), g.line(60, 120, 60, 235, {}), g.line(120, 120, 120, 235, {}), g.line(180, 120, 180, 235, {}), g.line(240, 120, 240, 235, {}), g.rectangle(15, 245, 270, 30, {})],
  percent: g => [g.circle(85, 85, 80, {}), g.circle(215, 215, 80, {}), g.line(240, 40, 60, 260, {})],
  warning: g => [g.polygon([[150, 30], [280, 260], [20, 260]], {}), g.line(150, 100, 150, 185, {}), g.circle(150, 222, 14, {})],
  calendar: g => [g.rectangle(30, 60, 240, 210, {}), g.line(30, 115, 270, 115, {}), g.line(90, 35, 90, 85, {}), g.line(210, 35, 210, 85, {}), g.linearPath([[100, 190], [140, 225], [205, 150]], {})],
  rocket: g => [g.path('M150 20 C210 70 220 160 190 220 H110 C80 160 90 70 150 20 Z', {}), g.circle(150, 110, 44, {}), g.linearPath([[110, 180], [70, 240], [112, 222]], {}), g.linearPath([[190, 180], [230, 240], [188, 222]], {}), g.path('M130 230 Q150 290 170 230', {})],
  target: g => [g.circle(150, 150, 240, {}), g.circle(150, 150, 150, {}), g.circle(150, 150, 60, {}), g.line(150, 150, 270, 30, {}), g.linearPath([[240, 30], [270, 30], [270, 60]], {})],
  phone: g => [g.rectangle(90, 20, 120, 260, {}), g.line(130, 45, 170, 45, {}), g.circle(150, 250, 18, {})],
  chart: g => [g.linearPath([[30, 30], [30, 270], [280, 270]], {}), g.rectangle(60, 190, 40, 80, {}), g.rectangle(130, 130, 40, 140, {}), g.rectangle(200, 70, 40, 200, {})],
  coffee: g => [g.path('M60 100 H210 V200 Q210 260 135 260 Q60 260 60 200 Z', {}), g.path('M210 130 Q265 130 255 175 Q248 205 210 200', {}), g.path('M100 80 Q85 55 100 30 M140 80 Q125 55 140 30 M180 80 Q165 55 180 30', {})],
  gift: g => [g.rectangle(40, 120, 220, 150, {}), g.rectangle(30, 90, 240, 40, {}), g.line(150, 90, 150, 270, {}), g.path('M150 90 Q100 30 80 70 Q80 90 150 90 Q200 30 220 70 Q220 90 150 90', {})],
  lock: g => [g.rectangle(60, 130, 180, 140, {}), g.path('M95 130 V90 Q95 35 150 35 Q205 35 205 90 V130', {}), g.circle(150, 195, 30, {}), g.line(150, 205, 150, 235, {})],
  globe: g => [g.circle(150, 150, 240, {}), g.ellipse(150, 150, 110, 240, {}), g.line(30, 150, 270, 150, {}), g.path('M50 90 Q150 110 250 90 M50 210 Q150 190 250 210', {})],
  fire: g => [g.path('M150 20 C200 90 250 120 240 190 C230 260 180 280 150 280 C110 280 60 250 60 190 C60 140 100 120 110 80 C130 120 150 120 150 20 Z', {}), g.path('M150 270 C120 270 110 240 120 215 C130 190 150 190 150 160 C175 190 190 210 180 240 C175 262 165 270 150 270', {})],
  trophy: g => [g.path('M90 40 H210 V120 Q210 190 150 190 Q90 190 90 120 Z', {}), g.path('M90 70 Q40 70 45 110 Q50 150 95 150 M210 70 Q260 70 255 110 Q250 150 205 150', {}), g.line(150, 190, 150, 240, {}), g.rectangle(95, 240, 110, 35, {})],
  question: g => [g.path('M95 100 Q95 40 150 40 Q210 40 210 95 Q210 140 150 160 V200', {}), g.circle(150, 250, 26, {})],
  bolt: g => [g.polygon([[170, 15], [70, 165], [140, 165], [120, 285], [230, 120], [160, 120]], {})],
  cart: g => [g.linearPath([[20, 50], [70, 50], [105, 200], [240, 200], [270, 90], [85, 90]], {}), g.circle(120, 250, 40, {}), g.circle(220, 250, 40, {})],
  plane: g => [g.polygon([[20, 150], [280, 40], [200, 270], [150, 180]], {}), g.line(150, 180, 280, 40, {})],
  dumbbell: g => [g.rectangle(30, 100, 40, 100, {}), g.rectangle(230, 100, 40, 100, {}), g.rectangle(70, 120, 25, 60, {}), g.rectangle(205, 120, 25, 60, {}), g.line(95, 150, 205, 150, {})],
  leaf: g => [g.path('M40 260 C40 120 120 40 270 30 C260 180 180 260 40 260 Z', {}), g.path('M40 260 Q140 160 220 90', {})],
  music: g => [g.line(110, 220, 110, 50, {}), g.line(230, 190, 230, 30, {}), g.line(110, 50, 230, 30, {}), g.ellipse(80, 225, 70, 50, {}), g.ellipse(200, 195, 70, 50, {})],
  camera: g => [g.rectangle(30, 90, 240, 170, {}), g.rectangle(100, 55, 90, 35, {}), g.circle(150, 175, 110, {}), g.circle(150, 175, 50, {})],
  mail: g => [g.rectangle(25, 70, 250, 170, {}), g.linearPath([[25, 70], [150, 170], [275, 70]], {})],
  pencil: g => [g.polygon([[60, 270], [40, 210], [210, 40], [270, 100], [100, 270]], {}), g.line(40, 210, 100, 270, {}), g.line(185, 65, 245, 125, {})],
  smile: g => [g.circle(150, 150, 240, {}), g.circle(110, 120, 22, {}), g.circle(190, 120, 22, {}), g.path('M95 180 Q150 240 205 180', {})],
  sad: g => [g.circle(150, 150, 240, {}), g.circle(110, 120, 22, {}), g.circle(190, 120, 22, {}), g.path('M95 225 Q150 170 205 225', {})],
  key: g => [g.circle(85, 150, 110, {}), g.line(140, 150, 280, 150, {}), g.line(240, 150, 240, 195, {}), g.line(270, 150, 270, 185, {})],
  food: g => [g.path('M30 160 H270 Q270 260 150 260 Q30 260 30 160 Z', {}), g.path('M80 130 Q100 80 150 110 Q200 70 220 130', {}), g.line(150, 40, 150, 100, {})],
  card: g => [g.rectangle(20, 70, 260, 165, {}), g.line(20, 110, 280, 110, {}), g.rectangle(45, 140, 55, 40, {}), g.line(150, 200, 250, 200, {})],
  piggy: g => [g.ellipse(150, 165, 230, 160, {}), g.circle(250, 160, 40, {}), g.line(85, 235, 85, 270, {}), g.line(205, 235, 205, 270, {}), g.line(125, 90, 175, 90, {}), g.path('M95 105 L80 70 L120 92', {}), g.circle(205, 140, 10, {})],
  wallet: g => [g.rectangle(30, 80, 240, 170, {}), g.path('M30 80 Q30 50 60 50 H230 V80', {}), g.rectangle(190, 135, 80, 55, {}), g.circle(215, 162, 10, {})],
  receipt: g => [g.linearPath([[70, 20], [230, 20], [230, 280], [205, 260], [180, 280], [150, 260], [120, 280], [95, 260], [70, 280], [70, 20]], {}), g.line(100, 80, 200, 80, {}), g.line(100, 125, 200, 125, {}), g.line(100, 170, 170, 170, {}), g.line(100, 215, 200, 215, {})],
  bed: g => [g.line(20, 120, 20, 260, {}), g.rectangle(20, 180, 260, 50, {}), g.line(280, 160, 280, 260, {}), g.rectangle(40, 145, 70, 35, {}), g.path('M200 60 h40 l-40 40 h40 M150 30 h25 l-25 25 h25', {})],
  water: g => [g.path('M85 40 H215 L195 270 H105 Z', {}), g.path('M95 120 Q150 105 205 120', {}), g.path('M150 160 Q130 190 150 210 Q170 190 150 160', {})],
  sun: g => [g.circle(150, 150, 120, {}), g.line(150, 15, 150, 55, {}), g.line(150, 245, 150, 285, {}), g.line(15, 150, 55, 150, {}), g.line(245, 150, 285, 150, {}), g.line(55, 55, 82, 82, {}), g.line(218, 218, 245, 245, {}), g.line(245, 55, 218, 82, {}), g.line(55, 245, 82, 218, {})],
  moon: g => [g.path('M190 40 A120 120 0 1 0 260 200 A95 95 0 1 1 190 40 Z', {}), g.path('M70 60 l8 18 18 8 -18 8 -8 18 -8 -18 -18 -8 18 -8 Z', {})],
  laptop: g => [g.rectangle(55, 50, 190, 135, {}), g.linearPath([[20, 230], [55, 185], [245, 185], [280, 230], [20, 230]], {}), g.line(125, 210, 175, 210, {})],
  chat: g => [g.path('M30 50 H230 Q250 50 250 70 V160 Q250 180 230 180 H110 L60 230 V180 H50 Q30 180 30 160 Z', {}), g.circle(90, 115, 12, {}), g.circle(140, 115, 12, {}), g.circle(190, 115, 12, {})],
  brain: g => [g.path('M150 50 Q100 20 70 60 Q30 70 40 115 Q15 150 45 185 Q45 240 100 240 Q125 265 150 245 Q175 265 200 240 Q255 240 255 185 Q285 150 260 115 Q270 70 230 60 Q200 20 150 50 Z', {}), g.line(150, 50, 150, 245, {}), g.path('M80 120 Q110 110 120 140 M220 120 Q190 110 180 140 M90 190 Q115 175 130 195 M210 190 Q185 175 170 195', {})],
  hourglass: g => [g.line(70, 25, 230, 25, {}), g.line(70, 275, 230, 275, {}), g.path('M85 25 Q85 120 150 150 Q215 120 215 25 M85 275 Q85 180 150 150 Q215 180 215 275', {}), g.path('M115 250 Q150 215 185 250 Z', {})],
};
const ICON_NAMES = Object.keys(ICONS);
const ALIAS = {rate: 'percent', bank: 'bank', time: 'clock', idea: 'bulb', home: 'house', growth: 'up', grow: 'up', loss: 'down', goal: 'target', win: 'trophy', mobile: 'phone', graph: 'chart', stats: 'chart', present: 'gift', secure: 'lock', world: 'globe', hot: 'fire', energy: 'bolt', shop: 'cart', travel: 'plane', gym: 'dumbbell', fitness: 'dumbbell', nature: 'leaf', song: 'music', photo: 'camera', email: 'mail', write: 'pencil', happy: 'smile', yes: 'check', no: 'warning', love: 'heart', cash: 'money', date: 'calendar', learn: 'book', ask: 'question', why: 'question'};
const KEYWORDS = [
  ['question', /\?\s*$/],
  ['card', /\b(credit card|card|apr|swipe)\b/i],
  ['piggy', /\b(save|saving|savings|saved|piggy|emergency fund|nest egg)\b/i],
  ['wallet', /\b(wallet|spend|spending|paycheck)\b/i],
  ['receipt', /\b(bills?|receipts?|expenses?|subscriptions?|fees?|tax|taxes)\b/i],
  ['bed', /\b(sleep|bed|nap|rest|tired)\b/i],
  ['water', /\b(water|drinks?|drinking|hydrate|hydration|soda|juice)\b/i],
  ['sun', /\b(sun|morning|wake|sunlight|outside|light|bright)\b/i],
  ['moon', /\b(night|evening|moon|bedtime)\b/i],
  ['laptop', /\b(laptop|computer|online|website|code|remote)\b/i],
  ['chat', /\b(talk|chat|ask|reply|comment|dm)\b/i],
  ['brain', /\b(brain|think|mind|memory|remember|mental)\b/i],
  ['hourglass', /\b(years|forever|takes)\b/i],
  ['bank', /\b(bank|banks|account|accounts|credit score|mortgage)\b/i],
  ['percent', /%|\b(percent|rate|rates|apy)\b/i],
  ['rocket', /\b(?:launch|rocket|start ?up|ship|boost)\w{0,4}\b/i],
  ['target', /\b(?:goal|target|aim|focus|niche)\w{0,4}\b/i],
  ['trophy', /\b(?:win|winner|best|champion|award|prize)\w{0,4}\b/i],
  ['chart', /%|\b(?:chart|graph|stats|data|percent|revenue|sales)\w{0,4}\b/i],
  ['phone', /\b(?:phone|app|scroll|social|tiktok|instagram|youtube|screen|subscriber|follower|creator|views)\w{0,4}\b/i],
  ['coffee', /\b(?:coffee|coffees|latte|lattes|tea|teas|espresso|cafe|cafes|café|caffeine)\b/i],
  ['food', /\b(?:food|eat|meal|cook|recipe|lunch|dinner|grocer|breakfast|snack|protein|sugar|egg|rice|pasta|taco|soup|salad|pizza|bread|bean|lentil|chicken|noodle|veggie|vegetable|fruit)\w{0,4}\b/i],
  ['gift', /\b(?:gift|bonus|free|present|reward)\w{0,4}\b/i],
  ['lock', /\b(?:secure|password|safe|lock|private|privacy)\w{0,4}\b/i],
  ['globe', /\b(?:world|global|travel|country|international)\w{0,4}\b/i],
  ['plane', /\b(?:flight|plane|trip|vacation|holiday)\w{0,4}\b/i],
  ['fire', /\b(?:hot|fire|viral|trend|burn)\w{0,4}\b/i],
  ['bolt', /\b(?:energy|power|quick|instant|electric)\w{0,4}\b/i],
  ['cart', /\b(?:buy|shop|cart|order|store|amazon)\w{0,4}\b/i],
  ['dumbbell', /\b(?:gym|workout|exercise|fit|muscle|run|walk|steps|weigh|weight|kg|lbs|pounds)\w{0,4}\b/i],
  ['leaf', /\b(?:nature|green|plant|eco|health|sleep|calm)\w{0,4}\b/i],
  ['music', /\b(?:music|song|sing|listen|podcast)\w{0,4}\b/i],
  ['camera', /\b(?:photo|camera|picture|film|video|thumbnail|vlog)\w{0,4}\b/i],
  ['mail', /\b(?:email|mail|newsletter|inbox|message)\w{0,4}\b/i],
  ['pencil', /\b(?:write|draw|note|journal|draft)\w{0,4}\b/i],
  ['key', /\b(?:key|unlock|access|answer)\w{0,4}\b/i],
  ['money', /[$€£₩]|\b(?:money|cash|pay|paid|debt|loan|save|saving|budget|price|cost|income|salary|interest|dollar|card|invest)\w{0,4}\b/i],
  ['clock', /\b(?:time|minute|hour|second|fast|slow|late|wait)\w{0,4}\b/i],
  ['calendar', /\b(?:day|week|month|year|daily|weekly|monthly|schedule|plan)\w{0,4}\b/i],
  ['heart', /\b(?:love|like|friend|happy|feel|heart|kind)\w{0,4}\b/i],
  ['book', /\b(?:read|book|learn|study|course|lesson)\w{0,4}\b/i],
  ['house', /\b(?:home|house|rent|room|apartment|landlord|tenant|lease|deposit|roommate)\w{0,4}\b/i],
  ['bulb', /\b(?:idea|tip|hack|secret|trick|how)\w{0,4}\b/i],
  ['up', /\b(?:grow|more|increase|rise|up|gain|better)\w{0,4}\b/i],
  ['down', /\b(?:less|lose|drop|down|fall|decline|worse)\w{0,4}\b/i],
  ['warning', /\b(?:stop|never|don'?t|avoid|mistake|wrong|danger|careful|myth)\w{0,4}\b/i],
  ['check', /\b(?:done|yes|step|rule|habit|check|finish|start|fact)\w{0,4}\b/i],
  ['person', /\b(?:you|people|someone|everyone|me|i)\b/i],
];
const pickIcon = text => (KEYWORDS.find(([, re]) => re.test(text)) || ['star'])[0];
const EMOJI_RE = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*/u;

// ---------- script -> videos -> scenes ----------
const NUM_RE = /^([^\d\-]*?)(-?\d[\d,]*(?:\.\d+)?)(\s?%|[kKmM]\b)?(.*)$/;
// pause after a line, by its last punctuation mark: full stops breathe longer than commas
const TAIL = {stop: 0.45, soft: 0.2, none: 0.3}, MAX_SPEECH = 6;
function tailFor(line) {
  const end = line.replace(/\[[a-z]+\]/gi, '').replace(/[\s*"'\u201d\u2019)\]]+$/, '');
  if (/[.!?\u2026]$/.test(end)) return TAIL.stop;
  if (/[,;:\u2013\u2014-]$/.test(end)) return TAIL.soft;
  return TAIL.none;
}
function splitVideos(text) { return text.split(/^\s*---+\s*$/m).map(s => s.trim()).filter(Boolean); }
function parse(text, speed, maxScenes) {
  const all = text.split(/\n/).map(s => s.trim()).filter(Boolean);
  const lines = all.slice(0, maxScenes);
  const scenes = []; let t = 0;
  lines.forEach((raw, i) => {
    let line = raw, icon = null, emoji = null;
    line = line.replace(/\[([a-z]+)\]/gi, (m, k) => { k = k.toLowerCase(); k = ALIAS[k] || k; if (ICONS[k]) { icon = k; return ''; } return m; }).trim();
    const em = line.match(EMOJI_RE); if (em) { emoji = em[0]; line = line.replace(em[0], '').replace(/\s{2,}/g, ' ').trim(); }
    let kind = 'text', title = line, num = null;
    if (line.startsWith('#')) { kind = 'title'; title = line.replace(/^#+\s*/, ''); }
    else { const plain = line.replace(/\*/g, ''); const m = plain.match(NUM_RE); if (m && m[2].replace(/[,\.]/g, '').length >= 2 && plain.indexOf(m[2]) < 4) { kind = 'number'; num = {pre: m[1], val: parseFloat(m[2].replace(/,/g, '')), dec: (m[2].split('.')[1] || '').length, suf: (m[3] || ''), rest: m[4].trim()}; } }
    // scene length = estimated speaking time + a pause that depends on how the line ends.
    // The pause is part of the scene from the start (not padding added later), so the picture
    // holds exactly as long as the line plus its breath, and captions can end where speech ends.
    const words = line.replace(/\*/g, '').split(/\s+/).filter(Boolean).length;
    const speechRaw = Math.max(1.5, 0.7 + words * 0.32) / speed, speech = Math.min(MAX_SPEECH, speechRaw), tail = tailFor(line);
    const dur = speech + tail;
    let ic = icon; if (!ic) { const plain = line.replace(/\*/g, ''), hits = KEYWORDS.filter(([, re]) => re.test(plain)).map(x => x[0]), prev = scenes.length ? scenes[scenes.length - 1].icon : '';
      ic = hits.find(h => h !== prev && !scenes.slice(-3).some(x => x.icon === h)) || hits.find(h => h !== prev) || ['check', 'star', 'pencil', 'bulb'].find(h => h !== prev && !scenes.slice(-3).some(x => x.icon === h)) || 'star'; }
    scenes.push({i, kind, text: title, num, emoji, icon: ic, t0: t, dur, speech, tail, long: speechRaw > MAX_SPEECH ? speechRaw : 0});
    t += dur;
  });
  return {scenes, total: t + 0.6, cut: Math.max(0, all.length - lines.length)};
}

// ---------- rendering helpers ----------
function iconPaths(name, seed, theme) {
  const opts = {seed, roughness: 1.5, stroke: theme.ink, strokeWidth: 7};
  const ds = [];
  ICONS[name](new Proxy(gen, {get: (g, k) => (...a) => { const last = a[a.length - 1]; Object.assign(last, opts); return g[k](...a); }}))
    .forEach(dr => gen.toPaths(dr).forEach(p => { if (p.d) ds.push({d: p.d, len: pathLen(p.d), path: new Path2D(p.d)}); }));
  return ds;
}
function roughPaths(drawable) { const ds = []; gen.toPaths(drawable).forEach(p => { if (p.d) ds.push({d: p.d, len: pathLen(p.d), path: new Path2D(p.d)}); }); return ds; }
function drawProgressive(paths, p, color, width) {
  const total = paths.reduce((s, x) => s + x.len, 0); let budget = total * p;
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const x of paths) { if (budget <= 0) break; const seg = Math.min(x.len, budget); ctx.setLineDash([seg, x.len + 10]); ctx.stroke(x.path); budget -= x.len; }
  ctx.setLineDash([]);
}
// tokens: [{w:'word', em:bool}]
function tokens(text) {   // words; each word is a list of segments so "*easy*:" stays one word with a highlighted part
  const out = []; let em = false;
  text.split(/\s+/).filter(Boolean).forEach(word => { const segs = []; word.split(/(\*)/).forEach(part => { if (part === '*') { em = !em; return; } if (part) segs.push({t: part, em}); }); if (segs.length) out.push({w: segs.map(x => x.t).join(''), segs}); });
  return out;
}
function wrap(text, font, maxW) {
  ctx.font = font; const toks = tokens(text); const out = []; let cur = [];
  const width = arr => ctx.measureText(arr.map(t => t.w).join(' ')).width;
  for (const t of toks) { if (cur.length && width([...cur, t]) > maxW) { out.push(cur); cur = [t]; } else cur.push(t); }
  if (cur.length) out.push(cur); return out;
}
function writeText(lines, x, y, lh, font, color, accent, p, hl) {   // "handwriting" reveal, line by line, left to right; *words* get a marker highlight
  ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const sp = ctx.measureText(' ').width;
  const widths = lines.map(l => ctx.measureText(l.map(t => t.w).join(' ')).width), total = widths.reduce((a, b) => a + b, 0) || 1;
  let budget = total * p;
  lines.forEach((l, i) => {
    const w = widths[i], lx = x - w / 2, ly = y + i * lh; const show = Math.max(0, Math.min(w, budget)); budget -= w;
    if (show <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(lx - 10, ly - lh, show + 20, lh * 1.4); ctx.clip();
    let cx = lx;
    for (const t of l) {
      for (const g of t.segs) {
        const gw = ctx.measureText(g.t).width;
        if (g.em) { ctx.save(); ctx.globalAlpha = .3; ctx.fillStyle = accent; ctx.beginPath(); const top = ly - lh * .44, bot = ly + lh * .1; ctx.moveTo(cx - 6, top + 6); ctx.quadraticCurveTo(cx + gw / 2, top - 4, cx + gw + 8, top + 2); ctx.quadraticCurveTo(cx + gw + 16, (top + bot) / 2, cx + gw + 6, bot); ctx.quadraticCurveTo(cx + gw / 2, bot + 6, cx - 8, bot - 2); ctx.quadraticCurveTo(cx - 14, (top + bot) / 2, cx - 6, top + 6); ctx.fill(); ctx.restore(); }
        ctx.fillStyle = g.em ? (hl || accent) : color; ctx.fillText(g.t, cx, ly); cx += gw;
      }
      cx += sp;
    }
    ctx.restore();
  });
}
const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const back = x => { x = Math.min(1, Math.max(0, x)); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const grainCanvas = (() => { const c = document.createElement('canvas'); c.width = 360; c.height = 640; const g = c.getContext('2d'); const im = g.createImageData(360, 640);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return c; })();

// ---------- settings ----------
function settings() {
  const base = THEMES[$('theme').value] || THEMES.paper;
  const theme = Object.assign({}, base);
  const ac = $('accent') && $('accent').value; if (ac && $('accentOn') && $('accentOn').checked) theme.accent = ac;
  return {theme, themeKey: $('theme').value, speed: parseFloat($('speed').value), size: ($('size') || {}).value || '9:16',
    handle: (($('handle') || {}).value || '').trim(), cta: (($('cta') || {}).value || '').trim(), sound: ($('sound') || {}).value || 'upbeat'};
}
function proFeaturesUsed(st, videos) {
  const f = [];
  if (st.size !== '9:16') f.push('size ' + st.size);
  if (st.handle || st.cta) f.push('end card');
  if ($('accentOn') && $('accentOn').checked) f.push('custom colour');
  if (videos.length > 1) f.push(videos.length + ' videos at once');
  return f;
}

// ---------- project ----------
let PROJ = null;
function build(scriptText, forExport) {
  const st = settings(); const pro = isPro();
  const videos = splitVideos($('script').value);
  const text = scriptText != null ? scriptText : (videos[0] || '');
  // free exports drop Pro-only extras (preview always shows them so people can try)
  const usePro = pro || !forExport;
  const size = usePro ? st.size : '9:16';
  [W, H] = SIZES[size]; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cv.style.aspectRatio = W + '/' + H;
  const theme = usePro ? st.theme : THEMES[st.themeKey] || THEMES.paper;
  const {scenes, total: t0, cut} = parse(text, st.speed, pro ? PRO_SCENES : FREE_SCENES);
  let total = t0;
  const end = usePro && (st.handle || st.cta) ? {handle: st.handle, cta: st.cta, t0: total - 0.6, dur: 3.2} : null;
  if (end) total = end.t0 + end.dur + 0.4;
  scenes.forEach((s, k) => {
    s.iconPaths = s.emoji ? [] : iconPaths(s.icon, 40 + k * 13, theme);
    s.underline = roughPaths(gen.line(300, 0, 780, 6, {seed: 99 + k, roughness: 2, stroke: theme.accent, strokeWidth: 8}));
    if (s.kind === 'number') s.ring = roughPaths(gen.ellipse(540, 1060, 760, 250, {seed: 21 + k, roughness: 2.2, stroke: theme.accent, strokeWidth: 7}));
    if (!(s.kind === 'title' || s.emoji)) { const o = {seed: 7 + k * 5, roughness: 1.6, stroke: theme.accent, strokeWidth: 9}, side = k % 2 ? 1 : -1;
      s.marks = [...roughPaths(gen.line(side * 330, -250, side * 390, -300, o)), ...roughPaths(gen.line(side * 350, -190, side * 425, -195, o)), ...roughPaths(gen.line(side * 330, -130, side * 390, -90, o)),
        ...roughPaths(gen.line(-side * 360, 230, -side * 300, 250, o))]; }
  });
  if (end) end.box = roughPaths(gen.rectangle(190, -110, 700, 190, {seed: 5, roughness: 2.2, stroke: theme.accent, strokeWidth: 8}));
  PROJ = {scenes, total, theme, pro, end, cut, size, wm: !pro && forExport !== 'clean'};
  const sizeNote = !pro && st.size !== '9:16' ? ' · ' + st.size + ' preview (Pro)' : '';
  $('dur').textContent = total.toFixed(1) + ' s · ' + scenes.length + ' scenes' + (videos.length > 1 ? ' · ' + videos.length + ' videos' : '') + sizeNote;
  const warn = []; scenes.filter(x => x.long).slice(0, 3).forEach(x => warn.push('Line ' + (x.i + 1) + ' runs ~' + x.long.toFixed(1) + ' s: split it at a comma or trim words (screens over ' + MAX_SPEECH + ' s feel slow)'));
  if (cut) warn.push(cut + ' line' + (cut > 1 ? 's' : '') + ' over the free ' + FREE_SCENES + '-scene limit (Pro: ' + PRO_SCENES + ')');
  const pf = pro ? [] : proFeaturesUsed(st, videos); if (pf.length) warn.push('Previewing Pro: ' + pf.join(', '));
  $('prohint').textContent = warn.join(' · ');
  return PROJ;
}
// layout: content was designed for 1080x1920 around a vertical centre of 850; other sizes scale it
function layout() { if (W === DW && H === DH) return {k: 1, ox: 0, oy: 0}; const k = Math.min(W / DW, H / 1180); return {k, ox: W / 2 - DW / 2 * k, oy: H / 2 - 850 * k}; }
function frame(T) {
  const {scenes, theme, end} = PROJ;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = theme.bg; ctx.fillRect(0, 0, W, H);
  if (theme.grid) { ctx.save(); ctx.strokeStyle = theme.grid; ctx.lineWidth = 2; for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } ctx.restore(); }
  if (theme.lines) { ctx.save(); ctx.strokeStyle = 'rgba(80,120,190,.22)'; ctx.lineWidth = 2; for (let y = 140; y < H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); } ctx.strokeStyle = 'rgba(214,69,69,.45)'; ctx.beginPath(); ctx.moveTo(110, 0); ctx.lineTo(110, H); ctx.stroke(); ctx.restore(); }
  const L = layout();
  const inEnd = end && T >= end.t0;
  const s = inEnd ? null : (scenes.find(x => T >= x.t0 && T < x.t0 + x.dur) || scenes[scenes.length - 1]);
  ctx.save(); ctx.translate(L.ox, L.oy); ctx.scale(L.k, L.k);
  if (s) {
    const last = s === scenes[scenes.length - 1] && !end;
    const lt = T - s.t0, p = lt / s.dur, inP = ease(lt / 0.35), outP = T > s.t0 + s.dur - 0.25 && !last ? (s.t0 + s.dur - T) / 0.25 : 1;
    const z = 1 + 0.04 * p;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(inP, outP));
    const FILL = W === DW && H === DH ? 1.25 : 1, cy = FILL > 1 ? 960 : 850, sy = FILL > 1 ? 790 : 850;   // 9:16: fill the frame instead of leaving the lower third empty
    ctx.translate(DW / 2, cy); ctx.scale(z * FILL, z * FILL); ctx.translate(-DW / 2, -sy + (1 - inP) * 40);
    const TW = Math.min(920, 940 / FILL);
    if (s.kind === 'title') {
      const font = '700 150px Caveat', lines = wrap(s.text, font, TW);
      if (s.emoji) { ctx.save(); ctx.font = '220px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'center'; const b = back(lt / .5); ctx.translate(DW / 2, 560); ctx.scale(b, b); ctx.fillText(s.emoji, 0, 0); ctx.restore(); }
      else if (s.iconPaths) { ctx.save(); ctx.translate(DW / 2 - 180, 880 - (lines.length - 1) * 80 - 170 - 360); ctx.scale(1.2, 1.2); drawProgressive(s.iconPaths, Math.min(1, lt / Math.min(1.1, s.dur * .5)), theme.ink, 6); ctx.restore(); }
      writeText(lines, DW / 2, 880 - (lines.length - 1) * 80, 165, font, theme.ink, theme.accent, Math.min(1, lt / (s.dur * .55)));
      ctx.save(); ctx.translate(0, 940 + (lines.length - 1) * 85); drawProgressive(s.underline, Math.min(1, Math.max(0, (lt - s.dur * .45) / (s.dur * .3))), theme.accent, 8); ctx.restore();
    } else {
      if (s.emoji) { ctx.save(); ctx.font = '300px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const b = back(lt / .55); ctx.translate(DW / 2, 570); ctx.rotate((1 - Math.min(1, lt / .55)) * -.3); ctx.scale(b, b); ctx.fillText(s.emoji, 0, 0); ctx.restore(); }
      else { const ip = Math.min(1, lt / Math.min(1.1, s.dur * .5));
        ctx.save(); const bb = back(lt / .5); ctx.globalAlpha *= theme.dark ? .16 : .11; ctx.fillStyle = theme.accent; ctx.translate(DW / 2, 585); ctx.rotate(-.08); ctx.scale(bb, bb); ctx.beginPath(); for (let a = 0; a <= 6.3; a += .05) { const r = 300 + 14 * Math.sin(a * 3 + s.t0); ctx.lineTo(Math.cos(a) * r * 1.08, Math.sin(a) * r * .92); } ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(DW / 2 - 285, 300); ctx.scale(1.9, 1.9); drawProgressive(s.iconPaths, ip, theme.ink, 6); ctx.restore();
        if (s.marks) { ctx.save(); ctx.translate(DW / 2, 585); ctx.scale(1 / FILL, 1); drawProgressive(s.marks, Math.min(1, Math.max(0, (lt - Math.min(1.1, s.dur * .5) * .8) / .45)), theme.accent, 9); ctx.restore(); } }
      if (s.kind === 'number') {
        const n = s.num, v = n.val * ease(lt / Math.min(1.4, s.dur * .6));
        const txt = n.pre + v.toLocaleString('en-US', {minimumFractionDigits: n.dec, maximumFractionDigits: n.dec}) + n.suf;
        ctx.font = '700 230px Caveat'; ctx.fillStyle = theme.accent; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(txt, DW / 2, 1130); if (s.ring) drawProgressive(s.ring, Math.min(1, Math.max(0, (lt - Math.min(1.4, s.dur * .6)) / .5)), theme.accent, 7);
        if (n.rest) { const font = '400 84px Patrick', lines = wrap(n.rest, font, TW); writeText(lines, DW / 2, 1290, 100, font, theme.ink, theme.accent, Math.min(1, Math.max(0, (lt - .4) / (s.dur * .5)))); }
      } else {
        const big = s.text.replace(/\*/g, '').length < 40, font = big ? '700 128px Caveat' : '400 86px Patrick', lh = big ? 140 : 104;
        const lines = wrap(s.text, font, TW);
        writeText(lines, DW / 2, FILL > 1 ? 1060 : 1150, lh, font, theme.ink, theme.accent, Math.min(1, lt / (s.dur * .6)));
      }
    }
    ctx.restore();
  }
  if (inEnd) {
    const lt = T - end.t0, inP = ease(lt / .4);
    ctx.save(); ctx.globalAlpha = inP; ctx.translate(0, (1 - inP) * 40); ctx.textAlign = 'center';
    let y = 760;
    if (end.cta) { const font = '700 120px Caveat', lines = wrap(end.cta, font, 900); writeText(lines, DW / 2, y, 130, font, theme.ink, theme.accent, Math.min(1, lt / 1.1)); y += lines.length * 130 + 120; }
    if (end.handle) {
      ctx.save(); ctx.translate(0, y); drawProgressive(end.box, Math.min(1, Math.max(0, (lt - .5) / .8)), theme.accent, 8); ctx.restore();
      ctx.textAlign = 'center'; ctx.font = '700 96px Caveat'; ctx.fillStyle = theme.accent; ctx.globalAlpha = inP * Math.min(1, Math.max(0, (lt - .3) / .4)); ctx.fillText(end.handle, DW / 2, y + 20);
      ctx.globalAlpha = inP; ctx.textAlign = 'center'; ctx.font = '400 56px Patrick'; ctx.fillStyle = theme.soft; ctx.fillText('follow for more', DW / 2, y + 170);
    }
    ctx.restore();
  }
  ctx.restore();
  // paper grain
  ctx.save(); ctx.globalAlpha = theme.grain; ctx.globalCompositeOperation = theme.dark ? 'screen' : 'multiply';
  ctx.drawImage(grainCanvas, (Math.floor(T * 7.5) % 3) * -20, 0, W + 60, H); ctx.restore();
  // progress dots
  const n = scenes.length, gap = Math.min(26, (W - 120) / Math.max(1, n)), dotY = H - Math.round(H * .078);
  ctx.fillStyle = theme.soft; scenes.forEach((x, k) => { ctx.globalAlpha = x === s ? .9 : .25; ctx.beginPath(); ctx.arc(W / 2 + (k - (n - 1) / 2) * gap, dotY, 7, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
  if (PROJ.wm) { ctx.font = '400 40px Patrick'; ctx.fillStyle = theme.soft; ctx.textAlign = 'center'; ctx.fillText('made with Sketch Shorts · yeogreenji.github.io/sketch-shorts', W / 2, H - Math.round(H * .036)); }
}

// ---------- sound: original music + effects, synthesized live (no samples, no licensing) ----------
let ACTX = null, MASTER = null;
function actx() { if (!ACTX) ACTX = new (window.AudioContext || window.webkitAudioContext)(); return ACTX; }
const MOODS = {
  upbeat: {bpm: 112, wave: 'triangle', prog: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]},
  calm: {bpm: 78, wave: 'sine', prog: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]]},
  lofi: {bpm: 70, wave: 'triangle', prog: [[62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71], [57, 60, 64, 67]]},
  suspense: {bpm: 90, wave: 'sawtooth', prog: [[57, 60, 64], [57, 60, 65], [56, 60, 63], [55, 58, 62]]},
};
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(c, out, t, f, d, v, type, f2) {
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
}
function stopSound() { if (MASTER) { try { MASTER.gain.cancelScheduledValues(0); MASTER.gain.value = 0; MASTER.disconnect(); } catch (e) {} MASTER = null; } }
function startSound(out) {
  const mood = ($('sound') || {}).value || 'upbeat'; if (mood === 'off') return;
  const c = actx(); stopSound(); const t0 = c.currentTime + 0.03, total = PROJ.total;
  MASTER = c.createGain(); MASTER.gain.setValueAtTime(1.5, t0); MASTER.gain.setValueAtTime(1.5, t0 + Math.max(0, total - 1)); MASTER.gain.linearRampToValueAtTime(0.0001, t0 + total); MASTER.connect(out);
  const M = MOODS[mood] || MOODS.upbeat, step = 60 / M.bpm / 2;
  for (let k = 0; k * step < total - 0.3; k++) {
    const t = t0 + k * step, ch = M.prog[Math.floor(k / 8) % M.prog.length];
    tone(c, MASTER, t, hz(ch[[0, 2, 1, 2][k % 4]] + 12), mood === 'calm' ? 0.6 : 0.32, (k % 8 === 0 ? 0.09 : 0.06) * (mood === 'suspense' ? .45 : 1), M.wave);
    if (k % 4 === 0) tone(c, MASTER, t, hz(ch[0] - 12), 0.45, 0.16, 'sine');
    if (mood === 'lofi' && k % 2 === 1) tone(c, MASTER, t, 5200, 0.03, 0.02, 'square');
    if (mood === 'suspense' && k % 2 === 0) tone(c, MASTER, t, 60, 0.12, 0.2, 'sine', 40);
  }
  for (const sc of PROJ.scenes) {
    const t = t0 + sc.t0;
    if (sc.kind === 'title') { tone(c, MASTER, t, 520, 0.5, 0.12, 'sine', 1040); }
    else tone(c, MASTER, t, 1100, 0.09, 0.12, 'sine', 500);              // pop on every new scene
    if (sc.kind === 'number') { for (let i = 0; i < 8; i++) tone(c, MASTER, t + 0.15 + i * 0.07, 1800, 0.02, 0.05, 'square'); tone(c, MASTER, t + 0.8, 1568, 0.9, 0.1, 'sine'); }
  }
  if (PROJ.end) { const t = t0 + PROJ.end.t0; [784, 988, 1175].forEach((f, i) => tone(c, MASTER, t + i * .09, f, .7, .09, 'sine')); }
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
const slug = s => (s || 'sketch-short').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'sketch-short';
function titleOf(text) { const l = text.split('\n').map(x => x.trim()).filter(Boolean); const h = l.find(x => x.startsWith('#')); return (h || l[0] || 'Sketch Short').replace(/^#+\s*/, '').replace(/\[[a-z]+\]/gi, '').replace(/\*/g, '').replace(EMOJI_RE, '').trim(); }
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function recordOne(text) {
  build(text, true);
  const mime = pickMime();
  let stream = cv.captureStream(FPS); let dest = null; try { const c = actx(); await c.resume(); if ((($('sound') || {}).value || 'upbeat') !== 'off') { dest = c.createMediaStreamDestination(); stream = new MediaStream([...stream.getVideoTracks(), ...dest.stream.getAudioTracks()]); } } catch (e) { dest = null; }
  const rec = new MediaRecorder(stream, {mimeType: mime, videoBitsPerSecond: 8e6}); const chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  const done = new Promise(r => rec.onstop = r);
  rec.start(250); cancelAnimationFrame(raf); playing = false; stopSound(); if (dest) startSound(dest);
  const start = performance.now();
  await new Promise(r => { const step = now => { const T = (now - start) / 1000; frame(Math.min(T, PROJ.total)); if (T < PROJ.total + .2) requestAnimationFrame(step); else r(); }; requestAnimationFrame(step); });
  rec.stop(); await done;
  const name = slug(titleOf(text)) + (PROJ.size !== '9:16' ? '-' + PROJ.size.replace(':', 'x') : '') + '.' + (mime.includes('mp4') ? 'mp4' : 'webm');
  download(new Blob(chunks, {type: mime.split(';')[0]}), name);
  return name;
}
async function exportVideo() {
  const pro = isPro();
  if (!pro) { const q = quota(); if (q.n >= FREE_EXPORTS_PER_DAY) { $('msg').innerHTML = 'You have made ' + q.n + ' videos today, the free daily limit. <a href="https://studioyeodan.gumroad.com/l/sketch-shorts-pro?wanted=true&utm_source=sketch-shorts&utm_medium=limit&utm_campaign=sketch_shorts_app" target="_blank" rel="noopener">Export this one now without a watermark: Pro, $7/month</a>, or come back tomorrow. Save the script first so you keep it.'; return; } }
  const mime = pickMime(); if (!mime || !cv.captureStream) { $('msg').textContent = 'Your browser cannot record video. Please use a recent Chrome, Edge or Firefox.'; return; }
  const videos = splitVideos($('script').value); const list = pro ? videos : videos.slice(0, 1);
  const st = settings(); const dropped = pro ? [] : proFeaturesUsed(st, videos);
  $('export').disabled = true; const saved = [];
  for (let i = 0; i < list.length; i++) {
    build(list[i], true);
    $('msg').textContent = 'Recording ' + (list.length > 1 ? (i + 1) + ' of ' + list.length + ' ' : '') + '… keep this tab open (' + PROJ.total.toFixed(0) + ' s).';
    saved.push(await recordOne(list[i]));
  }
  $('export').disabled = false;
  if (!pro) { const q = quota(); try { localStorage.setItem(q.k, q.n + 1); } catch (e) {} }
  const waiting = videos.length - list.length;
  const kept = dropped.filter(x => !/videos at once$/.test(x)); // already said in the 'waiting' line
  $('msg').innerHTML = 'Saved ' + saved.join(', ') + '.'
    + (waiting > 0 ? ' ' + waiting + ' more video' + (waiting > 1 ? 's' : '') + ' in this script ' + (waiting > 1 ? 'were' : 'was') + ' not exported: free saves the first one, ' + proLink('Pro saves all ' + videos.length + ' in one go') + '.' : '')
    + (kept.length ? ' Free export used 9:16 with a watermark; Pro keeps ' + kept.join(', ') + '.' : '');
  build(); frame(0.9);
}
// thumbnail: the title scene, fully drawn, as PNG (Pro)
function thumbnail() {
  if (!requirePro('Thumbnail PNG', 'the finished title drawing as a clean image, ready to upload as the cover.')) return;
  const videos = splitVideos($('script').value);
  videos.forEach((v, i) => setTimeout(() => {
    build(v, 'clean'); const s = PROJ.scenes[0]; if (!s) return; frame(s.t0 + s.dur * .95);
    cv.toBlob(b => download(b, slug(titleOf(v)) + '-thumbnail.png'), 'image/png');
  }, i * 400));
  setTimeout(() => { build(); frame(0.9); }, videos.length * 400 + 200);
}
// captions (.srt) timed to the scenes (Pro). A cue covers the spoken part of the scene, not its trailing pause;
// with voice timing applied (applyVoiceTiming) cues use the measured speech start/end of each audio line.
function srtTime(t) { const ms = Math.max(0, Math.round(t * 1000)), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + ',' + String(ms % 1000).padStart(3, '0'); }
function sceneCaption(s) { return s.kind === 'number' ? (s.num.pre + s.num.val.toLocaleString('en-US', {minimumFractionDigits: s.num.dec, maximumFractionDigits: s.num.dec}) + s.num.suf + ' ' + s.num.rest).trim() : s.text.replace(/\*/g, ''); }
function srtFor(P) {
  let out = '', n = 0;
  P.scenes.forEach(s => {
    const c = s.cue || {start: s.t0, end: s.t0 + (s.speech || s.dur)}, txt = (c.text || sceneCaption(s)).replace(/\s+/g, ' ').trim();
    if (!txt || c.end <= c.start) return;
    out += (++n) + '\n' + srtTime(c.start) + ' --> ' + srtTime(c.end) + '\n' + txt + '\n\n';
  });
  return out;
}
function captions() {
  if (!requirePro('Captions file', 'an .srt already timed to every scene, so you do not type captions by hand.')) return;
  splitVideos($('script').value).forEach(v => download(new Blob([srtFor(build(v, true))], {type: 'text/plain'}), slug(titleOf(v)) + '.srt'));
  build(); frame(0.9);
}
// voice timing from the TTS pipeline (voice/voice_timing.py): one seg per scene with the scene window
// and where the speech actually starts/ends inside it (leading TTS silence already removed).
function applyVoiceTiming(tm) {
  const P = PROJ; if (!P || !tm || !tm.segs || tm.segs.length !== P.scenes.length) throw new Error('timing has ' + (tm && tm.segs ? tm.segs.length : 0) + ' segs for ' + (P ? P.scenes.length : 0) + ' scenes');
  P.scenes.forEach((s, i) => { const g = tm.segs[i]; s.t0 = g.t0; s.dur = g.dur; s.speech = g.speech_end - g.t0; s.tail = g.t0 + g.dur - g.speech_end; s.cue = {start: g.speech_start, end: g.speech_end, text: g.caption || ''}; });
  P.total = tm.total; P.end = null; return P;
}
// upload kit: title, description and hashtags ready to paste (free)
function uploadKit() {
  const v = splitVideos($('script').value)[0] || ''; const title = titleOf(v);
  const lines = v.split('\n').map(x => x.trim()).filter(Boolean).filter(x => !x.startsWith('#')).map(x => x.replace(/\[[a-z]+\]/gi, '').replace(/\*/g, '').trim());
  const icons = [...new Set(parse(v, 1, 60).scenes.map(s => s.icon))].filter(x => x !== 'star' && x !== 'person');
  const TAG = {money: 'money personalfinance', clock: 'productivity', calendar: 'planning', heart: 'selfcare', book: 'study books', house: 'home', bulb: 'tips lifehacks', up: 'growth', down: 'mistakes', warning: 'mistakes', check: 'habits', rocket: 'startup', target: 'goals', trophy: 'motivation', chart: 'data', phone: 'tech', coffee: 'morningroutine', food: 'cooking', gift: 'free', lock: 'privacy', globe: 'travel', plane: 'travel', fire: 'motivation', bolt: 'productivity', cart: 'shopping', dumbbell: 'fitness', leaf: 'health', music: 'music', camera: 'creator', mail: 'email', pencil: 'writing', key: 'tips'};
  const tags = ['#shorts', ...new Set(icons.flatMap(i => (TAG[i] || '').split(' ')).filter(Boolean).map(t => '#' + t))].slice(0, 8);
  const kit = 'TITLE\n' + (title.length > 90 ? title.slice(0, 87) + '…' : title) + ' #shorts\n\nDESCRIPTION\n' + title + '\n\n' + lines.map(l => '• ' + l).join('\n') + '\n\n' + tags.join(' ');
  $('kit').value = kit; $('kitwrap').hidden = false;
  $('kitmsg').textContent = 'Select and copy the text below.'; try { navigator.clipboard.writeText(kit).then(() => { $('kitmsg').textContent = 'Copied. Paste it into YouTube, TikTok or Reels.'; }, () => {}); } catch (e) {}
}
function proLink(label) { return '<a href="https://studioyeodan.gumroad.com/l/sketch-shorts-pro?utm_source=sketch-shorts&utm_medium=feature&utm_campaign=sketch_shorts_app" target="_blank" rel="noopener">' + label + '</a>'; }
// what: name of the feature, why: what the person gets from it
function requirePro(what, why) { if (isPro()) return true; $('msg').innerHTML = what + ': ' + why + ' ' + proLink('Get it with Pro ($7/month)') + '. Your video export stays free.'; return false; }

// ---------- my scripts (saved in this browser) ----------
function loadSaved() { try { return JSON.parse(localStorage.getItem('ss-library') || '[]'); } catch (e) { return []; } }
function storeSaved(arr) { try { localStorage.setItem('ss-library', JSON.stringify(arr.slice(0, 50))); } catch (e) {} }
function refreshLibrary() {
  const sel = $('library'); if (!sel) return; const arr = loadSaved();
  sel.innerHTML = '<option value="">My scripts (' + arr.length + ')</option>' + arr.map((x, i) => '<option value="' + i + '">' + x.title.replace(/[<&]/g, '') + '</option>').join('');
}
function saveScript() { const text = $('script').value; const title = titleOf(splitVideos(text)[0] || ''); const arr = loadSaved().filter(x => x.title !== title); arr.unshift({title, text, at: Date.now()}); storeSaved(arr); refreshLibrary(); $('msg').textContent = 'Saved "' + title + '" to My scripts on this browser.'; }

// ---------- Pro licence (Gumroad) ----------
function isPro() { try { return localStorage.getItem('ss-pro') === '1'; } catch (e) { return false; } }
async function activate() {
  const key = $('lic').value.trim(); if (!key) return;
  if (!PRO_PRODUCT_ID) { $('licmsg').textContent = 'Pro opens soon.'; return; }
  $('licmsg').textContent = 'Checking…';
  try {
    const r = await fetch('https://api.gumroad.com/v2/licenses/verify', {method: 'POST', body: new URLSearchParams({product_id: PRO_PRODUCT_ID, license_key: key, increment_uses_count: 'false'})});
    const j = await r.json(); const ok = j.success && !(j.purchase && (j.purchase.subscription_cancelled_at || j.purchase.subscription_failed_at || j.purchase.refunded));
    if (ok) { localStorage.setItem('ss-pro', '1'); $('licmsg').textContent = 'Pro is active on this browser.'; document.body.classList.add('is-pro'); build(); frame(0.9); }
    else $('licmsg').textContent = 'That key is not active.';
  } catch (e) { $('licmsg').textContent = 'Could not reach Gumroad. Try again.'; }
}
// ---------- wire up ----------
const rebuild = () => { build(); frame(0.9); };
['theme', 'speed', 'size', 'accent', 'accentOn', 'sound'].forEach(id => $(id) && $(id).addEventListener('change', rebuild));
['handle', 'cta'].forEach(id => $(id) && $(id).addEventListener('input', () => { clearTimeout(window._t2); window._t2 = setTimeout(() => { build(); frame(PROJ.end ? PROJ.end.t0 + 2 : 0.9); }, 300); }));
$('script').addEventListener('input', () => { clearTimeout(window._t); window._t = setTimeout(rebuild, 300); try { localStorage.setItem('ss-script', $('script').value); } catch (e) {} });
$('play').onclick = play; $('export').onclick = exportVideo; $('activate').onclick = activate;
$('thumb') && ($('thumb').onclick = thumbnail); $('srt') && ($('srt').onclick = captions); $('kitbtn') && ($('kitbtn').onclick = uploadKit);
$('save') && ($('save').onclick = saveScript);
$('library') && $('library').addEventListener('change', e => { const x = loadSaved()[+e.target.value]; if (x) { $('script').value = x.text; rebuild(); } e.target.value = ''; });
document.querySelectorAll('[data-sample]').forEach(b => b.onclick = () => { $('script').value = b.dataset.sample.replace(/\\n/g, '\n'); build(); play(); });
$('stage').addEventListener('click', () => { if (playing) { playing = false; stopSound(); } else play(); });
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); play(); } });
try { const saved = localStorage.getItem('ss-script'); if (saved) $('script').value = saved; } catch (e) {}
if (isPro()) document.body.classList.add('is-pro');
refreshLibrary();
document.fonts.ready.then(rebuild);
function drawIcon(name, canvas, color) {   // for the doodle gallery on the page
  const rc = rough.canvas(canvas), c2 = canvas.getContext('2d'); const k = canvas.width / 340; c2.setTransform(k, 0, 0, k, 20 * k, 20 * k);
  const opts = {seed: 11, roughness: 1.4, stroke: color, strokeWidth: 9};
  ICONS[name](new Proxy(gen, {get: (g, m) => (...a) => { Object.assign(a[a.length - 1], opts); return g[m](...a); }})).forEach(d => rc.draw(d));
}
window.SketchShorts = {build, frame, applyVoiceTiming, srt: () => srtFor(PROJ), tailFor, get project() { return PROJ; }, icons: ICON_NAMES, drawIcon};
})();
