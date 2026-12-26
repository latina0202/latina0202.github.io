{
'use strict';
const SOLO = !!window.STANDALONE;                          // single-file build: no Claude services, light first, own backup
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const dayOf = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);        // n is a local day number, so UTC here is exact
const fmt = (n, o = { day: 'numeric', month: 'short' }) => new Date(n * 864e5).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const wd = n => (n + 3) % 7;                                            // 0 = Monday
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], BY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const toast = t => { const e = $('#toast'); e.textContent = t; try { e.hidePopover(); e.showPopover(); } catch { /* older browser: shows under the dialog */ } e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); };
const copy = async t => { try { try { await navigator.clipboard.writeText(t); } catch { oldCopy(t); } toast('Copied'); } catch { toast('Copy was blocked. Select the text and copy it by hand.'); } };
const oldCopy = t => { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) throw 0; };
const SPK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9.5v5h3.5L13 18V6L8.5 9.5zM16.5 9a4.2 4.2 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>';
const say = t => `<button class="say" data-say="${esc(t)}" aria-label="Play audio">${SPK}</button>`;

/* ---------- state ----------
   card = [due day, interval, ease, reps, lapses, saved at]. reps 0 means not learned. */
const now0 = dayOf();
const S = {
  set: { t: 0, started: false, start: iso(now0), exam: iso(now0 + 91), track: 'new', rest: [6], minutes: 50, time: '20:30', lang: 'English and Vietnamese', native: 'Vietnamese', name: '', level: 'h1', weak: [], about: '', epoch: 0, event: null },
  cards: {}, log: {}, done: {}, packs: {}
};
const KEY = SOLO ? 'hsk3-solo' : 'hsk3-app', SHARDS = 4;
let WORDS = [], RANK = new Map(), sync = null, dirty = new Set(), view = 'today', ui = { q: '', lvl: 'all', st: 'all', n: 60, week: 0, chat: [], busy: '', drafts: {} };
const shard = h => 'cards' + h.charCodeAt(0) % SHARDS;
const docNames = () => ['set', 'log', 'done', ...Array.from({ length: SHARDS }, (_, i) => 'cards' + i), ...Object.keys(S.packs).map(k => 'pack-' + k)];
function docBody(n) {
  if (n.startsWith('cards')) return Object.fromEntries(Object.entries(S.cards).filter(([h]) => shard(h) === n));
  if (n.startsWith('pack-')) return S.packs[n.slice(5)];
  return S[n];
}
/* Merging keeps the newest version of each item, so two devices never erase each other. */
function merge(n, o) {
  if (!o) return;
  if (n === 'set') { if ((o.t || 0) > S.set.t) S.set = { ...S.set, ...o }; }
  else if (n === 'log') for (const d in o) { const a = S.log[d] ||= {}; for (const k in o[d]) a[k] = Math.max(a[k] || 0, o[d][k]); }
  else if (n === 'done') for (const k in o) { if (Math.abs(o[k]) > Math.abs(S.done[k] || 0)) S.done[k] = o[k]; }
  else if (n.startsWith('cards')) for (const h in o) { if (!S.cards[h] || o[h][5] > S.cards[h][5]) S.cards[h] = o[h]; }
  else if (n.startsWith('pack-')) { const k = n.slice(5); if (!S.packs[k] || (o.t || 0) > (S.packs[k].t || 0)) S.packs[k] = o; }
}
function prune() {                                       // a reset drops everything saved before it
  const e = S.set.epoch; if (!e) return;
  for (const h in S.cards) if (S.cards[h][5] < e) delete S.cards[h];
  for (const k in S.done) if (Math.abs(S.done[k]) < e) delete S.done[k];
  for (const d in S.log) if ((S.log[d].t || 0) < e) delete S.log[d];
}
function save(...names) {
  names.forEach(n => dirty.add(n));
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage may be blocked; the cloud copy still saves */ }
  clearTimeout(save.t); save.t = setTimeout(flush, 1500);
}
let flushing = false;
async function flush() {
  if (!sync || flushing) return; flushing = true;
  try {
    while (dirty.size) {
      const n = [...dirty][0]; dirty.delete(n);
      try {
        const ref = sync.db.doc(sync.base + '/' + n), snap = await ref.get();
        if (snap.exists) { merge(n, JSON.parse(snap.data().j)); prune(); }
        await ref.set({ j: JSON.stringify(docBody(n)) }); ui.sync = 'saved';
      } catch { dirty.add(n); ui.sync = 'error'; break; }
    }
  } finally { flushing = false; }
  if (dirty.size) { clearTimeout(save.t); save.t = setTimeout(flush, 20000); }
}
async function pull() {
  const snap = await sync.db.collection(sync.base).get(), seen = new Set();
  snap.docs.forEach(d => { try { merge(d.id, JSON.parse(d.data().j)); seen.add(d.id); } catch { /* skip an unreadable document */ } });
  prune();
  if (S.set.started) docNames().forEach(n => { if (!seen.has(n)) dirty.add(n); });
}
const use = async n => { try { return await window.claude?.use?.(n) ?? null; } catch { return null; } };
let sample = null, mcp = null, tts = null;
async function connect() {
  use('sample').then(x => { sample = x; if (['advisor', 'content'].includes(view)) render(); });
  use('mcp').then(x => { mcp = x; if (view === 'today' || view === 'plan') render(); });
  use('tts').then(x => tts = x);
  const [db, user] = await Promise.all([use('db'), use('user')]);
  if (!db || !user) return;
  try { const id = await user.id(); if (!id) return; sync = { db, base: 'data/users/' + id }; await pull(); save(); if (!$('#player').open) render(); flush(); }
  catch { ui.sync = 'error'; }
}

/* ---------- words and plan ---------- */
const lvl = w => w[S.set.track === 'new' ? 3 : 4];
const deck = () => WORDS.filter(lvl);
const isBase = w => lvl(w) <= (S.set.level === 'h2' ? 2 : 1);          // counts as known at the start, still checked once
const learned = h => (S.cards[h]?.[3] || 0) > 0;
const today = () => dayOf();
const resting = n => S.set.rest.includes(wd(n));
let P;
function plan() {
  const t = today(), start = fromIso(S.set.start), exam = Math.max(fromIso(S.set.exam), start + 14);
  const weeks = Math.ceil((exam - start) / 7), learnWeeks = Math.max(1, weeks - 2);      // last two weeks: revision and mocks
  const learnEnd = start + learnWeeks * 7;
  const words = deck(), base = words.filter(isBase);
  const all = buildUnits(words.filter(w => !isBase(w))), units = all.filter(u => u.length), themes = THEMES.filter((_, i) => all[i].length), target = units.flat();
  const left = target.filter(w => !learned(w[0])), doneToday = S.log[t]?.n || 0;
  let studyDays = 0; for (let d = Math.max(t, start); d < learnEnd; d++) if (!resting(d)) studyDays++;
  const pace = studyDays ? Math.ceil((left.length + doneToday) / studyDays) : Math.min(15, left.length);
  const newToday = resting(t) || t < start ? 0 : Math.min(left.length, Math.max(0, pace - doneToday));
  // Known levels are still checked once: over three weeks, or ten days if the learner calls them shaky.
  const per = Math.ceil(base.length / (S.set.level === 'shaky' ? 10 : 21)), checks = base.filter((w, i) => !S.cards[w[0]] && start + (i / per | 0) <= t);
  const due = words.filter(w => learned(w[0]) && S.cards[w[0]][0] <= t);
  const perWeek = Math.ceil(target.length / learnWeeks);
  const week = Math.min(weeks, Math.max(1, Math.floor((t - start) / 7) + 1));
  const reviews = t < start ? [] : [...due, ...checks];
  return P = { t, start, exam, weeks, learnWeeks, learnEnd, words, units, themes, base, target, left, pace, newToday, reviews, perWeek, week, minutes: Math.round(newToday * 1.5 + reviews.length * .25) };
}
/* General words top up the smaller units, so weeks stay about the same size. */
function buildUnits(words) {
  const units = THEMES.map(() => []);
  for (const [l, a, b] of [[2, 0, 3], [3, 3, THEMES.length]]) {
    const all = words.filter(w => lvl(w) === l), fits = w => w[5] > a && w[5] <= b;
    all.filter(fits).forEach(w => units[w[5] - 1].push(w));
    all.filter(w => !fits(w)).forEach(w => units.slice(a, b).reduce((x, y) => y.length < x.length ? y : x).push(w));
  }
  return units.map(u => u.sort((x, y) => RANK.get(x) - RANK.get(y)));
}
const weekTheme = w => {
  if (w > P.learnWeeks) return ['Revision and mocks', 'Sit a full paper on time'];
  if (P.learnWeeks === P.units.length) return P.themes[w - 1];
  const ws = weekWords(w), at = x => P.units.findIndex(u => u.includes(x)), a = at(ws[0]), b = at(ws.at(-1));
  return a === b || a < 0 ? P.themes[Math.max(0, a)] : [P.themes[a][0] + ' to ' + P.themes[b][0].toLowerCase(), P.themes[b][1]];
};
const weekWords = w => w > P.learnWeeks ? [] : P.learnWeeks === P.units.length ? P.units[w - 1] : P.target.slice((w - 1) * P.perWeek, w * P.perWeek);
const allGrammar = () => [...GRAMMAR, ...Object.values(S.packs).filter(p => p.type === 'grammar').flatMap(p => p.items)];
const weekGrammar = w => { const g = allGrammar(), n = Math.ceil(g.length / P.learnWeeks); return g.slice((w - 1) * n, w * n); };
const exercises = () => [...EXERCISES, ...Object.entries(S.packs).filter(([, p]) => p.type === 'exercise').flatMap(([k, p]) => p.items.map((x, i) => ({ ...x, id: k + '-' + i })))];
const noteOf = h => { let r; for (const p of Object.values(S.packs)) if (p.type === 'notes') for (const x of p.items) if (x.h === h) r = x; return r; };
const isDone = k => (S.done[k] || 0) > 0;
const markDone = (k, v = true) => { S.done[k] = v ? Date.now() : -Date.now(); save('done'); };
const bump = o => { const l = S.log[today()] ||= {}; for (const k in o) l[k] = (l[k] || 0) + o[k]; l.t = Date.now(); save('log'); };
const streak = () => { let n = 0, d = today(); const on = x => (S.log[x]?.n || 0) + (S.log[x]?.r || 0) + (S.log[x]?.q || 0) + (S.log[x]?.sp || 0) > 0; if (!on(d)) d--; while (on(d) || (resting(d) && d > P.start)) { if (on(d)) n++; d--; } return n; };
const last = (n, k) => { let s = 0; for (let d = P.t - n + 1; d <= P.t; d++) s += S.log[d]?.[k] || 0; return s; };

