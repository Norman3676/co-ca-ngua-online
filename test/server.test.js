import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fxTime, times } from '../public/timing.js';
import { spawn } from 'node:child_process';

let proc, base;
before(async () => {
  proc = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0', PACE: '0', MSG_BURST: '100000', ASK_MS: '400', HAM_TOC: '200' } });
  base = await new Promise(r => proc.stdout.on('data', d => { const m = /localhost:(\d+)/.exec(d); if (m) r(m[1]); }));
});
after(() => proc.kill());

class Client {
  constructor() {
    this.log = []; this.waits = []; this.state = null;
    this.ws = new WebSocket(`ws://localhost:${base}`);
    this.ws.onmessage = e => {
      const m = JSON.parse(e.data);
      this.log.push(m);
      if (m.t === 'state') this.state = m;
      if (m.room?.ask?.seats.includes(m.you) && !this.quiet) this.send({ t: 'ready' });
      if (m.t === 'joined' || m.t === 'token') this.token = m.token;
      this.waits = this.waits.filter(([f, r]) => !f(m) || r(m));
      this.onState?.(m);
    };
    this.open = new Promise(r => { this.ws.onopen = r; });
  }
  send(m) { this.ws.send(JSON.stringify(m)); }
  until(f, ms = 8000) { return new Promise((r, j) => { this.waits.push([f, m => { r(m); return false; }]); setTimeout(() => j(new Error('hết giờ chờ')), ms).unref(); }); }
  async ask(m, f) { await this.open; const p = this.until(f); this.send(m); return p; }
}
const isJoined = m => m.t === 'joined', isState = m => m.t === 'state', isErr = m => m.t === 'error';

async function room(n) {
  const a = new Client();
  const { code } = await a.ask({ t: 'create', name: 'An' }, isJoined);
  const rest = [];
  for (let i = 1; i < n; i++) {
    const c = new Client();
    await c.ask({ t: 'join', code: code.toLowerCase(), name: `Bạn ${i}` }, isState);
    rest.push(c);
  }
  return { code, all: [a, ...rest] };
}

// Tự chơi: chọn lõi, dùng mọi lõi có thể, đi nước cuối trong danh sách.
function autoplay(c) {
  c.onState = m => {
    const g = m.t === 'state' && m.room.game;
    if (!g || g.over || m.you < 0) return;
    if (g.ask) {
      const key = `${g.ask.no}|${g.ask.stage}`;
      if (!g.ask.waiting.includes(m.you) || c.asked === key) return;
      c.asked = key; c.kinds?.add(g.ask.kind);
      return c.send(g.ask.stage === 'level' ? { t: 'level', hard: g.ask.no % 2 === 0 } : { t: 'answer', i: g.ask.no % g.ask.vi.a.length });
    }
    if (g.offer) { if (g.offer.cards && !g.offer.chosen && c.picked !== g.offer.no) c.picked = g.offer.no, c.send({ t: 'pick', id: g.offer.cards[0] }); return; }
    if (g.turn !== m.you) return;
    if (g.phase === 'roll') {
      const u = g.uses.find(x => x.ready);
      if (u) { c.used.add(u.id); return c.send({ t: 'use', id: u.id, n: 6, seat: u.players?.[0], ...u.targets?.[0], mine: u.mine?.[0] }); }
      c.send({ t: 'roll' });
    } else if (g.phase === 'strike') { // lần thì hạ ngay, lần thì bỏ qua
      c.used.add('amsat');
      c.send({ t: 'strike', ...(c.used.size % 2 ? g.strike.targets[0] : {}) });
    } else if (g.phase === 'move') {
      if (g.moves.length === 1 && !g.reroll && !g.parts) return; // máy chủ tự đi
      if (g.moves.length) { const x = g.moves.at(-1); c.send({ t: 'move', horse: x.horse, to: x.to }); }
      else c.send({ t: g.parts ? 'split' : g.reroll ? 'reroll' : 'skip' });
    }
  };
  c.used = new Set();
}

