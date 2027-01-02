'use strict';
/* 화면 조각: 말풍선, 조작판, 큰 창, 도감, 가게, 설정, 3D 그림 아이콘 */
(() => {
  const $ = G.$, U = (G.ui = {}), T = THREE;
  const PATH = {
    star: 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.500 9.500l6.600-.900z', coin: 'M12 2.500a9.500 9.500 0 100 19 9.500 9.500 0 000-19zm0 3a6.500 6.500 0 110 13 6.500 6.500 0 010-13zm-1.200 3v7h2.400v-7z',
    home: 'M3 11.500L12 3.500l9 8h-2.500V20.500h-5v-6h-3v6h-5v-9z', book: 'M4 4h6.500c1 0 1.500.5 1.500 1.500 0-1 .5-1.500 1.500-1.500H20v14.500h-6.500c-1 0-1.500.5-1.500 1.500 0-1-.5-1.500-1.500-1.500H4zm7.200 3.500v9.700h1.600V7.500z', hat: 'M6 20.500v-7.700A4.500 4.500 0 017.500 4.500a5.200 5.200 0 019 0A4.500 4.500 0 0118 12.800v7.700zm2-3.500v1.500h8V17z', gear: 'M10 2h4l.6 2.700 1.900 1.100 2.600-.9 2 3.500-2 1.800v2.200l2 1.800-2 3.500-2.600-.9-1.900 1.100L14 21h-4l-.6-2.600-1.900-1.100-2.600.9-2-3.500 2-1.800v-2.200l-2-1.800 2-3.500 2.600.9 1.900-1.100zm2 6.300a3.700 3.700 0 100 7.400 3.700 3.700 0 000-7.400z',
    left: 'M15.500 4L7.500 12l8 8 2.200-2.200L12 12l5.700-5.800z', right: 'M8.500 4l8 8-8 8-2.200-2.200L12 12 6.300 6.200z', x: 'M5.500 3.500L12 10l6.500-6.500 2 2L14 12l6.500 6.500-2 2L12 14l-6.500 6.500-2-2L10 12 3.500 5.500z', undo: 'M9 4L3 9.500 9 15v-3.700h5a3.200 3.200 0 010 6.500H8v2.700h6a5.900 5.900 0 000-11.900H9z', lock: 'M7 10V7.500a5 5 0 0110 0V10h1.500v11h-13V10zm2.500 0h5V7.500a2.500 2.500 0 00-5 0z', cam: 'M8 5l1.500-2h5L16 5h5v15H3V5zm4 3a4.500 4.500 0 100 9 4.500 4.500 0 000-9z', check: 'M9.500 19.500L3 13l2.300-2.300 4.200 4.200L18.700 5.700 21 8z',
  };
  const ic = (U.ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${PATH[n]}"/></svg>`);
  U.stars = (n, of = 3) => `<div class="stars" aria-label="별 ${n}개">${Array.from({ length: of }, (_, i) => `<span class="${i < n ? 'on' : ''}">${ic('star')}</span>`).join('')}</div>`;

  // ---------- 3D 모델로 그린 아이콘(작은 렌더러 하나를 계속 쓴다) ----------
  const cache = {}; let TR, ts, tc;
  U.thumb = (key, make, o = {}) => {
    if (cache[key]) return cache[key];
    try {
      if (!TR) {
        TR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); TR.setClearColor(0, 0); TR.toneMapping = T.NoToneMapping;
        ts = new T.Scene(); const s = new T.DirectionalLight('#fff4e0', 2.5); s.position.set(-3, 6, 5); ts.add(new T.HemisphereLight('#ffffff', '#d9b394', 2), s); tc = new T.PerspectiveCamera(26, 1, 0.1, 60);
      }
      TR.setSize(o.size || 180, o.size || 180, false); const g = make(); ts.add(g); g.updateMatrixWorld(true);
      const b = new T.Box3(); g.traverse((m) => { if (m.isInstancedMesh) { if (!m.boundingBox) m.computeBoundingBox(); b.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld)); } else if (m.isMesh) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } });
      const c = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2, pi = o.pitch ?? 0.5, d = (r * (o.fit ?? 0.9)) / Math.sin((13 * Math.PI) / 180);
      tc.position.set(c.x + Math.sin(o.yaw ?? 0.25) * Math.cos(pi) * d, c.y + Math.sin(pi) * d, c.z + Math.cos(o.yaw ?? 0.25) * Math.cos(pi) * d); tc.lookAt(c);
      TR.render(ts, tc); ts.remove(g); G.dispose(g); return (cache[key] = TR.domElement.toDataURL('image/png'));
    } catch (e) { return (cache[key] = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='); }
  };
  U.ing = (id) => U.thumb('i' + id, () => G.makeIng(id));
  U.top = (id) => U.thumb('t' + id, () => (G.isDraw(id) ? G.M.grp([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => G.makeTop(id).at(i * 0.09, 0, Math.sin(i * 0.9) * 0.14))) : G.makeTop(id)), { pitch: 0.8 });
  U.dish = (id) => U.thumb('d' + id, () => G.fullDish(id), { pitch: 0.75, fit: ['gimbap', 'sushi', 'eggroll', 'onigiri'].includes(id) ? 0.94 : 0.78, size: 340 });
  U.hat = (id) => U.thumb('h' + id, () => G.hats[id].f());
  U.guest = (id) => U.thumb('g' + id, () => G.makeGuest(id).userData.head.clone(), { pitch: 0.05, yaw: 0.15, fit: 0.72 });
  U.mong = () => U.thumb('mong' + G.S.hat, () => G.makeMong(), { pitch: 0.06, yaw: 0.2, fit: 0.62 });

  // ---------- 말풍선 ----------
  const bub = $('#bubble'), bp = $('p', bub), bi = $('img', bub);
  U.say = (t, o = {}) => {
    if (!t) { bub.hidden = true; return; }
    if (bub.hidden || bi.dataset.w !== (o.who || '')) { bub.classList.remove('in'); void bub.offsetWidth; bub.classList.add('in'); } bi.dataset.w = o.who || ''; bub.hidden = false; bi.src = o.img || U.mong(); bi.alt = o.who || '만두 요정 몽이'; bp.innerHTML = t; G.speak(t);
    if (G.mong && !o.img) { G.mong.userData.mood(o.mood || 'happy'); G.mong.userData.talk(Math.min(2.4, 0.5 + t.length * 0.045)); }
    U.fit();
  };
  U.chip = (t) => { const c = $('#chip'); c.hidden = !t; c.textContent = t || ''; };
  // ---------- 조작판: 내용을 바꾸면 카메라의 안전 영역도 함께 맞춘다 ----------
  const pan = $('#panel');
  U.panel = (h) => { const was = pan.innerHTML !== ''; pan.innerHTML = h || ''; if (h && !was) { pan.classList.remove('in'); void pan.offsetWidth; pan.classList.add('in'); } U.fit(); return pan; };
  U.fit = () => {
    const side = matchMedia('(max-height:520px) and (min-width:640px)').matches;
    const chip = $('#chip'), top = bub.hidden ? 62 : bub.offsetTop + bub.offsetHeight + 8;
    chip.style.top = top + 'px';
    G.stage.setPad(side ? Math.max(48, top - 26) : top, side ? 0 : pan.offsetHeight + 4, side ? 348 : 0);
  };
  addEventListener('resize', () => setTimeout(U.fit, 60));
  $('#panel').addEventListener('click', (e) => { if (e.target.closest('button')) G.sfx.tap(); });

  // ---------- 위쪽 줄 ----------
  U.top_ = $('#top');
  U.hubBar = () => {
    U.top_.innerHTML = `<div class="pill" aria-label="모은 별">${ic('star')}<span>${G.totalStars()}</span></div><div class="pill" aria-label="모은 동전">${ic('coin')}<span>${G.S.coins}</span></div><div class="sp"></div>
      <button class="round" data-a="book" aria-label="도감">${ic('book')}</button><button class="round" data-a="album" aria-label="요리 앨범">${ic('cam')}</button><button class="round" data-a="shop" aria-label="모자 가게">${ic('hat')}</button><button class="round" data-a="set" aria-label="설정">${ic('gear')}</button>`;
    U.top_.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; G.sfx.tap(); ({ book: U.book, album: U.album, shop: U.shop, set: U.settings })[b.dataset.a](); };
  };
  U.stepBar = (n, i) => {
    U.top_.innerHTML = `<button class="round" data-a="quit" aria-label="나가기">${ic('home')}</button>${n ? `<div class="track" role="img" aria-label="${n}단계 가운데 ${i + 1}단계">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join('')}</div>` : '<div class="sp"></div>'}<button class="round" data-a="set" aria-label="설정">${ic('gear')}</button>`;
    U.top_.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; G.sfx.tap(); if (b.dataset.a === 'set') U.settings(); else U.ask('식탁 세계로 돌아갈까요?', '여기까지 만든 요리는 이어서 할 수 있어요.', '돌아가기', () => G.goHub()); };
  };

  // ---------- 큰 창 ----------
  const sh = $('#sheet');
  U.sheet = (html, o = {}) => {
    sh.innerHTML = `<div class="sheet ${o.cls || ''}" role="dialog" aria-modal="true">${o.lock ? '' : `<button class="round x" aria-label="닫기">${ic('x')}</button>`}${html}</div>`; sh.hidden = false; G.paused = !o.live;
    const el = sh.firstElementChild, close = () => { sh.hidden = true; sh.innerHTML = ''; G.paused = false; if (o.onClose) o.onClose(); };
    sh.onclick = (e) => { if (e.target.closest('button')) G.sfx.tap(); if (!o.lock && (e.target === sh || e.target.closest('.x'))) close(); };
    const f = el.querySelector('button:not(.x)') || el.querySelector('button'); if (f && o.focus !== false) f.focus({ preventScroll: true });
    return { el, close };
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sh.hidden) { const x = $('.x', sh); if (x) x.click(); } });
  U.ask = (t, d, yes, fn) => { const s = U.sheet(`<h2>${t}</h2><p class="sub">${d}</p><div class="acts"><button class="btn" data-y>${yes}</button><button class="btn w" data-n>계속하기</button></div>`); $('[data-y]', s.el).onclick = () => { s.close(); fn(); }; $('[data-n]', s.el).onclick = s.close; };
  let tt;
  U.toast = (h, t, img, sec = 2.6) => { const e = $('#toast'); e.innerHTML = `<img alt="" src="${img}"><div><h3>${h}</h3><p>${t}</p></div>`; e.hidden = false; const b = bub.hidden ? 70 : bub.offsetTop + bub.offsetHeight + 10; e.style.top = b + 'px'; clearTimeout(tt); tt = setTimeout(() => (e.hidden = true), sec * 1000); };
  U.hideToast = () => { $('#toast').hidden = true; };
  /** 동그랗게 닫혔다 열리는 장면 전환 */
  U.iris = async (fn) => {
    const i = $('#iris'); i.style.opacity = 1; i.style.pointerEvents = 'auto'; G.sfx.whoosh();
    const max = Math.hypot(innerWidth, innerHeight) / 9;
    await G.run(0.38, (t) => (i.style.transform = `scale(${max * (1 - t) + 0.001})`), G.ease.in, true);
    await fn(); G.stage.step(0.016);
    await new Promise((r) => setTimeout(r, 60));
    await G.run(0.5, (t) => (i.style.transform = `scale(${max * t + 0.001})`), G.ease.out, true);
    i.style.opacity = 0; i.style.pointerEvents = 'none';
  };

  // ---------- 도감 ----------
  U.book = (tab = 'ing') => {
    const S = G.S, all = Object.keys(G.ING), have = all.filter((k) => S.cards[k]).length;
    const body = () => {
      if (tab === 'gst') return `<p class="sub">요리를 완성하면 찾아와 맛을 평가해 줘요. 입맛을 알면 더 높은 점수를 받을 수 있어요.</p><div class="ladder gst">${G.VIP.map((id) => { const g = G.vips[id], o = S.guests[id], W = G.TASTE_WORD; return `<div class="${o ? '' : 'lock'}"><img alt="" src="${U.guest(id)}"><div><h3>${o ? g.n : '???'}<small>${G.friend(o)}${o ? `, ${o.n}번 만남` : ''}</small></h3><p>${o ? `${g.d}<br><b>좋아해요</b> ${g.like.map((t) => W[t]).join(', ')}${g.no.length ? `<br><b>못 먹어요</b> ${g.no.map((t) => G.NO_WORD[t]).join(', ')}` : ''}` : `힌트: ${W[g.like[0]]}${G.jo(W[g.like[0]], '을', '를')} 좋아하는 손님이에요.`}</p></div></div>`; }).join('')}</div>`;
      if (tab === 'ing') { const by = {}; all.forEach((k) => (by[G.ING[k].g] = by[G.ING[k].g] || []).push(k)); return `<div class="info" hidden></div><div class="cards">${Object.values(by).flat().map((k) => `<button class="${S.cards[k] ? '' : 'lock'}" data-i="${k}"><img alt="" loading="lazy" src="${U.ing(k)}">${S.cards[k] ? G.ING[k].n : '???'}</button>`).join('')}</div>`; }
      if (tab === 'tech') return `<p class="sub">위에서 아래로 갈수록 뜨거워져요. 요리를 완성하면 조리법이 열려요.</p><div class="ladder">${Object.entries(G.TECH).map(([k, t]) => `<div class="${S.tech[k] ? '' : 'lock'}"><span class="hd" style="background:${t.c}">${t.n}<small>${t.t}</small></span><p>${S.tech[k] ? `<b style="font-weight:400;color:${t.c}">${t.how}.</b> ${t.d}` : '이 조리법을 쓰는 요리를 만들어 보세요.'}</p></div>`).join('')}</div>`;
      return `<p class="sub">재료를 어떻게 섞으면 나올까요? 힌트를 보고 퓨전 연구소에서 찾아보세요.</p><div class="ladder">${G.SECRETS.map((s, i) => `<div class="${S.secrets[i] ? '' : 'lock'}"><span class="hd" style="background:#ef7a2a">${S.secrets[i] ? s.n : '비밀 ' + (i + 1)}</span><p>${S.secrets[i] ? s.d : s.hint}</p></div>`).join('')}</div>`;
    };
    const s = U.sheet(`<h2>몽이의 비밀 노트</h2><p class="sub">재료 ${have}/${all.length}, 조리법 ${Object.keys(S.tech).length}/${Object.keys(G.TECH).length}, 손님 ${Object.keys(S.guests).length}/${G.VIP.length}, 비밀 요리 ${Object.keys(S.secrets).length}/${G.SECRETS.length}</p><div class="tabs">${[['ing', '재료'], ['tech', '불의 사다리'], ['gst', '손님'], ['sec', '비밀 퓨전']].map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div><div class="bd">${body()}</div>`, { focus: false });
    s.el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]'), i = e.target.closest('[data-i]');
      if (t) { tab = t.dataset.t; s.el.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', b === t)); $('.bd', s.el).innerHTML = body(); }
      if (i) { const k = i.dataset.i, g = G.ING[k], f = $('.info', s.el), ok = S.cards[k]; f.hidden = false; f.innerHTML = `<img alt="" src="${U.ing(k)}" ${ok ? '' : 'style="filter:brightness(0) opacity(.25)"'}><div><em>${g.g}</em><h3>${ok ? g.n : '???'}</h3><p>${ok ? g.d : '수수께끼: ' + g.q}</p></div>`; s.el.scrollTo({ top: 0, behavior: 'smooth' }); G.speak(ok ? g.n + '. ' + g.d : g.q); }
    });
  };
  U.album = () => {
    const a = G.S.album.slice().reverse();
    U.sheet(`<h2>요리 앨범</h2><p class="sub">${a.length ? '내가 담은 요리 사진이에요. 최근 24장까지 남아요.' : '아직 사진이 없어요. 요리를 완성하면 여기에 사진이 붙어요.'}</p><div class="grid">${a.map((p, i) => `<div class="dish"><img alt="" src="${p.img}" style="border-radius:16px;margin:4px 0 8px"><h3 data-k="${i}"></h3>${U.stars(p.s)}</div>`).join('')}</div>`, { focus: false });
    a.forEach((p, i) => { $(`[data-k="${i}"]`).textContent = p.n; });
  };
  U.shop = () => {
    const draw = () => Object.entries(G.hats).map(([k, h]) => { const own = G.S.hats.includes(k), on = G.S.hat === k; return `<button class="dish" data-h="${k}"><img alt="" src="${U.hat(k)}"><h3>${h.n}</h3><small>${h.d}</small><span class="pill" style="margin-top:auto;font-size:16px;height:36px;box-shadow:none;${on ? 'background:#d9f5e3;border-color:#2f9d5a' : ''}">${on ? ic('check') + '쓰는 중' : own ? '써 보기' : ic('coin') + h.cost}</span></button>`; }).join('');
    const s = U.sheet(`<h2>몽이의 모자 가게</h2><p class="sub">동전 <b class="cn" style="font-weight:400;color:#ea3d2a">${G.S.coins}</b>개를 가지고 있어요. 나라마다 모자 이야기가 달라요.</p><div class="grid">${draw()}</div>`, { focus: false });
    s.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-h]'); if (!b) return; const k = b.dataset.h, h = G.hats[k], sub = $('.sub', s.el);
      if (!G.S.hats.includes(k)) { if (G.S.coins < h.cost) { sub.textContent = `동전이 ${h.cost - G.S.coins}개 더 필요해요. 요리를 만들면 동전을 받아요!`; G.sfx.bad(); return; } G.S.coins -= h.cost; G.S.hats.push(k); G.sfx.coin(); }
      G.S.hat = k; G.save(); if (G.rehat) G.rehat(); $('.grid', s.el).innerHTML = draw(); sub.textContent = `${G.josa(h.n, '을', '를')} 썼어요! 남은 동전은 ${G.S.coins}개예요.`; if (G.where === 'hub') U.hubBar();
    });
  };
  U.settings = () => {
    const L = [['music', '배경음악', '나라마다 음악이 달라요'], ['sfx', '효과음', '써는 소리, 끓는 소리'], ['voice', '글 읽어 주기', '몽이의 말을 소리 내어 읽어요'], ['openAll', '모두 열기', '선생님과 부모님용. 모든 섬과 요리를 바로 열어요']];
    const s = U.sheet(`<h2>설정</h2><p class="sub"></p><div class="set">${L.map(([k, n, d]) => `<button data-k="${k}" class="${G.S[k] ? 'on' : ''}" aria-pressed="${!!G.S[k]}"><span>${n}<small>${d}</small></span><b>${G.S[k] ? '켜짐' : '꺼짐'}</b></button>`).join('')}<button data-reset><span>처음부터 다시 하기<small>별, 동전, 도감이 모두 사라져요</small></span></button></div>`, { focus: false });
    s.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (b) { const k = b.dataset.k; G.S[k] = !G.S[k]; G.save(); G.audio.apply(); b.classList.toggle('on', G.S[k]); b.setAttribute('aria-pressed', G.S[k]); $('b', b).textContent = G.S[k] ? '켜짐' : '꺼짐'; if (k === 'voice' && G.S.voice) G.speak('안녕! 나는 만두 요정 몽이야!'); if (k === 'openAll' && G.where === 'hub') G.hubPanel(); }
      if (e.target.closest('[data-reset]')) U.ask('정말 처음부터 할까요?', '모은 별과 동전, 앨범이 모두 지워져요.', '모두 지우기', () => { G.resetSave(); G.goHub(); });
    });
  };
})();
