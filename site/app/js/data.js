// StudyVale rules: dates, totals, streaks, levels, badges, planning. No drawing here.
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const day = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const add = (k, n) => { const d = day(k); d.setDate(d.getDate() + n); return key(d); };
const today = () => key(new Date());
const dow = k => (day(k).getDay() + 6) % 7;              // Monday is 0
const monday = k => add(k, -dow(k));
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const nice = k => { const d = day(k); return `${DAYS[dow(k)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const span = (a, b) => Math.round((day(b) - day(a)) / 864e5);
const hm = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h}h ${r}m` : h ? `${h}h` : `${r}m`; };
const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600); return (h ? h + ':' + pad(Math.floor(s / 60) % 60) : pad(Math.floor(s / 60))) + ':' + pad(s % 60); };

const FEATURES = [
  ['planner', 'Planner', 'Revision timetable and exam countdowns', 'calendar'],
  ['coach', 'Study coach', 'Suggested revision plans', 'sparkles'],
  ['friends', 'Friends', 'Study groups, messages and challenges', 'users'],
  ['grades', 'Grade tracker', 'Results over time and target grades', 'trend'],
  ['streaks', 'Streaks', 'Days in a row, with rest days', 'flame'],
  ['planets', 'Planets', 'Your universe, XP and rewards', 'planet'],
  ['topics', 'Topic checklists', 'Red, amber and green topics', 'list'],
  ['badges', 'Achievements', 'Badges for milestones', 'trophy'],
];
const STAGES = {
  gcse: ['GCSE', ['Maths', 'English Language', 'English Literature', 'Biology', 'Chemistry', 'Physics', 'Combined Science', 'History', 'Geography', 'French', 'Spanish', 'Computer Science', 'Religious Studies', 'Business', 'Art', 'Music', 'PE'], ['U', '1', '2', '3', '4', '5', '6', '7', '8', '9']],
  alevel: ['A-level', ['Maths', 'Further Maths', 'Economics', 'Business', 'Biology', 'Chemistry', 'Physics', 'Psychology', 'Sociology', 'History', 'Geography', 'English Literature', 'Politics', 'Computer Science', 'Law', 'EPQ'], ['U', 'E', 'D', 'C', 'B', 'A', 'A*']],
  uni: ['University', ['Lectures', 'Seminar reading', 'Essay writing', 'Dissertation', 'Lab reports', 'Problem sets', 'Statistics', 'Programming', 'Languages', 'Exam practice'], ['Fail', 'Third', '2:2', '2:1', 'First']],
  other: ['Something else', ['Maths', 'English', 'Science', 'Languages', 'Programming', 'Music', 'Driving theory', 'Professional exam'], ['Fail', 'Pass', 'Merit', 'Distinction']],
};
const ICON_FOR = [[/further|math|statist|problem/i, 'calculator'], [/econ/i, 'trend'], [/busi|account/i, 'briefcase'], [/physic|science/i, 'atom'], [/chem|lab/i, 'flask'], [/bio/i, 'dna'], [/geog/i, 'globe'], [/hist|polit/i, 'landmark'], [/french|spanish|german|lang(?!uage$)|latin/i, 'languages'], [/art|design/i, 'art'], [/music/i, 'music'], [/comput|program|code/i, 'code'], [/psych/i, 'brain'], [/\bpe\b|sport/i, 'sport'], [/law/i, 'scale'], [/sociol|religi/i, 'heart'], [/epq|dissert|essay|writing/i, 'pen'], [/film|media|drama/i, 'film'], [/read|english|liter/i, 'book']];
const iconFor = n => (ICON_FOR.find(([r]) => r.test(n)) || [0, 'book'])[1];

