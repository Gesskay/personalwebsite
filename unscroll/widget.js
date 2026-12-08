// Unscroll widget for Scriptable (https://scriptable.app)
// Shows the block that's running now with a live countdown, or when the next one starts.
// Setup: add a Scriptable widget, set Script to this one and Parameter to your widget code
// (Unscroll > tap your initial > Copy widget code).
const BASE = 'https://gursehaj.in/unscroll/';
const C = {bg: new Color('#0f4c4a'), bg2: new Color('#16706c'), ink: new Color('#f4efe6'), mute: new Color('#f4efe6', 0.7), acc: new Color('#ff6a3d')};

function readCode(raw) {
  try {
    const s = String(raw || '').trim().replace(/^UNS1:/, '');
    if (!s) return null;
    return JSON.parse(Data.fromBase64String(s).toRawString());
  } catch (e) { return null; }
}
function at(day, hhmm) { const [h, m] = hhmm.split(':').map(Number); const d = new Date(day); d.setHours(h, m, 0, 0); return d; }
function occ(s, off, now) {
  const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + off);
  if (!s.d[d.getDay()]) return null;
  const st = at(d, s.a); let en = at(d, s.b);
  if (en <= st) { en = new Date(en); en.setDate(en.getDate() + 1); }
  return {s, st, en};
}
function status(D, now) {
  let cur = null, next = null;
  for (const s of D.s) {
    for (const off of [-1, 0]) { const o = occ(s, off, now); if (o && o.st <= now && now < o.en && (!cur || o.en > cur.en)) cur = o; }
    for (let off = 0; off <= 7; off++) { const o = occ(s, off, now); if (o && o.st > now && (!next || o.st < next.st)) next = o; }
  }
  return {cur, next};
}
const df = new DateFormatter(); df.useNoDateStyle(); df.useShortTimeStyle();
const dayName = d => { const t = new Date(); t.setHours(0,0,0,0); const x = new Date(d); x.setHours(0,0,0,0); const n = Math.round((x - t) / 864e5); return n === 0 ? '' : n === 1 ? 'tomorrow ' : ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][x.getDay()] + ' '; };

function txt(stack, s, size, color, weight = 'semibold') {
  const t = stack.addText(s); t.textColor = color;
  t.font = weight === 'heavy' ? Font.heavySystemFont(size) : weight === 'regular' ? Font.systemFont(size) : Font.semiboldSystemFont(size);
  t.lineLimit = 1; t.minimumScaleFactor = 0.6; return t;
}
function timer(stack, date, size) {
  const t = stack.addDate(date); t.applyTimerStyle(); t.textColor = C.ink; t.font = Font.heavyMonospacedSystemFont(size); t.lineLimit = 1; t.minimumScaleFactor = 0.6; return t;
}
function button(stack, label, url) {
  const b = stack.addStack(); b.url = url; b.backgroundColor = new Color('#ffffff', 0.14); b.cornerRadius = 12;
  b.setPadding(8, 10, 8, 10); b.layoutHorizontally(); b.addSpacer(); txt(b, label, 13, C.ink); b.addSpacer(); return b;
}

const fam = config.widgetFamily || 'medium';
const D = readCode(args.widgetParameter);
const now = new Date();
const w = new ListWidget();
w.url = BASE + '#home';

if (fam.startsWith('accessory')) {
  // Lock Screen
  if (!D) { txt(w, 'Unscroll: add code', 12, Color.white()); }
  else {
    const {cur, next} = status(D, now);
    if (fam === 'accessoryInline') {
      txt(w, cur ? `${cur.s.e} ${cur.s.n} until ${df.string(cur.en)}` : next ? `Free · ${next.s.n} ${dayName(next.st)}${df.string(next.st)}` : 'Unscroll · free', 12, Color.white());
    } else if (fam === 'accessoryCircular') {
      const s = w.addStack(); s.layoutVertically(); s.centerAlignContent();
      txt(s, cur ? cur.s.e : '🧘', 18, Color.white()); if (cur) { const t = s.addDate(cur.en); t.applyTimerStyle(); t.font = Font.semiboldSystemFont(10); t.minimumScaleFactor = 0.5; }
    } else {
      if (cur) { txt(w, `${cur.s.e} ${cur.s.n}`, 14, Color.white()); const t = w.addDate(cur.en); t.applyTimerStyle(); t.font = Font.heavyMonospacedSystemFont(18); txt(w, `blocked until ${df.string(cur.en)}`, 11, Color.white(), 'regular'); }
      else { txt(w, '🧘 Free right now', 14, Color.white()); if (next) txt(w, `${next.s.e} ${next.s.n} ${dayName(next.st)}${df.string(next.st)}`, 12, Color.white(), 'regular'); }
    }
    w.refreshAfterDate = cur ? cur.en : next ? next.st : new Date(+now + 3600e3);
  }
} else {
  const g = new LinearGradient(); g.colors = [C.bg, C.bg2]; g.locations = [0, 1]; g.startPoint = new Point(0, 0); g.endPoint = new Point(1, 1);
  w.backgroundGradient = g; w.setPadding(14, 14, 14, 14);
  if (!D) {
    txt(w, 'Unscroll', 16, C.ink, 'heavy'); w.addSpacer(6);
    const t = w.addText('Long-press › Edit Widget › Parameter: paste your widget code from Unscroll settings.'); t.textColor = C.mute; t.font = Font.systemFont(12);
  } else {
    const {cur, next} = status(D, now);
    const row = w.addStack(); row.layoutHorizontally(); row.topAlignContent();
    const left = row.addStack(); left.layoutVertically();
    const head = left.addStack(); head.centerAlignContent();
    txt(head, cur ? 'BLOCKING NOW' : 'FREE NOW', 11, cur ? C.acc : C.mute, 'heavy');
    left.addSpacer(4);
    if (cur) {
      txt(left, `${cur.s.e} ${cur.s.n}`, fam === 'small' ? 15 : 17, C.ink, 'heavy');
      left.addSpacer(2); timer(left, cur.en, fam === 'small' ? 24 : 28);
      txt(left, `until ${df.string(cur.en)}`, 12, C.mute, 'regular');
    } else {
      txt(left, '🧘 Be here', fam === 'small' ? 15 : 17, C.ink, 'heavy');
      left.addSpacer(4);
      if (next) { txt(left, `Next: ${next.s.e} ${next.s.n}`, 13, C.ink); txt(left, `${dayName(next.st)}${df.string(next.st)} · in`, 12, C.mute, 'regular'); const t = left.addDate(next.st); t.applyRelativeStyle(); t.textColor = C.mute; t.font = Font.systemFont(12); }
      else txt(left, 'No schedules coming up', 12, C.mute, 'regular');
    }
    if (fam !== 'small') {
      row.addSpacer();
      const right = row.addStack(); right.layoutVertically(); right.size = new Size(118, 0);
      button(right, '▶ Focus', BASE + '#start'); right.addSpacer(8);
      button(right, '⏱ Log time', BASE + '#logtoday'); right.addSpacer(8);
      button(right, '★ Quest', BASE + '#home');
    }
    w.addSpacer();
    w.refreshAfterDate = cur ? cur.en : next ? next.st : new Date(+now + 3600e3);
  }
}

if (config.runsInWidget) Script.setWidget(w);
else await w.presentMedium();
Script.complete();
