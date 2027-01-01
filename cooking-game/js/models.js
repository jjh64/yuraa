'use strict';
/* 모델 1: 도형 도구와 재료. 모든 모델은 코드로 만든다(외부 3D 파일 없음). 바닥은 y=0. */
(() => {
  const T = THREE, M = (G.M = {}), PI = Math.PI;
  // 체인용 짧은 이름: at=위치, ro=회전, sz=크기
  T.Object3D.prototype.at = function (x, y, z) { this.position.set(x, y, z); return this; };
  T.Object3D.prototype.ro = function (x, y, z) { this.rotation.set(x, y, z, 'YXZ'); return this; };
  T.Object3D.prototype.sz = function (x, y, z) { y === undefined ? this.scale.setScalar(x) : this.scale.set(x, y, z); return this; };

  const cache = {};
  /** 재질. r=거칠기 m=금속 o=투명도 e=자체발광 vc=정점색 side */
  const mt = (M.mt = (c, o = {}) => {
    const k = c + JSON.stringify(o);
    if (cache[k]) return cache[k];
    const m = new T.MeshStandardMaterial({ color: o.vc ? '#fff' : c, roughness: o.r ?? 0.55, metalness: o.m ?? 0, vertexColors: !!o.vc, envMapIntensity: o.env ?? (o.m ? 1 : 0.35) });
    if (o.o !== undefined) { m.transparent = true; m.opacity = o.o; m.depthWrite = o.dw ?? false; }
    if (o.e) { m.emissive = new T.Color(o.e); m.emissiveIntensity = o.ei ?? 1; }
    if (o.side) m.side = T.DoubleSide;
    if (o.flat) m.flatShading = true;
    return (cache[k] = m);
  });
  /** 익으면 색이 변하는 재질 */
  M.ck = (raw, done, o = {}) => {
    const m = mt(raw, Object.assign({ ckid: Math.random() }, o)).clone();
    m.userData.cook = [new T.Color(raw), new T.Color(done), new T.Color('#2a1a12')];
    return m;
  };
  M.setCook = (g, k, burn = 0) => g.traverse((o) => {
    const c = o.material && o.material.userData && o.material.userData.cook;
    if (c) o.material.color.lerpColors(c[0], c[1], G.clamp(k)).lerp(c[2], G.clamp(burn) * 0.75);
  });
  const mesh = (M.mesh = (g, c, o) => {
    const m = new T.Mesh(g, c.isMaterial ? c : mt(c, o));
    m.castShadow = !(o && o.o !== undefined); m.receiveShadow = true; return m;
  });
  const grp = (M.grp = (...a) => { const g = new T.Group(); a.flat(9).forEach((x) => x && g.add(x)); return g; });
  const geos = {};
  const geo = (k, f) => geos[k] || (geos[k] = f());
  const sph = (M.sph = (r, c, o, s = 20) => mesh(geo(`s${s}`, () => new T.SphereGeometry(1, s, Math.round(s * 0.7))), c, o).sz(r));
  const cyl = (M.cyl = (a, b, h, c, o, s = 28) => mesh(geo(`c${a}|${b}|${h}|${s}`, () => new T.CylinderGeometry(a, b, h, s)), c, o));
  const cone = (M.cone = (r, h, c, o, s = 16) => mesh(geo(`k${r}|${h}|${s}`, () => new T.ConeGeometry(r, h, s)), c, o));
  const cap = (M.cap = (r, l, c, o) => mesh(geo(`p${r}|${l}`, () => new T.CapsuleGeometry(r, l, 5, 12)), c, o));
  const tor = (M.tor = (R, r, c, o, arc = PI * 2) => mesh(geo(`t${R}|${r}|${arc}`, () => new T.TorusGeometry(R, r, 10, 36, arc)), c, o));
  const disc = (M.disc = (r, c, o) => mesh(geo(`d${r}`, () => new T.CircleGeometry(r, 32).rotateX(-PI / 2)), c, o));
  /** 모서리가 둥근 상자 */
  const rbox = (w, h, d, r = 0.08) => {
    const g = new T.BoxGeometry(w, h, d, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], a = [0, 0, 0], b = [0, 0, 0];
    r = Math.min(r, H[0], H[1], H[2]);
    for (let i = 0; i < p.count; i++) {
      let L = 0;
      for (let j = 0; j < 3; j++) {
        const k = Math.round((p.getComponent(i, j) / (2 * H[j]) + 0.5) * 5), t = [-H[j], -H[j] + r * 0.35, -H[j] + r, H[j] - r, H[j] - r * 0.35, H[j]][k];
        a[j] = G.clamp(t, -H[j] + r, H[j] - r); b[j] = t - a[j]; L += b[j] * b[j];
      }
      L = Math.sqrt(L) || 1;
      p.setXYZ(i, a[0] + (b[0] / L) * r, a[1] + (b[1] / L) * r, a[2] + (b[2] / L) * r); n.setXYZ(i, b[0] / L, b[1] / L, b[2] / L);
    }
    return g;
  };
  const box = (M.box = (w, h, d, c, o, r) => mesh(geo(`b${w}|${h}|${d}|${r}`, () => rbox(w, h, d, r)), c, o));
  /** 회전체: [[반지름,높이],...] */
  const lat = (M.lat = (pts, c, o, s = 36) => mesh(new T.LatheGeometry(pts.map((p) => new T.Vector2(Math.max(p[0], 0.0001), p[1])), s), c, o));
  /** 울퉁불퉁하게 */
  M.bump = (m, amp = 0.05, f = 5, sd = 1) => {
    const g = m.geometry.clone(), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = (Math.sin(x * f + sd * 3) * Math.cos(z * f * 1.1 + sd) + Math.sin(y * f * 1.3 + sd * 2 + x * f * 0.5)) * 0.5 * amp;
      p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k);
    }
    g.computeVertexNormals(); m.geometry = g; return m;
  };
  /** 높이에 따라 색이 바뀌는 정점색. stops=[[0,'#..'],[1,'#..']] */
  const vg = (M.vg = (m, stops, ax = 'y', o = {}) => {
    const g = m.geometry.clone(); g.computeBoundingBox();
    const p = g.attributes.position, lo = g.boundingBox.min[ax], hi = g.boundingBox.max[ax], C = new Float32Array(p.count * 3), a = new T.Color(), b = new T.Color(), get = { x: 'getX', y: 'getY', z: 'getZ' }[ax];
    for (let i = 0; i < p.count; i++) {
      const t = (p[get](i) - lo) / (hi - lo || 1); let j = 0;
      while (j < stops.length - 2 && t > stops[j + 1][0]) j++;
      const s = stops[j], e = stops[j + 1]; a.set(s[1]).lerp(b.set(e[1]), G.clamp((t - s[0]) / (e[0] - s[0] || 1)));
      C.set([a.r, a.g, a.b], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(C, 3)); m.geometry = g; m.material = mt('#fff', Object.assign({ vc: 1 }, o)); return m;
  });
  /** 같은 모양을 여러 개(깨, 밥알 등) 한 번에. list=[{p,r,s,c}] */
  const inst = (M.inst = (g, c, list, o) => {
    const m = new T.InstancedMesh(g, c.isMaterial ? c : mt(c, o), list.length), d = new T.Object3D(), k = new T.Color();
    list.forEach((l, i) => {
      d.position.set(...l.p); d.rotation.set(...(l.r || [0, 0, 0])); const s = l.s ?? 1; Array.isArray(s) ? d.scale.set(...s) : d.scale.setScalar(s);
      d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (l.c) m.setColorAt(i, k.set(l.c));
    });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
  });
  M.gGrain = new T.CapsuleGeometry(0.028, 0.055, 3, 6); M.gCube = rbox(1, 1, 1, 0.12); M.gBall = new T.IcosahedronGeometry(1, 1);
  /** 구불구불한 관(면, 줄기) */
  const tube = (M.tube = (pts, r, c, o, seg = 24) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), seg, r, 7), c, o));
  /** 잎사귀 한 장 */
  const leaf = (M.leaf = (w, h, c, o = {}, curl = 0.25) => {
    const g = new T.SphereGeometry(1, 12, 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = (y + 1) / 2, x = p.getX(i) * w * (0.35 + 0.95 * Math.sin(Math.min(1, t * 1.05) * PI * 0.72));
      p.setXYZ(i, x, t * h, p.getZ(i) * 0.05 + curl * t * t * h + x * x * 0.35 / w);
    }
    g.computeVertexNormals(); return mesh(g, c, Object.assign({ side: 1 }, o));
  });
  /** 글자 이름표 그림 */
  M.label = (t, bg = '#fffdf6', fg = '#22408f', w = 256, h = 96, fs = 54) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(4, 4, w - 8, h - 8, 22) : x.rect(4, 4, w - 8, h - 8); x.fill(); x.lineWidth = 7; x.strokeStyle = fg; x.stroke(); }
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${fs}px Jua, sans-serif`;
    while (x.measureText(t).width > w - 34 && fs > 18) x.font = `${(fs -= 3)}px Jua, sans-serif`;
    x.fillText(t, w / 2, h / 2 + 3);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; return tx;
  };
  M.sign = (t, w = 1, h = 0.38, bg, fg) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: M.label(t, bg, fg, 256, Math.round((256 * h) / w)), transparent: true })); m.userData.own = 1; return m; };

  // ================= 재료 =================
  const lay = (g, z = 0.55, y = 0.42) => grp(g.ro(0, 0.25, z).at(0, y, 0));
  const long = (prof, len, c, o, seg) => { // prof(t)=반지름, x축으로 누운 긴 재료
    const pts = []; for (let i = 0; i <= 18; i++) pts.push([prof(i / 18), (i / 18 - 0.5) * len]);
    const m = lat(pts, c, o, seg); m.geometry.rotateZ(-PI / 2); return m;
  };
  const GR = '#4c9a3b', LG = '#8cc751', WH = '#fbf7ea';
  // 밥: 봉긋한 덩어리 위에 밥알
  M.rice = (r = 0.5, h = 0.3, n = 150, c = '#fffdf4') => {
    const rn = G.seeded(7), b = sph(1, c, { r: 0.8 }).sz(r, h, r), L = [];
    for (let i = 0; i < n; i++) { const a = rn() * PI * 2, q = Math.sqrt(rn()) * 0.98, y = Math.sqrt(1 - q * q); L.push({ p: [Math.cos(a) * q * r, y * h, Math.sin(a) * q * r], r: [rn() * 3, rn() * 3, rn() * 3] }); }
    return grp(b, inst(M.gGrain, '#fffef9', L, { r: 0.5 }));
  };
  const bottle = (c, label, capc = '#d23a2a', o = {}) => {
    const g = grp(lat([[0, 0], [0.24, 0], [0.26, 0.04], [0.26, 0.5], [0.2, 0.62], [0.09, 0.74], [0.09, 0.92], [0, 0.92]], c, Object.assign({ r: 0.15, env: 1 }, o)), cyl(0.105, 0.105, 0.12, capc).at(0, 0.94, 0));
    g.add(M.sign(label, 0.42, 0.24).at(0, 0.3, 0.268)); return g;
  };
  const tub = (c, label) => grp(cyl(0.36, 0.33, 0.42, c, { r: 0.4 }).at(0, 0.21, 0), cyl(0.38, 0.38, 0.1, '#fbf3df').at(0, 0.46, 0), M.sign(label, 0.5, 0.26).at(0, 0.21, 0.362));
  const shaker = (c, label, top = '#c9ced6') => grp(cyl(0.2, 0.23, 0.55, c, { r: 0.35 }).at(0, 0.275, 0), lat([[0.21, 0], [0.21, 0.08], [0.15, 0.18], [0, 0.2]], top, { m: 0.8, r: 0.25 }).at(0, 0.55, 0), M.sign(label, 0.38, 0.22).at(0, 0.28, 0.232));
  const pouch = (c, label) => grp(M.bump(box(0.6, 0.7, 0.36, c, { r: 0.85 }, 0.14), 0.03, 7).at(0, 0.35, 0), box(0.52, 0.12, 0.12, c, { r: 0.85 }, 0.05).at(0, 0.74, 0), M.sign(label, 0.48, 0.26).at(0, 0.34, 0.2));
  const spice = (c, label) => grp(lat([[0, 0], [0.18, 0], [0.34, 0.2], [0.36, 0.26], [0.32, 0.25], [0.2, 0.1], [0, 0.1]], '#fffaf0', { r: 0.25 }), M.bump(sph(1, c, { r: 0.95 }).sz(0.31, 0.24, 0.31), 0.06, 14).at(0, 0.2, 0), M.sign(label, 0.44, 0.24).at(0, 0.13, 0.36).ro(-0.35, 0, 0));
  const meat = (c1, c2, w = 0.95, d = 0.62) => {
    const g = grp(M.bump(box(w, 0.3, d, c1, { r: 0.45 }, 0.12), 0.05, 5).at(0, 0.18, 0));
    [[-0.2, 0.1, 0.5], [0.15, -0.12, -0.4], [0.05, 0.16, 0.9]].forEach(([x, z, a]) => g.add(cap(0.022, 0.3, c2).ro(PI / 2, 0, a).at(x, 0.335, z).sz(1, 1, 0.5)));
    return g;
  };
  M.kit = { bottle, tub, shaker, pouch, spice, meat, long, lay };
  const I = (G.ing = {
    carrot: () => { const g = grp(long((t) => 0.05 + 0.2 * Math.pow(Math.sin(Math.min(1, t * 1.15) * PI * 0.62), 0.8) * (t < 0.03 ? 0.4 : 1) * (t > 0.96 ? 0.6 : 1), 1.15, '#f5822a')); for (let i = 0; i < 5; i++) g.add(tor(0.185 + i * 0.006 - (i < 2 ? 0.03 : 0), 0.008, '#d9661a').ro(0, PI / 2, 0).at(-0.12 + i * 0.13, 0, 0)); [-0.5, 0, 0.5].forEach((a) => g.add(leaf(0.09, 0.5, GR).ro(0, 0, -PI / 2 + a * 0.8).at(0.52, 0, a * 0.1))); return lay(g); },
    radish: () => { const m = vg(long((t) => 0.03 + 0.29 * Math.sin(Math.pow(t, 0.75) * PI * 0.93) ** 0.55, 1.15, WH), [[0, WH], [0.6, WH], [0.95, '#a6cf6b']], 'x', { r: 0.4 }); return lay(grp(m, [-0.6, -0.1, 0.4].map((a) => leaf(0.1, 0.42, GR).ro(0, 0, -PI / 2 + a).at(0.52, 0, a * 0.12)))); },
    cucumber: () => { const g = grp(M.bump(long((t) => 0.17 * Math.sin(G.clamp(t, 0.02, 0.98) * PI) ** 0.28, 1.2, '#3f8a35', { r: 0.4 }), 0.02, 20)); for (let i = 0; i < 26; i++) { const a = i * 2.4; g.add(sph(0.018, '#8dbd5c').at(-0.5 + (i / 26) * 1, Math.sin(a) * 0.17, Math.cos(a) * 0.17)); } return lay(g); },
    zucchini: () => { const g = grp(vg(long((t) => (0.15 + 0.05 * (1 - t)) * Math.sin(G.clamp(t, 0.03, 0.97) * PI) ** 0.3, 1.15, LG), [[0, '#a8d268'], [1, '#7cb646']], 'x', { r: 0.35 }), cyl(0.06, 0.08, 0.14, '#5d8a3a').ro(0, 0, PI / 2).at(0.6, 0, 0)); return lay(g); },
    spinach: () => grp([-0.7, -0.35, 0, 0.35, 0.7, -0.5, 0.5].map((a, i) => leaf(0.22, 0.95, i < 5 ? '#2f7d32' : '#3c9440', {}, i < 5 ? 0.12 : 0.35).ro(0, 0, a * 0.85).at(a * 0.12, 0.05, i < 5 ? -0.05 : 0.08)), cyl(0.07, 0.05, 0.12, '#e58aa0').at(0, 0.06, 0)),
    sprout: () => { const r = G.seeded(4), g = grp(); for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.22; g.add(tube([[x * 0.4, 0.02, z * 0.4], [x * 0.8, 0.35, z], [x * 1.1 + r() * 0.1, 0.72 + r() * 0.2, z]], 0.024, '#fffbe8')); g.add(sph(1, '#f4d34a').sz(0.07, 0.055, 0.05).at(x * 1.1 + 0.04, 0.78 + r() * 0.14, z)); } return g; },
    scallion: () => lay(grp([-0.09, 0.09, 0].map((z, i) => vg(cyl(0.05, 0.065, 1.25, WH), [[0, WH], [0.3, WH], [0.45, '#9fd066'], [1, '#3e9440']]).ro(0, 0, -PI / 2).at(0, i === 2 ? 0.1 : 0, z)), [-0.09, 0.09].map((z) => cone(0.05, 0.12, '#e9dfc4').ro(0, 0, PI / 2).at(-0.67, 0, z)))),
    garlic: () => grp([0, 1, 2, 3, 4, 5].map((i) => sph(1, '#fdf6ea', { r: 0.4 }).sz(0.2, 0.34, 0.22).at(Math.cos(i * 1.05) * 0.17, 0.32, Math.sin(i * 1.05) * 0.17)), cone(0.12, 0.42, '#f6ead3').at(0, 0.72, 0)),
    ginger: () => { const m = (x, y, z, a, b) => M.bump(sph(1, '#d8b06a', { r: 0.8 }), 0.12, 4, x * 9).sz(a, b, b).at(x, y, z); return grp(m(0, 0.24, 0, 0.42, 0.2), m(0.3, 0.42, 0.02, 0.17, 0.2), m(-0.26, 0.42, 0.04, 0.18, 0.17), m(0.05, 0.2, 0.24, 0.2, 0.14)); },
    onion: () => grp(vg(lat([[0, 0.02], [0.2, 0.05], [0.38, 0.22], [0.42, 0.38], [0.32, 0.58], [0.12, 0.72], [0.05, 0.9], [0, 0.92]], WH), [[0, '#efc06f'], [0.5, '#e3973f'], [1, '#c97b2a']], 'y', { r: 0.3 }), [0, 1, 2, 3].map((i) => tor(0.36, 0.006, '#c07a2c', {}, PI).ro(0, i * 0.8, PI / 2).at(0, 0.36, 0).sz(1, 1, 1.14))),
    potato: () => { const g = grp(M.bump(sph(1, '#d9ae69', { r: 0.8 }), 0.13, 3, 2).sz(0.5, 0.36, 0.38).at(0, 0.35, 0)); [[0.2, 0.62, 0.15], [-0.22, 0.55, 0.22], [0, 0.4, 0.38]].forEach((p) => g.add(sph(0.025, '#a97b3c').at(...p))); return g; },
    mushroom: () => grp(cyl(0.12, 0.14, 0.34, '#f4e8d2').at(0, 0.17, 0), vg(lat([[0, 0.3], [0.38, 0.28], [0.44, 0.34], [0.36, 0.54], [0.16, 0.66], [0, 0.68]], '#8a5a35'), [[0, '#efe0c4'], [0.18, '#a26c40'], [1, '#6e4426']], 'y', { r: 0.7 }), [0, 1, 2].map((i) => box(0.36, 0.03, 0.05, '#f0dfc3', {}, 0.02).ro(0, (i * PI) / 3, 0).at(0, 0.67, 0))),
    chili: () => lay(grp(tube([[-0.55, -0.12, 0], [-0.25, 0.02, 0], [0.1, 0.06, 0], [0.42, 0, 0]], 0.1, '#e02a1f', { r: 0.2 }), cone(0.1, 0.24, '#e02a1f', { r: 0.2 }).ro(0, 0, PI / 2 + 0.3).at(-0.62, -0.15, 0), cone(0.13, 0.12, GR).ro(0, 0, PI / 2).at(0.45, 0, 0), tube([[0.45, 0, 0], [0.6, 0.04, 0], [0.68, 0.12, 0]], 0.03, GR))),
    tomato: () => grp(sph(1, '#e8372a', { r: 0.2, env: 0.8 }).sz(0.44, 0.38, 0.44).at(0, 0.38, 0), [0, 1, 2, 3, 4].map((i) => leaf(0.05, 0.24, GR, {}, -0.1).ro(PI / 2 - 0.2, 0, 0).at(0, 0.75, 0)).map((l, i) => { const h = grp(l); h.rotation.y = i * 1.256; return h; }), cyl(0.025, 0.03, 0.14, GR).at(0, 0.8, 0)),
    basil: () => grp(tube([[0, 0, 0], [0.02, 0.3, 0], [0, 0.55, 0]], 0.03, GR), [[0.1, 0], [0.1, PI], [0.32, 0.8], [0.32, 0.8 + PI], [0.5, 0.2], [0.5, 0.2 + PI], [0.55, 1.6]].map(([y, a], i) => grp(leaf(0.19, 0.42 - i * 0.02, i > 3 ? '#4caf3f' : '#2f8f34', { r: 0.35 }, 0.15).ro(1.05 - i * 0.1, 0, 0).at(0, y, 0)).ro(0, a, 0))),
    lettuce: () => grp([0, 1].map((k) => [0, 1, 2, 3, 4, 5, 6].map((i) => grp(vg(M.bump(leaf(0.3 - k * 0.06, 0.72 - k * 0.1, LG, {}, 0.3 - k * 0.2), 0.05, 16, i), [[0, '#f3f5d2'], [0.4, '#a7d85c'], [1, '#5fae3c']], 'y', { side: 1 }).ro(0.55 - k * 0.35, 0, 0).at(0, 0.02, 0.06)).ro(0, i * 0.9 + k * 0.45, 0))), sph(0.2, '#d8eb9a').at(0, 0.3, 0)),
    cabbage: () => grp(sph(0.44, '#cfe6a0', { r: 0.5 }).at(0, 0.44, 0), [0, 1, 2, 3, 4].map((i) => grp(vg(leaf(0.42, 0.86, LG, {}, 0.1), [[0, '#eef4cf'], [1, '#8fc65a']], 'y', { side: 1 }).ro(0.08, 0, 0).at(0, 0.02, 0.38)).ro(0, i * 1.257, 0))),
    napa: () => grp([0, 1, 2].map((k) => [0, 1, 2, 3, 4, 5].map((i) => grp(vg(M.bump(leaf(0.27 - k * 0.04, 1.12 - k * 0.04, WH, {}, 0.02 - k * 0.05), 0.03, 14, i), [[0, '#fffdf2'], [0.5, '#fbfae0'], [0.72, '#d5e88b'], [1, '#6fb544']], 'y', { side: 1 }).at(0, 0.02, 0.26 - k * 0.09)).ro(0, i * 1.047 + k * 0.5, 0)))),
    corn: () => { const g = grp(long((t) => 0.17 * Math.sin(G.clamp(0.15 + t * 0.85, 0, 0.98) * PI) ** 0.4, 1, '#f5c02c')), L = []; for (let i = 0; i < 15; i++) for (let j = 0; j < 12; j++) { const t = i / 15, r = 0.165 * Math.sin(G.clamp(0.15 + t * 0.85, 0, 0.98) * PI) ** 0.4, a = (j / 12) * PI * 2; L.push({ p: [(t - 0.5) * 0.98, Math.sin(a) * r, Math.cos(a) * r], s: 0.044 }); } g.add(inst(M.gBall, '#ffd34a', L, { r: 0.25 })); [0, 2.1, 4.2].forEach((a) => g.add(grp(leaf(0.16, 0.75, LG, {}, 0.12).ro(0, 0, PI / 2).at(-0.42, 0, 0.12).ro(0, 0, -PI / 2)).ro(a, 0, 0))); return lay(g); },
    peas: () => { const L = [], r = G.seeded(3); for (let i = 0; i < 26; i++) { const a = r() * 6.3, q = Math.sqrt(r()) * 0.34; L.push({ p: [Math.cos(a) * q, 0.24 + r() * 0.12 + (0.34 - q) * 0.4, Math.sin(a) * q], s: 0.085 }); } return grp(lat([[0, 0], [0.2, 0], [0.42, 0.24], [0.44, 0.3], [0.4, 0.29], [0.2, 0.1], [0, 0.1]], '#fffaf0', { r: 0.25 }), inst(new T.SphereGeometry(1, 12, 10), '#7cc443', L, { r: 0.35 })); },
    chives: () => lay(grp(Array.from({ length: 13 }, (_, i) => vg(cyl(0.022, 0.028, 1.2, GR), [[0, '#e6f0bd'], [0.25, '#58a83f'], [1, '#2e7d32']]).ro(0, 0, -PI / 2 + (i % 3) * 0.03).at(0, ((i * 7) % 5) * 0.035, -0.12 + ((i * 5) % 9) * 0.03)), tor(0.13, 0.025, '#e7c45a').ro(0, PI / 2, 0).at(-0.2, 0.07, 0).sz(1, 0.75, 1))),
    paprika: () => grp([0, 1, 2, 3].map((i) => sph(1, '#f0b91e', { r: 0.15, env: 0.9 }).sz(0.28, 0.4, 0.28).at(Math.cos(i * 1.57 + 0.78) * 0.18, 0.4, Math.sin(i * 1.57 + 0.78) * 0.18)), cyl(0.09, 0.12, 0.06, GR).at(0, 0.77, 0), tube([[0, 0.75, 0], [0.02, 0.9, 0], [0.1, 0.98, 0]], 0.04, GR)),
    lime: () => grp(sph(1, '#7fc23c', { r: 0.35 }).sz(0.36, 0.3, 0.3).at(-0.12, 0.3, -0.05), M.half('#7fc23c', '#e4f2b0', 0.27).ro(0.9, 0.3, 0).at(0.24, 0.22, 0.24)),
    lemon: () => grp(vg(long((t) => 0.03 + 0.29 * Math.sin(t * PI) ** 0.75, 0.95, '#ffd93b', { r: 0.4 }), [[0, '#ffd93b'], [1, '#ffe15c']], 'x').ro(0, 0.4, 0.15).at(0, 0.3, 0)),
    cilantro: () => grp([-0.5, -0.2, 0.1, 0.4, 0.65].map((a, i) => { const x = a * 0.75, h = 0.55 + (i % 2) * 0.16; return [tube([[0, 0, 0], [x * 0.4, h * 0.5, 0], [x, h, 0]], 0.018, '#6fae45'), [0, 1, 2, 3, 4].map((j) => sph(1, '#3f9a3a').sz(0.1, 0.09, 0.025).ro(0.3, 0, j).at(x + Math.cos(j * 1.25) * 0.1, h + Math.sin(j * 1.25) * 0.09, 0.02 * j))]; }).flat(2)),
    avocado: () => { const pr = (k) => [[0, 0], [0.3 * k, 0.05], [0.37 * k, 0.28], [0.27 * k, 0.6], [0.13 * k, 0.8], [0, 0.84]]; const h = grp(lat(pr(1), '#3a4f22', { r: 0.7 }), lat(pr(0.86), '#e6e88f').at(0, 0.04, 0.09).sz(1, 0.95, 0.88), sph(0.16, '#8a5327', { r: 0.3 }).at(0, 0.28, 0.32)); return h; },
    rice: () => grp(lat([[0, 0], [0.22, 0], [0.24, 0.06], [0.42, 0.3], [0.46, 0.42], [0.42, 0.42], [0.2, 0.14], [0, 0.14]], '#2f55b5', { r: 0.2 }), M.rice(0.4, 0.3).at(0, 0.36, 0)),
    flour: () => pouch('#f2e4c8', '밀가루'), starch: () => pouch('#dfe9f5', '전분'), yeast: () => pouch('#f5d58e', '이스트'),
    pasta: () => lay(grp(Array.from({ length: 24 }, (_, i) => cyl(0.018, 0.018, 1.25, '#f6d069', {}, 6).ro(0, 0, PI / 2 + ((i * 7) % 5 - 2) * 0.02).at(0, ((i * 3) % 7) * 0.03 - 0.08, ((i * 5) % 8) * 0.03 - 0.1)), tor(0.15, 0.03, '#d23a2a').ro(0, PI / 2, 0))),
    ricenoodle: () => M.nest('#fffaf2', 0.42), ramen: () => M.nest('#f7d774', 0.42),
    tortilla: () => grp([0, 1, 2, 3].map((i) => { const t = M.bump(cyl(0.48, 0.48, 0.045, '#f3d58f', { r: 0.8 }, 36), 0.02, 6, i).at(0.02 * (i % 2), 0.05 + i * 0.06, 0); return t; }), [[0.1, 0.2], [-0.2, 0.05], [0.05, -0.22], [0.26, -0.05]].map(([x, z]) => disc(0.06, '#c98f45').at(x, 0.27, z))),
    wrapper: () => grp([0, 1, 2, 3, 4].map((i) => cyl(0.44, 0.44, 0.03, '#fff6e2', { r: 0.7 }, 36).at(0.03 * Math.sin(i * 2), 0.03 + i * 0.045, 0.03 * Math.cos(i * 2)))),
    beef: () => { const g = meat('#c2343a', '#ffe3dc'); g.add(box(0.95, 0.31, 0.12, '#fff0e2', {}, 0.05).at(0, 0.18, -0.3)); return g; },
    pork: () => grp(box(0.95, 0.16, 0.6, '#f3a6a0', { r: 0.45 }, 0.07).at(0, 0.09, 0), box(0.94, 0.08, 0.59, '#fff0e8', {}, 0.03).at(0, 0.2, 0), box(0.95, 0.12, 0.6, '#ec918d', { r: 0.45 }, 0.05).at(0, 0.29, 0), box(0.95, 0.06, 0.6, '#ffeadf', {}, 0.03).at(0, 0.37, 0)),
    chicken: () => grp(M.bump(sph(1, '#f7c3a8', { r: 0.4 }), 0.06, 3).sz(0.42, 0.3, 0.34).at(0.12, 0.32, 0), cyl(0.075, 0.12, 0.4, '#f7c3a8').ro(0, 0, 1.15).at(-0.36, 0.42, 0), sph(0.09, '#fffaf0').at(-0.55, 0.53, 0.04), sph(0.09, '#fffaf0').at(-0.56, 0.46, -0.05)),
    salmon: () => { const g = grp(M.bump(box(1.05, 0.28, 0.6, '#ff8a5c', { r: 0.3 }, 0.12), 0.03, 4).at(0, 0.18, 0)); for (let i = 0; i < 6; i++) g.add(tube([[-0.42 + i * 0.16, 0.325, -0.27], [-0.34 + i * 0.16, 0.335, 0], [-0.42 + i * 0.16, 0.325, 0.27]], 0.014, '#ffd9c4', {}, 8)); g.add(box(1.05, 0.05, 0.6, '#8796a5', { r: 0.25, m: 0.5 }, 0.02).at(0, 0.03, 0)); return g; },
    shrimp: () => { const g = grp(), c = '#f79a7c'; for (let i = 0; i < 7; i++) { const a = 0.4 + i * 0.5, r = 0.32; g.add(sph(1, i % 2 ? c : '#ffb299', { r: 0.25 }).sz(0.17 - i * 0.013, 0.15 - i * 0.011, 0.16).at(Math.cos(a) * r, 0.42 + Math.sin(a) * r, 0)); } g.add(...[2.7, 3.2, 3.7].map((z) => leaf(0.1, 0.22, '#e8603c', { side: 1 }, 0).ro(0, 0, z).at(-0.3, 0.34, 0))); return g.at(0, 0.03, 0), grp(g); },
    egg: () => { const e = (x, z, c, r) => lat([[0, 0], [0.16, 0.03], [0.25, 0.16], [0.24, 0.3], [0.15, 0.48], [0.05, 0.56], [0, 0.57]], c, { r: 0.45 }).ro(0, 0, r).at(x, 0.02, z); return grp(e(-0.24, 0, '#f1c79b', 0.12), e(0.24, -0.04, '#fff1de', -0.1), e(0, 0.24, '#eab588', 0)); },
    tofu: () => grp(box(0.85, 0.42, 0.6, '#fffbee', { r: 0.6 }, 0.06).at(0, 0.23, 0), box(1, 0.05, 0.75, '#3f7fc4', {}, 0.02).at(0, 0.02, 0)),
    mozzarella: () => grp(sph(1, '#fffdf5', { r: 0.25 }).sz(0.34, 0.28, 0.34).at(-0.12, 0.28, -0.05), M.half('#fffdf5', '#fff8e6', 0.24).ro(0.6, 0, 0).at(0.26, 0.2, 0.2)),
    yogurt: () => grp(lat([[0, 0], [0.28, 0], [0.34, 0.5], [0.36, 0.54], [0.31, 0.54], [0.3, 0.46], [0, 0.46]], '#e8f1fb', { r: 0.2 }), M.bump(sph(1, '#fffefa', { r: 0.3 }), 0.08, 5).sz(0.3, 0.12, 0.3).at(0, 0.47, 0), M.sign('요거트', 0.46, 0.24).at(0, 0.27, 0.322)),
    milk: () => bottle('#fffefa', '우유', '#2453c9', { r: 0.25 }),
    nori: () => grp([0, 1, 2].map((i) => box(0.9, 0.02, 0.9, '#173425', { r: 0.6 }, 0.01).ro(0, i * 0.12, 0).at(0, 0.03 + i * 0.03, 0))).ro(0.35, 0.3, 0).at(0, 0.12, 0),
    kelp: () => grp([0, 1, 2].map((i) => M.bump(box(0.34, 0.03, 1, '#2f3d22', { r: 0.8 }, 0.01), 0.05, 5, i).ro(0, i * 0.5 - 0.5, 0).at(0, 0.06 + i * 0.05, 0))),
    bonito: () => { const r = G.seeded(9), g = grp(lat([[0, 0], [0.22, 0], [0.44, 0.18], [0.46, 0.24], [0.4, 0.22], [0, 0.08]], '#7a4a2a', { r: 0.5 })); for (let i = 0; i < 24; i++) g.add(leaf(0.09, 0.26, i % 3 ? '#e3a584' : '#c97f63', { r: 0.7 }, 0.6).ro(r() * 3, r() * 6, r() * 2).at((r() - 0.5) * 0.45, 0.2 + r() * 0.22, (r() - 0.5) * 0.45)); return g; },
    soybean: () => { const L = [], r = G.seeded(5); for (let i = 0; i < 34; i++) { const a = r() * 6.3, q = Math.sqrt(r()) * 0.34; L.push({ p: [Math.cos(a) * q, 0.24 + (0.34 - q) * 0.5 + r() * 0.06, Math.sin(a) * q], s: [0.08, 0.07, 0.07], r: [0, a, 0] }); } return grp(lat([[0, 0], [0.2, 0], [0.42, 0.24], [0.44, 0.3], [0.4, 0.29], [0.2, 0.1], [0, 0.1]], '#8a4b2c', { r: 0.5 }), inst(new T.SphereGeometry(1, 12, 10), '#f0d08a', L)); },
    kimchi: () => { const r = G.seeded(8), g = grp(lat([[0, 0], [0.24, 0], [0.42, 0.2], [0.44, 0.27], [0.38, 0.25], [0, 0.08]], '#fffaf0', { r: 0.2 })); for (let i = 0; i < 16; i++) g.add(vg(M.bump(leaf(0.13, 0.3, WH, {}, 0.5), 0.05, 12, i), [[0, '#ffe2b8'], [0.5, '#f0703c'], [1, '#c93418']], 'y', { side: 1, r: 0.25 }).ro(0.9 + r() * 0.5, r() * 6, r() * 0.5).at((r() - 0.5) * 0.3, 0.27 + r() * 0.12, (r() - 0.5) * 0.24 - 0.06)); return g; },
    danmuji: () => lay(grp(long((t) => 0.16 * Math.sin(G.clamp(t, 0.02, 0.98) * PI) ** 0.2, 1.1, '#ffd21f', { r: 0.3 }))),
    strawberry: () => { const g = grp(lat([[0, 0], [0.12, 0.05], [0.3, 0.32], [0.34, 0.5], [0.24, 0.64], [0, 0.66]], '#ea2f3b', { r: 0.25 })); for (let i = 0; i < 22; i++) { const y = 0.12 + (i / 22) * 0.45, a = i * 2.4, r = 0.13 + y * 0.42; g.add(sph(0.018, '#ffe08a').at(Math.cos(a) * Math.min(r, 0.335), y, Math.sin(a) * Math.min(r, 0.335))); } [0, 1, 2, 3, 4].forEach((i) => g.add(grp(leaf(0.07, 0.26, GR, {}, -0.15).ro(1.3, 0, 0).at(0, 0.66, 0)).ro(0, i * 1.26, 0))); return g; },
    banana: () => grp([-0.12, 0.04, 0.18].map((z, i) => tube([[-0.5, 0.52, z], [-0.28, 0.2, z * 1.4], [0.1, 0.14, z * 1.5], [0.48, 0.42, z]], 0.12, i % 2 ? '#ffd83d' : '#f8cc2c', { r: 0.4 }).at(0, 0, 0)), sph(0.08, '#7a5a25').at(-0.5, 0.55, 0.03)),
    // 양념
    doenjang: () => tub('#a8682c', '된장'), gochujang: () => tub('#c8281c', '고추장'), miso: () => tub('#c98a3f', '미소'),
    soy: () => bottle('#3a1c10', '간장'), vinegar: () => bottle('#f3e7b4', '식초', '#3b9a55', { r: 0.1 }), sesameoil: () => bottle('#b5651d', '참기름', '#f0b91e'),
    oliveoil: () => bottle('#a5a528', '올리브유', '#2d5a2b'), fishsauce: () => bottle('#9c4a1c', '액젓', '#2453c9'),
    salt: () => shaker('#f7fbff', '소금'), sugar: () => shaker('#fff0f4', '설탕', '#ff8fb0'), pepper: () => shaker('#57483f', '후추'),
    chiliflake: () => spice('#d6301c', '고춧가루'), sesame: () => spice('#f2dcaa', '깨'), turmeric: () => spice('#f0a413', '강황'), cumin: () => spice('#9a6a35', '쿠민'), coriander: () => spice('#c9a865', '고수씨'),
  });
  /** 반으로 자른 둥근 열매 */
  M.half = (skin, flesh, r) => grp(mesh(geo(`h${r}`, () => new T.SphereGeometry(r, 20, 12, 0, PI * 2, PI / 2, PI / 2)), skin, { r: 0.4 }), disc(r, skin).at(0, 0.001, 0), disc(r * 0.9, flesh).at(0, 0.004, 0));
  /** 면 사리 */
  M.nest = (c, r = 0.42, n = 9, o) => {
    const g = grp(), rn = G.seeded(11);
    for (let k = 0; k < n; k++) {
      const pts = [], R = r * (0.35 + 0.65 * rn()), oy = 0.05 + (1 - R / r) * 0.22 + rn() * 0.06, ph = rn() * 6;
      for (let i = 0; i <= 14; i++) { const a = ph + (i / 14) * PI * 2.1; pts.push([Math.cos(a) * R + Math.sin(a * 3 + k) * 0.05, oy + Math.sin(a * 2 + k) * 0.05, Math.sin(a) * R + Math.cos(a * 2 + k) * 0.05]); }
      g.add(tube(pts, r * 0.075, c.isMaterial ? c : c, o, 44));
    }
    return g;
  };
  /** 재료 모델 만들기(없으면 상자) */
  G.makeIng = (id) => { const g = (I[id] || (() => box(0.6, 0.6, 0.6, '#ccc').at(0, 0.3, 0)))(); const w = grp(g); w.userData.id = id; return w; };
  G.dispose = (g) => g.traverse((o) => {
    if (o.userData.own && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    if (o.isInstancedMesh) o.dispose();
  });
})();
