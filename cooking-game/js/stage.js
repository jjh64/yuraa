'use strict';
/* 무대: 렌더러, 조명, 카메라 틀 잡기, 입력, 입자 효과 */
(() => {
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  G.V = V;
  const st = (G.stage = { pad: { top: 60, bottom: 0, right: 0 } });
  const canvas = G.$('#c');
  const R = (st.R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }));
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  R.toneMapping = T.NoToneMapping;
  const scene = (st.scene = new T.Scene());
  const cam = (st.cam = new T.PerspectiveCamera(32, 1, 0.5, 220));

  // 반사용 환경: 창문 빛이 비치는 작은 방
  {
    const e = new T.Scene(), b = (c, i, x, y, z, w, h, d) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) }));
      m.position.set(x, y, z); e.add(m);
    };
    const room = new T.Mesh(new T.BoxGeometry(20, 14, 20), new T.MeshBasicMaterial({ color: 0xb9ab9c, side: T.BackSide }));
    e.add(room);
    b('#ffffff', 5, -6, 6.5, -2, 7, 0.4, 7); b('#fff2d6', 3.5, 9.5, 2, 2, 0.4, 6, 6); b('#cfe6ff', 2.4, -9.5, 1, 4, 0.4, 5, 7);
    b('#c98f5c', 0.7, 0, -6.8, 0, 20, 0.4, 20);
    const p = new T.PMREMGenerator(R);
    scene.environment = p.fromScene(e, 0.04).texture;
    p.dispose();
  }
  const hemi = (st.hemi = new T.HemisphereLight('#fff8ea', '#c99a78', 1.15)); scene.add(hemi);
  const sun = (st.sun = new T.DirectionalLight('#fff1d8', 2.1));
  sun.position.set(-7, 14, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 42 });
  scene.add(sun, sun.target);
  st.lightAt = (x, y, z, r = 11) => {
    sun.target.position.set(x, y, z); sun.position.set(x - 7, y + 14, z + 8);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); sun.shadow.camera.updateProjectionMatrix();
  };

  // ---------- 카메라 ----------
  // view: 화면의 '안전한 영역'(위아래 UI를 뺀 부분)에 w×h 크기의 공간이 꽉 차게 보이도록 한다
  const v = (st.view = { x: 0, y: 0, z: 0, w: 8, h: 6, pitch: 0.75, yaw: 0, shake: 0 });
  let W = 1, H = 1;
  // 카메라도 스프링으로 따라간다: 움직이는 도중에 목표가 바뀌어도 속도가 이어져 끊기지 않는다
  const KV = ['x', 'y', 'z', 'w', 'h', 'pitch', 'yaw'], goal = {}, mid = {}, vel = {}, KP = ['top', 'bottom', 'right'], pv = { top: 0, bottom: 0, right: 0 };
  KV.forEach((k) => { goal[k] = mid[k] = v[k]; vel[k] = 0; });
  let cw = 9, drift = 0;
  st.drift = 0; // 1이면 구경하는 장면: 카메라가 아주 천천히 숨 쉬듯 흔들린다
  st.frame = (to, dur = 0.9) => { Object.assign(goal, to); if (dur) { cw = 8.6 / dur; return G.wait(dur); } KV.forEach((k) => { v[k] = mid[k] = goal[k]; vel[k] = 0; }); return Promise.resolve(); };
  /** 출렁임 없이 목표에 닿는 스프링(정확한 해라서 프레임이 늦어도 안전하다) */
  const glide = (x, to, vl, w, dt) => { const d = x - to, a = (vl + w * d) * dt, e = Math.exp(-w * dt); return [to + (d + a) * e, (vl - w * a) * e]; };
  /** 안전한 화면이 세로로 긴가? 물건을 몇 줄로 놓을지 정할 때 쓴다 */
  st.tall = () => (innerWidth - st.padTo.right) / Math.max(1, innerHeight - st.padTo.top - (st.padTo.right ? 0 : 150)) < 1.05;
  st.setPad = (top, bottom, right = 0) => { st.padTo = { top, bottom, right }; };
  st.padTo = { top: 60, bottom: 0, right: 0 };
  st.resize = () => {
    const w = innerWidth, h = innerHeight;
    if (w === W && h === H) return;
    W = Math.max(1, w); H = Math.max(1, h);
    R.setPixelRatio(Math.min(devicePixelRatio || 1, st.maxDpr || 2)); R.setSize(W, H, false);
    cam.aspect = W / H;
  };
  const placeCam = (dt) => {
    const p = st.pad, q = st.padTo, mk = 1 - Math.exp(-cw * dt);
    KP.forEach((k) => { [p[k], pv[k]] = glide(p[k], q[k], pv[k], 10, dt); });
    KV.forEach((k) => { mid[k] += (goal[k] - mid[k]) * mk; [v[k], vel[k]] = glide(v[k], mid[k], vel[k], cw, dt); });
    drift += ((G.calm ? 0 : st.drift) - drift) * (1 - Math.exp(-dt * 1.5)); const yaw = v.yaw + Math.sin(G.time * 0.31) * 0.022 * drift, pit = v.pitch + Math.sin(G.time * 0.23 + 1) * 0.01 * drift;
    const tan = 2 * Math.tan((cam.fov * Math.PI) / 360), hh = Math.max(120, H - p.top - p.bottom);
    const d = Math.max((v.w * H) / ((W - p.right) * tan), (v.h * H) / (hh * tan));
    const s = v.shake > 0.001 && !G.calm ? v.shake : 0; v.shake *= Math.exp(-dt * 8);
    cam.position.set(
      v.x + Math.sin(yaw) * Math.cos(pit) * d + Math.sin(G.time * 61) * s,
      v.y + Math.sin(pit) * d + Math.sin(G.time * 53 + 1) * s,
      v.z + Math.cos(yaw) * Math.cos(pit) * d);
    cam.lookAt(v.x, v.y, v.z);
    cam.setViewOffset(W, H, p.right / 2, (p.bottom - p.top) / 2, W, H);
  };
  st.shake = (a = 0.12) => { v.shake = a; };

  // ---------- 입력 ----------
  const ray = new T.Raycaster(), ndc = new T.Vector2(), ground = new T.Plane(V(0, 1, 0), 0);
  st.ptr = { x: 0, y: 0, down: false };
  st.on = { down: null, move: null, up: null };
  const setN = (x, y) => { ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1); ray.setFromCamera(ndc, cam); };
  /** 화면 좌표 → 높이 y인 수평면 위의 점 */
  st.ground = (x, y, h = 0) => { setN(x, y); ground.constant = -h; const o = V(0, 0, 0); return ray.ray.intersectPlane(ground, o) || o; };
  /** 화면 좌표에 있는 물체 중 userData.hit가 있는 가장 가까운 조상 */
  st.hit = (x, y, list) => {
    setN(x, y);
    for (const h of ray.intersectObjects(list, true)) {
      let o = h.object;
      while (o) { if (o.userData.hit !== undefined) return o; o = o.parent; }
    }
    return null;
  };
  /** 화면에서 가장 가까운 목록 속 물체(작은 물건을 손가락으로 누르기 쉽게) */
  st.near = (x, y, list, max = 60, dy = 0) => {
    let best = null, bd = max;
    for (const o of list) { const s = st.screen(o, dy), d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = o; } }
    return best;
  };
  const tmp = V(0, 0, 0);
  st.screen = (o, dy = 0) => {
    if (o.isVector3) tmp.copy(o); else o.getWorldPosition(tmp);
    tmp.y += dy; tmp.project(cam);
    return { x: ((tmp.x + 1) / 2) * W, y: ((1 - tmp.y) / 2) * H };
  };
  const ev = (n) => (e) => {
    const p = st.ptr; p.dx = e.clientX - p.x; p.dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (n === 'down') { p.down = true; G.audio.init(); try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* 무시 */ } }
    if (n === 'up') p.down = false;
    if (st.on[n]) st.on[n](p, e);
  };
  canvas.addEventListener('pointerdown', ev('down'));
  canvas.addEventListener('pointermove', ev('move'));
  canvas.addEventListener('pointerup', ev('up'));
  canvas.addEventListener('pointercancel', ev('up'));
  document.addEventListener('pointerdown', () => G.audio.init(), true);
  addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- 입자 ----------
  const fx = (G.fx = {});
  const N = 420, bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: 0.6 }), N);
  bits.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3);
  bits.frustumCulled = false; bits.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(bits);
  const P = Array.from({ length: N }, () => ({ life: 0 })), mat4 = new T.Matrix4(), qu = new T.Quaternion(), eu = new T.Euler(), sc = V(1, 1, 1), col = new T.Color();
  let pi = 0;
  /** 알갱이 터뜨리기 */
  fx.burst = (p, o = {}) => {
    const { n = 10, color = '#fff', speed = 2, size = 0.06, g = 6, life = 0.8, up = 1, spread = 0.1, flat = 1, floor = null } = o;
    const cs = Array.isArray(color) ? color : [color];
    for (let i = 0; i < n; i++) {
      const b = P[pi], a = G.rand(Math.PI * 2), s = G.rand(0.4, 1) * speed;
      Object.assign(b, {
        life, max: life * G.rand(0.7, 1), x: p.x + G.rand(-spread, spread), y: p.y + G.rand(0, spread), z: p.z + G.rand(-spread, spread),
        vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: G.rand(0.3, 1) * speed * up, g, size: size * G.rand(0.6, 1.3), flat, floor, spin: G.rand(-9, 9), r: G.rand(6),
      });
      b.life = b.max; bits.setColorAt(pi, col.set(G.pick(cs))); pi = (pi + 1) % N;
    }
    bits.instanceColor.needsUpdate = true;
  };
  fx.confetti = (p, n = 90) => fx.burst(p, { n, color: ['#f0442e', '#ffc62b', '#2453c9', '#3bb273', '#ff8fb0', '#ffffff'], speed: 5.5, up: 1.6, size: 0.1, g: 6, life: 2.4, flat: 0.15, spread: 0.6 });
  // 김, 연기, 반짝임은 부드러운 그림판
  const soft = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
  })();
  st.soft = soft;
  const puffs = Array.from({ length: 70 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false; scene.add(s); return s;
  });
  let qi = 0;
  fx.puff = (p, o = {}) => {
    const { color = '#fff', size = 0.7, life = 1.6, rise = 1.1, op = 0.4, spread = 0.3, grow = 1.6 } = o, s = puffs[qi]; qi = (qi + 1) % puffs.length;
    s.position.set(p.x + G.rand(-spread, spread), p.y, p.z + G.rand(-spread, spread)); s.material.color.set(color);
    s.visible = true; s.userData = { t: 0, life, rise, op, size, grow, sw: G.rand(6) };
  };
  fx.clear = () => { P.forEach((b) => (b.life = 0)); puffs.forEach((s) => (s.visible = false)); };
  const zero = new T.Matrix4().makeScale(0, 0, 0);
  const tickFx = (dt) => {
    for (let i = 0; i < N; i++) {
      const b = P[i];
      if (b.life <= 0) { if (!b.off) { bits.setMatrixAt(i, zero); b.off = true; } continue; }
      b.off = false; b.life -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += b.spin * dt;
      if (b.floor !== null && b.y < b.floor) { b.y = b.floor; b.vx *= 0.6; b.vz *= 0.6; b.vy = 0; }
      const k = Math.min(1, (b.life / b.max) * 3) * b.size;
      sc.set(k, k * b.flat, k); qu.setFromEuler(eu.set(b.r, b.r * 0.7, 0)); mat4.compose(tmp.set(b.x, b.y, b.z), qu, sc); bits.setMatrixAt(i, mat4);
    }
    bits.instanceMatrix.needsUpdate = true;
    for (const s of puffs) {
      if (!s.visible) continue;
      const u = s.userData; u.t += dt; const k = u.t / u.life;
      if (k >= 1) { s.visible = false; continue; }
      s.position.y += u.rise * dt; s.position.x += Math.sin(u.t * 2 + u.sw) * dt * 0.15;
      s.scale.setScalar(u.size * (0.5 + k * u.grow)); s.material.opacity = u.op * Math.sin(Math.min(1, k * 1.15) * Math.PI);
    }
  };

  // ---------- 화면 글자 ----------
  fx.text = (p, t, cls = '') => {
    const s = p.isVector3 || p.isObject3D ? st.screen(p) : p, e = document.createElement('div');
    e.className = 'float ' + cls; e.textContent = t; e.style.left = G.clamp(s.x, 70, W - 70) + 'px'; e.style.top = Math.max(120, s.y) + 'px';
    G.$('#floats').append(e); setTimeout(() => e.remove(), 1100);
  };

  // ---------- 반복 ----------
  st.ticks = new Set();
  let last = 0;
  st.step = (dt) => {
    G.time += dt; st.resize(); G.tickJobs(dt);
    for (const f of st.ticks) f(dt);
    tickFx(dt); placeCam(dt);
  };
  const loop = (now) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016) * G.speed; last = now;
    if (G.paused) { st.resize(); placeCam(dt); } else st.step(dt);
    R.render(scene, cam); slow(now);
  };
  // 느린 기기에서는 해상도와 그림자를 낮춘다
  let n0 = 0, t0 = 0;
  const slow = (now) => {
    n0++;
    if (!t0) t0 = now;
    if (now - t0 > 3000) {
      const fps = (n0 * 1000) / (now - t0); n0 = 0; t0 = now;
      if (fps < 32 && !document.hidden && (st.maxDpr || 2) > 1) { st.maxDpr = (st.maxDpr || Math.min(2, devicePixelRatio)) * 0.75; if (st.maxDpr < 1) st.maxDpr = 1; W = 0; }
    }
  };
  st.start = () => requestAnimationFrame(loop);
  /** 현재 화면의 안전한 영역 가운데를 정사각형 사진으로 */
  st.photo = (size = 220) => {
    try {
      R.render(scene, cam);
      const c = document.createElement('canvas'); c.width = c.height = size;
      const p = st.pad, hh = H - p.top - p.bottom, ww = W - p.right, s = Math.min(ww, hh) * 0.8, r = canvas.width / W;
      c.getContext('2d').drawImage(canvas, ((ww - s) / 2) * r, (p.top + (hh - s) / 2) * r, s * r, s * r, 0, 0, size, size);
      return c.toDataURL('image/jpeg', 0.8);
    } catch (e) { return ''; }
  };
})();
