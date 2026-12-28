import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, legalMoves, applyRoll, applyMove, pass, absCell, isDone, autoStep } from '../game.js';

const game = (h0, h2 = [-1, -1, -1, -1], exit = '16') => {
  const g = newGame([0, 2], { exit });
  g.horses[0] = h0; g.horses[2] = h2;
  return g;
};
const tos = ms => ms.map(m => m.to);

test('xuất quân bằng 1 hoặc 6, hoặc chỉ 6', () => {
  const home = [-1, -1, -1, -1];
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(d => legalMoves(game([...home]), 0, d).length), [1, 0, 0, 0, 0, 1]);
  assert.equal(legalMoves(game([...home], undefined, '6'), 0, 1).length, 0);
});

test('không xuất quân khi quân mình đứng ở ô xuất quân', () => {
  assert.deepEqual(tos(legalMoves(game([0, -1, -1, -1]), 0, 6)), [6]);
});

test('đá ngựa đối phương về chuồng, kể cả khi vừa xuất quân', () => {
  const g = game([3, -1, -1, -1], [33, -1, -1, -1]); // 33+28 = ô 5
  assert.equal(absCell(2, 33), 5);
  applyRoll(g, 2); applyMove(g, 0);
  assert.equal(g.horses[2][0], -1);
  const e = game([-1, -1, -1, -1], [28, -1, -1, -1]);
  applyRoll(e, 6); applyMove(e, 0);
  assert.equal(e.horses[2][0], -1);
});

test('không nhảy qua đầu ngựa khác', () => {
  assert.equal(legalMoves(game([3, -1, -1, -1], [33, -1, -1, -1]), 0, 3).length, 0);
  assert.deepEqual(tos(legalMoves(game([3, 5, -1, -1]), 0, 3)), [8]);
});

test('phải tới đúng cửa chuồng rồi mới lên bậc', () => {
  const g = game([53, -1, -1, -1]);
  assert.deepEqual(tos(legalMoves(g, 0, 2)), [55]);
  assert.equal(legalMoves(g, 0, 3).length, 0);
  assert.deepEqual(tos(legalMoves(game([55, -1, -1, -1]), 0, 4)), [59]);
  assert.equal(legalMoves(game([55, 57, -1, -1]), 0, 4).length, 0);
});

test('lên từng bậc cần đổ đúng số', () => {
  const g = game([58, -1, -1, -1]);
  assert.deepEqual(tos(legalMoves(g, 0, 4)), [59]);
  assert.equal(legalMoves(g, 0, 3).length, 0);
  assert.equal(legalMoves(game([58, 59, -1, -1]), 0, 4).length, 0);
});

test('đổ tiếp khi ra số may, nếu không thì sang lượt', () => {
  const g = game([10, -1, -1, -1]);
  applyRoll(g, 1); applyMove(g, 0); assert.equal(g.turn, 0);
  applyRoll(g, 3); applyMove(g, 0); assert.equal(g.turn, 2);
  applyRoll(g, 4); assert.equal(g.phase, 'pass'); pass(g); assert.equal(g.turn, 0);
});

test('đủ bậc 3-4-5-6 thì về nhất', () => {
  const g = game([61, 60, 59, 57]);
  applyRoll(g, 3); applyMove(g, 3);
  assert.equal(g.over, true);
  assert.deepEqual(g.rank, [0, 2]);
});

test('ván nhanh 2 ngựa: đủ bậc 5-6 là thắng', () => {
  const g = newGame([1, 3], { exit: '16', count: '2' }, 3);
  assert.equal(g.turn, 3);
  g.horses[3] = [61, 59];
  applyRoll(g, 5); applyMove(g, 1);
  assert.deepEqual(g.rank, [3, 1]);
});

test('nước đi sai bị từ chối', () => {
  const g = game([10, -1, -1, -1]);
  assert.throws(() => applyMove(g, 0));
  applyRoll(g, 3);
  assert.throws(() => applyMove(g, 1));
  assert.throws(() => applyRoll(g, 3));
});

test('400 ván máy đấu máy luôn kết thúc và không bao giờ trùng ô', () => {
  let s = 12345;
  const die = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 16) % 6 + 1;
  const stat = {};
  for (let n = 0; n < 400; n++) {
    const seats = [[0, 2], [0, 1, 2, 3]][n & 1];
    const opts = { exit: n & 2 ? '6' : '16', count: n & 4 ? '2' : '4' };
    const g = newGame(seats, opts);
    let t = 0, first = 0;
    while (!g.over) {
      assert.ok(++t < 40000, 'ván bị kẹt');
      if (g.phase === 'roll') applyRoll(g, die()); else autoStep(g);
      if (!first && g.rank.length) first = t;
      const cells = seats.flatMap(k => g.horses[k].filter(p => p >= 0).map(p => (p > 55 ? `${k}:${p}` : absCell(k, p))));
      assert.equal(new Set(cells).size, cells.length);
    }
    assert.deepEqual([...g.rank].sort(), seats);
    assert.ok(isDone(g, g.rank[0]));
    const k = `${seats.length} người, ${opts.count} ngựa, ra quân ${opts.exit}`;
    (stat[k] ??= []).push([first, t]);
  }
  for (const [k, v] of Object.entries(stat)) {
    const avg = i => Math.round(v.reduce((a, x) => a + x[i], 0) / v.length);
    console.log(`${k}: có người nhất sau ${avg(0)} bước, xếp hạng xong sau ${avg(1)}`);
  }
});
