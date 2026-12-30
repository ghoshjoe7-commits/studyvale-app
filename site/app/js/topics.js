// Topic checklists. Each subject has topics marked red, amber or green, and the coach uses the red ones.
const RAG = { r: ['Red', 'Not sure yet'], a: ['Amber', 'Getting there'], g: ['Green', 'Got it'] };
const topicsOf = id => once('tp:' + id, () => list('topic').filter(t => t.sub === id).sort((a, b) => (a.n || 0) - (b.n || 0)));
const rag = (id, c) => topicsOf(id).filter(t => t.rag === c);
const weakTopics = id => [...rag(id, 'r'), ...rag(id, 'a')];
const findTopic = (s, name) => topicsOf(s).find(t => t.name.toLowerCase() === String(name || '').trim().toLowerCase());
// Names the app used to suggest for every exam board. Any still unmarked are swapped for the real specification.
const OLD_TOPICS = new Set('algebra|quadratics|graphs|trigonometry|probability|statistics|vectors|differentiation|integration|proof|number|fractions and percentages|ratio and proportion|geometry|complex numbers|matrices|series|roots of polynomials|hyperbolic functions|polar coordinates|differential equations|supply and demand|price elasticity of demand|market failure|government intervention|costs and revenue|market structures|inflation|unemployment|fiscal policy|monetary policy|international trade|market research|marketing mix|cash flow|break-even|sources of finance|leadership|motivation|operations|business strategy|cell structure|enzymes|transport in cells|genetics|evolution|respiration|photosynthesis|immune system|ecosystems|hormones|atomic structure|bonding|amounts of substance|energy changes|rates of reaction|equilibrium|acids and bases|organic chemistry|electrolysis|periodic table|forces and motion|energy|electricity|waves|particles|radioactivity|magnetism|momentum|materials|space|memory|social influence|attachment|psychopathology|approaches|biopsychology|research methods|issues and debates|education|families|crime and deviance|theory and methods|beliefs in society|algorithms|data types|programming basics|data structures|networks|databases|computer systems|logic gates|cyber security|rivers|coasts|natural hazards|climate change|urban change|development|resource management|fieldwork|family and friends|school|free time|travel|past tense|future tense|opinions|listening practice|speaking practice|reading for meaning|language analysis|structure|comparing texts|creative writing|persuasive writing|spelling and punctuation'.split('|'));

