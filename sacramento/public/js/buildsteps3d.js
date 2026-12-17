// "How we build it" in 3D: the customer's court in a real yard, seen from an angle.
// Each step drops its layer into the dig. Loaded by buildsteps.js; falls back to the flat drawing if WebGL fails.
// World units are feet. x runs along the court length, z along its width, y is up. Layers are drawn thicker than real life.
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';
import { shadeMesh } from './shade3d.js';

const CD = window.CD;
let renderer, scene, camera, controls, box, world, raf = 0, visible = true, sig = '', groups = {}, anims = [], roller = null, actors = [], cur = -1, keys = [];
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
  for (const a of actors) if (a.obj.visible) { a.t += dt; a.tick(a.t); }
  controls.update(); renderer.render(scene, camera);
}

/* ---------- the scene for one design ---------- */
function build(st) {
  if (world) { scene.remove(world); world.traverse(o => { o.geometry && o.geometry.dispose(); o.material && [].concat(o.material).forEach(m => { m.map && m.map.dispose(); m.dispose(); }); }); }
  world = new THREE.Group(); scene.add(world); groups = {}; anims = []; roller = null; actors = []; delete scene.userData.worn; delete scene.userData.floorM; delete scene.userData.baseM;
  const { L, W, p, tex } = st, mx = Math.max(L, W), build = p.kind === 'build';
  const D = Math.max(2.2, mx * .055), G = D * 2.2, edge = mx * 1.6;   // dig depth (exaggerated), ground thickness, yard size around the court
  const thick = window.CDE ? CDE.thickOf(p) : 5;
  const conc = D * (.42 + (thick - 4) * .06), vap = .08, base = D - conc - vap, coat = Math.max(.1, mx * .0022);
  const yb = -D + base, yv = yb + vap;
  const grassT = grassTex(edge / 6), soil = noiseTex('#7a583a', [['#5e4128', 3], ['#94704c', 2]], 900, 1), soilDark = noiseTex('#5d4129', [['#46301d', 3], ['#6d4d31', 2]], 900, 1);
  const grassM = M({ map: grassT }), soilM = M({ map: soil, color: 0xffffff });
  const add = (g, k) => { (groups[k] = groups[k] || new THREE.Group()).add(g); if (g.userData.only) groups[k].userData.only = true; if (g.userData.fade) groups[k].userData.fade = g; if (g.userData.until) groups[k].userData.until = g.userData.until; };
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
    // forms: boards staked around the edge to hold the concrete in; stripped after the pour
    const wood = M({ map: noiseTex('#b98b55', [['#a2743f', 2], ['#cfa06a', 1.5]], 600, 1), roughness: .8 }), forms = new THREE.Group(), bh = conc + .35, bt = .18;
    for (const [x, z, sx, sz] of [[-L / 2 - bt / 2, 0, bt, W + 2 * bt], [L / 2 + bt / 2, 0, bt, W + 2 * bt], [0, -W / 2 - bt / 2, L, bt], [0, W / 2 + bt / 2, L, bt]]) forms.add(mesh(new THREE.BoxGeometry(sx, bh, sz), wood, x, yv + bh / 2, z));
    const stakeM = M({ color: 0x8a6436 }), sp = Math.max(4, mx / 12);
    for (let x = -L / 2; x <= L / 2 + .01; x += L / Math.round(L / sp)) for (const z of [-W / 2 - bt - .12, W / 2 + bt + .12]) forms.add(mesh(new THREE.BoxGeometry(.2, bh + .5, .2), stakeM, x, yv + (bh + .5) / 2, z));
    for (let z = -W / 2; z <= W / 2 + .01; z += W / Math.round(W / sp)) for (const x of [-L / 2 - bt - .12, L / 2 + bt + .12]) forms.add(mesh(new THREE.BoxGeometry(.2, bh + .5, .2), stakeM, x, yv + (bh + .5) / 2, z));
    forms.userData.until = 'pour'; add(forms, 'forms');
    // concrete: rises up as it's poured
    const concM = M({ map: noiseTex('#c8c5bd', [['#b5b1a8', 2], ['#d6d3cc', 1.5]], 1800, Math.max(1, mx / 15)), roughness: .9 });
    const pour = new THREE.Group(); const cm = slab(conc, concM, 0); cm.position.y = conc / 2; pour.add(cm); pour.position.y = yv; pour.userData.grow = true;
    add(pour, 'pour');
    if (p.base === 'reinforced') {
      const cuts = new THREE.Group(), cmat = M({ color: 0x55524c }), nx = Math.max(1, Math.round(L / 15)), nz = Math.max(1, Math.round(W / 15));
      for (let i = 1; i < nx; i++) cuts.add(mesh(new THREE.BoxGeometry(.14, .03, W), cmat, -L / 2 + L * i / nx, .015, 0, false));
      for (let j = 1; j < nz; j++) cuts.add(mesh(new THREE.BoxGeometry(L, .03, .14), cmat, 0, .015, -W / 2 + W * j / nz, false));
      add(cuts, 'cuts');
      // crack fill: the same joints, filled flush with a lighter sealant
      const fillM = M({ color: 0x8a847a, roughness: .6 }), fills = new THREE.Group(), joints = [];
      for (let i = 1; i < nx; i++) joints.push([-L / 2 + L * i / nx, -W / 2, -L / 2 + L * i / nx, W / 2]);
      for (let j = 1; j < nz; j++) joints.push([-L / 2, -W / 2 + W * j / nz, L / 2, -W / 2 + W * j / nz]);
      for (const [x1, z1, x2, z2] of joints) fills.add(mesh(new THREE.BoxGeometry(Math.max(.5, x2 - x1), .045, Math.max(.5, z2 - z1)), fillM, (x1 + x2) / 2, .022, (z1 + z2) / 2, false));
      add(fills, 'fill'); groups.fill.userData.joints = joints; groups.fill.userData.fillM = fillM;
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
  if (p.kind !== 'resurface') { add(slab(coat * .5, M({ color: 0xd4e4ee, transparent: true, opacity: .7, roughness: .3 }), y), 'primer'); y += coat * .5; }
  add(slab(coat, M({ color: 0x45494f, roughness: 1 }), y), 'resurfacer'); y += coat;
  if (p.surface === 'cushion') { add(slab(coat * 1.6, M({ color: 0x26282c, roughness: 1 }), y), 'cushion'); y += coat * 1.6; }
  const side = M({ color: new THREE.Color(CD.S.slab.color) });
  const colorTop = M({ map: tex.color ? texOf(tex.color) : null, color: tex.color ? 0xffffff : new THREE.Color(CD.S.slab.color), roughness: .85 });
  add(mesh(new THREE.BoxGeometry(L, coat, W), [side, side, colorTop, side, side, side], 0, y + coat / 2, 0), 'color');
  const linesTop = M({ map: tex.full ? texOf(tex.full) : null, transparent: true, roughness: .85, depthWrite: false }); // the painted court with lines: it fades in place, so only the lines appear to go down
  const lp = mesh(new THREE.PlaneGeometry(L, W), linesTop, 0, y + coat + .03, 0, false); lp.rotation.x = -Math.PI / 2; lp.userData.fade = true; add(lp, 'lines');
  if (tex.logo) { const lg = mesh(new THREE.PlaneGeometry(L, W), M({ map: texOf(tex.logo), transparent: true, roughness: .85, depthWrite: false }), 0, y + coat + .06, 0, false); lg.rotation.x = -Math.PI / 2; lg.userData.fade = true; add(lg, 'logo'); }

  // ---- moving parts for each step ----
  const k = Math.max(1.6, mx / 32), km = Math.max(1.3, mx / 46), band = Math.max(3, W / 6);
  const wetM = c => M({ color: c, roughness: .9 }), primerM = () => M({ color: 0xd4e4ee, transparent: true, opacity: .8, roughness: .3 });
  if (build) {
    // excavation: the excavator works along the far side while the yard goes down to the dig floor
    const plugM = groups.grass.children[0].children[0].material, grassTop = plugM[2], dirtTop = M({ map: soilDark });
    groups.grass.userData.reset = () => { plugM[2] = grassTop; };
    const exG = new THREE.Group(), ex = excavator(); ex.scale.setScalar(km); exG.add(ex);
    const pile = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M({ map: soil })); pile.castShadow = true; exG.add(pile);
    const zEx = -W / 2 - 6 * km, scoops = 5, per = 2.6, total = scoops * per;
    pile.position.set(0, 0, zEx - 9 * km);
    actor('dig', exG, t => {
      const tt = t % (total + 2), P = Math.min(1, tt / total), n = Math.min(scoops - 1, Math.floor(tt / per)), u = tt >= total ? 1 : (tt % per) / per;
      const g = groups.grass; g.scale.y = Math.max(.001, 1 - P); g.position.y = -D * P; plugM[2] = P > .02 ? dirtTop : grassTop;
      ex.position.set(-L / 2 + 8 * km + (L - 16 * km) * Math.min(1, (n + ease(Math.min(1, u * 1.2))) / scoops), 0, zEx);
      const U = ex.userData, ph = (a, b) => Math.min(1, Math.max(0, (u - a) / (b - a)));
      const down = ease(ph(0, .3)) - ease(ph(.42, .6)), swing = ease(ph(.6, .75)) - ease(ph(.9, 1));
      U.turret.rotation.y = -Math.PI / 2 + swing * Math.PI;
      U.boom.rotation.z = .55 - down * .85; U.stick.rotation.z = -1.5 + down * .8;
      U.bucket.rotation.z = -.4 - ease(ph(.3, .42)) * .9 + ease(ph(.75, .88)) * 1.6;
      U.load.visible = u > .38 && u < .85;
      pile.scale.set(Math.max(.01, L * .22 * P + .5), Math.max(.01, D * 1.3 * P), Math.max(.01, 5 * km * (.3 + .7 * P)));
    });
    // road base: a dump truck tips a load at one end and a loader pushes it out across the dig
    const rbG = new THREE.Group(), truck = dumpTruck(), ld = loader(), gravel = groups.base.children[0].material;
    truck.scale.setScalar(km); truck.rotation.y = Math.PI; truck.position.set(-L / 2 - 5.5 * km, 0, 0); rbG.add(truck);
    ld.scale.setScalar(km); rbG.add(ld);
    const spread = new THREE.Mesh(new THREE.BoxGeometry(1, base, W), gravel); spread.receiveShadow = true; rbG.add(spread);
    const heapR = Math.min(W * .4, 7 * km), heapH = base * 1.6;
    const heap = new THREE.Mesh(new THREE.ConeGeometry(heapR, heapH, 24), gravel); heap.castShadow = true; rbG.add(heap);
    const T1 = 3, T2 = 9, T = T1 + T2; // dump, then spread
    actor('base', rbG, t => {
      const tt = t % (T + 2), dump = Math.min(1, tt / T1), P = Math.max(0, Math.min(1, (tt - T1) / T2));
      // the bed tips up, empties, then comes back down
      truck.userData.bed.rotation.z = (tt < T1 ? ease(dump) : 1 - ease(Math.min(1, (tt - T1) / 1.5))) * .75;
      // pile builds just inside the near edge, then shrinks as the loader carries it out
      const pileK = Math.max(.01, ease(dump) * (1 - P * .9));
      heap.scale.set(pileK, pileK, pileK); heap.position.set(-L / 2 + heapR, -D + heapH * pileK / 2, 0);
      // spread layer: full depth, grows from the pile toward the far end
      const sw = Math.max(.01, (L - heapR) * P); spread.visible = P > 0; spread.scale.x = sw; spread.position.set(-L / 2 + heapR * .6 + sw / 2, -D + base / 2, 0);
      // loader: shuttles from the pile to the spreading edge and back, working across the width
      const edge = -L / 2 + heapR * .6 + sw, back = (Math.sin(t * 2.4) + 1) / 2;
      ld.visible = tt > T1 * .7; ld.position.set(Math.max(-L / 2 + 3 * km, edge - back * Math.min(10 * km, sw)), -D + base, Math.sin(t * .8) * W * .3);
    }, groups.base);
    // vapor barrier: rolls of plastic laid in strips
    sweeper('vapor', { L, W, y: yv - .03, band: W / 3, tool: plasticRoll(W / 3 - .4), trailM: groups.vapor.children[0].material, period: 8, hides: groups.vapor });
    // finishing the new slab before any coating
    sweeper('wash', { L, W, y: 0, band, tool: wand(0xf2f8ff), trailM: wetM(0x9d9a93), toolScale: k });
    sweeper('primer', { L, W, y: 0, band, tool: wand(0xbfe3ff), trailM: primerM(), toolScale: k, hides: groups.primer });
    if (groups.fill) { // crack fill: a caulk gun runs each saw cut joint in turn
      const { joints, fillM } = groups.fill.userData, cg = new THREE.Group(), gun = caulkGun(); gun.scale.setScalar(k); cg.add(gun);
      const strips = joints.map(([x1, z1, x2, z2]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .045, 1), fillM); m.position.y = .022; cg.add(m); return { m, x1, z1, x2, z2 }; });
      const per = 1.6, total = strips.length * per;
      actor('fill', cg, t => {
        const tt = t % (total + 1.5);
        strips.forEach((s, i) => {
          const f = Math.max(0, Math.min(1, (tt - i * per) / per)), dx = s.x2 - s.x1, dz = s.z2 - s.z1;
          s.m.visible = f > 0; s.m.scale.set(Math.max(.5, dx * f), 1, Math.max(.5, dz * f)); s.m.position.x = s.x1 + dx * f / 2; s.m.position.z = s.z1 + dz * f / 2;
          if (f > 0 && f < 1) { gun.visible = true; gun.position.set(s.x1 + dx * f, 0, s.z1 + dz * f); gun.rotation.y = dx ? Math.PI : -Math.PI / 2; }
        });
        if (tt >= total) gun.visible = false;
      }, groups.fill);
    }
  }
  if (p.kind === 'coat') {
    sweeper('wash', { L, W, y: coat, band, tool: wand(0xf2f8ff), trailM: wetM(SLAB.wet), toolScale: k });
    sweeper('etch', { L, W, y: coat, band, tool: broom(), trailM: wetM(SLAB.etched), period: 7, jitter: .5, toolScale: k });
    sweeper('primer', { L, W, y: coat, band, tool: wand(0xbfe3ff), trailM: primerM(), toolScale: k, hides: groups.primer });
  }
  equipment(add, mesh, L, W, y + coat);

  for (const [k, g] of Object.entries(groups)) { g.visible = false; g.userData.base = g.position.y; world.add(g); }
  // light and camera fit to this court
  const sun = scene.userData.sun, sc = sun.shadow.camera, ext = mx * 1.2;
  sc.left = sc.bottom = -ext; sc.right = sc.top = ext; sc.near = 1; sc.far = 600; sc.updateProjectionMatrix();
  scene.fog = new THREE.Fog(0xcfe2f3, mx * 1.6, mx * 4.2);
  const far = CD.S.items.some(i => i.type === 'shade') ? 1.18 : 1; // back up a little so a 20 ft shade roof fits in the picture
  camera.position.set((L * .2 + mx * .15) * far, mx * .6 * far, (W * .5 + mx * .82) * far);
  controls.target.set(0, -D * .4, 0); controls.minDistance = mx * .35; controls.maxDistance = mx * 2; controls.update();
}
function texOf(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- stepping ---------- */
function drop(g) {
  g.visible = true;
  if (g.userData.fade) { const m = g.userData.fade.material; m.opacity = 0; anims.push({ t0: performance.now(), dur: 1600, step: e => { m.opacity = e; } }); return; } // paint appears where it is
  if (g.userData.grow) { const m = g.children[0], h = m.geometry.parameters.height; anims.push({ t0: performance.now(), dur: 1400, step: e => { m.scale.y = Math.max(.01, e); m.position.y = h * e / 2; } }); return; }
  const y0 = g.userData.base, lift = 6;
  anims.push({ t0: performance.now(), dur: 900, step: e => { g.position.y = y0 + lift * (1 - e); } });
}
function show(st) {
  const eq = CD.S.items.filter(i => ['hoop', 'light', 'fence', 'pickleball', 'tennis', 'shade'].includes(i.type)).map(i => [i.type, i.x, i.y, i.x2, i.y2, i.rot, i.net, i.heads, i.h, i.bb, (i.gates || []).length, i.kind, i.sl, i.sw, i.color]);
  const s = JSON.stringify([st.L, st.W, st.p.kind, st.p.base, st.p.thick, st.p.surface, st.texKey, eq]);
  if (s !== sig) { sig = s; build(st); cur = -1; }
  const at = Object.fromEntries(st.keys.map((k, i) => [k, i])), prev = cur; cur = st.cur; keys = st.keys;
  for (const [k, g] of Object.entries(groups)) {
    const i = at[k];
    if (k === 'grass') {
      g.visible = cur <= at.dig; // the excavator takes it down during its step
      if (cur < at.dig) { g.position.y = 0; g.scale.y = 1; if (g.userData.reset) g.userData.reset(); }
      continue;
    }
    if (i === undefined) { g.visible = false; continue; }
    const on = g.userData.only ? cur === i : g.userData.until ? cur >= i && cur <= at[g.userData.until] : cur >= i;
    if (on && !g.visible) { if (cur === i && prev !== -1) drop(g); else { g.visible = true; if (g.userData.fade) g.userData.fade.material.opacity = 1; g.position.y = g.userData.base; if (g.userData.grow) { g.children[0].scale.y = 1; g.children[0].position.y = g.children[0].geometry.parameters.height / 2; } } }
    if (!on) g.visible = false;
  }
  if (roller) roller.visible = cur === at.compact;
  if (scene.userData.baseM) scene.userData.baseM.color.set(cur >= at.compact ? 0xd8d3ca : 0xffffff); // compacted base reads a touch darker and tighter
  // new slab: wet after washing, lighter and matte after the etch (during each step the tool's trail shows the change)
  const w = scene.userData.worn;
  if (w && w.fresh) { w.wornM.color.set(cur > at.etch ? SLAB.etched : cur > at.wash ? SLAB.wet : SLAB.dry); w.worn.visible = cur < at.resurfacer; }
  else if (w) { w.wornM.opacity = cur >= at.clean ? .9 : .7; w.wornM.color.set(cur >= at.clean ? 0xe2e6e0 : 0xb8bdb5); w.crackM.color.set(cur >= at.cracks ? 0xe7e3da : 0x2b2a28); w.worn.visible = cur < at.resurfacer; }
  // machines and tools only show on their own step; the layer they lay down grows under them
  for (const a of actors) { const on = cur === at[a.key]; if (on && !a.obj.visible) a.t = 0; a.obj.visible = on; if (a.hides && on) a.hides.visible = false; if (on) a.tick(a.t); }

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
      const half = CD.netHalf(it), h = it.type === 'tennis' ? 3.5 : 3, r = (it.rot || 0) * Math.PI / 180, ux = -Math.sin(r), uz = Math.cos(r);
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
  const sg = new THREE.Group(); // shade structures get their own step after the equipment
  for (const it of S.items) if (it.type === 'shade') { const m = shadeMesh(THREE, CD, it, new THREE.Vector3(X(it.x), top, Z(it.y))); m.traverse(o => { if (o.isMesh) o.castShadow = true; }); sg.add(m); }
  if (sg.children.length) add(sg, 'shade');
}
/* ---------- moving parts: machines and hand tools that play on their own step ---------- */
const SLAB = { dry: 0xc4c1b9, wet: 0xa9a59d, etched: 0xdcd9d2 };
const steelM = () => M({ color: 0x30343a, metalness: .5, roughness: .4 }), yellow = () => M({ color: 0xF2B705, roughness: .55 });
const bx = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };
const cyl = (r, len, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m); o.castShadow = true; return o; };
const ease = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
function actor(key, obj, tick, hides) { obj.visible = false; world.add(obj); const a = { key, obj, tick, hides, t: 0 }; actors.push(a); return a; }

