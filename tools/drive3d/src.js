/* nblocks 지하철 운전 놀이 — 3D 화면
   이 파일을 esbuild로 묶어 assets/drive3d.js 를 만듭니다(npm run build).
   운전 규칙·버튼은 assets/drive.js 가 맡고, 여기서는 그리기만 합니다.
   좌표: 1 = 1m, y=0 은 레일 윗면, 열차는 -z 쪽으로 달립니다(d 거리 → z = -d). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, BoxGeometry, PlaneGeometry, CylinderGeometry,
  SphereGeometry, IcosahedronGeometry, TorusGeometry, BufferGeometry, Float32BufferAttribute, MeshLambertMaterial,
  MeshBasicMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace, Color, Fog, AmbientLight, HemisphereLight,
  DirectionalLight, Object3D, Matrix4, DoubleSide, Shape, Path, ShapeGeometry, ConeGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ================= 크기(운전 규칙과 같은 값) ================= */
const PLAT = 205, CAR = 20, NCAR = 10, DOOR_OFF = [2.4, 7.3, 12.7, 17.6];
const FLOOR = 1.15, PY = 1.1, HW = 1.56;           // 객실 바닥 높이, 승강장 높이, 차체 반폭
const CABL = 1.6;                                   // 기관실 길이
const SHIRT = ['#537DDB', '#EC8A67', '#F9C965', '#36A275', '#9B7BD4', '#E86A92', '#5BB8C9', '#F4A462', '#EDEDED', '#3D4458', '#B23A48', '#7A8B5A'];
const PANTS = ['#2B3245', '#3B4256', '#5A5F6E', '#2F3A52', '#6B5B4B', '#45506A', '#1F2330', '#8A8F9C'];
const SKIN = ['#F2D2B6', '#E8BE9A', '#D9A57E', '#C68B62', '#F5DCC5'];
const HAIR = ['#1F1B19', '#2E2622', '#4A3628', '#6B4A30', '#2A2A30', '#8C6A4E'];
const BAGS = ['#2B3245', '#B23A48', '#36A275', '#E0A43A', '#537DDB'];

/* ================= 도구 ================= */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = t => t * t * (3 - 2 * t);
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

function nonIdx(g) { return g.index ? g.toNonIndexed() : g; }
function ensureUV(g) { if (!g.attributes.uv) g.setAttribute('uv', new Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }
function paint(g, hex) {
  g = ensureUV(nonIdx(g));
  const c = new Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new Float32BufferAttribute(a, 3));
  return g;
}
function B(w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) {
  const g = new BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry);
  g.translate(x, y, z); return g;
}
function C(r, h, x, y, z, seg = 10, axis = 'y', r2 = r) {
  const g = new CylinderGeometry(r, r2, h, seg);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
  g.translate(x, y, z); return g;
}
function uvs(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; }
// 색칠한 조각 모으기(그리기 한 번)
class Bin {
  constructor() { this.g = []; }
  add(g, hex) { this.g.push(paint(g, hex)); return this; }
  mesh(mat) {
    if (!this.g.length) return null;
    const m = new Mesh(mergeGeometries(this.g, false), mat);
    this.g.forEach(x => x.dispose()); this.g = []; return m;
  }
}
// 무늬(텍스처) 조각 모으기
class TBin {
  constructor() { this.g = []; }
  add(g) { const n = ensureUV(nonIdx(g)); if (n.attributes.color) n.deleteAttribute('color'); this.g.push(n); return this; }
  mesh(mat) {
    if (!this.g.length) return null;
    const m = new Mesh(mergeGeometries(this.g, false), mat);
    this.g.forEach(x => x.dispose()); this.g = []; return m;
  }
}
// 세로 벽 띠: 꺾은선 pts=[[x,z],...]를 따라 y0~y1
function ribbon(pts, y0, y1, us = 4, vs = 4) {
  const pos = [], nor = [], uv = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l < 1e-6) continue;
    const nx = (z1 - z0) / l, nz = -(x1 - x0) / l, u0 = L / us, u1 = (L + l) / us, v0 = y0 / vs, v1 = y1 / vs; L += l;
    pos.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0);
    for (let k = 0; k < 6; k++) nor.push(nx, 0, nz);
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}
// 가로 띠: 두 꺾은선 사이(같은 z 표본) 높이 y
function strip(Lp, Rp, y, us = 4, ny = 1) {
  const pos = [], nor = [], uv = [];
  for (let i = 0; i < Lp.length - 1; i++) {
    const a = Lp[i], b = Rp[i], c = Rp[i + 1], d = Lp[i + 1];
    pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]);
    for (let k = 0; k < 6; k++) nor.push(0, ny, 0);
    [a, b, c, a, c, d].forEach(p => uv.push(p[0] / us, p[1] / us));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}

