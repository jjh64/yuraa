'use strict';
/* 미니게임 추가: 박자 맞추기(달걀 깨기, 으깨기, 말기, 쥐기…)와 시간 맞추기(삶은 달걀, 머랭) */
(() => {
  const T = THREE, M = G.M, st = G.stage, U = G.ui, fx = G.fx, $ = G.$, PI = Math.PI, V = G.V, { grp, sph, cyl, box, tor, disc, lat, leaf } = M;
  const bounce = (o, k = 0.25) => { const s = o.scale.clone(); G.run(0.3, (t) => { const e = Math.sin(t * PI) * k; o.scale.set(s.x * (1 + e * 0.5), s.y * (1 - e), s.z * (1 + e * 0.5)); }, G.ease.lin); };
  const down = (o, y0, y1, d = 0.32) => G.run(d, (t) => (o.position.y = y0 - Math.sin(t * PI) * (y0 - y1)), G.ease.lin);

  // ---------- 박자에 맞춰 누르는 놀이의 모양. hit(정확도, 몇 번째) ----------
  const B = {
    crack: (p, S) => {
      const bowl = S.add(M.props.mixBowl().sz(0.9)), shell = (up) => M.mesh(new T.SphereGeometry(0.42, 22, 12, 0, PI * 2, up ? 0 : PI / 2, PI / 2), '#f1c79b', { r: 0.5, side: 1 }).sz(1, up ? 1.35 : 1.1, 1), wh = S.add(disc(1, '#fff6d8', { r: 0.08, o: 0.7, env: 1.2 }).sz(0.01).at(0, 0.42, 0));
      let egg = null; const mk = () => { egg = S.add(grp(shell(1), shell(0)).ro(0, 0, PI / 2).at(0, 1.75, 0)); G.popIn(egg, 0.3); }; mk(); void bowl;
      return { at: V(0, 1.3, 0), r: 0.95, b: '톡!', hit: (q, i) => { const e = egg; G.sfx.chop(); fx.burst(e.position, { n: 10, color: ['#f1c79b', '#fff'], speed: 2.2, size: 0.05 }); G.to(e.children[0].position, { y: 0.55 }, 0.25); G.to(e.children[1].position, { y: -0.55 }, 0.25); G.to(e.children[0].rotation, { x: -0.9 }, 0.25); G.to(e.children[1].rotation, { x: 0.9 }, 0.25);
        const a = i * 2.3, y = S.add(grp(sph(1, '#ffb01c', { r: 0.1, env: 1 }).sz(0.34, 0.25, 0.34)).at(0, 1.6, 0)); G.to(y.position, { x: p.n > 1 ? Math.cos(a) * 0.48 : 0, y: 0.5, z: p.n > 1 ? Math.sin(a) * 0.4 : 0 }, 0.4, G.ease.bounce).then(() => G.sfx.splash()); G.to(wh.scale, { x: 0.75 + i * 0.12, y: 1, z: 0.75 + i * 0.12 }, 0.5); if (q < 0.4) { const c = S.add(box(0.14, 0.03, 0.1, '#f1c79b', {}, 0.01).at(0.3, 0.72, 0.3)); G.run(1, () => 0).then(() => G.popOut(c, 0.3)); fx.text(V(0.3, 1, 0.4), '껍데기 퐁당!', 'b'); }
        setTimeout(() => { G.popOut(e, 0.25).then(() => S.g.remove(e)); if (i < p.n) mk(); }, 330); } };
    },
    rollegg: (p, S) => {
      const pan = S.add(grp(M.props.vessel.pan().g)); void pan; const sheet = S.add(grp(box(1.9, 0.05, 1.9, '#ffd75a', { r: 0.35 }, 0.02)).at(0, 0.13, 0)), roll = S.add(grp(sph(1, '#f9c93e', { r: 0.4 }).sz(0.95, 1, 1)).at(0, 0.2, -0.85)); roll.scale.set(1, 0.12, 0.16); const sp = S.add(grp(box(0.9, 0.05, 0.7, '#dfe6ee', { m: 0.8, r: 0.25 }, 0.02), cyl(0.05, 0.05, 1.5, '#8a5327').ro(-1.1, 0, 0).at(0, 0.35, -0.9)).at(0, 0.5, -1.2));
      return { at: V(0, 0.45, 0), r: 1.15, b: '돌돌!', hit: (q, i, n) => { G.sfx.whoosh(); const s0 = 0.12 + (i - 1) * 0.07, s1 = s0 + 0.07; G.run(0.42, (t) => { roll.position.z = -0.85 + t * 1.65; roll.rotation.x = t * PI * 2; const s = s0 + (s1 - s0) * t; roll.scale.set(1, s * (1.15 - 0.15 * q), s * 1.35); roll.position.y = 0.12 + s; sheet.scale.z = Math.max(0.01, 1 - t); sheet.position.z = t * 0.9; sp.position.z = roll.position.z - 0.45; }, G.ease.io).then(() => { G.sfx.squish(); if (i >= n) return; G.to(roll.position, { z: -0.85 }, 0.18).then(() => { sheet.position.z = 0; G.run(0.15, (t) => { sheet.scale.z = Math.max(0.01, t); }); G.sfx.splash(); }); }); } };
    },
    mash: (p, S) => { // 삶은 재료를 으깬다. c:[재료색, 으깬 색]
      S.add(M.props.mixBowl().sz(0.95)); const rn = G.seeded(4), L = Array.from({ length: 26 }, (_, i) => { const a = rn() * 6.3, q = Math.sqrt(rn()) * 0.95, o = S.add((p.ball ? sph(0.15, p.c[0]) : M.F.chunk(p.c[0], 0.3, i)).at(Math.cos(a) * q, 0.45 + rn() * 0.3, Math.sin(a) * q)); return o; }), pu = S.add(M.bump(sph(1, p.c[1], { r: 0.7 }, 40), 0.07, 6).sz(1.15, 0.02, 1.15).at(0, 0.4, 0)), ms = S.add(grp(cyl(0.48, 0.48, 0.12, '#cfd6de', { m: 0.8, r: 0.25 }), cyl(0.07, 0.07, 1.5, '#c98d54').at(0, 0.8, 0)).at(0, 1.5, 0));
      return { at: V(0, 0.8, 0), r: 1.1, b: p.b || '꾹!', hit: (q, i, n) => { ms.position.x = Math.cos(i * 2.4) * 0.4; ms.position.z = Math.sin(i * 2.4) * 0.4; down(ms, 1.5, 0.62); G.sfx.squish(); st.shake(0.06); const k = i / n; fx.burst(V(ms.position.x, 0.7, ms.position.z), { n: 10, color: p.c, speed: 2, size: 0.07 }); L.forEach((o, j) => { if (j / L.length < k && o.visible) { G.popOut(o, 0.2); } else o.position.y *= 0.95; }); G.to(pu.scale, { y: 0.05 + k * 0.45 }, 0.25); } };
    },
    namul: (p, S) => { // 손으로 조물조물 무치기
      S.add(M.props.mixBowl().sz(0.95)); const pi = S.add(grp([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => grp(G.makeTop(p.top)).sz(1.7).ro(0, i, 0).at(Math.cos(i * 2.4) * Math.sqrt(i) * 0.25, 0.36 + (i % 3) * 0.12, Math.sin(i * 2.4) * Math.sqrt(i) * 0.25)))), h = S.add(M.props.hands().sz(0.55).at(0, 1.5, 0.5));
      return { at: V(0, 0.9, 0), r: 1.15, b: '조물!', hit: (q, i) => { down(h, 1.5, 0.75); G.sfx.squish(); bounce(pi, 0.3); G.to(pi.rotation, { y: i * 0.8 }, 0.4); fx.burst(V(0, 0.9, 0), { n: 12, color: ['#f7e6bd', '#ffe08a', '#fff'], speed: 2, size: 0.05 }); } };
    },
    onigiri: (p, S) => {
      S.add(M.props.board()); const ball = S.add(M.rice(0.62, 0.55, 200).at(0, 0.85, 0)), tri = S.add(M.F.onigiri().sz(1.5).at(0, 0.3, 0)), pw = [-1, 1].map((d) => S.add(G.makePaw().sz(1.35).ro(0, d > 0 ? PI : 0, 0).at(d * 1.5, 0.85, 0.2))); tri.visible = false;
      return { at: V(0, 0.9, 0), r: 1.05, b: '꼭!', hit: (q, i, n) => { G.sfx.squish(); pw.forEach((w, j) => G.run(0.3, (t) => (w.position.x = (j ? 1 : -1) * (1.5 - Math.sin(t * PI) * 0.55)), G.ease.lin)); if (i >= Math.ceil(n / 2)) { ball.visible = false; tri.visible = true; G.to(tri.rotation, { z: -(i * PI * 2) / 3 }, 0.01); } bounce(i >= n / 2 ? tri : ball); } };
    },
    press: (p, S) => { // 두부 틀 누르기
      const wood = '#d9a86a', box1 = S.add(grp([[0, 0.62, 2.2, 0.12], [0, -0.62, 2.2, 0.12], [1.05, 0, 0.12, 1.3], [-1.05, 0, 0.12, 1.3]].map(([x, z, w, d]) => box(w, 1.05, d, wood, { r: 0.7 }, 0.03).at(x, 0.62, z)), box(2.5, 0.1, 1.7, '#b98440', { r: 0.7 }, 0.03).at(0, 0.05, 0))); void box1;
      const curd = S.add(M.bump(box(1.95, 0.9, 1.1, '#fffbee', { r: 0.7 }, 0.08), 0.06, 6).at(0, 0.6, 0)), lid = S.add(grp(box(1.9, 0.12, 1.08, '#c99654', { r: 0.7 }, 0.03), sph(1, '#8b8f97', { r: 0.9 }).sz(0.55, 0.38, 0.45).at(0, 0.4, 0)).at(0, 1.9, 0));
      return { at: V(0, 1.1, 0), r: 1.15, b: '꾹!', hit: (q, i, n) => { const h = 1 - (i / n) * 0.42; G.sfx.squish(); G.to(curd.scale, { y: h }, 0.3); G.to(curd.position, { y: 0.14 + 0.46 * h }, 0.3); G.to(lid.position, { y: 0.66 + 0.45 * (h * 2 - 1) }, 0.22); for (let j = 0; j < 4; j++) fx.burst(V((j % 2 ? 1 : -1) * 1.15, 0.3, j > 1 ? 0.6 : -0.6), { n: 6, color: '#f7f2d6', speed: 1.8, size: 0.07 }); } };
    },
    pound: (p, S) => { // 고기 두드려 펴기
      S.add(M.props.board()); const m = S.add(M.bump(box(1.5, 0.5, 1.05, '#f0a09a', { r: 0.45 }, 0.14), 0.05, 5).at(0, 0.47, 0)), h = S.add(grp(cyl(0.34, 0.34, 0.5, '#c98d54').ro(0, 0, 0), cyl(0.06, 0.06, 1.4, '#8a5327').ro(PI / 2, 0, 0).at(0, 0.1, 0.8)).at(0, 1.7, 0));
      return { at: V(0, 0.8, 0), r: 1.1, b: '통!', hit: (q, i, n) => { h.position.x = Math.cos(i * 2.2) * 0.45; down(h, 1.7, 0.85, 0.25); G.sfx.clunk(); st.shake(0.09); const k = i / n; G.to(m.scale, { x: 1 + k * 0.3, y: 1 - k * 0.45, z: 1 + k * 0.3 }, 0.2); G.to(m.position, { y: 0.47 - k * 0.11 }, 0.2); } };
    },
    grate: (p, S) => { // 강판에 갈기
      const gc = p.c || '#efe3b8';
      S.add(disc(1.8, '#fffaf0').at(0, 0.02, 0), tor(1.8, 0.06, '#2453c9').ro(PI / 2, 0, 0).at(0, 0.05, 0)); const g = S.add(grp(box(1.3, 0.1, 2, '#dfe6ee', { m: 0.8, r: 0.3 }, 0.04), Array.from({ length: 40 }, (_, i) => M.cone(0.05, 0.08, '#aab4bf', { m: 0.8, r: 0.3 }).at((i % 5 - 2) * 0.22, 0.08, (Math.floor(i / 5) - 3.5) * 0.22))).ro(0.55, 0, 0).at(0, 0.75, -0.2)); void g;
      const po = S.add(G.makeIng(p.ing || 'potato').sz(1.3).at(0, 1.35, -0.9)), pu = S.add(M.bump(sph(1, gc, { r: 0.6 }, 36), 0.1, 6).sz(0.01).at(0, 0.05, 0.9));
      return { at: V(0, 1.0, 0), r: 1.1, b: '쓱쓱!', hit: (q, i, n) => { G.sfx.scrub(); G.run(0.4, (t) => { const s = Math.sin(t * PI * 2); po.position.z = -0.5 + s * 0.5; po.position.y = 1.2 - s * 0.25; }, G.ease.lin); const k = i / n; G.to(po.scale, { x: 1.3 - k * 0.8, y: 1.3 - k * 0.8, z: 1.3 - k * 0.8 }, 0.3); G.to(pu.scale, { x: 0.3 + k * 0.75, y: 0.1 + k * 0.28, z: 0.25 + k * 0.4 }, 0.3); fx.burst(V(0, 0.6, 0.6), { n: 10, color: gc, speed: 1.5, size: 0.06 }); } };
    },
  };
  G.steps.beat = async (p, S) => {
    G.view({ w: 5.2, h: 4.5, y: 0.75, z: 0, pitch: 0.78 }); const b = B[p.model](p, S), n = p.n; U.chip(p.chip || '');
    const s = await G.timing(S, { n, say: `<b>${p.t}</b>! ${p.say}`, b: b.b, at: b.at, r: b.r, hit: (q, i) => b.hit(q, i, n) });
    await G.wait(0.75); U.chip(''); G.sfx.good(); fx.burst(V(0, 1, 0), { n: 22, color: ['#ffc62b', '#fffaf0'], speed: 3 }); await G.wait(0.5);
    return { s: 0.15 + s * 0.85, t: p.end || '박자가 딱 맞았어요!', d: p.why };
  };

  // ---------- 시간 맞추기: 바늘이 지나갈 때 알맞은 순간에 멈춘다 ----------
  const C = {
    boilegg: (p, S) => { // 잘라 본 달걀 속이 시간에 따라 굳는다
      const wm = new T.MeshStandardMaterial({ color: '#fff', roughness: 0.25, transparent: true, opacity: 0.5 }), ym = new T.MeshStandardMaterial({ color: '#ff8a00', roughness: 0.05 }), rm = new T.MeshStandardMaterial({ color: '#ffb31c', roughness: 0.4 });
      const g = S.add(grp(sph(1, '#f1c79b', { r: 0.5 }).sz(0.98, 1.3, 0.55).at(0, 0, -0.1), M.mesh(new T.SphereGeometry(1, 36, 24), wm).sz(0.9, 1.2, 0.5), M.mesh(new T.SphereGeometry(1, 28, 18), rm).sz(0.5, 0.5, 0.2).at(0, -0.12, 0.4), M.mesh(new T.SphereGeometry(1, 28, 18), ym).sz(0.44, 0.44, 0.2).at(0, -0.12, 0.44)).at(0, 1.5, 0)); g.rotation.x = -0.35; S.add(lat([[0, 0], [0.6, 0], [0.5, 0.1], [0.2, 0.3], [0.45, 0.6], [0.4, 0.6], [0, 0.35]], '#2453c9', { r: 0.25, side: 1 }));
      const a = new T.Color('#ff8a00'), b = new T.Color('#ffb52e'), c = new T.Color('#f7df7c');
      return { view: { w: 4.6, h: 4.3, y: 1.35, pitch: 0.3 }, tick: (k) => { wm.opacity = G.clamp(0.45 + k * 2.2, 0, 1); wm.transparent = wm.opacity < 1; ym.color.lerpColors(k < 0.55 ? a : b, k < 0.55 ? b : c, k < 0.55 ? k / 0.55 : (k - 0.55) / 0.45); ym.roughness = 0.05 + k * 0.8; rm.color.set(k > 0.9 ? '#9aa97a' : '#ffc63a'); g.rotation.y = Math.sin(G.time * 0.9) * 0.3; if (Math.random() < 0.1) fx.puff(V(0, 2.6, 0), { size: 0.5, op: 0.4 }); } };
    },
    meringue: (p, S) => { // 거품이 차오르고 뿔이 선다
      const w = S.add(grp(M.props.mixBowl())), f = grp(M.bump(sph(1, '#fffefb', { r: 0.35, env: 0.6 }, 40), 0.06, 5).sz(1.3, 1, 1.3)), pk = grp([[0, 0, 1], [0.55, 0.2, 0.7], [-0.5, 0.3, 0.75], [0.05, -0.55, 0.65]].map(([x, z, s]) => M.lat([[0, 0], [0.42, 0], [0.3, 0.1], [0.12, 0.42], [0.03, 0.72], [0, 0.8]], '#fffefb', { r: 0.35 }).sz(s).at(x, 0, z))); w.add(f, pk); const wk = S.add(grp(cyl(0.06, 0.06, 1.3, '#dfe6ee', { m: 0.8, r: 0.25 }).at(0, 1.5, 0), [0, 1, 2, 3].map((i) => tor(0.36, 0.02, '#dfe6ee', { m: 0.8, r: 0.25 }).sz(0.8, 1.5, 1).ro(0, (i * PI) / 4, 0).at(0, 0.4, 0))));
      return { view: { w: 5, h: 4.5, y: 0.9, pitch: 0.55 }, tick: (k, dt, out) => { const h = k < 0.82 ? 0.12 + k * 0.75 : 0.72 - (k - 0.82) * 1.6, t = k < 0.35 ? 0.02 : k < 0.82 ? (k - 0.35) / 0.35 : Math.max(0.05, 1 - (k - 0.82) * 6); f.scale.set(1, h, 1); f.position.y = 0.55; pk.position.y = 0.5 + h * 0.85; pk.scale.set(1, G.clamp(t, 0.02, 1.15), 1); wk.visible = !out; wk.position.set(Math.cos(G.time * 11) * 0.5, 0.7 + h * 0.4, Math.sin(G.time * 11) * 0.5); wk.rotation.y += dt * 22; if (!out && Math.random() < 0.25) G.sfx.scrub(); },
        end: async (ok) => { if (!ok) return; U.say('그릇을 거꾸로 뒤집어 볼게요. 두근두근...', { mood: 'wow' }); await G.to(w.position, { y: 2.1 }, 0.5); await G.to(w.rotation, { z: PI }, 0.6); await G.wait(0.5); fx.text(V(0, 2.3, 0), '안 떨어져요!', 'p'); G.sfx.fanfare(); await G.wait(1.1); await G.to(w.rotation, { z: PI * 2 }, 0.5); await G.to(w.position, { y: 0 }, 0.3); } };
    },
  };
  G.steps.clock = async (p, S) => {
    const m = C[p.model](p, S), z = p.zone; G.view(m.view); let k = 0, out = false; U.say(`<b>${p.t}</b>! ${p.say}`);
    U.panel(`<div class="card"><div class="lab"><span id="st">${p.early}</span><b id="dy">0${p.unit}</b></div><div class="gauge time"><div class="zone" style="left:${z[0] * 100}%;width:${(z[1] - z[0]) * 100}%"></div><div class="pin"></div></div></div><div class="row"><button class="btn big" id="out">${p.b || '멈춤!'}</button></div>`);
    const tk = () => { if (!out) { out = true; G.sfx.pop(); } }; $('#out').onclick = tk; S.space = tk; G.probe = { type: 'time', k: () => k, zone: z, out: tk }; const pin = $('.gauge .pin');
    S.tick((dt) => { if (!out) { k = Math.min(1, k + dt / 8.5); pin.style.left = k * 100 + '%'; $('#dy').textContent = Math.round(k * p.max) + p.unit; $('#st').textContent = k < z[0] ? p.early : k <= z[1] ? p.mid : p.late; if (k >= 1) out = true; } m.tick(k, dt, out); });
    await S.until(() => out); const inn = k >= z[0] && k <= z[1], mid = 1 - Math.min(1, Math.abs(k - (z[0] + z[1]) / 2) / ((z[1] - z[0]) / 2)), s = inn ? 0.8 + mid * 0.2 : Math.max(0.3, 0.7 - Math.min(Math.abs(k - z[0]), Math.abs(k - z[1])) * 1.6);
    G.praise(V(0, 2.3, 0), inn ? 1 : 0.6); U.say(inn ? `딱 좋아요! <b>${p.mid}</b>!` : k < z[0] ? `조금 일렀어요. 지금은 <b>${p.early}</b>예요.` : `조금 늦었어요. 지금은 <b>${p.late}</b>예요.`); await G.wait(1.3); if (m.end) await m.end(inn); await G.wait(0.5);
    return { s, t: inn ? '시간을 딱 맞췄어요!' : '시간에 따라 이렇게 달라져요!', d: p.why };
  };
  void leaf;
})();
