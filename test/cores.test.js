import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../game.js';
import { CORES } from '../public/cores.js';

// Ván 2 người (ghế 0 và 2) với lõi cho trước. rand luôn trả về `r` để kết quả cố định.
function game({ h0 = [-1, -1, -1, -1], h2 = [-1, -1, -1, -1], c0 = [], c2 = [], r = 0, seats = [0, 2] } = {}) {
  const g = G.newGame(seats, { exit: '16', count: '4' }, 0, n => Math.min(r, n - 1));
  g.horses[0] = [...h0]; g.horses[2] = [...h2];
  for (const c of c0) G.give(g, 0, c);
  for (const c of c2) G.give(g, 2, c);
  g.fx = [];
  return g;
}
const go = (g, die, horse, to) => { G.applyRoll(g, die); return G.applyMove(g, horse, to); };
const tos = g => g.moves.map(m => m.to).sort((a, b) => a - b);
// Ghế 0 ở ô 3; ghế 2 ở vị trí 33 (ô tuyệt đối 5). Đổ 2 là đá trúng.
const duel = o => game({ h0: [3, -1, -1, -1], h2: [33, -1, -1, -1], ...o });

test('danh mục: đủ thẻ mỗi bậc, có tên, mô tả và hình', () => {
  for (const t of [0, 1, 2]) assert.ok(Object.values(CORES).filter(c => c.tier === t).length >= 6);
  for (const c of Object.values(CORES)) assert.ok(c.name && c.desc && c.icon);
});

test('AFK: 3 lượt không đi được thì xuất 1 ngựa', () => {
  const g = game({ c0: ['afk'] });
  for (let i = 0; i < 3; i++) { assert.equal(g.horses[0][0], -1); G.applyRoll(g, 4); G.pass(g); G.applyRoll(g, 4); G.pass(g); }
  assert.equal(g.horses[0].filter(p => p === 0).length, 1);
});

test('666: 6 lần không ra 6 thì lần sau ra 6', () => {
  const g = game({ c0: ['sau'], h0: [55, 57, -1, -1], r: 2 }); // luôn đổ ra 3
  g.pl[0].dry = 5;
  G.roll(g); assert.deepEqual(g.dice, [3]);
  g.turn = 0; g.phase = 'roll';
  G.roll(g); assert.deepEqual(g.dice, [6]);
  assert.equal(g.pl[0].dry, 0);
});

test('Đạn lạc: 5 tách thành 2 và 3 cho hai ngựa', () => {
  const g = game({ c0: ['danlac'], h0: [10, 20, -1, -1] });
  G.applyRoll(g, 5);
  assert.deepEqual(G.splitParts(g), [2, 3]);
  G.split(g);
  G.applyMove(g, 0, 12); assert.equal(g.turn, 0);
  assert.deepEqual(tos(g), [15, 23]);
  G.applyMove(g, 1, 23); assert.equal(g.turn, 2);
  assert.deepEqual(g.horses[0].slice(0, 2), [12, 23]);
});

test('Hơi thở cuối cùng: lùi lại, sống 3 lượt rồi chết; đá được thì thoát', () => {
  const g = duel({ c2: ['hoitho'], h0: [3, 30, -1, -1] });
  go(g, 2, 0);
  assert.equal(g.horses[2][0], 32); assert.equal(g.doom[2][0].n, 3);
  g.horses[0][0] = 50; // tránh đường
  for (let i = 0; i < 3; i++) { assert.ok(g.horses[2][0] >= 0); go(g, 2, 0); go(g, 5, 1); }
  assert.equal(g.horses[2][0], -1);
  const k = duel({ c2: ['hoitho'] });
  go(k, 2, 0); k.horses[0][1] = 7; // ô 7 = vị trí 35 của ghế 2
  k.horses[0][0] = 40;
  go(k, 3, 0);
  assert.equal(k.horses[0][1], -1); assert.equal(k.doom[2][0], null);
});

