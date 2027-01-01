// Luật cờ cá ngựa, thuần logic: không mạng, không đồng hồ. Số ngẫu nhiên lấy từ g.rand.
//
// Vị trí của một con ngựa (tính theo đường đi riêng của từng màu):
//   -2        phân thân đã biến mất
//   -1        đang ở trong chuồng
//   0..55     trên đường đua (0 = ô xuất quân, 55 = cửa chuồng)
//   56..61    bậc 1..6 trên đường lên chuồng
//
// Trong mảng horses[ghế], các chỉ số từ g.count trở lên là phân thân.
import { CORES } from './public/cores.js';
import { ITEMS, EVENTS } from './public/items.js';
import { draw as drawQuestion } from './questions.js';

export const TRACK = 56;
export const GATE = 55;
export const TOP = 61;
export const GONE = -2;
export const PICK_ROUNDS = [0, 8, 18]; // ba lần chọn lõi đầu tiên
export const PICK_EVERY = 12; // sau đó cứ từng này vòng lại chọn thêm một lõi, không giới hạn số lõi
export const pickRound = n => PICK_ROUNDS[n] ?? PICK_ROUNDS.at(-1) + PICK_EVERY * (n - PICK_ROUNDS.length + 1);
const TIER_ODDS = [[50, 40, 10], [25, 50, 25], [10, 45, 45]]; // % Bạc, Vàng, Kim Cương ở mỗi lần chọn; từ lần thứ ba trở đi giữ nguyên
const oddsOf = n => TIER_ODDS[Math.min(n, TIER_ODDS.length - 1)];
const DOOM_TURNS = 3;
export const DOMAIN_TURNS = 5; // Bành trướng lãnh địa kéo dài mấy lượt của người dùng
// ---------- Kỳ ngộ bốn mùa ----------
export const SEASONS = ['xuan', 'ha', 'thu', 'dong'];
// Mùa đầu tiên do xúc xắc quyết định, rồi luân phiên Xuân, Hạ, Thu, Đông tới hết ván. len: mỗi mùa mấy vòng; slip: % trượt; sleep: số lượt ngủ;
// heat: số lượt chịu nắng của ván 2 ngựa và 4 ngựa (ván 4 ngựa mỗi con ít được đi hơn nên chịu được lâu hơn).
export const SEASON = { len: 8, slip: 20, heat: { 2: 4, 4: 5 }, sleep: 2 };
// ---------- Vật phẩm và biến cố trên đường ----------
// from: vòng bắt đầu có vật phẩm; few, many: số vật phẩm nằm sẵn trên đường, trước và sau lần chọn lõi thứ ba.
// first, every: vòng có biến cố đầu tiên, rồi cách mấy vòng một lần; life: cổng và ngựa hoang ở lại mấy vòng; warn: báo trước khi đá lăn.
export const ROAD = { from: 2, few: 3, many: 5, first: 11, every: 8, life: 6, warn: 2, push: 5, rain: 6, dash: 5 };
const DROPS = ['dao', 'khien', 'ngoc', 'canh', 'xu', 'co', 'co', 'gio', 'gio', 'tuva']; // cỏ và gió hay gặp hơn
// ---------- Câu hỏi đố vui ----------
// first, every: vòng đố cả bàn đầu tiên, rồi cách mấy vòng một lần; signs: số ô câu hỏi trên đường, trước và sau lần chọn lõi thứ ba;
// gate: mỗi người cách mấy vòng mới được hỏi mở cửa chuồng một lần; back: trả lời sai câu khó thì lùi mấy ô.
export const QUIZ = { first: 5, every: 5, signs: [2, 3], gate: 3, back: 3 };
const PRIZES = ['dao', 'khien', 'ngoc', 'canh', 'xu']; // chỉ thưởng món để dành được
// ---------- Hầm thi ----------
// first, every: vòng cửa hầm mở lần đầu, rồi cách mấy vòng một lần. Tầng lẻ gặp quái, tầng chẵn gặp Giám thị Xe.
// win, boss: thắng quái, thắng Xe thì mỗi người có công được mấy vật phẩm; top: người giỏi nhất thêm mấy món; back: thua thì ngựa dẫn đầu lùi mấy ô.
export const HAM = { first: 13, every: 20, win: 1, boss: 2, top: 1, back: 6 };
const GATES = [0, 14, 28, 42]; // cổng xuất quân của cả bốn chuồng, tính theo đường đi của mình

export const absCell = (seat, pos) => (pos + seat * 14) % TRACK;
const onTrack = p => p >= 0 && p <= GATE;
const ALL = [0, 1, 2, 3];

export function newGame(activeSeats, opts, firstSeat = activeSeats[0], rand = n => Math.floor(Math.random() * n)) {
  const count = +opts.count || 4;
  const per = make => ALL.map(s => (activeSeats.includes(s) ? make(s) : null));
  const g = {
    count, rand,
    exit: opts.exit === '6' ? [6] : [1, 6],
    horses: per(() => Array(count).fill(-1)),
    doom: per(() => Array(count).fill(null)), // {n: số lượt còn sống, gia: do Giả chết}
    lives: per(() => Array(count).fill(0)),   // mạng phụ của Thập tử nhất sinh
    feigned: per(() => Array(count).fill(false)), // đã Giả chết rồi (mỗi ngựa một lần)
    mask: ALL.map(() => null),                // hoán vị số hiệu ngựa cho mắt đối thủ (Ảnh phân thân)
    pl: per(() => ({ cores: [], left: {}, bonus: 0, idle: 0, dry: 0, moved: false })),
    domain: null, // {seat, n: số lượt còn lại} lãnh địa đang phủ cả bàn
    links: [], // {seat, horse} nối với {toSeat, toHorse}: đi theo nhau, chết theo nhau
    turn: firstSeat, first: firstSeat, round: 0,
    phase: 'roll', // pick | roll | move | pass | strike (đang hỏi có Ám sát ngay không)
    strike: null, extra: null, // extra: số viên của lần đổ thêm, null là đổ như thường
    dice: null, moves: [], split: null, fly: false, again: false,
    season: null, // {k, id, until, cells}: mùa đang diễn ra; cells là các ô bóng râm / đống lá / bàn sưởi; tới vòng until thì sang mùa sau
    heat: per(() => Array(count).fill(0)),    // số lượt đã phơi nắng
    sleep: per(() => Array(count).fill(0)),   // số lượt còn ngủ
    road: null, // {items: [{id, cell, k}], ev: biến cố đang diễn ra, next: vòng có biến cố kế tiếp, at: ngựa vừa tới ô mới, chờ xét}
    ham: null, // {on: {seats, loai, tang} khi cả bàn đang ở dưới hầm, next: vòng mở cửa kế tiếp, do: đồ từng ghế đã nhặt dưới hầm}
    quiz: null, // {ask: câu đang hỏi, queue: các câu chờ hỏi, next: vòng đố cả bàn kế tiếp}
    slip: null, // các số ban đầu của lần đổ bị trượt
    useCores: opts.cores === '1', picks: 0, offer: null,
    rank: [], over: false,
    fx: [], // diễn biến của hành động vừa rồi, để vẽ hoạt ảnh
  };
  if (opts.road === '1') g.road = { items: [], no: 0, ev: null, next: ROAD.first, last: null, at: [] };
  if (opts.ham === '1') g.ham = { next: HAM.first, tang: 0, on: null, do: {} };
  if (opts.quiz === '1') g.quiz = { next: QUIZ.first, no: 0, queue: [], ask: null, used: opts.used ?? [], topic: opts.topic ?? 'all', own: opts.own ?? [] };
  if (opts.seasons === '1') g.season = settle(g, SEASONS[rand(4)], 1); // xúc xắc tứ diện đầu trận
  if (g.useCores) openPick(g);
  return g;
}

const has = (g, s, id) => g.pl[s].cores.includes(id);
const isClone = (g, h) => h >= g.count;
const real = (g, s) => g.horses[s].slice(0, g.count);
const unfinished = g => ALL.filter(s => g.horses[s] && !g.rank.includes(s));
export const isLucky = (g, die) => g.exit.includes(die);

