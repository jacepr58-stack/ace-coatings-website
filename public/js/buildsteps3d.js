// "How we build it" in 3D: the customer's court in a real yard, seen from an angle.
// Each step drops its layer into the dig. Loaded by buildsteps.js; falls back to the flat drawing if WebGL fails.
// World units are feet. x runs along the court length, z along its width, y is up. Layers are drawn thicker than real life.
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';

const CD = window.CD;
let renderer, scene, camera, controls, box, world, raf = 0, visible = true, sig = '', groups = {}, anims = [], roller = null, cur = -1, keys = [];
const clock = new THREE.Clock();

/* ---------- textures ---------- */
function noiseTex(base, spots, n, rep, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) {
    const [col, r] = spots[i % spots.length];
    x.fillStyle = col; x.globalAlpha = .35 + Math.random() * .5;
    x.beginPath(); x.arc(Math.random() * size, Math.random() * size, r * (.5 + Math.random()), 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rep, rep); t.anisotropy = 8;
  return t;
}
function grassTex(rep) {
  const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
  const x = c.getContext('2d'); x.fillStyle = '#5f8f45'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 2600; i++) {
    const g = 90 + Math.random() * 70 | 0;
    x.strokeStyle = `rgba(${40 + Math.random() * 40 | 0},${g + 40},${30 + Math.random() * 30 | 0},.55)`;
    x.lineWidth = 1 + Math.random(); const px = Math.random() * s, py = Math.random() * s;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - .5) * 3, py - 3 - Math.random() * 5); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rep, rep); t.anisotropy = 8;
  return t;
}
const M = (o) => new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, ...o });

/* ---------- setup ---------- */
function init(el) {
  box = el;
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256; const sx = sky.getContext('2d'), gr = sx.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#7fb0e0'); gr.addColorStop(.6, '#c4dcf2'); gr.addColorStop(1, '#e3edf6'); sx.fillStyle = gr; sx.fillRect(0, 0, 2, 256);
  scene.background = new THREE.CanvasTexture(sky); scene.background.colorSpace = THREE.SRGBColorSpace;
  camera = new THREE.PerspectiveCamera(38, 1, .5, 3000);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false;
  controls.minPolarAngle = THREE.MathUtils.degToRad(18); controls.maxPolarAngle = THREE.MathUtils.degToRad(72);
  scene.add(new THREE.HemisphereLight(0xe8f1ff, 0x5a6b45, 1.25));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4); sun.position.set(-80, 140, 60); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; scene.add(sun); scene.add(sun.target);
  scene.userData.sun = sun;
  new ResizeObserver(size).observe(el); size();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) loop(); }, { rootMargin: '100px' }).observe(el);
  loop();
}
function size() {
  const w = box.clientWidth || 800, h = box.clientHeight || 500;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
function loop() {
  if (!visible) { raf = 0; return; }
  raf = requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), .05), now = performance.now();
  anims = anims.filter(a => { const t = Math.min(1, (now - a.t0) / a.dur); a.step(1 - Math.pow(1 - t, 3)); return t < 1; });
  if (roller && roller.visible) { roller.userData.t += dt * .35; const u = roller.userData, p = (Math.sin(u.t) + 1) / 2; roller.position.x = -u.L / 2 + u.r + p * (u.L - 2 * u.r); roller.userData.drum.rotation.z = -roller.position.x / u.r; }
  controls.update(); renderer.render(scene, camera);
}

