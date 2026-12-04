// Savings Challenge app (Quality Hunt).
// Everything the buyer enters stays in this browser (localStorage). Nothing is ever sent to a server:
// no account, no login, no money, no bank details. Reminders go into the phone's own calendar;
// backups are Excel files made on the phone itself.
'use strict';

const KEY = 'qh-savings-v1';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (v) => '$' + (Math.round(v * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// ---------- artwork from the website ----------
const CAT = `<svg class="catbox" id="catbox" viewBox="0 0 240 240" fill="none" aria-hidden="true">
  <path d="M196 196C226 194 232 156 210 146" stroke-width="8" stroke-linecap="round" stroke="#1B2A28"/>
  <g id="cat" style="transform-box:fill-box;transform-origin:50% 100%">
    <path d="M58 134C58 104 64 86 72 74L68 38L98 60C112.667 56 127.333 56 142 60L172 38L168 74C176 86 182 104 182 134H58Z" fill="#1B2A28"/>
    <path d="M74 52L76 68L88 60L74 52Z" fill="#B4553A"/><path d="M166 52L164 68L152 60L166 52Z" fill="#B4553A"/>
    <circle cx="96" cy="102" r="11" fill="white" stroke-width="4" stroke="#E2A93B"/><circle cx="96" cy="102" r="5" fill="#1B2A28"/>
    <circle cx="146" cy="102" r="6" fill="#F0CF7A"/>
    <path d="M96 115C98 124 104 128 108 132" stroke-width="2" stroke-linecap="round" stroke="#E2A93B"/>
    <path id="spark" style="opacity:0" d="M84 82L87.5 92L98 95.5L87.5 99L84 109L80.5 99L70 95.5L80.5 92Z" fill="white"/>
  </g>
  <rect x="40" y="130" width="160" height="90" rx="8" fill="#B4553A"/>
  <rect x="40" y="156" width="160" height="12" fill="#E2A93B"/>
  <path d="M120 172L131 184L120 196L109 184L120 172Z" fill="#F0CF7A"/>
</svg>`;
const LOGO = `<svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M7.73 17.87C7.73 13.87 8.53 11.47 9.6 9.87L9.07 5.07L13.07 8C15.02 7.47 16.98 7.47 18.93 8L22.93 5.07L22.4 9.87C23.47 11.47 24.27 13.87 24.27 17.87H7.73Z" fill="#1B2A28"/><circle cx="12.8" cy="13.6" r="2.07" fill="white" stroke-width=".67" stroke="#E2A93B"/><circle cx="12.8" cy="13.6" r=".93" fill="#1B2A28"/><circle cx="19.47" cy="13.6" r="1.2" fill="#F0CF7A"/><rect x="5.33" y="17.33" width="21.33" height="12" rx="1.07" fill="#B4553A"/></svg>`;
const MAG_BODY = `<path d="M46 92L0 122L8 132L56 106L46 92Z" fill="#1B2A28"/><path d="M40 92C60 52 120 46 150 70C170 86 168 112 150 120C120 132 70 130 40 92Z" fill="#1B2A28"/><path d="M84 104C104 94 132 98 148 110C128 124 100 122 84 104Z" fill="white"/><circle cx="152" cy="68" r="22" fill="#1B2A28"/><path d="M170 62L196 70L170 78V62Z" fill="#E2A93B"/><circle cx="155" cy="63" r="5" fill="white"/><circle cx="155.5" cy="63.5" r="2.5" fill="#1B2A28"/><path d="M100 124L98 146" stroke-width="3" stroke-linecap="round" stroke="#E2A93B"/><path d="M118 124L120 146" stroke-width="3" stroke-linecap="round" stroke="#E2A93B"/>`;
const WING_UP = `<path d="M82 90C76 54 104 22 138 14C142 48 126 80 106 96L82 90Z" fill="#1B2A28"/><path d="M96 74C100 54 114 40 128 34C126 52 116 68 104 78L96 74Z" fill="white"/>`;
const WING_DN = `<path d="M76 88C96 66 132 68 142 90C122 112 92 110 76 88Z" fill="#1B2A28"/><path d="M92 90C104 80 122 80 130 90C118 100 102 100 92 90Z" fill="white"/>`;
const ULINE = `<svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true"><path d="M3 8C60 2 120 2 160 6C200 10 250 9 297 4" stroke="#E2A93B" stroke-width="5" stroke-linecap="round" fill="none"/></svg>`;
const CHECK = (c = '#F0CF7A') => `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5L10 17.5L19 7" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ICON = {
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  rev: '<path d="M4 9h13l-3-3M20 15H7l3 3"/>',
  env: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6.5L20.5 7"/>',
  sprout: '<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-3.5 2.5-5.5 7-5.5 0 3.5-2.5 5.5-7 5.5z"/>',
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M14 16.5l2 2 3.5-4"/>',
  stamp: '<circle cx="12" cy="9" r="5"/><path d="M9 13.5L7.5 21l4.5-2.5 4.5 2.5-1.5-7.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  down: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
};
const svg = (d, cls = 'ic') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const villager = (id) => `<img class="px" src="${villagerPic(id)}" alt="${esc(CH[id].name)}">`;
const talk = (id, text) => `<div class="talk">${villager(id)}<div class="bubble"><small>${esc(CH[id].name)} · ${esc(CH[id].role.split('·')[0].trim())}</small>${text}</div></div>`;
const btn = (act, cls, label, arg) => `<button class="btn ${cls}" data-act="${act}"${arg !== undefined ? ` data-arg="${esc(arg)}"` : ''}>${label}</button>`;

// ---------- the four challenges ----------
const MICRO = [...Array(12).fill(1), ...Array(9).fill(2), ...Array(4).fill(5), ...Array(5).fill(10)]; // $100
const CHAL = {
  w52: { name: '52-Week Challenge', icon: 'cal', color: 'c-euc', blurb: '$1 in week 1, up to $52 in week 52.', tag: 'Most popular', unit: 'Week', base: 1378, goals: [1378, 2756, 5000],
         amounts: () => Array.from({ length: 52 }, (_, i) => i + 1), cols: 6 },
  rev: { name: 'Reverse 52-Week', icon: 'rev', color: 'c-brick', blurb: 'Start big in January. Coast through December.', unit: 'Week', base: 1378, goals: [1378, 2756, 5000],
         amounts: () => Array.from({ length: 52 }, (_, i) => 52 - i), cols: 6 },
  env: { name: '100 Envelope Challenge', icon: 'env', color: 'c-mus', blurb: 'Pick any envelope. Save what it says.', unit: 'Envelope', base: 5050, goals: [5050, 2525, 1275], goalNames: { 2525: 'half amounts', 1275: '50 envelopes' }, any: true,
         amounts: (g) => Array.from({ length: g === 1275 ? 50 : 100 }, (_, i) => i + 1), cols: 10, fixed: true },
  micro: { name: 'Micro-Challenges', icon: 'sprout', color: 'c-wall', blurb: 'Tiny $1 to $10 steps for a tight budget.', tag: 'Tight budget', unit: 'Step', base: 100, goals: [100, 200, 500], any: true,
         amounts: () => MICRO.slice(), cols: 6 },
};
function planFor(ch, goal) {
  const c = CHAL[ch], raw = c.amounts(goal);
  if (c.fixed) return goal === 2525 ? raw.map((v) => v / 2) : raw;
  const k = goal / c.base;
  return raw.map((v) => Math.round(v * k * 100) / 100);
}

// ---------- the 4-tap quiz: suggests one challenge (the buyer can still pick any) ----------
const QUIZ = [
  { q: 'How much can you put aside in a normal week?', a: [['A few dollars ($1 to $5)', 'tiny'], ['$5 to $20', 'small'], ['$20 to $50', 'mid'], ['More than $50', 'big']] },
  { q: 'How does your money come in?', a: [['Same pay, every week or two', 'steady'], ['It changes (tips, gigs, side jobs)', 'irregular'], ['Money is very tight right now', 'tight']] },
  { q: 'When is saving easier for you?', a: [['Early in the year', 'early'], ['Later in the year', 'late'], ['About the same all year', 'same']] },
  { q: 'What keeps you going?', a: [['A clear routine', 'routine'], ['A little surprise and fun', 'fun'], ['Quick, small wins', 'wins']] },
];
// Suggests a challenge whose average deposit fits the weekly amount the buyer said they can save.
function matchFor(ans) {
  const [b, inc, when, mot] = ans, reasons = [];
  let ch, g;
  if (b === 'tiny' || b === 'small' || inc === 'tight') {
    ch = 'micro';
    g = b === 'tiny' ? 100 : b === 'small' && inc === 'tight' ? 200 : 500; // averages: $3, $7, $17 per step
    reasons.push(b === 'tiny' || inc === 'tight' ? 'Every step is small, so it fits even a tight week.' : 'Steps from $5 to $50 fit what you said you can save.',
      mot === 'fun' ? 'Pick any step you like, in any order. It feels like a game.' : mot === 'wins' ? 'Lots of small steps means a win almost every time.' : 'Do the steps in any order, whenever you have a little extra.');
  } else if (inc === 'irregular' || mot === 'fun') {
    ch = 'env'; g = b === 'big' ? 5050 : 2525;
    reasons.push(inc === 'irregular' ? 'Pick a small envelope on slow weeks and a big one on good weeks.' : 'Every envelope is a little surprise, so saving feels like a game.', 'No fixed order: you choose what fits each time.');
  } else if (when === 'early') {
    ch = 'rev'; g = b === 'big' ? 2756 : 1378;
    reasons.push('Your biggest deposits come first, while saving feels easier.', 'The amounts get smaller toward December, when costs go up.');
  } else {
    ch = 'w52'; g = b === 'big' ? 2756 : 1378;
    reasons.push('It starts small and grows slowly, so it never feels like a shock.', mot === 'wins' ? 'You tick a box every single week: 52 small wins.' : 'Same day every week: a simple routine that sticks.');
  }
  const p = planFor(ch, g);
  reasons.push(`Suggested goal: ${money(g)}, about ${money(Math.round(g / p.length))} per deposit on average.`);
  return { ch, g, reasons };
}

// ---------- saved state (only in this browser) ----------
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TIMES = [['8 AM', 8], ['12 PM', 12], ['6 PM', 18], ['8 PM', 20]];
const fresh = () => ({ v: 1, step: 'welcome', qi: 0, quiz: [], match: null, matchGoal: null, ch: null, goals: {}, done: {}, pick: {}, day: 4, hour: 18, sinceBackup: 0, hideInstall: false });

// Anything read from storage or from a backup file is checked before use, so a broken or
// tampered file can never put strange values in the app.
function clean(raw) {
  const s = fresh();
  if (!raw || typeof raw !== 'object') return s;
  if (['welcome', 'quiz', 'match', 'pick', 'goal', 'remind', 'main'].includes(raw.step)) s.step = raw.step;
  if (Array.isArray(raw.quiz)) s.quiz = raw.quiz.slice(0, QUIZ.length).filter((a, i) => QUIZ[i].a.some((o) => o[1] === a));
  s.qi = Math.min(s.quiz.length, QUIZ.length - 1);
  if (CHAL[raw.match]) { s.match = raw.match; if (CHAL[raw.match].goals.includes(raw.matchGoal)) s.matchGoal = raw.matchGoal; }
  if (s.step === 'match' && !s.match) s.step = 'welcome';
  if (CHAL[raw.ch]) s.ch = raw.ch;
  if (Number.isInteger(raw.day) && raw.day >= 0 && raw.day <= 7) s.day = raw.day;
  if (TIMES.some((t) => t[1] === raw.hour)) s.hour = raw.hour;
  if (Number.isInteger(raw.sinceBackup) && raw.sinceBackup >= 0) s.sinceBackup = Math.min(raw.sinceBackup, 999);
  s.hideInstall = raw.hideInstall === true;
  for (const ch of Object.keys(CHAL)) {
    const g = raw.goals && raw.goals[ch];
    if (CHAL[ch].goals.includes(g)) s.goals[ch] = g;
    const goal = s.goals[ch] || CHAL[ch].goals[0], n = planFor(ch, goal).length;
    const d = raw.done && raw.done[ch];
    if (Array.isArray(d)) s.done[ch] = [...new Set(d.filter((i) => Number.isInteger(i) && i >= 0 && i < n))];
    const p = raw.pick && raw.pick[ch];
    if (Number.isInteger(p) && p >= 0 && p < n) s.pick[ch] = p;
  }
  if (['goal', 'remind', 'main'].includes(s.step) && !s.ch) s.step = 'welcome';
  return s;
}
let S;
try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save on this phone. Is private browsing on?'); } };
let tab = 'home';
const goal = () => S.goals[S.ch] || CHAL[S.ch].goals[0];
const done = () => (S.done[S.ch] = S.done[S.ch] || []);
const every = () => S.day === 7 ? 'every day' : 'every ' + DAYS[S.day];
const timeName = () => TIMES.find((t) => t[1] === S.hour)[0];

function stats() {
  const p = planFor(S.ch, goal()), d = new Set(done());
  const saved = p.reduce((a, v, i) => a + (d.has(i) ? v : 0), 0), total = p.reduce((a, v) => a + v, 0);
  return { p, done: d, saved, total, next: p.findIndex((_, i) => !d.has(i)), pct: total ? saved / total : 0 };
}
// for any-order challenges (envelopes, micro): today's suggestion, drawn at random
function suggestion(s) {
  if (!CHAL[S.ch].any) return s.next;
  let i = S.pick[S.ch];
  if (i === undefined || s.done.has(i)) {
    const open = s.p.map((_, k) => k).filter((k) => !s.done.has(k));
    i = open.length ? open[Math.floor(Math.random() * open.length)] : -1;
    if (i >= 0) { S.pick[S.ch] = i; save(); }
  }
  return i;
}

// ---------- screens ----------
function render() {
  $('#app').innerHTML = S.step === 'welcome' ? welcomeScreen() : S.step === 'quiz' ? quizScreen() : S.step === 'match' ? matchScreen() : S.step === 'pick' ? pickScreen() : S.step === 'goal' ? goalScreen() : S.step === 'remind' ? remindScreen() : mainScreen();
}
const dots = (n, of = 3) => `<div class="dots">${Array.from({ length: of }, (_, k) => k + 1).map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;

function welcomeScreen() {
  return `<main class="screen">
    <div class="welcome-cat">${CAT}</div>
    <h2>Let's find your <span class="uline">savings challenge.${ULINE}</span></h2>
    ${talk('mayor', 'Answer 4 quick taps and we\'ll suggest the one that fits your life. No typing.')}
    ${btn('quizStart', 'b-mus', 'Help me choose')}
    <button class="back" data-act="step" data-arg="pick">I already know which one I want</button>
    <button class="back" data-act="restore">I have a backup file to restore</button>
  </main>`;
}
function quizScreen() {
  const i = Math.min(S.qi, QUIZ.length - 1), Q = QUIZ[i];
  return `<main class="screen">
    ${dots(i + 1, QUIZ.length)}
    <span class="eyebrow">Question ${i + 1} of ${QUIZ.length}</span>
    <h2>${Q.q}</h2>
    <p class="lead">Tap the one closest to you.</p>
    ${Q.a.map(([label, v]) => `<button class="opt ${S.quiz[i] === v ? 'sel' : ''}" data-act="answer" data-arg="${v}"><span>${label}</span><b>→</b></button>`).join('')}
    <button class="back" data-act="quizBack">Back</button>
  </main>`;
}
function matchScreen() {
  const m = matchFor(S.quiz), c = CHAL[m.ch];
  return `<main class="screen">
    ${dots(4, 4)}
    <span class="eyebrow">Your match</span>
    <h2>We think you'll love the <span class="uline">${c.name}.${ULINE}</span></h2>
    <div class="card ${c.color}" style="margin-top:14px">${svg(ICON[c.icon])}<h3>${c.name}</h3><p>${c.blurb}</p></div>
    <ul class="reasons">${m.reasons.map((r) => `<li>${CHECK('#2F6B62')}<span>${r}</span></li>`).join('')}</ul>
    ${btn('takeMatch', 'b-mus', 'Start this one')}
    <button class="back" data-act="step" data-arg="pick">See all 4 challenges instead</button>
    <button class="back" data-act="quizStart">Take the quiz again</button>
  </main>`;
}
function pickScreen() {
  const started = Object.keys(CHAL).filter((k) => (S.done[k] || []).length);
  return `<main class="screen">
    ${dots(1)}
    <h2>Pick your <span class="uline">challenge.${ULINE}</span></h2>
    ${talk('mayor', started.length ? 'Welcome back! Your ticks are kept for every challenge, so you can switch freely.' : 'Welcome! Pick one. You can switch any time.')}
    ${Object.entries(CHAL).map(([id, c]) => {
      const n = (S.done[id] || []).length;
      return `<button class="card ${c.color}" data-act="choose" data-arg="${id}">
        ${n ? `<span class="tag">${n} checked</span>` : S.quiz.length === QUIZ.length && matchFor(S.quiz).ch === id ? `<span class="tag">Your match</span>` : c.tag ? `<span class="tag">${c.tag}</span>` : ''}${svg(ICON[c.icon])}
        <h3>${c.name}</h3><p>${c.blurb}</p><span class="go">${n ? 'Continue →' : 'Start this one →'}</span>
      </button>`;
    }).join('')}
    ${S.ch ? `<button class="back" data-act="step" data-arg="main">Back to my challenge</button>` : `<button class="back" data-act="step" data-arg="welcome">Back</button>`}
    <button class="back" data-act="quizStart">Not sure? Answer 4 quick taps</button>
  </main>`;
}
function goalScreen() {
  const c = CHAL[S.ch], g = goal(), p = planFor(S.ch, g);
  return `<main class="screen">
    ${dots(2)}
    <span class="eyebrow">${c.name}</span>
    <h2>How much do you want to <span class="uline">save?${ULINE}</span></h2>
    <p class="lead">The classic goal is already picked. Tap another if you like.</p>
    <div class="chips">${c.goals.map((x) => `<button class="chip ${g === x ? 'sel' : ''}" data-act="goal" data-arg="${x}">${money(x)}${c.goalNames && c.goalNames[x] ? ` · ${c.goalNames[x]}` : ''}</button>`).join('')}</div>
    ${talk('bram', `That's ${p.length} small deposits, from ${money(Math.min(...p))} to ${money(Math.max(...p))}. I'll count every one.`)}
    ${btn('step', 'b-euc', 'Next →', 'remind')}
    <button class="back" data-act="step" data-arg="${S.quiz.length === QUIZ.length && matchFor(S.quiz).ch === S.ch ? 'match' : 'pick'}">Back</button>
  </main>`;
}
function remindScreen() {
  return `<main class="screen">
    ${dots(3)}
    <span class="eyebrow">${CHAL[S.ch].name}</span>
    <h2>When is your <span class="uline">payday?${ULINE}</span></h2>
    ${talk('otis', 'Tell me the day and I\'ll knock on your phone to remind you.')}
    <div class="label">Day</div>
    <div class="chips">${DAYS.map((d, i) => `<button class="chip ${S.day === i ? 'sel' : ''}" data-act="day" data-arg="${i}">${d.slice(0, 3)}</button>`).join('')}<button class="chip ${S.day === 7 ? 'sel' : ''}" data-act="day" data-arg="7">Every day</button></div>
    <div class="label">Time</div>
    <div class="chips">${TIMES.map(([t, h]) => `<button class="chip ${S.hour === h ? 'sel' : ''}" data-act="hour" data-arg="${h}">${t}</button>`).join('')}</div>
    ${btn('start', 'b-mus', 'Start my challenge')}
    <button class="back" data-act="step" data-arg="goal">Back</button>
  </main>`;
}

function mainScreen() {
  const body = tab === 'home' ? homeTab() : tab === 'board' ? boardTab() : tab === 'stamps' ? stampsTab() : settingsTab();
  const T = [['home', 'home', 'Home'], ['board', 'grid', 'Board'], ['stamps', 'stamp', 'Stamps'], ['settings', 'gear', 'Settings']];
  return `<header class="bar">${LOGO}<b>Quality Hunt</b><span class="pill-sm">✓ ${CHAL[S.ch].name}</span></header>
    <main class="screen">${body}</main>
    <nav class="tabs">${T.map(([id, i, l]) => `<button class="${tab === id ? 'on' : ''}" data-act="tab" data-arg="${id}" ${tab === id ? 'aria-current="page"' : ''}>${svg(ICON[i], '')}${l}</button>`).join('')}</nav>`;
}
function bramSays(s) {
  if (s.pct >= 1) return 'Every box is checked. I counted twice. Well done!';
  if (S.sinceBackup >= 8) return `${money(s.saved)} counted. Tip: save a backup in Settings, in case you change phones.`;
  if (s.pct >= .5) return `Over halfway. ${money(s.total - s.saved)} to go. Keep it steady.`;
  if (s.done.size >= 1) return `${money(s.saved)} counted so far. Small and steady wins this one.`;
  return 'Your first deposit is the hardest. After that, it\'s a habit.';
}
function homeTab() {
  const s = stats(), c = CHAL[S.ch], i = suggestion(s);
  const head = i < 0
    ? `<span class="eyebrow">All done</span><div class="amt small">You did it.</div>`
    : `<span class="eyebrow">${c.any ? `Today's ${c.unit.toLowerCase()}` : `${c.unit} ${i + 1} of ${s.p.length}`}</span><div class="amt"><span class="uline">${money(s.p[i])}${ULINE}</span></div>${c.any ? `<button class="draw" data-act="draw">Pick a different one</button>` : ''}`;
  const install = !standalone && !S.hideInstall ? `<div class="note">${svg(ICON.phone)}<div><b>Put this app on your phone</b>One tap away, like any other app. <button class="draw" data-act="install">Show me how</button></div><button class="x" data-act="hideInstall" aria-label="Hide">×</button></div>` : '';
  return `<div class="hero" id="hero">
      <div class="row1"><div>${head}</div>${CAT}</div>
      <div class="meter" role="progressbar" aria-valuenow="${Math.round(s.pct * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${(s.pct * 100).toFixed(1)}%"></i></div>
      <div class="meta"><span><b>${money(s.saved)}</b> saved</span><span>${Math.round(s.pct * 100)}% of ${money(s.total)}</span></div>
    </div>
    <div style="margin-top:14px">${talk('bram', bramSays(s))}</div>
    ${i < 0 ? btn('tab', 'b-mus', 'See my stamps', 'stamps') : btn('tick', 'b-mus', `I saved ${money(s.p[i])}`, i)}
    ${btn('remind', 'b-line', `${svg(ICON.bell, '')}Remind me ${every()}`)}
    ${install}`;
}
function boardTab() {
  const s = stats(), c = CHAL[S.ch];
  return `<span class="eyebrow">${s.done.size} of ${s.p.length} checked</span>
    <h2>Good things come in <span class="uline">checked boxes.${ULINE}</span></h2>
    <p class="lead">Saved one? Tap its box. Tap again to undo.</p>
    <div class="grid ${c.cols === 10 ? 'g10' : ''}">${s.p.map((v, i) => `<button class="box ${s.done.has(i) ? 'done' : ''} ${i === s.next && !c.any ? 'next' : ''}" data-act="box" data-arg="${i}" aria-label="${c.unit} ${i + 1}: ${money(v)}${s.done.has(i) ? ', saved' : ''}">${s.done.has(i) ? CHECK() : `<span>${c.cols === 10 ? '' : `<small>${c.unit === 'Week' ? 'Wk ' + (i + 1) : '#' + (i + 1)}</small>`}${money(v)}</span>`}</button>`).join('')}</div>`;
}
function stampList() {
  const t = stats().total;
  return [['fern', 'First sprout', 'Make your first deposit', (s) => s.done.size >= 1],
    ['sunny', 'Five in a row', 'Make 5 deposits', (s) => s.done.size >= 5],
    ['maple', money(Math.round(t * .1)) + ' saved', 'Reach 10% of your goal', (s) => s.pct >= .1],
    ['pip', 'Quarter way', 'Reach 25%', (s) => s.pct >= .25],
    ['hazel', 'Halfway checked', 'Reach 50%', (s) => s.pct >= .5],
    ['mayor', 'Mayor\'s stamp', 'Finish the challenge', (s) => s.pct >= 1]];
}
function stampsTab() {
  const s = stats(), b = stampList(), got = b.filter((x) => x[3](s)).length;
  return `<span class="eyebrow">${got} of ${b.length} collected</span>
    <h2>Stamps from the <span class="uline">village.${ULINE}</span></h2>
    <p class="lead">Each villager gives you a stamp when you reach their step.</p>
    <div class="badges">${b.map(([id, n, d, ok]) => `<div class="badge ${ok(s) ? 'got' : ''}">${ok(s) ? `<span class="stamp">${CHECK('#1B2A28')}</span>` : ''}${villager(id)}<b>${n}</b><span>${ok(s) ? `From ${CH[id].name}` : d}</span></div>`).join('')}</div>`;
}
function settingsTab() {
  const c = CHAL[S.ch];
  return `<h2>Settings</h2><p class="lead">Tap a row to change it.</p>
    <div class="group">My challenge</div>
    <button class="row" data-act="step" data-arg="pick"><b>Challenge</b><span>${c.name} ›</span></button>
    <button class="row" data-act="step" data-arg="goal"><b>Goal</b><span>${money(goal())} ›</span></button>
    <div class="group">Reminders</div>
    <button class="row" data-act="step" data-arg="remind"><b>Reminder day</b><span>${S.day === 7 ? 'Every day' : DAYS[S.day].slice(0, 3)}, ${timeName()} ›</span></button>
    <button class="row" data-act="remind"><b>Add reminder to my calendar</b><span>›</span></button>
    <button class="row" data-act="stopHelp"><b>Stop my reminders</b><span>›</span></button>
    <div class="group">Backup</div>
    <button class="row" data-act="export"><b>Download my progress (Excel)</b><span>›</span></button>
    <button class="row" data-act="restore"><b>Restore from my backup file</b><span>›</span></button>
    ${standalone ? '' : `<button class="row" data-act="install"><b>Put this app on my phone</b><span>›</span></button>`}
    <div style="margin:18px 0 6px">${talk('sage', 'Your ticks stay on this phone. No account, no password, no bank details. Nothing is sent to our website.')}</div>
    <button class="row warn" data-act="reset"><b>Start this challenge again</b><span>↺</span></button>
    <p class="foot">Savings Challenge by Quality Hunt<br>This app tracks what you save. It never holds or moves money.</p>`;
}

// ---------- actions (every button has data-act) ----------
const ACT = {
  quizStart() { S.qi = 0; S.quiz = []; S.step = 'quiz'; save(); render(); },
  answer(v) {
    S.quiz[S.qi] = v; S.quiz.length = S.qi + 1;
    if (S.qi < QUIZ.length - 1) S.qi++; else { const m = matchFor(S.quiz); S.match = m.ch; S.matchGoal = m.g; S.step = 'match'; }
    save(); render();
  },
  quizBack() { if (S.qi > 0) { S.qi--; render(); } else { S.step = S.ch ? 'pick' : 'welcome'; save(); render(); } },
  takeMatch() {
    const m = matchFor(S.quiz); S.ch = m.ch;
    if (!(S.done[m.ch] || []).length) S.goals[m.ch] = m.g;
    S.step = (S.done[m.ch] || []).length ? 'main' : 'goal'; tab = 'home'; save(); render();
  },
  choose(id) { S.ch = id; S.step = S.done[id] && S.done[id].length ? 'main' : 'goal'; tab = 'home'; save(); render(); },
  goal(g) { S.goals[S.ch] = Number(g); save(); render(); },
  step(st) { S.step = st; save(); render(); },
  day(d) { S.day = Number(d); save(); render(); },
  hour(h) { S.hour = Number(h); save(); render(); },
  start() { S.step = 'main'; tab = 'home'; save(); render(); setTimeout(() => openRemind(true), 500); },
  tab(t) { tab = t; render(); $('.screen').scrollTop = 0; },
  tick(i) { tick(Number(i), false); },
  box(i) { tick(Number(i), true); },
  draw() {
    const s = stats(), before = suggestion(s);
    if (s.p.length - s.done.size > 1) { do { delete S.pick[S.ch]; } while (suggestion(s) === before); }
    save(); render();
  },
  remind() { openRemind(false); },
  ics() { icsDownload(); closeSheet(); toast(isIOS ? 'Now tap Add to Calendar' : 'Open the file to add it to your calendar'); },
  google() { window.open(googleLink(), '_blank', 'noopener'); closeSheet(); },
  stopHelp() { openStopHelp(); },
  export() { exportExcel(); },
  restore() { $('#restore-file').click(); },
  install() { openInstall(); },
  installNow() { if (deferredInstall) { deferredInstall.prompt(); deferredInstall = null; closeSheet(); } },
  hideInstall() { S.hideInstall = true; save(); render(); },
  reset() { openConfirm('Start this challenge again?', 'All the checked boxes for this challenge will be cleared. Your other challenges stay as they are.', 'Yes, clear it', 'doReset'); },
  doReset() { S.done[S.ch] = []; delete S.pick[S.ch]; save(); closeSheet(); tab = 'home'; render(); toast('Fresh start. You\'ve got this.'); },
  doRestore() { if (pendingRestore) { S = pendingRestore; pendingRestore = null; S.sinceBackup = 0; save(); closeSheet(); tab = 'home'; render(); toast('Welcome back! Your progress is restored.'); } },
  close() { closeSheet(); },
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && ACT[el.dataset.act]) { e.preventDefault(); ACT[el.dataset.act](el.dataset.arg); return; }
  if (e.target.classList.contains('sheet')) closeSheet();
});

function tick(i, fromBoard) {
  const s = stats(), was = s.done.has(i), before = stampList().filter((x) => x[3](s)).length;
  S.done[S.ch] = was ? done().filter((x) => x !== i) : [...done(), i];
  if (!was) S.sinceBackup++;
  save();
  if (!was && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (was) { render(); return; }
  const after = stampList().filter((x) => x[3](stats())).length;
  const msg = after > before ? 'New stamp from the village!' : null;
  if (fromBoard || reduceMotion || !$('#catbox')) { render(); toast(msg || `${money(s.p[i])} checked off. Nice.`); return; }
  magpieDrop(() => { render(); if (msg) setTimeout(() => toast(msg), 200); });
}

// the magpie flies in with a coin and drops it in the cat's box
function magpieDrop(doneFn) {
  const app = $('#app'), box = $('#catbox'), ar = app.getBoundingClientRect(), br = box.getBoundingClientRect();
  const tx = br.left - ar.left + br.width * .5, ty = br.top - ar.top + br.height * .2;
  const bird = document.createElement('div'); bird.className = 'fly';
  bird.innerHTML = `<svg width="92" height="74" viewBox="0 0 200 160" fill="none">${MAG_BODY}<g class="wu">${WING_UP}</g><g class="wd" style="display:none">${WING_DN}</g><g class="coin"><circle cx="186" cy="84" r="13" fill="#E2A93B"/><circle cx="186" cy="84" r="7" fill="#F0CF7A"/></g></svg>`;
  app.appendChild(bird);
  let up = true;
  const flap = setInterval(() => { up = !up; bird.querySelector('.wu').style.display = up ? '' : 'none'; bird.querySelector('.wd').style.display = up ? 'none' : ''; }, 110);
  const sx = -110, sy = ty - 170, px = tx - 84, py = ty - 96;
  bird.animate([{ transform: `translate(${sx}px,${sy}px) rotate(8deg)` }, { transform: `translate(${(sx + px) / 2}px,${py - 50}px) rotate(-4deg)` }, { transform: `translate(${px}px,${py}px)` }], { duration: 750, easing: 'ease-out', fill: 'forwards' })
    .finished.then(() => {
      bird.querySelector('.coin').remove();
      const coin = document.createElement('div'); coin.className = 'fly';
      coin.innerHTML = '<svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="13" fill="#E2A93B"/><circle cx="13" cy="13" r="7" fill="#F0CF7A"/></svg>';
      app.appendChild(coin);
      coin.animate([{ transform: `translate(${px + 72}px,${py + 22}px)` }, { transform: `translate(${tx - 13}px,${ty + 30}px)`, opacity: 1 }, { transform: `translate(${tx - 13}px,${ty + 44}px)`, opacity: 0 }], { duration: 480, easing: 'ease-in', fill: 'forwards' })
        .finished.then(() => {
          coin.remove();
          box.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.08,.9)' }, { transform: 'scale(.96,1.06)' }, { transform: 'scale(1,1)' }], { duration: 380, easing: 'ease-out' });
          $('#cat').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out' });
          $('#spark').animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 600 });
          toast('Checked! The cat is keeping it safe.');
          setTimeout(doneFn, 650);
        });
      bird.animate([{ transform: `translate(${px}px,${py}px)` }, { transform: `translate(${ar.width + 40}px,${py - 160}px) rotate(-10deg)` }], { duration: 700, delay: 120, easing: 'ease-in', fill: 'forwards' })
        .finished.then(() => { clearInterval(flap); bird.remove(); });
    });
}