// Bình thường mỗi ô một ngựa; trong đống lá, trên bàn sưởi (và ngay sau khi mùa đó tan) thì có thể nhiều con.
function occupants(g, cell) {
  const out = [];
  for (const s of ALL) g.horses[s]?.forEach((p, h) => { if (onTrack(p) && absCell(s, p) === cell) out.push({ seat: s, horse: h }); });
  return out;
}
const occupant = (g, cell) => occupants(g, cell)[0] ?? null;
const inZone = (g, k, cell) => g.season?.k === k && g.season.cells.includes(cell);
// Ô không cản đường và không đá nhau được.
const soft = (g, cell) => inZone(g, 'thu', cell) || inZone(g, 'dong', cell);
const buried = (g, seat, horse) => onTrack(g.horses[seat][horse]) && inZone(g, 'thu', absCell(seat, g.horses[seat][horse]));
const asleep = (g, seat, horse) => g.sleep[seat][horse] > 0;
const at = (g, seat, pos) => occupant(g, absCell(seat, pos));

// Ô trống đầu tiên khi dò lùi từ hi về lo, hoặc null.
function emptyBack(g, seat, hi, lo) {
  for (let q = hi; q >= lo; q--) if (!at(g, seat, q)) return q;
  return null;
}

// ---------- Di chuyển, đá, chết ----------
function put(g, seat, horse, to, why, by, leap) {
  g.fx.push({ seat, horse, from: g.horses[seat][horse], to, why, ...(by && { by }), ...(leap && { leap }) }); // leap: nhảy một phát tới nơi
  g.horses[seat][horse] = to;
  if (g.road && onTrack(to)) g.road.at.push([seat, horse]);
  if (!onTrack(to)) g.heat[seat][horse] = g.sleep[seat][horse] = 0;
  // Đi trúng bàn sưởi thì chui vào chăn ngủ. Lượt đang đi không tính là lượt ngủ.
  else if (inZone(g, 'dong', absCell(seat, to))) g.sleep[seat][horse] = SEASON.sleep + (seat === g.turn ? 1 : 0);
}

function kill(g, seat, horse, why) {
  if (!onTrack(g.horses[seat][horse])) return;
  g.doom[seat][horse] = null;
  put(g, seat, horse, isClone(g, horse) ? GONE : -1, why);
  if (isClone(g, horse) && why !== 'end') g.pl[seat].bonus++; // phân thân tan biến tặng 1 lần đổ
  for (const l of [...g.links]) {
    const o = other(l, seat, horse);
    if (!o) continue;
    if (isClone(g, horse)) g.links.splice(g.links.indexOf(l), 1);
    slay(g, o.seat, o.horse, 'link');
  }
}
// Đầu bên kia của một liên kết, hoặc null nếu con ngựa này không thuộc liên kết đó.
const other = (l, seat, horse) => (l.toSeat === seat && l.toHorse === horse ? { seat: l.seat, horse: l.horse }
  : l.seat === seat && l.horse === horse ? { seat: l.toSeat, horse: l.toHorse } : null);

// Mọi nguyên nhân gây chết (bị đá, ám sát, hủy diệt, say nắng, chết theo liên kết) đều qua đây:
// đang ngủ thì vô sự, có lõi bảo vệ thì được cứu, còn lại mới chết. Trả về true nếu chết thật.
function slay(g, seat, horse, why) {
  const p = g.horses[seat][horse];
  if (!onTrack(p) || asleep(g, seat, horse)) return false;
  const back = () => emptyBack(g, seat, p - 1, 0);
  if (!isClone(g, horse) && !g.doom[seat][horse]) {
    let q = null, doom = null;
    if (g.pl[seat].left.giapvang > 0) { q = emptyBack(g, seat, p - 6, 0); if (q !== null) g.pl[seat].left.giapvang--; }
    else if (g.lives[seat][horse]) { g.lives[seat][horse]--; q = back(); }
    else if (has(g, seat, 'giachet') && !g.feigned[seat][horse]) { q = emptyBack(g, seat, Math.min(p + 6, GATE), p + 1); doom = { n: DOOM_TURNS, gia: true }; }
    else if (has(g, seat, 'hoitho')) { q = back(); doom = { n: DOOM_TURNS, gia: false }; }
    if (q !== null) {
      if (doom?.gia) g.feigned[seat][horse] = true;
      g.doom[seat][horse] = doom;
      g.heat[seat][horse] = 0;
      put(g, seat, horse, q, doom ? 'doom' : 'saved', why);
      return false;
    }
  }
  kill(g, seat, horse, why);
  return true;
}

// Đưa một ngựa ra ô xuất quân, hoặc ô trống kế tiếp nếu quân mình đang đứng đó.
function freeExit(g, seat, why, horse = real(g, seat).indexOf(-1)) {
  if (horse < 0 || g.horses[seat][horse] !== -1) return false;
  const to = !occupants(g, absCell(seat, 0)).some(o => o.seat === seat) ? 0 : [...Array(14).keys()].find(q => !at(g, seat, q));
  if (to === undefined) return false;
  put(g, seat, horse, to, why);
  if (to === 0) for (const x of occupants(g, absCell(seat, 0))) if (x.seat !== seat) slay(g, x.seat, x.horse, 'kick');
  if (why !== 'link') follow(g, seat, horse, 0);
  return true;
}

// Liên kết tâm linh: một con đi thì con ở đầu bên kia đi theo. steps = 0 nghĩa là vừa xuất quân.
function follow(g, seat, horse, steps) {
  for (const l of g.links) {
    const o = other(l, seat, horse);
    if (!o) continue;
    const p = g.horses[o.seat][o.horse];
    if (!steps) { freeExit(g, o.seat, 'link', o.horse); continue; }
    if (p < 0 || p >= GATE || asleep(g, o.seat, o.horse)) continue;
    const q = emptyBack(g, o.seat, Math.min(p + steps, GATE), p + 1);
    if (q !== null) put(g, o.seat, o.horse, q, 'link');
  }
}

// ---------- Nước đi ----------
function gen(g, seat, die, { split = false, fly = false } = {}) {
  const mine = g.horses[seat], out = [];
  let exitDone = false;
  const land = (horse, from, to, leap = false) => {
    const cell = absCell(seat, to), there = occupants(g, cell), free = soft(g, cell);
    if ((there.some(o => o.seat === seat) && !inZone(g, 'dong', cell)) || out.some(m => m.horse === horse && m.to === to)) return false;
    const kicks = free ? [] : there; // trong đống lá và trên bàn sưởi thì không ai đá ai
    out.push({ horse, from, to, die, kick: kicks[0] ?? null, kicks, ...(leap && { leap }) });
    return true;
  };
  const steps = [die];
  if (!fly && has(g, seat, 'ghim') && die > 1) steps.push(die - 1);
  if (!fly && has(g, seat, 'capdoi') && paired(g, seat)) steps.push(die * 2);
  const jump = fly || has(g, seat, 'nhayrao');
  const nhot = die === 1 && !fly && !split && has(g, seat, 'nhot'); // tách số ra 1 không tính là đổ được 1
  const clear = (p, to) => { if (!jump) for (let q = p + 1; q < to; q++) if (at(g, seat, q) && !soft(g, absCell(seat, q))) return false; return true; };

  mine.forEach((p, h) => {
    const clone = isClone(g, h);
    if (asleep(g, seat, h)) return;
    if (p === -1) {
      if (exitDone) return; // các con trong chuồng như nhau
      if (fly) exitDone = land(h, -1, die - 1);
      else if (!split && (isLucky(g, die) || ((die === 2 || die === 3) && has(g, seat, 'cuarong')))) exitDone = (g.domain?.seat === seat ? GATES : [0]).map(to => land(h, -1, to)).some(Boolean);
    } else if (p >= 0 && p < GATE) {
      if (fly) { if (!clone) land(h, p, Math.min(p + die, GATE)); return; }
      const ring = p + 14 - (p + 1) % 14; // cửa chuồng kế tiếp: ô viền màu 13, 27, 41, 55
      for (const to of [...steps.map(n => p + n), ...(nhot ? [ring] : [])]) {
        const leap = nhot && to === ring && !steps.includes(to - p);
        if (leap && !clear(p, to)) continue;
        if (clone && to >= GATE) { // phân thân tới cửa chuồng thì tan biến, kẻo chặn đường ngựa thật
          if (!out.some(m => m.horse === h && m.to === GATE)) out.push({ horse: h, from: p, to: GATE, die, kick: null });
          continue;
        }
        if (to > GATE) continue; // phải tới đúng cửa
        if (clear(p, to)) land(h, p, to, leap);
      }
    } else if (fly || clone) return;
    else if (p === GATE) { // đổ mấy lên bậc đó
      for (let q = GATE + 1; q <= GATE + die; q++) if (mine.includes(q)) return;
      out.push({ horse: h, from: p, to: GATE + die, die, kick: null });
    } else if (p < TOP && die === p - GATE + 1 && !mine.includes(p + 1)) { // từng bậc, đúng số
      out.push({ horse: h, from: p, to: p + 1, die, kick: null });
    }
  });
  return out;
}

