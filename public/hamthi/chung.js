// Phần dùng chung của Hầm thi, cho máy chủ và trang web: kích thước phòng, bàn học, va chạm, vật phẩm.
const { PI, cos, sin, abs, min, max, hypot } = Math;
export const T = 64, COLS = 15, ROWS = 9, W = COLS * T, H = ROWS * T, DAY = H - T, TAU = PI * 2, R = 17, NAC = 5; // NAC: bao nhiêu giây thì địch giận thêm một nấc
export const clamp = (v, a, b) => max(a, min(b, v));
export const PHONG = ['do', 'quai', 'boss'], TREN = loai => (loai === 'do' ? T : T * 2.15);
export const BAN = loai => (loai === 'quai' ? [[2.7, 2.9], [2.7, 6], [10.55, 2.9], [10.55, 6]].map(([x, y]) => ({ x: x * T, y: y * T, w: T, h: T })) : []);
export const LAN = 23; // nửa bề rộng một đường Xe
export const DO = {
  but: { ten: 'Bút đỏ', ta: 'Đòn đau hơn 40%', dung: p => { p.dmg *= 1.4; } },
  hai: { ten: 'Hai ngòi', ta: 'Đánh hai phát, phát sau nhẹ hơn', dung: p => { p.doi += 1; } },
  cat: { ten: 'Đồng hồ cát', ta: 'Địch giận chậm hơn, cả đội cùng hưởng', dung: p => { p.cham *= 1.35; } },
  giay: { ten: 'Giày vải', ta: 'Chạy nhanh hơn', dung: p => { p.toc *= 1.18; } },
  tim: { ten: 'Hộp sữa', ta: 'Thêm 1 tim, hồi đầy máu', dung: p => { p.mau = ++p.toida; } },
  tay: { ten: 'Cục tẩy', ta: 'Mỗi câu bỏ bớt 1 đáp án sai, cả đội cùng hưởng', dung: p => { p.tay = true; } },
  nhanh: { ten: 'Tia chớp', ta: 'Giải trong 4 giây thì đau gấp đôi', dung: p => { p.nhanh = true; } },
  khien: { ten: 'Cặp sách', ta: 'Đỡ 1 phát, có lại sau mỗi câu đúng', dung: p => { p.khien = p.coKhien = true; } },
};
const cham = (ban, x, y, r) => ban.some(b => hypot(x - clamp(x, b.x, b.x + b.w), y - clamp(y, b.y, b.y + b.h)) < r);
export const dungBan = cham;
// Dời o đi (dx, dy) trong phòng ph = {tren, ban, mo}. Cửa mở thì được bước vào khung cửa bên phải.
export function di(o, dx, dy, ph, r = o.r ?? R) {
  const a = T + r, b = ph.tren + r, c = W - T - r, d = DAY - r, thu = (x, y) => {
    if (ph.mo && abs(y - H / 2) < 34 && x > c - 1) { x = clamp(x, a, W - 14); y = clamp(y, H / 2 - 22, H / 2 + 22); } else { x = clamp(x, a, c); y = clamp(y, b, d); }
    return o.loai !== 'muc' && cham(ph.ban, x, y, r - 2) ? null : [x, y]; // mực chảy qua bàn được
  };
  let m = thu(o.x + dx, o.y + dy) ?? thu(o.x + dx, o.y) ?? thu(o.x, o.y + dy);
  if (!m || (abs(m[0] - o.x) + abs(m[1] - o.y) < .01 && (dx || dy))) for (const q of ph.ban) { // vướng góc bàn thì trượt vòng qua góc
    const kx = o.x - clamp(o.x, q.x, q.x + q.w), ky = o.y - clamp(o.y, q.y, q.y + q.h); if (hypot(kx, ky) > r + 3) continue;
    if (abs(dx) >= abs(dy) && abs(ky) > 2) m = thu(o.x + dx * .3, o.y + Math.sign(ky) * abs(dx)) ?? thu(o.x, o.y + Math.sign(ky) * abs(dx)); else if (abs(kx) > 2) m = thu(o.x + Math.sign(kx) * abs(dy), o.y + dy * .3) ?? thu(o.x + Math.sign(kx) * abs(dy), o.y);
  }
  if (m) [o.x, o.y] = m;
}
// Đạn bay thẳng đều; hết đường khi chạm tường hoặc bàn.
export const danTat = (d, ph) => d.x < T + 4 || d.x > W - T - 4 || d.y < ph.tren + 4 || d.y > DAY - 4 || cham(ph.ban, d.x, d.y, 4);
export { cos, sin };