test('Cửa rộng, Ghìm cương, Nhảy rào', () => {
  const a = game({ c0: ['cuarong'] }); G.applyRoll(a, 3); assert.deepEqual(tos(a), [0]);
  const b = game({ c0: ['ghim'], h0: [10, -1, -1, -1] }); G.applyRoll(b, 4); assert.deepEqual(tos(b), [13, 14]);
  const c = duel({ c0: ['nhayrao'] }); G.applyRoll(c, 3); assert.deepEqual(tos(c), [6]);
});

test('Nhót: đổ 1 thì chọn đi 1 ô hoặc nhảy tới ô viền màu kế tiếp', () => {
  const at = (p, die = 1, o = {}) => { const g = game({ c0: ['nhot'], h0: [p, 56, 58, 60], ...o }); G.applyRoll(g, die); return tos(g).filter(t => t <= G.GATE); };
  assert.deepEqual(at(0), [1, 13]); assert.deepEqual(at(5), [6, 13]);
  assert.deepEqual(at(13), [14, 27]); assert.deepEqual(at(20), [21, 27]); // từ ô viền này sang ô viền kế
  assert.deepEqual(at(45), [46, 55]); // về thẳng cửa chuồng mình
  assert.deepEqual(at(12), [13]); assert.deepEqual(at(5, 2), [7]);
  assert.deepEqual(at(5, 1, { c0: [] }), [6]);
});

test('Nhót: có ngựa chắn giữa thì chỉ đi 1, địch đứng ở ô viền thì đá', () => {
  const run = o => { const g = game({ c0: ['nhot'], h0: [5, 56, 58, 60], ...o }); G.applyRoll(g, 1); return g; };
  assert.deepEqual(tos(run({ h2: [37, -1, -1, -1] })).filter(t => t <= G.GATE), [6]); // ghế 2 ở 37 là ô 9
  assert.deepEqual(tos(run({ h0: [5, 9, 58, 60] })).filter(t => t <= G.GATE), [6, 10, 13]); // ngựa mình chắn: chỉ con đi trước nhót được
  assert.deepEqual(tos(run({ h0: [5, 13, 58, 60] })).filter(t => t <= G.GATE), [6, 14, 27]);
  const g = run({ h2: [41, -1, -1, -1] }); // ô 13
  G.applyMove(g, 0, 13);
  assert.equal(g.horses[2][0], -1); assert.equal(g.fx[0].leap, true);
  assert.equal(g.turn, 0); assert.equal(g.phase, 'roll'); // đổ 1 vẫn được đổ tiếp
  const walk = run({}); G.applyMove(walk, 0, 6); assert.equal(walk.fx[0].leap, undefined);
  const split = game({ c0: ['nhot', 'danlac'], h0: [5, 56, 58, 60] }); G.applyRoll(split, 3); G.split(split);
  assert.deepEqual(tos(split).filter(t => t <= G.GATE), [6, 7]); // số 1 do tách ra thì không nhót
});

test('Đổ lại: đúng 3 lần, kể cả khi không có nước đi', () => {
  const g = game({ c0: ['dolai'], r: 3 });
  G.applyRoll(g, 4);
  for (let i = 3; i > 0; i--) { assert.equal(g.phase, 'move'); G.reroll(g); }
  assert.equal(g.phase, 'pass'); assert.throws(() => G.reroll(g));
});

test('Quà trời cho: thêm đúng 5 lần đổ', () => {
  const g = game({ c0: ['quatroi'], h0: [10, -1, -1, -1] });
  let n = 0; while (g.turn === 0) { go(g, 2, 0); n++; }
  assert.equal(n, 6);
});

test('Cặp đôi hoàn hảo: hai ngựa cùng đoạn màu thì đi được gấp đôi', () => {
  const g = game({ c0: ['capdoi'], h0: [15, 20, -1, -1] }); G.applyRoll(g, 4); assert.deepEqual(tos(g), [19, 24, 28]);
  const f = game({ c0: ['capdoi'], h0: [13, 20, -1, -1] }); G.applyRoll(f, 4); assert.deepEqual(tos(f), [17, 24]);
});

