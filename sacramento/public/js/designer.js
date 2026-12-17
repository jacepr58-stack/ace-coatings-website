/* Ace Coatings court designer. Plain JS, no dependencies.
   Units: everything is in feet. The slab sits at (0,0)-(L,W) in SVG user space. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';

/* ---------- palette ---------- */
const COLORS = [
  ['Ace Blue', '#387FE5'], ['Pro Blue', '#1F5FC4'], ['Light Blue', '#79B6EA'], ['Navy', '#1C2E5A'],
  ['Dark Green', '#1F5A3E'], ['Light Green', '#5E9B5A'], ['Gray', '#8A9097'], ['Charcoal', '#3A3F45'],
  ['Purple', '#5B3C9C'], ['Red', '#A8423C'], ['Orange', '#D9733A'], ['Beige', '#C9B48E']];
const LINE_COLORS = [['White', '#FFFFFF'], ['Ghost', 'ghost'], ['Black', '#111418'], ['Yellow', '#F2C230'], ...COLORS];
const colorName = c => {
  if (!c) return 'None';
  if (c === 'ghost') return 'Ghost (lighter shade of the court)';
  const f = [...LINE_COLORS, ...COLORS].find(x => x[1].toLowerCase() === String(c).toLowerCase());
  return f ? f[0] : 'Custom ' + c;
};
const BB_LINES = [['#FFFFFF', 'White'], ['ghost', 'Ghost'], ['#111418', 'Black']]; // basketball line colors we offer
const FENCE_COLORS = { black: ['Black vinyl', '#1b1f24'], galv: ['Galvanized steel', '#9aa3ab'] };

/* ---------- geometry constants ---------- */
const ARC = { backyard: [17, 'Backyard (17 ft arc)'], hs: [19.75, 'High school (19 ft 9 in arc)'], college: [22.146, 'College (22 ft 1.75 in arc)'] };
const PKG = { basic: 'Basic: 3-point line and free throw line only', middle: 'Middle: adds the key (lane lines and the top of the free throw circle)', top: 'Top: the key plus the half court line and free throw lane markers' };
const BB = { 54: 4.5, 60: 5, 72: 6 };
// Light pools per fixture, from Dominator's published coverage:
// 100W solar "covers a 40 x 50 foot area"; 150W wired planner shows a ~30 ft useful radius.
const LIGHT = {
  // Pool sizes chosen so each fixture's area matches Dominator: solar ~40x50 = 2,000 sq ft, wired ~30 ft radius = ~2,800 sq ft.
  wired: { label: '150W wired LED', depth: 28, width: 32, off: 22, sqft: 2800 },
  solar: { label: '100W solar LED', depth: 22.5, width: 28, off: 18, sqft: 2000 } };
const SPREAD = { 1: [0], 2: [-30, 30], 3: [-50, 0, 50] };
let M = 12; // margin around slab shown in the view (ft); grows when a seating shade sits farther out

/* ---------- shade structures (Sun Vault Shades styles) ---------- */
const SHADE_H = 20; // court covers sit 20 ft up, above the 16 ft light poles (Jace, 2026-12-17)
const SEAT_HS = [8, 10, 12, 14, 16, 18, 20], SEAT_H = 12; // seating shades: customer picks the height (Jace, 2026-12-17)
const shadeH = it => SHADES[it.kind].court ? SHADE_H : (it.h || SEAT_H);
// Commercial NinetyFive 340 fabric colors (Gale Pacific), from Sun Vault's color card. Screen colors are close, not exact.
const FABRIC = [['White', '#ECEBE6'], ['Natural', '#E4D6AE'], ['Desert Sand', '#B98B60'], ['Driftwood', '#8D7C6B'], ['Yellow', '#F2B229'],
  ['Orange', '#E2531E'], ['Cherry Red', '#D12A2F'], ['Deep Ochre', '#7B2F24'], ['Bluebird', '#2AA8C6'], ['Aquamarine', '#4FC0AA'],
  ['Sky Blue', '#5E8094'], ['Turquoise', '#1F6F9C'], ['Aquatic Blue', '#1F5EBA'], ['Navy Blue', '#27314F'], ['Brunswick Green', '#3C5349'],
  ['Rivergum', '#8E7E60'], ['Bright Green', '#5CAB2D'], ['Stone', '#A29E98'], ['Steel Grey', '#706D69'], ['Gunmetal', '#4D5053'],
  ['Charcoal', '#2F3032'], ['Black', '#1D1D1E']];
const fabricName = c => (FABRIC.find(f => f[1].toLowerCase() === String(c).toLowerCase()) || ['Custom'])[0];
// court: covers the whole slab and follows its size. roof: hip (ridge), pyramid, incline (flat tilted panel).
// posts: where the columns stand (court = along both long sides; back = cantilevered off one edge; t = down the middle; center = one post).
// span: longest gap between court posts we draw. Illustration only: Sun Vault engineers the real post layout.
const SHADES = {
  xhip: { name: 'Extended Hip', court: true, roof: 'hip', span: 30, note: 'A long hip roof over the whole court, with posts down both sides.' },
  ultra: { name: 'Ultra Span Extended Hip', court: true, roof: 'hip', span: 60, note: 'The big-span version of the Extended Hip, made for full courts and multi-court slabs, with longer gaps between posts.' },
  canthip: { name: 'Cantilever Hip', roof: 'hip', posts: 'back', l: 16, w: 12, note: 'Posts on one side only, so the front stays open. Good over bleachers or benches.' },
  thip: { name: 'T-Post Hip', roof: 'hip', posts: 't', l: 16, w: 12, note: 'Two posts down the middle hold a hip roof. Open on every side.' },
  umbrella: { name: 'Pyramid Umbrella', roof: 'pyramid', posts: 'center', l: 14, w: 14, note: 'One center post with a square pyramid top. Great over a table or a few chairs.' },
  tpanel: { name: 'Inclined T-Post Panel', roof: 'incline', posts: 't', l: 16, w: 12, note: 'A flat, tilted panel on two center posts. Clean, modern look over seating.' },
  cantsail: { name: 'Inclined Cantilever Sail', roof: 'incline', posts: 'back', l: 16, w: 12, note: 'A tilted panel held from one side, so the front stays open for viewing.' },
};
const COURT_SHADES = Object.keys(SHADES).filter(k => SHADES[k].court), SEAT_SHADES = Object.keys(SHADES).filter(k => !SHADES[k].court);
const isCourtShade = it => it.type === 'shade' && SHADES[it.kind].court;
function syncShade(it) { // court shades always cover the slab, 1 ft past every edge, with the ridge along the long side
  if (!isCourtShade(it)) return;
  const { l, w } = S.slab;
  it.x = l / 2; it.y = w / 2; it.sl = Math.max(l, w) + 2; it.sw = Math.min(l, w) + 2; it.rot = l >= w ? 0 : 90;
}
function shadePosts(it) { // local coords, length along x, back edge at -y
  const a = it.sl, b = it.sw, d = SHADES[it.kind];
  if (d.court) {
    const n = Math.max(1, Math.ceil(a / d.span)), out = [];
    for (let k = 0; k <= n; k++) { const x = -a / 2 + .5 + (a - 1) * k / n; out.push([x, -b / 2 + .5], [x, b / 2 - .5]); }
    return out;
  }
  if (d.posts === 'center') return [[0, 0]];
  const px = Math.max(a / 2 - 3, a / 4);
  if (d.posts === 't') return [[-px, 0], [px, 0]];
  return [[-px, -b / 2 + .4], [px, -b / 2 + .4]]; // back
}
function shadeExt(it) { const r = ((it.rot || 0) % 180 + 180) % 180 === 90; return r ? [it.sw / 2, it.sl / 2] : [it.sl / 2, it.sw / 2]; } // world half-extents

/* ---------- state ---------- */
let S, sel = null, selNet = false, uid = 1, PPF = 10; // selNet: the selected court's net is selected, not the court
const hist = [], fut = [];
const logoCache = {}; // id -> {src, out}

const PROJ = () => ({ kind: 'build', base: 'pt', thick: 4, surface: 'acrylic', net: 'inground' }); // build/price choices (estimate.js)
function blank(L = 60, W = 30) { return { v: 1, slab: { l: L, w: W, color: '#1F5A3E' }, items: [], night: false, proj: PROJ() }; }
const PRESETS = {
  pickle: ['Pickleball', 64, 34, s => { add('pickleball', { x: 32, y: 17 }, s) }],
  pickle2: ['Two pickleball', 60, 60, s => { add('pickleball', { x: 30, y: 15 }, s); add('pickleball', { x: 30, y: 45 }, s) }],
  half: ['Half court basketball', 40, 40, s => { addBasket({ x: 0, y: 20, rot: 0, pkg: 'middle', arc: 'hs' }, s, true) }],
  combo: ['Pickleball + hoop', 60, 30, s => { add('pickleball', { x: 30, y: 15 }, s); addBasket({ x: 0, y: 15, rot: 0, pkg: 'basic', arc: 'hs', line: 'ghost' }, s, true) }],
  full: ['Full court basketball', 94, 50, s => { addBasket({ x: 0, y: 25, rot: 0, pkg: 'top', arc: 'hs', ext: 'full', len: 94, key: '#1C2E5A' }, s, true) }],
  tennis: ['Tennis', 120, 60, s => { add('tennis', { x: 60, y: 30 }, s) }],
};

function nid() { return 'i' + (uid++); }
function add(type, o = {}, s = S) {
  const base = {
    pickleball: { fill: true, color: '#387FE5', kitchen: 'border', line: '#FFFFFF', net: true, rot: 0 },
    tennis: { fill: true, color: '#1F5A3E', line: '#FFFFFF', net: true, rot: 0 },
    basket: { pkg: 'middle', arc: 'hs', ext: 'half', len: 84, line: '#FFFFFF', key: '', rot: 0 },
    hoop: { bb: 60 },
    light: { heads: 2, power: 'wired' },
    fence: { h: 6, color: 'black', gates: [] },
    logo: { w: 12, rot: 0 },
    foursquare: { line: '#FFFFFF', rot: 0 },
    hopscotch: { line: '#FFFFFF', rot: 0 },
    shuffle: { line: '#FFFFFF', rot: 0 },
    shade: { kind: 'xhip', color: '#27314F', rot: 0, sl: 16, sw: 12, h: SEAT_H },
  }[type];
  const it = Object.assign({ id: nid(), type, x: s.slab.l / 2, y: s.slab.w / 2 }, JSON.parse(JSON.stringify(base)), o);
  s.items.push(it);
  return it;
}
function addBasket(o, s = S, withHoops = false) { // hoops are their own item; only the starter layouts include them
  const b = add('basket', o, s);
  const [ux, uy] = dir(b.rot);
  const hoopNear = (x, y) => s.items.some(h => h.type === 'hoop' && Math.hypot(h.x - x, h.y - y) < 6);
  if (!withHoops) return b;
  if (!hoopNear(b.x, b.y)) add('hoop', { x: b.x, y: b.y }, s);
  if (b.ext === 'full' && !hoopNear(b.x + ux * b.len, b.y + uy * b.len)) add('hoop', { x: b.x + ux * b.len, y: b.y + uy * b.len }, s);
  return b;
}
const dir = r => [Math.round(Math.cos(r * Math.PI / 180)), Math.round(Math.sin(r * Math.PI / 180))];

