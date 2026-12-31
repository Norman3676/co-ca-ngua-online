import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import * as G from '../game.js';
import { BANK, TOPICS, draw, parseOwn } from '../questions.js';

const rnd = n => Math.floor(Math.random() * n);
function game(h0 = [-1, -1, -1, -1], opts = {}) {
  const g = G.newGame([0, 2], { exit: '16', count: '4', road: '1', quiz: '1', ...opts }, 0, () => 0);
  g.horses[0] = [...h0]; g.road.next = 999; g.quiz.next = 999; g.fx = [];
  return g;
}
const go = (g, n, horse = 0) => { g.fx = []; G.applyRoll(g, n); G.applyMove(g, horse, g.moves.find(x => x.horse === horse).to); };
const ok = g => g.quiz.ask.q.ok, bad = g => (ok(g) + 1) % g.quiz.ask.q.vi.a.length;
const VI = /[à-öø-ýÀ-ÖØ-ÝăĂđĐĩĨũŨơƠưƯẠ-ỹ]/; // không tính các ký hiệu như π, ω
// Tính lại đáp án thẳng từ câu chữ, độc lập với cách sinh câu hỏi.
function solve(text) {
  let m = /^(\d+)% của (\d+)/.exec(text); if (m) return m[1] * m[2] / 100;
  m = /^(\d+) chia (\d+) dư/.exec(text); if (m) return m[1] % m[2];
  m = /^√(\d+)/.exec(text); if (m) return Math.sqrt(m[1]);
  const js = text.replace(' = ?', '').replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').replaceAll('²', '**2').replaceAll('³', '**3');
  assert.match(js, /^[\d +*/-]+$/); return Function(`return ${js}`)();
}

test('ngân hàng câu hỏi: đủ hai thứ tiếng, 4 lựa chọn khác nhau, không câu nào trùng', () => {
  const seen = new Set();
  for (const levels of Object.values(BANK)) for (const list of levels) {
    assert.ok(list.length >= 35);
    for (const [vi, en, a, b = a] of list) {
      assert.ok(!seen.has(vi), vi); seen.add(vi);
      for (const l of [a, b]) { assert.equal(l.length, 4, vi); assert.equal(new Set(l).size, 4, vi); }
      assert.ok(!VI.test(en), en); assert.ok(a === b || !b.some(x => VI.test(x) && !['Brasília'].includes(x)), vi);
    }
  }
  assert.ok(seen.size >= 220);
  assert.ok(!readdirSync(new URL('../public', import.meta.url)).includes('questions.js'), 'trang web không được tải về câu hỏi');
});

test('rút câu: đáp án đúng đi theo khi xáo, không lặp trong ván, tính nhẩm luôn đúng', () => {
  for (const topic of TOPICS) for (const hard of [false, true]) {
    const used = [], seen = [];
    for (let i = 0; i < (topic === 'tinh' ? 1500 : 90); i++) {
      const q = draw({ rand: rnd, topic, used, hard });
      assert.equal(q.vi.a.length, 4); assert.equal(new Set(q.vi.a).size, 4, q.vi.q); assert.ok(q.ok >= 0 && q.ok < 4);
      if (topic === 'kt' && i < 70) { assert.ok(!seen.includes(q.vi.q)); seen.push(q.vi.q); }
      if (q.topic === 'kt' || q.topic === 'anh') { const src = BANK[q.topic][+hard].find(x => x[0] === q.vi.q); assert.equal(q.vi.a[q.ok], src[2][0]); assert.equal(q.en.a[q.ok], (src[3] ?? src[2])[0]); }
      if (q.topic === 'tinh') assert.equal(+q.vi.a[q.ok], solve(q.vi.q), q.vi.q);
      assert.ok(q.sec >= 20 && q.sec <= 50);
    }
  }
});

