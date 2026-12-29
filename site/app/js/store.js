// StudyVale storage.
// Every item (a subject, a session, a planned slot...) is one small document.
// It is written to this browser at once, then to the private account store.
const Store = {
  KEY: 'studyvale.v1', docs: {}, dirty: {}, uid: null, col: null, rev: 0,
  ready: false, status: 'local', listeners: [], saved: {}, busy: 0, tries: 0,
  since: 0, delAt: {}, sync: null,   // used by the phone app and website (see cloud.js)

  load() {
    try {
      const c = JSON.parse(localStorage.getItem(this.KEY) || 'null');
      if (c && c.docs) { this.docs = c.docs; this.dirty = c.dirty || {}; this.uid = c.uid || null; this.since = c.since || 0; this.delAt = c.delAt || {}; this.n = c.n || 0; }
    } catch (e) { /* storage can be blocked: carry on without it */ }
    if (this.docs.settings) this.ready = true;
  },
  keep() {
    try { localStorage.setItem(this.KEY, JSON.stringify({ docs: this.docs, dirty: this.dirty, uid: this.uid, since: this.since, delAt: this.delAt, n: this.n = (this.n || 0) + 1 })); } catch (e) {}
    Native.keep(this.KEY);
  },
  changed() { this.rev++; this.listeners.forEach(f => f()); },
  setStatus(s) { if (s !== this.status) { this.status = s; this.listeners.forEach(f => f('status')); } },

  put(id, data) { this.putAll({ [id]: data }); },
  putAll(map) {
    const u = Date.now();
    for (const id in map) { this.docs[id] = { ...map[id], u }; this.dirty[id] = 'set'; }
    this.keep(); this.changed(); this.flush();
  },
  patch(id, part) { this.put(id, { ...(this.docs[id] || {}), ...part }); },
  del(...ids) {
    for (const id of ids) { delete this.docs[id]; this.dirty[id] = 'del'; this.delAt[id] = Date.now(); }
    this.keep(); this.changed(); this.flush();
  },

  flush() {
    if (!this.col && !this.sync) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.push(), 250);
  },
  async push() {
    if (this.sync) return this.exchange();
    if (this.busy || !this.col) return;
    const ids = Object.keys(this.dirty);
    if (!ids.length) { this.setStatus('saved'); return; }
    this.busy = 1; this.setStatus('saving');
    let failed = null;
    const one = async id => {
      const op = this.dirty[id], doc = this.docs[id];
      try {
        if (op === 'del') await this.col.doc(id).delete(); else await this.col.doc(id).set(doc);
        this.saved[id] = Date.now();
        const now = this.docs[id];
        if (this.dirty[id] === op && (op === 'del' ? !now : now && now.u === doc.u)) delete this.dirty[id];
      } catch (e) { failed = e || {}; }
    };
    while (ids.length && !failed) await Promise.all(ids.splice(0, 4).map(one));
    this.busy = 0; this.keep();
    if (failed) {
      const c = failed.code;
      if (c === 'quota_exceeded') return this.setStatus('full');
      if (['invalid_argument', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed'].includes(c)) { this.col = null; return this.setStatus('local'); }
      this.setStatus('waiting');
      this.timer = setTimeout(() => this.push(), Math.min(60000, 2000 * 2 ** this.tries++));
    } else { this.tries = 0; Object.keys(this.dirty).length ? this.flush() : this.setStatus('saved'); }
  },

  // One round trip with the StudyVale cloud: send what changed here, bring back what changed elsewhere.
  async exchange() {
    if (this.busy) { this.again = true; return; }
    this.busy = 1; clearTimeout(this.timer); if (Object.keys(this.dirty).length) this.setStatus('saving');
    try {
      let more = true, hit = false;
      while (more) {
        const ids = Object.keys(this.dirty).slice(0, 150), sent = {};
        const changes = ids.map(id => { const del = this.dirty[id] === 'del', d = this.docs[id], u = del || !d ? this.delAt[id] || Date.now() : d.u; sent[id] = u; return { id, data: del ? null : d || null, u }; });
        const r = await this.sync(this.since, changes);
        for (const id of ids) { const d = this.docs[id], now = d ? d.u : this.delAt[id] || sent[id]; if (now === sent[id]) { delete this.dirty[id]; delete this.delAt[id]; } }
        for (const x of r.docs) {
          if (this.dirty[x.id]) continue; const l = this.docs[x.id];
          if (!x.data) { if (l && x.u >= l.u) { delete this.docs[x.id]; hit = true; } }
          else if (!l || x.u > l.u) { this.docs[x.id] = { ...x.data, u: x.u }; hit = true; }
        }
        this.since = r.rev; more = Object.keys(this.dirty).length > 0;
      }
      this.tries = 0; this.ready = true; this.keep(); if (hit) this.changed(); this.setStatus('saved');
    } catch (e) {
      this.keep(); const c = e && e.code;
      if (c === '53400') this.setStatus('full'); else { this.setStatus('waiting'); this.timer = setTimeout(() => this.push(), Math.min(60000, 2000 * 2 ** this.tries++)); }
    }
    this.busy = 0; if (this.again) { this.again = false; this.push(); }
  },

  // Bring in what the account store holds. Newest edit of each item wins.
  merge(snap) {
    const sure = !snap.metadata.fromCache, seen = {}; let hit = false;
    for (const d of snap.docs) {
      const r = d.data(); seen[d.id] = 1;
      if (!r || this.dirty[d.id] === 'del') continue;
      const l = this.docs[d.id];
      if (!l && (r.u || 0) < (this.saved[d.id] || 0)) continue; // a late copy of something just deleted here
      if (!l || (r.u || 0) > (l.u || 0)) { this.docs[d.id] = JSON.parse(JSON.stringify(r)); delete this.dirty[d.id]; hit = true; }
    }
    if (sure) for (const id of Object.keys(this.docs)) {
      if (seen[id] || this.dirty[id]) continue;
      if (Date.now() - (this.saved[id] || 0) < 20000) continue;
      delete this.docs[id]; hit = true;
    }
    if (sure) { this.confirmed = true; this.ready = true; }
    this.keep();
    if (hit || sure && !this.shown) { this.shown = sure; this.changed(); }
    if (sure) this.flush();
  },

  async connect() {
    const late = setTimeout(() => { if (!this.ready) { this.ready = true; this.changed(); } }, 10000);
    try {
      const use = window.claude && window.claude.use;
      if (!use && Cloud.on()) { clearTimeout(late); this.ready = true; this.changed(); return Cloud.start(); }
      if (!use) throw 0;
      const [user, db] = await Promise.all([claude.use('user'), claude.use('db')]);
      const id = user && await user.id();
      if (!db || !id) throw 0;
      if (this.uid && this.uid !== id) { this.docs = {}; this.dirty = {}; this.ready = false; this.changed(); }
      this.uid = id; this.col = db.collection('data/users/' + id);
      this.setStatus('saving');
      this.col.onSnapshot(s => { clearTimeout(late); this.merge(s); }, e => {
        clearTimeout(late); this.col = null; this.ready = true; this.setStatus('local'); this.changed();
      });
    } catch (e) {
      clearTimeout(late); this.ready = true; this.setStatus('local'); this.changed();
    }
  },
};
const newId = k => k + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
