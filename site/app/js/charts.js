// The Statistics chart: bars, or a timeline that adds up over the day, week or month.
// Touch or drag across either one to read each point.
let plot = null;   // what each point says, for the reader below
const goalFor = (P, days) => P === 'day' ? S().goal : P === 'week' ? weekGoal() : Math.round(weekGoal() * days / 7);

// Minutes in each hour of one day, sharing a long session across the hours it covered.
function hoursOf(k) {
  const q = Array(24).fill(0), end = day(add(k, 1)).setHours(0, 0, 0, 0);
  for (const s of sessions()) if (s.day === k) { let t = s.start, left = s.mins; while (left > 0) { const d = new Date(t), h = d.getHours(), room = 60 - d.getMinutes(), n = Math.min(left, room); q[t < end ? h : 23] += n; left -= n; t += n * 60000; } }
  return q;
}
const sumUp = l => { let t = 0; return l.map(v => t += v); };

function chartData(P, a, b) {
  const t = today(), n = span(a, b) + 1;
  if (P === 'day') {
    const q = hoursOf(a), nowH = a === t ? new Date().getHours() : 23, three = Array.from({ length: 8 }, (_, i) => q[i * 3] + q[i * 3 + 1] + q[i * 3 + 2]), from = three[0] || three[1] ? 0 : 2, clockAt = h => pad(h % 24) + ':00';
    return { bars: three.map((v, i) => ({ l: pad(i * 3), v, now: a === t && Math.floor(nowH / 3) === i, say: [`${clockAt(i * 3)} to ${clockAt(i * 3 + 3)}`, hm(v)] })).slice(from),
      line: sumUp(q).map((v, h) => ({ x: (h + 1) / 24, v: h > nowH ? null : v, say: [`By ${h === nowH && a === t ? 'now' : clockAt(h + 1)}`, `${hm(v)}${q[h] ? `, ${hm(q[h])} in that hour` : ''}`] })), zero: true,
      ticks: [0, 6, 12, 18, 24].map(h => [h / 24, h === 24 ? '' : pad(h)]), prev: sumUp(hoursOf(add(a, -1))).map((v, h) => [(h + 1) / 24, v]), names: [a === t ? 'Today' : nice(a).split(' ')[0], a === t ? 'Yesterday' : 'Day before'] };
  }
  const ks = Array.from({ length: n }, (_, i) => add(a, i)), m = ks.map(k => minsOn()[k] || 0), up = sumUp(m), at = i => (i + .5) / n, name = k => P === 'week' ? DAYS[dow(k)] : `${day(k).getDate()} ${MONTHS[day(k).getMonth()]}`;
  const pa = P === 'week' ? add(a, -7) : (() => { const d = day(a); d.setMonth(d.getMonth() - 1); return key(d); })(), pn = span(pa, a), before = sumUp(Array.from({ length: Math.min(pn, n) }, (_, i) => minsOn()[add(pa, i)] || 0));
  return { bars: ks.map((k, i) => ({ l: P === 'week' ? 'MTWTFSS'[i] : (i + 1) % 7 === 1 ? i + 1 : '', v: m[i], now: k === t, say: [name(k), hm(m[i])] })),
    line: ks.map((k, i) => ({ x: at(i), v: k > t ? null : up[i], say: [`By ${k === t ? 'today' : name(k)}`, `${hm(up[i])}, ${m[i] ? hm(m[i]) : 'nothing'} that day`] })),
    ticks: ks.map((k, i) => [at(i), P === 'week' ? 'MTWTFSS'[i] : (i + 1) % 7 === 1 ? String(i + 1) : '']).filter(x => x[1]), prev: before.map((v, i) => [at(i), v]), names: P === 'week' ? [a === monday(t) ? 'This week' : 'That week', a === monday(t) ? 'Last week' : 'Week before'] : [MONTHS[day(a).getMonth()], MONTHS[day(pa).getMonth()]] };
}

