// Thời lượng hoạt ảnh (ms). Máy chủ và trang web dùng chung, để máy không đi tiếp khi cảnh trước chưa xong.
const NORMAL = { hop: 250, exit: 430, rear: 420, leap: 330, freeze: 110, knocked: 1000, sword: 420, fall: 660, fly: 1100, other: 640, roll: 1300, rest: 250, gap: 60, win: 950, reveal: 2300, domain: 2300, season: 3000, d4: 3100, slip: 950, rustle: 520, quiz: 3800, ham: 6000, // quiz: xem đáp án và phần thưởng; ham: xem kết quả Hầm thi
  road: { drop: 750, loot: 1100, more: 380, event: 2300, roll: 1900, gallop: 1000, gone: 520 } }; // vật phẩm và biến cố; more: thêm khi mở ra nhiều món
// Tốc độ Nhanh chỉ rút phần lặp đi lặp lại; cảnh đá ngựa và dùng lõi giữ nguyên.
const FAST = { ...NORMAL, hop: 150, exit: 280, roll: 620, rest: 90, gap: 20 };
export const times = fast => (fast ? FAST : NORMAL);
export const T = { ...NORMAL }; // bản đang dùng của trang web, đổi theo phòng bằng setPace
export const setPace = fast => Object.assign(T, times(fast));

// Diễn biến kế tiếp có phải là cú đánh của con vừa đi không?
export const hits = (f, next) => !!next && next.seat !== f.seat && ['kick', 'saved', 'doom', 'clone'].includes(next.why);

export function fxTime(fx, { fly, id } = {}, fast = false) {
  const T = times(fast);
  let ms = T.gap + (id === 'lanhdia' ? T.domain : 0);
  fx.forEach((f, i) => {
    if (f.road) { // nhiều món rơi cùng lúc chỉ tính một lần
      const R = T.road;
      ms += f.why === 'drop' ? (fx[i - 1]?.road && fx[i - 1].why === 'drop' ? 0 : R.drop) : f.why === 'loot' ? R.loot + (f.got.length > 1 ? R.more : 0) : R[f.why] ?? R.gone;
      return;
    }
    if (id === 'huydiet' && !(f.to >= 0)) return; // cả bàn nổ cùng lúc, máy chủ tính riêng
    if (f.why === 'move') {
      const n = f.from < 0 ? 1 : f.to - (f.from ?? -1), // xuất quân là một cú nhảy, dù ở cổng nào
        strike = hits(f, fx[i + 1]);
      ms += fly || f.leap ? T.fly : f.from < 0 && !strike ? T.exit : (n - (strike ? 1 : 0)) * T.hop + (strike ? T.rear + T.leap + T.freeze : 0);
    } else if (f.by === 'amsat') ms += T.sword + T.fall;
    else ms += f.why === 'kick' ? T.knocked : f.why === 'amsat' ? T.sword + T.fall : T.fall;
  });
  return ms;
}
