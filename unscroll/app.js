{
'use strict';
/* ---------- basics ---------- */
const K = 'unscroll.v1';
const PASS_SHORTCUT = 'Unscroll Pass';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2 = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const parseDay = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const atTime = (d, hhmm) => { const [h,m] = hhmm.split(':').map(Number); const x = new Date(d); x.setHours(h, m, 0, 0); return x; };
const stamp = d => `${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}`;
const clock = d => d.toLocaleTimeString('en-IN', {hour:'numeric', minute:'2-digit', hour12:true}).replace(/\s?([ap])\.?m\.?/i, (m,a)=>' '+a.toUpperCase()+'M');
const hm = hhmm => clock(atTime(new Date(), hhmm));
const hms = ms => { ms = Math.max(0, ms); const s = Math.floor(ms/1000); return `${p2(Math.floor(s/3600))}:${p2(Math.floor(s/60)%60)}:${p2(s%60)}`; };
const mins = m => { m = Math.round(m); return m >= 60 ? `${Math.floor(m/60)}h ${p2(m%60)}m`.replace(' 00m','') : `${m}m`; };
const uid = () => Math.random().toString(36).slice(2, 9);
const DAYORDER = [1,2,3,4,5,6,0];
const DL = ['S','M','T','W','T','F','S'];

const CATALOG = [
  ['instagram','Instagram','instagram://','#d62976'],
  ['youtube','YouTube','youtube://','#ff0033'],
  ['netflix','Netflix','nflx://','#b20710'],
  ['linkedin','LinkedIn','linkedin://','#0a66c2'],
  ['reddit','Reddit','reddit://','#ff4500'],
  ['x','X (Twitter)','twitter://','#222222'],
  ['tiktok','TikTok','snssdk1233://','#222222'],
  ['facebook','Facebook','fb://','#1877f2'],
  ['snapchat','Snapchat','snapchat://','#d6b800'],
  ['whatsapp','WhatsApp','whatsapp://','#1faa55'],
  ['threads','Threads','barcelona://','#222222'],
  ['zomato','Zomato','zomato://','#e23744'],
  ['swiggy','Swiggy','swiggy://','#fc8019'],
  ['primevideo','Prime Video','aiv://','#1399ff'],
  ['hotstar','JioHotstar','hotstar://','#1b1f4b'],
].map(([id,name,scheme,color]) => ({id,name,scheme,color}));

const TIPS = [
  'Put your phone in another room for the first hour after you wake up.',
  'Turn your screen to grayscale (Settings > Accessibility > Display > Color Filters). Colour is what makes feeds sticky.',
  'Before you unlock, say out loud what you are opening the phone for.',
  'Move every feed app off your first home screen. Out of sight really is out of mind.',
  'Charge your phone outside the bedroom and use a cheap alarm clock.',
  'Batch your messages: reply at set times instead of the moment they arrive.',
  'When you feel the itch to scroll, take three slow breaths first. The urge usually passes in about 90 seconds.',
  'Turn off every notification that is not from a real person.',
  'Replace one scroll habit with one tiny real-world habit: 10 push-ups, a glass of water, a page of a book.',
  'Log out of one app on your phone. The extra step of logging in is enough friction to skip it most days.',
  'Plan tomorrow tonight. A clear first task beats a feed every time.',
  'Leave the phone behind on short walks. Notice three things you would have missed.',
  'Delete the app for a weekend. You can always reinstall it on Monday.',
  'Read on paper before bed. Your sleep will thank you.',
];

const IDEAS = [
  {name:'Night mode', emoji:'🌙', start:'22:30', end:'06:00', days:[1,1,1,1,1,1,1], xp:25},
  {name:'Dinner time', emoji:'🍽️', start:'19:30', end:'20:30', days:[1,1,1,1,1,1,1], xp:10},
  {name:'Gym hour', emoji:'🏋️', start:'18:00', end:'19:00', days:[0,1,1,1,1,1,0], xp:10},
  {name:'Weekend morning', emoji:'☕', start:'07:00', end:'11:00', days:[1,0,0,0,0,0,1], xp:25},
];
const EMOJIS = ['🌅','💻','🌙','🧘','📚','🍽️','🏋️','🎯','☕','🛏️','🚶','✍️'];

/* ---------- state ---------- */
function fresh() {
  const now = Date.now();
  return {
    v: 1, created: now, name: 'You', goalMin: 120, xp: 0, freePassMin: 60,
    apps: CATALOG.map(a => ({...a})),
    blockList: ['instagram','youtube','netflix','linkedin'],
    allowList: ['whatsapp'],
    schedules: [
      {id:uid(), name:'Morning calm', emoji:'🌅', start:'06:00', end:'09:30', days:[1,1,1,1,1,1,1], type:'specific', xp:25, on:true},
      {id:uid(), name:'Deep work', emoji:'💻', start:'09:30', end:'17:00', days:[0,1,1,1,1,1,0], type:'specific', xp:25, on:true},
      {id:uid(), name:'Wind down', emoji:'🌙', start:'22:30', end:'06:00', days:[1,1,1,1,1,1,1], type:'specific', xp:25, on:true},
    ],
    intentions: [{app:'instagram', opens:5, mins:5, days:[1,1,1,1,1,1,1]}],
    partner: {name:'', email:'', tested:false},
    alerts: {giveUp:true, unlock:true, overLimit:true, brk:false, intentionEdit:true},
    session: null,       // manual session
    brk: null,           // {key, until} break during scheduled session
    done: {},            // schedule occurrence key -> 'ok' | 'quit'
    log: {},
    outbox: [],
    sent: [],
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(K)) || fresh(); } catch (e) { S = fresh(); }
S = Object.assign(fresh(), S);
const save = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };
const L = (k = dayKey(new Date())) => (S.log[k] ||= {opens:{}, passMin:{}, tries:{}, sessions:[], screenMin:null, quest:{}, xp:0});
const app = id => S.apps.find(a => a.id === id) || {id, name: id, scheme: '', color: '#6b7178'};
const addXP = (n, why) => { S.xp += n; L().xp += n; save(); if (why) toast(`+${n} XP · ${why}`); };

/* ---------- schedule logic ---------- */
// all occurrences that start on days [from..to] relative to today
function occurrences(s, fromOff, toOff, now = new Date()) {
  const out = [];
  for (let o = fromOff; o <= toOff; o++) {
    const d = addDays(now, o); d.setHours(0,0,0,0);
    if (!s.days[d.getDay()]) continue;
    const st = atTime(d, s.start); let en = atTime(d, s.end);
    if (en <= st) en = addDays(en, 1);
    out.push({s, start: st, end: en, key: `${s.id}|${dayKey(d)}`});
  }
  return out;
}
function activeSched(now = new Date()) {
  for (const s of S.schedules) {
    if (!s.on) continue;
    for (const oc of occurrences(s, -1, 0, now))
      if (oc.start <= now && now < oc.end && !S.done[oc.key]) return oc;
  }
  return null;
}
const blocksApp = (type, id) => type === 'all' ? !S.allowList.includes(id) : S.blockList.includes(id);
function manualState(now = Date.now()) {
  const m = S.session; if (!m) return null;
  const onBreak = !!m.breakUntil && now < m.breakUntil;
  const paused = m.pausedMs + (m.breakUntil ? Math.min(now, m.breakUntil) - m.breakStart : 0);
  const elapsed = now - m.start - paused;
  return {m, onBreak, elapsed, remaining: m.durMin*60000 - elapsed};
}
// what is blocking this app right now?
function blockedBy(id, now = new Date()) {
  const ms = manualState(+now);
  if (ms && !ms.onBreak && ms.remaining > 0 && blocksApp(ms.m.type, id)) return {name: ms.m.name, until: new Date(+now + ms.remaining)};
  const oc = activeSched(now);
  if (oc && !(S.brk && S.brk.key === oc.key && +now < S.brk.until) && blocksApp(oc.s.type, id)) return {name: oc.s.name, until: oc.end};
  return null;
}
function nextBlockStart(id, now = new Date()) {
  let best = null;
  for (const s of S.schedules) {
    if (!s.on || !blocksApp(s.type, id)) continue;
    for (const oc of occurrences(s, 0, 2, now)) if (oc.start > now && (!best || oc.start < best)) best = oc.start;
  }
  return best;
}
function intentionFor(id, now = new Date()) {
  return S.intentions.find(i => i.app === id && i.days[now.getDay()]);
}
// award XP for scheduled sessions that finished
function settle() {
  const now = new Date();
  for (const s of S.schedules) {
    if (!s.on) continue;
    for (const oc of occurrences(s, -3, 0, now)) {
      if (oc.end > now || +oc.start < S.created || S.done[oc.key]) continue;
      S.done[oc.key] = 'ok';
      const lg = L(dayKey(oc.end));
      lg.sessions.push({name: s.name, emoji: s.emoji, min: Math.round((oc.end-oc.start)/60000), xp: s.xp, ok: true});
      S.xp += s.xp; lg.xp += s.xp;
      toast(`${s.name} complete · +${s.xp} XP`);
    }
  }
  if (S.session && S.session.breakUntil && Date.now() >= S.session.breakUntil) { S.session.pausedMs += S.session.breakUntil - S.session.breakStart; S.session.breakUntil = 0; }
  const ms = manualState();
  if (ms && !ms.onBreak && ms.remaining <= 0) {
    const m = ms.m, xp = Math.max(5, Math.round(m.durMin/25)*10);
    L().sessions.push({name: m.name, emoji: m.emoji, min: m.durMin, xp, ok: true});
    S.session = null; addXP(xp, `${m.name} complete`);
  }
  if (S.brk && Date.now() > S.brk.until) S.brk = null;
  // keep log small: drop logs older than 120 days
  const cut = dayKey(addDays(now, -120));
  for (const k of Object.keys(S.log)) if (k < cut) delete S.log[k];
  for (const k of Object.keys(S.done)) if (k.split('|')[1] < cut) delete S.done[k];
  save();
}