/* ---------- helpers ---------- */
const r2 = v => Math.round(v * 2) / 2; // snap to 6 inches
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ftin = v => { const f = Math.floor(v + 1e-6), i = Math.round((v - f) * 12); return i ? `${f}' ${i}"` : `${f}'`; };
const strokeOf = c => c === 'ghost' ? 'rgba(255,255,255,.34)' : c;
const fenceLen = f => Math.hypot(f.x2 - f.x, f.y2 - f.y);
/* pickleball size: standard is 20 x 44 with a 7 ft kitchen; smaller backyards can shrink it */
const PB_STD = { pl: 44, pw: 20, nvz: 7, singles: false };
const PB_SIZES = { std: ['Full 20 x 44', { pl: 44, pw: 20, nvz: 7, singles: false }], short: ['Shorter baseline', { pl: 34, pw: 20, nvz: 7, singles: false }], singles: ['Singles 10 x 44', { pl: 44, pw: 10, nvz: 7, singles: true }] };
function pbDims(it) { const L = it.pl || 44, W = it.pw || 20; return { L, W, K: Math.min(it.nvz || 7, L / 2 - 1), singles: !!it.singles }; }
function pbSize(it) { const d = pbDims(it); const k = Object.keys(PB_SIZES).find(k => { const o = PB_SIZES[k][1]; return o.pl === d.L && o.pw === d.W && o.nvz === d.K && o.singles === d.singles; }); return k || 'custom'; }
const isStdPB = it => pbSize(it) === 'std';
function netHalf(it) { return it.type === 'tennis' ? 21 : pbDims(it).W / 2 + 1; } // posts sit 1 ft outside the sidelines
function pbRoom(it) { const r = ((it.rot || 0) % 180 + 180) % 180; return r === 90 ? [S.slab.w, S.slab.l] : [S.slab.l, S.slab.w]; } // slab room along the court's length, width
function pbFit(it) { // shrink the lines to fit the slab: 3 ft behind each baseline, 2 ft past each sideline, kitchen stays 7 ft unless the court gets very short
  const [a, b] = pbRoom(it), fl = v => Math.floor(v * 2) / 2;
  it.pl = clamp(fl(a - 6), 16, 44); it.pw = clamp(fl(b - 4), 8, 20);
  it.nvz = it.pl / 2 >= 13 ? 7 : clamp(r2(it.pl / 2 * 7 / 22), 3, 7);
  if (it.pw <= 12) it.singles = true;
  it.x = S.slab.l / 2; it.y = S.slab.w / 2;
}
const pbFits = it => { const [a, b] = pbRoom(it), d = pbDims(it); return a >= d.L + 2 && b >= d.W + 2; };

function hoopFacing(h) { // inward: perpendicular to the nearest slab edge
  const { l, w } = S.slab;
  const d = [[Math.abs(h.x), 0], [Math.abs(l - h.x), 180], [Math.abs(h.y), 90], [Math.abs(w - h.y), 270]];
  d.sort((a, b) => a[0] - b[0]);
  return d[0][1];
}
function lightAim(li) { return hoopFacing(li); } // straight into the court from the nearest edge, never diagonal

function pools() { // every light head's pool, in world coords
  const out = [];
  for (const li of S.items.filter(i => i.type === 'light')) {
    const P = LIGHT[li.power], a0 = lightAim(li);
    for (const s of SPREAD[li.heads]) {
      const a = (a0 + s) * Math.PI / 180;
      out.push({ li: li.id, cx: li.x + Math.cos(a) * P.off, cy: li.y + Math.sin(a) * P.off, rx: P.depth, ry: P.width, deg: a0 + s });
    }
  }
  return out;
}
function litPercent() {
  const P = pools(); if (!P.length) return 0;
  const { l, w } = S.slab; let n = 0, lit = 0;
  for (let x = 0.5; x < l; x += 1) for (let y = 0.5; y < w; y += 1) {
    n++;
    for (const p of P) {
      const a = -p.deg * Math.PI / 180, dx = x - p.cx, dy = y - p.cy;
      const u = dx * Math.cos(a) - dy * Math.sin(a), v = dx * Math.sin(a) + dy * Math.cos(a);
      if ((u / p.rx) ** 2 + (v / p.ry) ** 2 < 0.72) { lit++; break; }
    }
  }
  return Math.round(lit / n * 100);
}

/* ---------- drawing ---------- */
function kitchenColor(it) { return it.kitchen === 'border' ? S.slab.color : it.kitchen === 'court' ? it.color : it.kitchen; }
function paintColors() { // distinct paint colors on the slab (lines don't count)
  const c = new Set([S.slab.color.toLowerCase()]);
  for (const i of S.items) {
    if ((i.type === 'pickleball' || i.type === 'tennis') && i.fill) { c.add(i.color.toLowerCase()); if (i.type === 'pickleball') c.add(kitchenColor(i).toLowerCase()); }
    if (i.type === 'basket' && i.key && i.pkg !== 'basic') c.add(i.key.toLowerCase());
    if (i.type === 'basket' && i.three) c.add(i.three.toLowerCase());
  }
  return c.size;
}
function bbox(it) { // local bbox [x,y,w,h]
  switch (it.type) {
    case 'pickleball': { const { L, W } = pbDims(it), n = W / 2 + 1.5; return [-L / 2 - .5, -n, L + 1, 2 * n]; }
    case 'tennis': return [-39.5, -21.5, 79, 43];
    case 'basket': { const R = ARC[it.arc][0]; const len = it.ext === 'full' ? it.len : Math.max(25.5, 5.25 + R + .5); return [-.5, -R - .5, len + 1, 2 * R + 1]; }
    case 'hoop': { const bw = BB[it.bb]; return [-1.2, -bw / 2 - .6, 6.8, bw + 1.2]; }
    case 'light': return [-2.6, -2.6, 5.2, 5.2];
    case 'foursquare': return [-8.5, -8.5, 17, 17];
    case 'hopscotch': return [-2.5, -8.5, 5, 17];
    case 'shuffle': return [-26.5, -3.5, 53, 7];
    case 'logo': { const h = it.w / (it.ar || 1); return [-it.w / 2, -h / 2, it.w, h]; }
    case 'shade': return [-it.sl / 2, -it.sw / 2, it.sl, it.sw];
  }
}
function xf(it) {
  if (it.type === 'hoop') return `translate(${it.x} ${it.y}) rotate(${hoopFacing(it)})`;
  if (it.type === 'light') return `translate(${it.x} ${it.y}) rotate(${lightAim(it)})`;
  if (it.type === 'fence') return `translate(${it.x} ${it.y}) rotate(${Math.atan2(it.y2 - it.y, it.x2 - it.x) * 180 / Math.PI})`;
  return `translate(${it.x} ${it.y}) rotate(${it.rot || 0})`;
}

