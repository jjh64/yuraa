'use strict';
/* 요리 한 판의 흐름: 주문 → 단계들 → 손님상 → 퀴즈 → 결과 */
(() => {
  const M = G.M, st = G.stage, U = G.ui, fx = G.fx, $ = G.$, V = G.V, PI = Math.PI;
  let root = null;
  /** 무대를 새로 꾸민다. 이전 배경은 치운다 */
  G.setRoot = (g, bg) => { if (root) { st.scene.remove(root); G.dispose(root); } root = g; if (g) st.scene.add(g); st.scene.background = new THREE.Color(bg); st.scene.fog = null; fx.clear(); };
  let act = null;
  G.enterKitchen = (c, guest) => {
    const g = M.grp(M.props.kitchen(c)); G.setRoot(g, M.props.theme[c].bg); st.lightAt(0, 0, 0);
    G.mong = G.makeMong().at(-2.9, 0, -2.75).ro(0, 0.35, 0).sz(0.95); g.add(G.mong); G.guest = null; G.crew = [];
    if (guest) { G.guest = G.makeAnimal(guest).at(2.7, -1.25, -5.2).ro(0, -0.25, 0).sz(1.65); g.add(G.guest); }
    if (act) st.ticks.delete(act); const eye = V(0, 0.4, 0); act = (dt) => { const p = st.ptr; if (p.down) { eye.lerp(st.ground(p.x, p.y, 0.4), 1 - Math.exp(-dt * 14)); [G.mong, G.guest].forEach((o) => o && o.userData.look(eye, 0.9)); } [G.mong, G.guest, ...G.crew].forEach((o) => o && o.userData.tick(dt)); }; st.ticks.add(act); G.audio.play(c); G.where = 'kitchen';
  };
  G.leaveKitchen = () => { if (act) st.ticks.delete(act); act = null; G.mong = G.guest = null; G.crew = []; };
  G.rehat = () => { if (!G.mong) return; const s = G.mong.userData.hatSlot; s.clear(); s.add(G.hats[G.S.hat].f()); };
  const toStars = (s) => (s >= 0.85 ? 3 : s >= 0.6 ? 2 : 1);
  G.toStars = toStars;
  /** 버튼 하나를 누를 때까지 기다린다 */
  G.press = (id) => new Promise((ok) => { const b = $('#' + id); b.onclick = () => ok(); const k = (e) => { if ((e.code === 'Space' || e.code === 'Enter') && !G.paused && document.contains(b)) { e.preventDefault(); done(); ok(); } else if (!document.contains(b)) done(); }, done = () => removeEventListener('keydown', k); setTimeout(() => addEventListener('keydown', k), 250); b.addEventListener('click', done); G.probe = { type: 'press1', id }; });

  const starGeo = () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2, r = i % 2 ? 0.21 : 0.42; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3 }).translate(0, 0, -0.05); };
  /** 별 n개가 몽이와 손님 사이에 튀어나온다 */
  const starShow = async (n) => {
    const g = M.grp(), geo = starGeo(); st.scene.add(g); const L = [0, 1, 2].map((i) => { const o = M.grp(M.mesh(geo, i < n ? '#ffc62b' : '#cdb9a0', i < n ? { r: 0.25, e: '#ff9d00', ei: 0.35 } : { r: 0.9 })).at((i - 1) * 1.05 - 0.1, 1.55 + (i === 1 ? 0.35 : 0), -3).ro(0, 0, (1 - i) * 0.16); o.visible = false; g.add(o); return o; });
    const tk = () => L.forEach((o, i) => { o.children[0].rotation.y = i < n ? Math.sin(G.time * 2.2 + i) * 0.45 : 0; }); st.ticks.add(tk);
    for (let i = 0; i < 3; i++) setTimeout(() => { if (!g.parent) return; L[i].visible = true; G.popIn(L[i], 0.35, 1); if (i < n) { G.sfx.combo(i * 2); fx.burst(L[i].position, { n: 14, color: ['#ffc62b', '#fffaf0', '#ff8fb0'], speed: 3 }); } }, 320 + i * 200);
    return () => { st.ticks.delete(tk); st.scene.remove(g); G.dispose(g); };
  };
  const wide = (d = 0.7) => st.frame({ x: 0, y: 1.05, z: -3, w: 8.3, h: 4.3, pitch: 0.28, yaw: 0 }, d);

  // 단계가 끝나면 짧은 '비밀 노트'로 원리를 알려 준다
  const note = async (r) => {
    const n = toStars(r.s); U.chip(''); U.hideToast(); if (G.mong) { G.mong.userData.mood('joy'); G.mong.userData.jump(n, 0.6, n === 3); } if (G.guest) { G.guest.userData.mood(n > 1 ? 'joy' : 'happy'); if (n > 1) { G.guest.userData.jump(1, 0.4); G.guest.userData.act('clap', 1.6); } } st.drift = 1; wide(); const off = await starShow(n);
    U.say(''); U.panel(`<div class="card note"><h3>${r.t}</h3><p>${r.d}</p></div><div class="row"><button class="btn" id="nx">다음</button></div>`); G.speak(r.t + ' ' + r.d); await G.press('nx'); off(); if (G.mong) G.mong.userData.mood('happy'); if (G.guest) G.guest.userData.mood('happy');
  };

  G.daily = () => { const L = G.recipes.filter((r) => G.recipeOpen(r.id)); let h = 0; for (const c of G.today()) h = (h * 31 + c.charCodeAt(0)) % 9973; return L[h % L.length].id; };

  G.play = async (id, from = 0) => {
    const r = G.recipe[id], an = G.animals[r.guest], me = { img: U.guest(r.guest), who: an.n }, X = { lv: r.lv, scores: [], log: [] }, before = { lands: Object.keys(G.LAND).filter(G.landOpen) };
    G.newSession(); if (G.cur) G.cur.close(); G.audio.init(); U.dish(id);
    await U.iris(async () => { G.closeHub(); G.enterKitchen(r.c, r.guest); G.guest.position.x = 6.4; st.drift = 1; G.guest.userData.walk({ x: 2.7 }, 1.5); G.mong.userData.look(G.guest, 2.5); U.stepBar(0); wide(0); U.panel(''); U.say(''); });
    if (from >= r.steps.length) from = 0; // 레시피가 바뀌어 단계가 줄었으면 처음부터
    if (from > 0 && G.S.progress && G.S.progress.id === id) { X.scores = G.S.progress.sc.slice(); X.log = X.scores.map((s, i) => ({ type: r.steps[i].type, s })); }
    else {
      from = 0; await G.wait(0.75); G.guest.userData.act('wave', 1.8); G.mong.userData.act('wave', 1.4); G.sfx.pop(); U.say(`<b>${an.n}</b> ${r.want}`, me); G.guest.userData.talk(2);
      U.panel(`<div class="card row" style="justify-content:flex-start;gap:14px"><img alt="" src="${U.dish(id)}" style="width:92px;margin:-8px 0"><div style="flex:1"><h3 style="font-size:25px;color:var(--bl)">${r.n}</h3><p style="font-size:16px">${r.m ? G.ING[r.m].n + ' 주인공' : (r.land || G.LAND[r.c].n)} 요리, ${r.steps.length}단계${G.daily() === id ? '. 오늘의 주문이라 동전 두 배!' : ''}</p></div></div><div class="row"><button class="btn" id="go">앞치마 두르고 시작!</button></div>`); await G.press('go');
      if (r.steps[0].type !== 'wash') { U.say('요리 전에는 손 씻기! 쓱싹쓱싹, <b>준비 끝!</b>', { mood: 'joy' }); U.panel(''); G.mong.userData.jump(1, 0.6, true); G.sfx.splash(); for (let i = 0; i < 10; i++) fx.puff(G.mong.position.clone().add(V(0, 0.9, 0.7)), { size: 0.35, op: 0.9, spread: 0.6 }); await G.wait(1.5); }
    }
    for (let i = from; i < r.steps.length; i++) {
      const p = r.steps[i]; U.stepBar(r.steps.length, i); G.S.progress = { id, i, sc: X.scores.slice() }; G.save(); U.panel('');
      const S = G.openStep(), res = await G.steps[p.type](p, S, X); X.scores.push(res.s); X.log.push({ type: p.type, s: res.s }); S.close();
      if (p.type !== 'plate' || p.pre) await note(res);
    }
    await serve(r, X, me, an, before);
  };

  const serve = async (r, X, me, an, before) => {
    const avg = X.scores.reduce((a, b) => a + b, 0) / Math.max(1, X.scores.length), n = toStars(avg); U.stepBar(0); U.panel(''); U.chip('');
st.drift = 1; G.guest.userData.walk({ x: 1.15, y: -1.1, z: -4.9 }, 0.9, -0.1); G.mong.userData.walk({ x: -1.9, y: 0, z: -3.1 }, 0.8, 0.3); G.guest.userData.mood('happy'); st.frame({ x: -0.1, y: 1, z: -3, w: 6, h: 4.4, pitch: 0.3 }, 0.8);
    const d = X.dish || G.fullDish(r.id); G.guest.parent.add(d); d.rotation.set(0, 0, 0); d.position.set(-1, 0, -1.6); d.scale.setScalar(0.72); U.say('손님, 맛있게 드세요!'); G.mong.userData.act('bow', 1); G.guest.userData.look(d); let on = true; const tk = () => { if (on && Math.random() < 0.12 && !r.cold) fx.puff(d.position.clone().add(V(0, 0.5, 0)), { size: 0.7, op: 0.35, spread: 0.4 }); }; st.ticks.add(tk);
    await G.wait(0.5); G.sfx.whoosh(); await G.to(d.position, { x: 1.15, z: -3.05 }, 0.8, G.ease.io); G.guest.userData.mood('wow'); await G.wait(0.6);
    await G.guest.userData.eat(d, 2); G.guest.userData.act('yum', 1.4); G.guest.userData.mood('yum'); await G.wait(0.9); on = false; st.ticks.delete(tk);
    G.guest.userData.mood('joy'); G.guest.userData.jump(3, 0.6); G.mong.userData.mood('joy'); G.mong.userData.jump(3, 0.7, true); for (let i = 0; i < 9; i++) setTimeout(() => fx.burst(V(1.15 + G.rand(-0.8, 0.8), 1.9, -4.2), { n: 3, color: ['#ff6f91', '#ff9fb5'], speed: 1.6, g: -1, size: 0.12, life: 1.2 }), i * 90);
    U.say(`<b>${an.n}</b> ${n === 3 ? '우아아! 태어나서 먹은 것 중에 최고예요!' : n === 2 ? '정말 맛있어요! 또 올게요!' : '맛있어요! 다음엔 더 맛있을 것 같아요!'}`, me); G.sfx.fanfare(); await G.wait(2.4);
    // 손님의 퀴즈
    const q = G.pick(r.quiz), as = G.shuffle(q.a.map((t, i) => ({ t, ok: i === 0 }))); let got = 0, done = false; U.say(`<b>${an.n}</b> 궁금한 게 있어요! ${q.q}`, me); G.guest.userData.mood('happy'); G.guest.userData.talk(1.6);
    const E = U.panel(`<div class="opts">${as.map((a, i) => `<button class="opt" data-i="${i}">${a.t}</button>`).join('')}</div>`); G.probe = { type: 'choose', right: `[data-i="${as.findIndex((a) => a.ok)}"]` };
    await new Promise((ok) => E.querySelectorAll('.opt').forEach((b) => (b.onclick = () => { if (done) return; done = true; const a = as[+b.dataset.i]; got = a.ok ? 1 : 0; b.classList.add(a.ok ? 'yes' : 'no'); E.querySelectorAll('.opt')[as.findIndex((x) => x.ok)].classList.add('yes'); if (a.ok) { G.sfx.perfect(); fx.confetti(V(0, 1.6, -2.6), 40); } else G.sfx.bad(); U.say(`${a.ok ? '<b>정답!</b> 동전 10개를 받았어요.' : '아깝다! 이제 알았으니 괜찮아요.'} ${q.w}`, { mood: a.ok ? 'joy' : 'happy' }); setTimeout(ok, 350); })));
    E.insertAdjacentHTML('beforeend', '<div class="row"><button class="btn" id="nx">다음</button></div>'); U.fit(); await G.press('nx');
    // 맛 평가단
    const rev = G.review(G.DISHTASTE[r.id], X.log); await G.tasting({ dish: d, rev, cold: r.cold, name: r.n }); const tip = G.meetGuests(rev);
    // 정산
    const S = G.S, day = G.daily() === r.id && S.day !== G.today(), first = !S.stars[r.id], coin = (n * 10 + got * 10 + (first ? 20 : 0)) * (day ? 2 : 1); if (day) S.day = G.today(); S.coins += coin + tip; S.stars[r.id] = Math.max(S.stars[r.id] || 0, n); const nt = r.tech.filter((t) => !S.tech[t]); r.tech.forEach((t) => (S.tech[t] = 1)); S.progress = null;
    if (X.photo) { S.album.push({ n: r.n, img: X.photo, s: n }); if (S.album.length > 24) S.album.shift(); } G.save();
    const L = G.recipes.filter((x) => x.c === r.c && x.m === r.m), nx = L[L.indexOf(r) + 1], lands = Object.keys(G.LAND).filter((k) => G.landOpen(k) && !before.lands.includes(k)); U.say(''); U.panel('');
    const news = [...nt.map((t) => `조리법 카드: ${G.TECH[t].n}`), ...(first && nx ? [`새 요리 열림: ${nx.n}`] : []), ...lands.map((k) => `${G.LAND[k].full} 열림!`), ...(first && r.gift.length ? ['퓨전 재료 추가'] : [])];
    const s = U.sheet(`<h2>${r.n} 완성!</h2><p class="sub">${G.rank().n} 몽이와 함께 만들었어요</p><div class="result"><div><img class="pic" alt="내가 만든 ${r.n}" src="${X.photo || U.dish(r.id)}"></div><div>${U.stars(n)}<div class="gain"><span>${U.ic('coin')}+${coin}${day ? ' (오늘의 주문 두 배)' : ''}</span><span>${U.ic('coin')}손님 팁 +${tip}</span>${news.map((t) => `<span>${t}</span>`).join('')}</div>${G.judgeRow(rev)}<p>오늘 알게 된 것</p><ul>${learn(r).map((t) => `<li>${t}</li>`).join('')}</ul></div></div><div class="acts"><button class="btn" data-n>${nx && first ? '다음 요리' : '다른 요리 보기'}</button><button class="btn w" data-h>집에서 만들기</button><button class="btn w" data-r>다시 만들기</button></div>`, { lock: 1, live: 1 });
    for (let i = 0; i < n; i++) setTimeout(() => G.sfx.star(i), 250 + i * 260); setTimeout(() => G.sfx.coin(), 1100); G.probe = { type: 'result', id: r.id, n };
    $('[data-n]', s.el).onclick = () => { s.close(); if (nx && first) G.play(nx.id); else G.goHub(r.c, true, r.m); }; $('[data-r]', s.el).onclick = () => { s.close(); G.play(r.id); };
    $('[data-h]', s.el).onclick = () => { const h = $('.homebox', s.el); if (h) { h.remove(); return; } s.el.insertAdjacentHTML('beforeend', `<div class="homebox home" style="background:var(--soft);border-radius:22px;padding:14px 18px;margin-top:14px"><h3 style="font-size:22px">어른과 함께 ${r.n} 만들기</h3>${homeList(r)}</div>`); $('.homebox', s.el).scrollIntoView({ behavior: 'smooth' }); };
  };
  const learn = (r) => [...r.steps.filter((p) => p.why || p.end || (p.done && p.effect !== 'paint')).map((p) => p.why || p.done || p.end), ...r.quiz.map((q) => q.w)].slice(0, 3).map((d) => { const t = d.split(/(?<=[.!?]) /); return t[0].length < 22 && t[1] ? t[0] + ' ' + t[1] : t[0]; });
  const homeList = (r) => `<ol>${r.home.map((t) => `<li>${t}</li>`).join('')}</ol><p style="font-size:15px;color:#b32515">불과 칼은 꼭 어른과 함께 써요. 못 먹는 재료(알레르기)가 있으면 빼거나 바꿔요.</p>`;
  G.homeCard = (r) => U.sheet(`<h2>집에서 만드는 ${r.n}</h2><p class="sub">어른과 함께 천천히 따라 해 봐요</p><div class="home">${homeList(r)}</div>`);
  void PI;
})();
