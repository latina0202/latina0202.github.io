{
'use strict';
/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const today = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);   // local day number
const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
const fmt = n => new Date(n * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const wd = n => (n + 3) % 7;                                            // 0 = Monday
const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s);
const toast = t => { const e = $('#toast'); e.textContent = t; try { e.hidePopover(); e.showPopover(); } catch { /* older browser */ } e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3500); };
async function copy(t) {
  try { await navigator.clipboard.writeText(t); }
  catch { const a = document.createElement('textarea'); a.value = t; ($('#player[open]') || document.body).append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return toast('Copy was blocked. Select the text and copy it by hand.'); }
  toast('Copied');
}
const SPK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9.5v5h3.5L13 18V6L8.5 9.5zM16.5 9a4.2 4.2 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>';
const say = t => `<button class="say" data-say="${esc(t)}" aria-label="Play audio">${SPK}</button>`;
const btn = (act, k, text, cls = '') => `<button class="btn sm ${cls}" data-act="${act}" data-k="${esc(k)}">${text}</button>`;

/* ---------- state ----------
   card = [due day, interval, ease, reps, lapses, saved at]. reps 0 means not learned. */
const KEY = 'hsk3-solo';
const S = { set: { exam: iso(today() + 91), name: '' }, cards: {}, log: {}, done: {}, packs: {} };
const objects = o => ['set', 'cards', 'log', 'done', 'packs'].every(k => o?.[k] && typeof o[k] === 'object' && !Array.isArray(o[k]));
let WORDS = [], BY = new Map(), D, ui = { open: '', draft: '' }, view = 'summary', level = 1, part = 'vocab';
function load(o) {
  S.set = { exam: isDate(o.set.exam) ? o.set.exam : S.set.exam, name: String(o.set.name || ''), t: +o.set.t || 0 };
  for (const k of ['cards', 'log', 'done', 'packs']) S[k] = o[k];
  for (const p of Object.values(S.packs)) if (!p.level && !p.gone) {               // material saved by the first version of the app
    p.level = 3; p.title ||= 'Earlier material';
    if (p.type === 'grammar') p.grammar = p.items;
    if (p.type === 'exercise') p.ex = p.items.map(x => ({ ...x, kind: { reading: 'read', dialogue: 'use', mock: 'test' }[x.kind] || 'test' }));
  }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { if (!cloud && !save.warned) toast('This browser is not saving progress. Save a backup before you close.'); save.warned = true; }
  if (cloud) { clearTimeout(save.t); save.t = setTimeout(push, 1500); }
}
/* On a claude.ai page, progress is also kept in the viewer's private storage, one document per part.
   Every write reads and merges first, so two devices never erase each other. */
let cloud = null, downloads = null, tts = null, pushing = false;
const PARTS_SAVED = () => ({ set: S.set, log: S.log, done: S.done, cards: S.cards, ...Object.fromEntries(Object.entries(S.packs).filter(([id]) => !window.HSK_PACKS?.[id] || S.packs[id].gone).map(([id, p]) => ['pack-' + id, p])) });
const sent = {};
function merge(n, o) {
  if (!o || typeof o !== 'object') return;
  if (n === 'set') { if ((o.t || 0) > (S.set.t || 0) && isDate(o.exam)) S.set = o; }
  else if (n === 'log') { for (const d in o) S.log[d] = { ...S.log[d], ...o[d] }; }
  else if (n === 'done') { for (const k in o) S.done[k] = Math.max(S.done[k] || 0, o[k]); }
  else if (n === 'cards') { for (const h in o) if (!S.cards[h] || o[h][5] > S.cards[h][5]) S.cards[h] = o[h]; }
  else if (n.startsWith('pack-')) { const k = n.slice(5); if (!S.packs[k] || (o.t || 0) > (S.packs[k].t || 0)) S.packs[k] = o; }
}
async function push() {
  if (!cloud) return; if (pushing) { push.again = true; return; } pushing = true; push.again = false;
  try {
    for (const n of Object.keys(PARTS_SAVED())) {
      if (JSON.stringify(PARTS_SAVED()[n]) === sent[n]) continue;
      const ref = cloud.doc(n), snap = await ref.get(); if (snap.metadata?.fromCache) throw Error('offline');
      if (snap.exists) merge(n, JSON.parse(snap.data().j));
      const j = JSON.stringify(PARTS_SAVED()[n]); await ref.set({ j }); sent[n] = j;
    }
    status('saved');
  } catch { status('error'); clearTimeout(save.t); save.t = setTimeout(push, 20000); }
  pushing = false; if (push.again) push();
}
function status(s) { ui.sync = s; const e = $('#sync'); if (e) e.textContent = syncText(); }
const syncText = () => ({ saved: 'Progress is saved to your Claude account.', error: 'Progress is saved in this browser. Saving to your Claude account failed.' }[ui.sync] || 'Progress is saved in this browser only.');
const use = async n => { try { return await window.claude?.use?.(n) ?? null; } catch { return null; } };
async function connect() {
  use('downloads').then(x => downloads = x); use('tts').then(x => tts = x);
  const [db, user] = await Promise.all([use('db'), use('user')]), id = await user?.id?.(); if (!db || !id) return;
  const base = 'data/users/' + id;
  try {
    const all = await db.collection(base).get(); if (all.metadata?.fromCache) throw Error('offline');
    all.docs.forEach(d => { try { const j = d.data().j; merge(d.id, JSON.parse(j)); sent[d.id] = j; } catch { /* skip an unreadable part */ } });
  } catch { status('error'); }
  cloud = { doc: n => db.doc(base + '/' + n) }; if (!dlg.open) render(); save();
}
const learned = h => (S.cards[h]?.[3] || 0) > 0;
const isDone = k => (S.done[k] || 0) > 0;
const markDone = k => { S.done[k] = Date.now(); save(); };
const active = d => Object.entries(S.log[d] || {}).some(([k, v]) => k !== 't' && v > 0);
const touch = () => { const l = S.log[today()] ||= {}; l.c = 1; save(); };    // any study counts as checking in
const streak = () => { let d = today(), n = 0; if (!active(d)) d--; while (active(d)) { n++; d--; } return n; };