function fillSVG(it) {
  if (it.type === 'pickleball' && it.fill) { const { L, W, K } = pbDims(it); return `<g transform="${xf(it)}"><rect x="${-L / 2}" y="${-W / 2}" width="${L}" height="${W}" fill="${it.color}"/><rect x="${-K}" y="${-W / 2}" width="${2 * K}" height="${W}" fill="${kitchenColor(it)}"/></g>`; }
  if (it.type === 'tennis' && it.fill) return `<g transform="${xf(it)}"><rect x="-39" y="-18" width="78" height="36" fill="${it.color}"/></g>`;
  if (it.type === 'basket' && (it.three || (it.key && it.pkg !== 'basic'))) {
    const R = ARC[it.arc][0];
    let k = it.three ? `<path d="M0 ${-R}H5.25A${R} ${R} 0 0 1 5.25 ${R}H0Z" fill="${it.three}"/>` : ''; // inside the 3-point line
    if (it.key && it.pkg !== 'basic') k += `<path d="M0 -6H19A6 6 0 0 1 19 6H0Z" fill="${it.key}"/>`; // lane + top half of the free throw circle, like our real courts
    return `<g transform="${xf(it)}">${k}${it.ext === 'full' ? `<g transform="translate(${it.len} 0) scale(-1 1)">${k}</g>` : ''}</g>`;
  }
  return '';
}
function basketEnd(it) { // one end, local coords, baseline at x=0, court toward +x
  const R = ARC[it.arc][0], bx = 5.25;
  let d = `M0 ${-R}H${bx}A${R} ${R} 0 0 1 ${bx} ${R}H0`; // 3-point line
  d += it.pkg === 'basic' ? `M19 -3V3` : `M19 -6V6`; // free throw line: short 6 ft line on its own (like our ghost-line courts), full width with a key
  if (it.pkg !== 'basic') d += `M0 -6H19M0 6H19M19 -6A6 6 0 0 1 19 6`; // lane + top half of the circle (no dashed bottom half)
  let extra = '';
  if (it.pkg === 'top') { // lane blocks + hash marks along both lane lines
    let hd = '';
    for (const sg of [-1, 1]) {
      hd += `M7 ${sg * 6}V${sg * 6.67}H8V${sg * 6}`; // open box at the block, like our Pleasant Grove court
      for (const x of [11, 14, 17]) hd += `M${x} ${sg * 6}V${sg * 6.67}`;
    }
    extra += `<path d="${hd}"/>`;
  }
  return `<path d="${d}"/>${extra}`;
}
function linesSVG(it) {
  const st = strokeOf(it.line);
  const g = (inner, w = .17) => `<g transform="${xf(it)}" fill="none" stroke="${st}" stroke-width="${w}" color="${st}" stroke-linecap="square">${inner}</g>`;
  if (it.type === 'pickleball') { const { L, W, K, singles } = pbDims(it), h = L / 2, v = W / 2; return g(`<rect x="${-h}" y="${-v}" width="${L}" height="${W}"/><path d="M${-K} ${-v}V${v}M${K} ${-v}V${v}${singles ? '' : `M${-h} 0H${-K}M${K} 0H${h}`}"/>`); }
  if (it.type === 'tennis') return g(`<rect x="-39" y="-18" width="78" height="36"/><path d="M-39 -13.5H39M-39 13.5H39M-21 -13.5V13.5M21 -13.5V13.5M-21 0H21M-39 0H-38.6M39 0H38.6"/>`);
  const num = (x, y, t, fs = 1.1) => `<text x="${x}" y="${y}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="${st}" stroke="none" font-family="system-ui,sans-serif" font-weight="700">${t}</text>`;
  if (it.type === 'foursquare') return g(`<rect x="-8" y="-8" width="16" height="16"/><path d="M0 -8V8M-8 0H8"/>`); // 16 x 16 ft, four 8 ft squares
  if (it.type === 'hopscotch') { // 2 ft boxes: 1, 2, 3, 4|5, 6, 7|8, 9, then the 10 half circle
    const rows = [[1], [2], [3], [4, 5], [6], [7, 8], [9]]; let b = '', y = 8;
    for (const r of rows) { y -= 2; r.forEach((n, k) => { const x = r.length === 1 ? -1 : -2 + 2 * k; b += `<rect x="${x}" y="${y}" width="2" height="2"/>` + num(x + 1, y + 1, n); }); }
    b += `<path d="M-2 ${y}A2 2 0 0 1 2 ${y}"/>` + num(0, y - .8, 10, .9);
    return g(b);
  }
  if (it.type === 'shuffle') { // 52 x 6 ft lane with a scoring triangle at each end
    let b = `<rect x="-26" y="-3" width="52" height="6"/><path d="M-6.5 -3V3M6.5 -3V3"/>`;
    for (const sg of [-1, 1]) {
      const base = sg * 22.5, tip = sg * 12, mid = (a, t) => base + (tip - base) * t;
      b += `<path d="M${base} -3L${tip} 0L${base} 3ZM${base} -3H${sg * 26}M${mid(0, .33)} ${-3 * .67}V${3 * .67}M${mid(0, .66)} ${-3 * .34}V${3 * .34}M${mid(0, .33)} 0H${base}"/>`;
      b += num(mid(0, .8), 0, 10, .9) + num(mid(0, .5), 0, 8, .9) + num(mid(0, .17), -1.2, 7, .9) + num(mid(0, .17), 1.2, 7, .9) + num(sg * 24.2, 0, '10 OFF', .7);
    }
    return g(b);
  }
  if (it.type === 'basket') {
    let s = basketEnd(it);
    if (it.ext === 'full') {
      s += `<g transform="translate(${it.len} 0) scale(-1 1)">${basketEnd(it)}</g>`;
      const h = it.len / 2;
      s += `<path d="M${h} -40V40"/><circle cx="${h}" cy="0" r="6"/>`;
    }
    return g(s);
  }
  return '';
}
function netSVG(it) {
  if (!it.net) return '';
  const p = netHalf(it);
  return `<g transform="${xf(it)}"><path d="M0 ${-p}V${p}" stroke="#0B1729" stroke-width=".35" stroke-dasharray=".5 .3"/><circle cy="${-p}" r=".45" fill="#0B1729"/><circle cy="${p}" r=".45" fill="#0B1729"/></g>`;
}
function fenceSVG(f) {
  const L = fenceLen(f), [nm, col] = FENCE_COLORS[f.color];
  const gates = [...f.gates].sort((a, b) => a.t - b.t);
  const segs = []; let x = 0;
  for (const g of gates) { if (g.t > x) segs.push([x, g.t]); x = g.t + g.w; }
  if (x < L) segs.push([x, L]);
  const sh = f.h * .32; // shadow length grows with height
  let s = `<g transform="${xf(f)}">`;
  s += segs.map(([a, b]) => `<rect x="${a}" y="0" width="${b - a}" height="${sh}" fill="rgba(0,0,0,.16)"/>`).join('');
  s += segs.map(([a, b]) => `<path d="M${a} 0H${b}" stroke="${col}" stroke-width=".32"/><path d="M${a} 0H${b}" stroke="rgba(255,255,255,.35)" stroke-width=".12" stroke-dasharray=".25 .25"/>`).join('');
  const posts = new Set([0, L]); for (let p = 10; p < L; p += 10) posts.add(p);
  for (const g of gates) { posts.add(g.t); posts.add(g.t + g.w); }
  s += [...posts].filter(p => !gates.some(g => p > g.t + .01 && p < g.t + g.w - .01)).map(p => `<circle cx="${p}" cy="0" r=".32" fill="${col}"/>`).join('');
  // which side of this fence is the court? gates swing that way
  const ux = (f.x2 - f.x) / (L || 1), uy = (f.y2 - f.y) / (L || 1);
  const side = ((S.slab.l / 2 - f.x) * -uy + (S.slab.w / 2 - f.y) * ux) >= 0 ? 1 : -1;
  for (const g of gates) { // gate: lighter panel in the opening plus a swing arc
    s += `<path d="M${g.t + .2} 0H${g.t + g.w - .2}" stroke="${col}" stroke-width=".5" opacity=".55"/>`;
    const leaves = g.w > 6 ? [[g.t, g.w / 2, 1], [g.t + g.w, g.w / 2, -1]] : [[g.t, g.w, 1]];
    s += leaves.map(([x0, lw, sg]) => `<path d="M${x0 + sg * lw} 0A${lw} ${lw} 0 0 ${(sg > 0) === (side > 0) ? 1 : 0} ${x0} ${side * lw}" fill="none" stroke="${col}" stroke-width=".1" stroke-dasharray=".35 .3"/>`).join('');
  }
  const ang = Math.atan2(f.y2 - f.y, f.x2 - f.x) * 180 / Math.PI, flip = ang > 90.5 || ang < -89.5;
  const fs = 11 / PPF;
  s += `<text transform="translate(${L / 2} ${side > 0 ? -fs * .55 : fs * 1.2}) rotate(${flip ? 180 : 0})" dy="${flip ? fs * .35 : 0}" font-size="${fs}" text-anchor="middle" fill="#fff" stroke="rgba(0,0,0,.55)" stroke-width="${fs * .2}" paint-order="stroke" font-family="system-ui,sans-serif" font-weight="700">${f.h}' fence</text>`;
  return s + '</g>';
}
function hoopSVG(h) {
  const bw = BB[h.bb];
  return `<g transform="${xf(h)}">
    <path d="M.6 .6L4.6 .6" stroke="rgba(0,0,0,.22)" stroke-width=".9"/><rect x="4.3" y="${-bw / 2 + .7}" width=".35" height="${bw}" fill="rgba(0,0,0,.22)"/>
    <rect x="-.4" y="-.4" width=".8" height=".8" fill="#20252b"/>
    <path d="M0 0H4" stroke="#20252b" stroke-width=".35"/>
    <rect x="4" y="${-bw / 2}" width=".22" height="${bw}" fill="#e9eef4" stroke="#20252b" stroke-width=".08"/>
    <circle cx="5.25" cy="0" r=".75" fill="none" stroke="#E2572B" stroke-width=".16"/>
  </g>`;
}
function lightSVG(li) {
  const a = SPREAD[li.heads];
  const ring = sel === li.id && !S.night ? pools().filter(p => p.li === li.id).map(p => `<ellipse cx="${p.cx}" cy="${p.cy}" rx="${p.rx}" ry="${p.ry}" transform="rotate(${p.deg} ${p.cx} ${p.cy})" fill="rgba(255,226,120,.12)" stroke="#FFD866" stroke-width=".25" stroke-dasharray="1 .6"/>`).join('') : '';
  const fs = 11 / PPF, lab = `${['', 'Single', 'Double', 'Triple'][li.heads]} light`;
  return `${ring}<text x="${li.x}" y="${li.y + (hoopFacing(li) === 270 ? 3.2 : -2.6)}" font-size="${fs}" text-anchor="middle" fill="#fff" stroke="rgba(0,0,0,.55)" stroke-width="${fs * .2}" paint-order="stroke" font-family="system-ui,sans-serif" font-weight="700">${lab}</text><g transform="${xf(li)} scale(1.7)">
    <circle cx=".7" cy=".7" r=".55" fill="rgba(0,0,0,.25)"/>
    ${a.map(s => `<g transform="rotate(${s})"><path d="M0 0H1" stroke="#20252b" stroke-width=".22"/><rect x=".9" y="-.55" width=".55" height="1.1" rx=".12" fill="${S.night ? '#fff6cf' : '#2a3038'}" stroke="#20252b" stroke-width=".08"/></g>`).join('')}
    <rect x="-.38" y="-.38" width=".76" height=".76" fill="${li.power === 'solar' ? '#3b4250' : '#20252b'}"/>
    ${li.power === 'solar' ? '<rect x="-1.1" y="-.8" width="1.1" height="1.6" fill="#1d3b6b" stroke="#9fb6d8" stroke-width=".06" transform="rotate(180)"/>' : ''}
  </g>`;
}
function shadeSVG(it) {
  const a = it.sl, b = it.sw, d = SHADES[it.kind], c = it.color, x0 = -a / 2, y0 = -b / 2;
  let lines = '';
  if (d.roof === 'hip') { const rl = Math.max(0, a / 2 - b / 2), rw = Math.max(0, b / 2 - a / 2); lines = `M${x0} ${y0}L${-rl} ${-rw}L${rl} ${rw}L${-x0} ${-y0}M${-x0} ${y0}L${rl} ${-rw}M${x0} ${-y0}L${-rl} ${rw}`; }
  else if (d.roof === 'pyramid') lines = `M${x0} ${y0}L${-x0} ${-y0}M${-x0} ${y0}L${x0} ${-y0}`;
  else { for (let k = 1; k < 4; k++) lines += `M${x0} ${y0 + b * k / 4}H${-x0}`; }
  const ps = shadePosts(it), pr = .45;
  let s = `<g transform="${xf(it)}">`;
  s += `<rect x="${x0 + 1.2}" y="${y0 + 1.6}" width="${a}" height="${b}" fill="rgba(0,0,0,.13)"/>`; // shadow
  s += `<rect x="${x0}" y="${y0}" width="${a}" height="${b}" fill="${c}" fill-opacity="${d.court ? .42 : .7}" stroke="${c}" stroke-width=".3"/>`;
  s += `<path d="${lines}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".14"${d.roof === 'incline' ? ' stroke-dasharray=".6 .4"' : ''}/>`;
  if (d.posts === 't') s += `<path d="M${ps[0][0]} 0H${ps[1][0]}" stroke="#5b636d" stroke-width=".3"/>`;
  s += ps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${pr}" fill="#3a4048" stroke="#fff" stroke-width=".1"/>`).join('');
  s += '</g>';
  if (!d.court && sel !== it.id) return s; // seating shades only show their label when selected
  const [, hy] = shadeExt(it), fs = 11 / PPF;
  s += `<text x="${it.x}" y="${it.y - hy + fs * 1.3}" font-size="${fs}" text-anchor="middle" fill="#fff" stroke="rgba(0,0,0,.55)" stroke-width="${fs * .2}" paint-order="stroke" font-family="system-ui,sans-serif" font-weight="700">${d.name} shade · ${shadeH(it)} ft</text>`;
  return s;
}
function logoSVG(it) {
  const c = logoCache[it.id]; if (!c) return '';
  const [x, y, w, h] = bbox(it);
  return `<g transform="${xf(it)}"><image href="${c.out || c.src}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/></g>`;
}

