(() => {
  /* ===== 설정 (시작 초는 여기서 바꾸면 됨) ===== */
  const BGM_WAIT = { file: 'audio/bgm_wait.m4a?v=20261213l', start: 0 };        // 1페이지 대기 화면 배경음악: 듄 2 OST "A Time of Quiet Between the Storms" (WaterTower Music 공식) — 여기 id만 바꾸면 됨
  const WAIT_MAX_SEC = 270;                                  // 대기 배경음악은 누른 뒤 4분 30초까지만, 그 뒤 3초 동안 줄어들며 멈춤
  const SONGS = [
    { t: 'The Lion King', s: 'Circle of Life', id: 'GibiNy4d4gc', start: 0 },
    { t: 'Pirates of the Caribbean', s: "He's a Pirate", id: '-4vKTf8f7qk', start: 0 },
    { t: 'The Dark Knight', s: 'Why So Serious?', id: '', start: 0 },   // 공연 영상 15:12–15:32 조커 테마
    { t: 'Inception', s: 'Dream Is Collapsing', id: 'rSM_TJ5p5L4', start: 630 },
    { t: 'Dune', s: 'Ripples in the Sand', id: 'rSM_TJ5p5L4', start: 1931 },
  ];

  /* ===== 보색 대비 장: 왼쪽 예시 목록 =====
     예시 그림을 바꿀 때는 이 배열만 고치면 됨.
     - img: 그림 파일 경로 (img/compx/ 폴더에 넣기)
     - src: 그림 아래 작은 출처 줄 (작품명 · 작가)
     - a, b: 색상환에서 강조할 보색 두 가지 (hex)
     목록이 비어 있으면 왼쪽은 비워 두고, 왼쪽 작은 색상환은 듄의 주황↔파랑을 보여 줌.
     마지막 예시 뒤에는 다시 첫 예시로 돌아감.
     그림이 2장 이상이면 COMP_INTERVAL마다 자동으로 넘어감 (클릭 없음). */
  const COMP_EXAMPLES = [
    { img: 'img/compx/cafe_terrace.jpg',      src: '「밤의 카페 테라스」 · 빈센트 반 고흐 · 1888', a: '#E2B93B', b: '#2F5AA8' },   // 노랑 ↔ 파랑
    { img: 'img/compx/night_cafe.jpg',        src: '「밤의 카페」 · 빈센트 반 고흐 · 1888',         a: '#B8322A', b: '#2E7D4F' },   // 빨강 ↔ 초록
    { img: 'img/compx/impression_sunrise.jpg',src: '「인상, 해돋이」 · 클로드 모네 · 1872',         a: '#E8742A', b: '#3A6FA8' },   // 주황 ↔ 파랑
    { img: 'img/compx/irises.jpg',            src: '「붓꽃」 · 빈센트 반 고흐 · 1890',             a: '#3B4FA0', b: '#D9BE3E' },   // 파랑 ↔ 노랑
    { img: 'img/compx/girl_pearl.jpg',        src: '「진주 귀걸이를 한 소녀」 · 요하네스 베르메르 · 1665', a: '#3F5C9E', b: '#D4B24C' }, // 파랑 ↔ 노랑
  ];
  const COMP_INTERVAL = 3000;
  const COMP_DUNE_PAIR = { a: '#C8762E', b: '#2F6FA8' };   // 듄 장면: 사막·스파이스 주황 ↔ 프레멘의 파란 눈
  const NF_START = 38;                                       // 오프닝 크레딧이 끝나고 장면이 시작되는 지점
  const NF_STOP = 300;                                       // Next Floor 5:00에서 멈춤                                       // Next Floor 5:00에서 멈춤
  const PALETTE = [                                          // 듄 스틸 6장 k-means 추출
    { n: '깊은 차콜', h: '#1A1516' },
    { n: '사막 모래', h: '#B49474' },
    { n: '스파이스', h: '#E49A45' },
    { n: '창백한 하늘', h: '#D5E0E7' },
    { n: '프레멘의 눈', h: '#2E4350' },
  ];

  const stage = document.getElementById('stage');
  const slides = [...document.querySelectorAll('.slide')];
  const N = slides.length;
  let cur = 0;

  /* ---- 화면 맞춤 (16:9 고정 캔버스) ---- */
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `scale(${s})`;
  }
  addEventListener('resize', fit); fit();

  /* ---- 팔레트 / 곡 목록 그리기 ---- */
  const pal = document.getElementById('palette');
  PALETTE.forEach((p, i) => {
    const w = (1680 - 4 * 24) / 5;
    const d = document.createElement('div');
    d.className = 'sw f'; d.style.left = (120 + i * (w + 24)) + 'px'; d.style.width = w + 'px';
    d.innerHTML = `<div class="c" style="background:${p.h}"></div><div class="n">${p.n}</div><div class="h">${p.h}</div>`;
      if (pal) pal.appendChild(d);
  });
  const songsEl = document.getElementById('songs');
  SONGS.forEach((x, i) => {
    const b = document.createElement('button');
    b.className = 'song'; b.dataset.nonav = ''; b.dataset.i = i;
    b.innerHTML = `<span class="no">0${i + 1}</span><span class="t">${x.t}</span><span class="s">${x.s}</span><span class="ic">▶</span><span class="bar"></span>`;
    songsEl.appendChild(b);
  });

  /* ---- 프래그먼트 ---- */
  // 프래그먼트 그룹: data-s가 있으면 같은 번호끼리 함께 나옴
  function frags(i) {
    const els = [...slides[i].querySelectorAll('.f')];
    if (!els.some(e => e.dataset.s)) return els.map(e => [e]);
    const m = new Map();
    els.forEach(e => { const k = +(e.dataset.s || 0); if (!m.has(k)) m.set(k, []); m.get(k).push(e); });
    return [...m.keys()].sort((a, b) => a - b).map(k => m.get(k));
  }
  const shown = i => frags(i).filter(g => g[0].classList.contains('on')).length;
  const setG = (g, on) => g.forEach(e => e.classList.toggle('on', on));

  // 페이지 번호: 프래그먼트(클릭 단계)가 있는 슬라이드는 단계마다 한 장으로 셈
  const pagesOf = i => 1 + frags(i).length;
  function updatePageNo() {
    const pn = document.getElementById('pageNo');
    let before = 0, total = 0;
    for (let k = 0; k < N; k++) { if (k < cur) before += pagesOf(k); total += pagesOf(k); }
    pn.textContent = (before + 1 + shown(cur)) + ' / ' + total;
    pn.style.display = cur <= 1 ? 'none' : '';
  }
  function go(i, fragsOn = 0) {
    i = Math.max(0, Math.min(N - 1, i));
    const prev = cur;
    if (prev !== i) leave(prev);
    slides.forEach((s, k) => s.classList.toggle('active', k === i));
    frags(i).forEach((g, k) => setG(g, k < fragsOn));
    cur = i;
    const s = slides[i];
    updatePageNo();
    if (location.hash !== '#' + (i + 1)) history.replaceState(null, '', '#' + (i + 1));
    enter(i);
  }
  function next() {
    const f = frags(cur), n = shown(cur);
    if (n < f.length) { setG(f[n], true); updatePageNo(); return; }
    if (cur < N - 1) go(cur + 1);
  }
  function prev() {
    const f = frags(cur), n = shown(cur);
    if (n > 0) { setG(f[n - 1], false); updatePageNo(); return; }
    if (cur > 0) go(cur - 1, frags(cur - 1).length);
  }

  /* ---- 설계도 오버레이 (G) ---- */
  const bp = document.getElementById('blueprint');
  for (let c = 0; c < 12; c++) {
    const d = document.createElement('div'); d.className = 'colz'; d.style.left = (120 + c * 142) + 'px'; bp.prepend(d);
  }
  function toggleBP(force) {
    const on = bp.classList.toggle('on', force);
    document.querySelectorAll('.bpBtn').forEach(b => { b.classList.toggle('on', on); b.textContent = on ? '설계도 끄기' : '설계도 켜기'; });
  }
  document.querySelectorAll('.bpBtn').forEach(b => b.addEventListener('click', () => toggleBP()));

  /* ---- 입력 ---- */
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0); else if (k === 'End') go(N - 1);
    else if (k === 'g' || k === 'G' || k === 'ㅎ') toggleBP();
    else if (k === 'f' || k === 'F' || k === 'ㄹ') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
  });
  document.getElementById('viewport').addEventListener('click', e => {
    if (e.target.closest('[data-nonav]')) return;
    if (e.clientX < innerWidth * 0.2) prev(); else next();
    focusBack();
  });
  const focusBack = () => setTimeout(() => { if (document.activeElement && document.activeElement.tagName === 'IFRAME') document.activeElement.blur(); window.focus(); }, 50);
  addEventListener('blur', focusBack);
  addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1)); if (n && n - 1 !== cur) go(n - 1); });

  /* ---- 로컬 음악 파일 (YouTube 대신, 광고 없음) ---- */
  // 파일은 audio/ (소리만) 또는 img/songs/ (공연 영상). 각 곡은 len초 + 0.6초 여운으로 잘라 둠.
  // type 'video' = 공연 영상을 전체 화면으로 재생, 'audio' = 소리만. 3번을 소리만으로 바꾸려면 그 줄 한 줄만 고치면 됨.
  // len = 재생 초(이 시간이 지나면 자동으로 줄어들며 멈춤). 파일은 len + 0.6초 여운으로 잘라 둠.
  const SONG_SRC = [
    { type: 'video', file: 'img/songs/song1_lionking.mp4?v=20261213l', len: 20, src: '출처: Hans Zimmer Live (matogolf YouTube)' },
    { type: 'video', file: 'img/songs/song2_pirates.mp4?v=20261213l', len: 30, src: '출처: Hans Zimmer Live (matogolf YouTube)' },
    { type: 'video', file: 'img/songs/song3_darkknight.mp4?v=20261213l', len: 30, src: '출처: Hans Zimmer Live in Prague (2017) · YouTube' },
    { type: 'video', file: 'img/songs/song4_inception.mp4?v=20261213l', len: 20, src: '출처: Hans Zimmer Live (matogolf YouTube)' },
    { type: 'video', file: 'img/songs/song5_dune.mp4?v=20261213l', len: 20, src: '출처: Hans Zimmer Live (matogolf YouTube)' },
  ];
  const bgmAudio = document.getElementById('bgmAudio');
  const songAudio = document.getElementById('songAudio');
  // YouTube 플레이어와 같은 모양의 간단한 감싸개
  const mkP = a => ({
    el: a,
    _fade: null,
    playVideo() { const r = a.play(); if (r && r.catch) r.catch(err => console.warn('audio play', err && err.name)); },
    pauseVideo() { a.pause(); },
    getVolume() { return a.volume * 100; },
    setVolume(v) { a.volume = Math.max(0, Math.min(100, v)) / 100; },
    getCurrentTime() { return a.currentTime; },
    seekTo(t) { try { a.currentTime = t; } catch (e) {} },
    unMute() { a.muted = false; },
    getPlayerState() { return a.ended ? 0 : (a.paused ? 2 : 1); },
  });
  const players = { bgm: mkP(bgmAudio), songs: mkP(songAudio) };
  function fadeOut(p, ms = 1500) {
    if (!p) return;
    clearInterval(p._fade);
    let v = p.getVolume(); const step = v / (ms / 50);
    p._fade = setInterval(() => { v -= step; if (v <= 0) { clearInterval(p._fade); p._fade = null; p.pauseVideo(); p.setVolume(100); } else p.setVolume(v); }, 50);
  }

  // 배경음악 (1페이지 대기 화면)
  const f1btn = document.getElementById('f1btn'); let f1on = false, bgmFadeT = null;
  function bgmIcon() { f1btn.querySelector('.ic').textContent = f1on ? '❚❚' : '▶'; f1btn.classList.toggle('on', f1on); }
  function bgmFade(ms = 1800) {
    const p = players.bgm; if (!p || !f1on) return;
    f1on = false; bgmIcon();
    clearWaitLimit();
    clearInterval(bgmFadeT);
    let v = p.getVolume(); const step = v / (ms / 50);
    bgmFadeT = setInterval(() => { v -= step; if (v <= 0 || !f1on && v < step) { clearInterval(bgmFadeT); p.pauseVideo(); p.setVolume(100); } else p.setVolume(v); }, 50);
  }
  // 4분 30초 제한 (누른 순간부터 셈)
  let waitLimitT = null;
  function clearWaitLimit() { clearTimeout(waitLimitT); waitLimitT = null; }
  function armWaitLimit() {
    clearWaitLimit();
    waitLimitT = setTimeout(() => { waitLimitT = null; bgmFade(3000); }, WAIT_MAX_SEC * 1000);
  }
  let bgmWantPlay = false;   // 자동재생이 막혔을 때 다음 클릭/키 입력에서 다시 시도
  function bgmStart(p) {
    clearInterval(bgmFadeT);
    try { p.unMute(); p.setVolume(100); } catch (e) {}
    try { if (p.getCurrentTime() < 0.5 && BGM_WAIT.start) p.seekTo(BGM_WAIT.start, true); } catch (e) {}
    const r = bgmAudio.play();
    if (r && r.catch) r.catch(() => { bgmWantPlay = true; });
    f1on = true; bgmIcon();
    armWaitLimit();
  }
  f1btn.addEventListener('click', () => {
    const p = players.bgm;
    clearInterval(bgmFadeT);
    if (!f1on) {
      bgmStart(p);
    } else {
      bgmWantPlay = false; clearWaitLimit();
      p.pauseVideo();
      f1on = false; bgmIcon();
    }
    focusBack();
  });
  // 배경음악은 loop 속성으로 끝날 때까지 계속 반복

  // 다섯 곡
  const songOv = document.getElementById('songOv');
  const vidP = [];   // 영상 곡의 플레이어 (곡 번호 → 플레이어)
  SONG_SRC.forEach((x, i) => {
    if (x.type !== 'video') return;
    const v = document.createElement('video');
    v.playsInline = true; v.preload = 'none'; v.dataset.i = i; v.src = x.file;
    const s = document.createElement('div'); s.className = 'vsrc'; s.textContent = x.src || ''; s.dataset.i = i;
    songOv.append(v, s);
    vidP[i] = mkP(v);
  });
  // 영상은 다섯 곡 장에 가까워지면 미리 받아 둠 (눌렀을 때 바로 재생)
  let songsWarm = false;
  function warmSongs() {
    if (songsWarm) return; songsWarm = true;
    vidP.forEach(p => { if (p) { p.el.preload = 'auto'; p.el.load(); } });
  }
  addEventListener('load', () => setTimeout(warmSongs, 3000));
  window.warmSongs = warmSongs;
  const songP = i => vidP[i] || players.songs;
  let songTimer = null, songBtn = null, songToken = 0, songIdx = -1, ovHide = null;
  function stopSong() {
    clearInterval(songTimer); songTimer = null;
    songToken++;
    [players.songs, ...vidP].forEach(p => {
      if (!p) return;
      clearInterval(p._fade); p._fade = null;
      p.pauseVideo(); p.setVolume(100);
    });
    vidP.forEach(p => { if (p) p.seekTo(0); });
    songOv.classList.remove('on');
    clearTimeout(ovHide); ovHide = setTimeout(() => { songOv.querySelectorAll('.cur').forEach(e => e.classList.remove('cur')); }, 400);
    if (songBtn) { songBtn.classList.remove('on'); songBtn.querySelector('.ic').textContent = '▶'; songBtn.querySelector('.bar').style.width = '0'; }
    songBtn = null; songIdx = -1;
  }
  songOv.addEventListener('click', e => { e.stopPropagation(); stopSong(); focusBack(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && songIdx >= 0) { e.preventDefault(); stopSong(); } }, true);
  songsEl.addEventListener('click', e => {
    const b = e.target.closest('.song'); if (!b) return;
    if (songBtn === b) { stopSong(); return; }
    stopSong();
    const idx = +b.dataset.i;
    const cfg = SONG_SRC[idx];
    const p = songP(idx);
    const media = p.el;
    songBtn = b; songIdx = idx; b.classList.add('on'); b.querySelector('.ic').textContent = '❚❚';
    bgmFade();
    const token = songToken;
    if (cfg.type === 'video') {
      clearTimeout(ovHide);
      songOv.querySelectorAll('.cur').forEach(el => el.classList.remove('cur'));
      songOv.querySelectorAll('[data-i="' + idx + '"]').forEach(el => el.classList.add('cur'));
      songOv.classList.add('on');
      if (media.preload !== 'auto') { media.preload = 'auto'; }
    } else if (songAudio.dataset.i !== String(idx)) { songAudio.src = cfg.file; songAudio.dataset.i = String(idx); }
    p.unMute(); p.setVolume(100);
    p.seekTo(0);
    p.playVideo();
    const bar = b.querySelector('.bar');
    songTimer = setInterval(() => {
      if (token !== songToken) return;
      const t = p.getCurrentTime();
      const prog = Math.max(0, Math.min(1, t / cfg.len));
      bar.style.width = (prog * 100) + '%';
      if (t >= cfg.len - 0.15 || media.ended) {
        fadeOut(p, 400);
        if (cfg.type === 'video') songOv.classList.remove('on');
        setTimeout(() => { if (token === songToken) stopSong(); }, 420);
        clearInterval(songTimer); songTimer = null;
      }
    }, 100);
    focusBack();
  });

  // 자동재생이 막힌 경우: 첫 클릭이나 키 입력 때 배경음악 재생을 다시 시도
  const unlock = () => {
    if (bgmWantPlay && f1on) { bgmWantPlay = false; const r = bgmAudio.play(); if (r && r.catch) r.catch(() => {}); }
  };
  addEventListener('pointerdown', unlock, true);
  addEventListener('keydown', unlock, true);


  /* ---- Vimeo: Next Floor ---- */
  let vp = null, nfPlaying = false, nfDone = false;
  const nfBtn = document.getElementById('nfPlay'), nfEnd = document.getElementById('nfEnd');
  function vimeo() {
    if (vp) return vp;
    const f = document.getElementById('vimeo'); if (!f.getAttribute('src')) f.src = f.dataset.src;
    vp = new Vimeo.Player(f);
    vp.ready().then(() => vp.getCurrentTime().then(t => { if (t < NF_START) vp.setCurrentTime(NF_START).catch(() => {}); })).catch(() => {});
    vp.on('timeupdate', d => {
      if (!nfDone && d.seconds >= NF_STOP) { nfDone = true; vp.pause(); nfPlaying = false; nfEnd.classList.add('on'); }
    });
    vp.on('play', () => { nfPlaying = true; nfBtn.style.display = 'none'; });
    vp.on('pause', () => { nfPlaying = false; if (!nfDone) { nfBtn.style.display = ''; nfBtn.textContent = '▶ 이어 보기'; } });
    return vp;
  }
  function nfToggle() {
    const p = vimeo();
    if (nfDone) return;
    if (nfPlaying) { p.pause(); } else {
      if (nfBtn.textContent.includes('같이')) { p.setCurrentTime(NF_START).catch(() => {}); }
      p.play().catch(err => { console.warn('vimeo play', err && err.name); });
    }
    focusBack();
  }
  nfBtn.addEventListener('click', nfToggle);
  document.getElementById('nfShield').addEventListener('click', () => { if (nfDone) next(); else nfToggle(); });


  /* ---- 보색 대비: 예시 자동 전환 + 색상환 강조 ---- */
  (() => {
    const stage = document.getElementById('compStage');
    if (!stage) return;
    const srcEl = document.getElementById('compSrc');
    // 작은 색상환 두 개: 왼쪽(명화, 넘어갈 때마다 바뀜) / 오른쪽(듄, 주황↔파랑 고정)
    const mkWheel = sfx => {
      const wheel = document.getElementById('compWheel' + sfx);
      return { segs: [...wheel.querySelectorAll('.seg')], line: document.getElementById('wheelLine' + sfx),
               dotA: document.getElementById('wheelDotA' + sfx), dotB: document.getElementById('wheelDotB' + sfx) };
    };
    const wheelL = mkWheel('L'), wheelR = mkWheel('R');
    const hex2hsl = hex => {
      const n = parseInt(hex.slice(1), 16);
      let r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      let h = 0;
      if (d) {
        if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
        h *= 60; if (h < 0) h += 360;
      }
      return h;
    };
    const pos = (hue, r) => { const a = (hue - 90) * Math.PI / 180; return [300 + r * Math.cos(a), 300 + r * Math.sin(a)]; };
    function showPair(w, a, b) {
      const ha = hex2hsl(a);
      w.segs.forEach(p => {
        const h = +p.dataset.h;
        const dd = x => { const v = Math.abs(h - x) % 360; return Math.min(v, 360 - v); };
        p.classList.toggle('hi', dd(ha) <= 16 || dd(ha + 180) <= 16);
      });
      const [ax, ay] = pos(ha, 244), [bx, by] = pos(ha + 180, 244);
      w.line.setAttribute('x1', ax.toFixed(1)); w.line.setAttribute('y1', ay.toFixed(1));
      w.line.setAttribute('x2', bx.toFixed(1)); w.line.setAttribute('y2', by.toFixed(1));
      w.dotA.setAttribute('cx', ax.toFixed(1)); w.dotA.setAttribute('cy', ay.toFixed(1)); w.dotA.setAttribute('fill', a);
      w.dotB.setAttribute('cx', bx.toFixed(1)); w.dotB.setAttribute('cy', by.toFixed(1)); w.dotB.setAttribute('fill', b);
    }
    const figs = COMP_EXAMPLES.map(x => {
      const f = document.createElement('figure');
      const im = document.createElement('img'); im.src = x.img; im.alt = x.src || '';
      f.appendChild(im); stage.appendChild(f);
      return f;
    });
    let k = -1, timer = null;
    function show(i) {
      k = i;
      figs.forEach((f, n) => f.classList.toggle('on', n === i));
      const x = COMP_EXAMPLES[i];
      srcEl.textContent = x.src || '';
      showPair(wheelL, x.a, x.b);
    }
    function rest() {
      figs.forEach(f => f.classList.remove('on'));
      srcEl.textContent = '';
      showPair(wheelL, COMP_DUNE_PAIR.a, COMP_DUNE_PAIR.b);
    }
    window.compSlide = active => {
      clearInterval(timer); timer = null;
      if (!active) return;
      if (!COMP_EXAMPLES.length) { rest(); return; }
      show(0);
      if (COMP_EXAMPLES.length > 1) timer = setInterval(() => show((k + 1) % COMP_EXAMPLES.length), COMP_INTERVAL);
    };
    showPair(wheelR, COMP_DUNE_PAIR.a, COMP_DUNE_PAIR.b);
    rest();
  })();

  /* ---- 슬라이드 진입/이탈 ---- */
  function enter(i) {
    const id = slides[i].id;
    if (id === 's4') vimeo(); // 미리 로드
    if (window.compSlide) window.compSlide(id === 'sComp');
    const gv = document.querySelector('#sGold video'); if (gv) { if (id === 'sGold') { try { gv.currentTime = 0; } catch (e) {} gv.play().catch(() => {}); } else gv.pause(); }
    // 자체 영상/소리가 있는 슬라이드에 오면 배경음악 페이드아웃
    if (id === 's7' && window.warmSongs) window.warmSongs();
    if (['s4', 's7'].includes(id)) bgmFade();
  }
  function leave(i) {
    const id = slides[i].id;
    if (id === 's4' && vp) vp.pause().catch(() => {});
    if (id === 's7') stopSong();
  }

  /* ---- 시작 ---- */
  const start = parseInt(location.hash.slice(1));
  go(start ? start - 1 : 0);
  if (new URLSearchParams(location.search).has('all')) slides.forEach((s, k) => frags(k).forEach(g => setG(g, true)));
})();
