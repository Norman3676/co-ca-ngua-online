import test from 'node:test';
import assert from 'node:assert/strict';
import { Tran, GIO } from '../hamthi/tran.js';
import { KHO, LOAI, NGAN } from '../hamthi/cauhoi.js';
import { DO, T, W, DAY, TREN } from '../public/hamthi/chung.js';
import * as G from '../game.js';

const nguoi = (n, more = {}) => Array.from({ length: n }, (_, i) => ({ id: i + 1, ten: 'N' + (i + 1), ...more }));
const chay = (t, s) => { for (let i = 0; i < s * 50 && !t.het; i++) t.buoc(.02); };
const vaoPhong = (n, loai = 'boss', more) => { const t = new Tran(nguoi(n, more), { loai, tang: loai === 'boss' ? 2 : 1 }); t.vao(t.dich); chay(t, 2.5); return t; };
const VI = /[à-öø-ýÀ-ÖØ-ÝăĂđĐĩĨũŨơƠưƯẠ-ỹ]/;

test('câu hỏi: 4 lựa chọn khác nhau, có đáp án đúng, bản tiếng Anh cùng thứ tự', () => {
  for (const l of [1, 2, 3]) for (const m of ['toan', 'iq', 'kt', 'anh']) for (let i = 0; i < 250; i++) {
    const c = LOAI[m](l, []); assert.equal(new Set(c.chon).size, 4, JSON.stringify(c)); assert.ok(c.chon.includes(c.dung)); assert.ok(!/undefined|NaN/.test(JSON.stringify(c)));
    assert.equal(c.en.chon.length, 4); assert.equal(new Set(c.en.chon).size, 4); assert.ok(!VI.test(c.en.q.replaceAll('÷', '')), c.en.q);
  }
  assert.equal(new Set(KHO.map(k => k[1])).size, KHO.length); assert.ok(NGAN.kt.length > 25 && NGAN.anh.length > 25);
});

test('chọn đồ: mỗi người một món, chần chừ thì hầm chọn hộ, xong thì tự sang phòng đánh', () => {
  for (const n of [1, 2, 3, 4]) {
    const t = new Tran(nguoi(n), { loai: 'quai' }); assert.ok(t.be.length > n && t.be.every(o => o.x > T + 30 && o.x < W - T - 30));
    const first = t.be[0]; Object.assign(t.nguoi[0], { x: first.x, y: first.y }); chay(t, .7); assert.deepEqual(t.nguoi[0].do, [first.id]);
    chay(t, GIO.do + 1.5); assert.ok(t.nguoi.every(p => p.do.length === 1)); assert.equal(t.loai, 'quai'); assert.ok(t.quai.length >= 4);
  }
  const t = new Tran([{ id: 1, ten: 'A', do: ['tim', 'but'] }], { loai: 'boss', tang: 2 }); assert.equal(t.nguoi[0].toida, 5); assert.ok(t.nguoi[0].dmg > 1.3, 'đồ tầng trước còn nguyên');
});

test('đáp án đúng không gửi xuống máy người chơi', () => { const t = vaoPhong(2); assert.ok(t.de.length); assert.ok(t.bang().every(d => !('dung' in d))); assert.ok(!JSON.stringify(t.chup()).includes('"dung":"')); });

test('đòn đôi khi hai người cùng đúng, một người trả lời liền hai câu thì đòn nhẹ đi', () => {
  let t = vaoPhong(2), m = t.boss.mau, [a, b] = t.de; t.chon(1, a.id, a.dung); t.chon(2, b.id, b.dung); chay(t, .5); assert.ok(Math.abs(m - t.boss.mau - 39) < .01);
  t = vaoPhong(2); m = t.boss.mau; [a, b] = t.de; t.chon(1, a.id, a.dung); t.chon(1, b.id, b.dung); chay(t, .5); assert.ok(Math.abs(m - t.boss.mau - 19.5) < .01);
});

