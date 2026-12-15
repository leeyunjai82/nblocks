/* nblocks 지하철 운전 놀이
   - 보기 세 가지: 앞(기관실 앞창) · 옆(열차 바깥 모습) · 지도(노선 위 열차 위치)
   - 조작은 큰 버튼 두 개(가요·멈춰) + 지금 눌러야 할 버튼만 반짝 */
(() => {
  'use strict';
  const D3SRC = document.currentScript && document.currentScript.src ? new URL('drive3d.js', document.currentScript.src).href : 'assets/drive3d.js';

  /* ================= 모양 ================= */
  const CSS = `
  .nb-drive{position:fixed; inset:0; z-index:40; display:flex; flex-direction:column; background:var(--bg); color:var(--ink);
    font-family:var(--f-body); user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; overscroll-behavior:contain}
  .nb-drive[hidden]{display:none}
  .nb-drive button{font:inherit; color:inherit; border:0; cursor:pointer; -webkit-tap-highlight-color:transparent}
  .dtop{display:flex; align-items:center; gap:8px; padding:calc(env(safe-area-inset-top) + 8px) 10px 6px}
  .dtop .ib{flex:none; height:48px; min-width:48px; border-radius:16px; background:var(--surface); box-shadow:var(--sh-1); display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:0 11px; font:700 16px var(--f-ui); color:var(--ink)}
  .dtop .ib svg{width:24px; height:24px}
  .dtop .ib[aria-pressed="true"]{background:var(--ok); color:#fff}
  .dtop .where{flex:1; min-width:0; height:48px; display:flex; align-items:center; gap:8px; padding:0 12px; border-radius:16px; background:var(--surface); box-shadow:var(--sh-1); font:600 19px var(--f-head); white-space:nowrap; overflow:hidden}
  .dtop .where .nm{overflow:hidden; text-overflow:ellipsis}
  .dtop .where small{margin-left:auto; font:700 14px var(--f-ui); color:var(--ink-3)}
  .dstrip{position:relative; margin:14px 22px 10px; height:22px}
  .dstrip .rail{position:absolute; left:0; right:0; top:8px; height:6px; border-radius:3px; background:var(--line)}
  .dstrip .fill{position:absolute; left:0; top:0; bottom:0; border-radius:3px; background:var(--lc)}
  .dstrip i{position:absolute; top:3px; width:16px; height:16px; margin-left:-8px; border-radius:50%; background:#fff; border:3px solid var(--line)}
  .dstrip i.on{border-color:var(--lc)}
  .dstrip i.tr{border-color:var(--ink)}
  .dstrip i.nx{width:22px; height:22px; margin-left:-11px; top:0; border:4px solid var(--lc); box-shadow:0 0 0 4px rgb(249 201 101/.6)}
  .dstrip .me{position:absolute; top:-16px; width:34px; height:24px; margin-left:-17px; filter:drop-shadow(0 2px 2px rgb(0 0 0/.2))}
  .dview{position:relative; flex:1; min-height:0; margin:0 10px; border-radius:26px; overflow:hidden; background:#262C3D; box-shadow:0 0 0 5px #2B3142, var(--sh-2)}
  .dview canvas{display:block}
  .dview canvas.main,.dview canvas.gl{position:absolute; inset:0; width:100%; height:100%}
  .dview canvas[hidden]{display:none}
  .mirror{position:absolute; left:10px; top:66px; width:min(34%,180px); aspect-ratio:16/10; border-radius:10px; box-shadow:0 0 0 4px #1E2229, 0 0 0 6px #555C68, 0 8px 18px rgb(0 0 0/.4); pointer-events:none}
  .mirror[hidden]{display:none}
  .vseg{position:absolute; left:10px; top:10px; display:flex; gap:2px; padding:3px; border-radius:16px; background:rgb(255 255 255/.94); box-shadow:var(--sh-1); max-width:calc(100% - 20px); overflow-x:auto; scrollbar-width:none}
  .vseg button{flex:none; height:44px; min-width:50px; padding:2px 8px; border-radius:13px; font:700 12px/1.1 var(--f-ui); color:var(--ink-2); background:transparent; white-space:nowrap; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px}
  .vseg button i{font-style:normal; font-size:17px; line-height:1}
  .vseg button[aria-pressed="true"]{background:var(--ink); color:#fff}
  .dview canvas.mini{position:absolute; right:10px; top:66px; width:min(32%,190px); height:auto; aspect-ratio:1; border-radius:18px; box-shadow:0 0 0 3px #fff, 0 6px 16px rgb(0 0 0/.3); cursor:pointer; background:#FBFAF7}
  .dview canvas.mini[hidden],.dview canvas.side[hidden]{display:none}
  .dview canvas.side{position:absolute; right:10px; bottom:10px; width:min(48%,330px); height:auto; aspect-ratio:2/1; border-radius:16px; box-shadow:0 0 0 3px #fff, 0 8px 18px rgb(0 0 0/.35); background:#EEF0F4}
  .buddy{position:absolute; left:8px; bottom:6px; width:62px; pointer-events:none}
  .buddy .cb{display:block}
  .dmsg{position:absolute; left:48px; bottom:64px; width:max-content; max-width:min(72vw,440px); padding:9px 15px; border-radius:20px 20px 20px 5px; pointer-events:none;
    background:#fff; color:var(--ink); font:600 18px/1.35 var(--f-head); box-shadow:0 6px 18px rgb(0 0 0/.25); transition:opacity .2s}
  .dmsg:empty{opacity:0}
  .dmsg.warn{background:var(--coral); color:#fff}
  .dmsg.good{background:var(--sun)}
  .guide{position:absolute; right:10px; bottom:10px; width:min(50%,270px); background:rgb(255 255 255/.95); color:var(--ink); border-radius:18px; padding:7px 12px 9px; box-shadow:0 6px 16px rgb(0 0 0/.25)}
  .guide[hidden]{display:none}
  .guide .lb{display:flex; justify-content:space-between; gap:6px; font:600 14px var(--f-body); color:var(--ink-2); white-space:nowrap}
  .guide .lb b{font:700 17px var(--f-ui); color:var(--ink)}
  .guide .tr{position:relative; height:22px; margin-top:3px}
  .guide .tr::before{content:""; position:absolute; left:0; right:0; top:9px; height:4px; border-radius:2px; background:var(--line)}
  .guide .zone{position:absolute; top:3px; height:16px; border-radius:6px; background:rgb(54 162 117/.35)}
  .guide .flag{position:absolute; top:-3px; font-size:18px; transform:translateX(-30%)}
  .guide .nose{position:absolute; top:3px; width:26px; height:16px; margin-left:-26px; border-radius:5px 10px 10px 5px; background:var(--lc); box-shadow:0 0 0 2px #fff}
  .dfade{position:absolute; inset:0; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:10px; background:var(--lc); color:#fff; font:600 32px/1.3 var(--f-head); text-align:center; opacity:0; pointer-events:none; transition:opacity .35s}
  .dfade.on{opacity:1}
  .dfin{position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgb(29 34 48/.5); padding:70px 14px 14px; overflow:auto}
  .dfin[hidden]{display:none}
  .dfin .card{background:#fff; border-radius:26px; padding:22px 20px; text-align:center; width:min(420px,100%); box-shadow:0 12px 30px rgb(0 0 0/.3); animation:pop .3s var(--e-spring)}
  .dfin h3{font:600 27px var(--f-head); margin:0 0 6px}
  .dfin p{margin:4px 0; color:var(--ink-2); font-size:17px}
  .dfin .stars{font-size:30px; letter-spacing:4px; margin:6px 0}
  .dfin .row{display:flex; gap:8px; justify-content:center; margin-top:14px; flex-wrap:wrap}
  .dctl{display:grid; grid-template-columns:1fr minmax(0,1.3fr) 1fr; gap:10px; align-items:stretch; padding:14px 12px calc(env(safe-area-inset-bottom) + 12px)}
  .pedal{position:relative; border-radius:30px; min-height:150px; color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px;
    font:600 25px var(--f-head) !important; background:linear-gradient(180deg,var(--p1),var(--p2)); box-shadow:inset 0 -10px 0 var(--p3), 0 8px 18px rgb(36 42 57/.18);
    touch-action:none; transition:transform .08s, box-shadow .08s, opacity .2s, filter .2s}
  .pedal .ic{width:72px; height:72px; border-radius:50%; background:#fff; display:grid; place-items:center; font-size:40px; box-shadow:inset 0 -5px 0 rgb(0 0 0/.08)}
  .pedal .ic svg{width:40px; height:40px}
  .pedal.stop{--p1:#F5A486; --p2:#E2694C; --p3:#B8472F}
  .pedal.go{--p1:#66D6A1; --p2:#2FA36B; --p3:#1F7A4E}
  .pedal.on{transform:translateY(7px); box-shadow:inset 0 -3px 0 var(--p3), 0 2px 6px rgb(36 42 57/.18)}
  .pedal.off{opacity:.45; filter:saturate(.55)}
  .nb-drive .nudge{animation:nudge 1.1s ease-in-out infinite}
  @keyframes nudge{0%,100%{outline:0 solid rgb(249 201 101/0)} 50%{outline:8px solid rgb(249 201 101/.95)}}
  .nb-drive .shake{animation:shake .3s 2}
  .dmid{display:flex; flex-direction:column; gap:10px; min-width:0}
  .gauge{background:var(--surface); border-radius:24px; box-shadow:var(--sh-1); padding:8px 10px 6px; text-align:center}
  .gauge svg{width:100%; max-height:96px; display:block}
  .gauge .kmh{font:700 24px/1 var(--f-ui); margin-top:-4px}
  .gauge .kmh small{font:600 13px var(--f-body); color:var(--ink-3); margin-left:3px}
  .gauge .ndl{transition:transform .1s linear; transform-origin:100px 100px}
  .dmid .door{flex:1; min-height:58px; border-radius:20px; background:var(--sunk); color:var(--ink-3); font:600 20px var(--f-head); display:flex; align-items:center; justify-content:center; gap:6px; padding:0 8px; box-shadow:inset 0 -5px 0 rgb(0 0 0/.06)}
  .dmid .door.ready{background:var(--sun); color:var(--ink); box-shadow:inset 0 -6px 0 rgb(0 0 0/.12)}
  .dmid .door.tr{background:#fff; color:var(--ink); box-shadow:inset 0 -6px 0 rgb(0 0 0/.08), var(--sh-1)}
  .dmid .door:disabled{cursor:default}
  @media (max-width:560px){
    .dctl{grid-template-columns:1fr 1.35fr 1fr; gap:8px; padding-left:8px; padding-right:8px}
    .pedal{min-height:136px; font-size:21px !important; border-radius:26px}
    .pedal .ic{width:60px; height:60px; font-size:32px} .pedal .ic svg{width:32px; height:32px}
    .dmid .door{font-size:17px; min-height:54px}
    .dmsg{font-size:16px; padding:8px 12px}
    .dtop .where{font-size:17px; padding:0 10px}
    .dtop .ib{padding:0 9px}
    .dtop .ib .t{display:none}
    .vseg button{min-width:46px; padding:2px 5px; font-size:11px; height:42px}
    .dview canvas.mini{width:min(28%,124px)}
  }
  /* 가로로 눕힌 휴대폰: 화면은 가운데, 버튼은 양옆 기둥으로 (화면을 가리지 않게) */
  @media (orientation:landscape) and (max-height:540px){
    .nb-drive{display:grid; grid-template-columns:clamp(124px,17vw,170px) minmax(0,1fr) clamp(124px,17vw,170px); grid-template-rows:auto auto auto minmax(0,1fr);
      column-gap:8px; padding:0 calc(env(safe-area-inset-right) + 8px) calc(env(safe-area-inset-bottom) + 8px) calc(env(safe-area-inset-left) + 8px)}
    .dtop{grid-column:1 / -1; grid-row:1; padding:calc(env(safe-area-inset-top) + 4px) 0 2px} .dtop .ib,.dtop .where{height:40px}
    .dstrip{grid-column:1 / -1; grid-row:2; margin:10px 14px 6px; height:18px} .dstrip .rail{top:6px} .dstrip i{top:1px}
    .dview{grid-column:2; grid-row:3 / 5; margin:0; border-radius:22px}
    .dctl,.dmid{display:contents}
    .gauge{grid-column:1; grid-row:3; margin-bottom:8px; padding:4px 6px 4px; border-radius:18px} .gauge svg{max-height:52px} .gauge .kmh{font-size:20px}
    .dmid .door{grid-column:3; grid-row:3; margin-bottom:8px; min-height:0; font-size:16px; border-radius:18px; flex:none}
    .pedal{min-height:0; border-radius:24px; font-size:21px !important}
    .pedal.stop{grid-column:1; grid-row:4} .pedal.go{grid-column:3; grid-row:4}
    .pedal .ic{width:58px; height:58px; font-size:30px} .pedal .ic svg{width:30px; height:30px}
    .dview canvas.mini{width:min(22%,124px); border-radius:14px}
    .dview canvas.side{width:min(46%,260px)}
    .vseg button{height:40px; min-width:46px; padding:2px 6px; font-size:11px}
    .mirror{top:58px; width:min(34%,200px)} .dview canvas.mini{top:8px}
    .vseg{max-width:calc(100% - min(22%,124px) - 30px)}
  }`;

  /* ================= 도구 ================= */
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgb = (a, al = 1) => al < 1 ? `rgb(${a[0] | 0} ${a[1] | 0} ${a[2] | 0}/${al})` : `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
  const mix = (a, b, t) => rgb([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]);
  const shade = (a, k) => a.map(v => clamp(v * (1 + k), 0, 255));
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const hav = (a, b) => {
    const R = 6371000, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  };
  const isMuted = () => localStorage.getItem('nblocks.mute') === '1';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  const FONT = px => `400 ${Math.max(1, Math.round(px))}px Jua, Pretendard, sans-serif`;

  /* ================= 달리기 값 ================= */
  const VMAX = 70 / 3.6;        // 가장 빠를 때 70km/h
  const ACC = 1.3, BRK = 1.5, DRAG = 0.14;
  const PLAT = 205;             // 승강장 길이(10칸 열차 200m)
  const OK_STOP = 8;            // 정지 위치 ±8m 안이면 문을 열 수 있어요
  const ZN = 1.2, ZF = 230;     // 앞창에 그리는 거리
  const OPEN_LINES = /^(1|경의중앙|경춘|서해|경강|수인분당)$/; // 땅 위로 많이 다니는 노선은 바깥 풍경
  const PEOPLE = ['#537DDB', '#EC8A67', '#F9C965', '#36A275', '#9B7BD4', '#E86A92', '#5BB8C9', '#F4A462'];
  const CAR = 20, DOOR_OFF = [2.4, 7.3, 12.7, 17.6];        // 한 칸 20m, 칸마다 문 4개(칸 앞에서부터 거리)
  const DOORS = [0, 1].flatMap(k => DOOR_OFF.map(o => k * CAR + o)); // 앞 두 칸의 문(열차 앞에서부터 거리)
  const VIEWS = [['cab', '🕹️', '기관실'], ['front', '🛤️', '앞'], ['car', '💺', '객실'], ['win', '🪟', '창가'], ['out', '🚆', '밖'], ['map', '🗺️', '지도']];

  let css = false, root, cv, cx2, mini, mx2, side, sx2, ui = {}, S = null, raf = 0, opt = {};
  let audio = null, view = localStorage.getItem('nblocks.driveView') || 'cab';
  if (view === 'side') view = 'out';
  if (!VIEWS.some(v => v[0] === view)) view = 'cab';
  let gl = null, mir = null, has3D = false, WID = 0;

  function build() {
    if (!css) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); css = true; }
    root = document.createElement('div');
    root.className = 'nb-drive'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', '지하철 운전하기');
    root.innerHTML = `
      <div class="dtop">
        <button class="ib" type="button" data-a="exit" aria-label="운전 그만하기">${NB.icon('close')}</button>
        <div class="where" aria-live="polite"></div>
        <button class="ib" type="button" data-a="horn" aria-label="경적 울리기">📯</button>
        <button class="ib" type="button" data-a="help" aria-pressed="true" title="도우미가 역에 딱 맞춰 세워 줘요">🤝<span class="t">도우미</span></button>
      </div>
      <div class="dstrip" aria-hidden="true"><div class="rail"><div class="fill"></div></div></div>
      <div class="dview">
        <canvas class="gl" aria-label="운전 화면" hidden></canvas>
        <canvas class="main" aria-label="운전 화면"></canvas>
        <div class="mirror" hidden></div>
        <canvas class="side" width="660" height="330" aria-label="열차 문 쪽 모습" hidden></canvas>
        <canvas class="mini" width="380" height="380" aria-label="작은 지도: 누르면 크게 봐요" role="button" tabindex="0"></canvas>
        <div class="vseg" role="group" aria-label="보기 바꾸기">${VIEWS.map(([k, e, t]) => `<button type="button" data-v="${k}" aria-pressed="false"><i aria-hidden="true">${e}</i>${t}</button>`).join('')}</div>
        <div class="buddy"><span class="cb">${NB.cubie({ size: 58, delay: 0, shadow: false, acc: 'cap' })}</span></div>
        <div class="dmsg" role="status"></div>
        <div class="guide" hidden><div class="lb"><span class="t"></span><b class="d"></b></div><div class="tr"><div class="zone"></div><span class="flag">🚩</span><div class="nose"></div></div></div>
        <div class="dfade"></div>
        <div class="dfin" hidden></div>
      </div>
      <div class="dctl">
        <button class="pedal stop" type="button" data-p="stop" aria-label="멈춰요: 꾹 누르고 있으면 천천히 멈춰요"><span class="ic">✋</span>멈춰</button>
        <div class="dmid">
          <div class="gauge" aria-hidden="true">
            <svg viewBox="0 0 200 112">
              <path d="M22 100A78 78 0 0 1 178 100" fill="none" stroke="#ECE9E3" stroke-width="18" stroke-linecap="round"/>
              <path class="val" d="M22 100A78 78 0 0 1 178 100" fill="none" stroke="#36A275" stroke-width="18" stroke-linecap="round" pathLength="100" stroke-dasharray="0 200"/>
              <g class="lim"><path d="M100 13v17" stroke="#242A39" stroke-width="4" stroke-linecap="round"/></g>
              <g class="ndl"><path d="M100 100L100 40" stroke="#242A39" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="100" r="10" fill="#242A39"/><circle cx="100" cy="100" r="4" fill="#fff"/></g>
              <text x="6" y="110" font-size="22">🐢</text><text x="172" y="110" font-size="22">🐇</text>
            </svg>
            <div class="kmh"><b>0</b><small>km/h</small></div>
          </div>
          <button class="door" type="button" data-a="door" disabled>🚪 문</button>
        </div>
        <button class="pedal go" type="button" data-p="go" aria-label="가요: 꾹 누르고 있으면 빨라져요"><span class="ic"><svg viewBox="0 0 40 40"><path d="M13 8.5q0-3 2.6-1.5l16 10.2q2.4 1.6 0 3.2l-16 10.2Q13 32 13 29z" fill="#2FA36B"/></svg></span>가요</button>
      </div>`;
    document.body.appendChild(root);
    cv = root.querySelector('canvas.main'); cx2 = cv.getContext('2d');
    gl = root.querySelector('canvas.gl'); mir = root.querySelector('.mirror');
    load3D();
    side = root.querySelector('canvas.side'); sx2 = side.getContext('2d');
    mini = root.querySelector('canvas.mini'); mx2 = mini.getContext('2d');
    const q = s => root.querySelector(s);
    ui = {
      where: q('.where'), strip: q('.dstrip'), fill: q('.dstrip .fill'), msg: q('.dmsg'), cubie: q('.buddy .cb'),
      fade: q('.dfade'), fin: q('.dfin'), kmh: q('.gauge .kmh b'), val: q('.gauge .val'), ndl: q('.gauge .ndl'), lim: q('.gauge .lim'),
      guide: q('.guide'), gT: q('.guide .t'), gD: q('.guide .d'), nose: q('.guide .nose'), zone: q('.guide .zone'), flag: q('.guide .flag'),
      door: q('[data-a="door"]'), help: q('[data-a="help"]'), go: q('[data-p="go"]'), stop: q('[data-p="stop"]'),
    };
    const zx = aimX(OK_STOP), zx2 = aimX(-OK_STOP);
    ui.zone.style.left = zx + '%'; ui.zone.style.width = (zx2 - zx) + '%';
    ui.flag.style.left = aimX(0) + '%';

    // 꾹 누르는 버튼(손 떼면 멈춤)
    root.querySelectorAll('.pedal').forEach(b => {
      const k = b.dataset.p;
      const on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ } hold(k, true); };
      const off = () => hold(k, false);
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', e => e.preventDefault());
      b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hold(k, true); } });
      b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') hold(k, false); });
    });
    root.addEventListener('click', e => {
      const v = e.target.closest('[data-v]'); if (v) { setView(v.dataset.v); return; }
      const b = e.target.closest('[data-a]'); if (!b || !S) return;
      const a = b.dataset.a;
      if (a === 'exit') close();
      else if (a === 'help') { S.help = !S.help; localStorage.setItem('nblocks.driveHelp', S.help ? '1' : '0'); NB.sfx.tap(); say(S.help ? '도우미가 깃발에 딱 맞춰 세워 줄게요.' : '도우미 없이 혼자 맞춰 세워 봐요!'); paintUI(true); }
      else if (a === 'door') doorAct();
      else if (a === 'horn') horn();
      else if (a === 'again') { const o = opt; close(true); open(o); }
      else if (a === 'map') close();
    });
    mini.addEventListener('click', () => setView('map'));
    mini.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setView('map'); } });
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    document.addEventListener('visibilitychange', () => { if (document.hidden && S) { hold('go', false); hold('stop', false); hum(0); } });
  }
  // 3D 화면 불러오기(안 되면 그림 화면 그대로)
  function load3D() {
    const sc = document.createElement('script'); sc.src = D3SRC; sc.async = true;
    sc.onload = () => { if (!window.NBDrive3D) return; window.NBDrive3D.init(gl).then(ok => { has3D = !!ok; }).catch(() => { has3D = false; }); };
    document.head.appendChild(sc);
  }
  function mkWorld(list) {
    const L = leg();
    return {
      id: ++WID, env: S.env, lc: opt.LN[L.l].c, lineKo: lineKo(L.l),
      halls: list.map(({ at, plat }) => { const i = L.st.indexOf(plat.s); return { at, side: plat.side, people: plat.people, st: plat.s, name: S.ST[plat.s].name, next: i >= 0 && i < L.st.length - 1 ? S.ST[L.st[i + 1]].name : '' }; }),
    };
  }
  function setView(v) {
    view = v; localStorage.setItem('nblocks.driveView', v);
    root.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    mini.hidden = v === 'map';
    if (S) { NB.sfx.tap(); paintUI(true); }
  }
  function onKey(e) {
    if (!S || !root || root.hidden) return;
    const down = e.type === 'keydown';
    if (['ArrowUp', 'ArrowRight', 'w', 'd'].includes(e.key)) { e.preventDefault(); if (!e.repeat || !down) hold('go', down); }
    else if (['ArrowDown', 'ArrowLeft', 's', 'a'].includes(e.key)) { e.preventDefault(); if (!e.repeat || !down) hold('stop', down); }
    else if (down && !e.repeat && (e.key === 'Enter' || e.key === 'o')) { if (!(e.target.closest && e.target.closest('button,[role=button]'))) { e.preventDefault(); doorAct(); } }
    else if (down && !e.repeat && e.key === 'h') horn();
    else if (down && !e.repeat && e.key === 'v') setView(VIEWS[(VIEWS.findIndex(x => x[0] === view) + 1) % VIEWS.length][0]);
    else if (down && e.key === 'Escape') close();
  }

  /* ================= 소리: 달리는 웅웅 소리(속도에 따라), 경적 ================= */
  function ac() {
    if (isMuted()) return null;
    try {
      if (!audio) {
        const c = new (window.AudioContext || window.webkitAudioContext)();
        const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o2.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
        o.connect(f); o2.connect(f); f.connect(g).connect(c.destination); o.start(); o2.start();
        audio = { c, o, o2, g };
      }
      if (audio.c.state === 'suspended') audio.c.resume();
      return audio;
    } catch (e) { return null; }
  }
  function hum(v) {
    if (!audio) return;
    const t = audio.c.currentTime, k = clamp(v / VMAX, 0, 1);
    audio.o.frequency.setTargetAtTime(55 + k * 150, t, 0.15);
    audio.o2.frequency.setTargetAtTime(110 + k * 300, t, 0.15);
    audio.g.gain.setTargetAtTime(isMuted() || !root || root.hidden ? 0 : (v > 0.05 ? 0.012 + k * 0.03 : 0), t, 0.2);
  }
  function horn() {
    const A = ac(); if (!A) return;
    const c = A.c, t = c.currentTime;
    [[392, 0], [330, 0.28]].forEach(([fq, w]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'square'; o.frequency.value = fq;
      g.gain.setValueAtTime(0.0001, t + w); g.gain.exponentialRampToValueAtTime(0.05, t + w + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + w + 0.26);
      o.connect(g).connect(c.destination); o.start(t + w); o.stop(t + w + 0.3);
    });
    if (S) NB.hop(ui.cubie);
  }
  const say = t => NB.say(t);

  /* ================= 운행 상태 ================= */
  function open(o) {
    opt = o;
    if (!root) build();
    const legs = o.route.legs.map(g => ({ l: g.l, st: [...g.st] }));
    S = {
      legs, li: 0, si: 0, pos: 0, v: 0, segLen: 0, env: 'tunnel',
      phase: 'station', door: 'open', doorT: 1, board: null, opened: false,
      go: false, stop: false, help: localStorage.getItem('nblocks.driveHelp') !== '0',
      t: 0, last: performance.now(), said: {}, msgUntil: 0, perfect: 0, grades: [], auto: false, backing: false,
      total: legs.reduce((a, g) => a + g.st.length - 1, 0), done: 0, finished: false, ST: o.ST,
    };
    setSeg();
    S.platBack = mkStation(curSt());
    S.platNext = mkStation(nextSt());
    S.wOff = 0; S.stopOff = 0; S.world = mkWorld([{ at: 0, plat: S.platBack }]);
    root.hidden = false; root.style.setProperty('--lc', o.LN[legs[0].l].c);
    ui.fin.hidden = true; ui.fade.classList.remove('on');
    ui.go.classList.remove('on'); ui.stop.classList.remove('on');
    document.body.style.overflow = 'hidden';
    setView(view);
    startBoard(false);
    lastUI = '';
    paintUI(true);
    NB.speak([{ text: `${yeok(curSt())}이에요. 손님이 타고 있어요.` }, { text: '다 타면 노란 문 닫기 버튼을 눌러요.' }]);
    msg('손님이 타고 있어요. 기다려요 🙂', '', 4000);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function close(silent) {
    if (!S) return;
    const at = curSt(), fin = S.finished;
    cancelAnimationFrame(raf); raf = 0;
    hum(0);
    root.hidden = true; document.body.style.overflow = '';
    if ('speechSynthesis' in window && !silent) speechSynthesis.cancel();
    S = null;
    if (!silent && opt.onExit) opt.onExit(at, fin);
  }
  const leg = () => S.legs[S.li];
  const curSt = () => leg().st[S.si];
  const nextSt = () => leg().st[Math.min(S.si + 1, leg().st.length - 1)];
  const isLast = () => S.li === S.legs.length - 1 && S.si === leg().st.length - 1;
  const isTransfer = () => S.li < S.legs.length - 1 && S.si === leg().st.length - 1;
  const yeok = s => { const n = S.ST[s].name; return n.endsWith('역') ? n : n + '역'; };
  const lineKo = l => opt.LN[l].ko;
  const lineRGB = () => hex(opt.LN[leg().l].c);
  function setSeg() {
    const a = S.ST[curSt()], b = S.ST[nextSt()];
    // 실제 거리를 줄여서 한 구간이 30초 안팎으로
    S.segLen = clamp(hav(a, b) * 0.4, 300, 650);
    const L = opt.LN[leg().l];
    S.env = OPEN_LINES.test(L.s) || OPEN_LINES.test(L.ko) ? 'open' : 'tunnel';
    S.said = {};
  }
  function mkStation(s) {
    const r = rng(s * 7 + 3), people = [];
    const n = 10 + Math.floor(r() * 8);
    for (let k = 0; k < n; k++) people.push({ z: -PLAT + 10 + r() * (PLAT - 4), x: 2.9 + r() * 3.6, dep: r(), h: 1.15 + r() * 0.6, c: PEOPLE[Math.floor(r() * PEOPLE.length)], c2: PEOPLE[Math.floor(r() * PEOPLE.length)] });
    return { s, side: S.ST[s].i % 2 ? 1 : -1, people };
  }
  // 출발할 수 있나: 문 닫힘 + (처음 역이거나, 이 역에서 문을 한 번 열었음)
  const canGo = () => S.phase === 'station' && !S.finished && S.door === 'closed' && !S.board && (S.done === 0 || S.opened) && S.si < leg().st.length - 1;

  function hold(k, on) {
    if (!S) return;
    if (on) ac();
    if (S[k] === on) return;
    S[k] = on;
    ui[k].classList.toggle('on', on);
    if (on && k === 'go' && S.phase === 'station' && !S.finished) {
      if (S.door !== 'closed') { msg('문을 먼저 닫아요! 🚪', 'warn'); NB.sfx.soft(); shake(ui.door); }
      else if (!canGo()) { msg('문을 열어 손님을 태워요! 🚪', 'warn'); NB.sfx.soft(); shake(ui.door); }
      else depart();
    }
    paintUI();
  }
  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 650); }
  function msg(t, kind = '', ms = 2600) {
    ui.msg.textContent = t; ui.msg.className = 'dmsg' + (kind ? ' ' + kind : '');
    S.msgUntil = performance.now() + ms;
  }

  function depart() {
    if (!canGo()) return;
    setSeg();
    S.platNext = mkStation(nextSt());
    S.world = mkWorld([{ at: -(S.stopOff || 0), plat: S.platBack }, { at: S.segLen, plat: S.platNext }]); S.wOff = 0;
    S.phase = 'run'; S.pos = 0; S.v = 0; S.opened = false;
    NB.speak(`다음 역은 ${yeok(nextSt())}입니다.`);
    msg(`출발! 다음 역은 ${S.ST[nextSt()].name}`, '', 2400);
    paintUI(true);
  }
  function arrive(d) {
    S.wOff = S.pos; S.stopOff = S.pos - S.segLen;
    S.phase = 'station'; S.v = 0; S.door = 'closed'; S.doorT = 0; S.opened = false; S.board = null; S.backing = false;
    S.si++; S.done++;
    S.platBack = S.platNext;
    S.pos = 0;
    const ad = Math.abs(d);
    let g = 'ok';
    if (ad <= 1.2) { g = 'perfect'; S.perfect++; } else if (ad <= 3.5) g = 'good';
    S.grades.push(g);
    const sideKo = S.platBack.side > 0 ? '오른쪽' : '왼쪽';
    if (g === 'perfect') { NB.sfx.win(); msg('딱 맞춰 섰어요! ⭐ 노란 문 열기를 눌러요', 'good', 4000); NB.hop(ui.cubie); }
    else if (g === 'good') { NB.sfx.chime(); msg('잘 맞춰 섰어요! 👍 문을 열어요', 'good', 4000); }
    else { NB.sfx.chime(); msg(`${S.ST[curSt()].name}역에 섰어요. 문을 열어요`, '', 4000); }
    NB.speak([{ text: g === 'perfect' ? '딱 맞춰 섰어요!' : g === 'good' ? '잘 섰어요!' : '멈췄어요.' }, { text: `${yeok(curSt())}입니다. ${sideKo} 문을 열어요.` }]);
    paintUI(true);
  }
  function doorAct() {
    if (!S || S.phase !== 'station' || S.finished) return;
    if (S.door === 'closed') {
      if (S.done === 0 || S.opened) return;       // 이 역에서는 이미 손님을 태웠어요
      S.opened = true; S.door = 'opening'; NB.sfx.chime(); startBoard(true);
      msg('문이 열려요. 손님이 내리고 타요 🙂', '', 3000);
    } else if (S.door === 'open') {
      if (S.board && !S.board.done) { msg('아직 손님이 타고 있어요. 조금만 기다려요', 'warn', 1800); NB.sfx.soft(); return; }
      if (isTransfer()) { transfer(); return; }
      S.door = 'closing'; NB.sfx.down();
      NB.speak('문이 닫힙니다.');
    }
    paintUI(true);
  }
  function transfer() {
    const nl = S.legs[S.li + 1].l;
    ui.fade.style.setProperty('--lc', opt.LN[nl].c);
    ui.fade.innerHTML = `<div style="font-size:54px">🔁</div><div>${lineKo(nl)}<br>갈아타요!</div>`;
    ui.fade.classList.add('on');
    NB.sfx.boing();
    NB.speak(`${lineKo(nl)}으로 갈아타요!`);
    setTimeout(() => {
      if (!S) return;
      S.li++; S.si = 0; S.pos = 0; S.v = 0;
      root.style.setProperty('--lc', opt.LN[nl].c);
      setSeg();
      S.platBack = mkStation(curSt()); S.platNext = mkStation(nextSt());
      S.wOff = 0; S.stopOff = 0; S.world = mkWorld([{ at: 0, plat: S.platBack }]);
      S.door = 'open'; S.doorT = 1; S.opened = true; startBoard(false);
      ui.fade.classList.remove('on');
      msg('손님이 타고 있어요. 기다려요 🙂', '', 3000);
      paintUI(true);
    }, 1500);
  }
  function finish() {
    S.finished = true;
    const stars = 2 + Math.min(3, S.perfect);
    const used = [...new Set(S.legs.map(g => g.l))];
    if (opt.onFinish) opt.onFinish({ lines: used, n: S.done, perfect: S.perfect });
    NB.stat('subway.drive');
    NB.confetti(120); NB.hop(ui.cubie);
    NB.speak([{ text: `${yeok(curSt())}에 도착했어요!` }, { text: `운전을 정말 잘했어요. ${NB.praise()}` }]);
    ui.fin.innerHTML = `<div class="card"><h3>🎉 ${S.ST[curSt()].name}역 도착!</h3>
      <p>정거장 <b>${S.done}</b>개를 운전했어요</p>
      <div class="stars" aria-label="딱 맞춘 정차 ${S.perfect}번">${S.grades.map(g => g === 'perfect' ? '⭐' : g === 'good' ? '👍' : '🙂').join('')}</div>
      <p>${S.perfect ? `깃발에 딱 맞춘 정차 <b>${S.perfect}</b>번!` : '다음엔 깃발에 딱 맞춰 볼까요?'}</p>
      <div class="row"><button class="btn" type="button" data-a="again">${NB.icon('again')}다시 운전</button><button class="btn primary" type="button" data-a="map">지도로</button></div></div>`;
    ui.fin.hidden = false;
    setTimeout(() => { NB.addStars(stars, '운전 잘했어요'); NB.giftSticker(0.35); }, 900);
    paintUI(true);
  }

  /* ================= 손님 타고 내리기 ================= */
  function startBoard(withOff) {
    const r = rng(curSt() * 13 + S.done * 7 + S.li);
    const ppl = [];
    const nOff = withOff ? 1 + Math.floor(r() * 4) : 0, nOn = isLast() ? 0 : 2 + Math.floor(r() * 5);
    for (let k = 0; k < nOff; k++) ppl.push({ k: 'off', di: (k * 3 + 1) % 6, t: -k * 0.45 - 0.2, c: PEOPLE[Math.floor(r() * 8)], c2: PEOPLE[Math.floor(r() * 8)], h: 0.85 + r() * 0.3, dir: r() < 0.5 ? -1 : 1 });
    for (let k = 0; k < nOn; k++) ppl.push({ k: 'on', di: (k * 5 + 2) % 6, t: -k * 0.5 - 0.4 - nOff * 0.2, c: PEOPLE[Math.floor(r() * 8)], c2: PEOPLE[Math.floor(r() * 8)], h: 0.85 + r() * 0.3, from: (r() < 0.5 ? -1 : 1) * (0.12 + r() * 0.16) });
    S.board = { ppl, done: false, nOn, nOff };
  }
  function stepBoard(dt) {
    const B = S.board; if (!B) return;
    if (S.door === 'opening') { S.doorT = Math.min(1, S.doorT + dt / 0.9); if (S.doorT >= 1) { S.door = 'open'; paintUI(true); } }
    if (S.door === 'closing') {
      S.doorT = Math.max(0, S.doorT - dt / 0.9);
      if (S.doorT <= 0) {
        S.door = 'closed'; S.board = null;
        NB.sfx.tap();
        if (!S.finished) { msg('출발 준비 끝! 초록 가요를 꾹 눌러요 ▶', 'good', 4000); say('출발 준비 끝! 초록 가요 버튼을 꾹 눌러요.'); }
        paintUI(true);
        return;
      }
    }
    if (S.door === 'open' && !B.done) {
      let all = true;
      B.ppl.forEach(p => { p.t += dt / 1.3; if (p.t < 1) all = false; });
      if (all) {
        B.done = true;
        if (isLast()) { finish(); return; }
        if (isTransfer()) { msg(`여기서 ${lineKo(S.legs[S.li + 1].l)}으로 갈아타요! 하얀 버튼을 눌러요 🔁`, 'good', 5000); say(`여기서 ${lineKo(S.legs[S.li + 1].l)}으로 갈아타요. 하얀 갈아타기 버튼을 눌러요.`); }
        else { msg('다 탔어요! 노란 문 닫기를 눌러요 🚪', 'good', 5000); say('다 탔어요! 노란 문 닫기 버튼을 눌러요.'); }
        paintUI(true);
      }
    }
  }

  /* ================= 한 칸씩 움직이기 ================= */
  function loop(now) {
    if (!S) return;
    const dt = Math.min(0.05, (now - S.last) / 1000); S.last = now; S.t += dt;
    step(dt);
    if (!S) return;
    stepBoard(dt);
    if (!S) return;
    const use3D = has3D && view !== 'map';
    const sideLike = view === 'car' || view === 'win' || view === 'out';
    side.hidden = use3D || !(!sideLike && S.phase === 'station' && S.board);
    if (gl.hidden === use3D) gl.hidden = !use3D;
    if (cv.hidden !== use3D) cv.hidden = use3D;
    const wantMir = use3D && view === 'cab';
    if (mir.hidden === wantMir) mir.hidden = !wantMir;
    size();
    if (use3D) render3D(wantMir);
    else if (view === 'map') drawMap(cx2, cv.width, cv.height, true);
    else if (sideLike) drawSideView(cx2, cv.width, cv.height);
    else drawCab(cx2, cv.width, cv.height);
    if (!mini.hidden) drawMap(mx2, mini.width, mini.height, false);
    if (!side.hidden) drawInset();
    paintUI();
    if (S.msgUntil && now > S.msgUntil) { ui.msg.textContent = ''; S.msgUntil = 0; }
    hum(S.v);
    raf = requestAnimationFrame(loop);
  }
  // 역까지 남은 거리에 따라 권장 속도(이보다 빠르면 '너무 빨라요')
  const limitAt = d => d > 320 ? VMAX : Math.min(VMAX, Math.sqrt(2 * 1.05 * Math.max(0, d)) + 1.6);
  function step(dt) {
    if (S.phase !== 'run') return;
    const d = S.segLen - S.pos;
    let a;
    S.auto = false;
    if (S.backing) {                                // 지나친 만큼 살짝 뒤로
      S.pos = Math.max(S.segLen, S.pos - 1.4 * dt);
      if (S.pos <= S.segLen + 0.01) { S.backing = false; arrive(0.9 + Math.random() * 1.5); }
      return;
    }
    if (S.go && !S.stop) a = S.v < VMAX ? ACC * (1 - 0.55 * S.v / VMAX) : 0;
    else if (S.stop) {
      if (S.help && d > 0 && d < 260) {             // 도우미: 멈춰를 누르면 깃발에 딱 맞게 살살
        const need = S.v * S.v / (2 * Math.max(0.05, d));
        a = -Math.max(need, S.v > 1.5 ? 0.25 : 0);
        if (d > 25 && need < 0.35) a = -0.35 * Math.min(1, S.v);
      } else a = -BRK;
    } else a = -DRAG * Math.min(1, S.v + 0.2);
    if (S.help && d > 0 && d < 300) {
      const need = S.v * S.v / (2 * Math.max(0.05, d));
      if (need > 1.05) { a = Math.min(a, -need); S.auto = !S.stop; }
    } else if (!S.help && d > -5 && S.v > limitAt(d) + 2.2) {
      a = Math.min(a, -BRK * 1.3); S.auto = true;
      if (!S.said.fast) { S.said.fast = 1; msg('너무 빨라요! 빨간 멈춰를 꾹 ✋', 'warn', 2600); say('너무 빨라요! 멈춰 버튼을 눌러요.'); }
    }
    S.v = clamp(S.v + a * dt, 0, VMAX);
    S.pos += S.v * dt;
    const d2 = S.segLen - S.pos;
    if (S.help && d2 <= 0.25) { S.v = 0; arrive(Math.max(-0.25, d2)); return; }
    if (S.v < 0.15 && !S.go) {
      if (Math.abs(d2) <= OK_STOP) { S.v = 0; arrive(d2); return; }
      if (d2 < -OK_STOP) { S.v = 0; S.backing = true; msg('조금 지나쳤어요! 뒤로 살짝 갈게요 ↩', 'warn', 3000); say('조금 지나쳤어요. 뒤로 살짝 갈게요.'); return; }
    }
    // 안내 방송·힌트
    if (d2 < 420 && !S.said.near) { S.said.near = 1; NB.speak(`곧 ${yeok(nextSt())}에 도착해요.`); msg(`곧 ${S.ST[nextSt()].name}역! 🚩 깃발에 맞춰 멈춰요`, '', 3400); }
    if (d2 < 150 && !S.said.brake && !S.help && !S.stop) { S.said.brake = 1; msg('이제 빨간 멈춰를 꾹 눌러요 ✋', 'warn', 3000); }
    if (S.v === 0 && !S.go && d2 > OK_STOP && performance.now() > S.msgUntil) msg(d2 < 60 ? '조금만 더 가요! 초록 가요를 살짝 ▶' : '초록 가요를 꾹 눌러요 ▶', '', 1500);
  }

  function render3D(wantMir) {
    const L = leg(), pl = S.phase === 'run' ? S.platNext : S.platBack;
    let mr = null;
    if (wantMir) {
      const a = gl.getBoundingClientRect(), b = mir.getBoundingClientRect();
      mr = { x: Math.round(b.left - a.left), y: Math.round(b.top - a.top), w: Math.round(b.width), h: Math.round(b.height) };
    }
    window.NBDrive3D.frame({
      w: gl.clientWidth, h: gl.clientHeight, dpr: window.devicePixelRatio || 1, view, world: S.world,
      front: S.wOff + frontPos(), v: S.v, t: S.t, doorT: S.doorT, side: pl.side, nextSide: S.platNext.side, phase: S.phase,
      board: S.board, DOORS, lc: opt.LN[L.l].c, line: lineKo(L.l), cur: S.ST[curSt()].name, next: S.ST[nextSt()].name,
      dest: S.ST[L.st[L.st.length - 1]].name, remain: S.phase === 'run' ? S.segLen - S.pos : 0, seg: S.segLen,
      help: S.help, go: S.go, stop: S.stop, mirror: mr,
    });
  }

  /* ================= 크기 ================= */
  let DPR = 1;
  function size() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [cv, mini, side]) {
      if (c === cv && cv.hidden) continue;
      if (c.hidden) continue;
      const w = Math.max(10, Math.round(c.clientWidth * DPR)), h = Math.max(10, Math.round(c.clientHeight * DPR));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    }
  }
  // 지금 보이는 역 두 곳: 뒤(지금·출발 역, 위치 0) / 앞(다음 역, 위치 segLen)
  function frontPos() { return S.phase === 'run' ? S.pos : 0; }
  function halls() {
    const out = [{ plat: S.platBack, at: 0, cur: S.phase === 'station' }];
    if (S.phase === 'run') out.push({ plat: S.platNext, at: S.segLen, cur: false });
    return out;
  }
  function cloud(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.arc(x + r, y + r * 0.2, r * 0.8, 0, 7); c.arc(x - r, y + r * 0.25, r * 0.7, 0, 7); c.fill(); }
  function drawPerson(c, x, y, s, h, col, col2, a = 1, bob = 0) {
    if (a <= 0 || s * h < 3) return;
    c.save(); c.globalAlpha = a;
    const bh = h * 0.62 * s, bw = 0.5 * s, hr = 0.22 * s;
    c.fillStyle = col; rr(c, x - bw / 2, y - bh + bob, bw, bh, bw * 0.4); c.fill();
    c.fillStyle = '#FCE2C8'; c.beginPath(); c.arc(x, y - bh - hr * 0.8 + bob, hr, 0, 7); c.fill();
    c.fillStyle = col2; c.beginPath(); c.arc(x, y - bh - hr * 0.95 + bob, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    if (hr > 5) { c.fillStyle = '#242A39'; c.beginPath(); c.arc(x - hr * 0.35, y - bh - hr * 0.7 + bob, hr * 0.13, 0, 7); c.arc(x + hr * 0.35, y - bh - hr * 0.7 + bob, hr * 0.13, 0, 7); c.fill(); }
    c.restore();
  }

  /* ================= 앞 보기: 기관실 앞창 ================= */
  // 굴 단면(아치): 바닥 왼쪽 → 벽 → 둥근 천장 → 벽 → 바닥 오른쪽
  const ARCH = [[-2.9, -0.2], [-2.9, 2.5], [-2.7, 3.5], [-2.15, 4.25], [-1.2, 4.7], [0, 4.85], [1.2, 4.7], [2.15, 4.25], [2.7, 3.5], [2.9, 2.5], [2.9, -0.2]];
  const HALL = [[-8.4, -0.2], [-8.4, 5.6], [8.4, 5.6], [8.4, -0.2]];
  function drawCab(c, W, H) {
    const lc = lineRGB(), cam = frontPos(), open = S.env === 'open';
    const f = Math.min(W * 0.62, H * 1.05), cx = W / 2;
    const bob = reduced() ? 0 : Math.sin(S.t * 9) * S.v * 0.04 * DPR + (S.v > 0.5 ? Math.sin(S.t * 31) * 0.4 * DPR : 0);
    const hy = H * 0.46 + bob, camH = 2.5;
    const P = (X, Y, z) => [cx + X * f / z, hy + (camH - Y) * f / z];
    const HL = halls().map(h => ({ ...h, z1: h.at - PLAT - 12 - cam, z2: h.at + 14 - cam }));
    const inHall = z => HL.find(h => z >= h.z1 && z <= h.z2);
    const fog = open ? [214, 232, 246] : [16, 20, 30];
    const fk = z => Math.pow(clamp(z / ZF, 0, 1), 0.6);
    const quad = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };

    // 바탕
    if (open) {
      const g = c.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, '#7FC1F0'); g.addColorStop(1, '#E2F2FC');
      c.fillStyle = g; c.fillRect(0, 0, W, hy + 1);
      c.fillStyle = 'rgb(255 255 255/.92)';
      for (let k = 0; k < 5; k++) { const x = ((k * 0.27 + S.t * 0.004 + k * k * 0.07) % 1.2 - 0.1) * W, y = hy * (0.16 + (k % 3) * 0.13); cloud(c, x, y, W * 0.045 * (1 + (k % 2) * 0.5)); }
      c.fillStyle = '#B9DDB0'; c.beginPath(); c.moveTo(0, hy);
      for (let x = 0; x <= W; x += W / 24) c.lineTo(x, hy - H * (0.05 + 0.03 * Math.sin(x / W * 9 + leg().l)));
      c.lineTo(W, hy); c.fill();
      const r = rng(leg().l * 31 + 7), BLD = [[247, 214, 190], [204, 222, 247], [250, 233, 196], [214, 236, 222], [236, 220, 244]];
      for (let k = 0; k < 24; k++) {
        const x = (k / 24) * W * 1.1 - W * 0.05, w = W * (0.03 + r() * 0.035), h = H * (0.05 + r() * 0.13);
        if (Math.abs(x + w / 2 - cx) < W * 0.06) continue;
        c.fillStyle = mix(BLD[k % 5], fog, 0.25); rr(c, x, hy - h, w, h + 2, 3 * DPR); c.fill();
        c.fillStyle = 'rgb(255 255 255/.55)';
        for (let yy = hy - h + 6 * DPR; yy < hy - 6 * DPR; yy += 9 * DPR) c.fillRect(x + w * 0.2, yy, w * 0.6, 2.5 * DPR);
      }
      const gg = c.createLinearGradient(0, hy, 0, H); gg.addColorStop(0, '#A8D49A'); gg.addColorStop(1, '#7DBF6E');
      c.fillStyle = gg; c.fillRect(0, hy, W, H - hy);
    } else {
      c.fillStyle = rgb(fog); c.fillRect(0, 0, W, H);
    }

    // 굴·역 마디(먼 곳 → 가까운 곳)
    const STEP = 6, z0 = Math.ceil((cam + ZN) / STEP) * STEP - cam, slices = [];
    for (let z = z0 + Math.floor((ZF - z0) / STEP) * STEP; z >= ZN - STEP; z -= STEP) slices.push(z);
    if (!open) {
      slices.forEach(z => {
        const za = Math.max(ZN, z), zb = Math.min(ZF, z + STEP); if (zb <= za) return;
        const h = inHall(za + 0.01), k = fk(za), ring = Math.round((z + cam) / STEP) % 2;
        const sec = h ? HALL : ARCH;
        for (let i = 0; i < sec.length - 1; i++) {
          const [x1, y1] = sec[i], [x2, y2] = sec[i + 1];
          const up = (y1 + y2) / 2 > 4.4 || (h && i === 1);
          let base;
          if (h) base = up ? [214, 220, 230] : (ring ? [236, 239, 244] : [229, 233, 240]);
          else base = shade(up ? [70, 76, 92] : (ring ? [96, 102, 118] : [88, 94, 110]), x1 < 0 ? 0.1 : -0.04);  // 전조등이 왼쪽 벽을 더 밝혀요
          quad([P(x1, y1, za), P(x2, y2, za), P(x2, y2, zb), P(x1, y1, zb)], mix(base, fog, k * (h ? 0.7 : 1)));
        }
        const fl = h ? [60, 58, 64] : [52, 50, 56];
        quad([P(sec[0][0], -0.2, za), P(sec[sec.length - 1][0], -0.2, za), P(sec[sec.length - 1][0], -0.2, zb), P(sec[0][0], -0.2, zb)], mix(fl, fog, k));
        if (!h) {
          c.strokeStyle = mix([34, 36, 44], fog, k); c.lineWidth = Math.max(1, 0.05 * f / za);
          for (const y of [2.05, 2.3]) { const [x1, y1] = P(-2.88, y, za), [x2, y2] = P(-2.88, y, zb); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
          if (Math.round((z + cam) / STEP) % 3 === 0 && za > 7) {
            const [lx, ly] = P(2.75, 3.3, za), rad = Math.min(12 * DPR, Math.max(1.5, 0.2 * f / za));
            const gl = c.createRadialGradient(lx, ly, 0, lx, ly, rad * 5); gl.addColorStop(0, 'rgb(255 236 190/.85)'); gl.addColorStop(1, 'rgb(255 236 190/0)');
            c.fillStyle = gl; c.beginPath(); c.arc(lx, ly, rad * 5, 0, 7); c.fill();
            c.fillStyle = '#FFF4D6'; c.beginPath(); c.arc(lx, ly, rad, 0, 7); c.fill();
          }
        } else {
          for (const x of [-3.2, 3.2]) quad([P(x - 0.3, 5.58, za + 0.6), P(x + 0.3, 5.58, za + 0.6), P(x + 0.3, 5.58, zb - 0.6), P(x - 0.3, 5.58, zb - 0.6)], mix([255, 252, 236], fog, k * 0.5));
          for (const sx of [-1, 1]) {
            quad([P(sx * 8.38, 3.55, za), P(sx * 8.38, 4.0, za), P(sx * 8.38, 4.0, zb), P(sx * 8.38, 3.55, zb)], mix(lc, fog, k * 0.7));
            c.strokeStyle = mix([210, 214, 222], fog, k); c.lineWidth = Math.max(1, 0.03 * f / za);
            for (const y of [1.6, 2.6]) { const [x1, y1] = P(sx * 8.38, y, za), [x2, y2] = P(sx * 8.38, y, zb); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
          }
        }
        // 역 끝 벽(역 안에서 앞쪽 굴 입구를 볼 때)
        if (h && !inHall(zb + 0.01) && zb < ZF) {
          const ps = [P(-8.4, -0.2, zb), P(-8.4, 5.6, zb), P(8.4, 5.6, zb), P(8.4, -0.2, zb)], hole = ARCH.map(([x, y]) => P(x, y, zb));
          c.fillStyle = mix([226, 230, 238], fog, fk(zb) * 0.7); c.beginPath();
          ps.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
          hole.slice().reverse().forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath();
          c.fill('evenodd');
        }
      });
    } else {
      quad([P(-2.6, 0, ZN), P(2.6, 0, ZN), P(2.6, 0, ZF), P(-2.6, 0, ZF)], '#B3ADA4');
      const trees = [];
      for (let zw = Math.floor((cam + ZF) / 14) * 14; zw > cam + ZN; zw -= 14) {
        const r = rng(Math.floor(zw / 14) + 101), z = zw - cam;
        for (const sx of [-1, 1]) if (r() < 0.75 && !inHall(z)) trees.push({ x: sx * (6 + r() * 10), z, h: 3 + r() * 4, c: r() < 0.5 ? [86, 170, 104] : [118, 186, 98] });
      }
      trees.sort((a, b) => b.z - a.z).forEach(t => {
        const [x, y] = P(t.x, 0, t.z), s = f / t.z;
        c.fillStyle = mix([140, 104, 74], fog, fk(t.z)); c.fillRect(x - 0.15 * s, y - t.h * 0.45 * s, 0.3 * s, t.h * 0.45 * s);
        c.fillStyle = mix(t.c, fog, fk(t.z)); c.beginPath(); c.arc(x, y - t.h * 0.7 * s, t.h * 0.33 * s, 0, 7); c.fill();
        c.fillStyle = mix(shade(t.c, 0.18), fog, fk(t.z)); c.beginPath(); c.arc(x - t.h * 0.1 * s, y - t.h * 0.8 * s, t.h * 0.14 * s, 0, 7); c.fill();
      });
    }

    // 선로: 침목 → 레일(반짝)
    for (let zw = Math.floor((cam + 70) / 1.1) * 1.1; zw > cam + ZN; zw -= 1.1) {
      const z = zw - cam; if (z > 70) continue;
      quad([P(-1.25, 0.02, z), P(1.25, 0.02, z), P(1.25, 0.02, z + 0.28), P(-1.25, 0.02, z + 0.28)], mix(open ? [128, 110, 96] : [104, 98, 100], fog, fk(z)));
    }
    for (const sx of [-1, 1]) {
      const x = sx * 0.72;
      quad([P(x - 0.05, 0.16, ZN), P(x + 0.05, 0.16, ZN), P(x + 0.05, 0.16, ZF), P(x - 0.05, 0.16, ZF)], '#9EA4B0');
      quad([P(x - 0.015, 0.165, ZN), P(x + 0.02, 0.165, ZN), P(x + 0.02, 0.165, ZF), P(x - 0.015, 0.165, ZF)], '#F1F3F7');
    }
    if (open) {
      for (let zw = Math.floor((cam + ZF) / 45) * 45; zw > cam + ZN; zw -= 45) {
        const z = zw - cam;
        for (const sx of [-1, 1]) {
          const [x1, y1] = P(sx * 2.9, 0, z), [, y2] = P(sx * 2.9, 6.4, z), s = f / z;
          c.fillStyle = mix([110, 116, 128], fog, fk(z)); c.fillRect(x1 - 0.1 * s, y2, 0.2 * s, y1 - y2);
          const [ax] = P(0, 6, z); c.fillRect(Math.min(x1, ax), y2 + 0.2 * s, Math.abs(ax - x1), 0.12 * s);
        }
      }
      c.strokeStyle = '#59606E'; c.lineWidth = 1.2 * DPR;
      const [w1x, w1y] = P(0, 5.8, ZN), [w2x, w2y] = P(0, 5.8, ZF); c.beginPath(); c.moveTo(w1x, w1y); c.lineTo(w2x, w2y); c.stroke();
    }

    HL.slice().sort((a, b) => b.at - a.at).forEach(h => drawCabStation(c, h, cam, P, f, fog, fk, lc, quad));

    // 전조등 빛
    if (!open && S.phase === 'run') {
      c.save(); c.globalCompositeOperation = 'lighter';
      const [gx, gy] = P(0, 0, 9), gl = c.createRadialGradient(gx, gy, 0, gx, gy, W * 0.35);
      gl.addColorStop(0, 'rgb(255 240 200/.22)'); gl.addColorStop(1, 'rgb(255 240 200/0)');
      c.fillStyle = gl; c.fillRect(0, 0, W, H); c.restore();
    }
    // 빠를 때 바람 줄
    if (S.v > 8 && !reduced()) {
      c.strokeStyle = `rgb(255 255 255/${((S.v - 8) / 50).toFixed(3)})`; c.lineWidth = 2 * DPR;
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.3, r1 = (0.3 + ((S.t * 1.6 + k * 0.37) % 1) * 0.6) * W * 0.6; c.beginPath(); c.moveTo(cx + Math.cos(a) * r1, hy + Math.sin(a) * r1 * 0.6); c.lineTo(cx + Math.cos(a) * (r1 + 34 * DPR), hy + Math.sin(a) * (r1 + 34 * DPR) * 0.6); c.stroke(); }
    }
    // 가장자리 어둡게 + 열차 앞머리(계기판)
    const vg = c.createRadialGradient(cx, H * 0.45, Math.min(W, H) * 0.35, cx, H * 0.45, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgb(0 0 0/0)'); vg.addColorStop(1, 'rgb(0 0 0/.35)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    const dh = H * 0.1;
    c.fillStyle = '#2B3142'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - dh * 0.6); c.quadraticCurveTo(cx, H - dh * 1.6, W, H - dh * 0.6); c.lineTo(W, H); c.fill();
    c.fillStyle = rgb(lc); c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - dh * 0.35); c.quadraticCurveTo(cx, H - dh * 1.25, W, H - dh * 0.35); c.lineTo(W, H); c.fill();
    c.fillStyle = 'rgb(255 255 255/.25)'; rr(c, cx - W * 0.12, H - dh * 0.62, W * 0.24, 5 * DPR, 3 * DPR); c.fill();
  }
  function drawCabStation(c, h, cam, P, f, fog, fk, lc, quad) {
    const sd = h.plat.side, z1 = Math.max(ZN, h.at - PLAT - cam), z2 = Math.min(ZF, h.at + 12 - cam);
    if (z2 <= ZN || z1 >= ZF) return;
    const X0 = sd * 1.55, X1 = sd * 8.3, top = 1.05, zm = (z1 + z2) / 2;
    const col = (a, z) => mix(a, fog, fk(z) * 0.8);
    quad([P(X0, top, z1), P(X1, top, z1), P(X1, top, z2), P(X0, top, z2)], col([204, 207, 214], zm));
    quad([P(X0, -0.2, z1), P(X0, top, z1), P(X0, top, z2), P(X0, -0.2, z2)], col([128, 132, 144], zm));
    quad([P(X0, top + 0.01, z1), P(X0 + sd * 0.3, top + 0.01, z1), P(X0 + sd * 0.3, top + 0.01, z2), P(X0, top + 0.01, z2)], '#F2C14E');
    if (S.env === 'open') quad([P(X0 - sd * 0.3, 4.3, z1), P(X1, 4.3, z1), P(X1, 4.3, z2), P(X0 - sd * 0.3, 4.3, z2)], col([96, 108, 130], zm));
    // 사람·기둥(먼 것부터)
    const items = [];
    h.plat.people.forEach(p => { const zz = h.at + p.z - cam; if (zz > ZN + 1 && zz < ZF) items.push({ k: 'p', z: zz, p }); });
    for (let zw = h.at - PLAT + 6; zw < h.at + 4; zw += 14) { const z = zw - cam; if (z > ZN + 0.5 && z < ZF) items.push({ k: 'c', z }); }
    items.sort((a, b) => b.z - a.z).forEach(it => {
      if (it.k === 'p') {
        const p = it.p, [x, y] = P(sd * p.x, top, it.z);
        drawPerson(c, x, y, f / it.z, p.h, col(hex(p.c), it.z), col(hex(p.c2), it.z));
      } else if (S.env !== 'open') {
        const X = sd * 5.2, z = it.z;
        quad([P(X - sd * 0.45, top, z), P(X - sd * 0.45, 5.6, z), P(X - sd * 0.45, 5.6, z + 0.9), P(X - sd * 0.45, top, z + 0.9)], col([196, 202, 212], z));
        quad([P(X - 0.45, top, z), P(X + 0.45, top, z), P(X + 0.45, 5.6, z), P(X - 0.45, 5.6, z)], col([238, 241, 246], z));
        quad([P(X - 0.45, 3.55, z), P(X + 0.45, 3.55, z), P(X + 0.45, 4.0, z), P(X - 0.45, 4.0, z)], col(lc, z));
      }
    });
    // 안전문(유리 + 노선색 띠 + 기둥)
    const GX = sd * 1.78;
    c.fillStyle = 'rgb(200 225 245/.26)';
    c.beginPath(); [P(GX, top, z1), P(GX, 3.1, z1), P(GX, 3.1, z2), P(GX, top, z2)].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill();
    quad([P(GX, 2.75, z1), P(GX, 3.15, z1), P(GX, 3.15, z2), P(GX, 2.75, z2)], col(lc, zm));
    for (let zw = h.at - PLAT; zw <= h.at + 10; zw += 4.2) {
      const z = zw - cam; if (z < ZN || z > ZF) continue;
      const [x, ya] = P(GX, top, z), [, yb] = P(GX, 3.1, z), s = f / z;
      c.fillStyle = col([120, 128, 142], z); c.fillRect(x - 0.05 * s, yb, Math.max(1, 0.1 * s), ya - yb);
    }
    // 역 이름판
    for (const off of [-48, -130]) {
      const z = h.at + off - cam; if (z < 16 || z > 150) continue;
      const s = f / z, [x, y] = P(sd * 3.4, 4.6, z), w = 3.6 * s, hh = 0.9 * s;
      if (hh < 6) continue;
      c.fillStyle = col([120, 128, 142], z); c.fillRect(x - w * 0.3, y - 0.5 * s, 0.05 * s + 1, 0.5 * s); c.fillRect(x + w * 0.3, y - 0.5 * s, 0.05 * s + 1, 0.5 * s);
      c.fillStyle = '#fff'; rr(c, x - w / 2, y, w, hh, hh * 0.2); c.fill();
      c.fillStyle = rgb(lc); c.beginPath(); c.arc(x - w / 2 + hh * 0.5, y + hh / 2, hh * 0.3, 0, 7); c.fill();
      c.fillStyle = '#242A39'; c.font = FONT(hh * 0.52); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(S.ST[h.plat.s].name, x + hh * 0.35, y + hh * 0.52, w - hh * 1.2);
      c.textAlign = 'start';
    }
    // 정지 깃발: 바닥 띠 + 기둥 표지
    const z = h.at - cam;
    if (z > ZN && z < ZF) {
      quad([P(-1.2, 0.03, z - 0.25), P(1.2, 0.03, z - 0.25), P(1.2, 0.03, z + 0.25), P(-1.2, 0.03, z + 0.25)], '#F9C965');
      const s = f / z, [x, y] = P(sd * 1.45, 0, z), [, yt] = P(sd * 1.45, 2.4, z);
      c.fillStyle = '#5D6372'; c.fillRect(x - 0.05 * s, yt, Math.max(1.5, 0.1 * s), y - yt);
      const R = 0.45 * s;
      c.fillStyle = '#EC8A67'; c.beginPath(); c.arc(x, yt, R, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, 0.07 * s); c.stroke();
      if (R > 9) { c.fillStyle = '#fff'; c.font = FONT(R * 0.7); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('멈춤', x, yt + R * 0.05); c.textAlign = 'start'; }
    }
  }

  /* ================= 옆 보기: 열차 바깥 모습 ================= */
  function drawSideView(c, W, H) {
    const lc = lineRGB(), front = frontPos(), open = S.env === 'open';
    const m = Math.min(W / 18, H / 9.5);           // 1m = m 픽셀
    const fx = W * 0.76, ry = H * 0.7;             // 열차 앞머리 x, 레일 높이 y
    const X = z => fx + (z - front) * m;
    const HL = halls();
    const hallAt = h => [X(h.at - PLAT - 12), X(h.at + 14)];
    const platTop = ry - 1.0 * m;

    // 1) 바탕
    if (open) {
      const g = c.createLinearGradient(0, 0, 0, ry); g.addColorStop(0, '#7FC1F0'); g.addColorStop(1, '#E2F2FC');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgb(255 255 255/.9)';
      for (let k = 0; k < 4; k++) cloud(c, ((k * 0.3 - front * 0.0008 + S.t * 0.003) % 1.3 + 1.3) % 1.3 * W - W * 0.15, H * (0.12 + (k % 2) * 0.1), m * (1.3 + (k % 2)));
      c.fillStyle = '#B9DDB0'; c.beginPath(); c.moveTo(0, ry);
      for (let x = 0; x <= W + 10; x += 10 * DPR) c.lineTo(x, ry - m * (5 + 1.6 * Math.sin((x + front * m * 0.08) / (m * 9))));
      c.lineTo(W, ry); c.fill();
      const BLD = [[247, 214, 190], [204, 222, 247], [250, 233, 196], [214, 236, 222], [236, 220, 244]];
      const bw = 7 * m, off = front * m * 0.3;
      for (let i = Math.floor((off - W) / bw) - 1; i < Math.floor((off + W) / bw) + 2; i++) {
        const r = rng(i + 999), x = i * bw - off + W * 0.5, h = m * (4 + r() * 6), w = bw * (0.6 + r() * 0.3);
        if (r() < 0.2) continue;
        c.fillStyle = rgb(BLD[(i % 5 + 5) % 5]); rr(c, x, ry - 1.6 * m - h, w, h + 1.6 * m, 0.4 * m); c.fill();
        c.fillStyle = 'rgb(255 255 255/.6)';
        for (let yy = ry - 1.6 * m - h + 0.8 * m; yy < ry - 2.2 * m; yy += 1.3 * m) for (let xx = x + 0.6 * m; xx < x + w - 0.9 * m; xx += 1.4 * m) c.fillRect(xx, yy, 0.7 * m, 0.6 * m);
      }
      const tw = 9 * m, toff = front * m * 0.7;
      for (let i = Math.floor((toff - W) / tw) - 1; i < Math.floor((toff + W) / tw) + 2; i++) {
        const r = rng(i + 4321), x = i * tw - toff + W * 0.5 + r() * 3 * m; if (r() < 0.35) continue;
        const th = m * (2.5 + r() * 1.8);
        c.fillStyle = '#8C6A4E'; c.fillRect(x - 0.15 * m, ry - 1.4 * m - th * 0.5, 0.3 * m, th * 0.5);
        c.fillStyle = r() < 0.5 ? '#56AA68' : '#76BA62'; c.beginPath(); c.arc(x, ry - 1.4 * m - th * 0.65, th * 0.4, 0, 7); c.fill();
      }
      c.fillStyle = '#9ACB86'; c.fillRect(0, ry - 1.5 * m, W, H);
    } else {
      const g = c.createLinearGradient(0, 0, 0, ry); g.addColorStop(0, '#3A4156'); g.addColorStop(1, '#4E566C');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgb(0 0 0/.18)'; c.lineWidth = 2 * DPR;
      const js = 6 * m, jo = ((front * m * 0.9) % js + js) % js;
      for (let x = -jo; x < W + js; x += js) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, ry); c.stroke(); }
      c.strokeStyle = '#262B38'; c.lineWidth = 0.08 * m;
      for (const y of [ry - 5.2 * m, ry - 5.5 * m]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      const ls = 18 * m, lo = ((front * m * 0.9) % ls + ls) % ls;
      for (let x = -lo; x < W + ls; x += ls) {
        const y = ry - 6.2 * m, gl = c.createRadialGradient(x, y, 0, x, y, 2.4 * m);
        gl.addColorStop(0, 'rgb(255 236 190/.7)'); gl.addColorStop(1, 'rgb(255 236 190/0)');
        c.fillStyle = gl; c.beginPath(); c.arc(x, y, 2.4 * m, 0, 7); c.fill();
        c.fillStyle = '#FFF4D6'; rr(c, x - 0.5 * m, y - 0.15 * m, m, 0.3 * m, 0.15 * m); c.fill();
      }
      c.fillStyle = '#2E3240'; c.fillRect(0, ry - 0.3 * m, W, H);
    }
    // 역 뒤 벽(타일·노선 띠·이름판·천장 등)
    HL.forEach(h => {
      const [a, b] = hallAt(h); if (b < 0 || a > W) return;
      if (open) {
        c.fillStyle = '#5E6A82'; c.fillRect(a, ry - 7.4 * m, b - a, 0.5 * m);
        c.fillStyle = 'rgb(255 255 255/.15)'; c.fillRect(a, ry - 6.9 * m, b - a, 0.2 * m);
        c.fillStyle = '#7A8496'; for (let z = h.at - PLAT; z < h.at + 12; z += 12) { const x = X(z); if (x > a && x < b) c.fillRect(x - 0.15 * m, ry - 6.9 * m, 0.3 * m, 5.9 * m); }
      } else {
        c.fillStyle = '#E8ECF2'; c.fillRect(a, 0, b - a, ry);
        c.strokeStyle = 'rgb(0 0 0/.06)'; c.lineWidth = 1 * DPR;
        for (let y = ry - 0.8 * m; y > 0; y -= 0.8 * m) { c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); c.stroke(); }
        c.fillStyle = rgb(lc); c.fillRect(a, ry - 5.0 * m, b - a, 0.5 * m);
        c.fillStyle = '#FFFBEA';
        for (let z = h.at - PLAT; z < h.at + 12; z += 6) { const x = X(z); if (x > a - 2 * m && x < b) { rr(c, x, ry - 7.3 * m, 3.4 * m, 0.25 * m, 0.12 * m); c.fill(); } }
      }
      for (let z = h.at - 30; z > h.at - PLAT; z -= 50) {
        const x = X(z), bwid = 4.6 * m, bh = 1.15 * m, y = ry - (open ? 6.4 : 6.6) * m;
        if (x + bwid < 0 || x - bwid > W) continue;
        c.fillStyle = '#fff'; rr(c, x - bwid / 2, y, bwid, bh, 0.25 * m); c.fill();
        c.strokeStyle = 'rgb(0 0 0/.08)'; c.lineWidth = 2 * DPR; c.stroke();
        c.fillStyle = rgb(lc); c.beginPath(); c.arc(x - bwid / 2 + 0.62 * m, y + bh / 2, 0.36 * m, 0, 7); c.fill();
        c.fillStyle = '#242A39'; c.font = FONT(0.62 * m); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(S.ST[h.plat.s].name, x + 0.45 * m, y + bh * 0.54, bwid - 1.6 * m); c.textAlign = 'start';
      }
    });

    // 2) 선로
    c.fillStyle = open ? '#A8A096' : '#3A3E4A'; c.fillRect(0, ry, W, 0.5 * m);
    c.fillStyle = open ? '#7D6C5E' : '#2A2D36';
    const ss = 1 * m, so = ((front * m) % ss + ss) % ss;
    for (let x = -so; x < W + ss; x += ss) c.fillRect(x, ry + 0.12 * m, 0.45 * m, 0.22 * m);
    c.fillStyle = '#B8BEC9'; c.fillRect(0, ry - 0.05 * m, W, 0.14 * m);
    if (!HL.some(h => { const [a, b] = hallAt(h); return b > 0 && a < W; })) {
      c.fillStyle = open ? '#86BC72' : '#262A35'; c.fillRect(0, ry + 0.5 * m, W, H);
    }

    // 3) 열차
    drawTrainSide(c, W, m, fx, ry, lc, front, open);

    // 4) 승강장(앞쪽): 안전문 → 바닥 → 사람
    HL.forEach(h => {
      const [a, b] = hallAt(h); if (b < 0 || a > W) return;
      const dT = h.cur ? S.doorT : 0;
      const gTop = platTop - 2.2 * m;
      c.fillStyle = 'rgb(205 228 246/.22)'; c.fillRect(a, gTop, b - a, 2.2 * m);
      c.fillStyle = rgb(lc); c.fillRect(a, gTop - 0.32 * m, b - a, 0.32 * m);
      // 안전문 문 자리는 열차가 깃발에 섰을 때 열차 문 자리와 같아요
      for (let k = 0; k < 10; k++) for (const o of DOOR_OFF) {
        const x = X(h.at - k * CAR - o); if (x < -2 * m || x > W + 2 * m) continue;
        const half = 0.75 * m, op = dT * half;
        c.fillStyle = '#8A93A4'; c.fillRect(x - half - 0.12 * m, gTop, 0.12 * m, 2.2 * m); c.fillRect(x + half, gTop, 0.12 * m, 2.2 * m);
        if (dT > 0) { c.fillStyle = 'rgb(255 255 255/.28)'; c.fillRect(x - op, gTop + 0.1 * m, op * 2, 2.1 * m); }
      }
      const g2 = c.createLinearGradient(0, platTop, 0, H); g2.addColorStop(0, '#D3D7DF'); g2.addColorStop(1, '#BAC0CB');
      c.fillStyle = g2; c.fillRect(a, platTop, b - a, H - platTop);
      c.fillStyle = '#F2C14E'; c.fillRect(a, platTop + 0.08 * m, b - a, 0.26 * m);
      c.fillStyle = 'rgb(0 0 0/.12)'; c.fillRect(a, platTop, b - a, 0.06 * m);
      h.plat.people.forEach(p => { const x = X(h.at + p.z); if (x > -m && x < W + m) drawPerson(c, x, platTop + (0.9 + p.dep * 1.2) * m, m, p.h * 1.5, p.c, p.c2); });
      if (h.cur && S.board) drawBoardSide(c, X, m, platTop, front);
    });
    // 빠를 때 바람 줄
    if (S.v > 6 && !reduced()) {
      c.strokeStyle = `rgb(255 255 255/${Math.min(0.5, (S.v - 6) / 30).toFixed(3)})`; c.lineWidth = 2 * DPR;
      for (let k = 0; k < 8; k++) {
        const y = ry - (1 + (k * 0.77 % 1) * 4.5) * m, x = W - ((S.t * 900 * DPR + k * 260 * DPR) % (W * 1.4));
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (1.5 + S.v / 6) * m, y); c.stroke();
      }
    }
  }
  function drawTrainSide(c, W, m, fx, ry, lc, front, open) {
    const top = ry - 4.0 * m, bot = ry - 0.55 * m, hgt = bot - top;
    const dT = S.phase === 'station' ? S.doorT : 0;
    for (let k = 0; k < 10; k++) {
      const xr = fx - k * CAR * m, xl = xr - (CAR - 0.35) * m;
      if (xr < 0) break;
      if (xl > W) continue;
      const head = k === 0;
      // 몸통(앞머리는 둥글게)
      c.fillStyle = '#F3F5F8';
      c.beginPath();
      c.moveTo(xl + 0.5 * m, top);
      if (head) { c.lineTo(xr - 2.2 * m, top); c.quadraticCurveTo(xr - 0.2 * m, top + 0.1 * m, xr, top + hgt * 0.5); c.lineTo(xr, bot - 0.4 * m); c.quadraticCurveTo(xr, bot, xr - 0.4 * m, bot); }
      else { c.lineTo(xr - 0.5 * m, top); c.quadraticCurveTo(xr, top, xr, top + 0.5 * m); c.lineTo(xr, bot); }
      c.lineTo(xl, bot); c.lineTo(xl, top + 0.5 * m); c.quadraticCurveTo(xl, top, xl + 0.5 * m, top);
      c.closePath(); c.fill();
      c.save(); c.clip();
      c.fillStyle = 'rgb(0 0 0/.05)'; c.fillRect(xl, bot - 0.8 * m, xr - xl, 0.8 * m);
      c.fillStyle = rgb(lc); c.fillRect(xl, top + hgt * 0.66, xr - xl, 0.42 * m); c.fillRect(xl, top + 0.25 * m, xr - xl, 0.18 * m);
      // 창문(손님 머리)
      const r = rng(k * 17 + 5 + S.li);
      for (let w = 0; w < 3; w++) {
        const wc = xr - ((DOOR_OFF[w] + DOOR_OFF[w + 1]) / 2) * m;
        if (head && w === 0) continue;
        const ww = 2.6 * m, wh = 1.3 * m, wx = wc - ww / 2, wy = top + 0.75 * m;
        c.fillStyle = '#BFD6F2'; rr(c, wx, wy, ww, wh, 0.25 * m); c.fill();
        c.save(); rr(c, wx, wy, ww, wh, 0.25 * m); c.clip();
        for (let q = 0; q < 2; q++) if (r() < 0.65) {
          const px = wx + (0.7 + q * 1.2) * m;
          c.fillStyle = PEOPLE[Math.floor(r() * 8)]; c.beginPath(); c.arc(px, wy + wh, 0.42 * m, 0, 7); c.fill();
          c.fillStyle = '#FCE2C8'; c.beginPath(); c.arc(px, wy + wh - 0.6 * m, 0.26 * m, 0, 7); c.fill();
        }
        c.fillStyle = 'rgb(255 255 255/.35)'; c.fillRect(wx + 0.2 * m, wy + 0.1 * m, 0.2 * m, wh);
        c.restore();
      }
      // 문(지금 선 역에서는 열려요)
      DOOR_OFF.forEach(o => {
        const dx = xr - o * m, half = 0.66 * m, op = dT * half, dy = top + 0.55 * m, dhh = bot - dy;
        c.fillStyle = '#3A4157'; c.fillRect(dx - half, dy, half * 2, dhh);
        c.fillStyle = '#DDE2EA'; c.fillRect(dx - half - op, dy, half, dhh); c.fillRect(dx + op, dy, half, dhh);
        c.fillStyle = '#BFD6F2'; c.fillRect(dx - half - op + 0.15 * m, top + 0.8 * m, half - 0.3 * m, 1.2 * m); c.fillRect(dx + op + 0.15 * m, top + 0.8 * m, half - 0.3 * m, 1.2 * m);
        c.fillStyle = rgb(lc); c.fillRect(dx - half - op, top + hgt * 0.66, half, 0.42 * m); c.fillRect(dx + op, top + hgt * 0.66, half, 0.42 * m);
        c.fillStyle = 'rgb(0 0 0/.15)'; c.fillRect(dx - op - 0.02 * m, dy, 0.04 * m, dhh); c.fillRect(dx + op - 0.02 * m, dy, 0.04 * m, dhh);
      });
      if (head) {   // 앞머리: 노선색 + 앞창 + 큐비 기관사 + 전조등
        c.fillStyle = rgb(lc); c.fillRect(xr - 2.0 * m, top, 2.0 * m, hgt);
        c.fillStyle = '#25324A'; c.beginPath(); c.moveTo(xr - 1.9 * m, top + 0.55 * m); c.lineTo(xr - 0.8 * m, top + 0.55 * m); c.quadraticCurveTo(xr - 0.2 * m, top + 0.8 * m, xr - 0.1 * m, top + 1.9 * m); c.lineTo(xr - 1.9 * m, top + 1.9 * m); c.closePath(); c.fill();
        cubieAt(c, xr - 1.15 * m, top + 1.9 * m, 0.95 * m);
        c.fillStyle = 'rgb(255 255 255/.25)'; c.fillRect(xr - 1.8 * m, top + 0.65 * m, 0.2 * m, 1.1 * m);
        const hlx = xr - 0.35 * m, hly = bot - 0.95 * m;
        c.fillStyle = '#FFF3C4'; c.beginPath(); c.arc(hlx, hly, 0.22 * m, 0, 7); c.fill();
      }
      c.restore();
      if (head && (!open || S.phase === 'run')) {
        const hlx = xr - 0.35 * m, hly = bot - 0.95 * m, gl = c.createRadialGradient(hlx, hly, 0, hlx, hly, 2.2 * m);
        gl.addColorStop(0, 'rgb(255 243 196/.55)'); gl.addColorStop(1, 'rgb(255 243 196/0)');
        c.fillStyle = gl; c.fillRect(hlx - 2.2 * m, hly - 2.2 * m, 4.4 * m, 4.4 * m);
      }
      // 칸 사이 이음, 지붕 위 장치(땅 위 노선은 전기 받는 팔)
      c.fillStyle = '#2A2F3B'; c.fillRect(xr, top + 0.9 * m, 0.35 * m, hgt - 1.2 * m);
      c.fillStyle = '#9AA1AE'; c.fillRect(xl + 3 * m, top - 0.3 * m, 4 * m, 0.3 * m); c.fillRect(xr - 8 * m, top - 0.3 * m, 3 * m, 0.3 * m);
      if (open && k === 1) {
        c.strokeStyle = '#59606E'; c.lineWidth = 0.12 * m;
        const px = xl + 10 * m; c.beginPath(); c.moveTo(px - 1.2 * m, top - 0.3 * m); c.lineTo(px, top - 1.5 * m); c.lineTo(px + 1.2 * m, top - 0.3 * m); c.moveTo(px - 0.9 * m, top - 1.6 * m); c.lineTo(px + 0.9 * m, top - 1.6 * m); c.stroke();
      }
      // 바퀴(굴러가요)
      const ang = front / 0.42;
      for (const bo of [3.2, CAR - 3.5]) {
        const bx = xr - bo * m;
        c.fillStyle = '#2A2F3B'; rr(c, bx - 1.5 * m, bot - 0.05 * m, 3 * m, 0.4 * m, 0.15 * m); c.fill();
        for (const wo of [-0.95, 0.95]) {
          const wx = bx + wo * m, wy = ry - 0.12 * m;
          c.fillStyle = '#3D4352'; c.beginPath(); c.arc(wx, wy, 0.42 * m, 0, 7); c.fill();
          c.strokeStyle = '#A9B0BD'; c.lineWidth = 0.08 * m; c.beginPath();
          for (let q = 0; q < 3; q++) { const a = ang + q * Math.PI / 3; c.moveTo(wx + Math.cos(a) * 0.34 * m, wy + Math.sin(a) * 0.34 * m); c.lineTo(wx - Math.cos(a) * 0.34 * m, wy - Math.sin(a) * 0.34 * m); }
          c.stroke();
          c.fillStyle = '#A9B0BD'; c.beginPath(); c.arc(wx, wy, 0.1 * m, 0, 7); c.fill();
        }
      }
    }
  }
  function cubieAt(c, x, y, s) {   // 앞창 속 큐비(파란 네모 얼굴 + 모자)
    c.fillStyle = '#3E62B5'; rr(c, x - s / 2, y - s, s, s, s * 0.28); c.fill();
    c.fillStyle = '#537DDB'; rr(c, x - s / 2, y - s, s, s * 0.85, s * 0.28); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x - s * 0.17, y - s * 0.55, s * 0.12, 0, 7); c.arc(x + s * 0.17, y - s * 0.55, s * 0.12, 0, 7); c.fill();
    c.fillStyle = '#242A39'; c.beginPath(); c.arc(x - s * 0.14, y - s * 0.54, s * 0.06, 0, 7); c.arc(x + s * 0.2, y - s * 0.54, s * 0.06, 0, 7); c.fill();
    c.fillStyle = '#EC8A67'; rr(c, x - s * 0.45, y - s * 1.12, s * 0.9, s * 0.24, s * 0.1); c.fill();
  }
  function drawBoardSide(c, X, m, platTop, front) {
    S.board.ppl.forEach(p => {
      const dx = X(front - DOORS[p.di]), k = clamp(p.t, 0, 1);
      if (p.k === 'on') {
        if (p.t >= 1) return;
        const x0 = dx + (p.from || 0.2) * 14 * m, y0 = platTop + 1.4 * m;
        if (p.t < 0) { drawPerson(c, x0, y0, m, p.h * 1.6, p.c, p.c2); return; }
        const walk = clamp(k * 1.5, 0, 1), inn = clamp((k * 1.5 - 0.8) / 0.7, 0, 1);
        drawPerson(c, lerp(x0, dx, walk), lerp(y0, platTop + 0.1 * m, walk), m * (1 - inn * 0.35), p.h * 1.6, p.c, p.c2, 1 - inn, Math.sin(k * 30) * 0.08 * m);
      } else if (p.t >= 0) {
        const x = dx + p.dir * k * 7 * m, y = lerp(platTop + 0.1 * m, platTop + 1.6 * m, clamp(k * 2, 0, 1));
        drawPerson(c, x, y, m, p.h * 1.6, p.c, p.c2, clamp(k * 6, 0, 1) * clamp((1 - k) * 5, 0, 1), Math.sin(k * 30) * 0.08 * m);
      }
    });
  }

  /* ================= 작은 옆모습(앞·지도 보기에서 역에 섰을 때) ================= */
  function drawInset() {
    const c = sx2, W = side.width, H = side.height, lc = opt.LN[leg().l].c, B = S.board;
    if (!B) return;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#E9ECF2'; c.fillRect(0, 0, W, H);
    c.fillStyle = lc; c.fillRect(0, H * 0.06, W, H * 0.03);
    const ty = H * 0.16, th = H * 0.56;
    c.fillStyle = '#F7F8FA'; rr(c, -20, ty, W + 40, th, th * 0.12); c.fill();
    c.fillStyle = lc; c.fillRect(-20, ty + th * 0.62, W + 40, th * 0.14);
    c.fillStyle = '#BFD6F2';
    for (const x of [0.08, 0.5, 0.93]) { rr(c, W * x - W * 0.05, ty + th * 0.12, W * 0.1, th * 0.3, th * 0.05); c.fill(); }
    const dw = W * 0.14, dh = th - th * 0.1;
    for (const d of [0.3, 0.72]) {
      const x = W * d, o = S.doorT * dw * 0.48;
      c.fillStyle = '#3A4157'; c.fillRect(x - dw / 2, ty + th * 0.06, dw, dh);
      c.fillStyle = '#DDE3EC'; c.fillRect(x - dw / 2 - o, ty + th * 0.06, dw / 2, dh); c.fillRect(x + o, ty + th * 0.06, dw / 2, dh);
      c.fillStyle = S.door === 'open' || S.door === 'opening' ? '#36A275' : (S.door === 'closing' ? (Math.floor(S.t * 6) % 2 ? '#EC8A67' : '#F9C965') : '#8D929E');
      c.beginPath(); c.arc(x, ty + th * 0.02, H * 0.022, 0, 7); c.fill();
    }
    const fy = ty + th;
    c.fillStyle = '#C9CED8'; c.fillRect(0, fy, W, H - fy);
    c.fillStyle = '#F9C965'; c.fillRect(0, fy + H * 0.012, W, H * 0.02);
    const sc = H / 330;
    B.ppl.forEach(p => {
      const d = [0.3, 0.72][p.di % 2], from = p.from || 0.2, k = clamp(p.t, 0, 1);
      if (p.k === 'on') {
        if (p.t >= 1) return;
        if (p.t < 0) { drawPerson(c, W * (d + from), fy + 40 * sc, 60 * sc, 1.25 * p.h, p.c, p.c2); return; }
        const x = W * lerp(d + from, d, Math.min(1, k * 1.4)), y = lerp(fy + 40 * sc, fy - 4 * sc, clamp(k * 1.4 - 0.4, 0, 1));
        drawPerson(c, x, y, 60 * sc, 1.25 * p.h, p.c, p.c2, clamp(1 - (k - 0.75) * 4, 0, 1), Math.sin(k * 24) * 3 * sc);
      } else if (p.t >= 0) {
        const x = W * lerp(d, d + p.dir * 0.34, k), y = lerp(fy - 4 * sc, fy + 44 * sc, clamp(k * 2.2, 0, 1));
        drawPerson(c, x, y, 60 * sc, 1.25 * p.h, p.c, p.c2, clamp(k * 5, 0, 1) * clamp((1 - k) * 4, 0, 1), Math.sin(k * 24) * 3 * sc);
      }
    });
    c.fillStyle = 'rgb(36 42 57 / .82)'; rr(c, 10 * sc, H - 40 * sc, 250 * sc, 32 * sc, 16 * sc); c.fill();
    c.fillStyle = '#fff'; c.font = FONT(21 * sc); c.textBaseline = 'middle';
    c.fillText(B.nOff ? `내려요 ${B.nOff}명 · 타요 ${B.nOn}명` : `타요 ${B.nOn}명`, 24 * sc, H - 24 * sc);
  }

  /* ================= 지도 보기: 노선 위를 달리는 열차 ================= */
  function trainXY() {
    const A = S.ST[curSt()], Bs = S.ST[nextSt()];
    const ang = A === Bs ? 0 : Math.atan2(Bs.y - A.y, Bs.x - A.x);
    if (S.phase !== 'run') return { x: A.x, y: A.y, ang };
    const t = clamp(S.pos / S.segLen, 0, 1);
    return { x: lerp(A.x, Bs.x, t), y: lerp(A.y, Bs.y, t), ang };
  }
  function drawMap(c, W, H, full) {
    const ST = S.ST, LN = opt.LN, tr = trainXY();
    let sc, ox, oy;
    if (full) {
      const all = S.legs.flatMap(g => g.st).map(s => ST[s]);
      const x1 = Math.min(...all.map(s => s.x)), x2 = Math.max(...all.map(s => s.x)), y1 = Math.min(...all.map(s => s.y)), y2 = Math.max(...all.map(s => s.y));
      const pad = 70 * DPR, bw = Math.max(0.5, x2 - x1), bh = Math.max(0.5, y2 - y1);
      sc = Math.min((W - pad * 2) / bw, (H - pad * 2 - 40 * DPR) / bh, 220 * DPR);
      ox = W / 2 - (x1 + x2) / 2 * sc; oy = H / 2 + 20 * DPR - (y1 + y2) / 2 * sc;
    } else {
      const A = ST[curSt()], Bs = ST[nextSt()];
      sc = Math.min(W, H) * 0.42 / Math.max(0.35, Math.hypot(Bs.x - A.x, Bs.y - A.y));
      ox = W / 2 - tr.x * sc; oy = H / 2 - tr.y * sc;
    }
    const PX = s => [s.x * sc + ox, s.y * sc + oy];
    c.fillStyle = '#FBFAF7'; c.fillRect(0, 0, W, H);
    const inV = (x, y) => x > -40 && x < W + 40 && y > -40 && y < H + 40;
    c.lineCap = 'round'; c.lineJoin = 'round';
    // 모든 노선(흐리게)
    c.lineWidth = (full ? 4 : 5) * DPR;
    (opt.ED || []).forEach(([a, b, l]) => {
      const [x1, y1] = PX(ST[a]), [x2, y2] = PX(ST[b]);
      if (!inV(x1, y1) && !inV(x2, y2)) return;
      c.strokeStyle = LN[l].c + '45'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    });
    // 내 길(굵게)
    S.legs.forEach(g => {
      c.beginPath(); g.st.forEach((s, j) => { const [x, y] = PX(ST[s]); j ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.strokeStyle = '#fff'; c.lineWidth = (full ? 14 : 15) * DPR; c.stroke();
      c.strokeStyle = LN[g.l].c; c.lineWidth = (full ? 8 : 9) * DPR; c.stroke();
    });
    // 역 점(지나온 역은 노란 속)
    const R = (full ? 6 : 7) * DPR;
    S.legs.forEach((g, gi) => g.st.forEach((s, j) => {
      const [x, y] = PX(ST[s]); if (!inV(x, y)) return;
      const passed = gi < S.li || (gi === S.li && j <= S.si);
      c.fillStyle = '#fff'; c.strokeStyle = '#242A39'; c.lineWidth = 2.5 * DPR;
      c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.stroke();
      if (passed) { c.fillStyle = '#F9C965'; c.beginPath(); c.arc(x, y, R * 0.55, 0, 7); c.fill(); }
    }));
    // 이름: 처음·끝·갈아타는 역·다음 역(작은 지도는 다음 역만)
    const names = new Set(), nxt = S.phase === 'run' ? nextSt() : curSt();
    if (full) { names.add(S.legs[0].st[0]); const lg = S.legs[S.legs.length - 1]; names.add(lg.st[lg.st.length - 1]); S.legs.slice(1).forEach(g => names.add(g.st[0])); }
    names.add(nxt);
    c.font = FONT((full ? 17 : 22) * DPR); c.textBaseline = 'middle';
    const label = s => {
      const [x, y] = PX(ST[s]); if (!inV(x, y)) return;
      const t = ST[s].name, w = c.measureText(t).width + 14 * DPR, h = (full ? 26 : 30) * DPR;
      const tx = clamp(x + 12 * DPR, 4 * DPR, W - w - 4 * DPR), ty = clamp(y - h - 6 * DPR, 4 * DPR, H - h - 4 * DPR);
      c.fillStyle = s === nxt && S.phase === 'run' ? '#F9C965' : 'rgb(255 255 255/.95)'; rr(c, tx, ty, w, h, h / 2); c.fill();
      c.fillStyle = '#242A39'; c.fillText(t, tx + 7 * DPR, ty + h / 2 + 1);
    };
    names.forEach(s => { if (s !== nxt) label(s); });   // 열차 밑에
    // 열차: 지하철 지도의 꼬마 열차처럼 머리칸·꼬리칸 두 량(큐비 기관사·도는 바퀴)
    const hx = tr.x * sc + ox, hy = tr.y * sc + oy, k = (full ? 0.82 : 0.6) * DPR;
    const pulse = 1 + Math.sin(S.t * 5) * 0.12;
    c.fillStyle = 'rgb(249 201 101/.4)'; c.beginPath(); c.arc(hx, hy, 34 * k * pulse, 0, 7); c.fill();
    // 꼬리칸 자리: 지나온 길을 따라 한 량 길이만큼 뒤
    const pts = [];
    S.legs.forEach((g, gi) => g.st.forEach((st, j) => { if (gi < S.li || (gi === S.li && j <= S.si)) pts.push(PX(ST[st])); }));
    let back = 58 * k, px = hx, py = hy, bx = hx - Math.cos(tr.ang) * back, by = hy - Math.sin(tr.ang) * back;
    for (let i = pts.length - 1; i >= 0; i--) {
      const [qx, qy] = pts[i], L = Math.hypot(qx - px, qy - py);
      if (L >= back) { bx = px + (qx - px) * back / L; by = py + (qy - py) * back / L; back = 0; break; }
      back -= L; px = qx; py = qy;
    }
    if (back > 0) { bx = px - Math.cos(tr.ang) * back; by = py - Math.sin(tr.ang) * back; }
    const lc = opt.LN[leg().l].c, left = Math.cos(tr.ang) < -0.05, moving = S.phase === 'run' && S.v > 0.3;
    const bob = moving ? Math.sin(S.t * 12) * 1.2 * k : 0, wr = S.phase === 'run' ? S.pos / 3 : 0;
    const car = (cx, cy, head, sz) => {
      c.save(); c.translate(cx, cy); c.scale(left ? -sz : sz, sz); c.translate(-34 * k, -28 * k);
      c.save(); c.translate(0, bob / sz);
      c.shadowColor = 'rgb(0 0 0/.25)'; c.shadowBlur = 6 * k; c.shadowOffsetY = 2 * k;
      c.fillStyle = lc; rr(c, 3 * k, 10 * k, (head ? 60 : 62) * k, 30 * k, (head ? 12 : 9) * k); c.fill();
      c.shadowColor = 'transparent';
      if (head) { c.beginPath(); c.moveTo(50 * k, 10 * k); c.lineTo(53 * k, 10 * k); c.arcTo(65 * k, 10 * k, 65 * k, 22 * k, 12 * k); c.lineTo(65 * k, 30 * k); c.lineTo(50 * k, 30 * k); c.closePath(); c.fill(); }
      c.fillStyle = 'rgb(255 255 255/.6)'; c.fillRect(3 * k, 31 * k, 62 * k, 5 * k);
      c.fillStyle = '#E4EEFB'; rr(c, 9 * k, 15 * k, 13 * k, 11 * k, 3 * k); c.fill(); rr(c, 26 * k, 15 * k, 13 * k, 11 * k, 3 * k); c.fill();
      if (head) {
        rr(c, 45 * k, 14 * k, 16 * k, 13 * k, 4 * k); c.fill();
        c.fillStyle = '#F9C965'; c.beginPath(); c.arc(63 * k, 33 * k, 2.6 * k, 0, 7); c.fill();
      } else { rr(c, 43 * k, 15 * k, 13 * k, 11 * k, 3 * k); c.fill(); }
      c.restore();
      [17, head ? 49 : 51].forEach(x => {           // 바퀴
        c.save(); c.translate(x * k, 42 * k); c.rotate(wr);
        c.fillStyle = '#242A39'; c.beginPath(); c.arc(0, 0, 6 * k, 0, 7); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 1.6 * k; c.beginPath(); c.moveTo(-3 * k, 0); c.lineTo(3 * k, 0); c.stroke();
        c.restore();
      });
      c.restore();
    };
    car(bx, by, false, 0.84);
    car(hx, hy, true, 1);
    // 머리칸 큐비 기관사(뒤집혀도 얼굴은 바로)
    const dx = hx + (left ? -1 : 1) * 19 * k, dy = hy - 12 * k + bob;
    cubieAt(c, dx, dy, 20 * k);
    label(nxt);                                       // 다음 역 이름은 열차 위에
    if (full) {
      const t = `${S.done} / ${S.total} 정거장`; c.font = FONT(17 * DPR);
      const w = c.measureText(t).width + 22 * DPR;
      c.fillStyle = 'rgb(255 255 255/.95)'; rr(c, W - w - 12 * DPR, 12 * DPR, w, 34 * DPR, 17 * DPR); c.fill();
      c.fillStyle = '#242A39'; c.fillText(t, W - w - 1 * DPR, 29 * DPR);
    }
  }

  /* ================= 아래 버튼·글씨 ================= */
  function aimX(d) { return d >= 0 ? 84 - Math.sqrt(Math.min(d, 160) / 160) * 82 : 84 + Math.min(16, -d); }
  let lastUI = '';
  function paintUI(force) {
    if (!S) return;
    const run = S.phase === 'run', d = run ? S.segLen - S.pos : 0;
    const key = `${S.li}:${S.si}:${S.phase}:${S.door}:${S.help}:${S.finished}:${S.board && S.board.done}:${S.opened}:${view}`;
    if (force || key !== lastUI) {
      lastUI = key;
      const nx = run ? nextSt() : curSt();
      ui.where.innerHTML = `${opt.chip(leg().l)}<span class="nm">${run ? `다음 역 ${S.ST[nx].name}` : `${S.ST[nx].name}역`}</span><small>${S.done}/${S.total}</small>`;
      ui.help.setAttribute('aria-pressed', String(S.help));
      // 노선 띠: 이번에 타는 구간 역들
      const st = leg().st, n = st.length;
      ui.strip.querySelectorAll('i').forEach(e => e.remove());
      st.forEach((s, j) => {
        const e = document.createElement('i');
        e.style.left = `${n > 1 ? j / (n - 1) * 100 : 0}%`;
        e.className = [j <= S.si ? 'on' : '', run && j === S.si + 1 ? 'nx' : '', j === n - 1 && S.li < S.legs.length - 1 ? 'tr' : ''].join(' ').trim();
        e.title = S.ST[s].name;
        ui.strip.appendChild(e);
      });
      let me = ui.strip.querySelector('.me');
      if (!me) { me = document.createElement('div'); me.className = 'me'; me.innerHTML = '<svg viewBox="0 0 34 24"><rect x="1" y="2" width="32" height="17" rx="7" fill="var(--lc)" stroke="#fff" stroke-width="2"/><rect x="21" y="5.5" width="8" height="6" rx="2" fill="#E4EEFB"/><rect x="6" y="5.5" width="10" height="6" rx="2" fill="#E4EEFB"/><circle cx="9" cy="21" r="2.6" fill="#242A39"/><circle cx="25" cy="21" r="2.6" fill="#242A39"/></svg>'; }
      ui.strip.appendChild(me);
      // 문 버튼: 지금 할 일만
      const door = ui.door;
      door.classList.remove('nudge', 'ready', 'tr'); door.disabled = false;
      const sideKo = S.platBack && S.platBack.side > 0 ? '오른쪽' : '왼쪽';
      if (run) { door.disabled = true; door.textContent = '🚪 역에서 열어요'; }
      else if (S.finished) { door.disabled = true; door.textContent = '🎉 도착!'; }
      else if (S.door === 'closed' && !S.board && S.done > 0 && !S.opened) { door.textContent = `🚪 ${sideKo} 문 열기`; door.classList.add('ready', 'nudge'); }
      else if (S.door === 'opening') { door.disabled = true; door.textContent = '문이 열려요…'; }
      else if (S.door === 'open' && S.board && !S.board.done) { door.disabled = true; door.textContent = '🙂 손님 타는 중…'; }
      else if (S.door === 'open' && isTransfer()) { door.innerHTML = `🔁 ${opt.chip(S.legs[S.li + 1].l)} 갈아타기`; door.classList.add('tr', 'nudge'); }
      else if (S.door === 'open') { door.textContent = '🚪 문 닫기'; door.classList.add('ready', 'nudge'); }
      else if (S.door === 'closing') { door.disabled = true; door.textContent = '문이 닫혀요…'; }
      else { door.disabled = true; door.textContent = '🚪 문 닫힘 ✓'; }
      const ok = canGo();
      ui.go.classList.toggle('nudge', ok);
      ui.go.classList.toggle('off', !run && !ok);
      ui.stop.classList.toggle('off', !run);
    }
    // 노선 띠 위 열차 위치
    const n = leg().st.length;
    const fr = n > 1 ? (S.si + (run ? clamp(S.pos / S.segLen, 0, 1) : 0)) / (n - 1) : 1;
    ui.fill.style.width = (fr * 100) + '%';
    const me = ui.strip.querySelector('.me'); if (me) me.style.left = `${fr * 100}%`;
    // 속도계
    const k = clamp(S.v / VMAX, 0, 1), lim = run ? limitAt(d) : VMAX, fast = run && S.v > lim + 1;
    ui.kmh.textContent = Math.round(S.v * 3.6);
    ui.val.setAttribute('stroke-dasharray', `${(k * 100).toFixed(2)} 200`);
    ui.val.setAttribute('stroke', fast ? '#EC8A67' : '#36A275');
    ui.ndl.style.transform = `rotate(${(-90 + 180 * k).toFixed(2)}deg)`;
    ui.lim.style.display = run && lim < VMAX - 0.5 ? '' : 'none';
    if (run) ui.lim.setAttribute('transform', `rotate(${(-90 + 180 * clamp(lim / VMAX, 0, 1)).toFixed(2)} 100 100)`);
    // 정지 위치 맞추기(역 가까이에서만)
    const near = run && d < 170;
    ui.guide.hidden = !near;
    if (near) {
      ui.gT.textContent = S.backing ? '뒤로 가는 중' : '🚩 깃발까지';
      ui.gD.textContent = d >= 0 ? (d < 10 ? `${d.toFixed(1)}m` : `${Math.round(d)}m`) : `${Math.round(-d)}m 지나침`;
      ui.nose.style.left = aimX(d) + '%';
    }
  }

  window.NBDrive = {
    open, close: () => close(), setView: v => setView(v),
    get state() { return S; },
    // 시험용: 다음 역 바로 앞으로 옮기기
    _jump(d = 40, v = 8) { if (S && S.phase === 'run') { S.pos = S.segLen - d; S.v = v; } },
  };
})();