describe('trọn ván', { concurrency: true }, () => { for (const cores of ['1', '0']) test(`4 người chơi trọn ván ${cores === '1' ? 'có lõi' : 'cổ điển'}, mọi máy thấy cùng kết quả`, async () => {
  const { all } = await room(4);
  const done = all.map(c => c.until(m => m.t === 'state' && m.room.game?.over, 25000));
  all.forEach(autoplay);
  all[0].send({ t: 'opts', count: '2', cores });
  all[0].send({ t: 'start' });
  const ends = await Promise.all(done);
  assert.equal(ends[0].room.game.rank.length, 4);
  for (const e of ends) {
    assert.deepEqual(e.room.game.rank, ends[0].room.game.rank);
    assert.deepEqual(e.room.players, ends[0].room.players);
  }
  assert.equal(ends[0].room.players[ends[0].room.game.rank[0]].wins, 1);
  assert.deepEqual(all.flatMap(c => c.log.filter(isErr)), []);
  // Dữ liệu gửi cho đối thủ không bao giờ có danh sách phân thân của người khác.
  for (const c of all) for (const m of c.log) if (m.room?.game?.clones.length) assert.ok(m.room.game.pl[m.you].cores.includes('phanthan') || m.room.game.pl.some(p => p.cores.includes('xoaybai')));
  if (cores === '1') assert.ok(all.some(c => c.used.size));
  all.forEach(c => c.ws.close());
}); });

test('quyền: khách không bắt đầu được, không đi thay lượt người khác, token không bị lộ', async () => {
  const { all: [a, b] } = await room(2);
  await b.ask({ t: 'start' }, isErr);
  await b.ask({ t: 'remove', seat: 0 }, isErr);
  await b.ask({ t: 'sit', seat: 0 }, isErr);
  await b.ask({ t: 'sit', seat: 99 }, isErr);
  await b.ask({ t: 'roll' }, isErr);
  b.send({ t: 'constructor' }); b.ws.send('{hỏng'); b.ws.send('null');
  await b.ask({ t: 'sit', seat: 3 }, m => isState(m) && m.you === 3);
  assert.ok(!JSON.stringify(b.log).includes(a.token));
  a.ws.close(); b.ws.close();
});

test('rớt mạng vào lại đúng ghế; người thứ 5 thành người xem; chủ phòng được thay tạm', async () => {
  const { code, all } = await room(4);
  const w = new Client();
  await w.ask({ t: 'join', code, name: 'Xem' }, isState);
  assert.equal(w.state.you, -1);
  const seat = all[0].state.you, token = all[0].token;
  const swap = all[1].until(m => isState(m) && m.room.host !== seat);
  all[0].ws.close();
  assert.equal((await swap).room.players[seat].online, false);
  const back = new Client();
  await back.ask({ t: 'join', code, name: 'x', token }, isState);
  assert.equal(back.state.you, seat);
  assert.equal(back.state.room.host, seat);
  assert.equal(back.state.room.players[seat].name, 'An');
  [...all, w, back].forEach(c => c.ws.close());
});

test('tốc độ ván: chủ phòng đổi được ở phòng chờ, giá trị lạ bị bỏ qua, giữa ván thì không', async () => {
  const { all: [a, b] } = await room(2);
  await a.ask({ t: 'opts', speed: '2' }, m => isState(m) && m.room.opts.speed === '2');
  // Gửi giá trị lạ kèm một thay đổi hợp lệ để biết chắc máy chủ đã xử lý xong.
  const odd = await a.ask({ t: 'opts', speed: '99', count: '2' }, m => isState(m) && m.room.opts.count === '2');
  assert.equal(odd.room.opts.speed, '2');
  assert.ok(isErr(await b.ask({ t: 'opts', speed: '1' }, isErr)));
  await a.ask({ t: 'start' }, m => m.ev?.type === 'start');
  assert.ok(isErr(await a.ask({ t: 'opts', speed: '1' }, isErr)));
  a.ws.close(); b.ws.close();
});

test('nhanh chỉ rút xúc xắc và bước nhảy, cảnh đá ngựa giữ nguyên', () => {
  const walk = [{ seat: 0, from: 0, to: 5, why: 'move' }], kick = { seat: 1, from: 9, to: -1, why: 'kick' };
  assert.ok(fxTime(walk, {}, true) < fxTime(walk, {}) * .65);
  const extra = fast => fxTime([{ seat: 0, from: 4, to: 5, why: 'move' }, kick], {}, fast) - times(fast).gap;
  assert.equal(extra(true), extra(false));
  assert.ok(times(true).roll < times(false).roll / 2);
});

test('rời giữa ván thì máy chơi thay', async () => {
  const { all: [a, b] } = await room(2);
  a.send({ t: 'opts', count: '2' });
  autoplay(a);
  await a.ask({ t: 'start' }, m => m.ev?.type === 'start');
  const end = a.until(m => isState(m) && m.room.game?.over, 20000);
  b.send({ t: 'leave' });
  assert.equal((await end).room.players.filter(p => p?.bot).length, 1);
  a.ws.close();
});

