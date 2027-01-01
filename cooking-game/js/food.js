'use strict';
/* 모델 2: 썰기용 재료, 썬 조각, 익는 음식, 고명, 완성 요리 */
(() => {
  const T = THREE, M = G.M, PI = Math.PI, { sph, cyl, cap, tor, disc, box, lat, cone, tube, leaf, grp, inst, mt, ck, vg } = M;
  const put = (o, x, y, z) => o.at(x, y, z);

  // ================= 썰기: x축으로 누운 재료를 n조각으로 =================
  // 각 조각은 자기 구간의 옆면 + 양쪽 단면을 가진다
  const round = ({ len, r, skin, flesh, core, sx = 1, so, dec }) => (n) => Array.from({ length: n }, (_, k) => {
    const a = k / n, b = (k + 1) / n, w = (len / n), pts = [], g = grp(), R = (t) => Math.max(0.004, r(G.clamp(t, 0.012, 0.988)));
    for (let i = 0; i <= 5; i++) pts.push([R(a + ((b - a) * i) / 5), ((i / 5) - 0.5) * w]);
    const s = lat(pts, skin, so || { r: 0.4 }); s.geometry.rotateZ(-PI / 2); g.add(s);
    [[a, -1], [b, 1]].forEach(([t, d]) => {
      const rr = R(t), end = t === 0 || t === 1; if (rr < 0.02) return;
      const c = grp(disc(1, end && r(0.05) !== r(0.5) ? skin : flesh, { r: 0.45 }).sz(rr)); if (end && r(0.05) !== r(0.5)) { c.ro(0, 0, -d * PI / 2).at((d * w) / 2, 0, 0); g.add(c); return; } if (core) c.add(disc(1, core, { r: 0.45 }).sz(rr * 0.5).at(0, 0.004, 0));
      if (dec) c.add(dec(rr)); c.ro(0, 0, -d * PI / 2).at((d * w) / 2, 0, 0); g.add(c);
    });
    g.scale.z = sx; g.position.x = (a + b - 1) * 0.5 * len; return g;
  });
  const block = ({ len, h, d, c, layers, stripe, r = 0.05, mo }) => (n) => Array.from({ length: n }, (_, k) => {
    const w = len / n, g = grp();
    if (layers) { let y = -h / 2; layers.forEach(([f, cc]) => { g.add(box(w * 0.995, f * h, d, cc, mo || { r: 0.45 }, 0.02).at(0, y + (f * h) / 2, 0)); y += f * h; }); }
    else g.add(box(w * 0.995, h, d, c, mo || { r: 0.5 }, r));
    if (stripe) [-0.3, 0, 0.3].forEach((x) => g.add(box(0.03, h * 1.02, d * 0.98, stripe, {}, 0.01).ro(0, 0.35, 0).at(x * w, 0.002, 0)));
    g.position.x = ((k + 0.5) / n - 0.5) * len; return g;
  });
  const bundle = ({ len, rows, r, c }) => (n) => Array.from({ length: n }, (_, k) => {
    const g = grp(), t0 = k / n, w = len / n, cc = new T.Color(c[0]).lerp(new T.Color(c[1]), G.clamp(t0 * 1.7 - 0.25)), hex = '#' + cc.getHexString();
    rows.forEach(([y, z]) => g.add(cyl(r, r, w * 0.99, hex, {}, 12).ro(0, 0, PI / 2).at(0, y, z), disc(1, '#f3f8d9').sz(r * 0.95).ro(0, 0, -PI / 2).at(w / 2, y, z)));
    g.position.x = ((k + 0.5) / n - 0.5) * len; return g;
  });
  const sinP = (r, p = 0.5, a = 0, b = 1) => (t) => r * Math.sin((a + t * (b - a)) * PI) ** p;
  const seeds = (n, c, q = 0.6, s = 0.03) => (r) => grp(Array.from({ length: n }, (_, i) => sph(1, c).sz(s * 1.6, s * 0.5, s).ro(0, -(i / n) * PI * 2, 0).at(Math.cos((i / n) * PI * 2) * r * q, 0.006, Math.sin((i / n) * PI * 2) * r * q)));
  const rings = (c, k = [0.75, 0.5, 0.25]) => (r) => grp(k.map((q) => tor(1, 0.03, c).ro(PI / 2, 0, 0).sz(r * q).at(0, 0.002, 0)));
  G.slice = {
    carrot: { h: 0.36, make: round({ len: 3.6, r: (t) => 0.12 + 0.26 * Math.min(1, t * 1.6) ** 0.6 * (t > 0.95 ? 0.8 : 1), skin: '#f5822a', flesh: '#ffa04d', core: '#ffc06a' }) },
    radish: { h: 0.55, make: round({ len: 3.4, r: sinP(0.55, 0.35), skin: '#fbf7ea', flesh: '#fffef8', dec: rings('#eef3e2', [0.85]) }) },
    cucumber: { h: 0.34, make: round({ len: 3.8, r: sinP(0.34, 0.22), skin: '#3f8a35', flesh: '#d9efb4', core: '#c4e29b', dec: seeds(7, '#f5fbdf', 0.42) }) },
    zucchini: { h: 0.4, make: round({ len: 3.6, r: sinP(0.4, 0.22), skin: '#8cc751', flesh: '#f4f7cf', dec: seeds(8, '#fffff0', 0.5) }) },
    onion: { h: 0.75, make: round({ len: 1.7, r: sinP(0.78, 0.55), skin: '#f3e3c8', flesh: '#fffdf4', dec: rings('#dfe3c4') }) },
    tomato: { h: 0.72, make: round({ len: 1.6, r: sinP(0.75, 0.5), skin: '#e8372a', flesh: '#f7614c', core: '#ff8a70', dec: seeds(10, '#ffe08a', 0.66, 0.05), so: { r: 0.2, env: 0.8 } }) },
    garlic: { h: 0.36, make: round({ len: 1.2, r: sinP(0.36, 0.6), skin: '#fdf6ea', flesh: '#fffdf0' }) },
    paprika: { h: 0.6, make: round({ len: 1.8, r: (t) => 0.62 * Math.sin((0.08 + t * 0.84) * PI) ** 0.35, skin: '#f0b91e', flesh: '#ffe27a', core: '#fff3c0', so: { r: 0.15, env: 0.9 } }) },
    cabbage: { h: 0.85, make: round({ len: 2.2, r: sinP(0.95, 0.5), skin: '#a5d066', flesh: '#eaf4c4', dec: rings('#b7d98a', [0.9, 0.7, 0.5, 0.3]) }) },
    scallion: { h: 0.16, make: bundle({ len: 3.8, r: 0.12, rows: [[0, -0.13], [0, 0.13], [0.2, 0]], c: ['#fffdf0', '#58a83f'] }) },
    chives: { h: 0.12, make: bundle({ len: 3.6, r: 0.05, rows: [[0, -0.25], [0, -0.13], [0, 0], [0, 0.13], [0, 0.25], [0.1, -0.18], [0.1, -0.06], [0.1, 0.06], [0.1, 0.18]], c: ['#cfe89a', '#2f8a33'] }) },
    tofu: { h: 0.35, make: block({ len: 2.4, h: 0.7, d: 1.2, c: '#fffbee', r: 0.04 }) },
    pork: { h: 0.32, make: block({ len: 3, h: 0.6, d: 1.1, layers: [[0.3, '#f3a6a0'], [0.14, '#fff0e8'], [0.4, '#ec918d'], [0.16, '#fff3ea']] }) },
    beef: { h: 0.3, make: block({ len: 3, h: 0.55, d: 1.2, c: '#c2343a', stripe: '#f0b5ac', r: 0.08 }) },
    salmon: { h: 0.25, make: block({ len: 3.2, h: 0.46, d: 1.1, c: '#ff8a5c', stripe: '#ffe0cf', r: 0.05, mo: { r: 0.3 } }) },
    gimbapRoll: { h: 0.52, make: round({ len: 4, r: () => 0.52, skin: '#173425', flesh: '#fffdf4', so: { r: 0.65 }, dec: (r) => M.gimbapFace(r) }) },
    chashu: { h: 0.5, make: round({ len: 2.6, r: () => 0.55, skin: '#9c5a34', flesh: '#e7b795', dec: rings('#fff0e2', [0.78, 0.45]) }) },
  };
  M.gimbapFace = (r) => grp([['#ffa04d', 0.3, 0, 0.2], ['#ffd21f', 0.3, 1.57, 0.2], ['#f7d558', 0.3, 3.1, 0.22], ['#4c9a3b', 0.32, 4.7, 0.2], ['#c97055', 0, 0, 0.17]].map(([c, q, a, s]) => box(s * 2 * r, 0.02, s * 2 * r, c, {}, 0.008).ro(0, a + 0.4, 0).at(Math.cos(a) * q * 1.35 * r, 0.004, Math.sin(a) * q * 1.35 * r)));

  // ================= 썬 조각 더미 =================
  const COL = { carrot: '#ff9640', radish: '#fffef8', cucumber: '#a9d97c', zucchini: '#dcecaa', onion: '#fdf8e6', tomato: '#ee4a38', garlic: '#fdf3d9', paprika: '#f7c62f', cabbage: '#cfe89a', scallion: '#7dbb4c', chives: '#3f9640', tofu: '#fffbee', pork: '#f0a09a', beef: '#c2343a', salmon: '#ff8a5c', shiitake: '#8a5a35', egg: '#ffd84a', danmuji: '#ffd21f' };
  M.COL = COL;
  /** style: 채 | 깍둑 | 다지기 | 송송 | 반달 | 편 | 막대 | 포 */
  M.pile = (id, style, r = 0.8, c0) => {
    const c = c0 || COL[id] || '#fff', c2 = '#' + new T.Color(c).multiplyScalar(0.86).getHexString(), rn = G.seeded(id.length * 7 + style.charCodeAt(0)), L = [];
    const add = (n, s, h, flat) => { for (let i = 0; i < n; i++) { const a = rn() * PI * 2, q = Math.sqrt(rn()) * r, y = 0.06 + (1 - q / r) * h * rn(); L.push({ p: [Math.cos(a) * q, y, Math.sin(a) * q * 0.8], r: flat ? [rn() * 0.5 - 0.25, rn() * 6, rn() * 0.5 - 0.25] : [rn() * 6, rn() * 6, rn() * 6], s: s(), c: rn() > 0.5 ? c : c2 }); } };
    if (style === '채') add(70, () => [0.6 * r * (0.7 + rn() * 0.5), 0.05, 0.05], 0.45, 1);
    if (style === '막대') add(20, () => [0.75 * r, 0.12, 0.12], 0.5, 1);
    if (style === '깍둑') add(26, () => 0.21, 0.5, 1);
    if (style === '다지기') add(130, () => 0.075 + rn() * 0.03, 0.42, 0);
    if (style === '포') add(9, () => [0.62 * r, 0.05, 0.42 * r], 0.35, 1);
    if (L.length) return inst(M.gCube, '#fff', L, { r: 0.45 });
    const g = grp(), S = G.slice[id], N = style === '송송' ? 30 : style === '반달' ? 16 : 14;
    const hh = style === '송송' ? 0.1 : 0.07, rr = style === '송송' ? 0.12 : id === 'garlic' ? 0.16 : 0.27;
    const skin = { carrot: '#f5822a', cucumber: '#3f8a35', zucchini: '#8cc751', tomato: '#e8372a', scallion: '#58a83f', radish: '#fbf7ea' }[id] || c2, half = style === '반달';
    for (let i = 0; i < N; i++) {
      const a = rn() * PI * 2, q = Math.sqrt(rn()) * r;
      const p = half ? grp(M.mesh(new T.CylinderGeometry(rr, rr, hh, 18, 1, false, 0, PI), skin, { r: 0.4 }), M.mesh(new T.CylinderGeometry(rr * 0.9, rr * 0.9, hh * 1.06, 18, 1, false, 0, PI), c)) : grp(cyl(rr, rr, hh, skin, { r: 0.4 }, 18), cyl(rr * 0.88, rr * 0.88, hh * 1.06, c, {}, 18));
      if (style === '송송') p.add(cyl(rr * 0.5, rr * 0.5, hh * 1.1, '#f4f9dc', {}, 12));
      g.add(p.ro(rn() * 0.6 - 0.3, rn() * 6, rn() * 0.6 - 0.3).at(Math.cos(a) * q, 0.07 + (1 - q / r) * 0.3 * rn(), Math.sin(a) * q * 0.8));
    }
    void S; return g;
  };
  const pile = M.pile;

  // ================= 부분 음식 =================
  const F = (M.F = {});
  F.friedEgg = (r = 0.42) => { const g = grp(); const w = M.bump(cyl(r, r * 1.05, 0.05, '#fffef8', { r: 0.35 }, 30), 0.05, 7); g.add(w.at(0, 0.03, 0), sph(1, '#ffb81c', { r: 0.12, env: 1 }).sz(r * 0.42, r * 0.28, r * 0.42).at(0.02, 0.06, 0)); return g; };
  F.halfEgg = (r = 0.2) => grp(M.mesh(new T.SphereGeometry(r, 18, 10, 0, PI * 2, PI / 2, PI / 2), '#f3e2c6').sz(1, 0.9, 1.25), disc(r, '#fffdf4').sz(1, 1, 1.25).at(0, 0.003, 0), sph(1, '#ff9d1c', { r: 0.2 }).sz(r * 0.58, r * 0.16, r * 0.6).at(0, 0.004, 0));
  F.dumpling = (m = '#fff3dc', s = 1) => {
    const g = new T.SphereGeometry(1, 30, 18), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = G.clamp((y + 0.1) / 1.1); z *= 1 - u * 0.86; if (u > 0.35) z += Math.sin(x * 15) * 0.07 * u; y = y < 0 ? y * 0.55 : y * (0.95 + 0.12 * Math.cos(x * 1.4)); z += (1 - x * x) * -0.12; p.setXYZ(i, x * 0.46, y * 0.34 + 0.18, z * 0.27); }
    g.computeVertexNormals(); return M.mesh(g, m, m.isMaterial ? undefined : { r: 0.45 }).sz(s);
  };
  F.nigiri = () => { const r = M.rice(0.2, 0.17, 60); r.scale.set(1.75, 1, 1); const s = M.bump(box(0.86, 0.09, 0.4, '#ff8a5c', { r: 0.25, env: 0.7 }, 0.04), 0.03, 4); const p = s.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - p.getX(i) ** 2 * 0.42); s.geometry.computeVertexNormals(); const g = grp(r.at(0, 0.13, 0), s.at(0, 0.33, 0)); for (let i = -2; i <= 2; i++) g.add(tube([[i * 0.15 - 0.04, 0.38 - (i * 0.15) ** 2 * 0.42, -0.19], [i * 0.15 + 0.03, 0.388 - (i * 0.15) ** 2 * 0.42, 0], [i * 0.15 - 0.04, 0.38 - (i * 0.15) ** 2 * 0.42, 0.19]], 0.011, '#ffe3d3', {}, 6)); return g; };
  F.gimbapPc = (r = 0.3) => grp(cyl(r, r, 0.22, '#173425', { r: 0.65 }), disc(r * 0.93, '#fffdf4', { r: 0.7 }).at(0, 0.112, 0), M.gimbapFace(r).at(0, 0.115, 0)).at(0, 0.11, 0);
  F.porkFry = (m = '#e8a23c', s = 1, sd = 1) => M.bump(cap(0.15, 0.32, m, { r: 0.7 }), 0.13, 9, sd).ro(0, 0, PI / 2).sz(s);
  F.shrimp = (s = 0.6) => G.makeIng('shrimp').sz(s);
  F.meatball = (c = '#8a4b2c') => M.bump(sph(0.15, c, { r: 0.6 }), 0.1, 7);
  F.chunk = (m, s = 0.16, sd = 1) => M.bump(sph(1, m, { r: 0.5 }), 0.22, 3, sd).sz(s, s * 0.75, s * 0.85);
  F.liquid = (r, c, o) => disc(r, c, Object.assign({ r: 0.12, env: 1.1 }, o));
  F.bowl = (r = 1.2, h = 0.75, c = '#fffaf0', rim = '#2453c9', o) => grp(lat([[0, 0], [r * 0.42, 0], [r * 0.45, 0.07], [r * 0.72, h * 0.3], [r * 0.94, h * 0.7], [r, h], [r * 0.95, h * 1.01], [r * 0.88, h * 0.72], [r * 0.66, h * 0.36], [r * 0.3, Math.min(0.16, h * 0.28)], [0, Math.min(0.16, h * 0.28)]], c, Object.assign({ r: 0.22, env: 0.8, side: 1 }, o), 48), tor(r * 0.975, 0.028, rim).ro(PI / 2, 0, 0).at(0, h, 0));
  F.plate = (r = 1.5, c = '#fffdf6', rim = '#2453c9') => grp(lat([[0, 0], [r * 0.6, 0], [r * 0.68, 0.05], [r, 0.17], [r, 0.2], [r * 0.7, 0.1], [r * 0.6, 0.07], [0, 0.07]], c, { r: 0.2, env: 0.8, side: 1 }, 56), tor(r * 0.985, 0.022, rim).ro(PI / 2, 0, 0).at(0, 0.19, 0));
  F.noodles = (r, c, y = 0) => M.nest(c, r, 12, { r: 0.35 }).at(0, y, 0);

  // ================= 가열 중인 음식 (색이 익음 정도 k에 따라 변함) =================
  // 반환: { g, tick?(dt,k,heat), flip?() }
  const spread = (n, r, f, sd = 3) => { const rn = G.seeded(sd), g = grp(); for (let i = 0; i < n; i++) { const a = rn() * PI * 2, q = Math.sqrt(rn()) * r; const o = f(i, rn); o.position.add(new T.Vector3(Math.cos(a) * q, rn() * 0.12, Math.sin(a) * q)); o.rotation.y += rn() * 6; o.userData.home = o.position.clone(); g.add(o); } return g; };
  const jump = (g, h = 0.9) => { G.run(0.55, (t) => g.children.forEach((o, i) => { if (o.userData.home) o.position.y = o.userData.home.y + Math.sin(t * PI) * h * (0.5 + ((i * 37) % 10) / 14); }), G.ease.lin); };
  const flipper = (pieces) => () => pieces.forEach((o, i) => { const r0 = o.rotation.x, y0 = o.position.y; G.run(0.6, (t) => { o.rotation.x = r0 + PI * t; o.position.y = y0 + Math.sin(t * PI) * (1.3 + (i % 3) * 0.15); }, G.ease.io); });
  const bob = (g, t) => g.children.forEach((o, i) => { if (o.userData.home) { o.position.y = o.userData.home.y + Math.sin(G.time * 3 + i * 1.7) * 0.05 * t; o.position.x = o.userData.home.x + Math.sin(G.time * 1.3 + i) * 0.09 * t; } });
  G.cookFood = {
    spinach: () => { const m = ck('#5fa552', '#1f8a2c', { side: 1 }), g = spread(14, 0.55, (i, r) => leaf(0.22, 0.6, m, {}, 0.4).ro(1.2 + r() * 0.5, 0, r() - 0.5).at(0, 0.05, 0)); return { g, tick: (d, k, h) => bob(g, h) }; },
    vegStir: () => { const a = ck('#ffb066', '#f0701a'), b = ck('#a5835f', '#6a4024'), c = ck('#dcecaa', '#b3cc62'); const ms = [a, b, c], g = spread(48, 0.95, (i) => M.mesh(M.gCube, ms[i % 3]).sz(0.42, 0.06, 0.06).at(0, 0.06, 0)); return { g, toss: () => jump(g) }; },
    eggSheet: () => { const m = ck('#ffdf5a', '#f7c33a', { r: 0.3 }), g = grp(M.bump(cyl(1.15, 1.15, 0.06, m, null, 44), 0.02, 5).at(0, 0.06, 0)); return { g, flip: flipper(g.children) }; },
    stew: () => { const b = ck('#d9a565', '#b8692a', { r: 0.15, env: 1 }), g = grp(disc(1.2, b).at(0, 0, 0)), s = spread(22, 0.95, (i) => (i % 3 === 0 ? box(0.26, 0.22, 0.26, '#fffbee', {}, 0.03) : i % 3 === 1 ? M.mesh(new T.CylinderGeometry(0.2, 0.2, 0.08, 16, 1, false, 0, PI), '#b9d873') : F.chunk('#efd28d', 0.16, i)).at(0, 0.02, 0)); g.add(s); return { g, tick: (d, k, h) => bob(s, h) }; },
    friedrice: () => { const r = ck('#fffdf4', '#f1cd83'), rn = G.seeded(5), g = grp(); for (let j = 0; j < 14; j++) { const L = []; for (let i = 0; i < 26; i++) L.push({ p: [(rn() - 0.5) * 0.5, rn() * 0.16, (rn() - 0.5) * 0.5], r: [rn() * 3, rn() * 3, rn() * 3], s: 1.25 }); const c = grp(inst(M.gGrain, r, L)), a = rn() * 6.3, q = Math.sqrt(rn()) * 0.8; c.at(Math.cos(a) * q, 0.05, Math.sin(a) * q); c.userData.home = c.position.clone(); g.add(c); } [['#ffd84a', 14, 0.13], ['#6fbf3f', 14, 0.07], ['#ff9640', 12, 0.07], ['#58a83f', 10, 0.06]].forEach(([c, n, s]) => spread(n, 0.9, (i) => F.chunk(c, s, i).at(0, 0.16, 0), n * s * 100).children.slice().forEach((o) => g.add(o))); return { g, toss: () => jump(g, 1.3) }; },
    dumplings: () => { const m = ck('#fdf6e4', '#f6e3bd', { r: 0.3, env: 0.7 }), g = grp(); for (let i = 0; i < 7; i++) { const a = (i / 6) * PI * 2; g.add(F.dumpling(m, 0.85).ro(0, i === 6 ? 0.3 : -a + PI / 2, 0).at(i === 6 ? 0 : Math.cos(a) * 0.82, 0.02, i === 6 ? 0 : Math.sin(a) * 0.82)); } return { g }; },
    porkFry: () => { const m = ck('#fbeed6', '#dd8a24', { r: 0.7 }), g = spread(13, 0.85, (i) => grp(F.porkFry(m, 1.1, i + 1)).at(0, 0, 0)); return { g, tick: (d, k, h) => bob(g, 0.6 + h), toss: () => jump(g, 0.7) }; },
    okonomiyaki: () => { const m = ck('#f3ecc4', '#c67a2c', { r: 0.7 }), s = grp(M.bump(lat([[0, -0.12], [1.02, -0.12], [1.11, -0.05], [1.11, 0.06], [1.02, 0.13], [0.5, 0.15], [0, 0.15]], m, null, 48), 0.05, 8)), g = grp(s); [['#cfe89a', 16], ['#f79a7c', 7]].forEach(([c, n]) => spread(n, 0.85, (i) => F.chunk(c, 0.1, i).at(0, 0.09, 0), n).children.slice().forEach((o) => s.add(o))); s.position.y = 0.14; return { g, flip: flipper([s]) }; },
    dashi: () => { const w = ck('#e6f1ee', '#e0b862', { r: 0.1, o: 0.82, env: 1 }), g = grp(disc(1.2, w)), s = spread(14, 0.9, (i) => (i < 4 ? box(0.7, 0.04, 0.26, '#2f3d22', { r: 0.7 }, 0.01) : leaf(0.1, 0.3, '#d9967a', {}, 0.6).ro(1.3, 0, 0)).at(0, 0.0, 0)); g.add(s); return { g, tick: (d, k, h) => bob(s, h) }; },
    phoBroth: () => { const w = ck('#d9c9b4', '#c98a3c', { r: 0.1, o: 0.88, env: 1 }), g = grp(disc(1.2, w)), s = spread(12, 0.85, (i) => (i < 4 ? grp(cap(0.1, 0.5, '#fff6e6').ro(0, 0, PI / 2), sph(0.15, '#fff6e6').at(0.32, 0, 0.05), sph(0.15, '#fff6e6').at(-0.32, 0, 0.05)) : i < 7 ? M.half('#d99a4a', '#fff3d6', 0.28).at(0, 0.1, 0) : grp([0, 1, 2, 3, 4, 5, 6, 7].map((j) => cone(0.035, 0.15, '#6b3a1c').ro(0, 0, -PI / 2).at(0.09, 0, 0)).map((o, j) => grp(o).ro(0, (j * PI) / 4, 0)))).at(0, 0.02, 0)); g.add(s); return { g, tick: (d, k, h) => bob(s, h) }; },
    noodles: () => { const m = ck('#fff3c9', '#f7d774'), w = grp(M.nest(m, 0.95, 14)), g = grp(disc(1.2, '#eef5ee', { r: 0.1, o: 0.7, env: 1 }), w); return { g, tick: (d, k, h) => { w.rotation.y += d * h * 1.4; w.position.y = -0.1 + Math.sin(G.time * 5) * 0.04 * h; } }; },
    ricenoodle: () => { const m = ck('#eef0f2', '#fffaf0'), w = grp(M.nest(m, 0.95, 14)), g = grp(disc(1.2, '#eef5ee', { r: 0.1, o: 0.7, env: 1 }), w); return { g, tick: (d, k, h) => { w.rotation.y += d * h * 1.4; } }; },
    pasta: () => { const m = ck('#f6d069', '#ffe39a'), g = grp(disc(1.2, '#f2f5ea', { r: 0.1, o: 0.7, env: 1 })), st = grp(Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * PI * 2; return cyl(0.028, 0.028, 2.1, m, null, 6).ro(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35).at(Math.cos(a) * 0.45, 0.55, Math.sin(a) * 0.45); })), w = grp(M.nest(m, 0.95, 13)); g.add(st, w); w.scale.setScalar(0.01); return { g, tick: (d, k, h) => { const q = G.clamp(k * 1.6); st.position.y = -q * 1.7; st.visible = q < 0.98; w.scale.setScalar(Math.max(0.01, q)); w.rotation.y += d * h; } }; },
    tomatoSauce: () => { const m = ck('#f2604a', '#c4271a', { r: 0.2, env: 0.8 }), b = M.bump(cyl(1.1, 1.05, 0.16, m, null, 40), 0.06, 5), s = spread(16, 0.85, (i) => F.chunk(i % 3 ? '#e8372a' : '#f8efd2', i % 3 ? 0.14 : 0.07, i).at(0, 0.1, 0)); const g = grp(b.at(0, 0.08, 0), s); return { g, toss: () => jump(s, 0.4), tick: (d, k, h) => bob(s, h * 0.6) }; },
    beefStir: () => { const m = ck('#cc4a4a', '#7a4326', { r: 0.6 }), g = spread(44, 0.95, (i) => F.chunk(m, 0.13, i).at(0, 0.1, 0)); return { g, toss: () => jump(g) }; },
    spices: () => { const o = ck('#fdf8e6', '#e0a13a'), p = ck('#e0a040', '#b8601a', { r: 0.9 }), g = grp(disc(1.05, '#e8b64a', { r: 0.1, o: 0.6 }).at(0, 0.03, 0), spread(40, 0.9, (i) => (i % 2 ? M.mesh(M.gCube, o).sz(0.13) : M.mesh(M.gBall, p).sz(0.055)).at(0, 0.07, 0))); return { g, toss: () => jump(g.children[1], 0.6) }; },
    curry: () => { const m = ck('#f7c98a', '#d97a14', { r: 0.2, env: 0.8 }), c = ck('#f7c3a8', '#e0a04c'), g = grp(disc(1.2, m)), s = spread(18, 0.92, (i) => (i % 2 ? F.chunk(c, 0.2, i) : F.chunk('#f5d27a', 0.16, i)).at(0, 0.02, 0)); g.add(s); return { g, tick: (d, k, h) => bob(s, h) }; },
    tortilla: () => { const m = ck('#fbe9b8', '#e9b860', { r: 0.8 }), g = grp([[-0.55, 0], [0.55, 0.1]].map(([x, z], i) => M.bump(cyl(0.52, 0.52, 0.05, m, null, 34), 0.03, 7, i).at(x, 0.06, z))); return { g, flip: flipper(g.children) }; },
    pizza: (pre) => { const m = ck('#fbeccb', '#dc9a48', { r: 0.8 }), g = grp(G.pizzaBase(m)); if (pre) { g.add(pre); } return { g }; },
  };
  G.pizzaBase = (m = '#fbeccb', r = 1.45) => grp(M.bump(lat([[0, 0], [r, 0], [r * 1.06, 0.07], [r * 1.02, 0.17], [r * 0.93, 0.16], [r * 0.87, 0.07], [0, 0.07]], m, m.isMaterial ? undefined : { r: 0.8 }, 56), 0.03, 5));

  // ================= 고명: 접시에 올릴 수 있는 것 =================
  const TP = (G.top = {
    // 비빔밥 나물(큰 덩어리)
    nSpinach: () => grp([0, 1, 2, 3, 4, 5, 6].map((i) => leaf(0.13, 0.36, i % 2 ? '#1f7a2b' : '#2f8f34', {}, 0.5).ro(1.3, i * 0.9, 0.2).at(Math.cos(i * 0.9) * 0.05, 0.05 + (i % 3) * 0.03, Math.sin(i * 0.9) * 0.05))),
    nCarrot: () => pile('carrot', '채', 0.3), nSprout: () => grp([0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i * 0.9; return [tube([[Math.cos(a) * -0.2, 0.05, Math.sin(a) * -0.2], [0, 0.12 + (i % 3) * 0.03, 0.03], [Math.cos(a) * 0.22, 0.07, Math.sin(a) * 0.22]], 0.02, '#fffbe8', {}, 8), sph(0.045, '#f4d34a').at(Math.cos(a) * 0.23, 0.08, Math.sin(a) * 0.23)]; })),
    nMushroom: () => pile('shiitake', '채', 0.3), nRadish: () => pile('radish', '채', 0.3), nEgg: () => pile('egg', '채', 0.3), nBeef: () => grp([0, 1, 2, 3, 4, 5, 6, 7].map((i) => F.chunk('#7a4326', 0.12, i).at(Math.cos(i * 2.4) * 0.17, 0.08 + (i % 2) * 0.05, Math.sin(i * 2.4) * 0.17))),
    friedEgg: () => F.friedEgg(0.42), gochujang: () => M.bump(sph(1, '#c41e14', { r: 0.2, env: 0.9 }), 0.1, 4).sz(0.17, 0.1, 0.17).at(0, 0.05, 0),
    sesame: () => inst(M.gBall, '#f7e6bd', Array.from({ length: 12 }, () => ({ p: [G.rand(-0.25, 0.25), 0.03, G.rand(-0.25, 0.25)], s: [0.028, 0.014, 0.018], r: [0, G.rand(6), 0] }))),
    scallion: () => grp([0, 1, 2, 3, 4].map((i) => grp(cyl(0.06, 0.06, 0.05, '#58a83f', {}, 12), cyl(0.03, 0.03, 0.055, '#eef7cf', {}, 10)).ro(i * 0.3, 0, i * 0.2).at(Math.cos(i * 1.9) * 0.14, 0.04, Math.sin(i * 1.9) * 0.14))),
    chiliRing: () => grp(tor(0.08, 0.03, '#e02a1f').ro(PI / 2, 0, 0).at(0, 0.04, 0), sph(0.018, '#ffe9a8').at(0.03, 0.04, 0)),
    gimbap: () => F.gimbapPc(0.32), danmuji: () => grp(M.mesh(new T.CylinderGeometry(0.22, 0.22, 0.06, 20, 1, false, 0, PI), '#ffd21f')).at(0, 0.04, 0),
    kimchi: () => grp([0, 1, 2].map((i) => vg(M.bump(leaf(0.17, 0.42, '#fff', {}, 0.45), 0.05, 12, i), [[0, '#ffdcb0'], [0.45, '#ee6636'], [1, '#c22d14']], 'y', { side: 1, r: 0.22 }).ro(1.3, i * 2, 0.1).at(0, 0.06 + i * 0.05, 0))),
    tofu: () => box(0.26, 0.2, 0.26, '#fffbee', {}, 0.03).at(0, 0.09, 0), zucchini: () => grp(M.mesh(new T.CylinderGeometry(0.24, 0.24, 0.07, 18, 1, false, 0, PI), '#8cc751'), M.mesh(new T.CylinderGeometry(0.21, 0.21, 0.075, 18, 1, false, 0, PI), '#eef3c0')).at(0, 0.05, 0),
    peas: () => grp([0, 1, 2].map((i) => sph(0.065, '#7cc443').at(Math.cos(i * 2.1) * 0.09, 0.05, Math.sin(i * 2.1) * 0.09))), carrotDice: () => grp([0, 1, 2].map((i) => box(0.1, 0.1, 0.1, '#ff9640', {}, 0.02).ro(0, i, 0).at(Math.cos(i * 2.1) * 0.1, 0.05, Math.sin(i * 2.1) * 0.1))),
    dumpling: () => F.dumpling('#f9ebcb', 0.95), soyDish: () => grp(F.bowl(0.34, 0.16, '#fffaf0', '#d23a2a'), F.liquid(0.27, '#3a1c10').at(0, 0.11, 0)),
    pork: () => grp([1, 2, 3].map((i) => F.porkFry('#dd8a24', 0.95, i).ro(0, i * 1.2, PI / 2).at(Math.cos(i * 2.1) * 0.16, 0.14 + (i === 3 ? 0.14 : 0), Math.sin(i * 2.1) * 0.14))),
    sauceSweet: { draw: '#d8571a', r: 0.12 }, pineapple: () => box(0.2, 0.08, 0.18, '#ffd84a', {}, 0.03).at(0, 0.05, 0), cucumber: () => grp(cyl(0.2, 0.2, 0.05, '#3f8a35', {}, 20), cyl(0.18, 0.18, 0.055, '#d9efb4', {}, 20)).at(0, 0.04, 0),
    paprika: () => box(0.24, 0.05, 0.07, '#f0b91e', {}, 0.02).at(0, 0.04, 0), nigiri: () => F.nigiri(), wasabi: () => M.bump(sph(1, '#9ccc5c'), 0.14, 6).sz(0.13, 0.1, 0.13).at(0, 0.06, 0), gari: () => grp([0, 1, 2].map((i) => leaf(0.13, 0.22, '#ffc4b5', {}, 0.5).ro(1.2, i * 2, 0).at(0, 0.05 + i * 0.02, 0))),
    sauceBrown: { draw: '#5a2814', r: 0.075 }, mayo: { draw: '#fffbe6', r: 0.05 }, bonito: () => { const g = grp([0, 1, 2].map((i) => leaf(0.1, 0.32, i % 2 ? '#e3a584' : '#c98468', { r: 0.7 }, 0.5).ro(0.9, i * 2.1, 0).at(0, 0.03, 0))); g.userData.dance = 1; return g; },
    aonori: () => inst(M.gBall, '#2f7d32', Array.from({ length: 14 }, () => ({ p: [G.rand(-0.25, 0.25), 0.03, G.rand(-0.25, 0.25)], s: 0.018 }))),
    halfEgg: () => F.halfEgg(0.22).at(0, 0.15, 0), noriSheet: () => box(0.5, 0.62, 0.02, '#173425', { r: 0.6 }, 0.008).ro(-0.35, 0, 0).at(0, 0.3, 0), corn: () => grp([0, 1, 2, 3, 4, 5].map((i) => sph(0.055, '#ffd034', { r: 0.25 }).at(Math.cos(i * 2.2) * 0.12, 0.05, Math.sin(i * 2.2) * 0.12))),
    chashu: () => grp(cyl(0.36, 0.36, 0.07, '#9c5a34'), disc(0.34, '#e7b795').at(0, 0.037, 0), tor(0.24, 0.022, '#fff0e2').ro(PI / 2, 0, 0).at(0, 0.037, 0), tor(0.12, 0.02, '#fff0e2').ro(PI / 2, 0, 0).at(0, 0.037, 0)).ro(0.12, 0, 0).at(0, 0.06, 0), nSprout2: () => TP.nSprout(),
    tomatoSauce: { draw: '#d8331f', r: 0.17, flat: 0.25 }, mozz: () => M.bump(cyl(0.27, 0.29, 0.07, '#fffdf2', { r: 0.25, env: 0.6 }, 24), 0.05, 8, 2).at(0, 0.05, 0), basil: () => grp(leaf(0.13, 0.34, '#2f8f34', { r: 0.35 }, 0.12).ro(1.45, 0, 0).at(0, 0.05, -0.15)), basilTop: () => grp([0, 1, 2].map((i) => leaf(0.13, 0.32, '#39a03a', { r: 0.35 }, 0.3).ro(0.9, i * 2.1, 0).at(0, 0.03, 0))),
    olive: () => tor(0.075, 0.035, '#2c2436').ro(PI / 2, 0, 0).at(0, 0.05, 0), mushroomS: () => box(0.26, 0.05, 0.2, '#f0dfc3', {}, 0.05).at(0, 0.04, 0), meatball: () => F.meatball().at(0, 0.12, 0),
    parmesan: () => inst(M.gCube, '#fff3c4', Array.from({ length: 12 }, () => ({ p: [G.rand(-0.22, 0.22), 0.04, G.rand(-0.22, 0.22)], s: [0.1, 0.018, 0.018], r: [G.rand(1), G.rand(6), 0] }))),
    tomatoW: () => { const w = PI * 0.42; return grp(grp(grp(M.mesh(new T.SphereGeometry(0.3, 14, 14, 0, w), '#e8372a', { r: 0.2, side: 1 }), [0, w].map((f, i) => grp(M.mesh(new T.CircleGeometry(0.297, 20, -PI / 2, PI), '#f5705a', { r: 0.35, side: 1 }), [-0.13, 0, 0.13].map((y) => sph(1, '#ffd98a').sz(0.02, 0.035, 0.012).at(0.17, y, i ? -0.004 : 0.004))).ro(0, PI + f, 0))).ro(0, PI / 2 - w / 2, 0)).ro(PI / 2, 0, 0).at(0, 0.27, 0)); }, leafG: () => vg(M.bump(leaf(0.26, 0.55, '#fff', {}, 0.4), 0.05, 14), [[0, '#f3f5d2'], [0.4, '#a7d85c'], [1, '#4f9f35']], 'y', { side: 1 }).ro(1, 0, 0).at(0, 0.05, -0.2), radishS: () => grp(cyl(0.16, 0.16, 0.035, '#e0457a', {}, 20), cyl(0.145, 0.145, 0.04, '#fffef8', {}, 20)).at(0, 0.03, 0), dressing: { draw: '#f2e2a0', r: 0.05 },
    beefT: () => grp([0, 1, 2, 3, 4].map((i) => F.chunk('#7a4326', 0.11, i).at(Math.cos(i * 1.26) * 0.12, 0.08, Math.sin(i * 1.26) * 0.1))), tomatoD: () => grp([0, 1, 2, 3].map((i) => box(0.12, 0.12, 0.12, '#ee4a38', {}, 0.03).ro(0, i, 0).at(Math.cos(i * 1.57) * 0.1, 0.07, Math.sin(i * 1.57) * 0.1))), guac: () => M.bump(sph(1, '#a8c95a'), 0.12, 6).sz(0.18, 0.11, 0.18).at(0, 0.06, 0), cilantro: () => grp([0, 1, 2, 3, 4].map((j) => sph(1, '#3f9a3a').sz(0.08, 0.02, 0.07).at(Math.cos(j * 1.25) * 0.09, 0.04, Math.sin(j * 1.25) * 0.09)), tube([[0, 0.03, 0], [0.12, 0.04, 0.12]], 0.012, '#6fae45', {}, 3)), limeW: () => grp(M.mesh(new T.CylinderGeometry(0.2, 0.2, 0.09, 18, 1, false, 0, PI), '#7fc23c'), M.mesh(new T.CylinderGeometry(0.175, 0.175, 0.095, 18, 1, false, 0, PI), '#e4f2b0')).at(0, 0.05, 0), hotsauce: { draw: '#d6281c', r: 0.045 }, sourcream: { draw: '#fffefa', r: 0.055 }, cabbageS: () => pile('cabbage', '채', 0.24),
    chickenC: () => grp([0, 1].map((i) => F.chunk('#dc9438', 0.2, i + 2).at(i * 0.26 - 0.13, 0.1, i * 0.1))), yogurtS: { draw: '#fffefa', r: 0.055 }, naan: () => M.bump(cyl(0.5, 0.5, 0.07, '#efcf95', { r: 0.8 }, 30), 0.06, 7).sz(1, 1, 0.72).at(0, 0.05, 0), cashew: () => tor(0.08, 0.035, '#f0d7a3', {}, PI * 1.2).ro(PI / 2, 0, 0).at(0, 0.05, 0),
    beefSlice: () => M.bump(box(0.44, 0.035, 0.3, '#b9705c', { r: 0.4 }, 0.015), 0.06, 7).at(0, 0.05, 0), rawBeef: () => M.bump(box(0.44, 0.035, 0.3, '#d9545a', { r: 0.4 }, 0.015), 0.06, 7).at(0, 0.05, 0), onionS: () => tor(0.17, 0.02, '#fffdf4').ro(PI / 2, 0, 0).at(0, 0.04, 0), strawberryT: () => G.makeIng('strawberry').sz(0.4),
    flower: () => grp([0, 1, 2, 3, 4].map((i) => sph(1, '#ff9fc0').sz(0.09, 0.025, 0.06).ro(0, -i * 1.257, 0).at(Math.cos(i * 1.257) * 0.09, 0.04, Math.sin(i * 1.257) * 0.09)), sph(0.05, '#ffd83d').at(0, 0.05, 0)),
    shrimpT: () => F.shrimp(0.55).ro(-1.2, 0, 0).at(0, 0.1, 0.2), salmonT: () => M.bump(box(0.5, 0.09, 0.32, '#ff8a5c', { r: 0.3 }, 0.04), 0.05, 5).at(0, 0.07, 0), mushT: () => G.makeIng('mushroom').sz(0.42),
  });
  /** 고명 하나 만들기 */
  G.makeTop = (id) => { const t = TP[id]; if (typeof t === 'function') { const g = grp(t()); return g; } return M.bump(sph(1, t.draw, { r: 0.2, env: 0.8 }, 10), 0.05, 4).sz(t.r * 1.25, t.r * (t.flat || 0.6), t.r * 1.25); };
  G.isDraw = (id) => typeof TP[id] === 'object';

  // ================= 완성 요리의 바탕 그릇 =================
  // y = 고명이 놓이는 높이 함수
  const dome = (r, h, b) => (x, z) => b + h * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (r * r)));
  const flat = (h) => () => h;
  G.base = {
    bibimbap: () => ({ g: grp(F.bowl(1.45, 0.8, '#c99a3c', '#e8c46a', { m: 0.65, r: 0.28 }), M.rice(1.18, 0.34, 420).at(0, 0.5, 0)), y: dome(1.18, 0.34, 0.5), r: 1.05 }),
    gimbap: () => ({ g: grp(box(3.2, 0.14, 1.7, '#8a5327', { r: 0.6 }, 0.06).at(0, 0.09, 0), box(2.9, 0.03, 1.4, '#a5673a', {}, 0.01).at(0, 0.165, 0)), y: flat(0.18), r: 1.35, rz: 0.62 }),
    kimchi: () => ({ g: grp(F.bowl(1.35, 0.6, '#fffaf0', '#2453c9'), M.bump(sph(1, '#d8472a', { r: 0.4 }, 64), 0.1, 6).sz(1.02, 0.22, 1.02).at(0, 0.36, 0)), y: dome(1.02, 0.22, 0.36), r: 0.9 }),
    ttukbaegi: () => ({ g: grp(lat([[0, 0], [0.8, 0], [1.15, 0.2], [1.3, 0.55], [1.24, 0.85], [1.34, 0.95], [1.34, 1.02], [1.18, 1], [1.1, 0.6], [0, 0.5]], '#3a2a24', { r: 0.35, side: 1 }, 48), F.liquid(1.16, '#a8662a').at(0, 0.84, 0), box(0.5, 0.12, 0.25, '#3a2a24', {}, 0.05).at(1.42, 0.85, 0), box(0.5, 0.12, 0.25, '#3a2a24', {}, 0.05).at(-1.42, 0.85, 0)), y: flat(0.82), r: 0.95, soup: 1 }),
    friedrice: () => { const g = grp(F.plate(1.5, '#fffdf6', '#d23a2a')), rn = G.seeded(4), L = []; for (let i = 0; i < 420; i++) { const a = rn() * PI * 2, q = Math.sqrt(rn()) * 0.98, y = Math.sqrt(1 - q * q); L.push({ p: [Math.cos(a) * q * 0.95, 0.1 + y * 0.62, Math.sin(a) * q * 0.95], r: [rn() * 3, rn() * 3, rn() * 3], s: 1.2, c: rn() > 0.8 ? '#ffd84a' : '#f1cd83' }); } g.add(sph(1, '#ecc67a', { r: 0.8 }).sz(0.93, 0.6, 0.93).at(0, 0.1, 0), inst(M.gGrain, '#fff', L)); return { g, y: dome(0.95, 0.62, 0.1), r: 0.8 }; },
    steamer: () => ({ g: G.props.basket(1.45), y: flat(0.3), r: 1.05 }),
    tangsuyuk: () => ({ g: F.plate(1.55, '#fffdf6', '#d23a2a'), y: flat(0.08), r: 1.05 }),
    sushi: () => ({ g: grp(box(3.1, 0.12, 1.7, '#e3b878', { r: 0.6 }, 0.03).at(0, 0.26, 0), box(0.16, 0.2, 1.5, '#d3a463', {}, 0.02).at(-1, 0.1, 0), box(0.16, 0.2, 1.5, '#d3a463', {}, 0.02).at(1, 0.1, 0)), y: flat(0.33), r: 1.3, rz: 0.62 }),
    okonomiyaki: () => ({ g: grp(cyl(1.6, 1.55, 0.12, '#2b2b30', { r: 0.4, m: 0.5 }, 48).at(0, 0.06, 0), M.bump(lat([[0, -0.13], [1.1, -0.13], [1.2, -0.05], [1.2, 0.06], [1.1, 0.14], [0.55, 0.16], [0, 0.16]], '#d99a48', { r: 0.7 }, 48), 0.05, 8).at(0, 0.26, 0), Array.from({ length: 22 }, (_, i) => F.chunk(i % 3 ? '#cfe89a' : '#f7b08a', 0.08, i).at(Math.cos(i * 2.4) * Math.sqrt((i + 0.5) / 22) * 1.05, 0.4, Math.sin(i * 2.4) * Math.sqrt((i + 0.5) / 22) * 1.05))), y: flat(0.4), r: 1.0 }),
    ramen: () => ({ g: grp(F.bowl(1.45, 0.95, '#b3261c', '#fff3dc'), F.liquid(1.3, '#d99a4c').at(0, 0.78, 0), F.noodles(1.0, '#f7d774', 0.6)), y: flat(0.86), r: 0.95, soup: 1 }),
    pizzaRaw: () => ({ g: G.pizzaBase(), y: flat(0.08), r: 1.15 }),
    pizza: () => ({ g: grp(cyl(1.85, 1.85, 0.12, '#b97a42', { r: 0.6 }, 48).at(0, 0.06, 0), box(1, 0.12, 0.42, '#b97a42', {}, 0.05).at(2.1, 0.06, 0), G.pizzaBase('#dc9a48').at(0, 0.12, 0)), y: flat(0.21), r: 1.15 }),
    spaghetti: () => ({ g: grp(F.plate(1.6, '#fffdf6', '#3b9a55'), F.noodles(0.95, '#ffdf94', 0.05), M.bump(sph(1, '#c9301d', { r: 0.25, env: 0.7 }), 0.12, 5).sz(0.62, 0.17, 0.62).at(0, 0.36, 0)), y: dome(0.95, 0.42, 0.08), r: 0.85 }),
    salad: () => ({ g: grp(F.bowl(1.5, 0.75, '#d9a063', '#c08447', { r: 0.6 }), M.bump(sph(1, '#8fc84a', { r: 0.7 }, 40), 0.12, 7).sz(1.12, 0.24, 1.12).at(0, 0.46, 0), grp(Array.from({ length: 24 }, (_, i) => vg(M.bump(leaf(0.4, 0.72, '#fff', {}, 0.35), 0.05, 14, i), [[0, '#f3f5d2'], [0.4, '#a7d85c'], [1, '#4f9f35']], 'y', { side: 1 }).ro(1.15, 0, 0).at(0, 0.5 + (i % 3) * 0.05 - (i > 11 ? 0.06 : 0), i > 11 ? 0.42 : -0.1)).map((o, i) => grp(o).ro(0, i * 2.4, 0)))), y: dome(1.25, 0.3, 0.48), r: 1.05 }),
    taco: () => { const g = grp(F.plate(1.7, '#2f9aa0', '#fffaf0')); [-0.62, 0, 0.62].forEach((x) => g.add(G.tacoShell().at(x, 0.12, 0))); return { g, y: (x, z) => (Math.abs(z) < 0.75 ? 0.42 : 0.12), snapX: [-0.62, 0, 0.62], r: 1.1, rz: 0.55 }; },
    curry: () => ({ g: grp(F.bowl(1.45, 0.72, '#c0793a', '#ffd27a', { m: 0.6, r: 0.3 }), F.liquid(1.25, '#dd8218').at(0, 0.55, 0), grp(M.rice(0.62, 0.36, 160)).at(-0.5, 0.52, -0.25)), y: (x, z) => ((x + 0.5) ** 2 + (z + 0.25) ** 2 < 0.36 ? 0.82 : 0.56), r: 1.0 }),
    pho: () => ({ g: grp(F.bowl(1.5, 0.95, '#fffaf0', '#2f7a5c'), F.liquid(1.35, '#d9a45a').at(0, 0.78, 0), F.noodles(1.0, '#fffaf2', 0.6)), y: flat(0.86), r: 0.98, soup: 1 }),
  };
  G.tacoShell = () => { const g = new T.CylinderGeometry(0.62, 0.62, 0.05, 30, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = (x / 0.62) * 1.25, R = 0.3; p.setXYZ(i, Math.sin(a) * (R - y), R - Math.cos(a) * (R - y) + Math.max(0, Math.abs(a) - 0.9) * 0.55, z * 1.05); } g.computeVertexNormals(); return M.mesh(g, '#f0bd55', { r: 0.8, side: 1 }); };

  /** 기본 고명까지 올린 완성 요리(도감 그림, 손님상) */
  G.fullDish = (rid) => {
    const r = G.recipe[rid], p = r.steps.find((s) => s.type === 'plate' && !s.pre), b = G.base[p.base](), g = grp(b.g), rn = G.seeded(rid.length * 13 + 5);
    (p.show || []).forEach(([id, x, z, a]) => { if (G.isDraw(id)) { for (let i = 0; i < 120; i++) { const t = i / 119, xx = (t - 0.5) * 1.7 * b.r, zz = Math.sin(t * PI * 5) * 0.55 * (b.rz || b.r); if (xx * xx + zz * zz < b.r * b.r * 1.05) g.add(G.makeTop(id).at(xx, b.y(xx, zz), zz)); } } else g.add(G.makeTop(id).ro(0, a ?? rn() * 6, 0).at(x, b.y(x, z), z)); });
    return g;
  };
  void cap; void cone; void put; void mt;
})();
