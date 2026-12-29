// Study together: friends share one timer, and each person is a ship circling the study planet.
// When someone finishes, their ship flies home. The rules are enforced in cloud/studyvale.sql.
const Rooms = {
  cur: null, off: 0, at: 0, busy: false, homeAt: 0,
  open: () => (S().social && on('friends') && Cloud.social && Cloud.social.rooms) || [],
  invites() { return this.open().filter(r => !r.joined); }, mine() { return this.open().find(r => r.joined); },
  crew() { return this.cur ? this.cur.crew.filter(c => c.joined).map(c => c.me && T().room === this.cur.id ? { ...c, state: T().live ? T().run ? 'flying' : 'paused' : c.state } : c) : []; },
  me: () => ({ sub: S().showSubject ? sub(timerSub(T())).name : '', ship: myShip(), trail: myTrail() }),
  take(r) { if (!r) return; this.cur = r; this.at = Date.now(); this.off = new Date(r.now) - Date.now(); },
  // Tells the others how I am getting on, and fetches how they are.
  async load(id, say) {
    if (!id || this.busy || Cloud.state !== 'on') return; this.busy = true;
    try { const r = await Cloud.call('sv_room', { p_room: id, p: say || this.me() }), was = this.cur && this.cur.id === id ? this.cur : null, key_ = x => x && JSON.stringify([x.state, x.host, x.crew]); this.at = Date.now();
      if (!r || !r.crew) { if (this.cur && this.cur.id === id) this.cur = null; if (ui.route === 'room' && ui.rid === id) render(); }
      else { this.take(r); for (const c of r.crew) { const o = was && was.crew.find(x => x.id === c.id); if (o && !c.me && o.state !== 'home' && c.state === 'home' && r.state === 'go') { toast(`${c.name} finished and flew home`); Native.buzz('light'); } if (o && !c.me && !o.joined && c.joined) toast(`${c.name} joined the crew`); } if (r.state === 'go' && (!was || was.state === 'lobby')) this.launch(); if (key_(was) !== key_(r) && (ui.route === 'room' || ui.route === 'focus' && T().room === id) && !document.getElementById('sheet')) render(); }
    } catch (e) { this.at = Date.now(); }
    this.busy = false;
  },
  beat() { const t = T(); if (t.room) this.load(t.room, { ...this.me(), state: t.run ? 'flying' : 'paused', mins: Math.round(elapsed(t) / 60) }); },
  tick() { const t = T(), id = ui.route === 'room' ? ui.rid : t.room; if (!id || document.hidden) return; const gap = ui.route === 'room' || ui.route === 'focus' ? 4000 : 20000; if (Date.now() - this.at > gap) t.room === id ? this.beat() : this.load(id); const c = document.getElementById('count3'); if (c && this.cur && this.cur.start) { const n = Math.ceil((new Date(this.cur.start) - Date.now() - this.off) / 1000); c.textContent = n > 0 ? n : 'Go'; if (n <= 0) this.board(); } },
  // The host pressed Launch: everyone counts down from the same moment.
  launch() { const r = this.cur, me = r && r.crew.find(c => c.me); if (!me || !me.joined || me.state === 'home' || T().live) return; if (ui.route !== 'room' || ui.rid !== r.id) { ui.rid = r.id; go('room'); } if (new Date(r.start) - Date.now() - this.off < 300) this.board(); },
  board() {
    const r = this.cur, me = r && r.crew.find(c => c.me); if (!me || !me.joined || me.state === 'home' || T().live || r.state !== 'go') return; const start = new Date(r.start) - this.off, end = start + r.mins * 6e4, run = Math.max(start, Date.now() - start > 9e4 ? Date.now() : start), id = timerSub(T()); if (end - run < 6e4) return; if (!id) return go('subjects');
    setT({ ...IDLE, mode: 'timer', plan: '', sub: id, live: true, run, first: run, room: r.id, rlen: Math.round((end - run) / 1000), mates: r.crew.filter(c => c.joined).length }); wakeSound(); Native.buzz('good'); go('focus'); shared();
  },
  home(id, secs) { this.homeAt = Date.now(); const say = { ...this.me(), state: 'home', mins: Math.min(1440, Math.round(secs / 60)) }, send = () => Cloud.call('sv_room', { p_room: id, p: say }).then(r => { this.take(r); if (ui.route === 'room') render(); }); if (this.cur && this.cur.id === id) this.cur.crew.forEach(c => { if (c.me) c.state = 'home'; }); if (Cloud.state === 'on') send().catch(() => setTimeout(() => send().catch(() => {}), 8000)); if (ui.route === 'focus') { ui.rid = id; setTimeout(() => { if (ui.route === 'focus') { ui.route = 'room'; render(); } }, 0); } },
  xp(t, secs, id) { if (!t.room || secs < 600 || Math.max(t.mates || 0, this.crew().length) < 2) return; const n = award('room-' + t.room, 'room', 10); if (ui.gain && ui.gain.id === id) ui.gain.xp += n; },
  async answer(id, yes) {
    if (yes && T().live) return toast('Finish the session you are in first');
    try { const r = await Cloud.call('sv_room_answer', { p_room: id, p_yes: yes, p: this.me() }); if (yes) Cloud.push(); if (r === 'over') toast('That session has ended'); else if (yes) { ui.rid = id; this.cur = null; go('room'); await this.load(id); render(); } await Cloud.meet(); if (!yes) render(); } catch (e) { toast(authError(e)); }
  },
  async go() { try { const r = await Cloud.call('sv_room_go', { p_room: ui.rid }); if (r !== 'ok') toast('Only the person who started this can launch it'); await this.load(ui.rid); } catch (e) { toast(authError(e)); } },
  async leave() { const id = ui.rid, t = T(); if (t.live && t.room === id) setT({ room: '', rlen: 0, len: Math.max(5, Math.round((t.rlen || 1500) / 60)) }); try { await Cloud.call('sv_room_answer', { p_room: id, p_yes: false }); } catch (e) { return fail(authError(e)); } this.cur = null; await Cloud.meet(); go(T().live ? 'focus' : 'friends'); },
};