// ---- reading saved items ----
let memo = {}, memoRev = -1;
const once = (k, f) => { if (memoRev !== Store.rev) { memo = {}; memoRev = Store.rev; } return k in memo ? memo[k] : memo[k] = f(); };
const list = k => once('l:' + k, () => Object.entries(Store.docs).filter(([, d]) => d.k === k).map(([id, d]) => ({ id, ...d })));
const DEFAULTS = { k: 'settings', name: '', stage: 'alevel', goal: 120, weekMins: 0, rest: [], style: 'orbit', mode: 'dark', accent: 0, plain: false, off: [], seen: [], challenge: 50, chart: 'bar', sound: true };
const S = () => once('s', () => { const s = { ...DEFAULTS, ...(Store.docs.settings || {}) }; if (s.weekMins) s.goal = Math.max(5, Math.round(s.weekMins / (7 - s.rest.length || 7))); return s; });
const setS = p => Store.put('settings', { ...S(), ...p });
const on = f => !S().off.includes(f);
const subjects = () => once('subs', () => list('subject').filter(s => !s.gone).sort((a, b) => (a.n || 0) - (b.n || 0)));
const NOSUB = { id: '', name: 'Removed subject', c: 6, icon: 'book', target: 0 };
const sub = id => { const d = Store.docs[id]; return d ? { id, ...d } : NOSUB; };
const sessions = () => once('ses', () => list('session').sort((a, b) => b.start - a.start));
const minsOn = () => once('days', () => { const m = {}; for (const s of sessions()) m[s.day] = (m[s.day] || 0) + s.mins; return m; });
const total = (a, b, f) => sessions().reduce((t, s) => s.day >= a && s.day <= b && (!f || f(s)) ? t + s.mins : t, 0);
const allMins = () => once('all', () => sessions().reduce((t, s) => t + s.mins, 0));
const weekGoal = () => S().weekMins || S().goal * (7 - S().rest.length || 7);
const goalText = s => s.weekMins ? hm(s.weekMins) + ' a week' : hm(s.goal) + ' a day';

// ---- planner ----
const happens = (p, k) => p.date === k || (p.repeat && k > p.date && dow(k) === dow(p.date) && !(p.skip || []).includes(k));
const plansOn = k => once('p:' + k, () => list('plan').filter(p => happens(p, k) && !(p.skip || []).includes(k)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).map(p => {
  const got = p.free ? 0 : sessions().reduce((t, s) => s.plan === p.id && s.day === k ? t + s.mins : t, 0);
  return { ...p, day: k, got, done: !p.free && got >= p.mins };
}));
const nextPlan = () => plansOn(today()).find(p => !p.free && !p.done);
const exams = () => list('exam').filter(e => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date));

// ---- streak: rest days never break it, and today only counts once you've studied ----
const streak = () => once('streak', () => {
  const m = minsOn(), rest = S().rest; let k = today(), n = 0, guard = 0;
  if (!m[k]) k = add(k, -1);
  while (guard++ < 3000) { if (m[k]) n++; else if (!rest.includes(dow(k))) break; k = add(k, -1); if (!Object.keys(m).length) break; }
  return n;
});
const bestStreak = () => once('best', () => {
  const ks = Object.keys(minsOn()).sort(), rest = S().rest; if (!ks.length) return 0;
  let n = 0, b = 0; for (let k = ks[0]; k <= today(); k = add(k, 1)) { if (minsOn()[k]) b = Math.max(b, ++n); else if (!rest.includes(dow(k)) && k !== today()) n = 0; } return b;
});

// ---- badges and levels ----
const BADGES = [
  ['first', 'First session', 'Save your first study session', 'play', () => [sessions().length, 1]],
  ['ten', '10 hours', 'Study for 10 hours in total', 'clock', () => [allMins() / 60, 10]],
  ['fifty', '50 hours', 'Study for 50 hours in total', 'mountain', () => [allMins() / 60, 50]],
  ['hundred', '100 hours', 'Study for 100 hours in total', 'trophy', () => [allMins() / 60, 100]],
  ['three', '3 days', 'Reach a 3-day streak', 'flame', () => [bestStreak(), 3]],
  ['week', '7 days', 'Reach a 7-day streak', 'flame', () => [bestStreak(), 7]],
  ['month', '30 days', 'Reach a 30-day streak', 'star', () => [bestStreak(), 30]],
  ['goal', 'Goal met', 'Hit your daily goal once', 'target', () => [Math.max(0, ...Object.values(minsOn())), S().goal]],
  ['early', 'Early start', 'Start a session before 9 am', 'sunrise', () => [sessions().filter(s => s.how !== 'manual' && new Date(s.start).getHours() < 9 && new Date(s.start).getHours() >= 5).length, 1]],
  ['deep', 'Deep focus', 'Study for 60 minutes in one session', 'brain', () => [Math.max(0, ...sessions().map(s => s.mins)), 60]],
  ['balance', 'Well balanced', 'Study every subject in one week', 'scale', () => { const w = monday(today()), n = new Set(sessions().filter(s => s.day >= w).map(s => s.sub)); return [subjects().filter(s => n.has(s.id)).length, Math.max(2, subjects().length)]; }],
  ['planner', 'Planner', 'Finish 10 planned sessions', 'calendar', () => [new Set(sessions().filter(s => s.plan).map(s => s.plan + s.day)).size, 10]],
];
const badges = () => once('badges', () => BADGES.map(([id, name, how, icon, f]) => { const [a, b] = f(); return { id, name, how, icon, p: Math.min(1, a / b), got: a >= b || S().seen.includes(id) }; }));
// Your level is the number of planets you have discovered.
const level = () => { const w = worlds(); return { n: w.at, name: PLANETS[w.at - 1].name }; };

