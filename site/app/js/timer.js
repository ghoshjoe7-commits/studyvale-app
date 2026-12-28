// The study timer. It stores WHEN you started, so closing the app never loses time.
const T = () => ({ k: 'timer', mode: 'timer', sub: '', topic: '', plan: '', len: 25, run: 0, acc: 0, phase: 'focus', round: 1, live: false, first: 0, ...(Store.docs.timer || {}) });
const setT = p => { const { u, ...t } = { ...T(), ...p }; Store.put('timer', t); };
const elapsed = (t, now = Date.now()) => (t.acc + (t.run ? Math.max(0, now - t.run) : 0)) / 1000;
const goalSecs = t => t.phase === 'break' ? (t.round % 4 ? 5 : 15) * 60 : t.mode === 'stopwatch' ? 0 : (t.mode === 'pomodoro' ? 25 : t.len) * 60;
const IDLE = { run: 0, acc: 0, live: false, first: 0, phase: 'focus' };
const timerSub = t => t.sub && Store.docs[t.sub] && !Store.docs[t.sub].gone ? t.sub : (subjects()[0] || {}).id || '';

function startTimer() {
  const t = T(), id = timerSub(t); if (!id) return go('subjects');
  setT({ sub: id, live: true, run: Date.now(), first: t.first || Date.now() }); wakeSound(); Native.buzz('light'); shared();
}
function pauseTimer() { const t = T(); setT({ acc: t.acc + Date.now() - t.run, run: 0 }); Native.buzz('light'); shared(); }
const shared = () => { if (S().social) setTimeout(() => Cloud.meet(), 300); };   // tell friends you started or stopped
// Always stop the timer first, then log: saving redraws the page, which checks the timer again.
function logSession(t, secs, how) {
  const first = t.first || Date.now() - secs * 1000, id = newId('session');
  Store.put(id, { k: 'session', sub: t.sub, topic: t.topic || '', start: first, mins: Math.max(1, Math.round(secs / 60)), day: key(new Date(first)), how: how || t.mode, plan: t.plan || '' });
  newBadges(); return id;
}
function endTimer(secs) {
  const t = T(); if (!t.live) return; secs = secs == null ? elapsed(t) : secs; const g = goalSecs(t); if (g) secs = Math.min(secs, g);
  if (t.phase === 'break') { setT({ ...IDLE, round: t.round + 1 }); return; }
  if (secs < 60) { setT({ ...IDLE }); toast('Under a minute, so nothing was saved'); return; }
  setT({ ...IDLE, round: 1, plan: '' }); openDone(logSession(t, secs)); Native.buzz('good'); shared();
}
// Runs a few times a second while the app is open, and once on opening to catch up.
function tickTimer() {
  const t = T(); if (!t.live || !t.run) return;
  const g = goalSecs(t); if (!g || elapsed(t) < g) return;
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
function newBadges() { const got = badges().filter(b => b.got && !S().seen.includes(b.id)); if (!got.length) return; setS({ seen: [...S().seen, ...got.map(b => b.id)] }); if (on('badges')) setTimeout(() => toast(`Badge earned: ${got.map(b => b.name).join(', ')}`), 700); }