/* ---------- spaced repetition ---------- */
function next(card, g) {
  let [, ivl, ease, reps, lapses] = card || [0, 0, 2.4, 0, 0, 0];
  const cap = Math.max(1, Math.floor((P.exam - P.t) * .6));                // every word comes back before the exam
  if (g === 0) { ease = Math.max(1.5, ease - .2); lapses++; ivl = 0; }
  else if (g === 1) { ease = Math.max(1.5, ease - .1); ivl = Math.max(1, Math.round(ivl * 1.2)); }
  else if (g === 2) ivl = ivl < 1 ? 1 : ivl === 1 ? 3 : Math.round(ivl * ease);
  else { ease += .1; ivl = ivl < 1 ? 4 : Math.round(ivl * ease * 1.3); }
  ivl = Math.min(ivl, g ? cap : 0);
  return [P.t + ivl, ivl, Math.round(ease * 100) / 100, reps + 1, lapses, Date.now()];
}
const seed = w => S.cards[w[0]]?.[3] ? S.cards[w[0]] : isBase(w) ? [P.t, S.set.level === 'shaky' ? 2 : 6, 2.4, 0, 0, 0] : null;   // an unchecked HSK 1 word starts strong
const setCard = (h, c) => { S.cards[h] = c; save(shard(h)); };
const span = c => c[1] < 1 ? 'again now' : c[1] === 1 ? '1 day' : c[1] < 30 ? c[1] + ' days' : Math.round(c[1] / 30) + ' mo';

/* ---------- the daily lesson ----------
   Same loop every day: words, one input step, speaking. The last study day of a week is the unit check. */
const WEAK = { tone: 'Tones', listen: 'Listening', mean: 'Remembering characters', reading: 'Reading' };
function stepKeys(d) {
  const k = baseKeys(d), f = S.set.weak.filter(x => WEAK[x] && !k.includes(x));
  return k.length > 1 && f.length ? [...k, f[d % f.length]] : k;                 // one extra drill on a weak skill
}
function baseKeys(d) {
  if (d < P.start || d > P.exam) return [];
  if (resting(d)) return ['words'];
  const w = Math.floor((d - P.start) / 7) + 1, a = P.start + (w - 1) * 7, days = [];
  for (let x = a; x < a + 7; x++) if (!resting(x)) days.push(x);
  const i = days.indexOf(d);
  if (w > P.learnWeeks) return ['words', i % 2 ? 'mock' : 'listen', 'speak'];
  if (i === days.length - 1) return ['words', 'check', 'speak'];
  return ['words', ...(i % 3 === 0 ? ['grammar'] : []), ['listen', 'dialogue', 'reading'][i % 3], 'speak'];
}
const pickEx = k => { const l = exercises().filter(x => x.kind === k); return l.find(x => !isDone('x:' + x.id)) || l.at(-1); };
const STEP = {
  words: ['Words', () => P.newToday + P.reviews.length ? [P.newToday && P.newToday + ' new', P.reviews.length && plural(P.reviews.length, 'review')].filter(Boolean).join(', ') : 'Nothing left today', 'study', () => '', () => !(P.newToday + P.reviews.length), () => P.minutes],
  grammar: ['Grammar', () => gToday()?.t || '', 'gopen', () => '', () => weekGrammar(Math.min(P.week, P.learnWeeks)).every(g => isDone('g:' + g.t)) || Object.entries(S.done).some(([k, t]) => k.startsWith('g:') && t > 0 && dayOf(new Date(t)) === P.t), () => 3],
  listen: ['Listening', () => 'Ten words by ear', 'drill', () => 'listen', () => (S.log[P.t]?.lis || 0) >= 10, () => 3],
  tone: ['Tones', () => 'Ten words, pick the tones', 'drill', () => 'tone', () => !!S.log[P.t]?.d_tone, () => 3],
  mean: ['Characters', () => 'Ten words, pick the meaning', 'drill', () => 'mean', () => !!S.log[P.t]?.d_mean, () => 3],
  dialogue: ['Dialogue', () => pickEx('dialogue').title, 'ex', () => pickEx('dialogue').id, () => !!S.log[P.t]?.dl, () => 5],
  reading: ['Reading', () => pickEx('reading').title, 'ex', () => pickEx('reading').id, () => !!S.log[P.t]?.rd, () => 5],
  mock: ['Mock exam', () => pickEx('mock').title, 'ex', () => pickEx('mock').id, () => !!S.log[P.t]?.mk, () => 30],
  check: ['Unit check', () => `20 questions, 80% to pass`, 'drill', () => 'unit', () => !!S.log[P.t]?.ck, () => 6],
  speak: ['Speaking', () => 'Repeat five sentences aloud', 'speakrun', () => '', () => (S.log[P.t]?.sp || 0) >= 5, () => 4]
};
const lesson = () => stepKeys(P.t).map(k => { const [name, info, act, arg, done, min] = STEP[k]; return { k, name, info: info(), act, arg: arg(), done: done(), min: min() }; });

/* ---------- audio ---------- */
let voice = null;
const findVoice = () => { const v = window.speechSynthesis?.getVoices?.() || []; voice = v.find(x => /^zh[-_]CN/i.test(x.lang)) || v.find(x => /^(zh|cmn)/i.test(x.lang) && !/HK|yue/i.test(x.lang)) || null; };
findVoice(); window.speechSynthesis?.addEventListener?.('voiceschanged', findVoice);
async function speak(t) {
  if (voice) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = voice.lang; u.rate = .85; speechSynthesis.speak(u); return; }
  if (tts) { try { await tts.speak(t, { language: 'zh-CN', rate: .85 }); return; } catch (e) { if (e?.code !== 'rate_limited' && e?.code !== 'not_granted') return; } }
  toast('No Chinese voice on this device. Add one in your system speech settings.');
}

/* ---------- views ---------- */
const V = {};
const tileCal = () => {
  const out = []; for (let i = 0; i < P.weeks * 7; i++) {
    const d0 = P.start - wd(P.start) + i, l = S.log[d0], n = (l?.n || 0) + (l?.r || 0) + (l?.q || 0);
    const c = n ? (n < 15 ? 'a1' : n < 40 ? 'a2' : 'a3') : resting(d0) ? 'rest' : '';
    out.push(`<i class="${c}${d0 === P.t ? ' now' : ''}" title="${fmt(d0)}: ${plural(n, 'item')}"></i>`);
  } return `<div class="cal" style="--w:${P.weeks}" role="img" aria-label="Study calendar, one square per day">${out.join('')}</div>`;
};
const path = () => `<ol class="path">${[1, 2, 3].map(l => {
  const all = P.words.filter(w => lvl(w) === l), known = l === 1 || (l === 2 && S.set.level === 'h2'), n = known ? all.filter(w => learned(w[0]) || !S.cards[w[0]]).length : all.filter(w => learned(w[0])).length;
  const p = all.length ? n / all.length * 100 : 0, checked = all.filter(w => learned(w[0])).length;
  return `<li class="${p >= 100 ? 'full' : ''}" style="--s:${10 + l * 4}px;--p:${p}%"><i></i><b>HSK ${l}</b><span class="small">${known ? `${all.length} words, ${checked} checked so far` : `${n} of ${all.length} words learned`}</span></li>`;
}).join('')}</ol>`;
function insights() {
  const out = [], r = last(7, 'r'), acc = r ? Math.round(last(7, 'ok') / r * 100) : null, weak = weakWords(5);
  if (!S.set.started) return [['Set your dates first', 'Your daily numbers follow from your start date, exam date and rest days.']];
  if (P.minutes > S.set.minutes * 1.15) out.push(['Today is longer than your limit', `About ${P.minutes} minutes against your ${S.set.minutes}. Do reviews first, or use a rest day for new words.`]);
  const before = P.target.length - P.left.length, elapsed = Math.max(0, P.t - P.start), want = Math.min(P.target.length, Math.round(P.target.length * elapsed / (P.learnEnd - P.start)));
  if (elapsed > 3 && want - before > P.pace) out.push([`${want - before} words behind plan`, `The plan has already spread them out: ${P.pace} a day from here still finishes on time.`]);
  else if (elapsed > 3) out.push(['On schedule', `${before} new words learned. Keep to ${P.pace} a day.`]);
  if (acc !== null && r >= 20) out.push(acc < 80 ? [`Recall is ${acc}% this week`, 'Below 80%, new words push out old ones. Do reviews only for a day or two.'] : [`Recall is ${acc}% this week`, 'That is healthy. No change needed.']);
  if (weak.length) out.push(['Words that keep slipping', weak.map(w => w[0]).join('、') + '. Ask for memory hooks, or say each one in a sentence.']);
  if (elapsed > 3 && !last(4, 'lis')) out.push(['No listening for four days', 'Listening is a full section of the exam. Ten questions take about three minutes.']);
  if (elapsed > 3 && !last(4, 'sp')) out.push(['No speaking for four days', 'Five sentences aloud take four minutes, and reading aloud also fixes tones.']);
  const prev = P.week - 1; if (prev > 0 && prev <= P.learnWeeks && !isDone('u:' + prev)) out.push([`Unit ${prev} check not passed`, `Retake “${weekTheme(prev)[0]}” from the Practice page before adding more words.`]);
  if (P.week <= P.learnWeeks && !weekWords(P.week).some(w => noteOf(w[0]))) out.push([`Week ${P.week} has no word notes yet`, 'Add meanings in your language and example sentences from the Content page.']);
  if (!elapsed) out.unshift(['Start with one session', 'Finish today’s reviews and new words, then do one listening drill.']);
  return out;
}
const weakWords = n => deck().filter(w => (S.cards[w[0]]?.[4] || 0) > 1).sort((a, b) => S.cards[b[0]][4] - S.cards[a[0]][4]).slice(0, n);
const gToday = () => { const g = weekGrammar(Math.min(P.week, P.learnWeeks)); return g.find(x => !isDone('g:' + x.t)) || g[0]; };
const gram = g => `<h3>${esc(g.t)}</h3><p>${esc(g.use)}</p><p class="pat">${esc(g.pat)}</p><div class="row" style="flex-wrap:nowrap">${say(g.zh)}<div><p class="zh" lang="zh">${esc(g.zh)}</p><p class="small">${esc(g.py)}<br>${esc(g.en)}</p></div></div>`;
const gBtn = g => `<button class="btn ghost sm" data-act="gram" data-k="${esc(g.t)}">${isDone('g:' + g.t) ? 'Mark as not learned' : 'Mark as learned'}</button>`;