test('tính nhẩm: mức khó thật sự nhiều chữ số, đáp án nhiễu không loại được bằng chữ số cuối', () => {
  let big = 0, n = 0;
  for (let i = 0; i < 1500; i++) {
    const q = draw({ rand: rnd, topic: 'tinh', used: [], hard: true });
    if (/dư/.test(q.vi.q)) continue;
    n++; big += Math.max(...q.vi.q.match(/\d+/g).map(Number)) >= 100 || /²|³/.test(q.vi.q);
    assert.equal(new Set(q.vi.a.map(x => x.at(-1))).size, 1, `${q.vi.q} ${q.vi.a}`);
  }
  assert.ok(big / n > .8);
});

test('chơi lại trong cùng phòng: chưa hết câu mới thì không gặp lại câu cũ', () => {
  const used = [], seen = new Set();
  for (let game = 0; game < 3; game++) for (let i = 0; i < 22; i++) { const g = G.newGame([0, 2], { exit: '16', count: '2', road: '1', quiz: '1', used }, 0); const q = draw({ rand: rnd, topic: 'kt', used: g.quiz.used, hard: true }).vi.q; assert.ok(!seen.has(q), q); seen.add(q); }
});

test('bộ câu hỏi riêng: mỗi dòng một câu, ngăn bằng | hoặc Tab, dòng hỏng bị bỏ', () => {
  const list = parseOwn('Thủ đô Pháp? | Paris | Rome | Berlin\n\nhỏng\nchỉ có câu | một\n2+2\t4\t5\t22\t3\t1\r\nTrùng | a | a | b');
  assert.deepEqual(list.map(x => [x[0], x[2]]), [['Thủ đô Pháp?', ['Paris', 'Rome', 'Berlin']], ['2+2', ['4', '5', '22', '3']], ['Trùng', ['a', 'b']]]);
  assert.equal(parseOwn(Array(500).fill('q | a | b').join('\n')).length, 200);
  assert.deepEqual(parseOwn(null), []);
  const q = draw({ rand: rnd, topic: 'rieng', own: list, used: [], hard: true });
  assert.equal(q.topic, 'rieng'); assert.ok(['Paris', '4', 'a'].includes(q.vi.a[q.ok]));
});

test('đố cả bàn: cứ 5 vòng, đúng được 1 món, đúng nhanh nhất được 2, sai thì thôi; đáp án không lộ', () => {
  const g = game(); g.quiz.next = 5;
  while (g.phase !== 'quiz') { G.applyRoll(g, 5); g.moves = []; G.pass(g); }
  assert.equal(g.round, 5); assert.equal(g.quiz.ask.kind, 'all'); assert.equal(g.quiz.next, 10);
  assert.throws(() => G.applyRoll(g, 5), 'đang có câu hỏi thì chưa đổ được');
  const v = G.viewFor(g, 0).ask; assert.equal(v.vi.a.length, 4); assert.ok(!('ok' in v) && !JSON.stringify(v).includes('"ok"'));
  assert.equal(G.quizAnswer(g, 0, ok(g), 4000), false);
  assert.throws(() => G.quizAnswer(g, 0, 1)); assert.throws(() => G.quizAnswer(g, 1, 1));
  assert.deepEqual(G.viewFor(g, 2).ask.waiting, [2]); assert.equal(G.viewFor(g, 2).ask.mine, null);
  assert.equal(G.quizAnswer(g, 2, ok(g), 2500), true);
  const r = G.closeQuiz(g);
  assert.deepEqual([r.won[2].length, r.won[0].length, r.answers.find(a => a.first).seat], [2, 1, 2]);
  assert.equal(Object.values(g.pl[2].left).reduce((a, b) => a + b, 0), 2); assert.equal(g.phase, 'roll');
});

