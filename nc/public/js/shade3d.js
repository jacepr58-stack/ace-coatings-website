// Shade structure (Sun Vault styles) as a three.js group, shared by the designer's 3D view and the build walkthrough.
// pos: where the slab center of the shade sits (a THREE.Vector3). Heights come from CD.shadeH (court covers 20 ft).
// Shade structure: fabric roof at SHADE_H (lowest edge) on round steel posts. Local x = length, z = depth, back edge at -z.
export function shadeMesh(THREE, CD, it, pos, night = false) {
  const deg = d => d * Math.PI / 180, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, metalness: .1, ...o });
  const d = CD.SHADES[it.kind], H = CD.shadeH(it), a = it.sl / 2, b = it.sw / 2;
  const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = -deg(it.rot || 0);
  const steel = mat(0x8d949c, { metalness: .6, roughness: .4 });
  const fab = new THREE.MeshStandardMaterial({ color: new THREE.Color(it.color), roughness: .95, side: THREE.DoubleSide, transparent: true, opacity: night ? .8 : .93 });
  const tri = [];
  const T = (p, q, r) => tri.push(...p, ...q, ...r);
  let rise = 0, topAt = () => H; // height of the fabric over a local (x, z)
  if (d.roof === 'hip') {
    rise = Math.min(Math.min(a, b) * .35, 6);
    const A = Math.max(a, b), B = Math.min(a, b), rl = A - B, y = H + rise, sw = b > a; // build with the ridge along x, then swap axes if deeper than long
    const V = (x, h, z) => sw ? [z, h, x] : [x, h, z];
    const c = [V(-A, H, -B), V(A, H, -B), V(A, H, B), V(-A, H, B)], r1 = V(-rl, y, 0), r2 = V(rl, y, 0);
    T(c[0], c[1], r2); T(c[0], r2, r1); // long sides
    T(c[2], c[3], r1); T(c[2], r1, r2);
    T(c[1], c[2], r2); T(c[3], c[0], r1); // hip ends
  } else if (d.roof === 'pyramid') {
    rise = a * .45; const pk = [0, H + rise, 0], c = [[-a, H, -b], [a, H, -b], [a, H, b], [-a, H, b]];
    for (let k = 0; k < 4; k++) T(c[k], c[(k + 1) % 4], pk);
  } else { // inclined: high at the back, low (H) at the front
    rise = Math.min(4, it.sw * .25); const hb = H + rise;
    T([-a, hb, -b], [a, hb, -b], [a, H, b]); T([-a, hb, -b], [a, H, b], [-a, H, b]);
    topAt = (x, z) => H + rise * (b - z) / (2 * b);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, fab));
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: 0x5b636d })); g.add(edge);
  const beam = (p, q, r = .16) => { // steel tube between two points
    const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), len = A.distanceTo(B); if (len < .05) return;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), steel);
    m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.add(m);
  };
  const posts = CD.shadePosts(it), pr = d.court ? .33 : .28;
  for (const [x, y] of posts) { // shadePosts gives (x, y) in 2D; y maps to z here
    const top = d.posts === 'center' ? H + rise * .55 : topAt(x, y);
    beam([x, 0, y], [x, top, y], pr);
  }
  if (d.court) { // eave beams around the edge
    beam([-a, H, -b], [a, H, -b], .2); beam([-a, H, b], [a, H, b], .2); beam([-a, H, -b], [-a, H, b], .2); beam([a, H, -b], [a, H, b], .2);
  } else if (d.posts === 't') { // T arms across the depth plus a spine
    for (const [x] of posts) beam([x, topAt(x, -b), -b], [x, topAt(x, b), b], .16);
    beam([posts[0][0], topAt(0, 0), 0], [posts[1][0], topAt(0, 0), 0], .16);
  } else if (d.posts === 'back') { // cantilever arms reach to the front edge
    for (const [x, y] of posts) beam([x, topAt(x, y), y], [x, topAt(x, b), b], .16);
    beam([-a, topAt(0, -b), -b + .4], [a, topAt(0, -b), -b + .4], .16);
  } else { // umbrella arms to the corners
    for (const [x, z] of [[-a, -b], [a, -b], [a, b], [-a, b]]) beam([0, H + rise * .55, 0], [x * .98, H + .1, z * .98], .1);
  }
  return g;
}

