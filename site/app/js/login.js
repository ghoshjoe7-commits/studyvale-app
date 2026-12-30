// The login page. It is the first thing a new person sees, and can be opened later from Profile, Account.
// Passwords go straight to Supabase over an encrypted connection and are never kept in the app.
const Login = {
  shown: false, mode: 'new', email: '', pw: '', news: false, err: '', note: '', busy: false,
  on: () => !!(CONFIG.email && Cloud.on()),
  // First run: nobody is signed in and they have not chosen to carry on without an account.
  gate() { return this.on() && !Store.docs.settings && !ui.ob.guest && !Cloud.email() && !(Cloud.user && ui.ob.step); },
  open(mode = 'new') { Object.assign(this, { shown: true, mode, err: '', note: '', pw: '', busy: false }); closeSheet(); render(); scrollTo(0, 0); },
  close() { Object.assign(this, { shown: false, pw: '', err: '', note: '', busy: false }); render(); },
  to(mode) { this.keep(); Object.assign(this, { mode, err: '', note: '' }); render(); const f = document.querySelector('.login input:not([type=checkbox])'); if (f && !f.value) f.focus({ preventScroll: true }); },
  keep() { const v = id => (document.getElementById(id) || {}).value; if (v('l-email') != null) this.email = v('l-email').trim(); if (v('l-pw') != null) this.pw = v('l-pw'); const n = document.getElementById('l-news'); if (n) this.news = n.checked; },
  // Existing users are asked once, a while after opening the new version.
  invite() { if (ui.ob.guest && Store.docs.settings && !S().askedLogin) return setS({ askedLogin: today() }); if (!this.on() || !Store.docs.settings || Cloud.email() || Cloud.state !== 'on' || S().askedLogin || T().live || document.getElementById('sheet') || document.hidden || ui.route !== 'home' || sessions().length < 1) return; setS({ askedLogin: today() }); this.open('new'); },

  page() {
    const m = this.mode, first = !Store.docs.settings, b = this.busy, email = `<label class="f"><span>Email</span><input class="in" id="l-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="120" value="${h(this.email)}" placeholder="you@example.com" required></label>`;
    const pw = (label, kind) => `<div class="f"><label for="l-pw">${label}</label><span class="pw"><input class="in" id="l-pw" name="password" type="password" autocomplete="${kind}" minlength="8" maxlength="72" value="${h(this.pw)}" placeholder="${kind === 'new-password' ? 'At least 8 characters' : ''}" required><button type="button" class="ib" data-a="showpw" aria-label="Show password">${ic('eye', 20)}</button></span></div>`;
    const say = { new: [first ? 'Welcome to StudyVale' : 'Keep your progress safe', first ? 'Create an account so your progress is safe if you lose or change your phone.' : 'Create a login. If your phone is lost or stolen, log in on a new one and everything comes back.'], in: ['Welcome back', 'Log in and your subjects, sessions and planets come back.'], forgot: ['Reset your password', 'We will email you a code to set a new one.'], code: ['Check your email', `We sent a code to ${this.email}. It can take a minute. Look in your spam folder too.`], pass: ['Choose a new password', 'You will use it with your email to log in.'] }[m];
    const body = m === 'new' ? email + pw('Create a password', 'new-password') + `<label class="tickrow"><input type="checkbox" id="l-news" ${this.news ? 'checked' : ''}><span>Email me about updates and important news. You can stop at any time.</span></label>`
      : m === 'in' ? email + pw('Password', 'current-password') : m === 'forgot' ? email : m === 'pass' ? pw('New password', 'new-password')
      : `<label class="f"><span>Code from the email</span><input class="in code" id="l-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="Type the code" required></label>`;
    const go_ = { new: 'Create account', in: 'Log in', forgot: 'Send me a code', code: 'Continue', pass: 'Save and log in' }[m];
    return `<div class="ob login enter"><div class="obart"><div data-art="hero" data-style="${S().style}" data-dark="${dark() ? 1 : 0}"></div></div><div><img class="logo big" src="img/logo.webp" alt="" width="68" height="68"><h1>${say[0]}</h1><p class="mut" style="margin-top:8px">${h(say[1])}</p></div>
${['new', 'in'].includes(m) ? `<div class="seg" role="group" aria-label="Account">${[['new', 'Create account'], ['in', 'Log in']].map(([k, t]) => `<button type="button" data-a="lmode:${k}" aria-pressed="${m === k}">${t}</button>`).join('')}</div>` : ''}
<form class="col" data-f="login" novalidate>${body}<p class="err" id="lerr" role="alert">${h(this.err)}</p>${this.note ? `<p class="sm acc" role="status">${h(this.note)}</p>` : ''}<button class="btn" ${b ? 'disabled' : ''}>${b ? '<span class="spin2" aria-hidden="true"></span>One moment' : go_}</button></form>
${m === 'in' ? '<button class="link c" data-a="lmode:forgot">Forgot your password?</button>' : m === 'code' ? '<button class="link c" data-a="lagain">Send a new code</button><button class="link c" data-a="lmode:in">Use a different email</button>' : m === 'forgot' ? '<button class="link c" data-a="lmode:in">Back to log in</button>' : ''}
<div class="gr"></div>${['new', 'in'].includes(m) ? `<button class="btn bad" data-a="lskip">${first ? 'Continue without an account' : 'Not now'}</button><p class="sm mut c">For people aged 13 and over. <a class="acc" href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>` : ''}</div>`;
  },

  async send(d) {
    if (this.busy) return; this.keep(); const m = this.mode, bad = t => { this.err = t; this.busy = false; render(); };
    if (['new', 'in', 'forgot'].includes(m) && !/^\S+@\S+\.\S{2,}$/.test(this.email)) return bad('Type your email address, like you@example.com.');
    if (['new', 'pass'].includes(m) && this.pw.length < 8) return bad('Use at least 8 characters for your password.'); if (m === 'in' && !this.pw) return bad('Type your password.');
    const code = m === 'code' ? String(d.code || '').replace(/\D/g, '') : ''; if (m === 'code' && code.length < 6) return bad('Type the whole code from the email.');
    Object.assign(this, { busy: true, err: '', note: '' }); render();
    try {
      if (m === 'new') { if (await Cloud.create(this.email, this.pw) === 'code') { Object.assign(this, { mode: 'code', busy: false }); return render(); } return this.done('Your account is ready'); }
      if (m === 'in') { await Cloud.login(this.email, this.pw); return this.done('Welcome back'); }
      if (m === 'forgot') { await Cloud.forgot(this.email); Object.assign(this, { mode: 'code', busy: false }); return render(); }
      if (m === 'code') { if (await Cloud.confirm(code, this.pw) === 'pass') { Object.assign(this, { mode: 'pass', pw: '', busy: false }); return render(); } return this.done('Your account is ready'); }
      if (m === 'pass') { await Cloud.password(this.pw); await Cloud.enter(); return this.done('Your new password is saved'); }
    } catch (e) { if (/exist|already.*registered/i.test(`${e.code} ${e.message}`)) this.mode = 'in'; bad(authError(e)); }
  },
  async again() { try { await Cloud.resend(); this.note = 'We sent a new code.'; this.err = ''; } catch (e) { this.err = authError(e); } render(); },
  done(t) { const news = this.news; ui.ob.news = news; Object.assign(this, { shown: false, pw: '', busy: false, err: '', note: '', mode: 'in' }); if (Store.docs.settings && news && !S().news) setS({ news: true }); ui.route = 'home'; render(); toast(t); },
  skip() { if (Store.docs.settings) return this.close(); ui.ob.guest = 1; this.pw = ''; render(); Cloud.start(); },
};
