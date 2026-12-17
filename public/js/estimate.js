/* Court designer: project choices (build or resurface, concrete type, thickness, surface)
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

const thickOf = p => p.base === 'pt' ? P.ptThick : p.thick; // post-tension is always the standard thickness
function concreteRate(p) { // [lo, hi] per sq ft for the chosen concrete and thickness
  const add = p.base === 'pt' ? 0 : (p.thick - 4) * P.perInch, [lo, hi] = P.concrete[p.base];
  return [lo + add, hi + add];
}
const times = (r, n) => r ? [r[0] * n, r[1] * n] : null;

function breakdown() {
  const S = CD.S, p = S.proj, { l, w } = S.slab, area = l * w, it = S.items, out = [];
  const have = p.have || {};
  const line = (label, r, detail = '', go = 'cdc-proj', hk = '') => out.push({ label, r, detail, go, hk, have: !!(hk && have[hk]) });
  const first = t => (it.find(i => i.type === t) || {}).id;
  if (p.kind === 'build') line(`${thickOf(p)} in ${BASE[p.base].toLowerCase()} slab`, times(concreteRate(p), area), `${area.toLocaleString()} sq ft at ${rate(concreteRate(p))}/sq ft`);
  const cushion = p.surface === 'cushion', surf = cushion ? P.cushion : P.coating;
  line(p.kind !== 'resurface' ? (cushion ? 'Cushion X court surface' : 'Acrylic court coating') + (p.kind === 'coat' ? ' on your new concrete' : '') : `Resurface: clean, prep and ${cushion ? 'Cushion X surface' : 'acrylic recoat'}`, times(surf, area), `${area.toLocaleString()} sq ft at ${rate(surf)}/sq ft`);
  if (p.kind === 'resurface') line('Crack repair', null, 'We check every crack on site');
  const nc = CD.paintColors();
  if (nc > 2) line(`${nc - 2} extra paint color${nc > 3 ? 's' : ''}`, times(P.extraColor, nc - 2), 'Past our standard 2-color court', 'cdc-colors');
  const bb = it.filter(i => i.type === 'basket');
  for (const b of bb) {
    const halves = b.ext === 'full' ? 2 : 1, name = { basic: '3-point and free throw lines', middle: 'half key', top: 'half key with lane markers' }[b.pkg];
    line(`Basketball lines: ${name}`, times(P.basketball[b.pkg], halves), `${halves} half court${halves > 1 ? 's' : ''}`, '#' + b.id);
  }
  const n = t => it.filter(i => i.type === t).length;
  if (n('hoop')) line(`Basketball hoop${n('hoop') > 1 ? 's' : ''}, installed`, times(P.hoop, n('hoop')), `${n('hoop')} x ${rng(P.hoop)}`, '#' + first('hoop'), 'hoop');
  const pbn = it.filter(i => i.type === 'pickleball' && i.net).length, NT = P.pbNets[p.net] || P.pbNets.inground;
  if (pbn) line(`Pickleball net${pbn > 1 ? 's' : ''}: ${NT.name}`, times(NT.price, pbn), `${pbn} x ${rng(NT.price)}`, 'cdc-nets', 'pbnet');
  const tn = it.filter(i => i.type === 'tennis' && i.net).length;
  if (tn) line(`Tennis net${tn > 1 ? 's' : ''}`, times(P.net, tn), `${tn} x ${rng(P.net)}`, '#' + first('tennis'), 'tnet');
  for (const h of [1, 2, 3]) {
    const k = it.filter(i => i.type === 'light' && i.heads === h).length;
    if (k) line(`${['', 'Single', 'Double', 'Triple'][h]} light pole${k > 1 ? 's' : ''}`, times(P.light[h], k), `${k} x ${rng(P.light[h])}`, '#' + it.find(i => i.type === 'light' && i.heads === h).id, 'light' + h);
  }
  const fences = it.filter(i => i.type === 'fence');
  if (fences.length) {
    let lf = 0, wg = 0, dg = 0;
    for (const f of fences) { lf += CD.fenceLen(f) - f.gates.reduce((a, g) => a + g.w, 0); for (const g of f.gates) g.w > 6 ? dg++ : wg++; }
    lf = Math.round(lf);
    const hs = [...new Set(fences.map(f => f.h))].sort((a, b) => a - b).join(' and ');
    line(`Chain link fence, ${hs} ft`, times(P.fence, lf), `${lf} ft at ${rate(P.fence)}/ft`, '#' + fences[0].id, 'fence');
    if (wg) line(`Walk gate${wg > 1 ? 's' : ''}`, times(P.walkGate, wg), `${wg} x ${rng(P.walkGate)}`, '#' + (fences.find(f => f.gates.some(g => g.w <= 6)) || fences[0]).id, 'wgate');
    if (dg) line(`Double drive gate${dg > 1 ? 's' : ''}`, times(P.doubleGate, dg), `${dg} gate${dg > 1 ? 's' : ''}`, '#' + (fences.find(f => f.gates.some(g => g.w > 6)) || fences[0]).id, 'dgate');
  }
  if (n('logo')) line(`Custom logo${n('logo') > 1 ? 's' : ''}`, times(P.logo, n('logo')), 'Starting price, depends on size', '#' + first('logo'));
  for (const t of ['foursquare', 'hopscotch', 'shuffle']) if (n(t)) line(`${CD.NAMES[t]} lines`, times(P.games, n(t)), `${n(t)} x ${rng(P.games)}`, '#' + first(t));
  for (const sh of it.filter(i => i.type === 'shade')) { // no shade prices yet (Jace, 2026-12-17): priced after an in-person walkthrough
    const d = CD.SHADES[sh.kind], pr = (P.shade || {})[sh.kind] || null;
    line(`Shade: ${d.name}${d.court ? ' over the court' : ''}`, pr, `${Math.round(sh.sl)} x ${Math.round(sh.sw)} ft, ${CD.shadeH(sh)} ft high, ${CD.fabricName(sh.color)} fabric`, '#' + sh.id);
    if (!pr) out[out.length - 1].tbd = 'After walkthrough';
  }
  return out;
}
function total(lines) {
  let lo = 0, hi = 0; for (const x of lines) if (x.r && !x.have) { lo += x.r[0]; hi += x.r[1]; }
  const R = P.round || 100;
  return [Math.floor(lo / R) * R, Math.ceil(hi / R) * R];
}

/* ---------- panels ---------- */
function projPanel() {
  const p = CD.S.proj;
  let h = row('Project', seg('kind', p.kind, [['build', 'Build my court'], ['coat', 'Surface my new concrete'], ['resurface', 'Resurface my court']]));
  if (p.kind === 'build') {
    h += row('Concrete', seg('base', p.base, [['reinforced', 'Reinforced (rebar)', rate(P.concrete.reinforced) + '/sq ft'], ['pt', 'Post-tension', rate(P.concrete.pt) + '/sq ft']]) + `<small class="cd-note">${BASE_NOTE[p.base]}</small>`);
    if (p.base === 'pt') h += row('Slab thickness', `<p class="cd-hint">${P.ptThick} in, our standard for post-tension.</p>`);
    else h += row('Slab thickness', seg('thick', p.thick, [4, 5, 6].map(t => [t, `${t} in`, rate(concreteRate({ ...p, thick: t })) + '/sq ft'])));
  } else if (p.kind === 'coat') {
    h += `<p class="cd-hint">Someone else poured your slab and it is ready for color. We prep the fresh concrete and coat it with acrylic and new lines.</p>`;
  } else {
    h += `<p class="cd-hint">We clean, repair cracks and recoat your existing court with fresh acrylic and new lines.</p>`;
  }
  h += row('Surface', seg('surface', p.surface, [['acrylic', 'Acrylic', rate(P.coating) + '/sq ft'], ['cushion', 'Cushion X', rate(P.cushion) + '/sq ft']]) + (p.surface === 'cushion' ? `<small class="cd-note">A cushioned surface with some give, easier on knees and backs.</small>` : ''));
  h += `<button type="button" class="cd-mini cd-watch" data-watch>▶ Watch how we ${p.kind === 'build' ? 'build' : 'surface'} it</button>`;
  $('#cd-proj').innerHTML = h;
}
function estBox() {
  const S = CD.S, lines = breakdown(), [lo, hi] = total(lines), onsite = lines.filter(x => !x.r);
  $('#cd-est').innerHTML = `<div class="cd-est-top"><div><span class="cd-lbl">Your planning range</span><b class="cd-est-num">${money(lo)} – ${money(hi)}</b><small>${{ build: 'New', coat: 'Surfaced', resurface: 'Resurfaced' }[S.proj.kind]} ${S.slab.l} x ${S.slab.w} ft court, installed${lines.some(x => x.tbd) ? '. Shade not included: priced after we walk through your project in person' : ''}</small></div>
    <button type="button" class="btn btn-line cd-est-tog" aria-expanded="false">See the breakdown</button></div>
    <div class="cd-est-body" hidden><ul class="cd-est-list">${lines.map(x => `<li class="${x.have ? 'have' : ''}"><span>${x.label}${x.detail ? `<small>${x.detail}</small>` : ''}${x.hk ? `<label class="cd-have"><input type="checkbox" data-have="${x.hk}"${x.have ? ' checked' : ''}> I already have this (leave it out of my price)</label>` : ''}</span><span class="cd-est-r"><b class="${x.r ? '' : 'tbd'}">${x.have ? 'Already have' : x.r ? rng(x.r) : (x.tbd || 'At site visit')}</b>${x.go ? `<button type="button" class="cd-chg" data-go="${x.go}">Change</button>` : ''}</span></li>`).join('')}</ul>
    <p class="cd-fine">${onsite.some(x => !x.tbd) ? 'Items marked "At site visit" are not in the range yet. ' : ''}${onsite.some(x => x.tbd) ? 'Shade structures are not in the range yet: ' + CD.SHADE_PRICE_NOTE.charAt(0).toLowerCase() + CD.SHADE_PRICE_NOTE.slice(1) + ' ' : ''}This is a planning range, not a quote. We confirm site conditions, access and soil at a free site visit, then send your exact price.</p></div>`;
}
function netsPanel() {
  const p = CD.S.proj, pb = CD.S.items.filter(i => i.type === 'pickleball').length;
  if (!pb) { $('#cd-nets').innerHTML = `<p class="cd-hint">Add pickleball lines to pick your net.</p>`; return; }
  $('#cd-nets').innerHTML = `<div class="cd-netopts" data-pkey="net">${Object.entries(P.pbNets).map(([k, o]) => `<button type="button" data-v="${k}" aria-pressed="${p.net === k}"><b>${o.name}</b><span>${o.note}</span><em>${rng(o.price)}</em></button>`).join('')}</div><small class="cd-note">${pb > 1 ? `Applies to all ${pb} pickleball courts. ` : ''}Tap a net on the court to delete it; "+ Net" adds one back.</small>`;
}
let open = false;
function update() { projPanel(); netsPanel(); estBox(); if (open) toggle(true); if (window.CDB) window.CDB.update(); }
function toggle(v) { open = v; const b = $('#cd-est .cd-est-tog'), body = $('#cd-est .cd-est-body'); body.hidden = !v; b.setAttribute('aria-expanded', v); b.textContent = v ? 'Hide the breakdown' : 'See the breakdown'; }
$('#cd-est').addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.have; if (!k) return;
  const p = CD.S.proj; p.have = Object.assign({}, p.have, { [k]: e.target.checked }); if (!e.target.checked) delete p.have[k];
  CD.render(); CD.commit();
});
$('#cd-est').addEventListener('click', e => {
  if (e.target.closest('.cd-est-tog')) return toggle(!open);
  const c = e.target.closest('[data-go]'); if (!c) return;
  const go = c.dataset.go;
  if (go[0] === '#') { CD.select(go.slice(1)); const ins = $('.cd-inspcard'); (matchMedia('(max-width: 900px)').matches ? $('#cd-stage') : ins).scrollIntoView({ behavior: 'smooth', block: 'center' }); flash(ins); return; }
  const card = document.getElementById(go); if (!card) return;
  card.open = true; card.scrollIntoView({ behavior: 'smooth', block: 'center' }); flash(card);
});
function flash(el) { el.classList.remove('cd-flash'); void el.offsetWidth; el.classList.add('cd-flash'); }

function setP(key, v) {
  const p = CD.S.proj;
  if (key === 'thick') v = +v;
  if (key === 'net') CD.S.items.forEach(i => { if (i.type === 'pickleball') i.net = true; });
  if (p[key] === v) return false;
  p[key] = v; return true;
}
for (const id of ['#cd-proj', '#cd-nets']) {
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
  return [p.kind === 'build' ? `Project: new court, ${thickOf(p)} in ${BASE[p.base].toLowerCase()}, ${p.surface} surface` : p.kind === 'coat' ? `Project: surface new concrete (poured by others), ${p.surface} surface` : `Project: resurface existing court, ${p.surface} surface`];
}
function priceLines() {
  const lines = breakdown(), [lo, hi] = total(lines);
  return [`Planning range: ${money(lo)} - ${money(hi)}`, ...lines.map(x => `  ${x.label}: ${x.have ? 'customer already has this (not in the range)' : x.r ? rng(x.r).replace('–', ' - ') : x.tbd ? 'priced after an in-person walkthrough' : 'at site visit'}${x.detail ? ` (${x.detail})` : ''}`)];
}
window.CDE = { update, thickOf, breakdown, total, projectLines, priceLines, concreteRate, BASE };
update();
})();
