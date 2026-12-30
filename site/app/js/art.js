// StudyVale artwork and progress rings, planets and contours drawn in code, plus four painted pictures.
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const Noise = (() => {
  const p = new Uint8Array(512); let s = 11; for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1), t = p[i]; p[i] = p[j]; p[j] = t; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const f = t => t * t * (3 - 2 * t);
  const n = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = f(x - X), v = f(y - Y), w = f(z - Z);
    const h = (a, b, c) => p[p[p[(X + a) & 255] + ((Y + b) & 255)] + ((Z + c) & 255)] / 255, l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
  };
  return (x, y, z, o = 4) => { let a = .5, r = 0; for (let i = 0; i < o; i++) { r += a * n(x, y, z); x = x * 2.03 + 7; y = y * 2.03 + 3; z = z * 2.03 + 5; a *= .5; } return r / (1 - .5 ** o); };
})();

const artCache = {};
function planet(R, dark, dpr) {
  const id = `p${R}${dark}${dpr}`; if (artCache[id]) return artCache[id];
  const n = Math.round(R * 2 * dpr), c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), im = g.createImageData(n, n), D = im.data;
  const stops = (dark ? ['#3d1a35', '#7d3148', '#b9583f', '#e58e5d', '#f7c490', '#c9705a'] : ['#e3a9b4', '#f0c0ae', '#f8d9bd', '#fdeeda', '#ecc5cf', '#f3cdb4']).map(rgb);
  const ca = Math.cos(-.3), sa = Math.sin(-.3), L = [-.56, -.55, .62];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, r2 = x * x + y * y; if (r2 > 1) continue;
    const z = Math.sqrt(1 - r2), u = x * ca + y * sa, v = -x * sa + y * ca;
    const w = Noise(u * 1.6 + 4, v * 5 + 9, z * 1.6, 4) - .5, q = Noise(u * 3 + w * 3, v * 14, z * 3, 3) - .5;
    const sx = (u + .18) / .3, sy = (v - .33) / .13, st = Math.exp(-(sx * sx + sy * sy) * 1.6);
    let t = .5 + .32 * Math.sin(v * 9 + w * 5.5 + st * 3) + .2 * Math.sin(v * 21 + w * 8) + q * .55; t = Math.min(.999, Math.max(0, t)) * (stops.length - 1);
    let col = mix(stops[t | 0], stops[(t | 0) + 1], t % 1); if (st > .25) col = mix(col, stops[dark ? 4 : 3], (st - .25) * .7);
    const d = x * L[0] + y * L[1] + z * L[2], lit = dark ? .05 + 1.12 * smooth(-.25, .95, d) : .8 + .26 * smooth(-.4, .9, d);
    const rim = smooth(.72, 1, r2) * (dark ? .16 * smooth(-.1, .7, d) : .22); col = mix(col.map(k => k * lit), [255, 236, 214], rim);
    const o = (j * n + i) * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255 * Math.min(1, (1 - Math.sqrt(r2)) * n / 2);
  }
  g.putImageData(im, 0, 0); return artCache[id] = c;
}
function orbitArt(cv, w, h, o, dark, world) {
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const { x, y, R } = o; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const glow = g.createRadialGradient(x, y, R * .8, x, y, R * 3.2); glow.addColorStop(0, dark ? 'rgba(190,84,96,.26)' : 'rgba(255,196,160,.55)'); glow.addColorStop(1, 'rgba(120,60,110,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 1500; i++) { g.globalAlpha = r() * (dark ? .8 : .5); g.fillStyle = dark ? '#fff' : '#b9a2d8'; g.beginPath(); g.arc(r() * w, r() * h, .4 + r() * .9, 0, 7); g.fill(); } g.globalAlpha = 1;
  const ring = front => { for (let k = 0; k < 46; k++) { const t = k / 45, a = (.12 + .6 * Noise(t * 9, 2, 2, 3)) * (t > .52 && t < .6 ? .12 : 1) * Math.sin(Math.PI * Math.min(1, t * 1.15 + .06)); g.strokeStyle = dark ? `rgba(244,190,160,${a})` : `rgba(196,132,140,${a * .75})`; g.lineWidth = R * .0165; g.beginPath(); g.ellipse(x, y, R * (1.34 + .72 * t), R * (1.34 + .72 * t) * .2, -.3, front ? 0 : Math.PI, front ? Math.PI : 2 * Math.PI); g.stroke(); } };
  if (world) { const [id, p] = world.split(':'), P = PL[id], big = R > 45, c = Worlds.get(id, +p, big), z = R * .94 / P.r; if (c) return g.drawImage(c, x - P.x * z, y - P.y * z + R * .06, z, z); Worlds.need(id, +p, big).then(() => { if (cv.isConnected) orbitArt(cv, w, h, o, dark, world); }, () => {}); return; }
  ring(false); g.drawImage(planet(R, dark, dpr), x - R, y - R, R * 2, R * 2);
  g.save(); g.beginPath(); g.arc(x, y, R - .5, 0, 7); g.clip(); g.strokeStyle = dark ? 'rgba(20,4,20,.34)' : 'rgba(150,90,110,.16)'; g.lineWidth = R * .13; g.beginPath(); g.ellipse(x + R * .02, y + R * .13, R * 1.6, R * .34, -.3, 0, Math.PI); g.stroke(); g.restore();
  ring(true);
  if (o.moon) { const [mx, my, mr] = o.moon, m = g.createRadialGradient(mx - mr * .4, my - mr * .4, mr * .1, mx, my, mr); m.addColorStop(0, dark ? '#f4dcc8' : '#fff'); m.addColorStop(1, dark ? '#5b3a48' : '#dcc7dd'); g.fillStyle = m; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); }
}
function pulseArt(cv, w, h, o, color) {
  const dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const G = (x, y, cx, cy, a, b, k, r) => { const c = Math.cos(r), s = Math.sin(r), u = (x - cx) * c + (y - cy) * s, v = -(x - cx) * s + (y - cy) * c; return k * Math.exp(-((u / a) ** 2) - ((v / b) ** 2)); };
  const Z = (x, y) => G(x, y, 0, 0, .3, .2, 1, .5) + G(x, y, -.46, .42, .38, .15, .62, -.3) + G(x, y, .36, .5, .24, .24, .6, 0) + G(x, y, -.7, -.05, .3, .12, .34, .2) + G(x, y, -.3, -.34, .22, .12, .2, .4) + G(x, y, -1.3, .2, .3, .2, .5, .3) + .03 * Math.sin(9 * x + 4 * y) + .02 * Math.sin(17 * y - 6 * x) + .16 * (y + .4);
  const st = 5, nx = Math.ceil(w / st), ny = Math.ceil(h / st), v = []; for (let j = 0; j <= ny; j++) { v.push([]); for (let i = 0; i <= nx; i++) v[j].push(Z((i * st - o.x) / o.s, (j * st - o.y) / o.s)); }
  g.strokeStyle = color; g.lineCap = 'round';
  for (let l = 0; l < 28; l++) {
    const q = -.02 + l * .039; g.globalAlpha = .1 + .9 * (l / 27) ** 1.6; g.lineWidth = l > 21 ? 1.5 : 1; g.beginPath();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = [v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]], c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], p = [];
      for (let e = 0; e < 4; e++) { const m = a[e], n = a[(e + 1) % 4]; if ((m < q) !== (n < q)) { const t = (q - m) / (n - m), A = c[e], B = c[(e + 1) % 4]; p.push([(A[0] + (B[0] - A[0]) * t) * st, (A[1] + (B[1] - A[1]) * t) * st]); } }
      for (let e = 0; e + 1 < p.length; e += 2) { g.moveTo(...p[e]); g.lineTo(...p[e + 1]); }
    } g.stroke();
  }
}
// Painted backgrounds for Nightfall and Bloom. at = where the lighthouse or balloon sits in the picture.
const PHOTO = { 'nightfall-dark': [.745, .46], 'nightfall-light': [.825, .425], 'bloom-dark': [.79, .41], 'bloom-light': [.79, .41] };
function photoArt(el, w, h, v, name) {
  const [fx, fy] = PHOTO[name], [zoom, X, Y] = { hero: [1.12, w - 88, h * .56], banner: [1, w - 98, 104], focus: [1.04, w * .73, h * .4], thumb: [1.3, w * .62, h * .58] }[v];
  const W = Math.max(w, h / 1.5) * zoom, H = W * 1.5, x = Math.min(0, Math.max(w - W, X - fx * W)), y = Math.min(0, Math.max(h - H, Y - fy * H));
  el.innerHTML = `<div class="photo" style="width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)"><img src="img/${name}.jpg" alt="" decoding="async">${name.endsWith('dark') ? `<i class="glow" style="left:${fx * 100}%;top:${(name[0] === 'n' ? .425 : .42) * 100}%"></i>` : ''}</div>`;
}
// Draw the planets for the other tabs while nothing else is happening, so opening them never stutters.
function warmArt() {
  if (withWorlds()) { const w = worlds(), l = window.requestIdleCallback || (f => setTimeout(f, 250)); Worlds.need(w.active.id, w.p(w.active.id), true).then(() => l(() => Worlds.get(w.active.id, w.p(w.active.id), true)), () => {}); }
  if (S().style !== 'orbit' || S().plain || withWorlds()) return; const dark = document.documentElement.dataset.mode === 'dark', dpr = Math.min(2, devicePixelRatio || 1), later = window.requestIdleCallback || (f => setTimeout(f, 250));
  const sizes = [62, Math.min(104, document.getElementById('app').clientWidth * .27)], one = () => { const R = sizes.shift(); if (R) { planet(R, dark, dpr); later(one); } }; later(one);
}
// Fills every <div data-art="hero|focus|banner|thumb" data-style data-dark>
function paintArt(root) {
  for (const el of root.querySelectorAll('[data-art]')) {
    const w = el.clientWidth, h = el.clientHeight, v = el.dataset.art, st = el.dataset.style, dark = el.dataset.dark === '1'; if (!w || !h) continue;
    if (st === 'nightfall' || st === 'bloom') { photoArt(el, w, h, v, st + (dark ? '-dark' : '-light')); continue; }
    const cv = document.createElement('canvas');
    if (st === 'orbit') { const o = { hero: { x: w - 98, y: h * .5, R: 72 }, focus: { x: w * .72, y: h * .42, R: Math.min(104, w * .27), moon: [w * .14, h * .52, 9] }, banner: { x: w > 700 ? w - 250 : w - 96, y: 96, R: 62 }, thumb: { x: w * .6, y: h * .5, R: h * .33, moon: [w * .13, h * .78, 4] } }[v]; orbitArt(cv, w, h, o, dark, v === 'thumb' ? '' : el.dataset.w); }
    else { const o = { hero: { x: w - 90, y: h * .5, s: 340 }, focus: { x: w * .74, y: h * .44, s: 400 }, banner: { x: w > 700 ? w - 250 : w - 96, y: 92, s: 360 }, thumb: { x: w * .72, y: h * .5, s: 210 } }[v]; pulseArt(cv, w, h, o, dark ? '#2EF2A0' : '#0a8a5a'); }
    el.replaceChildren(cv);
  }
}

