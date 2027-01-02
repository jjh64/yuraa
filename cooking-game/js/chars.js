'use strict';
/* 모델 3: 만두 요정 몽이와 동물 손님들, 모자 */
(() => {
  const T = THREE, M = G.M, PI = Math.PI, { sph, cyl, cap, tor, disc, box, lat, cone, tube, leaf, grp } = M;
  const eye = (r, s = 1) => {
    const open = grp(sph(r, '#2a1c18', { r: 0.15, env: 1 }), sph(r * 0.36, '#ffffff', { e: '#fff', ei: 0.4 }).at(-r * 0.3, r * 0.4, r * 0.72));
    const shut = tor(r * 0.95, r * 0.24, '#2a1c18', {}, PI).at(0, -r * 0.2, r * 0.2); shut.visible = false;
    const g = grp(open, shut).sz(s); g.userData = { open, shut }; return g;
  };
  const face = ({ r, gap, y, z, cheek = '#ff9d9d', my, mz, ms = 1, er }) => {
    const e = [-1, 1].map((d) => eye(er || r * 0.1).at(d * gap, y, z).ro(0, d * 0.25, 0));
    const smile = tor(r * 0.12 * ms, r * 0.028, '#5a2c25', {}, PI).ro(0, 0, PI).at(0, my, mz), sad = tor(r * 0.11 * ms, r * 0.028, '#5a2c25', {}, PI).at(0, my - r * 0.1, mz), wow = sph(1, '#8a2f2a').sz(r * 0.1 * ms, r * 0.13 * ms, r * 0.05).at(0, my - r * 0.06, mz);
    sad.visible = wow.visible = false;
    const c = cheek ? [-1, 1].map((d) => sph(1, cheek, { r: 0.9 }).sz(r * 0.13, r * 0.09, r * 0.04).ro(0, d * 0.5, 0).at(d * (gap + r * 0.17), y - r * 0.2, z - r * 0.07)) : [];
    const g = grp(e, smile, sad, wow, c); g.userData = { e, smile, sad, wow }; return g;
  };
  /** 스프링 하나: 목표(t)로 부드럽게 끌려간다. w=빠르기, z=출렁임(1이면 출렁이지 않음) */
  const spr = (w, z = 1, x = 0) => ({ x, v: 0, t: x, w, z });
  const run1 = (s, dt) => { s.v += (s.w * s.w * (s.t - s.x) - 2 * s.z * s.w * s.v) * dt; s.x += s.v * dt; };
  const tmp = new T.Vector3(), tmp2 = new T.Vector3();
  /** 몸짓: 시간 t에 따라 팔과 몸의 목표를 정한다. x=앞으로 들기, z=옆으로 들기 */
  const ACT = {
    wave: (c, t) => { c.rz.t = 2.5 + Math.sin(t * 11) * 0.38; c.tilt.t -= 0.06; c.hz.t += Math.sin(t * 5.5) * 0.07; },
    clap: (c, t) => { const k = Math.sin(t * 17); c.lx.t = c.rx.t = -1.35; c.lz.t = c.rz.t = -0.2 + k * 0.42; c.lean.t += 0.03; },
    yum: (c, t) => { c.lx.t = c.rx.t = -2.25; c.lz.t = c.rz.t = -0.3; c.tilt.t += Math.sin(t * 4.6) * 0.1; c.hz.t += Math.sin(t * 4.6) * 0.1; },
    think: (c, t) => { c.rx.t = -2.0; c.rz.t = -0.35; c.hz.t += 0.16; c.hx.t += Math.sin(t * 2.2) * 0.05; },
    point: (c) => { c.rx.t = -1.5; c.rz.t = 0.12; c.lean.t += 0.06; },
    nod: (c, t) => { c.hx.t += 0.12 + Math.sin(t * 8) * 0.16; c.lean.t += 0.03; },
    bow: (c) => { c.lean.t += 0.42; c.hx.t += 0.2; c.lx.t = c.rx.t = -0.35; c.lz.t = c.rz.t = 0.05; },
    sway: (c, t) => { c.tilt.t += Math.sin(t * 5) * 0.11; c.lz.t = 0.9 + Math.sin(t * 5) * 0.5; c.rz.t = 0.9 - Math.sin(t * 5) * 0.5; },
  };
  /** 살아 있는 듯 움직이는 캐릭터: 관절마다 스프링을 달아 숨쉬기, 시선, 몸짓, 뜀뛰기가 끊기지 않고 이어진다 */
  const alive = (root, body, f, arms, o = {}) => {
    const { head, soft = [], mouth = [0, -0.16, 0.56] } = o, u = f.userData, p0 = G.rand(9), U = root.userData;
    const c = { lean: spr(8, 0.7), tilt: spr(7, 0.62), turn: spr(6.5, 0.9), hx: spr(9, 0.72), hy: spr(8, 0.85), hz: spr(8, 0.65), sq: spr(19, 0.3), lx: spr(11, 0.6), rx: spr(11, 0.6), lz: spr(11, 0.55, 0.45), rz: spr(11, 0.55, 0.45), mo: spr(30), sm: spr(15, 1, 1), sd: spr(15), eye: spr(42, 1, 1) }, CL = Object.values(c);
    const W0 = u.wow.scale.clone(), E0 = u.e.map((e) => e.position.clone()), SF = soft.map((s) => ({ o: s.o, k: s.k || 1, rx: s.o.rotation.x, rz: s.o.rotation.z, a: spr(s.w || 13, 0.24), b: spr(s.w || 13, 0.24) }));
    const st = { t: p0, blink: G.rand(1, 3), mood: 'happy', talk: 0, act: null, actT: 0, actE: 0, y: 0, vy: 0, j: null, spin: 0, chew: 0, gape: 0, hop: 0, look: null, lookE: 0, gx: 0, gy: 0, idle: G.rand(1, 3) };
    const pose = () => { // 스프링 값을 몸에 옮긴다
      const sy = Math.max(0.6, 1 + c.sq.x + Math.sin(st.t * 2.1) * 0.013), sx = 1 / Math.sqrt(sy); body.scale.set(sx, sy, sx); body.position.y = st.y + st.hop; body.rotation.set(c.lean.x, c.turn.x + st.spin, c.tilt.x + (st.wob || 0)); if (head) head.rotation.set(c.hx.x, c.hy.x, c.hz.x);
      if (arms) arms.forEach((a, i) => { a.rotation.x = i ? c.rx.x : c.lx.x; a.rotation.z = i ? c.rz.x : -c.lz.x; });
      const mo = G.clamp(c.mo.x), sm = G.clamp(c.sm.x) * (1 - G.clamp(mo * 1.6)), sd = G.clamp(c.sd.x) * (1 - G.clamp(mo * 1.6)), ch = st.chew > 0 ? Math.sin(st.t * 19) : 0;
      u.smile.visible = sm > 0.06; u.smile.scale.set(1 + ch * 0.1, Math.max(0.06, sm) * (1 + ch * 0.25), 1); u.sad.visible = sd > 0.06; u.sad.scale.y = Math.max(0.06, sd); u.wow.visible = mo > 0.06; u.wow.scale.set(W0.x * (0.55 + mo * 0.5), W0.y * Math.max(0.1, mo), W0.z);
      const ey = G.clamp(c.eye.x, 0.06, 1.25), sh = ey < 0.22; u.e.forEach((e, i) => { e.userData.open.visible = !sh; e.userData.shut.visible = sh; e.userData.open.scale.y = ey; e.position.x = E0[i].x + st.gx * 0.022; e.position.y = E0[i].y - st.gy * 0.018; });
      SF.forEach((s) => { s.o.rotation.x = s.rx + s.a.x; s.o.rotation.z = s.rz + s.b.x; });
    };
    const face0 = () => { const m = st.mood; c.sm.t = m === 'sad' || m === 'wow' ? 0 : m === 'think' ? 0.45 : 1; c.sd.t = m === 'sad' ? 1 : 0; c.mo.t = m === 'wow' ? 0.85 : 0; c.eye.t = m === 'joy' || m === 'yum' ? 0 : m === 'wow' ? 1.18 : m === 'sad' ? 0.8 : 1; };
    U.mood = (m) => { if (st.mood !== m && (m === 'wow' || m === 'joy')) c.sq.v += 1.4; st.mood = m; };
    U.talk = (s = 1.4) => { st.talk = s; };
    U.act = (n, s = 1.6) => { st.act = n; st.actT = 0; st.actE = s; };
    /** 바라볼 곳(세계 좌표나 물체). 주지 않으면 이리저리 둘러본다 */
    U.look = (p, s = 1e9) => { st.look = p || null; st.lookE = s; };
    /** 뛰기: 움츠렸다가 솟고, 내려앉으며 출렁인다 */
    U.jump = (n = 2, h = 0.8, spin = false) => { st.j = { n, h, spin: spin && !G.calm, ph: 0, t: 0 }; };
    U.tick = (dt) => {
      if (dt <= 0) return; st.t += dt; const t = st.t, y0 = st.y + st.hop; face0();
      // 평소: 숨쉬며 무게 중심을 천천히 옮긴다
      c.tilt.t = (Math.sin(t * 0.62 + p0) + Math.sin(t * 1.07 + p0 * 2) * 0.5) * 0.022; c.lean.t = 0; c.hx.t = c.hz.t = 0; c.lx.t = c.rx.t = 0; c.lz.t = 0.42 + Math.sin(t * 2.1) * 0.07; c.rz.t = 0.42 + Math.sin(t * 2.1 + 0.5) * 0.07;
      // 시선
      st.idle -= dt; st.lookE -= dt; if (st.lookE < 0) st.look = null; let yw = st.iy || 0, pt = st.ip || 0;
      if (st.look) { tmp.copy(st.look.isVector3 ? st.look : st.look.getWorldPosition(tmp2)); root.worldToLocal(tmp); tmp.y -= head ? head.position.y : 0.8; yw = G.clamp(Math.atan2(tmp.x, Math.max(0.05, tmp.z)), -0.75, 0.75); pt = G.clamp(-Math.atan2(tmp.y, Math.hypot(tmp.x, tmp.z)), -0.35, 0.5); }
      else if (st.idle < 0) { st.idle = G.rand(1.4, 4); const r = Math.random() < 0.45 ? 0 : 1; st.iy = G.rand(-0.5, 0.5) * r; st.ip = G.rand(-0.12, 0.22) * r; }
      const gk = 1 - Math.exp(-dt * 16); st.gx += (yw - st.gx) * gk; st.gy += (pt - st.gy) * gk; // 눈이 먼저, 고개가 뒤따른다
      if (head) { c.hy.t = yw * 0.72; c.hx.t += pt * 0.75; c.turn.t = yw * 0.22; } else { c.turn.t = yw * 0.62; c.lean.t += pt * 0.28; }
      if (st.mood === 'joy') { c.tilt.t += Math.sin(t * 5.2) * 0.07; c.lz.t = 2.15 + Math.sin(t * 8) * 0.3; c.rz.t = 2.15 + Math.sin(t * 8 + 0.7) * 0.3; } else if (st.mood === 'sad') { c.lean.t += 0.1; c.hx.t += 0.22; c.lz.t = c.rz.t = 0.16; } else if (st.mood === 'wow') { c.lean.t -= 0.08; c.lz.t = c.rz.t = 1.05; }
      if (st.talk > 0) { st.talk -= dt; const k = Math.abs(Math.sin(t * 9.3) * Math.cos(t * 5.1 + 1)); if (st.chew <= 0) c.mo.t = st.talk > 0.1 ? 0.12 + k * 0.8 : 0; c.hx.t += Math.sin(t * 6.1) * 0.06; c.hz.t += Math.sin(t * 3.3) * 0.05; if (!head) c.tilt.t += Math.sin(t * 6.1) * 0.03; if (!st.act && st.mood !== 'joy') { c.rx.t = -0.7 + Math.sin(t * 4.3) * 0.4; c.rz.t = 0.35 + Math.sin(t * 3.1) * 0.25; } }
      if (st.act) { st.actT += dt; if (st.actT > st.actE) st.act = null; else ACT[st.act](c, st.actT); }
      if (st.arm) { c.rx.t = st.arm[0]; c.rz.t = st.arm[1]; c.lean.t += st.arm[2] || 0; c.hx.t += st.arm[3] || 0; }
      if (st.gape) { c.mo.t = st.gape; c.sm.t = 0; } if (st.chew > 0) { st.chew -= dt; c.mo.t = 0; c.hx.t += Math.sin(t * 9.5) * 0.05; }
      st.blink -= dt; if (st.blink < 0) { c.eye.t = 0; if (st.blink < -0.11) st.blink = Math.random() < 0.18 ? 0.16 : G.rand(1.8, 4.8); }
      // 뛰기
      const j = st.j; c.sq.t = 0; if (j) { j.t += dt; if (j.ph === 0) { c.sq.t = -0.2; c.lz.t = c.rz.t = 0.2; if (j.t > 0.13) { j.ph = 1; j.t = 0; j.T = 0.3 + 0.2 * Math.sqrt(j.h); c.sq.v = 3.2; } } else { const k = Math.min(1, j.t / j.T); st.y = 4 * j.h * k * (1 - k); if (j.spin) st.spin = G.ease.io(k) * PI * 2; c.lz.t = c.rz.t = 2.1; if (k >= 1) { st.y = st.spin = 0; c.sq.v = -3.4; if (--j.n > 0) { j.ph = 0; j.t = 0.03; } else st.j = null; } } }
      const n = Math.ceil(dt / 0.012), d = dt / n; for (let i = 0; i < n; i++) CL.forEach((s) => run1(s, d));
      st.vy += ((st.y + st.hop - y0) / dt - st.vy) * Math.min(1, dt * 25); SF.forEach((s) => { s.a.t = G.clamp(-st.vy * 0.05 - c.hx.v * 0.06 - c.lean.v * 0.06, -0.5, 0.5) * s.k; s.b.t = G.clamp(-(c.tilt.v + c.hz.v) * 0.14 - c.hy.v * 0.03, -0.5, 0.5) * s.k; for (let i = 0; i < n; i++) { run1(s.a, d); run1(s.b, d); } });
      pose();
    };
    /** 걸어가기: 뒤뚱뒤뚱, 가는 쪽으로 몸을 돌렸다가 돌아온다 */
    U.walk = async (to, dur = 1, face) => {
      const a = root.position.clone(), b = a.clone(); Object.assign(b, to); const r0 = root.rotation.y, r1 = face === undefined ? r0 : face, di = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.max(2, Math.round(di / 0.62)), yaw = di > 0.1 ? G.clamp(Math.atan2(b.x - a.x, b.z - a.z + 1.2), -1, 1) : r1;
      await G.run(dur, (e, k) => { root.position.lerpVectors(a, b, e); const s = Math.sin(k * PI), q = Math.min(1, s * 2.4); root.rotation.y = G.lerp(k < 0.5 ? r0 : r1, yaw, q); st.hop = Math.abs(Math.sin(k * steps * PI)) * 0.11 * q; st.wob = Math.sin(k * steps * PI) * 0.09 * q; c.tilt.v += Math.cos(k * steps * PI) * 0.16 * q; }, (x) => x * x * (3 - 2 * x)); st.hop = st.wob = 0; root.rotation.y = r1; c.sq.v -= 1.2;
    };
    /** 숟가락으로 떠먹기. dish=접시 물체 */
    U.eat = async (dish, n = 3, color = '#f0c070') => {
      const sp = grp(sph(1, '#e6ebf2', { m: 0.7, r: 0.25 }).sz(0.11, 0.045, 0.14), cap(0.022, 0.42, '#e6ebf2', { m: 0.7, r: 0.25 }).ro(1.15, 0, -0.35).at(0.1, 0.12, 0.22)), bit = sph(0.085, color, { r: 0.7 }).at(0, 0.06, 0); sp.add(bit); root.add(sp); const A = new T.Vector3(), B = new T.Vector3(), io = G.ease.io; U.look(dish);
      for (let i = 0; i < n; i++) {
        let bite = false; await G.run(1.15, (k) => {
          dish.getWorldPosition(A); A.y += 0.2; root.worldToLocal(A); B.set(...mouth); (head || body).localToWorld(B); root.worldToLocal(B); B.z += 0.07;
          const up = k < 0.18 ? 0 : k < 0.52 ? io((k - 0.18) / 0.34) : k < 0.64 ? 1 : 1 - io((k - 0.64) / 0.36); sp.position.lerpVectors(A, B, up); sp.position.z += Math.sin(up * PI) * 0.22; sp.rotation.x = (1 - up) * 0.35; st.arm = [-1.15 - up * 0.75, -0.12, 0.1 * (1 - up), 0.05]; st.gape = k > 0.34 && k < 0.58 ? 0.95 : 0;
          if (k > 0.58 && !bite) { bite = true; bit.visible = false; st.chew = 0.75; G.sfx.munch(); } if (k > 0.97) bit.visible = true;
        }, G.ease.lin);
      }
      st.arm = null; st.gape = 0; root.remove(sp); G.dispose(sp); U.look(null);
    };
    pose(); return root;
  };
  G.rig = { face, alive };
  // ---------- 모자 ----------
  const H = (G.hats = {
    chef: { n: '요리사 모자', cost: 0, d: '주방의 상징! 주름 수가 많을수록 요리를 많이 안다는 이야기가 있어요.', f: () => grp(cyl(0.36, 0.34, 0.26, '#fffefa').at(0, 0.12, 0), [0, 1, 2, 3, 4, 5].map((i) => sph(0.23, '#fffefa').at(Math.cos(i * 1.05) * 0.22, 0.42, Math.sin(i * 1.05) * 0.22)), sph(0.3, '#fffefa').at(0, 0.52, 0)) },
    gat: { n: '갓', cost: 120, d: '조선 시대 선비가 쓰던 모자예요. 말총과 대나무로 만들었어요.', f: () => grp(cyl(0.72, 0.74, 0.03, '#1c1a1c', { r: 0.5, o: 0.86, dw: true }, 40).at(0, 0.04, 0), cyl(0.25, 0.32, 0.46, '#1c1a1c', { r: 0.5 }).at(0, 0.27, 0), tube([[-0.36, 0, 0.12], [-0.3, -0.42, 0.32], [0, -0.62, 0.42], [0.3, -0.42, 0.32], [0.36, 0, 0.12]], 0.018, '#e0912c')) },
    nonla: { n: '논라', cost: 120, d: '베트남의 원뿔 모자예요. 야자잎으로 만들어 햇볕과 비를 막아요.', f: () => grp(cone(0.74, 0.46, '#ecd49a', { r: 0.8 }, 36).at(0, 0.2, 0), [0.3, 0.5, 0.7].map((r) => tor(r, 0.01, '#c9a864').ro(PI / 2, 0, 0).at(0, 0.43 - (r / 0.74) * 0.46, 0))) },
    beret: { n: '베레모', cost: 150, d: '프랑스 화가들이 즐겨 쓴 납작하고 둥근 모자예요.', f: () => grp(sph(1, '#d23a2a', { r: 0.85 }).sz(0.5, 0.17, 0.48).at(0.06, 0.12, 0), cyl(0.02, 0.03, 0.12, '#d23a2a').at(0.06, 0.32, 0)) },
    hachimaki: { n: '하치마키', cost: 150, d: '일본 요리사가 머리에 질끈 묶는 머리띠예요. 기합이 들어가요!', f: () => grp(tor(0.42, 0.065, '#fffefa').ro(PI / 2, 0, 0).sz(1, 1, 1.4).at(0, -0.02, 0), disc(0.09, '#e0342a').ro(PI / 2, 0, 0).at(0, -0.02, 0.49), [-1, 1].map((d) => leaf(0.07, 0.3, '#fffefa', {}, 0.1).ro(0, 0, d * 1.1).at(0, 0, -0.46))) },
    sombrero: { n: '솜브레로', cost: 200, d: '멕시코의 챙 넓은 모자예요. "솜브라"는 그늘이라는 뜻이에요.', f: () => grp(lat([[0, 0.02], [0.4, 0], [0.7, 0.06], [0.84, 0.2], [0.8, 0.21], [0.66, 0.1], [0.38, 0.06], [0.3, 0.3], [0.18, 0.52], [0, 0.56]], '#f0b23a', { r: 0.8, side: 1 }), tor(0.36, 0.045, '#d23a2a').ro(PI / 2, 0, 0).at(0, 0.1, 0), Array.from({ length: 12 }, (_, i) => sph(0.045, ['#2453c9', '#3bb273', '#ff8fb0'][i % 3]).at(Math.cos(i * 0.524) * 0.83, 0.2, Math.sin(i * 0.524) * 0.83))) },
    tomatohat: { n: '토마토 모자', cost: 250, d: '머리에 토마토가 열렸어요! 토마토는 열매채소랍니다.', f: () => G.makeIng('tomato').sz(1).at(0, -0.1, 0) },
    crown: { n: '요리왕 왕관', cost: 500, d: '세계 식탁의 전설! 가장 부지런한 요리사에게 어울려요.', f: () => grp(cyl(0.38, 0.35, 0.2, '#ffc62b', { m: 0.8, r: 0.25 }).at(0, 0.1, 0), [0, 1, 2, 3, 4, 5].map((i) => [cone(0.1, 0.28, '#ffc62b', { m: 0.8, r: 0.25 }).at(Math.cos(i * 1.047) * 0.32, 0.32, Math.sin(i * 1.047) * 0.32), sph(0.05, i % 2 ? '#e0342a' : '#2453c9', { r: 0.1 }).at(Math.cos(i * 1.047) * 0.33, 0.48, Math.sin(i * 1.047) * 0.33)])) },
  });
  /** 만두 요정 몽이 */
  G.makeMong = (hat = G.S.hat) => {
    const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), u = G.clamp((y - 0.25) / 0.75), pl = 1 + Math.cos(a * 11) * 0.06 * Math.sin(u * PI * 0.9) - u * u * 0.32;
      x *= 0.82 * pl; z *= 0.76 * pl; y = y < 0 ? y * 0.66 : y * 0.8 + u * u * 0.08; p.setXYZ(i, x, y + 0.68, z);
    }
    g.computeVertexNormals();
    const skin = '#fff1d6', body = grp(M.mesh(g, skin, { r: 0.42, env: 0.5 })), f = face({ r: 0.82, gap: 0.25, y: 0.78, z: 0.7, my: 0.66, mz: 0.755 });
    const arms = [-1, 1].map((d) => grp(cap(0.085, 0.16, skin, { r: 0.42 }).at(0, -0.14, 0)).at(d * 0.74, 0.66, 0.12));
    const top = grp(H[hat] ? H[hat].f() : null).at(0, 1.42, 0); top.scale.setScalar(0.95); top.rotation.z = hat === 'crown' ? 0.12 : -0.06;
    const scarf = grp(tor(0.72, 0.075, '#f0442e', { r: 0.8 }).ro(PI / 2, 0, 0).sz(1.06, 1, 1.2).at(0, 0.36, 0), leaf(0.1, 0.28, '#f0442e', { r: 0.8 }, 0.1).ro(PI, 0, 0.35).at(0.24, 0.36, 0.76), leaf(0.1, 0.28, '#d23523', { r: 0.8 }, 0.1).ro(PI, 0, -0.1).at(0.18, 0.36, 0.78));
    body.add(f, ...arms, top, scarf, [-1, 1].map((d) => sph(1, '#efd9b0').sz(0.17, 0.1, 0.23).at(d * 0.28, 0.08, 0.16)).reduce((a, o) => (a.add(o), a), grp()));
    const root = grp(body); root.userData.hatSlot = top; return alive(root, body, f, arms, { mouth: [0, 0.6, 0.8], soft: [{ o: top, k: 0.7 }, ...scarf.children.slice(1).map((o) => ({ o, k: 1.5, w: 10 }))] });
  };
  // ---------- 동물 손님 ----------
  const A = (G.animals = {
    rabbit: { n: '토끼 토리', c: '#fff6ee', b: '#fff', a: '#f0719a', ears: (c) => [-1, 1].map((d) => grp(sph(1, c).sz(0.13, 0.42, 0.09), sph(1, '#ffb7c5').sz(0.07, 0.31, 0.05).at(0, 0, 0.055)).ro(0, 0, -d * 0.18).at(d * 0.22, 0.72, 0)) },
    bear: { n: '곰 우디', c: '#a86b3f', b: '#e8c79a', a: '#2453c9', ears: (c) => [-1, 1].map((d) => grp(sph(0.17, c), sph(0.1, '#e8c79a').at(0, 0, 0.1)).at(d * 0.38, 0.4, 0)), snout: '#e8c79a' },
    cat: { n: '고양이 나비', c: '#f5a547', b: '#fff3df', a: '#3b9a55', ears: (c) => [-1, 1].map((d) => grp(cone(0.19, 0.34, c), cone(0.11, 0.22, '#ffc4b5').at(0, -0.02, 0.07)).ro(0, 0, -d * 0.32).at(d * 0.32, 0.47, 0)), snout: '#fff3df', wh: 1 },
    panda: { n: '판다 바오', c: '#fffdf8', b: '#fffdf8', a: '#d23a2a', limb: '#2d2a2c', ears: () => [-1, 1].map((d) => sph(0.17, '#2d2a2c').at(d * 0.38, 0.4, 0)), patch: 1 },
    fox: { n: '여우 유키', c: '#ec7434', b: '#fff6ea', a: '#28407f', ears: (c) => [-1, 1].map((d) => grp(cone(0.2, 0.42, c), cone(0.12, 0.26, '#3a221c').at(0, 0.09, 0.03)).ro(0, 0, -d * 0.25).at(d * 0.31, 0.5, 0)), snout: '#fff6ea', long: 1 },
    penguin: { n: '펭귄 핀', c: '#33425e', b: '#fffdf8', a: '#ffc62b', ears: () => [], beak: '#ff9d2e', mask: '#fffdf8' },
    tiger: { n: '호랑이 범이', c: '#f7a02f', b: '#fff6e4', a: '#c8281c', ears: (c) => [-1, 1].map((d) => grp(sph(0.15, c), sph(0.09, '#fff6e4').at(0, 0, 0.09)).at(d * 0.36, 0.41, 0)), snout: '#fff6e4', stripe: 1, wh: 1 },
    pig: { n: '돼지 루카', c: '#ffb9b6', b: '#ffd3cf', a: '#3b9a55', ears: (c) => [-1, 1].map((d) => cone(0.16, 0.26, c).ro(0.5, 0, -d * 0.6).at(d * 0.34, 0.4, 0.05)), snoutPig: 1 },
    elephant: { n: '코끼리 아샤', c: '#9db4cc', b: '#c3d3e3', a: '#f0912c', ears: (c) => [-1, 1].map((d) => grp(sph(1, c).sz(0.34, 0.38, 0.07), sph(1, '#ffc7c9').sz(0.23, 0.27, 0.05).at(0, 0, 0.04)).ro(0, -d * 0.35, 0).at(d * 0.66, 0.08, -0.05)), trunk: 1 },
    llama: { n: '라마 페페', c: '#f7ead2', b: '#fff8ea', a: '#e0486e', ears: (c) => [-1, 1].map((d) => sph(1, c).sz(0.08, 0.24, 0.07).ro(0, 0, -d * 0.25).at(d * 0.24, 0.55, 0)), snout: '#fff8ea', tuft: 1 },
  });
  G.makeAnimal = (id) => {
    const d = A[id], c = d.c, lim = d.limb || c, body = grp();
    const torso = lat([[0, 0], [0.44, 0.02], [0.56, 0.25], [0.52, 0.6], [0.36, 0.92], [0, 1]], c, { r: 0.75 }), belly = sph(1, d.b, { r: 0.8 }).sz(0.36, 0.38, 0.2).at(0, 0.42, 0.4);
    const apron = grp(tor(0.4, 0.08, d.a, { r: 0.8 }).ro(PI / 2, 0, 0).at(0, 0.86, 0), leaf(0.14, 0.34, d.a, { r: 0.8 }, 0.1).ro(PI, 0, 0.2).at(0.06, 0.86, 0.42));
    const head = grp(sph(0.56, c, { r: 0.75 }).sz(0.6, 0.53, 0.54)).at(0, 1.34, 0), sn = d.snout ? 0.1 : 0;
    const f = face({ r: 0.56, gap: 0.21, y: 0.06, z: d.mask ? 0.525 : 0.49, my: d.beak || d.trunk ? -0.27 : -0.12 - sn * 0.5, mz: d.snoutPig || d.beak ? 0.52 : 0.525 + sn, er: 0.066 });
    const ears = d.ears(c); head.add(f, ...ears);
    if (d.snout) head.add(sph(1, d.snout, { r: 0.8 }).sz(0.21, 0.155, d.long ? 0.2 : 0.14).at(0, -0.13, 0.46), sph(1, d.long ? '#2a1c18' : '#5a3a30', { r: 0.3 }).sz(0.06, 0.045, 0.04).at(0, -0.04, d.long ? 0.65 : 0.59));
    else if (!d.beak && !d.snoutPig && !d.trunk) head.add(sph(1, d.patch ? '#2d2a2c' : '#ff8fa8', { r: 0.4 }).sz(0.05, 0.038, 0.03).at(0, -0.05, 0.545));
    if (d.patch) head.add(...[-1, 1].map((k) => sph(1, '#2d2a2c', { r: 0.8 }).sz(0.13, 0.16, 0.05).ro(0, k * 0.35, k * 0.35).at(k * 0.22, 0.05, 0.45)));
    if (d.mask) head.add(...[-1, 1].map((k) => sph(1, d.mask, { r: 0.8 }).sz(0.24, 0.26, 0.17).at(k * 0.17, 0.02, 0.385)), sph(1, d.mask, { r: 0.8 }).sz(0.32, 0.2, 0.17).at(0, -0.18, 0.37));
    if (d.beak) head.add(cone(0.1, 0.2, d.beak).ro(PI / 2, 0, 0).sz(1.25, 1, 0.7).at(0, -0.06, 0.62));
    if (d.snoutPig) head.add(cyl(0.15, 0.17, 0.12, '#ff9b9b').ro(PI / 2, 0, 0).sz(1.15, 1, 0.85).at(0, 0, 0.56), ...[-1, 1].map((k) => sph(0.028, '#a5474a').at(k * 0.06, 0, 0.625)));
    if (d.trunk) head.add(tube([[0, 0, 0.45], [0, -0.12, 0.68], [0, -0.4, 0.74], [0.02, -0.55, 0.9]], 0.095, c, { r: 0.75 }));
    if (d.wh) head.add(...[-1, 1].flatMap((k) => [-0.05, -0.12, -0.19].map((y) => cyl(0.006, 0.006, 0.3, '#6b4a36').ro(0, k * -0.3, PI / 2 + k * (y + 0.12)).at(k * 0.36, y, 0.48))));
    if (d.stripe) head.add(...[-0.13, 0, 0.13].map((x) => box(0.045, 0.2 - Math.abs(x) * 0.6, 0.05, '#3a221c', {}, 0.02).ro(-0.75, 0, 0).at(x, 0.42, 0.32)), ...[-1, 1].flatMap((k) => [0, 0.12].map((y) => box(0.13, 0.035, 0.04, '#3a221c', {}, 0.015).ro(0, k * 1.1, 0).at(k * 0.52, y - 0.06, 0.2))));
    if (d.tuft) head.add(...[0, 1, 2, 3, 4].map((i) => sph(0.13, '#fffaf0', { r: 0.9 }).at((i - 2) * 0.1, 0.48 + (i % 2) * 0.05, 0.16)));
    const arms = [-1, 1].map((k) => grp(cap(0.1, 0.3, lim, { r: 0.75 }).at(0, -0.2, 0)).at(k * 0.46, 0.76, 0.05));
    body.add(torso, belly, apron, head, ...arms);
    const root = grp(body); root.userData.head = head; return alive(root, body, f, arms, { head, soft: [...ears.map((o) => ({ o, k: id === 'rabbit' ? 1.8 : 1 })), { o: apron.children[1], k: 1.2 }], mouth: [0, d.beak ? -0.1 : -0.2, d.trunk || d.beak ? 0.78 : 0.62] });
  };
  // ---------- 발효 미생물 ----------
  G.makeMicrobe = (kind) => {
    const K = { lacto: ['#5fb8ff', 'cap'], yeast: ['#ffd98a', 'ball'], koji: ['#a8d86a', 'fluff'], bacillus: ['#e8a45c', 'cap'], bad: ['#6e4a86', 'spike'] }[kind], b = grp(), m = { r: 0.25, env: 0.9 };
    if (K[1] === 'cap') b.add(cap(0.3, 0.42, K[0], m).ro(0, 0, PI / 2));
    if (K[1] === 'ball') b.add(sph(0.4, K[0], m), sph(0.2, K[0], m).at(0.36, 0.26, 0));
    if (K[1] === 'fluff') { b.add(sph(0.36, K[0], m)); for (let i = 0; i < 9; i++) b.add(grp(cyl(0.02, 0.02, 0.2, '#7fb548').at(0, 0.42, 0), sph(0.07, '#d9f2a5').at(0, 0.54, 0)).ro(0, 0, (i / 9) * PI * 2)); }
    if (K[1] === 'spike') { b.add(sph(0.36, K[0], m)); for (let i = 0; i < 10; i++) b.add(grp(cone(0.09, 0.22, '#8a5fa8', {}, 8).at(0, 0.42, 0)).ro(0, 0, (i / 10) * PI * 2)); }
    const f = face({ r: 0.62, gap: 0.14, y: 0.05, z: kind === 'yeast' ? 0.37 : 0.31, my: -0.05, mz: 0.35, er: 0.06, cheek: kind === 'bad' ? null : '#ff9d9d' });
    if (kind === 'bad') { f.userData.smile.visible = false; f.userData.sad.visible = true; b.add(...[-1, 1].map((d) => box(0.16, 0.035, 0.04, '#241430', {}, 0.01).ro(0, 0, d * 0.45).at(d * 0.14, 0.15, 0.36))); }
    b.add(f); const r = grp(b); r.userData.kind = kind; r.userData.body = b; return r;
  };
  /** 몽이의 고양이 손 장갑: 칼질할 때 재료를 잡는다 */
  G.makePaw = () => grp(sph(1, '#fff1d6', { r: 0.6 }).sz(0.34, 0.3, 0.4).at(0, 0.1, 0), [-1, 0, 1].map((i) => sph(1, '#fff1d6', { r: 0.6 }).sz(0.12, 0.13, 0.15).at(0.24, -0.04, i * 0.2)), cyl(0.2, 0.24, 0.5, '#f0442e', { r: 0.8 }).ro(0, 0, 1.1).at(-0.42, 0.3, 0));
})();
