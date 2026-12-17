/* Court designer: "How we build it" walkthrough.
   An isometric cutaway of the customer's own slab size that builds up one layer per step,
   from the grass to their finished colors and lines. Follows the project choices in estimate.js. */
(() => {
'use strict';
const CD = window.CD;
const $ = s => document.querySelector(s);
const svg = $('#cdb-svg'); if (!svg) return;
const C = .866, F = 0.5;
const pt = (x, y, z) => `${((x - y) * C).toFixed(2)},${((x + y) * F - z).toFixed(2)}`;
const poly = (pts, fill, extra = '') => `<polygon points="${pts.map(p => pt(...p)).join(' ')}" fill="${fill}" ${extra}/>`;
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
}
// a box with its three visible faces: top, the +x side and the +y side
function box(x0, x1, y0, y1, z0, z1, col, o = {}) {
  const top = o.top || col;
  return poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top, o.topAttr || '') +
    poly([[x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]], o.side || shade(col, .8)) +
    poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], o.front || shade(col, .66));
}
const seg = (a, b, st, w, extra = '') => `<path d="M${pt(...a)}L${pt(...b)}" stroke="${st}" stroke-width="${w}" fill="none" stroke-linecap="round" ${extra}/>`;
const img = (href, L, W, z, extra = '') => href ? `<image href="${href}" width="${L}" height="${W}" preserveAspectRatio="none" transform="matrix(${C},${F},${-C},${F},0,${-z})" ${extra}/>` : '';