/* ---------- widget code (for the Scriptable widget) ---------- */
function widgetCode() {
  const d = {v: 1, s: S.schedules.filter(s => s.on).map(s => ({n: s.name, e: s.emoji, a: s.start, b: s.end, d: s.days}))};
  return 'UNS1:' + btoa(unescape(encodeURIComponent(JSON.stringify(d))));
}
async function copyWidgetCode() {
  const c = widgetCode();
  try { await navigator.clipboard.writeText(c); S.widgetCode = c; save(); toast('Widget code copied'); render(); }
  catch (e) { sheet(`<h2>Widget code</h2><p class="mute" style="text-align:center">Select all and copy.</p><textarea readonly>${esc(c)}</textarea>`); S.widgetCode = c; save(); }
}

/* ---------- streak & quests ---------- */
function streak() {
  let n = 0; const today = new Date();
  const t = S.log[dayKey(today)];
  if (t && t.screenMin != null && t.screenMin <= S.goalMin) n++;
  for (let o = 1; o < 400; o++) {
    const lg = S.log[dayKey(addDays(today, -o))];
    if (lg && lg.screenMin != null && lg.screenMin <= S.goalMin) n++; else break;
  }
  return n;
}
function quest() {
  const lg = L(); const y = S.log[dayKey(addDays(new Date(), -1))];
  return {
    review: !!(y && y.screenMin != null),
    tip: !!lg.quest.tip,
    session: lg.sessions.some(s => s.ok),
    reward: !!lg.quest.reward,
  };
}
function checkReward() {
  const q = quest();
  if (q.review && q.tip && q.session && !q.reward) { L().quest.reward = true; addXP(15, 'Daily quest complete'); }
}

/* ---------- partner email (FormSubmit, free, no backend) ---------- */
async function sendMail(subject, text) {
  if (!S.partner.email) return false;
  const item = {subject, text, ts: Date.now(), id: uid()};
  S.outbox.push(item); save();
  return flush();
}
let flushing = false;
async function flush() {
  if (flushing || !S.outbox.length || !S.partner.email) return false;
  flushing = true; let ok = true;
  while (S.outbox.length) {
    const it = S.outbox[0];
    try {
      const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(S.partner.email), {
        method: 'POST', headers: {'Content-Type': 'application/json', 'Accept': 'application/json'},
        body: JSON.stringify({_subject: it.subject, _template: 'box', _captcha: 'false', from: S.name, message: it.text, time: new Date(it.ts).toLocaleString('en-IN')}),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || String(j.success) === 'false') throw new Error(j.message || r.status);
      S.outbox.shift(); S.sent.unshift({subject: it.subject, ts: it.ts}); S.sent = S.sent.slice(0, 30); save();
    } catch (e) { ok = false; S.lastMailErr = String(e.message || e); save(); break; }
  }
  flushing = false; return ok;
}
function alertPartner(kind, subject, text) {
  if (!S.alerts[kind] || !S.partner.email) return;
  sendMail(subject, text).then(ok => toast(ok ? `${S.partner.name || 'Your partner'} has been emailed` : 'Email queued, will retry'));
}

