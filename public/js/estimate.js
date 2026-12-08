/* Court designer: project choices (build or resurface, concrete type, thickness, surface, extras)
   and the live price range. Prices live in prices.js. Needs designer.js (window.CD). */
(() => {
'use strict';
const CD = window.CD, P = window.ACE_PRICES;
const $ = s => document.querySelector(s);
const money = v => '$' + Math.round(v).toLocaleString('en-US');
const cents = v => '$' + (Math.round(v * 100) % 100 ? v.toFixed(2) : String(Math.round(v)));
const rng = (r, unit = '') => !r ? 'Priced at your site visit' : r[0] === r[1] ? money(r[0]) + unit : (unit ? `${cents(r[0])}–${cents(r[1])}` : `${money(r[0])}–${money(r[1])}`) + unit;
const rate = r => r[0] === r[1] ? cents(r[0]) : `${cents(r[0])}–${cents(r[1])}`;
const seg = (key, val, opts) => `<div class="cd-seg" data-pkey="${key}">${opts.map(([v, t, sub]) => `<button type="button" data-v="${v}" aria-pressed="${String(val) === String(v)}">${t}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>`;
const row = (label, html) => `<div class="cd-row"><span class="cd-lbl">${label}</span>${html}</div>`;
const BASE = { reinforced: 'Reinforced concrete (rebar)', pt: 'Post-tension concrete' };
const BASE_NOTE = {
  reinforced: 'A steel rebar grid inside the slab. Saw cuts control where the concrete cracks.',
  pt: 'Steel cables are pulled tight after the pour, squeezing the slab together. No saw cuts, and the best crack resistance you can get.',
};

function concreteRate(p) { // [lo, hi] per sq ft for the chosen concrete and thickness
  const [lo, hi] = P.concrete[p.base], [a, b] = P.thickness[p.thick] || [0, 1], d = hi - lo;
  return [lo + d * a, lo + d * b];
}
const times = (r, n) => r ? [r[0] * n, r[1] * n] : null;

function breakdown() {
  const S = CD.S, p = S.proj, { l, w } = S.slab, area = l * w, it = S.items, out = [];
  const line = (label, r, detail = '') => out.push({ label, r, detail });
  if (p.kind === 'build') line(`${p.thick} in ${BASE[p.base].toLowerCase()} slab`, times(concreteRate(p), area), `${area.toLocaleString()} sq ft at ${rate(concreteRate(p))}/sq ft`);
  line(p.kind === 'build' ? 'Acrylic court coating' : 'Resurface: clean, prep and acrylic recoat', times(P.coating, area), `${area.toLocaleString()} sq ft at ${rate(P.coating)}/sq ft`);
  if (p.kind === 'resurface') line('Crack repair', null, 'We check every crack on site');
  if (p.surface === 'cushion') line('Cushion system', times(P.cushion, area), `${area.toLocaleString()} sq ft`);
  const nc = CD.paintColors();
  if (nc > 2) line(`${nc - 2} extra paint color${nc > 3 ? 's' : ''}`, times(P.extraColor, nc - 2), 'Past our standard 2-color court');
  const bb = it.filter(i => i.type === 'basket');
  for (const b of bb) {
    const halves = b.ext === 'full' ? 2 : 1, name = { basic: '3-point and free throw lines', middle: 'half key', top: 'half key with lane markers' }[b.pkg];
    line(`Basketball lines: ${name}`, times(P.basketball[b.pkg], halves), `${halves} half court${halves > 1 ? 's' : ''}`);
  }
  const n = t => it.filter(i => i.type === t).length;
  if (n('hoop')) line(`Basketball hoop${n('hoop') > 1 ? 's' : ''}, installed`, times(P.hoop, n('hoop')), `${n('hoop')} x ${rng(P.hoop)}`);
  const nets = it.filter(i => (i.type === 'pickleball' || i.type === 'tennis') && i.net).length;
  if (nets) line(`Net${nets > 1 ? 's' : ''}`, times(P.net, nets), `${nets} x ${rng(P.net)}`);
  for (const h of [1, 2, 3]) {
    const k = it.filter(i => i.type === 'light' && i.heads === h).length;
    if (k) line(`${['', 'Single', 'Double', 'Triple'][h]} light pole${k > 1 ? 's' : ''}`, times(P.light[h], k), `${k} x ${rng(P.light[h])}`);
  }
  const fences = it.filter(i => i.type === 'fence');
  if (fences.length) {
    let lf = 0, wg = 0, dg = 0;
    for (const f of fences) { lf += CD.fenceLen(f) - f.gates.reduce((a, g) => a + g.w, 0); for (const g of f.gates) g.w > 6 ? dg++ : wg++; }
    lf = Math.round(lf);
    const hs = [...new Set(fences.map(f => f.h))].sort((a, b) => a - b).join(' and ');
    line(`Chain link fence, ${hs} ft`, times(P.fence, lf), `${lf} ft at ${rate(P.fence)}/ft`);
    if (wg) line(`Walk gate${wg > 1 ? 's' : ''}`, times(P.walkGate, wg), `${wg} x ${rng(P.walkGate)}`);
    if (dg) line(`Double drive gate${dg > 1 ? 's' : ''}`, times(P.doubleGate, dg), `${dg} gate${dg > 1 ? 's' : ''}`);
  }
  if (n('logo')) line('Custom logo', times(P.logo, n('logo')));
  const games = ['foursquare', 'hopscotch', 'shuffle'].filter(t => n(t)).map(t => CD.NAMES[t].toLowerCase());
  if (games.length) line('Games: ' + games.join(', '), P.games);
  if (p.turf) { const sf = (l + 2 * p.turf) * (w + 2 * p.turf) - area; line(`Turf border, ${p.turf} ft wide`, times(P.turf, sf), `${sf.toLocaleString()} sq ft`); }
  if (p.walk) line(`Concrete walkway, ${p.walk} ft long`, times(P.walkway, p.walk), '4 ft wide');
  if (p.bench) line(`Bench${p.bench > 1 ? 'es' : ''}`, times(P.bench, p.bench), `${p.bench} bench${p.bench > 1 ? 'es' : ''}`);
  if (p.drain) line('Drainage', P.drainage, 'Sized to your yard at the site visit');
  return out;
}
function total(lines) {
  let lo = 0, hi = 0; for (const x of lines) if (x.r) { lo += x.r[0]; hi += x.r[1]; }
  const R = P.round || 100;
  return [Math.floor(lo / R) * R, Math.ceil(hi / R) * R];
}

/* ---------- panels ---------- */
function projPanel() {
  const p = CD.S.proj;
  let h = row('Project', seg('kind', p.kind, [['build', 'New court'], ['resurface', 'Resurface my court']]));
  if (p.kind === 'build') {
    h += row('Concrete', seg('base', p.base, [['reinforced', 'Reinforced (rebar)', rate(P.concrete.reinforced) + '/sq ft'], ['pt', 'Post-tension', rate(P.concrete.pt) + '/sq ft']]) + `<small class="cd-note">${BASE_NOTE[p.base]}</small>`);
    h += row('Slab thickness', seg('thick', p.thick, [4, 5, 6].map(t => [t, `${t} in`, rate(concreteRate({ ...p, thick: t })) + '/sq ft'])));
  } else {
    h += `<p class="cd-hint">We clean, repair cracks and recoat your existing court with fresh acrylic and new lines.</p>`;
  }
  h += row('Surface', seg('surface', p.surface, [['acrylic', 'Acrylic', rate(P.coating) + '/sq ft'], ['cushion', 'Cushion', P.cushion ? '+' + rate(P.cushion) + '/sq ft' : 'Softer on joints']]));
  if (p.kind === 'build') h += `<button type="button" class="cd-mini cd-watch" data-watch>▶ Watch how we build it</button>`;
  $('#cd-proj').innerHTML = h;
}
function extrasPanel() {
  const p = CD.S.proj;
  let h = row('Turf around the court', seg('turf', p.turf, [[0, 'None'], [3, '3 ft'], [5, '5 ft'], [10, '10 ft']]));
  h += row('Concrete walkway (4 ft wide)', `<label class="cd-num"><input type="number" min="0" max="300" step="1" data-pkey="walk" value="${p.walk || ''}" placeholder="0"> ft long</label>`);
  h += row('Benches', seg('bench', p.bench, [[0, 'None'], [1, '1'], [2, '2'], [3, '3'], [4, '4']]));
  h += row('Drainage', seg('drain', p.drain, [[false, 'Not needed'], [true, 'Add drainage']]) + `<small class="cd-note">If water pools in your yard after a storm, add it and we'll size it on site.</small>`);
  $('#cd-extras').innerHTML = h;
}
function estBox() {
  const S = CD.S, lines = breakdown(), [lo, hi] = total(lines), onsite = lines.filter(x => !x.r);
  $('#cd-est').innerHTML = `<div class="cd-est-top"><div><span class="cd-lbl">Your planning range</span><b class="cd-est-num">${money(lo)} – ${money(hi)}</b><small>${S.proj.kind === 'build' ? 'New' : 'Resurfaced'} ${S.slab.l} x ${S.slab.w} ft court, installed</small></div>
    <button type="button" class="btn btn-line cd-est-tog" aria-expanded="false">See the breakdown</button></div>
    <div class="cd-est-body" hidden><ul class="cd-est-list">${lines.map(x => `<li><span>${x.label}${x.detail ? `<small>${x.detail}</small>` : ''}</span><b class="${x.r ? '' : 'tbd'}">${x.r ? rng(x.r) : 'At site visit'}</b></li>`).join('')}</ul>
    <p class="cd-fine">${onsite.length ? 'Items marked "At site visit" are not in the range yet. ' : ''}This is a planning range, not a quote. We confirm site conditions, access and soil at a free site visit, then send your exact price.</p></div>`;
}
let open = false;
function update() { projPanel(); extrasPanel(); estBox(); if (open) toggle(true); if (window.CDB) window.CDB.update(); }
function toggle(v) { open = v; const b = $('#cd-est .cd-est-tog'), body = $('#cd-est .cd-est-body'); body.hidden = !v; b.setAttribute('aria-expanded', v); b.textContent = v ? 'Hide the breakdown' : 'See the breakdown'; }
$('#cd-est').addEventListener('click', e => { if (e.target.closest('.cd-est-tog')) toggle(!open); });

function setP(key, v) {
  const p = CD.S.proj;
  if (key === 'drain') v = v === true || v === 'true';
  else if (['thick', 'turf', 'bench', 'walk'].includes(key)) v = Math.max(0, Math.min(300, Math.round(+v || 0)));
  if (p[key] === v) return false;
  p[key] = v; return true;
}
for (const id of ['#cd-proj', '#cd-extras']) {
  const el = $(id);
  el.addEventListener('click', e => {
    if (e.target.closest('[data-watch]')) { document.getElementById('cd-build').scrollIntoView({ behavior: 'smooth', block: 'start' }); if (window.CDB) window.CDB.play(); return; }
    const b = e.target.closest('button[data-v]'), g = b && b.closest('[data-pkey]'); if (!g) return;
    if (setP(g.dataset.pkey, b.dataset.v)) { CD.render(); CD.commit(); }
  });
  el.addEventListener('change', e => { const k = e.target.dataset.pkey; if (k && setP(k, e.target.value)) { CD.render(); CD.commit(); } });
}

function projectLines() {
  const p = CD.S.proj;
  return [p.kind === 'build' ? `Project: new court, ${p.thick} in ${BASE[p.base].toLowerCase()}, ${p.surface} surface` : `Project: resurface existing court, ${p.surface} surface`];
}
function priceLines() {
  const lines = breakdown(), [lo, hi] = total(lines);
  return [`Planning range: ${money(lo)} - ${money(hi)}`, ...lines.map(x => `  ${x.label}: ${x.r ? rng(x.r).replace('–', ' - ') : 'at site visit'}${x.detail ? ` (${x.detail})` : ''}`)];
}
window.CDE = { update, breakdown, total, projectLines, priceLines, concreteRate, BASE };
update();
})();