// Hai ngựa thật đang ở trên cùng một đoạn đường màu.
function paired(g, seat) {
  const arcs = real(g, seat).filter(onTrack).map(p => Math.floor(absCell(seat, p) / 14));
  return new Set(arcs).size < arcs.length;
}

export const legalMoves = (g, seat, die) => gen(g, seat, die);

const halves = n => [Math.floor(n / 2), Math.ceil(n / 2)];
function union(lists, better = () => false) {
  const out = [];
  for (const m of lists.flat()) {
    const i = out.findIndex(x => x.horse === m.horse && x.to === m.to);
    if (i < 0) out.push(m); else if (better(m, out[i])) out[i] = m;
  }
  return out;
}

export const canReroll = g => g.phase === 'move' && !g.fly && !g.split && (g.pl[g.turn].left.dolai ?? 0) > 0;
export function splitParts(g) {
  if (g.phase !== 'move' || g.fly || g.split || !has(g, g.turn, 'danlac')) return null;
  const n = Math.max(...g.dice);
  return n > 1 && halves(n).some(d => gen(g, g.turn, d, { split: true }).length) ? halves(n) : null;
}

export function applyRoll(g, dice, fly = false) {
  if (g.over || g.phase !== 'roll') throw new Error('Chưa tới lúc đổ xúc xắc');
  g.dice = [dice].flat();
  g.slip = null;
  g.extra = null;
  g.fly = fly;
  g.split = null;
  g.moves = union(g.dice.map(d => gen(g, g.turn, d, { fly })), (a, b) => isLucky(g, a.die) && !isLucky(g, b.die));
  g.phase = 'move';
  if (!g.moves.length && !canReroll(g) && !splitParts(g)) g.phase = 'pass';
  const p = g.pl[g.turn];
  if (g.quiz && g.phase === 'pass' && !fly && g.round >= (p.asked ?? -QUIZ.gate) + QUIZ.gate && rung(g, g.turn)) { p.asked = g.round; g.quiz.queue.push({ kind: 'gate', seat: g.turn }); }
  quizTime(g);
}

// Gieo xúc xắc theo các lõi đang có.
export function roll(g) {
  const p = g.pl[g.turn];
  const two = p.left.song > 0 && g.extra !== 1;
  if (two) p.left.song--;
  const dice = Array.from({ length: two ? 2 : 1 }, () => g.rand(6) + 1);
  if (has(g, g.turn, 'sau') && p.dry >= 6) dice[0] = 6;
  // Mùa Xuân sàn nồm: mỗi viên có thể trượt, số chỉ còn một nửa.
  const wet = dice.map(n => (g.season?.k === 'xuan' && n > 1 && g.rand(100) < SEASON.slip ? Math.ceil(n / 2) : n));
  p.dry = wet.includes(6) ? 0 : p.dry + 1;
  applyRoll(g, wet);
  g.slip = wet.some((n, i) => n !== dice[i]) ? dice : null;
}

export function reroll(g) {
  if (!canReroll(g)) throw new Error('Không đổ lại được lúc này');
  g.pl[g.turn].left.dolai--;
  g.extra = g.dice.length;
  g.phase = 'roll';
  roll(g);
}

export function split(g) {
  const parts = splitParts(g);
  if (!parts) throw new Error('Không tách được số này');
  g.split = parts;
  g.base = Math.max(...g.dice);
  g.moves = union(parts.map(d => gen(g, g.turn, d, { split: true })));
}

// Bỏ lượt khi không còn nước nào (nhưng còn đổ lại hoặc tách số).
export function skip(g) {
  if (g.phase !== 'move' || g.moves.length) throw new Error('Bạn vẫn còn nước đi');
  pass(g);
}

export function applyMove(g, horse, to) {
  const m = g.phase === 'move' && g.moves.find(x => x.horse === horse && (to === undefined || x.to === to));
  if (!m) throw new Error('Nước đi không hợp lệ');
  const seat = g.turn;
  const vanish = isClone(g, horse) && m.to === GATE;
  put(g, seat, horse, vanish ? GONE : m.to, vanish ? 'clone' : 'move', undefined, m.leap);
  if (vanish) g.pl[seat].bonus++;
  g.pl[seat].moved = true;
  if (m.kick) {
    for (const k of m.kicks) slay(g, k.seat, k.horse, 'kick');
    afterKill(g, seat);
  }
  if (m.kick || m.to > GATE) g.doom[seat][horse] = null; // thoát chết
  follow(g, seat, horse, m.from < 0 ? 0 : m.to - m.from);
  if (m.kick && isClone(g, horse)) kill(g, seat, horse, 'clone');
  arrive(g);
  if (isDone(g, seat)) finish(g, seat);
  g.moves = [];

  // Vừa áp sát địch mà còn Ám sát: dừng lại hỏi có hạ luôn không.
  if (g.pl[seat].left.amsat > 0 && !isClone(g, horse) && onTrack(g.horses[seat][horse]) && !g.rank.includes(seat)) {
    const targets = beside(g, seat, [g.horses[seat][horse]]);
    if (targets.length) { g.phase = 'strike'; g.strike = { die: m.die, targets }; return m; }
  }
  proceed(g, seat, m.die);
  quizTime(g);
  return m;
}

// Trả lời câu hỏi Ám sát: target = {seat, horse}, hoặc null là bỏ qua. Rồi lượt chơi đi tiếp như thường.
export function strike(g, target) {
  if (g.phase !== 'strike') throw new Error('Chưa dùng được lõi này');
  const seat = g.turn, { die, targets } = g.strike;
  if (target) {
    if (!targets.some(t => t.seat === target.seat && t.horse === target.horse)) throw new Error('Chưa dùng được lõi này');
    g.pl[seat].left.amsat--;
    slay(g, target.seat, target.horse, 'amsat');
    afterKill(g, seat);
    arrive(g);
  }
  g.strike = null;
  g.phase = 'move';
  proceed(g, seat, die);
  quizTime(g);
}

function proceed(g, seat, die) {
  if (g.split && !g.rank.includes(seat)) {
    g.split.splice(g.split.indexOf(die), 1);
    g.moves = g.split.length ? gen(g, seat, g.split[0], { split: true }) : [];
    if (g.moves.length) return;
  }
  if (g.fly || isLucky(g, g.split ? g.base : die)) rollAgain(g);
  endTurn(g);
}

// Được đổ thêm. Song xúc xắc: chỉ những viên ra số may mắn mới được đổ lại.
function rollAgain(g) {
  g.again = true;
  g.extra = g.fly ? null : g.dice.filter(d => isLucky(g, d)).length;
}

// Không nhắm vào được: đang núp trong đống lá, hoặc đang ngủ trong chăn.
const hiddenFoe = (g, o) => buried(g, o.seat, o.horse) || asleep(g, o.seat, o.horse);

// Ngựa địch đứng sát (trước hoặc sau 1 ô) một trong các vị trí cho trước của mình.
function beside(g, seat, spots) {
  const out = [];
  for (const p of spots) for (const d of [-1, 1]) {
    for (const o of occupants(g, (absCell(seat, p) + d + TRACK) % TRACK)) {
      if (o.seat !== seat && !hiddenFoe(g, o) && !out.some(t => t.seat === o.seat && t.horse === o.horse)) out.push(o);
    }
  }
  return out;
}

function afterKill(g, seat) { if (has(g, seat, 'vongua')) freeExit(g, seat, 'vongua'); }