// ---- exam boards. js/specs.js holds every board's topics and is only loaded when someone opens this page ----
const Spec = {
  ready: 0, load() { return this.ready ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/specs.js'; s.onload = () => ok(); s.onerror = () => { this.ready = 0; no(); }; document.head.append(s); }).then(() => { this.on = 1; }); },
  names: [[/further/i, 'Further Maths'], [/math/i, 'Maths'], [/engl?i?s?h? lit|literature/i, 'English Literature'], [/engl?i?s?h? lang|^english$/i, 'English Language'], [/combined|double|trilogy|^science$/i, 'Combined Science'], [/biolog/i, 'Biology'], [/chemis/i, 'Chemistry'], [/physics/i, 'Physics'], [/histor/i, 'History'], [/geog/i, 'Geography'], [/french/i, 'French'], [/spanish/i, 'Spanish'], [/comput/i, 'Computer Science'], [/religio|^r\.?[es]\.?$|theology/i, 'Religious Studies'], [/busin/i, 'Business'], [/econ/i, 'Economics'], [/music/i, 'Music'], [/physical ed|^p\.?e\.?$|sport/i, 'PE'], [/^art\b|fine art|art and/i, 'Art'], [/psych/i, 'Psychology'], [/sociol/i, 'Sociology'], [/politic/i, 'Politics'], [/\blaw\b/i, 'Law'], [/epq|extended project/i, 'EPQ']],
  // The boards for a subject: [{ b: 'AQA', c: '7136', g: [[section, choice, topics]] }]. Some lists are shared by several boards.
  boards(s) {
    const n = (this.names.find(([r]) => r.test(s.name)) || [])[1], lv = S().stage; if (!n || !this.on || !['gcse', 'alevel'].includes(lv)) return [];
    if (n === 'Combined Science') return lv !== 'gcse' ? [] : [['AQA', '8464', 'AQA'], ['Edexcel', '1SC0', 'Edexcel'], ['OCR A (Gateway)', 'J250', 'OCR A (Gateway)']].map(([b, c, k]) => ({ b, c, one: 1, g: ['Biology', 'Chemistry', 'Physics'].flatMap(x => { const f = SPECS.find(y => y[0] === 'gcse' && y[1] === x && y[2] === k); return f[4].map(([u, o, t]) => [`${x}: ${u}`, o, t.split(';;').filter(z => z[0] !== '~')]).filter(z => z[2].length); }) }));
    const find = l => SPECS.filter(x => x[0] === l && x[1] === n), l = find(lv).length ? find(lv) : find(lv === 'gcse' ? 'alevel' : 'gcse');
    return l.flatMap(x => { const b = x[2].split(', '), c = x[3].split(', '); return b.map((y, i) => ({ b: y, c: c[i] || c[0], g: x[4].map(([u, o, t]) => [u, o, t.split(';;')]) })); });
  },
  get(s) { return s.spec && this.boards(s).find(x => x.c === s.spec.c) || null; },
  asks(x) { const all = x.g.flatMap(g => g[2]); return { tier: all.some(t => t[0] === '^'), sci: !x.one && all.some(t => t[0] === '~'), opts: [...new Set(x.g.filter(g => g[1]).map(g => g[1]))].map(o => [o, x.g.filter(g => g[1] === o).map(g => g[0])]) }; },
  // The topics for someone's answers, in the order the board teaches them.
  list(x, a) { return x.g.filter(g => !g[1] || (a.opts || []).includes(g[1] + '|' + g[0])).flatMap(g => g[2].filter(t => (t[0] !== '^' || a.tier !== 'f') && (t[0] !== '~' || a.sci !== 'c')).map(t => ({ name: t.replace(/^[~^]/, ''), u: g[0] }))); },
};

const ragBar = id => { const l = topicsOf(id), n = l.length || 1, c = k => l.filter(t => t.rag === k).length; return `<span class="ragbar" role="img" aria-label="${c('g')} green, ${c('a')} amber, ${c('r')} red, ${l.length - c('g') - c('a') - c('r')} not marked">${['g', 'a', 'r'].map(k => c(k) ? `<i class="${k}" style="flex:${c(k)}"></i>` : '').join('')}<i style="flex:${n - c('g') - c('a') - c('r')}"></i></span>`; };
const ragPick = (id, now) => `<span class="rags" role="group" aria-label="How well do you know it?">${Object.entries(RAG).map(([k, [n]]) => `<button type="button" class="rag ${k}" data-a="rag:${id}:${k}" aria-pressed="${now === k}" aria-label="${n}">${ic({ r: 'x', a: 'minus', g: 'check' }[k], 16)}</button>`).join('')}</span>`;

const topicRow = t => `<div class="item tp"><button class="gr" data-a="edittopic:${t.id}"><b>${h(t.name)}</b><p class="sm mut">${topicTime(t) ? hm(topicTime(t)) + ' studied' : t.rag ? RAG[t.rag][1] : 'How well do you know it?'}</p></button>${ragPick(t.id, t.rag)}</div>`;
function topicsPage() {
  const ss = subjects(), s = ss.find(x => x.id === ui.tsub) || ss[0]; if (!s) return `<div class="screen narrow">${top_('Topics', '', 1)}<div class="empty"><p>Add a subject first, then list its topics here.</p><button class="pill" data-a="subject">${ic('plus', 16)}Add a subject</button></div></div>`;
  if (!Spec.on) Spec.load().then(() => { if (ui.route === 'topics') render(); }).catch(() => {});
  ui.tsub = s.id; const l = topicsOf(s.id), g = rag(s.id, 'g').length, red = rag(s.id, 'r').length, f = ui.trag || '', bs = Spec.boards(s), tip = tipFor(s.id);
  const head = `<div class="screen narrow">${top_('Topics', `<button class="ib" data-a="addtopics:${s.id}" aria-label="Add your own topics">${ic('plus')}</button>`, 1)}
<div class="scroller" role="group" aria-label="Subject">${ss.map(x => `<button class="pill" data-a="tsub:${x.id}" aria-pressed="${x.id === s.id}"><span class="dot-i" style="color:var(--s${x.c})">${ic(x.icon || 'book', 16)}</span>${h(x.name)}</button>`).join('')}</div>`;
  const ask = bs.length && !s.spec ? `<section class="card col"><div><h2>Which exam board do you do for ${h(s.name)}?</h2><p class="mut" style="margin-top:4px">You get every topic in the specification, in order. It is on the front of your past papers, or ask your teacher.</p></div><div class="col t brd">${bs.map(x => `<button class="item" data-a="examboard:${s.id}:${h(x.c)}"><span class="gr"><b>${h(x.b)}</b></span><span class="sm mut">${h(x.c)}</span>${ic('right', 18)}</button>`).join('')}</div><p class="sm mut">Not listed? Tap + at the top to type or paste your own list.</p></section>` : '';
  if (!l.length) return `${head}${ask || `<div class="empty" style="border-style:solid;padding:28px 20px">${ic('list', 34)}<h2 style="color:var(--text)">What is in ${h(s.name)}?</h2><p>List your topics, then mark each one red, amber or green. Your coach uses the red ones to decide what to revise next.</p><button class="btn s" data-a="addtopics:${s.id}">${ic('plus', 18)}Add topics</button></div>`}</div>`;
  const secs = []; for (const t of l) { const u = t.sec || ''; let x = secs.find(y => y.u === u); if (!x) secs.push(x = { u, l: [] }); x.l.push(t); }
  const flat = f || secs.length < 2, next = secs.find(x => x.l.some(t => t.rag !== 'g')) || secs[0], open = ui.tsec && ui.tsec.id === s.id ? ui.tsec.u : next.u, show = f ? l.filter(t => t.rag === f) : l;
  return `${head}
<section class="card col t"><div class="row sb"><b>${g} of ${l.length} green</b><span class="sm mut">${red ? `${red} red` : g === l.length ? 'Checklist finished' : 'No red topics'}</span></div>${ragBar(s.id)}${s.spec ? `<div class="row sb sm"><span class="mut">${h(s.spec.b)}, ${h(s.spec.c)}</span><button class="link" data-a="examboard:${s.id}:${h(s.spec.c)}">Change</button></div>` : ''}</section>
${ask}${tip && red ? tipCard(tip) : ''}
${l.length > 5 ? seg('trag', [['', 'All'], ['r', 'Red'], ['a', 'Amber'], ['g', 'Green']], f) : ''}
${flat ? `<div class="col t">${show.slice(0, 160).map(topicRow).join('') || `<div class="empty"><p>No ${RAG[f][0].toLowerCase()} topics here.</p></div>`}</div>`
    : `<div class="col t">${secs.map((x, i) => { const on_ = x.u === open, gr = x.l.filter(t => t.rag === 'g').length; return `<div class="tsec"><button class="item" data-a="tsec:${i}" aria-expanded="${on_}"><span class="gr"><b>${h(x.u || 'Your own topics')}</b><span class="minibar"><i style="width:${gr / x.l.length * 100}%"></i></span></span><span class="sm mut">${gr}/${x.l.length}</span>${ic('down', 18)}</button>${on_ ? `<div class="col t tin">${x.l.map(topicRow).join('')}</div>` : ''}</div>`; }).join('')}</div>`}
<p class="sm mut">Red means not sure yet, amber is getting there, green is got it. Tap one again to clear it.${s.spec ? ' Topics follow the board\'s specification. Your teacher may cover them in a different order.' : ''}</p></div>`;
}
function openSec(i) { const s = ui.tsub, u = [...new Set(topicsOf(s).map(t => t.sec || ''))][i], now = document.querySelector(`[data-a="tsec:${i}"]`); ui.tsec = { id: s, u: now && now.getAttribute('aria-expanded') === 'true' ? null : u }; render(); const b = document.querySelector(`[data-a="tsec:${i}"]`); if (b) { const y = b.getBoundingClientRect().top; if (y < 60 || y > innerHeight * .7) b.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); } }