/* ---------- the scene for one design ---------- */
function build(st) {
  if (world) { scene.remove(world); world.traverse(o => { o.geometry && o.geometry.dispose(); o.material && [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose(); }); }); }
  world = new THREE.Group(); scene.add(world); groups = {}; anims = []; roller = null; delete scene.userData.worn; delete scene.userData.floorM; delete scene.userData.baseM;
  const { L, W, p, tex } = st, mx = Math.max(L, W), build = p.kind === 'build';
  const D = Math.max(2.2, mx * .055), G = D * 2.2, edge = mx * 1.6;   // dig depth (exaggerated), ground thickness, yard size around the court
  const thick = window.CDE ? CDE.thickOf(p) : 5;
  const conc = D * (.42 + (thick - 4) * .06), vap = .08, base = D - conc - vap, coat = Math.max(.1, mx * .0022);
  const yb = -D + base, yv = yb + vap;
  const grassT = grassTex(edge / 6), soil = noiseTex('#7a583a', [['#5e4128', 3], ['#94704c', 2]], 900, 1), soilDark = noiseTex('#5d4129', [['#46301d', 3], ['#6d4d31', 2]], 900, 1);
  const grassM = M({ map: grassT }), soilM = M({ map: soil, color: 0xffffff });
  const add = (g, k) => { (groups[k] = groups[k] || new THREE.Group()).add(g); };
  const mesh = (geo, mat, x, y, z, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
  const slab = (h, mat, y) => mesh(new THREE.BoxGeometry(L, h, W), mat, 0, y + h / 2, 0);

  // yard: one lawn with a court-sized hole in it, and soil walls around the dig
  const lawn = new THREE.Shape([new THREE.Vector2(-L / 2 - edge, -W / 2 - edge), new THREE.Vector2(L / 2 + edge, -W / 2 - edge), new THREE.Vector2(L / 2 + edge, W / 2 + edge), new THREE.Vector2(-L / 2 - edge, W / 2 + edge)]);
  lawn.holes.push(new THREE.Path([new THREE.Vector2(-L / 2, -W / 2), new THREE.Vector2(-L / 2, W / 2), new THREE.Vector2(L / 2, W / 2), new THREE.Vector2(L / 2, -W / 2)]));
  const lg = new THREE.ShapeGeometry(lawn); const uv = lg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 6, uv.getY(i) / 6);
  grassT.repeat.set(1, 1); const lm = new THREE.Mesh(lg, grassM); lm.rotation.x = -Math.PI / 2; lm.receiveShadow = true; world.add(lm);
  const wt = .5;
  for (const [x, z, sx, sz] of [[-L / 2 - wt / 2, 0, wt, W + 2 * wt], [L / 2 + wt / 2, 0, wt, W + 2 * wt], [0, -W / 2 - wt / 2, L, wt], [0, W / 2 + wt / 2, L, wt]]) world.add(mesh(new THREE.BoxGeometry(sx, G, sz), soilM, x, -G / 2 - .01, z, false));
  // floor of the dig
  const floorM = M({ map: soilDark.clone(), color: 0xffffff }); floorM.map.needsUpdate = true;
  world.add(mesh(new THREE.BoxGeometry(L, G - D, W), [soilM, soilM, floorM, soilM, soilM, soilM], 0, -D - (G - D) / 2, 0, false));
  scene.userData.floorM = floorM;
  // a house-height backdrop: a few soft trees so the yard doesn't float
  const treeM = M({ color: 0x3f6b35 }), trunkM = M({ color: 0x6b4a2e });
  const trees = [[-L / 2 - mx * .3, -W / 2 - mx * .35, 1], [-L / 2 - mx * .05, -W / 2 - mx * .55, .8], [L / 2 * .2, -W / 2 - mx * .5, 1.1], [L / 2 + mx * .15, -W / 2 - mx * .4, .9], [L / 2 + mx * .45, -W / 2 - mx * .05, 1], [-L / 2 - mx * .5, W / 2 * .1, .85], [-L / 2 - mx * .4, W / 2 + mx * .25, 1]];
  for (const [x, z, k] of trees) { const s = mx * .13 * k; world.add(mesh(new THREE.CylinderGeometry(s * .12, s * .16, s * 1.2, 8), trunkM, x, s * .6, z)); world.add(mesh(new THREE.SphereGeometry(s * .75, 14, 10), treeM, x, s * 1.75, z)); }

  if (build) {
    // grass + topsoil that comes out
    const pg = grassT.clone(); pg.repeat.set(L / 6, W / 6); pg.needsUpdate = true;
    const plug = new THREE.Group(); plug.add(mesh(new THREE.BoxGeometry(L, D, W), [soilM, soilM, M({ map: pg }), soilM, soilM, soilM], 0, -D / 2, 0));
    add(plug, 'grass');
    // compaction: a drum roller works the floor
    roller = new THREE.Group(); const r = Math.max(1.2, mx * .025);
    const drum = mesh(new THREE.CylinderGeometry(r, r, Math.min(W * .3, r * 3.2), 24), M({ color: 0x2b2f35, metalness: .5, roughness: .45 }), 0, 0, 0); drum.rotation.x = Math.PI / 2;
    const dg = new THREE.Group(); dg.add(drum); roller.add(dg);
    roller.add(mesh(new THREE.BoxGeometry(r * 2.6, r * 1.3, r * 2.2), M({ color: 0xF2C230, roughness: .6 }), r * 2.2, r * .35, 0));
    roller.add(mesh(new THREE.BoxGeometry(r * .9, r * .9, r * 1.6), M({ color: 0x1b1f24 }), r * 2.4, r * 1.4, 0));
    roller.position.set(-L / 2 + r, -D + base + r, 0); roller.userData = { t: 0, L, r, drum: dg }; roller.visible = false; world.add(roller);
    const baseM = M({ map: noiseTex('#a7a095', [['#7f786c', 2.5], ['#c9c3b6', 2], ['#8e877b', 1.5]], 2600, Math.max(1, mx / 12)) });
    add(slab(base, baseM, -D), 'base'); scene.userData.baseM = baseM;
    add(slab(vap, new THREE.MeshPhysicalMaterial({ color: 0xd6e8fb, roughness: .2, transmission: 0, transparent: true, opacity: .85, clearcoat: 1 }), yb), 'vapor');
    // steel
    const steel = new THREE.Group(), ys = yv + conc * .45;
    if (p.base === 'reinforced') {
      const sp = mx / 16, rm = M({ color: 0x8a4b2a, metalness: .6, roughness: .55 }), rr = Math.max(.07, mx * .0016);
      for (let x = -L / 2 + sp / 2; x < L / 2; x += sp) { const c = mesh(new THREE.CylinderGeometry(rr, rr, W - .6, 6), rm, x, ys, 0); c.rotation.x = Math.PI / 2; steel.add(c); }
      for (let z = -W / 2 + sp / 2; z < W / 2; z += sp) { const c = mesh(new THREE.CylinderGeometry(rr, rr, L - .6, 6), rm, 0, ys + rr * 2, z); c.rotation.z = Math.PI / 2; steel.add(c); }
    } else {
      const sp = mx / 11, tm = M({ color: 0x1c2430, metalness: .3, roughness: .4 }), am = M({ color: 0xc8102e, metalness: .4, roughness: .5 }), rr = Math.max(.09, mx * .002);
      for (let x = -L / 2 + sp / 2; x < L / 2; x += sp) { const c = mesh(new THREE.CylinderGeometry(rr, rr, W, 6), tm, x, ys, 0); c.rotation.x = Math.PI / 2; steel.add(c); for (const s of [-1, 1]) steel.add(mesh(new THREE.BoxGeometry(rr * 6, rr * 6, rr * 2), am, x, ys, s * W / 2)); }
      for (let z = -W / 2 + sp / 2; z < W / 2; z += sp) { const c = mesh(new THREE.CylinderGeometry(rr, rr, L, 6), tm, 0, ys + rr * 2, z); c.rotation.z = Math.PI / 2; steel.add(c); for (const s of [-1, 1]) steel.add(mesh(new THREE.BoxGeometry(rr * 2, rr * 6, rr * 6), am, s * L / 2, ys + rr * 2, z)); }
    }
    add(steel, 'steel');
    // concrete: rises up as it's poured
    const concM = M({ map: noiseTex('#c8c5bd', [['#b5b1a8', 2], ['#d6d3cc', 1.5]], 1800, Math.max(1, mx / 15)), roughness: .9 });
    const pour = new THREE.Group(); const cm = slab(conc, concM, 0); cm.position.y = conc / 2; pour.add(cm); pour.position.y = yv; pour.userData.grow = true;
    add(pour, 'pour');
    if (p.base === 'reinforced') {
      const cuts = new THREE.Group(), cmat = M({ color: 0x55524c }), nx = Math.max(1, Math.round(L / 15)), nz = Math.max(1, Math.round(W / 15));
      for (let i = 1; i < nx; i++) cuts.add(mesh(new THREE.BoxGeometry(.14, .03, W), cmat, -L / 2 + L * i / nx, .015, 0, false));
      for (let j = 1; j < nz; j++) cuts.add(mesh(new THREE.BoxGeometry(L, .03, .14), cmat, 0, .015, -W / 2 + W * j / nz, false));
      add(cuts, 'cuts');
    } else {
      const jacks = new THREE.Group(), jm = M({ color: 0xc8102e, metalness: .3 }), sp = mx / 11, s = Math.max(.35, mx * .008);
      for (let x = -L / 2 + sp / 2; x < L / 2; x += sp) { const c = mesh(new THREE.ConeGeometry(s, s * 2.4, 10), jm, x, s * 1.1, W / 2 + s * 1.6); c.rotation.x = Math.PI / 2; jacks.add(c); }
      for (let z = -W / 2 + sp / 2; z < W / 2; z += sp) { const c = mesh(new THREE.ConeGeometry(s, s * 2.4, 10), jm, L / 2 + s * 1.6, s * 1.1, z); c.rotation.z = -Math.PI / 2; jacks.add(c); }
      jacks.userData.only = true; add(jacks, 'stress');
    }
  } else {
    // resurface: the old court is already there
    world.add(slab(base, M({ color: 0xa7a095 }), -D)); world.add(slab(vap, M({ color: 0xd6e8fb }), yb));
    world.add(slab(conc, M({ color: 0xc8c5bd }), yv));
    const worn = new THREE.Group(), fresh = p.kind === 'coat';
    if (fresh) { // brand-new slab: plain clean concrete, no old paint or cracks
      const wornM = M({ color: 0xc4c1b9, roughness: .95 }), crackM = M({ color: 0xc4c1b9 });
      worn.add(slab(coat, wornM, 0)); world.add(worn);
      scene.userData.worn = { wornM, crackM, worn, fresh };
    } else {
    const wornM = M({ map: tex.full ? texOf(tex.full) : null, color: 0xb8bdb5, transparent: true, opacity: .75 });
    worn.add(slab(coat, wornM, 0));
    const crackM = M({ color: 0x2b2a28 }), rnd = mulberry(7), cracks = new THREE.Group();
    for (let k = 0; k < 5; k++) { let x = (rnd() - .5) * L * .8, z = (rnd() - .5) * W * .8; const a0 = rnd() * 6.28; for (let i = 0; i < 6; i++) { const a = a0 + (rnd() - .5), len = mx * .05, nx = x + Math.cos(a) * len, nz = z + Math.sin(a) * len; if (Math.abs(nx) > L / 2 - 1 || Math.abs(nz) > W / 2 - 1) break; const c = mesh(new THREE.BoxGeometry(len, .04, .12), crackM, (x + nx) / 2, coat + .02, (z + nz) / 2, false); c.rotation.y = -a; cracks.add(c); x = nx; z = nz; } }
    worn.add(cracks); world.add(worn);
    scene.userData.worn = { wornM, crackM, worn };
    }
  }
  // coating layers
  let y = build ? 0 : coat;
  if (p.kind === 'coat') { add(slab(coat * .5, M({ color: 0xd4e4ee, transparent: true, opacity: .7, roughness: .3 }), y), 'primer'); y += coat * .5; }
  add(slab(coat, M({ color: 0x45494f, roughness: 1 }), y), 'resurfacer'); y += coat;
  if (p.surface === 'cushion') { add(slab(coat * 1.6, M({ color: 0x26282c, roughness: 1 }), y), 'cushion'); y += coat * 1.6; }
  const side = M({ color: new THREE.Color(CD.S.slab.color) });
  const colorTop = M({ map: tex.color ? texOf(tex.color) : null, color: tex.color ? 0xffffff : new THREE.Color(CD.S.slab.color), roughness: .85 });
  add(mesh(new THREE.BoxGeometry(L, coat, W), [side, side, colorTop, side, side, side], 0, y + coat / 2, 0), 'color');
  const linesTop = M({ map: tex.full ? texOf(tex.full) : null, transparent: true, roughness: .85 });
  const lp = mesh(new THREE.PlaneGeometry(L, W), linesTop, 0, y + coat + .01, 0, false); lp.rotation.x = -Math.PI / 2; add(lp, 'lines');
  equipment(add, mesh, L, W, y + coat);

  for (const [k, g] of Object.entries(groups)) { g.visible = false; g.userData.base = g.position.y; world.add(g); }
  // light and camera fit to this court
  const sun = scene.userData.sun, sc = sun.shadow.camera, ext = mx * 1.2;
  sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 1; sc.far = 600; sc.updateProjectionMatrix();
  scene.fog = new THREE.Fog(0xcfe2f3, mx * 1.6, mx * 4.2);
  camera.position.set(L * .2 + mx * .15, mx * .6, W * .5 + mx * .82);
  controls.target.set(0, -D * .4, 0); controls.minDistance = mx * .35; controls.maxDistance = mx * 2; controls.update();
}
function texOf(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- stepping ---------- */
function drop(g) {
  g.visible = true;
  if (g.userData.grow) { const m = g.children[0], h = m.geometry.parameters.height; anims.push({ t0: performance.now(), dur: 1400, step: e => { m.scale.y = Math.max(.01, e); m.position.y = h * e / 2; } }); return; }
  const y0 = g.userData.base, lift = 6;
  anims.push({ t0: performance.now(), dur: 900, step: e => { g.position.y = y0 + lift * (1 - e); } });
}
function show(st) {
  const eq = CD.S.items.filter(i => ['hoop', 'light', 'fence', 'pickleball', 'tennis'].includes(i.type)).map(i => [i.type, i.x, i.y, i.x2, i.y2, i.rot, i.net, i.heads, i.h, i.bb, (i.gates || []).length]);
  const s = JSON.stringify([st.L, st.W, st.p.kind, st.p.base, st.p.thick, st.p.surface, st.texKey, eq]);
  if (s !== sig) { sig = s; build(st); cur = -1; }
  const at = Object.fromEntries(st.keys.map((k, i) => [k, i])), prev = cur; cur = st.cur; keys = st.keys;
  for (const [k, g] of Object.entries(groups)) {
    const i = at[k];
    if (k === 'grass') {
      const keep = cur < at.dig;
      if (keep) { g.visible = true; g.position.y = 0; }
      else if (g.visible && prev >= 0 && prev < at.dig) anims.push({ t0: performance.now(), dur: 1000, step: e => { g.position.y = e * 10; if (e >= 1) g.visible = false; } });
      else g.visible = false;
      continue;
    }
    if (i === undefined) { g.visible = false; continue; }
    const on = g.userData.only ? cur === i : cur >= i;
    if (on && !g.visible) { if (cur === i && prev !== -1) drop(g); else { g.visible = true; g.position.y = g.userData.base; if (g.userData.grow) { g.children[0].scale.y = 1; g.children[0].position.y = g.children[0].geometry.parameters.height / 2; } } }
    if (!on) g.visible = false;
  }
  if (roller) roller.visible = cur === at.compact;
  if (scene.userData.baseM) scene.userData.baseM.color.set(cur >= at.compact ? 0xd8d3ca : 0xffffff); // compacted base reads a touch darker and tighter
  // new slab: wet after washing, lighter and matte after the etch
  if (scene.userData.worn && scene.userData.worn.fresh) { const w = scene.userData.worn; w.wornM.color.set(cur >= at.etch ? 0xdcd9d2 : cur >= at.wash ? 0xa9a59d : 0xc4c1b9); w.worn.visible = cur < at.resurfacer; }
  else if (scene.userData.worn) { const w = scene.userData.worn; w.wornM.opacity = cur >= at.clean ? .9 : .7; w.wornM.color.set(cur >= at.clean ? 0xe2e6e0 : 0xb8bdb5); w.crackM.color.set(cur >= at.cracks ? 0xe7e3da : 0x2b2a28); w.worn.visible = cur < at.resurfacer; }
}
function equipment(add, mesh, L, W, top) {
  const S = CD.S, X = x => x - L / 2, Z = y => y - W / 2;
  const steel = M({ color: 0x2a2d31, metalness: .6, roughness: .4 }), white = M({ color: 0xf4f4f2, roughness: .5 });
  const netM = M({ color: 0x111418, transparent: true, opacity: .55, side: THREE.DoubleSide });
  const g = new THREE.Group();
  const post = (x, z, h, r = .2, m = steel) => g.add(mesh(new THREE.CylinderGeometry(r, r, h, 10), m, x, top + h / 2, z));
  const panel = (x1, z1, x2, z2, h0, h1, m) => { const len = Math.hypot(x2 - x1, z2 - z1), p = mesh(new THREE.PlaneGeometry(len, h1 - h0), m, (x1 + x2) / 2, top + (h0 + h1) / 2, (z1 + z2) / 2); p.rotation.y = -Math.atan2(z2 - z1, x2 - x1); g.add(p); };
  for (const it of S.items) {
    if ((it.type === 'pickleball' || it.type === 'tennis') && it.net) { // posts and net across the middle
      const half = it.type === 'tennis' ? 21 : 11, h = it.type === 'tennis' ? 3.5 : 3, r = (it.rot || 0) * Math.PI / 180, ux = -Math.sin(r), uz = Math.cos(r);
      const a = [X(it.x) - ux * half, Z(it.y) - uz * half], b = [X(it.x) + ux * half, Z(it.y) + uz * half];
      post(a[0], a[1], h + .2); post(b[0], b[1], h + .2);
      panel(a[0], a[1], b[0], b[1], .15, h - .2, netM); panel(a[0], a[1], b[0], b[1], h - .2, h, white);
    }
    if (it.type === 'hoop') { // pole behind the baseline, arm out over the court, 10 ft rim
      const f = CD.hoopFacing(it) * Math.PI / 180, dx = Math.cos(f), dz = Math.sin(f), bw = (it.bb || 60) / 12;
      const px = X(it.x) - dx * 2, pz = Z(it.y) - dz * 2;
      post(px, pz, 12, .3);
      const arm = mesh(new THREE.BoxGeometry(4, .35, .35), steel, px + dx * 2, top + 11, pz + dz * 2); arm.rotation.y = -f; g.add(arm);
      const bd = mesh(new THREE.BoxGeometry(.15, bw / 1.75, bw), M({ color: 0xdfe8ee, transparent: true, opacity: .8, roughness: .2 }), px + dx * 4, top + 11, pz + dz * 4); bd.rotation.y = -f; g.add(bd);
      const rim = mesh(new THREE.TorusGeometry(.75, .06, 8, 24), M({ color: 0xe0531b, metalness: .3 }), px + dx * 4.9, top + 10, pz + dz * 4.9); rim.rotation.x = Math.PI / 2; g.add(rim);
    }
    if (it.type === 'light') { // 20 ft pole with 1 to 3 heads aimed into the court
      const f = CD.lightAim(it) * Math.PI / 180, dx = Math.cos(f), dz = Math.sin(f), x = X(it.x), z = Z(it.y), n = it.heads || 1;
      post(x, z, 20, .28);
      for (let k = 0; k < n; k++) { const off = (k - (n - 1) / 2) * 1.6, hx = x + dx * .9 - dz * off, hz = z + dz * .9 + dx * off;
        const head = mesh(new THREE.BoxGeometry(1.4, .35, 1.1), steel, hx, top + 20, hz); head.rotation.y = -f; g.add(head);
        const lens = mesh(new THREE.BoxGeometry(1.2, .06, .9), M({ color: 0xfff6d5, emissive: 0xfff1b8, emissiveIntensity: .8 }), hx, top + 19.8, hz); lens.rotation.y = -f; g.add(lens); }
    }
    if (it.type === 'fence') { // posts every 10 ft, top rail, chain link mesh
      const h = it.h || 6, x1 = X(it.x), z1 = Z(it.y), x2 = X(it.x2), z2 = Z(it.y2), len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(len / 10));
      for (let k = 0; k <= n; k++) post(x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n, h, .14);
      panel(x1, z1, x2, z2, 0, h, M({ color: it.color === 'black' ? 0x15181b : 0x9aa1a6, transparent: true, opacity: .45, side: THREE.DoubleSide }));
      const rail = mesh(new THREE.BoxGeometry(len, .14, .14), steel, (x1 + x2) / 2, top + h, (z1 + z2) / 2); rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1); g.add(rail);
    }
  }
  if (g.children.length) add(g, 'equip');
}
window.CDB3 = { init, show };