// Progress rings: each style has its own drawing. p is 0 to 1.
function dial(style, z, p) {
  p = Math.max(0, Math.min(1, p)); const c = z / 2, big = z > 150, at = (r, a) => [(c + r * Math.cos(a)).toFixed(2), (c + r * Math.sin(a)).toFixed(2)], A = -Math.PI / 2 + p * 2 * Math.PI; let b = '';
  const arc = (r, w) => { const L = 2 * Math.PI * r; return p > 0 ? `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--accent)" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(L * p).toFixed(2)} ${L}" transform="rotate(-90 ${c} ${c})"/>` : ''; };
  if (style === 'orbit') { const r = c - 9, [x, y] = at(r, A); b = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="1.5"/>` + (big ? `<g class="spin" style="transform-origin:${c}px ${c}px"><circle cx="${c}" cy="${c}" r="${r - 20}" fill="none" stroke="var(--line)" stroke-opacity=".7"/><circle cx="${c - (r - 20) * .86}" cy="${c + (r - 20) * .51}" r="4" fill="var(--s3)"/></g>` : '') + arc(r, 4) + `<circle cx="${x}" cy="${y}" r="${big ? 10 : z > 80 ? 7 : 5}" fill="var(--accent)" fill-opacity=".28"/><circle cx="${x}" cy="${y}" r="${big ? 6 : z > 80 ? 4.5 : 3.2}" fill="var(--text)"/>`; }
  else if (style === 'pulse') { const n = big ? 72 : z > 80 ? 36 : 24, L = big ? 18 : z > 80 ? 10 : 7; let on = '', off = ''; for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + k / n * 2 * Math.PI, s = `M${at(c - 2, a).join(' ')}L${at(c - 2 - L, a).join(' ')}`; k / n < p ? on += s : off += s; } b = `<path d="${off}" stroke="var(--card2)" stroke-width="${big ? 4 : 3}"/><path d="${on}" stroke="var(--accent)" stroke-width="${big ? 5 : 3.2}"/>`; }
  else if (style === 'nightfall') { const w = big ? 16 : z > 80 ? 11 : 8, r = c - w / 2 - 1; b = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--card2)" stroke-width="${w}"/>` + arc(r, w); }
  else { const n = big ? 28 : z > 80 ? 16 : 12, h = big ? 28 : z > 80 ? 17 : 11, w = big ? 13 : z > 80 ? 9 : 6; for (let k = 0; k < n; k++) b += `<ellipse cx="${c}" cy="${h / 2 + 1}" rx="${w / 2}" ry="${h / 2}" transform="rotate(${k / n * 360} ${c} ${c})" fill="var(--${k / n < p ? 'accent' : 'card2'})"/>`; }
  return `<svg class="dial" viewBox="0 0 ${z} ${z}" width="${z}" height="${z}" aria-hidden="true">${b}</svg>`;
}
// The octopus: one arm per subject, filled towards its target.
function arms(items) {
  const c = 74, n = Math.max(1, items.length), w = n > 6 ? 10 : 13; let b = '';
  items.forEach((it, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, bend = Math.min(.42, 2 / n), P = (r, d) => [c + r * Math.cos(a + d), c + r * Math.sin(a + d)], A = P(14, 0), Q = P(42, -bend * .3), E = P(65, bend), l = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t], s = x => x[0].toFixed(1) + ' ' + x[1].toFixed(1), t = Math.max(.04, Math.min(1, it.p)), q1 = l(A, Q, t), m = l(q1, l(Q, E, t), t);
    b += `<path d="M${s(A)}Q${s(Q)} ${s(E)}" stroke="var(--card2)" stroke-width="${w}"/>` + (it.p > 0 ? `<path class="arm" pathLength="1" d="M${s(A)}Q${s(q1)} ${s(m)}" stroke="var(--s${it.c})" stroke-width="${w}"/>` : ''); });
  return `<svg class="arms" viewBox="0 0 148 148" fill="none" stroke-linecap="round" aria-hidden="true">${b}<circle cx="${c}" cy="${c}" r="17" fill="var(--text)"/><circle cx="${c - 5.500}" cy="${c - 1}" r="2.500" fill="var(--card)"/><circle cx="${c + 5.500}" cy="${c - 1}" r="2.500" fill="var(--card)"/></svg>`;
}

