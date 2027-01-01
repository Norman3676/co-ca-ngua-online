// Nét vẽ của Hầm thi: phòng, nhân vật, quái, vật phẩm, boss Xe và bảng câu hỏi. Chỉ vẽ, không tính luật.
import { T, W, H, COLS, ROWS, DAY, TAU, NAC, LAN, DO, clamp } from './chung.js';
import { tr as dich, lang } from '../i18n.js';
const { PI, sin, cos, min, max, abs, floor, atan2, hypot, random } = Math, rnd = (a, b) => a + random() * (b - a);
const MUC = '#2a1740', KHAN = { 1: '#e2383f', 2: '#2470d8', 3: '#1c9a53', 4: '#eda900' }; // màu ngựa của từng ghế, giống hệt trên bàn cờ
export const it = matchMedia('(prefers-reduced-motion: reduce)').matches;
let x, G, che; // khung vẽ và trận đang vẽ, đặt ở đầu mỗi lần vẽ
export const dat = (khung, tran, c) => { x = khung; G = tran; che = c; };
const huong = q => { let a = null; for (const p of G.nguoi) if (!p.guc && !p.mat && (!a || hypot(p.x - q.x, p.y - q.y) < hypot(a.x - q.x, a.y - q.y))) a = p; return a ? atan2(a.y - q.y, a.x - q.x) : PI / 2; };
const net = (f, w = 4, s = MUC) => { if (f) { x.fillStyle = f; x.fill(); } if (w) { x.lineWidth = w; x.strokeStyle = s; x.lineJoin = x.lineCap = 'round'; x.stroke(); } };
const o_ = (cx, cy, rx, ry = rx, f, w) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); net(f, w); };
const h_ = (a, b, w, h, r, f, l) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); net(f, l); }; // máy cũ không có roundRect thì vẽ góc vuông
const d_ = (pt, f, w, kin = true) => { x.beginPath(); pt.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); if (kin) x.closePath(); net(f, w); };
const bong = (cx, cy, rx, a = .22) => { x.globalAlpha = a; o_(cx, cy, rx, rx * .36, MUC, 0); x.globalAlpha = 1; };
const chu = (s, a, b, c, f = MUC, vien = 0, v = '#fff', can = 'center') => { x.font = `700 ${c}px "Baloo 2", system-ui, sans-serif`; x.textAlign = can; x.textBaseline = 'middle'; if (vien) { x.lineWidth = vien; x.strokeStyle = v; x.lineJoin = 'round'; x.strokeText(s, a, b); } x.fillStyle = f; x.fillText(s, a, b); };
function gap(s, w, c) { x.font = `700 ${c}px "Baloo 2", system-ui, sans-serif`; const r = ['']; for (const t of s.split(' ')) { const n = (r.at(-1) + ' ' + t).trim(); if (x.measureText(n).width > w && r.at(-1)) r.push(t); else r[r.length - 1] = n; } return r; }

