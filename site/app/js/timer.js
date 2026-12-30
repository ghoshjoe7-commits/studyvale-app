// The study timer. It stores WHEN you started, so closing the app never loses time.
const T = () => ({ k: 'timer', mode: 'timer', sub: '', topic: '', plan: '', len: 25, run: 0, acc: 0, phase: 'focus', round: 1, live: false, first: 0, room: '', rlen: 0, mates: 0, ...(Store.docs.timer || {}) });
const setT = p => { const { u, ...t } = { ...T(), ...p }; Store.put('timer', t); };
const elapsed = (t, now = Date.now()) => (t.acc + (t.run ? Math.max(0, now - t.run) : 0)) / 1000;
const goalSecs = t => t.room && t.rlen ? t.rlen : t.phase === 'break' ? (t.round % 4 ? 5 : 15) * 60 : t.mode === 'stopwatch' ? 0 : (t.mode === 'pomodoro' ? 25 : t.len) * 60;
const IDLE = { run: 0, acc: 0, live: false, first: 0, phase: 'focus', room: '' };
const timerSub = t => t.sub && Store.docs[t.sub] && !Store.docs[t.sub].gone ? t.sub : (subjects()[0] || {}).id || '';

function startTimer() {
  const t = T(), id = timerSub(t); if (!id) return go('subjects');
  setT({ sub: id, live: true, run: Date.now(), first: t.first || Date.now() }); wakeSound(); Native.buzz('light'); shared(); setTimeout(() => Lock.first(), 700);
}
function pauseTimer() { const t = T(); setT({ acc: t.acc + Date.now() - t.run, run: 0 }); Native.buzz('light'); shared(); }
const shared = () => { if (S().social) setTimeout(() => Cloud.meet(), 300); if (T().room) Rooms.beat(); };   // tell friends you started or stopped
// Always stop the timer first, then log: saving redraws the page, which checks the timer again.
function logSession(t, secs, how) {
  const first = t.first || Date.now() - secs * 1000;
  return saveSession({ sub: t.sub, topic: t.topic || '', start: first, mins: Math.max(1, Math.round(secs / 60)), day: key(new Date(first)), how: how || t.mode, plan: t.plan || '' });
}
// Every new session goes through here, so it can grow a planet, earn XP and tick off goals. ui.gain says what it did.
function saveSession(d, id = newId('session')) {
  const w0 = worlds(), x0 = xp(), a = w0.active;
  Store.put(id, { k: 'session', pl: a.id, ...d }); earnDays([d.day]); newBadges();
  const w = worlds(), pl = PLANETS.filter(p => w.grow[p.id] > w0.grow[p.id]).sort((p, q) => (q === a) - (p === a) || q.n - p.n)[0] || w.active;
  ui.gain = { id, xp: xp() - x0, pl: pl.id, from: w0.p(pl.id), to: w.p(pl.id), found: w.open.slice(w0.open.length).map(p => p.id) }; return id;
}
function endTimer(secs) {
  const t = T(); if (!t.live) return; secs = secs == null ? elapsed(t) : secs; const g = goalSecs(t); if (g) secs = Math.min(secs, g);
  if (t.phase === 'break') { setT({ ...IDLE, round: t.round + 1 }); return; }
  if (t.room) Rooms.home(t.room, secs);
  if (secs < 60) { setT({ ...IDLE }); toast('Under a minute, so nothing was saved'); return; }
  setT({ ...IDLE, round: 1, plan: '' }); const id = logSession(t, secs); Rooms.xp(t, secs, id); ui.locked ? ui.held = id : openDone(id); Native.buzz('good'); shared();
}
// Runs a few times a second while the app is open, and once on opening to catch up.
function tickTimer() {
  const t = T(); if (!t.live || !t.run) return;
  const g = goalSecs(t); if (!g || elapsed(t) < g) return;
  if (Lock.on() && Date.now() - Lock.seen > 4000) return Lock.pull();   // it may have been paused on the lock screen
  const end = t.run + g * 1000 - t.acc;
  if (t.mode !== 'pomodoro') { chime(); endTimer(g); return; }
  if (t.phase === 'focus') { setT({ phase: 'break', run: end, acc: 0, first: 0 }); logSession(t, g); chime(); toast(`Saved ${hm(g / 60)}. Time for a break`); Native.buzz('good'); }
  else { setT({ ...IDLE, round: t.round + 1 }); chime(); toast('Break over. Start when you are ready'); Native.buzz('good'); }
  tickTimer();
}
let actx; const wakeSound = () => { try { actx = actx || new AudioContext(); actx.resume(); } catch (e) {} };
function chime(n = 3) {
  if (!S().sound || !actx || Date.now() - bootAt < 1500) return;
  try { [523, 659, 784].slice(0, n).forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * .18; o.frequency.value = f; o.connect(g); g.connect(actx.destination); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.start(t); o.stop(t + .75); }); } catch (e) {}
}
const bootAt = Date.now();
function newBadges() { const got = badges().filter(b => b.got && !S().seen.includes(b.id)); if (!got.length) return; setS({ seen: [...S().seen, ...got.map(b => b.id)] }); if (on('badges')) { const say = () => document.querySelector('#toast button') ? setTimeout(say, 3000) : toast(`Badge earned: ${got.map(b => b.name).join(', ')}`); setTimeout(say, 700); } }


