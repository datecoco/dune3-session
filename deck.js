(() => {
  /* ===== 설정 (시작 초는 여기서 바꾸면 됨) ===== */
  const F1 = { id: 'rSM_TJ5p5L4', start: 0 };              // 표지 입장곡: F1
  const SONGS = [
    { t: '라이온 킹', s: 'Circle of Life', id: 'GibiNy4d4gc', start: 0 },
    { t: '캐리비안의 해적', s: "He's a Pirate", id: '-4vKTf8f7qk', start: 0 },
    { t: '다크 나이트 라이즈', s: 'Deshi Basara 챈트', id: 'Fs7FIJHLD48', start: 0 },
    { t: '인셉션', s: 'Dream Is Collapsing', id: 'rSM_TJ5p5L4', start: 630 },
    { t: '듄', s: 'Ripples in the Sand', id: 'rSM_TJ5p5L4', start: 1841 },
  ];
  const SONG_LEN = 20;
  const SOUND = { id: '8g18jFHCLXk', start: 0, len: 15 };    // 듄 공식 메인 예고편 첫 15초
  const NF_STOP = 300;                                       // Next Floor 5:00에서 멈춤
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

  function go(i, fragsOn = 0) {
    i = Math.max(0, Math.min(N - 1, i));
    const prev = cur;
    if (prev !== i) leave(prev);
    slides.forEach((s, k) => s.classList.toggle('active', k === i));
    frags(i).forEach((g, k) => setG(g, k < fragsOn));
    cur = i;
    const s = slides[i];
    const isCover = i === 0;
    if (location.hash !== '#' + (i + 1)) history.replaceState(null, '', '#' + (i + 1));
    enter(i);
  }
  function next() {
    const f = frags(cur), n = shown(cur);
    if (n < f.length) { setG(f[n], true); return; }
    if (cur < N - 1) go(cur + 1);
  }
  function prev() {
    const f = frags(cur), n = shown(cur);
    if (n > 0) { setG(f[n - 1], false); return; }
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

  /* ---- YouTube ---- */
  let ytReady = false; const ytQueue = [];
  window.onYouTubeIframeAPIReady = () => { ytReady = true; ytQueue.splice(0).forEach(f => f()); };
  const whenYT = f => ytReady ? f() : ytQueue.push(f);
  const ytOpts = { playerVars: { controls: 0, rel: 0, modestbranding: 1, playsinline: 1, disablekb: 1, iv_load_policy: 3 } };
  const players = {};
  function yt(key, el, vid, opts = {}) {
    return new Promise(res => whenYT(() => {
      if (players[key]) return res(players[key]);
      const p = new YT.Player(el, Object.assign({ width: '100%', height: '100%', videoId: vid, events: { onReady: () => { allowAutoplay(p); res(p); } } }, ytOpts, opts));
      players[key] = p;
    }));
  }
  function fadeOut(p, ms = 1500) {
    if (!p || !p.getVolume) return;
    let v = p.getVolume(); const step = v / (ms / 50);
    const t = setInterval(() => { v -= step; if (v <= 0) { clearInterval(t); p.pauseVideo(); p.setVolume(100); } else p.setVolume(v); }, 50);
  }

  // 배경음악 F1 (1페이지)
  const f1btn = document.getElementById('f1btn'); let f1on = false, bgmFadeT = null;
  function bgmIcon() { f1btn.querySelector('.ic').textContent = f1on ? '❚❚' : '▶'; f1btn.classList.toggle('on', f1on); }
  function bgmFade(ms = 1800) {
    const p = players.bgm; if (!p || !f1on) return;
    f1on = false; bgmIcon();
    clearInterval(bgmFadeT);
    let v = p.getVolume(); const step = v / (ms / 50);
    bgmFadeT = setInterval(() => { v -= step; if (v <= 0 || !f1on && v < step) { clearInterval(bgmFadeT); p.pauseVideo(); p.setVolume(100); } else p.setVolume(v); }, 50);
  }
  f1btn.addEventListener('click', () => {
    const p = players.bgm;
    if (!p) return;
    clearInterval(bgmFadeT);
    if (!f1on) { p.setVolume(100); p.unMute(); if (p.getCurrentTime() < 0.5) p.seekTo(F1.start, true); p.playVideo(); f1on = true; }
    else { p.pauseVideo(); f1on = false; }
    bgmIcon();
    focusBack();
  });

  // 다섯 곡
  let songTimer = null, songBtn = null;
  function stopSong() {
    clearInterval(songTimer); songTimer = null;
    if (players.songs) players.songs.pauseVideo();
    if (songBtn) { songBtn.classList.remove('on'); songBtn.querySelector('.ic').textContent = '▶'; songBtn.querySelector('.bar').style.width = '0'; }
    songBtn = null;
  }
  songsEl.addEventListener('click', e => {
    const b = e.target.closest('.song'); if (!b) return;
    if (songBtn === b) { stopSong(); return; }
    stopSong();
    const x = SONGS[+b.dataset.i];
    const p = players.songs; if (!p) return;
    songBtn = b; b.classList.add('on'); b.querySelector('.ic').textContent = '❚❚';
    bgmFade();
    p.unMute(); p.setVolume(100);
    p.loadVideoById({ videoId: x.id, startSeconds: x.start, endSeconds: x.start + SONG_LEN });
    p.playVideo();
    const bar = b.querySelector('.bar'); let began = null;
    songTimer = setInterval(() => {
      const t = p.getCurrentTime ? p.getCurrentTime() : 0;
      if (p.getPlayerState() === 1 && began === null) began = 1;
      const prog = Math.max(0, Math.min(1, (t - x.start) / SONG_LEN));
      bar.style.width = (prog * 100) + '%';
      if (began && (t >= x.start + SONG_LEN - 0.15 || p.getPlayerState() === 0)) { fadeOut(p, 400); stopSong(); }
    }, 100);
    focusBack();
  });

  // 소리 데모
  let soundTimer = null;
  function playSound(muted, btn) {
    const p = players.sound; if (!p) return;
    clearInterval(soundTimer);
    bgmFade();
    document.getElementById('mutePlay').classList.toggle('on', btn.id === 'mutePlay');
    document.getElementById('soundPlay').classList.toggle('on', btn.id === 'soundPlay');
    muted ? p.mute() : (p.unMute(), p.setVolume(100));
    p.seekTo(SOUND.start, true); p.playVideo();
    soundTimer = setInterval(() => {
      if (p.getCurrentTime() >= SOUND.start + SOUND.len) { p.pauseVideo(); clearInterval(soundTimer); btn.classList.remove('on'); }
    }, 100);
    focusBack();
  }
  document.getElementById('mutePlay').addEventListener('click', e => playSound(true, e.currentTarget));
  document.getElementById('soundPlay').addEventListener('click', e => playSound(false, e.currentTarget));

  // 플레이어 미리 생성 (클릭 순간에 사용자 제스처가 유지되도록)
  whenYT(() => {
    yt('bgm', 'ytBgm', F1.id);
    yt('songs', 'ytSongs', SONGS[0].id);
    yt('sound', 'ytSound', SOUND.id);
  });
  function allowAutoplay(p) {
    try { const f = p.getIframe(); f.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture'); } catch (e) {}
  }

  window.__players = players;

  /* ---- Vimeo: Next Floor ---- */
  let vp = null, nfPlaying = false, nfDone = false;
  const nfBtn = document.getElementById('nfPlay'), nfEnd = document.getElementById('nfEnd');
  function vimeo() {
    if (vp) return vp;
    const f = document.getElementById('vimeo'); if (!f.getAttribute('src')) f.src = f.dataset.src;
    vp = new Vimeo.Player(f);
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
      if (nfBtn.textContent.includes('같이')) { p.setCurrentTime(0).catch(() => {}); }
      p.play().catch(err => { console.warn('vimeo play', err && err.name); });
    }
    focusBack();
  }
  nfBtn.addEventListener('click', nfToggle);
  document.getElementById('nfShield').addEventListener('click', () => { if (nfDone) next(); else nfToggle(); });

  /* ---- 슬라이드 진입/이탈 ---- */
  function enter(i) {
    const id = slides[i].id;
    if (id === 's4') vimeo(); // 미리 로드
    // 자체 영상/소리가 있는 슬라이드에 오면 배경음악 페이드아웃
    if (['s4', 's7', 's8'].includes(id)) bgmFade();
  }
  function leave(i) {
    const id = slides[i].id;
    if (id === 's4' && vp) vp.pause().catch(() => {});
    if (id === 's7') stopSong();
    if (id === 's8' && players.sound) { players.sound.pauseVideo(); clearInterval(soundTimer); }
  }

  /* ---- DESIGN NOTE 데모 ---- */
  const s5 = document.getElementById('s5'), g5 = document.getElementById('gridBtn5');
  g5.addEventListener('click', () => { const on = s5.classList.toggle('grid-on'); g5.classList.toggle('on', on); g5.textContent = on ? '그리드 끄기' : '그리드 보기'; });
  document.querySelectorAll('[data-mini]').forEach(b => b.addEventListener('click', () => {
    document.getElementById('mini').classList.toggle('after', b.dataset.mini === 'after');
    document.querySelectorAll('[data-mini]').forEach(x => x.classList.toggle('on', x === b));
  }));
  document.querySelectorAll('[data-opt]').forEach(b => b.addEventListener('click', () => {
    document.getElementById('opt').classList.toggle('optical', b.dataset.opt === 'optical');
    document.querySelectorAll('[data-opt]').forEach(x => x.classList.toggle('on', x === b));
  }));

  /* ---- 시작 ---- */
  const start = parseInt(location.hash.slice(1));
  go(start ? start - 1 : 0);
  if (new URLSearchParams(location.search).has('all')) slides.forEach((s, k) => frags(k).forEach(g => setG(g, true)));
})();
