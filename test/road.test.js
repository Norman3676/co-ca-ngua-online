import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../game.js';
import { ITEMS, EVENTS } from '../public/items.js';
import { CORES } from '../public/cores.js';
import { fxTime, times } from '../public/timing.js';

// Ván hai người đang chơi dở, đường trống trơn, chưa tới biến cố nào.
function game(opts = {}, h0 = [-1, -1, -1, -1], h2 = [-1, -1, -1, -1]) {
  const g = G.newGame([0, 2], { exit: '16', count: '4', cores: '1', road: '1', ...opts }, 0, () => 0);
  while (g.phase === 'pick') for (const s of G.pending(g)) G.autoPick(g, s);
  for (const s of [0, 2]) Object.assign(g.pl[s], { cores: [], left: {}, bonus: 0 });
  g.horses[0] = [...h0]; g.horses[2] = [...h2];
  g.road.items = []; g.road.next = 999; g.fx = [];
  g.phase = 'roll'; g.turn = 0;
  return g;
}
const put = (g, cell, k) => g.road.items.push({ id: ++g.road.no, cell, k });
const go = (g, n, horse = 0) => { g.fx = []; G.applyRoll(g, n); const m = g.moves.find(x => x.horse === horse); G.applyMove(g, m.horse, m.to); };
const why = g => g.fx.map(f => f.why);

test('vật phẩm: dừng đúng ô mới nhặt được, đi ngang qua thì không', () => {
  const g = game({}, [10, -1, -1, -1]);
  put(g, 14, 'dao'); put(g, 15, 'khien');
  go(g, 5);
  assert.deepEqual(g.pl[0].left, { giapvang: 1 });
  assert.deepEqual(g.road.items.map(i => i.k), ['dao']);
  assert.deepEqual(g.fx.at(-1), { road: 1, why: 'loot', seat: 0, cell: 15, k: 'khien', got: ['khien'] });
});

test('vật phẩm: món nào cho dùng lõi nào thì dùng được dù chưa có lõi đó', () => {
  for (const [k, x] of Object.entries(ITEMS)) if (x.gives) assert.ok(CORES[x.gives].uses, k);
  const g = game({}, [10, -1, -1, -1], [-1, -1, -1, -1]);
  put(g, 14, 'ngoc'); go(g, 4);
  g.turn = 0; g.phase = 'roll';
  assert.ok(G.uses(g, 0).find(u => u.id === 'than')?.ready);
  G.use(g, 0, 'than', { n: 3 });
  assert.equal(g.pl[0].left.than, 0);
  assert.deepEqual(g.dice, [3]);
  assert.throws(() => { g.phase = 'roll'; G.use(g, 0, 'than', { n: 3 }); }, 'hết lượt thì thôi');
});

test('vật phẩm: đồng xu cho đổ lại, khiên chặn cú đá', () => {
  const g = game({}, [10, -1, -1, -1], [-1, -1, -1, -1]);
  g.pl[0].left.dolai = 1; G.applyRoll(g, 2);
  assert.ok(G.viewFor(g, 0).reroll); G.reroll(g);
  assert.equal(g.pl[0].left.dolai, 0);
  const x = game({}, [10, -1, -1, -1], [(14 - 28 + 56) % 56, -1, -1, -1]); // cùng ô 14 của bàn
  x.pl[2].left.giapvang = 1;
  go(x, 4);
  assert.equal(x.pl[2].left.giapvang, 0);
  assert.equal(x.horses[2][0], 42 - 6);
});