/* ================= 무늬 그리기(캔버스) ================= */
const JUA = s => `400 ${s}px Jua, Pretendard, sans-serif`;
const PRE = (s, w = 700) => `${w} ${s}px Pretendard, sans-serif`;
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rep) {
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  if (rep) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function noise(x, w, h, n, base, amp, seed, size = 2) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const v = (r() - 0.5) * amp, c = base.map(k => clamp(k + v, 0, 255) | 0);
    x.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; x.fillRect(r() * w, r() * h, size + r() * size, size + r() * size);
  }
}
const T = {};   // 한 번 만든 무늬는 다시 씀
function tConcrete() {
  if (T.concrete) return T.concrete;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#8E9399'; x.fillRect(0, 0, 256, 256);
  noise(x, 256, 256, 2600, [142, 147, 153], 40, 11);
  const r = rng(5);
  for (let i = 0; i < 14; i++) { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(40,40,40,0)'); g.addColorStop(1, `rgba(40,42,45,${0.08 + r() * 0.12})`); x.fillStyle = g; x.fillRect(r() * 256, 0, 6 + r() * 24, 256); }
  x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, 256, 3); x.fillRect(0, 0, 3, 256);
  return (T.concrete = tex(c, true));
}
function tTiles() {
  if (T.tiles) return T.tiles;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#C9CDD3'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) {
    const g = x.createLinearGradient(0, j * 32, 0, j * 32 + 32); g.addColorStop(0, '#F7F8FA'); g.addColorStop(1, '#E6E9EE');
    x.fillStyle = g; x.fillRect(i * 64 + 2, j * 32 + 2, 60, 28);
  }
  return (T.tiles = tex(c, true));
}
function tFloor() {
  if (T.floor) return T.floor;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#B7B3AA'; x.fillRect(0, 0, 256, 256);
  noise(x, 256, 256, 3000, [183, 179, 170], 34, 21, 1.5);
  x.strokeStyle = 'rgba(80,76,70,.35)'; x.lineWidth = 2;
  for (let i = 0; i <= 256; i += 128) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  return (T.floor = tex(c, true));
}
function tTactile() {
  if (T.tactile) return T.tactile;
  const [c, x] = cvs(64, 64);
  x.fillStyle = '#F2C230'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#D9A91C';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(8 + i * 16, 8 + j * 16, 4.5, 0, 7); x.fill(); }
  return (T.tactile = tex(c, true));
}
function tCeil() {
  if (T.ceil) return T.ceil;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#D5D8DD'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#B4B8BF'; x.lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); }
  for (let j = 0; j <= 256; j += 128) { x.beginPath(); x.moveTo(0, j); x.lineTo(256, j); x.stroke(); }
  x.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) x.fillRect(i * 64 + 26, j * 128 + 56, 12, 12);
  return (T.ceil = tex(c, true));
}
function tBallast() {
  if (T.ballast) return T.ballast;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#857D73'; x.fillRect(0, 0, 256, 256);
  const r = rng(77);
  for (let i = 0; i < 1800; i++) { const v = 90 + r() * 90; x.fillStyle = `rgb(${v | 0},${(v * 0.95) | 0},${(v * 0.9) | 0})`; x.beginPath(); x.ellipse(r() * 256, r() * 256, 2 + r() * 4, 2 + r() * 3, r() * 3, 0, 7); x.fill(); }
  return (T.ballast = tex(c, true));
}
function tGrass() {
  if (T.grass) return T.grass;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#8DAA6A'; x.fillRect(0, 0, 256, 256);
  noise(x, 256, 256, 3500, [141, 170, 106], 40, 33, 2);
  return (T.grass = tex(c, true));
}
function tAsphalt() {
  if (T.asph) return T.asph;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#6C6F74'; x.fillRect(0, 0, 256, 256);
  noise(x, 256, 256, 2500, [108, 111, 116], 30, 44, 1.5);
  x.fillStyle = '#E8E4D8'; for (let j = 0; j < 256; j += 64) x.fillRect(124, j, 8, 34);
  return (T.asph = tex(c, true));
}
function tFacade(k) {
  T.fac = T.fac || [];
  if (T.fac[k]) return T.fac[k];
  const [c, x] = cvs(256, 256);
  const W = [['#9FB0C2', '#5D7690', '#D9E6F2'], ['#E5D8C2', '#46576B', '#BCD0E2'], ['#B9785B', '#3B4A5C', '#A9C3DA'], ['#EEF0F2', '#4F6378', '#C9DBEA'], ['#C9CFD6', '#2F4256', '#9CB8D3']][k];
  x.fillStyle = W[0]; x.fillRect(0, 0, 256, 256);
  noise(x, 256, 256, 600, [128, 128, 128], 30, 60 + k, 1);
  x.globalAlpha = 1;
  x.fillStyle = W[0]; x.globalAlpha = 0.85; x.fillRect(0, 0, 256, 256); x.globalAlpha = 1;
  const cols = k === 0 || k === 4 ? 4 : 4, rows = 4;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const wx = i * 64 + (k === 0 || k === 4 ? 4 : 12), wy = j * 64 + 14, ww = k === 0 || k === 4 ? 56 : 40, wh = k === 0 || k === 4 ? 44 : 36;
    const g = x.createLinearGradient(wx, wy, wx + ww, wy + wh); g.addColorStop(0, W[2]); g.addColorStop(0.5, W[1]); g.addColorStop(1, W[2]);
    x.fillStyle = g; x.fillRect(wx, wy, ww, wh);
    if (k === 1) { x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(wx - 6, wy + wh - 4, ww + 12, 6); }
    x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(wx, wy + wh, ww, 3);
  }
  return (T.fac[k] = tex(c, true));
}
function tFence() {
  if (T.fence) return T.fence;
  const [c, x] = cvs(128, 64);
  x.clearRect(0, 0, 128, 64);
  x.strokeStyle = 'rgba(120,128,138,.9)'; x.lineWidth = 1.2;
  for (let i = -64; i < 128; i += 8) { x.beginPath(); x.moveTo(i, 64); x.lineTo(i + 64, 0); x.stroke(); x.beginPath(); x.moveTo(i + 64, 64); x.lineTo(i, 0); x.stroke(); }
  x.fillStyle = '#6E7783'; x.fillRect(0, 0, 128, 4); x.fillRect(0, 60, 128, 4); x.fillRect(0, 0, 4, 64);
  const t = tex(c, true); return (T.fence = t);
}
function tSky() {
  if (T.sky) return T.sky;
  const [c, x] = cvs(512, 512);
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#5E9CD9'); g.addColorStop(0.55, '#A9CDEB'); g.addColorStop(1, '#E3EEF5');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  const r = rng(9);
  for (let i = 0; i < 16; i++) {
    const cx = r() * 512, cy = 40 + r() * 220, s = 20 + r() * 40;
    x.fillStyle = 'rgba(255,255,255,.55)';
    for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(cx + (r() - 0.5) * s * 2.4, cy + (r() - 0.5) * s * 0.5, s * (0.6 + r() * 0.6), s * (0.3 + r() * 0.25), 0, 0, 7); x.fill(); }
  }
  return (T.sky = tex(c, false));
}
function tPSD() {
  if (T.psd) return T.psd;
  const [c, x] = cvs(128, 256);
  x.clearRect(0, 0, 128, 256);
  x.fillStyle = 'rgba(190,215,230,.22)'; x.fillRect(0, 0, 128, 256);
  x.fillStyle = '#8D96A2'; x.fillRect(0, 0, 128, 10); x.fillRect(0, 246, 128, 10); x.fillRect(0, 0, 8, 256); x.fillRect(120, 0, 8, 256);
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(20, 30); x.lineTo(44, 30); x.lineTo(16, 120); x.lineTo(10, 120); x.fill();
  x.fillStyle = '#F2C230'; rrect(x, 34, 150, 60, 24, 6); x.fill();
  x.fillStyle = '#242A39'; x.font = PRE(13); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('기대지 마세요', 64, 163);
  return (T.psd = tex(c, false));
}
function tTrainLeaf(lc) {
  T.leaf = T.leaf || {};
  if (T.leaf[lc]) return T.leaf[lc];
  const [c, x] = cvs(128, 384);
  const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, '#C9CED5'); g.addColorStop(0.5, '#E9ECF0'); g.addColorStop(1, '#C3C8CF');
  x.fillStyle = g; x.fillRect(0, 0, 128, 384);
  x.fillStyle = '#2C3440'; rrect(x, 22, 34, 84, 130, 10); x.fill();
  const gg = x.createLinearGradient(22, 34, 106, 164); gg.addColorStop(0, 'rgba(160,190,215,.55)'); gg.addColorStop(0.5, 'rgba(60,80,100,.2)'); gg.addColorStop(1, 'rgba(160,190,215,.4)');
  x.fillStyle = gg; rrect(x, 22, 34, 84, 130, 10); x.fill();
  x.fillStyle = lc; x.fillRect(0, 248, 128, 18);
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 3, 384); x.fillRect(125, 0, 3, 384);
  return (T.leaf[lc] = tex(c, false));
}
function tEndWall() {
  if (T.endw) return T.endw;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#ECEAE4'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#C9CCD2'; rrect(x, 86, 40, 84, 216, 6); x.fill();
  x.fillStyle = '#2F3A48'; rrect(x, 100, 58, 56, 96, 6); x.fill();
  x.fillStyle = 'rgba(170,200,225,.35)'; rrect(x, 100, 58, 56, 96, 6); x.fill();
  x.fillStyle = '#8D96A2'; x.fillRect(152, 160, 10, 26);
  x.fillStyle = '#E86A92'; rrect(x, 18, 120, 52, 52, 8); x.fill();
  x.fillStyle = '#fff'; x.font = PRE(13); x.textAlign = 'center'; x.fillText('배려석', 44, 152);
  return (T.endw = tex(c, false));
}
const POSTERS = [
  ['#F9C965', '#242A39', '큐비랑 수 세기', '하나 둘 셋!'],
  ['#36A275', '#fff', '글자콩 한글 놀이', '가 나 다 라'],
  ['#537DDB', '#fff', '지하철에서는', '조용히 말해요'],
  ['#EC8A67', '#242A39', '안전선 뒤로', '한 걸음 물러서요'],
];
function tPoster(i) {
  T.post = T.post || [];
  if (T.post[i]) return T.post[i];
  const [c, x] = cvs(256, 96);
  const [bg, fg, a, b] = POSTERS[i];
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 96);
  x.fillStyle = bg; rrect(x, 4, 4, 248, 88, 10); x.fill();
  x.fillStyle = fg; x.textBaseline = 'middle';
  x.font = JUA(30); x.fillText(a, 16, 34); x.font = JUA(22); x.fillText(b, 16, 68);
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(222, 48, 26, 0, 7); x.fill();
  return (T.post[i] = tex(c, false));
}
function tSign(name, lc, lineKo, nextName) {
  const [c, x] = cvs(1024, 224);
  x.fillStyle = '#FBFBFC'; x.fillRect(0, 0, 1024, 224);
  x.fillStyle = lc; x.fillRect(0, 180, 1024, 44);
  x.beginPath(); x.arc(96, 92, 60, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.font = JUA(46); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(lineKo).replace('호선', '').slice(0, 3), 96, 96);
  x.fillStyle = '#1E2330'; x.textAlign = 'left'; x.font = JUA(112);
  x.fillText(name, 190, 96);
  if (nextName) { x.font = PRE(30, 700); x.fillStyle = '#fff'; x.textAlign = 'right'; x.fillText(`${nextName} 방면 ▶`, 1000, 203); }
  return tex(c, false);
}
function tStop() {
  if (T.stop) return T.stop;
  const [c, x] = cvs(256, 256);
  x.fillStyle = '#1E2330'; rrect(x, 0, 0, 256, 256, 18); x.fill();
  x.fillStyle = '#F9C965'; rrect(x, 12, 12, 232, 232, 12); x.fill();
  x.fillStyle = '#1E2330'; x.fillRect(64, 36, 8, 92);
  x.fillStyle = '#E2694C'; x.beginPath(); x.moveTo(72, 38); x.lineTo(176, 62); x.lineTo(72, 92); x.closePath(); x.fill();
  x.fillStyle = '#1E2330'; x.font = JUA(70); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('멈춤', 128, 168);
  x.font = JUA(34); x.fillText('10칸', 128, 222);
  return (T.stop = tex(c, false));
}
function tDial() {
  if (T.dial) return T.dial;
  const [c, x] = cvs(512, 512);
  const g = x.createRadialGradient(256, 230, 40, 256, 256, 256); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#DADDE2');
  x.fillStyle = '#2A2F38'; x.beginPath(); x.arc(256, 256, 256, 0, 7); x.fill();
  x.fillStyle = g; x.beginPath(); x.arc(256, 256, 232, 0, 7); x.fill();
  // 0~80km/h, 아래쪽 비움(-225°~45°)
  const A = v => (-225 + v / 80 * 270) * Math.PI / 180;
  x.lineCap = 'round';
  x.strokeStyle = '#36A275'; x.lineWidth = 16; x.beginPath(); x.arc(256, 256, 196, A(0), A(50)); x.stroke();
  x.strokeStyle = '#F9C965'; x.beginPath(); x.arc(256, 256, 196, A(50), A(65)); x.stroke();
  x.strokeStyle = '#E2694C'; x.beginPath(); x.arc(256, 256, 196, A(65), A(80)); x.stroke();
  x.strokeStyle = '#242A39'; x.fillStyle = '#242A39'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = PRE(40, 800);
  for (let v = 0; v <= 80; v += 5) {
    const a = A(v), big = v % 10 === 0;
    x.lineWidth = big ? 6 : 3;
    x.beginPath(); x.moveTo(256 + Math.cos(a) * (big ? 168 : 178), 256 + Math.sin(a) * (big ? 168 : 178)); x.lineTo(256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214); x.stroke();
    if (big && v % 20 === 0) x.fillText(String(v), 256 + Math.cos(a) * 128, 256 + Math.sin(a) * 128);
  }
  x.font = PRE(28, 700); x.fillStyle = '#5D6474'; x.fillText('km/h', 256, 350);
  return (T.dial = tex(c, false));
}
function tSmallDial(label, col) {
  const [c, x] = cvs(192, 192);
  x.fillStyle = '#2A2F38'; x.beginPath(); x.arc(96, 96, 96, 0, 7); x.fill();
  x.fillStyle = '#F4F5F7'; x.beginPath(); x.arc(96, 96, 84, 0, 7); x.fill();
  x.strokeStyle = '#242A39'; x.lineWidth = 3;
  for (let i = 0; i <= 10; i++) { const a = (-210 + i * 24) * Math.PI / 180; x.beginPath(); x.moveTo(96 + Math.cos(a) * 64, 96 + Math.sin(a) * 64); x.lineTo(96 + Math.cos(a) * 76, 96 + Math.sin(a) * 76); x.stroke(); }
  x.strokeStyle = col; x.lineWidth = 7; x.beginPath(); x.arc(96, 96, 70, (-210 + 168) * Math.PI / 180, 30 * Math.PI / 180); x.stroke();
  x.fillStyle = '#242A39'; x.font = JUA(26); x.textAlign = 'center'; x.fillText(label, 96, 140);
  return tex(c, false);
}
function tFace() {
  if (T.face) return T.face;
  const [c, x] = cvs(128, 128);
  x.fillStyle = '#537DDB'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(42, 58, 17, 0, 7); x.arc(86, 58, 17, 0, 7); x.fill();
  x.fillStyle = '#242A39'; x.beginPath(); x.arc(46, 60, 9, 0, 7); x.arc(90, 60, 9, 0, 7); x.fill();
  x.strokeStyle = '#242A39'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(64, 82, 16, 0.3, Math.PI - 0.3); x.stroke();
  x.fillStyle = 'rgba(232,106,146,.55)'; x.beginPath(); x.arc(24, 84, 9, 0, 7); x.arc(104, 84, 9, 0, 7); x.fill();
  return (T.face = tex(c, false));
}
function tLabel(text, w = 256, h = 64, bg = '#E9ECF0', fg = '#242A39', size = 30) {
  const [c, x] = cvs(w, h);
  x.fillStyle = bg; rrect(x, 0, 0, w, h, 8); x.fill();
  x.fillStyle = fg; x.font = JUA(size); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2);
  return tex(c, false);
}

/* ================= 사람 ================= */
// 발밑이 (0,0,0), 얼굴은 -z 쪽
function personGeo(o) {
  const g = [], P = (geo, col) => g.push(paint(geo, col));
  const { shirt, pants, skin, hair, pose = 'stand', long = false, bag = null, phone = false } = o;
  const shoe = '#2A2A30';
  if (pose === 'sit') {
    [-0.1, 0.1].forEach(x => {
      P(B(0.17, 0.15, 0.46, x, 0.5, -0.2), pants);
      P(B(0.15, 0.47, 0.15, x, 0.24, -0.42), pants);
      P(B(0.16, 0.08, 0.27, x, 0.04, -0.47), shoe);
    });
    P(B(0.42, 0.6, 0.26, 0, 0.86, 0.02), shirt);
    [-1, 1].forEach(s => { P(B(0.11, 0.34, 0.13, s * 0.27, 0.97, 0.02), shirt); P(B(0.1, 0.1, 0.32, s * 0.2, 0.75, -0.14), shirt); P(B(0.09, 0.08, 0.09, s * 0.14, 0.76, -0.32), skin); });
    P(B(0.1, 0.08, 0.1, 0, 1.19, 0), skin);
    P(new IcosahedronGeometry(0.125, 1).translate(0, 1.33, 0), skin);
    P(new SphereGeometry(0.132, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 1.35, 0.012), hair);
    if (long) P(B(0.24, 0.26, 0.08, 0, 1.25, 0.1), hair);
    if (phone) P(B(0.08, 0.13, 0.015, 0, 0.85, -0.33, 0, -0.6), '#1B1E26');
    if (bag) P(B(0.32, 0.26, 0.2, 0, 0.62, -0.38), bag);
  } else {
    [-0.1, 0.1].forEach(x => { P(B(0.16, 0.84, 0.18, x, 0.46, 0), pants); P(B(0.17, 0.08, 0.28, x, 0.04, -0.04), shoe); });
    P(B(0.44, 0.64, 0.26, 0, 1.18, 0), shirt);
    P(B(0.1, 0.08, 0.1, 0, 1.54, 0), skin);
    P(new IcosahedronGeometry(0.125, 1).translate(0, 1.68, 0), skin);
    P(new SphereGeometry(0.133, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 1.7, 0.012), hair);
    if (long) P(B(0.25, 0.32, 0.08, 0, 1.56, 0.1), hair);
    P(B(0.11, 0.6, 0.13, -0.29, 1.16, 0), shirt); P(B(0.09, 0.09, 0.09, -0.29, 0.83, 0), skin);
    if (pose === 'strap') { P(B(0.11, 0.56, 0.13, 0.24, 1.76, 0, 0, 0, -0.18), shirt); P(B(0.09, 0.09, 0.09, 0.19, 2.06, 0), skin); }
    else if (phone) { P(B(0.11, 0.3, 0.13, 0.29, 1.32, 0), shirt); P(B(0.1, 0.1, 0.3, 0.25, 1.14, -0.14), shirt); P(B(0.08, 0.14, 0.02, 0.2, 1.2, -0.3, 0, -0.5), '#1B1E26'); }
    else { P(B(0.11, 0.6, 0.13, 0.29, 1.16, 0), shirt); P(B(0.09, 0.09, 0.09, 0.29, 0.83, 0), skin); }
    if (bag) P(B(0.32, 0.4, 0.16, 0, 1.2, 0.2), bag);
  }
  const m = mergeGeometries(g, false); g.forEach(x => x.dispose());
  return m;
}
function randPerson(r, pose, kid = false) {
  return { shirt: pick(r, SHIRT), pants: pick(r, PANTS), skin: pick(r, SKIN), hair: pick(r, HAIR), pose, long: r() < 0.35, bag: r() < 0.3 ? pick(r, BAGS) : null, phone: r() < 0.4, kid };
}
function placed(geo, x, y, z, ry, s = 1) { geo.scale(s, s, s); geo.rotateY(ry); geo.translate(x, y, z); return geo; }

