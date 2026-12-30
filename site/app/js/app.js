// StudyVale: puts it all together. Buttons carry data-a="action:value" and land in ACT.
const ui = { route: 'home', day: today(), period: 'week', off: 0, sub: '', gid: '', pal: '', ftab: 'people', many: 40, ob: null, tsub: '', trag: '', rid: '', vis: '', roff: 0 };
const newOb = () => ({ step: 0, name: '', stage: 'alevel', subs: [], goal: 60, week: 0, own: false, rest: [] }); ui.ob = newOb();
const $app = document.getElementById('app'), $nav = document.getElementById('nav');

function theme() {
  const s = S(), r = document.documentElement, host = r.dataset.theme, sys = host ? host === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  r.dataset.style = STYLES[s.style] ? s.style : 'orbit'; r.dataset.mode = s.mode === 'auto' ? (sys ? 'dark' : 'light') : s.mode === 'light' ? 'light' : 'dark'; r.dataset.accent = s.accent || 0; const sc = ui.route === 'focus' && Store.docs.settings ? sceneId() : ''; if (theme.sc !== sc) { theme.sc = sc; sceneColours(PL[sc]); } const look = r.dataset.mode + r.dataset.style + sc; if (theme.was !== look) { theme.was = look; Native.bars(); }
}
let drawn = '';
function render() {
  theme();
  if (!Store.ready) return;
  const login = Login.shown || Login.gate(), first = !Store.docs.settings || login, r = PAGES[ui.route] ? ui.route : 'home', id = login ? 'login' + Login.mode : first ? 'ob' + ui.ob.step : r + (r === 'talk' ? ui.pal : r === 'group' ? ui.gid : r === 'visit' ? ui.vis : ''), moved = id !== drawn; document.body.dataset.page = first ? 'ob' : r;
  if (r === 'talk' && !first && !moved && document.getElementById('msgs')) return Talk.paint();
  // keep artwork that has not changed, and whatever is being typed
  const old = {}; for (const e of $app.querySelectorAll('[data-art]')) old[[e.dataset.art, e.dataset.w, e.dataset.style, e.dataset.dark, e.clientWidth, e.clientHeight]] = e.firstElementChild;
  const f = document.activeElement, keep = f && f.id && $app.contains(f) && !moved ? [f.id, f.value, f.selectionStart, f.selectionEnd] : null, draft = !moved && document.getElementById('askbox') ? document.getElementById('askbox').value : '';
  $app.innerHTML = login ? Login.page() : first ? onboarding() : PAGES[r]();
  if (moved) { const s = $app.querySelector('.screen,.fx,.talk'); if (s && !ui.sliding) s.classList.add('enter'); scrollTo(0, 0); } drawn = id;
  const fresh = []; for (const e of $app.querySelectorAll('[data-art]')) { const k = old[[e.dataset.art, e.dataset.w, e.dataset.style, e.dataset.dark, e.clientWidth, e.clientHeight]]; k ? e.append(k) : fresh.push(e); }
  for (const e of fresh) paintArt({ querySelectorAll: () => [e] });
  Worlds.fill($app); Scene.mount(); Lock.front(); const rc = document.getElementById('recap'); if (rc) ui.recapReady = drawRecap(rc, recapData(ui.roff));
  if (draft) document.getElementById('askbox').value = draft;
  if (keep) { const e = document.getElementById(keep[0]); if (e) { e.value = keep[1]; e.focus({ preventScroll: true }); try { e.setSelectionRange(keep[2], keep[3]); } catch (x) {} } }
  drawNav(); readAt = -1;
  if (r === 'home' && !first && !ui.greeted) setTimeout(() => { ui.greeted = 1; }, 1500);
  tick(); if (r === 'talk' && !first) { Talk.paint(); Talk.load(ui.pal); if (window.SVNative && SVNative.push) SVNative.push.clear(); } if (moved && r === 'home' && !first) fillHome();
}
// The tab bar, with a badge on Profile when a friend is waiting for you.
function drawNav() {
  const r = ui.route, first = !Store.docs.settings || Login.shown, t = T(), so = S().social && on('friends') && Cloud.social, wait = so ? so.friends.reduce((n, f) => n + (f.unread || 0), 0) + so.asks.length + myGroups().filter(g => !g.joined).length + Rooms.invites().length : 0; let tab = r; while (PARENT[tab]) tab = PARENT[tab];
  $nav.innerHTML = first ? '' : `${t.live && r !== 'focus' && !(r === 'room' && t.room) ? `<button class="mini" data-a="go:focus">${ic(t.run ? 'timer' : 'pause', 18)}<span id="mini"></span></button>` : ''}<nav aria-label="Main" style="--n:${tabs().length}">${tabs().map(([k, n, i]) => `<button data-a="go:${k}" ${tab === k ? 'aria-current="page"' : ''}><span>${ic(i, 22)}${k === 'profile' && wait ? `<i class="count">${wait > 9 ? '9+' : wait}</i>` : ''}</span>${n}</button>`).join('')}</nav>`;
  const m = document.getElementById('mini'); if (m) tick();
}
const ORDER = { home: 0, focus: 1, universe: 2, stats: 3, profile: 4 };
// Pages slide in the direction you are going. The tab bar stays still.
function go(r) {
  closeSheet(); if (r === ui.route) return render();
  const a = ui.route, deep = x => { let n = 0; while (PARENT[x]) { x = PARENT[x]; n++; } return n; }, dir = deep(r) !== deep(a) ? (deep(r) > deep(a) ? 'in' : 'out') : (ORDER[r] || 0) > (ORDER[a] || 0) ? 'in' : 'out', swap = () => { ui.route = r; render(); };
  Native.buzz('tick'); if (r === 'alerts') Lock.check(); if (['friends', 'group'].includes(r) && S().social) Cloud.meet();
  // Switching tabs is instant. Only going deeper into a page, or back out, slides.
  if (!document.startViewTransition || calm() || document.hidden || !(deep(r) || deep(a))) return swap();
  document.documentElement.dataset.go = dir;
  const v = document.startViewTransition(swap), end = () => { if (ui.sliding === v) ui.sliding = null; }; ui.sliding = v; v.ready.catch(() => {}); v.finished.then(end, end);
}
// The home ring fills and the number counts up when you arrive.
function fillHome() {
  const box = document.querySelector('.hero .rg'); if (!box || calm()) return; const m = minsOn()[today()] || 0, p = m / S().goal, big = document.querySelector('.hero .disp'), pc = box.querySelector('b'), t0 = performance.now(); if (!m) return;
  const step = now => { if (!box.isConnected) return; const x = Math.min(1, (now - t0) / 520), e = 1 - (1 - x) ** 3; box.querySelector('svg').outerHTML = dial(S().style, 104, p * e); pc.textContent = Math.round(p * e * 100) + '%'; big.textContent = hm(m * e); if (x < 1) requestAnimationFrame(step); }; step(t0);
}
// Asked once, at the moment it is useful, instead of when the app first opens.
function offerAlerts() {
  if (S().alerts || !(Native.phone || !Native.preview() && 'Notification' in window && Notification.permission === 'default')) return;
  openSheet("Tell you when time's up?", `<p>StudyVale can tell you when your timer ends, how long is left, and when a planned session is coming up${Native.phone ? ', even with your phone locked' : ''}.</p>`, async () => { closeSheet(); await Alerts.turnOn(); return false; }, 'Turn on notifications', '<button type="button" class="btn alt" data-a="noalerts">Not now</button>');
}
function celebrate() { if (calm()) return; const d = document.createElement('div'); d.className = 'burst'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = [...Array(34)].map((_, i) => { const a = i / 34 * 6.283 + Math.random() * .3, r = 90 + Math.random() * 170; return `<i style="--x:${(Math.cos(a) * r).toFixed()}px;--y:${(Math.sin(a) * r - 60).toFixed()}px;--r:${(Math.random() * 540).toFixed()}deg;--k:var(--s${i % 5 + 1});animation-delay:${(Math.random() * .12).toFixed(2)}s"></i>`; }).join(''); document.body.append(d); setTimeout(() => d.remove(), 1700); }
let last = '';
function tick() {
  Alerts.tick(); const t = T(); if (t.live && t.run) tickTimer(); Rooms.tick(); Sound.tick();
  const n = T(), g = goalSecs(n), e = elapsed(n), c = clock(g ? g - e : e), title = n.live ? `${c} ${n.phase === 'break' ? 'break' : sub(n.sub).name}` : 'StudyVale';
  if (title !== last) document.title = last = title;
  const el = document.getElementById('time'); if (el && el.textContent !== c || el && !el.dataset.d) { el.textContent = c; el.dataset.d = 1; el.classList.toggle('long', c.length > 5); document.getElementById('dial').innerHTML = dial(S().style, 264, g ? e / g : (e % 3600) / 3600); }
  const m = document.getElementById('mini'); if (m) m.textContent = `${n.phase === 'break' ? 'Break' : sub(n.sub).name} ${c}`;
  if (ui.now !== today()) { const was = ui.now; ui.now = today(); if (was) { if (ui.day === was) ui.day = ui.now; Store.rev++; render(); } }
}