// The timer on the lock screen (Android). The phone keeps its own copy, so the buttons there work with StudyVale closed.
// When the app is back it asks what was pressed, and catches up.
const Lock = {
  on: () => !!(window.SVNative && SVNative.timer), seen: 0, sent: '', act: null, over: null,
  marks(t, g) {
    const a = prefs(), s = sub(t.sub), name = [s.name, t.topic].filter(Boolean).join(', '), out = [];
    if (g && t.phase === 'break') { if (a.end) out.push({ e: g, t: 'Break over', b: `Ready for round ${t.round + 1} of ${s.name}?` }); return out; }
    if (g) { if (a.warn && g > (a.warn + 1) * 6e4) out.push({ e: g - a.warn * 6e4, t: `${a.warn} ${a.warn === 1 ? 'minute' : 'minutes'} left`, b: name }); if (a.end) out.push({ e: g, t: "Time's up", b: `${hm(g / 6e4)} of ${name} done. ${t.mode === 'pomodoro' ? 'Take a break.' : 'Nice work.'}` }); return out; }
    return [1, 2, 3].map(n => ({ e: n * 36e5, t: `${n} ${n === 1 ? 'hour' : 'hours'} of ${s.name}`, b: n === 1 ? 'Good going. A short break helps it stick.' : 'Still studying? Finish the stopwatch if not.' }));
  },
  state() {
    const t = T(), a = prefs(); if (!t.live || !a.lock) return null; const g = goalSecs(t) * 1000, brk = t.phase === 'break', make = (x, goal) => ({ id: t.first || t.run, title: x.phase === 'break' ? 'Break' : [sub(x.sub).name, x.topic].filter(Boolean).join(', '), run: x.run, acc: x.acc, goal, phase: x.phase, round: x.round, marks: a.on ? this.marks(x, goal) : [], big: a.big, accent: withWorlds() ? worlds().active.accent : '#FFB26B', pic: withWorlds() ? Worlds.src(worlds().active.id) : '' });
    const m = make(t, g); if (t.mode === 'pomodoro' && !brk) { const b = { ...t, phase: 'break', run: 0, acc: 0 }; m.then = make(b, goalSecs(b) * 1000); } return m;
  },
  send() { if (!this.on() || !booted) return; const s = this.state(), k = JSON.stringify(s); if (k === this.sent) return; this.sent = k; SVNative.timer.set(s).catch(() => { this.sent = ''; }); this.front(); },
  // The lock screen has its own page now (LockActivity.java), so the app itself never shows on top of a locked phone.
  front() { if (!this.on() || this.over === false) return; this.over = false; SVNative.timer.over(false); },
  // What the phone allows: notify, face (over the lock screen), top (appear on top), bar (Android 16's live notifications, which Samsung puts in the Now Bar).
  can: null, async check() { if (!this.on() || !SVNative.timer.allowed) return null; const c = await SVNative.timer.allowed().catch(() => null), k = JSON.stringify(c); if (k !== JSON.stringify(this.can)) { this.can = c; if (ui.route === 'alerts') render(); } return c; },
  // The first timer someone starts: make sure the phone will show it once it is locked.
  async first() {
    if (!this.on() || S().lockAsked || !prefs().lock || !S().alerts || !T().live) return; setS({ lockAsked: 1 }); if (await SVNative.askPermission() === 'granted' && !prefs().on) setS({ alerts: { ...prefs(), on: true } }); const c = await this.check(); this.sent = ''; this.send();
    if (c && (!c.notify || !c.face || !c.top)) lockSheet();
  },
  apply(a) {
    if (!a) return; const t = T(); if (!t.live) return;
    if (a.phase !== t.phase && a.phase === 'break') { this.seen = Date.now(); tickTimer(); } const n = T(); if (!n.live || n.phase !== a.phase || (n.phase === 'focus' && n.first && a.id !== n.first) || a.at < (Store.docs.timer.u || 0) - 1500) return;
    if (a.kind === 'cancel') { const secs = a.acc / 1000, was = ui.gain; if (n.phase === 'break' || secs < 60) { endTimer(secs); return; } if (n.room) Rooms.home(n.room, secs); setT({ ...IDLE, round: 1, plan: '' }); const id = logSession(n, secs); Rooms.xp(n, secs, id); toast(`Timer cancelled. ${hm(Store.docs[id].mins)} saved`, () => { Store.del(id); ui.gain = was; }); shared(); }
    else { setT({ run: a.run, acc: a.acc }); shared(); }
  },
  async pull() { if (!this.on() || this.busy) return; this.busy = 1; try { const r = await SVNative.timer.get(); this.lifted = r.lifted; if (r.act) { await SVNative.timer.ack(); booted ? this.apply(r.act) : this.act = r.act; } this.seen = Date.now(); } catch (e) { this.seen = Date.now(); } this.busy = 0; if (booted) { tick(); this.send(); } },
  // Seen on top of the lock screen: show the timer and nothing else.
  async look() {
    if (!this.on()) return; const l = await SVNative.timer.locked().catch(() => false); if (l === !!ui.locked) return; ui.locked = l; document.body.toggleAttribute('data-locked', l); if (l) closeSheet();
    if (!l && ui.held && Store.docs[ui.held]) openDone(ui.held); if (!l) ui.held = ''; render();
  },
};