/* ---------- what each level contains ---------- */
function build() {
  D = { 1: {}, 2: {}, 3: {} };
  const packs = Object.entries(S.packs).filter(([, p]) => D[p.level]);
  BY = new Map(WORDS.map(w => [w[0], w]));
  for (const l of [1, 2, 3]) {
    const mine = packs.filter(([, p]) => p.level === l);
    const units = UNITS[l].map(u => ({ id: String(u), title: THEMES[u], words: WORDS.filter(w => w[5] === u) }));
    for (const [id, p] of mine) if (p.words?.length) units.push({ id: 'p' + id, title: p.title, words: p.words.map(x => { if (!BY.has(x.h)) BY.set(x.h, [x.h, x.py || '', x.en || x.vi, x.vi || x.en, l, 0]); return BY.get(x.h); }) });
    const ex = [...EXERCISES.filter(x => x.l === l), ...mine.flatMap(([id, p]) => (p.ex || []).map((x, i) => ({ ...x, id: id + '-' + i })))];
    D[l] = { units, words: [...new Set(units.flatMap(u => u.words))], use: ex.filter(x => x.kind === 'use'), home: ex.filter(x => x.kind !== 'use'),
      grammar: [...GRAMMAR.filter(g => g.l === l), ...mine.flatMap(([, p]) => p.grammar || [])] };
  }
}
const PARTS = [['vocab', 'Vocab'], ['grammar', 'Grammar'], ['use', 'Use cases'], ['home', 'Homework']];
function count(l, p) {
  const d = D[l];
  if (p === 'vocab') return [d.words.filter(w => learned(w[0])).length, d.words.length];
  if (p === 'grammar') return [d.grammar.filter(g => isDone('g:' + g.t)).length, d.grammar.length];
  if (p === 'use') return [d.use.filter(x => isDone('x:' + x.id)).length, d.use.length];
  return [d.units.filter(u => isDone('w:' + u.id)).length + d.home.filter(x => isDone('x:' + x.id)).length, d.units.length + d.home.length];
}
const percent = l => Math.floor(PARTS.reduce((s, [p]) => { const [a, b] = count(l, p); return s + a / b; }, 0) / 4 * 100);
const due = () => [...BY.values()].filter(w => learned(w[0]) && S.cards[w[0]][0] <= today());
/* One suggestion at a time: reviews first, then the lowest unfinished level, moving across its four parts evenly. */
function nextStep() {
  const r = due().length; if (r) return { act: 'review', k: '', title: `Review ${plural(Math.min(r, 40), 'word')}`, info: 'Before anything new' };
  for (const l of [1, 2, 3]) {
    const p = PARTS.map(([p]) => [p, count(l, p)]).filter(([, [a, b]]) => a < b).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1])[0]?.[0]; if (!p) continue;
    const d = D[l], at = `HSK ${l}`;
    if (p === 'vocab') { const u = d.units.find(u => u.words.some(w => !learned(w[0]))); return { act: 'learn', k: l + '/' + u.id, title: `Learn ${Math.min(10, u.words.filter(w => !learned(w[0])).length)} words`, info: `${at}, ${u.title}` }; }
    if (p === 'grammar') { const g = d.grammar.find(g => !isDone('g:' + g.t)); return { act: 'gram', k: g.t, title: g.t, info: `${at} grammar` }; }
    if (p === 'use') { const x = d.use.find(x => !isDone('x:' + x.id)); return { act: 'ex', k: x.id, title: x.title, info: `${at} use case` }; }
    const u = d.units.find(u => !isDone('w:' + u.id)); if (u) return { act: 'homework', k: l + '/' + u.id, title: u.title, info: `${at} homework` };
    const x = d.home.find(x => !isDone('x:' + x.id)); return { act: 'ex', k: x.id, title: x.title, info: `${at} homework` };
  }
  return null;
}

/* ---------- spaced repetition ---------- */
function next(card, g) {
  let [, ivl, ease, reps, lapses] = card || [0, 0, 2.4, 0, 0];
  const left = fromIso(S.set.exam) - today(), cap = left > 1 ? Math.max(1, Math.floor(left * .6)) : 60;      // every word returns before the test
  if (g === 0) { ease = Math.max(1.5, ease - .2); lapses++; ivl = 0; }
  else if (g === 1) ivl = ivl < 1 ? 1 : ivl === 1 ? 3 : Math.round(ivl * ease);
  else { ease += .1; ivl = ivl < 1 ? 4 : Math.round(ivl * ease * 1.3); }
  ivl = Math.min(ivl, cap); return [today() + ivl, ivl, Math.round(ease * 100) / 100, reps + 1, lapses, Date.now()];
}
const span = c => c[1] < 1 ? 'soon' : c[1] < 30 ? plural(c[1], 'day') : plural(Math.round(c[1] / 30), 'month');

/* ---------- audio ---------- */
let voice = null;
const findVoice = () => { const v = window.speechSynthesis?.getVoices?.() || []; voice = v.find(x => /^zh[-_]CN/i.test(x.lang)) || v.find(x => /^(zh|cmn)/i.test(x.lang) && !/HK|yue/i.test(x.lang)) || null; };
findVoice(); window.speechSynthesis?.addEventListener?.('voiceschanged', findVoice);
const canHear = () => voice || tts;
function speak(t) {
  if (!voice && tts) return tts.speak(t, { language: 'zh', rate: .85 }).catch(e => { if (e?.code === 'not_granted') tts = null; });
  if (!voice) return toast('No Chinese voice on this device. Add one in your system speech settings.');
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = voice.lang; u.rate = .85; speechSynthesis.speak(u);
}

