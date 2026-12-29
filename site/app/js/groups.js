// Study groups: up to 8 friends working towards one challenge. The rules are enforced in cloud/studyvale.sql.
const GROUP_MAX = 8;
const pal = id => Cloud.social && Cloud.social.friends.find(f => f.id === id);
const myGroups = () => Cloud.social && Cloud.social.groups || [];
const groupOf = id => myGroups().find(g => g.id === id);
const face = (f, on_, z) => `<span class="av ${on_ ? 'on' : ''}" style="--k:var(--s${f.c || alertId(f.id || f.name) % 8 + 1})${z ? `;width:${z}px;height:${z}px` : ''}">${h(initials(f.name))}</span>`;
const faces = (l, z = 34) => `<span class="faces">${l.slice(0, 5).map((m, i) => face({ ...m, c: i + 1 }, 0, z)).join('')}${l.length > 5 ? `<span class="av" style="--k:var(--text2);width:${z}px;height:${z}px">+${l.length - 5}</span>` : ''}</span>`;
const soFar = f => hm(Math.max(1, (Date.now() - new Date(f.since)) / 60000));
// Your own time comes from this phone, so it moves the moment you finish a session.
const memberMins = (g, m) => m.me ? total(g.start, '9999-12-31') : m.mins || 0;
const groupSum = g => g.members.filter(m => m.joined).reduce((t, m) => t + memberMins(g, m), 0);
const groupWhen = g => g.per === 'week' ? 'Starts again on Monday' : `Since ${day(g.start).getDate()} ${MONTHS[day(g.start).getMonth()]}`;

function groupCard(g) {
  const sum = groupSum(g), p = Math.min(100, sum / g.hours / .6), in_ = g.members.filter(m => m.joined), now = in_.filter(m => m.studying && !m.me).length;
  return `<button class="card gcard" data-a="group:${g.id}"><span class="row sb"><b class="gname">${h(g.name)}</b>${now ? `<span class="chip s acc"><i class="pulse"></i>${now} studying</span>` : `<span class="mut">${ic('right', 18)}</span>`}</span><span class="row sb">${faces(in_)}<span class="sm mut">${hm(sum)} of ${g.hours}h</span></span><span class="bar"><i style="width:${p}%"></i></span></button>`;
}
const inviteCard = g => `<div class="card soft col t"><div class="row">${faces(g.members.filter(m => !m.me), 30)}<span class="gr"><b>${h(g.name)}</b><p class="sm mut">${g.by ? `${h(g.by)} invited you` : 'You are invited'}</p></span></div><p class="sm">With ${h(g.members.filter(m => !m.me).map(m => m.name).join(', '))}. Everyone in a group sees each other's name, hours and when they are studying.</p><div class="two"><button class="btn s" data-a="ganswer:${g.id}:1">${ic('check', 18)}Join</button><button class="btn s alt" data-a="ganswer:${g.id}:0">No thanks</button></div></div>`;
function groupsTab() {
  const l = myGroups().filter(g => g.joined);
  return `<div class="col">${l.map(groupCard).join('')}${l.length ? `<button class="btn alt s" data-a="newgroup">${ic('plus', 18)}Make another group</button>` : `<div class="empty" style="border-style:solid;padding:28px 20px">${ic('users', 34)}<h2 style="color:var(--text)">Study together</h2><p>Make a group with up to ${GROUP_MAX} people, pick a challenge, and fill the bar as a team.</p><button class="btn s" style="max-width:240px" data-a="newgroup">${ic('plus', 18)}Make a group</button></div>`}</div>
<div class="col"><p class="row g8 sm mut">${ic('lock', 14)}Only people who accept an invite are in a group. Everyone in it sees each other's hours.</p></div>`;
}
function groupPage() {
  const g = groupOf(ui.gid); if (!g || !g.joined) return `<div class="screen narrow">${top_('Group', '', 1)}<div class="empty">${ic(Cloud.social ? 'users' : 'sync', 26)}<p>${Cloud.social ? 'You are not in this group any more.' : 'Finding your group'}</p></div></div>`;
  const sum = groupSum(g), p = sum / 60 / g.hours, in_ = g.members.filter(m => m.joined), most = Math.max(1, ...in_.map(m => memberMins(g, m))), free = GROUP_MAX - g.members.length, live = T().live && T().run && T().phase === 'focus';
  const row = (m, i) => { const c = i % 8 + 1, n = memberMins(g, m), st = m.me ? live : m.studying; return `<${m.me ? 'div' : `button data-a="member:${m.id}"`} class="item gm">${face({ ...m, c }, st)}<span class="gr"><span class="row sb g8"><b>${m.me ? 'You' : h(m.name)}</b><span class="sm mut">${m.joined ? hm(n) : 'Invited'}</span></span>${m.joined ? `<span class="bar" style="height:7px;--k:var(--s${c})"><i style="width:${n / most * 100}%"></i></span>` : ''}${st ? `<p class="sm acc">${m.me ? 'Studying now' : `${m.studying === 'Studying' ? 'Studying' : h(m.studying)}, ${soFar(m)} so far`}</p>` : ''}</span></${m.me ? 'div' : 'button'}>`; };
  return `<div class="screen split">${top_(h(g.name), `<button class="ib" data-a="editgroup:${g.id}" aria-label="Edit group">${ic('edit', 18)}</button>`, 1)}
<div class="col"><section class="card soft col ghero"><div class="row" style="gap:18px"><div style="position:relative;width:112px;flex:none">${dial(S().style, 112, p)}<b class="stat rgc">${Math.floor(Math.min(1, p) * 100)}%</b></div><div class="gr"><p class="sm acc"><b>Group challenge</b></p><p class="disp" style="font-size:calc(30px*var(--ds))">${g.hours} hours</p><p class="sm mut">${p >= 1 ? 'Done. Brilliant teamwork' : `${hm(sum)} done, ${hm(g.hours * 60 - sum)} to go`}</p></div></div><div class="row sb g8"><span class="sm mut">${groupWhen(g)}</span><button class="pill" data-a="editgroup:${g.id}">${ic('target', 16)}Change challenge</button></div></section>
${T().live ? '' : `<button class="btn" data-a="together:${g.id}">${ic('rocket')}Study together now</button><button class="btn alt s" data-a="join">${ic('play', 18)}Study on my own</button>`}</div>
<div class="col"><div class="row sb"><h2>${g.members.length} of ${GROUP_MAX} people</h2>${free ? `<button class="link" data-a="addto:${g.id}">Add friends</button>` : ''}</div><div class="col t">${g.members.map(row).join('')}</div>
<button class="btn bad" data-a="leavegroup:${g.id}">Leave group</button></div></div>`;
}