const ACT = {
  go: r => { if (r === 'planner') ui.day = today(); if (r === 'stats') ui.off = 0; go(r); }, back: () => go(PARENT[ui.route] || 'home'), close: closeSheet,
  // timer
  start: () => { startTimer(); offerAlerts(); }, pause: pauseTimer, finish: () => endTimer(), more: () => setT({ len: T().len + 5 }), scrap: () => confirmSheet('Discard this session?', 'The time on the stopwatch will not be saved.', 'Discard', () => setT({ ...IDLE })),
  len: v => setT({ len: Math.min(720, Math.max(5, T().len + +v)) }), tmode: m => setT({ mode: m, round: 1 }), pick: pickSubject, topic: editTopic,
  focuson: id => { if (!T().live) setT({ sub: id, topic: '', plan: '' }); go('focus'); },
  startplan: id => { const p = plansOn(today()).find(x => x.id === id) || { ...Store.docs[id], id, got: 0 }; closeSheet(); if (T().live) { go('focus'); return toast('Finish the session you are in first'); } setT({ ...IDLE, mode: T().mode === 'pomodoro' ? 'pomodoro' : 'timer', sub: p.sub, topic: p.topic || '', plan: id, len: Math.min(720, Math.max(1, p.mins - (p.done ? 0 : p.got))) }); go('focus'); },
  length: timerLength, setlen: m => { setT({ len: +m }); closeSheet(); }, customgoal: customGoal,
  tick: id => { const k = ui.route === 'planner' ? ui.day : today(), p = plansOn(k).find(x => x.id === id); if (!p) return; if (p.done) return toast('Already done. Edit it in Statistics'); if (k > today()) return toast('You can tick this off on the day'); const d = day(k); if (k === today()) d.setTime(Date.now()); else if (p.time) d.setHours(...p.time.split(':')); const s = saveSession({ sub: p.sub, topic: p.topic || '', start: d.getTime(), mins: p.mins - p.got, day: k, how: 'manual', plan: id }); toast(gained(`Logged ${hm(p.mins - p.got)} of ${sub(p.sub).name}`), () => Store.del(s)); },
  manual: addManual, session: editSession, delsession: id => { const s = Store.docs[id]; closeSheet(); Store.del(id); toast('Session deleted', () => Store.put(id, s)); },
  // topics
  topics: id => { if (id) ui.tsub = id; ui.trag = ''; closeSheet(); go('topics'); }, tsub: id => { ui.tsub = id; ui.trag = ''; render(); }, trag: k => { ui.trag = k || ''; render(); }, rag: (id, c) => setRag(id, c), addtopics: addTopics, examboard: (id, c) => Spec.load().then(() => pickBoard(id, c), () => toast('Could not load the topics. Try again')), tsec: i => openSec(+i), opt: (_, el) => { el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'); Native.buzz('tick'); }, edittopic: editTopicItem,
  studytopic: id => { const t = Store.docs[id]; if (!t) return; closeSheet(); if (T().live) { go('focus'); return toast('Finish the session you are in first'); } setT({ ...IDLE, mode: 'timer', sub: t.sub, topic: t.name, plan: '', len: 25 }); go('focus'); startTimer(); offerAlerts(); },
  plantopic: id => { const t = Store.docs[id]; if (!t) return; const p = newId('plan'); Store.put(p, { k: 'plan', sub: t.sub, topic: t.name, date: today(), time: slotToday(25), mins: 25 }); toast(`${t.name} is in today's plan`, () => Store.del(p)); },
  // universe
  planet: planetSheet, activate: id => { setS({ planet: id }); closeSheet(); toast(`${planetName(PL[id])} is active. Your study time grows it now`); Native.buzz('good'); }, zoom: f => Uni.zoomBy(+f), scenes: sceneSheet, setscene: k => { setS({ scene: k }); sceneSheet(); }, setship: k => { setS({ ship: k }); Native.buzz('light'); }, settrail: k => { setS({ trail: k }); Native.buzz('light'); }, setsky: k => { setS({ sky: k }); Native.buzz('light'); }, visit,
  roff: v => { ui.roff = Math.min(0, ui.roff + +v); render(); }, sharerecap: shareRecap, seerecap: () => { const d = recapDue(); ui.roff = d ? d.o : 0; if (d) setS({ recapSeen: d.a }); go('recap'); },
  // study together
  together: gid => newRoom(gid), room: id => { ui.rid = id; go('room'); Rooms.load(id).then(() => { if (ui.route === 'room') render(); }); }, roomyes: id => Rooms.answer(id, true), roomno: id => Rooms.answer(id, false), launch: () => Rooms.go(), board: () => Rooms.board(), roomadd: addToRoom, leaveroom: () => confirmSheet('Leave this session?', T().room === ui.rid ? 'Your timer carries on, but on your own.' : 'You can start another one at any time.', 'Leave', () => Rooms.leave()),
  unlock: () => SVNative.timer.unlock(), allow: k => { SVNative.timer.allow(k); }, lockhelp: async () => { await Lock.check(); lockSheet(); },
  // stats
  period: p => { ui.period = p; ui.off = 0; render(); }, chart: k => setS({ chart: k }), off: v => { ui.off = Math.min(0, ui.off + +v); render(); }, many: () => { ui.many += 60; render(); }, gradesfor: id => { ui.sub = id; go('grades'); }, grade: (id, s) => editGrade(id, s),
  // planner
  plan: id => editPlan(id, ui.route === 'planner' ? ui.day : today()), day: k => { ui.day = k; render(); }, week: v => { ui.day = add(ui.day, +v); render(); }, exam: id => editExam(id),
  delplan: id => { const p = Store.docs[id]; closeSheet(); Store.del(id); toast('Removed from planner', () => Store.put(id, p)); }, skipplan: id => { const p = Store.docs[id]; closeSheet(); Store.patch(id, { skip: [...(p.skip || []), ui.day] }); toast('Removed for this day', () => Store.put(id, p)); },
  fill: () => { if (needSub()) return; const p = suggest({ days: 7 }); if (!p.length) return toast('Your week already covers your goal'); const ids = {}; p.forEach(x => ids[newId('plan')] = { k: 'plan', ...x }); Store.putAll(ids); toast(`Added ${p.length} sessions`, () => Store.del(...Object.keys(ids))); },
  // coach
  say: (_, el) => askCoach(el.dataset.t), clearchat: () => Store.del('chat'), addplan: i => { const m = chat().map(x => ({ ...x })), p = m[i]; if (!p || p.added) return; const ids = {}; p.plan.forEach(x => ids[newId('plan')] = { k: 'plan', ...x }); p.added = true; Store.putAll({ ...ids, chat: { k: 'chat', msgs: m } }); toast(`Added ${p.plan.length} sessions`, () => { p.added = false; Store.del(...Object.keys(ids)); setChat(m); }); },
  // friends
  addfriend: addFriend, copycode: () => copyText(`Study with me on StudyVale. My friend code: ${myCode()}`, 'Code copied. Send it to a friend'), challenge: setChallenge, cheer: id => { const f = Store.docs[id]; copyText(`Nice work on ${hm(f.mins)} this week, ${f.name}. Keep going!`, `Message for ${f.name} copied. Paste it to them`); }, friend: id => { const f = Store.docs[id]; openSheet(f.name, `<div class="tri"><div><span class="stat">${hm(f.mins)}</span><span class="sm mut">that week</span></div><div><span class="stat">${f.streak}</span><span class="sm mut">day streak</span></div><div><span class="stat">${f.level}</span><span class="sm mut">level</span></div></div><p class="sm mut">From the code sent on ${nice(f.date)}.</p>`, null, '', `<button type="button" class="btn bad" data-a="del:${id}">Remove friend</button>`); },
  // profile
  style: k => setS({ style: k }), mode: m => setS({ mode: m }), accent: i => setS({ accent: +i }), stage: k => setS({ stage: k }), goal: v => setS({ weekMins: 0, goal: Math.min(1440, Math.max(5, Math.round((S().goal + +v) / 5) * 5)) }),
  alert: (k, v) => setS({ alerts: { ...prefs(), [k]: k === 'daily' ? v || '' : +v } }), noalerts: () => { setS({ alerts: { ...prefs(), on: false } }); closeSheet(); }, testalert: () => { const a = { id: 5, kind: 'daily', at: Date.now() + 5000, title: 'Notifications are working', body: 'This is what a StudyVale alert looks like.', route: 'home' }; if (Native.phone) { SVNative.now(a); toast('Coming in 5 seconds. Lock your phone to see it'); } else { banner(a.title, a.body, 'bell'); chime(1); Native.webNotify(a); } }, exact: () => SVNative.exact(), note: (r, w) => { document.getElementById('banner').innerHTML = ''; if (r) openFrom(typeof w === 'string' ? r + ':' + w : r); }, rest: i => { const r = S().rest, n = r.includes(+i) ? r.filter(x => x !== +i) : [...r, +i]; if (n.length > 6) return toast('Keep at least one study day'); setS({ rest: n }); },
  subject: id => editSubject(id), delsubject: id => { closeSheet(); Store.patch(id, { gone: true }); toast('Subject removed. Its study time is kept', () => Store.patch(id, { gone: false })); }, del: id => { const d = Store.docs[id]; closeSheet(); Store.del(id); toast('Deleted', () => Store.put(id, d)); },
  export: exportData, import: importData, demo: () => { Store.putAll(exampleData()); earnDays(Object.keys(minsOn())); toast('Example data added'); }, cleardemo: () => { Store.del(...demoIds()); setS({ seen: [] }); newBadges(); toast('Example data removed'); }, reset: () => confirmSheet('Delete everything?', 'This removes every subject, session, plan and setting from your account. It cannot be undone. Back up first if you might want it back.', 'Delete everything', () => { Store.del(...Object.keys(Store.docs)); ui.ob = newOb(); ui.route = 'home'; }),
  update: () => Update.show(), checkupdate: () => Update.check(true), laterupdate: () => { closeSheet(); toast('I will remind you tomorrow'); }, skipupdate: () => { Update.save({ skip: Update.next && Update.next.build }); closeSheet(); toast('Skipped. It is in Profile if you change your mind'); },
  // live friends and account
  social: () => { const n = document.getElementById('sname').value.trim(); if (!n) return toast('Type the name friends will see'); setS({ social: true, name: n }); Cloud.meet(); setTimeout(useInvite, 900); }, socialoff: () => confirmSheet('Turn friends off?', 'You will stop sharing your hours. Your friends stay on your list if you turn it back on.', 'Turn off', () => { setS({ social: false }); Cloud.hide(); }), meet: () => { Cloud.socialError = false; Cloud.meet(); },
  askfriend: askFriend, sharecode: async () => { const t = `Study with me on StudyVale. My friend code is ${Cloud.social.code.slice(0, 4)} ${Cloud.social.code.slice(4)}${CONFIG.website ? '. Get the app: ' + CONFIG.website + '?code=' + Cloud.social.code : ''}`; if (!await Native.share(t)) copyText(t, 'Code copied. Send it to a friend'); }, newcode: () => confirmSheet('Get a new code?', 'Your old code stops working. Friends you already have are not affected.', 'Get a new code', async () => { try { await Cloud.call('sv_new_code'); await Cloud.meet(); toast('You have a new code'); } catch (e) { return fail(authError(e)); } }),
  answer: async (id, y) => { try { await Cloud.call('sv_answer', { p_user: id, p_yes: y === '1' }); if (y === '1') Cloud.push(); await Cloud.meet(); if (y === '1') toast('You are now friends'); } catch (e) { toast(authError(e)); } }, pal: openPal, join: () => { go('focus'); if (!T().live) startTimer(); },
  sendcheer: async (id, k) => { closeSheet(); try { const r = await Cloud.call('sv_cheer', { p_user: id, p_kind: +k }); if (r === 'sent') Cloud.push(); toast(r === 'sent' ? 'Cheer sent' : r === 'slow' ? 'That is plenty of cheers for now. Try again later' : 'You are not friends any more'); Native.buzz('light'); } catch (e) { toast(authError(e)); } },
  unfriend: id => confirmSheet('Remove this friend?', 'You will stop seeing each other\'s hours.', 'Remove', async () => { try { await Cloud.call('sv_remove', { p_user: id, p_block: false }); await Cloud.meet(); if (ui.route === 'talk') go('friends'); } catch (e) { return fail(authError(e)); } }), block: id => confirmSheet('Block this person?', 'They are removed from your friends, cannot message you or send requests, and you will not share a group any more.', 'Block', async () => { try { await Cloud.call('sv_remove', { p_user: id, p_block: true }); delete Talk.box[id]; await Cloud.meet(); if (['talk', 'group'].includes(ui.route)) go('friends'); toast('Blocked'); } catch (e) { return fail(authError(e)); } }),
  ftab: k => { ui.ftab = k; render(); }, talk: id => { ui.pal = id; go('talk'); }, quick: (_, el) => Talk.send(el.dataset.t), asktime: askTime, jump: () => { const l = document.getElementById('msgs'); l.scrollTo({ top: l.scrollHeight, behavior: calm() ? 'auto' : 'smooth' }); }, resend: ref => { const m = Talk.at(ui.pal).msgs.find(x => x.ref === ref); if (m) Talk.send(m.text, m); }, report: reportPal,
  msgalerts: async () => { setS({ alerts: { ...prefs(), friends: true } }); await Alerts.turnOn(); },
  group: id => { ui.gid = id; go('group'); }, newgroup: newGroup, editgroup: editGroup, addto: addToGroup, member: openMember, sethours: n => { const e = document.getElementById('f-n'); e.value = n; e.dispatchEvent(new Event('input', { bubbles: true })); },
  pickpal: (id, el) => { const box = el.closest('#who'), f = el.closest('form'), l = f.elements.who.value ? f.elements.who.value.split(',') : [], had = l.includes(id); if (!had && l.length >= +box.dataset.max) return fail(`A group can have ${GROUP_MAX} people.`); const n = had ? l.filter(x => x !== id) : [...l, id]; f.elements.who.value = n.join(','); el.setAttribute('aria-pressed', !had); const t = el.querySelector('.tick'); t.classList.toggle('on', !had); t.firstChild.innerHTML = had ? '' : ic('check', 14); fail(''); Native.buzz('tick'); const c = document.getElementById('count'); if (c) c.textContent = `${n.length + 1} of ${GROUP_MAX}`; },
  ganswer: async (id, y) => { try { await Cloud.call('sv_group_answer', { p_group: id, p_yes: y === '1' }); if (y === '1') { Cloud.push(); Native.buzz('good'); } await Cloud.meet(); if (y === '1') { ui.gid = id; go('group'); toast('You joined the group'); } } catch (e) { toast(authError(e)); } },
  leavegroup: id => confirmSheet('Leave this group?', 'Your hours stop counting towards its challenge. Someone in it can invite you back.', 'Leave', async () => { try { await Cloud.call('sv_group_answer', { p_group: id, p_yes: false }); await Cloud.meet(); closeSheet(); go('friends'); return false; } catch (e) { return fail(authError(e)); } }),
  kick: id => { const g = ui.gid; confirmSheet('Remove them from the group?', 'Their hours stop counting towards the challenge.', 'Remove', async () => { try { await Cloud.call('sv_group_kick', { p_group: g, p_user: id }); await Cloud.meet(); } catch (e) { return fail(authError(e)); } }); },
  addemail: () => Login.open('new'), signin: () => Login.open('in'), lmode: k => Login.to(k), lagain: () => Login.again(), lskip: () => Login.skip(), showpw: (_, el) => { const i = document.getElementById('l-pw'), on_ = i.type === 'password'; i.type = on_ ? 'text' : 'password'; el.setAttribute('aria-label', on_ ? 'Hide password' : 'Show password'); el.style.color = on_ ? 'var(--accent)' : ''; i.focus({ preventScroll: true }); }, newpw: () => openSheet('Change your password', `<label class="f"><span>New password</span><input class="in" name="p" type="password" autocomplete="new-password" minlength="8" maxlength="72" placeholder="At least 8 characters"></label>`, async d => { if ((d.p || '').length < 8) return fail('Use at least 8 characters.'); try { await Cloud.password(d.p); toast('Your password is changed'); } catch (e) { return fail(authError(e)); } }, 'Save'), signout: () => confirmSheet('Log out?', 'Everything is saved to your account. This phone will be cleared until you log in again.', 'Log out', async () => { try { await Cloud.leave(false); } catch (e) { return fail(authError(e)); } }), delaccount: () => confirmSheet('Delete your account?', 'This removes your subjects, sessions, timetable, grades and friends from our servers and this phone. It cannot be undone.', 'Delete my account', async () => { try { await Cloud.leave(true); toast('Your account is deleted'); } catch (e) { return fail(authError(e)); } }),
  // forms
  choose: (_, el) => { const f = el.closest('form'), n = el.dataset.n; f.elements[n].value = el.dataset.t; for (const b of f.querySelectorAll(`[data-n="${n}"]`)) b.setAttribute('aria-pressed', b === el); if (n === 'per') goalSum(); if (n === 'kind') { const free = el.dataset.t === 'free'; f.querySelector('[data-if]').hidden = free; f.querySelector('[data-label]').textContent = free ? 'What is it?' : 'Topic'; } const tp = document.getElementById('topics'); if (n === 'sub' && tp) tp.innerHTML = topicPills(el.dataset.t); },
  bump: (_, el) => { const f = el.closest('form'), i = f.elements[el.dataset.n]; const st = Math.abs(+el.dataset.t); let v = +i.value + +el.dataset.t; if (+i.value % st) v = +el.dataset.t > 0 ? Math.ceil(+i.value / st) * st : Math.floor(+i.value / st) * st; i.value = Math.min(+i.dataset.max, Math.max(+i.dataset.min, v)); f.querySelector(`[data-out="${el.dataset.n}"]`).textContent = hm(+i.value); }, usetopic: (_, el) => { document.getElementById('f-topic').value = el.dataset.t; },
  // first run
  obstage: k => { if (ui.ob.stage !== k) ui.ob.subs = []; ui.ob.stage = k; render(); }, obsub: (_, el) => { const n = el.dataset.t, o = ui.ob; o.subs = o.subs.includes(n) ? o.subs.filter(x => x !== n) : [...o.subs, n]; o.err = ''; render(); }, obgoal: m => { Object.assign(ui.ob, { goal: +m, week: 0, own: false }); render(); }, obrest: i => { const o = ui.ob; o.rest = o.rest.includes(+i) ? o.rest.filter(x => x !== +i) : [...o.rest, +i].slice(0, 6); if (o.week) o.goal = Math.max(5, Math.round(o.week / (7 - o.rest.length))); render(); }, obback: () => { ui.ob.step--; ui.ob.err = ''; render(); },
  obnext: () => { const o = ui.ob; if (o.step === 1 && !o.subs.length) { o.err = 'Pick at least one subject.'; return render(); } if (o.step < 2) { o.step++; o.err = ''; return render(); } const each = Math.max(30, Math.round((o.week || o.goal * (7 - o.rest.length)) / o.subs.length / 30) * 30), docs = { settings: { ...DEFAULTS, name: o.name.trim(), stage: o.stage, goal: o.goal, weekMins: o.week, rest: o.rest, pid: Math.random().toString(36).slice(2, 12) } }; o.subs.forEach((n, i) => docs[newId('subject') + i] = { k: 'subject', name: n, c: i % 8 + 1, icon: iconFor(n), target: each, goal: '', n: i }); ui.route = 'home'; docs.settings.xp0 = 1; if (o.news) docs.settings.news = true; Store.putAll(docs); setTimeout(useInvite, 1200); },
  obdemo: () => { ui.route = 'home'; Store.putAll({ settings: { ...DEFAULTS, name: ui.ob.name.trim(), stage: ui.ob.stage, pid: Math.random().toString(36).slice(2, 12) } }); Store.putAll(exampleData()); firstXp(); setS({ seen: badges().filter(b => b.got).map(b => b.id) }); },
};
addEventListener('click', e => {
  if (e.target.id === 'sheet') return performance.now() - sheetAt > 350 && closeSheet();
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; e.preventDefault();
  const [a, v, w] = el.dataset.a.split(':'); if (ACT[a]) ACT[a](v || undefined, ['grade', 'alert', 'answer', 'sendcheer', 'ganswer', 'rag', 'examboard'].includes(a) || a === 'note' && w ? w : el);
});
addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
  if (f.dataset.f === 'say') { const e = document.getElementById('say'), q = e.value; if (!q.trim()) return; e.value = ''; grow(e); return Talk.send(q); }
  if (f.dataset.f === 'ask') { const q = d.q; f.reset(); return askCoach(q); }
  if (f.dataset.f === 'obadd') { const n = (d.q || '').trim(); if (n && !ui.ob.subs.some(x => x.toLowerCase() === n.toLowerCase())) ui.ob.subs.push(n); f.reset(); ui.ob.err = ''; render(); return; }
  if (f.dataset.f === 'login') return Login.send(d);
  if (f.dataset.f === 'sheet') { const s = sheetSave; if (!s) return closeSheet(); const r = await s(d); if (r !== false && sheetSave === s) closeSheet(); }
});
addEventListener('change', e => { const c = e.target.dataset.c; const on_ = e.target.checked; if (['plain', 'sound', 'showSubject', 'ambient', 'visit', 'recapName', 'news'].includes(c)) { setS({ [c]: on_ }); if (c === 'showSubject') shared(); if (c === 'visit') { toast(on_ ? 'Friends can visit your universe' : 'Your universe is private again'); Cloud.meet(); } } if (c === 'alerts') { if (on_) Alerts.turnOn().then(ok => ok || render()); else setS({ alerts: { ...prefs(), on: false } }); } if (/^alert-/.test(c || '')) setS({ alerts: { ...prefs(), [c.slice(6)]: c === 'alert-daily' ? e.target.value : on_ } }); if (c === 'feature') { const k = e.target.value; setS({ off: e.target.checked ? S().off.filter(x => x !== k) : [...S().off, k] }); } });
let nameT; addEventListener('input', e => { const c = e.target.dataset.c, v = e.target.value; if (['f-h', 'f-m'].includes(e.target.id)) goalSum(); if (e.target.id === 'f-n') { for (const b of document.querySelectorAll('[data-a^="sethours"]')) b.setAttribute('aria-pressed', b.dataset.a === 'sethours:' + +v); const o = document.getElementById('share-out'); if (o) o.textContent = shareOut(+v, document.querySelector('.sheet').dataset.g); } if (c === 'obname') ui.ob.name = v; if (c === 'name') { clearTimeout(nameT); nameT = setTimeout(() => setS({ name: v.trim() }), 500); } });
addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  const s = document.querySelector('.sheet'); if (e.key === 'Tab' && s) { const l = [...s.querySelectorAll('button,input:not([type=hidden]),select,textarea')].filter(x => x.offsetParent); if (!l.length) return; if (e.shiftKey && (document.activeElement === l[0] || document.activeElement === s)) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === l[l.length - 1]) { e.preventDefault(); l[0].focus(); } }
});
new MutationObserver(() => { if (S().mode === 'auto') render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (S().mode === 'auto') render(); });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { for (const e of document.querySelectorAll('[data-art]')) paintArt({ querySelectorAll: () => [e] }); }, 150); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

