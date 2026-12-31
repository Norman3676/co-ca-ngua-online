// Ngân hàng câu hỏi đố vui. Để ở ngoài thư mục public nên trình duyệt không tải được: đáp án chỉ máy chủ biết.
// Mỗi câu: [câu tiếng Việt, câu tiếng Anh, lựa chọn tiếng Việt, lựa chọn tiếng Anh (bỏ trống nếu giống)]. Lựa chọn đầu tiên luôn là đáp án đúng, lúc hỏi mới xáo.
const KT_DE = [
  ['Con vật nào cao nhất trên cạn?', 'Which land animal is the tallest?', ['Hươu cao cổ', 'Voi', 'Lạc đà', 'Ngựa'], ['Giraffe', 'Elephant', 'Camel', 'Horse']],
  ['Năm nhuận có bao nhiêu ngày?', 'How many days are in a leap year?', ['366', '365', '364', '367']],
  ['Hành tinh nào gần Mặt Trời nhất?', 'Which planet is closest to the Sun?', ['Sao Thủy', 'Sao Kim', 'Sao Hỏa', 'Trái Đất'], ['Mercury', 'Venus', 'Mars', 'Earth']],
  ['Nhện có mấy chân?', 'How many legs does a spider have?', ['8', '6', '10', '12']],
  ['Đại dương nào lớn nhất?', 'Which ocean is the largest?', ['Thái Bình Dương', 'Đại Tây Dương', 'Ấn Độ Dương', 'Bắc Băng Dương'], ['Pacific', 'Atlantic', 'Indian', 'Arctic']],
  ['Loài chim nào không biết bay?', 'Which bird cannot fly?', ['Chim cánh cụt', 'Đại bàng', 'Chim én', 'Bồ câu'], ['Penguin', 'Eagle', 'Swallow', 'Pigeon']],
  ['Một giờ có bao nhiêu giây?', 'How many seconds are in an hour?', ['3600', '360', '600', '6000']],
  ['Cây xanh hút khí nào để quang hợp?', 'Which gas do plants take in for photosynthesis?', ['Cacbonic', 'Oxy', 'Nitơ', 'Heli'], ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Helium']],
  ['Bộ phận nào bơm máu đi khắp cơ thể?', 'Which organ pumps blood around the body?', ['Tim', 'Gan', 'Phổi', 'Thận'], ['Heart', 'Liver', 'Lungs', 'Kidneys']],
  ['Một đội bóng đá có bao nhiêu cầu thủ trên sân lúc bắt đầu trận?', 'How many players does a football (soccer) team start with on the pitch?', ['11', '9', '10', '12']],
  ['Bàn cờ vua có bao nhiêu ô?', 'How many squares are on a chessboard?', ['64', '49', '81', '100']],
  ['Châu lục nào lạnh nhất?', 'Which continent is the coldest?', ['Nam Cực', 'Châu Âu', 'Châu Á', 'Bắc Mỹ'], ['Antarctica', 'Europe', 'Asia', 'North America']],
  ['Đỉnh núi nào cao nhất Việt Nam?', 'What is the highest mountain in Vietnam?', ['Fansipan', 'Bà Đen', 'Yên Tử', 'Langbiang'], ['Fansipan', 'Ba Den', 'Yen Tu', 'Langbiang']],
  ['Vịnh Hạ Long thuộc tỉnh nào?', 'Ha Long Bay is in which Vietnamese province?', ['Quảng Ninh', 'Thanh Hóa', 'Nghệ An', 'Cà Mau'], ['Quang Ninh', 'Thanh Hoa', 'Nghe An', 'Ca Mau']],
  ['Sông nào chảy qua Hà Nội?', 'Which river flows through Hanoi?', ['Sông Hồng', 'Sông Hương', 'Sông Hàn', 'Sông Đồng Nai'], ['Red River', 'Perfume River', 'Han River', 'Dong Nai River']],
  ['Đảo nào lớn nhất Việt Nam?', 'What is the largest island in Vietnam?', ['Phú Quốc', 'Cát Bà', 'Lý Sơn', 'Côn Đảo'], ['Phu Quoc', 'Cat Ba', 'Ly Son', 'Con Dao']],
  ['Động vật nào chạy nhanh nhất trên cạn?', 'Which land animal runs the fastest?', ['Báo săn', 'Ngựa', 'Sư tử', 'Thỏ'], ['Cheetah', 'Horse', 'Lion', 'Rabbit']],
  ['Tháp Eiffel ở thành phố nào?', 'The Eiffel Tower is in which city?', ['Paris', 'London', 'Rome', 'Berlin']],
  ['Đơn vị tiền của Nhật Bản là gì?', 'What is the currency of Japan?', ['Yên', 'Won', 'Nhân dân tệ', 'Baht'], ['Yen', 'Won', 'Yuan', 'Baht']],
  ['Hành tinh nào nổi tiếng nhất nhờ vành đai?', 'Which planet is best known for its rings?', ['Sao Thổ', 'Sao Hỏa', 'Sao Kim', 'Sao Thủy'], ['Saturn', 'Mars', 'Venus', 'Mercury']],
  ['Trộn màu xanh dương với màu vàng thì được màu gì?', 'What color do you get by mixing blue and yellow paint?', ['Xanh lá', 'Tím', 'Cam', 'Nâu'], ['Green', 'Purple', 'Orange', 'Brown']],
  ['Hình lục giác có mấy cạnh?', 'How many sides does a hexagon have?', ['6', '5', '7', '8']],
];
const KT_KHO = [
  ['Kim loại nào ở thể lỏng ở nhiệt độ phòng?', 'Which metal is liquid at room temperature?', ['Thủy ngân', 'Chì', 'Nhôm', 'Kẽm'], ['Mercury', 'Lead', 'Aluminium', 'Zinc']],
  ['Ký hiệu hóa học Fe là chất gì?', 'Which element has the symbol Fe?', ['Sắt', 'Bạc', 'Chì', 'Đồng'], ['Iron', 'Silver', 'Lead', 'Copper']],
  ['Hành tinh nào lớn nhất hệ Mặt Trời?', 'Which is the largest planet in the Solar System?', ['Sao Mộc', 'Sao Thổ', 'Sao Hải Vương', 'Trái Đất'], ['Jupiter', 'Saturn', 'Neptune', 'Earth']],
  ['Xương nào dài nhất cơ thể người?', 'What is the longest bone in the human body?', ['Xương đùi', 'Xương sườn', 'Xương cánh tay', 'Xương sống'], ['Thigh bone', 'Rib', 'Upper arm bone', 'Collarbone']],
  ['Người trưởng thành thường có bao nhiêu xương?', 'How many bones does an adult usually have?', ['206', '106', '306', '406']],
  ['Thủ đô của Úc là thành phố nào?', 'What is the capital of Australia?', ['Canberra', 'Sydney', 'Melbourne', 'Perth']],
  ['Thủ đô của Canada là thành phố nào?', 'What is the capital of Canada?', ['Ottawa', 'Toronto', 'Vancouver', 'Montreal']],
  ['Thủ đô của Brazil là thành phố nào?', 'What is the capital of Brazil?', ['Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador']],
  ['Nước nào có diện tích lớn nhất thế giới?', 'Which country is the largest by area?', ['Nga', 'Canada', 'Trung Quốc', 'Mỹ'], ['Russia', 'Canada', 'China', 'United States']],
  ['Ánh sáng từ Mặt Trời tới Trái Đất mất khoảng bao lâu?', 'About how long does sunlight take to reach Earth?', ['8 phút', '8 giây', '8 giờ', '8 ngày'], ['8 minutes', '8 seconds', '8 hours', '8 days']],
  ['Ai vẽ bức Mona Lisa?', 'Who painted the Mona Lisa?', ['Leonardo da Vinci', 'Vincent van Gogh', 'Pablo Picasso', 'Claude Monet']],
  ['Ai đưa ra thuyết tương đối?', 'Who developed the theory of relativity?', ['Albert Einstein', 'Isaac Newton', 'Galileo Galilei', 'Charles Darwin']],
  ['Động vật có vú nào biết bay thật sự?', 'Which mammal can truly fly?', ['Dơi', 'Sóc bay', 'Nhím', 'Thỏ'], ['Bat', 'Flying squirrel', 'Hedgehog', 'Rabbit']],
  ['Sa mạc nóng nào lớn nhất thế giới?', 'What is the largest hot desert in the world?', ['Sahara', 'Gobi', 'Kalahari', 'Atacama']],
  ['Lý Thái Tổ dời đô về Thăng Long năm nào?', 'In which year did Ly Thai To move the capital to Thang Long (now Hanoi)?', ['1010', '938', '1288', '1428']],
  ['Ai chỉ huy trận Bạch Đằng năm 938?', 'Who led the Battle of Bach Dang in 938?', ['Ngô Quyền', 'Trần Hưng Đạo', 'Lê Lợi', 'Quang Trung'], ['Ngo Quyen', 'Tran Hung Dao', 'Le Loi', 'Quang Trung']],
  ['Ai là tác giả Truyện Kiều?', 'Who wrote The Tale of Kieu?', ['Nguyễn Du', 'Nguyễn Trãi', 'Hồ Xuân Hương', 'Nguyễn Đình Chiểu'], ['Nguyen Du', 'Nguyen Trai', 'Ho Xuan Huong', 'Nguyen Dinh Chieu']],
  ['Con vật nào có ba quả tim?', 'Which animal has three hearts?', ['Bạch tuộc', 'Cá heo', 'Cá mập', 'Rùa biển'], ['Octopus', 'Dolphin', 'Shark', 'Sea turtle']],
  ['Khí nào chiếm nhiều nhất trong không khí?', 'Which gas makes up most of the air?', ['Nitơ', 'Oxy', 'Cacbonic', 'Hydro'], ['Nitrogen', 'Oxygen', 'Carbon dioxide', 'Hydrogen']],
  ['Đơn vị đo điện trở là gì?', 'What is the unit of electrical resistance?', ['Ôm', 'Vôn', 'Ampe', 'Oát'], ['Ohm', 'Volt', 'Ampere', 'Watt']],
  ['Cá voi thở bằng gì?', 'What do whales breathe with?', ['Phổi', 'Mang', 'Da', 'Vây'], ['Lungs', 'Gills', 'Skin', 'Fins']],
  ['Số nguyên tố nhỏ nhất là số nào?', 'What is the smallest prime number?', ['2', '1', '3', '0']],
  ['Quang Trung đại phá quân Thanh năm nào?', 'In which year did Quang Trung defeat the Qing army?', ['1789', '1427', '1858', '1945']],
  ['Sông nào chảy qua London?', 'Which river flows through London?', ['Thames', 'Seine', 'Danube', 'Rhine']],
];
const ANH_DE = [
  ['Từ nào trái nghĩa với "cheap"?', 'Which word is the opposite of "cheap"?', ['expensive', 'small', 'quick', 'clean']],
  ['Từ nào trái nghĩa với "early"?', 'Which word is the opposite of "early"?', ['late', 'soon', 'fast', 'near']],
  ['Quá khứ đơn của "go" là gì?', 'What is the past simple of "go"?', ['went', 'goed', 'gone', 'going']],
  ['Quá khứ đơn của "buy" là gì?', 'What is the past simple of "buy"?', ['bought', 'buyed', 'brought', 'buys']],
  ['Quá khứ đơn của "eat" là gì?', 'What is the past simple of "eat"?', ['ate', 'eated', 'eaten', 'eats']],
  ['Số nhiều của "child" là gì?', 'What is the plural of "child"?', ['children', 'childs', 'childes', 'childrens']],
  ['Số nhiều của "foot" là gì?', 'What is the plural of "foot"?', ['feet', 'foots', 'feets', 'footes']],
  ['Điền vào chỗ trống: She ___ to school every day.', 'Fill in the blank: She ___ to school every day.', ['goes', 'go', 'going', 'gone']],
  ['Điền vào chỗ trống: There ___ three horses in the yard.', 'Fill in the blank: There ___ three horses in the yard.', ['are', 'is', 'am', 'be']],
  ['Điền vào chỗ trống: The meeting is ___ Monday.', 'Fill in the blank: The meeting is ___ Monday.', ['on', 'in', 'at', 'of']],
  ['Điền vào chỗ trống: I was born ___ 2010.', 'Fill in the blank: I was born ___ 2010.', ['in', 'on', 'at', 'by']],
  ['Từ nào chỉ ngựa con?', 'What do you call a baby horse?', ['foal', 'calf', 'puppy', 'kitten']],
  ['Từ nào chỉ một loại trái cây?', 'Which one is a fruit?', ['pineapple', 'spinach', 'onion', 'carrot']],
  ['Từ nào gần nghĩa nhất với "begin"?', 'Which word is closest in meaning to "begin"?', ['start', 'stop', 'wait', 'keep']],
  ['Từ nào gần nghĩa nhất với "happy"?', 'Which word is closest in meaning to "happy"?', ['glad', 'angry', 'tired', 'afraid']],
  ['Ngày nào ngay sau Thursday?', 'Which day comes right after Thursday?', ['Friday', 'Wednesday', 'Tuesday', 'Sunday']],
  ['So sánh hơn của "good" là gì?', 'What is the comparative of "good"?', ['better', 'gooder', 'best', 'more good']],
  ['Điền vào chỗ trống: How ___ water do you drink?', 'Fill in the blank: How ___ water do you drink?', ['much', 'many', 'few', 'long']],
];
const ANH_KHO = [
  ['Điền vào chỗ trống: If it rains, we ___ at home.', 'Fill in the blank: If it rains, we ___ at home.', ['will stay', 'stayed', 'staying', 'has stayed']],
  ['Điền vào chỗ trống: She has lived here ___ 2015.', 'Fill in the blank: She has lived here ___ 2015.', ['since', 'for', 'during', 'until']],
  ['Điền vào chỗ trống: I have known him ___ ten years.', 'Fill in the blank: I have known him ___ ten years.', ['for', 'since', 'ago', 'by']],
  ['Phân từ hai của "write" là gì?', 'What is the past participle of "write"?', ['written', 'wrote', 'writed', 'writing']],
  ['Phân từ hai của "drink" là gì?', 'What is the past participle of "drink"?', ['drunk', 'drank', 'drinked', 'drinking']],
  ['Từ nào trái nghĩa với "ancient"?', 'Which word is the opposite of "ancient"?', ['modern', 'old', 'huge', 'narrow']],
  ['Từ nào trái nghĩa với "generous"?', 'Which word is the opposite of "generous"?', ['stingy', 'kind', 'brave', 'polite']],
  ['Từ nào gần nghĩa nhất với "reluctant"?', 'Which word is closest in meaning to "reluctant"?', ['unwilling', 'eager', 'careful', 'lucky']],
  ['Từ nào gần nghĩa nhất với "rarely"?', 'Which word is closest in meaning to "rarely"?', ['seldom', 'often', 'always', 'usually']],
  ['Điền vào chỗ trống: This house ___ in 1990.', 'Fill in the blank: This house ___ in 1990.', ['was built', 'built', 'is building', 'has built']],
  ['Điền vào chỗ trống: He asked me where ___.', 'Fill in the blank: He asked me where ___.', ['I lived', 'did I live', 'do I live', 'I living']],
  ['Điền vào chỗ trống: I am looking forward to ___ you.', 'Fill in the blank: I am looking forward to ___ you.', ['seeing', 'see', 'saw', 'seen']],
  ['Danh từ của "decide" là gì?', 'What is the noun form of "decide"?', ['decision', 'decisive', 'decidement', 'decided']],
  ['Điền vào chỗ trống: Neither Tom ___ Ann came.', 'Fill in the blank: Neither Tom ___ Ann came.', ['nor', 'and', 'but', 'so']],
  ['Điền vào chỗ trống: She gave me some good ___.', 'Fill in the blank: She gave me some good ___.', ['advice', 'advices', 'advise', 'advises']],
  ['So sánh nhất của "bad" là gì?', 'What is the superlative of "bad"?', ['worst', 'baddest', 'worse', 'most bad']],
  ['"Borrow" nghĩa là gì?', 'What does "borrow" mean?', ['mượn', 'cho mượn', 'mua', 'vứt đi'], ['take now and give back later', 'give for a while', 'pay for', 'throw away']],
  ['Trạng từ của "fast" là gì?', 'What is the adverb of "fast"?', ['fast', 'fastly', 'fastness', 'faster']],
];
export const BANK = { kt: [KT_DE, KT_KHO], anh: [ANH_DE, ANH_KHO] };
export const TOPICS = ['all', 'kt', 'tinh', 'anh', 'rieng'];

// Tính nhanh: số ngẫu nhiên nên không bao giờ hết câu.
function sum(rand, hard) {
  const r = (a, b) => a + rand(b - a + 1), kind = rand(hard ? 5 : 3);
  let q, en, ok, gap = [1, 2, 10];
  if (!hard) {
    if (kind === 0) { const a = r(12, 79), b = r(11, 59); q = `${a} + ${b} = ?`; ok = a + b; }
    else if (kind === 1) { const b = r(11, 48), a = b + r(9, 50); q = `${a} − ${b} = ?`; ok = a - b; }
    else { const a = r(3, 9), b = r(4, 12); q = `${a} × ${b} = ?`; ok = a * b; gap = [a, b, 1]; }
  } else if (kind === 0) { const a = r(12, 19), b = r(4, 9); q = `${a} × ${b} = ?`; ok = a * b; gap = [b, 10, 2]; }
  else if (kind === 1) { const p = [10, 20, 25, 50, 75][rand(5)], n = 20 * r(2, 15); q = `${p}% của ${n} là bao nhiêu?`; en = `What is ${p}% of ${n}?`; ok = n * p / 100; gap = [5, 10, 2]; }
  else if (kind === 2) { const a = r(11, 19); q = `${a}² = ?`; ok = a * a; gap = [a, 10, 2]; }
  else if (kind === 3) { const a = r(4, 9), b = r(4, 9), c = r(11, 39); q = `${a} × ${b} + ${c} = ?`; ok = a * b + c; gap = [a, 10, 1]; }
  else { const a = r(2, 9), d = r(3, 9); q = `Số tiếp theo là số nào: ${[0, 1, 2, 3].map(i => a + d * i * (i + 1) / 2).join(', ')}, ?`; en = q.replace('Số tiếp theo là số nào', 'What comes next'); ok = a + d * 10; gap = [d, 2 * d, 1]; }
  const near = [...new Set([ok + gap[0], ok - gap[0], ok + gap[1], ok - gap[1], ok + gap[2], ok - gap[2], ok + 3, ok + 7])].filter(x => x > 0 && x !== ok), wrong = [];
  while (wrong.length < 3) wrong.push(near.splice(rand(near.length), 1)[0]);
  return [q, en ?? q, [ok, ...wrong].map(String)];
}

// Rút một câu chưa hỏi. used là danh sách mã câu đã hỏi trong ván; hết câu mới thì hỏi lại từ đầu.
export function draw({ rand, topic = 'all', own = [], used, hard }) {
  let t = topic === 'rieng' && !own.length ? 'all' : topic, item, id;
  if (t === 'all') t = ['kt', 'tinh', 'anh'][rand(3)];
  if (t === 'tinh') item = sum(rand, hard);
  else {
    const list = t === 'rieng' ? own : BANK[t][hard ? 1 : 0], name = i => `${t}${t === 'rieng' ? '' : hard ? 2 : 1}-${i}`;
    let fresh = list.map((_, i) => i).filter(i => !used.includes(name(i)));
    if (!fresh.length) { for (let i = used.length; i--;) if (list.some((_, k) => name(k) === used[i])) used.splice(i, 1); fresh = list.map((_, i) => i); }
    const i = fresh[rand(fresh.length)];
    id = name(i); item = list[i]; used.push(id);
  }
  const [vi, en, a, b = a] = item, order = a.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  return { topic: t, ok: order.indexOf(0), vi: { q: vi, a: order.map(i => a[i]) }, en: { q: en, a: order.map(i => b[i]) } };
}

// Bộ câu hỏi chủ phòng dán vào: mỗi dòng "câu hỏi | đáp án đúng | đáp án sai | ...", ngăn bằng dấu | hoặc dán thẳng từ bảng tính (phím Tab).
export const OWN_MAX = 200;
export function parseOwn(text) {
  const tidy = (s, max) => s.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max), list = [];
  for (const line of String(text ?? '').slice(0, 40000).split(/\r?\n/)) {
    const [q, ...a] = line.split(line.includes('|') ? '|' : '\t').map(x => tidy(x, 160)), opts = [...new Set(a.map(x => x.slice(0, 80)).filter(Boolean))].slice(0, 4);
    if (q && opts.length > 1 && list.length < OWN_MAX) list.push([q, q, opts]);
  }
  return list;
}