// Đủ các bậc trên cùng: 4 ngựa cần bậc 3-4-5-6, 2 ngựa cần bậc 5-6.
export const isDone = (g, seat) => real(g, seat).every(p => p > TOP - g.count);

function finish(g, seat) {
  g.rank.push(seat);
  if (g.domain?.seat === seat) g.domain = null;
  for (let h = g.count; h < g.horses[seat].length; h++) kill(g, seat, h, 'end');
  g.links = g.links.filter(l => l.seat !== seat && l.toSeat !== seat);
}

// Hết lượt mà không đi được: số may vẫn được đổ tiếp.
export function pass(g) {
  if (g.fly || g.dice.some(d => isLucky(g, d))) rollAgain(g);
  endTurn(g);
  quizTime(g);
}

function endTurn(g) {
  const left = unfinished(g);
  g.moves = [];
  g.split = null;
  g.fly = false;
  g.phase = 'roll';
  if (left.length <= 1) {
    g.rank.push(...left);
    g.over = true;
    return;
  }
  const again = g.again, p = g.pl[g.turn];
  g.again = false;
  if (!again) g.extra = null;
  if (left.includes(g.turn)) {
    if (again) return;
    if (p.bonus > 0) { p.bonus--; return; }
    closeTurn(g, g.turn);
  }
  const before = g.round, season = g.season?.id;
  do {
    g.turn = (g.turn + 1) % 4;
    if (g.turn === g.first) g.round++;
  } while (!left.includes(g.turn));
  if (g.doom[g.turn].some(d => d?.gia)) g.pl[g.turn].bonus++;
  turnSeason(g);
  if (g.road && g.round > before) turnRoad(g);
  arrive(g);
  if (g.useCores && g.round >= pickRound(g.picks)) openPick(g);
  // Đố cả bàn: trùng với chọn lõi, chuyển mùa hay biến cố thì để sang vòng sau cho đỡ dồn.
  const quiet = g.round > before && g.phase === 'roll' && g.season?.id === season && !g.fx.some(f => f.why === 'event');
  if (g.ham && quiet && g.round >= g.ham.next) { // cả bàn xuống hầm; đố vui thì để vòng sau
    while (g.ham.next <= g.round) g.ham.next += HAM.every;
    g.ham.tang++;
    g.ham.on = { seats: unfinished(g), tang: g.ham.tang, loai: g.ham.tang % 2 ? 'quai' : 'boss' };
    g.phase = 'ham';
    return;
  }
  const z = g.quiz;
  if (z && g.round > before && g.round >= z.next && g.phase === 'roll' && g.season?.id === season && !g.fx.some(f => f.why === 'event')) {
    while (z.next <= g.round) z.next += QUIZ.every;
    z.queue.push({ kind: 'all' });
  }
}

// Rải bóng cây, đống lá hay bàn sưởi của mùa ra đường đua, tránh cổng xuất quân (0) và cửa chuồng (13) của mỗi góc.
// Đặt n vùng dài len ô vào chỗ ngẫu nhiên, không chạm nhau; một góc có thể có nhiều vùng.
function scatter(g, n, len) {
  const out = [], free = i => i % 14 > 0 && i % 14 < 13 && ![i - 1, i, i + 1].some(c => out.includes(c));
  for (let j = 0; j < n; j++) {
    const at = Array.from({ length: TRACK }, (_, o) => o).filter(o => Array.from({ length: len }, (_, i) => o + i).every(free));
    if (!at.length) { out.length = 0; j = -1; continue; } // xếp kẹt thì xếp lại từ đầu
    const o = at[g.rand(at.length)];
    for (let i = 0; i < len; i++) out.push(o + i);
  }
  return out;
}
function settle(g, k, id) {
  let cells = [];
  if (k === 'ha') cells = ALL.flatMap(q => { const n = 3 + g.rand(2), o = q * 14 + 1 + g.rand(13 - n); return Array.from({ length: n }, (_, i) => o + i); }); // mỗi góc một bóng cây
  if (k === 'thu') cells = scatter(g, 3, 5); // ba đống lá vàng, mỗi đống 5 ô
  if (k === 'dong') cells = scatter(g, 4, 2); // bốn giường, mỗi giường 2 ô
  return { k, id, cells, until: g.round + SEASON.len };
}
const nextSeason = k => SEASONS[(SEASONS.indexOf(k) + 1) % SEASONS.length];
function turnSeason(g) {
  if (!g.season?.until || g.round < g.season.until) return;
  // Hết Hạ thì hết say nắng, hết Đông thì ngựa đang ngủ dậy hết.
  for (const s of ALL) { g.heat[s]?.fill(0); g.sleep[s]?.fill(0); }
  g.season = settle(g, nextSeason(g.season.k), g.season.id + 1);
}

// ---------- Vật phẩm và biến cố ----------
const posOf = (seat, cell) => (cell - seat * 14 + TRACK) % TRACK;
const portalCells = g => (g.road.ev?.k === 'cong' ? g.road.ev.pairs.flat() : []);
// Ô trống để thả vật phẩm hay mở cổng: tránh cổng xuất quân, cửa chuồng, ngựa, đống lá, giường và những thứ đã có.
const openCells = g => Array.from({ length: TRACK }, (_, c) => c).filter(c => c % 14 > 0 && c % 14 < 13 && !occupant(g, c) && !soft(g, c)
  && !g.road.items.some(i => i.cell === c) && !portalCells(g).includes(c) && g.road.ev?.cell !== c);
const pickOne = (g, list) => list[g.rand(list.length)];

function drop(g, k = g.rand(8) === 0 ? 'ruong' : pickOne(g, DROPS)) {
  const cells = openCells(g);
  if (!cells.length) return;
  const item = { id: ++g.road.no, cell: pickOne(g, cells), k };
  g.road.items.push(item);
  g.fx.push({ road: 1, why: 'drop', ...item });
}

// Tặng một vật phẩm cho ghế này. horse là con vừa nhặt (Gió nâng đẩy chính nó đi).
function gift(g, seat, horse, k) {
  const p = g.pl[seat], id = ITEMS[k].gives;
  if (id) p.left[id] = (p.left[id] ?? 0) + 1;
  else if (k === 'co') p.bonus++;
  else if (k === 'tuva') { if (!freeExit(g, seat, 'tuva')) p.bonus++; }
  else if (k === 'gio') {
    const at0 = g.horses[seat][horse], q = onTrack(at0) && at0 < GATE - 1 ? emptyBack(g, seat, Math.min(at0 + ROAD.dash, isClone(g, horse) ? GATE - 1 : GATE), at0 + 1) : null;
    if (q !== null) put(g, seat, horse, q, 'gio'); else p.bonus++;
  }
}
function loot(g, seat, horse, k, cell, n = 1) { // n món ngẫu nhiên nếu k không có sẵn
  if (k === 'hoi') { g.fx.push({ road: 1, why: 'loot', seat, cell, k, got: [k] }); return void g.quiz.queue.push({ kind: 'cell', seat, horse }); }
  const got = k && k !== 'ruong' ? [k] : Array.from({ length: k ? 2 : n }, () => pickOne(g, DROPS));
  g.fx.push({ road: 1, why: 'loot', seat, cell, k: k ?? null, got });
  for (const x of got) gift(g, seat, horse, x);
}

// Xét từng con ngựa vừa tới ô mới: qua cổng, bắt ngựa hoang, nhặt vật phẩm. Mỗi việc có thể đưa ngựa tới ô khác nên lặp tới khi hết.
function arrive(g) {
  const r = g.road;
  if (!r) return;
  for (let guard = 0; r.at.length && guard < 60; guard++) {
    const [seat, horse] = r.at.shift(), p = g.horses[seat][horse];
    if (!onTrack(p) || g.rank.includes(seat)) continue;
    const cell = absCell(seat, p), pair = r.ev?.k === 'cong' && r.ev.pairs.find(x => x.includes(cell));
    if (pair && !r.gone?.includes(`${seat}-${horse}`)) {
      const out = pair[0] === cell ? pair[1] : pair[0], there = occupants(g, out);
      if (!there.some(o => o.seat === seat)) {
        (r.gone ??= []).push(`${seat}-${horse}`); // vừa chui ra thì không bị hút ngược lại
        put(g, seat, horse, posOf(seat, out), 'cong');
        if (!soft(g, out) && there.length) { for (const o of there) slay(g, o.seat, o.horse, 'kick'); afterKill(g, seat); }
        continue;
      }
    }
    if (r.ev?.k === 'hoang' && r.ev.cell === cell) { r.ev = null; g.fx.push({ road: 1, why: 'tame', seat, cell }); loot(g, seat, horse, null, cell, 3); }
    const i = r.items.findIndex(x => x.cell === cell);
    if (i >= 0) loot(g, seat, horse, r.items.splice(i, 1)[0].k, cell);
  }
  r.at.length = 0;
  r.gone = null;
}