export function veSan() {
  x.fillStyle = '#1c433b'; x.fillRect(0, 0, W, H);
  const tr = G.tren; x.save(); x.beginPath(); x.rect(T, tr, W - T * 2, DAY - tr); x.clip(); for (let i = 1; i < COLS - 1; i++) for (let j = 1; j < ROWS - 1; j++) { x.fillStyle = (i + j) % 2 ? '#e8c48a' : '#dfb577'; x.fillRect(i * T, j * T, T, T); x.fillStyle = 'rgb(120 70 30 / .13)'; const k = (i * 7 + j * 13) % 5; x.fillRect(i * T + 8 + k * 4, j * T + 14 + k * 5, 26, 2); x.fillRect(i * T + 20, j * T + 46 - k * 3, 20, 2); } x.restore();
  // bóng của tường đổ xuống sàn, chân tường gỗ
  x.fillStyle = 'rgb(42 23 64 / .2)'; x.fillRect(T, tr, W - T * 2, 14); x.fillRect(T, tr, 9, DAY - tr);
  x.lineWidth = 10; x.strokeStyle = '#8a5330'; x.strokeRect(T - 5, tr - 5, W - T * 2 + 10, DAY - tr + 10); x.lineWidth = 3; x.strokeStyle = MUC; x.strokeRect(T, tr, W - T * 2, DAY - tr); x.strokeRect(T - 10, tr - 10, W - T * 2 + 20, DAY - tr + 20);
  // phấn vẽ nguệch ngoạc trên tường
  x.globalAlpha = .3; const v = ['a² + b²', '△', '7 × 8', 'x = ?', '○ □', 'Σ', '3,14', 'A B C']; for (let i = 0; i < 6; i++) chu(v[(i + G.phong * 3) % 8], T * 1.5 + i * (W - T * 3) / 5, 27, 22, '#f7f1e1'); for (let i = 0; i < 6; i++) chu(v[(i + 4 + G.phong) % 8], T * 1.7 + i * (W - T * 3.4) / 5, DAY + 39, 20, '#f7f1e1'); x.globalAlpha = 1;
  // cửa sang phòng kế
  if (G.phong < 2) {
    x.save(); x.translate(W - T / 2 + 4, H / 2); x.rotate(PI / 2);
    h_(-42, -34, 84, 72, [16, 16, 0, 0], '#8a5330', 4); h_(-32, -26, 64, 64, [10, 10, 0, 0], G.xong ? '#10201d' : '#c98246', 4);
    if (!G.xong) { x.beginPath(); x.moveTo(0, -26); x.lineTo(0, 38); net(null, 4); o_(-9, 8, 4, 4, '#ffd35c', 3); o_(9, 8, 4, 4, '#ffd35c', 3); } x.restore();
    if (G.xong && !G.be.length) { const k = sin(G.t * 5) * 6; x.save(); x.translate(W - T - 34 - k, H / 2); x.rotate(PI / 2); d_([[0, -16], [17, 6], [7, 6], [7, 20], [-7, 20], [-7, 6], [-17, 6]], '#ffd35c', 4); x.restore(); }
  }
}
export function veBan(b) { bong(b.x + T / 2, b.y + T - 2, 38); for (const k of [8, T - 16]) h_(b.x + k, b.y + T - 22, 8, 20, 2, '#5f4a3a', 3); h_(b.x + 1, b.y + 4, T - 2, T - 22, 7, '#b9733c', 4); h_(b.x + 5, b.y + 8, T - 10, 12, 4, '#d08f55', 0); h_(b.x + 16, b.y + 14, 24, 16, 2, '#f7f1e1', 3); }
// Quân cá ngựa của từng người: cùng dáng và cùng màu với quân trên bàn cờ. Nét gốc quay mặt sang trái, khung 42 x 46, đáy ở y = 45.
const THAN = 'M12 38C12 31 17 29 17 24C13 25 10 28 7 26C4 24 5 21 7 18C9 14 11 11 14 8L14 2L20 6C29 7 34 16 32 27C32 32 30 35 30 38Z', BOM = 'M20 7C28 8 33 17 31 27C31 32 29 35 29 37L25 37C25 33 27 30 26 25C26 17 24 11 20 7Z', SANG = 'M10 18C12 14 13 12 16 10';
const nets = {}, duong = d => (nets[d] ??= new Path2D(d));
export function veTro(p) { // p.toi: ngựa của mình, có vòng trắng dưới chân
  if (p.mat) return; const mau = KHAN[p.id];
  const chay = hypot(p.vx, p.vy) > 25, n = sin(p.buoc * .075), cao = p.guc ? 0 : chay ? abs(n) * 11 : 0, tho = chay || p.guc ? 0 : sin(G.t * 3) * .02; // chạy thì nhảy cóc như trên bàn cờ
  bong(p.x, p.y + 20, 21 - cao * .3); if (p.toi) { x.globalAlpha = .9; x.beginPath(); x.ellipse(p.x, p.y + 19, 27, 12, 0, 0, TAU); net(null, 3.5, '#fff'); x.globalAlpha = 1; } if (p.mien > 0 && !p.guc && floor(p.mien * 12) % 2 && che === 'choi') return;
  x.save(); x.translate(p.x, p.y + 21 - cao); if (p.guc) { x.translate(p.huong * 22, -4); x.rotate(p.huong * -PI / 2); } else if (chay) x.rotate(p.huong * n * .1);
  x.scale(-p.huong * 1.42, 1.42 * (1 + tho)); x.translate(-20, -45); // từ đây vẽ trong khung 42 x 46 của quân ngựa
  if (p.coKhien) { h_(29, 17, 10, 17, 3.5, p.khien ? '#ffb02e' : '#8d8398', 2.2); h_(31, 25, 6, 5, 1.5, '#ffd98a', 1.4); } // cặp sách đeo sau lưng
  x.lineJoin = x.lineCap = 'round'; x.strokeStyle = MUC; x.fillStyle = mau; x.fill(duong(THAN)); x.globalAlpha = .45; x.fillStyle = MUC; x.fill(duong(BOM)); x.globalAlpha = .75; x.lineWidth = 1.8; x.strokeStyle = '#fff'; x.stroke(duong(SANG)); x.globalAlpha = 1; x.lineWidth = 2.6; x.strokeStyle = MUC; x.stroke(duong(THAN));
  h_(6.5, 37, 29, 8, 4, mau, 2.6); h_(9, 35.2, 24, 3.6, 1.8, '#ffc629', 1.6); // đế và vòng vàng
  if (p.guc) { d_([[14, 13], [18, 17]], null, 2, false); d_([[18, 13], [14, 17]], null, 2, false); } else { o_(16, 15, 3.4, 3.8, '#fff', 1.4); o_(15.2, 15.4, 1.9, 2.3, MUC, 0); o_(14.6, 14.5, .7, .7, '#fff', 0); }
  o_(8.4, 21.6, 1, 1, MUC, 0); x.globalAlpha = .5; o_(13.5, 21.5, 2.4, 1.5, '#fff', 0); x.globalAlpha = 1;
  if (!p.guc) { x.save(); x.translate(7, 25); x.rotate(-.5 + (chay ? n * .12 : 0)); h_(-9, -1.9, 15, 3.8, 1, '#ffc83d', 1.5); d_([[-9, -1.9], [-14, 0], [-9, 1.9]], '#ffe6c2', 1.5); x.restore(); } // ngậm bút chì để ra đòn
  x.restore();
}
const MAUB = ['#ffb02e', '#5cc4ff', '#8df09a']; // màu của từng bảng, creep mang câu đó có vòng cùng màu dưới chân
export function veQuai(q) {
  const s = q.dau > 0 ? '#fff' : null, k = sin(G.t * 7 + q.x) * 2, d = G.de.find(d => d.cua === q.id); if (d) { x.beginPath(); x.ellipse(q.x, q.y + 15, 31, 14, 0, 0, TAU); net(MAUB[d.cho], 3.5); } bong(q.x, q.y + 16, 19 - q.z * .15); x.save(); x.translate(q.x + (q.gian > 1 ? rnd(-1, 1) * q.gian * .5 : 0), q.y - q.z); const to = 1.15 + q.gian * .09; x.scale(to, to); if (!d && !q.ban) x.globalAlpha = .62;
  const mat = (a, b, c = 6) => { for (const e of [-a, a]) { o_(e, b, c, c + 1, '#fff', 2.5); const g = huong(q); o_(e + cos(g) * 2, b + sin(g) * 2, 2.6, 3, MUC, 0); } };
  if (q.loai === 'muc') { x.beginPath(); x.moveTo(-20, 14); x.bezierCurveTo(-26, -10 + k, -8, -26 - k, 0, -26 - k); x.bezierCurveTo(8, -26 - k, 26, -10 + k, 20, 14); x.quadraticCurveTo(14, 20 + k, 8, 15); x.quadraticCurveTo(0, 21 - k, -8, 15); x.quadraticCurveTo(-14, 20 + k, -20, 14); net(s ?? '#6b3bc2', 4); x.globalAlpha = .4; o_(-8, -12, 5, 7, '#fff', 0); x.globalAlpha = 1; mat(8, -4); x.beginPath(); x.arc(0, 9, 4, PI, TAU); net(null, 2.5); }
  else if (q.loai === 'but') { const ch = q.t < .35 ? rnd(-2, 2) : 0; x.translate(ch, 0); h_(-15, -4, 30, 22, 6, s ?? '#3a7bc8', 4); h_(-10, -26, 20, 24, 4, s ?? '#5b2fa8', 4); d_([[-10, -26], [0, -42], [10, -26]], '#e9e3f5', 4); o_(0, -40, 2.5, 3, MUC, 0); mat(6, -14, 5); }
  else { const lun = q.t < .25 && !(q.nhay > 0) ? 5 : 0; h_(-20, -16 + lun, 40, 32 - lun, 8, s ?? '#f79bb2', 4); h_(-20, 0, 40, 16, [0, 0, 8, 8], s ?? '#4f8fd6', 4); mat(9, -6, 5.5); d_([[-16, -16 + lun], [-5, -12 + lun]], null, 3, false); d_([[16, -16 + lun], [5, -12 + lun]], null, 3, false); }
  if (q.gian) { const c = q.loai === 'but' ? -22 : q.loai === 'tay' ? -13 : -14, r = q.loai === 'but' ? 6 : 9; for (const e of [-1, 1]) d_([[e * (r + 7), c - 3 - q.gian], [e * 2, c + q.gian * 1.5]], null, 4, false); } // cau mày
  if (q.choang > 0) for (let i = 0; i < 3; i++) { const a = G.t * 6 + i * TAU / 3; o_(cos(a) * 20, -36 + sin(a) * 5, 3.5, undefined, '#ffd35c', 2); }
  x.restore();
}
export function veDo(id) { // biểu tượng quanh gốc toạ độ, cỡ 40
  ({
    but() { x.rotate(.7); h_(-7, -20, 14, 30, 3, '#e23b3b', 3.5); d_([[-7, 10], [0, 22], [7, 10]], '#ffe6c2', 3.5); h_(-7, -24, 14, 8, 3, '#f7f1e1', 3.5); },
    hai() { for (const k of [-1, 1]) { x.save(); x.rotate(k * .4); h_(-5, -20, 10, 26, 3, '#ffc83d', 3.5); d_([[-5, 6], [0, 18], [5, 6]], '#ffe6c2', 3.5); x.restore(); } },
    cat() { d_([[-13, -18], [13, -18], [2, 0], [13, 18], [-13, 18], [-2, 0]], '#dff1f7', 3.5); d_([[-9, 16], [0, 6], [9, 16]], '#ffb02e', 0); h_(-16, -23, 32, 7, 3, '#8a5330', 3.5); h_(-16, 16, 32, 7, 3, '#8a5330', 3.5); },
    giay() { x.beginPath(); x.moveTo(-18, -12); x.lineTo(-4, -12); x.quadraticCurveTo(2, 0, 18, 2); x.quadraticCurveTo(22, 12, 16, 12); x.lineTo(-18, 12); x.closePath(); net('#3a7bc8', 3.5); h_(-20, 10, 42, 7, 3, '#fff', 3.5); d_([[-2, -6], [5, -10]], null, 3, false); d_([[3, -1], [9, -5]], null, 3, false); },
    tim() { h_(-13, -14, 26, 34, 3, '#fff', 3.5); d_([[-13, -14], [0, -24], [13, -14]], '#9ad0f0', 3.5); x.beginPath(); x.moveTo(0, 12); x.bezierCurveTo(-14, 2, -7, -8, 0, -1); x.bezierCurveTo(7, -8, 14, 2, 0, 12); net('#e23b3b', 2.5); },
    tay() { x.rotate(-.35); h_(-19, -11, 38, 22, 5, '#f79bb2', 3.5); h_(-2, -11, 21, 22, 4, '#4f8fd6', 3.5); },
    nhanh() { d_([[4, -23], [-14, 4], [-2, 4], [-6, 23], [14, -6], [2, -6]], '#ffd35c', 3.5); },
    khien() { h_(-17, -14, 34, 34, 8, '#ffb02e', 3.5); h_(-7, -22, 14, 10, 4, null, 3.5); h_(-10, 2, 20, 12, 3, '#ffd98a', 3.5); o_(0, 3, 2.5, 2.5, MUC, 0); },
  })[id]();
}
export function veBe(o) {
  const n = sin(G.t * 3 + o.x) * 4; bong(o.x, o.y + 32, 34); h_(o.x - 27, o.y + 10, 54, 24, 6, '#7d8f8a', 4); h_(o.x - 32, o.y + 2, 64, 14, 6, '#a9b9b3', 4);
  x.save(); x.translate(o.x, o.y - 22 + n); veDo(o.id); x.restore();
  chu(dich(DO[o.id].ten), o.x, o.y + 54, 21, MUC, 5, '#f7f1e1'); const d = gap(dich(DO[o.id].ta), 150, 17); d.forEach((s, i) => chu(s, o.x, o.y + 78 + i * 20, 17, MUC, 5, '#f7f1e1'));
}