/* ---------- pass: hand over to the iPhone Shortcut ---------- */
function grantPass(id, untilDate, minutesForLog) {
  const a = app(id);
  L().passMin[id] = (L().passMin[id] || 0) + Math.max(0, Math.round(minutesForLog));
  save();
  const text = `${id}|${stamp(untilDate)}|${a.scheme || 'shortcuts://'}`;
  $('#gate').dataset.passed = '1';
  location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(PASS_SHORTCUT)}&input=text&text=${encodeURIComponent(text)}`;
}

/* ---------- friction ---------- */
let frTimer = null, frChoice = 5;
function friction({title, intro, wait = 30, phrase, minReason = 12, confirm = 'Confirm', extra = '', onDone}) {
  sheet(`<h2>${esc(title)}</h2><p class="mute" style="text-align:center">${esc(intro)}</p>
    <div class="box" id="frw" style="text-align:center"><div class="mute">Take a breath. You can decide in</div><div class="big" id="frn">${wait}</div><div class="mute">Leaving this screen restarts the wait.</div></div>
    <div id="frf" hidden>
      ${extra}
      <label class="field"><span>Why are you doing this? (be honest)</span><textarea id="frr" placeholder="At least ${minReason} characters"></textarea></label>
      <label class="field"><span>Type exactly: “${esc(phrase)}”</span><input id="frp" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
      <div style="height:16px"></div>
      <button class="btn red" id="fro" disabled>${esc(confirm)}</button>
    </div>
    <div style="height:12px"></div><button class="btn gray" data-close>Never mind, stay focused</button>`);
  let left = wait; const end = Date.now() + wait*1000;
  clearInterval(frTimer);
  frTimer = setInterval(() => {
    if (document.hidden) { left = wait; return; }
    left = Math.ceil((end - Date.now())/1000);
    const n = $('#frn'); if (!n) return clearInterval(frTimer);
    if (left <= 0) { clearInterval(frTimer); $('#frw').hidden = true; $('#frf').hidden = false; }
    else n.textContent = left;
  }, 250);
  const check = () => { const ok = $('#frr').value.trim().length >= minReason && $('#frp').value.trim().toLowerCase() === phrase.toLowerCase(); $('#fro').disabled = !ok; };
  $('#sheet').oninput = e => { if (e.target.id === 'frr' || e.target.id === 'frp') check(); };
  $('#sheet').onclick = e => { const b = e.target.closest('[data-b]'); if (b) { frChoice = +b.dataset.b; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); } };
  $('#fro').onclick = () => { const r = $('#frr').value.trim(); closeSheet(); onDone(r, $('#sheet')); };
  document.addEventListener('visibilitychange', function v() {
    if (!$('#frn')) return document.removeEventListener('visibilitychange', v);
    if (document.hidden) { clearInterval(frTimer); friction({title, intro, wait, phrase, minReason, confirm, extra, onDone}); document.removeEventListener('visibilitychange', v); }
  });
}

/* ---------- UI helpers ---------- */
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); }
function sheet(html) { const sh = $('#sheet'); sh.onclick = null; sh.oninput = null; frChoice = 5; sh.innerHTML = `<button class="x" data-close aria-label="Close">✕</button>` + html; $('#ov').classList.add('show'); $('#sheet').scrollTop = 0; }
function closeSheet() { clearInterval(frTimer); $('#ov').classList.remove('show'); $('#sheet').innerHTML = ''; }
const icon = (id, sm) => { const a = app(id); return `<span class="ico${sm ? ' sm' : ''}" style="background:${esc(a.color)}">${esc(a.name.slice(0,1).toUpperCase())}</span>`; };
const chips = (ids, max = 5) => `<span class="chips">${ids.slice(0, max).map(i => icon(i, true)).join('')}${ids.length > max ? `<span class="mute" style="margin-left:4px">+${ids.length-max}</span>` : ''}</span>`;
const daysLabel = d => { const n = d.filter(Boolean).length; return n === 7 ? 'Every day' : n === 0 ? 'Never' : (n === 5 && !d[0] && !d[6]) ? 'Weekdays' : (n === 2 && d[0] && d[6]) ? 'Weekends' : DAYORDER.filter(i => d[i]).map(i => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]).join(', '); };
const daysPicker = (d, attr) => `<div class="days">${DAYORDER.map(i => `<button type="button" class="day${d[i] ? '' : ' no'}" data-${attr}="${i}">${DL[i]}</button>`).join('')}</div>`;
const svg = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4M12 13v3l2 1"/></svg>',
  cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 6h3v1a3 3 0 0 1-3 3M7 6H4v1a3 3 0 0 0 3 3"/></svg>',
  hour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/></svg>',
  ppl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5M16 14.5c2.6 0 4.7 1.6 5.5 4.5"/></svg>',
};
const TABS = [['home','Home','home'],['sched','Schedules','cal'],['board','Ranks','cup'],['time','Screen Time','hour'],['social','Partner','ppl']];
const HASH_ACTS = {start: () => (manualState() || activeSched()) ? toast('A session is already running') : startSheet(), logtoday: () => reviewSheet('today'), review: () => reviewSheet('yesterday')};
let tab = (location.hash.slice(1) || 'home'); const bootAct = HASH_ACTS[tab]; if (!TABS.some(t => t[0] === tab)) tab = 'home';

/* ---------- render ---------- */
function render() {
  settle();
  const T = {home:['',''], sched:['Schedules','Blocking windows that run on their own'], board:['Leaderboard','Your best weeks and days'], time:['Screen time','Opens, passes and your daily goal'], social:['Accountability partner','They get an email when you slip']}[tab];
  $('#top').innerHTML = `<div class="bar"><button class="av" data-act="profile" aria-label="Profile and settings">${esc((S.name || 'Y').slice(0,1).toUpperCase())}</button><span class="sp"></span>
    <span class="pill">🔥 ${streak()}</span><span class="pill xp">⚡ ${S.xp} XP</span></div>
    ${T[0] ? `<h1>${T[0]}</h1><p>${T[1]}</p>` : ''}`;
  $('#top').style.paddingBottom = T[0] ? '' : '56px';
  $('#nav').innerHTML = TABS.map(([id,l,ic]) => `<button class="${tab === id ? 'on' : ''}" data-tab="${id}">${svg[ic]}${l}</button>`).join('');
  $('#main').innerHTML = ({home, sched, board, time, social})[tab]();
  tick();
}

function sessionCard() {
  const ms = manualState(), oc = activeSched();
  const brkOn = oc && S.brk && S.brk.key === oc.key && Date.now() < S.brk.until;
  if (ms || oc) {
    const name = ms ? ms.m.name : oc.s.name, emoji = ms ? ms.m.emoji : oc.s.emoji, type = ms ? ms.m.type : oc.s.type;
    const xp = ms ? Math.max(5, Math.round(ms.m.durMin/25)*10) : oc.s.xp;
    const onBreak = ms ? ms.onBreak : brkOn;
    const list = type === 'all' ? `<span>All apps except</span>${chips(S.allowList)}` : `<span>Blocking</span>${chips(S.blockList)}`;
    return `<section class="card sess">
      <div class="emoji">${esc(emoji)}</div><h2>${esc(name)}</h2>
      <div style="margin-top:12px"><button class="blk" data-act="lists">${list}</button></div>
      ${onBreak ? `<div class="mute" style="margin-top:16px">On a break. Apps unlock until</div>` : `<div class="mute" style="margin-top:16px">Time left</div>`}
      <div class="timer" id="tmr">00:00:00</div>
      <div class="prog"><span class="track"><i id="tbar" style="width:0"></i></span><b>⚡ +${xp} XP</b></div>
      ${onBreak ? `<button class="btn" data-act="endbreak">End break now</button>` : `<button class="btn gray" data-act="break">❚❚ Take a break</button>`}
      <button class="btn red" data-act="giveup">■ Give up</button>
      ${!ms ? `<p class="note">Scheduled · ${hm(oc.s.start)} to ${hm(oc.s.end)}</p>` : ''}
    </section>`;
  }
  let next = null;
  for (const s of S.schedules) if (s.on) for (const o of occurrences(s, 0, 1)) if (o.start > new Date() && (!next || o.start < next.start)) next = o;
  return `<section class="card sess">
    <div class="emoji">🧘</div><h2>You're free right now</h2>
    <p class="mute" style="margin:6px 0 16px">${next ? `Next up: ${esc(next.s.emoji)} ${esc(next.s.name)} at ${clock(next.start)}${dayKey(next.start) !== dayKey(new Date()) ? ' tomorrow' : ''}` : 'No schedules coming up.'}</p>
    <button class="btn" data-act="start">▶ Start a focus session</button>
  </section>`;
}

function home() {
  const lg = L(), q = quest();
  const ints = S.intentions.map((it, i) => {
    const used = lg.opens[it.app] || 0, active = !!it.days[new Date().getDay()];
    return `<button class="tile${active ? '' : ' off'}" data-int="${i}">${icon(it.app)}<span style="min-width:0"><b>${esc(app(it.app).name)}</b><small class="${used > it.opens ? 'over' : ''}">${active ? `${used}/${it.opens} opens` : 'Off today'}</small></span></button>`;
  }).join('');
  const qi = (k, label, act, xp) => `<button class="item${q[k] ? ' done' : ''}" data-act="${act}"><span class="chk">✓</span><span class="t" style="flex:1">${label}</span><span class="badge">+${xp}</span></button>`;
  const nq = ['review','tip','session'].filter(k => q[k]).length;
  return sessionCard() + `
  <section class="card"><div class="row"><h2>App intentions</h2><span class="sp"></span><button class="plus" data-act="addint" aria-label="Add intention">+</button></div>
    <p class="mute" style="margin:4px 0 0">How often you allow yourself to open an app, and for how long.</p>
    ${ints ? `<div class="grid2">${ints}</div>` : ''}
    <div style="height:12px"></div><button class="dash" data-act="addint">+ Add app intention</button></section>
  <section class="card"><div class="row"><h2>Daily quest</h2><span class="sp"></span><b>${nq}/3</b></div>
    <div class="track" style="margin-top:12px;background:var(--soft)"><i style="width:${nq/3*100}%;background:var(--pri2)"></i></div>
    <div class="list">${qi('review', "Yesterday's review", 'review', 5)}${qi('tip', 'Tip of the day', 'tip', 5)}${qi('session', 'Complete a focus session', 'start', 10)}
    <button class="item${q.reward ? ' done' : ''}" data-act="reward"><span class="chk">🎁</span><span class="t" style="flex:1">Bonus for all three</span><span class="badge">+15</span></button></div></section>`;
}

function sched() {
  const oc = activeSched();
  const row = s => `<div class="item${s.on ? '' : ' off'}"><span class="sav">${esc(s.emoji)}</span><span style="flex:1;min-width:0"><b class="t">${esc(s.name)}</b>${oc && oc.s.id === s.id ? '<span class="live">LIVE</span>' : ''}
      <div class="mute">${hm(s.start)} – ${hm(s.end)} · ${daysLabel(s.days)}</div><div style="margin-top:4px"><span class="badge">⚡ +${s.xp} XP</span> <span class="mute">${s.type === 'all' ? 'All apps' : 'Block list'}</span></div></span>
      <button class="sbtn" data-edit="${s.id}">Edit</button></div>`;
  const stale = S.widgetCode && S.widgetCode !== widgetCode();
  return (stale ? `<section class="card" style="background:var(--xpbg)"><b>Your widget is out of date.</b><p class="mute" style="margin:4px 0 10px">Schedules changed. Copy the new code and paste it into the widget's Parameter.</p><button class="sbtn pri" data-act="wcode">Copy widget code</button></section>` : '') + `<section class="card"><h2>Your schedules</h2><p class="mute" style="margin:4px 0 0">Blocking turns on by itself in these windows.</p>
    <div class="list">${S.schedules.map(row).join('') || '<p class="mute">No schedules yet.</p>'}
    <button class="item" data-act="lists"><span class="sav">🔒</span><span style="flex:1"><b class="t">Blocked & allowed apps</b><div class="mute">${S.blockList.length} blocked · ${S.allowList.length} always allowed</div></span>›</button></div>
    <div style="height:14px"></div><button class="btn" data-edit="new">+ New schedule</button></section>
  <section class="card"><h2>Ideas</h2><div class="list">${IDEAS.map((s, i) => `<div class="item" style="border-style:dashed"><span class="sav">${s.emoji}</span><span style="flex:1"><b class="t">${s.name}</b><div class="mute">${hm(s.start)} – ${hm(s.end)}</div></span><button class="plus" data-idea="${i}" aria-label="Add ${s.name}">+</button></div>`).join('')}</div></section>`;
}

function weekXP(off) {
  const now = new Date(); const mon = addDays(now, -((now.getDay()+6)%7) - 7*off); mon.setHours(0,0,0,0);
  let xp = 0, sessions = 0;
  for (let i = 0; i < 7; i++) { const lg = S.log[dayKey(addDays(mon, i))]; if (lg) { xp += lg.xp; sessions += lg.sessions.filter(s => s.ok).length; } }
  return {mon, xp, sessions};
}
function board() {
  const weeks = [0,1,2,3,4,5,6,7].map(weekXP);
  const ranked = [...weeks].sort((a, b) => b.xp - a.xp);
  const days = Object.entries(S.log).map(([k, v]) => ({k, xp: v.xp, n: v.sessions.filter(s => s.ok).length})).filter(d => d.xp > 0).sort((a, b) => b.xp - a.xp).slice(0, 5);
  const level = Math.floor(S.xp / 250) + 1, into = S.xp % 250;
  const fmtW = w => w.mon.toLocaleDateString('en-IN', {day:'numeric', month:'short'});
  return `<section class="card"><div class="row"><span class="sav" style="background:var(--xp)">⚡</span><span style="flex:1"><h2>Level ${level}</h2><div class="mute">${S.xp} XP total · ${250-into} XP to level ${level+1}</div></span></div>
    <div class="track" style="margin-top:14px"><i style="width:${into/250*100}%"></i></div></section>
  <section class="card"><h2>You vs. your past weeks</h2><p class="mute" style="margin:4px 0 6px">Beat last week to climb.</p>
    ${ranked.map((w, i) => `<div class="rank${w === weeks[0] ? ' me' : ''}"><span class="n">${i+1}</span><span style="flex:1"><b>${w === weeks[0] ? 'This week' : w === weeks[1] ? 'Last week' : 'Week of ' + fmtW(w)}</b><div class="mute">${w.sessions} sessions</div></span><span class="badge">⚡ ${w.xp}</span></div>`).join('')}</section>
  <section class="card"><h2>Best days</h2>${days.length ? days.map((d, i) => `<div class="rank"><span class="n">${i+1}</span><span style="flex:1"><b>${parseDay(d.k).toLocaleDateString('en-IN', {weekday:'short', day:'numeric', month:'short'})}</b><div class="mute">${d.n} sessions</div></span><span class="badge">⚡ ${d.xp}</span></div>`).join('') : '<p class="mute">Finish a session to get on the board.</p>'}</section>`;
}

function time() {
  const lg = L(); const y = S.log[dayKey(addDays(new Date(), -1))];
  const shown = lg.screenMin != null ? {m: lg.screenMin, l: 'Today (logged)'} : y && y.screenMin != null ? {m: y.screenMin, l: 'Yesterday'} : null;
  const frac = shown ? Math.min(1, shown.m / S.goalMin) : 0;
  const col = !shown ? 'var(--soft)' : frac >= 1 ? 'var(--bad)' : frac > .75 ? 'var(--acc)' : 'var(--ok)';
  const A = (f) => { const a = Math.PI * (1 - f); return [100 + 80*Math.cos(a), 100 - 80*Math.sin(a)]; };
  const [ex, ey] = A(Math.max(.001, frac));
  const ids = [...new Set([...Object.keys(lg.opens), ...Object.keys(lg.tries), ...Object.keys(lg.passMin)])];
  const maxO = Math.max(1, ...ids.map(i => (lg.opens[i] || 0) + (lg.tries[i] || 0)));
  const last7 = [6,5,4,3,2,1,0].map(o => { const d = addDays(new Date(), -o); const g = S.log[dayKey(d)]; return {d, m: g ? g.screenMin : null}; });
  const max7 = Math.max(S.goalMin, ...last7.map(x => x.m || 0));
  return `<section class="card" style="text-align:center">
    <div class="gauge"><svg viewBox="0 0 200 112"><path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--soft)" stroke-width="22" stroke-linecap="round"/>
    ${shown ? `<path d="M20 100 A80 80 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="${col}" stroke-width="22" stroke-linecap="round"/>` : ''}</svg>
    <div class="c"><b>${shown ? mins(shown.m) : '–'}</b><span class="mute">${shown ? `${shown.l} · ${mins(S.goalMin)} goal` : `${mins(S.goalMin)} daily goal`}</span></div></div>
    <p class="mute">iPhone doesn't let web apps read Screen Time, so copy the number from Settings › Screen Time.</p>
    <div class="row" style="gap:10px"><button class="btn" data-act="logtoday">Log today</button><button class="btn gray" style="margin:0" data-act="review">Log yesterday</button></div></section>
  <section class="card"><h2>Today in Unscroll</h2><p class="mute" style="margin:4px 0 0">Opens through the gate, blocked attempts and minutes of passes.</p>
    <div class="list">${ids.length ? ids.map(i => `<div class="item">${icon(i)}<span style="flex:1;min-width:0"><div class="row"><b class="t">${esc(app(i).name)}</b><span class="sp"></span><span class="mute">${lg.opens[i] || 0} opens${lg.tries[i] ? ` · ${lg.tries[i]} blocked` : ''} · ${mins(lg.passMin[i] || 0)}</span></div>
      <div class="hbar"><i style="width:${((lg.opens[i] || 0) + (lg.tries[i] || 0))/maxO*100}%"></i></div></span></div>`).join('') : '<p class="mute">Nothing yet today. Nice.</p>'}</div></section>
  <section class="card"><h2>Last 7 days</h2><div class="cols">${last7.map(x => `<div>${x.m != null ? `<span>${mins(x.m)}</span><i class="${x.m > S.goalMin ? 'over' : ''}" style="height:${x.m/max7*80}%"></i>` : '<span>–</span><i style="height:3px;background:var(--soft)"></i>'}<span>${'SMTWTFS'[x.d.getDay()]}</span></div>`).join('')}</div>
    <p class="note">Stay under your goal to grow your 🔥 streak.</p></section>`;
}

function social() {
  const P = S.partner;
  const tg = (k, l) => `<div class="kv"><span class="sp">${l}</span><button class="sw${S.alerts[k] ? ' on' : ''}" data-alert="${k}" aria-label="${l}"></button></div>`;
  return `<section class="card">${P.email ? `<div class="row"><span class="av" style="background:var(--pri2)">${esc((P.name || P.email).slice(0,1).toUpperCase())}</span><span style="flex:1;min-width:0"><h2>${esc(P.name || 'Partner')}</h2><div class="mute" style="overflow:hidden;text-overflow:ellipsis">${esc(P.email)}</div></span><button class="sbtn" data-act="partner">Edit</button></div>
    ${!P.tested ? `<div class="box" style="background:var(--xpbg)"><b>One-time step:</b> send a test email. Your partner will get an email from FormSubmit asking them to <b>Activate</b>. Until they click it, alerts can't reach them.</div>` : ''}
    <div style="height:14px"></div><button class="btn gray" data-act="test">Send test email</button>`
    : `<h2>Add your partner</h2><p class="mute">We'll email them whenever you give up a session, unlock a blocked app, or go over an intention.</p><button class="dash" data-act="partner">+ Add accountability partner</button>`}
    ${S.outbox.length ? `<p class="note" style="color:var(--bad)">${S.outbox.length} email(s) waiting to send${S.lastMailErr ? ` (last error: ${esc(S.lastMailErr)})` : ''}. <button class="sbtn" data-act="flush">Retry</button></p>` : ''}</section>
  <section class="card"><h2>Email them when I…</h2>${tg('giveUp','Give up a session')}${tg('unlock','Unlock a blocked app')}${tg('overLimit','Go over an app intention')}${tg('brk','Take a break')}${tg('intentionEdit','Loosen a rule during a block')}</section>
  <section class="card"><h2>Sent</h2>${S.sent.length ? S.sent.slice(0, 10).map(s => `<div class="kv"><span class="sp">${esc(s.subject)}</span><span class="mute">${new Date(s.ts).toLocaleString('en-IN', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'})}</span></div>`).join('') : '<p class="mute">No alerts yet. Keep it that way.</p>'}</section>`;
}

/* ---------- live tick ---------- */
function tick() {
  const t = $('#tmr'); if (!t) return;
  const ms = manualState(), oc = activeSched();
  let rem = 0, frac = 0;
  if (ms) { rem = ms.onBreak ? ms.m.breakUntil - Date.now() : ms.remaining; frac = ms.elapsed / (ms.m.durMin*60000); }
  else if (oc) { const b = S.brk && S.brk.key === oc.key && Date.now() < S.brk.until; rem = b ? S.brk.until - Date.now() : oc.end - Date.now(); frac = (Date.now() - oc.start)/(oc.end - oc.start); }
  t.textContent = hms(rem); $('#tbar').style.width = Math.min(100, Math.max(0, frac*100)) + '%';
  if (rem <= 0) render();
}
setInterval(() => { if (!$('#ov').classList.contains('show')) tick(); }, 1000);
setInterval(() => { if (!$('#ov').classList.contains('show') && !$('#gate').classList.contains('show')) render(); }, 60000);

/* ---------- actions ---------- */
function startSheet() {
  let dur = 50, type = 'specific';
  const draw = () => sheet(`<h2>Start a focus session</h2>
    <div class="box"><div class="field" style="margin:0"><span>How long?</span><div class="seg">${[25,50,90,120].map(d => `<button data-dur="${d}" class="${dur === d ? 'on' : ''}">${mins(d)}</button>`).join('')}</div></div>
    <div class="field"><span>Block</span><div class="seg"><button data-typ="specific" class="${type === 'specific' ? 'on' : ''}">My block list</button><button data-typ="all" class="${type === 'all' ? 'on' : ''}">All but allowed</button></div></div>
    <p class="note">${type === 'all' ? 'Every app with a gate is blocked, except ' + (S.allowList.map(i => app(i).name).join(', ') || 'none') : 'Blocks ' + (S.blockList.map(i => app(i).name).join(', ') || 'nothing yet')}.</p></div>
    <p style="text-align:center">You'll earn <b>⚡ ${Math.max(5, Math.round(dur/25)*10)} XP</b></p>
    <button class="btn" id="go">Start</button>`);
  draw();
  $('#sheet').onclick = e => {
    const d = e.target.closest('[data-dur]'), ty = e.target.closest('[data-typ]');
    if (d) { dur = +d.dataset.dur; draw(); }
    if (ty) { type = ty.dataset.typ; draw(); }
    if (e.target.id === 'go') { S.session = {name: `${mins(dur)} focus`, emoji: '🎯', type, durMin: dur, start: Date.now(), pausedMs: 0, breaks: 0, breakUntil: 0}; save(); closeSheet(); render(); toast('Session started. Stay present.'); }
  };
}
function takeBreak() {
  const ms = manualState(), oc = activeSched();
  const used = ms ? ms.m.breaks : ((L().brkUsed || {})[oc.key] || 0);
  if (used >= 2) return toast('You have used both breaks for this session.');
  friction({title: 'Take a break?', intro: `Breaks unlock your apps for a few minutes. ${2-used} left for this session.`, wait: 15, phrase: 'I will come back', minReason: 5, confirm: 'Start break',
    extra: `<div class="field"><span>Break length</span><div class="seg" id="bl"><button data-b="5" class="on">5 min</button><button data-b="10">10 min</button><button data-b="15">15 min</button></div></div>`,
    onDone: (reason) => {
      const len = frChoice * 60000, now = Date.now();
      if (ms) { Object.assign(S.session, {breakStart: now, breakUntil: now + len}); S.session.breaks++; }
      else { S.brk = {key: oc.key, until: now + len}; const lg = L(); (lg.brkUsed ||= {})[oc.key] = used + 1; }
      save(); render();
      alertPartner('brk', `${S.name} took a ${len/60000}-minute break`, `${S.name} paused "${(ms ? ms.m : oc.s).name}" for ${len/60000} minutes. Reason: "${reason}"`);
    }});
}
function endBreak() {
  const ms = manualState();
  if (ms && ms.onBreak) { S.session.pausedMs += Date.now() - S.session.breakStart; S.session.breakUntil = 0; }
  S.brk = null; save(); render();
}
function giveUp() {
  const ms = manualState(), oc = activeSched();
  const name = ms ? ms.m.name : oc.s.name;
  friction({title: 'Give up this session?', intro: `You'll lose the XP for "${name}"${S.partner.email && S.alerts.giveUp ? ` and ${S.partner.name || 'your partner'} will get an email` : ''}.`, wait: 45, phrase: 'I am choosing to give up', confirm: 'Give up',
    onDone: reason => {
      if (ms) { L().sessions.push({name, emoji: ms.m.emoji, min: Math.round(ms.elapsed/60000), xp: 0, ok: false}); S.session = null; }
      else { S.done[oc.key] = 'quit'; S.brk = null; L().sessions.push({name, emoji: oc.s.emoji, min: Math.round((Date.now()-oc.start)/60000), xp: 0, ok: false}); }
      save(); render();
      alertPartner('giveUp', `${S.name} gave up "${name}"`, `${S.name} gave up their "${name}" focus session at ${clock(new Date())}. Reason: "${reason}". Maybe check in on them?`);
    }});
}
// changes that loosen blocking while a block is live need friction
function guarded(what, fn) {
  if (!activeSched() && !manualState()) return fn();
  friction({title: 'A block is running', intro: `Changing ${what} now would loosen your block.`, wait: 30, phrase: 'I am loosening my rules', confirm: 'Make the change',
    onDone: reason => { fn(); alertPartner('intentionEdit', `${S.name} changed ${what} during a block`, `${S.name} changed ${what} while a block was running. Reason: "${reason}"`); }});
}
function editSchedule(id, preset) {
  const isNew = id === 'new';
  const s = isNew ? {id: uid(), name: 'New schedule', emoji: '🎯', start: '12:00', end: '13:00', days: [0,1,1,1,1,1,0], type: 'specific', xp: 10, on: true, ...(preset || {})} : {...S.schedules.find(x => x.id === id), days: [...S.schedules.find(x => x.id === id).days]};
  const draw = () => {
    sheet(`<h2>${isNew ? 'New schedule' : 'Edit schedule'}</h2>
    <div class="box"><div class="row"><select id="se" style="width:76px;font-size:22px;padding:8px">${EMOJIS.map(e => `<option ${e === s.emoji ? 'selected' : ''}>${e}</option>`).join('')}</select><input id="sn" value="${esc(s.name)}" maxlength="30" aria-label="Name"></div>
    <div class="grid2" style="margin-top:12px"><label class="field" style="margin:0"><span>Starts</span><input type="time" id="ss" value="${s.start}"></label><label class="field" style="margin:0"><span>Ends</span><input type="time" id="sx" value="${s.end}"></label></div></div>
    <div class="box"><div class="field" style="margin:0"><span>Blocking type</span><div class="seg"><button data-t="specific" class="${s.type === 'specific' ? 'on' : ''}">Specific apps</button><button data-t="all" class="${s.type === 'all' ? 'on' : ''}">All apps</button></div></div>
    <p class="note">${s.type === 'all' ? 'All gated apps blocked except your allow list.' : 'Only your block list is blocked.'} <button class="sbtn" data-act="lists">Edit lists</button></p></div>
    <div class="box"><div class="row"><b>On these days</b><span class="sp"></span><span class="mute">${daysLabel(s.days)}</span></div>${daysPicker(s.days, 'sd')}</div>
    <div class="box"><div class="row"><b>XP reward</b><span class="sp"></span><div class="step"><button data-xp="-5">−</button><b>${s.xp}</b><button data-xp="5">+</button></div></div>
    <div class="kv" style="padding-bottom:0"><span class="sp">Schedule on</span><button class="sw${s.on ? ' on' : ''}" data-son></button></div></div>
    <div style="height:16px"></div><button class="btn" id="ssave">Save</button>
    ${isNew ? '' : '<button class="btn gray" id="sdel" style="color:var(--bad)">Delete schedule</button>'}`);
  };
  draw();
  const sync = () => { s.name = $('#sn').value.trim() || 'Schedule'; s.emoji = $('#se').value; s.start = $('#ss').value || s.start; s.end = $('#sx').value || s.end; };
  $('#sheet').onclick = e => {
    const t = e.target;
    if (t.closest('[data-t]')) { sync(); s.type = t.closest('[data-t]').dataset.t; draw(); }
    else if (t.closest('[data-sd]')) { sync(); const i = +t.closest('[data-sd]').dataset.sd; s.days[i] = s.days[i] ? 0 : 1; draw(); }
    else if (t.closest('[data-xp]')) { sync(); s.xp = Math.min(100, Math.max(5, s.xp + +t.closest('[data-xp]').dataset.xp)); draw(); }
    else if (t.closest('[data-son]')) { sync(); s.on = !s.on; draw(); }
    else if (t.id === 'ssave') {
      sync(); if (s.start === s.end) return toast('Start and end must differ.');
      const apply = () => { const i = S.schedules.findIndex(x => x.id === s.id); if (i < 0) S.schedules.push(s); else S.schedules[i] = s; save(); render(); toast('Schedule saved'); };
      closeSheet(); isNew ? apply() : guarded('a schedule', apply);
    } else if (t.id === 'sdel') { closeSheet(); guarded('a schedule', () => { S.schedules = S.schedules.filter(x => x.id !== s.id); save(); render(); }); }
  };
}
function listsSheet() {
  let mode = 'block'; const sel = {block: new Set(S.blockList), allow: new Set(S.allowList)};
  const draw = () => {
    sheet(`<h2>Blocked & allowed apps</h2><p class="mute" style="text-align:center">An app can only be blocked if it has an iPhone automation (see the setup guide).</p>
    <div class="seg" style="margin-top:14px"><button data-m="block" class="${mode === 'block' ? 'on' : ''}">🔒 Block list</button><button data-m="allow" class="${mode === 'allow' ? 'on' : ''}">👍 Allow list</button></div>
    <p class="note">${mode === 'block' ? "With 'Specific apps', only these are blocked." : "With 'All apps', everything is blocked except these."}</p>
    <div class="applist">${S.apps.map(a => `<button class="appb${sel[mode].has(a.id) ? ' on' : ''}" data-ap="${esc(a.id)}">${icon(a.id)}<span>${esc(a.name)}</span></button>`).join('')}</div>
    <div class="box"><b>Add another app</b><p class="note" style="margin-top:2px">Name, plus its link scheme so Unscroll can send you back to it (search “[app] URL scheme”).</p>
      <div class="grid2"><input id="an" placeholder="Name, e.g. Pinterest"><input id="asch" placeholder="pinterest://" autocapitalize="off"></div>
      <div style="height:10px"></div><button class="sbtn pri" id="aadd">Add app</button></div>
    <div style="height:16px"></div><button class="btn" id="ldone">Done</button>`);
  };
  draw();
  $('#sheet').onclick = e => {
    const t = e.target;
    if (t.closest('[data-m]')) { mode = t.closest('[data-m]').dataset.m; draw(); }
    else if (t.closest('[data-ap]')) { const id = t.closest('[data-ap]').dataset.ap; sel[mode].has(id) ? sel[mode].delete(id) : sel[mode].add(id); draw(); }
    else if (t.id === 'aadd') {
      const name = $('#an').value.trim(), sch = $('#asch').value.trim();
      if (!name) return toast('Give the app a name');
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || uid();
      if (!S.apps.some(a => a.id === id)) S.apps.push({id, name, scheme: sch && !sch.includes(':') ? sch + '://' : sch, color: ['#7b5cff','#00a3a3','#c2410c','#be185d','#4d7c0f'][S.apps.length % 5]});
      save(); toast(`Added ${name}. Its gate code is “${id}”.`); draw();
    } else if (t.id === 'ldone') {
      const nb = [...sel.block], na = [...sel.allow];
      const loosens = S.blockList.some(i => !sel.block.has(i)) || na.some(i => !S.allowList.includes(i));
      closeSheet();
      const apply = () => { S.blockList = nb; S.allowList = na; save(); render(); };
      loosens ? guarded('the blocked apps', apply) : apply();
    }
  };
}
function intentionSheet(idx) {
  const isNew = idx == null;
  const it = isNew ? {app: S.apps[0].id, opens: 10, mins: 5, days: [1,1,1,1,1,1,1]} : {...S.intentions[idx], days: [...S.intentions[idx].days]};
  const draw = () => sheet(`<h2>${isNew ? 'Set an app intention' : 'Edit intention'}</h2>
    <div class="box sentence">I'll open <select id="ia" style="width:auto;display:inline-block;font-weight:600">${S.apps.map(a => `<option value="${esc(a.id)}" ${a.id === it.app ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select><br>
    no more than <span class="step" style="display:inline-flex"><button data-o="-1">−</button><b>${it.opens}</b><button data-o="1">+</button></span> times a day<br>
    for <span class="step" style="display:inline-flex"><button data-mi="-1">−</button><b>${it.mins} min</b><button data-mi="1">+</button></span> each time</div>
    <div class="box"><div class="row"><b>Days active</b><span class="sp"></span><span class="mute">${daysLabel(it.days)}</span></div>${daysPicker(it.days, 'id')}</div>
    <div style="height:16px"></div><button class="btn" id="isave">${isNew ? 'Set intention' : 'Save'}</button>${isNew ? '' : '<button class="btn gray" id="idel" style="color:var(--bad)">Remove intention</button>'}`);
  draw();
  $('#sheet').onclick = e => {
    const t = e.target; it.app = $('#ia') ? $('#ia').value : it.app;
    if (t.closest('[data-o]')) { it.opens = Math.min(50, Math.max(1, it.opens + +t.closest('[data-o]').dataset.o)); draw(); }
    else if (t.closest('[data-mi]')) { const steps = [1,2,3,5,10,15,20,30,45,60]; let i = steps.indexOf(it.mins); i = Math.min(steps.length-1, Math.max(0, (i < 0 ? 3 : i) + +t.closest('[data-mi]').dataset.mi)); it.mins = steps[i]; draw(); }
    else if (t.closest('[data-id]')) { const i = +t.closest('[data-id]').dataset.id; it.days[i] = it.days[i] ? 0 : 1; draw(); }
    else if (t.id === 'isave') {
      const old = isNew ? null : S.intentions[idx];
      const loosens = old && (it.opens > old.opens || it.mins > old.mins || it.days.some((d, i) => !d && old.days[i]) || it.app !== old.app);
      const apply = () => { if (isNew) { S.intentions = S.intentions.filter(x => x.app !== it.app); S.intentions.push(it); } else S.intentions[idx] = it; save(); render(); };
      closeSheet(); loosens ? frictionLoosen(apply) : apply();
    } else if (t.id === 'idel') { closeSheet(); frictionLoosen(() => { S.intentions.splice(idx, 1); save(); render(); }); }
  };
}
function frictionLoosen(apply) {
  friction({title: 'Loosen your intention?', intro: 'Raising a limit is exactly what your future self asked you not to do.', wait: 20, phrase: 'I am loosening my rules', confirm: 'Save anyway',
    onDone: reason => { apply(); alertPartner('intentionEdit', `${S.name} loosened an app intention`, `${S.name} raised an app limit. Reason: "${reason}"`); }});
}
function reviewSheet(which) {
  const d = which === 'today' ? new Date() : addDays(new Date(), -1), k = dayKey(d), g = S.log[k];
  const cur = g && g.screenMin != null ? g.screenMin : null;
  sheet(`<h2>${which === 'today' ? "Today's screen time" : "Yesterday's review"}</h2>
    <p class="mute" style="text-align:center">Open Settings › Screen Time › See All App & Website Activity${which === 'today' ? '' : ', switch to the previous day'}, and copy the total.</p>
    <div class="box"><div class="grid2" style="margin:0"><label class="field" style="margin:0"><span>Hours</span><input id="rh" type="number" inputmode="numeric" min="0" max="24" value="${cur != null ? Math.floor(cur/60) : ''}"></label>
    <label class="field" style="margin:0"><span>Minutes</span><input id="rm" type="number" inputmode="numeric" min="0" max="59" value="${cur != null ? cur%60 : ''}"></label></div>
    ${which !== 'today' ? `<label class="field"><span>One thing you'll do differently today (optional)</span><input id="rn" value="${esc(g?.note || '')}"></label>` : ''}</div>
    <p class="note" style="text-align:center">Goal: ${mins(S.goalMin)}. Under goal grows your streak.</p>
    <div style="height:8px"></div><button class="btn" id="rsave">Save</button>`);
  $('#rsave').onclick = () => {
    const m = (+$('#rh').value || 0)*60 + (+$('#rm').value || 0);
    if (!$('#rh').value && !$('#rm').value) return toast('Enter the time first');
    const lg = L(k); const first = lg.screenMin == null; lg.screenMin = m; if ($('#rn')) lg.note = $('#rn').value.trim();
    save(); closeSheet();
    if (which !== 'today' && first) addXP(5, m <= S.goalMin ? 'Under goal, streak grows' : 'Review done');
    checkReward(); render();
  };
}
function tipSheet() {
  const n = Math.floor(Date.now() / 864e5);
  sheet(`<h2>Tip of the day</h2><div class="box" style="font-size:19px;font-weight:600;line-height:1.5">${esc(TIPS[n % TIPS.length])}</div><div style="height:16px"></div><button class="btn" id="tok">Got it</button>`);
  $('#tok').onclick = () => { const lg = L(); if (!lg.quest.tip) { lg.quest.tip = true; addXP(5, 'Tip read'); } checkReward(); closeSheet(); render(); };
}
function partnerSheet() {
  sheet(`<h2>Accountability partner</h2><p class="mute" style="text-align:center">Someone you trust who will actually check in on you.</p>
    <div class="box"><label class="field" style="margin:0"><span>Their name</span><input id="pn" value="${esc(S.partner.name)}" placeholder="e.g. Aarav"></label>
    <label class="field"><span>Their email</span><input id="pe" type="email" value="${esc(S.partner.email)}" placeholder="name@example.com" autocapitalize="off"></label></div>
    <p class="note">Emails are sent free through FormSubmit. The first email asks your partner to click <b>Activate</b>; after that, alerts arrive normally.</p>
    <div style="height:10px"></div><button class="btn" id="psave">Save</button>${S.partner.email ? '<button class="btn gray" id="prem" style="color:var(--bad)">Remove partner</button>' : ''}`);
  $('#psave').onclick = () => {
    const e = $('#pe').value.trim(), name = $('#pn').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return toast('That email looks wrong');
    const apply = () => { S.partner = {name, email: e, tested: e === S.partner.email ? S.partner.tested : false}; save(); render(); };
    closeSheet(); (S.partner.email && e !== S.partner.email) ? guardedPartner(apply) : apply();
  };
  const r = $('#prem'); if (r) r.onclick = () => { closeSheet(); guardedPartner(() => { S.partner = {name: '', email: '', tested: false}; save(); render(); }); };
}
function guardedPartner(apply) {
  friction({title: 'Change your partner?', intro: 'Your current partner will be told about this change.', wait: 30, phrase: 'I am changing my partner', confirm: 'Change',
    onDone: reason => { sendMail(`${S.name} changed their accountability partner`, `${S.name} is removing or changing you as their accountability partner. Reason: "${reason}"`).finally(apply); }});
}
function profileSheet() {
  sheet(`<h2>Profile & settings</h2>
    <div class="box"><label class="field" style="margin:0"><span>Your name</span><input id="yn" value="${esc(S.name)}"></label>
    <label class="field"><span>Daily screen time goal</span><select id="yg">${[60,90,120,150,180,240,300].map(m => `<option value="${m}" ${m === S.goalMin ? 'selected' : ''}>${mins(m)}</option>`).join('')}</select></label>
    <label class="field"><span>Free-time pass length</span><select id="yf">${[15,30,60,120].map(m => `<option value="${m}" ${m === S.freePassMin ? 'selected' : ''}>${mins(m)}</option>`).join('')}</select></label>
    <p class="note">Outside schedules, opening a gated app gives you a pass this long (it never runs into a schedule). Shorter is stricter.</p>
    <div style="height:8px"></div><button class="btn" id="ysave">Save</button></div>
    <div class="box"><b>iPhone setup guide</b><p class="note">How to connect Unscroll to your apps with Shortcuts.</p><div style="height:6px"></div><a class="sbtn pri" style="display:inline-block;text-decoration:none" href="setup.html">Open the guide</a></div>
    <div class="box"><b>Home Screen widget</b><p class="note">Shows the block running now with a live countdown, or when the next one starts. Needs the free Scriptable app (see step 6 of the guide).</p><div style="height:6px"></div><button class="sbtn pri" data-act="wcode">Copy widget code</button></div>
    <div class="box"><b>Test your iPhone setup</b><p class="note">Runs your “${PASS_SHORTCUT}” shortcut with a test pass. If it's set up right, the Shortcuts app opens and a file “unscroll-test.txt” appears in Files › iCloud Drive › Shortcuts.</p>
      <div style="height:6px"></div><button class="sbtn pri" id="ytest">Run test</button> <button class="sbtn" id="ygate">Preview the gate screen</button></div>
    <div class="box"><b>Backup</b><p class="note">Everything lives in this browser only. Copy a backup now and then, and paste it here to restore.</p>
      <textarea id="yb" placeholder="Paste a backup here to restore"></textarea><div style="height:8px"></div>
      <button class="sbtn pri" id="ycopy">Copy backup</button> <button class="sbtn" id="yrest">Restore</button></div>`);
  $('#ysave').onclick = () => { S.name = $('#yn').value.trim() || 'You'; const g = +$('#yg').value; const f = +$('#yf').value;
    const apply = () => { S.goalMin = g; S.freePassMin = f; save(); render(); };
    closeSheet(); (g > S.goalMin || f > S.freePassMin) ? guarded('your goal or pass length', apply) : apply(); };
  $('#ytest').onclick = () => { location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(PASS_SHORTCUT)}&input=text&text=${encodeURIComponent('test|' + stamp(new Date(Date.now() + 60000)) + '|shortcuts://')}`; };
  $('#ygate').onclick = () => { closeSheet(); showGate('instagram', true); };
  $('#ycopy').onclick = async () => { const t = JSON.stringify(S); try { await navigator.clipboard.writeText(t); toast('Backup copied. Paste it into Notes.'); } catch (e) { $('#yb').value = t; $('#yb').select(); toast('Select all and copy'); } };
  $('#yrest').onclick = () => { try { const d = JSON.parse($('#yb').value); if (!d.schedules) throw 0; guarded('your data', () => { S = Object.assign(fresh(), d); save(); closeSheet(); render(); toast('Restored'); }); } catch (e) { toast("That backup didn't parse"); } };
}

/* ---------- the gate (opened by the iPhone automation) ---------- */
let gateTimer = null;
function showGate(id, preview) {
  id = String(id).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
  if (!id) return;
  if (!S.apps.some(a => a.id === id)) { S.apps.push({id, name: id.charAt(0).toUpperCase() + id.slice(1), scheme: '', color: '#6b7178'}); save(); }
  const a = app(id), g = $('#gate'), now = new Date(), lg = L();
  const by = blockedBy(id, now), it = intentionFor(id, now), used = lg.opens[id] || 0;
  const out = html => { g.innerHTML = `<div class="wrap">${html}</div>`; g.classList.add('show'); };
  const leave = `<button class="btn gray" data-g="home">Back to Unscroll</button><p class="note" style="color:inherit;opacity:.7">Or just swipe up and do something better.</p>`;
  clearInterval(gateTimer);
  if (by) {
    if (!preview) { lg.tries[id] = (lg.tries[id] || 0) + 1; save(); }
    out(`${icon(id)}<h1>${esc(a.name)} is blocked</h1><p><b>${esc(by.name)}</b> is running until ${clock(by.until)}.<br>That's ${hms(by.until - now).slice(0,5).replace(':','h ')}m to go. You've tried ${lg.tries[id] || 0}× today.</p>
      ${leave}<div style="height:10px"></div><button class="btn red" data-g="unlock">Emergency unlock</button>`);
    g.onclick = e => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      if (b.dataset.g === 'home') hideGate();
      if (b.dataset.g === 'unlock') { hideGate(); friction({title: `Unlock ${a.name}?`, intro: `${by.name} is still running.${S.partner.email && S.alerts.unlock ? ` ${S.partner.name || 'Your partner'} will be emailed.` : ''}`, wait: 60, phrase: `I need ${a.name} right now`, confirm: 'Unlock for 5 minutes',
        onDone: reason => { if (preview) return toast('Preview only'); alertPartner('unlock', `${S.name} unlocked ${a.name} during "${by.name}"`, `${S.name} used an emergency unlock on ${a.name} during "${by.name}" at ${clock(new Date())}. Reason: "${reason}"`);
          lg.opens[id] = (lg.opens[id] || 0) + 1; save(); setTimeout(() => grantPass(id, new Date(Date.now() + 5*60000), 5), 900); }}); }
    };
    return;
  }
  if (it) {
    const over = used >= it.opens;
    if (over) {
      out(`${icon(id)}<h1>Out of ${esc(a.name)} opens</h1><p>You set yourself ${it.opens} opens of ${it.mins} min today, and you've used them all.</p>
        ${leave}<div style="height:10px"></div><button class="btn red" data-g="over">Open anyway</button>`);
      g.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; hideGate();
        if (b.dataset.g === 'over') friction({title: `Go over your ${a.name} limit?`, intro: `This will be open ${used + 1} of ${it.opens}.`, wait: 45, phrase: 'I am breaking my intention', confirm: `Open for ${it.mins} min`,
          onDone: reason => { if (preview) return toast('Preview only'); alertPartner('overLimit', `${S.name} went over their ${a.name} limit`, `${S.name} opened ${a.name} ${used + 1} times today (limit ${it.opens}). Reason: "${reason}"`);
            lg.opens[id] = used + 1; save(); setTimeout(() => grantPass(id, new Date(Date.now() + it.mins*60000), it.mins), 900); }}); };
      return;
    }
    let n = 5;
    out(`${icon(id)}<h1>Open ${esc(a.name)}?</h1><p>This is open <b>${used + 1} of ${it.opens}</b> today. You'll get <b>${it.mins} minutes</b>.</p>
      <input id="gwhy" placeholder="What are you opening it for?" maxlength="80">
      <button class="btn acc" id="gok" disabled>Breathe… ${n}</button><div style="height:12px"></div>${leave}`);
    gateTimer = setInterval(() => { n--; const b = $('#gok'); if (!b) return clearInterval(gateTimer); if (n <= 0) { clearInterval(gateTimer); b.disabled = false; b.textContent = `Open for ${it.mins} min`; } else b.textContent = `Breathe… ${n}`; }, 1000);
    g.onclick = e => {
      if (e.target.closest('[data-g="home"]')) { clearInterval(gateTimer); hideGate(); }
      if (e.target.id === 'gok') { if (preview) { hideGate(); return toast('Preview only'); } lg.opens[id] = used + 1; (lg.why ||= []).push({app: id, t: Date.now(), why: $('#gwhy').value.trim()}); save(); hideGate(); grantPass(id, new Date(Date.now() + it.mins*60000), it.mins); }
    };
    return;
  }
  // free time: straight back, pass until the next block or freePassMin
  let until = new Date(+now + S.freePassMin*60000); const nb = nextBlockStart(id, now);
  if (nb && nb < until) until = nb;
  const ml = Math.max(1, Math.round((until - now)/60000));
  if (preview) { out(`${icon(id)}<h1>${esc(a.name)} is free</h1><p>No block or intention right now, so you'd go straight back with a ${ml}-minute pass.</p><button class="btn gray" data-g="home">Close preview</button>`); g.onclick = e => { if (e.target.closest('[data-g]')) hideGate(); }; return; }
  lg.opens[id] = (lg.opens[id] || 0) + 1; save();
  out(`${icon(id)}<h1>Back to ${esc(a.name)}</h1><p>You're free until ${clock(until)}.</p><button class="btn" id="gfree">Continue</button>`);
  $('#gfree').onclick = () => grantPass(id, until, 0);
  setTimeout(() => grantPass(id, until, 0), 400);
}
function hideGate() { clearInterval(gateTimer); $('#gate').classList.remove('show'); render(); }

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-close]') || t.id === 'ov') return closeSheet();
  const tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; history.replaceState(null, '', '#' + tab); render(); scrollTo(0, 0); return; }
  if (t.closest('#sheet') || t.closest('#gate')) {
    const a = t.closest('[data-act]'); if (a && a.dataset.act === 'lists') { closeSheet(); listsSheet(); }
    if (a && a.dataset.act === 'wcode') copyWidgetCode();
    return;
  }
  const al = t.closest('[data-alert]'); if (al) { const k = al.dataset.alert; const flip = () => { S.alerts[k] = !S.alerts[k]; save(); render(); }; S.alerts[k] ? guarded('partner alerts', flip) : flip(); return; }
  const ed = t.closest('[data-edit]'); if (ed) return editSchedule(ed.dataset.edit);
  const id = t.closest('[data-idea]'); if (id) { const s = IDEAS[+id.dataset.idea]; return editSchedule('new', {...s, days: [...s.days], type: 'specific'}); }
  const it = t.closest('[data-int]'); if (it) return intentionSheet(+it.dataset.int);
  const a = t.closest('[data-act]'); if (!a) return;
  ({
    start: () => (manualState() || activeSched()) ? toast('A session is already running') : startSheet(),
    break: takeBreak, endbreak: endBreak, giveup: giveUp, lists: listsSheet, addint: () => intentionSheet(),
    review: () => reviewSheet('yesterday'), logtoday: () => reviewSheet('today'), tip: tipSheet,
    reward: () => { const q = quest(); toast(q.reward ? 'Bonus already claimed today' : `Finish all three quests for +15 XP (${['review','tip','session'].filter(k => q[k]).length}/3)`); },
    partner: partnerSheet, profile: profileSheet, wcode: copyWidgetCode,
    test: () => { sendMail(`Unscroll: ${S.name} added you as their accountability partner`, `Hi${S.partner.name ? ' ' + S.partner.name : ''}! ${S.name} chose you as their accountability partner for screen time. You'll get a short email when they give up a focus session, unlock a blocked app, or go over a daily app limit. If you received an "Activate" email from FormSubmit, please click it so these alerts can reach you.`)
      .then(ok => { if (ok) { S.partner.tested = true; save(); render(); toast('Sent. Ask them to click Activate.'); } else { render(); toast("Couldn't send yet. Check the connection and retry."); } }); },
    flush: () => flush().then(ok => { render(); toast(ok ? 'All sent' : 'Still failing'); }),
  })[a.dataset.act]?.();
});
window.addEventListener('online', () => flush());
document.addEventListener('visibilitychange', () => { if (!document.hidden) { flush(); if ($('#gate').dataset.passed) { delete $('#gate').dataset.passed; hideGate(); } if (!$('#ov').classList.contains('show') && !$('#gate').classList.contains('show')) render(); } });

/* ---------- boot ---------- */
render();
const q = new URLSearchParams(location.search);
if (bootAct && !q.get('gate')) { history.replaceState(null, '', '#home'); bootAct(); }
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (HASH_ACTS[h]) { history.replaceState(null, '', '#' + tab); closeSheet(); HASH_ACTS[h](); } });
if (q.get('gate')) { const gid = q.get('gate'); history.replaceState(null, '', location.pathname + '#home'); tab = 'home'; showGate(gid); }
flush();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