// ---- planning without AI: gives time to subjects furthest behind, and to those with exams soon ----
function suggest({ days = 7, len = 30, from = today(), skip = [], only = null } = {}) {
  const w = monday(today()), subs = subjects().filter(s => !only || s.id === only); if (!subs.length) return [];
  const need = subs.map(s => { const t = s.target || weekGoal() / subs.length, ex = exams().find(e => e.sub === s.id), g = ex ? span(today(), ex.date) : 99; return { s, left: Math.max(len, t - total(w, today(), x => x.sub === s.id)) * (g <= 7 ? 2 : g <= 21 ? 1.5 : 1) }; });
  const out = [];
  for (let i = 0; i < days; i++) {
    const k = add(from, i); if (S().rest.includes(dow(k)) || skip.includes(dow(k))) continue;
    const busy = plansOn(k), planned = busy.reduce((t, p) => t + (p.free ? 0 : p.mins), 0) + (k === today() ? Math.max(0, (minsOn()[k] || 0) - busy.reduce((t, p) => t + p.got, 0)) : 0);
    let room = Math.max(0, S().goal - planned), n = 0, last = null, t = dow(k) > 4 ? 600 : 960;
    if (k === today()) { const d = new Date(); t = Math.max(t, Math.ceil((d.getHours() * 60 + d.getMinutes() + 10) / 15) * 15); }
    while (room >= Math.min(len, S().goal) && n++ < 4) {
      const hit = busy.find(p => p.time && toMin(p.time) < t + len && toMin(p.time) + p.mins > t); if (hit) { t = toMin(hit.time) + hit.mins + 10; n--; if (t > 1260) break; continue; }
      if (t + len > 1290) break;
      need.sort((a, b) => b.left - a.left); const pick = need.find(x => x.s.id !== last) || need[0]; pick.weak = pick.weak || (on('topics') ? weakTopics(pick.s.id) : []); const tp = pick.weak[(pick.i = pick.i == null ? 0 : pick.i + 1) % (pick.weak.length || 1)];
      out.push({ sub: pick.s.id, topic: tp ? tp.name : '', date: k, time: fromMin(t), mins: len }); pick.left -= len; last = pick.s.id; room -= len; t += len + 10;
    }
  }
  return out;
}
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const neediest = () => once('need', () => { const w = monday(today()); return subjects().filter(s => s.target).map(s => ({ ...s, m: total(w, today(), x => x.sub === s.id) })).filter(s => s.m < s.target).sort((a, b) => a.m / a.target - b.m / b.target)[0]; });

// ---- friend codes ----
const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
const myCode = () => 'SV1.' + b64(JSON.stringify([S().pid || '', S().name || 'Me', Math.round(total(monday(today()), today())), streak(), level().n, today()]));
function readCode(t) {
  const m = /SV1\.([\w-]+)/.exec(t || ''); if (!m) return null;
  try { const [pid, name, mins, st, lv, date] = JSON.parse(unb64(m[1])); if (!/^\d{4}-\d\d-\d\d$/.test(date)) return null; return { k: 'friend', pid: String(pid).slice(0, 40), name: String(name).slice(0, 30), mins: Math.max(0, Math.min(10080, +mins || 0)), streak: Math.max(0, +st | 0), level: Math.max(1, +lv | 0), date }; } catch (e) { return null; }
}
const friends = () => list('friend').sort((a, b) => a.name.localeCompare(b.name));
const freshMins = f => monday(f.date) === monday(today()) ? f.mins : 0;