// The switches a phone may need before it will show the timer once locked. Only the missing ones are offered.
const lockRows = () => { const c = Lock.can; if (!c) return ''; return [
  !c.notify && ['notify', 'Allow notifications', 'Needed for the timer and its buttons'], c.notify && !c.face && ['face', 'Allow it over the lock screen', 'Lets the timer show when you wake your phone'],
  c.face && !c.top && ['top', 'Put it on the lock screen', 'Turn on "Appear on top" for StudyVale. The timer is then there every time you wake your phone'], c.bar === 'off' && ['bar', 'Show it in the Now Bar too', 'Turn on live notifications for StudyVale, on Samsung and other phones with Android 16'],
].filter(Boolean).map(([k, t, d]) => `<button type="button" class="item" data-a="allow:${k}"><span class="acc">${ic(k === 'notify' ? 'bell' : k === 'bar' ? 'timer' : 'lock')}</span><span class="gr"><b>${t}</b><p class="sm mut">${d}</p></span>${ic('right', 18)}</button>`).join(''); };
function lockSheet() { openSheet('See your timer when your phone is locked', `<p>Your timer keeps going when you leave the app. Turn this on and it also shows on your lock screen, with buttons to pause, continue and close it.</p><div class="col t">${lockRows() || '<p class="row g8">' + ic('check', 18) + 'Everything is turned on.</p>'}</div>`, null, ''); }