function render(keepPanel) {
  if (selNet) { const c = S.items.find(i => i.id === sel); if (!c || !c.net) selNet = false; }
  const { l, w, color } = S.slab;
  S.items.filter(isCourtShade).forEach(syncShade);
  if (!drag) { // make room for seating shades placed off the slab
    let over = 0;
    for (const i of S.items) if (i.type === 'shade') { const [hx, hy] = shadeExt(i); over = Math.max(over, hx - i.x, i.x + hx - l, hy - i.y, i.y + hy - w); }
    M = Math.max(12, Math.ceil(over + 3));
  }
  const svg = $('#cd-svg');
  const VB = [-M, -M, l + 2 * M, w + 2 * M];
  svg.setAttribute('viewBox', VB.join(' '));
  PPF = (svg.getBoundingClientRect().width || 800) / VB[2];
  const items = S.items;
  const by = t => items.filter(i => i.type === t);
  const courts = items.filter(i => ['pickleball', 'tennis', 'basket', 'foursquare', 'hopscotch', 'shuffle'].includes(i.type));
  let s = `<defs>
    <pattern id="grass" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#6f9a57"/><path d="M0 0h3v6H0z" fill="#76a25d"/></pattern>
    <clipPath id="slabClip"><rect x="0" y="0" width="${l}" height="${w}"/></clipPath>
    <radialGradient id="poolMask"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#000" stop-opacity=".92"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="poolGlow"><stop offset="0" stop-color="#fff4c8" stop-opacity=".3"/><stop offset="1" stop-color="#fff4c8" stop-opacity="0"/></radialGradient>
    <mask id="nightMask" maskUnits="userSpaceOnUse" x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}">
      <rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="#fff"/>
      ${pools().map(p => `<ellipse cx="${p.cx}" cy="${p.cy}" rx="${p.rx}" ry="${p.ry}" transform="rotate(${p.deg} ${p.cx} ${p.cy})" fill="url(#poolMask)"/>`).join('')}
    </mask>
  </defs>
  <rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="url(#grass)"/>
  <rect x=".6" y=".6" width="${l}" height="${w}" fill="rgba(0,0,0,.18)"/>
  <rect x="0" y="0" width="${l}" height="${w}" fill="${color}"/>
  <g clip-path="url(#slabClip)">
    ${courts.map(fillSVG).join('')}
    <g class="cd-logos">${by('logo').map(logoSVG).join('')}</g>
    <g class="cd-lines">${courts.map(linesSVG).join('')}</g>
  </g>
  <g class="x3d">${courts.map(netSVG).join('')}
  ${by('fence').map(fenceSVG).join('')}
  ${by('hoop').map(hoopSVG).join('')}
  ${by('light').map(lightSVG).join('')}
  ${S.hideShade ? '' : by('shade').map(shadeSVG).join('')}</g>`;
  if (S.night) {
    s += `<g class="x3d">`;
    s += `<rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="#060b18" opacity=".82" mask="url(#nightMask)" pointer-events="none"/>`;
    s += pools().map(p => `<ellipse cx="${p.cx}" cy="${p.cy}" rx="${p.rx}" ry="${p.ry}" transform="rotate(${p.deg} ${p.cx} ${p.cy})" fill="url(#poolGlow)" pointer-events="none"/>`).join('');
    s += by('light').map(lightSVG).join('');
    s += `</g>`;
  }
  // dimensions
  const dim = `font-size="${13 / PPF}" font-family="system-ui,sans-serif" font-weight="700" fill="#fff" stroke="rgba(0,0,0,.5)" stroke-width=".35" paint-order="stroke" text-anchor="middle"`;
  s += `<text class="cd-dim" x="${l / 2}" y="${-M + 18 / PPF}" ${dim}>${ftin(l)} long</text><text class="cd-dim" ${dim} transform="translate(${-M + 16 / PPF} ${w / 2}) rotate(-90)">${ftin(w)} wide</text>`;
  // hit layer: large items first so small ones win
  const hits = items.filter(i => i.type !== 'fence' && !(i.type === 'shade' && (S.hideShade || isCourtShade(i)))).map(i => ({ i, b: bbox(i) })).sort((a, b) => b.b[2] * b.b[3] - a.b[2] * a.b[3]);
  s += `<g class="cd-hits">`;
  const mh = 34 / PPF; // keep small things easy to grab with a finger
  s += hits.map(({ i, b }) => { const ew = Math.max(0, mh - b[2]) / 2, eh = Math.max(0, mh - b[3]) / 2; return `<g transform="${xf(i)}"><rect class="hit" data-id="${i.id}" x="${b[0] - ew}" y="${b[1] - eh}" width="${b[2] + 2 * ew}" height="${b[3] + 2 * eh}" fill="transparent"/></g>`; }).join('');
  s += courts.filter(c => c.net && (c.type === 'pickleball' || c.type === 'tennis')).map(c => { const p = netHalf(c), nw = Math.max(1.6, mh); return `<g transform="${xf(c)}"><rect class="hit" data-id="${c.id}" data-h="net" x="${-nw / 2}" y="${-p - .6}" width="${nw}" height="${2 * p + 1.2}" fill="transparent"/></g>`; }).join('');
  if (!S.hideShade) s += items.filter(isCourtShade).map(i => `<g transform="${xf(i)}">${shadePosts(i).map(([x, y]) => `<circle class="hit" data-id="${i.id}" cx="${x}" cy="${y}" r="${Math.max(1.2, mh / 2)}" fill="transparent"/>`).join('')}<rect class="hit" data-id="${i.id}" x="${-i.sl / 2}" y="${-i.sw / 2 - .2}" width="${i.sl}" height="${Math.max(1.4, mh / 2)}" fill="transparent"/></g>`).join('');
  s += by('fence').map(f => `<g transform="${xf(f)}"><rect class="hit" data-id="${f.id}" x="0" y="${-mh / 2}" width="${fenceLen(f)}" height="${mh}" fill="transparent"/>${f.gates.map((g, k) => `<rect class="hit" data-id="${f.id}" data-h="gate" data-g="${k}" x="${g.t}" y="${-mh / 1.6}" width="${g.w}" height="${mh * 1.25}" fill="transparent"/>`).join('')}</g>`).join('');
  const it = items.find(i => i.id === sel);
  if (it) {
    const hs = 10 / PPF;
    if (selNet) {
      const p = netHalf(it);
      s += `<g transform="${xf(it)}" class="cd-sel"><rect x="-.8" y="${-p - .6}" width="1.6" height="${2 * p + 1.2}"/></g>`;
    } else if (it.type === 'fence') {
      s += `<g transform="${xf(it)}" class="cd-sel"><rect x="-.5" y="-.9" width="${fenceLen(it) + 1}" height="1.8"/></g>`;
      s += `<circle class="hit cd-handle" data-id="${it.id}" data-h="p1" cx="${it.x}" cy="${it.y}" r="${hs}"/><circle class="hit cd-handle" data-id="${it.id}" data-h="p2" cx="${it.x2}" cy="${it.y2}" r="${hs}"/>`;
    } else {
      const b = bbox(it);
      s += `<g transform="${xf(it)}" class="cd-sel"><rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"/></g>`;
      if (it.type === 'logo') { // corner: resize; knob on a stem above the top edge: spin it any direction
        const ry = b[1] - Math.max(2, hs * 5);
        s += `<g transform="${xf(it)}"><circle class="hit cd-handle" data-id="${it.id}" data-h="size" cx="${b[0] + b[2]}" cy="${b[1] + b[3]}" r="${hs}"/><line class="cd-rotstem" x1="0" y1="${b[1]}" x2="0" y2="${ry}"/><circle class="hit cd-handle cd-rot" data-id="${it.id}" data-h="spin" cx="0" cy="${ry}" r="${hs * 1.15}"><title>Drag to rotate</title></circle><path class="cd-rotico" d="M${-hs * .5} ${ry - hs * .15}a${hs * .5} ${hs * .5} 0 1 1 ${hs * .15} ${hs * .55}" /></g>`;
      }
    }
  }
  s += `</g>`;
  svg.innerHTML = s;
  $('#cd-lit').textContent = S.night ? (by('light').length ? `About ${litPercent()}% of the slab is well lit` : 'Add a light pole to see coverage') : '';
  $('#cd-night').setAttribute('aria-pressed', S.night); $('#cd-night span').textContent = S.night ? 'Turn lights off' : 'Turn lights on';
  $('#cd-stage').classList.toggle('night', S.night);
  const nc = paintColors();
  $('#cd-colors').innerHTML = nc > 2 ? `<b>${nc} colors.</b> Our standard court is 2 colors; each extra color adds cost.` : `<b>${nc}-color court</b> (our standard).`;
  $('#cd-colors').classList.toggle('warn', nc > 2);
  const cur = S.items.find(i => i.id === sel), tb = $('#cd-ontool');
  tb.hidden = !cur;
  if (cur && selNet) { tb.querySelector('.cd-ontool-name').textContent = 'Net'; tb.querySelectorAll('[data-c],[data-act=rot]').forEach(b => b.hidden = true); $('#cd-onopts').innerHTML = ''; }
  else if (cur) { tb.querySelectorAll('[data-c=xy]').forEach(b => b.hidden = isCourtShade(cur)); const edge = ['hoop', 'light', 'basket'].includes(cur.type) || isCourtShade(cur); tb.querySelector('[data-c=xy]').textContent = edge ? 'Center on its edge' : 'Center'; tb.querySelectorAll('[data-c=x],[data-c=y]').forEach(b => b.hidden = edge); tb.querySelector('[data-act=rot]').hidden = !['basket', 'pickleball', 'tennis', 'foursquare', 'hopscotch', 'shuffle', 'logo'].includes(cur.type) && !(cur.type === 'shade' && !isCourtShade(cur)); tb.querySelector('.cd-ontool-name').textContent = itemName(cur);
    $('#cd-onopts').innerHTML = cur.type === 'light' ? seg('heads', cur.heads, cur.power === 'solar' ? [[1, 'Single'], [2, 'Double']] : [[1, 'Single'], [2, 'Double'], [3, 'Triple']]) : cur.type === 'fence' ? seg('h', cur.h, [[4, '4 ft'], [6, '6 ft'], [8, '8 ft'], [10, '10 ft']]) + `<button type="button" data-act="gate4" title="4 ft walk gate, $600">+ Walk gate</button><button type="button" data-act="gate10" title="10 ft double drive gate, $600">+ Double gate</button>` : ''; }
  const sv = $('#cd-shadevis'); if (sv) { sv.hidden = !by('shade').length; sv.setAttribute('aria-pressed', !S.hideShade); sv.querySelector('span').textContent = S.hideShade ? 'Show shade' : 'Hide shade'; }
  if (!keepPanel) { panel(); syncColors(); } list(); save();
  if (window.CDE) window.CDE.update();
  if (window.CD3 && window.CD3.active) window.CD3.update();
}