test('Liên kết tâm linh: hai con đi theo nhau, xuất theo nhau, chết theo nhau', () => {
  const make = () => { const g = game({ c0: ['lienket'], h0: [10, -1, -1, -1], h2: [20, -1, -1, -1] }); G.use(g, 0, 'lienket', { seat: 2, horse: 0, mine: 0 }); return g; };
  const g = make();
  go(g, 2, 0); assert.deepEqual([g.horses[0][0], g.horses[2][0]], [12, 22]); // mình đi, địch đi theo
  go(g, 3, 0); assert.deepEqual([g.horses[0][0], g.horses[2][0]], [15, 25]); // địch đi, mình đi theo
  g.horses[0][1] = 50; // ô 50; ngựa địch ở vị trí 25 = ô 53
  go(g, 3, 1); assert.deepEqual([g.horses[2][0], g.horses[0][0]], [-1, -1]); // địch chết, mình chết theo
  g.turn = 2; g.phase = 'roll'; g.horses[0][1] = 40;
  go(g, 6, 0); assert.equal(g.horses[0][0], 0); // một con xuất, con kia xuất theo
  const k = make(); k.turn = 2; k.horses[2][1] = 35; k.horses[0][0] = 10; // vị trí 35 của ghế 2 = ô 7
  go(k, 3, 1); assert.deepEqual([k.horses[0][0], k.horses[2][0]], [-1, -1]); // mình chết, địch chết theo
});

test('Ám sát: chỉ con sát bên', () => {
  const g = game({ c0: ['amsat', 'vongua'], h0: [4, -1, -1, -1], h2: [33, 40, -1, -1] });
  assert.deepEqual(G.uses(g, 0)[0].targets, [{ seat: 2, horse: 0 }]);
  assert.throws(() => G.use(g, 0, 'amsat', { seat: 2, horse: 1 }));
  G.use(g, 0, 'amsat', { seat: 2, horse: 0 });
  assert.equal(g.horses[2][0], -1); assert.equal(g.phase, 'roll'); assert.equal(g.turn, 0);
  assert.ok(g.horses[0].includes(0)); // Vó ngựa hủy diệt cũng kích hoạt
});

test('Ám sát: vừa áp sát là được hỏi hạ ngay, bỏ qua cũng được', () => {
  const make = () => game({ c0: ['amsat'], h0: [2, -1, -1, -1], h2: [33, -1, -1, -1] }); // địch ở ô 5
  const g = make(); go(g, 2, 0);
  assert.deepEqual([g.phase, g.turn, g.horses[0][0]], ['strike', 0, 4]);
  assert.deepEqual(G.viewFor(g, 0).strike, { left: 2, targets: [{ seat: 2, horse: 0 }] });
  assert.equal(G.viewFor(g, 2).strike, null);
  assert.throws(() => G.strike(g, { seat: 2, horse: 1 }));
  G.strike(g, { seat: 2, horse: 0 });
  assert.deepEqual([g.horses[2][0], g.pl[0].left.amsat, g.turn, g.phase], [-1, 1, 2, 'roll']);
  const h = make(); go(h, 2, 0); G.strike(h, null);
  assert.deepEqual([h.horses[2][0], h.pl[0].left.amsat, h.turn], [33, 2, 2]);
  const l = make(); l.horses[0][0] = 0; l.horses[2][0] = 35; go(l, 6, 0); G.strike(l, null); // đổ 6: vẫn được đổ tiếp
  assert.deepEqual([l.turn, l.phase], [0, 'roll']);
  const n = make(); go(n, 1, 0) ?? 0; assert.notEqual(n.phase, 'strike'); // chưa sát thì không hỏi
  const e = make(); e.pl[0].left.amsat = 0; go(e, 2, 0); assert.equal(e.phase, 'roll'); // hết lượt dùng
});