// Đầu mỗi vòng: biến cố đang diễn ra bước tiếp, tới hẹn thì có biến cố mới, rồi thả thêm vật phẩm cho đủ.
function turnRoad(g) {
  const r = g.road, ev = r.ev;
  for (const x of [...r.items]) if (soft(g, x.cell)) { r.items.splice(r.items.indexOf(x), 1); drop(g, x.k); } // đống lá hay giường vừa dời tới đây
  if (ev?.k === 'hoang') {
    if (g.round >= ev.until) { r.ev = null; g.fx.push({ road: 1, why: 'flee', cell: ev.cell }); }
    else {
      const n = 3 + g.rand(6), from = ev.cell;
      ev.cell = (from + n) % TRACK;
      g.fx.push({ road: 1, why: 'gallop', from, n });
      if (!soft(g, ev.cell)) for (const o of occupants(g, ev.cell)) slay(g, o.seat, o.horse, 'hoang');
      const i = r.items.findIndex(x => x.cell === ev.cell);
      if (i >= 0) r.items.splice(i, 1); // giẫm nát
    }
  } else if (ev?.k === 'da' && g.round >= ev.until) {
    r.ev = null;
    g.fx.push({ road: 1, why: 'roll', q: ev.q });
    const hit = ALL.flatMap(s => (g.horses[s] ?? []).map((p, horse) => ({ s, horse, p }))).filter(x => onTrack(x.p) && Math.floor(absCell(x.s, x.p) / 14) === ev.q && absCell(x.s, x.p) % 14 > 0 && absCell(x.s, x.p) % 14 < 13 && !asleep(g, x.s, x.horse));
    for (const x of hit.sort((a, b) => a.p - b.p)) { const q = emptyBack(g, x.s, Math.max(0, x.p - ROAD.push), 0); if (q !== null) put(g, x.s, x.horse, q, 'da'); }
  } else if (ev?.k === 'cong' && g.round >= ev.until) r.ev = null;
  if (!r.ev && g.round >= r.next) startEvent(g);
  if (g.round >= ROAD.from) {
    const want = g.round >= PICK_ROUNDS.at(-1) ? ROAD.many : ROAD.few;
    for (let i = 0; i < 2 && r.items.filter(x => x.k !== 'hoi').length < want; i++) drop(g);
    if (g.quiz && r.items.filter(x => x.k === 'hoi').length < QUIZ.signs[g.round >= PICK_ROUNDS.at(-1) ? 1 : 0]) drop(g, 'hoi');
  }
}

function startEvent(g, k = pickOne(g, Object.keys(EVENTS).filter(x => x !== g.road.last))) {
  const r = g.road;
  r.last = k;
  r.next = g.round + ROAD.every;
  g.fx.push({ road: 1, why: 'event', k });
  if (k === 'mua') for (let i = 0; i < ROAD.rain; i++) drop(g);
  if (k === 'da') r.ev = { k, q: g.rand(4), until: g.round + ROAD.warn };
  if (k === 'hoang') { const cells = openCells(g); r.ev = { k, cell: pickOne(g, cells), until: g.round + ROAD.life }; }
  if (k === 'cong') { // mỗi cặp nằm trọn trong một góc, cách nhau 6 tới 10 ô, để màu nào đi qua cũng chỉ tiến hoặc lùi bấy nhiêu
    const cells = openCells(g), pairs = [];
    for (const q of shuffle(g, [0, 1, 2, 3])) {
      const own = cells.filter(c => Math.floor(c / 14) === q), all = own.flatMap(a => own.filter(b => b - a >= 6 && b - a <= 10).map(b => [a, b]));
      if (all.length && pairs.length < 2) pairs.push(pickOne(g, all));
    }
    if (pairs.length) r.ev = { k, pairs, until: g.round + ROAD.life };
  }
}

// ---------- Hầm thi ----------
// Trận dưới hầm do máy chủ chạy riêng (hamthi/tran.js); ở đây chỉ tính chuyện bàn cờ trước và sau đó.
// people: [{seat, diem, dung, do}] theo từng ghế. Thắng thì ai trả lời đúng ít nhất một câu cũng có phần; thua thì Xe đẩy lùi ngựa dẫn đầu của từng người.
export function closeHam(g, { thang, people }) {
  if (g.phase !== 'ham') throw new Error('Cửa hầm đang đóng');
  const { loai, tang, seats } = g.ham.on, won = {}, back = [], rank = [...people].filter(p => seats.includes(p.seat)).sort((a, b) => b.diem - a.diem), best = thang && rank[0]?.dung > 0 ? rank[0].seat : null;
  for (const p of people) if (p.do) g.ham.do[p.seat] = p.do;
  g.ham.on = null; g.phase = 'roll';
  if (thang) for (const p of rank) {
    if (!(p.dung > 0)) continue;
    won[p.seat] = Array.from({ length: (loai === 'boss' ? HAM.boss : HAM.win) + (p.seat === best ? HAM.top : 0) }, () => pickOne(g, PRIZES));
    for (const k of won[p.seat]) gift(g, p.seat, null, k);
  } else for (const seat of seats) {
    const list = real(g, seat), lead = list.reduce((a, p, h) => (onTrack(p) && !asleep(g, seat, h) && (a < 0 || p > list[a]) ? h : a), -1), to = lead < 0 ? null : emptyBack(g, seat, Math.max(0, list[lead] - HAM.back), 0);
    if (to !== null && to < list[lead]) { put(g, seat, lead, to, 'xe'); back.push(seat); }
  }
  arrive(g);
  quizTime(g);
  return { thang, loai, tang, best, won, back, people: rank.map(({ seat, diem, dung, sai, cuu }) => ({ seat, diem, dung, sai, cuu })) };
}

// ---------- Câu hỏi đố vui ----------
// Câu hỏi xếp hàng chờ tới khi nước đi vừa rồi xong hẳn. kind: 'all' đố cả bàn, 'cell' ô câu hỏi trên đường, 'gate' mở cửa chuồng.
function quizTime(g) {
  const z = g.quiz;
  if (!z || z.ask || g.over || !['roll', 'pass'].includes(g.phase)) return;
  while (z.queue.length) {
    const { kind, seat, horse } = z.queue.shift(), seats = kind === 'all' ? unfinished(g) : g.rank.includes(seat) ? [] : [seat];
    if (!seats.length) continue;
    z.ask = { no: ++z.no, kind, seats, horse, resume: g.phase, stage: kind === 'cell' ? 'level' : 'answer', hard: kind === 'all' && g.rand(2) === 1, q: null, answers: {} };
    g.phase = 'quiz';
    if (z.ask.stage === 'answer') z.ask.q = question(g);
    return;
  }
}
const question = g => drawQuestion({ rand: g.rand, topic: g.quiz.topic, own: g.quiz.own, used: g.quiz.used, hard: g.quiz.ask.hard });
export const quizPending = g => (g.phase === 'quiz' ? g.quiz.ask.seats.filter(s => !g.quiz.ask.answers[s]) : []);

