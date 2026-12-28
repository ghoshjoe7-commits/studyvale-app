// Messages between two friends. Text only, and only between people who accepted each other.
const Talk = {
  box: {}, shown: {}, busy: {}, id: '',
  at(id) { return this.box[id] || (this.box[id] = { msgs: [], all: false, state: 'new' }); },
  last(id) { const m = this.at(id).msgs.filter(x => x.id); return m.length ? m[m.length - 1].id : 0; },
  add(id, list) {
    const b = this.at(id); for (const x of list) { const i = b.msgs.findIndex(m => m.id === x.id || x.ref && m.ref === x.ref); i < 0 ? b.msgs.push(x) : b.msgs[i] = x; }
    b.msgs.sort((p, q) => (p.id || 1e15) - (q.id || 1e15) || new Date(p.at) - new Date(q.at));
  },
  // New messages, or (older) the ones before the first shown.
  async load(id, older) {
    const b = this.at(id), k = id + !!older; if (!id || this.busy[k] || Cloud.state !== 'on' || older && (b.all || !b.msgs.length)) return; this.busy[k] = 1;
    try {
      const first = b.msgs.find(m => m.id), r = await Cloud.call('sv_chat', { p_user: id, p_after: older ? 0 : this.last(id), p_before: older ? first ? first.id : 0 : 0 });
      if (r.r === 'none') { b.state = 'none'; b.msgs = []; } else { const fresh = b.state === 'new'; b.state = 'ok'; if ((older || fresh) && r.msgs.length < 60) b.all = true; const got = r.msgs.some(m => !m.me); this.add(id, r.msgs); const f = pal(id); if (f && f.unread) { f.unread = 0; drawNav(); } if (got && !fresh && !older) Native.buzz('light'); }
    } catch (e) { if (b.state === 'new') b.state = 'off'; }
    this.busy[k] = 0; if (this.open(id)) this.paint(older);
  },
  open: id => ui.route === 'talk' && ui.pal === id && !!Store.docs.settings,
  async send(text, again) {
    const id = ui.pal, b = this.at(id), t = (text || '').trim(); if (!t || b.state === 'none') return;
    const m = again || { ref: newId('m'), me: true, text: t, at: new Date().toISOString() }; m.state = 'sending'; if (!again) { b.msgs.push(m); Native.buzz('light'); } this.paint();
    try {
      const r = await Cloud.call('sv_send', { p_user: id, p_text: m.text, p_ref: m.ref });
      if (r.r === 'sent') { Object.assign(m, { id: r.id, at: r.at, text: r.text, state: '' }); this.add(id, [m]); const f = pal(id); if (f) f.last = { id: r.id, text: r.text, me: true, at: r.at }; Cloud.push(); }
      else { b.msgs = b.msgs.filter(x => x !== m); if (r.r === 'none') b.state = 'none'; else { const e = document.getElementById('say'); if (e && !e.value && this.open(id)) { e.value = m.text; grow(e); } } toast({ link: 'Links cannot be sent here. Take it out and try again', slow: 'That is a lot of messages. Wait a minute', none: 'You are not friends any more' }[r.r] || 'Type a message first'); }
    } catch (e) { m.state = 'failed'; }
    if (this.open(id)) { this.paint(); if (m.id) setTimeout(() => { if (this.open(id)) askForAlerts(); }, 900); }
  },
  retry() { const b = this.box[ui.pal]; if (b && ui.route === 'talk') for (const m of b.msgs.filter(x => x.state === 'failed')) this.send(m.text, m); },

  // ---- drawing: only the list changes, so typing and scrolling are never interrupted ----
  paint(older) {
    const list = document.getElementById('msgs'), inner = document.getElementById('inner'); if (!list) return;
    const id = ui.pal, b = this.at(id), f = pal(id), start = !this.shown[id] || inner.dataset.for !== id, seen = this.shown[id] || (this.shown[id] = new Set()), low = start || list.scrollHeight - list.scrollTop - list.clientHeight < 90, was = list.scrollHeight, topWas = list.scrollTop; inner.dataset.for = id;
    const head = document.getElementById('thead'), hd = talkHead(f); if (head.innerHTML !== hd) head.innerHTML = hd;
    let html = '', d = '', fresh = 0;
    b.msgs.forEach((m, i) => {
      const k = m.ref || String(m.id), dt = new Date(m.at), dk = key(dt), p = b.msgs[i - 1], n = b.msgs[i + 1], near = (x, y) => x && y && x.me === y.me && Math.abs(new Date(y.at) - new Date(x.at)) < 5 * 60000 && key(new Date(x.at)) === key(new Date(y.at));
      if (dk !== d) { html += `<p class="when">${dk === today() ? 'Today' : dk === add(today(), -1) ? 'Yesterday' : nice(dk)}</p>`; d = dk; }
      const pop = !start && !older && !seen.has(k); if (pop) fresh++; seen.add(k);
      const end = !near(m, n), only = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|[\u{1F3FB}-\u{1F3FF}]|\s){1,14}$/u.test(m.text);
      html += `<div class="b ${m.me ? 'me' : 'them'} ${near(p, m) ? 'join' : ''} ${end ? 'end' : ''} ${pop ? 'pop' : ''} ${only ? 'emoji' : ''} ${m.state || ''}" ${m.state === 'failed' ? `data-a="resend:${m.ref}" role="button" tabindex="0"` : ''}>${h(m.text)}</div>`;
      if (end) html += `<p class="stamp ${m.me ? 'me' : ''}">${m.state === 'failed' ? 'Not sent. Tap to try again' : m.state === 'sending' ? 'Sending' : pad(dt.getHours()) + ':' + pad(dt.getMinutes())}</p>`;
    });
    const name = f ? h(f.name) : 'your friend';
    if (!b.msgs.length) html = b.state === 'ok' ? `<div class="hello2">${f ? face(f, 0, 72) : ''}<h2>Say hi to ${name}</h2><p class="mut sm">Only people you accepted can message you. Keep private things like your address and passwords out of chat. To report or block, open the menu at the top.</p></div>` : b.state === 'none' ? `<div class="hello2"><p class="mut">You are not friends any more, so you cannot send messages.</p></div>` : b.state === 'off' ? `<div class="hello2">${ic('cloudoff', 28)}<p class="mut">No connection. Your messages will show when you are back online.</p></div>` : `<div class="bones" aria-label="Loading">${[46, 62, 38, 54].map((w, i) => `<i class="${i % 2 ? 'me' : ''}" style="width:${w}%"></i>`).join('')}</div>`;
    else if (b.all) html = `<p class="mut xs c" style="padding:4px 20px 10px;align-self:center">Text only. Messages are deleted after 90 days.</p>` + html;
    const plain = html.replace(/ pop /g, ' '); if (inner.was !== plain) { inner.innerHTML = html; inner.was = plain; }
    if (older) list.scrollTop = topWas + list.scrollHeight - was;
    else if (low || b.msgs.length && b.msgs[b.msgs.length - 1].me && fresh) { list.scrollTop = list.scrollHeight; const up = list.scrollHeight - was; if (fresh && up > 0 && !start && !calm()) inner.animate([{ transform: `translateY(${Math.min(up, 160)}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    else if (fresh) document.getElementById('jump').hidden = false;
    const q = document.getElementById('quick'), qh = b.state === 'none' ? '' : quickReplies(b.msgs); if (q.was !== qh) { q.innerHTML = qh; q.was = qh; q.scrollLeft = 0; } document.getElementById('sayform').hidden = b.state === 'none';
  },
};
const clockText = (h_, m) => `${h_ % 12 || 12}${m ? ':' + pad(m) : ''}\u00a0${h_ < 12 ? 'am' : 'pm'}`;
// Ready-made replies that fit the last message. They send as soon as they are tapped.
function quickReplies(msgs) {
  const l = msgs[msgs.length - 1], n = new Date(), next = n.getMinutes() > 40 ? n.getHours() + 2 : n.getHours() + 1; let o;
  if (l && !l.me && /\?|study|revis|join/i.test(l.text)) o = ["Yes, let's do it", 'Give me 10 minutes', 'Not today, sorry', 'How about tomorrow?'];
  else if (l && !l.me) o = ['Thanks!', 'Same here', 'Want to study together?'];
  else o = [next < 22 ? ['Study at ' + clockText(next, 0) + '?', `Do you want to study at ${clockText(next, 0)}?`] : ['Study tomorrow?', 'Do you want to study tomorrow?'], ['Study now?', 'Do you want to study with me now?'], 'How is revision going?', 'Good luck today'];
  return `<button class="pill" data-a="asktime">${ic('clock', 16)}Pick a time</button>` + o.map(x => { const [a, b] = Array.isArray(x) ? x : [x, x]; return `<button class="pill f" data-a="quick" data-t="${h(b)}">${h(a)}</button>`; }).join('');
}
const talkHead = f => `<button class="ib" data-a="back" aria-label="Back">${ic('back')}</button>${f ? `<button class="row gr" data-a="pal:${h(f.id)}" aria-label="${h(f.name)}, open menu">${face(f, f.studying)}<span class="gr"><b>${h(f.name)}</b><p class="sm ${f.studying ? 'acc' : 'mut'}">${f.studying ? `${f.studying === 'Studying' ? 'Studying' : h(f.studying)}, ${soFar(f)} so far` : `${f.week === monday(today()) ? hm(f.mins) : '0m'} this week`}</p></span></button>${f.studying ? `<button class="pill f" data-a="join">${ic('play', 14)}Join</button>` : ''}<button class="ib" data-a="pal:${h(f.id)}" aria-label="Menu">${ic('more')}</button>` : '<span class="gr"></span>'}`;
const talkPage = () => `<div class="talk"><header id="thead">${talkHead(pal(ui.pal))}</header><div class="msgs" id="msgs"><div id="inner" aria-live="polite"></div></div><button class="pill jump" id="jump" data-a="jump" hidden>${ic('down', 16)}New message</button><div class="quick" id="quick"></div><form class="say" id="sayform" data-f="say"><textarea id="say" name="q" rows="1" maxlength="500" enterkeyhint="send" autocomplete="off" aria-label="Message" placeholder="Message"></textarea><button class="ib" aria-label="Send">${ic('send', 18)}</button></form></div>`;
const grow = e => { e.style.height = 'auto'; e.style.height = Math.min(120, e.scrollHeight) + 'px'; };

function askTime() {
  const n = new Date(), v = pad(Math.min(21, n.getHours() + 1)) + ':00';
  openSheet('Ask to study', field('What time?', `<input class="in big" type="time" name="time" id="f-time" value="${v}">`) + group('Day', choose('when', [['', 'Today'], [' tomorrow', 'Tomorrow']], n.getHours() > 20 ? ' tomorrow' : '')) + group('Subject, if you like', choose('sub', [['', 'Anything'], ...subjects().slice(0, 8).map(s => [s.name, h(s.name)])], '')), d => {
    if (!d.time) return fail('Pick a time.'); const [a, b] = d.time.split(':').map(Number); closeSheet(); Talk.send(`Do you want to study${d.sub ? ' ' + d.sub : ''}${d.when} at ${clockText(a, b)}?`); return false; }, 'Send');
}
function reportPal(id) {
  const f = pal(id) || {}; openSheet(`Report ${f.name || 'this person'}`, group('What is wrong?', choose('why', ['Mean or bullying messages', 'Asking for private things', 'Unwanted messages', 'Something else'].map(x => [x, x]), 'Mean or bullying messages')) + field('Anything else we should know?', text('more', '', '', 300)) + `<div class="set"><label><span class="gr"><b>Block them too</b><p class="sm mut">They cannot message you or see your hours</p></span><input class="sw" type="checkbox" name="block" checked></label></div><p class="sm mut">This sends your last 40 messages with them to the person who runs StudyVale. They are not told who reported them. If you are in danger, call 999. In the UK you can also talk to Childline on 0800 1111.</p>`, async d => {
    try { const r = await Cloud.call('sv_report', { p_user: id, p_why: [d.why, d.more].filter(Boolean).join(': ') }); if (r === 'slow') return fail('You have sent a lot of reports today. Block them instead.'); if (d.block) { await Cloud.call('sv_remove', { p_user: id, p_block: true }); delete Talk.box[id]; } await Cloud.meet(); closeSheet(); if (d.block) go('friends'); toast(d.block ? 'Reported and blocked' : 'Report sent. Thank you'); return false; } catch (e) { return fail(authError(e)); }
  }, 'Send report');
}
// Asked after the first message goes out, when it is clear why it helps.
function askForAlerts() {
  if (!Native.phone || S().alerts || document.getElementById('sheet')) return;
  openSheet('Know when they reply?', '<p>StudyVale can show messages, friend requests and timer alerts on your phone, even when the app is closed.</p>', async () => { closeSheet(); await Alerts.turnOn(); return false; }, 'Turn on notifications', '<button type="button" class="btn alt" data-a="noalerts">Not now</button>');
}
document.addEventListener('scroll', e => { if (e.target.id !== 'msgs') return; const l = e.target; if (l.scrollTop < 80) Talk.load(ui.pal, true); if (l.scrollHeight - l.scrollTop - l.clientHeight < 60) { const j = document.getElementById('jump'); if (j) j.hidden = true; } }, true);
addEventListener('input', e => { if (e.target.id === 'say') grow(e.target); });
addEventListener('keydown', e => { if (e.target.id === 'say' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
setInterval(() => { if (ui.route === 'talk' && !document.hidden && Cloud.social) Talk.load(ui.pal); }, 3000);