V.today = () => {
  const nx = P.left[0], n = P.newToday, r = P.reviews.length, g = gToday(), did = S.log[P.t] || {}, th = weekTheme(P.week), les = lesson(), cur = les.find(x => !x.done);
  const title = !S.set.started ? 'Set up your plan' : n + r ? [n && plural(n, 'new word'), r && plural(r, 'review')].filter(Boolean).join(', ') : resting(P.t) ? 'Rest day, nothing due' : 'Done for today';
  return `<div class="head"><span class="k">Week ${P.week} of ${P.weeks}: ${esc(th[0])}</span><h1>HSK 3 by ${fmt(P.exam, { day: 'numeric', month: 'long' })}</h1></div>
  <div class="bento">
    <section class="tile s7 dark"><span class="k">Today</span>
      ${nx ? `<div class="glyph"><b lang="zh" class="${nx[0].length > 2 ? 'long' : ''}">${nx[0]}</b><span>${esc(nx[1])}</span></div>` : ''}
      <div class="end" style="display:grid;gap:14px"><h2>${title}</h2>
      <p class="small">${S.set.started ? `About ${P.minutes} minutes${did.n || did.r ? `. Done so far: ${did.n || 0} new, ${did.r || 0} reviews` : ''}` : `${P.target.length} words to learn, about ${P.pace} a day`}</p>
      <div class="row">${S.set.started ? `<button class="btn white" data-act="study">${n + r ? 'Start session' : 'Study 10 extra words'}</button>` : '<a class="btn white" href="#plan">Choose dates</a>'}</div></div></section>
    <section class="tile s5 teal"><span class="k">Days to the exam</span><div class="num end">${Math.max(0, P.exam - P.t)}</div><p>${streak() ? plural(streak(), 'study day') + ' in a row.' : 'Your streak starts with today’s session.'} New words end ${fmt(P.learnEnd - 1)}, then revision and mocks.</p></section>
    <section class="tile s12">${path()}</section>
    <section class="tile s7"><span class="k">Today’s lesson, ${les.filter(x => !x.done).reduce((m, x) => m + x.min, 0)} min left</span>
      <div><h2>${esc(th[0])}</h2><p class="small" style="margin-top:6px">Goal this week: ${esc(th[1].charAt(0).toLowerCase() + th[1].slice(1))}</p></div>
      ${les.length ? `<ol class="steps">${les.map(x => `<li class="${x.done ? 'done' : ''}"><i aria-hidden="true"></i><div><b>${x.name}</b><span class="small">${esc(x.info)}</span></div>${x.done ? '<span class="small">Done</span>' : `<button class="btn ${x === cur ? '' : 'ghost'} sm" data-act="${x.act}" data-k="${esc(x.arg)}" aria-label="Start ${x.name}">Start</button>`}</li>`).join('')}</ol>` : `<p>Your plan starts on ${fmt(P.start)}.</p>`}</section>
    <section class="tile s5"><span class="k">Study calendar</span>${tileCal()}<p class="small">Darker squares are fuller days. Outlined squares are rest days.</p>
      <div class="row end" style="justify-content:space-between"><span class="small">${S.set.event ? `Reminder at ${esc(S.set.event.time)}` : 'No reminder yet'}</span><a class="btn ghost sm" href="#plan">${S.set.event ? 'Change' : 'Set reminder'}</a></div></section>
    <section class="tile s7" id="gram"><span class="k">Grammar this week</span>${g ? gram(g) + `<div class="row end">${gBtn(g)}<a class="btn ghost sm" href="#plan">See the week</a></div>` : ''}</section>
    <section class="tile s5"><span class="k">Advisor</span><ul class="tips">${insights().slice(0, 3).map(i => `<li><b>${esc(i[0])}</b><span class="small">${esc(i[1])}</span></li>`).join('')}</ul><div class="end"><a class="btn ghost sm" href="#advisor">Ask the advisor</a></div></section>
  </div>`;
};