/* ---------- the steps ---------- */
function steps(p) {
  const rebar = p.base === 'reinforced';
  if (p.kind === 'coat') return [
    ['today', 'Your new slab', 'Fresh concrete, poured by your concrete crew. We coat once it has cured, usually about 28 days after the pour.'],
    ['wash', 'Pressure wash', 'We pressure wash the entire court to take off curing compound, dust and dirt.'],
    ['etch', 'Acid etch', 'An acid etch opens up the smooth top of new concrete so the coating can grip it.'],
    ['primer', 'Adhesion promoter', 'A coat of adhesion promoter goes down first, so every layer after it bonds tight to the new slab.'],
    ['resurfacer', 'Acrylic resurfacer', 'A sand-filled acrylic layer fills the pores of the new concrete and gives the color coats an even base.'],
    ...(p.surface === 'cushion' ? [['cushion', 'Cushion layers', 'Rubber-filled acrylic layers give the court some give, so it is easier on knees and backs.']] : []),
    ['color', 'Color coats', 'Your colors go down in textured acrylic coats for grip and long life.'],
    ['lines', 'Lines', 'Every line is taped and hand painted, so the edges stay crisp.'],
    ...logo(),
    ...equip(),
    ...shade(),
  ];
  if (p.kind === 'resurface') return [
    ['today', 'Your court today', 'Faded color, worn lines and a few cracks. The slab underneath is still good, so we recoat instead of rebuild.'],
    ['clean', 'Clean and prep', 'We pressure wash the whole court and scrape off loose paint, dirt and anything growing in the cracks, so the new coating bonds to the slab.'],
    ['cracks', 'Crack repair', 'Cracks get cleaned out and filled. We look at every one on site and pick the repair that holds up to humid summers and heavy rain.'],
    ['resurfacer', 'Acrylic resurfacer', 'A sand-filled acrylic layer smooths out the old surface and gives the color coats an even base.'],
    ...(p.surface === 'cushion' ? [['cushion', 'Cushion layers', 'Rubber-filled acrylic layers give the court some give, so it is easier on knees and backs.']] : []),
    ['color', 'Color coats', 'Your colors go down in textured acrylic coats for grip and long life.'],
    ['lines', 'Lines', 'Every line is taped and hand painted, so the edges stay crisp.'],
    ...logo(),
    ...equip(),
    ...shade(),
  ];
  return [
    ['grass', 'Your yard', `This is the spot for your ${CD.S.slab.l} x ${CD.S.slab.w} ft court. We stake out the corners and check the grade first.`],
    ['dig', 'Excavation', 'An excavator digs out the grass, roots and topsoil so the court sits on solid ground.'],
    ['base', 'Road base', 'A dump truck brings in crushed gravel road base, and a loader spreads it out flat. It gives the slab a firm bed that drains.'],
    ['compact', 'Compaction', 'A roller compacts the road base so it is rock hard and will not settle under the slab later.'],
    ['vapor', 'Vapor barrier', 'Rolls of heavy plastic go down over the base. The plastic keeps ground moisture from pushing up through the concrete, which is what makes court coatings bubble and peel.'],
    rebar ? ['steel', 'Rebar grid', 'A grid of steel rebar sits on chairs so it ends up in the middle of the slab, where it does the most good.']
      : ['steel', 'Post-tension cables', 'Steel cables run both directions across the slab, with anchors at every edge.'],
    ['forms', 'Form boards', 'We frame the pad with boards staked around the edge. They hold the concrete in and set the exact size and height of your court.'],
    ['pour', 'Concrete pour', `We pour ${CDE.thickOf(p)} inches of concrete inside the forms, then float and finish it flat and smooth. The forms come off once it sets.`],
    rebar ? ['cuts', 'Saw cuts', 'Concrete always cracks a little as it shrinks. Saw cuts tell it where to crack, in straight lines, instead of random ones across your court.']
      : ['stress', 'Stressing the cables', 'Once the concrete is strong enough, the cables are pulled tight. That squeezes the whole slab together, so it needs no saw cuts and fights cracking for years.'],
    ['wash', 'Pressure wash', 'Once the slab has cured, we pressure wash the entire court to take off curing compound, dust and dirt.'],
    ...(rebar ? [['fill', 'Crack fill', 'We fill every saw cut joint with crack filler, so the joints stay sealed and do not telegraph through the coating.']] : []),
    ['primer', 'Adhesion promoter', 'A coat of adhesion promoter goes down first, so every layer after it bonds tight to the new slab.'],
    ['resurfacer', 'Acrylic resurfacer', 'A sand-filled acrylic layer fills the pores and gives the color coats an even base.'],
    ...(p.surface === 'cushion' ? [['cushion', 'Cushion layers', 'Rubber-filled acrylic layers give the court some give, so it is easier on knees and backs.']] : []),
    ['color', 'Color coats', 'Your colors go down in textured acrylic coats for grip and long life.'],
    ['lines', 'Lines', 'Every line is taped and hand painted, so the edges stay crisp.' + (equip().length || shade().length ? '' : ' Then it is game time.')],
    ...logo(),
    ...equip(),
    ...shade(),
  ];
}
function logo() { // a logo goes on after the lines
  const n = CD.S.items.filter(i => i.type === 'logo').length;
  return n ? [['logo', n > 1 ? 'Your logos' : 'Your logo', `We paint your logo${n > 1 ? 's' : ''} on by hand, color by color, after the lines are down.`]] : [];
}
function equip() { // last step: whatever equipment they added in the designer
  const it = CD.S.items, n = t => it.some(i => i.type === t), nets = it.some(i => (i.type === 'pickleball' || i.type === 'tennis') && i.net);
  const names = [n('hoop') && 'hoops', nets && 'nets', n('light') && 'lights', n('fence') && 'fencing'].filter(Boolean);
  if (!names.length) return [];
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0];
  return [['equip', 'Equipment', shade().length ? `Next, we install your ${list}.` : `Last, we install your ${list}. Then it is game time.`]];
}
function shade() { // after the equipment: any shade structures they added (Jace, 2026-12-17)
  const sh = CD.S.items.filter(i => i.type === 'shade'); if (!sh.length) return [];
  const court = sh.find(i => CD.SHADES[i.kind].court), seats = sh.filter(i => !CD.SHADES[i.kind].court);
  const what = [court && `the ${CD.SHADES[court.kind].name} over your court, ${CD.SHADE_H} ft up and above the lights`, seats.length && `${seats.length > 1 ? 'the' : 'your'} ${seats.length > 1 ? seats.length + ' seating shades' : CD.SHADES[seats[0].kind].name + ' over your seating'}`].filter(Boolean).join(', plus ');
  return [['shade', sh.length > 1 ? 'Shade structures' : 'Shade structure', `Last, the shade goes up: ${what}. Steel posts are set in concrete footings, then the fabric is stretched tight. Then it is game time.`]];
}

