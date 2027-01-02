'use strict';
/* 시작, 식탁 세계(접시 섬 고르기) */
(() => {
  const T = THREE, M = G.M, st = G.stage, U = G.ui, fx = G.fx, $ = G.$, V = G.V, PI = Math.PI, { grp, cyl, disc, sph, tor } = M;
  const K = Object.keys(G.LAND), RR = 5.4; let hub = null, isl = [], cur = 0, ang = 0, tgt = 0, drag = null, tickF = null;

  G.closeHub = () => { if (tickF) st.ticks.delete(tickF); tickF = null; hub = null; isl = []; G.mong = null; st.on.down = st.on.move = st.on.up = null; const t = $('.title'); if (t) t.remove(); };
  const build = () => {
    const g = grp(), cloth = M.props.tex(512, 512, (x) => { x.fillStyle = '#fff6e2'; x.fillRect(0, 0, 512, 512); x.fillStyle = 'rgba(234,61,42,.62)'; for (let i = 0; i < 4; i++) { x.fillRect(i * 128, 0, 64, 512); x.fillRect(0, i * 128, 512, 64); } }, 9, 9);
    const tb = new T.Mesh(new T.CylinderGeometry(24, 24, 1, 72), [M.mt('#e9d6b4'), M.props.texMat(cloth, { roughness: 0.9 }), M.mt('#e9d6b4')]).at(0, -1.02, 0); tb.receiveShadow = true;
    hub = grp(cyl(8.1, 8.25, 0.42, '#c98d54', { r: 0.55 }, 80).at(0, -0.28, 0), cyl(7.8, 7.8, 0.06, '#dba66c', { r: 0.6 }, 80).at(0, -0.05, 0), [3.1, 7.4].map((r) => tor(r, 0.05, '#b87a43').ro(PI / 2, 0, 0).at(0, -0.02, 0)), M.props.kettle().sz(1.12).ro(0, 0.5, 0));
    isl = K.map((k, i) => { const o = grp(M.props.island[k]()); const a = (i / K.length) * PI * 2, w = grp(o).at(Math.sin(a) * RR, 0, Math.cos(a) * RR); w.rotation.y = a; w.userData = { hit: 1, i, o }; hub.add(w); return w; });
    g.add(tb, hub); for (let i = 0; i < 12; i++) { const c = grp([0, 1, 2, 3].map((j) => sph(1, '#ffffff', { r: 1 }).sz(1.5 - Math.abs(j - 1.4) * 0.35, 0.85 - Math.abs(j - 1.4) * 0.18, 0.7).at((j - 1.5) * 1.15, 0, 0))); c.traverse((m) => (m.castShadow = false)); g.add(c.at(-44 + i * 8, 7 + ((i * 7) % 5) * 1.8, -30 - (i % 3) * 5).sz(1.2 + (i % 3) * 0.4)); }
    G.setRoot(g, '#7cc8ea'); st.scene.fog = new T.Fog('#7cc8ea', 26, 58); G.mong = G.makeMong().at(2.35, 0.05, 6.35).ro(0, -0.35, 0).sz(0.72); g.add(G.mong); st.lightAt(0, 0, 3, 12);
  };
  const near = (a) => { while (a - ang > PI) a -= PI * 2; while (a - ang < -PI) a += PI * 2; return a; };
  const go = (i, snd = true) => { cur = (i + K.length) % K.length; tgt = near((-cur / K.length) * PI * 2); if (snd) G.sfx.whoosh(); G.hubPanel(); if (G.mong) { G.mong.userData.jump(1, 0.5); G.mong.userData.act('point', 1.2); } };
  G.hubPanel = () => {
    const k = K[cur], L = G.LAND[k], open = G.landOpen(k), rs = G.recipes.filter((r) => r.c === k), got = rs.reduce((a, r) => a + (G.S.stars[r.id] || 0), 0), pr = G.S.progress && G.recipe[G.S.progress.id];
    U.panel(`${pr && G.S.progress.i > 0 ? `<div class="row"><button class="btn w" id="cont">만들던 ${pr.n} 이어서 하기</button></div>` : ''}<div class="card isle"><button class="round" id="pv" aria-label="이전 섬">${U.ic('left')}</button><div><h2>${L.full}</h2><p>${open ? L.d + (k === 'lab' ? `. 발명 ${Object.keys(G.S.fusion).length}가지` : `. 별 ${got}/${rs.length * 3}`) : k === 'lab' ? `요리 ${L.need}가지를 완성하면 문이 열려요` : `별 ${L.need}개를 모으면 문이 열려요`}</p></div><button class="round" id="nxt" aria-label="다음 섬">${U.ic('right')}</button></div><div class="row"><button class="btn ${open ? '' : 'w'}" id="ent" ${open ? '' : 'disabled'}>${open ? (k === 'lab' ? '연구소 들어가기' : '이 섬에서 요리하기') : U.ic('lock') + '아직 잠겨 있어요'}</button></div>`);
    $('#pv').onclick = () => go(cur - 1); $('#nxt').onclick = () => go(cur + 1); $('#ent').onclick = enter; const c = $('#cont'); if (c) c.onclick = () => G.play(pr.id, G.S.progress.i); G.probe = { type: 'hub' };
  };
  const enter = () => { if (!G.landOpen(K[cur])) return; if (K[cur] === 'lab') G.openLab(); else menu(K[cur]); };
  const menu = (k, th = 'egg') => {
    const L = G.LAND[k], day = G.daily(), LV = ['', '쉬움', '보통', '도전'];
    const TH = k === 'item' ? Object.keys(G.THEME) : null, rs = G.recipes.filter((r) => r.c === k && (!TH || r.m === th));
    const s = U.sheet(`<h2>${L.full}</h2>${TH ? `<div class="tabs theme">${TH.map((t) => `<button data-th="${t}" class="${t === th ? 'on' : ''}"><img alt="" src="${U.ing(t)}">${G.ING[t].n}</button>`).join('')}</div><p class="sub">${G.THEME[th]}</p>` : `<p class="sub">${L.d}. 어떤 요리를 만들까요?</p>`}<div class="grid">${rs.map((r) => { const o = G.recipeOpen(r.id); return `<button class="dish ${o ? '' : 'lock'}" data-r="${r.id}">${o && day === r.id && G.S.day !== G.today() ? '<span class="tag">오늘의 주문, 동전 두 배</span>' : ''}<img alt="" src="${U.dish(r.id)}"><h3>${o ? r.n : '앞 요리를 완성하면 열려요'}</h3><small>${o ? `${r.land ? r.land + ', ' : ''}${LV[r.lv]}, ${r.tech.map((t) => G.TECH[t].n).join(', ')}` : ''}</small>${U.stars(G.S.stars[r.id] || 0)}</button>`; }).join('')}</div>${rs.some((r) => G.S.stars[r.id]) ? `<div class="acts">${rs.filter((r) => G.S.stars[r.id]).map((r) => `<button class="btn w" data-home="${r.id}">집에서 만드는 ${r.n}</button>`).join('')}</div>` : ''}`);
    s.el.addEventListener('click', (e) => { const h = e.target.closest('[data-home]'), b = e.target.closest('[data-r]'), t = e.target.closest('[data-th]'); if (t && t.dataset.th !== th) { G.sfx.tap(); s.close(); menu(k, t.dataset.th); return; } if (h) G.homeCard(G.recipe[h.dataset.home]); if (b) { if (!G.recipeOpen(b.dataset.r)) { G.sfx.bad(); return; } s.close(); G.play(b.dataset.r); } });
  };
  G.goHub = async (land, openMenu, th) => {
    G.newSession(); if (G.cur) G.cur.close(); U.chip(''); U.hideToast(); if (land) cur = Math.max(0, K.indexOf(land));
    await U.iris(async () => { G.leaveKitchen(); build(); start(); }); if (openMenu && land && land !== 'lab') menu(land, th);
  };
  const start = () => {
    G.where = 'hub'; ang = tgt = (-cur / K.length) * PI * 2; U.hubBar(); st.frame({ x: 0, y: 1.35, z: 4.9, w: 5.4, h: 4.6, pitch: 0.36, yaw: 0 }, 0); G.audio.play('map'); U.say(''); G.hubPanel();
    const rk = G.rank(); if (G.S.met) { const d = G.recipe[G.daily()]; U.say(`<b>${rk.n}</b>님, 어서 와요! ${G.S.day !== G.today() ? `오늘의 주문은 <b>${d.n}</b>, 동전이 두 배!` : rk.next ? `별 ${rk.next[0] - G.totalStars()}개만 더 모으면 <b>${rk.next[1]}</b>!` : '세계 식탁의 전설이에요!'}`); }
    st.on.down = (p) => { drag = { x: p.x, a: tgt, mv: 0 }; }; st.on.move = (p) => { if (!drag || !p.down) return; drag.mv = Math.max(drag.mv, Math.abs(p.x - drag.x)); tgt = drag.a + (p.x - drag.x) * 0.0042; };
    st.on.up = (p) => { if (!drag) return; const d = drag; drag = null; if (d.mv > 12) { go(Math.round((-tgt / (PI * 2)) * K.length), true); return; } const h = st.hit(p.x, p.y, isl); if (h) { if (h.userData.i === cur) { G.sfx.tap(); enter(); } else go(h.userData.i); } };
    st.drift = 1; let av = 0; tickF = (dt) => { const w = 7.5, d = ang - tgt, a = (av + w * d) * dt, e = Math.exp(-w * dt); ang = tgt + (d + a) * e; av = (av - w * a) * e; if (hub) hub.rotation.y = ang; if (G.mong) G.mong.userData.tick(dt); isl.forEach((w, i) => { const on = i === cur, s = w.userData.o, near1 = 1 - Math.exp(-dt * 6); const k = on ? 1.14 : 0.9; s.scale.setScalar(s.scale.x + (k - s.scale.x) * near1); s.position.y += ((on ? Math.sin(G.time * 1.6) * 0.06 + 0.08 : 0) - s.position.y) * near1; s.rotation.z = G.clamp(-av * 0.05, -0.12, 0.12); s.traverse((o) => { if (o.userData.spin) o.rotation.z += dt * o.userData.spin; if (o.userData.float) o.position.y = 2 + Math.sin(G.time * 1.4) * 0.15; }); });
      if (hub && Math.random() < 0.16) fx.puff(V(Math.cos(-ang - 0.5) * 2.5, 2.1, Math.sin(-ang - 0.5) * 2.5), { size: 0.8, op: 0.75, rise: 1.2, spread: 0.1 }); };
    st.ticks.add(tickF);
  };
  addEventListener('keydown', (e) => { if (G.where !== 'hub' || G.paused || !hub) return; if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1); });

  const intro = async () => { // 처음 만나는 인사
    document.body.insertAdjacentHTML('beforeend', `<div class="title"><h1>냠냠 식탁 세계</h1></div>`); U.say(''); U.panel(`<div class="row"><button class="btn big" id="st" style="max-width:380px">요리하러 가기!</button></div>`); st.frame({ x: 0, y: 1.6, z: 3.4, w: 8.5, h: 6.2, pitch: 0.4 }, 0); const spin = () => { tgt -= 0.0035; }; st.ticks.add(spin); await G.press('st'); st.ticks.delete(spin); const tt = $('.title'); if (tt) tt.remove(); st.frame({ x: 0, y: 1.35, z: 4.9, w: 5.4, h: 4.6, pitch: 0.36 }, 1.2);
    if (!G.S.met) { const T0 = ['안녕! 나는 만두 요정 <b>몽이</b>야. 여기는 접시가 섬이 된 <b>식탁 세계</b>!', '섬마다 배고픈 손님이 기다리고 있어. 재료를 고르고, 썰고, 익히고, <b>발효</b>도 해 보자!', '별을 모으면 새 섬이 열리고, <b>퓨전 연구소</b>에서는 세상에 없던 요리도 만들 수 있어!']; for (let i = 0; i < T0.length; i++) { U.say(T0[i], { mood: i === 2 ? 'joy' : 'happy' }); G.mong.userData.jump(1, 0.6, i === 2); if (i < 2) G.mong.userData.act(i ? 'point' : 'wave', 2.2); U.panel(`<div class="row"><button class="btn" id="nx">${i < 2 ? '다음' : '좋아, 가자!'}</button></div>`); await G.press('nx'); } G.S.met = true; G.save(); }
    go(cur, false); const rk = G.rank(); U.say(G.totalStars() ? `<b>${rk.n}</b>님, 다시 만나서 반가워요!` : '화살표나 손가락으로 식탁을 돌려 봐! 먼저 가까운 <b>한식 돌솥섬</b>부터 어때?');
  };

  const boot = async () => {
    const bar = $('#load .bar i'), step = async (p) => { bar.style.width = p + '%'; await new Promise((r) => setTimeout(r, 20)); };
    try { await Promise.race([document.fonts.load('40px Jua', '냠냠가나다'), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* 기본 글꼴로 */ }
    await step(35); U.mong(); st.resize(); await step(55); build(); await step(80); start(); st.step(0.016); st.R.compile(st.scene, st.cam); await step(100); st.start(); setTimeout(() => { $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 520); }, 150); intro();
  };
  // 화면을 새로 고쳐도(새 판이 올라와도) 만들던 요리는 저장돼 있어 이어서 할 수 있다
  boot();
})();
