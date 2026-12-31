import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../game.js';

// Ván 2 người (ghế 0 và 2, lệch nhau 28 ô) đang ở mùa cho trước.
function game({ k, count = '4', cells = [], h0 = [-1, -1, -1, -1], h2 = [-1, -1, -1, -1], c0 = [], c2 = [], rand = () => 0 } = {}) {
  const g = G.newGame([0, 2], { exit: '16', count }, 0, rand);
  g.horses[0] = [...h0]; g.horses[2] = [...h2];
  for (const c of c0) G.give(g, 0, c);
  for (const c of c2) G.give(g, 2, c);
  if (k) g.season = { k, id: 5, until: null, cells };
  g.fx = [];
  return g;
}
const go = (g, die, horse, to) => { G.applyRoll(g, die); return G.applyMove(g, horse, to); };
const idle = g => { G.applyRoll(g, 4); g.moves.length ? G.applyMove(g, g.moves[0].horse, g.moves[0].to) : G.pass(g); };
const row = (a, n) => Array.from({ length: n }, (_, i) => a + i);

const start = (k, opts = {}) => { let first = true; return G.newGame([0, 1, 2, 3], { exit: '6', count: '2', seasons: '1', ...opts }, 0, n => (first ? (first = false, k) : Math.floor(Math.random() * n))); };

test('mùa đầu tiên do xúc xắc chọn, bốn mùa ra đều nhau; không bật mùa thì không có', () => {
  const seen = {};
  for (let i = 0; i < 4000; i++) { const k = G.newGame([0, 2], { exit: '16', count: '4', cores: '1', seasons: '1' }, 0).season.k; seen[k] = (seen[k] ?? 0) + 1; }
  for (const k of G.SEASONS) assert.ok(Math.abs(seen[k] - 1000) < 150, `${k}: ${seen[k]}`);
  assert.equal(G.newGame([0, 2], { exit: '16', count: '4' }, 0).season, null);
});

test('mùa Thu: Nhót bay qua được ngựa đang núp trong đống lá', () => {
  const at = cells => { const g = game({ k: 'thu', cells, c0: ['nhot'], h0: [5, 56, 58, 60], h2: [37, -1, -1, -1] }); G.applyRoll(g, 1); return g; };
  assert.ok(!at(row(20, 5)).moves.some(m => m.to === 13)); // ngựa địch ở ô 9, ngoài đống lá: bị chắn
  const g = at(row(7, 5));
  G.applyMove(g, 0, 13);
  assert.equal(g.horses[0][0], 13); assert.equal(g.horses[2][0], 37); // con đang núp không sao
});

test('cứ 8 vòng sang mùa kế tiếp, luân phiên Xuân Hạ Thu Đông từ bất kỳ mùa nào cho tới hết ván', () => {
  for (let k = 0; k < 4; k++) {
    const g = start(k), at = []; let id = 0;
    while (g.round < 74) { if (g.season.id !== id) { id = g.season.id; at.push([g.round, g.season.k]); } G.applyRoll(g, 2); G.pass(g); }
    assert.deepEqual(at, Array.from({ length: 10 }, (_, i) => [i * 8, G.SEASONS[(k + i) % 4]]));
    const v = G.viewFor(g, 0).season;
    assert.equal(v.next, G.SEASONS[(G.SEASONS.indexOf(v.k) + 1) % 4]); assert.equal(v.left, 80 - g.round);
  }
});

test('sang mùa: hết Hạ thì hết say nắng, hết Đông thì ngựa đang ngủ dậy hết', () => {
  const pass = g => { const r = g.round; while (g.round === r) { G.applyRoll(g, 5); g.moves = []; G.pass(g); } };
  const g = game({ k: 'ha', h0: [40, -1, -1, -1], h2: [30, -1, -1, -1] }); g.heat[0][0] = 4; g.season.until = g.round + 1;
  pass(g); assert.equal(g.season.k, 'thu'); assert.equal(g.heat[0][0], 0); assert.equal(g.horses[0][0], 40);
  const d = game({ k: 'dong', cells: [5, 6], h0: [5, -1, -1, -1] }); d.sleep[0][0] = 3; d.season.until = d.round + 1;
  pass(d); assert.equal(d.season.k, 'xuan'); assert.equal(d.sleep[0][0], 0); G.applyRoll(d, 4); assert.ok(d.moves.some(m => m.to === 9));
});