// The picture on the update card: a ringed planet with a rocket leaving on a trail of fire.
const updateArt = () => `<svg class="upart" viewBox="0 0 320 172" aria-hidden="true" fill="none"><defs>
<radialGradient id="uaP" cx=".34" cy=".26" r=".85"><stop stop-color="#B79BFF"/><stop offset=".38" stop-color="#7C4DFF"/><stop offset=".78" stop-color="#4420B4"/><stop offset="1" stop-color="#2A0F7A"/></radialGradient>
<linearGradient id="uaR" x1="0" x2="1"><stop stop-color="#FFD9A8"/><stop offset=".45" stop-color="#FF9A62"/><stop offset="1" stop-color="#B45CFF" stop-opacity=".25"/></linearGradient>
<linearGradient id="uaT" x1="60" y1="160" x2="226" y2="66" gradientUnits="userSpaceOnUse"><stop stop-color="#C74BFF" stop-opacity="0"/><stop offset=".45" stop-color="#FF7A45"/><stop offset=".85" stop-color="#FFC46B"/><stop offset="1" stop-color="#FFF3CF"/></linearGradient>
<linearGradient id="uaB" x1="0" x2="1"><stop stop-color="#CFC4F4"/><stop offset=".4" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B8A9EA"/></linearGradient>
<linearGradient id="uaF" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#A879FF"/><stop offset="1" stop-color="#5B28D9"/></linearGradient>
<radialGradient id="uaG"><stop stop-color="#8A5BFF" stop-opacity=".55"/><stop offset="1" stop-color="#8A5BFF" stop-opacity="0"/></radialGradient><clipPath id="uaC"><circle cx="140" cy="88" r="50"/></clipPath><filter id="uaS" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter></defs>
<circle cx="146" cy="88" r="96" fill="url(#uaG)"/>
<g transform="rotate(16 140 88)"><path d="M58 88a82 19 0 0 1 164 0" stroke="url(#uaR)" stroke-width="7" opacity=".55"/></g>
<circle cx="140" cy="88" r="50" fill="url(#uaP)"/><g clip-path="url(#uaC)"><path d="M84 66c20-9 34 7 56 0s34-13 58-4" stroke="#C9B3FF" stroke-opacity=".5" stroke-width="7"/><path d="M82 90c24-8 36 8 60 1s34-11 56-3" stroke="#A888FF" stroke-opacity=".45" stroke-width="9"/><path d="M90 116c18-6 30 6 50 1s30-8 50-2" stroke="#2A0F7A" stroke-opacity=".45" stroke-width="8"/><ellipse cx="122" cy="58" rx="20" ry="10" fill="#fff" opacity=".2" transform="rotate(-24 122 58)"/></g>
<g transform="rotate(16 140 88)"><path d="M58 88a82 19 0 0 0 164 0" stroke="url(#uaR)" stroke-width="7" stroke-linecap="round"/></g>
<g class="uafly"><path d="M66 160c62 4 118-26 160-92l14 9C196 146 128 172 66 160Z" fill="#FF7A45" opacity=".55" filter="url(#uaS)"/><path d="M66 160c62 0 118-28 163-91l9 7C194 142 128 167 66 160Z" fill="url(#uaT)"/>
<g transform="translate(232 70) rotate(38)"><path d="M-9-10C-24-6-28 8-25 20c6-6 12-8 17-8M9-10C24-6 28 8 25 20c-6-6-12-8-17-8" fill="url(#uaF)"/><path d="M-9 12h18l-3 9H-6Z" fill="#4A1FB8"/><path d="M0-62c15 13 20 31 17 50-1 10-4 18-7 25h-20c-3-7-6-15-7-25-3-19 2-37 17-50Z" fill="url(#uaB)"/><path d="M0-62c8 7 13 15 15.500 24.500h-31C-13-47-8-55 0-62Z" fill="url(#uaF)"/><circle cy="-20" r="9.500" fill="#7C4DFF"/><circle cy="-20" r="6" fill="#1B1040"/><path d="M-3.500-22.500a5 5 0 0 1 4-2.500" stroke="#CFC4F4" stroke-width="1.800" stroke-linecap="round"/><path d="M-2.600 2h5.200v17q-2.600 5-5.200 0Z" fill="url(#uaF)"/></g></g>
${[[66, 34, 7, '#FFE1B0'], [30, 116, 6, '#E3C6FF'], [286, 122, 7, '#FFD59A'], [196, 14, 4.5, '#E3C6FF'], [104, 12, 3.5, '#fff']].map(([x, y, r, c], i) => `<path class="uastar" style="animation-delay:${i * .37}s" d="M${x} ${y - r}q${r * .12} ${r * .88} ${r} ${r}q${-r * .88} ${r * .12} ${-r} ${r}q${-r * .12} ${-r * .88} ${-r} ${-r}q${r * .88} ${-r * .12} ${r} ${-r}Z" fill="${c}"/>`).join('')}</svg>`;