/* ---------- panel ---------- */
function swatches(key, val, opts = COLORS, allowNone = false) {
  const custom = !opts.some(o => o[1].toLowerCase() === String(val).toLowerCase()) && val && val !== 'ghost';
  return `<div class="cd-sw" data-key="${key}">${allowNone ? `<button type="button" data-v="" aria-pressed="${!val}" class="none" title="None">None</button>` : ''}${opts.map(([n, c]) => `<button type="button" data-v="${c}" aria-pressed="${String(val).toLowerCase() === c.toLowerCase()}" title="${n}" aria-label="${n}" style="--c:${c === 'ghost' ? 'transparent' : c}" class="${c === 'ghost' ? 'ghost' : ''}">${c === 'ghost' ? 'Ghost' : ''}</button>`).join('')}<label class="cd-custom" title="Pick any color" aria-pressed="${!!custom}"><input type="color" data-key="${key}" value="${custom ? val : '#ffffff'}"><span>Any</span></label></div>`;
}
const seg = (key, val, opts) => `<div class="cd-seg" data-key="${key}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(val) === String(v)}">${t}</button>`).join('')}</div>`;
const row = (label, html) => `<div class="cd-row"><span class="cd-lbl">${label}</span>${html}</div>`;
const itemName = i => i.type === 'shade' ? SHADES[i.kind].name + ' shade' : NAMES[i.type];
const NAMES = { shade: 'Shade structure', pickleball: 'Pickleball court', tennis: 'Tennis court', basket: 'Basketball lines', hoop: 'Basketball hoop', light: 'Light pole', fence: 'Chain link fence', logo: 'Your logo', foursquare: 'Four square', hopscotch: 'Hopscotch', shuffle: 'Shuffleboard' };

function panel() {
  const box = $('#cd-insp'), it = S.items.find(i => i.id === sel);
  if (!it) { box.innerHTML = `<p class="cd-hint">Tap anything on the court to change it. Drag to move it.</p>`; return; }
  if (selNet) { box.innerHTML = `<div class="cd-insp-head"><b>Net</b><span><button type="button" class="cd-mini warn" data-act="del">Delete</button></span></div><p class="cd-hint">Pick the kind of net in "5. Nets". Deleting takes the net off this court; "+ Net" puts it back.</p>`; return; }
  let h = `<div class="cd-insp-head"><b>${itemName(it)}</b><span><button type="button" class="cd-mini" data-act="dup" title="Duplicate">Duplicate</button><button type="button" class="cd-mini warn" data-act="del" title="Delete">Delete</button></span></div>`;
  if (it.type === 'pickleball') {
    const d = pbDims(it), sz = pbSize(it), big = Math.max(S.slab.l, S.slab.w), small = Math.min(S.slab.l, S.slab.w);
    h += row('Court size', seg('pbsize', sz, [...Object.entries(PB_SIZES).map(([k, v]) => [k, v[0]]), ['fit', 'Fit my slab']])
      + `<details class="cd-more cd-pbsize"${sz === 'custom' ? ' open' : ''}><summary>Custom size${sz === 'custom' ? `: ${ftin(d.W)} x ${ftin(d.L)}` : ''}</summary>`
      + `<label class="cd-num">Baseline to baseline <input type="number" min="16" max="44" step=".5" data-key="pl" value="${d.L}"> ft</label>`
      + `<label class="cd-num">Sideline to sideline <input type="number" min="8" max="20" step=".5" data-key="pw" value="${d.W}"> ft</label>`
      + `<label class="cd-num">Kitchen depth (each side) <input type="number" min="3" max="7" step=".5" data-key="nvz" value="${d.K}"> ft</label>`
      + seg('singles', d.singles, [[false, 'Center line'], [true, 'No center line (singles)']]) + `</details>`
      + (big < 60 || small < 30 ? `<small class="cd-note">${sz === 'std' ? 'Your slab is smaller than a full 30 x 60 pickleball slab. "Fit my slab" shrinks the lines to fit, or set your own size under Custom size.' : 'Modified court: smaller than the 20 x 44 standard.'}</small>` : sz !== 'std' ? `<small class="cd-note">Modified court: smaller than the 20 x 44 standard.</small>` : ''));
    h += row('Paint', seg('fill', it.fill, [[true, 'Paint court colors'], [false, 'Lines only']]));
    if (it.fill) h += row('Court color', swatches('color', it.color)) + row('Kitchen color', `<div class="cd-seg" data-key="kitchen"><button type="button" data-v="border" aria-pressed="${it.kitchen === 'border'}">Same as border</button><button type="button" data-v="court" aria-pressed="${it.kitchen === 'court'}">Same as court</button></div><details class="cd-more"${['border', 'court'].includes(it.kitchen) ? '' : ' open'}><summary>Pick a 3rd color (adds cost)</summary>${swatches('kitchen', ['border', 'court'].includes(it.kitchen) ? '' : it.kitchen)}</details>`);
    h += row('Line color', swatches('line', it.line, LINE_COLORS)) + row('Net', seg('net', it.net, [[true, 'Show net'], [false, 'No net']]));
    h += `<div class="cd-btns"><button type="button" class="cd-mini" data-act="rot">Rotate 90°</button></div>`;
  } else if (it.type === 'tennis') {
    h += row('Paint', seg('fill', it.fill, [[true, 'Paint court color'], [false, 'Lines only']]));
    if (it.fill) h += row('Court color', swatches('color', it.color));
    h += row('Line color', swatches('line', it.line, LINE_COLORS)) + row('Net', seg('net', it.net, [[true, 'Show net'], [false, 'No net']]));
    h += `<div class="cd-btns"><button type="button" class="cd-mini" data-act="rot">Rotate 90°</button></div>`;
  } else if (it.type === 'basket') {
    h += row('Line package', seg('pkg', it.pkg, [['basic', 'Basic'], ['middle', 'Middle'], ['top', 'Top']]) + `<small class="cd-note">${PKG[it.pkg]}</small>`);
    h += row('Court', seg('ext', it.ext, [['half', 'Half court'], ['full', 'Full court']]));
    if (it.ext === 'full') h += row('Baseline to baseline', `<label class="cd-num"><input type="number" min="40" max="94" step="1" data-key="len" value="${it.len}"> ft</label>`);
    h += row('Line color', seg('line', it.line, BB_LINES) + `<small class="cd-note">Ghost lines are the court color a few shades lighter.</small>`);
    h += row('Inside the 3-point line', swatches('three', it.three || '', COLORS, true));
    if (it.pkg !== 'basic') h += row('Inside the key', swatches('key', it.key, COLORS, true));
    h += `<div class="cd-btns"><button type="button" class="cd-mini" data-act="rot">Turn 90°</button><button type="button" class="cd-mini" data-act="hoopHere">Add a hoop here</button></div>`;
  } else if (['foursquare', 'hopscotch', 'shuffle'].includes(it.type)) {
    h += row('Line color', swatches('line', it.line, LINE_COLORS));
    h += `<div class="cd-btns"><button type="button" class="cd-mini" data-act="rot">Rotate 90°</button></div>`;
    h += `<p class="cd-hint">${{ foursquare: '16 x 16 ft with four 8 ft squares.', hopscotch: 'About 4 x 16 ft with 2 ft boxes.', shuffle: '52 x 6 ft lane with scoring triangles at both ends.' }[it.type]}</p>`;
  } else if (it.type === 'hoop') {
    h += row('Backboard', seg('bb', it.bb, [[54, '54"'], [60, '60"'], [72, '72"']]));
    h += `<p class="cd-hint">Hoops turn to face the court on their own. Put the pole on a baseline and the rim lands where the lines expect it.</p>`;
  } else if (it.type === 'light') {
    h += row('Fixtures on the pole', seg('heads', it.heads, it.power === 'solar' ? [[1, 'Single'], [2, 'Double']] : [[1, 'Single'], [2, 'Double'], [3, 'Triple']]));
    h += row('Power', seg('power', it.power, [['wired', '150W wired'], ['solar', '100W solar']]));
    const P = LIGHT[it.power];
    h += `<p class="cd-hint"><b>This pole lights about ${(P.sqft * it.heads).toLocaleString()} sq ft</b> (${it.heads} x ${P.sqft.toLocaleString()} sq ft). 16 ft Dominator pole. ${it.power === 'solar' ? 'Each solar light covers about 40 x 50 ft. Solar comes in single or double.' : 'Each 150W light reaches about 30 ft.'} Lights aim straight into the court from the closest edge. Tap "Turn lights on" to see coverage.</p>`;
  } else if (it.type === 'fence') {
    h += row('Height', seg('h', it.h, [[4, '4 ft'], [6, '6 ft'], [8, '8 ft'], [10, '10 ft']]));
    h += row('Color', seg('color', it.color, Object.entries(FENCE_COLORS).map(([k, v]) => [k, v[0]])));
    h += row('Length', `<label class="cd-num"><input type="number" min="2" max="300" step=".5" data-key="flen" value="${Math.round(fenceLen(it) * 2) / 2}"> ft</label>`);
    h += row('Gates', (it.gates.length ? `<ul class="cd-gates">${it.gates.map((g, k) => `<li>${g.w > 6 ? 'Double drive gate' : 'Walk gate'} (${g.w} ft) <button type="button" class="cd-mini warn" data-act="gdel" data-g="${k}">Remove</button></li>`).join('')}</ul>` : '') + `<div class="cd-btns"><button type="button" class="cd-mini" data-act="gate4">+ Walk gate (4 ft)</button><button type="button" class="cd-mini" data-act="gate10">+ Double gate (10 ft)</button></div><small class="cd-note">Drag a gate to slide it along the fence. Drag the round ends to stretch or angle the fence.</small>`);
  } else if (it.type === 'shade') {
    const d = SHADES[it.kind], grp = d.court ? COURT_SHADES : SEAT_SHADES;
    h += row('Style', seg('kind', it.kind, grp.map(k => [k, SHADES[k].name])) + `<small class="cd-note">${d.note}</small>`);
    h += d.court ? row('Height', `<p class="cd-hint"><b>${SHADE_H} ft</b> to the lowest edge of the fabric, so it sits above the light poles.</p>`)
      : row('Height', seg('h', shadeH(it), SEAT_HS.map(v => [v, v + ' ft'])) + `<small class="cd-note">Measured to the lowest edge of the fabric.</small>`);
    if (d.court) h += row('Size', `<p class="cd-hint">${ftin(it.sl)} x ${ftin(it.sw)}. Covers your whole slab and follows its size.</p>`);
    else h += row('Size', `<label class="cd-num">Length <input type="number" min="8" max="40" step="1" data-key="sl" value="${it.sl}"> ft</label><label class="cd-num">Depth <input type="number" min="8" max="40" step="1" data-key="sw" value="${it.sw}"> ft</label>`) + `<div class="cd-btns"><button type="button" class="cd-mini" data-act="rot">Turn 90°</button></div>`;
    h += row(`Fabric color: ${fabricName(it.color)}`, `<div class="cd-sw" data-key="color">${FABRIC.map(([n, c]) => `<button type="button" data-v="${c}" aria-pressed="${it.color.toLowerCase() === c.toLowerCase()}" title="${n}" aria-label="${n}" style="--c:${c}"></button>`).join('')}</div><small class="cd-note">Commercial 95 340 shade fabric. We bring real samples.</small>`);
    h += `<p class="cd-hint cd-shadeprice">${SHADE_PRICE_NOTE}</p>`;
  } else if (it.type === 'logo') {
    h += row('Size', `<input type="range" min="2" max="${Math.max(10, S.slab.l)}" step=".5" data-key="w" value="${it.w}"><small class="cd-note">${ftin(it.w)} wide</small>`);
    h += row('Turn', `<input type="range" min="-180" max="180" step="1" data-key="rot" value="${it.rot}">`);
    h += row('Background', seg('erase', !!it.erase, [[false, 'Keep background'], [true, 'Erase background']]));
  }
  box.innerHTML = h;
}
const SHADE_PRICE_NOTE = 'Shade pricing is added after we walk through your project with you in person.';
function list() {
  const ul = $('#cd-list');
  ul.innerHTML = S.items.length ? S.items.map(i => `<li><button type="button" data-sel="${i.id}" aria-pressed="${i.id === sel}">${itemName(i)}${i.type === 'fence' ? ` · ${i.h} ft, ${Math.round(fenceLen(i))} ft long` : i.type === 'light' ? ` · ${['', 'single', 'double', 'triple'][i.heads]}` : i.type === 'basket' ? ` · ${i.pkg}` : ''}</button></li>`).join('') : '<li class="cd-hint">Nothing added yet.</li>';
}

/* ---------- edits ---------- */
function commit() { hist.push(snap); if (hist.length > 60) hist.shift(); fut.length = 0; snap = JSON.stringify(S); }
let snap = '';
function setProp(it, key, v) {
  if (['fill', 'net', 'erase', 'singles'].includes(key)) v = v === true || v === 'true';
  if (key === 'pbsize') { if (v === 'fit') pbFit(it); else if (PB_SIZES[v]) Object.assign(it, PB_SIZES[v][1]); return; }
  if (key === 'pl' || key === 'pw' || key === 'nvz') { const lim = { pl: [16, 44], pw: [8, 20], nvz: [3, 7] }[key], n = +v; if (!isFinite(n) || n <= 0) return; it[key] = clamp(r2(n), ...lim); if (key === 'pl' && (it.nvz || 7) > it.pl / 2 - 1) it.nvz = Math.max(3, Math.floor(it.pl / 2 - 1)); return; }
  if (['heads', 'bb', 'h', 'len', 'w', 'rot'].includes(key)) v = +v;
  if (key === 'sl' || key === 'sw') { const n = +v; if (!isFinite(n) || n <= 0) return; it[key] = clamp(Math.round(n), 8, 40); return; }
  if (key === 'flen') {
    const L = fenceLen(it) || 1, n = clamp(+v || 1, 2, 300);
    it.x2 = it.x + (it.x2 - it.x) / L * n; it.y2 = it.y + (it.y2 - it.y) / L * n;
    it.gates = it.gates.filter(g => g.t + g.w <= n);
    return;
  }
  if (key === 'power' && v === 'solar' && it.heads > 2) it.heads = 2;
  if (key === 'ext' && v === 'full' && it.ext !== 'full') {
    const [ux, uy] = dir(it.rot);
    const span = ux ? (ux > 0 ? S.slab.l - it.x : it.x) : (uy > 0 ? S.slab.w - it.y : it.y);
    it.len = clamp(Math.round(span), 40, 94);
    it[key] = v;
    const fx = it.x + ux * it.len, fy = it.y + uy * it.len;
    return;
  }
  if (key === 'erase') { it.erase = v; processLogo(it).then(() => { render(); commit(); }); return; }
  it[key] = v;
}
function act(it, a, g) {
  if (a === 'del' && selNet) { it.net = false; selNet = false; return; }
  if (a === 'del') { S.items = S.items.filter(i => i !== it); sel = null; }
  if (a === 'dup' && isCourtShade(it)) { toast('One court cover per court. Pick a different style under Style.'); return; }
  if (a === 'dup') { const c = JSON.parse(JSON.stringify(it)); c.id = nid(); c.x += 3; c.y += 3; if (c.type === 'fence') { c.x2 += 3; c.y2 += 3; } if (c.type === 'logo') logoCache[c.id] = logoCache[it.id]; S.items.push(c); sel = c.id; }
  if (a === 'rot') {
    it.rot = ((it.rot || 0) + 90) % 360;
    if (it.type === 'logo') it.rot = ((it.rot + 540) % 360) - 180; // logos keep -180..180 like the Turn slider
    if (it.type === 'basket') { // move the baseline to the slab edge it now faces, and bring its hoops along
      const { l, w } = S.slab, ox = it.x, oy = it.y, [ux, uy] = dir(it.rot - 90), oLen = it.len;
      const pos = { 0: [0, w / 2], 90: [l / 2, 0], 180: [l, w / 2], 270: [l / 2, w] }[it.rot];
      if (it.ext === 'full') it.len = clamp(Math.round(it.rot % 180 ? w : l), 40, 94);
      const ends = [[ox, oy], ...(it.ext === 'full' ? [[ox + ux * oLen, oy + uy * oLen]] : [])];
      it.x = pos[0]; it.y = pos[1];
      if (it.ext === 'full') { if (it.rot === 0) it.x = (l - it.len) / 2; if (it.rot === 180) it.x = (l + it.len) / 2; if (it.rot === 90) it.y = (w - it.len) / 2; if (it.rot === 270) it.y = (w + it.len) / 2; }
      const [vx, vy] = dir(it.rot), newEnds = [[it.x, it.y], [it.x + vx * it.len, it.y + vy * it.len]];
      ends.forEach(([ex, ey], k) => { const h = S.items.find(q => q.type === 'hoop' && Math.hypot(q.x - ex, q.y - ey) < 6); if (h) { h.x = newEnds[k][0]; h.y = newEnds[k][1]; } });
    }
  }
  if (a === 'hoopHere') { add('hoop', { x: it.x, y: it.y }); }
  if (a === 'gate4' || a === 'gate10') {
    const w = a === 'gate4' ? 4 : 10, L = fenceLen(it);
    if (L < w + 1) { toast('Make the fence longer first.'); return; }
    let t = r2(L / 2 - w / 2);
    for (let k = 0; k < 40 && it.gates.some(q => t < q.t + q.w && t + w > q.t); k++) t = r2((t + w + 1) % (L - w));
    it.gates.push({ t, w });
  }
  if (a === 'gdel') it.gates.splice(+g, 1);
}
$('#cd-insp').addEventListener('click', e => {
  const it = S.items.find(i => i.id === sel); if (!it) return;
  const b = e.target.closest('button'); if (!b) return;
  const grp = b.closest('[data-key]');
  if (b.dataset.act) act(it, b.dataset.act, b.dataset.g);
  else if (grp && b.dataset.v !== undefined) setProp(it, grp.dataset.key, b.dataset.v);
  else return;
  render(); commit();
});
$('#cd-insp').addEventListener('input', e => {
  const it = S.items.find(i => i.id === sel); const k = e.target.dataset.key; if (!it || !k) return;
  setProp(it, k, e.target.value);
  if (e.target.type === 'range' || ['pl', 'pw', 'nvz', 'sl', 'sw'].includes(k)) { renderLight(); } else render();
});
$('#cd-insp').addEventListener('change', e => { if (e.target.dataset.key) { render(); commit(); } });
function renderLight() { // re-render but keep the panel (so a slider stays grabbed)
  render(true);
  const it = S.items.find(i => i.id === sel), n = $('#cd-insp .cd-note');
  if (it && it.type === 'logo' && n) n.textContent = `${ftin(it.w)} wide`;
}
$('#cd-list').addEventListener('click', e => { const b = e.target.closest('[data-sel]'); if (b) { sel = b.dataset.sel; selNet = false; render(); } });

function centerItem(it, how) {
  const { l, w } = S.slab;
  if (it.type === 'fence') { const mx = (it.x + it.x2) / 2, my = (it.y + it.y2) / 2, dx = how !== 'y' ? l / 2 - mx : 0, dy = how !== 'x' ? w / 2 - my : 0; it.x += dx; it.x2 += dx; it.y += dy; it.y2 += dy; return; }
  if (it.type === 'basket') {
    const r = ((it.rot || 0) % 360 + 360) % 360;
    if (r === 0 || r === 180) { it.y = w / 2; if (it.ext === 'full') it.x = r === 0 ? (l - it.len) / 2 : (l + it.len) / 2; }
    else { it.x = l / 2; if (it.ext === 'full') it.y = r === 90 ? (w - it.len) / 2 : (w + it.len) / 2; }
    return;
  }
  if (it.type === 'hoop' || it.type === 'light') { const f = hoopFacing(it); if (f === 0 || f === 180) it.y = w / 2; else it.x = l / 2; return; }
  if (how !== 'y') it.x = l / 2; if (how !== 'x') it.y = w / 2;
}
$('#cd-ontool').addEventListener('click', e => {
  const b = e.target.closest('button'), it = S.items.find(i => i.id === sel); if (!b || !it) return;
  const g = b.closest('[data-key]');
  if (b.dataset.c) centerItem(it, b.dataset.c); else if (b.dataset.act) act(it, b.dataset.act); else if (g && b.dataset.v !== undefined) setProp(it, g.dataset.key, b.dataset.v); else return;
  render(); commit();
});

/* slab */
function syncSlab() {
  $('#cd-L').value = S.slab.l; $('#cd-W').value = S.slab.w;
}
$('#cd-slabform').addEventListener('change', () => {
  S.slab.l = clamp(Math.round(+$('#cd-L').value || 60), 10, 200); S.slab.w = clamp(Math.round(+$('#cd-W').value || 30), 10, 200);
  const shrunk = S.items.filter(i => i.type === 'pickleball' && !pbFits(i));
  shrunk.forEach(pbFit);
  if (shrunk.length) toast(`Full pickleball lines don't fit a ${S.slab.l} x ${S.slab.w} slab, so we shrank them to ${ftin(shrunk[0].pw)} x ${ftin(shrunk[0].pl)}. Tap the court to change the size.`);
  syncSlab(); render(); commit();
});
/* court colors: border, play area, kitchen (applies to every painted court) */
function syncColors() {
  const courts = S.items.filter(i => (i.type === 'pickleball' || i.type === 'tennis') && i.fill), pb = courts.find(i => i.type === 'pickleball');
  let h = row('Border', swatches('border', S.slab.color));
  if (courts.length) {
    h += row('Play area', swatches('play', courts[0].color));
    if (pb) {
      const k = pb.kitchen, std = ['border', 'court'].includes(k);
      h += row('Kitchen', `<div class="cd-seg" data-key="kitchen"><button type="button" data-v="border" aria-pressed="${k === 'border'}">Same as border</button><button type="button" data-v="court" aria-pressed="${k === 'court'}">Same as play area</button></div><details class="cd-more"${std ? '' : ' open'}><summary>Pick a 3rd color (adds cost)</summary>${swatches('kitchen', std ? '' : k)}</details>`);
    }
  }
  const bk = S.items.find(i => i.type === 'basket');
  if (bk) {
    h += row('Inside the 3-point line', swatches('three', bk.three || '', COLORS, true));
    if (bk.pkg !== 'basic') h += row('Inside the key', swatches('key', bk.key || '', COLORS, true));
  }
  if (!courts.length && !bk) h += `<p class="cd-hint">Add pickleball, tennis or basketball lines to pick the court colors.</p>`;
  $('#cd-colorsbox').innerHTML = h;
}
function setColor(key, v) {
  if (key === 'border') S.slab.color = v;
  for (const i of S.items) {
    if (key === 'play' && (i.type === 'pickleball' || i.type === 'tennis') && i.fill) i.color = v;
    if (key === 'kitchen' && i.type === 'pickleball') i.kitchen = v;
    if ((key === 'three' || key === 'key') && i.type === 'basket') i[key] = v;
  }
}
$('#cd-colorsbox').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'), g = b && b.closest('[data-key]'); if (!g) return;
  setColor(g.dataset.key, b.dataset.v); render(); commit();
});
$('#cd-colorsbox').addEventListener('input', e => { if (e.target.type === 'color') { setColor(e.target.dataset.key, e.target.value); render(true); } });
$('#cd-colorsbox').addEventListener('change', e => { if (e.target.type === 'color') { render(); commit(); } });
$('#cd-presets').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="cd-chip" data-p="${k}">${p[0]}<small>${p[1]} x ${p[2]}</small></button>`).join('');
$('#cd-presets').addEventListener('click', e => {
  const b = e.target.closest('[data-p]'); if (!b) return;
  if (S.items.length && !confirmSoft(b)) return;
  const [, L, W, fn] = PRESETS[b.dataset.p];
  const keepColor = S.slab.color, keepProj = S.proj; S = blank(L, W); S.slab.color = keepColor; S.proj = keepProj; fn(S); sel = null; syncSlab(); render(); commit();
});
function confirmSoft(b) { // two-tap confirm instead of a browser dialog
  if (b.dataset.armed) return true;
  b.dataset.armed = 1; const t = b.innerHTML; b.innerHTML = 'Tap again to replace your design';
  setTimeout(() => { delete b.dataset.armed; b.innerHTML = t; }, 2600);
  return false;
}

/* add buttons + the options new items start with */
const ADD = { heads: 1, power: 'wired', h: 6 };
$('.cd-panel').addEventListener('click', e => {
  const b = e.target.closest('[data-add]'); if (!b) return;
  const { l, w } = S.slab; let it;
  switch (b.dataset.add) {
    case 'pickleball': it = add('pickleball', { x: l / 2, y: w / 2, rot: l >= w ? 0 : 90 }); if (!pbFits(it)) { pbFit(it); toast(`Full pickleball lines don't fit this slab, so we shrank them to ${ftin(it.pw)} x ${ftin(it.pl)}. Tap the court to change the size.`); } break;
    case 'tennis': it = add('tennis', { x: l / 2, y: w / 2, rot: l >= w ? 0 : 90 }); break;
    case 'basket': it = addBasket(l >= w ? { x: 0, y: w / 2, rot: 0 } : { x: w / 2, y: 0, rot: 90 }); break;
    case 'hoop': it = add('hoop', { x: 0, y: w / 2 }); break;
    case 'light': {
      const spots = [[l / 2, -2], [l / 4, -2], [3 * l / 4, -2], [l / 2, w + 2], [l / 4, w + 2], [3 * l / 4, w + 2], [-2, w / 2], [l + 2, w / 2]];
      const free = spots.find(([x, y]) => !S.items.some(i => i.type === 'light' && Math.hypot(i.x - x, i.y - y) < 6)) || [l / 2, -2];
      it = add('light', { x: free[0], y: free[1], heads: ADD.heads, power: ADD.power }); break;
    }
    case 'fence': it = add('fence', { x: 0, y: w + 0, x2: Math.min(30, l), y2: w, h: ADD.h }); break;
    case 'fenceall': {
      const pts = [[0, 0], [l, 0], [l, w], [0, w]];
      pts.forEach((p, k) => { const q = pts[(k + 1) % 4]; it = add('fence', { x: p[0], y: p[1], x2: q[0], y2: q[1], h: ADD.h }); });
      it.gates.push({ t: r2(w / 2 - 2), w: 4 });
      break;
    }
    case 'logo': $('#cd-logofile').click(); return;
    case 'net': {
      const courts = S.items.filter(i => i.type === 'pickleball' || i.type === 'tennis');
      if (!courts.length) { toast('Add pickleball or tennis lines first.'); return; }
      it = courts.find(i => !i.net);
      if (!it) { toast('Every court already has a net.'); return; }
      it.net = true; sel = it.id; selNet = true; render(); commit(); return;
    }
    case 'foursquare': case 'hopscotch': it = add(b.dataset.add, { x: l / 2, y: w / 2 }); break;
    case 'shuffle': it = add('shuffle', { x: l / 2, y: w / 2, rot: l >= w ? 0 : 90 }); break;
    default: {
      const kind = (b.dataset.add.match(/^shade:(\w+)$/) || [])[1], d = SHADES[kind]; if (!d) return;
      const last = S.items.filter(i => i.type === 'shade').pop(), color = last ? last.color : '#27314F';
      S.hideShade = false;
      if (d.court) {
        it = S.items.find(isCourtShade);
        if (it) it.kind = kind; else it = add('shade', { kind, color });
        syncShade(it);
        if (S.items.some(i => i.type === 'fence')) toast('Shade posts stand just outside the slab, next to your fence line. We plan both together on site.');
        break;
      }
      // seating shades start just off the slab, along the long side, in the first open spot
      const sl = d.l, sw = d.w, gap = 3, others = S.items.filter(i => i.type === 'shade' && !isCourtShade(i));
      const clear = (x, y) => others.every(i => { const [hx, hy] = shadeExt(i); return Math.abs(i.x - x) >= hx + sl / 2 + 2 || Math.abs(i.y - y) >= hy + sw / 2 + 2; });
      let spot = null; // fill the long side below the slab from the middle out, then the side above, then a second row
      for (const y of [w + gap + sw / 2, -gap - sw / 2, w + 2 * gap + 1.5 * sw + 2, -2 * gap - 1.5 * sw - 2]) {
        for (let k = 0; k <= l + sl && !spot; k++) for (const x of [l / 2 + k, l / 2 - k]) if (!spot && clear(x, y)) spot = [x, y];
        if (spot) break;
      }
      spot = spot || [l / 2, w + gap + sw / 2];
      it = add('shade', { kind, color, x: r2(spot[0]), y: r2(spot[1]), sl, sw, rot: 0 });
    }
  }
  sel = it.id; selNet = false; render(); commit();
  if (matchMedia('(max-width: 900px)').matches) $('#cd-stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* logo upload + background eraser */
$('#cd-logofile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!/^image\//.test(f.type)) { toast('Please pick an image file (PNG, JPG or SVG).'); return; }
  const src = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
  const img = await loadImg(src).catch(() => null);
  if (!img) { toast('That image could not be opened.'); return; }
  const scale = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const it = add('logo', { x: S.slab.l / 2, y: S.slab.w / 2, w: Math.round(Math.min(S.slab.l, S.slab.w) * .4), ar: c.width / c.height, erase: false });
  logoCache[it.id] = { src: c.toDataURL('image/png') };
  sel = it.id; selNet = false; render(); commit();
});
const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
async function processLogo(it) {
  const c0 = logoCache[it.id]; if (!c0) return;
  if (!it.erase) { c0.out = null; return; }
  const img = await loadImg(c0.src), c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width, H = c.height;
  // background = most common color around the border
  const tally = {}; let best = null, bn = 0;
  const at = (i, j) => (j * W + i) * 4;
  const border = []; for (let i = 0; i < W; i++) border.push([i, 0], [i, H - 1]); for (let j = 0; j < H; j++) border.push([0, j], [W - 1, j]);
  for (const [i, j] of border) { const k = at(i, j); if (p[k + 3] < 20) continue; const q = (p[k] >> 4) + ',' + (p[k + 1] >> 4) + ',' + (p[k + 2] >> 4); tally[q] = (tally[q] || 0) + 1; if (tally[q] > bn) { bn = tally[q]; best = [p[k], p[k + 1], p[k + 2]]; } }
  if (!best) { c0.out = null; toast('This logo already has a clear background.'); return; }
  const dist = k => Math.hypot(p[k] - best[0], p[k + 1] - best[1], p[k + 2] - best[2]);
  const T = 60, seen = new Uint8Array(W * H), stack = [];
  for (const [i, j] of border) stack.push(j * W + i);
  while (stack.length) { // flood fill from the edges so the inside of letters stays
    const n = stack.pop(); if (seen[n]) continue; seen[n] = 1;
    const k = n * 4, dd = dist(k);
    if (dd > T * 1.6) continue;
    p[k + 3] = dd < T ? 0 : Math.round(p[k + 3] * (dd - T) / (T * .6));
    if (dd >= T) continue;
    const i = n % W, j = (n / W) | 0;
    if (i > 0) stack.push(n - 1); if (i < W - 1) stack.push(n + 1); if (j > 0) stack.push(n - W); if (j < H - 1) stack.push(n + W);
  }
  x.putImageData(d, 0, 0); c0.out = c.toDataURL('image/png');
}