test('đàm thoại: danh sách, chuyển lời mời đúng người, rời là hết', async () => {
  const { all: [a, b, c] } = await room(3), other = (await room(1)).all[0];
  const isVoice = n => m => m.t === 'voice' && m.list.length === n, isRtc = m => m.t === 'rtc';
  const va = await a.ask({ t: 'voice', on: true, mic: true }, isVoice(1));
  assert.ok(va.you > 0 && va.ice.length);
  const seen = c.until(isVoice(2));
  const vb = await b.ask({ t: 'voice', on: true, mic: false }, isVoice(2));
  const vc = await seen; // người chưa vào vẫn thấy ai đang nói chuyện, nhưng không có số
  assert.equal(vc.you, 0); assert.equal(vc.ice, undefined);
  assert.deepEqual(vb.list.map(x => [x.name, x.mic]), [['An', true], ['Bạn 1', false]]);
  assert.ok(vb.you > va.you);

  const got = a.until(isRtc), sdp = 'x'.repeat(9000); // lời mời dài hơn tin thường nhiều
  b.send({ t: 'rtc', to: va.you, data: { sdp } });
  assert.deepEqual(await got, { t: 'rtc', from: vb.you, data: { sdp } });
  c.send({ t: 'rtc', to: va.you, data: 1 }); // chưa vào đàm thoại
  other.send({ t: 'voice', on: true }); await other.until(isVoice(1));
  other.send({ t: 'rtc', to: va.you, data: 2 }); // khác phòng
  await a.ask({ t: 'voice', muted: true }, m => m.t === 'voice' && m.list[0].muted);
  assert.equal(a.log.filter(isRtc).length, 1);

  const gone = a.until(isVoice(1)); b.ws.close(); await gone; // rớt mạng cũng là rời đàm thoại
  await a.ask({ t: 'voice', on: false }, isVoice(0));
});

test('hỏi vào đàm thoại trước khi bắt đầu ván', async () => {
  const { all: [a, b, c] } = await room(3), asked = seats => m => m.t === 'state' && !m.room.game && m.room.ask?.seats.length === seats, playing = m => m.t === 'state' && !!m.room.game;
  a.quiet = b.quiet = c.quiet = true;
  await c.ask({ t: 'voice', on: true }, m => m.t === 'voice' && m.you > 0);
  const first = await a.ask({ t: 'start' }, asked(2)); // Bạn 2 đang đàm thoại rồi thì không hỏi
  assert.deepEqual(first.room.ask.seats.toSorted(), [a.state.you, b.state.you].toSorted());
  await a.ask({ t: 'ready' }, asked(1));
  await a.ask({ t: 'start' }, playing); // chủ phòng không chờ nữa

  const two = (await room(2)).all; two.forEach(x => { x.quiet = true; });
  await two[0].ask({ t: 'start' }, asked(2));
  const t = Date.now(); await two[1].until(playing); assert.ok(Date.now() - t > 200); // không ai trả lời: hết giờ là vào ván

  const three = (await room(3)).all; three.forEach(x => { x.quiet = true; });
  await three[0].ask({ t: 'start' }, asked(3));
  three[2].send({ t: 'leave' }); await three[0].until(asked(2)); // rời đi thì thôi hỏi
  three[1].send({ t: 'ready' }); await three[0].ask({ t: 'ready' }, playing);

  const [d] = (await room(1)).all; d.quiet = true; // chơi với máy thì khỏi hỏi
  await d.ask({ t: 'bot', seat: 1 }, isState); d.send({ t: 'start' });
  await d.until(playing); assert.ok(!d.log.some(m => m.room?.ask));
});

test('link mời của phòng đã đóng: mở lại đúng mã, người sau vào chung; mã gõ tay sai thì vẫn báo', async () => {
  const [a, b, c, d] = [new Client(), new Client(), new Client(), new Client()];
  const first = await a.ask({ t: 'join', code: 'zz9aa', name: 'An', open: true }, isJoined);
  assert.equal(first.code, 'ZZ9AA'); assert.equal(first.reopened, true);
  const both = b.open.then(() => b.until(isState));
  const second = await b.ask({ t: 'join', code: 'ZZ9AA', name: 'Bình', open: true }, isJoined);
  await both;
  assert.equal(second.reopened, false);
  assert.deepEqual(b.state.room.players.filter(Boolean).map(p => p.name).sort(), ['An', 'Bình']);
  assert.equal(b.state.room.host, a.state.you, 'người mở lại phòng làm chủ phòng');
  await c.ask({ t: 'join', code: 'QQ9QQ', name: 'x' }, m => m.t === 'gone');
  await d.ask({ t: 'join', code: '<b>', name: 'x', open: true }, m => m.t === 'gone');
  for (const x of [a, b, c, d]) x.ws.close();
});

