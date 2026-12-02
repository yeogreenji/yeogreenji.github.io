/* Cron expression parser, describer and next-run calculator. MIT. */
(function (root) {
  var MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  var DOW = ["SUN","MON","TUE","WED","THU","FRI","SAT"];
  var MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  var SPEC = [
    { name: "minute", min: 0, max: 59 },
    { name: "hour", min: 0, max: 23 },
    { name: "day of month", min: 1, max: 31 },
    { name: "month", min: 1, max: 12, names: MON, off: 1 },
    { name: "day of week", min: 0, max: 7, names: DOW, off: 0 }
  ];
  var MACROS = { "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *", "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *" };

  function num(tok, s) {
    var t = tok.toUpperCase();
    if (s.names) { var i = s.names.indexOf(t); if (i >= 0) return i + s.off; }
    if (!/^\d+$/.test(tok)) throw new Error("\"" + tok + "\" is not a valid " + s.name + " value");
    var n = +tok;
    if (n < s.min || n > s.max) throw new Error(s.name + " value " + n + " is out of range " + s.min + "-" + s.max);
    return n;
  }
  function field(str, s) {
    var set = {}, parts = str.split(",");
    parts.forEach(function (p) {
      if (p === "") throw new Error("Empty item in the " + s.name + " field");
      var step = 1, m = p.split("/");
      if (m.length > 2) throw new Error("Too many '/' in \"" + p + "\"");
      if (m.length === 2) { if (!/^\d+$/.test(m[1]) || +m[1] === 0) throw new Error("Invalid step \"" + m[1] + "\" in the " + s.name + " field"); step = +m[1]; }
      var lo, hi, r = m[0];
      if (r === "*" || r === "?") { lo = s.min; hi = s.name === "day of week" ? 6 : s.max; }
      else if (r.indexOf("-") > 0) { var ab = r.split("-"); lo = num(ab[0], s); hi = num(ab[1], s); if (hi < lo) throw new Error("Range " + r + " in the " + s.name + " field goes backwards"); }
      else { lo = num(r, s); hi = m.length === 2 ? (s.name === "day of week" ? 6 : s.max) : lo; }
      for (var v = lo; v <= hi; v += step) set[s.name === "day of week" && v === 7 ? 0 : v] = true;
    });
    return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  }
  function parse(expr) {
    var e = String(expr || "").trim().replace(/\s+/g, " ");
    if (MACROS[e.toLowerCase()]) e = MACROS[e.toLowerCase()];
    if (e.toLowerCase() === "@reboot") throw new Error("@reboot runs once at startup; it has no schedule to describe.");
    var f = e.split(" ");
    if (f.length === 6) throw new Error("6 fields found. Standard cron has 5 (minute hour day month weekday). If the first field is seconds, remove it.");
    if (f.length !== 5) throw new Error("Expected 5 fields (minute hour day-of-month month day-of-week), found " + f.length + ".");
    var out = { raw: f, expr: e };
    out.minute = field(f[0], SPEC[0]); out.hour = field(f[1], SPEC[1]); out.dom = field(f[2], SPEC[2]);
    out.month = field(f[3], SPEC[3]); out.dow = field(f[4], SPEC[4]);
    out.domStar = f[2] === "*" || f[2] === "?"; out.dowStar = f[4] === "*" || f[4] === "?";
    return out;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function list(arr, fmt) { var a = arr.map(fmt); return a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function isStep(raw) { return /^(\*|\d+)\/\d+$/.test(raw); }
  function describe(p) {
    var r = p.raw, t;
    var everyMin = r[0] === "*", everyHour = r[1] === "*";
    if (everyMin && everyHour) t = "Every minute";
    else if (isStep(r[0]) && everyHour) t = "Every " + r[0].split("/")[1] + " minutes" + (r[0][0] !== "*" ? " starting at minute " + r[0].split("/")[0] : "");
    else if (isStep(r[0]) && r[0][0] === "*" && /^\d+-\d+$/.test(r[1])) t = "Every " + r[0].split("/")[1] + " minutes, between " + pad(p.hour[0]) + ":00 and " + pad(p.hour[p.hour.length - 1]) + ":59";
    else if (everyMin) t = "Every minute during " + list(p.hour, function (h) { return pad(h) + ":00–" + pad(h) + ":59"; });
    else if (everyHour) t = (p.minute.length === 1 ? "At minute " + p.minute[0] + " past every hour" : "At minutes " + list(p.minute, String) + " past every hour");
    else if (isStep(r[1]) && p.minute.length === 1) t = "At minute " + p.minute[0] + " past every " + r[1].split("/")[1] + " hours" + (r[1][0] !== "*" ? " from " + pad(+r[1].split("/")[0]) + ":00" : "");
    else if (p.hour.length * p.minute.length <= 6) { var times = []; p.hour.forEach(function (h) { p.minute.forEach(function (m) { times.push(pad(h) + ":" + pad(m)); }); }); t = "At " + list(times, String); }
    else t = "At minutes " + list(p.minute, String) + " of hours " + list(p.hour, String);
    var dayParts = [];
    if (!p.domStar) dayParts.push("on day " + list(p.dom, String) + " of the month");
    if (!p.dowStar) dayParts.push((p.dow.length === 5 && p.dow.join() === "1,2,3,4,5") ? "on weekdays (Monday to Friday)" : (p.dow.join() === "0,6" ? "on weekends" : "on " + list(p.dow, function (d) { return DAY_NAMES[d]; })));
    if (dayParts.length === 2) t += ", " + dayParts[0] + " or " + dayParts[1];
    else if (dayParts.length) t += ", " + dayParts[0];
    if (r[3] !== "*") t += ", in " + list(p.month, function (m) { return MONTH_NAMES[m - 1]; });
    return t + ".";
  }
  function matches(p, d, utc) {
    var mi = utc ? d.getUTCMinutes() : d.getMinutes(), h = utc ? d.getUTCHours() : d.getHours(), dm = utc ? d.getUTCDate() : d.getDate(),
      mo = (utc ? d.getUTCMonth() : d.getMonth()) + 1, dw = utc ? d.getUTCDay() : d.getDay();
    if (p.minute.indexOf(mi) < 0 || p.hour.indexOf(h) < 0 || p.month.indexOf(mo) < 0) return false;
    var domOk = p.dom.indexOf(dm) >= 0, dowOk = p.dow.indexOf(dw) >= 0;
    if (p.domStar && p.dowStar) return true;
    if (p.domStar) return dowOk;
    if (p.dowStar) return domOk;
    return domOk || dowOk; /* Vixie cron: either matches when both are restricted */
  }
  function next(p, from, count, utc) {
    var d = new Date(from.getTime()); d.setSeconds(0, 0); d = new Date(d.getTime() + 60000);
    var out = [], guard = 0;
    while (out.length < count && guard < 600000) { if (matches(p, d, utc)) out.push(new Date(d.getTime())); d = new Date(d.getTime() + 60000); guard++; }
    return out;
  }
  var api = { parse: parse, describe: describe, next: next };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Cron = api;
})(this);