/* ---------- dragging ---------- */
const svg = $('#cd-svg');
let drag = null;
function pt(e) { const m = svg.getScreenCTM().inverse(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; }
svg.addEventListener('pointerdown', e => {
  const t = e.target.closest('.hit');
  if (!t) { if (sel) { sel = null; selNet = false; render(); } return; }
  e.preventDefault();
  const it = S.items.find(i => i.id === t.dataset.id); if (!it) return;
  const wasNet = selNet; selNet = t.dataset.h === 'net';
  if (selNet) { sel = it.id; render(); return; }
  if (sel !== it.id || wasNet) { sel = it.id; render(); }
  drag = { it, h: t.dataset.h || 'move', g: +t.dataset.g, p0: pt(e), o: JSON.parse(JSON.stringify(it)), moved: false };
  svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const [x, y] = pt(e), dx = x - drag.p0[0], dy = y - drag.p0[1], { it, o, h } = drag;
  if (isCourtShade(it)) return; // the court cover follows the slab
  if (!drag.moved && Math.hypot(dx, dy) < .3) return;
  drag.moved = true;
  const { l, w } = S.slab;
  const cx = v => clamp(v, -M + 1, l + M - 1), cy = v => clamp(v, -M + 1, w + M - 1);
  if (h === 'move') {
    if (it.type === 'fence') {
      const nx = r2(o.x + dx) - o.x, ny = r2(o.y + dy) - o.y;
      it.x = o.x + nx; it.y = o.y + ny; it.x2 = o.x2 + nx; it.y2 = o.y2 + ny;
    } else {
      it.x = r2(cx(o.x + dx)); it.y = r2(cy(o.y + dy));
      if (it.type === 'basket' || it.type === 'hoop') { // snap baselines to slab edges
        if (Math.abs(it.x) < 1.5) it.x = 0; if (Math.abs(it.x - l) < 1.5) it.x = l;
        if (Math.abs(it.y) < 1.5) it.y = 0; if (Math.abs(it.y - w) < 1.5) it.y = w;
      }
    }
  } else if (h === 'p1' || h === 'p2') {
    const ax = h === 'p1' ? o.x2 : o.x, ay = h === 'p1' ? o.y2 : o.y;
    let nx = (h === 'p1' ? o.x : o.x2) + dx, ny = (h === 'p1' ? o.y : o.y2) + dy;
    let ang = Math.atan2(ny - ay, nx - ax), len = Math.max(2, r2(Math.hypot(nx - ax, ny - ay)));
    const q = Math.round(ang / (Math.PI / 4)) * Math.PI / 4; if (Math.abs(ang - q) < .09) ang = q;
    nx = ax + Math.cos(ang) * len; ny = ay + Math.sin(ang) * len;
    // snap to slab corners and edges
    for (const v of [0, l]) if (Math.abs(nx - v) < 1) nx = v;
    for (const v of [0, w]) if (Math.abs(ny - v) < 1) ny = v;
    if (h === 'p1') { it.x = nx; it.y = ny; } else { it.x2 = nx; it.y2 = ny; }
    const L = fenceLen(it); it.gates = o.gates.filter(g => g.t + g.w <= L);
  } else if (h === 'gate') { // slide along any fence; hop to whichever fence is closest
    const g = drag.gate || (drag.gate = it.gates[drag.g]);
    let best = null;
    for (const f of S.items.filter(i => i.type === 'fence')) {
      const L = fenceLen(f); if (L < g.w) continue;
      const ux = (f.x2 - f.x) / L, uy = (f.y2 - f.y) / L;
      const t = clamp((x - f.x) * ux + (y - f.y) * uy, 0, L), d = Math.hypot(f.x + ux * t - x, f.y + uy * t - y);
      if (!best || d < best.d) best = { f, t, L, d };
    }
    if (best) {
      if (best.f !== drag.it) {
        drag.it.gates = drag.it.gates.filter(q => q !== g); best.f.gates.push(g);
        drag.it = best.f; sel = best.f.id;
      }
      g.t = clamp(r2(best.t - g.w / 2), 0, best.L - g.w);
    }
  } else if (h === 'spin') { // angle from the logo's center to the pointer; snaps to every 15 degrees when close
    let deg = Math.atan2(y - it.y, x - it.x) * 180 / Math.PI + 90;
    const q = Math.round(deg / 15) * 15; if (Math.abs(deg - q) < 3) deg = q;
    deg = Math.round(((deg + 540) % 360) - 180); it.rot = deg;
  } else if (h === 'size') {
    const a = -(it.rot || 0) * Math.PI / 180;
    const lx = (x - it.x) * Math.cos(a) - (y - it.y) * Math.sin(a);
    it.w = clamp(r2(lx * 2), 2, Math.max(10, l));
  }
  render(true);
});
const endDrag = () => { if (drag) { if (drag.moved) { render(); commit(); } drag = null; } };
svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea,select')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  const it = S.items.find(i => i.id === sel); if (!it) return;
  const mv = { ArrowLeft: [-.5, 0], ArrowRight: [.5, 0], ArrowUp: [0, -.5], ArrowDown: [0, .5] }[e.key];
  if (mv && isCourtShade(it)) return;
  if (mv) { e.preventDefault(); it.x += mv[0]; it.y += mv[1]; if (it.type === 'fence') { it.x2 += mv[0]; it.y2 += mv[1]; } render(); commit(); }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); act(it, 'del'); render(); commit(); }
});