test('vật phẩm: cỏ cho đổ thêm, gió đẩy đi 5 ô, tù và gọi ngựa ra, rương cho 2 món', () => {
  let g = game({}, [10, -1, -1, -1]); put(g, 14, 'co'); go(g, 4);
  assert.equal(g.turn, 0); assert.equal(g.phase, 'roll');
  g = game({}, [10, -1, -1, -1]); put(g, 14, 'gio'); go(g, 4);
  assert.equal(g.horses[0][0], 14 + G.ROAD.dash);
  g = game({}, [10, -1, -1, -1]); put(g, 14, 'tuva'); go(g, 4);
  assert.deepEqual(g.horses[0], [14, 0, -1, -1]);
  g = game({}, [10, 20, 21, 22]); put(g, 14, 'tuva'); go(g, 4);
  assert.equal(g.turn, 0, 'hết ngựa trong chuồng thì được đổ thêm');
  g = game({}, [10, -1, -1, -1]); put(g, 14, 'ruong'); go(g, 4);
  assert.equal(g.fx.find(f => f.why === 'loot').got.length, 2);
});

test('gió đẩy trúng món khác thì nhặt luôn, không bao giờ vượt cửa chuồng', () => {
  const g = game({}, [10, -1, -1, -1]); put(g, 14, 'gio'); put(g, 19, 'dao'); go(g, 4);
  assert.equal(g.pl[0].left.amsat, 1); assert.equal(g.road.items.length, 0);
  const e = game({}, [49, -1, -1, -1]); put(e, 53, 'gio'); go(e, 4);
  assert.equal(e.horses[0][0], G.GATE);
});

test('cổng dịch chuyển: qua cổng cùng màu một lần, đá ngựa địch ở đầu kia, không đè lên ngựa mình', () => {
  const pair = g => { g.road.ev = { k: 'cong', pairs: [[16, 24]], until: 99 }; return g; };
  let g = pair(game({}, [12, -1, -1, -1])); go(g, 4);
  assert.equal(g.horses[0][0], 24); assert.deepEqual(why(g), ['move', 'cong']);
  g = pair(game({}, [20, -1, -1, -1])); go(g, 4);
  assert.equal(g.horses[0][0], 16, 'đi ngược thì lùi');
  g = pair(game({}, [12, -1, -1, -1], [(24 - 28 + 56) % 56, -1, -1, -1])); go(g, 4);
  assert.equal(g.horses[0][0], 24); assert.equal(g.horses[2][0], -1);
  g = pair(game({}, [12, 24, -1, -1])); go(g, 4);
  assert.equal(g.horses[0][0], 16);
});

test('đá lăn: báo trước 2 vòng, đẩy lùi ngựa còn đứng ở góc đó, chừa ô xuất quân và cửa chuồng', () => {
  const g = game({}, [20, 14, 40, -1], [-1, -1, -1, -1]);
  g.road.ev = { k: 'da', q: 1, until: g.round + 1 }; g.fx = [];
  const start = g.round;
  while (g.round === start) { G.applyRoll(g, 5); g.moves = []; G.pass(g); }
  assert.deepEqual(g.horses[0], [15, 14, 40, -1]);
  assert.equal(g.road.ev, null); assert.ok(why(g).includes('roll'));
});

test('ngựa hoang: đá ngựa nó dừng trúng; ai dừng đúng ô nó thì được 3 món', () => {
  const g = game({}, [20, -1, -1, -1], [-1, -1, -1, -1]);
  g.road.ev = { k: 'hoang', cell: 17, until: 99 }; g.fx = []; // rand luôn ra 0 nên nó phóng 3 ô
  const start = g.round;
  while (g.round === start) { G.applyRoll(g, 5); g.moves = []; G.pass(g); }
  assert.equal(g.horses[0][0], -1); assert.equal(g.road.ev.cell, 20);
  const x = game({}, [16, -1, -1, -1]); x.road.ev = { k: 'hoang', cell: 20, until: 99 }; go(x, 4);
  assert.equal(x.road.ev, null); assert.equal(x.fx.find(f => f.why === 'loot').got.length, 3);
});

test('cổ điển, không lõi: không có vật phẩm hay biến cố', () => {
  const g = G.newGame([0, 2], { exit: '16', count: '2', cores: '0', road: '0' }, 0);
  for (let i = 0; i < 400 && !g.over; i++) { G.autoStep(g); assert.ok(!g.fx.some(f => f.road)); }
  assert.equal(G.viewFor(g, 0).road, null);
});

