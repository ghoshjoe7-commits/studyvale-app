// The moving pictures: the planet behind the timer, ships in a shared session, and the solar system.
// One canvas, moved into <div id="scene" data-kind="..."> on whichever page has one. It stops when no page does.
const sceneId = () => { if (!withWorlds() || S().plain) return ''; const v = S().scene || (S().style === 'orbit' ? 'auto' : 'classic'), w = worlds(); return v === 'classic' ? '' : PL[v] && PL[v].n < w.at ? v : w.active.id; };
// The focus page takes on the planet's colours, whatever style the rest of the app uses.
const SCENE_VARS = p => ({ '--bg': p.top, '--card': `color-mix(in srgb,${p.top} 72%,transparent)`, '--card2': 'rgba(255,255,255,.13)', '--line': 'rgba(255,255,255,.2)', '--text': '#FFFFFF', '--text2': '#D3CDE4', '--accent': p.accent, '--on': '#130C1C', '--soft': `color-mix(in srgb,${p.accent} 26%,${p.top})`, '--s1': '#FFB26B', '--s2': '#F08BC0', '--s3': '#9C8CFF', '--s4': '#6FD3E8', '--s5': '#F7E08A', '--s6': '#8FD694', '--s7': '#F2A0A0', '--s8': '#D8C6A4', '--streak': '#FF8A3D' });
function sceneColours(p) { const r = document.documentElement, all = Object.keys(SCENE_VARS(PLANETS[0])); if (p) { const v = SCENE_VARS(p); for (const k of all) r.style.setProperty(k, v[k], 'important'); r.style.setProperty('color-scheme', 'dark'); } else { for (const k of all) r.style.removeProperty(k); r.style.removeProperty('color-scheme'); } r.toggleAttribute('data-scene', !!p); }