// hand tools, drawn a bit bigger than life so they read at this distance
function wand(sprayCol) {
  const w = new THREE.Group(), st = steelM(), lance = cyl(.06, 4.2, st); lance.position.set(-1.2, 3.3, 0); lance.rotation.z = .62; w.add(lance);
  const gun = bx(.6, .35, .2, M({ color: 0xF2C230 }), -2.45, 5, 0); gun.rotation.z = .62; w.add(gun);
  const spray = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.6, 20, 1, true), M({ color: sprayCol, transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false, emissive: sprayCol, emissiveIntensity: .25 }));
  spray.position.y = .8; w.add(spray); w.userData.spray = spray; return w;
}
function broom() {
  const b = new THREE.Group(), h = cyl(.07, 5.5, M({ color: 0x8a6a45 })); h.position.set(-1.9, 2.3, 0); h.rotation.z = .9; b.add(h);
  b.add(bx(.5, .35, 3, M({ color: 0x6b4b2a }), 0, .55, 0)); b.add(bx(.4, .4, 2.9, M({ color: 0x1d1f22, roughness: 1 }), 0, .2, 0));
  return b;
}
function caulkGun() { // tube on a frame, nozzle down at the joint
  const g = new THREE.Group(), tube = cyl(.22, 1.6, M({ color: 0xe9e6df })); tube.rotation.z = .9; tube.position.set(-.75, 1, 0); g.add(tube);
  const fr = bx(1.9, .08, .08, steelM(), -.8, 1.25, 0); fr.rotation.z = .9; g.add(fr);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.12, .5, 8), M({ color: 0xe9e6df })); tip.rotation.z = Math.PI + .9; tip.position.set(-.05, .25, 0); g.add(tip);
  const h = bx(.12, .7, .25, M({ color: 0x1d1f22 }), -1.4, 1.55, 0); g.add(h);
  return g;
}
function plasticRoll(len) { // a roll of vapor barrier, axis across the strip
  const r = new THREE.Group(), c = cyl(.9, len, M({ color: 0xcfe2f7, roughness: .25, metalness: .1 })); c.rotation.x = Math.PI / 2; c.position.y = .9; r.add(c); r.userData.spin = c; return r;
}
/* A tool that works the court in rows, laying down a trail of whatever it leaves behind. */
function sweeper(key, { L, W, y, band, tool, trailM, period = 9, jitter = 0, toolScale = 1, hides }) {
  const g = new THREE.Group(), rows = Math.ceil(W / band);
  tool.scale.setScalar(toolScale); g.add(tool);
  const done = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), trailM), part = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), trailM);
  for (const m of [done, part]) { m.rotation.x = -Math.PI / 2; m.position.y = y + .03; m.receiveShadow = true; g.add(m); }
  return actor(key, g, t => {
    const u = (t / period) % 1.15, prog = Math.min(1, u) * rows, row = Math.min(rows - 1, Math.floor(prog)), f = u >= 1 ? 1 : prog - row;
    const dir = row % 2 ? -1 : 1, x = dir > 0 ? -L / 2 + f * L : L / 2 - f * L, zDone = Math.min(W, row * band), bh = Math.min(band, W - zDone);
    tool.visible = u < 1;
    tool.position.set(x + (jitter ? Math.sin(t * 37) * jitter : 0), y, -W / 2 + zDone + bh / 2 + (jitter ? 0 : Math.sin(t * 13) * .5));
    tool.rotation.y = dir > 0 ? Math.PI : 0;
    if (tool.userData.spray) tool.userData.spray.material.opacity = .55 + Math.random() * .25;
    if (tool.userData.spin) tool.userData.spin.rotation.y = -x / .9;
    done.visible = zDone > 0; done.scale.set(L, Math.max(.01, zDone), 1); done.position.z = -W / 2 + zDone / 2;
    const pw = Math.max(.01, f * L); part.visible = u < 1 && bh > 0;
    part.scale.set(pw, bh, 1); part.position.set(dir > 0 ? -L / 2 + pw / 2 : L / 2 - pw / 2, part.position.y, -W / 2 + zDone + bh / 2);
    if (u >= 1) { done.scale.set(L, W, 1); done.position.z = 0; done.visible = true; }
  }, hides);
}
function excavator() { // tracks, a cab that swings, boom, stick and bucket
  const ex = new THREE.Group(), dark = M({ color: 0x1d2024 }), yl = yellow();
  ex.add(bx(9, 1.6, 2, dark, 0, .8, -3)); ex.add(bx(9, 1.6, 2, dark, 0, .8, 3));
  const turret = new THREE.Group(); turret.position.y = 1.8; ex.add(turret);
  turret.add(bx(7, 2.2, 7, yl, -1, 1.1, 0)); turret.add(bx(3.4, 3.4, 3, yl, 1, 3.3, -1.8));
  turret.add(bx(3.2, 2.6, .1, M({ color: 0x9fc4dd, transparent: true, opacity: .7 }), 1.05, 3.5, -.25));
  const boom = new THREE.Group(); boom.position.set(2.6, 2.4, 1.2); turret.add(boom);
  boom.add(bx(9, 1.5, 1.2, yl, 4.5, 0, 0));
  const stick = new THREE.Group(); stick.position.x = 9; boom.add(stick);
  stick.add(bx(6.5, 1.1, 1, yl, 3.25, 0, 0));
  const bucket = new THREE.Group(); bucket.position.x = 6.5; stick.add(bucket);
  bucket.add(bx(2.2, 2.4, 3.2, dark, .5, -.9, 0));
  const load = bx(1.4, .9, 2.2, M({ color: 0x6b4b31 }), .4, -.2, 0); bucket.add(load);
  ex.userData = { turret, boom, stick, bucket, load };
  return ex;
}
function dumpTruck() {
  const t = new THREE.Group(), dark = M({ color: 0x1d2024 }), red = M({ color: 0xc8102e, roughness: .5 });
  t.add(bx(5, 4.5, 7, red, 8.5, 3.6, 0)); t.add(bx(2, 2, 6.6, M({ color: 0x9fc4dd }), 10, 4.8, 0));
  t.add(bx(15, 1, 6, dark, 3, 1.8, 0));
  for (const x of [-2.5, 0, 8.5]) for (const z of [-3, 3]) { const wh = cyl(1.3, .9, dark); wh.rotation.x = Math.PI / 2; wh.position.set(x, 1.3, z); t.add(wh); }
  const bed = new THREE.Group(); bed.position.set(-4, 2.4, 0); t.add(bed); // hinged at the back
  bed.add(bx(11, 3.6, 7, M({ color: 0x8b9096, metalness: .4, roughness: .5 }), 5.5, 1.8, 0));
  bed.add(bx(10.6, .9, 6.6, M({ color: 0xa7a095 }), 5.5, 3.3, 0));
  t.userData = { bed };
  return t;
}
function loader() { // compact track loader with a bucket that spreads the gravel
  const l = new THREE.Group(), dark = M({ color: 0x1d2024 }), yl = yellow();
  l.add(bx(5.5, 1.4, 1.3, dark, 0, .7, -2)); l.add(bx(5.5, 1.4, 1.3, dark, 0, .7, 2));
  l.add(bx(5, 3.2, 3.4, yl, -.4, 2.6, 0)); l.add(bx(2.4, 2.4, 3, M({ color: 0x2b2f35, transparent: true, opacity: .8 }), .4, 3.4, 0));
  l.add(bx(1.2, 1.5, 5.4, dark, 3.4, .8, 0));
  return l;
}
window.CDB3 = { init, show };
