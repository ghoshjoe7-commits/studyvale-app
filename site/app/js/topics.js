// Topic checklists. Each subject has topics marked red, amber or green, and the coach uses the red ones.
const RAG = { r: ['Red', 'Not sure yet'], a: ['Amber', 'Getting there'], g: ['Green', 'Got it'] };
const topicsOf = id => once('tp:' + id, () => list('topic').filter(t => t.sub === id).sort((a, b) => (a.n || 0) - (b.n || 0)));
const rag = (id, c) => topicsOf(id).filter(t => t.rag === c);
const weakTopics = id => [...rag(id, 'r'), ...rag(id, 'a')];
const findTopic = (s, name) => topicsOf(s).find(t => t.name.toLowerCase() === String(name || '').trim().toLowerCase());
const STARTER = [
  [/further/i, ['Complex numbers', 'Matrices', 'Series', 'Roots of polynomials', 'Vectors', 'Hyperbolic functions', 'Polar coordinates', 'Differential equations']],
  [/math/i, ['Algebra', 'Quadratics', 'Graphs', 'Trigonometry', 'Probability', 'Statistics', 'Vectors', 'Differentiation', 'Integration', 'Proof'], ['Number', 'Fractions and percentages', 'Algebra', 'Quadratics', 'Graphs', 'Ratio and proportion', 'Geometry', 'Trigonometry', 'Probability', 'Statistics']],
  [/econ/i, ['Supply and demand', 'Price elasticity of demand', 'Market failure', 'Government intervention', 'Costs and revenue', 'Market structures', 'Inflation', 'Unemployment', 'Fiscal policy', 'Monetary policy', 'International trade']],
  [/busi|account/i, ['Market research', 'Marketing mix', 'Cash flow', 'Break-even', 'Sources of finance', 'Leadership', 'Motivation', 'Operations', 'Business strategy']],
  [/bio/i, ['Cell structure', 'Enzymes', 'Transport in cells', 'Genetics', 'Evolution', 'Respiration', 'Photosynthesis', 'Immune system', 'Ecosystems', 'Hormones']],
  [/chem/i, ['Atomic structure', 'Bonding', 'Amounts of substance', 'Energy changes', 'Rates of reaction', 'Equilibrium', 'Acids and bases', 'Organic chemistry', 'Electrolysis', 'Periodic table']],
  [/physic/i, ['Forces and motion', 'Energy', 'Electricity', 'Waves', 'Particles', 'Radioactivity', 'Magnetism', 'Momentum', 'Materials', 'Space']],
  [/psych/i, ['Memory', 'Social influence', 'Attachment', 'Psychopathology', 'Approaches', 'Biopsychology', 'Research methods', 'Issues and debates']],
  [/sociol/i, ['Education', 'Families', 'Crime and deviance', 'Theory and methods', 'Beliefs in society', 'Research methods']],
  [/comput|program/i, ['Algorithms', 'Data types', 'Programming basics', 'Data structures', 'Networks', 'Databases', 'Computer systems', 'Logic gates', 'Cyber security']],
  [/geog/i, ['Rivers', 'Coasts', 'Natural hazards', 'Climate change', 'Urban change', 'Ecosystems', 'Development', 'Resource management', 'Fieldwork']],
  [/french|spanish|german|lang(?!uage$)/i, ['Family and friends', 'School', 'Free time', 'Travel', 'Past tense', 'Future tense', 'Opinions', 'Listening practice', 'Speaking practice']],
  [/english lang/i, ['Reading for meaning', 'Language analysis', 'Structure', 'Comparing texts', 'Creative writing', 'Persuasive writing', 'Spelling and punctuation']],
];
const starters = s => { const x = STARTER.find(([r]) => r.test(s.name)); return x ? (S().stage === 'gcse' && x[2]) || x[1] : null; };

const ragBar = id => { const l = topicsOf(id), n = l.length || 1, c = k => l.filter(t => t.rag === k).length; return `<span class="ragbar" role="img" aria-label="${c('g')} green, ${c('a')} amber, ${c('r')} red, ${l.length - c('g') - c('a') - c('r')} not marked">${['g', 'a', 'r'].map(k => c(k) ? `<i class="${k}" style="flex:${c(k)}"></i>` : '').join('')}<i style="flex:${n - c('g') - c('a') - c('r')}"></i></span>`; };
const ragPick = (id, now) => `<span class="rags" role="group" aria-label="How well do you know it?">${Object.entries(RAG).map(([k, [n]]) => `<button type="button" class="rag ${k}" data-a="rag:${id}:${k}" aria-pressed="${now === k}" aria-label="${n}">${ic({ r: 'x', a: 'minus', g: 'check' }[k], 16)}</button>`).join('')}</span>`;