test('vùng của mỗi mùa: đúng cỡ, tránh cổng xuất quân và cửa chuồng', () => {
  const pair = {};
  for (let i = 0; i < 300; i++) for (let k = 0; k < 4; k++) {
    const c = start(k).season.cells, per = [0, 1, 2, 3].map(q => c.filter(x => Math.floor(x / 14) === q).length);
    assert.ok(c.every(x => x % 14 !== 0 && x % 14 !== 13) && new Set(c).size === c.length);
    if (k === 0) assert.equal(c.length, 0);
    if (k === 1) assert.ok(per.every(n => n === 3 || n === 4));
    const [n, len] = k === 2 ? [3, 5] : [4, 2]; // ba đống lá 5 ô, bốn giường 2 ô
    if (k > 1) {
      assert.equal(c.length, n * len);
      assert.ok(c.every((x, j) => j % len === 0 || x === c[j - 1] + 1));
      for (let j = 0; j < n; j++) assert.ok(!c.includes(c[j * len] - 1) && !c.includes(c[j * len + len - 1] + 1), 'các vùng không dính nhau');
      if (per.some(p => p >= len * 2)) pair[k] = 1;
    }
  }
  assert.ok(pair[2] && pair[3], 'một góc có thể có hai vùng');
});

test('Xuân: 20% trượt, số còn một nửa làm tròn lên, 6 trượt thì hết may', () => {
  const list = [6 - 1, 0]; // đổ 6, rồi rơi vào 20%
  const g = game({ k: 'xuan', h0: [10, -1, -1, -1], rand: () => list.shift() ?? 99 });
  G.roll(g); assert.deepEqual([g.dice, g.slip], [[3], [6]]); assert.deepEqual(G.viewFor(g, 2).slip, [6]);
  assert.deepEqual(g.moves.map(m => m.to), [13]); G.applyMove(g, 0, 13); assert.equal(g.turn, 2);
  let slips = 0; const n = 20000, h = game({ k: 'xuan', rand: m => Math.floor(Math.random() * m) });
  for (let i = 0; i < n; i++) { h.phase = 'roll'; h.turn = 0; G.roll(h); if (h.slip) slips++; }
  assert.ok(Math.abs(slips / n - .2 * 5 / 6) < .012); // số 1 trượt vẫn là 1
  const s = game({ rand: () => 0 }); G.roll(s); assert.equal(s.slip, null);
});

test('Hạ: phơi nắng quá lâu thì chết (2 ngựa: 4 lượt, 4 ngựa: 5), vào bóng râm thì đếm lại, lõi bảo vệ cứu được', () => {
  const g = game({ k: 'ha', count: '2', cells: [30], h0: [30, 40], h2: [-1, -1] });
  const turn = () => { g.turn = 0; g.phase = 'roll'; G.applyRoll(g, 5); g.moves = []; G.pass(g); g.turn = 2; };
  for (let i = 0; i < 4; i++) turn();
  assert.deepEqual([g.heat[0], g.horses[0]], [[0, 4], [30, 40]]);
  turn(); assert.deepEqual(g.horses[0], [30, -1]); assert.equal(g.fx.at(-1).why, 'heat');
  const h = game({ k: 'ha', h0: [40, -1, -1, -1], c0: ['giapvang'] }); h.heat[0][0] = 5;
  G.applyRoll(h, 5); h.moves = []; G.pass(h); assert.deepEqual([h.horses[0][0], h.heat[0][0]], [34, 0]);
});