// ---- forms ----
// Any number of hours: tap one, or type it.
const hoursField = v => `<div class="f"><label for="f-n">Hours to reach together</label><input class="in big" id="f-n" name="n" type="number" inputmode="numeric" min="1" max="5000" step="1" value="${v}"><div class="row wrap g8">${[10, 25, 50, 100, 200, 500].map(n => `<button type="button" class="pill" data-a="sethours:${n}" aria-pressed="${n === +v}">${n}h</button>`).join('')}</div></div>`;
const readN = d => { const n = Math.round(+d.n); return n >= 1 && n <= 5000 ? n : 0; };
const perField = v => group('When does it end?', choose('gper', [['week', 'Every Sunday'], ['total', 'When we reach it']], v));
const pickFriends = (l, max) => l.length ? `<input type="hidden" name="who" value=""><div class="col t" id="who" data-max="${max}">${l.map(f => `<button type="button" class="item" data-a="pickpal:${f.id}" aria-pressed="false">${face(f)}<b class="gr">${h(f.name)}</b><span class="tick"><i></i></span></button>`).join('')}</div>` : '';
function newGroup() {
  const l = Cloud.social.friends; if (!l.length) return openSheet('Make a group', '<p>Add a friend first, then you can make a group together.</p>', () => { setTimeout(askFriend, 250); }, 'Add a friend');
  openSheet('Make a group', field('Group name', text('name', '', 'For example, Maths crew', 40)) + group(`Who is in it? <span id="count" class="mut">1 of ${GROUP_MAX}</span>`, pickFriends(l, GROUP_MAX - 1)) + hoursField(50) + perField('week'), async d => {
    const name = d.name.trim(), n = readN(d); if (!name) return fail('Give your group a name.'); if (!d.who) return fail('Pick at least one friend.'); if (!n) return fail('Type a number of hours, from 1 to 5000.');
    try { const r = await Cloud.call('sv_group_make', { p_name: name, p_hours: n, p_per: d.gper, p_start: today(), p_friends: d.who.split(',') }); if (!r.id) return fail(r.r === 'many' ? 'You are in 20 groups already. Leave one first.' : 'Give your group a name.'); Cloud.push(); await Cloud.meet(); closeSheet(); ui.gid = r.id; go('group'); toast(r.r === 'ok' ? 'Group made. Invites sent' : 'Group made, but some friends could not be added'); Native.buzz('good'); return false; } catch (e) { return fail(authError(e)); }
  }, 'Make group');
}
function editGroup(id) {
  const g = groupOf(id); if (!g) return;
  openSheet('Group challenge', hoursField(g.hours) + `<p class="sm mut" id="share-out">${shareOut(g.hours, id)}</p>` + perField(g.per) + (g.per === 'total' ? `<div class="set"><label><span class="acc">${ic('repeat')}</span><span class="gr"><b>Start again from zero</b><p class="sm mut">Counts hours from today</p></span><input class="sw" type="checkbox" name="again"></label></div>` : '') + field('Group name', text('name', g.name, '', 40)), async d => {
    const n = readN(d); if (!n) return fail('Type a number of hours, from 1 to 5000.'); if (!d.name.trim()) return fail('Give your group a name.');
    try { const r = await Cloud.call('sv_group_edit', { p_group: id, p_name: d.name, p_hours: n, p_per: d.gper, p_start: d.gper === 'total' && (g.per === 'week' || d.again) ? today() : null }); await Cloud.meet(); toast(r === 'ok' ? 'Challenge updated for everyone' : 'You are not in this group any more'); } catch (e) { return fail(authError(e)); }
  }, 'Save');
  document.querySelector('.sheet').dataset.g = id;
}
const shareOut = (n, id) => { const g = groupOf(id), c = g ? g.members.filter(m => m.joined).length : 1; return n >= 1 ? c > 1 ? `About ${hm(n * 60 / c)} each between ${c} of you.` : 'Waiting for your friends to join.' : ''; };
function addToGroup(id) {
  const g = groupOf(id); if (!g) return; const has = new Set(g.members.map(m => m.id)), l = Cloud.social.friends.filter(f => !has.has(f.id)), room = GROUP_MAX - g.members.length;
  if (!l.length) return openSheet('Add to group', '<p>All of your friends are here already. Add another friend to invite them.</p>', () => { setTimeout(askFriend, 250); }, 'Add a friend');
  openSheet('Add to group', `<p class="mut">Room for ${room} more. They choose whether to join.</p>` + pickFriends(l, room), async d => { if (!d.who) return fail('Pick at least one friend.'); try { const r = await Cloud.call('sv_group_add', { p_group: id, p_friends: d.who.split(',') }); Cloud.push(); await Cloud.meet(); toast({ ok: 'Invites sent', full: `Groups can have ${GROUP_MAX} people`, some: 'Some friends could not be added' }[r] || 'You are not in this group any more'); } catch (e) { return fail(authError(e)); } }, 'Send invites');
}
function openMember(id) {
  const g = groupOf(ui.gid), m = g && g.members.find(x => x.id === id); if (!m) return;
  openSheet(m.name, m.joined ? `<p class="mut">${hm(m.mins)} towards ${g.hours} hours${m.studying ? '. Studying now' : ''}.</p>` : '<p class="mut">Has not answered the invite yet.</p>', null, '', `${m.friend ? `<button type="button" class="btn s" data-a="talk:${id}">${ic('chat', 18)}Message</button>` : '<p class="sm mut">You can only message people on your own friends list.</p>'}${g.mine ? `<button type="button" class="btn bad" data-a="kick:${id}">Remove from group</button>` : ''}${m.friend ? '' : `<button type="button" class="btn bad" data-a="block:${id}">Block</button>`}`);
}
