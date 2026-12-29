// "Update now" or "Skip for now". The newest version is described by update.json on the website.
// Small updates swap the screens inside the app. Bigger ones open Android's installer. Progress is never touched.
const Update = {
  next: null, busy: false, checked: 0, bar: 0, KEY: 'studyvale.update',
  note() { try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) { return {}; } },
  save(p) { try { localStorage.setItem(this.KEY, JSON.stringify({ ...this.note(), ...p })); } catch (e) {} },
  can: () => !Native.preview() && (Native.phone ? !!(CONFIG.website && SVNative.update) : location.protocol.startsWith('http')),
  base: () => Native.phone ? CONFIG.website + 'app/' : new URL('.', location.href).href,

  // Runs as the app opens. Reaching this point means the version we just restarted into works, so keep it.
  async opened() {
    const n = this.note();
    if (n.trying) {
      if (APP.build >= n.trying) { this.save({ trying: 0, bad: 0 }); if (Native.phone && SVNative.update && n.kind === 'screens') SVNative.update.keep(n.trying).catch(() => {}); setTimeout(() => toast(`Updated to version ${APP.version}`), 900); }
      else this.save({ trying: 0, bad: n.kind === 'screens' ? n.trying : 0 });   // it did not open, so we are back on the old one
    }
    if (!this.can()) return; setTimeout(() => this.check(), 2500); setInterval(() => { if (document.hidden) return; if (Date.now() - this.checked > 36e5) this.check(); else this.offer(); }, 5000);
  },
  async check(asked) {
    if (!this.can() || this.busy) return; this.checked = Date.now();
    try {
      const r = await fetch(`${this.base()}update.json?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw 0; const j = await r.json(), had = this.next && this.next.build;
      this.next = j.build > APP.build && Array.isArray(j.files) && (asked || j.build !== this.note().bad) ? j : null;
      if (this.next && Native.phone) { this.next.whole = (await SVNative.update.info()).build < j.needsApp; if (this.next.whole && !j.apk) this.next = null; }
      if ((this.next && this.next.build) !== had && ui.route === 'profile') render();
    } catch (e) { if (asked) toast('Could not check. Try again when you are online'); return; }
    if (asked) return this.next ? this.show() : toast('You have the latest version'); this.offer();
  },
  // Pops up once a day at most, and never over a timer, a chat or another pop-up.
  offer() {
    const u = this.next, n = this.note(); if (!u || this.busy || !Store.docs.settings || document.hidden || document.getElementById('sheet') || T().live || ['talk', 'focus', 'coach'].includes(ui.route) || invite.code.length === 8) return;
    if (n.asked === u.build && Date.now() - (n.at || 0) < 20 * 36e5) return; this.show();
  },
  show() {
    const u = this.next; if (!u) return this.check(true); this.save({ asked: u.build, at: Date.now() });
    openSheet('Update StudyVale', `<div class="row upd"><img class="logo" src="img/logo.webp" alt="" width="58" height="58"><div class="gr"><b>Version ${h(u.version)} is ready</b><p class="sm mut">You have ${h(APP.version)}. Your progress is kept.</p></div></div>${(u.notes || []).length ? `<ul class="news">${u.notes.slice(0, 6).map(x => `<li>${ic('check', 16)}<span>${h(String(x).slice(0, 120))}</span></li>`).join('')}</ul>` : ''}<div id="upbar" hidden><span class="bar" style="height:12px"><i style="width:0"></i></span><p class="sm mut c" id="uptext" role="status" style="margin-top:8px"></p></div>`, () => { this.run(); return false; }, 'Update now', '<button type="button" class="btn alt" data-a="skipupdate">Skip for now</button>');
    Native.buzz('light');
  },
  say(t, p) { const b = document.getElementById('upbar'); if (!b) return; b.hidden = false; if (p != null) b.querySelector('i').style.width = Math.round(p * 100) + '%'; document.getElementById('uptext').textContent = t; },
  buttons(on_) { for (const b of document.querySelectorAll('.sheet .btn,.sheet [data-a=close]')) { b.disabled = !on_; b.style.opacity = on_ ? '' : .4; } },
  async run() {
    const u = this.next; if (!u || this.busy) return; this.busy = true; fail(''); this.buttons(false); this.say('Getting the update', .03); clearTimeout(this.t);
    try {
      Store.keep(); if (Native.phone) Native.copy(Store.KEY); Store.push();
      if (!Native.phone) {
        let n = 0; const get = async f => { const r = await fetch(f.p, { cache: 'reload' }); if (!r.ok) throw 0; await r.arrayBuffer(); this.say('Getting the update', ++n / u.files.length); }, l = [...u.files];
        await Promise.all(Array.from({ length: 6 }, async () => { while (l.length) await get(l.shift()); })); this.save({ trying: u.build, kind: 'web' }); this.say('Opening the new version', 1); setTimeout(() => location.reload(), 350); return;
      }
      if (u.whole) {
        const s = await SVNative.update.app({ url: new URL(u.apk.url, this.base()).href, sha: u.apk.sha, size: u.apk.size }, p => this.say('Getting the update', p));
        this.busy = false; this.buttons(true);
        if (s === 'allow') { this.save({ at: 0 }); this.say('Turn on "Allow from this source", come back here, then tap Update now again.', 0); return; }
        this.save({ trying: u.build, kind: 'app' }); this.say('Tap Update when Android asks, then open StudyVale again.', 1); return;
      }
      this.save({ trying: u.build, kind: 'screens' });
      await SVNative.update.screens({ id: String(u.build), base: this.base(), files: u.files }, p => this.say(p < 1 ? 'Getting the update' : 'Opening the new version', p));
    } catch (e) { this.save({ trying: 0 }); this.busy = false; this.buttons(true); const b = document.getElementById('upbar'); if (b) b.hidden = true; if (document.getElementById('err')) fail('The update did not finish. Check your internet and try again. Nothing has changed.'); }
  },
};