const roomInvite = r => `<div class="card soft col t"><div class="row"><span class="acc shipi">${shipSvg('rocket', 'var(--accent)', 40)}</span><span class="gr"><b>${h(r.by || 'A friend')} wants to study together</b><p class="sm mut">${hm(r.mins)}${r.state === 'go' ? ', already flying' : ''}${(r.names || []).length > 1 ? `, with ${r.names.length} people` : ''}</p></span></div><div class="two"><button class="btn s" data-a="roomyes:${h(r.id)}">${ic('rocket', 18)}Join</button><button class="btn s alt" data-a="roomno:${h(r.id)}">Not now</button></div></div>`;
const roomCards = () => { const m = Rooms.mine(); return (m && T().room !== m.id ? `<button class="item upnow" data-a="room:${h(m.id)}"><span class="shipi">${shipSvg(myShip(), 'var(--accent)', 34)}</span><span class="gr"><b>Your shared session</b><p class="sm mut">${m.state === 'go' ? 'In flight' : 'Waiting to launch'}</p></span>${ic('right', 18)}</button>` : '') + Rooms.invites().map(roomInvite).join(''); };

function roomPage() {
  const r = Rooms.cur && Rooms.cur.id === ui.rid ? Rooms.cur : null; if (!r) return `<div class="screen narrow">${top_('Study together', '', 1)}<div class="empty">${ic('sync', 26)}<p>${Rooms.at && Cloud.state === 'on' && !Rooms.busy ? 'This session has ended.' : 'Finding your crew'}</p></div></div>`;
  const crew = Rooms.crew(), me = r.crew.find(c => c.me) || {}, asked = r.crew.filter(c => !c.joined), wait = new Date(r.start) - Date.now() - Rooms.off, fly = crew.filter(c => c.state === 'flying' || c.state === 'paused').length, P = PL[r.planet] || PLANETS[0], line = { ready: 'Ready', flying: 'Studying', paused: 'Taking a break', home: 'Home' };
  const row = (c, i) => `<div class="item"><span class="shipi" style="color:var(--s${i % 8 + 1})">${shipSvg(SHIPS.some(s => s[0] === c.ship) ? c.ship : 'scout', `var(--s${i % 8 + 1})`, 38)}</span><span class="gr"><b>${c.me ? 'You' : h(c.name)}</b><p class="sm mut">${h([line[c.state], c.state === 'home' && c.mins ? hm(c.mins) + ' done' : c.sub].filter(Boolean).join(', '))}</p></span>${c.state === 'home' ? `<span class="acc">${ic('home', 18)}</span>` : c.state === 'flying' ? '<i class="pulse"></i>' : ''}</div>`;
  return `<div class="screen split">${top_('Study together', '', 1)}<div class="col"><div class="uni crew" style="--k:${P.accent}"><div id="scene" data-kind="crew" data-id="${P.id}"></div>${r.state === 'go' && wait > 0 ? '<b class="disp" id="count3"></b>' : ''}<p class="uhint xs">${r.state === 'lobby' ? `${hm(r.mins)} together` : r.state === 'go' ? `${fly} still flying` : 'Everyone is home'}</p></div>
${r.state === 'lobby' ? (r.host ? `<button class="btn" data-a="launch">${ic('rocket')}Launch${crew.length > 1 ? '' : ' on my own'}</button><p class="sm mut c">${asked.length ? 'You can launch now. Friends can still join after.' : 'Everyone is here.'}</p>` : `<p class="c mut">Waiting for ${h(r.by || 'your friend')} to launch</p>`) : r.state === 'go' && me.state !== 'home' && !T().live && wait <= 0 ? `<button class="btn" data-a="board">${ic('play')}Start my timer</button>` : T().room === r.id ? `<button class="btn" data-a="go:focus">${ic('timer')}Back to the timer</button>` : r.state === 'over' || me.state === 'home' ? `<button class="btn" data-a="together">${ic('rocket')}Go again</button>` : ''}
${r.state === 'lobby' ? `<button class="item" data-a="pick">${tile(sub(timerSub(T())))}<span class="gr"><b>${h(sub(timerSub(T())).name)}</b><p class="sm mut">${h(T().topic || 'What you are studying. Tap to change')}</p></span>${ic('down', 18)}</button>` : ''}</div>
<div class="col"><div class="row sb"><h2>The crew</h2>${r.crew.length < 8 && r.state !== 'over' ? `<button class="link" data-a="roomadd">Invite more</button>` : ''}</div><div class="col t">${crew.map(row).join('')}${asked.map(c => `<div class="item" style="opacity:.7">${face(c)}<span class="gr"><b>${h(c.name)}</b><p class="sm mut">Invited</p></span></div>`).join('')}</div><button class="btn bad" data-a="leaveroom">Leave</button></div></div>`;
}
// Who you can ask: your friends, plus the people in the group you came from.
const mates = g => { const l = new Map((Cloud.social ? Cloud.social.friends : []).map(f => [f.id, f])); if (g) g.members.filter(m => m.joined && !m.me).forEach(m => l.has(m.id) || l.set(m.id, m)); return [...l.values()]; };
function newRoom(gid) {
  if (!Cloud.on()) return go('friends'); if (!S().social || !Cloud.social) { go('friends'); return toast('Turn on friends to study together'); } if (T().live) return toast('Finish the session you are in first'); if (needSub()) return; const g = gid && groupOf(gid), l = mates(g);
  if (!l.length) return openSheet('Study together', '<p>Add a friend first, then you can fly together.</p>', () => { setTimeout(askFriend, 250); }, 'Add a friend');
  openSheet('Study together', `<p class="mut">You share one timer. Each of you gets a ship that circles the planet, and flies home when you finish.</p>` + group('Who is coming?', pickFriends(l, GROUP_MAX - 1)) + group('How long?', choose('mins', [15, 25, 45, 60, 90].map(m => [m, hm(m)]), 25)), async d => {
    if (!d.who) return fail('Pick at least one friend.'); try { const r = await Cloud.call('sv_room_make', { p_mins: +d.mins, p_planet: worlds().active.id, p_friends: d.who.split(','), p: Rooms.me() }); if (!r.id) return fail('That is a lot of invites. Try again in an hour.'); Cloud.push(); ui.rid = r.id; Rooms.cur = null; closeSheet(); go('room'); await Rooms.load(r.id); render(); Cloud.meet(); } catch (e) { return fail(authError(e)); } return false;
  }, 'Send invites');
  if (g) g.members.filter(m => m.joined && !m.me).forEach(m => { const b = document.querySelector(`#who [data-a="pickpal:${m.id}"]`); if (b) b.click(); });
}
function addToRoom() {
  const r = Rooms.cur; if (!r) return; const has = new Set(r.crew.map(c => c.id)), l = mates().filter(f => !has.has(f.id)); if (!l.length) return toast('Everyone you know is already invited');
  openSheet('Invite more', pickFriends(l, 8 - r.crew.length), async d => { if (!d.who) return fail('Pick at least one friend.'); try { await Cloud.call('sv_room_ask', { p_room: r.id, p_friends: d.who.split(',') }); Cloud.push(); await Rooms.load(r.id); } catch (e) { return fail(authError(e)); } }, 'Send invites');
}
