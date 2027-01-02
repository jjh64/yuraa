'use strict';
/* 맛 평가: 요리마다 맛 지도를 만들고, 손님의 입맛과 내 조리 점수를 견주어 평가한다 */
(() => {
  const M = G.M, st = G.stage, U = G.ui, fx = G.fx, V = G.V;
  /* 맛: hot 매콤 sweet 달콤 sour 새콤 salty 짭짤 nutty 구수, 고소 umami 감칠 mild 순함 aroma 향
     느낌: crisp 바삭 crunchy 아삭 soft 부드러움 chewy 쫄깃 soup 국물 color 알록달록
     재료: meat 고기 sea 해산물 egg 달걀 milk 우유 veg 채소 bean 콩 nut 땅콩 rice 밥 noodle 국수
     만드는 법: ferment 발효 grill 불에 굽기 fried 튀김 */
  const P = {
    bibimbap: 'nutty hot color crunchy veg meat egg rice', gimbap: 'nutty color chewy veg egg rice', kimchi: 'hot sour umami crunchy veg ferment sea', doenjang: 'nutty umami soup veg bean ferment sea', bulgogi: 'sweet umami soft meat', japchae: 'nutty sweet chewy color noodle veg meat egg', miyeokguk: 'umami soup nutty soft meat', tteokbokki: 'hot sweet chewy sea egg',
    friedrice: 'salty nutty rice egg sea', mandu: 'umami soft chewy meat veg', tangsuyuk: 'sweet sour crisp fried meat', mapo: 'hot aroma umami soft bean meat', wonton: 'umami soup soft meat sea', gongbao: 'hot sweet sour nutty crunchy meat nut',
    sushi: 'sour umami soft sea rice', okonomiyaki: 'umami sweet soft veg meat sea egg', ramen: 'umami salty soup noodle ferment meat egg milk', onigiri: 'salty sour rice soft', gyudon: 'sweet umami soft meat rice egg', tonkatsu: 'crisp fried meat egg',
    salad: 'sour color crunchy veg', pizza: 'umami chewy aroma milk ferment veg', spaghetti: 'sour aroma umami chewy noodle veg', carbonara: 'nutty salty soft noodle meat egg milk', ratatouille: 'aroma color soft veg', crepe: 'sweet soft egg milk color',
    taco: 'grill aroma sour meat', curry: 'aroma hot soft meat milk', pho: 'aroma soup umami noodle meat sea', padthai: 'sweet sour chewy noodle sea bean nut egg', nasigoreng: 'sweet hot umami rice egg sea', hummus: 'nutty sour soft bean',
    eggfry: 'nutty soft egg milk', eggboil: 'mild soft egg', eggroll: 'mild soft egg', eggjjim: 'soft mild umami egg sea', eggsoup: 'mild soup soft egg', eggtomato: 'sour sweet soft egg veg', eggsuran: 'soft sour egg', eggmeringue: 'sweet crisp egg',
    potatomash: 'soft mild milk veg', potatojeon: 'crisp chewy nutty veg', potatojorim: 'sweet salty soft veg', potatofries: 'crisp fried salty veg', tofumake: 'mild nutty soft bean sea', tofubuchim: 'nutty soft bean', sundubu: 'hot umami soup soft bean sea egg', hiyayakko: 'mild umami soft bean sea',
    teriyaki: 'sweet umami meat', karaage: 'crisp fried umami meat', dakbokkeum: 'hot sweet soft meat', samgyetang: 'mild aroma soup soft meat rice',
  };
  G.DISHTASTE = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.split(' ')]));
  // 고추가 조금이라도 들어가면 표시해 둔다(매운 음식을 못 먹는 손님은 부르지 않는다)
  G.recipes.forEach((r) => { if (r.steps.some((s) => [...(s.need || []), ...(s.tops || []), ...Object.keys(s.goal || {})].some((n) => /chili|hotsauce|gochujang|doubanjiang|kimchi|silgochu/.test(n)))) G.DISHTASTE[r.id].push('chili'); });
  G.TASTE_WORD = { hot: '매콤한 맛', sweet: '달콤한 맛', sour: '새콤한 맛', salty: '짭짤한 맛', nutty: '고소하고 구수한 맛', umami: '감칠맛', mild: '순한 맛', aroma: '향긋한 향', crisp: '바삭한 느낌', crunchy: '아삭한 느낌', soft: '부드러운 느낌', chewy: '쫄깃한 느낌', soup: '따뜻한 국물', color: '알록달록한 색', meat: '고기', sea: '해산물', egg: '달걀', milk: '우유와 치즈', veg: '채소', bean: '콩과 두부', nut: '땅콩', rice: '밥', noodle: '국수', ferment: '발효 음식', grill: '불 향', fried: '튀김' };
  G.NO_WORD = { hot: '매운 음식', meat: '고기', sea: '해산물', nut: '땅콩' };
  /** 퓨전 요리의 맛 지도 */
  const LAB = { rice: 'rice', bun: 'soft', noodle: 'noodle chewy', pizza: 'chewy milk', taco: 'crisp', dump: 'chewy', salad: 'veg crunchy color', egg: 'egg', tofu: 'bean', beef: 'meat', chicken: 'meat', salmon: 'sea', shrimp: 'sea', mushroom: 'veg umami', kimchi: 'veg sour hot ferment sea chili', soy: 'salty umami', gochujang: 'hot sweet ferment chili', tomato: 'sour umami', mayo: 'soft egg', doenjang: 'nutty ferment umami', curry: 'aroma', cheese: 'milk nutty', sweetsour: 'sweet sour', salsa: 'sour aroma', raw: '', steam: 'soft mild', stirfry: 'aroma', grill: 'grill', fry: 'crisp fried' };
  G.labTaste = (s) => [...new Set(Object.values(s).flatMap((k) => LAB[k].split(' ')).filter(Boolean))];

  const GOOD = { pick: '딱 맞게 고른 재료', wash: '뽀득뽀득 씻은 재료', heat: '알맞은 불 조절', season: '딱 맞는 간', beat: '정성 가득한 손맛', cut: '고른 칼질', mix: '골고루 섞은 솜씨', roll: '단단하게 만 모양', sprinkle: '골고루 뿌린 손길', ferment: '알맞게 익힌 발효', order: '재료 넣는 순서', fold: '곱게 빚은 모양', press: '예쁘게 쥔 모양', spread: '고르게 편 반죽', clock: '딱 맞춘 시간', plate: '예쁘게 담은 접시' };
  const TIP = { pick: '알맞은 재료 고르기', wash: '구석구석 씻기', heat: '불 끄는 때 맞추기', season: '간 맞추기', beat: '박자 맞춰 손질하기', cut: '같은 크기로 썰기', mix: '골고루 섞기', roll: '단단하게 말기', sprinkle: '골고루 뿌리기', ferment: '발효 시간 맞추기', order: '재료 순서 지키기', fold: '꼼꼼하게 빚기', press: '알맞은 힘으로 쥐기', spread: '고르게 펴기', clock: '시간 맞추기', plate: '골고루 담기' };

  /** 이 요리를 먹을 수 있는 손님 셋을 부른다. 한 명은 이 맛을 좋아하고, 한 명은 덜 만나 본 손님 */
  const invite = (tags, n = 3) => {
    const L = G.shuffle(G.VIP.filter((id) => !G.vips[id].no.some((t) => tags.includes(t) || (t === 'hot' && tags.includes('chili'))))), fit = (id) => G.vips[id].like.filter((t) => tags.includes(t)).length, met = (id) => (G.S.guests[id] ? G.S.guests[id].n : 0), out = [];
    const take = (id) => { if (id) { out.push(id); L.splice(L.indexOf(id), 1); } };
    take([...L].sort((a, b) => fit(b) - fit(a) || met(a) - met(b))[0]); take([...L].sort((a, b) => met(a) - met(b) || fit(b) - fit(a))[0]); while (out.length < n && L.length) take(L[0]); return G.shuffle(out);
  };
  /** 평가 만들기. steps=[{type, s}] */
  G.review = (tags, steps) => {
    const S = steps.filter((x) => GOOD[x.type]), avg = S.reduce((a, x) => a + x.s, 0) / Math.max(1, S.length), used = {};
    return invite(tags).map((id) => {
      const g = G.vips[id], eye = S.filter((x) => g.eye.includes(x.type)), q = eye.length ? (avg + eye.reduce((a, x) => a + x.s, 0) / eye.length) / 2 : avg, hit = g.like.filter((t) => tags.includes(t)), s = G.clamp(Math.round(4.6 + q * 4.4 + Math.min(2, hit.length) * 0.5), 4, 10);
      // 낮은 점수가 있으면 가장 아쉬운 단계를, 아니면 눈여겨보는 단계를 말한다(앞 손님과 겹치지 않게)
      const fresh = (L) => L.find((x) => !used[x.type]) || L[0], low = S.filter((x) => x.s < 0.6).sort((a, b) => a.s - b.s), high = [...eye, ...S].filter((x) => x.s >= 0.6).sort((a, b) => b.s - a.s || eye.includes(b) - eye.includes(a)), say = low.length && (!used.tip || !high.length) ? fresh(low) : fresh(high.length ? high : low), isTip = say && say.s < 0.6; if (say) { used[say.type] = 1; if (isTip) used.tip = 1; }
      return { id, s, taste: hit.length ? g.L[hit[0]] : g.none, cook: say ? (isTip ? g.tip(TIP[say.type]) : g.good(GOOD[say.type])) : '' };
    });
  };
  /** 손님 수첩에 적고 받은 팁(동전)을 돌려준다 */
  G.meetGuests = (rev) => rev.reduce((a, r) => { const o = (G.S.guests[r.id] = G.S.guests[r.id] || { n: 0, h: 0 }); o.n++; o.h = Math.min(10, o.h + (r.s >= 9 ? 2 : 1)); return a + (r.s >= 9 ? 4 : r.s >= 7 ? 2 : 1); }, 0);
  G.friend = (o) => (!o ? '아직 못 만난 손님' : o.h >= 10 ? '단짝 손님' : o.h >= 4 ? '단골손님' : '새 손님');
  G.judgeRow = (rev) => `<div class="judge sm">${rev.map((r) => `<div><img alt="" src="${U.guest(r.id)}"><b>${r.s}점</b>${G.vips[r.id].n}</div>`).join('')}</div>`;

  // ---------- 평가 장면 ----------
  const SLOT = [-2.05, 0, 2.05];
  /** 손님 셋이 걸어 들어와 맛보고 한 명씩 평가한다. dish=요리 물체, name=요리 이름 */
  G.tasting = async ({ dish, rev, cold, name }) => {
    const root = G.mong.parent, mp = G.mong.position.clone(), mr = G.mong.rotation.y, extra = [], all = () => (st.tall() ? { x: 0, y: 0.75, z: -3.6, w: 6.5, h: 4.2, pitch: 0.2, yaw: 0 } : { x: -0.35, y: 0.95, z: -3.4, w: 7.7, h: 4.2, pitch: 0.24, yaw: 0 }); U.stepBar(0); U.panel(''); U.chip(''); st.drift = 1;
    if (G.guest) { const g = G.guest; g.userData.act('wave', 1.4); g.userData.walk({ x: 6.6 }, 1.15, 0.5).then(() => { root.remove(g); if (G.guest === g) G.guest = null; G.dispose(g); }); }
    G.mong.userData.walk({ x: -3.75, y: 0, z: -3.3 }, 0.9, 0.35); U.say('<b>맛 평가단</b>이 도착했어요! 어떤 맛인지 들어 볼까요?', { mood: 'happy' });
    st.frame(all(), 1.1);
    const crew = (G.crew = rev.map((r, i) => { const o = G.makeGuest(r.id).at(7.2 + i * 1.7, -0.95, -5).ro(0, 0, 0).sz(1.28); root.add(o); return o; })), plates = [];
    await Promise.all([G.to(dish.position, { x: 0, y: 0, z: -2.2 }, 0.9, G.ease.io), ...crew.map((o, i) => o.userData.walk({ x: SLOT[i] }, 1.5 + i * 0.22, -SLOT[i] * 0.07))]);
    crew.forEach((o) => o.userData.look(dish)); G.sfx.pop(); await G.wait(0.25);
    // 한 접시를 셋으로 나눈다
    SLOT.forEach((x) => { const p = dish.clone(true); p.visible = true; root.add(p); plates.push(p); p.position.copy(dish.position); const k = dish.scale.x * 0.5; G.run(0.55, (t) => p.scale.setScalar(G.lerp(dish.scale.x, k, t)), G.ease.io); G.fly(p, V(x, 0, -3.15), 0.55, 0.7); }); dish.visible = false; G.sfx.whoosh();
    await G.wait(0.7); let warm = !cold; const tk = () => { if (warm && Math.random() < 0.14) fx.puff(G.pick(plates).position.clone().add(V(0, 0.3, 0)), { size: 0.5, op: 0.3, spread: 0.2 }); }; st.ticks.add(tk);
    const h = G.pick([0, 1, 2]), hv = G.vips[rev[h].id]; U.say(`<b>${hv.n}</b> ${hv.hi}`, { img: U.guest(rev[h].id), who: hv.n }); crew[h].userData.talk(1.5); crew.forEach((o, i) => i !== h && o.userData.act('nod', 1)); await G.wait(1.7); crew.forEach((o) => o.userData.act('bow', 0.6)); await G.wait(0.7);
    await Promise.all(crew.map(async (o, i) => { await G.wait(i * 0.22); await o.userData.eat(plates[i], 2); o.userData.mood('yum'); o.userData.act(rev[i].s >= 8 ? 'yum' : 'think', 1.5); })); warm = false; st.ticks.delete(tk); await G.wait(0.5);
    for (let i = 0; i < rev.length; i++) {
      const r = rev[i], g = G.vips[r.id], o = crew[i], D = o.userData, me = { img: U.guest(r.id), who: g.n };
      st.frame({ x: SLOT[i] * 0.94, y: 0.92, z: -3.9, w: 3.5, h: 3.1, pitch: 0.17, yaw: -SLOT[i] * 0.05 }, 1); crew.forEach((c, j) => { if (j !== i) { c.userData.mood('happy'); c.userData.look(V(SLOT[i], 0.9, -4.6)); } }); D.look(st.cam.position, 30); D.mood(r.s >= 9 ? 'joy' : 'happy');
      const sign = M.sign(r.s + '점', 0.86, 0.5, r.s >= 9 ? '#ffe28a' : '#fffaf0', '#b32515').at(SLOT[i] + 0.74, 0.34, -2.95).ro(-0.1, -0.1, 0); root.add(sign); extra.push(sign); G.popIn(sign, 0.45);
      U.say(`<b>${g.n}</b> ${r.taste} ${r.cook}`, me); D.talk(Math.min(4.5, 1 + (r.taste + r.cook).length * 0.05)); if (r.s >= 9) { D.jump(2, 0.3); G.sfx.perfect(); fx.burst(V(SLOT[i], 1.7, -4.4), { n: 12, color: ['#ff6f91', '#ff9fb5', '#ffc62b'], speed: 1.8, g: -0.6, size: 0.1, life: 1.3 }); } else { D.act('nod', 1.2); G.sfx.good(); }
      if (r.id === 'hwaru') for (let k = 0; k < 12; k++) setTimeout(() => { if (o.parent) fx.puff(V(SLOT[i] + 0.1, 0.72, -3.9), { size: 0.5, op: 0.8, color: G.pick(['#ffb02e', '#ff6a2a', '#ffe27a']), rise: 0.5, spread: 0.18, life: 0.6 }); }, 500 + k * 50);
      U.panel(`<div class="row"><button class="btn" id="nx">${i < rev.length - 1 ? '다음 손님' : '모두 고마워요!'}</button></div>`); await G.press('nx');
    }
    U.panel(''); U.say(`<b>${name}</b> 맛 평가 끝! 모두 배부르게 먹었어요.`, { mood: 'joy' }); st.frame(all(), 0.9); crew.forEach((o) => { o.userData.look(null); o.userData.mood('joy'); o.userData.act('wave', 1.6); }); G.mong.userData.jump(2, 0.5, true); fx.confetti(V(0, 1.4, -3), 70); G.sfx.fanfare(); await G.wait(1.7);
    return () => { crew.forEach((o) => { root.remove(o); G.dispose(o); }); [...plates, ...extra].forEach((o) => root.remove(o)); extra.forEach((o) => { o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); }); G.crew = []; G.mong.position.copy(mp); G.mong.rotation.y = mr; G.mong.userData.mood('happy'); };
  };
})();