/* ---------- pages ---------- */
const bar = (a, b) => `<span class="bar"><i style="width:${b ? a / b * 100 : 0}%"></i></span>`;
function summary() {
  const t = today(), left = fromIso(S.set.exam) - t, n = streak(), on = active(t), mon = t - wd(t), s = nextStep();
  return `<div class="head"><h1>${S.set.name ? `Hi, ${esc(S.set.name)}` : 'Your progress'}</h1></div>
  <div class="bento">
    <section class="tile s7 dark"><span class="k">Daily check-in</span><h2>${n ? plural(n, 'day') + ' in a row' : 'Start your streak'}</h2>
      <ol class="week">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => `<li class="${active(mon + i) ? 'on' : ''} ${mon + i === t ? 'now' : ''}" aria-label="${iso(mon + i)}${active(mon + i) ? ', checked in' : ''}">${x}</li>`).join('')}</ol>
      <div class="end">${on ? '<p>Checked in today</p>' : '<button class="btn white" data-act="checkin">Check in</button>'}</div></section>
    <section class="tile s5 teal"><span class="k">Test date</span><div class="num">${Math.max(0, left)}</div><p>${left < 0 ? 'The test day has passed' : `days until ${fmt(t + left)}`}</p><div class="end"><button class="btn line sm" data-act="settings">Change</button></div></section>
    ${s ? `<section class="tile s12 next"><div><span class="k">Next</span><h2 lang="zh-Hans">${esc(s.title)}</h2><p class="small">${esc(s.info)}</p></div><button class="btn" data-act="${s.act}" data-k="${esc(s.k)}">Start</button></section>` : ''}
    ${[1, 2, 3].map(l => `<a class="tile" href="#${l}-vocab"><div class="lv"><h2>HSK ${l}</h2><span>${percent(l)}%</span></div>${PARTS.map(([p, name]) => { const [a, b] = count(l, p); return `<div class="pr"><span>${name}</span><span class="small">${a} of ${b}</span>${bar(a, b)}</div>`; }).join('')}</a>`).join('')}
  </div>
  <p class="foot small"><span id="sync">${syncText()}</span> <button data-act="backup">Save a backup</button><button data-act="pickfile">Load a backup</button><input type="file" id="restore" accept=".json,application/json" hidden></p>
  <p class="foot small">Word lists: Complete HSK Vocabulary (MIT). Meanings adapted from CC-CEDICT (CC BY-SA).</p>`;
}
const row = (id, title, info, right, inner) => inner
  ? `<details class="r" data-id="${esc(id)}" ${ui.open === id ? 'open' : ''}><summary><span><b lang="zh-Hans">${esc(title)}</b><span class="small">${info}</span></span>${right}</summary><div class="in">${inner()}</div></details>`
  : `<div class="r item"><span><b lang="zh-Hans">${esc(title)}</b><span class="small">${info}</span></span>${right}</div>`;