/* ================= 상태 ================= */
let R = null, scene, cams = {}, canvas, W0 = 0, H0 = 0;
let worldG = null, worldId = -1, world = null, trainG = null, trainLC = '', envNow = '';
const M = {};          // 재료
const dyn = {};        // 계속 바뀌는 것(문·바늘·화면)
let lights = {};

function mats() {
  M.vc = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  M.vcIn = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, emissive: new Color('#3a3a36') });
  M.glow = new MeshBasicMaterial({ vertexColors: true });
  M.glass = new MeshLambertMaterial({ color: '#46607A', transparent: true, opacity: 0.38, depthWrite: false, side: DoubleSide });
  M.wind = new MeshLambertMaterial({ color: '#141A22', transparent: true, opacity: 0.72, depthWrite: false, side: DoubleSide });
  M.psdGlass = new MeshLambertMaterial({ color: '#BFD6E6', transparent: true, opacity: 0.18, depthWrite: false, side: DoubleSide });
  M.concrete = new MeshLambertMaterial({ map: tConcrete(), side: DoubleSide });
  M.concreteDark = new MeshLambertMaterial({ map: tConcrete(), color: '#7A7F86', side: DoubleSide });
  M.tiles = new MeshLambertMaterial({ map: tTiles(), side: DoubleSide });
  M.floor = new MeshLambertMaterial({ map: tFloor() });
  M.tactile = new MeshLambertMaterial({ map: tTactile() });
  M.ceil = new MeshLambertMaterial({ map: tCeil(), side: DoubleSide });
  M.ballast = new MeshLambertMaterial({ map: tBallast() });
  M.grass = new MeshLambertMaterial({ map: tGrass() });
  M.asph = new MeshLambertMaterial({ map: tAsphalt() });
  M.fence = new MeshLambertMaterial({ map: tFence(), transparent: true, alphaTest: 0.3, side: DoubleSide });
  M.fac = [0, 1, 2, 3, 4].map(k => new MeshLambertMaterial({ map: tFacade(k) }));
  M.psdLeaf = new MeshLambertMaterial({ map: tPSD(), transparent: true, depthWrite: false, side: DoubleSide });
  M.stop = new MeshLambertMaterial({ map: tStop() });
  M.endw = new MeshLambertMaterial({ map: tEndWall(), emissive: new Color('#3a3a36') });
  M.post = POSTERS.map((_, i) => new MeshLambertMaterial({ map: tPoster(i), emissive: new Color('#555') }));
  M.dial = new MeshBasicMaterial({ map: tDial() });
  M.face = new MeshLambertMaterial({ map: tFace(), emissive: new Color('#333') });
}

/* ================= 화면(계기판·안내기) ================= */
function mkScreen(w, h) { const [c, x] = cvs(w, h); const t = tex(c, false); return { c, x, t, mat: new MeshBasicMaterial({ map: t }), last: '' }; }
function drawLED(F) {
  const s = dyn.led; if (!s) return;
  const txt = F.phase === 'run' ? `다음 역은 ${F.next}역입니다  ·  ${F.line}  ·  내리실 문은 ${F.nextSide > 0 ? '오른쪽' : '왼쪽'}입니다` : `이번 역은 ${F.cur}역입니다  ·  ${F.line}`;
  const x = s.x, W = s.c.width, H = s.c.height;
  const now = performance.now();
  if (s.last === txt && now - (s.lastT || 0) < 60) return;
  if (s.last !== txt) { s.last = txt; s.off = 0; }
  s.lastT = now;
  x.fillStyle = '#100F0E'; x.fillRect(0, 0, W, H);
  x.font = JUA(40); x.textBaseline = 'middle'; x.fillStyle = '#FFB547';
  const tw = x.measureText(txt).width;
  if (tw < W - 20) { x.textAlign = 'center'; x.fillText(txt, W / 2, H / 2 + 2); }
  else { x.textAlign = 'left'; s.off = (s.off + 3) % (tw + 120); x.fillText(txt, W - s.off, H / 2 + 2); x.fillText(txt, W - s.off + tw + 120, H / 2 + 2); }
  x.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < H; i += 4) x.fillRect(0, i, W, 1);
  s.t.needsUpdate = true;
}
function drawMonitor(F) {
  const s = dyn.mon; if (!s) return;
  const run = F.phase === 'run', d = Math.max(0, Math.round(F.remain));
  const key = `${F.cur}|${F.next}|${run}|${d}|${Math.round(F.v * 3.6)}|${F.doorT > 0.02}|${F.help}|${new Date().getSeconds()}`;
  if (s.last === key) return; s.last = key;
  const x = s.x, W = s.c.width, H = s.c.height;
  x.fillStyle = '#121722'; x.fillRect(0, 0, W, H);
  x.fillStyle = F.lc; x.fillRect(0, 0, W, 58);
  x.fillStyle = '#fff'; x.font = JUA(34); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(F.line, 18, 31);
  x.textAlign = 'right'; x.font = PRE(28, 800);
  const t = new Date(); x.fillText(`${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}`, W - 16, 31);
  x.textAlign = 'left'; x.fillStyle = '#9AA3B5'; x.font = JUA(28); x.fillText(run ? '다음 역' : '이번 역', 18, 98);
  x.fillStyle = '#fff'; x.font = JUA(58); x.fillText(run ? F.next : F.cur, 150, 100);
  x.fillStyle = '#9AA3B5'; x.font = JUA(28); x.fillText('깃발까지', 18, 166);
  x.fillStyle = run && d < 60 ? '#FFB547' : '#7EE0A8'; x.font = PRE(54, 800); x.textAlign = 'right'; x.fillText(run ? `${d} m` : '도착', W - 18, 168);
  // 거리 막대
  const p = run ? clamp(1 - d / Math.max(1, F.seg), 0, 1) : 1;
  x.fillStyle = '#2A3242'; rrect(x, 18, 200, W - 36, 14, 7); x.fill();
  x.fillStyle = F.lc; rrect(x, 18, 200, Math.max(14, (W - 36) * p), 14, 7); x.fill();
  // 칸 표시(문 열림 노랑)
  const open = F.doorT > 0.02, cw = (W - 36 - 9 * 6) / 10;
  for (let i = 0; i < 10; i++) {
    x.fillStyle = open ? '#F9C965' : '#36A275'; rrect(x, 18 + i * (cw + 6), 232, cw, 34, 6); x.fill();
    x.fillStyle = '#121722'; x.font = PRE(20, 800); x.textAlign = 'center'; x.fillText(String(10 - i), 18 + i * (cw + 6) + cw / 2, 250);
  }
  x.font = JUA(26); x.textAlign = 'left'; x.fillStyle = open ? '#F9C965' : '#9AA3B5';
  x.fillText(open ? `${F.side > 0 ? '오른쪽' : '왼쪽'} 문 열림` : '문 닫힘', 18, 292);
  x.textAlign = 'right'; x.fillStyle = F.help ? '#7EE0A8' : '#9AA3B5'; x.fillText(F.help ? '도우미 켬' : '도우미 끔', W - 18, 292);
  s.t.needsUpdate = true;
}

/* ================= 선로(철길) ================= */
function addTrack(bins, xAt, d0, d1, step, open) {
  // 레일 두 줄 + 침목(늘어놓기)
  const rail = bins.rail, pts = [];
  for (let d = d0; d <= d1 + 0.01; d += step) pts.push([xAt(d), -d]);
  [-0.7175, 0.7175].forEach(o => {
    const L = pts.map(([x, z], i) => { const n = pts[Math.min(i + 1, pts.length - 1)], p = pts[Math.max(i - 1, 0)], dx = n[0] - p[0], dz = n[1] - p[1], l = Math.hypot(dx, dz) || 1; return [x + o * (-dz / l) * -1, z + o * (dx / l) * -1]; });
    rail.add(ribbon(L.map(([x, z]) => [x - 0.035, z]), -0.16, 0), '#6B625A');
    rail.add(ribbon(L.map(([x, z]) => [x + 0.035, z]), -0.16, 0), '#6B625A');
    bins.railTop.add(strip(L.map(([x, z]) => [x - 0.036, z]), L.map(([x, z]) => [x + 0.036, z]), 0.001), '#D9DCE0');
  });
  const n = Math.floor((d1 - d0) / 0.62), list = bins.sleepers;
  for (let i = 0; i <= n; i++) { const d = d0 + i * 0.62, x = xAt(d), x2 = xAt(d + 0.5); list.push([x, -d, Math.atan2(x2 - x, 0.5)]); }
  // 바닥
  const bedL = pts.map(([x, z]) => [x - (open ? 1.9 : 1.5), z]), bedR = pts.map(([x, z]) => [x + (open ? 1.9 : 1.5), z]);
  (open ? bins.ballast : bins.bed).add(strip(bedL, bedR, -0.3, 3));
  if (open) { bins.ballastSide.add(ribbon(bedL, -0.75, -0.3, 3, 3)); bins.ballastSide.add(ribbon(bedR, -0.75, -0.3, 3, 3)); }
}