// Ô câu hỏi: chọn câu vừa hay câu khó trước.
export function quizLevel(g, seat, hard) {
  const a = g.phase === 'quiz' && g.quiz.ask;
  if (!a || a.stage !== 'level' || !a.seats.includes(seat)) throw new Error('Chưa trả lời được lúc này');
  a.hard = !!hard; a.stage = 'answer'; a.q = question(g);
}
// Trả về true khi ai cũng đã trả lời. ms: nghĩ mất bao lâu, để biết ai nhanh nhất.
export function quizAnswer(g, seat, i, ms = 0) {
  const a = g.phase === 'quiz' && g.quiz.ask;
  if (!a || a.stage !== 'answer' || !quizPending(g).includes(seat) || !Number.isInteger(i) || !(i in a.q.vi.a)) throw new Error('Chưa trả lời được lúc này');
  a.answers[seat] = { i, ms };
  return !quizPending(g).length;
}
// Hết giờ hoặc ai cũng trả lời xong: chấm điểm, thưởng phạt, rồi ván chơi tiếp từ chỗ đang dừng. bots: những ghế do máy trả lời.
export function closeQuiz(g, bots = []) {
  const z = g.quiz, a = z.ask, { q, kind, hard } = a, n = q.vi.a.length;
  for (const s of bots) a.answers[s] ??= { i: g.rand(100) < (hard ? 40 : 55) ? q.ok : (q.ok + 1 + g.rand(n - 1)) % n, ms: q.sec * (200 + g.rand(700)) };
  const right = a.seats.filter(s => a.answers[s]?.i === q.ok).sort((x, y) => a.answers[x].ms - a.answers[y].ms), won = {};
  const prize = (s, many) => { won[s] = Array.from({ length: many }, () => pickOne(g, PRIZES)); for (const k of won[s]) gift(g, s, null, k); };
  let moved = null;
  z.ask = null; g.phase = a.resume;
  if (kind === 'all') right.forEach((s, i) => prize(s, i ? 1 : 2));
  else {
    const seat = a.seats[0], p = g.horses[seat][a.horse];
    if (kind === 'cell') {
      if (right.length) prize(seat, hard ? 2 : 1);
      else if (hard && onTrack(p) && !asleep(g, seat, a.horse)) { const to = emptyBack(g, seat, Math.max(0, p - QUIZ.back), 0); if (to !== null) { put(g, seat, a.horse, to, 'lui'); moved = 'back'; } }
    } else if (right.length) {
      const up = rung(g, seat);
      if (up) { put(g, seat, up.horse, up.to, 'quiz'); g.doom[seat][up.horse] = null; moved = 'up'; if (isDone(g, seat)) finish(g, seat); }
    }
    arrive(g);
  }
  quizTime(g);
  return { kind, hard, q, won, moved, answers: a.seats.map(s => ({ seat: s, i: a.answers[s]?.i ?? null, ok: right.includes(s), first: kind === 'all' && right[0] === s })) };
}
// Con ngựa được lên khi trả lời đúng: ở cửa chuồng thì lên bậc cao nhất đi tới được, đang ở bậc thang thì lên thêm một bậc.
function rung(g, seat) {
  const list = real(g, seat), free = p => p <= TOP && !list.includes(p), out = [];
  list.forEach((p, horse) => {
    if (p === GATE) { let to = GATE; while (free(to + 1)) to++; if (to > GATE) out.push({ horse, to, by: 3 }); }
    else if (p > GATE && free(p + 1)) out.push({ horse, to: p + 1, by: p > TOP - g.count ? 1 : 2 }); // ưu tiên con chưa tới bậc cần tới
  });
  return out.sort((a, b) => b.by - a.by || b.to - a.to)[0] ?? null;
}

function closeTurn(g, seat) {
  const p = g.pl[seat];
  p.idle = p.moved ? 0 : p.idle + 1;
  p.moved = false;
  if (p.idle >= 3 && has(g, seat, 'afk') && freeExit(g, seat, 'afk')) p.idle = 0;
  g.doom[seat].forEach((d, h) => { if (d && !asleep(g, seat, h) && --d.n <= 0) kill(g, seat, h, 'expire'); });
  if (g.season?.k === 'ha') g.horses[seat].forEach((p, h) => { // phơi nắng quá lâu thì say nắng
    if (!onTrack(p) || inZone(g, 'ha', absCell(seat, p))) g.heat[seat][h] = 0;
    else if (++g.heat[seat][h] > SEASON.heat[g.count]) { g.heat[seat][h] = 0; slay(g, seat, h, 'heat'); }
  });
  g.sleep[seat].forEach((n, h) => { if (n) g.sleep[seat][h]--; });
  if (g.domain?.seat === seat && --g.domain.n <= 0) g.domain = null;
}

// ---------- Chọn lõi ----------
function eligible(g, seat, id) {
  if (id === 'tientri') return real(g, seat).includes(-1);
  // Lõi dùng hết rồi thì gặp lại được để nạp thêm; lõi tự có tác dụng thì mỗi người một lần.
  if (id === 'thaptu') return !has(g, seat, id) || real(g, seat).every((_, h) => !g.lives[seat][h]);
  if (has(g, seat, id)) return id === 'quatroi' || (!!CORES[id].uses && !g.pl[seat].left[id]);
  if (id === 'phanthan') return real(g, seat).some(p => p >= 0 && p < GATE);
  return true;
}

function deal(g, seat, tier, avoid = []) {
  const out = [];
  // Thiếu thẻ cùng bậc thì lấy bậc gần nhất bù vào.
  for (const t of [tier, tier - 1, tier + 1, tier - 2, tier + 2]) {
    for (const pool of [id => !avoid.includes(id), id => avoid.includes(id)]) {
      const ids = Object.keys(CORES).filter(id => CORES[id].tier === t && pool(id) && !out.includes(id) && eligible(g, seat, id));
      while (out.length < 3 && ids.length) out.push(ids.splice(g.rand(ids.length), 1)[0]);
    }
  }
  return out;
}

function openPick(g) {
  let r = g.rand(100), tier = 0;
  while (r >= oddsOf(g.picks)[tier]) r -= oddsOf(g.picks)[tier++];
  g.phase = 'pick';
  g.offer = { no: g.picks + 1, tier, cards: {}, redrawn: [], chosen: {} };
  for (const s of unfinished(g)) g.offer.cards[s] = deal(g, s, tier);
}

export const pending = g => (g.offer ? Object.keys(g.offer.cards).map(Number).filter(s => !g.offer.chosen[s]) : []);

export function redraw(g, seat) {
  if (!pending(g).includes(seat) || g.offer.redrawn.includes(seat)) throw new Error('Không đổi thẻ được nữa');
  g.offer.redrawn.push(seat);
  g.offer.cards[seat] = deal(g, seat, g.offer.tier, g.offer.cards[seat]);
}

// Trả về danh sách [ghế, lõi] khi mọi người đã chọn xong, nếu chưa thì null.
export function pick(g, seat, id) {
  if (!pending(g).includes(seat) || !g.offer.cards[seat].includes(id)) throw new Error('Không chọn được thẻ này');
  g.offer.chosen[seat] = id;
  if (pending(g).length) return null;
  const list = ALL.map(i => (g.turn + i) % 4).filter(s => g.offer.chosen[s]).map(s => [s, g.offer.chosen[s]]);
  g.offer = null;
  g.picks++;
  g.phase = 'roll';
  for (const [s, c] of list) give(g, s, c);
  quizTime(g);
  return list;
}

export function give(g, seat, id) {
  const p = g.pl[seat];
  if (!p.cores.includes(id)) p.cores.push(id);
  if (CORES[id].uses) p.left[id] = (p.left[id] ?? 0) + CORES[id].uses;
  if (id === 'quatroi') p.bonus += 5;
  if (id === 'tientri') { freeExit(g, seat, 'tientri'); freeExit(g, seat, 'tientri'); }
  if (id === 'thaptu') g.lives[seat].fill(1, 0, g.count);
  if (id === 'phanthan') makeClones(g, seat);
  arrive(g);
}

