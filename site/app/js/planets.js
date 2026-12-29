// Planets, XP and rewards. Study hours unlock planets and make them grow. XP unlocks extras.
// Nothing here is ever taken away for a missed day: it is all worked out from time studied and XP earned.
// id, name, hours to unlock, theme, hours to grow fully, where the globe sits in the picture (x, y, radius), rock tint, accent, sky top, sky bottom, the five stages, focus effect
const PLANETS = [
  ['terra', 'Terra', 0, 'Green forests', 2, .5, .524, .308, '#8b7a68', '#8FE388', '#07131A', '#0F3230', ['Bare rock', 'Rivers and seas', 'Grass and meadows', 'Forests and clouds', 'Living world'], 'leaves'],
  ['luna', 'Luna', 2, 'Moon and stars', 3, .492, .51, .279, '#8f8ba6', '#CFCAFF', '#0B0A1C', '#24214A', ['Bare rock', 'Craters', 'Silver plains', 'Moon crystals', 'Starlit moon'], 'stars'],
  ['ember', 'Ember', 5, 'Volcanic landscapes', 4, .498, .55, .3, '#7a4a42', '#FFA866', '#140706', '#46160D', ['Cold rock', 'Lava rivers', 'Red plateaus', 'Volcanoes', 'Burning world'], 'embers'],
  ['nebula', 'Nebula', 10, 'Purple cosmic clouds', 5, .498, .5, .305, '#6f5a8e', '#E9A6FF', '#0F071E', '#371659', ['Dark rock', 'First swirls', 'Violet storms', 'Pink clouds', 'Living nebula'], 'dust'],
  ['oceanis', 'Oceanis', 20, 'Oceans and waterfalls', 7, .494, .521, .311, '#5f7f8c', '#66E6F0', '#03101C', '#06445F', ['Dry rock', 'First ocean', 'Reefs and shores', 'Islands and waves', 'Ocean world'], 'bubbles'],
  ['saturnia', 'Saturnia', 35, 'Golden rings', 8, .494, .494, .242, '#a5835c', '#FFCB80', '#140D09', '#472D17', ['Dusty rock', 'Amber storms', 'Golden bands', 'Rings forming', 'Ringed giant'], 'dust'],
  ['glacia', 'Glacia', 50, 'Frozen mountains', 9, .484, .49, .311, '#7f97ad', '#A6E7FF', '#061320', '#154263', ['Frozen rock', 'Ice rivers', 'Snowfields', 'Ice peaks', 'Frozen world'], 'snow'],
  ['sakura', 'Sakura', 75, 'Cherry blossoms', 10, .506, .555, .313, '#9a7480', '#FFB7D2', '#160A13', '#4B1D3A', ['Pink rock', 'Springs and waterfalls', 'Moss gardens', 'Cherry trees', 'Blossom world'], 'petals'],
  ['celestia', 'Celestia', 100, 'Northern lights', 12, .498, .553, .311, '#4d5f80', '#82F2C5', '#040C1B', '#0D3A48', ['Night rock', 'Star seas', 'Pine shores', 'Northern lights', 'Aurora world'], 'aurora'],
  ['solaris', 'Solaris', 150, 'Golden sunrise', 14, .492, .526, .284, '#a8763f', '#FFD566', '#170C03', '#572B06', ['Ember rock', 'Fire streams', 'Golden surface', 'Solar flares', 'Rising sun'], 'embers'],
  ['crystallis', 'Crystallis', 250, 'Crystal landscapes', 16, .492, .54, .297, '#76609a', '#CDA5FF', '#0D071E', '#351963', ['Dull rock', 'Glowing springs', 'Amethyst caves', 'Crystal towers', 'Crystal world'], 'glints'],
  ['eclipse', 'Eclipse', 500, 'Black hole and galaxy', 20, .492, .447, .199, '#4a4060', '#FFB384', '#050409', '#28134A', ['Dead star', 'Event horizon', 'Fire ring', 'Spiral arms', 'Galaxy'], 'spiral'],
].map(([id, name, hours, theme, full, x, y, r, tint, accent, top, low, stages, fx], n) => ({ id, name, hours, theme, full: full * 60, x, y, r, tint, accent, top, low, stages, fx, n }));
const PL = Object.fromEntries(PLANETS.map(p => [p.id, p]));
const stageOf = p => p >= 1 ? 5 : 1 + Math.floor(p * 4);
const withWorlds = () => on('planets');

