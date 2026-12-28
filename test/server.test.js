import test, { before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fxTime, times } from '../public/timing.js';
import { spawn } from 'node:child_process';

let proc, base;
before(async () => {
  proc = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0', PACE: '0', MSG_BURST: '100000' } });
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

test('phòng không tồn tại và đường dẫn lạ', async () => {
  const c = new Client();
  await c.ask({ t: 'join', code: 'KHONG', name: 'x' }, m => m.t === 'gone');
  c.ws.close();
  for (const p of ['/..%2fserver.js', '/%2e%2e/package.json', '/%zz', '/server.js']) {
    assert.equal((await fetch(`http://localhost:${base}${p}`)).status, 404);
  }
});