function chartBox(P, a, b, label, sum) {
  const d = chartData(P, a, b), line = S().chart === 'line', goal = goalFor(P, span(a, b) + 1); plot = line ? d.line.filter(p => p.v != null).map(p => ({ x: p.x, v: p.v, say: p.say })) : d.bars.map((p, i) => ({ x: (i + .5) / d.bars.length, say: p.say }));
  const said = `${label}: ${hm(sum)}. ${d.bars.filter(x => x.v).map(x => x.say.join(' ')).join(', ')}`;
  return `<section class="chart" aria-label="${line ? 'Timeline' : 'Bar chart'}">${line ? lineChart(d, goal, sum, said) : barChart(d.bars, said)}<p class="read sm mut" id="read" aria-live="off">${sum ? line ? 'Your time adding up. Touch to read each point' : 'Touch a bar to read it' : 'Study time will show here'}</p></section>`;
}
function barChart(bars, said) {
  const max = Math.max(30, ...bars.map(x => x.v)), few = bars.length < 10;
  return `<div class="plot bars ${few ? '' : 'many'}" tabindex="0" role="img" aria-label="${said}">${bars.map(b => `<div class="${b.now ? 'now' : ''}">${few ? `<span class="xs ${b.now ? '' : 'mut'}">${b.v ? hm(b.v).replace('m', b.v > 59 ? '' : 'm') : ''}</span>` : ''}<i style="height:${Math.round(b.v / max * 96)}px"></i><b class="sm ${b.now ? '' : 'mut'}" style="height:18px">${b.l}</b></div>`).join('')}</div>`;
}
// A smooth line that never dips below or above its points.
function riseLine(p) {
  if (p.length < 2) return ''; const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  let s = `M${p[0].map(v => v.toFixed(2)).join(' ')}`;
  for (let i = 0; i < n - 1; i++) { const w = (p[i + 1][0] - p[i][0]) / 3; s += `C${(p[i][0] + w).toFixed(2)} ${(p[i][1] + m[i] * w).toFixed(2)} ${(p[i + 1][0] - w).toFixed(2)} ${(p[i + 1][1] - m[i + 1] * w).toFixed(2)} ${p[i + 1].map(v => v.toFixed(2)).join(' ')}`; }
  return s;
}
function lineChart(d, goal, sum, said) {
  const pv = Math.max(0, ...d.prev.map(p => p[1])), big = Math.max(sum, pv, 30), show = goal <= big * 2.2, top = Math.max(big, show ? goal : 0) * 1.08, H = 100, y = v => H - v / top * H;
  const step = [15, 30, 60, 120, 180, 300, 600, 1200, 1800, 3000, 6000, 12000].find(s => top / s <= 3.6) || 24000, grid = []; for (let v = step; v < top * .97; v += step) grid.push(v);
  const pts = d.line.filter(p => p.v != null).map(p => [p.x * 300, y(p.v)]), old = d.prev.map(p => [p[0] * 300, y(p[1])]); if (d.zero) { pts.unshift([0, H]); old.unshift([0, H]); }
  const last = pts[pts.length - 1], one = riseLine(pts), lbl = v => v % 60 ? hm(v) : v / 60 + 'h';
  return `<div class="tl"><div class="plot" tabindex="0" role="img" aria-label="${said}">${grid.map(v => `<u style="top:${y(v).toFixed(1)}%"><span class="xs">${lbl(v)}</span></u>`).join('')}${show ? `<u class="aim" style="top:${y(goal).toFixed(1)}%"></u>` : ''}
<svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".34"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>${pv ? `<path class="was" d="${riseLine(old)}"/>` : ''}<g class="wipe">${one ? `<path d="${one}L${last[0].toFixed(2)} 100L${pts[0][0].toFixed(2)} 100Z" fill="url(#fade)"/><path class="is" d="${one}"/>` : ''}</g></svg>
${last ? `<b class="end" style="left:${(last[0] / 3).toFixed(2)}%;top:${last[1].toFixed(2)}%"></b>` : ''}<s hidden></s><b class="at" hidden></b></div><div class="ticks">${d.ticks.map(([x, l]) => `<span class="xs mut" style="left:${(x * 100).toFixed(1)}%">${l}</span>`).join('')}</div>
<div class="key sm mut"><span><i></i>${d.names[0]}</span>${pv ? `<span><i class="was"></i>${d.names[1]}</span>` : ''}<span>${show ? '<i class="aim"></i>' : ''}Goal ${hm(goal)}</span></div></div>`;
}
// Reading a chart with a finger, mouse or the arrow keys.
let readAt = -1;
function readChart(box, i) {
  if (!plot || !plot.length) return; i = Math.max(0, Math.min(plot.length - 1, i)); const p = plot[i], el = document.getElementById('read'); if (!el) return;
  if (readAt !== i) Native.buzz('tick'); readAt = i; el.innerHTML = `<b></b> <span></span>`; el.firstChild.textContent = p.say[0] + ':'; el.lastChild.textContent = p.say[1]; el.classList.remove('mut');
  if (box.classList.contains('bars')) { box.classList.add('picked'); [...box.children].forEach((c, k) => c.classList.toggle('sel', k === i)); return; }
  const s = box.querySelector('s'), d = box.querySelector('.at'), top = parseFloat(box.dataset.top || 0) || (box.dataset.top = scaleOf(box)); s.hidden = d.hidden = false; s.style.left = d.style.left = p.x * 100 + '%'; d.style.top = 100 - p.v / top * 100 + '%';
}
// The value at the top of the line chart, worked out from its last point.
const scaleOf = box => { const e = box.querySelector('.end'), v = plot[plot.length - 1].v; return v ? v / (1 - parseFloat(e.style.top) / 100) : 1; };
const nearest = (box, x) => { const r = box.getBoundingClientRect(), f = (x - r.left) / r.width; let b = 0; plot.forEach((p, i) => { if (Math.abs(p.x - f) < Math.abs(plot[b].x - f)) b = i; }); return b; };
for (const t of ['pointerdown', 'pointermove']) addEventListener(t, e => { const box = e.target.closest && e.target.closest('.plot'); if (box && plot && plot.length && (t === 'pointerdown' || e.pointerType === 'mouse' || e.buttons)) readChart(box, nearest(box, e.clientX)); });
addEventListener('keydown', e => { const box = document.activeElement; if (box && box.classList && box.classList.contains('plot') && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); readChart(box, readAt < 0 ? (e.key === 'ArrowLeft' ? plot.length - 1 : 0) : readAt + (e.key === 'ArrowLeft' ? -1 : 1)); } });