test('ô câu hỏi: chọn mức rồi mới có câu; câu khó đúng 2 món, sai lùi 3 ô, hết giờ tính là sai', () => {
  const land = () => { const g = game([10, -1, -1, -1]); g.road.items = [{ id: 1, k: 'hoi', cell: 14 }]; go(g, 4); return g; };
  let g = land();
  assert.deepEqual([g.phase, g.quiz.ask.stage, g.quiz.ask.kind], ['quiz', 'level', 'cell']); assert.equal(G.viewFor(g, 0).ask.vi, undefined);
  assert.throws(() => G.quizLevel(g, 2, true)); G.quizLevel(g, 0, true); G.quizAnswer(g, 0, ok(g));
  assert.equal(G.closeQuiz(g).won[0].length, 2); assert.equal(g.horses[0][0], 14); assert.equal(g.turn, 2);
  g = land(); G.quizLevel(g, 0, true); G.quizAnswer(g, 0, bad(g)); assert.equal(G.closeQuiz(g).moved, 'back'); assert.equal(g.horses[0][0], 11);
  g = land(); G.quizLevel(g, 0, true); G.closeQuiz(g); assert.equal(g.horses[0][0], 11);
  g = land(); G.quizLevel(g, 0, false); G.quizAnswer(g, 0, bad(g)); G.closeQuiz(g); assert.equal(g.horses[0][0], 14, 'câu vừa sai không mất gì');
});

test('mở cửa chuồng: kẹt ở cửa thì được hỏi, đúng thì lên bậc cao nhất đi tới được; 3 vòng mới được hỏi lại', () => {
  let g = game([55, 61, -1, -1]); g.horses[0][2] = 56; G.applyRoll(g, 4); // bậc 1 có ngựa mình chặn: không có nước đi
  assert.equal(g.phase, 'quiz'); assert.equal(g.quiz.ask.kind, 'gate'); G.quizAnswer(g, 0, ok(g)); assert.equal(G.closeQuiz(g).moved, 'up');
  assert.deepEqual(g.horses[0], [55, 61, 57, -1], 'cửa bị chặn thì con trên bậc nhích lên'); assert.equal(g.phase, 'pass');
  G.pass(g); g.turn = 0; g.phase = 'roll'; g.horses[0] = [55, 61, 56, -1]; G.applyRoll(g, 4); assert.equal(g.phase, 'pass', 'vừa hỏi xong thì thôi');
  g = game([55, 61, 60, 59]); G.applyRoll(g, 6); assert.equal(g.phase, 'quiz'); G.quizAnswer(g, 0, ok(g)); G.closeQuiz(g);
  assert.equal(g.horses[0][0], 58); assert.deepEqual(g.rank, [0]); G.pass(g); assert.ok(g.over);
  g = game([55, 61, 60, 59]); G.applyRoll(g, 6); G.quizAnswer(g, 0, bad(g)); G.closeQuiz(g); assert.equal(g.horses[0][0], 55); assert.equal(g.phase, 'pass');
});

test('trọn ván có câu hỏi: ván nào cũng kết thúc, không trạng thái nào sai', () => {
  const kinds = {};
  for (let run = 0; run < 14; run++) {
    const g = G.newGame(run % 2 ? [0, 1, 2, 3] : [0, 2], { exit: '16', count: run % 3 ? '2' : '4', cores: '1', seasons: '1', road: '1', quiz: '1', topic: TOPICS[run % 5] }, 0); let n = 0;
    while (!g.over && ++n < 60000) {
      g.fx = [];
      if (g.phase === 'pick') for (const s of G.pending(g)) G.autoPick(g, s);
      else { if (g.phase === 'quiz') { kinds[g.quiz.ask.kind] = 1; for (const s of [-1, 0, 2]) assert.ok(!JSON.stringify(G.viewFor(g, s)).includes('"ok":')); } G.autoStep(g); }
      for (const s of [0, 1, 2, 3]) { const up = (g.horses[s] ?? []).filter(p => p > G.GATE); assert.equal(new Set(up).size, up.length, 'hai ngựa chung một bậc'); assert.ok(up.every(p => p <= 61)); }
      assert.equal(g.road.at.length, 0);
    }
    assert.ok(g.over, 'ván phải kết thúc');
  }
  assert.deepEqual(Object.keys(kinds).sort(), ['all', 'cell', 'gate']);
});