const TAU = Math.PI * 2, rnd = seed => { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const Scene = {
  cv: null, g: null, w: 0, h: 0, kind: '', bits: [], ships: {}, shot: null, nextShot: 4, still: 0,
  mount() {
    const box = document.getElementById('scene'); if (!box) { this.kind = ''; return; }
    if (!this.cv) { this.cv = document.createElement('canvas'); this.cv.setAttribute('aria-hidden', 'true'); this.g = this.cv.getContext('2d'); Uni.listen(this.cv); }
    if (this.cv.parentNode !== box) box.prepend(this.cv); const k = [box.dataset.kind, box.dataset.id || ''].join(); if (k !== this.kind) { this.kind = k; this.bits = []; this.ships = {}; if (box.dataset.kind === 'uni') Uni.reset(); this.fresh = 1; }
    this.size(); if (this.fresh && this.w) { this.fresh = 0; this.draw(performance.now() / 1000, 0); } if (!this.on) { this.on = true; this.was = 0; this.gaps.length = 0; this.since = performance.now(); this.last = NaN; this.touched = performance.now(); requestAnimationFrame(t => this.loop(t)); }
  },
  size() { const b = this.cv.parentNode; if (!b) return; const w = b.clientWidth, h_ = b.clientHeight, d = Math.min((this.kind[0] === 'u' ? [2.4, 1.75, 1.25, 1] : [1.9, 1.4, 1, 1])[this.step], devicePixelRatio || 1); if (w === this.w && h_ === this.h && d === this.d) return; this.w = w; this.h = h_; this.cv.width = w * d; this.cv.height = h_ * d; this.d = d; this.sky = null; },
  // Runs at the speed of the screen. Only a phone that stays slow for more than a second gets a lighter picture, and it goes back up when there is room again.
  // One hiccup, such as a page opening, never counts: it looks at the middle value of a whole second or more.
  step: 0, gaps: [], since: 0, ups: 0, calmFor: 0, touched: 0,
  pace(t) {
    const gap = t - this.last; this.last = t; if (!(gap > 0)) return; if (this.away || gap > 1500) { this.away = 0; this.gaps.length = 0; this.since = t; return; }
    this.gaps.push(gap); if (t - this.since < 1300 || this.gaps.length < 5) return; const mid = this.gaps.sort((a, b) => a - b)[this.gaps.length >> 1]; this.gaps.length = 0; this.since = t;
    if (mid > 150) this.slow(3); else if (mid > 36 && this.step < 3) this.slow(this.step + 1); else if (mid < 20 && this.step && ++this.calmFor > 2 && this.ups < 3) { this.ups++; this.slow(this.step - 1); } else if (mid >= 20) this.calmFor = 0;
  },
  slow(n) { this.step = n; this.calmFor = 0; try { localStorage.svpace = n > 2 ? 3 : 0; } catch (e) {} },
  // Milliseconds between pictures. 0 means every time the screen refreshes.
  gap(t) {
    if (calm()) return 700; if (ui.locked) return 250; const k = this.kind[0], idle = t - this.touched; if (this.step > 2) return k === 'u' ? (Uni.moving() ? 60 : 400) : k === 'f' && !T().room ? 4000 : 600;
    if (k === 'u') return Uni.moving() ? 0 : this.step ? 30 : idle > 30000 ? 30 : 0; return this.step ? 40 : idle > 20000 ? 30 : 14;
  },
  loop(t) {
    if (!this.cv.isConnected || !document.getElementById('scene')) { this.on = false; return; }
    if (document.hidden) { this.away = 1; this.last = NaN; } else { this.pace(t); if (t - this.was >= this.gap(t) - 2) { const dt = Math.min(.12, (t - (this.was || t)) / 1000); this.was = t; this.size(); this.draw(t / 1000, calm() ? 0 : dt); } }
    requestAnimationFrame(x => this.loop(x));
  },
  draw(t, dt) { const g = this.g; if (!this.w) return; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.globalAlpha = 1; const [k, id] = this.kind.split(','); k === 'uni' ? Uni.draw(g, this.w, this.h, t, dt, id) : this.focus(g, this.w, this.h, t, dt, k, id); },
  // stars never move, so they are drawn once
  stars(top, low, w, h_, seed = 5) { const c = document.createElement('canvas'); c.width = w * this.d; c.height = h_ * this.d; const g = c.getContext('2d'); g.scale(this.d, this.d); const f = g.createLinearGradient(0, 0, 0, h_); f.addColorStop(0, top); f.addColorStop(1, low); g.fillStyle = f; g.fillRect(0, 0, w, h_); const r = rnd(seed); g.fillStyle = '#fff'; for (let i = 0; i < w * h_ / 1700; i++) { g.globalAlpha = .12 + r() * .6; g.beginPath(); g.arc(r() * w, r() * h_, .4 + r() * r() * 1.3, 0, 7); g.fill(); } return c; },
  // Glows and names are drawn once and reused, so each picture is only a handful of quick copies.
  art: {}, sprite(k, z, f) { if (this.art[k]) return this.art[k]; const c = document.createElement('canvas'); c.width = c.height = z; f(c.getContext('2d'), z); return this.art[k] = c; },
  glow(g, x, y, r, c, a) { g.drawImage(this.sprite(c + a, 160, (q, z) => { const f = q.createRadialGradient(z / 2, z / 2, 0, z / 2, z / 2, z / 2); f.addColorStop(0, c + a); f.addColorStop(1, c + '00'); q.fillStyle = f; q.fillRect(0, 0, z, z); }), x - r, y - r, r * 2, r * 2); },
  words: {}, label(g, text, x, y, c) {
    const d = Math.max(2, this.d), k = [text, c, d, document.documentElement.dataset.style].join('|'); let w = this.words[k];
    if (!w) { if (Object.keys(this.words).length > 90) this.words = {}; const e = document.createElement('canvas'), q = e.getContext('2d'), f = '700 11px ' + getComputedStyle(document.body).fontFamily; q.font = f; const n = Math.ceil(q.measureText(text).width) + 14; e.width = n * d; e.height = 24 * d; q.scale(d, d); q.font = f; q.textAlign = 'center'; q.textBaseline = 'middle'; q.shadowColor = '#000'; q.shadowBlur = 5 * d; q.fillStyle = c; q.fillText(text, n / 2, 12); q.fillText(text, n / 2, 12); w = this.words[k] = { e, n }; if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { this.words = {}; }); }
    g.drawImage(w.e, x - w.n / 2, y - 12, w.n, 24);
  },
  shoot(g, w, h_, t, dt, every) {
    if (!this.shot && t > this.nextShot) { this.shot = { x: Math.random() * w * .7, y: Math.random() * h_ * .3, a: .5 + Math.random() * .3, l: 0 }; this.nextShot = t + every * (.6 + Math.random()); }
    const s = this.shot; if (!s) return; s.l += dt * 1.5; if (s.l > 1) { this.shot = null; return; } const d = s.l * 260, x = s.x + Math.cos(s.a) * d, y = s.y + Math.sin(s.a) * d, k = 70 * Math.sin(s.l * Math.PI), f = g.createLinearGradient(x, y, x - Math.cos(s.a) * k, y - Math.sin(s.a) * k); f.addColorStop(0, '#fff'); f.addColorStop(1, '#ffffff00'); g.strokeStyle = f; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(s.a) * k, y - Math.sin(s.a) * k); g.stroke();
  },
  planet(g, id, p, x, y, R, big, turn = 0, ghost) {
    const c = Worlds.get(id, p, big), P = PL[id]; if (!c) { Worlds.need(id, p, big).then(() => { this.was = 0; }).catch(() => {}); if (big) return this.planet(g, id, p, x, y, R, false, turn, ghost); return; } const z = R / P.r;
    g.save(); g.translate(x, y); if (turn) g.rotate(turn); if (ghost) { g.globalAlpha *= ghost; g.drawImage(this.shade(id), -P.x * z, -P.y * z, z, z); } else g.drawImage(c, -P.x * z, -P.y * z, z, z); g.restore();
  },
  shades: {}, shade(id) { if (this.shades[id]) return this.shades[id]; const p = Worlds.get(id, 1); if (!p) return document.createElement('canvas'); const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); g.drawImage(p, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4B3F78'; g.fillRect(0, 0, 200, 200); return this.shades[id] = c; },

  // ---- behind the timer, and in a shared session ----
  focus(g, w, h_, t, dt, kind, id) {
    const P = PL[id] || worlds().active, crew = kind === 'crew' || T().room ? Rooms.crew() : [];
    let x = w / 2, y, R; if (kind === 'crew') { R = Math.min(w * .19, h_ * .25, 92); y = h_ * .53; } else { const s = document.querySelector('.fx .space'), b = s && s.getBoundingClientRect(), me = this.cv.getBoundingClientRect(); R = Math.min(w * .4, 172, h_ * .24); if (crew.length) R *= .72; x = b ? b.left + b.width / 2 - me.left : x; y = b ? Math.max(b.top - me.top + R * (crew.length ? 1.3 : 1.12), b.bottom - me.top + R * (crew.length ? -.1 : .1)) : h_ * .64; }
    const skyKey = [P.id, kind, x, y, R].map(v => +v ? Math.round(v) : v).join(); if (!this.sky || this.skyKey !== skyKey) { this.skyKey = skyKey; this.sky = this.stars(P.top, P.low, w, h_, P.n + 3); const k = this.sky.getContext('2d'); k.globalAlpha = 1; this.glow(k, x, y, R * 2.6, P.accent, '38'); } g.drawImage(this.sky, 0, 0, w, h_);
    const own = worlds().active.id === P.id || kind !== 'crew' ? worlds().p(P.id) : 1, p = kind === 'crew' || crew.length ? Math.max(own, 1) : own, run = kind === 'crew' || T().run;
    if (P.fx === 'aurora') this.aurora(g, w, h_, t); this.shoot(g, w, h_, t, dt, 9);
    this.orbiters(g, x, y, R, t, dt, crew, false); this.planet(g, P.id, p, x, y + (calm() ? 0 : Math.sin(t * .7) * 4), R, true, calm() ? 0 : Math.sin(t * .23) * .02); this.orbiters(g, x, y, R, t, dt, crew, true);
    this.fx(g, w, h_, t, dt * (run ? 1 : .35), P, x, y, R);
  },
  aurora(g, w, h_, t) { g.save(); g.globalCompositeOperation = 'lighter'; ['#3CF0A0', '#5B8CFF', '#B45CFF'].forEach((c, i) => { g.fillStyle = c; for (let x = -10; x < w; x += 9) { const y = h_ * (.16 + i * .05) + Math.sin(x * .012 + t * .25 + i * 2) * h_ * .05, l = h_ * (.14 + .06 * Math.sin(x * .021 - t * .3 + i)), a = .05 + .045 * Math.sin(x * .05 + t * .8 + i * 3); const f = g.createLinearGradient(0, y - l, 0, y + l * .3); f.addColorStop(0, c + '00'); f.addColorStop(.75, c); f.addColorStop(1, c + '00'); g.fillStyle = f; g.globalAlpha = Math.max(0, a) * 1.7; g.fillRect(x, y - l, 9, l * 1.3); } }); g.restore(); },
  fx(g, w, h_, t, dt, P, cx, cy, R) {
    const k = P.fx, n = { leaves: 14, stars: 26, embers: 34, dust: 30, bubbles: 22, snow: 46, petals: 22, aurora: 16, glints: 20, spiral: 70 }[k]; if (!this.bits.length) { const r = rnd(P.n * 7 + 3); for (let i = 0; i < n; i++) this.bits.push({ x: r(), y: r(), s: .4 + r() * .6, v: .5 + r() * .5, q: r() * TAU, c: r() }); }
    g.save(); for (const b of this.bits) {
      b.q += dt * b.v; const down = k === 'leaves' || k === 'snow' || k === 'petals', up = k === 'embers' || k === 'bubbles'; if (down || up) { b.y += (down ? 1 : -1) * dt * b.v * (k === 'snow' ? .06 : up ? .075 : .045); b.x += Math.sin(b.q) * dt * .02 + (down ? dt * .012 : 0); if (b.y > 1.05) b.y = -.05; if (b.y < -.05) b.y = 1.05; if (b.x > 1.05) b.x = -.05; if (b.x < -.05) b.x = 1.05; }
      let x = b.x * w, y = b.y * h_; const tw = .5 + .5 * Math.sin(b.q * 1.7);
      if (k === 'leaves' || k === 'petals') { g.globalAlpha = .75 * b.s; g.fillStyle = k === 'petals' ? (b.c > .5 ? '#FFC6DC' : '#FF9CC4') : b.c > .5 ? '#9BE38A' : '#5FBF6B'; g.save(); g.translate(x, y); g.rotate(b.q); g.beginPath(); g.ellipse(0, 0, 5 * b.s, 2.6 * b.s * (.4 + .6 * Math.abs(Math.cos(b.q * 1.3))), 0, 0, 7); g.fill(); g.restore(); }
      else if (k === 'snow') { g.globalAlpha = .35 + .5 * b.s; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 2.4 * b.s, 0, 7); g.fill(); }
      else if (k === 'embers') { g.globalAlpha = (.3 + .7 * tw) * Math.min(1, b.y * 2); g.fillStyle = b.c > .6 ? '#FFE08A' : P.accent; g.beginPath(); g.arc(x, y, 2.3 * b.s, 0, 7); g.fill(); g.globalAlpha *= .25; g.beginPath(); g.arc(x, y, 6 * b.s, 0, 7); g.fill(); }
      else if (k === 'bubbles') { g.globalAlpha = .5 * b.s; g.strokeStyle = '#BFF6FF'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 6 * b.s, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 2 * b.s, y - 2 * b.s, 1.1 * b.s, 0, 7); g.fill(); }
      else if (k === 'spiral') { const a = b.q * .35 + b.c * TAU, r = R * (1.5 + b.x * 2.2), px = Math.cos(a) * r, py = Math.sin(a) * r * .42, u = -.36; x = cx + px * Math.cos(u) - py * Math.sin(u); y = cy + px * Math.sin(u) + py * Math.cos(u); g.globalAlpha = .25 + .55 * tw * b.s; g.fillStyle = b.c > .6 ? '#FFB384' : b.c > .3 ? '#B07CFF' : '#7FA6FF'; g.beginPath(); g.arc(x, y, 1.7 * b.s, 0, 7); g.fill(); }
      else { const z = (k === 'glints' ? 9 : 5.5) * b.s * tw; g.globalAlpha = .9 * tw; g.fillStyle = k === 'stars' ? '#FFF6D8' : k === 'aurora' ? '#D8FFF0' : b.c > .5 ? '#FFF1C9' : P.accent; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? z * .22 : z; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    } g.restore();
  },

  // Ships circle the planet while their owners study. A finished ship peels off and flies home.
  pics: {}, ship(id, c) { const k = id + c; if (!this.pics[k]) { const i = new Image(); i.onload = () => { i.ok = 1; }; i.src = 'data:image/svg+xml,' + encodeURIComponent(shipSvg(id, c, 128)); this.pics[k] = i; } return this.pics[k]; },
  orbiters(g, x, y, R, t, dt, crew, front) {
    const n = Math.max(1, crew.length), cs = getComputedStyle(document.documentElement);
    crew.forEach((m, i) => {
      const o = this.ships[m.id] || (this.ships[m.id] = { a: i / n * TAU, out: m.state === 'home' ? 1 : 0, dim: m.state === 'paused' ? 1 : 0, tail: [] });
      if (!front) { o.a += dt * (m.state === 'paused' ? .06 : .42); o.out = m.state === 'home' ? Math.min(1, o.out + dt / 3.4) : Math.max(0, o.out - dt); o.dim += ((m.state === 'paused' ? 1 : 0) - o.dim) * Math.min(1, dt * 4); }
      if (o.out >= 1) return; const e = o.out * o.out * (3 - 2 * o.out), back = Math.sin(o.a) < 0 && e < .15; if (back === front) return;
      const rx = R * (1.62 + i % 2 * .16), ry = rx * .36, ox = x + Math.cos(o.a) * rx, oy = y + Math.sin(o.a) * ry, hx = this.w + 60, hy = -40, px = ox + (hx - ox) * e, py = oy + (hy - oy) * e - Math.sin(e * Math.PI) * 30, dx = e > .02 ? hx - ox : -Math.sin(o.a) * rx, dy = e > .02 ? hy - oy : Math.cos(o.a) * ry, depth = .82 + .24 * Math.sin(o.a), z = Math.min(54, R * .62) * depth * (1 + e * .3), col = cs.getPropertyValue('--s' + (i % 8 + 1)).trim() || '#FFB26B';
      const tr = TRAIL[m.trail] || TRAIL.spark; o.tail.push([px, py]); if (o.tail.length > 26) o.tail.shift(); g.save(); g.lineCap = 'round'; o.tail.forEach((q, j) => { if (!j || m.state === 'paused') return; g.globalAlpha = j / o.tail.length * .75 * depth; g.strokeStyle = tr[Math.floor(j / o.tail.length * tr.length * .999)]; g.lineWidth = z * .16 * j / o.tail.length; g.beginPath(); g.moveTo(...o.tail[j - 1]); g.lineTo(...q); g.stroke(); });
      g.globalAlpha = (1 - o.dim * .5) * (e > .8 ? (1 - e) * 5 : 1); const pic = this.ship(SHIPS.some(s => s[0] === m.ship) ? m.ship : 'scout', col); g.translate(px, py); const left = dx < 0; g.scale(left ? -1 : 1, 1); g.rotate(Math.max(-.5, Math.min(.5, Math.atan2(dy, Math.abs(dx)) * .6))); if (pic.ok) g.drawImage(pic, -z / 2, -z / 2, z, z); g.restore();
      g.save(); g.globalAlpha = (1 - e) * (front ? .95 : .5); g.font = '700 11px ' + cs.getPropertyValue('--body'); g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 4; g.fillText(m.me ? 'You' : m.name.slice(0, 12), px, py + z * .62 + 6); g.restore();
    });
  },
};

