/* nblocks 공용: 저장, 별·스티커, 보호자/프리미엄, 소리, 아이콘, 캐릭터(SVG), 효과 */
window.NB = (() => {
  'use strict';
  const CFG = Object.assign({ PRICE_TEXT: '', PAYMENT_URL: '', CONTACT_URL: '', CODE_SALT: '', CODE_HASHES: [], BUSINESS: {}, OPEN_ALL: false }, window.NB_CONFIG || {});
  const FREE_MAX_NUM = 20;
  const C = {
    ink: '#242A39', blue: '#537DDB', blueD: '#375EB5', navy: '#304D8C', navyD: '#243D74',
    coral: '#EC8A67', coralD: '#D57051', sun: '#F9C965', sunD: '#DBA751', cheek: '#E9A2A3',
  };

  /* ================= 저장 ================= */
  const KEY = 'nblocks.v1';
  const DEF = { stars: 0, stickers: [], premium: false, stats: {}, best: {}, words: [], lastDay: '', streakDays: 0, days: 0, age: 'young' };
  let S;
  try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = Object.assign({}, DEF); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 */ } renderTop(); }
  const today = () => new Date().toISOString().slice(0, 10);
  function stat(k, n = 1) { S.stats[k] = (S.stats[k] || 0) + n; save(); }
  function best(k, v) { if (v > (S.best[k] || 0)) { S.best[k] = v; save(); return true; } return false; }

  /* ================= 아이콘 (24px, stroke 2.5, round) ================= */
  const IP = {
    home: '<path d="M3.5 11 12 3.8l8.5 7.2"/><path d="M5.5 9.6V20h13V9.6"/><path d="M10 20v-5.5h4V20"/>',
    blocks: '<rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/><rect x="8.5" y="4" width="7" height="7" rx="2"/>',
    letters: '<path d="M3.5 19 8.5 5l5 14"/><path d="M5.3 14h6.4"/><circle cx="18" cy="15.5" r="3"/><path d="M21 12.5V19"/>',
    balloon: '<path d="M12 16c-3.6 0-6.5-3.4-6.5-7.3S8.4 2.5 12 2.5s6.5 2.3 6.5 6.2S15.6 16 12 16z"/><path d="m11 16-.6 1.8h3.2L13 16"/><path d="M12 18c-1.6 1.4 1.4 2.4 0 4"/>',
    book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2.5 2 2 0 0 0 2 1.5h14"/><path d="m12 6.5 1.1 2.3 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z"/>',
    print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
    star: '<path d="m12 2.8 2.8 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.1l-5.7 3 1.2-6.3-4.6-4.4 6.3-.8z"/>',
    sound: '<path d="M4 9.5h3.5L12.5 5v14l-5-4.5H4z"/><path d="M16 9c1.4 1.6 1.4 4.4 0 6"/><path d="M18.8 6.5c2.8 3 2.8 8 0 11"/>',
    mute: '<path d="M4 9.5h3.5L12.5 5v14l-5-4.5H4z"/><path d="m16.5 9.5 5 5m0-5-5 5"/>',
    crown: '<path d="M4 18 3 7.5l5 4L12 5l4 6.5 5-4L20 18z"/><path d="M4.5 21h15"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    parent: '<circle cx="8.5" cy="7.5" r="3"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M3 20c0-3.3 2.5-6 5.5-6s5.5 2.7 5.5 6"/><path d="M14.5 15.2c.6-.3 1.3-.5 2-.5 2.3 0 4.2 2.1 4.2 4.8"/>',
    play: '<path d="M8 4.5v15l12-7.5z"/>',
    again: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    erase: '<path d="M9 5.5h11v13H9L3 12z"/><path d="m12 9.5 4.5 5m0-5-4.5 5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    pencil: '<path d="M4.5 19.5 5.6 15 16 4.6a2.1 2.1 0 0 1 3 3L8.6 18z"/><path d="m14 6.6 3 3"/>',
    next: '<path d="M5 12h13"/><path d="m13 6.5 5.5 5.5-5.5 5.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    shuffle: '<path d="M3.5 7h3.5c4.5 0 5.5 10 10 10h3.5"/><path d="M3.5 17h3.5c1.6 0 2.7-1.3 3.6-3"/><path d="M13.4 10c.9-1.7 2-3 3.6-3h3.5"/><path d="m18 4 3 3-3 3M18 14l3 3-3 3"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/><path d="M12 14v3.5M8 20.5h8M9.5 17.5h5v3h-5z"/>',
    fire: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-4.5 4.5-6.4 5-11.4 2.4 1.6 4 4 4.2 6.4.8-.6 1.3-1.6 1.4-2.6 1.8 1.7 2.4 4.1 2.4 6.1 0 4.5-2.6 7.6-6.5 7.6z"/>',
    train: '<rect x="5" y="3.5" width="14" height="14" rx="3"/><path d="M5 10h14"/><path d="m8 21 2-3.5M16 21l-2-3.5"/><circle cx="9" cy="14" r=".8" class="dot"/><circle cx="15" cy="14" r=".8"/>',
    words: '<rect x="3" y="7" width="6" height="10" rx="2"/><rect x="9" y="7" width="6" height="10" rx="2"/><rect x="15" y="7" width="6" height="10" rx="2"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    sticker: '<path d="M20 12.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6.5z"/><path d="M12.5 20c0-4.2 3.3-7.5 7.5-7.5"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  };
  const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IP[name] || ''}</svg>`;

  /* ================= 별 ================= */
  function addStars(n, why) {
    if (!n) return;
    S.stars += n; save();
    toast(`+${n}${why ? ' · ' + why : ''}`, 'star');
    const el = document.querySelector('.chip.star');
    if (el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function spendStars(n) { if (S.stars < n) return false; S.stars -= n; save(); return true; }
  function dailyBonus() {
    const d = today();
    if (S.lastDay === d) return;
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    S.streakDays = S.lastDay === y ? S.streakDays + 1 : 1;
    S.days = (S.days || 0) + 1;
    S.lastDay = d; save();
    setTimeout(() => addStars(2, '오늘도 반가워요'), 900);
  }

  /* ================= 소리 ================= */
  const voices = {};
  function pickVoices() {
    if (!('speechSynthesis' in window)) return;
    const vs = speechSynthesis.getVoices();
    voices.ko = vs.find(v => /^ko/i.test(v.lang)) || null;
    voices.en = vs.find(v => /^en[-_]US/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }
  let muted = localStorage.getItem('nblocks.mute') === '1';

  function speak(parts, lang = 'ko') {
    if (muted || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    (Array.isArray(parts) ? parts : [{ text: parts }]).forEach(p => {
      const lg = p.lang || lang;
      const u = new SpeechSynthesisUtterance(p.text);
      u.lang = lg === 'en' ? 'en-US' : 'ko-KR';
      const v = voices[lg]; if (v) u.voice = v;
      u.rate = p.rate || (lg === 'en' ? 0.85 : 0.95);
      u.pitch = 1.1;
      if (p.onstart) u.onstart = p.onstart;
      if (p.onend) u.onend = p.onend;
      speechSynthesis.speak(u);
    });
  }
  const say = (t, rate) => speak([{ text: t, rate }], 'ko');
  const sayEn = (t, rate) => speak([{ text: t, rate }], 'en');

  // 효과음: 부드러운 사인·삼각파, 낮은 음량 (반복해도 피로하지 않게)
  let actx = null;
  function tone(freq, dur = .08, type = 'sine', vol = .05, when = 0, slide = 0) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime + when;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + .012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(actx.destination);
      o.start(t0); o.stop(t0 + dur + .03);
    } catch (e) { /* 오디오 미지원 */ }
  }
  const sfx = {
    tap: () => tone(620, .06, 'sine', .04),
    up: () => tone(520, .09, 'sine', .05, 0, 1.4),
    down: () => tone(520, .09, 'sine', .04, 0, .7),
    chime: () => { tone(784, .12, 'triangle', .05); tone(1175, .18, 'triangle', .04, .09); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, 'triangle', .05, i * .09)),
    pop: () => { tone(880, .05, 'sine', .05, 0, 1.8); tone(300, .08, 'sine', .04, .03); },
    soft: () => tone(330, .16, 'sine', .04, 0, .85),       // 오답: 낮고 부드럽게
    boing: () => tone(300, .18, 'sine', .05, 0, 1.9),
  };

  /* ================= 한국어 수 읽기 ================= */
  const SINO = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  const NAT1 = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
  const NAT10 = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
  function sino(n) {
    if (n === 0) return '영';
    if (n === 100) return '백';
    const t = Math.floor(n / 10), o = n % 10;
    return (t ? (t === 1 ? '' : SINO[t]) + '십' : '') + SINO[o];
  }
  function native(n) {
    if (n === 0) return '영';
    if (n === 100) return '백';
    return NAT10[Math.floor(n / 10)] + NAT1[n % 10];
  }

  /* ================= 캐릭터: 큐비 =================
     큐비 1마리 = 1. 10마리가 모이면 남색 '큐비 기차' = 10 */
  const ACC = {
    crown: `<path d="M10 3 12.5-5.5 17-.5 20-7.5 23-.5 27.5-5.5 30 3z" fill="${C.sun}"/><circle cx="20" cy="-1.5" r="1.6" fill="#fff"/>`,
    party: '<path d="M14 4 20-12 26 4z" fill="#E37EB1"/><path d="M16.5-1.5h7M18-6h4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><circle cx="20" cy="-12" r="2.4" fill="#F9C965"/>',
    bow: '<path d="M20 3 11-3v12zm0 0 9-6v12z" fill="#EB7A8F"/><circle cx="20" cy="3" r="2.6" fill="#D26478"/>',
    sprout: '<path d="M20 3V-5" stroke="#36A275" stroke-width="2" stroke-linecap="round"/><path d="M20-4c-6-6-11-1.5-9 .5 3 2 7 1 9-.5zm0-1c5-7 11-3 9 0-2 3-7 2-9 0z" fill="#5EBC8F"/>',
    glasses: `<g fill="none" stroke="${C.ink}" stroke-width="1.6"><circle cx="14" cy="18" r="6.4"/><circle cx="26" cy="18" r="6.4"/><path d="M20.4 18h-.8"/></g>`,
    antenna: '<path d="M20 3V-6" stroke="#5D6372" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="-7" r="3" fill="#EC7B78"/>',
    star: `<path d="m20-12 2.4 5.2 5.6.7-4.1 3.8 1.1 5.6L20 .5l-5 2.8 1.1-5.6-4.1-3.8 5.6-.7z" fill="${C.sun}"/>`,
    flower: '<g transform="translate(30 2)"><circle cy="-5" r="3.4" fill="#E8ADBD"/><circle cx="4.8" cy="-1.5" r="3.4" fill="#E8ADBD"/><circle cx="3" cy="4" r="3.4" fill="#E8ADBD"/><circle cx="-3" cy="4" r="3.4" fill="#E8ADBD"/><circle cx="-4.8" cy="-1.5" r="3.4" fill="#E8ADBD"/><circle r="2.6" fill="#F9C965"/></g>',
    chef: '<path d="M11 5V-1c-5-1-5-9 1-8 1-5 8-6 9-1 3-4 10-2 8 3 5 1 4 7 0 6v6z" fill="#fff"/><path d="M11 3h18" stroke="#E5E3DD" stroke-width="1.4"/>',
    phones: '<path d="M4.5 19C4.5 2 35.5 2 35.5 19" stroke="#5D6372" stroke-width="3" fill="none"/><rect x=".5" y="14" width="7" height="12" rx="3.5" fill="#EC7B78"/><rect x="32.5" y="14" width="7" height="12" rx="3.5" fill="#EC7B78"/>',
    heart: '<path d="M20 5c-6-5-9-10-5-13 2.5-1.5 4.4 0 5 1.5.6-1.5 2.5-3 5-1.5 4 3 1 8-5 13z" fill="#EB7A8F"/>',
    wizard: '<path d="M8 5 22-16 32 5z" fill="#696FCB"/><path d="M5 5h30" stroke="#696FCB" stroke-width="3" stroke-linecap="round"/><circle cx="22" cy="-5" r="1.6" fill="#F9C965"/><circle cx="17" cy="0" r="1.2" fill="#F9C965"/>',
    cap: '<path d="M7 6C7-6 33-6 33 6z" fill="#36A275"/><path d="M27 5l13 2-13 1.5z" fill="#227452"/>',
    nightcap: '<path d="M8 6c2-13 16-17 28-9-6 0-10 2-6 9z" fill="#92B2EB"/><circle cx="37" cy="-3" r="3" fill="#fff"/>',
  };

  function shade(hex, k) {   // 색을 k(음수=어둡게) 만큼 섞기
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = k < 0 ? 0 : 255, p = Math.abs(k);
    r = Math.round(r + (t - r) * p); g = Math.round(g + (t - g) * p); b = Math.round(b + (t - b) * p);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }

  function cubie(o = {}) {
    const c = o.color || C.blue, d = o.shade || shade(c, -0.18);
    const mood = o.mood || 'happy', size = o.size || 40, acc = o.acc && ACC[o.acc];
    const shadow = o.shadow !== false;
    const top = acc ? -17 : 0, h = (shadow ? 44 : 40) - top;
    const delay = (o.delay != null ? o.delay : Math.random() * 4).toFixed(2);
    if (o.ghost) {
      return `<svg class="cubie ${o.cls || ''}" viewBox="0 ${top} 40 ${h}" width="${size}" height="${size * h / 40}" aria-hidden="true">` +
        `<rect x="3" y="3" width="34" height="34" rx="10" fill="none" stroke="#D4D1CA" stroke-width="2" stroke-dasharray="4 3.5"/></svg>`;
    }
    if (o.mini) {   // 수 세기 화면: 얼굴 장식을 줄여 개수에 집중
      return `<svg class="cubie ${o.cls || ''}" viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true">` +
        `<rect x="2" y="2" width="36" height="36" rx="10" fill="${d}"/><rect x="2" y="2" width="36" height="31.5" rx="10" fill="${c}"/>` +
        `<rect x="8" y="6" width="13" height="3" rx="1.5" fill="#fff" opacity=".35"/>` +
        `<circle cx="15" cy="19" r="2.6" fill="${C.ink}" opacity=".85"/><circle cx="25" cy="19" r="2.6" fill="${C.ink}" opacity=".85"/></svg>`;
    }
    let eyes;
    if (mood === 'sleepy') {
      eyes = `<path d="M10.5 18.5q3.5 2.6 7 0M22.5 18.5q3.5 2.6 7 0" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    } else {
      const pr = mood === 'wow' ? 3.4 : 2.8;
      eyes = `<circle cx="14" cy="18" r="5.2" fill="#fff"/><circle cx="26" cy="18" r="5.2" fill="#fff"/>` +
        `<circle cx="14.9" cy="18.7" r="${pr}" fill="${C.ink}"/><circle cx="26.9" cy="18.7" r="${pr}" fill="${C.ink}"/>` +
        `<circle cx="13.9" cy="17.4" r="1.1" fill="#fff"/><circle cx="25.9" cy="17.4" r="1.1" fill="#fff"/>`;
    }
    const mouth = mood === 'wow' ? `<ellipse cx="21" cy="28.5" rx="2.4" ry="2.8" fill="${C.ink}"/>`
      : mood === 'sad' ? `<path d="M17 29.5q3.5-3 7 0" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      : mood === 'sleepy' ? `<ellipse cx="21" cy="28" rx="1.8" ry="1.4" fill="${C.ink}"/>`
      : `<path d="M16.5 26.5q4 4 8.5-.6" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    return `<svg class="cubie ${o.cls || ''}" viewBox="0 ${top} 40 ${h}" width="${size}" height="${size * h / 40}" style="--d:${delay}s" aria-hidden="true">` +
      (shadow ? `<rect x="8" y="40" width="24" height="3.6" rx="1.8" fill="${C.ink}" opacity=".12"/>` : '') +
      `<rect x="2" y="2" width="36" height="36" rx="10" fill="${d}"/>` +
      `<rect x="2" y="2" width="36" height="31.5" rx="10" fill="${c}"/>` +
      `<rect x="8" y="6" width="13" height="3" rx="1.5" fill="#fff" opacity=".35"/>` +
      `<g class="eyes">${eyes}</g>` +
      `<ellipse cx="8.5" cy="25.5" rx="2.6" ry="1.8" fill="${C.cheek}" opacity=".45"/><ellipse cx="31.5" cy="25.5" rx="2.6" ry="1.8" fill="${C.cheek}" opacity=".45"/>` +
      mouth + (acc || '') + `</svg>`;
  }
  const ONE = { color: C.blue };
  const TEN = { color: C.navy, shade: C.navyD };

  /* ================= 캐릭터: 글자콩 =================
     알파벳 하나 = 글자콩 하나. 모음(a e i o u) = 코랄, 자음 = 블루. 배의 글자는 학습용 서체(Andika) 그대로 */
  const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
  const isVowel = ch => VOWELS.has(String(ch).toLowerCase()[0]);
  function bean(letter, o = {}) {
    const v = isVowel(letter);
    const c = o.color || (v ? C.coral : C.blue), d = o.shade || shade(c, -0.16);
    const size = o.size || 60;
    const delay = (o.delay != null ? o.delay : Math.random() * 4).toFixed(2);
    const txt = String(letter), fs = txt.length > 1 ? 17 : 22;
    return `<svg class="bean ${o.cls || ''}" viewBox="0 -2 60 74" width="${size}" height="${size * 74 / 60}" style="--d:${delay}s" aria-hidden="true">` +
      `<rect x="14" y="67" width="32" height="4" rx="2" fill="${C.ink}" opacity=".12"/>` +
      `<path d="M31 11V5" stroke="#36A275" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M31 6c-5-6-10-2-8.5 0 2.5 2 6 1.5 8.5 0zm0-.5c4.5-6.5 10-3 8.5 0-2 2.5-6 2-8.5 0z" fill="#5EBC8F"/>` +
      `<path d="M31 10c14 0 23 11 23 26 0 17-9 30-24 30S6 57 6 44c0-7 3-9 5-13 3-6 2-21 20-21z" fill="${d}"/>` +
      `<path d="M31 10c14 0 23 11 23 25 0 15-9 26-24 26S6 53 6 41c0-6 3-8 5-12 3-6 2-19 20-19z" fill="${c}"/>` +
      `<path d="M18 20c3-4 7-5.5 11-5.5" stroke="#fff" stroke-width="3" opacity=".35" fill="none" stroke-linecap="round"/>` +
      `<g class="eyes"><circle cx="23" cy="26" r="4.8" fill="#fff"/><circle cx="38" cy="26" r="4.8" fill="#fff"/>` +
      `<circle cx="23.8" cy="26.6" r="2.6" fill="${C.ink}"/><circle cx="38.8" cy="26.6" r="2.6" fill="${C.ink}"/>` +
      `<circle cx="22.9" cy="25.4" r="1" fill="#fff"/><circle cx="37.9" cy="25.4" r="1" fill="#fff"/></g>` +
      `<path d="M27.5 33.5q3.5 3.2 7-.4" stroke="${C.ink}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
      `<rect x="15" y="38" width="31" height="22" rx="11" fill="#fff"/>` +
      `<text x="30.5" y="55" text-anchor="middle" font-family="Andika, Fredoka, ui-rounded, Arial, sans-serif" font-weight="700" font-size="${fs}" fill="${C.ink}">${txt}</text>` +
      `</svg>`;
  }

  /* ================= 스티커 ================= */
  const STICKERS = [
    { id: 'c01', name: '꼬마 큐비', t: 'cubie', o: {} },
    { id: 'c02', name: '왕관 큐비', t: 'cubie', o: { acc: 'crown' } },
    { id: 'c03', name: '졸린 큐비', t: 'cubie', o: { mood: 'sleepy', acc: 'nightcap', color: '#7B95DD' } },
    { id: 'c04', name: '깜짝 큐비', t: 'cubie', o: { mood: 'wow', color: '#EC8A67' } },
    { id: 'c05', name: '파티 큐비', t: 'cubie', o: { acc: 'party', color: '#55AFA2' } },
    { id: 'c06', name: '리본 큐비', t: 'cubie', o: { acc: 'bow', color: '#E091AC' } },
    { id: 'c07', name: '새싹 큐비', t: 'cubie', o: { acc: 'sprout', color: '#58AF83' } },
    { id: 'c08', name: '박사 큐비', t: 'cubie', o: { acc: 'glasses', color: '#8E86E4' } },
    { id: 'c09', name: '우주 큐비', t: 'cubie', o: { acc: 'antenna', color: '#696FCB' }, p: 1 },
    { id: 'c10', name: '반짝 큐비', t: 'cubie', o: { acc: 'star', color: '#EBBC69' }, p: 1 },
    { id: 'c11', name: '꽃 큐비', t: 'cubie', o: { acc: 'flower', color: '#EB889E' }, p: 1 },
    { id: 'c12', name: '요리사 큐비', t: 'cubie', o: { acc: 'chef', color: '#E09C67' }, p: 1 },
    { id: 'c13', name: '음악 큐비', t: 'cubie', o: { acc: 'phones', color: '#55AFA2' }, p: 1 },
    { id: 'c14', name: '사랑 큐비', t: 'cubie', o: { acc: 'heart', color: '#CA5551' }, p: 1 },
    { id: 'c15', name: '마법사 큐비', t: 'cubie', o: { acc: 'wizard', color: '#8E86E4' }, p: 1 },
    { id: 'c16', name: '탐험가 큐비', t: 'cubie', o: { acc: 'cap', color: '#91B85C' }, p: 1 },
    { id: 'c17', name: '눈송이 큐비', t: 'cubie', o: { mood: 'wow', color: '#AABFDE' }, p: 1 },
    { id: 'c18', name: '로봇 큐비', t: 'cubie', o: { acc: 'antenna', color: '#8D929E' }, p: 1 },
    { id: 'c19', name: '기차장 큐비', t: 'cubie', o: { acc: 'crown', color: C.navy, shade: C.navyD }, p: 1 },
    { id: 'c20', name: '잠꾸러기 왕', t: 'cubie', o: { acc: 'crown', mood: 'sleepy', color: '#EBBC69' }, p: 1 },
    ...'abcdefghijklmnopqrstuvwxyz'.split('').map((ch, i) => ({
      id: 'l' + ch, name: `글자콩 ${ch.toUpperCase()}`, t: 'bean', ch: ch.toUpperCase() + ch, p: i >= 5 ? 1 : 0,
    })),
  ];
  function stickerSVG(s, size = 72, ghost = false) {
    if (s.t === 'cubie') return cubie(Object.assign({}, s.o, { size, ghost }));
    if (ghost) return `<svg viewBox="0 -2 60 74" width="${size}" height="${size * 74 / 60}" aria-hidden="true"><path d="M31 10c14 0 23 11 23 25 0 15-9 26-24 26S6 53 6 41c0-6 3-8 5-12 3-6 2-19 20-19z" fill="none" stroke="#D4D1CA" stroke-width="2" stroke-dasharray="4 3.5"/></svg>`;
    return bean(s.ch, { size });
  }

  /* ================= 효과 ================= */
  function toast(msg, ico) {
    const t = document.createElement('div');
    t.className = 'nb-toast';
    t.innerHTML = (ico ? icon(ico, 'fill') : '') + `<span></span>`;
    t.querySelector('span').textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2000);
  }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 별 모양 파티클(정답 3~6개 방사 + 큰 축하용 꽃가루)
  let cv = null, parts = [], raf = 0;
  function confetti(n = 60, x, y) {
    if (reduced()) return;
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'nb-confetti'; document.body.appendChild(cv); }
    const ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cx = x != null ? x : innerWidth / 2, cy = y != null ? y : innerHeight / 3;
    const cols = [C.sun, C.blue, C.coral, '#5EBC8F', '#8E86E4'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 7;
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, r: 5 + Math.random() * 5, star: i % 3 === 0,
        c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 70 + Math.random() * 40 });
    }
    const starPath = (r) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); };
    if (!raf) {
      const step = () => {
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        parts = parts.filter(p => p.life-- > 0 && p.y < innerHeight + 20);
        for (const p of parts) {
          p.vy += .2; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.min(1, p.life / 25); ctx.fillStyle = p.c;
          if (p.star) starPath(p.r); else { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-p.r / 2, -p.r / 3, p.r, p.r * .66, 2) : ctx.rect(-p.r / 2, -p.r / 3, p.r, p.r * .66); ctx.fill(); }
          ctx.restore();
        }
        raf = parts.length ? requestAnimationFrame(step) : (ctx.clearRect(0, 0, innerWidth, innerHeight), 0);
      };
      raf = requestAnimationFrame(step);
    }
  }
  function burstAt(el, n = 14) { if (!el) return; const r = el.getBoundingClientRect(); confetti(n, r.left + r.width / 2, r.top + r.height / 2); }
  function anim(el, cls) { if (!el) return; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }
  const hop = el => anim(el, 'hop');
  const shake = el => anim(el, 'shake');
  const pulse = el => anim(el, 'pulse');

  // 말풍선 친구: 말풍선 옆 소리 버튼으로 언제든 다시 듣기(글을 못 읽는 아이용)
  function buddy(el, who = 'cubie') {
    el.classList.add('buddy');
    const art = who === 'bean' ? bean('Aa', { size: 64, delay: 0 }) : cubie({ size: 72, acc: 'crown', delay: 0 });
    el.innerHTML = `<div class="who breathe" title="눌러서 다시 듣기">${art}</div><div class="bubble"></div>` +
      `<button class="btn round say" aria-label="다시 듣기" style="width:60px;height:60px">${icon('sound')}</button>`;
    const b = el.querySelector('.bubble'), w = el.querySelector('.who');
    let last = '';
    const again = () => { hop(w); say(last); };
    w.addEventListener('click', again);
    el.querySelector('.say').addEventListener('click', again);
    return { say(t, speakIt = true) { last = t; b.textContent = t; hop(w); if (speakIt) say(t); } };
  }

  /* ================= 과정 칭찬 (지능·결과 칭찬 대신) ================= */
  const PRAISE = ['끝까지 세어 봤구나!', '하나씩 잘 짚어 봤어요!', '천천히 생각해서 찾았네!', '포기하지 않고 해냈어요!',
                  '잘 듣고 골랐구나!', '꼼꼼하게 살펴봤어요!', '다시 해 봐서 찾았네!'];
  const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

  /* ================= 시작 화면: 첫 터치로 소리 켜기 =================
     브라우저는 사용자가 한 번 누르기 전에는 소리를 막으므로, 큰 시작 버튼을 먼저 보여 줌 */
  function ready(fn, who = 'cubie') {
    const active = navigator.userActivation ? navigator.userActivation.hasBeenActive : false;
    if (active) { fn(); return; }
    const v = document.createElement('div');
    v.className = 'nb-veil';
    const art = who === 'bean' ? bean('Aa', { size: 120, delay: 0 }) : cubie({ size: 130, acc: 'crown', delay: 0 });
    v.innerHTML = `<button class="go" aria-label="시작하기"><span class="breathe">${art}</span><span class="pl">${icon('play', 'fill')}</span><b>눌러서 시작</b></button>`;
    document.body.appendChild(v);
    v.querySelector('.go').addEventListener('click', () => {
      sfx.chime(); v.classList.add('out'); setTimeout(() => v.remove(), 260); fn();
    }, { once: true });
  }

  /* ================= 휴식 권유 (15분마다 한 번, 부드럽게) ================= */
  function breakWatch() {
    const K = 'nblocks.session.start';
    if (!sessionStorage.getItem(K)) sessionStorage.setItem(K, String(Date.now()));
    setInterval(() => {
      const start = Number(sessionStorage.getItem(K)), shown = Number(sessionStorage.getItem('nblocks.break') || 0);
      if (Date.now() - start > 15 * 60e3 * (shown + 1) && !document.querySelector('.nb-modal')) {
        sessionStorage.setItem('nblocks.break', String(shown + 1));
        const m = modal(`<div style="text-align:center"><div class="breathe" style="display:inline-block">${cubie({ size: 110, mood: 'sleepy', acc: 'nightcap', color: '#7B95DD' })}</div>
          <h3 style="margin-top:10px">잠깐 쉬어 갈까요?</h3><p class="muted">먼 곳을 바라보며 천천히 열까지 세어 봐요.</p>
          <div class="row" style="justify-content:center"><button class="btn big" data-close>더 놀래요</button><a class="btn big primary" href="./">쉬러 가기</a></div></div>`);
        say('잠깐 쉬어 갈까요? 먼 곳을 바라보며 천천히 열까지 세어 봐요.');
        return m;
      }
    }, 60e3);
  }

  /* ================= 라운드(5문제) 진행 표시 ================= */
  function dots(el, n = 5) {
    let k = 0;
    const draw = () => { el.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < k ? 'on' : ''}">${icon('star', 'fill')}</i>`).join(''); };
    draw();
    return { tick() { k = Math.min(n, k + 1); draw(); return k >= n; }, reset() { k = 0; draw(); }, get n() { return k; } };
  }

  /* ================= 깜짝 선물: 라운드를 마치면 가끔 스티커 =================
     예상하지 못한 보상은 내재 동기를 해치지 않는다는 연구(Deci 외 1999)를 따름 */
  function availableStickers() {
    const own = new Set(S.stickers);
    return STICKERS.filter(s => !own.has(s.id) && (S.premium || !s.p));
  }
  function giftSticker(chance = 0.35) {
    const av = availableStickers();
    if (!av.length || Math.random() > chance) return null;
    const st = av[Math.floor(Math.random() * av.length)];
    S.stickers.push(st.id); save(); stat('stickers.gift');
    revealSticker(st, '깜짝 선물이 왔어요!');
    return st;
  }
  function revealSticker(st, title) {
    sfx.win(); confetti(120);
    const m = modal(`<div style="text-align:center">
      <div class="head" style="font-size:24px">${title}</div>
      <div class="reveal-card">${stickerSVG(st, 140)}</div>
      <div class="head" style="font-size:28px">${st.name}</div>
      <a class="btn big reward" href="stickers.html" style="margin-top:14px">스티커 도감 보기</a>
      <button class="btn big quiet" data-close style="margin-top:14px">계속 놀기</button></div>`);
    say(`${title} ${st.name}!`);
    return m;
  }

  /* ================= 보호자 · 프리미엄 ================= */
  async function sha256(s) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function redeem(code) {
    const c = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!c || !window.crypto || !crypto.subtle) return false;
    const h = await sha256(CFG.CODE_SALT + c);
    if (CFG.CODE_HASHES.includes(h)) { S.premium = true; S.premiumAt = today(); save(); return true; }
    return false;
  }
  const isPremium = () => !!CFG.OPEN_ALL || !!S.premium;

  function modal(html) {
    const m = document.createElement('div');
    m.className = 'nb-modal';
    m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`;
    m.addEventListener('click', e => { if (e.target === m) m.remove(); });
    document.body.appendChild(m);
    const close = () => m.remove();
    m.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', close));
    return { el: m, close };
  }

  // 보호자 확인: 아이가 결제·설정에 바로 들어가지 않도록. 통과하면 이 탭에서는 다시 묻지 않음
  function parentGate(onPass, onCancel) {
    if (sessionStorage.getItem('nblocks.parent') === '1') { onPass(); return; }
    const a = 12 + Math.floor(Math.random() * 8), b = 3 + Math.floor(Math.random() * 7);
    const m = modal(`
      <h3>보호자 확인</h3>
      <p class="muted">이곳은 보호자용 공간이에요. 아래 문제의 답을 입력해 주세요.</p>
      <p class="head" style="font-size:34px;margin:16px 0">${a} × ${b} = ?</p>
      <div class="row"><input type="number" inputmode="numeric" id="pgIn" class="grow" aria-label="답"><button class="btn dark" id="pgOk">확인</button></div>
      <div class="err" id="pgErr"></div>
      <div class="row" style="justify-content:flex-end"><button class="btn quiet" id="pgNo">돌아가기</button></div>`);
    const inp = m.el.querySelector('#pgIn');
    const ok = () => {
      if (Number(inp.value) === a * b) { sessionStorage.setItem('nblocks.parent', '1'); m.close(); onPass(); }
      else { m.el.querySelector('#pgErr').textContent = '답이 맞지 않아요.'; inp.value = ''; inp.focus(); }
    };
    m.el.querySelector('#pgOk').addEventListener('click', ok);
    m.el.querySelector('#pgNo').addEventListener('click', () => { m.close(); onCancel && onCancel(); });
    m.el.addEventListener('click', e => { if (e.target === m.el && onCancel) onCancel(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    setTimeout(() => inp.focus(), 60);
    return m;
  }

  // 아이 화면에서 잠긴 것을 눌렀을 때: 구매를 재촉하지 않고 안내만
  function kidLocked(buddyObj) {
    sfx.soft();
    const t = '이건 보호자님과 함께 열 수 있어요. 지금 있는 놀이도 재미있어요!';
    if (buddyObj) buddyObj.say(t); else toast('보호자와 함께 열 수 있어요', 'lock');
  }
  // 보호자 화면(학습지 등)에서 잠긴 기능: 보호자 공간의 프리미엄 안내로 이동
  function parentUpsell() {
    if (S.premium) return true;
    location.href = 'parents.html#premium';
    return false;
  }

  /* ================= 상단 바 ================= */
  const LINKS = [
    ['home', './', 'home', '홈'],
    ['numbers', 'numbers.html', 'blocks', '숫자'],
    ['letters', 'letters.html', 'letters', '알파벳'],
    ['play', 'play.html', 'balloon', '풍선'],
    ['subway', 'subway.html', 'train', '탈것'],
    ['stickers', 'stickers.html', 'book', '스티커'],
  ];
  function brandMark(size = 36) { return cubie({ size, acc: 'crown', delay: 1, shadow: false }); }
  function renderTop() {
    const s = document.querySelector('.chip.star span'); if (s) s.textContent = S.stars;
    const m = document.querySelector('.chip.mute'); if (m) { m.innerHTML = icon(muted ? 'mute' : 'sound'); m.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기'); }
    const p = document.querySelector('.chip.parent'); if (p) p.classList.toggle('on', S.premium);
  }
  function mount(active, opt = {}) {
    if (opt.theme) document.body.classList.add(opt.theme);
    const h = document.createElement('header');
    h.className = 'nb-top';
    h.innerHTML = `<div class="in">
      <a class="nb-brand" href="./" aria-label="nblocks 홈">${brandMark()}<span>nblocks</span></a>
      <nav class="nb-nav" aria-label="메뉴">${LINKS.map(([k, href, ic, label]) =>
        `<a href="${href}" data-say="${label}"${k === active ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></a>`).join('')}</nav>
      <div class="nb-side">
        <span class="chip star" title="모은 별">${icon('star', 'fill')}<span></span></span>
        <button class="chip mute" style="width:44px;padding:0;justify-content:center"></button>
        <a class="chip parent" href="parents.html"${active === 'parents' ? ' aria-current="page"' : ''}>${icon('lock')}보호자</a>
      </div></div>`;
    document.body.prepend(h);
    // 화면 높이에 맞추는 페이지(지하철·엘리베이터)가 쓰는 상단 높이
    const setTop = () => document.documentElement.style.setProperty('--topH', h.offsetHeight + 'px');
    setTop(); if ('ResizeObserver' in window) new ResizeObserver(setTop).observe(h);
    h.querySelector('.chip.mute').addEventListener('click', () => {
      muted = !muted; localStorage.setItem('nblocks.mute', muted ? '1' : '0');
      if (muted && 'speechSynthesis' in window) speechSynthesis.cancel();
      renderTop();
    });
    // 글을 못 읽는 아이를 위해 메뉴에 손을 올리면 이름을 읽어 줌
    h.querySelectorAll('.nb-nav a').forEach(a => a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') say(a.dataset.say); }));
    const f = document.createElement('footer');
    f.className = 'nb-foot';
    const B = CFG.BUSINESS || {};
    const biz = B.name ? [B.name, B.owner && `대표 ${B.owner}`, B.regNo && `사업자등록번호 ${B.regNo}`, B.mailOrderNo && `통신판매업 ${B.mailOrderNo}`, B.address, B.email, B.phone].filter(Boolean).join(' · ') : '';
    f.innerHTML = `<div>nblocks · 블록 친구들과 배우는 숫자와 알파벳 · 회원가입·광고 없음 · 기록은 이 기기에만 저장돼요</div>
      <nav class="links"><a href="policy.html#terms">이용약관</a><a href="policy.html#privacy"><b>개인정보처리방침</b></a><a href="policy.html#refund">환불 안내</a></nav>
      ${biz ? `<div>${biz}</div>` : ''}`;
    document.body.appendChild(f);
    renderTop();
    if (active !== 'parents' && active !== 'policy') { dailyBonus(); breakWatch(); }
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  return {
    CFG, C, FREE_MAX_NUM, get state() { return S; }, save, stat, best,
    addStars, spendStars, speak, say, sayEn, sfx, sino, native, icon,
    cubie, bean, isVowel, ONE, TEN, STICKERS, stickerSVG, brandMark, shade,
    toast, confetti, burstAt, hop, shake, pulse, buddy, modal,
    isPremium, parentGate, kidLocked, parentUpsell, redeem, mount, ready, praise,
    dots, giftSticker, revealSticker, availableStickers,
  };
})();