test('Song xúc xắc: 20 lần, chỉ viên may mắn được đổ lại', () => {
  const dice = list => { const g = game({ c0: ['song'], h0: [10, -1, -1, -1] }); g.rand = () => list.shift() - 1; return g; };
  const a = dice([6, 3, 4]); assert.equal(a.pl[0].left.song, 20);
  G.roll(a); assert.deepEqual(a.dice, [6, 3]); G.applyMove(a, 0, 16);
  assert.equal(G.viewFor(a, 0).extra, true);
  G.roll(a); assert.deepEqual([a.dice, a.pl[0].left.song], [[4], 19]); // chỉ 1 viên, không tốn thêm lần dùng
  G.applyMove(a, 0, 20); assert.equal(a.turn, 2);
  const b = dice([6, 6, 2, 3]); G.roll(b); G.applyMove(b, 0, 16); G.roll(b); assert.deepEqual(b.dice, [2, 3]); // cả hai cùng ra 6
  const c = dice([6, 3]); G.roll(c); G.applyMove(c, 0, 13); assert.equal(c.turn, 2); // chọn đi số 3 thì không được đổ thêm
});

test('Thập tử nhất sinh: cứu một lần cho mỗi ngựa', () => {
  const g = duel({ c2: ['thaptu'] });
  go(g, 2, 0); assert.equal(g.horses[2][0], 32);
  g.turn = 0; g.horses[0][0] = 2; go(g, 2, 0); assert.equal(g.horses[2][0], -1);
});

test('Tiên tri: xuất 2 quân, liên tiếp từ ô xuất quân', () => {
  assert.deepEqual(game({ c0: ['tientri'] }).horses[0], [0, 1, -1, -1]);
});

test('Giả chết: nhảy tới 6 ô, mỗi lượt đổ 2 lần, mỗi ngựa một lần', () => {
  const g = duel({ c2: ['giachet'] });
  go(g, 2, 0);
  assert.equal(g.horses[2][0], 39); assert.equal(g.turn, 2);
  go(g, 2, 0); assert.equal(g.turn, 2); go(g, 2, 0); assert.equal(g.turn, 0);
  g.doom[2][0] = null; g.horses[2][0] = 33; g.horses[0][0] = 3;
  go(g, 2, 0); assert.equal(g.horses[2][0], -1);
  const s = duel({ c2: ['giachet'] }); // lên chuồng thì thoát
  go(s, 2, 0); s.horses[2][0] = 55; go(s, 5, 0);
  assert.equal(s.doom[2][0], null);
});

test('Hủy diệt đấu trường: dọn đường đua, chừa ngựa đã lên bậc, xuất 1 quân', () => {
  const g = game({ c0: ['huydiet'], h0: [10, 58, -1, -1], h2: [20, 30, 60, -1] });
  G.use(g, 0, 'huydiet');
  assert.deepEqual(g.horses[2], [-1, -1, 60, -1]);
  assert.deepEqual(g.horses[0], [0, 58, -1, -1]);
});

test('Random: 1-48, bay qua vật cản, rồi được đổ tiếp', () => {
  const g = duel({ c0: ['random'], r: 29 });
  G.use(g, 0, 'random');
  assert.deepEqual(g.dice, [30]); assert.deepEqual(tos(g), [29, 33]);
  G.applyMove(g, 0, 33); assert.equal(g.turn, 0); assert.equal(g.phase, 'roll');
  const e = duel({ c0: ['random'], r: 47 }); G.use(e, 0, 'random'); assert.ok(tos(e).includes(51));
});

test('Xoay bài tự động: đổi màu cờ, lõi đi theo người', () => {
  const g = game({ c0: ['xoaybai', 'afk'], c2: ['ghim'], h0: [5, -1, -1, -1], h2: [60, 61, 40, -1] });
  G.use(g, 0, 'xoaybai', { seat: 2 });
  assert.equal(g.turn, 2); assert.deepEqual(g.pl[2].cores, ['xoaybai', 'afk']); assert.deepEqual(g.pl[0].cores, ['ghim']);
  assert.deepEqual(g.horses[2], [60, 61, 40, -1]);
});