test('câu hỏi: bộ riêng của chủ phòng, chọn chủ đề, đáp án không bao giờ gửi trước cho người chơi', async () => {
  const { all: [a, b] } = await room(2);
  await a.ask({ t: 'opts', quiz: '1', topic: 'rieng', count: '2' }, m => isState(m) && m.room.opts.topic === 'rieng');
  await a.ask({ t: 'questions', text: 'không đúng dạng' }, isErr);
  await b.ask({ t: 'questions', text: 'x | y | z' }, isErr); // khách không đổi được
  assert.equal((await a.ask({ t: 'questions', text: 'Một? | ĐÚNG | SAI A | SAI B\nHai? | ĐÚNG | SAI C' }, m => isState(m) && m.room.own)).room.own, 2);
  for (const c of [a, b]) { c.used = new Set(); c.kinds = new Set(); }
  const over = [a, b].map(c => c.until(m => isState(m) && m.room.game?.over, 40000));
  autoplay(a); autoplay(b); a.send({ t: 'start' }); await Promise.all(over);
  const asks = a.log.filter(m => m.t === 'state' && m.room.game?.ask?.vi).map(m => m.room.game.ask), done = a.log.filter(m => m.ev?.quiz).map(m => m.ev.quiz);
  assert.ok(asks.length && done.length);
  assert.ok(asks.every(x => ['Một?', 'Hai?'].includes(x.vi.q) && !('ok' in x))); assert.ok(done.every(r => r.q.vi.a[r.q.ok] === 'ĐÚNG'));
  assert.equal((await fetch(`http://localhost:${base}/questions.js`)).status, 404);
  assert.equal((await fetch(`http://localhost:${base}/..%2fquestions.js`)).status, 404);
  for (const c of [a, b]) c.ws.close();
});

test('Hầm thi: cả bàn xuống, không lộ đáp án, rớt mạng vào lại giữa hầm, xong thì ván cờ chạy tiếp', async () => {
  const { code, all: [a, b] } = await room(2);
  await a.ask({ t: 'opts', quiz: '0', count: '4' }, m => isState(m) && m.room.opts.quiz === '0');
  for (const c of [a, b]) c.used = new Set();
  const isHam = k => m => m.t === 'ham' && m.k === k, shown = b.until(isHam('vao'), 30000), fight = a.until(isHam('s'), 30000), done = a.until(m => m.ev?.ham, 40000);
  autoplay(a); autoplay(b); a.send({ t: 'start' });
  const vao = await shown; assert.equal(vao.you, b.state.you + 1); assert.equal(vao.nguoi.length, 2); await fight;
  a.send({ t: 'ham', k: 'di', x: 1e9, y: 'x', p: 0 }); a.send({ t: 'ham', k: 'chon', id: 1, s: '<b>' }); a.send({ t: 'ham', k: 'khong-co' }); // tin lạ không làm sập trận
  const { ev } = await done; assert.ok([true, false].includes(ev.ham.thang)); assert.equal(ev.ham.people.length, 2); assert.equal(ev.ham.tang, 1);
  assert.ok(a.log.filter(isHam('bang')).every(m => m.de.every(d => !('dung' in d) && d.en.chon.length === d.chon.length)));
  assert.notEqual(a.state.room.game.phase, 'ham');
  const again = b.until(isHam('vao'), 30000).catch(() => null); if (!a.state.room.game.over) await Promise.race([again, a.until(m => isState(m) && m.room.game?.over, 30000)]);
  if (a.state.room.game.phase === 'ham') { const c = new Client(); b.ws.close(); const back = c.open.then(() => c.until(isHam('vao'), 3000)).catch(() => null); await c.ask({ t: 'join', code, name: 'B', token: b.token }, isJoined); const m = await back; if (m) assert.equal(m.nguoi.length, 2); c.ws.close(); }
  for (const c of [a, b]) c.ws.close();
});

test('phòng không tồn tại và đường dẫn lạ', async () => {
  const c = new Client();
  await c.ask({ t: 'join', code: 'KHONG', name: 'x' }, m => m.t === 'gone');
  c.ws.close();
  for (const p of ['/..%2fserver.js', '/%2e%2e/package.json', '/%zz', '/server.js']) {
    assert.equal((await fetch(`http://localhost:${base}${p}`)).status, 404);
  }
});