const tick = '<span class="ok">Done</span>';
const PAGE = {
  vocab: d => d.units.map(u => { const a = u.words.filter(w => learned(w[0])).length, b = u.words.length;
    return row('v' + level + u.id, u.title, `${a} of ${plural(b, 'word')}`, bar(a, b), () => `<div class="row">${a < b ? btn('learn', level + '/' + u.id, `Learn ${Math.min(10, b - a)} words`) : ''}${btn('homework', level + '/' + u.id, a < b ? 'I know these, test me' : 'Test me', 'ghost')}</div>
      <div class="words">${u.words.map(w => `<div>${say(w[0])}<span><b lang="zh">${esc(w[0])}</b> <span class="small">${esc(w[1])}</span></span><span>${esc(w[3])}<small>${esc(w[2])}</small></span><i class="${learned(w[0]) ? 'on' : ''}" title="${learned(w[0]) ? 'Learned' : 'Not learned yet'}"></i></div>`).join('')}</div>`); }).join(''),
  grammar: d => d.grammar.map(g => row('g' + g.t, g.t, esc(g.pat), isDone('g:' + g.t) ? tick : '<span></span>', () => `<p>${esc(g.use)}</p><div class="line">${say(g.zh)}<div><p class="zh" lang="zh">${esc(g.zh)}</p><p class="small">${esc(g.py)}<br>${esc(g.en)}</p></div></div><div>${btn('gtest', g.t, g.q ? 'Try one question' : 'Mark as learned')}</div>`)).join(''),
  use: d => d.use.map(x => row('', x.title, esc(x.goal || plural(x.lines.length, 'line')), (isDone('x:' + x.id) ? tick : '') + btn('ex', x.id, 'Open', 'ghost'))).join(''),
  home: d => d.home.map(x => row('', x.title, { read: 'Reading', order: 'Writing', test: plural(x.qs.length, 'question') }[x.kind], (isDone('x:' + x.id) ? tick : '') + btn('ex', x.id, 'Open', 'ghost'))).join('')
    + d.units.map(u => row('', u.title, `Words, ${plural(Math.min(12, u.words.length), 'question')}`, (isDone('w:' + u.id) ? tick : '') + btn('homework', level + '/' + u.id, 'Open', 'ghost'))).join('')
};
const levelPage = () => `<div class="head lvh"><h1>HSK ${level}</h1><button class="btn ghost sm" data-act="add">Add material</button></div>
  <nav class="parts" aria-label="HSK ${level} sections">${PARTS.map(([p, name]) => `<a href="#${level}-${p}" ${p === part ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
  <div class="rail">${PAGE[part](D[level])}</div>`;
function render() {
  build(); $('#main').innerHTML = view === 'summary' ? summary() : levelPage();
  document.querySelectorAll('#tabs a').forEach(a => { if (a.dataset.v === (view === 'summary' ? 's' : String(level))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
function route() {
  const [l, p] = location.hash.slice(1).split('-'); view = D[l] ? 'level' : 'summary';
  if (view === 'level') { level = +l; part = PAGE[p] ? p : 'vocab'; }
  render(); scrollTo(0, 0);
}

/* ---------- player ---------- */
const dlg = $('#player');
let R = null;
const show = html => { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.focus(); };      // focus the dialog, so Space never lands on Close
const frame = (i, n, body) => show(`<div class="top"><button class="btn ghost sm" data-act="close">Close</button>${bar(i, n)}<span class="small">${Math.min(i + 1, n)} / ${n}</span></div>${body}`);
function finish(t, s) { R = { mode: 'end' }; show(`<div class="face"><h2>${t}</h2><p>${s}</p><div class="row"><button class="btn" data-act="close">Back</button></div></div>`); }
const unitOf = k => { const [l, id] = k.split('/'); return { l: +l, ...D[l].units.find(u => u.id === id) }; };

/* flashcards */
function cards(q) { R = { mode: 'cards', q, i: 0, n: new Set(q.map(w => w[0])).size, seen: new Set(), shown: false }; card(); }
function card() {
  if (R.i >= R.q.length) return finish('Well done', `${plural(R.n, 'word')} finished. They will come back for review.`);
  const w = R.q[R.i], fresh = !learned(w[0]) && !R.seen.has(w[0]), open = R.shown || fresh, c = S.cards[w[0]];
  frame(R.i, R.q.length, `<div class="face"><div class="big ${w[0].length > 3 ? 'long' : ''}" lang="zh">${esc(w[0])}</div>${open ? `<div class="py">${esc(w[1])}</div><div class="en">${esc(w[3])}</div><p class="small">${esc(w[2])}</p>${say(w[0])}` : '<p class="small">Say it aloud, then check.</p>'}</div>
    ${open ? `<div class="grades">${['Again', 'Good', 'Easy'].map((g, i) => `<button class="btn ${i === 1 ? '' : 'ghost'}" data-act="grade" data-k="${i}">${g}<small>${span(next(c, i))}</small></button>`).join('')}</div>` : '<button class="btn full" data-act="show">Show answer</button>'}`);
  if (open && voice) speak(w[0]);
}
function grade(g) {
  const w = R.q[R.i]; S.cards[w[0]] = next(S.cards[w[0]], g); R.seen.add(w[0]); touch();
  if (g === 0) R.q.splice(Math.min(R.q.length, R.i + 4), 0, w);
  R.i++; R.shown = false; card();
}

/* questions */
const TONES = ['āáǎà', 'ēéěè', 'īíǐì', 'ōóǒò', 'ūúǔù', 'ǖǘǚǜ'];
function wrongTones(py) {
  const out = new Set(), marks = [...py].map((c, i) => [TONES.findIndex(t => t.includes(c)), i]).filter(m => m[0] >= 0);
  for (let k = 0; k < 60 && out.size < 3 && marks.length; k++) { const a = [...py]; for (const [t, i] of marks) if (marks.length === 1 || Math.random() < .6) a[i] = TONES[t][Math.random() * 4 | 0]; const s = a.join(''); if (s !== py) out.add(s); }
  return [...out];
}
function homework(k) {
  const u = unitOf(k), kinds = ['mean', 'tone', ...(canHear() ? ['listen'] : [])], pool = [...new Set([...u.words, ...D[u.l].words])];
  const qs = shuffle(u.words).slice(0, 12).map((w, i) => {
    let kind = kinds[i % kinds.length], wrong = kind === 'tone' ? wrongTones(w[1]) : []; if (kind === 'tone' && wrong.length < 3) kind = 'mean';
    const f = { mean: 3, tone: 1, listen: 0 }[kind];
    if (kind !== 'tone') wrong = [...new Set(shuffle(pool.filter(x => x[f] !== w[f] && x[1] !== w[1])).sort((a, b) => Math.abs(a[0].length - w[0].length) - Math.abs(b[0].length - w[0].length)).map(x => x[f]))].slice(0, 3);
    const options = shuffle([w[f], ...wrong]); return { w, big: true, q: kind === 'listen' ? '' : w[0], audio: kind === 'listen' ? w[0] : '', options, answer: options.indexOf(w[f]), why: `${w[0]}  ${w[1]}  ${w[3]}` };
  });
  R = { mode: 'quiz', unit: u, qs, i: 0, right: 0, picked: null, missed: new Set() }; quiz();
}
const findEx = id => [1, 2, 3].flatMap(l => [...D[l].use, ...D[l].home]).find(x => x.id === id);
function openEx(id) {
  const x = findEx(id); if (!x) return;
  if (x.kind === 'order') { R = { mode: 'order', x, i: 0, right: 0 }; return order(); }
  R = { mode: 'quiz', x, qs: x.qs || [], i: 0, right: 0, picked: null, text: x.kind !== 'use', help: false }; x.lines?.length ? lines() : quiz();
}
function lines() {
  const x = R.x, own = R.text && x.lines.some(l => !l.py) ? glossary(x.lines.map(l => l.zh).join('')) : [];
  show(`<div class="top"><button class="btn ghost sm" data-act="close">Close</button><span style="flex:1"></span>${x.kind === 'use' ? btn('text', '', R.text ? 'Hide text' : 'Show text', 'ghost') : ''}${x.lines.some(l => l.py || l.en) ? btn('help', '', R.help ? 'Hide help' : 'Pinyin and English', 'ghost') : ''}</div><h2 lang="zh-Hans">${esc(x.title)}</h2>
  ${x.lines.map(l => `<div class="line">${say(l.zh)}<div>${l.s ? `<span class="small">${esc(l.s)}</span>` : ''}<p class="zh" lang="zh">${R.text ? esc(l.zh) : '· · ·'}</p>${R.help ? `<p class="small">${esc(l.py)}<br>${esc(l.en)}</p>` : ''}</div></div>`).join('')}
  ${own.length ? `<h3>Words in this text</h3><p class="gl">${own.map(w => `<span><b lang="zh">${esc(w[0])}</b> ${esc(w[1])}, ${esc(w[3])}</span>`).join('')}</p>` : ''}
  <div class="row two">${x.kind === 'use' ? '<button class="btn ghost" data-act="speakrun">Say the lines</button>' : ''}<button class="btn" data-act="toq">${R.qs.length ? `Answer ${plural(R.qs.length, 'question')}` : 'Finish'}</button></div>`);
}
function glossary(t) {                                    // longest word first, so 学生 is not read as 学 and 生
  const out = new Set(); for (let i = 0; i < t.length;) { let n = 5; while (n > 0 && !BY.has(t.substr(i, n))) n--; if (n) out.add(BY.get(t.substr(i, n))); i += n || 1; } return [...out];
}
function quiz() {
  const n = R.qs.length;
  if (R.i >= n) {
    const pass = !n || R.right / n >= .8, score = `${R.right} of ${n} right`; touch();
    if (R.g) { if (pass) markDone('g:' + R.g); return finish(pass ? 'Correct' : 'Not yet', pass ? 'This point is marked as learned.' : 'Read the example again, then try once more.'); }
    if (R.unit) {
      if (!pass) return finish(score, 'You need 80%. Learn the words you missed, then try again.');
      let i = 0; for (const w of R.unit.words) if (!learned(w[0]) && !R.missed.has(w[0])) S.cards[w[0]] = [today() + 3 + i++ % 12, 7, 2.4, 1, 0, Date.now()];
      markDone('w:' + R.unit.id); return finish('Passed', `${score}.${i ? ` ${plural(i, 'word')} marked as learned. Each comes back for a quick review in the next two weeks.` : ''}`);
    }
    if (pass || R.x.kind !== 'test') markDone('x:' + R.x.id);
    return finish(n ? score : 'Finished', pass || R.x.kind !== 'test' ? 'Marked as done.' : 'You need 80% to mark this test as done.');
  }
  const q = R.qs[R.i], p = R.picked;
  frame(R.i, n, `<div class="face">${q.audio ? `<button class="btn" data-say="${esc(q.audio)}">${SPK} Play</button>${canHear() ? '' : `<p class="zh" lang="zh">${esc(q.audio)}</p><p class="small">No Chinese voice here, so read it instead.</p>`}` : ''}${q.q ? (q.big ? `<div class="big ${q.q.length > 3 ? 'long' : ''}" lang="zh">${esc(q.q)}</div>` : `<h3 lang="zh-Hans">${esc(q.q)}</h3>`) : ''}
  <div class="opts" lang="zh-Hans">${q.options.map((o, i) => `<button data-act="pick" data-k="${i}" ${p === null ? '' : 'disabled'} class="${p === null ? '' : i === q.answer ? 'yes' : i === p ? 'no' : ''}">${esc(o)}</button>`).join('')}</div>${p === null ? '' : `<p><b>${p === q.answer ? 'Correct.' : 'Not quite.'}</b> <span lang="zh-Hans">${esc(q.why)}</span></p>`}</div>
  ${p === null ? '' : '<button class="btn full" data-act="nextq">Continue</button>'}`);
  if (q.audio && p === null && voice) speak(q.audio);
}
function pick(i) {
  if (R.picked !== null) return; const q = R.qs[R.i]; R.picked = i; touch();
  if (i === q.answer) R.right++;
  else if (q.w) { R.missed.add(q.w[0]); const c = S.cards[q.w[0]]; if (c?.[3]) { S.cards[q.w[0]] = [today(), Math.min(c[1], 2), c[2], c[3], c[4] + 1, Date.now()]; save(); } }
  quiz();
}
/* tap the words into the right order */
function order() {
  if (R.i >= R.x.qs.length) { touch(); markDone('x:' + R.x.id); return finish(`${R.right} of ${R.x.qs.length} right`, 'Marked as done.'); }
  const [zh, en] = R.x.qs[R.i].split('|'), a = zh.split(' ');
  if (R.at !== R.i) { R.at = R.i; R.left = shuffle(a.map((_, i) => i)); if (R.left.every((x, i) => x === i)) R.left.reverse(); R.put = []; }
  const full = R.put.length === a.length, ok = R.put.map(i => a[i]).join('') === a.join('');
  frame(R.i, R.x.qs.length, `<div class="face"><p>${esc(en)}</p><div class="slots" lang="zh">${R.put.map(i => `<button data-act="unput" data-k="${i}" ${full ? 'disabled' : ''}>${a[i]}</button>`).join('')}</div><div class="slots pool" lang="zh">${R.left.filter(i => !R.put.includes(i)).map(i => `<button data-act="put" data-k="${i}">${a[i]}</button>`).join('')}</div>${full ? `<p><b>${ok ? 'Correct.' : 'Not quite.'}</b> <span lang="zh">${a.join('')}</span></p>` : ''}</div>${full ? '<button class="btn full" data-act="nexto">Continue</button>' : ''}`);
}
/* repeat aloud; where the browser can listen, mark the characters it did not hear */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function marks(zh, heard) {
  const a = [...zh], b = [...heard], m = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length; i--;) for (let j = b.length; j--;) m[i][j] = a[i] === b[j] ? m[i + 1][j + 1] + 1 : Math.max(m[i + 1][j], m[i][j + 1]);
  const ok = a.map(() => false); for (let i = 0, j = 0; i < a.length && j < b.length;) a[i] === b[j] ? (ok[i++] = true, j++) : m[i + 1][j] >= m[i][j + 1] ? i++ : j++;
  return a.map((c, i) => ok[i] || !/\p{Script=Han}/u.test(c) ? esc(c) : `<span class="bad">${esc(c)}</span>`).join('');
}
function speakCard() {
  if (R.i >= R.q.length) { const { x } = R; openEx(x.id); R.text = true; lines(); return toast('Now answer the questions'); }
  const x = R.q[R.i], mic = SR && !ui.nomic, m = R.heard != null;
  frame(R.i, R.q.length, `<div class="face"><p class="zh lg" lang="zh">${m ? marks(x.zh, R.heard) : esc(x.zh)}</p><p class="py">${esc(x.py)}</p><p class="small">${esc(x.en)}</p><div class="row">${say(x.zh)}${mic ? `<button class="btn ghost" data-act="rec" ${R.rec ? 'disabled' : ''}>${R.rec ? 'Listening…' : m ? 'Try again' : 'Record me'}</button>` : ''}</div><p class="small">${m ? 'Red characters did not come through.' : 'Listen, then say it aloud.'}</p></div><button class="btn full" data-act="spoke">Continue</button>`);
}
function record() {
  window.speechSynthesis?.cancel?.(); const run = R, rec = new SR(); rec.lang = 'zh-CN'; run.rec = rec; speakCard();
  rec.onresult = e => { if (R === run) run.heard = e.results[0][0].transcript; };
  rec.onerror = e => { if (e.error === 'aborted') return; if (/not-allowed|audio-capture/.test(e.error)) ui.nomic = true; toast(ui.nomic ? 'The microphone is not available. Say it aloud and continue.' : 'I did not catch that. Try once more.'); };
  rec.onend = () => { if (R === run && run.rec === rec) { run.rec = null; speakCard(); } };
  try { rec.start(); } catch { run.rec = null; ui.nomic = true; speakCard(); }
}

/* ---------- adding material ---------- */
const HAN = /\p{Script=Han}/u;
const PIN = /^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+(?:['’][a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+)?$/i, MARK = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i;
function wordLine(s) {
  const m = s.match(/^\s*(?:\d+\s*[.、)]\s*)?(\p{Script=Han}{1,8})\s*(?:[\t|,，;；:：=–—-]\s*)?(.*)$/u); if (!m) return null;
  const h = m[1], rest = m[2].trim().replace(/^[[(（]([^\])）]*)[\])）]/, '$1 '); if (HAN.test(rest)) return null;
  const t = rest.split(/\s*[\t|,，;；:：=–—]\s*|\s+-\s+|\s+/).filter(Boolean), py = []; let need = h.length > 1 ? h.replace(/儿$/, '').length : 1;
  while (t.length && need > 0 && PIN.test(t[0]) && (py.length || MARK.test(t[0]) || BY.has(h))) { need -= (t[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[aeiou]+/gi) || [1]).length; py.push(t.shift()); }
  const mean = t.join(' '); if (!mean && !BY.has(h)) return { h, bad: true };
  return { h, py: py.join(' '), vi: mean };
}
function questions(text) {
  const key = {}, qs = []; let intro = [], cur = null;
  const parts = text.split(/\n\s*(?=(?:answers?|answer key|key|答案|đáp án)\s*[:：]?\s*(?:\n|1\s*[.、):：-]?\s*[A-H]\b))/i), body = parts[0];
  if (parts[1]) for (const m of parts.slice(1).join('\n').matchAll(/(\d+)\s*[.、)．:：-]?\s*([A-H])(?![a-z])/gi)) key[m[1]] = m[2].toUpperCase();
  for (const raw of body.split('\n')) {
    const s = raw.trim(); if (!s) continue;
    const a = s.match(/^(?:answer|ans|答案|đáp án)\s*[:：.]?\s*([A-H])\b/i); if (a && cur) { key[cur.n] = a[1].toUpperCase(); continue; }
    if (/^[A-H]\s*[.、)．:：]/.test(s) && cur) { for (const o of s.split(/(?:^|\s+)(?=[A-H]\s*[.、)．:：])/).filter(Boolean)) cur.options.push(o.replace(/^[A-H]\s*[.、)．:：]\s*/, '')); continue; }
    const m = s.match(/^(\d+)\s*[.、)．:：]\s*(.*)$/); if (m) { const at = m[2].search(/\s[A-H]\s*[.、)．:：]/); cur = { n: m[1], q: at < 0 ? m[2] : m[2].slice(0, at), options: at < 0 ? [] : m[2].slice(at).trim().split(/\s+(?=[A-H]\s*[.、)．:：])/).map(o => o.replace(/^[A-H]\s*[.、)．:：]\s*/, '')) }; qs.push(cur); continue; }
    if (cur && !cur.options.length) cur.q += '\n' + s; else if (!cur) intro.push(s);
  }
  const real = qs.filter(q => q.options.length > 1); if (!real.length) return null;
  const miss = real.filter(q => !(key[q.n]?.charCodeAt(0) - 65 < q.options.length)).map(q => q.n);
  if (miss.length) throw Error(`No answer found for question ${miss.slice(0, 8).join(', ')}. Add a last line such as: Answers: 1B 2C 3A`);
  return { intro, qs: real.map(q => ({ q: q.q, options: q.options, answer: key[q.n].charCodeAt(0) - 65, why: q.options[key[q.n].charCodeAt(0) - 65] })) };
}
const sentences = t => (t.match(/[^。！？!?\n]+[。！？!?”"]*/g) || []).map(s => s.trim()).filter(s => HAN.test(s)).map(zh => ({ zh }));
const str = (x, ...k) => x && k.every(f => typeof x[f] === 'string' && x[f].trim());
const okQ = q => str(q, 'q') && Array.isArray(q.options) && q.options.length > 1 && q.options.every(o => typeof o === 'string') && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length;
/* Plain text is read directly. JSON is what an AI chat returns when it converts a PDF, photo or recording. */
function parse(text, title) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}'), list = x => Array.isArray(x) ? x : [];
  if (a >= 0 && /"\w+"\s*:/.test(text) || /^\s*[{`]/.test(text)) {
    let o; try { o = JSON.parse(text.slice(a, b + 1)); } catch { throw Error('The AI answer is cut off or damaged. Ask it to send the JSON again, in smaller parts.'); }
    const ex = (k, kind) => list(o[k]).filter(x => str(x, 'title')).map(x => ({ kind, title: x.title, goal: typeof x.goal === 'string' ? x.goal : '', lines: list(x.lines).filter(l => str(l, 'zh')), qs: list(x.qs).filter(okQ) })).filter(x => x.lines.length || x.qs.length);
    return { words: list(o.words).filter(w => str(w, 'h') && HAN.test(w.h) && (BY.has(w.h) || str(w, 'vi') || str(w, 'en'))), grammar: list(o.grammar).filter(g => str(g, 't', 'use', 'pat', 'zh')).map(g => ({ t: g.t, use: g.use, pat: g.pat, zh: g.zh, py: g.py, en: g.en, q: okQ(g.q) ? g.q : undefined })), ex: [...ex('dialogues', 'use'), ...ex('readings', 'read'), ...ex('tests', 'test')] };
  }
  const q = questions(text); if (q) return { ex: [{ kind: 'test', title, lines: sentences(q.intro.join('\n')), qs: q.qs }] };
  const rows = text.split('\n').filter(s => s.trim()), ws = rows.map(wordLine), good = ws.filter(w => w && !w.bad);
  if (good.length >= rows.length * .6) return { words: good, skipped: rows.length - good.length };
  if (ws.length && ws.every(Boolean)) throw Error('These words are new to the app. Add a meaning after each one, such as: 邻居 línjū hàng xóm');
  const s = sentences(text); if (s.length) return { ex: [{ kind: 'read', title, lines: s, qs: [] }] };
  throw Error('No Chinese text found. Paste a word list, a test or a lesson text.');
}
const askAI = () => `Convert the attached Chinese learning material (HSK ${level}) into JSON for my study app. The learner speaks Vietnamese.
Use only what is in the material. Keep its questions and answers. If an answer is missing, work it out and say so in "why".
Return only JSON, no other text. Leave out any list that has no content. "answer" counts from 0. Skip questions that need a picture. For listening questions, put the spoken Chinese in "audio".
{"words":[{"h":"结婚","py":"jiéhūn","vi":"kết hôn","en":"to marry"}],
"grammar":[{"t":"name","use":"when to use it, in plain English","pat":"pattern","zh":"example","py":"pinyin","en":"English","q":{"q":"question with a ____ gap","options":["A","B","C"],"answer":0,"why":"short reason"}}],
"dialogues":[{"title":"title","goal":"what the learner can do after it","lines":[{"s":"speaker","zh":"Chinese","py":"pinyin","en":"English"}],"qs":[{"q":"question","options":["A","B","C"],"answer":0,"why":"short reason"}]}],
"readings":[{"title":"title","lines":[{"zh":"one sentence","py":"pinyin","en":"English"}],"qs":[]}],
"tests":[{"title":"title","lines":[],"qs":[{"audio":"","q":"question","options":["A","B","C"],"answer":0,"why":"short reason"}]}]}`;
function addForm(msg = '') {
  const mine = Object.entries(S.packs).filter(([, p]) => p.level === level && contents(p)).sort((a, b) => b[1].t - a[1].t); R = { mode: 'add' };
  show(`<div class="top"><button class="btn ghost sm" data-act="close">Close</button></div><h2>Add to HSK ${level}</h2>
  <form id="addf" class="stack"><label>Title<input id="atitle" maxlength="60" placeholder="Teacher’s test 1" value="${esc(ui.title || '')}"></label>
  <label>Paste a word list, a test with answers, or a lesson text<textarea id="atext" rows="7">${esc(ui.draft)}</textarea></label>
  <p id="amsg" class="small" role="status">${esc(msg)}</p><button class="btn">Add</button></form>
  <details class="help"><summary>I have a PDF, photo or recording</summary><p>Copy these instructions into an AI chat, attach the file there, then paste its answer above.</p><button class="btn ghost sm" data-act="askai">Copy instructions</button></details>
  ${mine.length ? `<h3>Added to HSK ${level}</h3>${mine.map(([id, p]) => `<div class="r item"><span><b>${esc(p.title)}</b><span class="small">${contents(p)}</span></span>${btn('remove', id, ui.rm === id ? 'Press again' : 'Remove', 'ghost')}</div>`).join('')}` : ''}`);
}
const contents = p => [p.words?.length && plural(p.words.length, 'word'), p.grammar?.length && plural(p.grammar.length, 'grammar point'), ...[['use', 'use case'], ['read', 'reading'], ['test', 'test']].map(([k, n]) => { const c = (p.ex || []).filter(x => x.kind === k).length; return c && plural(c, n); })].filter(Boolean).join(', ');
function add() {
  const title = $('#atitle').value.trim() || `Material from ${fmt(today())}`;
  try {
    const { skipped, ...p } = parse($('#atext').value, title), what = contents(p); if (!what) throw Error('Nothing usable was found. Check that the answer follows the instructions.');
    S.packs[Date.now().toString(36)] = { t: Date.now(), level, title, ...p }; save(); ui.draft = ui.title = ''; build();
    addForm(`Added ${what}.${skipped ? ` ${plural(skipped, 'line')} could not be read.` : ''}`);
  } catch (e) { $('#amsg').textContent = e.message; }
}

