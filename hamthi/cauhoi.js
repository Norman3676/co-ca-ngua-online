// Câu hỏi trong Hầm thi: tính nhanh, IQ, kiến thức, và câu ngắn lấy từ bộ đố vui của bàn cờ. Máy chủ ra đề; đáp án đúng không gửi xuống máy người chơi.
import { BANK } from '../questions.js';
const { floor, random } = Math;
export const pick = a => a[floor(random() * a.length)], rnd = (a, b) => a + random() * (b - a), int = (a, b) => floor(rnd(a, b + 1));
export const mix = a => { for (let i = a.length; i--;) { const j = floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Kiến thức: [mức, câu hỏi, đáp án đúng, ba đáp án sai]. Thêm câu mới vào đây.
export const KHO = [
  [1, 'Thủ đô của Việt Nam?', 'Hà Nội', 'Huế', 'Đà Nẵng', 'Cần Thơ'], [1, 'Con nhện có mấy chân?', '8', '6', '10', '4'], [1, 'Một tuần có mấy ngày?', '7', '5', '6', '10'],
  [1, 'Nước đóng băng ở mấy độ C?', '0', '10', '50', '100'], [1, 'Mặt Trời mọc ở hướng nào?', 'Đông', 'Tây', 'Nam', 'Bắc'], [1, 'Trái nghĩa với “cao”?', 'Thấp', 'To', 'Dài', 'Rộng'],
  [1, '“Dog” là con gì?', 'Chó', 'Mèo', 'Gà', 'Vịt'], [1, 'Một giờ có mấy phút?', '60', '24', '100', '30'], [1, '“Màu xanh lá” tiếng Anh là gì?', 'Green', 'Red', 'Blue', 'Pink'], [1, 'Lục giác có mấy cạnh?', '6', '5', '7', '8'],
  [2, 'Công thức hóa học của nước?', 'H₂O', 'CO₂', 'O₂', 'NaCl'], [2, 'Hành tinh gần Mặt Trời nhất?', 'Sao Thủy', 'Sao Kim', 'Trái Đất', 'Sao Hỏa'], [2, 'Núi cao nhất Việt Nam?', 'Fansipan', 'Bà Đen', 'Ba Vì', 'Bà Nà'],
  [2, 'Ai viết Truyện Kiều?', 'Nguyễn Du', 'Nguyễn Trãi', 'Tố Hữu', 'Nam Cao'], [2, 'Quá khứ đơn của “go”?', 'went', 'goed', 'gone', 'going'], [2, 'Tổng ba góc của tam giác?', '180°', '90°', '270°', '360°'],
  [2, 'Cây hút khí nào để quang hợp?', 'CO₂', 'O₂', 'N₂', 'H₂'], [2, 'Chiến thắng Điện Biên Phủ năm nào?', '1954', '1945', '1968', '1975'], [2, 'Số nguyên tố chẵn duy nhất?', '2', '4', '6', '8'],
  [2, 'Đơn vị đo lực?', 'Niutơn', 'Jun', 'Oát', 'Vôn'], [2, 'Cơ quan nào bơm máu đi khắp cơ thể?', 'Tim', 'Phổi', 'Gan', 'Thận'], [2, 'Nước nào có tháp Eiffel?', 'Pháp', 'Đức', 'Ý', 'Anh'],
  [3, 'Kí hiệu hóa học của vàng?', 'Au', 'Ag', 'Fe', 'Cu'], [3, 'sin 30° bằng?', '1/2', '1', '√3/2', '0'], [3, 'Đơn vị đo điện trở?', 'Ôm', 'Ampe', 'Vôn', 'Oát'], [3, 'Căn bậc hai của 144?', '12', '14', '16', '11'],
  [3, 'Nguyên tố hóa học nhẹ nhất?', 'Hiđro', 'Heli', 'Oxi', 'Cacbon'], [3, 'Tác giả truyện Chí Phèo?', 'Nam Cao', 'Kim Lân', 'Tô Hoài', 'Thạch Lam'], [3, 'Ai chỉ huy trận Bạch Đằng năm 938?', 'Ngô Quyền', 'Lê Lợi', 'Lý Bí', 'Lê Hoàn'],
  [3, 'Bào quan sinh năng lượng cho tế bào?', 'Ti thể', 'Lục lạp', 'Nhân', 'Không bào'], [3, 'Đạo hàm của x²?', '2x', 'x', 'x²', '2'], [3, 'log₁₀ 1000 bằng?', '3', '10', '100', '2'],
];
// Bản tiếng Anh: câu hỏi, rồi đáp án theo đúng thứ tự trên (bỏ trống nếu giống).
const ANH = {
  'Thủ đô của Việt Nam?': ['Capital of Vietnam?', 'Hanoi', 'Hue', 'Da Nang', 'Can Tho'], 'Con nhện có mấy chân?': ['How many legs has a spider?'], 'Một tuần có mấy ngày?': ['Days in a week?'],
  'Nước đóng băng ở mấy độ C?': ['Water freezes at how many °C?'], 'Mặt Trời mọc ở hướng nào?': ['Where does the Sun rise?', 'East', 'West', 'South', 'North'], 'Trái nghĩa với “cao”?': ['Opposite of “tall”?', 'Short', 'Big', 'Long', 'Wide'],
  '“Dog” là con gì?': ['Which animal barks?', 'Dog', 'Cat', 'Chicken', 'Duck'], 'Một giờ có mấy phút?': ['Minutes in an hour?'], '“Màu xanh lá” tiếng Anh là gì?': ['What color is grass?'], 'Lục giác có mấy cạnh?': ['How many sides has a hexagon?'],
  'Công thức hóa học của nước?': ['Chemical formula of water?'], 'Hành tinh gần Mặt Trời nhất?': ['Planet closest to the Sun?', 'Mercury', 'Venus', 'Earth', 'Mars'], 'Núi cao nhất Việt Nam?': ['Highest mountain in Vietnam?', 'Fansipan', 'Ba Den', 'Ba Vi', 'Ba Na'],
  'Ai viết Truyện Kiều?': ['Who wrote The Tale of Kieu?', 'Nguyen Du', 'Nguyen Trai', 'To Huu', 'Nam Cao'], 'Quá khứ đơn của “go”?': ['Past simple of “go”?'], 'Tổng ba góc của tam giác?': ['Sum of a triangle\'s angles?'],
  'Cây hút khí nào để quang hợp?': ['Gas plants use in photosynthesis?'], 'Chiến thắng Điện Biên Phủ năm nào?': ['Year of the Dien Bien Phu victory?'], 'Số nguyên tố chẵn duy nhất?': ['The only even prime?'],
  'Đơn vị đo lực?': ['Unit of force?', 'Newton', 'Joule', 'Watt', 'Volt'], 'Cơ quan nào bơm máu đi khắp cơ thể?': ['Organ that pumps blood?', 'Heart', 'Lungs', 'Liver', 'Kidneys'], 'Nước nào có tháp Eiffel?': ['Country of the Eiffel Tower?', 'France', 'Germany', 'Italy', 'England'],
  'Kí hiệu hóa học của vàng?': ['Chemical symbol of gold?'], 'sin 30° bằng?': ['sin 30° = ?'], 'Đơn vị đo điện trở?': ['Unit of resistance?', 'Ohm', 'Ampere', 'Volt', 'Watt'], 'Căn bậc hai của 144?': ['Square root of 144?'],
  'Nguyên tố hóa học nhẹ nhất?': ['Lightest element?', 'Hydrogen', 'Helium', 'Oxygen', 'Carbon'], 'Tác giả truyện Chí Phèo?': ['Who wrote Chi Pheo?', 'Nam Cao', 'Kim Lan', 'To Hoai', 'Thach Lam'], 'Ai chỉ huy trận Bạch Đằng năm 938?': ['Who won at Bach Dang in 938?', 'Ngo Quyen', 'Le Loi', 'Ly Bi', 'Le Hoan'],
  'Bào quan sinh năng lượng cho tế bào?': ['Organelle that powers the cell?', 'Mitochondrion', 'Chloroplast', 'Nucleus', 'Vacuole'], 'Đạo hàm của x²?': ['Derivative of x²?'], 'log₁₀ 1000 bằng?': ['log₁₀ 1000 = ?'],
};
// Mỗi câu có 4 lựa chọn: đáp án đúng và ba đáp án sai. en: cùng thứ tự lựa chọn, để ai xem tiếng nào cũng bấm đúng ô.
const baY = (q, dung, sai, enQ = q, enA = [dung, ...sai]) => { const goc = [dung, ...sai], chon = mix([...goc]); return { q, dung, chon, en: { q: enQ, chon: chon.map(s => enA[goc.indexOf(s)] ?? s) } }; };
const so = (q, r) => { const g = new Set(); for (const d of mix([1, -1, 2, -2, 3, 10, -10])) if (r + d >= 0 && g.size < 3) g.add(r + d); return baY(q, String(r), [...g].map(String), q.replace('% của', '% of')); }; // ba số sai gần số đúng
export const LOAI = {
  toan(l) {
    const k = int(0, 2); let a, b, q, r;
    if (l === 1) { a = int(2, 12); b = int(2, 9); [q, r] = k === 0 ? [`${a} + ${b}`, a + b] : k === 1 ? [`${a + b} − ${b}`, a] : [`${b} × 3`, b * 3]; }
    else if (l === 2) { a = int(3, 9); b = int(3, 9); [q, r] = k === 0 ? [`${a} × ${b}`, a * b] : k === 1 ? [`${a * b} : ${a}`, b] : [`${a * 7 + b} + ${b * 4}`, a * 7 + b * 5]; }
    else { a = int(4, 12); b = int(3, 9); const c = int(5, 19); [q, r] = k === 0 ? [`${a} × ${b} − ${c}`, a * b - c] : k === 1 ? [`${a + 4}²`, (a + 4) ** 2] : [`${b * 10}% của ${a * 10}`, a * b]; if (r < 0) return LOAI.toan(l); }
    return so(q + ' = ?', r);
  },
  iq(l) {
    const k = int(0, 3), a = int(1, 9);
    if (k === 0) { const d = l === 1 ? int(2, 3) : int(3, 8), s = [0, 1, 2, 3].map(i => a + d * i); return so(s.join(', ') + ', ?', a + d * 4); }
    if (k === 1) {
      if (l === 1) { const c = mix(['●', '▲', '■', '★']), n = int(2, 3), s = [0, 1, 2, 3, 4].map(i => c[i % n]); return baY(s.join(' ') + ' ?', c[5 % n], c.filter(x => x !== c[5 % n])); }
      if (l === 2) { const b = int(2, 5), s = [1, 2, 4, 8].map(x => x * b); return so(s.join(', ') + ', ?', b * 16); }
      const b = int(1, 5), s = [a, b]; for (let i = 0; i < 4; i++) s.push(s[i] + s[i + 1]); const r = s.pop(); return so(s.join(', ') + ', ?', r);
    }
    if (k === 2) {
      const chan = random() < .5, s = new Set(); while (s.size < 3) s.add(int(2, 24 * l) * 2 + (chan ? 0 : 1)); const la = int(2, 24 * l) * 2 + (chan ? 1 : 0);
      return baY('Số nào khác loại?', String(la), [...s].map(String), 'Which number does not belong?');
    }
    const m = int(2, l + 2), c = l === 3 ? int(1, 5) : 0, [u, v, w] = mix([2, 3, 4, 5, 6, 7, 8, 9]), f = t => t * m + c; // tìm quy luật
    return so(`${u} → ${f(u)}, ${v} → ${f(v)}, ${w} → ?`, f(w));
  },
  kt(l, daHoi = []) {
    let hop = KHO.filter(x => x[0] === l && !daHoi.includes(x[1])); if (!hop.length) { daHoi.length = 0; hop = KHO.filter(x => x[0] === l); }
    if (l === 3 && random() < .6) return LOAI.ngan(l, daHoi, NGAN.kt); // mức khó trộn thêm câu ngắn tầm đại học
    const x = pick(hop), en = ANH[x[1]]; daHoi.push(x[1]); return baY(x[1], x[2], x.slice(3), en?.[0], en?.length > 1 ? en.slice(1) : undefined);
  },
  anh: (l, daHoi = []) => LOAI.ngan(l, daHoi, NGAN.anh),
  // Câu dạng của bộ đố vui: [câu, câu tiếng Anh, lựa chọn, lựa chọn tiếng Anh], đáp án đúng đứng đầu.
  ngan(l, daHoi, ds) {
    let hop = ds.filter(x => !daHoi.includes(x[0])); if (!hop.length) { daHoi.length = 0; hop = ds; }
    const [q, e, a, b = a] = pick(hop); daHoi.push(q); return baY(q, a[0], a.slice(1), e, b);
  },
};
// Vừa né đạn vừa đọc nên chỉ lấy câu ngắn.
export const ngan = (ds, q = 46, a = 17) => ds.filter(x => x[0].length <= q && x[1].length <= q + 8 && [...x[2], ...(x[3] ?? [])].every(s => s.length <= a));
export const NGAN = { kt: ngan(BANK.kt.flat()), anh: ngan(BANK.anh.flat(), 62, 20) };

export const raDe = (dang, lv, mon, daHoi, rieng) => { let c, i = 0; do c = rieng?.length ? LOAI.ngan(lv, daHoi, rieng) : LOAI[pick(mon)](lv, daHoi); while (dang.some(d => d.q === c.q) && i++ < 20); return c; };
