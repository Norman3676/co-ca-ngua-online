// Máy chủ cờ cá ngựa: phục vụ trang web và giữ trạng thái các phòng.
// Mọi luật và xúc xắc đều nằm ở đây; trình duyệt chỉ gửi "tôi đổ", "tôi đi con này".
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import { randomInt, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import * as G from './game.js';
import { T, times, fxTime } from './public/timing.js';
import { TOPICS, parseOwn } from './questions.js';
import { Tran } from './hamthi/tran.js';
import { ngan } from './hamthi/cauhoi.js';
import { W as HAM_W, H as HAM_H } from './public/hamthi/chung.js';

const PORT = Number(process.env.PORT ?? 3000);
const PACE = Number(process.env.PACE ?? 1); // <1 để phần tự động chạy nhanh khi kiểm thử
const MSG_BURST = Number(process.env.MSG_BURST ?? 30); // chống spam: số tin gửi dồn tối đa
// Máy chủ giúp hai người nối với nhau khi đàm thoại: STUN tìm đường nối thẳng, TURN trung chuyển khi mạng chặn nối thẳng.
// Có tài khoản TURN thì đặt TURN_USERNAME và TURN_PASSWORD; muốn tự khai báo cả danh sách thì đặt ICE_SERVERS (JSON).
const ICE = (() => {
  try { if (process.env.ICE_SERVERS) return JSON.parse(process.env.ICE_SERVERS); } catch { console.error('ICE_SERVERS không phải JSON hợp lệ, dùng mặc định.'); }
  const env = k => (process.env[k] ?? '').trim(); // chép từ trang web hay dính khoảng trắng
  const list = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  const host = env('TURN_HOST') || 'global.relay.metered.ca', username = env('TURN_USERNAME'), credential = env('TURN_PASSWORD');
  if (username && credential) list.push({ urls: [`turn:${host}:80`, `turn:${host}:80?transport=tcp`, `turn:${host}:443`, `turns:${host}:443?transport=tcp`], username, credential });
  return list;
})();
const MAX_VOICE = 6; // mỗi người nối thẳng với mọi người còn lại, đông quá thì nặng mạng
const RTC_BURST = 150; // tin kết nối đàm thoại có hạn mức riêng, để không làm nghẽn nước đi
const HAM_BURST = 80; // vị trí dưới Hầm thi gửi tới 20 lần mỗi giây
let voiceNo = 0;
const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');

const TURN_MS = 30_000;       // thời gian nghĩ của người chơi
const STRIKE_MS = 12_000;     // thời gian quyết định Ám sát ngay khi áp sát
const PICK_MS = 45_000;       // thời gian chọn lõi
const LEVEL_MS = 10_000;      // thời gian chọn câu vừa hay câu khó
const AWAY_MS = 6_000;        // người chơi rớt mạng: máy đi hộ sau từng này
const LOBBY_KEEP_MS = 180_000; // giữ ghế ở phòng chờ khi khách tạm thoát ra
const ROOM_KEEP_MS = 30 * 60_000; // giữ phòng khi không còn ai
const ASK_MS = Number(process.env.ASK_MS ?? 15_000); // chờ mọi người trả lời có vào đàm thoại không, rồi mới vào ván
const MAX_ROOMS = 500;
const HAM_DOC = 7;            // giây để đọc luật trước khi vào hầm
const HAM_TOC = Number(process.env.HAM_TOC ?? 1); // >1 để trận dưới hầm chạy nhanh khi kiểm thử
const HAM_MON = { kt: ['kt'], tinh: ['toan', 'iq'], anh: ['anh'] }; // chủ đề câu hỏi của phòng dùng luôn cho hầm
const quizMs = g => (g.quiz.ask.stage === 'level' ? LEVEL_MS : g.quiz.ask.q.sec * 1000); // tính nhẩm được nhiều giờ hơn câu kiến thức
const SEAT_ORDER = [0, 2, 1, 3];
const BOT_NAMES = ['Máy Xích Thố', 'Máy Bạch Mã', 'Máy Ô Truy', 'Máy Đích Lư'];
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// ---------- Trang web tĩnh ----------
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const squeeze = promisify(gzip), zipped = new Map(); // thư viện 3D nặng gần 600 KB: nén một lần, dùng lại
const server = http.createServer(async (req, res) => {
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { name = null; }
  if (name === '/healthz') return res.end('ok');
  if (name === '/') name = '/index.html';
  const file = name && path.join(PUBLIC, name);
  if (!file || !file.startsWith(PUBLIC + path.sep) || !['GET', 'HEAD'].includes(req.method)) {
    return res.writeHead(404).end();
  }
  try {
    let body = await readFile(file);
    const vendor = name.startsWith('/vendor/'), zip = /\bgzip\b/.test(req.headers['accept-encoding'] ?? '') && body.length > 1024;
    if (zip && vendor) { if (!zipped.has(file)) zipped.set(file, await squeeze(body)); body = zipped.get(file); }
    else if (zip) body = await squeeze(body);
    res.writeHead(200, {
      ...(zip && { 'content-encoding': 'gzip' }),
      vary: 'accept-encoding',
      'content-type': `${TYPES[path.extname(file)] ?? 'application/octet-stream'}; charset=utf-8`,
      'cache-control': vendor ? 'public, max-age=31536000, immutable' : 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Không tìm thấy');
  }
});

// ---------- Phòng ----------
const rooms = new Map();
const clean = (v, max) => String(v ?? '').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };

class Room {
  constructor(code) {
    this.code = code;
    this.own = []; // bộ câu hỏi chủ phòng dán vào
    this.used = []; // câu đã hỏi trong phòng này: chơi lại ván nữa cũng không gặp lại ngay
    this.ham = null; // trận Hầm thi đang chạy
    this.seats = [null, null, null, null]; // {token, name, bot, ws, wins, goneTimer}
    this.watchers = new Set();
    this.host = null; // token của chủ phòng
    this.opts = { exit: '16', count: '4', cores: '1', speed: '1', seasons: '1', quiz: '1', topic: 'all', ham: '1' }; // seasons luôn bật: trận nào cũng có bốn mùa luân phiên
    this.game = null;
    this.chat = [];
    this.timer = null;
    this.deadline = 0;
    this.lastFirst = -1;
    this.ask = null; // {wait: những người chưa trả lời, until, timer}
  }

  sockets() { return [...this.seats.filter(p => p?.ws).map(p => p.ws), ...this.watchers]; }
  get fast() { return this.opts.speed === '2'; }
  playing() { return !!this.game && !this.game.over; }

  // Chủ phòng vắng mặt thì người đang online đầu tiên tạm thay.
  hostSeat() {
    const own = this.seats.findIndex(p => p?.ws && p.token === this.host);
    return own >= 0 ? own : this.seats.findIndex(p => p?.ws);
  }

  view(seat) {
    const g = this.game;
    return {
      code: this.code,
      opts: this.opts,
      own: this.own.length,
      host: this.hostSeat(),
      watchers: this.watchers.size,
      ask: this.ask && { seats: [0, 1, 2, 3].filter(s => this.ask.wait.has(this.seats[s])), left: Math.max(0, this.ask.until - Date.now()) },
      players: this.seats.map(p => p && { name: p.name, bot: p.bot, online: p.bot || !!p.ws, wins: p.wins }),
      game: g && G.viewFor(g, seat),
      left: this.deadline ? Math.max(0, this.deadline - Date.now()) : 0,
      total: g?.phase === 'quiz' ? quizMs(g) : g?.phase === 'pick' ? PICK_MS : g?.phase === 'strike' ? STRIKE_MS : TURN_MS,
    };
  }

  push(ev = null) {
    // Mỗi người nhận góc nhìn riêng, để phân thân không lộ qua dữ liệu.
    for (const ws of this.sockets()) send(ws, { t: 'state', ev, you: ws.seat, room: this.view(ws.seat) });
  }

  say(name, text, seat) {
    const m = { name, text, seat };
    this.chat.push(m);
    if (this.chat.length > 40) this.chat.shift();
    for (const ws of this.sockets()) send(ws, { t: 'chat', m });
  }

  // Ai đang trong đàm thoại. ws.voice là số của lần vào này, 0 là không tham gia.
  callers() { return this.sockets().filter(ws => ws.voice); }
  tellVoice(only = null, more = {}) {
    const list = this.callers().map(ws => ({ id: ws.voice, seat: ws.seat, name: this.seats[ws.seat]?.name ?? ws.name, mic: ws.mic, muted: ws.muted }));
    for (const ws of only ? [only] : this.sockets()) send(ws, { t: 'voice', list, you: ws.voice, ...(ws.voice && { ice: ICE }), ...more });
  }

  // Hẹn giờ cho hành động tự động kế tiếp. busy = thời gian hoạt ảnh đang chạy ở máy khách.
  arm(busy = 0) {
    clearTimeout(this.timer);
    this.deadline = 0;
    if (!this.playing() || !this.sockets().length) return; // không ai xem thì tạm dừng
    if (this.game.phase === 'ham') return; // trận dưới hầm tự chạy theo nhịp riêng (tickHam)
    const g = this.game, p = this.seats[g.turn];
    let wait;
    if (g.phase === 'pick') {
      if (this.offer !== g.offer || this.pickUntil < Date.now()) { this.offer = g.offer; this.pickUntil = Date.now() + busy + PICK_MS; }
      this.deadline = this.pickUntil;
      wait = this.pickUntil - Date.now() - busy;
    } else if (g.phase === 'quiz') {
      const a = g.quiz.ask, key = `${a.no}|${a.stage}`;
      if (this.quizKey !== key) { this.quizKey = key; this.quizFrom = Date.now() + busy; } // người khác vừa trả lời thì đồng hồ vẫn chạy tiếp
      if (this.answering().length) { this.deadline = this.quizFrom + quizMs(g); wait = Math.max(0, this.deadline - Date.now() - busy); }
      else wait = a.kind === 'all' ? 600 : a.stage === 'level' ? 1200 : 3500; // máy trả lời: đủ lâu để mọi người đọc câu hỏi
    } else if (g.phase === 'pass') wait = this.fast ? 400 : 700;
    else if (g.phase === 'move' && g.moves.length === 1 && !G.canReroll(g) && !G.splitParts(g)) wait = this.fast ? 200 : 450;
    else if (p.bot) wait = this.fast ? 300 : 600;
    else if (!p.ws) wait = AWAY_MS;
    else {
      wait = g.phase === 'strike' ? STRIKE_MS : TURN_MS;
      this.deadline = Date.now() + busy + wait;
    }
    // Thời gian nghĩ của người chơi (có deadline) không bị tua nhanh.
    this.timer = setTimeout(() => {
      // Lỗi ở một phòng không được làm sập các phòng khác.
      try { this.auto(); } catch (e) { console.error(`Phòng ${this.code}:`, e); }
    }, (busy + wait) * (this.deadline ? 1 : PACE));
  }

  // Những người đang online còn phải trả lời. Hết người thì chấm luôn: máy trả lời lúc chấm, ai vắng mặt thì bỏ trống.
  answering() { return G.quizPending(this.game).filter(s => this.seats[s].ws); }
  closeQuiz() {
    const a = this.game.quiz.ask;
    this.commit({ type: 'quiz', quiz: G.closeQuiz(this.game, a.seats.filter(s => this.seats[s].bot)) }, T.quiz);
  }

  // Máy chọn lõi ngay; người vắng mặt thì chờ những người đang online chọn xong.
  settlePicks() {
    const g = this.game;
    if (g.phase !== 'pick') return null;
    let picks = null;
    for (const s of G.pending(g)) if (this.seats[s].bot) picks = G.autoPick(g, s);
    if (!picks && !G.pending(g).some(s => this.seats[s].ws)) for (const s of G.pending(g)) picks = G.autoPick(g, s);
    return picks;
  }

  // Sau mỗi hành động: chốt thứ hạng, hẹn giờ và gửi diễn biến cho mọi người.
  commit(ev, busy = 0) {
    const g = this.game;
    // Chỉ còn máy chơi với nhau thì chốt thứ hạng luôn.
    if (!g.over && ![0, 1, 2, 3].some(s => g.horses[s] && !g.rank.includes(s) && !this.seats[s].bot)) G.finishNow(g);
    if (g.over) this.seats[g.rank[0]].wins++;
    ev.picks = this.settlePicks() ?? ev.picks;
    busy += fxTime(g.fx, ev, this.fast) + (ev.type === 'roll' && g.slip ? T.slip : 0);
    if (ev.type !== 'start' && g.season?.id !== this.season) busy += T.season; // cảnh chuyển mùa
    this.season = g.season?.id;
    this.arm(busy);
    this.push(ev);
    g.fx = [];
    if (g.phase !== 'ham') this.ham = null; else if (!this.ham) this.openHam(busy);
  }

  // ---------- Hầm thi: cả bàn xuống đánh một trận ngắn, máy chủ chạy 25 nhịp mỗi giây ----------
  openHam(busy) {
    const { seats, loai, tang } = this.game.ham.on, topic = this.opts.quiz === '1' ? this.opts.topic : 'all', rieng = topic === 'rieng' ? ngan(this.own, 60, 22) : null;
    const nguoi = seats.map(s => ({ id: s + 1, ten: this.seats[s].name, may: this.seats[s].bot, mat: !this.seats[s].bot && !this.seats[s].ws, do: this.game.ham.do[s] }));
    this.ham = { tran: new Tran(nguoi, { loai, tang, mon: HAM_MON[topic], rieng }), wait: busy / 1000 + HAM_DOC, shown: false, bang: -1, end: null };
  }
  tellHam(m) { const s = JSON.stringify({ t: 'ham', ...m }); for (const ws of this.sockets()) if (ws.readyState === 1) ws.send(s); }
  showHam(ws) {
    const { tran, wait } = this.ham, me = tran.nguoi.find(p => p.id === ws.seat + 1);
    send(ws, { t: 'ham', k: 'vao', you: me ? me.id : 0, doc: Math.max(0, wait), loai: this.game.ham.on.loai, tang: tran.tang, phong: tran.phong, nguoi: tran.nguoi.map(p => ({ id: p.id, ten: p.ten, do: p.do })), x: me?.x, y: me?.y });
    send(ws, { t: 'ham', k: 'bang', de: tran.bang() });
  }
  tickHam(dt) {
    const h = this.ham, t = h.tran;
    if (!this.sockets().length) return;
    if (h.wait > 0) {
      h.wait -= dt;
      if (!h.shown && h.wait <= HAM_DOC) { h.shown = true; for (const ws of this.sockets()) this.showHam(ws); }
      return;
    }
    if (h.end !== null) { if ((h.end -= dt) <= 0) this.closeHam(); return; }
    for (let left = dt; left > 0 && !t.het; left -= .025) t.buoc(Math.min(.025, left));
    if (h.bang !== t.soBang) { h.bang = t.soBang; this.tellHam({ k: 'bang', de: t.bang() }); }
    this.tellHam(t.chup());
    if (t.het) { h.end = t.het.thang && t.boss ? 2 : 1.2; this.tellHam({ k: 'het' }); } // để kịp thấy Xe đổ
  }
  closeHam() {
    const { het } = this.ham.tran;
    this.ham = null;
    this.commit({ type: 'ham', ham: G.closeHam(this.game, { thang: het.thang, people: het.nguoi.map(({ id, ...p }) => ({ seat: id - 1, ...p })) }) }, T.ham);
  }

  // Hành động tự động: máy chơi, hết giờ, hoặc chỉ có một nước đi.
  auto() {
    const g = this.game;
    if (!this.playing()) return;
    if (g.phase === 'pick') {
      let picks;
      for (const s of G.pending(g)) picks = G.autoPick(g, s);
      return this.commit({ type: 'cores', picks }, T.win + T.reveal + 150);
    }
    if (g.phase === 'quiz') {
      const a = g.quiz.ask, s = a.seats[0];
      if (a.stage === 'answer') return this.closeQuiz();
      G.quizLevel(g, s, this.seats[s].bot && Math.random() < .5); // hết giờ mà chưa chọn thì cho câu vừa
      return this.commit({ type: 'level' });
    }
    const seat = g.turn, fly = g.fly;
    const [type, id] = G.autoStep(g, this.seats[seat].bot).split(':');
    if (type === 'use') this.afterUse(seat, id, g.turn);
    else this.afterStep(type, seat, id, fly);
  }

  afterStep(type, seat, id, fly = false) {
    const g = this.game, t = times(this.fast);
    this.commit({ type, seat, id, fly, dice: type === 'roll' ? g.dice : undefined }, type === 'roll' ? t.roll + t.rest + 100 : this.fast ? 60 : 150);
  }

  afterUse(seat, id, target) {
    if (id === 'xoaybai') { // đổi màu cờ: hai người đổi ghế cho nhau
      [this.seats[seat], this.seats[target]] = [this.seats[target], this.seats[seat]];
      for (const s of [seat, target]) if (this.seats[s].ws) this.seats[s].ws.seat = s;
      this.tellVoice();
    }
    this.commit({ type: 'use', seat, id, target }, 900);
  }

  start() {
    const active = [0, 1, 2, 3].filter(s => this.seats[s]);
    if (active.length < 2) throw new Error('Cần ít nhất 2 người, hoặc thêm máy vào chơi cùng');
    // Người đi đầu luân phiên qua từng ván.
    const first = active.find(s => s > this.lastFirst) ?? active[0];
    this.lastFirst = first;
    this.game = G.newGame(active, { ...this.opts, road: this.opts.cores, quiz: this.opts.cores === '1' ? this.opts.quiz : '0', ham: this.opts.cores === '1' ? this.opts.ham : '0', own: this.own, used: this.used }, first); // chơi cổ điển thì không có vật phẩm, biến cố và câu hỏi
    this.commit({ type: 'start' }, 300 + T.d4 + T.season); // tung xúc xắc tứ diện rồi mùa mới tới
  }

  // Trước khi vào ván, hỏi những ai chưa vào đàm thoại (mỗi người một lần). Trả về false nếu không cần hỏi.
  askVoice() {
    const here = this.seats.filter(p => p?.ws), wait = here.filter(p => !p.ws.voice && !p.asked);
    if (here.length < 2 || !wait.length) return false;
    for (const p of wait) p.asked = true;
    this.ask = { wait: new Set(wait), until: Date.now() + ASK_MS, timer: setTimeout(() => this.begin(), ASK_MS) };
    this.push();
    return true;
  }
  answer(p) {
    if (!this.ask?.wait.delete(p)) return;
    if (this.ask.wait.size) this.push(); else this.begin();
  }
  stopAsking() { clearTimeout(this.ask?.timer); this.ask = null; }
  begin() {
    this.stopAsking();
    try { this.start(); } catch { this.push(); } // có người vừa rời, không đủ người nữa
  }

  toLobby() {
    this.game = null; this.ham = null;
    for (let s = 0; s < 4; s++) if (this.seats[s] && !this.seats[s].bot && !this.seats[s].ws) this.seats[s] = null;
    this.arm();
    this.push();
  }

  freeSeat() { return SEAT_ORDER.find(s => !this.seats[s]) ?? -1; }

  attach(ws, seat) {
    const p = this.seats[seat];
    if (p.ws && p.ws !== ws) {
      const old = p.ws;
      old.room = null;
      send(old, { t: 'bye', msg: 'Bạn đã mở phòng này ở một tab khác.' });
      old.close();
    }
    clearTimeout(p.goneTimer);
    p.ws = ws;
    ws.room = this;
    ws.seat = seat;
    clearTimeout(this.emptyTimer);
  }

  join(ws, name, token, sameTab, reopened = false) {
    let seat = token ? this.seats.findIndex(p => p && !p.bot && p.token === token) : -1;
    // Tab thứ hai trên cùng trình duyệt ở phòng chờ được tính là người chơi khác.
    if (seat >= 0 && this.seats[seat].ws && !sameTab && !this.playing()) seat = -1;
    if (seat < 0 && !this.game) {
      seat = this.freeSeat();
      if (seat >= 0) this.seats[seat] = { token: randomUUID(), name, bot: false, ws: null, wins: 0 };
    }
    if (seat >= 0) {
      this.attach(ws, seat);
      this.host ??= this.seats[seat].token;
    } else {
      this.watchers.add(ws);
      ws.room = this;
      ws.seat = -1;
      ws.name = name;
      clearTimeout(this.emptyTimer);
    }
    send(ws, { t: 'joined', code: this.code, token: this.seats[seat]?.token ?? null, chat: this.chat, lan: ws.lan, reopened });
    this.tellVoice();
    if (this.ham) { const p = this.ham.tran.nguoi.find(p => p.id === seat + 1); if (p) p.mat = false; if (this.ham.shown) this.showHam(ws); }
    // Chỉ hẹn giờ lại khi cần: lượt của chính người này, hoặc ván đang tạm dừng.
    if (this.playing() && (this.game.turn === seat || this.sockets().length === 1)) this.arm();
    this.push();
  }

  // Mất kết nối (left=false) hoặc bấm rời phòng (left=true).
  drop(ws, left) {
    ws.room = null;
    ws.voice = 0;
    const seat = this.seats.findIndex(p => p?.ws === ws), gone = this.seats[seat];
    if (seat < 0) this.watchers.delete(ws);
    else this.seats[seat].ws = null;
    this.tellVoice();
    if (seat >= 0) {
      const p = this.seats[seat];
      if (this.playing()) {
        if (left) p.bot = true; // máy chơi tiếp thay
        const diver = this.ham?.tran.nguoi.find(x => x.id === seat + 1); // rớt mạng giữa hầm: người khác đánh chấp, bỏ phòng thì máy đánh thay
        if (diver) { if (left) diver.may = true; else diver.mat = true; }
        if (this.game.phase === 'pick') {
          const picks = this.sockets().length ? this.settlePicks() : null;
          if (picks) return this.commit({ type: 'cores', picks }, T.win + T.reveal + 150);
        } else if (this.game.turn === seat || this.game.phase === 'quiz') this.arm();
      } else if (left) this.seats[seat] = null;
      else p.goneTimer = setTimeout(() => {
        if (!p.ws && !this.playing() && this.seats[seat] === p) { this.seats[seat] = null; this.push(); }
      }, LOBBY_KEEP_MS);
    }
    if (!this.sockets().length) {
      this.stopAsking();
      this.arm();
      this.emptyTimer = setTimeout(() => rooms.delete(this.code), ROOM_KEEP_MS);
    } else {
      this.push();
      if (gone) this.answer(gone);
    }
  }
}

function newRoom(code) { // code: mở lại phòng cũ với đúng mã này
  if (rooms.size >= MAX_ROOMS) throw new Error('Máy chủ đang đầy, bạn thử lại sau nhé');
  if (!code) do code = Array.from({ length: 5 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join(''); while (rooms.has(code));
  const room = new Room(code);
  rooms.set(code, room);
  return room;
}

// ---------- Tin nhắn từ trình duyệt ----------
const lobbyOnly = room => { if (room.game) throw new Error('Ván đang diễn ra'); };
const hostOnly = (room, ws) => { if (ws.seat < 0 || room.hostSeat() !== ws.seat) throw new Error('Chỉ chủ phòng làm được việc này'); };
const seatNo = v => { if (!Number.isInteger(v) || v < 0 || v > 3) throw new Error('Ghế không hợp lệ'); return v; };
const myTurn = (room, ws) => {
  if (!room.playing() || ws.seat < 0 || room.game.turn !== ws.seat) throw new Error('Chưa tới lượt bạn');
};

const actions = {
  sit(room, ws, m) {
    lobbyOnly(room);
    const to = seatNo(m.seat);
    if (ws.seat < 0) { // người xem ngồi vào ghế trống
      if (room.seats[to]) throw new Error('Ghế này có người rồi');
      room.seats[to] = { token: randomUUID(), name: ws.name, bot: false, ws: null, wins: 0 };
      room.watchers.delete(ws);
      room.attach(ws, to);
      room.host ??= room.seats[to].token;
      send(ws, { t: 'token', code: room.code, token: room.seats[to].token });
    } else {
      if (room.seats[to]) throw new Error('Ghế này có người rồi');
      room.seats[to] = room.seats[ws.seat];
      room.seats[ws.seat] = null;
      ws.seat = to;
    }
    room.tellVoice();
    room.push();
  },
  bot(room, ws, m) {
    lobbyOnly(room); hostOnly(room, ws);
    const s = seatNo(m.seat);
    if (room.seats[s]) throw new Error('Ghế này có người rồi');
    room.seats[s] = { token: null, name: BOT_NAMES[s], bot: true, ws: null, wins: 0 };
    room.push();
  },
  remove(room, ws, m) {
    lobbyOnly(room); hostOnly(room, ws);
    const s = seatNo(m.seat), p = room.seats[s];
    if (!p || s === ws.seat) return;
    room.seats[s] = null;
    if (p.ws) {
      const other = p.ws;
      other.room = null;
      other.voice = 0;
      room.tellVoice();
      send(other, { t: 'bye', msg: 'Chủ phòng đã mời bạn ra khỏi phòng.' });
    }
    room.push();
    room.answer(p);
  },
  opts(room, ws, m) {
    lobbyOnly(room); hostOnly(room, ws);
    if (['16', '6'].includes(m.exit)) room.opts.exit = m.exit;
    if (['2', '4'].includes(m.count)) room.opts.count = m.count;
    if (['0', '1'].includes(m.cores)) room.opts.cores = m.cores;
    if (['1', '2'].includes(m.speed)) room.opts.speed = m.speed;
    if (['0', '1'].includes(m.quiz)) room.opts.quiz = m.quiz;
    if (TOPICS.includes(m.topic)) room.opts.topic = m.topic;
    if (['0', '1'].includes(m.ham)) room.opts.ham = m.ham;
    room.push();
  },
  questions(room, ws, m) { // chủ phòng dán bộ câu hỏi của mình
    lobbyOnly(room); hostOnly(room, ws);
    const list = parseOwn(typeof m.text === 'string' ? m.text : '');
    if (!list.length && String(m.text ?? '').trim()) throw new Error('Chưa đọc được câu nào. Mỗi dòng viết: câu hỏi | đáp án đúng | đáp án sai');
    room.own = list;
    room.used = room.used.filter(id => !id.startsWith('rieng'));
    room.push();
  },
  start(room, ws) {
    if (room.playing()) throw new Error('Ván đang diễn ra');
    hostOnly(room, ws);
    if (room.ask) return room.begin(); // chủ phòng không chờ nữa
    if (room.game) { // chơi lại: bỏ những người đã rời đi
      for (let s = 0; s < 4; s++) if (room.seats[s] && !room.seats[s].bot && !room.seats[s].ws) room.seats[s] = null;
      room.push();
    }
    if (!room.askVoice()) room.start();
  },
  ready(room, ws) { if (ws.seat >= 0) room.answer(room.seats[ws.seat]); },
  lobby(room, ws) {
    if (room.playing()) throw new Error('Ván đang diễn ra');
    hostOnly(room, ws);
    room.toLobby();
  },
  roll(room, ws) {
    myTurn(room, ws);
    if (room.game.phase !== 'roll') return; // bấm đúp
    G.roll(room.game);
    room.afterStep('roll', ws.seat);
  },
  move(room, ws, m) {
    myTurn(room, ws);
    const g = room.game, fly = g.fly;
    if (g.phase !== 'move' || !g.moves.some(x => x.horse === m.horse && (m.to === undefined || x.to === m.to))) return;
    G.applyMove(g, m.horse, m.to);
    room.afterStep('move', ws.seat, undefined, fly);
  },
  reroll(room, ws) {
    myTurn(room, ws);
    G.reroll(room.game);
    room.afterStep('roll', ws.seat, 'dolai');
  },
  split(room, ws) {
    myTurn(room, ws);
    G.split(room.game);
    room.afterStep('split', ws.seat);
  },
  skip(room, ws) {
    myTurn(room, ws);
    G.skip(room.game);
    room.afterStep('pass', ws.seat);
  },
  strike(room, ws, m) { // vừa áp sát địch: hạ luôn {seat, horse}, hoặc bỏ qua
    myTurn(room, ws);
    const g = room.game, seat = ws.seat;
    if (g.phase !== 'strike') return;
    const hit = Number.isInteger(m.seat);
    G.strike(g, hit ? { seat: m.seat, horse: G.unmask(g, seat, m.seat, m.horse) } : null);
    if (hit) room.afterUse(seat, 'amsat', m.seat); else room.afterStep('pass', seat);
  },
  use(room, ws, m) {
    myTurn(room, ws);
    const g = room.game, seat = ws.seat;
    G.use(g, seat, m.id, { n: m.n, seat: m.seat, horse: G.unmask(g, seat, m.seat, m.horse), mine: m.mine });
    if (m.id === 'than' || m.id === 'random') room.afterStep('roll', seat, m.id);
    else room.afterUse(seat, m.id, m.seat);
  },
  ham(room, ws, m) { // điều khiển dưới hầm: chạy, chọn đáp án, báo mình dính đòn
    const h = room.ham, t = h?.tran, p = ws.seat >= 0 && t?.nguoi.find(x => x.id === ws.seat + 1);
    if (!p || p.may || h.wait > 0) return;
    if (m.k === 'chon') t.chon(p.id, m.id, String(m.s));
    else if (m.p !== t.phong) return; // tin gửi từ phòng trước, tới trễ
    else if (m.k === 'trung') t.trung(p.id);
    else if (m.k === 'di' && !p.guc && Number.isFinite(m.x) && Number.isFinite(m.y)) { p.x = Math.max(0, Math.min(HAM_W, m.x)); p.y = Math.max(0, Math.min(HAM_H, m.y)); p.h = m.h < 0 ? -1 : 1; p.c = m.c ? 1 : 0; }
  },
  level(room, ws, m) {
    if (!room.playing() || ws.seat < 0) return;
    G.quizLevel(room.game, ws.seat, m.hard === true);
    room.commit({ type: 'level' });
  },
  answer(room, ws, m) {
    if (!room.playing() || ws.seat < 0) return;
    const done = G.quizAnswer(room.game, ws.seat, m.i, Math.max(0, Date.now() - room.quizFrom));
    if (done || !room.answering().length) room.closeQuiz(); else room.push();
  },
  pick(room, ws, m) {
    if (!room.playing() || ws.seat < 0) return;
    const picks = G.pick(room.game, ws.seat, m.id) ?? room.settlePicks();
    if (picks) room.commit({ type: 'cores', picks }, T.win + T.reveal + 150);
    else room.push();
  },
  redraw(room, ws) {
    if (!room.playing() || ws.seat < 0) return;
    G.redraw(room.game, ws.seat);
    room.push();
  },
  chat(room, ws, m) {
    const text = clean(m.text, 200);
    if (text) room.say(ws.seat >= 0 ? room.seats[ws.seat].name : ws.name, text, ws.seat);
  },
  voice(room, ws, m) {
    if (m.on === true) {
      if (!ws.voice && room.callers().length >= MAX_VOICE) return room.tellVoice(ws, { full: true });
      ws.voice = ++voiceNo; ws.mic = !!m.mic; ws.muted = false;
    } else if (m.on === false) ws.voice = 0;
    else if (ws.voice) ws.muted = !!m.muted;
    room.tellVoice();
  },
  rtc(room, ws, m) { // chuyển lời mời kết nối cho đúng một người cùng đàm thoại, máy chủ không đọc nội dung
    const to = ws.voice && room.callers().find(x => x !== ws && x.voice === m.to);
    if (to) send(to, { t: 'rtc', from: ws.voice, data: m.data });
  },
  leave(room, ws) { room.drop(ws, true); },
};

function lanUrls() {
  return Object.values(os.networkInterfaces()).flat()
    .filter(a => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
    .map(a => `http://${a.address}:${server.address().port}`);
}

const wss = new WebSocketServer({ server, maxPayload: 65536 });
wss.on('connection', (ws, req) => {
  ws.alive = true;
  ws.room = null;
  ws.seat = -1;
  ws.budget = MSG_BURST;
  ws.rtcBudget = RTC_BURST;
  ws.hamBudget = HAM_BURST;
  ws.voice = 0; ws.mic = false; ws.muted = false;
  // Chủ phòng mở bằng localhost thì link đó vô dụng với bạn bè: gửi kèm địa chỉ trong mạng.
  ws.lan = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host ?? '') ? lanUrls() : [];
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('close', () => ws.room?.drop(ws, false));
  ws.on('message', raw => {
    const purse = { '{"t":"rtc"': 'rtcBudget', '{"t":"ham"': 'hamBudget' }[raw.subarray(0, 10).toString()] ?? 'budget';
    if (--ws[purse] < 0) return; // chống spam, được nạp lại mỗi giây
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object' || (purse === 'rtcBudget') !== (m.t === 'rtc') || (purse === 'hamBudget') !== (m.t === 'ham')) return;
    try {
      if (m.t === 'create' || m.t === 'join') {
        if (ws.room) return;
        const name = clean(m.name, 16) || 'Kỵ sĩ';
        const code = clean(m.code, 8).toUpperCase();
        // Link mời của phòng đã đóng (máy chủ vừa ngủ hoặc khởi động lại): mở lại phòng với đúng mã đó, để link cũ vẫn dùng được.
        const reopen = m.t === 'join' && m.open === true && !rooms.has(code) && /^[A-Z0-9]{5}$/.test(code);
        const room = m.t === 'create' || reopen ? newRoom(reopen ? code : undefined) : rooms.get(code);
        if (!room) return send(ws, { t: 'gone', msg: `Không tìm thấy phòng ${code}. Có thể phòng đã đóng.` });
        room.join(ws, name, typeof m.token === 'string' ? m.token : null, !!m.sameTab, reopen);
      } else if (ws.room && Object.hasOwn(actions, m.t)) actions[m.t](ws.room, ws, m);
    } catch (e) {
      send(ws, { t: 'error', msg: e.message });
    }
  });
});

setInterval(() => { for (const ws of wss.clients) { ws.budget = Math.min(MSG_BURST, ws.budget + 6); ws.rtcBudget = Math.min(RTC_BURST, ws.rtcBudget + 15); ws.hamBudget = Math.min(HAM_BURST, ws.hamBudget + 45); } }, 1000).unref();
let before = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(.1, (now - before) / 1000) * HAM_TOC;
  before = now;
  for (const r of rooms.values()) if (r.ham) try { r.tickHam(dt); } catch (e) { console.error(`Phòng ${r.code}, Hầm thi:`, e); }
}, 40).unref();
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false;
    ws.ping();
  }
}, 20_000).unref();

server.on('error', e => {
  console.error(e.code === 'EADDRINUSE' ? `Cổng ${PORT} đang được dùng. Thử cổng khác, ví dụ đặt PORT=3001.` : e);
  process.exit(2);
});
server.listen(PORT, () => {
  const port = server.address().port;
  console.log(`\n  Cá ngựa đa vũ trụ hỗn loạn đang chạy\n\n  Trên máy này:   http://localhost:${port}`);
  for (const u of lanUrls()) console.log(`  Cùng Wi-Fi:     ${u}`);
  console.log(`\n  Đàm thoại:      ${/"turns?:/.test(JSON.stringify(ICE)) ? 'có máy chủ TURN' : 'chưa có máy chủ TURN, chỉ nối thẳng'}`);
  console.log('\n  Chơi qua Internet: xem README.md\n');
});