// Goes through every session from the first to the last. Each minute grows the planet that was active then.
// If that one is finished, the minute goes to the newest planet that still has room, so no study is wasted.
const worlds = () => once('worlds', () => {
  const grow = {}, when = {}, weeks = {}; let cum = 0, at = 1; PLANETS.forEach(p => grow[p.id] = 0); when.terra = '';
  for (const s of [...sessions()].reverse()) {
    let left = s.day ? +s.mins || 0 : 0;
    while (left > 0) {
      const open = PLANETS.slice(0, at), room = p => p && grow[p.id] < p.full, want = PL[s.pl], t = want && want.n < at && room(want) ? want : [...open].reverse().find(room), next = PLANETS[at];
      const step = Math.min(left, t ? t.full - grow[t.id] : Infinity, next ? next.hours * 60 - cum : Infinity); if (t) { grow[t.id] += step; const k = monday(s.day), x = weeks[k] || (weeks[k] = {}); x[t.id] = (x[t.id] || 0) + step; } cum += step; left -= step;
      while (PLANETS[at] && cum >= PLANETS[at].hours * 60) when[PLANETS[at++].id] = s.day;
    }
  }
  const open = PLANETS.slice(0, at), next = PLANETS[at] || null, auto = [...open].reverse().find(p => grow[p.id] < p.full) || open[open.length - 1], mine = PL[S().planet], active = mine && mine.n < at ? mine : auto;
  return { grow, when, weeks, at, open, next, active, cum, p: id => Math.min(1, grow[id] / PL[id].full), to: next ? next.hours * 60 - cum : 0 };
});
const planetName = p => (S().names || {})[p.id] || p.name;
// Minutes until this planet reaches its next stage.
const toStage = p => { const w = worlds(), s = stageOf(w.p(p.id)); return s > 4 ? 0 : Math.max(1, Math.ceil(p.full * s / 4 - w.grow[p.id])); };

// ---- XP ----
const XP = [['timer', 'Every 25 minutes of a session', 25], ['target', 'Complete your daily goal', 20], ['calendar', 'Complete your weekly goal', 100], ['trend', 'Improve a weak topic', 30], ['pen', 'Complete a practice test', 40], ['users', 'Study with friends', 10], ['check', 'Finish a subject checklist', 150]];
const xpDocs = () => list('xp');
const sesXp = m => Math.floor(m / 25) * 25;
const xp = () => once('xp', () => sessions().reduce((t, s) => t + sesXp(s.mins), 0) + xpDocs().reduce((t, d) => t + (+d.n || 0), 0));
const xpKind = k => xpDocs().filter(d => d.kind === k);
// Each reward has its own id, so the same one can never be given twice.
function award(id, kind, n, day_ = today(), demo) { id = 'xp-' + id; if (Store.docs[id]) return 0; Store.put(id, { k: 'xp', kind, n, day: day_, ...(demo ? { demo: true } : {}) }); return n; }
function earnDays(days) {
  const out = {}, weeks = new Set(days.map(monday)), demo = f => sessions().filter(f).every(s => s.demo) ? { demo: true } : {};
  for (const d of days) if ((minsOn()[d] || 0) >= S().goal && !Store.docs['xp-day-' + d]) out['xp-day-' + d] = { k: 'xp', kind: 'day', n: 20, day: d, ...demo(s => s.day === d) };
  for (const w of weeks) if (total(w, add(w, 6)) >= weekGoal() && !Store.docs['xp-week-' + w]) out['xp-week-' + w] = { k: 'xp', kind: 'week', n: 100, day: w, ...demo(s => s.day >= w && s.day <= add(w, 6)) };
  if (Object.keys(out).length) Store.putAll(out); return Object.values(out).reduce((t, x) => t + x.n, 0);
}
// People who already had study time get the XP for goals they had met.
function firstXp() { if (!Store.docs.settings || S().xp0) return; earnDays(Object.keys(minsOn())); setS({ xp0: 1 }); }

// Little extras in your solar system: a shooting star for each daily goal, a moon for each weekly goal, a satellite for each test or finished checklist.
const collected = () => ({ stars: xpKind('day').length, moons: xpKind('week').length, sats: xpKind('test').length + xpKind('list').length });