function topicsPage() {
  const ss = subjects(), s = ss.find(x => x.id === ui.tsub) || ss[0]; if (!s) return `<div class="screen narrow">${top_('Topics', '', 1)}<div class="empty"><p>Add a subject first, then list its topics here.</p><button class="pill" data-a="subject">${ic('plus', 16)}Add a subject</button></div></div>`;
  ui.tsub = s.id; const l = topicsOf(s.id), g = rag(s.id, 'g').length, red = rag(s.id, 'r').length, st = starters(s), f = ui.trag || '', show = f ? l.filter(t => t.rag === f) : l, tip = tipFor(s.id);
  return `<div class="screen narrow">${top_('Topics', `<button class="ib" data-a="addtopics:${s.id}" aria-label="Add topics">${ic('plus')}</button>`, 1)}
<div class="scroller" role="group" aria-label="Subject">${ss.map(x => `<button class="pill" data-a="tsub:${x.id}" aria-pressed="${x.id === s.id}"><span class="dot-i" style="color:var(--s${x.c})">${ic(x.icon || 'book', 16)}</span>${h(x.name)}</button>`).join('')}</div>
${l.length ? `<section class="card col t"><div class="row sb"><b>${g} of ${l.length} green</b><span class="sm mut">${red ? `${red} red` : g === l.length ? 'Checklist finished' : 'No red topics'}</span></div>${ragBar(s.id)}</section>
${tip && red ? tipCard(tip) : ''}
${l.length > 5 ? seg('trag', [['', 'All'], ['r', 'Red'], ['a', 'Amber'], ['g', 'Green']], f) : ''}
<div class="col t">${show.map(t => `<div class="item tp"><button class="gr" data-a="edittopic:${t.id}"><b>${h(t.name)}</b><p class="sm mut">${topicTime(t) ? hm(topicTime(t)) + ' studied' : t.rag ? RAG[t.rag][1] : 'How well do you know it?'}</p></button>${ragPick(t.id, t.rag)}</div>`).join('') || `<div class="empty"><p>No ${RAG[f][0].toLowerCase()} topics here.</p></div>`}</div>
<p class="sm mut">Red means not sure yet, amber is getting there, green is got it. Tap one again to clear it.</p>`
    : `<div class="empty" style="border-style:solid;padding:28px 20px">${ic('list', 34)}<h2 style="color:var(--text)">What is in ${h(s.name)}?</h2><p>List your topics, then mark each one red, amber or green. Your coach uses the red ones to decide what to revise next.</p>${st ? `<button class="btn s" data-a="starter:${s.id}">${ic('sparkles', 18)}Start with common topics</button>` : ''}<button class="btn s ${st ? 'alt' : ''}" data-a="addtopics:${s.id}">${ic('plus', 18)}Type my own</button></div>${st ? '<p class="sm mut">Exam boards differ, so check the list against your own course and change what you need.</p>' : ''}`}</div>`;
}
const topicTime = t => sessions().reduce((n, s) => s.sub === t.sub && s.topic && s.topic.toLowerCase() === t.name.toLowerCase() ? n + s.mins : n, 0);
function addTopics(id) {
  const s = sub(id); openSheet('Add topics', `<p class="mut">For ${h(s.name)}. Put each topic on its own line. You can paste a whole list.</p>` + field('Topics', `<textarea class="in" name="t" id="f-t" maxlength="4000" style="min-height:150px" placeholder="Price elasticity of demand&#10;Market failure"></textarea>`), d => {
    const n = putTopics(id, d.t.split(/\n|;/)); if (!n) return fail(d.t.trim() ? 'Those topics are already on your list.' : 'Type at least one topic.'); toast(`Added ${n} ${n === 1 ? 'topic' : 'topics'}`);
  }, 'Add');
}
function putTopics(id, names) { const have = new Set(topicsOf(id).map(t => t.name.toLowerCase())), out = {}; let n = topicsOf(id).length; for (const x of names) { const t = x.replace(/^[\s\-*•\d.)]+(?=\D)/, '').trim().slice(0, 60); if (!t || have.has(t.toLowerCase()) || n >= 150) continue; have.add(t.toLowerCase()); out[newId('topic') + n] = { k: 'topic', sub: id, name: t, rag: '', n: n++ }; } const c = Object.keys(out).length; if (c) Store.putAll(out); return c; }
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