test('lõi vô hạn: có hơn 3 lõi, lõi hết lượt gặp lại thì được nạp thêm chứ không trùng', () => {
  const g = game();
  for (const id of ['than', 'amsat', 'dolai', 'song', 'random']) G.give(g, 0, id);
  assert.equal(g.pl[0].cores.length, 5);
  g.pl[0].left.than = 0; G.give(g, 0, 'than');
  assert.equal(g.pl[0].cores.length, 5); assert.equal(g.pl[0].left.than, CORES.than.uses);
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(G.pickRound), [0, 8, 18, 30, 42, 102]);
});

test('trọn ván với đủ mùa, lõi, vật phẩm, biến cố: không trạng thái nào sai', () => {
  const seen = new Set();
  for (let run = 0; run < 14; run++) {
    const g = G.newGame(run % 2 ? [0, 1, 2, 3] : [0, 2], { exit: '16', count: run % 3 ? '2' : '4', cores: '1', seasons: '1', road: '1' }, 0);
    let n = 0, old = {};
    while (!g.over && ++n < 40000) {
      g.fx = [];
      const wasId = g.season.id;
      if (g.phase === 'pick') { for (const s of G.pending(g)) { assert.equal(g.offer.cards[s].length, 3); G.autoPick(g, s); } } else G.autoStep(g);
      const cells = {};
      for (const s of [0, 1, 2, 3]) g.horses[s]?.forEach(p => { if (p >= 0 && p <= G.GATE) (cells[G.absCell(s, p)] ??= []).push(s); });
      // Chung ô chỉ được phép trong đống lá, trên giường, với ngựa đang ngủ, hoặc khi lá và giường vừa dời đi chỗ khác.
      const free = c => (['thu', 'dong'].includes(g.season.k) && (g.season.cells.includes(+c)
        || cells[c].some(s => g.horses[s].some((p, h) => p >= 0 && G.absCell(s, p) === +c && g.sleep[s][h])))) || g.season.id !== wasId || old[c]?.length > 1;
      for (const [c, l] of Object.entries(cells)) if (l.length > 1) assert.ok(free(c), `hai ngựa chung ô ${c}, mùa ${g.season.k}`);
      old = cells;
      const at = g.road.items.map(i => i.cell);
      assert.equal(new Set(at).size, at.length); assert.ok(!at.some(c => cells[c]), 'ngựa đứng trên đồ chưa nhặt');
      assert.equal(g.road.at.length, 0);
      for (const f of g.fx) if (f.road) { seen.add(f.why === 'event' ? f.k : f.why); for (const k of f.got ?? []) assert.ok(ITEMS[k]); }
      assert.ok(Number.isFinite(fxTime(g.fx)));
      if (n % 40 === 0) for (const s of [-1, 0, 1, 2, 3]) JSON.stringify(G.viewFor(g, s));
    }
    assert.ok(g.over, 'ván phải kết thúc');
  }
  for (const k of [...Object.keys(EVENTS), 'drop', 'loot', 'roll', 'gallop']) assert.ok(seen.has(k), `chưa gặp ${k}`);
});

test('thời lượng: nhiều món rơi cùng lúc tính một lần, mở rương lâu hơn nhặt lẻ', () => {
  const R = times(false).road, gap = times(false).gap, d = { road: 1, why: 'drop' };
  assert.equal(fxTime([d, d, d]), gap + R.drop);
  assert.equal(fxTime([{ road: 1, why: 'loot', got: ['co'] }]), gap + R.loot);
  assert.equal(fxTime([{ road: 1, why: 'loot', got: ['co', 'co'] }]), gap + R.loot + R.more);
  assert.equal(fxTime([{ road: 1, why: 'event', k: 'mua' }, d, d]), gap + R.event + R.drop);
});