// ---- things XP unlocks. id, name, XP ----
const SHIPS = [['scout', 'Scout', 0], ['pod', 'Bubble pod', 100], ['saucer', 'Saucer', 300], ['rocket', 'Rocket', 600], ['wing', 'Moonwing', 1000], ['whale', 'Star whale', 1600], ['comet', 'Comet rider', 2500], ['royal', 'Royal cruiser', 4000]];
const TRAILS = [['spark', 'Spark', 0], ['gold', 'Gold dust', 200], ['ice', 'Ice', 450], ['rainbow', 'Rainbow', 800], ['petal', 'Blossom', 1400], ['aurora', 'Aurora', 2200]];
const SKIES = [['deep', 'Deep space', 0], ['dusk', 'Violet dusk', 150], ['lagoon', 'Lagoon', 500], ['rose', 'Rose cloud', 1200], ['sunrise', 'Sunrise', 3000]];
const SKY = { deep: ['#0B0820', '#1A1240'], dusk: ['#140A2A', '#43205F'], lagoon: ['#04141F', '#0C4A55'], rose: ['#1C0A1C', '#5B2246'], sunrise: ['#1B0D1C', '#7A3A1F'] };
const TRAIL = { spark: ['#FFE9C7', '#FFB26B'], gold: ['#FFF3B0', '#F2B632'], ice: ['#E9FBFF', '#7FD8FF'], rainbow: ['#FF7A7A', '#FFD166', '#6EE7A8', '#6FB8FF', '#C79BFF'], petal: ['#FFE1EC', '#FF9DC2'], aurora: ['#8CF5C6', '#6FD3E8', '#B08CFF'] };
const mineOr = (list_, id) => { const x = list_.find(i => i[0] === id); return x && xp() >= x[2] ? id : list_[0][0]; };
const myShip = () => mineOr(SHIPS, S().ship), myTrail = () => mineOr(TRAILS, S().trail), mySky = () => mineOr(SKIES, S().sky);
const nextExtra = () => [...SHIPS, ...TRAILS, ...SKIES].filter(x => x[2] > xp()).sort((a, b) => a[2] - b[2])[0];

// Drawn in code, pointing right. c is the person's own colour.
function shipSvg(id, c = '#FFB26B', z = 56) {
  const body = '#F4F0FF', dim = '#B9AEDD', glass = '#6FE0F2', d = '#2A2148', win = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${glass}"/><path d="M${x - r * .5} ${y - r * .3}a${r * .7} ${r * .7} 0 0 1 ${r * .7} -${r * .35}" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  const art_ = {
    scout: `<path d="M12 22 4 12h12l10 8zM12 42 4 52h12l10-8z" fill="${c}"/><path d="M8 24h26c12 0 20 5 24 8-4 3-12 8-24 8H8c-3-5-3-11 0-16z" fill="${body}"/><path d="M8 34h48c-5 3-12 6-22 6H8c-1.200-2-1.700-4-1.700-6z" fill="${dim}"/><path d="M4 27h6v10H4z" fill="${c}"/>${win(38, 30, 5.500)}`,
    pod: `<path d="M6 26h10v12H6z" fill="${c}"/><circle cx="33" cy="32" r="21" fill="${body}"/><path d="M12.500 36a21 21 0 0 0 41 0z" fill="${c}"/><circle cx="37" cy="28" r="12.500" fill="${d}"/><circle cx="37" cy="28" r="11" fill="${glass}"/><path d="M30 25a9 9 0 0 1 8-6" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>`,
    saucer: `<path d="M18 30c0-12 7-18 14-18s14 6 14 18z" fill="${glass}"/><path d="M24 24c1-5 4-8 7-8" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="36" rx="29" ry="11" fill="${dim}"/><ellipse cx="32" cy="33" rx="29" ry="10" fill="${body}"/><g fill="${c}"><circle cx="12" cy="34" r="3"/><circle cx="25" cy="38" r="3"/><circle cx="39" cy="38" r="3"/><circle cx="52" cy="34" r="3"/></g>`,
    rocket: `<path d="M20 24 6 14v14zM20 40 6 50V36z" fill="${c}"/><path d="M10 23h28c12 0 19 6 22 9-3 3-10 9-22 9H10z" fill="${body}"/><path d="M46 24.500c7 2 11.500 5.500 14 7.500-2.500 2-7 5.500-14 7.500z" fill="${c}"/><path d="M10 34h34v7H10z" fill="${dim}" opacity=".7"/><path d="M4 26h8v12H4z" fill="${d}"/>${win(33, 31, 5.500)}`,
    wing: `<path d="M34 30C30 14 16 6 5 7c5 5 8 13 9 23zM34 34C30 50 16 58 5 57c5-5 8-13 9-23z" fill="${c}"/><path d="M30 27C27 18 19 13 12 12c4 5 6 10 6.500 16zM30 37c-3 9-11 14-18 15 4-5 6-10 6.500-16z" fill="#fff" opacity=".45"/><path d="M12 26h26c10 0 17 3 21 6-4 3-11 6-21 6H12c-2-4-2-8 0-12z" fill="${body}"/>${win(42, 31, 4.500)}`,
    whale: `<path d="M12 32C4 30 2 20 4 14c5 1 9 5 11 9 4-3 9-4 13-2-2 5-6 9-12 11z" fill="${c}"/><path d="M12 32c4-12 16-17 28-15 12 1.500 20 9 20 17 0 9-10 14-22 14-14 0-23-6-26-16z" fill="${c}"/><path d="M20 42c8 2 26 2 39-4-2 6-10 10-21 10-8 0-14-2-18-6z" fill="${body}"/><circle cx="49" cy="31" r="2.600" fill="${d}"/><path d="M34 40c-2 6-6 9-11 10 1-5 2-9 5-12z" fill="${d}" opacity=".35"/><g fill="#fff" opacity=".7"><circle cx="30" cy="25" r="1.500"/><circle cx="37" cy="22" r="1.200"/><circle cx="26" cy="31" r="1.200"/></g>`,
    comet: `<path d="M2 20c12 2 22 5 30 10M2 44c12-2 22-5 30-10M0 32h30" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".7"/><circle cx="42" cy="32" r="17" fill="${c}"/><circle cx="42" cy="32" r="13" fill="#fff" opacity=".35"/><path d="M33 26l5 4-3 6 7-1 3 6 3-7 7-1-6-4 1-7-6 4z" fill="#fff"/>`,
    royal: `<path d="M14 24 8 8l10 7 8-10 5 13zM14 40l-6 14 12-6z" fill="${c}"/><path d="M6 24h30c13 0 21 5 26 8-5 3-13 9-26 9H6c-3-5-3-12 0-17z" fill="${body}"/><path d="M6 35h53c-5 3-12 6-23 6H6c-1-2-1.500-4-1.500-6z" fill="#F2B632"/><g fill="${glass}"><circle cx="22" cy="29" r="3"/><circle cx="32" cy="29" r="3"/><circle cx="43" cy="30" r="4"/></g>`,
  }[id] || '';
  return art_ && `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${z}" height="${z}" aria-hidden="true">${art_}</svg>`;
}

