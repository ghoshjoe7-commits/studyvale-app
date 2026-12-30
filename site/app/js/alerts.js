// Alerts: time left, time's up, planned sessions, a daily nudge and streak savers.
// upcoming() works out what is due. The phone schedules those, so they arrive with the app closed.
const ALERTS = { on: false, end: true, warn: 5, plan: 10, daily: '17:00', streak: true, friends: true, lock: true, big: true, recap: true };
const prefs = () => ({ ...ALERTS, ...(S().alerts || {}) });
const at = (k, t) => { const d = day(k), [h, m] = t.split(':').map(Number); d.setHours(h, m, 0, 0); return d.getTime(); };

function upcoming(now = Date.now(), days = 7) {
  const a = prefs(), out = [], t = T(), push = (kind, when, title, body, route, key_) => { if (when > now) out.push({ id: alertId(kind + key_), kind, at: when, title, body, route }); };
  if (t.live && t.run && !Lock.on()) {   // on Android the lock-screen timer says these itself
    const g = goalSecs(t), end = t.run - t.acc + g * 1000, name = [sub(t.sub).name, t.topic].filter(Boolean).join(', ');
    if (g && t.phase === 'break') { if (a.end) push('end', end, 'Break over', `Ready for round ${t.round + 1} of ${sub(t.sub).name}?`, 'focus', 'b' + end); }
    else if (g) {
      if (a.warn && g > (a.warn + 1) * 60) push('warn', end - a.warn * 60000, `${a.warn} ${a.warn === 1 ? 'minute' : 'minutes'} left`, name, 'focus', end);
      if (a.end) push('end', end, "Time's up", `${hm(g / 60)} of ${name} done. ${t.mode === 'pomodoro' ? 'Take a break.' : 'Nice work.'}`, 'focus', end);
      if (a.end && t.mode === 'pomodoro') { const b = t.round % 4 ? 5 : 15; push('end', end + b * 60000, 'Break over', `Ready for round ${t.round + 1} of ${sub(t.sub).name}?`, 'focus', 'b' + end); }
    } else for (const h of [1, 2, 3]) push('warn', t.run - t.acc + h * 36e5, `${h} ${h === 1 ? 'hour' : 'hours'} of ${sub(t.sub).name}`, h === 1 ? 'Good going. A short break helps it stick.' : 'Still studying? Finish the stopwatch if not.', 'focus', h);
  }
  for (let i = 0; i < days; i++) {
    const k = add(today(), i), rest = S().rest.includes(dow(k));
    if (on('planner') && a.plan >= 0) for (const p of plansOn(k)) if (!p.free && !p.done && p.time && !(t.live && t.plan === p.id)) push('plan', at(k, p.time) - a.plan * 60000, a.plan ? `${sub(p.sub).name} in ${a.plan} minutes` : `Time for ${sub(p.sub).name}`, [p.topic, hm(p.mins)].filter(Boolean).join(', '), 'planner', p.id + k);
    if (rest) continue; const done = minsOn()[k] || 0;
    if (a.daily && !(i === 0 && done >= S().goal)) push('daily', at(k, a.daily), 'Ready to revise?', i === 0 && done ? `${hm(S().goal - done)} to go for today's goal.` : `Your goal is ${hm(S().goal)}. Even one short session counts.`, 'home', k);
    if (on('streaks') && a.streak && i < 2 && !done && streak() > 1) push('streak', at(k, '19:30'), `Keep your ${streak()}-day streak`, 'Ten minutes is enough for today.', 'focus', k);
  }
  if (a.recap) for (let i = 0; i < Math.max(days, 7); i++) { const k = add(today(), i); if (dow(k) === 6 && (i || total(monday(k), k))) push('recap', at(k, '18:30'), 'Your week in orbit is ready', 'See your hours, your best day and what your planet did this week.', 'recap', k); }
  return out.sort((x, y) => x.at - y.at).slice(0, 48);   // iPhones hold 64 at most
}
const alertId = s => { let n = 7; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) % 2000000000; return n + 1; };