function boot(saved) {
  if (saved && saved.route) Object.assign(ui, saved);
  Store.load(); if (Lock.act) { booted = true; Lock.apply(Lock.act); Lock.act = null; booted = false; } Store.listeners.push(kind => { if (kind !== 'status') { Alerts.plan(); Cloud.devices(); if (Store.ready && Store.docs.settings && !S().xp0 && !firstXp.t) firstXp.t = setTimeout(() => { firstXp.t = 0; firstXp(); }, 600); } if (kind !== 'status' || ['profile', 'data', 'account'].includes(ui.route)) render(); }); render(); setInterval(tick, 250); Store.connect(); setTimeout(warmArt, 900); booted = true; Lock.send(); if (Store.docs.settings && !S().xp0) setTimeout(firstXp, 1200); if (later) openFrom(later);
  if (window.claude && claude.use) claude.use('sample').then(s => { sampler = s; if (ui.route === 'coach') render(); }, () => {});
  const t = T(); if (t.live && t.run && t.mode === 'stopwatch' && elapsed(t) > 4 * 3600) openSheet('Still revising?', `<p>Your ${h(sub(t.sub).name)} stopwatch has been running for ${hm(elapsed(t) / 60)}. If you forgot to stop it, finish now and correct the time.</p>`, () => { closeSheet(); endTimer(); return false; }, 'Finish and correct it', '<button type="button" class="btn alt" data-a="close">Keep going</button>');
}
// Swipe a sheet down to close it. Hold plus or minus to keep going.
let drag = null, held; addEventListener('pointerdown', e => {
  const s = e.target.closest('.sheet'), top = s && (e.target.closest('.grab') || e.clientY - s.getBoundingClientRect().top < 70 && !e.target.closest('button,input,textarea')); if (top) drag = { s, y: e.clientY };
  const b = e.target.closest('[data-a^="bump"],[data-a^="goal:"],[data-a^="len:"]'); clearTimeout(held); if (b) { const act = b.dataset.a, n = b.dataset.n, d = b.dataset.t, again = () => { const x = b.isConnected ? b : document.querySelector(`[data-a="${act}"]${n ? `[data-n="${n}"][data-t="${d}"]` : ''}`); if (x) x.click(); held = setTimeout(again, 110); }; held = setTimeout(again, 450); }
});
addEventListener('pointermove', e => { if (drag) { const d = Math.max(0, e.clientY - drag.y); drag.s.style.transform = `translateY(${d}px)`; drag.d = d; } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { clearTimeout(held); if (!drag) return; const { s, d } = drag; drag = null; if (d > 110) closeSheet(); else { s.style.transition = 'transform .2s'; s.style.transform = ''; setTimeout(() => s.style.transition = '', 220); } });
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ route: ['talk', 'group', 'room', 'visit'].includes(ui.route) ? 'friends' : ui.route, day: ui.day, period: ui.period, off: ui.off, sub: ui.sub, ob: ui.ob }));
// Lift sheets above the on-screen keyboard where the system does not do it.
if (window.visualViewport) visualViewport.addEventListener('resize', () => { const v = visualViewport, k = v.scale > 1.01 ? 0 : Math.max(0, innerHeight - v.height - v.offsetTop); document.documentElement.style.setProperty('--kb', (k > 80 ? k : 0) + 'px'); const l = document.getElementById('msgs'); if (l) l.scrollTop = l.scrollHeight; });
// Phone app: the Android back button, opening from a notification, and leaving or returning to the app.
// Opened from a friend's invite link: take them straight to adding that friend.
const invite = { code: (new URLSearchParams(location.search).get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '') };
function useInvite() {
  if (invite.code.length !== 8 || !Store.docs.settings || !Cloud.on() || document.getElementById('sheet')) return;
  if (!S().social) return go('friends'); if (Cloud.social && Cloud.social.code === invite.code) { invite.code = ''; return; }
  const c = invite.code; invite.code = ''; go('friends'); askFriend(c); try { history.replaceState(null, '', location.pathname); } catch (e) {}
}
function goBack() { if (ui.locked) return; if (document.getElementById('sheet')) return closeSheet(); if (Login.shown) return Login.close(); if (PARENT[ui.route]) return go(PARENT[ui.route]); if (ui.route !== 'home') return go('home'); if (!Store.docs.settings && ui.ob.step) { ui.ob.step--; return render(); } if (window.SVNative) SVNative.leave(); }
let booted = false, later = null;
function openFrom(r) {
  if (!booted) { later = r; return; } if (!Store.docs.settings) return; const [p, x] = String(r).split(':'); if (p === 'groups') { ui.ftab = 'groups'; return ui.route === 'friends' ? render() : go('friends'); }
  if (p === 'talk') { if (!S().social) return; if (ui.route === 'talk' && ui.pal !== x) ui.route = 'friends'; ui.pal = x; Talk.load(x); } if (p === 'room') { if (!S().social || !x) return go('friends'); const r = Rooms.open().find(o => o.id === x); if (!r || !r.joined) { if (T().room === x) return go('focus'); return go('friends'); } ui.rid = x; Rooms.load(x); } if (p === 'group') { ui.gid = x; if (ui.route === 'group') return render(); } if (PAGES[p]) go(p);
}
// An alert that arrives while the app is open, and this phone's address for alerts.
addEventListener('sv-push', () => { if (S().social) Cloud.meet(); }); addEventListener('sv-token', e => Cloud.address(e.detail));
addEventListener('sv-pause', () => { clearTimeout(Alerts.t); Alerts.send(); if (Native.phone) Native.copy(Store.KEY); Store.push(); });
addEventListener('sv-timer', e => { Lock.seen = Date.now(); if (booted) { Lock.apply(e.detail); SVNative.timer.ack(); Lock.sent = ''; Lock.send(); } });
addEventListener('sv-unlocked', () => Lock.look()); addEventListener('sv-screen', () => Lock.look());
addEventListener('sv-resume', () => { Lock.check().then(c => { if (c && document.querySelector('#sheet [data-a^=allow]')) lockSheet(); }); Lock.sent = ''; Lock.pull(); Lock.look(); if (Date.now() - Update.checked > 6e5) Update.check(); tick(); Alerts.sent = ''; Alerts.plan(); });
if (hot && hot.ready) hot.ready(boot); else Native.recover(Store.KEY).then(() => Lock.pull()).then(() => { boot(hot && hot.data); if (window.SVNative) SVNative.ready(); Alerts.plan(); setTimeout(useInvite, 1800); setInterval(() => Login.invite(), 12000); Update.opened(); if ('serviceWorker' in navigator && !Native.phone && !Native.preview() && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(() => {}); });