/* ---------- drawing ---------- */
let tex = { color: '', full: '' }, texC = {}, texN = 0, texKey = '', cur = 0, timer = 0, use3d = false;
function draw() {
  const S = CD.S, p = S.proj, L = S.slab.l, W = S.slab.w, mx = Math.max(L, W);
  const list = steps(p), at = Object.fromEntries(list.map(([k], i) => [k, i]));
  if (use3d) { window.CDB3.show({ L, W, p, keys: list.map(x => x[0]), cur, tex: texC, texKey: texN }); caption(list, p); return; }
  const on = k => at[k] !== undefined && cur >= at[k];
  const cls = k => `class="bl${on(k) ? ' on' : ''}"`;
  const m = mx * .2, Pd = mx * .13, G = mx * .2;          // margin, pit depth, ground below the pit (drawn taller than real life so you can see the layers)
  const conc = Pd * (.34 + (CDE.thickOf(p) - 4) * .07), vap = Pd * .03, base = Pd - conc - vap;
  const zb = -Pd + base, zv = zb + vap;                    // top of road base, top of vapor barrier
  const coat = mx * .012;
  let s = '';
  const soil = '#7a5a3c', grass = '#6f9a57';
  // ground around the back of the court (left and back strips) + soil below the pit
  s += box(-m, L, -m, 0, -G - Pd, 0, soil, { top: grass, front: shade(soil, .7) });
  s += box(-m, 0, 0, W, -G - Pd, 0, soil, { top: grass, side: shade(soil, .82) });
  s += box(0, L, 0, W, -G - Pd, -Pd, '#6b4b31');
  if (p.kind === 'build') {
    s += `<g ${cls('base')}>${box(0, L, 0, W, -Pd, zb, '#9b958a', { top: 'url(#cdb-gravel)' })}</g>`;
    // compacted road base: roller stripes on top of the gravel
    const hatch = []; for (let x = 0; x <= L; x += mx / 24) hatch.push(seg([x, 0, zb + .01], [x, W, zb + .01], 'rgba(60,55,45,.35)', mx * .004));
    s += `<g ${cls('compact')}>${hatch.join('')}</g>`;
    s += `<g ${cls('vapor')}>${box(0, L, 0, W, zb, zv, '#cfe3f7', { top: 'rgba(205,228,250,.92)' })}</g>`;
    // steel, drawn on top of the barrier (the concrete covers it later)
    const zs = zv + conc * .45, st = [];
    if (p.base === 'reinforced') {
      const sp = mx / 16;
      for (let x = sp / 2; x < L; x += sp) st.push(seg([x, .3, zs], [x, W - .3, zs], '#8a4b2a', mx * .0045));
      for (let y = sp / 2; y < W; y += sp) st.push(seg([.3, y, zs], [L - .3, y, zs], '#8a4b2a', mx * .0045));
    } else {
      const sp = mx / 11;
      for (let x = sp / 2; x < L; x += sp) st.push(seg([x, 0, zs], [x, W, zs], '#1c2430', mx * .0035));
      for (let y = sp / 2; y < W; y += sp) st.push(seg([0, y, zs], [L, y, zs], '#1c2430', mx * .0035));
      for (let x = sp / 2; x < L; x += sp) st.push(`<circle cx="${pt(x, W, zs).split(',')[0]}" cy="${pt(x, W, zs).split(',')[1]}" r="${mx * .008}" fill="#c8102e"/>`);
      for (let y = sp / 2; y < W; y += sp) st.push(`<circle cx="${pt(L, y, zs).split(',')[0]}" cy="${pt(L, y, zs).split(',')[1]}" r="${mx * .008}" fill="#c8102e"/>`);
    }
    s += `<g ${cls('steel')}>${st.join('')}</g>`;
    s += `<g ${cls('pour')}>${box(0, L, 0, W, zv, 0, '#c9c6bf')}</g>`;
    if (p.base === 'reinforced') {
      const cuts = [], nx = Math.max(1, Math.round(L / 15)), ny = Math.max(1, Math.round(W / 15));
      for (let i = 1; i < nx; i++) cuts.push(seg([L * i / nx, 0, .02], [L * i / nx, W, .02], '#6f6b64', mx * .004));
      for (let j = 1; j < ny; j++) cuts.push(seg([0, W * j / ny, .02], [L, W * j / ny, .02], '#6f6b64', mx * .004));
      s += `<g ${cls('cuts')}>${cuts.join('')}</g>`;
    } else {
      const arrows = [];
      const sp = mx / 11;
      for (let x = sp / 2; x < L; x += sp) arrows.push(seg([x, W, -conc * .55], [x, W + mx * .05, -conc * .55], '#c8102e', mx * .005, 'marker-end="url(#cdb-arrow)"'));
      for (let y = sp / 2; y < W; y += sp) arrows.push(seg([L, y, -conc * .55], [L + mx * .05, y, -conc * .55], '#c8102e', mx * .005, 'marker-end="url(#cdb-arrow)"'));
      s += `<g class="bl${cur === at.stress ? ' on' : ''}">${arrows.join('')}</g>`; // arrows only while we stress
    }
  } else {
    // resurface: the existing slab is already there
    s += box(0, L, 0, W, -Pd, zb, '#9b958a', { top: 'url(#cdb-gravel)' }) + box(0, L, 0, W, zv, 0, '#c9c6bf') + box(0, L, 0, W, zb, zv, '#cfe3f7');
    const worn = cur < at.clean, cracks = p.kind === 'coat' ? [] : crackPaths(L, W);
    s += p.kind === 'coat' ? `<g>${box(0, L, 0, W, 0, coat, '#c9c6bf', { top: worn ? '#c9c6bf' : '#d6d3cc' })}</g>` : `<g>${box(0, L, 0, W, 0, coat, '#7f8b84', { top: '#9aa39d' })}${img(tex.full, L, W, coat, `opacity="${worn ? .45 : .62}"`)}</g>`;
    s += `<g class="crk">${cracks.map(c => seg(c[0], c[1], on('cracks') ? '#e9e6df' : '#2b2a28', mx * (on('cracks') ? .007 : .004))).join('')}</g>`;
  }
  // coating layers stack up on top of the slab
  let z = p.kind !== 'build' ? coat : 0;
  const layer = (k, col, h, top) => { const g = `<g ${cls(k)}>${box(0, L, 0, W, z, z + h, col, { top: top || col })}</g>`; if (on(k)) z += h; return g; };
  s += layer('resurfacer', '#4b4f55', coat);
  if (p.surface === 'cushion') s += layer('cushion', '#2d2f33', coat * 1.6);
  const zc = z;
  s += `<g ${cls('color')}>${box(0, L, 0, W, zc, zc + coat, S.slab.color)}${img(tex.color, L, W, zc + coat)}</g>`;
  s += `<g ${cls('lines')}>${img(tex.full, L, W, zc + (on('color') ? coat : 0))}</g>`;
  // native soil + grass that the excavator takes out
  if (p.kind === 'build') s += `<g class="bl dig${cur >= at.dig ? '' : ' on'}">${box(0, L, 0, W, -Pd, 0, soil, { top: grass })}</g>`;
  const all = [[-m, -m, -G - Pd], [L, -m, 0], [-m, W, -G - Pd], [L, W, -G - Pd], [-m, -m, 0], [L, W, coat * 4]].map(q => pt(...q).split(',').map(Number));
  const xs = all.map(q => q[0]), ys = all.map(q => q[1]), pad = mx * .05;
  const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad - mx * .08, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad + mx * .08];
  svg.setAttribute('viewBox', vb.map(v => v.toFixed(2)).join(' '));
  svg.innerHTML = `<defs><pattern id="cdb-gravel" width="${mx * .02}" height="${mx * .02}" patternUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="#a39d92"/><circle cx="${mx * .005}" cy="${mx * .006}" r="${mx * .003}" fill="#857f74"/><circle cx="${mx * .014}" cy="${mx * .013}" r="${mx * .0035}" fill="#bdb7ab"/></pattern>
    <marker id="cdb-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c8102e"/></marker></defs>${s}`;
  caption(list, p);
}
function caption(list, p) {
  const [, t, d] = list[cur];
  $('#cdb-n').textContent = `Step ${cur + 1} of ${list.length}`;
  $('#cdb-t').textContent = t; $('#cdb-p').textContent = d;
  const tag = $('#cdb-tag'), key = p.kind + cur + t;
  if (tag.dataset.k !== key) { tag.dataset.k = key; tag.querySelector('small').textContent = `Step ${cur + 1}`; tag.querySelector('b').textContent = t; tag.classList.remove('pop'); void tag.offsetWidth; tag.classList.add('pop'); }
  $('#cdb-h').textContent = p.kind === 'build' ? `How we build your ${p.base === 'pt' ? 'post-tension' : 'reinforced'} concrete court` : p.kind === 'coat' ? 'How we surface your new concrete' : 'How we resurface your court';
  $('#cdb-dots').innerHTML = list.map(([, tt], i) => `<li><button type="button" data-i="${i}" aria-current="${i === cur}" title="${tt}"><span>${i + 1}</span>${tt}</button></li>`).join('');
  $('#cdb-prev').disabled = cur === 0; $('#cdb-next').disabled = cur === list.length - 1;
}
function crackPaths(L, W) { // a few fixed cracks for the "before" picture
  const out = [], r = mulberry(7);
  for (let k = 0; k < 4; k++) {
    let x = r() * L, y = r() * W; const a = r() * Math.PI * 2;
    for (let i = 0; i < 5; i++) { const nx = Math.max(0, Math.min(L, x + Math.cos(a + (r() - .5)) * L * .07)), ny = Math.max(0, Math.min(W, y + Math.sin(a + (r() - .5)) * W * .1)); out.push([[x, y, .03], [nx, ny, .03]]); x = nx; y = ny; }
  }
  return out;
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

async function refreshTex() {
  const key = JSON.stringify([CD.S.slab, CD.S.items.filter(i => i.type !== 'light' && i.type !== 'fence' && i.type !== 'hoop')]);
  if (key === texKey) return; texKey = key;
  try {
    const logos = CD.S.items.some(i => i.type === 'logo');
    const [a, b, c] = await Promise.all([CD.flatTexture(8, true, true), CD.flatTexture(16, false, true), logos ? CD.flatTexture(16) : null]);
    tex = { color: a.toDataURL('image/png'), full: b.toDataURL('image/png') }; texC = { color: a, full: b, logo: c }; texN++;
  } catch (e) { tex = { color: '', full: '' }; texC = {}; }
  draw();
}
function go(i) { const n = steps(CD.S.proj).length; cur = Math.max(0, Math.min(n - 1, i)); draw(); }
function stop() { clearInterval(timer); timer = 0; $('#cdb-play').textContent = '▶ Play'; }
function play() {
  stop(); if (cur >= steps(CD.S.proj).length - 1) cur = 0;
  go(cur); $('#cdb-play').textContent = '❚❚ Pause';
  timer = setInterval(() => { if (cur >= steps(CD.S.proj).length - 1) return stop(); go(cur + 1); }, 2600);
}
$('#cdb-prev').onclick = () => { stop(); go(cur - 1); };
$('#cdb-next').onclick = () => { stop(); go(cur + 1); };
$('#cdb-play').onclick = () => timer ? stop() : play();
$('#cdb-dots').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { stop(); go(+b.dataset.i); } });
let lastKind = '';
let deb;
function update() {
  const sig = CD.S.proj.kind + CD.S.proj.base + CD.S.proj.surface;
  if (sig !== lastKind) { lastKind = sig; stop(); cur = 0; }
  cur = Math.min(cur, steps(CD.S.proj).length - 1);
  draw(); clearTimeout(deb); deb = setTimeout(refreshTex, 250);
}
window.CDB = { update, play };
update();
// swap in the 3D scene once it loads; keep the flat drawing if WebGL isn't available
if (window.WebGLRenderingContext) import('/js/buildsteps3d.js').then(() => {
  try { window.CDB3.init($('#cdb-3d')); use3d = true; svg.style.display = 'none'; $('#cdb-3d').style.display = 'block'; draw(); } catch (e) { }
}).catch(() => { });
})();