const Alerts = {
  last: Date.now(), cache: null, key: '',
  // Ask the phone to deliver everything that is coming up. Called whenever something changes.
  plan() { Lock.send(); clearTimeout(this.t); this.t = setTimeout(() => this.send(), 400); },
  async send() { if (!Native.phone) return; const list = prefs().on ? upcoming() : [], k = JSON.stringify(list); if (k === this.sent) return; this.sent = k; try { await Native.schedule(list); } catch (e) { this.sent = ''; } },
  // While the app is open it shows its own banner.
  tick() {
    const now = Date.now(), k = Store.rev + ':' + Math.floor(now / 60000); if (k !== this.key) { this.key = k; this.cache = upcoming(this.last, 1); }
    if (Native.platform !== 'android') for (const a of this.cache) if (a.at > this.last && a.at <= now && now - a.at < 90000 && (a.kind === 'warn' || prefs().on) && a.kind !== 'end') { banner(a.title, a.body, { warn: 'timer', plan: 'calendar', daily: 'book', streak: 'flame', recap: 'planet' }[a.kind], a.route); Native.buzz('light'); if (a.kind === 'warn') chime(1); if (document.hidden) Native.webNotify(a); }
    this.last = now;
  },
  async turnOn() {
    const r = await Native.askPermission();
    if (r === 'granted' || r === 'inapp') { setS({ alerts: { ...prefs(), on: true } }); toast(r === 'inapp' ? 'Alerts will show while StudyVale is open' : 'Notifications are on'); setTimeout(() => Lock.first(), 600); return true; }
    openSheet('Notifications are blocked', `<p>Your phone is blocking them for StudyVale. Open your phone's Settings, find StudyVale, and allow notifications. Then try again.</p>`, null, ''); return false;
  },
};

// Everything that differs between the phone app, the website and the preview. mobile/src/native.js fills in SVNative.
const Native = {
  get phone() { return !!(window.SVNative && SVNative.phone); },
  get platform() { return window.SVNative ? SVNative.platform : 'web'; },
  preview: () => !!(window.claude && window.claude.use),
  schedule: l => SVNative.schedule(l),
  // A second copy in the phone's own storage, in case the system clears the app's web storage, or closes the app before that has reached the disk.
  // Each save is numbered (n), and the newer copy wins when the app opens.
  keep(k) { if (this.phone) { clearTimeout(this.kt); this.kt = setTimeout(() => this.copy(k), 400); } }, copy(k) { clearTimeout(this.kt); this.kt = 0; const v = localStorage.getItem(k); if (v) SVNative.storage.setItem(k, v).then(() => SVNative.storage.setItem(k + '.n', String(Store.n || 0))).catch(() => {}); },
  async recover(k) { try { if (!this.phone) return; const l = localStorage.getItem(k); let have = -1; try { have = l ? JSON.parse(l).n || 0 : -1; } catch (e) {} if (l && !(+(await SVNative.storage.getItem(k + '.n')) > have)) return; const v = await SVNative.storage.getItem(k); if (v && JSON.parse(v).docs) localStorage.setItem(k, v); } catch (e) {} },
  buzz(k) { try { if (window.SVNative) SVNative.buzz(k); } catch (e) {} },
  async askPermission() {
    if (this.phone) return SVNative.askPermission();
    if (this.preview() || !('Notification' in window)) return 'inapp';
    try { return await Notification.requestPermission(); } catch (e) { return 'inapp'; }
  },
  webNotify(a) { if (this.phone || this.preview() || !('Notification' in window) || Notification.permission !== 'granted') return; const o = { body: a.body, icon: 'img/icon-192.png', tag: String(a.id) }; try { navigator.serviceWorker ? navigator.serviceWorker.ready.then(r => r.showNotification(a.title, o)) : new Notification(a.title, o); } catch (e) {} },
  async share(text) { if (window.SVNative && await SVNative.share(text)) return true; if (navigator.share && !this.preview()) try { await navigator.share({ text }); return true; } catch (e) { return e.name === 'AbortError'; } return false; },
  bars() { try { if (window.SVNative) SVNative.bars(document.documentElement.dataset.mode, getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()); } catch (e) {} },
};
let bannerT;
function banner(title, body, icon = 'bell', route) {
  const b = document.getElementById('banner'); if (!b) return;
  b.innerHTML = `<button class="note" ${route ? `data-a="note:${route}"` : 'data-a="note"'}><span class="acc">${ic(icon, 24)}</span><span class="gr"><b></b><p class="sm"></p></span></button>`;
  b.querySelector('b').textContent = title; b.querySelector('p').textContent = body; clearTimeout(bannerT); bannerT = setTimeout(() => b.innerHTML = '', 7000);
}