test('Thu: trong đống lá không thấy địch, không đá nhau, đi xuyên qua nhau', () => {
  const pile = row(1, 12); // ô 1..12; ghế 2 đứng ở vị trí 33 là ô 5
  const g = game({ k: 'thu', cells: pile, h0: [2, -1, -1, -1], h2: [33, -1, -1, -1], c0: ['amsat', 'lienket'] });
  const v = G.viewFor(g, 0); assert.equal(v.horses[2][0], null); assert.equal(v.horses[0][0], 2); assert.equal(G.viewFor(g, 2).horses[2][0], 33); assert.equal(G.viewFor(g, -1).horses[0][0], null);
  assert.ok(!JSON.stringify(v).includes('33'));
  assert.ok(G.uses(g, 0).every(u => !u.ready), 'không ám sát, không liên kết được con đang núp');
  go(g, 3, 0); // tới đúng ô 5: đứng chung, không đá, không hỏi ám sát
  assert.deepEqual([g.horses[0][0], g.horses[2][0], g.turn], [5, 33, 2]);
  const p = game({ k: 'thu', cells: pile, h0: [3, -1, -1, -1], h2: [33, -1, -1, -1] }); go(p, 5, 0); assert.equal(p.horses[0][0], 8); // xuyên qua
  const o = game({ k: 'thu', cells: pile, h0: [3, 5, -1, -1] }); G.applyRoll(o, 2); assert.ok(!o.moves.some(m => m.to === 5)); // không đè quân mình
  // Mai phục: địch đi lên khỏi đống lá thì từ trong lá lao ra đá được.
  const a = game({ k: 'thu', cells: pile, h0: [9, -1, -1, -1], h2: [42, -1, -1, -1] }); go(a, 5, 0); assert.equal(a.horses[2][0], -1);
});

test('Thu: người ngoài chỉ thấy ngựa tới mép lá, lá xào xạc, rồi chui ra', () => {
  const pile = row(1, 12), see = (from, die) => { const g = game({ k: 'thu', cells: pile, h2: [from, -1, -1, -1] }); g.turn = 2; go(g, die, 0); return [G.viewFor(g, 0).fx, G.viewFor(g, 2).fx]; };
  const [into, mine] = see(27, 4); // từ ô 55 vào ô 3
  assert.deepEqual([into[0].from, into[0].to, into[0].dive], [27, 28, true]); assert.deepEqual([mine[0].from, mine[0].to], [27, 31]);
  assert.deepEqual(see(30, 3)[0], [{ seat: 2, why: 'rustle' }]);
  const [out] = see(38, 5); assert.deepEqual([out[0].from, out[0].to, out[0].rise], [41, 43, true]);
});

test('Đông: vào bàn sưởi thì ngủ 2 lượt, ngủ chung, an toàn tuyệt đối', () => {
  const g = game({ k: 'dong', cells: [5, 6], h0: [2, -1, -1, -1], h2: [30, -1, -1, -1], c2: ['amsat', 'huydiet'] });
  go(g, 3, 0); assert.equal(g.sleep[0][0], 2);
  go(g, 3, 0); // ghế 2 từ ô 2 tới đúng ô 5: ngủ cùng, không đá
  assert.deepEqual([g.horses[0][0], g.horses[2][0], g.sleep[2][0]], [5, 33, 2]);
  G.applyRoll(g, 4); assert.equal(g.moves.length, 0); G.pass(g); idle(g); // lượt ngủ thứ nhất
  G.applyRoll(g, 4); assert.equal(g.moves.length, 0); G.pass(g);
  assert.ok(!G.uses(g, 2).find(u => u.id === 'amsat').ready);
  const h = game({ k: 'dong', cells: [5, 6], h0: [5, 20, -1, -1], c0: ['huydiet'] }); h.sleep[0][0] = 2;
  G.use(h, 0, 'huydiet'); assert.deepEqual(h.horses[0].slice(0, 2), [5, 0]);
  idle(g); G.applyRoll(g, 4); assert.deepEqual(g.moves.map(m => m.to), [9], 'dậy rồi thì đi tiếp');
  const w = game({ k: 'dong', cells: [5, 6], h0: [4, -1, -1, -1], h2: [33, -1, -1, -1] }); w.sleep[2][0] = 2; go(w, 5, 0); assert.equal(w.horses[0][0], 9, 'đi ngang qua giường không bị cản');
});

test('hết mùa: ngựa đứng chung vẫn chơi tiếp, bị đá thì cả hai cùng về', () => {
  const g = game({ h0: [2, -1, -1, -1] }); g.horses[2] = [33, 33, -1, -1];
  go(g, 3, 0); assert.deepEqual(g.horses[2], [-1, -1, -1, -1]);
});