// After the board: tier, separate or combined science, and which options they study.
function pickBoard(id, code) {
  const s = sub(id), all = Spec.boards(s), x = all.find(y => y.c === code) || all[0]; if (!x) return; const k = Spec.asks(x), was = s.spec && s.spec.c === x.c ? s.spec : {}, n = () => Spec.list(x, answers()).length;
  const answers = () => { const f = document.querySelector('#sheet form'), d = f ? Object.fromEntries(new FormData(f)) : {}; return { tier: d.tier || '', sci: d.sci || '', opts: [...document.querySelectorAll('#sheet [data-a=opt][aria-pressed=true]')].map(b => b.dataset.t) }; };
  const swap = s.spec ? group('Exam board', `<div class="row wrap g8">${all.map(y => `<button type="button" class="pill" data-a="examboard:${id}:${h(y.c)}" aria-pressed="${y.c === x.c}">${h(y.b)}</button>`).join('')}</div>`) : '';
  if (!k.tier && !k.sci && !k.opts.length && !s.spec) return useSpec(id, x, {});
  openSheet(`${s.name}: ${x.b}`, swap + (k.tier ? group('Which tier are you doing?', choose('tier', [['h', 'Higher'], ['f', 'Foundation']], was.tier || 'h')) : '') + (k.sci ? group('Which science course?', choose('sci', [['s', 'Separate (triple)'], ['c', 'Combined (double)']], was.sci || 's')) : '')
    + k.opts.map(([o, l]) => group(h(o), `<div class="row wrap g8">${l.map(u => `<button type="button" class="pill wrapt" data-a="opt" data-t="${h(o + '|' + u)}" aria-pressed="${(was.opts || []).includes(o + '|' + u)}">${h(u)}</button>`).join('')}</div>`)).join('')
    + (k.opts.length ? '<p class="sm mut">Pick the ones you study. You can change them later.</p>' : ''),
    () => { const a = answers(); if (k.opts.length && !a.opts.length) return fail('Pick at least one option, so you only get your topics.'); if (!n()) return fail('There are no topics for that yet.'); useSpec(id, x, a); return false; }, 'Get my topics');
}
// Puts the board's topics in order. Anything already marked, studied or typed by hand is kept.
function useSpec(id, x, a) {
  const have = topicsOf(id), by = new Map(have.map(t => [t.name.toLowerCase(), t])), out = {}, keep = new Set(), base = newId('topic'); let n = 0, added = 0;
  for (const t of Spec.list(x, a)) { const o = by.get(t.name.toLowerCase()); if (o && !keep.has(o.id)) { keep.add(o.id); out[o.id] = { ...o, sec: t.u, n: n++ }; } else { out[base + n] = { k: 'topic', sub: id, name: t.name, sec: t.u, rag: '', n: n++ }; added++; } }
  const gone = []; for (const t of have) if (!keep.has(t.id)) { if (!t.rag && !topicTime(t) && (t.sec || t.demo || OLD_TOPICS.has(t.name.toLowerCase()))) gone.push(t.id); else out[t.id] = { ...t, sec: '', n: n++ }; }
  out[id] = { ...Store.docs[id], spec: { b: x.b, c: x.c, ...(a.tier ? { tier: a.tier } : {}), ...(a.sci ? { sci: a.sci } : {}), ...(a.opts && a.opts.length ? { opts: a.opts } : {}) } };
  ui.tsec = null; ui.trag = ''; if (gone.length) Store.del(...gone); Store.putAll(out); closeSheet(); render(); scrollTo({ top: 0 }); Native.buzz('good'); toast(`${n} topics for ${x.b} ${sub(id).name}`);
}
const topicTime = t => sessions().reduce((n, s) => s.sub === t.sub && s.topic && s.topic.toLowerCase() === t.name.toLowerCase() ? n + s.mins : n, 0);
function addTopics(id) {
  const s = sub(id); openSheet('Add topics', `<p class="mut">For ${h(s.name)}. Put each topic on its own line. You can paste a whole list.</p>` + field('Topics', `<textarea class="in" name="t" id="f-t" maxlength="4000" style="min-height:150px" placeholder="Price elasticity of demand&#10;Market failure"></textarea>`), d => {
    const n = putTopics(id, d.t.split(/\n|;/)); if (!n) return fail(d.t.trim() ? 'Those topics are already on your list.' : 'Type at least one topic.'); toast(`Added ${n} ${n === 1 ? 'topic' : 'topics'}`);
  }, 'Add');
}
function putTopics(id, names) { const have = new Set(topicsOf(id).map(t => t.name.toLowerCase())), out = {}; let n = topicsOf(id).length; for (const x of names) { const t = x.replace(/^[\s\-*•\d.)]+(?=\D)/, '').trim().slice(0, 90); if (!t || have.has(t.toLowerCase()) || n >= 300) continue; have.add(t.toLowerCase()); out[newId('topic') + n] = { k: 'topic', sub: id, name: t, rag: '', n: n++ }; } const c = Object.keys(out).length; if (c) Store.putAll(out); return c; }
function editTopicItem(id) {
  const t = Store.docs[id]; if (!t) return;
  openSheet('Edit topic', field('Name', text('name', t.name)), d => { const n = d.name.trim(); if (!n) return fail('Give the topic a name.'); const o = findTopic(t.sub, n); if (o && o.id !== id) return fail('That topic is already on your list.'); Store.patch(id, { name: n }); }, 'Save', `<button type="button" class="btn alt s" data-a="studytopic:${id}">${ic('play', 18)}Study this now</button><button type="button" class="btn bad" data-a="del:${id}">Remove topic</button>`);
}
// Moving a topic up earns XP once for each step, however often it is changed.
function setRag(id, c) {
  const t = Store.docs[id]; if (!t) return; const was = t.rag, now = was === c ? '' : c, up = 'rag'.indexOf(now) > 'rag'.indexOf(was) && was && now; let got = 0;
  Store.patch(id, { rag: now, ...(now === 'g' && was !== 'g' ? { got: today() } : {}), ...(now ? { at: today() } : {}) }); Native.buzz(now === 'g' ? 'good' : 'light');
  if (up) got += award(`topic-${id}-${now}`, 'topic', 30); const l = topicsOf(t.sub);
  if (now === 'g' && l.length > 2 && l.every(x => x.rag === 'g')) { const x = award(`list-${t.sub}`, 'list', 150); if (x) { got += x; celebrate(); } toast(`Every ${sub(t.sub).name} topic is green${x ? `. +${got} XP` : ''}`); } else if (got) toast(`${t.name} is improving. +${got} XP`);
}