test('Ảnh phân thân: đối thủ không phân biệt được, kể cả trong dữ liệu gửi đi', () => {
  for (let r = 0; r < 12; r++) {
    const g = game({ c0: ['phanthan'], h0: [20, 40, -1, -1], r });
    assert.equal(g.horses[0].filter(p => p >= 0).length, 4);
    G.give(g, 0, 'thaptu');
    const foe = G.viewFor(g, 2), me = G.viewFor(g, 0);
    assert.equal(me.clones.length, 2);
    assert.deepEqual(foe.clones, []);
    assert.equal(foe.hidden[0], true);
    assert.equal(foe.lives[0], false);
    assert.equal(foe.horses[0].filter(p => p !== null).length, 4);
    assert.ok(!foe.horses[0].includes(-1), 'không lộ số ngựa trong chuồng');
    assert.deepEqual([...foe.horses[0]].filter(p => p !== null).sort(), g.horses[0].filter(p => p >= 0).sort());
    foe.horses[0].forEach((p, h) => { if (p !== null) assert.equal(g.horses[0][G.unmask(g, 2, 0, h)], p); });
  }
});

test('Ảnh phân thân: đá trúng thì địch chết và phân thân biến mất; tới cửa chuồng thì tan', () => {
  const g = duel({});
  g.horses[0] = [-1, -1, -1, -1, 3, 50]; g.doom[0].push(null, null); g.lives[0].push(0, 0);
  go(g, 2, 4);
  assert.equal(g.horses[2][0], -1); assert.equal(g.horses[0][4], G.GONE);
  assert.equal(g.turn, 0); // tặng 1 lần đổ
  go(g, 5, 5); assert.equal(g.horses[0][5], G.GONE);
});

test('Xúc xắc thần, Song xúc xắc, Giáp vàng', () => {
  const a = game({ c0: ['than'] });
  assert.throws(() => G.use(a, 0, 'than', { n: 7 }));
  G.use(a, 0, 'than', { n: 6 }); assert.deepEqual(a.dice, [6]); assert.equal(a.pl[0].left.than, 5);
  const b = game({ c0: ['song'], h0: [10, -1, -1, -1], r: 2 }); G.roll(b); assert.equal(b.dice.length, 2);
  const c = duel({ c2: ['giapvang'] }); go(c, 2, 0); assert.equal(c.horses[2][0], 27); assert.equal(c.pl[2].left.giapvang, 4);
});

test('Bành trướng lãnh địa: xuất quân ở cổng chuồng bất kỳ, hết hạn thì thôi', () => {
  const g = game({ c0: ['lanhdia'] });
  G.applyRoll(g, 6); assert.deepEqual(tos(g), [0], 'chưa mở lãnh địa thì chỉ có cổng nhà');
  G.applyMove(g, g.moves[0].horse, 0); // đổ 6 được đổ tiếp
  G.use(g, 0, 'lanhdia');
  assert.deepEqual(G.viewFor(g, 2).domain, { seat: 0, n: G.DOMAIN_TURNS }, 'cả bàn đều thấy');
  assert.equal(g.phase, 'roll');
  G.applyRoll(g, 4); assert.equal(tos(g).includes(42), false, 'không ra 1 hoặc 6 thì không xuất được');
  G.applyMove(g, g.moves[0].horse, 4); G.applyRoll(g, 6); // ghế 2 không được hưởng
  assert.deepEqual(tos(g), [0]); G.applyMove(g, g.moves[0].horse, 0); G.applyRoll(g, 4); G.applyMove(g, g.moves[0].horse, 4);
  G.applyRoll(g, 1); assert.deepEqual(tos(g).filter(p => p % 14 === 0), [0, 14, 28, 42]);
  G.applyMove(g, g.moves.find(m => m.to === 42).horse, 42);
  assert.deepEqual([g.horses[0].filter(p => p === 42).length, g.fx.at(-1).from, g.fx.at(-1).to], [1, -1, 42]);
});

test('Bành trướng lãnh địa: đá được địch ở cổng, không đè quân mình, hết lượt thì tan', () => {
  const g = game({ h0: [14, -1, -1, -1], h2: [0, -1, -1, -1], c0: ['lanhdia'] }); // cổng ghế 2 là ô 28 của ghế 0
  G.use(g, 0, 'lanhdia');
  G.applyRoll(g, 6);
  assert.deepEqual(tos(g).filter(p => p !== 20), [0, 28, 42]);
  G.applyMove(g, g.moves.find(m => m.to === 28).horse, 28);
  assert.equal(g.horses[2][0], -1);
  for (let i = 0; i < G.DOMAIN_TURNS; i++) { assert.equal(g.domain?.seat, 0); G.applyRoll(g, 4); G.applyMove(g, g.moves[0].horse, g.moves[0].to); G.applyRoll(g, 4); g.moves.length ? G.applyMove(g, g.moves[0].horse, g.moves[0].to) : G.pass(g); }
  assert.equal(g.domain, null);
});

