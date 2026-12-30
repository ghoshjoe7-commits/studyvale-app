// Accounts, saving for everyone, and live friends. Used by the phone app and the website.
// People can create a login with an email and password, or carry on with a private account on
// this phone and add a login later. The server functions this talks to are in cloud/studyvale.sql.
const CHEERS = ['Nice work', 'Keep going', 'You have got this', 'Proud of you', 'Time for a break?', 'Study with me?'];
const Cloud = {
  sb: null, user: null, social: null, state: 'off', polls: 0, sums: {},
  on: () => !!(CONFIG.supabaseUrl && CONFIG.supabaseKey && window.supabase),
  email() { return this.user && this.user.email || ''; },

  async start() {
    if (!this.sb) {
      this.sb = supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'studyvale.auth', ...(window.SVNative && SVNative.storage ? { storage: SVNative.storage } : {}) } });
      addEventListener('online', () => this.wake());
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.wake(); });
      setInterval(() => { this.polls++; if (document.hidden && (Native.phone || !('Notification' in window) || Notification.permission !== 'granted')) return; if (this.polls % 2 === 0) Store.push(); if (S().social && (['friends', 'group', 'talk'].includes(ui.route) || !Native.phone || this.polls % 4 === 0)) this.meet(); }, 15000);
    }
    try {
      let { data: { session } } = await this.sb.auth.getSession();
      if (!session && Login.gate()) { this.state = 'idle'; Store.setStatus('local'); return; }   // waiting for them to log in, or carry on without an account
      if (!session) { const r = await this.sb.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
      this.use(session.user);
    } catch (e) { this.state = 'waiting'; Store.setStatus('waiting'); clearTimeout(this.retry); this.retry = setTimeout(() => this.start(), 20000); }
  },
  wake() { if (this.state === 'on') { Store.push(); if (S().social) { this.meet(); Talk.retry(); } } else this.start(); },
  use(user) {
    // A different account on this phone: send everything on it to the new one.
    if (Store.uid !== user.id) { Store.since = 0; for (const id in Store.docs) Store.dirty[id] = 'set'; }
    this.user = user; Store.uid = user.id; this.state = 'on';
    Store.sync = async (since, changes) => { const r = await this.sb.rpc('sv_sync', { p_since: since, p_changes: changes }); if (r.error) throw r.error; return r.data; };
    Store.keep(); Store.push(); if (S().social) this.meet(); this.devices();
  },

  // ---- friends ----
  me() {
    const t = T(), live = t.live && t.run && t.phase === 'focus';
    return { name: S().name || 'Student', mins: Math.round(total(monday(today()), today())), week: monday(today()), streak: streak(), level: level().n, uni: uniCard(), studying: live ? (S().showSubject ? sub(t.sub).name.slice(0, 40) : 'Studying') : null, since: live ? new Date(t.first || t.run).toISOString() : null };
  },
  async meet() {
    if (this.state !== 'on' || this.meeting) return; this.meeting = true;
    try {
      const r = await this.sb.rpc('sv_social', { p: this.me() }); if (r.error) throw r.error;
      const was = this.social, now = JSON.stringify(r.data); this.social = r.data; this.socialAt = Date.now(); this.socialError = false;
      for (const c of r.data.cheers) { banner(`${c.name}: ${CHEERS[c.kind]}`, 'From your friends on StudyVale', 'cheer', 'friends'); Native.buzz('good'); }
      const fresh = r.data.asks.filter(a => was && !was.asks.some(x => x.id === a.id)); if (fresh.length && ui.route !== 'friends') banner(`${fresh[0].name} wants to be friends`, 'Open Friends to answer', 'users', 'friends');
      const old = id => { const f = was && was.friends.find(x => x.id === id); return f && f.last ? f.last.id : 0; }, inv = (r.data.groups || []).filter(g => !g.joined && was && !(was.groups || []).some(x => x.id === g.id));
      if (was) for (const f of r.data.friends) if (f.unread && f.last && !f.last.me && f.last.id > old(f.id)) { if (Talk.open(f.id) && !document.hidden) Talk.load(f.id); else { banner(f.name, f.last.text, 'chat', 'talk:' + f.id); Native.buzz('good'); if (document.hidden) Native.webNotify({ id: 'talk' + f.id, title: f.name, body: f.last.text }); } }
      if (inv.length && ui.route !== 'friends') banner(`${inv[0].by || 'A friend'} invited you to ${inv[0].name}`, 'Open Groups to answer', 'users', 'groups');
      const call = (r.data.rooms || []).find(o => !o.joined && was && !(was.rooms || []).some(x => x.id === o.id)); if (call && ui.route !== 'focus') banner(`${call.by || 'A friend'} wants to study together`, `${hm(call.mins)}. Tap to join`, 'rocket', 'friends');
      for (const g of r.data.groups || []) { const k = g.id + g.hours + g.start, n = g.joined ? groupSum(g) : 0, o = this.sums[k]; this.sums[k] = n; if (o != null && o < g.hours * 60 && n >= g.hours * 60) { celebrate(); toast(`${g.name} finished the ${g.hours}-hour challenge`); } }
      if (now !== this.last) ['friends', 'profile', 'group', 'talk', 'home', 'universe'].includes(ui.route) || ui.route === 'focus' && !T().live ? render() : drawNav(); this.last = now;
    } catch (e) { this.socialError = true; if (ui.route === 'friends') render(); }
    this.meeting = false;
  },
  // Turning friends off also clears what they could see.
  async hide() { this.social = null; this.last = ''; try { await this.sb.rpc('sv_social', { p: { ...this.me(), mins: 0, streak: 0, level: 1, uni: null, studying: null, since: null } }); } catch (e) {} },
  // Asks the server to deliver what was just sent to phones that have the app closed.
  push() { if (this.sb && this.state === 'on') this.sb.functions.invoke('push', { body: {} }).catch(() => {}); },
  // Asks the server to email people about this version, if they ticked that box. Each person gets it once, whoever's phone asks.
  news(build) { if (!CONFIG.email || this.state !== 'on' || localStorage.getItem('studyvale.news') === String(build)) return; this.sb.functions.invoke('news', { body: {} }).then(r => { if (r.data && r.data.ready && r.data.sent < 40) localStorage.setItem('studyvale.news', String(build)); }).catch(() => {}); },
  // This phone's address for alerts. Kept up to date with the notification settings.
  devices() {
    if (!Native.phone || !SVNative.push || this.state !== 'on') return; const a = prefs(), want = !!(S().social && on('friends') && a.on && a.friends), k = want + this.user.id; if (k === this.dev) return; this.dev = k;
    if (want) return SVNative.push.on().catch(() => { this.dev = ''; }); const t = localStorage.getItem('studyvale.push'); if (t) this.call('sv_device', { p_token: t, p_platform: Native.platform, p_on: false }).then(() => localStorage.removeItem('studyvale.push'), () => { this.dev = ''; });
  },
  async address(t) { try { await this.call('sv_device', { p_token: t, p_platform: Native.platform, p_on: true }); localStorage.setItem('studyvale.push', t); } catch (e) { this.dev = ''; } },
  async call(fn, args) { const r = await this.sb.rpc(fn, args); if (r.error) throw r.error; return r.data; },
  async ask(code) {
    const r = await this.call('sv_ask', { p_code: code });
    this.push(); await this.meet(); return { sent: 'Request sent. They need to accept it', friends: 'You are now friends', already: 'You are already friends', waiting: 'You already asked. They need to accept it' }[r] || { bad: { none: 'No one has that code. Check it and try again.', self: 'That is your own code. Send it to a friend instead.', slow: 'Too many tries. Wait an hour and try again.', full: 'You have reached 200 friends.' }[r] || 'That did not work. Try again.' };
  },

  // ---- email and password, so an account can move to another phone ----
  // Adds a login to the private account already on this phone, or makes a new one. Returns 'code' when the email has to be confirmed first.
  async create(email, password) {
    const taken = () => { throw { code: 'email_exists', message: 'exists' }; };
    if (this.user) {
      const r = await this.sb.auth.updateUser({ email }); if (r.error) throw r.error; this.pending = { email, type: 'email_change', make: 1 };
      if ((r.data.user.email || '').toLowerCase() !== email.toLowerCase()) return 'code'; await this.password(password); this.user = r.data.user; Store.changed(); return 'done';
    }
    const r = await this.sb.auth.signUp({ email, password }); if (r.error) throw r.error; if (r.data.user && r.data.user.identities && !r.data.user.identities.length) taken();
    this.pending = { email, type: 'signup', make: 1 }; if (!r.data.session) return 'code'; await this.enter(r.data.user, true); return 'done';
  },
  async login(email, password) { const r = await this.sb.auth.signInWithPassword({ email, password }); if (r.error) { if (/not.confirmed/i.test(`${r.error.code} ${r.error.message}`)) { this.pending = { email, type: 'signup', make: 1 }; await this.resend().catch(() => {}); Object.assign(Login, { mode: 'code', busy: false }); } throw r.error; } await this.enter(r.data.user); },
  async forgot(email) { this.pending = { email, type: 'recovery' }; const r = await this.sb.auth.resetPasswordForEmail(email); if (r.error) throw r.error; },
  async resend() { const { email, type } = this.pending || {}; if (!email) return; const r = type === 'recovery' ? await this.sb.auth.resetPasswordForEmail(email) : await this.sb.auth.resend({ type, email }); if (r.error) throw r.error; },
  async password(password) { const r = await this.sb.auth.updateUser({ password }); if (r.error && !/same_password/.test(r.error.code || '')) throw r.error; },
  // The code from the email. After a reset they still have to choose a new password.
  async confirm(token, password) {
    const { email, type, make } = this.pending, r = await this.sb.auth.verifyOtp({ email, token, type }); if (r.error) throw r.error; if (!make) return 'pass';
    if (type === 'email_change' && password) await this.password(password); await this.enter(r.data.user, true); return 'done';
  },
  // Opens whichever account is now signed in.
  async enter(user, fresh) {
    user = user || (await this.sb.auth.getUser()).data.user;
    if (Store.uid !== user.id) {
      // An account that may already have data. Keep real study time from this phone, drop an empty set-up.
      const keep = sessions().length > 0 && !demoIds().length, s = Store.docs.settings; if (!keep) Store.docs = {};
      Store.dirty = {}; Store.delAt = {}; Store.since = 0; Store.uid = user.id; this.social = null; this.last = '';
      if (keep) for (const id in Store.docs) if (!['settings', 'timer', 'chat'].includes(id)) Store.dirty[id] = 'set'; else Store.docs[id].u = 0;
      this.use(user); for (let i = 0; !fresh && i < 40 && (Store.busy || !Store.since && i < 8); i++) await new Promise(r => setTimeout(r, 250)); await Store.push(); if (!Store.docs.settings && s && keep) Store.put('settings', s); Store.changed(); return 'switched';
    }
    this.user = user; this.state = 'on'; Store.changed(); return 'linked';
  },
  async leave(del) {
    const tk = localStorage.getItem('studyvale.push'); if (tk && !del) { await this.call('sv_device', { p_token: tk, p_platform: Native.platform, p_on: false }).catch(() => {}); } localStorage.removeItem('studyvale.push'); this.dev = ''; Talk.box = {}; Talk.shown = {};
    if (del) await this.call('sv_delete_account'); else { await Store.exchange(); if (Object.keys(Store.dirty).length) throw { message: 'Not everything is saved yet. Connect to the internet and try again.' }; }
    await this.sb.auth.signOut({ scope: 'local' }).catch(() => {});
    Store.sync = null; Store.docs = {}; Store.dirty = {}; Store.delAt = {}; Store.since = 0; Store.uid = null; this.user = null; this.social = null; this.state = 'off'; this.last = '';
    Object.assign(Login, { shown: false, mode: 'in', email: '', pw: '', news: false }); Store.keep(); ui.route = 'home'; ui.ob = newOb(); Store.changed(); Alerts.plan(); await this.start();
  },
};
const authError = e => { const m = `${e && e.code} ${e && e.message}`; return /invalid.*credentials/i.test(m) ? 'That email or password is not right. Try again, or reset your password.' : /exist|already.*registered/i.test(m) ? 'That email already has an account. Log in instead.' : /not.confirmed/i.test(m) ? 'Confirm your email first. We have sent you a new code.' : /weak_password|password should|pwned/i.test(m) ? 'Choose a stronger password. Mix words, numbers and symbols.' : /not_authorized|sending|smtp/i.test(m) ? 'We could not send the email. Try again later.' : /rate|429|seconds/i.test(m) ? 'Too many tries. Wait a minute, then try again.' : /expired|invalid.*(otp|token)|otp|token/i.test(m) ? 'That code is wrong or has run out. Ask for a new one.' : /signups? not allowed|not found/i.test(m) ? 'There is no StudyVale account with that email.' : /email/i.test(m) ? 'Check the email address and try again.' : /fetch|network|load/i.test(m) ? 'No internet connection. Try again when you are online.' : (e && e.message) || 'That did not work. Try again.'; };