/* ---------- settings and backup ---------- */
function settings() {
  R = { mode: 'set' }; const d = S.set.exam.replace(/-/g, ''), end = iso(fromIso(S.set.exam) + 1).replace(/-/g, '');
  show(`<div class="top"><button class="btn ghost sm" data-act="close">Close</button></div><form id="setf" class="stack"><label>Test date<input type="date" id="exam" value="${S.set.exam}" required></label><label>Your name<input id="name" maxlength="30" value="${esc(S.set.name)}"></label><button class="btn">Save</button></form>
  <p class="small" style="margin-top:16px"><a target="_blank" rel="noopener" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=HSK%20test&dates=${d}/${end}">Add the test to Google Calendar</a></p>`);
}
async function backup() {
  const filename = `hsk-backup-${iso(today())}.json`, data = JSON.stringify({ app: 'hsk3', ...S });
  if (downloads) return downloads.save({ filename, data }).catch(() => {});
  if (window.claude?.use) { copy(data); return toast('Backup copied. Paste it into a note to keep it.'); }      // that page cannot start a download
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function restore(f) {
  try { const o = JSON.parse(await f.text()); if (o.app !== 'hsk3' || !objects(o)) throw 0; load(o); save(); render(); toast('Backup loaded'); } catch { toast('That is not a backup file from this app'); }
}
let theme = 'light';
new MutationObserver(() => { if (document.documentElement.dataset.theme !== theme) document.documentElement.dataset.theme = theme; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const setTheme = t => { theme = t; document.documentElement.dataset.theme = t; $('#theme').textContent = t === 'dark' ? 'Light' : 'Dark'; $('#theme').setAttribute('aria-label', `Switch to ${t === 'dark' ? 'light' : 'dark'} mode`); try { localStorage.setItem(KEY + '-theme', t); } catch { /* optional */ } };

/* ---------- events ---------- */
const A = {
  close: () => dlg.close(), checkin: () => { touch(); render(); }, review: () => cards(shuffle(due()).slice(0, 40)), learn: k => { const q = unitOf(k).words.filter(w => !learned(w[0])).slice(0, 10); if (q.length) cards(q); },
  homework, ex: openEx, show: () => { R.shown = true; card(); }, grade: k => grade(+k), pick: k => pick(+k), nextq: () => { R.i++; R.picked = null; quiz(); }, toq: quiz,
  text: () => { R.text = !R.text; lines(); }, help: () => { R.help = !R.help; if (R.help) R.text = true; lines(); },
  put: k => { R.put.push(+k); const a = R.x.qs[R.i].split('|')[0].split(' '); if (R.put.length === a.length && R.put.map(i => a[i]).join('') === a.join('')) R.right++; order(); }, unput: k => { R.put = R.put.filter(i => i !== +k); order(); }, nexto: () => { R.i++; order(); },
  speakrun: () => { R = { mode: 'speak', x: R.x, q: R.x.lines, i: 0, heard: null }; speakCard(); if (voice) speak(R.q[0].zh); }, rec: record,
  spoke: () => { const r = R.rec; R.rec = null; r?.abort(); touch(); R.i++; R.heard = null; speakCard(); if (R.mode === 'speak' && voice) speak(R.q[R.i].zh); },
  gram: t => { const l = [1, 2, 3].find(l => D[l].grammar.some(g => g.t === t)); ui.open = 'g' + t; location.hash = `#${l}-grammar`; setTimeout(() => $('details[open]')?.scrollIntoView({ block: 'center' }), 60); },
  gtest: t => { const g = [1, 2, 3].flatMap(l => D[l].grammar).find(g => g.t === t); if (!g.q) { touch(); markDone('g:' + t); return render(); } R = { mode: 'quiz', g: t, qs: [g.q], i: 0, right: 0, picked: null }; quiz(); },
  add: () => { ui.rm = ''; addForm(); }, askai: () => copy(askAI()), remove: id => { if (ui.rm !== id) ui.rm = id; else { S.packs[id] = { t: Date.now(), gone: true }; ui.rm = ''; save(); build(); } addForm(); },
  settings, backup, pickfile: () => $('#restore').click(), theme: () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')
};
document.addEventListener('click', e => {
  const s = e.target.closest('[data-say]'); if (s) return speak(s.dataset.say);
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) A[b.dataset.act](b.dataset.k);
});
document.addEventListener('toggle', e => {                    // one open row at a time keeps the page short
  const d = e.target; if (!d.matches?.('details.r')) return;
  if (d.open) { ui.open = d.dataset.id; document.querySelectorAll('details.r[open]').forEach(x => { if (x !== d) x.open = false; }); } else if (ui.open === d.dataset.id) ui.open = '';
}, true);
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'addf') add(); if (e.target.id === 'setf') { S.set = { exam: isDate($('#exam').value) ? $('#exam').value : S.set.exam, name: $('#name').value.trim(), t: Date.now() }; save(); dlg.close(); } });
document.addEventListener('input', e => { if (e.target.id === 'atext') ui.draft = e.target.value; if (e.target.id === 'atitle') ui.title = e.target.value; });
document.addEventListener('change', e => { if (e.target.id === 'restore' && e.target.files[0]) restore(e.target.files[0]); });
document.addEventListener('keydown', e => {
  if (!dlg.open || !R || e.metaKey || e.ctrlKey || e.target.closest('input,textarea')) return; const on = e.target.closest('button') && /^( |Enter)$/.test(e.key);
  if (R.mode === 'cards' && !on) { if (e.key === ' ' && $('[data-act=show]')) { e.preventDefault(); A.show(); } else if ('123'.includes(e.key) && $('.grades')) grade(+e.key - 1); }
  if (R.mode === 'quiz') { if (R.picked === null && +e.key && $(`[data-act=pick][data-k="${e.key - 1}"]`)) pick(e.key - 1); else if (!on && e.key === 'Enter' && $('[data-act=nextq]')) A.nextq(); }
});
dlg.addEventListener('close', () => { R?.rec?.abort?.(); R = null; window.speechSynthesis?.cancel?.(); render(); });
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !dlg.open) render(); });

(async () => {
  let t = 'light'; try { if (localStorage.getItem(KEY + '-theme') === 'dark') t = 'dark'; } catch { /* light */ } setTheme(t);
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (objects(o)) load(o); } catch { /* start fresh */ }
  try { WORDS = window.HSK_WORDS || await (await fetch('words.json')).json(); } catch { $('#main').innerHTML = '<h1>The word list did not load</h1><p>Check your connection and reload the page.</p>'; return; }
  for (const [id, p] of Object.entries(window.HSK_PACKS || {})) if (!S.packs[id]) S.packs[id] = p;   // private material built into one copy
  build(); route(); connect();
})();
}