// ---------- sheets and toasts ----------
function openSheet(html) {
  closeSheet();
  const el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div>${html}</div>`;
  $('#app').appendChild(el);
  const first = el.querySelector('button'); if (first) first.focus({ preventScroll: true });
}
function closeSheet() { document.querySelectorAll('.sheet').forEach((s) => s.remove()); }
function toast(t) {
  document.querySelectorAll('.toast').forEach((x) => x.remove());
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t;
  $('#app').appendChild(el); setTimeout(() => el.remove(), 2400);
}
function openConfirm(title, text, yes, act) {
  openSheet(`<h2>${title}</h2><p class="lead">${text}</p>${btn(act, 'b-mus', yes)}${btn('close', 'b-line', 'Cancel')}`);
}

// ---------- phone reminders: the phone's own calendar, nothing stored on a server ----------
function nextStart() {
  const d = new Date(), want = (S.day + 1) % 7; // JS: 0 = Sunday; S.day 7 = every day
  if (S.day !== 7) d.setDate(d.getDate() + ((want - d.getDay() + 7) % 7));
  d.setHours(S.hour, 0, 0, 0);
  if (d < new Date()) d.setDate(d.getDate() + (S.day === 7 ? 1 : 7));
  return d;
}
const stampTime = (d) => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
const left = () => { const s = stats(); return Math.max(1, s.p.length - s.done.size); };
const rrule = () => 'RRULE:FREQ=' + (S.day === 7 ? 'DAILY' : 'WEEKLY') + ';COUNT=' + left();
const R_TITLE = 'Savings challenge: save today';
const R_NOTE = 'Open your Quality Hunt Savings app and tap "I saved it".\n\nTo stop these reminders: tap this event, tap Delete, then choose "Delete All Future Events" (iPhone) or "This and following events" (Android).';
function googleLink() {
  const a = nextStart(), b = new Date(a.getTime() + 15 * 60000);
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(R_TITLE) + '&details=' + encodeURIComponent(R_NOTE) +
    '&dates=' + stampTime(a) + '/' + stampTime(b) + '&recur=' + encodeURIComponent(rrule());
}
const icsText = (t) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
function icsDownload() {
  const a = nextStart(), b = new Date(a.getTime() + 15 * 60000);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Quality Hunt//Savings Challenge//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    'UID:' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@savings.qualityhunt', 'DTSTAMP:' + stampTime(new Date()),
    'DTSTART:' + stampTime(a), 'DTEND:' + stampTime(b), rrule(),
    'SUMMARY:' + icsText(R_TITLE), 'DESCRIPTION:' + icsText(R_NOTE),
    'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(R_TITLE), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  saveFile(new Blob([ics], { type: 'text/calendar' }), 'savings-reminder.ics', false);
}
function openRemind(first) {
  openSheet(`<span class="eyebrow">${first ? 'One last tap' : 'Reminders'}</span>
    <h2>Get a nudge ${every()}.</h2>
    ${talk('otis', `I'll knock ${every()} at ${timeName()}, ${left()} times, then stop by myself. Which phone do you have?`)}
    ${btn('ics', 'b-euc', 'iPhone · Apple Calendar')}
    ${btn('google', 'b-line', 'Android · Google Calendar')}
    <p class="lead" style="font-size:14px;margin:14px 0 0">Your phone asks you once: tap <span class="key">Add</span> on iPhone or <span class="key">Save</span> on Android. That's it.</p>
    <button class="back" data-act="close">${first ? 'Skip for now' : 'Not now'}</button>`);
}
function openStopHelp() {
  openSheet(`<span class="eyebrow">Reminders</span>
    <h2>Stop my reminders</h2>
    ${talk('otis', `They stop by themselves when your challenge ends. To stop them sooner, delete them in your calendar. I can't do it for you; only you can change your calendar.`)}
    <div class="steps-title">${svg(ICON.phone, '')} iPhone</div>
    <ol class="steps"><li>Open the <b>Calendar</b> app.</li><li>Tap any <b>"Savings challenge"</b> reminder.</li><li>Tap <span class="key">Delete Event</span> at the bottom.</li><li>Choose <span class="key">Delete All Future Events</span>.</li></ol>
    <div class="steps-title">${svg(ICON.phone, '')} Android (Google Calendar)</div>
    <ol class="steps"><li>Open <b>Google Calendar</b>.</li><li>Tap any <b>"Savings challenge"</b> reminder.</li><li>Tap <span class="key">⋮</span> then <span class="key">Delete</span>.</li><li>Choose <span class="key">This and following events</span>.</li></ol>
    <p class="lead" style="font-size:14px">Changed your payday? Delete the old reminder, then add a new one from Settings.</p>
    ${btn('close', 'b-euc', 'Got it')}`);
}

// ---------- put the app on the phone (Home Screen) ----------
let deferredInstall = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
function openInstall() {
  const iphone = `<div class="steps-title">${svg(ICON.phone, '')} iPhone (Safari)</div>
    <ol class="steps"><li>Tap the <span class="key">Share</span> button (the square with an arrow).</li><li>Scroll down and tap <span class="key">Add to Home Screen</span>.</li><li>Tap <span class="key">Add</span>. The cat icon appears on your phone.</li></ol>`;
  const android = `<div class="steps-title">${svg(ICON.phone, '')} Android (Chrome)</div>
    <ol class="steps"><li>Tap the <span class="key">⋮</span> menu at the top right.</li><li>Tap <span class="key">Add to Home screen</span> or <span class="key">Install app</span>.</li><li>Tap <span class="key">Install</span>.</li></ol>`;
  openSheet(`<span class="eyebrow">One time only</span>
    <h2>Put the app on your phone</h2>
    ${talk('pip', 'Then it opens with one tap, works without internet, and looks just like a real app.')}
    ${deferredInstall ? btn('installNow', 'b-mus', 'Install now') : (isIOS ? iphone + android : android + iphone)}
    ${btn('close', 'b-line', 'Close')}`);
}

// ---------- backup: an Excel file made on the phone ----------
let excelReady = null;
function loadExcel() {
  if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  return (excelReady = excelReady || new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = 'vendor/exceljs.min.js';
    s.onload = () => res(window.ExcelJS); s.onerror = () => { excelReady = null; rej(new Error('load')); };
    document.head.appendChild(s);
  }));
}
function saveFile(blob, name, share) {
  const file = typeof File === 'function' ? new File([blob], name, { type: blob.type }) : null;
  if (share && isIOS && file && navigator.canShare && navigator.canShare({ files: [file] })) {
    return navigator.share({ files: [file], title: name }).catch(() => {});
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function exportExcel() {
  toast('Making your Excel file…');
  let ExcelJS;
  try { ExcelJS = await loadExcel(); } catch (e) { toast('Could not make the file. Check your internet once, then try again.'); return; }
  const wb = new ExcelJS.Workbook(); wb.creator = 'Quality Hunt';
  const C = { ink: 'FF1B2A28', euc: 'FF2F6B62', mint: 'FFDDEFE6', wall: 'FFDCE6E1', mus: 'FFE2A93B', white: 'FFFFFFFF' };
  const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
  const today = new Date().toISOString().slice(0, 10);
  const started = Object.keys(CHAL).filter((k) => k === S.ch || (S.done[k] || []).length);
  for (const ch of started) {
    const c = CHAL[ch], g = S.goals[ch] || c.goals[0], p = planFor(ch, g), d = new Set(S.done[ch] || []);
    const ws = wb.addWorksheet(c.name.slice(0, 31), { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }] });
    ws.columns = [{ width: 14 }, { width: 14 }, { width: 14 }, { width: 18 }];
    ws.mergeCells('A1:D1'); ws.getCell('A1').value = `${c.name} · Quality Hunt`; ws.getCell('A1').font = { name: 'Arial', size: 16, bold: true, color: { argb: C.ink } };
    const saved = p.reduce((a, v, i) => a + (d.has(i) ? v : 0), 0), total = p.reduce((a, v) => a + v, 0);
    ws.mergeCells('A2:D2'); ws.getCell('A2').value = `Saved ${money(saved)} of ${money(total)} · ${d.size} of ${p.length} checked · backup made ${today}`;
    ws.getCell('A2').font = { name: 'Arial', size: 11, color: { argb: C.euc }, bold: true };
    ['#', c.unit, 'Amount', 'Saved?'].forEach((h, k) => { const cell = ws.getRow(4).getCell(k + 1); cell.value = h; cell.font = { name: 'Arial', bold: true, color: { argb: C.white } }; cell.fill = fill(C.ink); cell.alignment = { horizontal: 'center' }; });
    p.forEach((v, i) => {
      const row = ws.getRow(5 + i), ok = d.has(i);
      row.values = [i + 1, `${c.unit} ${i + 1}`, v, ok ? '✔ Saved' : ''];
      row.getCell(3).numFmt = '"$"#,##0.00';
      for (let k = 1; k <= 4; k++) { const cell = row.getCell(k); cell.font = { name: 'Arial', color: { argb: C.ink }, bold: ok && k === 4 }; cell.alignment = { horizontal: 'center' }; if (ok) cell.fill = fill(C.mint); cell.border = { bottom: { style: 'thin', color: { argb: C.wall } } }; }
    });
    const tot = ws.getRow(6 + p.length);
    tot.getCell(2).value = 'Total saved'; tot.getCell(3).value = saved; tot.getCell(3).numFmt = '"$"#,##0.00';
    [2, 3].forEach((k) => { tot.getCell(k).font = { name: 'Arial', bold: true, color: { argb: C.euc } }; tot.getCell(k).alignment = { horizontal: 'center' }; });
  }
  // the restore data: every challenge's ticks and settings, read back by "Restore from my backup file"
  const bk = wb.addWorksheet('Backup', { state: 'hidden' });
  bk.getCell('A1').value = 'Quality Hunt Savings Challenge backup. Keep this sheet so the app can restore your progress.';
  bk.getCell('A2').value = JSON.stringify({ app: 'qh-savings', v: 1, saved: today, state: S });
  const buf = await wb.xlsx.writeBuffer();
  await saveFile(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `Quality-Hunt-Savings-${today}.xlsx`, true);
  S.sinceBackup = 0; save();
  if (tab === 'home') render();
  toast(isIOS ? 'Tap "Save to Files" to keep your backup' : 'Backup saved to your Downloads');
}
let pendingRestore = null;
$('#restore-file').addEventListener('change', async (e) => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (f.size > 5 * 1024 * 1024) { toast('That file is too big to be a savings backup.'); return; }
  try {
    const ExcelJS = await loadExcel(), wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await f.arrayBuffer());
    const bk = wb.getWorksheet('Backup'), raw = bk && bk.getCell('A2').value;
    const data = JSON.parse(typeof raw === 'string' ? raw : '');
    if (!data || data.app !== 'qh-savings') throw new Error('not ours');
    pendingRestore = clean(data.state);
    if (!pendingRestore.ch) throw new Error('empty');
    pendingRestore.step = 'main';
    const n = Object.values(pendingRestore.done).reduce((a, d) => a + d.length, 0);
    openConfirm('Restore this backup?', `It has ${n} checked boxes, saved on ${esc(String(data.saved || '').slice(0, 10))}. It will replace what is on this phone now.`, 'Yes, restore it', 'doRestore');
  } catch (err) {
    toast('That file is not a Savings Challenge backup.');
  }
});

// ---------- start ----------
render();
// works offline once opened (the browser keeps a copy of the app's own files)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