function calLink() {
  const e = eventData(), s = x => x.replace(/[-:]/g, '');
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&' + new URLSearchParams({ text: e.summary, dates: s(e.startTime) + '/' + s(e.endTime), details: e.description, recur: e.recurrenceData[0], ctz: e.timeZone });
}
function eventData() {
  let d = Math.max(P.t, P.start); const [h, m] = S.set.time.split(':').map(Number), nw = new Date();
  if (d === P.t && nw.getHours() * 60 + nw.getMinutes() >= h * 60 + m) d++;
  while (resting(d) && S.set.rest.length < 7) d++;
  const end = h * 60 + m + Number(S.set.minutes), p = x => String(x).padStart(2, '0');
  return { summary: `HSK study, ${S.set.minutes} min`, description: 'Reviews first, then new words, then one listening drill.', startTime: `${iso(d)}T${p(h)}:${p(m)}:00`, endTime: `${iso(d + (end >= 1440 ? 1 : 0))}T${p((end / 60 | 0) % 24)}:${p(end % 60)}:00`,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, recurrenceData: [`RRULE:FREQ=WEEKLY;BYDAY=${BY.filter((_, i) => !S.set.rest.includes(i)).join(',')};UNTIL=${iso(P.exam).replace(/-/g, '')}T235959Z`], overrideReminders: [{ method: 'popup', minutes: 0 }], availability: 'AVAILABILITY_FREE' };
}
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function icsFile() {
  const e = eventData(), t = x => x.replace(/[-:]/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HSK 3 study app//EN', 'BEGIN:VEVENT', `UID:hsk3-${Date.now()}@study.local`, `DTSTAMP:${t(new Date().toISOString().slice(0, 19))}Z`, `DTSTART:${t(e.startTime)}`, `DTEND:${t(e.endTime)}`, e.recurrenceData[0].replace(/Z$/, ''), `SUMMARY:${e.summary.replace(/,/g, '\\,')}`, `DESCRIPTION:${e.description.replace(/,/g, '\\,')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:HSK study', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
async function restore(file) {
  try {
    const o = JSON.parse(await file.text()), obj = x => x && typeof x === 'object' && !Array.isArray(x);
    if (o.app !== 'hsk3' || !['set', 'cards', 'log', 'done', 'packs'].every(k => obj(o[k])) || !/^\d{4}-\d\d-\d\d$/.test(o.set.start) || !/^\d{4}-\d\d-\d\d$/.test(o.set.exam) || !Array.isArray(o.set.rest)) throw 0;
    S.set = { ...S.set, ...o.set }; for (const k of ['cards', 'log', 'done', 'packs']) S[k] = o[k]; save(); toast('Backup loaded');
  } catch { toast('That is not a backup file from this app'); }
  route();
}
const NATIVE = ['Vietnamese', 'English', 'Indonesian', 'Thai', 'Korean', 'Japanese', 'Spanish', 'French', 'German', 'Portuguese', 'Russian'];
const levelField = () => `<label>Starting point<select id="level">${[['h1', 'Finished HSK 1'], ['shaky', 'HSK 1, but shaky'], ['h2', 'Finished HSK 2']].map(([v, t]) => `<option value="${v}" ${S.set.level === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const weakField = () => `<div><p class="small" style="margin-bottom:8px">What feels hardest? Each choice adds a short drill to the daily lesson.</p><div class="chips">${Object.entries(WEAK).map(([k, t]) => `<button type="button" data-act="weak" data-k="${k}" aria-pressed="${S.set.weak.includes(k)}">${t}</button>`).join('')}</div></div>`;
/* First run of the shared file: the learner builds their own plan and sees the result as they answer. */
V.setup = () => {
  const s = S.set, total = Math.round((P.pace * 1.5 + 32) / 5) * 5;
  return `<div class="head"><span class="k">Welcome</span><h1>Let’s build your plan</h1><p class="dek">A few answers set your daily words, lessons and reminders. You can change them any time.</p></div>
  <div class="bento"><form class="tile s7"><div class="form">
    <label>Your name<input id="name" value="${esc(s.name)}" maxlength="30" autocomplete="given-name"></label>${levelField()}
    <label>Exam date<input type="date" id="exam" value="${esc(s.exam)}"></label>
    <label>Exam version<select id="track"><option value="new" ${s.track === 'new' ? 'selected' : ''}>HSK 3.0 (new)</option><option value="old" ${s.track === 'old' ? 'selected' : ''}>HSK 2.0 (old)</option></select></label>
    <label>Minutes a day<input type="number" id="minutes" min="10" max="180" step="5" value="${esc(s.minutes)}"></label>
    <label>Word meanings in<select id="native">${NATIVE.map(x => `<option ${s.native === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <div><p class="small" style="margin-bottom:8px">Rest days (reviews only)</p><div class="chips">${DAYS.map((d, i) => `<button type="button" data-act="rest" data-k="${i}" aria-pressed="${s.rest.includes(i)}">${d}</button>`).join('')}</div></div>${weakField()}</form>
  <section class="tile s5 dark"><span class="k">Your plan</span><div class="num" style="color:#3DD6B5">${P.pace}</div><p>new words a day, ${7 - s.rest.length} days a week</p>
    <p class="small">${P.left.length} words to HSK 3 in ${plural(P.learnWeeks, 'week')}, then two weeks of revision and mocks before ${fmt(P.exam, { day: 'numeric', month: 'long' })}.</p>
    <p class="small">${total > s.minutes ? `This needs about ${total} minutes on a full day, more than your ${s.minutes}. A later exam date or fewer rest days makes it lighter.` : `About ${total} minutes on a full day, which fits your ${s.minutes}.`}</p>
    <div class="end"><button class="btn white" data-act="begin">Start my plan</button></div></section></div>
  <p style="margin-top:22px"><button class="btn ghost sm" data-act="pickfile">I have a backup file</button><input type="file" id="restore" accept=".json,application/json" hidden></p>`;
};
V.plan = () => {
  const s = S.set;
  return `<div class="head"><span class="k">Plan</span><h1 class="sub">${P.pace} new words a day, ${7 - s.rest.length} days a week</h1><p class="dek">${P.left.length} words left to HSK 3. Missed days are spread over the days that remain, so this number moves when you do.</p></div>
  <div class="bento" style="margin-bottom:34px">
    <form class="tile s8" id="setup"><span class="k">Your dates</span><div class="form">
      <label>Start date<input type="date" id="start" value="${s.start}" required></label>
      <label>Exam date<input type="date" id="exam" value="${s.exam}" required></label>
      <label>Exam version<select id="track"><option value="new" ${s.track === 'new' ? 'selected' : ''}>HSK 3.0 (new)</option><option value="old" ${s.track === 'old' ? 'selected' : ''}>HSK 2.0 (old)</option></select></label>
      <label>Word meanings in<select id="native">${NATIVE.map(x => `<option ${s.native === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      ${levelField()}
      <label>Minutes a day<input type="number" id="minutes" min="10" max="180" step="5" value="${esc(s.minutes)}"></label></div>
      <div><p class="small" style="margin-bottom:8px">Rest days (reviews only)</p><div class="chips">${DAYS.map((d, i) => `<button type="button" data-act="rest" data-k="${i}" aria-pressed="${s.rest.includes(i)}">${d}</button>`).join('')}</div></div>
      ${weakField()}
      ${s.started ? '' : '<div class="row end"><button class="btn" type="button" data-act="begin">Start this plan</button></div>'}</form>
    <section class="tile wide"><span class="k">Reminder</span><label>Study time<input type="time" id="time" value="${esc(s.time)}"></label>
      <p class="small">${s.event ? `Set for ${esc(s.event.time)}. Saving again replaces it.` : 'Adds a repeating event with a phone alert, up to exam day.'}</p>
      <div class="row end">${mcp ? `<button class="btn sm" data-act="remind" ${ui.busy === 'remind' ? 'disabled' : ''}>${s.event ? 'Update calendar' : 'Add to Google Calendar'}</button>${s.event ? '<button class="btn ghost sm" data-act="unremind">Remove</button>' : ''}` : `<a class="btn sm" target="_blank" rel="noopener" href="${esc(calLink())}">Open in Google Calendar</a>${SOLO ? '<button class="btn ghost sm" data-act="ics">Other calendars</button>' : ''}`}</div></section>
    ${SOLO ? `<section class="tile s12"><span class="k">Backup</span><p>Progress is saved only in this browser. Save a file now and then, or to move to another device.</p><div class="row"><button class="btn ghost sm" data-act="backup">Save backup file</button><button class="btn ghost sm" data-act="pickfile">Load backup file</button><input type="file" id="restore" accept=".json,application/json" hidden></div></section>` : ''}
  </div>
  <div class="rail">${Array.from({ length: P.weeks }, (_, i) => {
    const w = i + 1, ws = weekWords(w), n = ws.filter(x => learned(x[0])).length, g = w <= P.learnWeeks ? weekGrammar(w) : [], a = P.start + i * 7, lv = [...new Set(ws.map(lvl))];
    const final = w > P.learnWeeks, th = weekTheme(w);
    return `<details class="${w === P.week ? 'cur' : ''}" ${w === P.week ? 'open' : ''}><summary><span class="small">${fmt(a)} – ${fmt(Math.min(a + 6, P.exam))}</span><span><b>${w}. ${esc(th[0])}</b><span class="small" style="display:block">${isDone('u:' + w) ? 'Passed. ' : ''}${final ? (w === P.weeks ? 'Mock exams and light reviews' : 'Revision, weak words, first full mock') : `${ws.length} words from HSK ${lv.join(' and ')}, ${plural(g.length, 'grammar point')}`}</span></span>${final ? '<span></span>' : `<span class="bar" title="${n} of ${ws.length} learned"><i style="width:${ws.length ? n / ws.length * 100 : 0}%"></i></span>`}</summary>
    <div class="in"><p>${esc(th[1])}.</p><div class="days">${Array.from({ length: 7 }, (_, j) => a + j).filter(d => d <= P.exam).map(d => `<div class="${d === P.t ? 'on' : ''}"><b>${DAYS[wd(d)]} ${fmt(d, { day: 'numeric' })}</b>${stepKeys(d).map(k => `<span>${resting(d) ? 'Reviews only' : STEP[k][0]}</span>`).join('')}</div>`).join('')}</div>${final ? `<p>No new words. Clear every review, then sit one timed mock every two or three days and put the words you missed back into review.</p><div><a class="btn ghost sm" href="#practice">Open mocks</a></div>` : `<div class="chips" lang="zh">${ws.map(x => `<span class="${learned(x[0]) ? 'ok' : ''}" title="${esc(x[1] + ': ' + x[2])}">${x[0]}</span>`).join('')}</div><div class="bento">${g.map(x => `<div class="s6" style="display:grid;gap:10px;align-content:start">${gram(x)}<div>${gBtn(x)}</div></div>`).join('')}</div>`}</div></details>`;
  }).join('')}</div>
  <p style="margin-top:26px"><button class="btn ghost sm" data-act="reset">${ui.reset ? 'Press again to erase all progress' : 'Reset progress'}</button></p>`;
};

V.practice = () => {
  const ex = exercises(), pool = P.words.filter(w => learned(w[0]) || isBase(w)).length;
  const D = [['listen', 'Listening', 'Hear a word, pick the characters.'], ['mean', 'Meaning', 'See the characters, pick the meaning.'], ['tone', 'Tones', 'See the characters, pick the right tones.'], ['speak', 'Speaking', 'Hear a sentence and repeat it aloud.']];
  const kinds = [['reading', 'Readings'], ['dialogue', 'Dialogues'], ['mock', 'Mock exams']];
  return `<div class="head"><span class="k">Practice</span><h1 class="sub">Short drills, then real text</h1><p class="dek">Drills draw on ${pool} words you know. A wrong answer puts that word back into today’s reviews.</p></div>
  <div class="bento" style="margin-bottom:34px">${D.map(d => `<section class="tile s3 ${d[0] === 'listen' ? 'teal' : ''}"><h2>${d[1]}</h2><p>${d[2]}</p><div class="end"><button class="btn ${d[0] === 'listen' ? 'white' : 'ghost'} sm" data-act="${d[0] === 'speak' ? 'speakrun' : 'drill'}" data-k="${d[0]}">${d[0] === 'speak' ? '5 sentences' : '10 questions'}</button></div></section>`).join('')}
    <section class="tile s12"><h2>Unit checks</h2><p class="small">Twenty mixed questions on the words of one week. 80% passes. A unit opens once you have learned ten of its words.</p><div class="chips">${Array.from({ length: P.learnWeeks }, (_, i) => { const n = weekWords(i + 1).filter(w => learned(w[0])).length; return `<button data-act="unit" data-k="${i + 1}" ${n < 10 ? 'disabled' : ''} class="${isDone('u:' + (i + 1)) ? 'ok' : ''}">${i + 1}. ${esc(weekTheme(i + 1)[0])}</button>`; }).join('')}</div></section></div>
  <div class="bento">${kinds.map(([k, t]) => `<section class="tile"><h2>${t}</h2>${ex.filter(x => x.kind === k).map(x => `<div class="row" style="justify-content:space-between"><span>${esc(x.title)}${isDone('x:' + x.id) ? '<span class="small" style="display:block">Done</span>' : ''}</span><button class="btn ghost sm" data-act="ex" data-k="${esc(x.id)}">Open</button></div>`).join('')}<p class="small end"><a href="#content">Add more</a></p></section>`).join('')}</div>`;
};

function wordRows() {
  const q = ui.q.trim().toLowerCase(), flat = s => s.normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toLowerCase(), fq = flat(q);
  const list = [...P.base, ...P.target].filter(w => (ui.lvl === 'all' || lvl(w) === +ui.lvl)
    && (ui.st === 'all' || (ui.st === 'new' ? !learned(w[0]) && !isBase(w) : ui.st === 'known' ? learned(w[0]) : (S.cards[w[0]]?.[4] || 0) > 1))
    && (!q || w[0].includes(q) || flat(w[1]).includes(fq) || w[2].toLowerCase().includes(q) || flat(noteOf(w[0])?.vi || '').includes(fq)));
  return `<p class="small" style="margin-bottom:10px">${plural(list.length, 'word')}</p>${list.length ? `<div class="rail">${list.slice(0, ui.n).map(w => { const n = noteOf(w[0]), c = S.cards[w[0]], k = learned(w[0]);
    return `<div class="item word">${say(w[0])}<div><b lang="zh">${w[0]}</b><small>${esc(w[1])}</small></div><div>${esc(w[2])}${n ? `<small>${esc(n.vi)}${n.hv ? ' · ' + esc(n.hv) : ''}</small>` : ''}<small>HSK ${lvl(w)}${k ? `, next ${c[0] <= P.t ? 'today' : fmt(c[0])}` : ''}</small></div><button class="btn ghost sm" data-act="know" data-k="${w[0]}">${k ? 'Forget' : 'I know this'}</button></div>`; }).join('')}</div>` : '<p>No words match. Clear the search or change the filters.</p>'}
  ${list.length > ui.n ? '<p style="margin-top:16px"><button class="btn ghost" data-act="more">Show 60 more</button></p>' : ''}`;
}
const seg = (name, cur, opts) => `<div class="chips">${opts.map(([v, t]) => `<button data-act="seg" data-n="${name}" data-k="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div>`;
V.words = () => `<div class="head"><span class="k">Words</span><h1 class="sub">${P.words.length} words up to HSK 3</h1></div>
  <div class="row" style="margin-bottom:18px"><input id="q" type="search" placeholder="Search characters, pinyin or meaning" aria-label="Search words" value="${esc(ui.q)}" style="max-width:340px">${seg('lvl', ui.lvl, [['all', 'All'], ['1', 'HSK 1'], ['2', 'HSK 2'], ['3', 'HSK 3']])}${seg('st', ui.st, [['all', 'Any'], ['new', 'To learn'], ['known', 'Learned'], ['weak', 'Slipping']])}</div><div id="rows">${wordRows()}</div><p class="small" style="margin-top:24px">Word lists: <a href="https://github.com/drkameleon/complete-hsk-vocabulary">Complete HSK Vocabulary</a> (MIT), meanings adapted from CC-CEDICT (CC BY-SA). Meanings were shortened and corrected by hand.</p>`;

const ASKS = ['What should I focus on this week?', 'Explain my weakest words with memory hooks', 'Quiz me on this week’s grammar, one question at a time', 'Write a short dialogue using words I already know', 'I missed a few days. How do I catch up?'];
V.advisor = () => `<div class="head"><span class="k">Advisor</span><h1 class="sub">What your numbers say to do next</h1></div>
  <div class="bento"><section class="tile s5"><span class="k">This week</span><ul class="tips">${insights().map(i => `<li><b>${esc(i[0])}</b><span class="small">${esc(i[1])}</span></li>`).join('')}</ul>
    <label class="end">About you (the advisor reads this)<textarea id="about" rows="4" placeholder="For example: I speak English at home, tones are hard for me, I mix up 才 and 就, I have class on Tuesdays.">${esc(S.set.about)}</textarea></label>
    <label>Explain things in<select id="lang">${[...new Set(['English and ' + S.set.native, 'English', S.set.native])].filter(x => x !== 'English and English').map(x => `<option ${S.set.lang === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></section>
  <section class="tile s7"><span class="k">Ask</span>${ui.chat.length ? `<div class="chat" id="chat">${ui.chat.map(m => `<p class="${m.role === 'user' ? 'me' : ''}">${esc(m.content)}</p>`).join('')}</div>` : ''}
    ${ui.chat.length ? '' : `<div class="chips">${ASKS.map((a, i) => `<button data-act="ask" data-k="${i}" ${sample || SOLO ? '' : 'disabled'}>${a}</button>`).join('')}</div>`}
    <form id="askf" class="end" style="display:grid;gap:10px"><textarea id="askt" data-draft="ask" rows="3" aria-label="Your question" placeholder="Ask about a word, a grammar point or your plan">${esc(ui.drafts.ask || '')}</textarea><div class="row"><button class="btn sm" ${(sample || SOLO) && ui.busy !== 'ask' ? '' : 'disabled'}>${SOLO ? 'Copy question' : ui.busy === 'ask' ? 'Thinking…' : 'Ask'}</button>${ui.chat.length ? '<button type="button" class="btn ghost sm" data-act="clear">New chat</button>' : ''}</div>
    ${SOLO ? '<p class="small">This copies your question together with your progress numbers. Paste it into any AI chat to get advice that fits your plan.</p>' : sample ? '' : '<p class="small">Chat works when this page is open in Claude. The advice on this page works everywhere.</p>'}</form></section></div>`;

/* ---------- content packs ---------- */
const KINDS = {
  notes: { name: 'Word notes', why: 'A meaning in your language and an example sentence for each word. Shown on every flashcard.', per: true },
  reading: { name: 'Reading', why: 'Two short texts that reuse this week’s words, with questions.', per: true },
  dialogue: { name: 'Listening dialogue', why: 'Two dialogues to play line by line, with questions.', per: true },
  grammar: { name: 'Extra grammar', why: 'Points beyond the 22 built in. They join the weekly plan.', per: false },
  mock: { name: 'Mock exam', why: 'Thirty questions across listening, reading and writing order.', per: false }
};
const packWeek = () => Math.min(ui.week || Math.min(P.week, P.learnWeeks), P.learnWeeks);
const has = (k, w) => k === 'notes' ? weekWords(w).filter(x => noteOf(x[0])).length : Object.values(S.packs).filter(p => (k === 'grammar' ? p.type === k : p.kind === k) && (!KINDS[k].per || p.week === w)).reduce((a, p) => a + p.items.length, 0);
function prompt(k, w, words = weekWords(w)) {
  const list = words.map(x => `${x[0]} (${x[1]}: ${x[2]})`).join('\n'), ver = S.set.track === 'new' ? 'HSK 3.0 (2025 syllabus)' : 'HSK 2.0';
  const rules = 'Return only valid JSON: no comments, no text before or after. Use simplified characters, pinyin with tone marks, and Chinese punctuation inside Chinese sentences.';
  const known = `Vocabulary limit: words from ${ver} levels 1 to 3 only.`;
  const exShape = (kind, line) => `{"type":"exercise","items":[{"kind":"${kind}","title":"中文标题 (English title)","lines":[${line}],"qs":[{"q":"question in Chinese","options":["A","B","C"],"answer":0,"why":"short explanation in English"}]}]}`;
  const nat = S.set.native, viet = nat === 'Vietnamese';
  if (k === 'notes') return `You are a Mandarin teacher for a ${nat} speaker preparing for ${ver} level 3.\nFor each word below, give the everyday meaning at this level.\n- vi: ${nat} meaning, 1 to 5 words\n${viet ? '- hv: the Hán Việt reading of the characters. Use "" if there is no accepted reading. Do not guess.\n' : ''}- zh, py, en: one natural example of 6 to 14 characters, its pinyin and its English translation. ${known}\n- hook: one short memory hint in English.${viet ? ' Use the Hán Việt link when it helps, and warn when the Vietnamese cognate has a different meaning.' : ''}\n${rules}\nFormat: ${viet ? '{"type":"notes","items":[{"h":"结婚","vi":"kết hôn","hv":"kết hôn","zh":"他们明年结婚。","py":"Tāmen míngnián jiéhūn.","en":"They will get married next year.","hook":"Same word as Vietnamese kết hôn."}]}' : `{"type":"notes","items":[{"h":"结婚","vi":"meaning in ${nat}","zh":"他们明年结婚。","py":"Tāmen míngnián jiéhūn.","en":"They will get married next year.","hook":"结 is to tie: two people tie the knot."}]}`}\n\nWords:\n${list}`;
  if (k === 'reading') return `Write two short Chinese readings for a level 3 ${ver} learner, 120 to 180 characters each: one everyday story and one notice, message or email. The situation is “${weekTheme(w)[0]}”. Use at least 12 of the target words in each, and these patterns once each: ${weekGrammar(w).map(g => g.pat).join('; ')}. ${known}\nPut one sentence in each entry of "lines". Add 4 questions to each text with 3 options. "answer" is the position of the right option, counting from 0. Vary it.\n${rules}\nFormat: ${exShape('reading', '{"zh":"…","py":"…","en":"…"}')}\n\nTarget words:\n${list}`;
  if (k === 'dialogue') return `Write two natural spoken Chinese dialogues for level 3 ${ver} listening practice, 8 to 12 turns each, two speakers, both about “${weekTheme(w)[0]}”. After them the learner should be able to: ${weekTheme(w)[1].toLowerCase()}. Use at least 12 of the target words in each, and these patterns once each: ${weekGrammar(w).map(g => g.pat).join('; ')}. ${known}\n"s" is the speaker’s name in Chinese. Add 4 questions to each with 3 options. "answer" is the position of the right option, counting from 0. Vary it. Ask about purpose, place, time and attitude, as the exam does.\n${rules}\nFormat: ${exShape('dialogue', '{"s":"小月","zh":"…","py":"…","en":"…"}')}\n\nTarget words:\n${list}`;
  if (k === 'grammar') return `List grammar points needed for ${ver} level 3 that are NOT in this list: ${allGrammar().map(g => g.t).join('; ')}.\nGive 11 to 22 points, easiest first. For each: t = name, use = when to use it in one or two plain English sentences, including the mistake ${S.set.native} speakers often make, pat = pattern, zh / py / en = one example. ${known}\n${rules}\nFormat: {"type":"grammar","items":[{"t":"…","use":"…","pat":"…","zh":"…","py":"…","en":"…"}]}`;
  return `Write an original 30-question mock in the style of ${ver} level 3. Do not copy published exam papers. ${known}\nQuestions 1 to 12, listening: put the Chinese to be read aloud in "audio" and the question in "q".\nQuestions 13 to 24, reading: fill the blank, match the reply, short passage (put the passage inside "q").\nQuestions 25 to 30, writing: options are three word orders of one sentence and only one is correct.\nEach has 3 options. "answer" is the position of the right option, counting from 0. Spread the answers evenly. "why" explains the answer in one English sentence.\n${rules}\nFormat: {"type":"exercise","items":[{"kind":"mock","title":"Mock exam ${has('mock') + 1}","lines":[],"qs":[{"audio":"…","q":"…","options":["…","…","…"],"answer":2,"why":"…"}]}]}`;
}
function parsePack(text) {
  let o = text;
  if (typeof text === 'string') { const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b < a) throw Error('No JSON found. Paste the whole answer, from the first { to the last }.'); try { o = JSON.parse(text.slice(a, b + 1)); } catch (e) { throw Error('The JSON is broken (' + e.message + '). Ask for it again, or in two halves.'); } }
  const str = (x, ...k) => x && k.every(f => typeof x[f] === 'string' && x[f].trim());
  const ok = { notes: x => str(x, 'h', 'vi', 'zh'), grammar: x => str(x, 't', 'use', 'pat', 'zh', 'en'),
    exercise: x => str(x, 'kind', 'title') && ['reading', 'dialogue', 'mock'].includes(x.kind) && Array.isArray(x.lines ||= []) && x.lines.every(l => str(l, 'zh')) && Array.isArray(x.qs) && x.qs.length && x.qs.every(q => str(q, 'q') && Array.isArray(q.options) && q.options.length > 1 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length) };
  if (!o || !ok[o.type] || !Array.isArray(o.items)) throw Error('This needs "type" set to notes, grammar or exercise, and an "items" list.');
  const items = o.items.filter(ok[o.type]);
  if (!items.length) throw Error('None of the items have the required fields. Check them against the prompt’s format line.');
  return { type: o.type, items, skipped: o.items.length - items.length };
}
function addPack(p, week) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  S.packs[id] = { t: Date.now(), type: p.type, kind: p.items[0].kind || p.type, week, items: p.items }; save('pack-' + id);
  return p.items.length;
}
const NEED = [
  ['Exam date and version', 'Your registration page or test center. Set both on the Plan page.', 'Changes the word list and the daily pace', () => S.set.started],
  ['A few lines about you', 'Languages, weak points, class times. Write it on the Advisor page.', 'Lets the advisor give specific advice', () => !!S.set.about.trim()],
  ['Word notes for every week', 'Prompt 1 below, once a week or all at once.', 'Meanings in your language, examples', () => Array.from({ length: P.learnWeeks }, (_, i) => i + 1).every(w => has('notes', w) >= weekWords(w).length * .9)],
  ['Readings and dialogues', 'Prompts 2 and 3 below, one of each a week.', 'Reading speed and listening in context', () => has('reading', packWeek()) > 0 && has('dialogue', packWeek()) > 0],
  ['Three mock exams', 'Prompt 5 below, ready before the last two weeks.', 'Timing and exam habits', () => has('mock') >= 3],
  ['An official sample paper', 'Free on chinesetest.cn. Sit it on paper and tell the advisor your section scores.', 'The only true check of exam format', () => isDone('n:paper')],
  ['Your textbook’s lesson order', 'Optional. Type the lesson topics into “About you”.', 'Keeps advice in step with your class', () => isDone('n:book')]
];
V.content = () => {
  const w = packWeek();
  return `<div class="head"><span class="k">Content</span><h1 class="sub">What the app needs from you</h1><p class="dek">All ${P.words.length} words, 22 grammar points and three starter exercises are already in. These seven things make it yours.</p></div>
  <div class="rail" style="margin-bottom:44px">${NEED.map((n, i) => `<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><b style="font-weight:600">${n[0]}</b><p>${n[1]}</p><p class="small">${n[2]}</p></div>${i > 4 ? `<button class="btn ghost sm" data-act="need" data-k="${i === 5 ? 'n:paper' : 'n:book'}">${n[3]() ? 'Done' : 'Mark done'}</button>` : `<span class="chips"><span class="${n[3]() ? 'ok' : ''}">${n[3]() ? 'Ready' : 'Needed'}</span></span>`}</div>`).join('')}</div>
  <h2 style="margin-bottom:8px">Prompts</h2><p class="dek" style="margin-bottom:18px">Copy one into any AI chat and paste the answer below${sample ? ', or let Claude make it here' : ''}. Weekly prompts already contain that week’s words.</p>
  <label style="max-width:260px;margin-bottom:16px">Week<select id="week">${Array.from({ length: P.learnWeeks }, (_, i) => `<option value="${i + 1}" ${w === i + 1 ? 'selected' : ''}>${i + 1}. ${esc(weekTheme(i + 1)[0])}: ${has('notes', i + 1)} of ${weekWords(i + 1).length} notes</option>`).join('')}</select></label>
  <div class="bento">${Object.entries(KINDS).map(([k, d], i) => `<section class="tile s6"><h2>${i + 1}. ${d.name}</h2><p>${d.why}</p><p class="small">${d.per ? `Week ${w}: ` : ''}${k === 'notes' ? `${has(k, w)} of ${weekWords(w).length} words` : `${has(k, w)} added`}</p><details><summary style="cursor:pointer" class="small">Read the prompt</summary><pre style="margin-top:10px">${esc(prompt(k, w))}</pre></details><div class="row end"><button class="btn ${sample ? 'ghost ' : ''}sm" data-act="copyp" data-k="${k}">Copy prompt</button>${sample ? `<button class="btn sm" data-act="make" data-k="${k}" ${ui.busy ? 'disabled' : ''}>${ui.busy === k ? esc(ui.prog || 'Making…') : 'Make it here'}</button>` : ''}</div></section>`).join('')}
  <section class="tile s6"><h2>Paste an answer</h2><label>JSON from any of the prompts<textarea id="paste" data-draft="paste" rows="6" spellcheck="false">${esc(ui.drafts.paste || '')}</textarea></label><p id="pmsg" class="small" role="status">${esc(ui.pmsg || 'It is checked before anything is added.')}</p><div class="end"><button class="btn sm" data-act="import">Check and add</button></div></section></div>
  ${Object.keys(S.packs).length ? `<h2 style="margin:44px 0 16px">Added so far</h2><div class="rail">${Object.entries(S.packs).filter(([, p]) => p.items.length).sort((a, b) => b[1].t - a[1].t).map(([id, p]) => `<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div><b style="font-weight:600">${esc(KINDS[p.kind]?.name || p.kind)}</b><p class="small">${plural(p.items.length, 'item')}${p.week ? `, week ${esc(p.week)}` : ''}</p></div><button class="btn ghost sm" data-act="delp" data-k="${id}">Remove</button></div>`).join('')}</div>` : ''}`;
};

function render() {
  plan();
  const f = document.activeElement?.id, open = view === 'plan' ? [...document.querySelectorAll('.rail details')].map(d => d.open) : [];
  $('#main').innerHTML = V[view]();
  if (view === 'plan' && render.v === 'plan') document.querySelectorAll('.rail details').forEach((d, i) => { if (i in open) d.open = open[i]; });
  render.v = view;
  document.querySelectorAll('#tabs a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + view) );
  document.querySelectorAll('#tabs a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
  document.body.classList.toggle('setup', view === 'setup');
  $('.brand b').textContent = S.set.name ? S.set.name + '’s HSK 3' : 'HSK 3';
  $('#navsub').textContent = `week ${P.week} of ${P.weeks}`;
  const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight;
  if (f && $('#' + f)) $('#' + f).focus({ preventScroll: true });
}
const route = () => { const v = location.hash.slice(1); view = SOLO && !S.set.started ? 'setup' : V[v] && v !== 'setup' ? v : 'today'; ui.reset = false; render(); scrollTo(0, 0); };

/* ---------- player: flashcards, drills, exercises ---------- */
const dlg = $('#player');
let R = null;
const frame = (i, n, body, extra = '') => { dlg.innerHTML = `<div class="top"><button class="btn ghost sm" data-act="close">Close</button><div class="bar"><i style="width:${n ? i / n * 100 : 100}%"></i></div>${extra}<span class="small">${Math.min(i + 1, n)} / ${n}</span></div>${body}`; if (!dlg.open) dlg.showModal(); };
function study(extra) {
  plan(); if (!S.set.started) { location.hash = '#plan'; toast('Choose your dates first'); return; }
  const news = P.left.slice(0, P.newToday), rev = shuffle(P.reviews);
  let q = []; const gap = news.length ? Math.max(1, Math.floor(rev.length / news.length)) : 1;   // mix new words between reviews
  while (rev.length || news.length) { q.push(...rev.splice(0, gap)); if (news.length) q.push(news.shift()); }
  if (extra || !q.length) q = P.left.slice(0, 10);
  if (!q.length) { toast('Every word is learned and nothing is due'); return; }
  R = { mode: 'cards', q, i: 0, seen: new Set(), undo: null, shown: false, n: 0, r: 0, ok: 0 }; card();
}
function card() {
  if (R.i >= R.q.length) { const { n, r, ok } = R; return finish('Session done', `${plural(n, 'new word')}, ${plural(r, 'review')}${r ? `, ${Math.round(ok / r * 100)}% remembered` : ''}.`); }
  const w = R.q[R.i], isNew = !learned(w[0]) && !isBase(w), n = noteOf(w[0]), c = seed(w), show = R.shown || isNew; R.isNew = isNew;
  frame(R.i, R.q.length, `<div class="face"><span class="k">${isNew ? 'New word' : learned(w[0]) ? 'Review' : 'Quick check'}</span><div class="big ${w[0].length > 3 ? 'long' : ''}" lang="zh">${w[0]}</div>
    ${show ? `<div class="py">${esc(w[1])}</div><div class="en">${esc(w[2])}</div>${n ? `<div>${esc(n.vi)}${n.hv ? ` <span class="small">Hán Việt: ${esc(n.hv)}</span>` : ''}</div><div class="ex"><p class="zh" lang="zh">${esc(n.zh)}</p><p class="small">${esc(n.py)}<br>${esc(n.en)}</p>${n.hook ? `<p class="small" style="margin-top:8px">${esc(n.hook)}</p>` : ''}</div>` : ''}<div class="row">${say(w[0])}${n ? `<button class="btn ghost sm" data-say="${esc(n.zh)}">Play sentence</button>` : ''}</div>` : '<p class="small">Say it aloud, then check.</p>'}</div>
    ${show ? `<div class="grades">${['Again', 'Hard', 'Good', 'Easy'].map((g, i) => `<button class="btn ${i === 2 ? '' : 'ghost'}" data-act="grade" data-k="${i}">${g}<small>${span(next(c, i))}</small></button>`).join('')}</div>` : '<button class="btn" style="width:100%" data-act="show">Show answer</button>'}
    <p class="small" style="margin-top:12px;text-align:center">${show ? 'Keys 1 to 4' : 'Space to show'}</p>`, R.undo ? '<button class="btn ghost sm" data-act="undo">Undo</button>' : '');
  if (show && voice) speak(w[0]);
}
function grade(g) {
  const w = R.q[R.i], h = w[0], prev = S.cards[h], first = !R.seen.has(h), d = {};
  setCard(h, next(seed(w), g)); R.seen.add(h);
  if (first) { if (R.isNew) d.n = 1; else { d.r = 1; if (g) d.ok = 1; } for (const k in d) R[k] += d[k]; bump(d); }
  if (g === 0) R.q.splice(Math.min(R.q.length, R.i + 4), 0, w);
  R.undo = { h, prev, d, first, g, at: R.i }; R.i++; R.shown = false; card();
}
function undo() {
  const u = R.undo; if (!u) return;
  if (u.g === 0) R.q.splice(R.q.indexOf(R.q[u.at], u.at + 1), 1);
  setCard(u.h, u.prev ? [...u.prev.slice(0, 5), Date.now()] : [0, 0, 2.4, 0, 0, Date.now()]);
  if (u.first) { R.seen.delete(u.h); const l = S.log[today()]; for (const k in u.d) { l[k] -= u.d[k]; R[k] -= u.d[k]; } save('log'); }
  R.i = u.at; R.undo = null; R.shown = true; card();
}
const TONES = ['āáǎà', 'ēéěè', 'īíǐì', 'ōóǒò', 'ūúǔù', 'ǖǘǚǜ'];
function wrongTones(py) {
  const out = new Set(), marks = [...py].map((c, i) => [TONES.findIndex(t => t.includes(c)), i]).filter(m => m[0] >= 0);
  for (let k = 0; k < 60 && out.size < 3 && marks.length; k++) { const a = [...py]; for (const [t, i] of marks) if (marks.length === 1 || Math.random() < .6) a[i] = TONES[t][Math.random() * 4 | 0]; const s = a.join(''); if (s !== py) out.add(s); }
  return [...out];
}
function drill(kind, unit) {
  plan(); const heard = voice || tts;
  if (kind === 'listen' && !heard) return toast('No Chinese voice on this device. Add one in your system speech settings.');
  if (kind === 'unit') unit = +unit || Math.min(P.week, P.learnWeeks);
  const known = P.words.filter(w => learned(w[0]) || isBase(w)), from = unit ? weekWords(unit).filter(w => learned(w[0])) : known;
  if (unit && from.length < 10) return toast('Learn at least ten words of this unit first');
  const kinds = kind === 'unit' ? ['mean', 'tone', ...(heard ? ['listen'] : [])] : [kind], tonal = w => wrongTones(w[1]).length === 3;
  const qs = shuffle(from.filter(w => kind !== 'tone' || tonal(w))).slice(0, unit ? 20 : 10).map((w, i) => {
    let k = kinds[i % kinds.length], opts; if (k === 'tone' && !tonal(w)) k = 'mean';
    if (k === 'tone') opts = shuffle([w[1], ...wrongTones(w[1])]);
    else { const f = k === 'listen' ? 0 : 2, near = shuffle(known.filter(x => x[f] !== w[f] && x[1] !== w[1])).sort((a, b) => Math.abs(a[0].length - w[0].length) - Math.abs(b[0].length - w[0].length)); opts = shuffle([w[f], ...near.slice(0, 3).map(x => x[f])]); }
    return { w, q: k === 'listen' ? '' : w[0], big: true, audio: k === 'listen' ? w[0] : '', options: opts, answer: opts.indexOf(k === 'tone' ? w[1] : k === 'listen' ? w[0] : w[2]), why: `${w[0]}  ${w[1]}  ${w[2]}` };
  });
  R = { mode: 'quiz', kind, unit, qs, i: 0, right: 0, picked: null }; quiz();
}

/* Speaking: hear it, say it, and where the browser can listen, see which characters it heard. */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function speakRun() {
  plan(); const w = Math.min(P.week, P.learnWeeks), n = Object.values(S.packs).filter(p => p.type === 'notes').flatMap(p => p.items).filter(x => learned(x.h));
  const g = Array.from({ length: w }, (_, i) => weekGrammar(i + 1)).flat(), ex = exercises().filter(x => x.kind !== 'mock').flatMap(x => x.lines).filter(l => l.py && l.en && l.zh.length < 20);
  R = { mode: 'speak', q: shuffle([...shuffle(n).slice(0, 10), ...g.slice(-6), ...shuffle(ex).slice(0, 5)]).slice(0, 5), i: 0, heard: null }; speakCard(); speak(R.q[0].zh);
}
function heardMarks(zh, heard) {                      // longest common subsequence marks the characters that came through
  const a = [...zh], b = [...heard], m = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length; i--;) for (let j = b.length; j--;) m[i][j] = a[i] === b[j] ? m[i + 1][j + 1] + 1 : Math.max(m[i + 1][j], m[i][j + 1]);
  const ok = a.map(() => false); for (let i = 0, j = 0; i < a.length && j < b.length;) a[i] === b[j] ? (ok[i++] = true, j++) : m[i + 1][j] >= m[i][j + 1] ? i++ : j++;
  return a.map((c, i) => [c, ok[i] || !/\p{Script=Han}/u.test(c)]);
}
function speakCard() {
  if (R.i >= R.q.length) return finish('Speaking done', 'Five sentences aloud. Tomorrow’s will be different.');
  const x = R.q[R.i], mic = SR && !ui.nomic, m = R.heard === null ? null : heardMarks(x.zh, R.heard);
  frame(R.i, R.q.length, `<div class="face"><p class="zh" lang="zh" style="font-size:30px">${m ? m.map(([c, ok]) => ok ? esc(c) : `<span class="bad">${esc(c)}</span>`).join('') : esc(x.zh)}</p><p class="py">${esc(x.py)}</p><p class="small">${esc(x.en)}</p>
    <div class="row">${say(x.zh)}${mic ? `<button class="btn ${m ? 'ghost' : ''}" data-act="rec" ${R.rec ? 'disabled' : ''}>${R.rec ? 'Listening…' : m ? 'Try again' : 'Record me'}</button>` : ''}</div>
    <p class="small" role="status">${m ? (m.every(z => z[1]) ? 'Every character came through.' : 'Red characters did not come through. A word that sounds the same can also cause this.') : mic ? 'Listen, then say it at the same speed.' : 'Listen, repeat it aloud twice, then continue.'}</p></div>
    <button class="btn ${mic && !m ? 'ghost' : ''}" style="width:100%" data-act="spoke">${mic ? 'Continue' : 'I said it'}</button>`);
}
function record() {
  window.speechSynthesis?.cancel?.(); const run = R, rec = new SR(); rec.lang = 'zh-CN'; rec.interimResults = false; run.rec = rec; speakCard();
  rec.onresult = e => { if (R === run) run.heard = e.results[0][0].transcript; };
  rec.onerror = e => { if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) { ui.nomic = true; toast('The microphone is not available here. Repeat aloud and continue.'); } else if (e.error !== 'aborted') toast('I did not catch that. Try once more.'); };
  rec.onend = () => { if (R === run) { run.rec = null; speakCard(); } };
  try { rec.start(); } catch { run.rec = null; ui.nomic = true; speakCard(); }
}
function openEx(id) {
  const x = exercises().find(e => e.id === id); if (!x) return;
  R = { mode: 'quiz', kind: x.kind, x, qs: x.qs, i: 0, right: 0, picked: null, text: x.kind !== 'dialogue', help: false, miss: [] };
  x.lines.length ? lines() : quiz();
}
function lines() {
  const x = R.x;
  frame(0, R.qs.length, `<h2>${esc(x.title)}</h2><div class="row" style="margin:14px 0">${x.kind === 'dialogue' ? `<button class="btn ghost sm" data-act="text">${R.text ? 'Hide text' : 'Show text'}</button>` : ''}<button class="btn ghost sm" data-act="help">${R.help ? 'Hide pinyin and English' : 'Show pinyin and English'}</button></div>
  ${x.kind === 'dialogue' && !R.text ? '<p class="small">Listen to each line first, then show the text.</p>' : ''}
  ${x.lines.map(l => `<div class="line">${say(l.zh)}<div>${l.s ? `<span class="small">${esc(l.s)}</span>` : ''}${R.text ? `<p class="zh" lang="zh">${esc(l.zh)}</p>` : '<p class="zh" aria-hidden="true">· · ·</p>'}${R.help ? `<p class="small">${esc(l.py)}<br>${esc(l.en)}</p>` : ''}</div></div>`).join('')}
  <button class="btn" style="width:100%;margin-top:16px" data-act="toq">Answer ${plural(R.qs.length, 'question')}</button>`);
}
function quiz() {
  if (R.i >= R.qs.length) {
    if (R.x) { markDone('x:' + R.x.id); bump({ [{ reading: 'rd', dialogue: 'dl', mock: 'mk' }[R.kind]]: 1 }); }
    if (!R.x && !R.unit) bump({ ['d_' + R.kind]: 1 });
    if (R.unit) { const pass = R.right / R.qs.length >= .8; bump({ ck: 1 }); if (pass) markDone('u:' + R.unit); return finish(pass ? `Unit ${R.unit} passed` : `${R.right} of ${R.qs.length} right`, pass ? `${R.right} of ${R.qs.length} right.` : 'You need 80%. The words you missed are back in today’s reviews, so try again after them.'); }
    return finish(`${R.right} of ${R.qs.length} right`, R.x ? 'Marked as done. Open it again any time.' : R.right === R.qs.length ? 'All correct.' : 'The ones you missed are back in today’s reviews.');
  }
  const q = R.qs[R.i], p = R.picked;
  frame(R.i, R.qs.length, `<div class="face" style="min-height:300px">${q.audio ? `<button class="btn" data-say="${esc(q.audio)}">${SPK} Play</button>` : ''}${q.q ? (q.big ? `<div class="big ${q.q.length > 3 ? 'long' : ''}" lang="zh">${esc(q.q)}</div>` : `<h3 lang="zh" style="font-weight:500;line-height:1.5;white-space:pre-wrap">${esc(q.q)}</h3>`) : ''}
  <div class="opts" lang="zh">${q.options.map((o, i) => `<button data-act="pick" data-k="${i}" ${p === null ? '' : 'disabled'} class="${p === null ? '' : i === q.answer ? 'yes' : i === p ? 'no' : ''}">${esc(o)}</button>`).join('')}</div>
  ${p === null ? '' : `<p style="margin-top:8px"><b>${p === q.answer ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why)}</p>`}</div>
  ${p === null ? '' : '<button class="btn" style="width:100%;margin-top:14px" data-act="nextq">Continue</button>'}`);
  if (q.audio && p === null) speak(q.audio);
}
function pick(i) {
  if (R.picked !== null) return; const q = R.qs[R.i], ok = i === q.answer; R.picked = i; if (ok) R.right++;
  bump({ q: 1, qok: ok ? 1 : 0, lis: q.audio || R.kind === 'dialogue' ? 1 : 0 });
  if (!ok && q.w) { const c = seed(q.w); setCard(q.w[0], [P.t, Math.min(c[1], 2), c[2], Math.max(1, c[3]), c[4] + 1, Date.now()]); }
  quiz();
}
function finish(t, s) { dlg.innerHTML = `<div class="face"><h2 style="font-size:40px">${t}</h2><p>${s}</p><div class="row" style="margin-top:14px"><button class="btn" data-act="close">Back</button></div></div>`; R = { mode: 'end' }; flush(); }
dlg.addEventListener('close', () => { R?.rec?.abort?.(); R = null; window.speechSynthesis?.cancel?.(); render(); });

/* ---------- advisor and generation ---------- */
const errText = e => ({ not_granted: 'You have not allowed this page to use Claude.', rate_limited: 'Claude is busy or your limit is reached. Try again in a few minutes.' })[e?.code] || 'Something went wrong. Try again.';
function brief() {
  const w = weekWords(P.week).map(x => x[0]).join('、'), r = last(7, 'r');
  return `You are a warm, direct HSK coach inside a study app. Explain in ${S.set.lang}. Always give Chinese with pinyin and a translation. Use plain text: no markdown, no tables, no asterisks. Keep answers under 180 words unless asked for more. Base advice on the data below, and say so when it is too thin to judge. When quizzing, ask one question and wait. Do not state exam rules or dates as fact; send the learner to chinesetest.cn for those.
Learner data:
Goal: HSK 3 (${S.set.track === 'new' ? 'HSK 3.0' : 'HSK 2.0'}) on ${iso(P.exam)}, ${P.exam - P.t} days away. Week ${P.week} of ${P.weeks}, unit “${weekTheme(P.week)[0]}”. Plan started: ${S.set.started}.
Words: ${P.target.length - P.left.length} of ${P.target.length} new words learned. Required pace ${P.pace} a day, ${S.set.minutes} minutes a day, rest days: ${S.set.rest.map(i => DAYS[i]).join(', ') || 'none'}.
Today: ${P.newToday} new and ${P.reviews.length} reviews left. Last 7 days: ${last(7, 'n')} new, ${r} reviews, recall ${r ? Math.round(last(7, 'ok') / r * 100) + '%' : 'unknown'}, ${last(7, 'lis')} listening questions, ${last(7, 'sp')} sentences spoken.
Slipping words: ${weakWords(12).map(x => `${x[0]} (${S.cards[x[0]][4]} misses)`).join(', ') || 'none yet'}.
This week’s words: ${w || 'none, revision weeks'}.
This week’s grammar: ${weekGrammar(Math.min(P.week, P.learnWeeks)).map(g => g.t).join('; ')}.
Weak skills: ${S.set.weak.map(x => WEAK[x]).join(', ') || 'not given'}. Name: ${S.set.name || 'not given'}.
About the learner: ${S.set.about || 'not given'}.`;
}
async function ask(t) {
  t = t.trim(); if (!t) return;
  if (SOLO) return copy(brief() + '\n\nLearner says: ' + t);
  if (!sample || ui.busy) return;
  ui.chat.push({ role: 'user', content: t }); ui.drafts.ask = ''; ui.busy = 'ask';
  const hist = ui.chat.slice(-12); while (hist[0].role !== 'user') hist.shift();
  const msgs = hist.map((m, i) => i ? m : { role: 'user', content: brief() + '\n\nLearner says: ' + m.content });
  const a = { role: 'assistant', content: 'Thinking…' }; ui.chat.push(a); render();
  try { const r = await sample(msgs, { cache: false, onText: ({ text }) => { a.content = text; const p = $('#chat p:last-child'); if (p) { p.textContent = text; p.parentNode.scrollTop = 1e6; } } }); a.content = r.text; }
  catch (e) { ui.chat.splice(-2); ui.drafts.ask = t; toast(errText(e)); }
  ui.busy = ''; if (view === 'advisor') render();
}
async function make(k) {
  if (ui.busy || !sample) return; const w = packWeek(), per = KINDS[k].per; ui.busy = k; ui.prog = 'Making…'; render(); let n = 0;
  try {
    const jobs = [];
    if (k === 'notes') { const todo = weekWords(w).filter(x => !noteOf(x[0])); for (let i = 0; i < todo.length; i += 16) jobs.push(todo.slice(i, i + 16)); if (!jobs.length) toast('Every word this week has notes'); } else jobs.push(undefined);
    for (const [i, j] of jobs.entries()) { ui.prog = jobs.length > 1 ? `Part ${i + 1} of ${jobs.length}` : 'Making…'; if (view === 'content') render(); n += addPack(parsePack(await sample.json(prompt(k, w, j))), per ? w : 0); }
    if (n) toast(`${plural(n, 'item')} added`);
  } catch (e) { toast((n ? `${n} added, then it stopped. ` : '') + (e?.code ? errText(e) : e.message)); }
  ui.busy = ''; if (view === 'content') render();
}
const CAL = 'Google Calendar';
const calCall = async (tool, input) => (await mcp.callTool(CAL, tool, input)).payload;
async function remind(remove) {
  if (ui.busy) return; ui.busy = 'remind'; render();
  try {
    const old = S.set.event;
    if (old?.id) { await calCall('delete_event', { eventId: old.id, notificationLevel: 'NONE' }); setSet({ event: null }); }
    if (!remove) { let p = await calCall('create_event', eventData()); if (typeof p === 'string') try { p = JSON.parse(p); } catch { /* keep text */ } setSet({ event: { id: p?.id || p?.event?.id || p?.eventId || '', time: S.set.time } }); }
    toast(remove ? (old?.id ? 'Reminder removed' : 'Delete the event in Google Calendar') : old && !old.id ? 'Added. Delete the older event in Google Calendar.' : 'Reminder added to your calendar');
    if (remove) setSet({ event: null });
  } catch (e) { toast(e?.code === 'server_not_connected' ? 'Connect Google Calendar in Claude first.' : 'Google Calendar did not accept it. Check the calendar before you retry.'); }
  ui.busy = ''; render();
}
const setSet = o => { S.set = { ...S.set, ...o, t: Date.now() }; save('set'); };

/* ---------- events ---------- */
const A = {
  study: () => study(S.set.started && !P.newToday && !P.reviews.length), close: () => dlg.close(), show: () => { R.shown = true; card(); }, grade: k => grade(+k), undo,
  drill: k => drill(k), unit: k => drill('unit', k), ex: openEx, speakrun: speakRun, rec: record, spoke: () => { R.rec?.abort(); R.rec = null; R.i++; R.heard = null; bump({ sp: 1 }); speakCard(); if (R.mode === 'speak') speak(R.q[R.i].zh); },
  gopen: () => $('#gram')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), text: () => { R.text = !R.text; lines(); }, help: () => { R.help = !R.help; if (R.help) R.text = true; lines(); }, toq: quiz, pick: k => pick(+k), nextq: () => { R.i++; R.picked = null; quiz(); },
  rest: k => { const i = +k, r = S.set.rest; if (!r.includes(i) && r.length > 4) return toast('Keep at least two study days'); setSet({ rest: r.includes(i) ? r.filter(x => x !== i) : [...r, i] }); render(); },
  weak: k => { const w = S.set.weak; setSet({ weak: w.includes(k) ? w.filter(x => x !== k) : [...w, k] }); render(); },
  begin: () => { setSet({ started: true }); docNames().forEach(n => dirty.add(n)); toast('Plan started'); if (location.hash === '#today' || !location.hash) route(); else location.hash = '#today'; },
  ics: () => { download('hsk-study.ics', icsFile(), 'text/calendar'); toast('Open the file to add it to your calendar'); },
  backup: () => { download(`hsk3-backup-${iso(P.t)}.json`, JSON.stringify({ app: 'hsk3', ...S }), 'application/json'); toast('Backup saved'); }, pickfile: () => $('#restore').click(),
  theme: () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'),
  remind: () => remind(false), unremind: () => remind(true),
  gram: k => { markDone('g:' + k, !isDone('g:' + k)); render(); }, need: k => { markDone(k, !isDone(k)); render(); },
  know: h => { const w = WORDS.find(x => x[0] === h); setCard(h, learned(h) ? [0, 0, 2.4, 0, 0, Date.now()] : [P.t + 7 + Math.random() * 14 | 0, 14, 2.4, 1, 0, Date.now()]); plan(); $('#rows').innerHTML = wordRows(); },
  more: () => { ui.n += 60; $('#rows').innerHTML = wordRows(); }, seg: (k, b) => { ui[b.dataset.n] = k; ui.n = 60; render(); },
  ask: k => ask(ASKS[k]), clear: () => { ui.chat = []; render(); },
  copyp: k => copy(prompt(k, packWeek())), make,
  import: () => { try { const p = parsePack($('#paste').value), n = addPack(p, p.type === 'grammar' || p.items[0].kind === 'mock' ? 0 : packWeek()); ui.drafts.paste = ''; ui.pmsg = `${plural(n, 'item')} added${p.skipped ? `, ${p.skipped} skipped because fields were missing` : ''}.`; } catch (e) { ui.pmsg = e.message; } render(); },
  delp: id => { S.packs[id] = { t: Date.now(), type: S.packs[id].type, kind: S.packs[id].kind, items: [] }; save('pack-' + id); render(); toast('Removed'); },
  reset: () => { if (!ui.reset) { ui.reset = true; return render(); } setSet({ epoch: Date.now() }); prune(); ui.reset = false; docNames().forEach(n => dirty.add(n)); save(); toast('Progress erased. Your content is kept.'); render(); }
};
document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]'); if (s) return void speak(s.dataset.say);
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) { A[b.dataset.act](b.dataset.k, b); }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'askf') ask($('#askt').value); });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.q = e.target.value; ui.n = 60; $('#rows').innerHTML = wordRows(); }
  if (e.target.dataset.draft) { ui.drafts[e.target.dataset.draft] = e.target.value; try { localStorage.setItem(KEY + '-drafts', JSON.stringify(ui.drafts)); } catch { /* optional */ } }
});
document.addEventListener('change', e => {
  const { id, value } = e.target;
  if (id === 'week') { ui.week = +value; render(); }
  if (['about', 'lang', 'time'].includes(id) && (value || id === 'about')) { setSet({ [id]: value }); if (id === 'time') render(); }
  if (id === 'minutes') { setSet({ minutes: Math.min(180, Math.max(10, +value || 40)) }); render(); }
  if (id === 'track') { setSet({ track: value }); render(); }
  if (id === 'name') { setSet({ name: value.trim() }); render(); }
  if (id === 'level') { setSet({ level: value }); render(); }
  if (id === 'native') { setSet({ native: value, lang: value === 'English' ? 'English' : 'English and ' + value }); render(); }
  if (id === 'restore' && e.target.files[0]) restore(e.target.files[0]);
  if ((id === 'start' || id === 'exam') && value) {
    const s = id === 'start' ? value : S.set.start, x = id === 'exam' ? value : S.set.exam;
    if (fromIso(x) - fromIso(s) < 21 || fromIso(x) - fromIso(s) > 400) { toast('Leave between 3 weeks and 13 months before the exam'); return render(); }
    setSet({ [id]: value }); render();
  }
});
document.addEventListener('keydown', e => {
  if (!dlg.open || !R || e.metaKey || e.ctrlKey) return; const btn = e.target.closest('button') && (e.key === ' ' || e.key === 'Enter');
  if (R.mode === 'cards') { const open = R.shown || R.isNew; if (!open && e.key === ' ') { e.preventDefault(); A.show(); } else if (open && '1234'.includes(e.key)) grade(+e.key - 1); else if (e.key === 'z') undo(); }
  else if (R.mode === 'quiz' && !btn) { const n = +e.key; if (R.picked === null && n && $(`[data-act=pick][data-k="${n - 1}"]`)) pick(n - 1); else if (R.picked !== null && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); A.nextq(); } }
});
const setTheme = t => { document.documentElement.dataset.theme = t; $('#theme').textContent = t === 'dark' ? 'Light' : 'Dark'; $('#theme').setAttribute('aria-label', `Switch to ${t === 'dark' ? 'light' : 'dark'} mode`); try { localStorage.setItem(KEY + '-theme', t); } catch { /* optional */ } };
if (SOLO) { let t = 'light'; try { t = localStorage.getItem(KEY + '-theme') === 'dark' ? 'dark' : 'light'; } catch { /* light */ } setTheme(t); }
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return void flush();
  if (sync) try { await pull(); } catch { /* offline: keep the local copy */ }
  if (!dlg.open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) render();
});

(async () => {
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) { S.set = { ...S.set, ...o.set }; for (const k of ['cards', 'log', 'done', 'packs']) S[k] = o[k] || {}; } ui.drafts = JSON.parse(localStorage.getItem(KEY + '-drafts') || '{}'); } catch { /* start fresh */ }
  try { if (SOLO) WORDS = window.HSK_WORDS; else { const r = await fetch('words.json'); if (!r.ok) throw 0; WORDS = await r.json(); } WORDS.forEach((w, i) => RANK.set(w, i)); }
  catch { $('#main').innerHTML = '<h1 class="sub">The word list did not load</h1><p class="dek">Check your connection and reload the page.</p>'; return; }
  route(); connect();
})();
}