// Boss Xe: cùng thân gỗ ngà với Tốt nhưng đầu là tháp canh có răng cưa.
export function veXe(b) {
  if (b.chet > 1.8) return; const g = b.gian / 5, l = b.lun > 0 ? sin(b.lun * 18) * .07 : 0, rx = b.gian >= 3 || (b.lao > 0 && b.lao < .85) ? rnd(-1, 1) * (1.2 + b.gian * .4) : 0; bong(b.x, b.y + 22, 64, .28);
  x.save(); x.translate(b.x + rx + (b.chet ? rnd(-5, 5) : 0), b.y + 22); x.scale(1 + l, 1 - l); if (b.chet) x.globalAlpha = 1 - b.chet / 1.8;
  const nga = `rgb(${247 - g * 10} ${238 - g * 128} ${214 - g * 120})`, toi = `rgb(${222 - g * 10} ${203 - g * 118} ${168 - g * 100})`;
  h_(-60, -20, 120, 26, 9, nga, 5); h_(-48, -38, 96, 22, 8, nga, 5); d_([[-38, -36], [-31, -88], [31, -88], [38, -36]], nga, 5); d_([[16, -86], [30, -86], [37, -38], [20, -38]], toi, 0);
  h_(-41, -146, 82, 60, 7, nga, 5); d_([[24, -143], [38, -143], [38, -89], [24, -89]], toi, 0); for (const k of [-49, -17, 15]) h_(k, -170, 34, 30, 4, nga, 5); h_(-45, -148, 90, 12, 3, nga, 5); h_(-38, -94, 76, 12, 5, nga, 5);
  if (b.choang > 0 || b.chet) { for (const k of [-15, 15]) { d_([[k - 6, -124], [k + 6, -112]], null, 4, false); d_([[k + 6, -124], [k - 6, -112]], null, 4, false); } o_(0, -101, 7, 4, '#7a2f3c', 3); for (let i = 0; i < 3; i++) { const a = G.t * 5 + i * TAU / 3; o_(cos(a) * 46, -184 + sin(a) * 9, 6, undefined, '#ffd35c', 2.5); } }
  else { const a = huong(b); for (const k of [-15, 15]) { o_(k, -118, 10, 11, '#fff', 4); o_(k + cos(a) * 4, -118 + sin(a) * 4, 4.4, 5, g > .5 ? '#c22020' : MUC, 0); } const c = g * 8; d_([[-28, -134 - c * .3], [-6, -132 + c]], null, 5, false); d_([[28, -134 - c * .3], [6, -132 + c]], null, 5, false); d_([[-9, -101], [9, -101]], null, 4, false); }
  x.restore();
}
// Đường Xe: báo đỏ trước, rồi mực phun dọc cả hàng hoặc cột.
export function veDuong(l) {
  const tr = G.tren, k = l.t / l.cho, ban = l.t >= l.cho, a = l.ngang ? [T, l.v - LAN, W - T * 2, LAN * 2] : [l.v - LAN, tr, LAN * 2, DAY - tr];
  if (!ban) { x.fillStyle = `rgb(226 59 59 / ${.16 + .2 * k + (it ? 0 : sin(l.t * 22) * .06)})`; x.fillRect(...a); x.save(); x.setLineDash([14, 10]); x.lineWidth = 3; x.strokeStyle = '#e23b3b'; x.strokeRect(...a); x.restore(); }
  else { const q = 1 - (l.t - l.cho) / .3; x.globalAlpha = max(0, min(1, q * 1.6)); x.fillStyle = '#fff'; x.fillRect(...a); x.fillStyle = '#5b22b8'; const m = 5 + (1 - q) * 8; x.fillRect(a[0] + (l.ngang ? 0 : m), a[1] + (l.ngang ? m : 0), a[2] - (l.ngang ? 0 : m * 2), a[3] - (l.ngang ? m * 2 : 0)); x.globalAlpha = 1; }
}
export function veLao(l) { const k = min(1, l.t / .85), r = 52; if (l.t > .9) return; x.globalAlpha = .18 + k * .28; x.fillStyle = '#ff8a2a'; const [a, b] = [min(l.x0, l.x1) - r, max(l.x0, l.x1) + r], [c, d] = [min(l.y0, l.y1) - 34, max(l.y0, l.y1) + 34]; x.fillRect(a, c, b - a, d - c); x.globalAlpha = 1; o_(l.x1, l.y1, 50, 24, null, 4, '#ff8a2a'); }
export function veNham(p, t) { const k = it ? 0 : sin(t * 7) * 3; x.save(); x.translate(p.x, p.y - 58 + k); d_([[-13, -12], [13, -12], [0, 8]], '#ff5b45', 4); x.restore(); } // mũi tên trên đầu người đang bị Xe nhắm
export function veTen(p) { if (!p.mat) chu(p.toi ? dich('Bạn') : p.ten, p.x, p.y + 44, 17, KHAN[p.id], 5, '#fff'); }
export function veMau(p, t) { // tim nhỏ trên đầu đồng đội, và vòng gọi cứu khi gục
  if (p.guc && !p.mat) { const k = it ? 0 : (t * .8) % 1; x.globalAlpha = 1 - k; x.beginPath(); x.ellipse(p.x, p.y + 10, 34 + k * 66, (34 + k * 66) * .5, 0, 0, TAU); net(null, 4, '#ff5b45'); x.globalAlpha = 1; }
}
// Bảng câu hỏi. ben: màn cảm ứng xếp bảng ở cột bên phải cho dễ chạm; còn lại treo trên tường.
// Xem tiếng Anh thì vẽ chữ tiếng Anh, nhưng khóa của mỗi ô vẫn là chữ gốc để máy chủ hiểu.
const cauHoi = d => (lang === 'en' && d.en ? d.en.q : d.q), nhan = (d, s) => (lang === 'en' && d.en ? d.en.chon[d.chon.indexOf(s)] : s);
// khu: chỗ xếp bảng khi không treo trên tường: cột bên phải (màn ngang) hoặc bên dưới phòng (màn dọc). {x, tren, buoc, rong, duoi}
export const COT = 440, trong = (n, [a, b], le = 4) => a > n.x - le && a < n.x + n.w + le && b > n.y - le && b < n.y + n.h + le;
export function veBang(d, { khu, chuot, cua, cham }) {
  const cau = cauHoi(d), m = d.cuu ? 250 : khu ? khu.rong : 262, ngan = cau.length <= 13, c = ngan ? 34 : khu && !d.cuu ? 25 : 22, dg = gap(cau, m, c), ch = c * 1.16; x.font = '700 22px "Baloo 2", system-ui, sans-serif';
  const mb = d.cuu ? '#ff5b45' : d.cua ? MAUB[d.cho] : null, dai = max(...d.chon.map(s => x.measureText(nhan(d, s)).width)), cot = dai < 50 && !d.cuu ? 4 : 2, nh = khu ? 52 : 36, kh = 7, nw = (m - kh * (cot - 1)) / cot, hang = 4 / cot, nho = dai > nw - 12 ? (nw - 12) / dai : 1;
  const w = m + 22, h = dg.length * ch + hang * (nh + kh) + (ngan ? 26 : 30), k = d.vo ? min(1, d.khoa / 1.1 * 3) : min(1, d.tv / .2), tuot = 1 - k;
  const cx = d.cuu ? clamp(cua.x, T + w / 2, W - T - w / 2) : khu ? khu.x : W * [.5, .2, .8][d.cho], tr = d.cuu ? (cua.y - h - 62 > G.tren - 40 ? cua.y - h - 62 : cua.y + 60) : khu ? khu.tren + d.cho * khu.buoc - tuot * 40 : 5 - tuot * 170, a0 = cx - m / 2;
  if (d.cuu || khu) x.globalAlpha = k;
  if (!d.cuu && cua) { const y1 = d.cua ? cua.y - cua.z - 30 : cua.y - 148, g = khu?.duoi ? [[cx, tr], [cua.x, cua.y + 18]] : khu ? [[W + 10, tr + h / 2], [cua.x + 20, y1 + 14]] : [[cx, tr + h], [cua.x, y1]]; x.globalAlpha *= .7; d_(g, null, mb ? 7 : 4, false); if (mb) { x.lineWidth = 3.5; x.strokeStyle = mb; x.stroke(); } x.globalAlpha = d.cuu || khu ? k : 1; }
  h_(cx - w / 2, tr, w, h, 9, mb ?? '#a5683a', 4); h_(cx - w / 2 + 6, tr + 6, w - 12, h - 12, 5, d.cuu ? '#5a1a22' : '#0f2f29', 3); let y = tr + 9 + c * .62; for (const t of dg) { chu(t, cx, y, c, '#f7f1e1'); y += ch; } y = tr + (ngan ? 9 : 13) + dg.length * ch;
  d.nut = d.chon.map((s, i) => ({ s, x: a0 + (i % cot) * (nw + kh), y: y + floor(i / cot) * (nh + kh), w: nw, h: nh }));
  for (const n of d.nut) { const bo = d.bo.includes(n.s), tro = !bo && d.khoa <= 0 && chuot && trong(n, chuot), doi = d.cho_ === n.s; h_(n.x, n.y - (tro ? 2 : 0), n.w, n.h, 8, bo ? '#3b4a46' : doi || tro ? '#ffd35c' : d.khoa > 0 ? '#a9a18f' : '#f7f1e1', 3); chu(nhan(d, n.s), n.x + n.w / 2, n.y + n.h / 2 + 2 - (tro ? 2 : 0), (khu ? 26 : 22) * nho, bo ? '#7d8f8a' : MUC); if (bo) d_([[n.x + 9, n.y + n.h / 2], [n.x + n.w - 9, n.y + n.h / 2]], null, 4, false); }
  if (d.cuu) { chu(dich('Cứu đồng đội'), cx, tr - 13, 20, '#ff5b45', 5, '#fff'); x.globalAlpha = 1; return; }
  const gi = clamp(d.tv / (NAC * cham * 4), 0, 1); h_(a0, tr + h - 15, m, 6, 3, '#1c433b', 0); if (gi > .01) h_(a0, tr + h - 15, m * gi, 6, 3, gi > .5 ? '#ff5b45' : '#ffc83d', 0); x.globalAlpha = 1;
}
export { x as khung, net, o_, h_, d_, chu, gap, bong, MUC, KHAN, MAUB };