// ---- example data, clearly marked so it can all be removed again ----
function exampleData() {
  const out = {}, t = today(), u = subjects(); const put = (id, d) => out[id] = { ...d, demo: true };
  let ss = u; if (!ss.length) { ss = [['Maths', 240, 1, 'A*'], ['Economics', 180, 2, 'A'], ['Physics', 180, 4, 'A'], ['Business', 180, 3, 'B'], ['EPQ', 60, 5, 'A']].map(([name, target, c, goal], i) => { const id = 'subject-demo' + i; put(id, { k: 'subject', name, target, c, icon: iconFor(name), goal, n: i }); return { id, name, target, c }; }); }
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const topics = { Maths: ['Integration', 'Vectors', 'Proof'], Economics: ['Elasticity', 'Market failure'], Physics: ['Circular motion', 'Fields'], Business: ['Market research', 'Cash flow'], EPQ: ['Source notes'] };
  for (let i = 41; i >= 0; i--) { const k = add(t, -i); if (i > 12 && r() < .28) continue; const n = i ? 1 + Math.floor(r() * 3) : 2;
    for (let j = 0; j < n; j++) { const s = ss[Math.min(ss.length - 1, Math.floor(r() * r() * ss.length * 1.25))], d = day(k); d.setHours(i ? 16 + j : 8 + j, 5); const tp = topics[s.name]; put(`session-demo${i}x${j}`, { k: 'session', sub: s.id, topic: tp ? tp[Math.floor(r() * tp.length)] : '', start: d.getTime(), mins: 20 + Math.floor(r() * 9) * 5, day: k, how: 'timer' }); } }
  const topicsFor = { Maths: ['Integration', 'Vectors', 'Proof', 'Quadratics', 'Trigonometric identities', 'The normal distribution', 'Forces'], Economics: ['Elasticity', 'Market failure', 'Oligopoly', 'Inflation', 'Fiscal policy', 'Exchange rates', 'Externalities'], Physics: ['Circular motion', 'Fields', 'Waves', 'Capacitors', 'Momentum', 'Radioactive decay', 'Materials'], Business: ['Market research', 'Cash flow', 'Break-even', 'Motivation', 'Ratio analysis', 'Pricing', 'Leadership'] };
  put('plan-demo1', { k: 'plan', sub: ss[Math.min(3, ss.length - 1)].id, topic: 'Market research', date: t, time: '16:00', mins: 35 });
  put('plan-demo2', { k: 'plan', sub: ss[0].id, topic: 'Past paper', date: t, time: '17:00', mins: 45 });
  put('plan-demo3', { k: 'plan', free: true, topic: 'Football', date: t, time: '18:30', mins: 90, repeat: true });
  ss.slice(0, 5).forEach((s, i) => (topicsFor[s.name] || []).slice(0, 7).forEach((n, j) => { const r_ = 'garagrg'[(j + i * 2) % 7]; put(`topic-demo${i}x${j}`, { k: 'topic', sub: s.id, name: n, rag: r_, n: j, ...(r_ === 'g' ? { got: add(t, -(j + i) % 9) } : {}) }); }));
  put('exam-demo1', { k: 'exam', sub: ss[1 % ss.length].id, title: 'Mock exam', date: add(t, 23) });
  const sc = STAGES[S().stage][2]; ss.slice(0, 3).forEach((s, i) => [70, 42, 12].forEach((ago, j) => put(`grade-demo${i}x${j}`, { k: 'grade', sub: s.id, title: 'Topic test', grade: sc[Math.min(sc.length - 1, sc.length - 4 + j + (i === 0 ? 1 : 0))], date: add(t, -ago) })));
  [['Amara', 640, 21, 11], ['Leo', 420, 6, 6], ['Sana', 515, 12, 8]].forEach(([name, mins, st, level], i) => put('friend-demo' + i, { k: 'friend', pid: 'demo' + i, name, mins, streak: st, level, date: t }));
  return out;
}
const demoIds = () => Object.keys(Store.docs).filter(id => Store.docs[id].demo);