// ---- what to work on next. This is the coach's own rule, so it works without a connection ----
const count = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] || n;
// The subject with the most red topics for the time it has had, with exams first.
const tipFor = only => {
  const w = monday(today()), l = subjects().filter(s => (!only || s.id === only) && weakTopics(s.id).length).map(s => { const m = total(w, today(), x => x.sub === s.id), r = rag(s.id, 'r'), ex = exams().find(e => e.sub === s.id), days = ex ? span(today(), ex.date) : 99; return { s, m, r, ex, days, v: r.length * 3 + rag(s.id, 'a').length + (days < 8 ? 12 : days < 22 ? 6 : 0) - m / 120 }; }).sort((a, b) => b.v - a.v)[0];
  if (!l) return null; const { s, m, r, days } = l, pool = r.length ? r : rag(s.id, 'a'), t = [...pool].sort((a, b) => (topicTime(a) - topicTime(b)) || (a.n || 0) - (b.n || 0))[0], hrs = m >= 60 ? `${Math.round(m / 60)} ${Math.round(m / 60) === 1 ? 'hour' : 'hours'}` : `${m} minutes`, what = `${count(pool.length)} ${r.length ? 'red' : 'amber'} ${pool.length === 1 ? 'topic' : 'topics'}`;
  const a = m ? `You've spent ${hrs} on ${s.name} this week, ${r.length ? 'but' : 'and'} you still have ${what}.` : `You haven't started ${s.name} this week, and you have ${what}.`, b = days < 22 ? ` Your exam is in ${days} ${days === 1 ? 'day' : 'days'}.` : '', low = t.name.replace(/^([A-Z])(?=[a-z])/, x => x.toLowerCase());
  return { sub: s.id, topic: t.name, id: t.id, text: `${a}${b} Let's spend 25 minutes revising ${/^(newton|pythag|ohm|hooke|french|english|spanish|german|roman|cold war|world war)/i.test(t.name) ? t.name : low} today.` };
};
const tipCard = t => `<section class="card soft col tip"><div class="row" style="align-items:flex-start"><span class="acc">${ic('sparkles', 24)}</span><p class="gr">${h(t.text)}</p></div><div class="two"><button class="btn s" data-a="studytopic:${t.id}">${ic('play', 18)}Start now</button><button class="btn s alt" data-a="plantopic:${t.id}">${ic('calendar', 18)}Plan it</button></div></section>`;
