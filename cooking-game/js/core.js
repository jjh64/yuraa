'use strict';
/* 코어: 유틸, 저장, 트윈/타이머, 소리. 모든 파일은 전역 G 하나를 공유한다. */
(() => {
  const G = (window.G = { speed: 1, time: 0 });

  // 3D를 못 켜는 기기에서는 이유를 알려 준다
  addEventListener('error', (e) => { const p = document.querySelector('#load p'); if (p) p.textContent = '3D 화면을 켜지 못했어요. 다른 브라우저로 열어 주세요. (' + (e.message || '파일을 불러오지 못함') + ')'; });

  // ---------- 유틸 ----------
  G.$ = (s, r = document) => r.querySelector(s);
  G.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  G.pick = (a) => a[Math.floor(Math.random() * a.length)];
  G.shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  /** 씨앗이 고정된 난수: 모델이 매번 같은 모양이 되게 한다 */
  G.seeded = (s = 1) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
  G.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** 받침에 따라 조사를 고른다: josa('김밥','을','를') -> '김밥을' */
  G.josa = (w, a, b) => w + G.jo(w, a, b);
  /** 조사만 돌려준다 */
  G.jo = (w, a, b) => {
    const c = w.charCodeAt(w.length - 1) - 0xac00, f = c % 28;
    return c < 0 || c > 11171 ? b : a === '으로' ? (f && f !== 8 ? a : b) : f ? a : b;
  };

  // ---------- 저장 ----------
  const KEY = 'yumyum-table-v1';
  const fresh = () => ({
    v: 1, coins: 0, stars: {}, cards: {}, tech: {}, hats: ['chef'], hat: 'chef',
    album: [], fusion: {}, secrets: {}, sfx: true, music: true, voice: false,
    openAll: false, guests: {}, progress: null, met: false, streak: 0, day: '',
  });
  G.S = fresh();
  try { Object.assign(G.S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장소가 막힌 환경 */ }
  G.save = () => { try { localStorage.setItem(KEY, JSON.stringify(G.S)); } catch (e) { /* 저장 없이 계속 */ } };
  G.resetSave = () => { const { sfx, music, voice } = G.S; G.S = Object.assign(fresh(), { sfx, music, voice }); G.save(); };
  G.today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  G.totalStars = () => Object.values(G.S.stars).reduce((a, b) => a + b, 0);

  // ---------- 트윈 / 타이머 ----------
  // 장면(session)이 바뀌면 그 장면의 트윈은 전부 버려진다. 끝나지 않은 await는 그대로 사라진다.
  const E = (G.ease = {
    lin: (t) => t,
    in: (t) => t * t,
    out: (t) => 1 - (1 - t) ** 3,
    io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
    bounce: (t) => {
      const n = 7.5625, d = 2.75;
      if (t < 1 / d) return n * t * t;
      if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
      if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
      return n * (t -= 2.625 / d) * t + 0.984375;
    },
  });
  let jobs = [];
  G.session = 0;
  G.newSession = () => { G.session++; jobs = jobs.filter((j) => j.s === -1); };
  /** 0→1 진행 함수를 dur초 동안 호출 */
  G.run = (dur, fn, ease = E.out, always = false) =>
    new Promise((ok) => jobs.push({ t: 0, dur: Math.max(dur, 0.001), fn, ease, ok, s: always ? -1 : G.session }));
  G.wait = (sec) => G.run(sec, () => {}, E.lin);
  /** 객체의 숫자 속성을 to 값으로 옮긴다 */
  G.to = (o, to, dur = 0.4, ease = E.out) => {
    const from = {};
    for (const k in to) from[k] = o[k];
    return G.run(dur, (t) => { for (const k in to) o[k] = from[k] + (to[k] - from[k]) * t; }, ease);
  };
  /** 포물선으로 날리기 */
  G.fly = (o, p, dur = 0.6, h = 1.6, ease = E.io) => {
    const a = o.position.clone();
    return G.run(dur, (t) => {
      o.position.lerpVectors(a, p, t);
      o.position.y += Math.sin(t * Math.PI) * h;
    }, ease);
  };
  /** 뿅 하고 나타나기 */
  G.popIn = (o, dur = 0.45, s = 1) => { o.scale.setScalar(0.001); return G.run(dur, (t) => o.scale.setScalar(Math.max(0.001, s * t)), E.back); };
  G.popOut = (o, dur = 0.25) => { const s = o.scale.x; return G.run(dur, (t) => o.scale.setScalar(Math.max(0.001, s * (1 - t))), E.in); };
  G.tickJobs = (dt) => {
    const cur = jobs;
    for (const j of cur) {
      if (j.done) continue;
      j.t += dt;
      const k = Math.min(1, j.t / j.dur);
      j.fn(j.ease(k), k);
      if (k >= 1) { j.done = true; j.ok(); }
    }
    jobs = jobs.filter((j) => !j.done);
  };

  // ---------- 소리 ----------
  let ac, master, sfxBus, musBus, noiseBuf;
  const A = (G.audio = {});
  A.init = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ac = new AC();
      master = ac.createDynamicsCompressor(); master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = G.S.sfx ? 0.9 : 0; sfxBus.connect(master);
      musBus = ac.createGain(); musBus.gain.value = G.S.music ? 0.32 : 0; musBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(sched, 60);
    } catch (e) { ac = null; }
  };
  A.apply = () => { if (ac) { sfxBus.gain.value = G.S.sfx ? 0.9 : 0; musBus.gain.value = G.S.music ? 0.32 : 0; } };
  const tone = (f, dur, { type = 'sine', vol = 0.3, to, at = 0, bus = sfxBus, a = 0.005 } = {}) => {
    if (!ac) return;
    const t = (typeof at === 'number' && at > 50 ? at : ac.currentTime + at);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
  };
  const noise = (dur, { f = 1200, q = 1, vol = 0.3, to, type = 'bandpass', at = 0, bus = sfxBus } = {}) => {
    if (!ac) return;
    const t = (at > 50 ? at : ac.currentTime + at);
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  };
  G.sfx = {
    tap: () => tone(520, 0.08, { to: 760, vol: 0.18 }),
    pop: () => tone(320, 0.13, { to: 980, vol: 0.28 }),
    chop: () => { noise(0.06, { f: 2600, vol: 0.4 }); tone(210, 0.1, { to: 90, vol: 0.45, type: 'triangle' }); },
    clunk: () => tone(140, 0.16, { to: 80, vol: 0.35, type: 'square' }),
    good: () => [523, 659].forEach((f, i) => tone(f, 0.16, { at: i * 0.07, vol: 0.22, type: 'triangle' })),
    perfect: () => [659, 880, 1319].forEach((f, i) => tone(f, 0.22, { at: i * 0.055, vol: 0.2, type: 'triangle' })),
    bad: () => { tone(260, 0.2, { to: 180, vol: 0.2, type: 'triangle' }); tone(210, 0.26, { to: 130, at: 0.12, vol: 0.2, type: 'triangle' }); },
    splash: () => { noise(0.35, { f: 700, to: 2200, vol: 0.35 }); tone(420, 0.18, { to: 160, vol: 0.15 }); },
    drop: () => tone(900, 0.12, { to: 400, vol: 0.2 }),
    shake: () => noise(0.09, { f: 5200, vol: 0.25, q: 2 }),
    scrub: () => noise(0.07, { f: G.rand(1600, 2600), vol: 0.14, q: 3 }),
    squish: () => { noise(0.14, { f: 420, to: 260, vol: 0.5, q: 2 }); tone(170, 0.14, { to: 90, vol: 0.25 }); },
    whoosh: () => noise(0.4, { f: 400, to: 2400, vol: 0.2 }),
    coin: () => { tone(988, 0.09, { vol: 0.16, type: 'square' }); tone(1319, 0.3, { at: 0.08, vol: 0.14, type: 'square' }); },
    star: (n = 0) => [784, 988, 1175].forEach((f, i) => tone(f * (1 + n * 0.12), 0.35, { at: i * 0.05, vol: 0.2, type: 'triangle' })),
    fanfare: () => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => tone(f, i === 7 ? 0.7 : 0.2, { at: [0, 0.1, 0.2, 0.3, 0.48, 0.64, 0.76, 0.9][i], vol: 0.22, type: 'triangle' })),
    munch: () => [0, 0.17, 0.34].forEach((a) => noise(0.08, { f: 900, vol: 0.35, at: a, q: 1.5 })),
    combo: (n) => tone(440 * 2 ** (Math.min(n, 12) * 2 / 12), 0.18, { vol: 0.22, type: 'triangle' }),
  };
  /** 지글지글(sizzle) / 보글보글(boil) 반복음. level(0..1)을 바꾸고 stop()으로 끝낸다 */
  A.loop = (kind) => {
    if (!ac) return { level() {}, stop() {} };
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; g.gain.value = 0;
    b.type = kind === 'boil' ? 'lowpass' : 'highpass';
    b.frequency.value = kind === 'boil' ? 420 : 3800;
    s.connect(b).connect(g).connect(sfxBus); s.start();
    let lv = 0;
    const iv = setInterval(() => {
      if (kind === 'boil' && lv > 0.25 && Math.random() < lv) tone(G.rand(180, 520), 0.09, { to: G.rand(500, 900), vol: 0.07 * lv });
      if (kind === 'sizzle' && Math.random() < lv) noise(0.03, { f: G.rand(3000, 7000), vol: 0.1 * lv });
    }, 90);
    return {
      level(v) { lv = v; g.gain.setTargetAtTime(v * (kind === 'boil' ? 0.3 : 0.11), ac.currentTime, 0.1); },
      stop() { clearInterval(iv); g.gain.setTargetAtTime(0, ac.currentTime, 0.08); setTimeout(() => { try { s.stop(); } catch (e) { /* 이미 멈춤 */ } }, 500); },
    };
  };

  // 배경음악: 음계 도수로 적은 짧은 악보를 반복한다. '.'은 쉼표
  const P5 = [0, 2, 4, 7, 9], MAJ = [0, 2, 4, 5, 7, 9, 11], IN = [0, 1, 5, 7, 8], DOR = [0, 2, 3, 5, 7, 9, 10];
  const SONG = {
    map: { bpm: 108, sc: MAJ, root: 60, lead: '4.2.4.5.|4.2.0...|3.5.4.2.|1.2.1...|4.2.4.7.|6.5.4...|3.2.1.4.|0...0...', bass: '0.4.0.4.|0.4.0.4.|3.7.3.7.|4.1.4.1.|0.4.0.4.|3.7.3.7.|4.1.4.1.|0.4.0...', wave: 'triangle' },
    kr: { bpm: 96, sc: P5, root: 62, lead: '4..345.|5..432.|3..234.|2..0...|5..654.|3..234.|2.3.20.|0......', bass: '0..3..0|0..3..0|1..4..1|0..3..0|0..3..0|1..4..1|3..1..3|0......', wave: 'triangle' },
    cn: { bpm: 122, sc: P5, root: 67, lead: '4.543.2.|3.4.5...|7.654.3.|4.2.3...|4.543.2.|0.2.3.5.|4.321.2.|0.......', bass: '0...3...|0...3...|1...4...|0...3...|0...3...|1...4...|3...3...|0...0...', wave: 'triangle' },
    jp: { bpm: 92, sc: IN, root: 64, lead: '3...4.3.|2...0...|2.3.4...|3.......|5...4.3.|4.3.2...|1.2.1.0.|0.......', bass: '0.......|2.......|0.......|3.......|0.......|2.......|3.......|0.......', wave: 'sine' },
    eu: { bpm: 132, sc: MAJ, root: 60, lead: '2.4.7.|6.5.4.|5.4.3.|4.....|2.4.7.|8.7.6.|5.3.1.|0.....', bass: '0.2.2.|0.2.2.|3.5.5.|4.6.6.|0.2.2.|3.5.5.|4.6.6.|0.....', wave: 'triangle' },
    world: { bpm: 114, sc: DOR, root: 62, lead: '0.2.4.42|3.2.0...|4.6.7.64|5.4.4...|7.6.4.24|3.4.3.2.|1.3.2.1.|0.......', bass: '0..0.0..|3..3.3..|0..0.0..|4..4.4..|0..0.0..|3..3.3..|6..6.6..|0..0.0..', wave: 'triangle' },
    item: { bpm: 118, sc: MAJ, root: 67, lead: '0.0.2.4.|4.3.2...|1.1.3.5.|5.4.3...|0.0.2.4.|7.6.5...|4.3.1.1.|0.......', bass: '0...4...|0...4...|1...5...|4...4...|0...4...|3...3...|4...4...|0.......', wave: 'triangle' },
    lab: { bpm: 126, sc: MAJ, root: 65, lead: '0.2.4.2.|5.4.2...|1.3.5.3.|6.5.3...|0.2.4.7.|8.7.5...|4.6.5.1.|0...0...', bass: '0.0.4.0.|3.3.0.3.|1.1.5.1.|4.4.1.4.|0.0.4.0.|3.3.0.3.|4.4.1.4.|0.4.0...', wave: 'square' },
  };
  let song = null, sName = '', step = 0, nextT = 0;
  const note = (sg, d, oct) => { const n = sg.sc.length; return 440 * 2 ** ((sg.root + sg.sc[d % n] + 12 * Math.floor(d / n) + oct - 69) / 12); };
  function sched() {
    if (!song || !ac || ac.state !== 'running' || document.hidden) { nextT = 0; return; }
    if (!nextT || nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    const L = song.L, B = song.B, sp = 60 / song.bpm / 2;
    while (nextT < ac.currentTime + 0.25) {
      const l = L[step % L.length], b = B[step % B.length];
      if (l !== '.') { tone(note(song, +l, 0), 0.34, { type: song.wave, vol: song.wave === 'square' ? 0.12 : 0.34, at: nextT, bus: musBus }); tone(note(song, +l, 12), 0.12, { vol: 0.08, at: nextT, bus: musBus }); }
      if (b !== '.') tone(note(song, +b, -24), 0.42, { type: 'triangle', vol: 0.42, at: nextT, bus: musBus });
      if (step % 2 === 0) noise(0.03, { f: 7000, vol: step % 4 ? 0.07 : 0.03, at: nextT, bus: musBus });
      nextT += sp; step++;
    }
  }
  A.play = (n) => {
    if (n === sName) return;
    sName = n; step = 0; nextT = 0;
    song = SONG[n] ? Object.assign({}, SONG[n], { L: SONG[n].lead.replace(/\|/g, ''), B: SONG[n].bass.replace(/\|/g, '') }) : null;
  };

  // 읽어 주기(브라우저 내장 음성)
  G.speak = (t) => {
    if (!G.S.voice || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g, ''));
      u.lang = 'ko-KR'; u.rate = 1; u.pitch = 1.25;
      speechSynthesis.speak(u);
    } catch (e) { /* 음성 미지원 */ }
  };
})();