// ---- pictures. A growing planet is bare rock with the finished picture showing through, a little more for every minute studied ----
const Worlds = {
  img: {}, made: {}, maps: {},
  load(src) { return this.img[src] || (this.img[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => { i.ok = 1; this.img[src].is = i; ok(i); }; i.onerror = () => { delete this.img[src]; no(new Error('picture')); }; i.src = src; })); },
  src: (id, big) => `img/planets/${id}${big ? '' : '-s'}.webp`,
  // A canvas with the planet at this much growth, or null while its pictures are loading.
  get(id, p, big) {
    const k = [id, big ? 1 : 0, p >= 1 ? 60 : Math.floor(p * 60)].join(); if (this.made[k]) return this.made[k]; const P = PL[id], need = [this.src(id, big), ...(p >= 1 ? [] : ['img/planets/rock.webp', `img/planets/${id}-map.png`])], got = need.map(s => this.img[s] && this.img[s].is);
    if (got.some(x => !x)) return null; const [pic, rock, map] = got, z = pic.naturalWidth; if (p >= 1) return this.made[k] = pic;
    const c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = c.height = m.width = m.height = z; const g = c.getContext('2d'), q = m.getContext('2d', { willReadFrequently: true }), R = P.r * z * .985, x = P.x * z, y = P.y * z;
    // rock, tinted
    g.drawImage(rock, x - R, y - R, R * 2, R * 2); g.globalCompositeOperation = 'multiply'; g.fillStyle = P.tint; g.beginPath(); g.arc(x, y, R - .5, 0, 7); g.fill(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x, y, R - .5, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
    // the part that has grown
    q.drawImage(map, 0, 0, z, z); const d = q.getImageData(0, 0, z, z), a = d.data, e = p * 255 + 6; for (let i = 0; i < a.length; i += 4) { const v = (e - a[i]) / 13; a[i + 3] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255; } q.putImageData(d, 0, 0); q.globalCompositeOperation = 'source-in'; q.drawImage(pic, 0, 0); g.drawImage(m, 0, 0);
    const old = Object.keys(this.made); if (old.length > 70) delete this.made[old[0]]; return this.made[k] = c;
  },
  need(id, p, big) { return Promise.all([this.src(id, big), ...(p >= 1 ? [] : ['img/planets/rock.webp', `img/planets/${id}-map.png`])].map(s => this.load(s))); },
  // Fills every <span data-pl="terra" data-p="0.4">.
  fill(root = document) {
    for (const e of root.querySelectorAll('[data-pl]:not([data-ok])')) { const id = e.dataset.pl, p = +e.dataset.p, big = e.dataset.big === '1', put = () => { const c = this.get(id, p, big); if (!c || !e.isConnected) return false; e.dataset.ok = 1; const v = document.createElement('canvas'); v.width = v.height = c.width || c.naturalWidth; v.getContext('2d').drawImage(c, 0, 0); e.replaceChildren(v); return true; }; if (!put()) this.need(id, p, big).then(put, () => {}); }
  },
};
const planetPic = (id, p, z, o = {}) => `<span class="pl ${o.cls || ''}" data-pl="${id}" data-p="${(+p).toFixed(3)}" ${o.big ? 'data-big="1"' : ''} style="${z ? `width:${z}px;height:${z}px` : ''}" ${o.label ? `role="img" aria-label="${h(o.label)}"` : 'aria-hidden="true"'}></span>`;