test('Bành trướng lãnh địa: cái sau đè cái trước; đổi màu thì lãnh địa đi theo người', () => {
  const g = game({ c0: ['lanhdia', 'xoaybai'], c2: ['lanhdia'] });
  G.use(g, 0, 'lanhdia'); G.use(g, 0, 'xoaybai', { seat: 2 });
  assert.equal(g.domain.seat, 2); assert.equal(g.turn, 2);
  G.applyRoll(g, 4); G.pass(g);
  G.use(g, 0, 'lanhdia');
  assert.equal(g.domain.seat, 0);
  g.horses[0] = [0, 1, 2, 3]; g.pl[0].left.lanhdia = 1;
  assert.equal(G.uses(g, 0).find(u => u.id === 'lanhdia').ready, false, 'không còn ngựa trong chuồng');
});

test('lượt chọn: đầu ván, vòng 8, vòng 18, rồi cứ 12 vòng một lần; đổi thẻ một lần', () => {
  const g = G.newGame([0, 1, 2, 3], { exit: '16', count: '4', cores: '1' }, 1);
  const at = [];
  let t = 0;
  while (!g.over && ++t < 40000) {
    if (g.phase !== 'pick') { G.autoStep(g); continue; }
    at.push(g.round);
    for (const s of G.pending(g)) {
      const before = g.offer.cards[s];
      assert.equal(new Set(before).size, 3);
      G.redraw(g, s);
      assert.throws(() => G.redraw(g, s));
      assert.throws(() => G.pick(g, s, 'khong-co'));
      G.autoPick(g, s);
    }
    assert.notEqual(g.phase, 'pick');
  }
  assert.ok(at.length > 4);
  assert.deepEqual(at, at.map((_, i) => G.pickRound(i)));
  assert.deepEqual(at.slice(0, 5), [0, 8, 18, 30, 42]);
  assert.ok(g.over);
});

test('hành động sai lúc bị từ chối', () => {
  const g = game({ c0: ['than', 'huydiet'], h0: [5, 6, -1, -1] });
  assert.throws(() => G.use(g, 2, 'than', { n: 6 }));
  assert.throws(() => G.use(g, 0, 'random'));
  G.applyRoll(g, 3);
  assert.throws(() => G.use(g, 0, 'huydiet'));
  assert.throws(() => G.skip(g));
  assert.throws(() => G.split(g));
});

test('lõi bảo vệ cứu được mọi kiểu chết: ám sát, hủy diệt, chết theo liên kết', () => {
  const a = game({ c0: ['amsat'], c2: ['thaptu'], h0: [4, -1, -1, -1], h2: [33, -1, -1, -1] });
  G.use(a, 0, 'amsat', { seat: 2, horse: 0 }); assert.equal(a.horses[2][0], 31); assert.equal(a.fx.at(-1).by, 'amsat'); // ô 32 có ngựa mình đứng nên lùi thêm 1
  const b = game({ c0: ['huydiet'], c2: ['thaptu'], h0: [4, -1, -1, -1], h2: [33, 20, -1, -1] });
  G.use(b, 0, 'huydiet'); assert.deepEqual(b.horses[2].slice(0, 2), [32, 19]); assert.equal(b.horses[0].filter(p => p === 0).length, 1);
  assert.ok(b.fx.findIndex(f => f.why === 'saved') > b.fx.findIndex(f => f.why === 'huydiet'));
  const c = game({ c0: ['lienket', 'thaptu'], h0: [10, 1, -1, -1], h2: [32, -1, -1, -1] }); // địch ở ô 4
  G.use(c, 0, 'lienket', { seat: 2, horse: 0, mine: 0 }); go(c, 3, 1);
  assert.deepEqual([c.horses[2][0], c.horses[0][0]], [-1, 9]);
});