/* ---------- undo, night, save, share ---------- */
function undo() { if (!hist.length) return; fut.push(snap); snap = hist.pop(); S = JSON.parse(snap); sel = null; syncSlab(); render(); }
function redo() { if (!fut.length) return; hist.push(snap); snap = fut.pop(); S = JSON.parse(snap); sel = null; syncSlab(); render(); }
$('#cd-undo').onclick = undo;
$('#cd-night').onclick = () => { S.night = !S.night; render(); };
if ($('#cd-shadevis')) $('#cd-shadevis').onclick = () => { S.hideShade = !S.hideShade; if (S.hideShade && sel && (S.items.find(i => i.id === sel) || {}).type === 'shade') sel = null; render(); };
$('#cd-reset').onclick = e => { if (!confirmSoft(e.currentTarget)) return; const kp = S.proj; S = blank(); S.proj = kp; sel = null; syncSlab(); render(); commit(); };
function save() {
  try { localStorage.setItem('ace-court-design', JSON.stringify(S)); } catch (e) { }
  try { const L = {}; for (const i of S.items) if (i.type === 'logo' && logoCache[i.id]) L[i.id] = logoCache[i.id].src; localStorage.setItem('ace-court-logos', JSON.stringify(L)); } catch (e) { }
}
const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function shareLink() {
  const lite = JSON.parse(JSON.stringify(S)); lite.items = lite.items.filter(i => i.type !== 'logo'); lite.night = false;
  return location.origin + location.pathname + '#d=' + b64(JSON.stringify(lite));
}
$('#cd-share').onclick = async () => {
  const u = shareLink();
  try { await navigator.clipboard.writeText(u); toast('Link copied. Logos are not included in links.'); } catch (e) { prompt('Copy this link:', u); }
};
function toast(m) { const t = $('#cd-toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3400); }

/* ---------- summary + image ---------- */
function summary() {
  const { l, w, color } = S.slab, it = S.items, nc = paintColors(), out = [`Slab: ${l} x ${w} ft, border color ${colorName(color)}`, `Paint colors: ${nc}${nc > 2 ? ' (more than our standard 2-color court)' : ' (standard)'}`];
  const n = {};
  for (const i of it) {
    n[i.type] = (n[i.type] || 0) + 1; const k = `${NAMES[i.type]} ${n[i.type]}`;
    if (i.type === 'pickleball' || i.type === 'tennis') out.push(`${k}: ${i.type === 'pickleball' && !isStdPB(i) ? (d => `MODIFIED ${ftin(d.W)} x ${ftin(d.L)} lines, ${ftin(d.K)} kitchen${d.singles ? ', no center line (singles)' : ''}, `)(pbDims(i)) : ''}${i.fill ? `court ${colorName(i.color)}${i.type === 'pickleball' ? `, kitchen ${i.kitchen === 'border' ? 'same as border' : i.kitchen === 'court' ? 'same as court' : colorName(i.kitchen)}` : ''}` : 'lines only'}, lines ${colorName(i.line)}${i.net ? ', net' : ''}`);
    if (i.type === 'basket') out.push(`${k}: ${i.ext === 'full' ? `full court (${i.len} ft)` : 'half court'}, ${i.pkg} package, high school lines, lines ${colorName(i.line)}${i.key && i.pkg !== 'basic' ? `, key painted ${colorName(i.key)}` : ''}${i.three ? `, inside 3-point line painted ${colorName(i.three)}` : ''}`);
    if (['foursquare', 'hopscotch', 'shuffle'].includes(i.type)) out.push(`${k}: lines ${colorName(i.line)}`);
    if (i.type === 'hoop') out.push(`${k}: ${i.bb}" backboard`);
    if (i.type === 'light') out.push(`${k}: 16 ft pole, ${i.heads} x ${LIGHT[i.power].label}`);
    if (i.type === 'shade') out.push(`Shade: ${SHADES[i.kind].name}${isCourtShade(i) ? ' over the whole court' : ' for seating'}, ${ftin(i.sl)} x ${ftin(i.sw)}, ${shadeH(i)} ft high, ${fabricName(i.color)} fabric (Commercial 95 340)`);
  }
  const fences = it.filter(i => i.type === 'fence');
  if (fences.length) {
    const by = {}; let gw = 0, gd = 0;
    for (const f of fences) { const key = `${f.h} ft ${FENCE_COLORS[f.color][0].toLowerCase()}`; by[key] = (by[key] || 0) + fenceLen(f); for (const g of f.gates) g.w > 6 ? gd++ : gw++; }
    out.push('Chain link fence: ' + Object.entries(by).map(([k, v]) => `${Math.round(v)} ft of ${k}`).join(', ') + (gw ? `, ${gw} walk gate${gw > 1 ? 's' : ''}` : '') + (gd ? `, ${gd} double gate${gd > 1 ? 's' : ''}` : ''));
  }
  const logos = it.filter(i => i.type === 'logo').length; if (logos) out.push(`Custom logo: ${logos}`);
  if (window.CDE) out.unshift(...window.CDE.projectLines()), out.push('', ...window.CDE.priceLines());
  return out.join('\n');
}
async function pngData(width = 1600) {
  const keepSel = sel, keepNight = S.night; sel = null; render();
  const clone = svg.cloneNode(true); clone.setAttribute('xmlns', NS);
  clone.querySelectorAll('.cd-hits').forEach(n => n.remove());
  const vb = svg.viewBox.baseVal, H = Math.round(width * vb.height / vb.width);
  clone.setAttribute('width', width); clone.setAttribute('height', H);
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  const img = await loadImg(url);
  const foot = 64, c = document.createElement('canvas'); c.width = width; c.height = H + foot;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, width, H);
  x.fillStyle = '#12243F'; x.fillRect(0, H, width, foot);
  x.fillStyle = '#fff'; x.font = '700 26px system-ui, sans-serif'; x.textBaseline = 'middle';
  x.fillText('ACE COATINGS  ·  Court design', 28, H + foot / 2);
  x.textAlign = 'right'; x.font = '500 22px system-ui, sans-serif'; x.fillText(`${S.slab.l} x ${S.slab.w} ft  ·  acecoatingssacramento.com  ·  279-348-2484`, width - 28, H + foot / 2);
  sel = keepSel; S.night = keepNight; render();
  return c.toDataURL('image/png');
}
$('#cd-png').onclick = async () => {
  const d = await pngData(); const a = document.createElement('a'); a.href = d; a.download = 'ace-coatings-court-design.png'; document.body.appendChild(a); a.click(); a.remove();
};

/* ---------- send ---------- */
const dlg = $('#cd-send');
$('#cd-export').onclick = () => { dlg.hidden = false; $('#cd-sum').textContent = summary(); setTimeout(() => $('#cd-name').focus(), 50); dlg.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
$('#cd-cancel').onclick = () => { dlg.hidden = true; };
$('#cd-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.currentTarget, msg = $('#cd-msg'), btn = $('#cd-go');
  const name = f.name.value.trim(), email = f.email.value.trim(), phone = f.phone.value.trim();
  if (!name) return say('Please add your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('Please check your email address.');
  if (phone.replace(/\D/g, '').length < 10) return say('Please add a 10-digit phone number.');
  btn.disabled = true; btn.textContent = 'Sending…'; say('');
  try {
    const png = await pngData(1400);
    const r = await fetch('/api/design', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, phone, company: f.company.value, summary: summary(), link: shareLink(), png, page: location.href.split('#')[0], submitted_at: new Date().toISOString() }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'failed');
    try { window.gtag && (gtag('event', 'generate_lead', { form: 'court_designer' }), gtag('event', 'conversion', { send_to: 'AW-730409131/V7sBCLvul_IYEKvRpNwC', value: 1, currency: 'USD' })); window.fbq && fbq('track', 'Lead'); } catch (er) { }
    f.hidden = true;
    $('#cd-done').hidden = false;
    $('#cd-done-msg').textContent = j.emailed ? `Sent! Your design is on its way to ${email}. We'll reach out soon with a quote.` : `Got it! We have your design and will reach out soon with a quote. Save a copy with the download button.`;
  } catch (er) {
    say('That did not go through. Please try again or call 279-348-2484.');
  } finally { btn.disabled = false; btn.textContent = 'Email my design'; }
  function say(m) { msg.textContent = m; return false; }
});
$('#cd-done-png').onclick = () => $('#cd-png').click();

/* ---------- boot ---------- */
function boot() {
  let loaded = null;
  const m = location.hash.match(/d=([\w-]+)/);
  if (m) { try { loaded = JSON.parse(unb64(m[1])); } catch (e) { } }
  if (!loaded) { try { loaded = JSON.parse(localStorage.getItem('ace-court-design')); const L = JSON.parse(localStorage.getItem('ace-court-logos') || '{}'); for (const k in L) logoCache[k] = { src: L[k] }; } catch (e) { } }
  if (loaded && loaded.slab && Array.isArray(loaded.items)) {
    S = loaded; S.items = S.items.filter(i => NAMES[i.type] && (i.type !== 'logo' || logoCache[i.id]));
    for (const i of S.items) { const n = +String(i.id).slice(1); if (n >= uid) uid = n + 1; }
  } else { S = blank(); PRESETS.combo[3](S); }
  S.night = false; S.hideShade = false; S.proj = Object.assign(PROJ(), S.proj || {}); for (const k of ['turf', 'walk', 'bench', 'drain']) delete S.proj[k];
  S.items = S.items.filter(i => i.type !== 'shade' || SHADES[i.kind]);
  for (const i of S.items) { if (i.type === 'basket') i.arc = 'hs'; if (i.type === 'fence' && !FENCE_COLORS[i.color]) i.color = 'black'; if (i.type === 'basket' && !BB_LINES.some(o => o[0] === i.line)) i.line = '#FFFFFF'; }
  Promise.all(S.items.filter(i => i.type === 'logo' && i.erase).map(processLogo)).then(() => render());
  syncSlab(); render(); snap = JSON.stringify(S);
}
// hooks for the 3D view (designer3d.js)
async function flatTexture(ppf = 24, noLines = false, noLogo = false, only = '') { // only: '.cd-lines' or '.cd-logos' gives just that layer on a clear background // the slab paint only, as a canvas
  const { l, w } = S.slab;
  const clone = svg.cloneNode(true); clone.setAttribute('xmlns', NS);
  clone.querySelectorAll('.cd-hits,.x3d,.cd-dim' + (noLines ? ',.cd-lines' : '') + (noLogo ? ',.cd-logos' : '')).forEach(n => n.remove());
  if (only) { // keep the defs (clip paths) and the path down to that one layer; drop everything else
    let n = clone.querySelector(only);
    if (!n) return document.createElement('canvas');
    for (; n && n !== clone; n = n.parentNode) [...n.parentNode.children].forEach(c => { if (c !== n && c.tagName !== 'defs') c.remove(); });
  }
  const k = Math.min(ppf, 4096 / Math.max(l, w));
  clone.setAttribute('viewBox', `0 0 ${l} ${w}`); clone.setAttribute('width', Math.round(l * k)); clone.setAttribute('height', Math.round(w * k));
  const img = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone)));
  const c = document.createElement('canvas'); c.width = Math.round(l * k); c.height = Math.round(w * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
}
window.CD = { get S() { return S; }, SHADES, SHADE_H, shadeH, SHADE_PRICE_NOTE, shadePosts, isCourtShade, fabricName, netHalf, pbDims, flatTexture, hoopFacing, lightAim, fenceLen, pools, SPREAD, LIGHT, BB, FENCE_COLORS, NAMES, paintColors, render: () => render(), commit: () => commit(), select: id => { sel = id; selNet = false; render(); }, toast: m => toast(m) };
let view3d = false;
$('#cd-3d').onclick = async () => {
  view3d = !view3d; const b = $('#cd-3d');
  b.setAttribute('aria-pressed', view3d); b.querySelector('span').textContent = view3d ? 'Back to 2D' : '3D view';
  $('#cd-stage').classList.toggle('is3d', view3d); $('#cd-views').hidden = !view3d;
  if (view3d) {
    if (!window.CD3) { b.disabled = true; try { await import('/js/designer3d.js'); } catch (e) { toast('3D view could not load on this device.'); view3d = false; $('#cd-stage').classList.remove('is3d'); } b.disabled = false; }
    if (view3d) window.CD3.open($('#cd-3dbox'));
  } else if (window.CD3) window.CD3.close();
};
$('#cd-views').addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b && window.CD3) window.CD3.view(b.dataset.view); });
boot();
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => render(true), 150); });
})();