/* ================= 세상 만들기 ================= */
function buildWorld(Wd) {
  const g = new Group();
  const open = Wd.env === 'open';
  const halls = Wd.halls.map(h => ({ ...h, a: h.at - PLAT - 14, b: h.at + 16, island: h.side < 0 }));
  const d0 = halls[0].a - 300, d1 = halls[halls.length - 1].b + 320;
  const hallAt = d => halls.find(h => d >= h.a && d <= h.b) || null;
  const OX = -4.2, OXI = -11.7;
  const ox = d => { let w = 0; halls.forEach(h => { if (!h.island) return; const dd = d < h.a ? h.a - d : d > h.b ? d - h.b : 0; w = Math.max(w, 1 - smooth(clamp(dd / 90, 0, 1))); }); return OX + (OXI - OX) * w; };
  const bins = {
    vc: new Bin(), glow: new Bin(), rail: new Bin(), railTop: new Bin(), sleepers: [],
    bed: new TBin(), ballast: new TBin(), ballastSide: new TBin(), conc: new TBin(), concD: new TBin(), tiles: new TBin(), floor: new TBin(),
    tactile: new TBin(), ceil: new TBin(), psdGlass: new TBin(), glass: new TBin(), stop: new TBin(), fence: new TBin(), grass: new TBin(), asph: new TBin(),
    fac: [0, 1, 2, 3, 4].map(() => new TBin()), people: new Bin(),
  };
  addTrack(bins, () => 0, d0, d1, 8, open);
  addTrack(bins, ox, d0, d1, 4, open);

  /* --- 굴(땅속) --- */
  if (!open) {
    const xl = d => hallAt(d) ? (hallAt(d).island ? OXI - 2.4 : -13.2) : ox(d) - 2.6;
    const xr = d => { const h = hallAt(d); return h ? (h.island ? 2.6 : 9.0) : 2.6; };
    // 구간 나누기: 역 밖은 띠로, 역 안은 상자로
    const cuts = [d0]; halls.forEach(h => cuts.push(h.a, h.b)); cuts.push(d1);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], b = cuts[i + 1]; if (b - a < 0.5) continue;
      if (hallAt((a + b) / 2)) continue;
      const ds = []; for (let d = a; d < b; d += 4) ds.push(d); ds.push(b);
      const L = ds.map(d => [xl(d), -d]), Rr = ds.map(d => [xr(d), -d]);
      bins.conc.add(ribbon(L, -0.3, 4.6, 5, 5)); bins.conc.add(ribbon(Rr, -0.3, 4.6, 5, 5));
      // 둥근 어깨 + 천장
      const Lh = ds.map(d => [xl(d) + 0.6, -d]), Rh = ds.map(d => [xr(d) - 0.6, -d]);
      bins.conc.add(haunch(L, Lh, 4.6, 5.2)); bins.conc.add(haunch(Rr, Rh, 4.6, 5.2));
      bins.concD.add(strip(Lh, Rh, 5.2, 5, -1));
      bins.concD.add(strip(L, Rr, -0.31, 5));
      // 벽 등·전선·신호
      for (let d = Math.ceil(a / 12) * 12; d < b; d += 12) {
        const xr0 = xr(d), xl0 = xl(d);
        bins.glow.add(B(0.08, 0.12, 1.1, xr0 - 0.05, 3.9, -d), '#FFF3D6');
        bins.vc.add(B(0.12, 0.2, 1.3, xr0 - 0.06, 3.9, -d), '#4A4F57');
        if (Math.round(d / 12) % 2 === 0) { bins.glow.add(B(0.08, 0.12, 1.1, xl0 + 0.05, 3.9, -d), '#FFF3D6'); bins.vc.add(B(0.12, 0.2, 1.3, xl0 + 0.06, 3.9, -d), '#4A4F57'); }
      }
      [2.3, 2.5, 2.7].forEach(y => bins.vc.add(ribbon(Rr.map(([x, z]) => [x - 0.07, z]), y, y + 0.06), '#2B2F36'));
      bins.vc.add(strip(Rr.map(([x, z]) => [x - 0.03, z]), Rr.map(([x, z]) => [x - 0.32, z]), 2.18), '#5A5F66');
      for (let d = Math.ceil(a / 160) * 160 + 60; d < b - 20; d += 160) {
        bins.vc.add(B(0.3, 0.8, 0.25, xr(d) - 0.25, 2.0, -d), '#2B2F36');
        bins.glow.add(B(0.05, 0.14, 0.14, xr(d) - 0.42, 2.18, -d), '#5BE38E');
        bins.glow.add(B(0.05, 0.14, 0.14, xr(d) - 0.42, 1.95, -d), '#3A1F1F');
        bins.vc.add(C(0.04, 2.0, xr(d) - 0.25, 1.0, -d, 6), '#3A3F47');
      }
      // 거리 표
      for (let d = Math.ceil(a / 50) * 50; d < b; d += 50) bins.vc.add(B(0.03, 0.3, 0.4, xr(d) - 0.03, 1.4, -d), '#F4F5F7');
    }
  } else {
    /* --- 땅 위 --- */
    const ground = new PlaneGeometry(900, d1 - d0 + 400); ground.rotateX(-Math.PI / 2); ground.translate(0, -0.76, -(d0 + d1) / 2);
    uvs(ground, 900 / 6, (d1 - d0 + 400) / 6); bins.grass.add(ground);
    // 길
    [24, -30].forEach(x => { const r = new PlaneGeometry(9, d1 - d0 + 400); r.rotateX(-Math.PI / 2); r.translate(x, -0.74, -(d0 + d1) / 2); uvs(r, 1, (d1 - d0 + 400) / 9); bins.asph.add(r); });
    // 울타리
    const ds = []; for (let d = d0; d < d1; d += 6) ds.push(d); ds.push(d1);
    bins.fence.add(ribbon(ds.map(d => [4.6, -d]), -0.7, 1.0, 2.4, 1.7));
    bins.fence.add(ribbon(ds.map(d => [ox(d) - 4.4, -d]), -0.7, 1.0, 2.4, 1.7));
    // 전차선 기둥(문 모양 틀) + 전선
    for (let d = Math.ceil(d0 / 45) * 45; d < d1; d += 45) {
      const o = ox(d), xa = 3.3, xb = o - 3.3;
      bins.vc.add(B(0.32, 7.6, 0.32, xa, 3.05, -d), '#5D6672'); bins.vc.add(B(0.32, 7.6, 0.32, xb, 3.05, -d), '#5D6672');
      bins.vc.add(B(xa - xb + 0.4, 0.34, 0.3, (xa + xb) / 2, 6.75, -d), '#5D6672');
      bins.vc.add(B(0.06, 1.1, 0.06, 0, 6.1, -d), '#3A3F47'); bins.vc.add(B(0.06, 1.1, 0.06, o, 6.1, -d), '#3A3F47');
      bins.vc.add(B(0.9, 0.05, 0.05, 0, 5.55, -d), '#3A3F47'); bins.vc.add(B(0.9, 0.05, 0.05, o, 5.55, -d), '#3A3F47');
    }
    const cw = (xf, y) => { const p = ds.map(d => [xf(d), -d]); bins.rail.add(ribbon(p.map(([x, z]) => [x - 0.012, z]), y - 0.025, y + 0.025), '#2B2F36'); };
    cw(() => 0, 5.3); cw(ox, 5.3); cw(() => 0, 6.55); cw(ox, 6.55);
    // 건물·나무
    const r = rng(Wd.id * 31 + 7);
    [1, -1].forEach(side => {
      let d = d0;
      while (d < d1) {
        const w = 14 + r() * 22, dep = 12 + r() * 18, h = 8 + r() * (r() < 0.25 ? 70 : 32);
        const x0 = side > 0 ? 31 + r() * 14 : -37 - r() * 14, k = Math.floor(r() * 5);
        const bx = side > 0 ? x0 + dep / 2 : x0 - dep / 2;
        const geo = new BoxGeometry(dep, h, w); geo.translate(bx, h / 2 - 0.75, -(d + w / 2));
        uvs(geo, Math.max(dep, w) / 12, h / 12); bins.fac[k].add(geo);
        bins.vc.add(B(dep + 0.4, 0.5, w + 0.4, bx, h - 0.5, -(d + w / 2)), '#8C939C');
        d += w + 4 + r() * 10;
      }
      for (let t = d0; t < d1; t += 9 + r() * 14) {
        const x = side > 0 ? 7 + r() * 11 : ox(t) - 8 - r() * 9, s = 0.8 + r() * 0.8;
        bins.vc.add(C(0.14 * s, 2 * s, x, -0.75 + s, -t, 6), '#7A5A40');
        bins.vc.add(new IcosahedronGeometry(1.5 * s, 0).translate(x, -0.75 + 2.7 * s, -t), r() < 0.5 ? '#4F8F4A' : '#6BA45A');
      }
    });
  }

  /* --- 역 --- */
  halls.forEach((h, hi) => buildHall(g, bins, h, Wd, open, ox, hi));

  // 침목
  const sl = new InstancedMesh(new BoxGeometry(2.4, 0.16, 0.24), new MeshLambertMaterial({ color: open ? '#8E8A84' : '#7C7A76' }), bins.sleepers.length);
  const o3 = new Object3D();
  bins.sleepers.forEach(([x, z, a], i) => { o3.position.set(x, -0.24, z); o3.rotation.set(0, a, 0); o3.updateMatrix(); sl.setMatrixAt(i, o3.matrix); });
  g.add(sl);
  // 모아 그리기
  const add = m => { if (m) g.add(m); };
  add(bins.vc.mesh(M.vc)); add(bins.glow.mesh(M.glow)); add(bins.rail.mesh(M.vc)); add(bins.railTop.mesh(M.glow));
  add(bins.bed.mesh(M.concreteDark)); add(bins.ballast.mesh(M.ballast)); add(bins.ballastSide.mesh(M.ballast));
  add(bins.conc.mesh(M.concrete)); add(bins.concD.mesh(M.concreteDark)); add(bins.tiles.mesh(M.tiles)); add(bins.floor.mesh(M.floor));
  add(bins.tactile.mesh(M.tactile)); add(bins.ceil.mesh(M.ceil)); add(bins.stop.mesh(M.stop));
  add(bins.fence.mesh(M.fence)); add(bins.grass.mesh(M.grass)); add(bins.asph.mesh(M.asph));
  bins.fac.forEach((b, k) => add(b.mesh(M.fac[k])));
  add(bins.people.mesh(M.vc));
  add(bins.glass.mesh(M.glass)); add(bins.psdGlass.mesh(M.psdGlass));
  return g;
}
// 벽 위 비스듬한 어깨
function haunch(Wp, Ip, y0, y1) {
  const pos = [], nor = [], uv = [];
  for (let i = 0; i < Wp.length - 1; i++) {
    const a = [Wp[i][0], y0, Wp[i][1]], b = [Wp[i + 1][0], y0, Wp[i + 1][1]], c = [Ip[i + 1][0], y1, Ip[i + 1][1]], d = [Ip[i][0], y1, Ip[i][1]];
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let k = 0; k < 6; k++) nor.push(0, -0.7, 0);
    uv.push(0, 0, 1, 0, 1, 0.2, 0, 0, 1, 0.2, 0, 0.2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function buildHall(g, bins, h, Wd, open, ox, hi) {
  const s = h.side, a = h.a, b = h.b, len = b - a, zc = -(a + b) / 2, lc = Wd.lc;
  const OXI = -11.7;
  // 승강장 판(우리 쪽)
  const pw = h.island ? 8.2 : 7.0;
  const px0 = s * 1.75, px1 = s * (1.75 + pw), pcx = (px0 + px1) / 2;
  const plat = (x0, x1) => {
    const cx = (x0 + x1) / 2, w = Math.abs(x1 - x0);
    bins.vc.add(B(w, PY + 0.75, len, cx, (PY - 0.75) / 2, zc), '#9EA2A8');
    const top = new PlaneGeometry(w, len); top.rotateX(-Math.PI / 2); top.translate(cx, PY + 0.002, zc); uvs(top, w / 2, len / 2); bins.floor.add(top);
  };
  plat(px0, px1);
  // 점자 블록(안전선)
  const tac = new PlaneGeometry(0.4, len - 4); tac.rotateX(-Math.PI / 2); tac.translate(s * 2.75, PY + 0.006, zc); uvs(tac, 1, (len - 4) / 0.4); bins.tactile.add(tac);
  // 반대쪽 승강장
  let ox0 = null;
  if (h.island) { ox0 = OXI; const t2 = new PlaneGeometry(0.4, len - 4); t2.rotateX(-Math.PI / 2); t2.translate(OXI + 2.75, PY + 0.006, zc); uvs(t2, 1, (len - 4) / 0.4); bins.tactile.add(t2); }
  else { ox0 = -4.2; plat(-5.95, -12.95); const t2 = new PlaneGeometry(0.4, len - 4); t2.rotateX(-Math.PI / 2); t2.translate(-6.95, PY + 0.006, zc); uvs(t2, 1, (len - 4) / 0.4); bins.tactile.add(t2); }

  // 스크린도어: 우리 쪽(움직임) + 반대쪽(닫힘)
  const leaves = [];
  const psdLine = (x, doors, movable) => {
    const doorsZ = doors.map(dd => -dd).sort((p, q) => p - q);
    // 고정 유리 + 기둥
    let prev = -(h.at + 1.5);
    const zs = [...doorsZ, -(h.at - 201.5)];
    const edges = [];
    doorsZ.forEach(z => edges.push([z - 1.0, z + 1.0]));
    let z0 = -(h.at + 1.0);
    const segs = []; edges.forEach(([e0, e1]) => { if (e0 > z0 + 0.05) segs.push([z0, e0]); z0 = e1; }); segs.push([z0, -(h.at - 201)]);
    segs.forEach(([p, q]) => {
      if (q - p < 0.05) return;
      const gg = new PlaneGeometry(q - p, 2.1); gg.rotateY(Math.PI / 2); gg.translate(x, PY + 1.08, (p + q) / 2); bins.psdGlass.add(gg);
      for (let z = p; z <= q + 0.01; z += Math.max(0.6, (q - p) / Math.ceil((q - p) / 1.6))) bins.vc.add(B(0.08, 2.12, 0.08, x, PY + 1.07, z), '#8D96A2');
    });
    void prev; void zs;
    // 머리 띠
    bins.vc.add(B(0.3, 0.42, 203, x, PY + 2.34, -(h.at - 100)), '#3A404B');
    bins.vc.add(B(0.32, 0.1, 203, x, PY + 2.18, -(h.at - 100)), lc);
    bins.vc.add(B(0.12, 0.06, 203, x, PY + 0.03, -(h.at - 100)), '#7B838F');
    if (movable) doorsZ.forEach(z => { leaves.push([x, z, -1]); leaves.push([x, z, 1]); });
    else doorsZ.forEach(z => { const gg = new PlaneGeometry(2.0, 2.1); gg.rotateY(Math.PI / 2); gg.translate(x, PY + 1.08, z); bins.psdGlass.add(gg); bins.vc.add(B(0.06, 2.12, 0.06, x, PY + 1.07, z), '#8D96A2'); });
  };
  const doorDs = []; for (let k = 0; k < NCAR; k++) DOOR_OFF.forEach(o => doorDs.push(h.at - (k * CAR + o)));
  psdLine(s * 1.8, doorDs, true);
  if (h.island) psdLine(OXI + 1.8, doorDs, false); else psdLine(-5.98, doorDs, false);
  // 움직이는 스크린도어 문짝
  const lg = new BoxGeometry(0.04, 2.08, 1.0);
  const im = new InstancedMesh(lg, M.psdLeaf, leaves.length);
  im.userData = { leaves, at: h.at, side: s, last: -1 };
  g.add(im); setLeaves(im, 0);
  (dyn.psd = dyn.psd || []).push(im);

  // 기둥
  const colX = h.island ? (px0 + px1) / 2 : s * 5.6;
  for (let d = a + 8; d < b - 4; d += 10) {
    if (open) { bins.vc.add(B(0.3, 4.0, 0.3, colX, PY + 2.0, -d), '#6E7783'); continue; }
    bins.vc.add(B(0.62, 4.9, 0.62, colX, PY + 2.45, -d), '#E9EBEE');
    bins.vc.add(B(0.64, 0.3, 0.64, colX, PY + 1.0, -d), lc);
  }
  if (!h.island) for (let d = a + 8; d < b - 4; d += 10) bins.vc.add(B(0.62, open ? 4.0 : 4.9, 0.62, -9.6, PY + (open ? 2.0 : 2.45), -d), open ? '#6E7783' : '#E9EBEE');

  // 벽·천장
  const XL = h.island ? OXI - 2.4 : -13.2, XR = h.island ? 2.6 : 9.0, HT = 6.2;
  if (!open) {
    // 뒤 벽(타일 + 노선색 띠)
    const wallAt = (x, f) => { const gg = new PlaneGeometry(len, HT - PY); gg.rotateY(f * Math.PI / 2); gg.translate(x, PY + (HT - PY) / 2, zc); uvs(gg, len / 1.6, (HT - PY) / 1.6); bins.tiles.add(gg); bins.vc.add(B(0.05, 0.35, len, x - f * 0.03, PY + 2.7, zc), lc); };
    if (h.island) { wallAt(XR - 0.01, -1); wallAt(XL + 0.01, 1); }
    else { wallAt(XR - 0.01, -1); wallAt(XL + 0.01, 1); }
    // 천장 + 등
    const cg = new PlaneGeometry(XR - XL, len); cg.rotateX(Math.PI / 2); cg.translate((XL + XR) / 2, HT, zc); uvs(cg, (XR - XL) / 4, len / 4); bins.ceil.add(cg);
    const lampX = h.island ? [s * 0.0, (px0 + px1) / 2 - 1.6, (px0 + px1) / 2 + 1.6, OXI] : [0, s * 3.6, s * 7.2, -4.2, -8.6, -11.8];
    lampX.forEach(x => bins.glow.add(B(0.28, 0.06, len - 6, x, HT - 0.04, zc), '#FFFDF4'));
    // 끝 벽(굴 입구 둘레)
    [a, b].forEach(d => {
      const tl = ox(d) - 2.6, tr = 2.6, z = -d;
      if (tl > XL) bins.tiles.add(uvs(B(tl - XL, HT + 0.3, 0.3, (XL + tl) / 2, (HT - 0.3) / 2, z), 2, 2));
      if (tr < XR) bins.tiles.add(uvs(B(XR - tr, HT + 0.3, 0.3, (tr + XR) / 2, (HT - 0.3) / 2, z), 2, 2));
      bins.tiles.add(uvs(B(tr - tl, HT - 5.2, 0.3, (tl + tr) / 2, (HT + 5.2) / 2, z), 2, 1));
    });
    // 선로 바닥
    const fl = new PlaneGeometry(XR - XL, len); fl.rotateX(-Math.PI / 2); fl.translate((XL + XR) / 2, -0.32, zc); uvs(fl, (XR - XL) / 5, len / 5); bins.concD.add(fl);
  } else {
    // 지붕(차양)
    const roofX = h.island ? [OXI + 1.2, s * 1.2] : [s * 1.2, s * 9.2];
    bins.vc.add(B(Math.abs(roofX[1] - roofX[0]) + 1.4, 0.22, len - 6, (roofX[0] + roofX[1]) / 2, 5.3, zc), '#C7CCD3');
    bins.vc.add(B(Math.abs(roofX[1] - roofX[0]) + 1.6, 0.12, len - 5.8, (roofX[0] + roofX[1]) / 2, 5.45, zc), '#7F8894');
    bins.glow.add(B(0.25, 0.04, len - 10, s * 3.4, 5.17, zc), '#FFFDF4');
    if (!h.island) {
      bins.vc.add(B(8.6, 0.22, len - 6, -9.4, 5.3, zc), '#C7CCD3');
      bins.glow.add(B(0.25, 0.04, len - 10, -8.0, 5.17, zc), '#FFFDF4');
      const wg = new PlaneGeometry(len, 2.2); wg.rotateY(Math.PI / 2); wg.translate(-12.9, PY + 1.1, zc); bins.glass.add(wg);
    }
    const wg2 = new PlaneGeometry(len, 2.2); wg2.rotateY(Math.PI / 2); wg2.translate(px1 - s * 0.1, PY + 1.1, zc); bins.glass.add(wg2);
  }

  // 역 이름판: 뒤 벽(선로 쪽 보게) + 머리 위 매단 판
  const nm = h.name, sign = new MeshLambertMaterial({ map: tSign(nm, lc, Wd.lineKo, h.next), emissive: new Color('#555'), side: DoubleSide });
  const sb = new TBin();
  const backX = open ? px1 - s * 0.15 : (h.island ? null : XR - 0.02);
  if (backX !== null) for (let d = h.at - 15; d > h.at - 200; d -= 30) { const pg = new PlaneGeometry(3.6, 0.79); pg.rotateY(-s * Math.PI / 2); pg.translate(backX, PY + 2.2, -d); sb.add(pg); }
  for (let d = h.at - 25; d > h.at - 200; d -= 40) {
    const pg = new PlaneGeometry(2.6, 0.57); pg.translate(s * 3.4, open ? 4.6 : 4.9, -d); sb.add(pg);
    bins.vc.add(B(0.04, 0.6, 0.04, s * 3.4 - 1.0, (open ? 4.6 : 4.9) + 0.55, -d), '#5D6672'); bins.vc.add(B(0.04, 0.6, 0.04, s * 3.4 + 1.0, (open ? 4.6 : 4.9) + 0.55, -d), '#5D6672');
  }
  const sm = sb.mesh(sign); if (sm) { sm.userData.tex = sign.map; g.add(sm); }

  // 멈춤 표지(운전석에서 보이게, 승강장 반대편)
  const sx = h.island ? 2.2 : -2.15;
  bins.vc.add(C(0.05, 2.2, sx, 1.1, -h.at, 8), '#3A3F47');
  const sp = new PlaneGeometry(0.9, 0.9); sp.translate(sx, 2.45, -h.at + 0.03); bins.stop.add(sp);
  const sp2 = new PlaneGeometry(0.9, 0.9); sp2.rotateY(Math.PI); sp2.translate(sx, 2.45, -h.at - 0.03); bins.stop.add(sp2);
  bins.vc.add(B(0.96, 0.96, 0.04, sx, 2.45, -h.at + 0.0), '#1E2330');
  // 승강장 바닥 정차 표시(노란 띠)
  bins.vc.add(B(0.9, 0.01, 0.25, s * 2.2, PY + 0.008, -h.at), '#F2C230');

  // 기다리는 사람(우리 쪽) + 반대쪽 조금
  const r = rng(h.st * 17 + 3);
  h.people.forEach(p => {
    const x = s * (2.95 + clamp((p.x - 2.9) / 3.6, 0, 1) * (pw - 1.9)), d = h.at + p.z;
    if (d > h.b - 2 || d < h.a + 2) return;
    const kid = p.h < 1.35, o = randPerson(r, r() < 0.25 ? 'stand' : 'stand');
    o.shirt = p.c; o.hair = r() < 0.7 ? pick(r, HAIR) : p.c2;
    bins.people.add(placed(personGeo(o), x, PY, -d, s * Math.PI / 2 + (r() - 0.5) * 0.8, kid ? 0.72 : 0.95 + r() * 0.12), '#ffffff');
  });
  for (let k = 0; k < 8; k++) {
    const d = h.at - 10 - r() * 180, x = h.island ? OXI + 2.9 + r() * 3 : -7.1 - r() * 4.5;
    bins.people.add(placed(personGeo(randPerson(r, 'stand')), x, PY, -d, -Math.PI / 2 + (r() - 0.5) * 1.0, 0.95 + r() * 0.1), '#ffffff');
  }
  // 의자
  for (let d = a + 13; d < b - 8; d += 20) {
    const x = h.island ? (px0 + px1) / 2 + 1.6 * s : s * 7.4;
    bins.vc.add(B(0.5, 0.08, 2.2, x, PY + 0.45, -d), '#537DDB'); bins.vc.add(B(0.08, 0.5, 2.2, x + s * 0.22, PY + 0.7, -d), '#537DDB');
    bins.vc.add(B(0.4, 0.45, 0.06, x, PY + 0.22, -d - 1.0), '#8D96A2'); bins.vc.add(B(0.4, 0.45, 0.06, x, PY + 0.22, -d + 1.0), '#8D96A2');
  }
}
// people bin 은 색을 이미 칠했으니 다시 칠하지 않게
Bin.prototype.add = function (g, hex) { if (g.attributes.color && hex === '#ffffff') { this.g.push(ensureUV(nonIdx(g))); return this; } this.g.push(paint(g, hex)); return this; };

function setLeaves(im, t) {
  const { leaves } = im.userData, o3 = new Object3D(), e = smooth(clamp(t, 0, 1));
  leaves.forEach(([x, z, dir], i) => { o3.position.set(x, PY + 1.06, z + dir * (0.5 + e * 0.96)); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); });
  im.instanceMatrix.needsUpdate = true; im.userData.last = t;
}

/* ================= 열차 ================= */
const SPANS = (() => {
  const doors = DOOR_OFF.map(o => [o - 0.65, o + 0.65]), solid = []; let z = 0;
  doors.forEach(([a, b]) => { solid.push([z, a]); z = b; }); solid.push([z, 19.6]);
  return { doors, solid };
})();
function carSide(bin, glassB, k, sgn, inner, body, lc, cab) {
  const z0 = k * CAR, x = sgn * (inner ? HW - 0.07 : HW), th = 0.05;
  const yL = inner ? FLOOR : 0.98, yW0 = 1.95, yW1 = 2.95, yU = inner ? 3.3 : 3.5;
  SPANS.solid.forEach(([a0, b0], si) => {
    const a = si === 0 && cab ? CABL : a0, b = b0; if (b - a < 0.05) return;
    const zc = z0 + (a + b) / 2, L = b - a;
    bin.add(B(th, yW0 - yL, L, x, (yL + yW0) / 2, zc), body);
    bin.add(B(th, yU - yW1, L, x, (yW1 + yU) / 2, zc), body);
    // 창: 기둥 사이 유리
    const ea = a + 0.22, eb = b - 0.22;
    bin.add(B(th, yW1 - yW0, 0.22, x, (yW0 + yW1) / 2, z0 + a + 0.11), body);
    bin.add(B(th, yW1 - yW0, 0.22, x, (yW0 + yW1) / 2, z0 + b - 0.11), body);
    if (eb > ea) {
      const n = Math.max(1, Math.round((eb - ea) / 1.35)), pw = (eb - ea) / n;
      for (let i = 1; i < n; i++) bin.add(B(th, yW1 - yW0, 0.12, x, (yW0 + yW1) / 2, z0 + ea + i * pw), inner ? body : '#2F3742');
      if (!inner) { const gg = new PlaneGeometry(eb - ea, yW1 - yW0); gg.rotateY(Math.PI / 2); gg.translate(x * 1.002, (yW0 + yW1) / 2, z0 + (ea + eb) / 2); glassB.add(gg); }
      // 창틀 검은 테
      if (!inner) { bin.add(B(th + 0.01, 0.05, eb - ea, x, yW0 + 0.025, z0 + (ea + eb) / 2), '#2F3742'); bin.add(B(th + 0.01, 0.05, eb - ea, x, yW1 - 0.025, z0 + (ea + eb) / 2), '#2F3742'); }
    }
    if (!inner) { bin.add(B(0.012, 0.14, L, x + sgn * 0.03, 1.78, zc), lc); bin.add(B(0.012, 0.05, L, x + sgn * 0.03, 3.36, zc), lc); }
  });
  SPANS.doors.forEach(([a, b]) => {
    const zc = z0 + (a + b) / 2;
    bin.add(B(th, yU - 3.05, b - a, x, (3.05 + yU) / 2, zc), body);
    if (!inner) bin.add(B(th, FLOOR - yL, b - a, x, (yL + FLOOR) / 2, zc), '#3A3F47');
    bin.add(B(th + 0.02, 0.06, b - a + 0.1, x, 3.07, zc), '#7B838F');
  });
}
function roofGeo(z0, len) {
  const r = 4, half = Math.asin(HW / r);
  const g = new CylinderGeometry(r, r, len, 18, 1, true, Math.PI - half, half * 2);
  g.rotateX(Math.PI / 2); g.translate(0, 3.5 - r * Math.cos(half), z0 + len / 2);
  return g;
}
function buildTrain(lc, env) {
  const g = new Group(), bin = new Bin(), inB = new Bin(), glassB = new TBin(), windB = new TBin(), glowB = new Bin(), endB = new TBin(), ppl = new Bin();
  const body = '#D6DAE0', r = rng(4242);
  for (let k = 0; k < NCAR; k++) {
    const z0 = k * CAR, cab = k === 0;
    [-1, 1].forEach(sg => carSide(bin, glassB, k, sg, false, body, lc, cab));
    bin.add(roofGeo(z0 + (cab ? 0.7 : 0), 19.6 - (cab ? 0.7 : 0)), '#C3C8CF');
    bin.add(B(2 * HW, 0.17, 19.6, 0, 0.98 + 0.085, z0 + 9.8), '#3A3F47');
    if (!cab) bin.add(B(2 * HW, 2.55, 0.06, 0, 0.98 + 1.27, z0 + 0.03), body);
    bin.add(B(2 * HW, 2.55, 0.06, 0, 0.98 + 1.27, z0 + 19.57), body);
    // 연결막
    if (k < NCAR - 1) bin.add(B(2.0, 2.4, 0.42, 0, 2.2, z0 + 19.8), '#2B2F36');
    // 대차·바퀴·바닥 밑 기기
    [3.2, 16.4].forEach(bz => {
      bin.add(B(2.5, 0.42, 2.7, 0, 0.62, z0 + bz), '#2B2F36');
      [-1.1, 1.1].forEach(dz => [-0.78, 0.78].forEach(dx => bin.add(C(0.43, 0.14, dx, 0.43, z0 + bz + dz, 14, 'x'), '#3A3F47')));
      bin.add(B(0.3, 0.3, 0.5, 0, 0.75, z0 + bz), '#1E2128');
    });
    for (let q = 6; q < 14; q += 2.6) bin.add(B(2.2, 0.45, 2.0, 0, 0.72, z0 + q), r() < 0.5 ? '#3A3F47' : '#4A4F57');
    // 지붕 냉방기
    bin.add(B(1.6, 0.28, 3.6, 0, 3.92, z0 + 5.5), '#B5BAC1'); bin.add(B(1.6, 0.28, 3.6, 0, 3.92, z0 + 14.0), '#B5BAC1');
    // 바닥·천장(안이 비어 보이지 않게)
    bin.add(B(2 * HW - 0.1, 0.05, 19.4, 0, FLOOR - 0.03, z0 + 9.8), '#8D8C86');
    // 칸 안 사람(창밖에서 보이게)
    if (k !== 1) for (let q = 0; q < 5; q++) {
      const sz = z0 + 3.6 + r() * 13, sg = r() < 0.5 ? -1 : 1, sit = r() < 0.6;
      ppl.add(placed(personGeo(randPerson(r, sit ? 'sit' : 'strap')), sit ? sg * 1.12 : sg * 0.45, FLOOR, sz, sit ? sg * Math.PI / 2 : (r() < 0.5 ? 0 : Math.PI)), '#ffffff');
    }
  }
  // 앞머리(기관실): 은색 몸 + 검은 큰 앞유리 + 노선색 띠
  const nb = '#E4E7EC';
  bin.add(B(2 * HW, 0.98, 0.3, 0, 1.47, 0.15), nb);
  bin.add(B(2 * HW + 0.01, 0.2, 0.31, 0, 1.68, 0.15), lc);
  bin.add(B(2 * HW - 0.2, 0.2, 0.02, 0, 1.36, -0.005), '#1A1E25');
  bin.add(B(2 * HW + 0.02, 0.2, 0.36, 0, 1.02, 0.17), '#2B2F36');
  bin.add(B(0.5, 0.22, 0.5, 0, 0.9, -0.1), '#3A3F47');
  bin.add(B(2 * HW, 0.42, 1.0, 0, 3.6, 1.15), nb);
  bin.add(B(2 * HW, 0.32, 0.22, 0, 3.47, 0.66), nb);
  bin.add(B(2 * HW + 0.01, 0.05, 1.02, 0, 3.36, 1.15), lc);
  // 앞유리(비스듬): 어두운 유리
  const ang = Math.atan2(0.65, 1.5), Lw = Math.hypot(0.65, 1.5);
  const ws = new PlaneGeometry(2.96, Lw); ws.rotateX(-ang); ws.translate(0, 1.97 + 0.75, 0.3 + 0.325); windB.add(ws);
  [-1.51, 1.51].forEach(x => bin.add(B(0.1, Lw + 0.05, 0.1, x, 2.72, 0.63, 0, -ang), '#1A1E25'));
  bin.add(B(2 * HW, 0.07, 0.16, 0, 1.97, 0.3), '#1A1E25');
  bin.add(B(2 * HW, 0.07, 0.16, 0, 3.32, 0.95), '#1A1E25');
  // 기관실 옆벽
  [-1, 1].forEach(sg => {
    const sh = new Shape(); sh.moveTo(0, 0.98); sh.lineTo(CABL, 0.98); sh.lineTo(CABL, 3.5); sh.lineTo(0.95, 3.5); sh.lineTo(0.3, 1.96); sh.lineTo(0.3, 0.98); sh.lineTo(0, 0.98);
    const hole = new Path(); hole.moveTo(0.95, 2.1); hole.lineTo(1.45, 2.1); hole.lineTo(1.45, 3.0); hole.lineTo(0.95 + 0.25, 3.0); hole.lineTo(0.95, 2.4); hole.lineTo(0.95, 2.1); sh.holes.push(hole);
    const sg2 = new ShapeGeometry(sh); sg2.rotateY(-Math.PI / 2); sg2.translate(sg * HW, 0, 0);
    bin.add(sg2, nb);
    bin.add(B(0.012, 0.14, CABL - 0.3, sg * (HW + 0.03), 1.78, 0.3 + (CABL - 0.3) / 2), lc);
    const cg = new PlaneGeometry(0.5, 0.9); cg.rotateY(Math.PI / 2); cg.translate(sg * HW * 1.002, 2.55, 1.2); glassB.add(cg);
  });
  // 불빛
  [-1.0, 1.0].forEach(x => { glowB.add(B(0.34, 0.12, 0.03, x, 1.36, -0.02), '#FFF7DA'); glowB.add(B(0.12, 0.08, 0.03, x + (x > 0 ? 0.3 : -0.3), 1.36, -0.02), '#FF5A4A'); });
  // 행선 표시
  dyn.dest = mkScreen(512, 96);
  const dg = new PlaneGeometry(1.5, 0.27); dg.translate(0, 3.47, 0.54);
  const dm = new Mesh(dg, dyn.dest.mat); g.add(dm);
  // 집전기(땅 위 노선)
  if (env === 'open') {
    bin.add(B(1.0, 0.12, 0.8, 0, 3.9, 24), '#3A3F47');
    bin.add(B(0.05, 1.1, 0.05, 0, 4.4, 23.7, 0, 0.55), '#2B2F36'); bin.add(B(0.05, 1.1, 0.05, 0, 4.4, 24.3, 0, -0.55), '#2B2F36');
    bin.add(B(1.3, 0.05, 0.08, 0, 4.95, 24), '#2B2F36');
  }
  // 기관실 안: 계기판
  buildCab(g, inB, glowB, lc);
  // 객실(2번째 칸) 안
  buildInterior(g, inB, glassB, glowB, endB, ppl, lc);

  const add = m => { if (m) g.add(m); return m; };
  add(bin.mesh(M.vc)); add(inB.mesh(M.vcIn)); add(glowB.mesh(M.glow)); add(endB.mesh(M.endw)); add(ppl.mesh(M.vcIn));
  add(glassB.mesh(M.glass)); add(windB.mesh(M.wind));
  // 열차 문짝(양쪽)
  const leafMat = new MeshLambertMaterial({ map: tTrainLeaf(lc) });
  const leaves = [];
  for (let k = 0; k < NCAR; k++) DOOR_OFF.forEach(o => [-1, 1].forEach(sg => [-1, 1].forEach(dir => leaves.push([sg, k * CAR + o, dir]))));
  const im = new InstancedMesh(new BoxGeometry(0.04, 1.9, 0.65), leafMat, leaves.length);
  im.userData = { leaves, last: -1, side: 0 };
  g.add(im); dyn.tLeaves = im; setTrainLeaves(0, 1);
  // 그림자
  const sh = new Mesh(new PlaneGeometry(3.4, NCAR * CAR), new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.25, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.set(0, -0.1, NCAR * CAR / 2); g.add(sh);
  return g;
}
function setTrainLeaves(t, side) {
  const im = dyn.tLeaves; if (!im) return;
  const { leaves } = im.userData, o3 = new Object3D(), e = smooth(clamp(t, 0, 1));
  leaves.forEach(([sg, z, dir], i) => {
    const op = sg === side ? e : 0;
    o3.position.set(sg * (HW - 0.01), 2.1, z + dir * (0.325 + op * 0.62)); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix);
  });
  im.instanceMatrix.needsUpdate = true; im.userData.last = t; im.userData.side = side;
}
function buildCab(g, inB, glowB) {
  // 계기판 몸통(앞창 아래)
  inB.add(B(2 * HW - 0.1, 0.95, 0.75, 0, 1.6, 0.62), '#2B3038');
  const top = B(2 * HW - 0.1, 0.06, 0.8, 0, 2.1, 0.7, 0, 0.32); inB.add(top, '#353B45');
  inB.add(B(2 * HW - 0.1, 0.05, 0.08, 0, 2.16, 0.36), '#1E2229');
  // 옆벽·천장·뒤벽(안쪽)
  [-1, 1].forEach(sg => { inB.add(B(0.04, 0.9, CABL - 0.3, sg * (HW - 0.06), 1.6, 0.3 + (CABL - 0.3) / 2), '#3A404A'); inB.add(B(0.04, 0.5, CABL - 0.3, sg * (HW - 0.06), 3.25, 0.3 + (CABL - 0.3) / 2), '#3A404A'); });
  inB.add(B(2 * HW - 0.1, 0.04, CABL - 0.5, 0, 3.4, 0.5 + (CABL - 0.5) / 2), '#2B3038');
  inB.add(B(2 * HW - 0.1, 0.3, 0.1, 0, 3.25, 0.98), '#1E2229');
  // 속도계
  const dial = new Mesh(new PlaneGeometry(0.42, 0.42), M.dial);
  dial.position.set(-0.12, 2.15, 0.73); dial.rotation.x = -Math.PI / 2 + 0.32 + 0.9; g.add(dial);
  const ndl = new Group(); const nm = new Mesh(new BoxGeometry(0.012, 0.15, 0.004), new MeshBasicMaterial({ color: '#E2694C' })); nm.position.y = 0.065; ndl.add(nm);
  const hub = new Mesh(new CylinderGeometry(0.018, 0.018, 0.01, 12), new MeshBasicMaterial({ color: '#242A39' })); hub.rotation.x = Math.PI / 2; ndl.add(hub);
  ndl.position.set(0, 0, 0.004); dial.add(ndl); dyn.needle = ndl;
  // 작은 계기 셋
  [['전기', '#36A275'], ['제동', '#E2694C'], ['공기', '#537DDB']].forEach(([t, c], i) => {
    const m = new Mesh(new PlaneGeometry(0.18, 0.18), new MeshBasicMaterial({ map: tSmallDial(t, c) }));
    m.position.set(-0.78 + i * 0.2, 2.1, 0.7); m.rotation.x = dial.rotation.x; g.add(m);
  });
  // 안내 화면
  dyn.mon = mkScreen(512, 320);
  const mon = new Mesh(new PlaneGeometry(0.56, 0.35), dyn.mon.mat);
  mon.position.set(0.4, 2.33, 0.74); mon.rotation.x = -0.25; g.add(mon);
  inB.add(B(0.62, 0.41, 0.05, 0.4, 2.33, 0.705, 0, -0.25), '#14171D');
  // 표시등 줄
  dyn.lamps = [];
  ['운전', '문', '도우미'].forEach((t, i) => {
    const m = new Mesh(new PlaneGeometry(0.13, 0.05), new MeshBasicMaterial({ map: tLabel(t, 128, 48, '#3A404A', '#9AA3B5', 26) }));
    m.position.set(-0.78 + i * 0.17, 2.02, 0.56); m.rotation.x = dial.rotation.x; g.add(m); dyn.lamps.push(m);
    m.userData.on = new MeshBasicMaterial({ map: tLabel(t, 128, 48, i === 1 ? '#F9C965' : '#5BE38E', '#14171D', 26) }); m.userData.off = m.material;
  });
  // 운전 손잡이(가요·멈춰에 따라 움직임)
  const lever = new Group();
  const stick = new Mesh(new BoxGeometry(0.05, 0.34, 0.05), new MeshLambertMaterial({ color: '#8D96A2' })); stick.position.y = 0.17; lever.add(stick);
  const knob = new Mesh(new SphereGeometry(0.06, 12, 8), new MeshLambertMaterial({ color: '#E2694C' })); knob.position.y = 0.36; lever.add(knob);
  lever.position.set(-0.98, 2.12, 0.95); g.add(lever); dyn.lever = lever;
  inB.add(B(0.22, 0.04, 0.4, -0.98, 2.12, 0.95), '#1E2229');
  // 단추
  [['#E2694C', -0.35], ['#F9C965', -0.25], ['#36A275', 0.18], ['#537DDB', 0.28]].forEach(([c, x]) => glowB.add(C(0.025, 0.02, x, 2.07, 0.6, 12), c));
  // 큐비 인형(계기판 위)
  const cb = new Group();
  const face = new Mesh(new BoxGeometry(0.16, 0.16, 0.16), [M.vcIn, M.vcIn, M.vcIn, M.vcIn, M.face, M.vcIn].map((m, i) => i === 4 ? m : new MeshLambertMaterial({ color: '#4A6FC8', emissive: new Color('#222') })));
  face.rotation.y = Math.PI; cb.add(face);
  const cap = new Mesh(new SphereGeometry(0.085, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new MeshLambertMaterial({ color: '#3BA776' })); cap.position.y = 0.08; cb.add(cap);
  const bill = new Mesh(new BoxGeometry(0.1, 0.01, 0.07), cap.material); bill.position.set(0, 0.085, 0.09); cb.add(bill);
  cb.position.set(0.95, 2.3, 0.6); cb.rotation.y = -0.4 + Math.PI; g.add(cb); dyn.cubie = cb;
  // 이름표
  const tag = new Mesh(new PlaneGeometry(0.3, 0.07), new MeshBasicMaterial({ map: tLabel('큐비 열차', 256, 60, '#E9ECF0', '#242A39', 34) }));
  tag.position.set(-0.45, 2.27, 0.42); tag.rotation.x = -0.6; g.add(tag);
}
function buildInterior(g, inB, glassB, glowB, endB, ppl, lc) {
  const k = 1, z0 = k * CAR;
  [-1, 1].forEach(sg => carSide(inB, glassB, k, sg, true, '#ECEAE4', lc, false));
  // 바닥
  const fl = new PlaneGeometry(2 * HW - 0.14, 19.4); fl.rotateX(-Math.PI / 2); fl.translate(0, FLOOR + 0.005, z0 + 9.8);
  inB.add(fl, '#B9B6AE');
  inB.add(B(0.5, 0.004, 19.4, 0, FLOOR + 0.008, z0 + 9.8), '#A8A59D');
  // 천장 + 등 + 광고판
  inB.add(B(2.0, 0.03, 19.4, 0, 3.34, z0 + 9.8), '#F4F3EF');
  [-1, 1].forEach(sg => {
    const p = new PlaneGeometry(19.4, 0.55); p.rotateY(Math.PI / 2); p.rotateZ(0); p.translate(0, 0, 0);
    const sl = B(0.03, 0.62, 19.4, sg * 1.25, 3.17, z0 + 9.8, 0, 0, sg * 0.95); inB.add(sl, '#F4F3EF');
    glowB.add(B(0.2, 0.02, 18.6, sg * 0.62, 3.32, z0 + 9.8), '#FFFEF6');
  });
  // 광고(문 사이 칸마다)
  const posterB = POSTERS.map(() => new TBin());
  let pi = 0;
  SPANS.solid.forEach(([a, b]) => {
    for (let zz = a + 0.4; zz + 0.95 < b - 0.3; zz += 1.05) {
      [-1, 1].forEach(sg => { const p = new PlaneGeometry(0.95, 0.36); p.rotateY(-sg * Math.PI / 2); p.rotateZ(0); const m = new Matrix4().makeRotationZ(sg * 0.95); p.applyMatrix4(m); p.translate(sg * 1.235, 3.16, z0 + zz + 0.47); posterB[pi % POSTERS.length].add(p); pi++; });
    }
  });
  posterB.forEach((pb, i) => { const m = pb.mesh(M.post[i]); if (m) g.add(m); });
  // 긴 의자·기둥·손잡이
  const r = rng(99);
  SPANS.solid.forEach(([a, b], si) => {
    const pri = si === 0 || si === SPANS.solid.length - 1;
    const sa = a + (si === 0 ? 0.3 : 0.25), sb = b - (si === SPANS.solid.length - 1 ? 0.3 : 0.25), L = sb - sa, zc = z0 + (sa + sb) / 2;
    const seatCol = pri ? '#E06A7E' : '#4567B8';
    [-1, 1].forEach(sg => {
      inB.add(B(0.48, 0.1, L, sg * 1.2, FLOOR + 0.43, zc), seatCol);
      inB.add(B(0.1, 0.5, L, sg * 1.42, FLOOR + 0.72, zc, 0, 0, sg * 0.12), seatCol);
      inB.add(B(0.36, 0.38, L - 0.1, sg * 1.26, FLOOR + 0.19, zc), '#C9CCD2');
      // 칸막이(유리) + 기둥
      [sa, sb].forEach(z => {
        if (si === 0 && z === sa) return; if (si === SPANS.solid.length - 1 && z === sb) return;
        const gp = new PlaneGeometry(0.5, 1.15); gp.rotateY(0); gp.translate(sg * 1.2, FLOOR + 0.95, z0 + z); glassB.add(gp);
        inB.add(B(0.52, 0.04, 0.04, sg * 1.2, FLOOR + 1.53, z0 + z), '#C2C7CE');
        inB.add(C(0.022, 3.34 - FLOOR, sg * 0.93, (FLOOR + 3.34) / 2, z0 + z, 8), '#D5DAE0');
      });
      if (L > 3) inB.add(C(0.02, 3.34 - FLOOR - 0.5, sg * 0.93, (FLOOR + 0.5 + 3.34) / 2, zc, 8), '#D5DAE0');
      // 선반 + 손잡이 봉 + 손잡이
      inB.add(B(0.34, 0.03, L, sg * 1.25, 2.95, zc), '#B7BCC4');
      inB.add(C(0.016, L, sg * 0.75, 3.05, zc, 8, 'z'), '#D5DAE0');
      for (let z = sa + 0.3; z < sb - 0.2; z += 0.42) {
        inB.add(B(0.03, 0.2, 0.012, sg * 0.75, 2.93, z0 + z), '#F1F2F4');
        const ring = new TorusGeometry(0.07, 0.013, 4, 3); ring.rotateY(Math.PI / 2); ring.rotateX(Math.PI / 2 * 0); ring.translate(sg * 0.75, 2.76, z0 + z); inB.add(ring, lc);
      }
      // 앉은 사람
      const n = Math.floor(L / 0.48);
      for (let i = 0; i < n; i++) {
        if (r() < 0.42) continue;
        const z = sa + 0.24 + i * (L / n);
        if (z > 8.7 && z < 11.4) continue; // 창가 보기 자리는 비워 둠
        ppl.add(placed(personGeo(randPerson(r, 'sit')), sg * 1.12, FLOOR, z0 + z, sg * Math.PI / 2, 0.95 + r() * 0.08), '#ffffff');
      }
    });
  });
  // 서 있는 사람
  [3.2, 6.4, 13.6, 16.4].forEach((zz, i) => {
    const sg = i % 2 ? 1 : -1, z = zz + r() * 0.6;
    ppl.add(placed(personGeo(randPerson(r, 'strap')), sg * 0.62, FLOOR, z0 + z, sg > 0 ? Math.PI / 2 : -Math.PI / 2, 0.97), '#ffffff');
  });
  // 문 위 안내 화면
  dyn.led = mkScreen(1024, 96);
  const ledB = new TBin();
  DOOR_OFF.forEach(o => [-1, 1].forEach(sg => { const p = new PlaneGeometry(1.0, 0.1); p.rotateY(-sg * Math.PI / 2); p.translate(sg * (HW - 0.12), 3.18, z0 + o); ledB.add(p); inB.add(B(0.04, 0.14, 1.06, sg * (HW - 0.1), 3.18, z0 + o), '#14171D'); }));
  g.add(ledB.mesh(dyn.led.mat));
  // 끝 벽(문 그림)
  [0.08, 19.52].forEach(z => { const p = new PlaneGeometry(2 * HW - 0.14, 2.15); p.rotateY(z < 1 ? 0 : Math.PI); p.translate(0, FLOOR + 1.075, z0 + z); endB.add(p); });
}

/* ================= 오가는 손님 ================= */
const walkers = [];
function walker(i) {
  if (walkers[i]) return walkers[i];
  const r = rng(i * 91 + 5), m = new Mesh(personGeo(randPerson(r, 'stand')), M.vcIn);
  m.visible = false; scene.add(m); walkers[i] = m; return m;
}
function updateBoard(F) {
  const B0 = F.board, used = new Set();
  if (B0) B0.ppl.forEach((p, i) => {
    const m = walker(i % 14); used.add(i % 14);
    const s = F.side, dd = F.front - F.DOORS[p.di], k = clamp(p.t, 0, 1);
    let x, d, vis = true, face;
    if (p.k === 'on') {
      if (p.t >= 1) vis = false;
      const x0 = s * 3.2, d0 = dd + (p.from || 0.2) * 14;
      if (p.t < 0) { x = x0; d = d0; face = s * Math.PI / 2; }
      else {
        const walk = clamp(k * 1.5, 0, 1), inn = clamp((k * 1.5 - 0.8) / 0.7, 0, 1);
        x = x0 + (s * 1.7 - x0) * walk + (s * 0.6 - s * 1.7) * inn; d = d0 + (dd - d0) * walk;
        const dxw = walk < 1 ? s * 1.7 - x0 : -1.1 * s, dzw = walk < 1 ? -(dd - d0) : 0;
        face = Math.atan2(-dxw, -dzw); if (inn >= 1) vis = false;
      }
    } else {
      if (p.t < 0) vis = false;
      x = s * 0.7 + s * Math.min(k * 1.6, 1) * 2.6; d = dd + p.dir * Math.max(0, k - 0.6) * 12;
      const out = k < 0.6;
      face = out ? -s * Math.PI / 2 : Math.atan2(0, p.dir); if (k > 0.98) vis = false;
    }
    m.visible = vis && !!F.world;
    if (!m.visible) return;
    const bob = p.t > 0 && p.t < 1 ? Math.abs(Math.sin(p.t * 22)) * 0.04 : 0;
    m.position.set(x, (Math.abs(x) > 1.75 ? PY : FLOOR) + bob, -d);
    m.rotation.y = face;
    m.scale.setScalar(p.h < 0.95 ? 0.78 : 1);
  });
  walkers.forEach((m, i) => { if (!used.has(i)) m.visible = false; });
}

/* ================= 카메라 ================= */
function fovFor(h, aspect) { const v = 2 * Math.atan(Math.tan(h * Math.PI / 360) / Math.max(0.3, aspect)) * 180 / Math.PI; return clamp(v, 38, 80); }
function placeCam(F) {
  const cam = cams.main, aspect = W0 / Math.max(1, H0), zf = -F.front, t = F.t;
  const sway = F.v > 0.5 ? Math.sin(t * 7.3) * 0.006 * Math.min(1, F.v / 10) : 0;
  const open = world && world.env === 'open';
  let p, look, fov;
  switch (F.view) {
    case 'front': p = [0, 3.05, zf - 0.35]; look = [0, 2.3, zf - 60]; fov = 78; break;
    case 'car': p = [0.42, FLOOR + 1.5, zf + CAR + 19.0]; look = [0.05, FLOOR + 1.32, zf + CAR + 1]; fov = 86; break;
    case 'win': { const s = F.side; p = [s * 0.55, FLOOR + 1.6, zf + CAR + 10.65]; look = [s * 6, FLOOR + 1.0, zf + CAR + 10.9]; fov = 78; break; }
    case 'out': {
      const ox = open ? 7.6 : -3.0, s = open ? 1 : -1;
      p = [ox, open ? 3.2 : 2.6, zf - 7.5]; look = [s * -0.6, 1.7, zf + 16]; fov = 72; break;
    }
    default: p = [-0.12, 2.74, zf + 2.0]; look = [-0.12, 2.25 - clamp((aspect - 1.0) / 0.6, 0, 1) * 5.4 - clamp((aspect - 1.8) / 1.5, 0, 1) * 3.2, zf - 40]; fov = 74; // 가로 화면은 계기판이 보이게 살짝 아래로
  }
  cam.position.set(p[0] + sway, p[1] + sway * 0.6, p[2]);
  cam.lookAt(look[0], look[1], look[2]);
  cam.fov = fovFor(fov, aspect); cam.aspect = aspect; cam.updateProjectionMatrix();
}

/* ================= 바깥 공개 ================= */
async function init(cv) {
  canvas = cv;
  try {
    R = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { R = null; return false; }
  if (!R.getContext()) return false;
  try { await Promise.race([document.fonts.load('400 40px Jua'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* 글꼴이 없어도 그림 */ }
  scene = new Scene();
  mats();
  cams.main = new PerspectiveCamera(70, 1, 0.05, 1400);
  cams.mirror = new PerspectiveCamera(42, 1.6, 0.05, 600);
  lights.amb = new AmbientLight('#ffffff', 1.0); scene.add(lights.amb);
  lights.hemi = new HemisphereLight('#ffffff', '#5a5a5a', 1.0); scene.add(lights.hemi);
  lights.sun = new DirectionalLight('#fff6e8', 1.6); lights.sun.position.set(40, 80, 30); scene.add(lights.sun); scene.add(lights.sun.target);
  return true;
}
function setEnv(env) {
  if (envNow === env) return; envNow = env;
  if (env === 'open') {
    scene.background = tSky(); scene.fog = new Fog('#CFE1EE', 120, 900);
    lights.amb.intensity = 0.9; lights.hemi.color.set('#DCEBFF'); lights.hemi.groundColor.set('#7A8A60'); lights.hemi.intensity = 1.1; lights.sun.intensity = 1.9;
  } else {
    scene.background = new Color('#14161B'); scene.fog = new Fog('#14161B', 40, 260);
    lights.amb.intensity = 1.25; lights.hemi.color.set('#FFF8EC'); lights.hemi.groundColor.set('#3A3A3A'); lights.hemi.intensity = 0.9; lights.sun.intensity = 0.35;
  }
}
function disposeTree(o) {
  o.traverse(n => {
    if (n.geometry) n.geometry.dispose();
    if (n.userData && n.userData.tex) n.userData.tex.dispose();
    if (n.material && n.material.map && n.material.map !== undefined && n.userData.tex) n.material.dispose();
  });
}
function frame(F) {
  if (!R) return;
  const w = Math.max(10, Math.round(F.w)), h = Math.max(10, Math.round(F.h)), pr = Math.min(F.dpr || 1, 1.75);
  if (w !== W0 || h !== H0 || R.getPixelRatio() !== pr) { W0 = w; H0 = h; R.setPixelRatio(pr); R.setSize(w, h, false); }
  if (!F.world) return;
  if (F.world.id !== worldId) {
    if (worldG) { scene.remove(worldG); disposeTree(worldG); }
    dyn.psd = [];
    world = F.world; worldId = world.id; setEnv(world.env);
    worldG = buildWorld(world); scene.add(worldG);
  }
  const tk = F.lc + world.env;
  if (tk !== trainLC) {
    if (trainG) { scene.remove(trainG); disposeTree(trainG); }
    trainLC = tk; trainG = buildTrain(F.lc, world.env); scene.add(trainG);
  }
  trainG.position.z = -F.front;
  trainG.position.y = F.v > 0.5 ? Math.sin(F.t * 9) * 0.004 : 0;
  // 문
  const tl = dyn.tLeaves;
  if (tl && (Math.abs(tl.userData.last - F.doorT) > 0.001 || tl.userData.side !== F.side)) setTrainLeaves(F.doorT, F.side);
  (dyn.psd || []).forEach(im => {
    const here = F.phase === 'station' && Math.abs(F.front - im.userData.at) < 12 ? F.doorT : 0;
    if (Math.abs(im.userData.last - here) > 0.001) setLeaves(im, here);
  });
  // 계기
  if (dyn.needle) dyn.needle.rotation.z = -((-225 + clamp(F.v * 3.6, 0, 80) / 80 * 270) + 90) * Math.PI / 180;
  if (dyn.lever) dyn.lever.rotation.x += ((F.go ? -0.55 : F.stop ? 0.55 : 0) - dyn.lever.rotation.x) * 0.25;
  if (dyn.lamps) dyn.lamps.forEach((m, i) => { const on = i === 0 ? F.v > 0.2 : i === 1 ? F.doorT > 0.02 : F.help; m.material = on ? m.userData.on : m.userData.off; });
  if (dyn.cubie) dyn.cubie.position.y = 2.3 + Math.abs(Math.sin(F.t * 3)) * (F.v > 0.5 ? 0.012 : 0.004);
  if (dyn.dest && dyn.dest.last !== F.dest) {
    const s = dyn.dest, x = s.x; s.last = F.dest;
    x.fillStyle = '#100F0E'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#FFB547'; x.font = JUA(56); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${F.dest} 행`, 256, 52); s.t.needsUpdate = true;
  }
  if (F.view === 'car' || F.view === 'win') drawLED(F);
  if (F.view === 'cab') drawMonitor(F);
  updateBoard(F);
  placeCam(F);
  R.setScissorTest(false);
  R.setViewport(0, 0, W0, H0);
  R.render(scene, cams.main);
  // 거울(기관실 보기: 승강장 쪽 뒤)
  if (F.mirror) {
    const mr = F.mirror, mc = cams.mirror, s = F.side, zf = -F.front;
    mc.position.set(s * (HW + 0.35), 2.75, zf + 0.6); mc.lookAt(s * (HW + 0.05), 1.9, zf + 40);
    mc.aspect = mr.w / mr.h; mc.fov = 34; mc.updateProjectionMatrix();
    const y = H0 - mr.y - mr.h;
    R.setScissorTest(true); R.setScissor(mr.x, y, mr.w, mr.h); R.setViewport(mr.x, y, mr.w, mr.h);
    R.render(scene, mc);
    R.setScissorTest(false); R.setViewport(0, 0, W0, H0);
  }
}
function reset() { worldId = -1; }

window.NBDrive3D = { init, frame, reset, get ok() { return !!R; } };
void Vector3; void ConeGeometry; void TorusGeometry;