// Con đi đầu hóa thành 3 trong phạm vi 6 ô rồi tráo chỗ, để đối thủ không nhớ được con nào vốn ở đó.
function makeClones(g, seat) {
  const mine = g.horses[seat], n = g.count;
  const lead = Math.max(-1, ...real(g, seat).filter(p => p < GATE));
  if (lead < 0) return;
  const horse = mine.indexOf(lead);
  const free = [];
  for (let q = Math.max(0, lead - 6); q <= Math.min(GATE - 1, lead + 6); q++) if (!at(g, seat, q)) free.push(q);
  const spots = [lead];
  while (spots.length < 3 && free.length) spots.push(free.splice(g.rand(free.length), 1)[0]);
  for (let i = 1; i < spots.length; i++) { mine.push(GONE); g.doom[seat].push(null); g.lives[seat].push(0); g.heat[seat].push(0); g.sleep[seat].push(0); }
  const pieces = [horse, ...spots.slice(1).map((_, i) => n + i)];
  shuffle(g, spots).forEach((to, i) => put(g, seat, pieces[i], to, 'clones'));
  g.mask[seat] = shuffle(g, mine.map((_, h) => h));
}
function shuffle(g, list) {
  for (let i = list.length - 1; i > 0; i--) { const j = g.rand(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

// ---------- Lõi bấm để dùng ----------
const PASSIVE = ['dolai', 'song', 'giapvang']; // có số lần nhưng không bấm ở đầu lượt
export function uses(g, seat) {
  if (g.over || g.phase !== 'roll' || g.turn !== seat) return [];
  const foes = unfinished(g).filter(s => s !== seat);
  return Object.entries(g.pl[seat].left).filter(([id, n]) => n > 0 && !PASSIVE.includes(id)).map(([id, left]) => {
    const u = { id, left };
    if (id === 'amsat') u.targets = beside(g, seat, real(g, seat).filter(onTrack));
    if (id === 'lienket') {
      u.targets = foes.flatMap(s => g.horses[s].map((p, horse) => ({ seat: s, horse, p }))).filter(t => onTrack(t.p) && !hiddenFoe(g, t)).map(({ seat: s, horse }) => ({ seat: s, horse }));
      u.mine = real(g, seat).flatMap((p, h) => (p <= GATE ? [h] : []));
    }
    if (id === 'xoaybai') u.players = foes;
    u.ready = id === 'lienket' ? !!(u.targets.length && u.mine.length) : u.targets ? u.targets.length > 0
      : id === 'huydiet' ? ALL.some(s => g.horses[s]?.some(onTrack))
      : id === 'lanhdia' ? real(g, seat).includes(-1) : true; // hết ngựa trong chuồng thì mở lãnh địa cũng vô ích
    return u;
  });
}

export function use(g, seat, id, arg = {}) {
  const u = uses(g, seat).find(x => x.id === id);
  const bad = () => { throw new Error('Chưa dùng được lõi này'); };
  if (!u?.ready) bad();
  const target = () => u.targets.find(t => t.seat === arg.seat && t.horse === arg.horse) ?? bad();
  const spend = () => { g.pl[seat].left[id]--; };
  if (id === 'than') {
    if (!Number.isInteger(arg.n) || arg.n < 1 || arg.n > 6) bad();
    spend();
    applyRoll(g, arg.n);
  } else if (id === 'random') {
    spend();
    applyRoll(g, g.rand(48) + 1, true);
  } else if (id === 'amsat') {
    const t = target();
    spend();
    slay(g, t.seat, t.horse, 'amsat');
    afterKill(g, seat);
  } else if (id === 'huydiet') {
    spend();
    g.links = [];
    for (const s of ALL) g.horses[s]?.forEach((_, h) => slay(g, s, h, 'huydiet'));
    g.fx.sort((a, b) => (a.why === 'saved' || a.why === 'doom') - (b.why === 'saved' || b.why === 'doom')); // nổ một lượt trước, ai được cứu tính sau
    freeExit(g, seat, 'huydiet');
  } else if (id === 'lienket') {
    const t = target();
    if (!u.mine.includes(arg.mine)) bad();
    spend();
    g.links.push({ seat, horse: arg.mine, toSeat: t.seat, toHorse: t.horse });
  } else if (id === 'xoaybai') {
    if (!u.players.includes(arg.seat)) bad();
    spend();
    [g.pl[seat], g.pl[arg.seat]] = [g.pl[arg.seat], g.pl[seat]]; // lõi đi theo người, ngựa ở lại với màu
    if (g.domain) g.domain.seat = { [seat]: arg.seat, [arg.seat]: seat }[g.domain.seat] ?? g.domain.seat;
    g.turn = arg.seat;
  } else if (id === 'lanhdia') {
    spend();
    g.domain = { seat, n: DOMAIN_TURNS }; // lãnh địa mới đè lên lãnh địa cũ
  }
  arrive(g);
  quizTime(g);
}

// ---------- Góc nhìn của từng người (giấu phân thân) ----------
export function viewFor(g, viewer) {
  const m = s => (s !== viewer && g.mask[s]) || null;
  const id = (s, h) => m(s)?.[h] ?? h;
  const hiding = s => m(s) && g.horses[s].some((p, h) => isClone(g, h) && p !== GONE);
  const covered = (s, p) => s !== viewer && onTrack(p) && inZone(g, 'thu', absCell(s, p)); // ngựa người khác núp trong lá
  const pos = (s, p) => (p === GONE || (p === -1 && hiding(s)) || covered(s, p) ? null : p);
  const spread = (s, list, f = x => x) => { const out = []; list.forEach((x, h) => { out[id(s, h)] = f(x); }); return out; };
  const ref = t => t && { seat: t.seat, horse: id(t.seat, t.horse) };
  const mine = viewer === g.turn && !g.over;
  return {
    count: g.count, turn: g.turn, phase: g.phase, round: g.round, dice: g.dice, fly: g.fly, split: g.split,
    rank: g.rank, over: g.over, useCores: g.useCores,
    nextPick: g.useCores ? pickRound(g.picks) : null,
    horses: ALL.map(s => g.horses[s] && spread(s, g.horses[s], p => pos(s, p))),
    hidden: ALL.map(s => !!(g.horses[s] && hiding(s))),
    clones: viewer >= 0 && g.horses[viewer] ? g.horses[viewer].flatMap((p, h) => (isClone(g, h) && p !== GONE ? [h] : [])) : [],
    doom: ALL.map(s => g.doom[s] && spread(s, g.doom[s].map((d, h) => (covered(s, g.horses[s][h]) ? 0 : d?.n ?? 0)))),
    lives: ALL.map(s => g.lives[s] && !hiding(s) && spread(s, g.lives[s])),
    heat: ALL.map(s => g.heat[s] && spread(s, g.heat[s])), sleep: ALL.map(s => g.sleep[s] && spread(s, g.sleep[s])),
    season: g.season && { k: g.season.k, next: nextSeason(g.season.k), id: g.season.id, left: g.season.until && g.season.until - g.round, heat: SEASON.heat[g.count], cells: g.season.cells },
    slip: g.slip,
    road: g.road && { items: g.road.items, ev: g.road.ev && { ...g.road.ev, left: g.road.ev.until - g.round }, next: Math.max(1, g.road.next - g.round) },
    domain: g.domain && { ...g.domain },
    links: g.links.map(l => ({ a: ref(l), b: ref({ seat: l.toSeat, horse: l.toHorse }) })),
    pl: g.pl.map(p => p && { cores: p.cores, left: p.left, bonus: p.bonus }),
    moves: mine ? g.moves.map(x => ({ horse: x.horse, from: x.from, to: x.to, kick: !!x.kick, ...(x.leap && { leap: true }) })) : [],
    strike: mine && g.strike ? { left: g.pl[viewer].left.amsat, targets: g.strike.targets.map(ref) } : null,
    extra: g.phase === 'roll' && g.extra === 1 && g.pl[g.turn].left.song > 0,
    reroll: mine && canReroll(g), parts: mine ? splitParts(g) : null,
    uses: mine ? uses(g, viewer).map(u => ({ ...u, targets: u.targets?.map(ref) })) : [],
    ask: g.quiz?.ask && (({ no, kind, seats, stage, hard, q, answers }) => ({ // đáp án đúng không bao giờ nằm trong này
      no, kind, seats, stage, hard, topic: q?.topic, vi: q?.vi, en: q?.en, waiting: seats.filter(s => !answers[s]), mine: answers[viewer]?.i ?? null,
    }))(g.quiz.ask),
    ham: g.ham && { on: g.ham.on, next: Math.max(1, g.ham.next - g.round) },
    nextQuiz: g.quiz ? Math.max(1, g.quiz.next - g.round) : null,
    offer: g.offer && {
      no: g.offer.no, tier: g.offer.tier, waiting: pending(g),
      cards: g.offer.cards[viewer] ?? null, chosen: g.offer.chosen[viewer] ?? null, redrawn: g.offer.redrawn.includes(viewer),
    },
    fx: g.fx.flatMap(f => (f.road ? f : leafy(g, f, covered))).map(f => (f.road || f.why === 'rustle' ? f : { ...f, horse: id(f.seat, f.horse), from: pos(f.seat, f.from), to: pos(f.seat, f.to) })),
  };
}
// Người ngoài chỉ thấy ngựa đi tới mép đống lá rồi mất hút, hoặc từ trong lá chui ra; đi lại bên trong thì chỉ nghe tiếng lá.
function leafy(g, f, covered) {
  const a = covered(f.seat, f.from), b = covered(f.seat, f.to);
  if (!a && !b) return f;
  if (a && b) return { seat: f.seat, why: 'rustle' };
  const edge = (p, d) => { while (covered(f.seat, p)) p += d; return p; };
  if (b) return onTrack(f.from) ? { ...f, to: Math.max(f.from, edge(f.to, -1)), dive: true } : { ...f, why: 'rustle', horse: undefined, from: undefined, to: undefined };
  if (!onTrack(f.to)) return f; // chết khi đang núp: về chuồng thì ai cũng thấy
  return { ...f, from: Math.min(f.to, edge(f.from, 1)), rise: true };
}
export function unmask(g, viewer, seat, horse) {
  const mask = seat !== viewer && g.mask[seat];
  return mask ? mask.indexOf(horse) : horse;
}

// ---------- Máy chơi ----------
const progress = (g, s) => real(g, s).reduce((a, p) => a + p + 1, 0);

// Kết thúc sớm (ví dụ chỉ còn máy chơi): xếp hạng theo quãng đường.
export function finishNow(g) {
  g.rank.push(...unfinished(g).sort((a, b) => progress(g, b) - progress(g, a)));
  g.over = true;
  g.phase = 'roll';
  g.moves = [];
  g.offer = null;
  if (g.quiz) g.quiz.ask = null;
  if (g.ham) g.ham.on = null;
}

// Số ngựa đối thủ đang rình trong tầm 6 ô phía sau.
function threats(g, seat, pos) {
  if (!onTrack(pos)) return 0;
  let n = 0;
  for (let d = 1; d <= 6; d++) {
    const o = occupant(g, (absCell(seat, pos) - d + TRACK) % TRACK);
    if (o && o.seat !== seat && !hiddenFoe(g, o)) n++;
  }
  return n;
}

function score(g, m) {
  let s = m.to / 10 + (m.to - m.from) / 4;
  if (m.kick) s += 60 + g.horses[m.kick.seat][m.kick.horse];
  if (m.from === -1) s += 45;
  if (m.to > GATE) s += 40 + (m.to - GATE) * 3;
  if (m.to === GATE) s += 35;
  if (isClone(g, m.horse)) s -= 20;
  if (g.road && onTrack(m.to)) s += lure(g, m);
  if (g.season && onTrack(m.to)) { // biết tránh nắng, núp lá, và không tự dưng chui vào chăn
    const cell = absCell(g.turn, m.to);
    if (g.season.k === 'ha') s += (inZone(g, 'ha', cell) ? 8 : 0) * (g.heat[g.turn][m.horse] ?? 0) - (onTrack(m.from) && inZone(g, 'ha', absCell(g.turn, m.from)) && !inZone(g, 'ha', cell) ? 10 : 0);
    if (inZone(g, 'thu', cell)) s += 15;
    if (inZone(g, 'dong', cell)) s += 14 * threats(g, g.turn, m.from) - 18;
  }
  return s + 12 * (threats(g, g.turn, m.from) - threats(g, g.turn, m.to));
}
// Máy cũng biết nhặt đồ, đi cổng, bắt ngựa hoang và chạy khỏi chỗ đá sắp lăn.
function lure(g, m) {
  const cell = absCell(g.turn, m.to), { items, ev } = g.road, item = items.find(x => x.cell === cell);
  let s = item ? (item.k === 'ruong' ? 45 : item.k === 'hoi' ? 18 : 28) : 0;
  if (ev?.k === 'hoang' && ev.cell === cell) s += 55;
  if (ev?.k === 'cong') { const pair = ev.pairs.find(x => x.includes(cell)); if (pair) s += (pair[0] === cell ? 1 : -1) * 2 * (pair[1] - pair[0]); }
  if (ev?.k === 'da') { const risk = c => (Math.floor(c / 14) === ev.q && c % 14 > 0 && c % 14 < 13 ? 1 : 0); s += 12 * ((onTrack(m.from) ? risk(absCell(g.turn, m.from)) : 0) - risk(cell)); }
  return s;
}
const best = (g, list) => list.reduce((a, b) => (a && score(g, a) >= score(g, b) ? a : b), null);

export const botMove = g => best(g, g.moves);

// Máy làm một hành động. useCore=false: chỉ đi hộ, không tiêu lõi của người chơi.
export function autoStep(g, useCore = true) {
  const s = g.turn;
  if (g.phase === 'ham') { closeHam(g, { thang: g.rand(100) < 75, people: g.ham.on.seats.map(seat => ({ seat, diem: g.rand(80), dung: 1 + g.rand(6) })) }); return 'ham'; } // chỉ dùng khi máy tự đấu thử, không qua máy chủ
  if (g.phase === 'quiz') { const a = g.quiz.ask; if (a.stage === 'level') quizLevel(g, a.seats[0], g.rand(2)); closeQuiz(g, a.seats); return 'quiz'; }
  if (g.phase === 'pass') return pass(g), 'pass';
  if (g.phase === 'strike') { // máy luôn hạ con đi xa nhất; đi hộ người thật thì không tiêu lõi của họ
    const t = useCore && g.strike.targets.sort((a, b) => g.horses[b.seat][b.horse] - g.horses[a.seat][a.horse])[0];
    strike(g, t || null);
    return t ? 'use:amsat' : 'pass';
  }
  if (g.phase === 'move') {
    if (g.moves.length) { const m = botMove(g); applyMove(g, m.horse, m.to); return 'move'; }
    if (useCore && splitParts(g)) return split(g), 'split';
    if (useCore && canReroll(g)) return reroll(g), 'roll:dolai';
    return skip(g), 'pass';
  }
  if (useCore) for (const u of uses(g, s)) {
    if (!u.ready) continue;
    if (u.id === 'than') {
      const opts = [1, 2, 3, 4, 5, 6].map(n => [n, best(g, gen(g, s, n))]).filter(x => x[1]).sort((a, b) => score(g, b[1]) - score(g, a[1]));
      if (opts.length && score(g, opts[0][1]) > 48) { use(g, s, u.id, { n: opts[0][0] }); return 'roll:than'; }
    } else if (u.id === 'random') { use(g, s, u.id); return 'roll:random'; }
    else if (u.id === 'amsat') { use(g, s, u.id, u.targets.sort((a, b) => g.horses[b.seat][b.horse] - g.horses[a.seat][a.horse])[0]); return 'use:amsat'; }
    else if (u.id === 'huydiet') {
      const sum = x => g.horses[x].filter(onTrack).reduce((a, p) => a + p + 5, 0);
      if (Math.max(...unfinished(g).filter(x => x !== s).map(sum)) > sum(s) + 45) { use(g, s, u.id); return 'use:huydiet'; }
    } else if (u.id === 'lanhdia') {
      if (real(g, s).filter(p => p === -1).length >= 2 || !real(g, s).some(onTrack)) { use(g, s, u.id); return 'use:lanhdia'; }
    } else if (u.id === 'lienket') {
      const t = u.targets.sort((a, b) => g.horses[a.seat][a.horse] - g.horses[b.seat][b.horse])[0];
      use(g, s, u.id, { ...t, mine: u.mine.sort((a, b) => g.horses[s][a] - g.horses[s][b])[0] });
      return 'use:lienket';
    } else if (u.id === 'xoaybai') {
      const top = u.players.sort((a, b) => progress(g, b) - progress(g, a))[0];
      if (progress(g, top) > progress(g, s) + 35 * g.count / 2) { use(g, s, u.id, { seat: top }); return 'use:xoaybai'; }
    }
  }
  roll(g);
  return 'roll';
}
export const autoPick = (g, seat) => pick(g, seat, g.offer.cards[seat][g.rand(g.offer.cards[seat].length)]);