// ---- the solar system: drag to turn and tilt, pinch or use the buttons to zoom, tap a planet ----
try { Scene.step = +localStorage.svpace > 2 ? 2 : 0; } catch (e) {}
addEventListener('pointerdown', () => { Scene.touched = performance.now(); }, { passive: true, capture: true });

const Uni = {
  rot: 0, tilt: .55, zoom: 1, to: 1, spin: 0, lean: 0, hits: [], ptr: new Map(), other: null, down: '', grow: {}, out: '', memo: null,
  reset() { this.rot = 0; this.tilt = .55; this.zoom = this.to = 1; this.spin = this.lean = 0; this.out = ''; this.grow = {}; this.memo = null; this.enter = 0; },
  moving() { return this.ptr.size || Math.abs(this.spin) > .01 || Math.abs(this.lean) > .01 || Math.abs(this.to - this.zoom) > .002 || this.enter < 1; },
  // What to draw: your own universe, or a friend's. Worked out again twice a second at most.
  data(id) {
    const now = performance.now(); if (this.memo && this.memo.id === id && now - this.memo.at < 500) return this.memo.d; const d = this.look(id); this.memo = { id, at: now, d }; return d;
  },
  look(id) {
    if (id) { const f = this.other && this.other.id === id && this.other.uni; if (!f) return null; const lv = Math.max(1, Math.min(12, +f.lv | 0)); return { open: PLANETS.slice(0, lv).map(p => ({ p, g: Math.max(0, Math.min(1, +(f.g || {})[p.id] || 0)), name: String((f.n || {})[p.id] || p.name).slice(0, 20) })), next: null, active: PL[f.a] && PL[f.a].n < lv ? f.a : 'terra', sky: SKY[f.sky] ? f.sky : 'deep', moons: +f.m | 0, sats: +f.t | 0, stars: +f.s | 0, ship: f.ship, trail: f.trail }; }
    const w = worlds(), c = collected(); return { open: w.open.map(p => ({ p, g: w.p(p.id), name: planetName(p) })), next: w.next, active: w.active.id, sky: mySky(), moons: c.moons, sats: c.sats, stars: c.stars, ship: myShip(), trail: myTrail() };
  },
  // Momentum after a flick, a soft stop at the top and bottom of the tilt, and a zoom that eases to where it is going.
  step(dt) {
    if (!this.ptr.size) { this.rot += this.spin * dt; this.spin *= Math.exp(-2.1 * dt); if (Math.abs(this.spin) < .008) this.spin = 0; this.tilt += this.lean * dt; this.lean *= Math.exp(-5 * dt); if (Math.abs(this.lean) < .008) this.lean = 0; const edge = this.tilt < 0 ? 0 : this.tilt > 1 ? 1 : null; if (edge != null) { this.tilt += (edge - this.tilt) * (1 - Math.exp(-14 * dt)); this.lean *= Math.exp(-20 * dt); if (Math.abs(edge - this.tilt) < .002) this.tilt = edge; } }
    this.zoom += (this.to - this.zoom) * (1 - Math.exp(-13 * dt)); this.enter = Math.min(1, (this.enter || 0) + dt / .7);
    for (const h of this.hits) { const want = this.down === h.id ? 1 : 0, now = this.grow[h.id] || 0; this.grow[h.id] = now + (want - now) * (1 - Math.exp(-18 * dt)); }
  },
  draw(g, w, h_, t, dt, id) {
    const D = this.data(id); if (!D) { g.fillStyle = SKY.deep[0]; g.fillRect(0, 0, w, h_); return; } if (!Scene.sky || Scene.skyKey !== 'u' + D.sky) { Scene.skyKey = 'u' + D.sky; Scene.sky = Scene.stars(...SKY[D.sky], w, h_, 11); } g.globalAlpha = 1; g.drawImage(Scene.sky, 0, 0, w, h_); this.step(dt);
    const n = D.open.length + (D.next ? 1 : 0), orbit = i => 58 + i * (30 - Math.min(12, n)), full = orbit(Math.max(2, n - 1)) + 38, e = calm() ? 1 : 1 - Math.pow(1 - this.enter, 3), base = Math.min(w, h_ * 1.15) / 2 / full, k = base * this.zoom * (.72 + .28 * e), cx = w / 2, cy = h_ * .5, ry = .2 + this.tilt * .8, turn = this.rot - (1 - e) * 1.1; this.size = base * full; if (D.stars) Scene.shoot(g, w, h_, t, dt, Math.max(2.5, 14 - D.stars * .5));
    Scene.glow(g, cx, cy, 130 * k, '#FFB45C', '70'); Scene.glow(g, cx, cy, 46 * k, '#FFE9B8', 'ff');
    g.strokeStyle = '#C9BBFF'; g.lineWidth = 1; for (let i = 0; i < Math.min(12, n + 2); i++) { const own = i < D.open.length; g.globalAlpha = (own ? .3 : .12) * e; g.setLineDash(own ? [] : [3, 7]); g.beginPath(); g.ellipse(cx, cy, orbit(i) * k, orbit(i) * k * ry, 0, 0, 7); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1;
    const all = D.open.map((o, i) => ({ o, i })); if (D.next) all.push({ o: { p: D.next }, i: D.open.length });
    for (const q of all) { const a = q.i * 2.35 + .9 + turn + t * .05 / (1 + q.i * .22), r = orbit(q.i) * k, z = Math.sin(a), on_ = q.o.p.id === D.active, s = (1 + .24 * z) * k; q.z = z; q.x = cx + Math.cos(a) * r; q.y = cy + z * r * ry; q.on = on_; q.R = Math.max(12, (on_ ? 25 : 19) * s) * (1 + .16 * (this.grow[q.o.p.id] || 0)); }
    all.sort((a, b) => a.z - b.z); this.hits = all.map(q => ({ id: q.o.p.id, x: q.x, y: q.y, r: Math.max(26, q.R * 1.35), R: q.R, z: q.z })); let sun = false;
    for (const q of all) { if (!sun && q.z >= 0) { this.sun(g, cx, cy, k); sun = true; } if (this.out !== q.o.p.id) this.body(g, q, D, t); } if (!sun) this.sun(g, cx, cy, k);
  },
  sun(g, x, y, k) { const r = 24 * k; g.drawImage(Scene.sprite('sun', 200, (q, z) => { const f = q.createRadialGradient(z * .38, z * .38, 2, z / 2, z / 2, z / 2); f.addColorStop(0, '#FFFBEA'); f.addColorStop(.55, '#FFD271'); f.addColorStop(1, '#FF9A3D'); q.fillStyle = f; q.beginPath(); q.arc(z / 2, z / 2, z / 2 - 2, 0, 7); q.fill(); }), x - r, y - r, r * 2, r * 2); },
  body(g, { o, x, y, R, on: on_, z }, D, t) {
    if (!o.name) { Scene.planet(g, o.p.id, 1, x, y, R, false, 0, .8); Scene.label(g, `${o.p.hours}h`, x, y, '#E9E2FF'); return; }
    if (on_) { Scene.glow(g, x, y, R * 2.3, o.p.accent, '66'); this.sats(g, x, y, R, D, t, false); }
    if (z < 0) g.globalAlpha = 1 + z * .22; Scene.planet(g, o.p.id, o.g, x, y, R, R > 46, 0); g.globalAlpha = 1; if (on_) this.sats(g, x, y, R, D, t, true);
    if (this.zoom > .75 || on_) Scene.label(g, o.name, x, y + R * 1.55 + 5, on_ ? '#fff' : '#CFC4EA');
    if (on_) { const q = t * .8, d = R * 2, px = x + Math.cos(q) * d, py = y - R * .2 + Math.sin(q) * d * .5, z_ = Math.max(13, R * .72), pic = Scene.ship(SHIPS.some(s_ => s_[0] === D.ship) ? D.ship : 'scout', '#FFB26B'); if (pic.ok) { g.save(); g.translate(px, py); g.scale(Math.sin(q) > 0 ? -1 : 1, 1); g.drawImage(pic, -z_ / 2, -z_ / 2, z_, z_); g.restore(); } }
  },
  sats(g, x, y, R, D, t, f) {
    for (let j = 0, m = Math.min(6, D.moons); j < m; j++) { const q = t * (.5 + j * .06) + j * TAU / m, d = R * (1.7 + j % 3 * .28); if (Math.sin(q) > 0 !== f) continue; g.fillStyle = ['#E9E4FF', '#FFD9B0', '#BFE9FF'][j % 3]; g.beginPath(); g.arc(x + Math.cos(q) * d, y + Math.sin(q) * d * .4, Math.max(1.8, R * .12), 0, 7); g.fill(); }
    for (let j = 0, m = Math.min(5, D.sats); j < m; j++) { const q = -t * .7 + j * TAU / m, d = R * 2.35; if (Math.sin(q) > 0 !== f) continue; const u = Math.max(2, R * .11), sx = x + Math.cos(q) * d * .8, sy = y + Math.sin(q) * d * .75; g.fillStyle = '#7FD8FF'; g.fillRect(sx - u * 2.4, sy - u * .5, u * 1.6, u); g.fillRect(sx + u * .8, sy - u * .5, u * 1.6, u); g.fillStyle = '#fff'; g.fillRect(sx - u * .7, sy - u * .7, u * 1.4, u * 1.4); }
  },
  at(x, y) { return this.hits.filter(q => Math.hypot(q.x - x, q.y - y) < q.r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - (a.z > 0 ? 8 : 0) - Math.hypot(b.x - x, b.y - y) + (b.z > 0 ? 8 : 0))[0]; },
  listen(cv) {
    const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, uni = () => Scene.kind.startsWith('uni'); let moved = 0, gap = 0, trail = [], fingers = 0;
    cv.addEventListener('pointerdown', e => { if (!uni()) return; try { cv.setPointerCapture(e.pointerId); } catch (x) {} const p = at(e); if (!this.ptr.size) { moved = 0; fingers = 0; } this.ptr.set(e.pointerId, p); fingers = Math.max(fingers, this.ptr.size); this.spin = this.lean = 0; trail = [[e.timeStamp, ...p]]; const hit = this.ptr.size === 1 && this.at(...p); this.down = hit ? hit.id : ''; if (this.ptr.size === 2) { const [a, b] = [...this.ptr.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', e => {
      const o = this.ptr.get(e.pointerId); if (!o) return; const p = at(e), dx = p[0] - o[0], dy = p[1] - o[1]; this.ptr.set(e.pointerId, p); moved += Math.hypot(dx, dy); if (moved > 12) this.down = '';
      if (this.ptr.size === 2) { const [a, b] = [...this.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) { this.zoomBy(d / gap); this.zoom = this.to; } gap = d; return; }
      if (moved < 5) return; trail.push([e.timeStamp, ...p]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift(); const far = this.tilt + dy * .0042; this.rot -= dx / Math.max(110, (this.size || 170) * Math.min(1.6, this.zoom) * .95); this.tilt = far < 0 || far > 1 ? this.tilt + dy * .0014 : far;
    });
    const end = e => {
      if (!this.ptr.delete(e.pointerId)) return; gap = 0; this.down = ''; if (this.ptr.size) { trail = []; return; }
      const a = trail[0], b = trail[trail.length - 1]; if (e.type === 'pointerup' && fingers === 1 && a && b && e.timeStamp - b[0] < 60 && b[0] - a[0] > 8) { const s = (b[0] - a[0]) / 1000; this.spin = Math.max(-9, Math.min(9, -(b[1] - a[1]) / s / Math.max(110, (this.size || 170) * .95))); this.lean = Math.max(-3, Math.min(3, (b[2] - a[2]) / s * .0042)); }
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    // A tap is handled on click, the last thing the phone sends for a touch. Opening the card any earlier let that same touch close it again.
    cv.addEventListener('click', e => { if (!uni() || moved > 12 || fingers > 1) return; const p = at(e), hit = this.at(...p); if (!hit) return; e.stopPropagation(); this.spin = this.lean = 0; Native.buzz('light'); const b = cv.getBoundingClientRect(); Scene.kind === 'uni,' ? planetSheet(hit.id, [b.left + hit.x, b.top + hit.y, hit.R]) : friendPlanet(hit.id, [b.left + hit.x, b.top + hit.y, hit.R]); });
    cv.addEventListener('wheel', e => { if (!uni()) return; e.preventDefault(); this.zoomBy(e.deltaY < 0 ? 1.1 : .91); }, { passive: false });
  },
  zoomBy(f) { this.to = Math.max(.6, Math.min(4, this.to * f)); },
};

// ---- a sound for each planet, made in code: soft noise, a held chord and the odd note ----
const HUM = {
  terra: { n: ['bandpass', 700, .5, .05, .07], ping: [2200, 2700, 3100], every: 5, len: .12 }, luna: { n: ['lowpass', 180, .4, .05, .05], pad: [110, 164.8, 220], ping: [880, 1318], every: 9, len: 2.4 }, ember: { n: ['lowpass', 240, .7, .16, .11], crackle: 1 }, nebula: { pad: [98, 146.8, 196, 246.9], n: ['lowpass', 320, .5, .04, .06] },
  oceanis: { n: ['lowpass', 620, .3, .2, .09, 1] }, saturnia: { pad: [73.4, 110, 164.8], ping: [587, 880, 1174], every: 7, len: 3 }, glacia: { n: ['bandpass', 420, 1.200, .13, .13, 1], ping: [2093, 2637], every: 10, len: 1.5 }, sakura: { n: ['bandpass', 1500, .6, .045, .1], ping: [523, 587, 698, 880, 1047], every: 4, len: 1.8 },
  celestia: { pad: [130.8, 196, 261.6], n: ['bandpass', 500, .8, .06, .08, 1] }, solaris: { pad: [87.3, 130.8, 174.6, 220], n: ['lowpass', 260, .5, .05, .05] }, crystallis: { ping: [1047, 1319, 1568, 2093], every: 2.600, len: 2.600, pad: [130.8, 196] }, eclipse: { pad: [55, 82.4, 110], n: ['lowpass', 120, .6, .16, .04] },
};
const Sound = {
  now: '', want() { const t = T(); return S().ambient && withWorlds() && t.live && t.run && t.phase === 'focus' ? sceneId() || worlds().active.id : ''; },
  tick() { const w = this.want(); if (w !== this.now) w ? this.play(w) : this.stop(); },
  stop() { if (this.out) { const o = this.out, x = this.nodes; o.gain.setTargetAtTime(0, actx.currentTime, .4); setTimeout(() => { x.forEach(n => { try { n.stop(); } catch (e) {} }); o.disconnect(); }, 2200); } clearInterval(this.pinger); this.out = null; this.now = ''; },
  play(id) {
    this.stop(); wakeSound(); if (!actx || actx.state === 'suspended' && !navigator.userActivation?.hasBeenActive) return; this.now = id; const q = HUM[id], c = actx, out = this.out = c.createGain(); this.nodes = []; out.gain.value = 0; out.gain.setTargetAtTime(.8, c.currentTime, 1.500); out.connect(c.destination);
    const osc = (f, type = 'sine') => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.start(); this.nodes.push(o); return o; }, gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    if (q.n) { const [type, f, Q, v, rate, swell] = q.n, b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + .04 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 6; } const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = gain(v), l = osc(rate), lg = gain(v * (swell ? .75 : .35)); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = Q; l.connect(lg); lg.connect(g.gain); s.connect(fl); fl.connect(g); g.connect(out); s.start(); this.nodes.push(s); }
    if (q.pad) q.pad.forEach((f, i) => { const o = osc(f, i ? 'sine' : 'triangle'), g = gain(.028 / (1 + i * .3)), l = osc(.05 + i * .017), lg = gain(.012); l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(out); });
    if (q.ping || q.crackle) this.pinger = setInterval(() => { if (this.now !== id || Math.random() > .75) return; const t = c.currentTime + Math.random(), o = c.createOscillator(), g = c.createGain(), len = q.crackle ? .03 : q.len; o.type = q.crackle ? 'square' : 'sine'; o.frequency.value = q.crackle ? 900 + Math.random() * 1800 : q.ping[Math.floor(Math.random() * q.ping.length)]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(q.crackle ? .012 : .022, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .05); }, q.crackle ? 260 : q.every * 1000);
  },
};