test('gục thì bạn đứng cạnh giải câu cứu; cả bàn gục là thua, hết giờ cũng thua', () => {
  const t = vaoPhong(3), [a, b, c] = t.nguoi, ha = p => { while (!p.guc) { p.mien = 0; t.trung(p.id); } }; ha(a); Object.assign(a, { x: 200, y: 300 }); Object.assign(c, { x: 800, y: 480 }); Object.assign(b, { x: 240, y: 300 }); chay(t, .1);
  const d = t.de.find(d => d.cuu === 1); assert.ok(d); t.chon(3, d.id, d.dung); assert.ok(a.guc, 'đứng xa thì không cứu được'); t.chon(2, d.id, d.dung); assert.ok(!a.guc); assert.equal(b.cuu, 1);
  ha(a); ha(b); assert.equal(t.het, null); ha(c); assert.equal(t.het.thang, false);
  const s = vaoPhong(1); for (let i = 0; i < 90 * 50 && !s.het; i++) { s.nguoi[0].mien = 9; s.buoc(.02); } assert.equal(s.het.thang, false); assert.ok(s.het.giay <= GIO.boss + 5);
});

test('máy cùng xuống: trận nào cũng kết thúc đúng giờ, không ai chạy ra ngoài tường', () => {
  for (const loai of ['quai', 'boss']) for (const n of [1, 2, 3, 4]) for (let i = 0; i < 4; i++) {
    const t = new Tran(nguoi(n, { may: true }), { loai, tang: loai === 'boss' ? 2 : 1 }); let s = 0;
    while (!t.het && s < 120) { t.buoc(.025); s += .025; for (const p of t.nguoi) assert.ok(p.x >= T && p.x <= W - T && p.y >= TREN(t.loai) && p.y <= DAY, `${p.x} ${p.y}`); JSON.stringify(t.chup()); }
    assert.ok(t.het, 'phải kết thúc'); assert.ok(t.het.giay <= GIO[loai] + GIO.do + 5); assert.equal(t.het.nguoi.length, n);
  }
});

test('vật phẩm nào dưới hầm cũng dùng được', () => { for (const k in DO) { const t = new Tran([{ id: 1, ten: 'A', do: [k] }], {}); assert.deepEqual(t.nguoi[0].do, [k]); } });

// ---------- Nối với bàn cờ ----------
const ban = () => {
  const g = G.newGame([0, 1, 2], { exit: '16', count: '4', road: '1', ham: '1' }, 0, () => 0); g.road.next = 999; g.road.items = [];
  g.horses[0] = [20, 40, -1, -1]; g.horses[1] = [-1, 3, -1, -1]; g.horses[2] = [-1, -1, -1, 58];
  g.round = G.HAM.first - 1; g.turn = 2; G.applyRoll(g, 5); g.moves = []; g.fx = []; G.pass(g); return g;
};
test('bàn cờ: tới hẹn thì cả bàn xuống hầm, đang ở hầm thì không đổ xúc xắc được', () => {
  const g = ban(); assert.equal(g.phase, 'ham'); assert.deepEqual(g.ham.on, { seats: [0, 1, 2], tang: 1, loai: 'quai' }); assert.equal(g.ham.next, G.HAM.first + G.HAM.every);
  assert.throws(() => G.applyRoll(g, 6)); assert.equal(G.viewFor(g, 0).ham.on.tang, 1);
});
test('thắng: ai có công được vật phẩm, giỏi nhất thêm một, không trả lời câu nào thì không có', () => {
  const g = ban(), r = G.closeHam(g, { thang: true, people: [{ seat: 0, diem: 30, dung: 3, do: ['but'] }, { seat: 1, diem: 50, dung: 5, do: [] }, { seat: 2, diem: 0, dung: 0, do: ['tim'] }] });
  assert.deepEqual([r.best, r.won[1].length, r.won[0].length, r.won[2]], [1, 2, 1, undefined]); assert.equal(g.phase, 'roll'); assert.deepEqual(g.ham.do[2], ['tim']); assert.ok(Object.keys(g.pl[1].left).length);
});
test('thua: ngựa dẫn đầu của từng người lùi 6 ô, trong chuồng và trên bậc thì không sao', () => {
  const g = ban(), r = G.closeHam(g, { thang: false, people: [0, 1, 2].map(seat => ({ seat, diem: 0, dung: 0 })) });
  assert.deepEqual(g.horses[0], [20, 34, -1, -1]); assert.deepEqual(g.horses[1], [-1, 0, -1, -1]); assert.deepEqual(g.horses[2], [-1, -1, -1, 58]); assert.deepEqual(r.back, [0, 1]); assert.deepEqual(r.won, {});
  assert.throws(() => G.closeHam(g, { thang: true, people: [] }));
});
