// Pop-up forms. openSheet draws one; its form is read when you press Save.
let sheetSave = null, lastFocus = null;
function openSheet(title, body, save, label = 'Save', extra = '') {
  if (!document.getElementById('sheet')) lastFocus = document.activeElement; sheetSave = save;
  document.getElementById('sheets').innerHTML = `<div id="sheet" class="shade"><form class="sheet" role="dialog" aria-modal="true" aria-label="${h(title)}" tabindex="-1" data-f="sheet"><i class="grab" aria-hidden="true"></i><div class="row sb"><h1 style="font-size:calc(23px*var(--ds))">${h(title)}</h1><button type="button" class="ib" data-a="close" aria-label="Close">${ic('x')}</button></div>${body}<p class="err" id="err" role="alert"></p>${label ? `<button class="btn">${label}</button>` : ''}${extra}</form></div>`;
  document.body.style.overflow = 'hidden'; document.querySelector('.sheet').focus({ preventScroll: true });
}
function closeSheet() { const s = document.getElementById('sheets'); if (!s.innerHTML) return; const g = document.getElementById('sheet'); s.innerHTML = ''; if (g && !calm()) { g.removeAttribute('id'); g.classList.add('out'); g.inert = true; document.body.append(g); setTimeout(() => g.remove(), 220); } sheetSave = null; document.body.style.overflow = ''; if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
let toastT; function toast(t, undo) { const el = document.getElementById('toast'); el.innerHTML = `<div><span></span>${undo ? '<button>Undo</button>' : ''}</div>`; el.querySelector('span').textContent = t; if (undo) el.querySelector('button').onclick = () => { undo(); el.innerHTML = ''; }; clearTimeout(toastT); toastT = setTimeout(() => el.innerHTML = '', undo ? 6500 : 3600); }

const field = (l, x) => `<label class="f"><span>${l}</span>${x}</label>`;
const group = (l, x) => `<div class="f"><span>${l}</span>${x}</div>`;
const text = (n, v, ph = '', max = 60) => `<input class="in" name="${n}" id="f-${n}" maxlength="${max}" value="${h(v)}" placeholder="${h(ph)}" autocomplete="off">`;
// radio-style buttons that write into a hidden input
const choose = (n, opts, v) => `<input type="hidden" name="${n}" value="${h(v)}"><div class="row wrap g8" data-choose="${n}">${opts.map(([k, l]) => `<button type="button" class="pill" data-a="choose" data-n="${n}" data-t="${h(k)}" aria-pressed="${String(k) === String(v)}">${l}</button>`).join('')}</div>`;
const subPick = v => choose('sub', subjects().map(s => [s.id, `<span style="color:var(--s${s.c})" class="dot-i">${ic(s.icon || 'book', 16)}</span>${h(s.name)}`]), v);
const minutes = (n, v, step = 5, min = 5, max = 600) => `<div class="step"><button type="button" class="ib" data-a="bump" data-n="${n}" data-t="-${step}" aria-label="Less">${ic('minus')}</button><input type="hidden" name="${n}" value="${v}" data-min="${min}" data-max="${max}"><output class="stat" data-out="${n}">${hm(v)}</output><button type="button" class="ib" data-a="bump" data-n="${n}" data-t="${step}" aria-label="More">${ic('plus')}</button></div>`;
const needSub = () => { if (subjects().length) return false; go('subjects'); editSubject(); return true; };
const fail = t => { document.getElementById('err').textContent = t; return false; };
const recentTopics = id => [...new Set([...sessions().filter(s => s.sub === id && s.topic).map(s => s.topic), ...list('plan').filter(p => p.sub === id && p.topic).map(p => p.topic)])].slice(0, 5);

function pickSubject() {
  if (needSub()) return; const t = T(), ps = plansOn(today()).filter(p => !p.free && !p.done);
  openSheet('What are you studying?', (ps.length ? group('Planned for today', `<div class="col t">${ps.map(p => `<button type="button" class="item" data-a="startplan:${p.id}">${tile(sub(p.sub))}<span class="gr"><b>${h(sub(p.sub).name)}</b><p class="sm mut">${h(p.topic || 'Study session')}</p></span><b class="sm mut">${hm(p.mins)}</b></button>`).join('')}</div>`) : '') + group('Subject', subPick(timerSub(t))) + field('Topic, if you like', text('topic', t.topic, 'For example, quadratics')) + `<div class="row wrap g8" id="topics">${topicPills(timerSub(t))}</div>`,
    d => { setT({ sub: d.sub, topic: d.topic.trim(), plan: '' }); }, 'Use this');
}
const topicPills = id => recentTopics(id).map(x => `<button type="button" class="pill f" data-a="usetopic" data-t="${h(x)}">${h(x)}</button>`).join('');
function editTopic() { const t = T(); openSheet(sub(t.sub).name, field('Topic', text('topic', t.topic)), d => setT({ topic: d.topic.trim() })); }

function openDone(id) {
  const s = Store.docs[id], m = minsOn()[today()] || 0, long = s.mins > 180; if (m >= S().goal && m - s.mins < S().goal) setTimeout(celebrate, 250);
  openSheet(long ? 'That was a long one' : 'Session saved', `<div class="row" style="gap:18px"><div style="position:relative;width:104px;flex:none">${dial(S().style, 104, m / S().goal)}<b class="stat rgc">${Math.round(m / S().goal * 100)}%</b></div><div><p class="disp">${hm(s.mins)}</p><p class="mut">of ${h(sub(s.sub).name)}. ${m >= S().goal ? 'You have met today\'s goal.' : `${hm(S().goal - m)} left for today's goal.`}</p></div></div>${long ? '<p>If you forgot to stop the timer, change the time below.</p>' : ''}` + group('Time studied', minutes('mins', s.mins, 5, 1, 960)) + field('Topic', text('topic', s.topic, 'What did you cover?')) + field('Note to yourself', text('note', s.note || '', 'What to look at next time', 200)),
    d => Store.patch(id, { mins: +d.mins, topic: d.topic.trim(), note: d.note.trim() }), 'Done', `<button type="button" class="btn bad" data-a="delsession:${id}">Delete this session</button>`);
}
function editSession(id) {
  const s = Store.docs[id]; if (!s) return;
  openSheet('Edit session', group('Subject', subPick(s.sub)) + `<div class="two">${field('Date', `<input class="in" type="date" name="day" value="${s.day}" max="${today()}">`)}${group('Time studied', minutes('mins', s.mins, 5, 1, 960))}</div>` + field('Topic', text('topic', s.topic)) + field('Note', text('note', s.note || '', '', 200)),
    d => { if (!d.day || d.day > today()) return fail('Pick a date that is not in the future.'); const x = day(d.day), o = new Date(s.start); x.setHours(o.getHours(), o.getMinutes()); Store.patch(id, { sub: d.sub || s.sub, mins: +d.mins, topic: d.topic.trim(), note: d.note.trim(), day: d.day, start: x.getTime() }); newBadges(); }, 'Save', `<button type="button" class="btn bad" data-a="delsession:${id}">Delete this session</button>`);
}
function addManual() {
  if (needSub()) return;
  openSheet('Add study time', group('Subject', subPick((neediest() || subjects()[0]).id)) + `<div class="two">${field('Date', `<input class="in" type="date" name="day" value="${today()}" max="${today()}">`)}${group('Time studied', minutes('mins', 30, 5, 5, 960))}</div>` + field('Topic', text('topic', '')),
    d => { if (!d.day || d.day > today()) return fail('Pick a date that is not in the future.'); const x = day(d.day), n = new Date(); x.setHours(n.getHours(), n.getMinutes()); Store.put(newId('session'), { k: 'session', sub: d.sub, topic: d.topic.trim(), start: x.getTime(), mins: +d.mins, day: d.day, how: 'manual', plan: '' }); newBadges(); toast(`Added ${hm(+d.mins)}`); }, 'Add time');
}
function editPlan(id, k = ui.day) {
  const p = id ? Store.docs[id] : null; if (!p && needSub()) return; if (id && !p) return;
  const n = new Date(), nh = pad(Math.min(21, n.getHours() + 1)) + ':00', v = p || { sub: (neediest() || subjects()[0]).id, topic: '', time: k === today() ? nh : '16:00', mins: 30, date: k < today() ? today() : k };
  openSheet(p ? 'Edit plan' : 'Add to planner', group('Type', choose('kind', [['study', 'Study'], ['free', 'Free time']], v.free ? 'free' : 'study')) + `<div data-if="kind=study" ${v.free ? 'hidden' : ''}>${group('Subject', subPick(v.sub || (subjects()[0] || {}).id))}</div>` + field(`<span data-label>${v.free ? 'What is it?' : 'Topic'}</span>`, text('topic', v.topic, '')) + `<div class="two">${field(v.repeat && p ? 'First date' : 'Date', `<input class="in" type="date" name="date" value="${v.date}">`)}${field('Start time', `<input class="in" type="time" name="time" value="${v.time || ''}">`)}</div>` + group('How long', minutes('mins', v.mins)) + `<div class="set"><label><span class="acc">${ic('repeat')}</span><b class="gr">Repeat every week</b><input class="sw" type="checkbox" name="repeat" ${v.repeat ? 'checked' : ''}></label></div>`,
    d => { if (!d.date) return fail('Pick a date.'); if (d.kind === 'study' && !Store.docs[d.sub]) return fail('Pick a subject.'); const free = d.kind === 'free', { u, ...old } = p || {}; Store.put(id || newId('plan'), { ...old, k: 'plan', free, sub: free ? '' : d.sub, topic: d.topic.trim(), date: d.date, time: d.time, mins: +d.mins, repeat: !!d.repeat, skip: p && p.date === d.date ? p.skip || [] : [] }); if (!d.repeat || !p) ui.day = d.date; toast(p ? 'Plan updated' : 'Added to your planner'); }, p ? 'Save' : 'Add', p ? `${p.free || p.repeat && !happens(p, k) ? '' : `<button type="button" class="btn alt s" data-a="startplan:${id}">${ic('play', 18)}Start now</button>`}${p.repeat ? `<div class="two"><button type="button" class="btn bad" data-a="skipplan:${id}">Remove this day</button><button type="button" class="btn bad" data-a="delplan:${id}">Remove every week</button></div>` : `<button type="button" class="btn bad" data-a="delplan:${id}">Remove from planner</button>`}` : '');
}
function editExam(id) {
  if (!id && needSub()) return; const e = id ? Store.docs[id] : { sub: subjects()[0].id, title: '', date: add(today(), 30) };
  openSheet(id ? 'Edit exam' : 'Add an exam', group('Subject', subPick(e.sub)) + field('Name', text('title', e.title, 'For example, Paper 1')) + field('Date', `<input class="in" type="date" name="date" value="${e.date}" min="${today()}">`), d => { if (!d.date || d.date < today()) return fail('Pick a date from today onwards.'); Store.put(id || newId('exam'), { k: 'exam', sub: d.sub, title: d.title.trim(), date: d.date }); }, 'Save', id ? `<button type="button" class="btn bad" data-a="del:${id}">Delete exam</button>` : '');
}
function editSubject(id) {
  const s = id ? Store.docs[id] : { name: '', c: subjects().length % 8 + 1, target: Math.round(weekGoal() / (subjects().length + 1) / 30) * 30, goal: '' }, sc = STAGES[S().stage][2];
  openSheet(id ? 'Edit subject' : 'Add a subject', field('Name', text('name', s.name, 'For example, Chemistry', 40)) + group('Colour', `<input type="hidden" name="c" value="${s.c}"><div class="sws">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `<button type="button" data-a="choose" data-n="c" data-t="${i}" aria-pressed="${i === s.c}" aria-label="Colour ${i}" style="--k:var(--s${i})"><i></i></button>`).join('')}</div>`) + `<div class="two">${group('Weekly target', minutes('target', s.target || 0, 30, 0, 10080))}${on('grades') ? field('Target grade', `<select class="in" name="goal"><option value="">None</option>${sc.map(g => `<option ${g === s.goal ? 'selected' : ''}>${g}</option>`).join('')}</select>`) : ''}</div>`,
    d => { const n = d.name.trim(); if (!n) return fail('Give the subject a name.'); if (subjects().some(x => x.id !== id && x.name.toLowerCase() === n.toLowerCase())) return fail('You already have a subject with that name.'); Store.patch(id || newId('subject'), { k: 'subject', name: n, c: +d.c, icon: iconFor(n), target: +d.target, goal: d.goal == null ? s.goal || '' : d.goal, n: id ? s.n || 0 : Date.now() }); }, 'Save', id ? `<button type="button" class="btn bad" data-a="delsubject:${id}">Remove subject</button>` : '');
}
function editGrade(id, sid) {
  if (!id && needSub()) return; const sc = STAGES[S().stage][2], g = id ? Store.docs[id] : { sub: sid || subjects()[0].id, title: '', grade: '', date: today() };
  openSheet(id ? 'Edit result' : 'Add a result', group('Subject', subPick(g.sub)) + field('Test or paper', text('title', g.title, 'For example, Mock paper 1')) + group('Grade', choose('grade', sc.map(x => [x, x]), g.grade)) + field('Date', `<input class="in" type="date" name="date" value="${g.date}" max="${today()}">`), d => { if (!d.grade) return fail('Pick a grade.'); if (!d.date || d.date > today()) return fail('Pick a date that is not in the future.'); Store.put(id || newId('grade'), { k: 'grade', sub: d.sub, title: d.title.trim(), grade: d.grade, date: d.date }); }, 'Save', id ? `<button type="button" class="btn bad" data-a="del:${id}">Delete result</button>` : '');
}
function addFriend() { openSheet('Add a friend', field('Paste their StudyVale code', `<textarea class="in" name="code" placeholder="SV1."></textarea>`) + '<p class="sm mut">Ask them to open Friends and press Copy code. Paste a newer code at any time to update their hours.</p>', d => { const f = readCode(d.code); if (!f) return fail('That does not look like a StudyVale code. Copy the whole message and try again.'); if (f.pid === S().pid) return fail('That is your own code. Send it to a friend instead.'); const old = friends().find(x => x.pid === f.pid); Store.put(old ? old.id : newId('friend'), f); toast(`${f.name} ${old ? 'updated' : 'added'}`); }, 'Add friend'); }
function setChallenge() { openSheet('Friends challenge', '<p class="mut">How many hours will you and your friends study this week, added together? This is your own target. Make a group to share one.</p>' + hoursField(S().challenge), d => { const n = readN(d); if (!n) return fail('Type a number of hours, from 1 to 5000.'); setS({ challenge: n }); }); }
function confirmSheet(title, t, label, act) { openSheet(title, `<p>${h(t)}</p>`, act, label); }
async function copyText(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch (e) { openSheet('Copy this', `<textarea class="in" readonly style="min-height:140px">${h(t)}</textarea>`, null, ''); const x = document.querySelector('#sheet textarea'); x.focus(); x.select(); } }
async function exportData() {
  const t = JSON.stringify({ app: 'StudyVale', v: 1, saved: new Date().toISOString(), docs: Store.docs });
  try { const d = window.claude && await claude.use('downloads'); if (d) { await d.save({ filename: `studyvale-backup-${today()}.json`, data: t }); return toast('Backup ready'); } } catch (e) { if (e && /declin|cancel/i.test(e.code || '')) return; }
  copyText(t, 'Backup copied. Paste it somewhere safe');
}
function importData() {
  openSheet('Restore a backup', field('Choose a backup file', '<input class="in" type="file" name="file" accept=".json,application/json">') + field('Or paste the backup text', '<textarea class="in" name="t"></textarea>') + '<p class="sm mut">This adds the backup to what you have now. Matching items are replaced.</p>', async d => {
    try { const f = document.querySelector('#sheet [type=file]').files[0], j = JSON.parse(f ? await f.text() : d.t); if (j.app !== 'StudyVale' || !j.docs || typeof j.docs !== 'object') throw 0; const ok = {}; for (const [id, x] of Object.entries(j.docs)) if (/^[\w-]{1,80}$/.test(id) && x && typeof x === 'object' && typeof x.k === 'string') { const { u, ...r } = x; ok[id] = cleanDoc(r); } closeSheet(); Store.putAll(ok); toast('Backup restored'); } catch (e) { return fail('That is not a StudyVale backup.'); } return false; }, 'Restore');
}
// Backups can be edited by hand, so force the values that go into styles to be safe.
function cleanDoc(d) { if ('c' in d) d.c = Math.min(8, Math.max(1, +d.c | 0)); for (const k of ['mins', 'target', 'len', 'start', 'streak', 'level']) if (k in d) d[k] = +d[k] || 0; for (const k of ['date', 'day']) if (k in d && !/^\d{4}-\d\d-\d\d$/.test(d[k])) d[k] = today(); if (d.time && !/^\d\d:\d\d$/.test(d.time)) d.time = ''; if (d.k === 'settings') { if (!STYLES[d.style]) d.style = 'orbit'; if (!STAGES[d.stage]) d.stage = 'other'; d.accent = Math.min(5, Math.max(0, +d.accent | 0)); d.goal = Math.max(15, +d.goal || 60); for (const k of ['rest', 'off', 'seen']) if (!Array.isArray(d[k])) d[k] = []; } return d; }

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// Hours and minutes typed by hand, for goals and for the timer.
const hoursIn = (h_, m, max) => `<div class="two"><label class="f"><span>Hours</span><input class="in big" id="f-h" name="h" type="number" inputmode="decimal" min="0" max="${max}" step="any" value="${h_}"></label><label class="f"><span>Minutes</span><input class="in big" id="f-m" name="m" type="number" inputmode="numeric" min="0" max="59" value="${m}"></label></div>`;
const readHours = d => Math.round((+d.h || 0) * 60 + (+d.m || 0));
function customGoal() {
  const ob = !Store.docs.settings, o = ui.ob, s = ob ? { goal: o.goal, weekMins: o.week, rest: o.rest } : S(), wk = !!s.weekMins, v = wk ? s.weekMins : s.goal;
  openSheet('Your study goal', choose('per', [['day', 'Per day'], ['week', 'Per week']], wk ? 'week' : 'day') + hoursIn(Math.floor(v / 60), v % 60, 168) + `<p class="mut" id="goalsum" style="min-height:42px"></p>`, d => {
    const m = readHours(d), week = d.per === 'week';
    if (!(m > 0) || +d.m < 0 || +d.h < 0) return fail('Type how long you want to study.'); if (!week && m > 1440) return fail('A day only has 24 hours.'); if (week && m > 10080) return fail('A week only has 168 hours.');
    if (ob) { o.own = true; o.week = week ? m : 0; o.goal = week ? Math.max(5, Math.round(m / (7 - o.rest.length || 7))) : m; render(); } else setS({ weekMins: week ? m : 0, goal: week ? S().goal : m });
  }, 'Set goal');
  goalSum();
}
function goalSum() {
  const f = document.querySelector('.sheet'), p = document.getElementById('goalsum'); if (!p) return; const m = readHours({ h: f.elements.h.value, m: f.elements.m.value }), r = (Store.docs.settings ? S() : ui.ob).rest.length, n = 7 - r || 7, week = f.elements.per.value === 'week', d = week ? m / n : m;
  p.textContent = m > 0 ? (week ? `About ${hm(d)} on each of your ${n} study days.` : `That is ${hm(m * n)} a week over ${n} study days.`) + (d > 600 && d <= 1440 ? ' That is a lot, so plan in breaks and sleep too.' : '') : '';
}
function timerLength() { const l = T().len; openSheet('How long?', `<div class="row wrap g8">${[15, 25, 35, 45, 60, 90, 120].map(m => `<button type="button" class="pill" data-a="setlen:${m}" aria-pressed="${m === l}">${hm(m)}</button>`).join('')}</div>` + hoursIn(Math.floor(l / 60), l % 60, 12), d => { const m = readHours(d); if (!(m > 0)) return fail('Type how long you want to study.'); if (m > 720) return fail('Timers can be up to 12 hours.'); setT({ len: m }); }, 'Set timer'); }

// ---- live friends and account ----
function askFriend(code) { openSheet('Add a friend', field('Their code', `<input class="in big" name="code" id="f-code" maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD 2345" value="${/^[A-Z0-9]{8}$/.test(code || '') ? code.slice(0, 4) + ' ' + code.slice(4) : ''}">`) + '<p class="sm mut">Ask them to open Profile, then Friends, and share their code. They will need to accept you.</p>', async d => { const c = (d.code.toUpperCase().replace(/^.*CODE IS/s, '').match(/(?:^|[^A-Z0-9])([A-Z0-9]{4}[ -]?[A-Z0-9]{4})(?![A-Z0-9])/) || [])[1]; if (!c) return fail('A code has 8 letters and numbers.'); try { const r = await Cloud.ask(c); if (r.bad) return fail(r.bad); toast(r); } catch (e) { return fail(authError(e)); } }, 'Send request'); }
function openPal(id) {
  const f = Cloud.social && Cloud.social.friends.find(x => x.id === id); if (!f) return;
  openSheet(f.name, `<div class="tri"><div><span class="stat">${f.week === monday(today()) ? hm(f.mins) : '0m'}</span><span class="sm mut">this week</span></div><div><span class="stat">${+f.streak}</span><span class="sm mut">day streak</span></div><div><span class="stat">${+f.level}</span><span class="sm mut">level</span></div></div>` + group('Send a cheer', `<div class="row wrap g8">${CHEERS.map((c, i) => `<button type="button" class="pill f" data-a="sendcheer:${h(id)}:${i}">${c}</button>`).join('')}</div>`), null, '', `${ui.route === 'talk' ? '' : `<button type="button" class="btn s" data-a="talk:${h(id)}">${ic('chat', 18)}Message</button>`}<div class="set"><button type="button" data-a="report:${h(id)}"><span class="mut">${ic('flag', 18)}</span><b class="gr">Report</b></button><button type="button" data-a="block:${h(id)}"><span class="mut">${ic('lock', 18)}</span><b class="gr">Block</b></button><button type="button" data-a="unfriend:${h(id)}"><span class="mut">${ic('x', 18)}</span><b class="gr">Remove friend</b></button></div>`);
}
function emailSheet(existing) {
  openSheet(existing ? 'Sign in' : 'Add your email', `<p class="mut">${existing ? 'We will email you a 6-digit code.' : 'We will email a 6-digit code to check it is yours. It is only used to sign in.'}</p>` + field('Email', `<input class="in" name="email" id="f-email" type="email" autocomplete="email" inputmode="email" maxlength="200">`), async d => {
    const e = d.email.trim(); if (!/^\S+@\S+\.\S+$/.test(e)) return fail('Check the email address and try again.');
    try { await Cloud.sendCode(e, existing); } catch (x) { return fail(authError(x)); }
    openSheet('Check your email', `<p class="mut">Type the code we sent to ${h(e)}.</p>` + field('Code', `<input class="in big" name="code" id="f-otp" inputmode="numeric" autocomplete="one-time-code" maxlength="10">`), async c => { const k = c.code.replace(/\D/g, ''); if (k.length < 6) return fail('Type the whole code from the email.'); try { const r = await Cloud.checkCode(k); toast(r === 'linked' ? 'Email added' : 'Welcome back'); if (r !== 'linked') { ui.route = 'home'; render(); } } catch (x) { return fail(authError(x)); } }, 'Continue'); return false;
  }, 'Send code');
}
