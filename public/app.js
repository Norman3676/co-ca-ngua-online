import * as flat from './board.js';
import { CORES, TIERS } from './cores.js';
import { SEASONS } from './seasons.js';
import { ITEMS, EVENTS } from './items.js';
import { T as TIME, setPace } from './timing.js';
import { createVoice } from './voice.js';
import { taoHam } from './hamthi/choi.js';
import { lang, tr, switchLang, translatePage } from './i18n.js';

const { dieFace, COLORS, COLOR_NAMES } = flat;
// Đổi ngôn ngữ một lần lúc mở trang: chữ trong index.html, rồi tên lõi, mùa và màu dùng ở khắp nơi.
translatePage();
for (const c of [...Object.values(CORES), ...Object.values(ITEMS), ...Object.values(EVENTS)]) { c.name = tr(c.name); c.desc = tr(c.desc); }
for (const x of Object.values(SEASONS)) for (const k of ['name', 'nick', 'tip', 'rule']) x[k] = tr(x[k]);
TIERS.forEach((n, i) => { TIERS[i] = tr('lõi|' + n); });
COLOR_NAMES.forEach((n, i) => { COLOR_NAMES[i] = tr(n); });
const both = list => list.join(` ${tr('và')} `);
let B = flat; // bàn cờ đang dùng: phẳng, hoặc 3D khi tải xong
const $ = id => document.getElementById(id);
let ham; // Hầm thi, tạo ngay khi có phần âm thanh và kết nối
const store = (area, k, v) => { try { return v === undefined ? area.getItem(k) : v === null ? area.removeItem(k) : area.setItem(k, v); } catch { return null; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Mức hiệu ứng do người chơi chọn: 2 đầy đủ, 1 nhẹ (không rung, không phóng máy quay), 0 tắt.
// Máy đang tắt hoạt ảnh của hệ thống thì bắt đầu ở mức nhẹ: vẫn thấy xúc xắc lăn, ngựa nhảy và đá nhau.
let fxLevel = Number(store(localStorage, 'fx') ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 2));

let ws, code = '', me = -1, room = null, chatSeen = [], retry = 0, wanted = false, lan = [], boardSeat = null;

// ---------- Âm thanh ----------
let ac, soundOn = store(localStorage, 'sound') !== 'off';
function beep(freq, ms = 80, type = 'triangle', vol = .12, slide = 1, delay = 0) {
  if (!soundOn || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + delay / 1000, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * slide, t + ms / 1000);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + ms / 1000);
}
addEventListener('pointerdown', () => { try { ac ??= new AudioContext(); ac.resume(); } catch {} });
const showSound = () => { $('sound').textContent = tr(soundOn ? 'Âm thanh: bật' : 'Âm thanh: tắt'); $('sound').setAttribute('aria-pressed', soundOn); };
$('sound').onclick = () => { soundOn = !soundOn; store(localStorage, 'sound', soundOn ? 'on' : 'off'); showSound(); };
showSound();

// ---------- Kết nối ----------
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); else toast(tr('Đang kết nối lại, chờ chút nhé')); };

function connect(first) {
  wanted = true;
  const sock = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
  sock.onopen = () => { retry = 0; sock.send(JSON.stringify(first)); };
  sock.onmessage = e => { if (sock === ws) receive(JSON.parse(e.data)); };
  sock.onclose = () => {
    if (sock !== ws || !wanted) return;
    if (!code && retry >= 3) { goHome(); return toast(tr('Không kết nối được máy chủ. Bạn thử lại nhé.')); }
    toast(tr('Mất kết nối, đang vào lại…'));
    setTimeout(() => { if (wanted && sock === ws) connect(code ? joinMsg(code, true) : first); }, Math.min(8000, 600 * 2 ** retry++));
  };
}
// Mã phòng nằm ở ?p= chứ không ở sau dấu #, vì vài ứng dụng nhắn tin cắt mất phần sau dấu #.
const roomPath = c => `/?${lang === 'en' ? 'lang=en&' : ''}p=${c}`;
const myName = () => $('name').value.trim();
function joinMsg(c, sameTab = false) {
  const tab = store(sessionStorage, 'seat-' + c);
  return { t: 'join', code: c, name: myName(), token: tab ?? store(localStorage, 'seat-' + c), sameTab: sameTab || !!tab, open: true }; // open: phòng đã đóng thì mở lại đúng mã này
}
function saveToken(c, token) {
  if (!token) return;
  store(sessionStorage, 'seat-' + c, token);
  store(localStorage, 'seat-' + c, token);
}

function receive(m) {
  if (m.t === 'joined') {
    code = m.code; lan = m.lan ?? [];
    saveToken(code, m.token);
    history.replaceState(null, '', roomPath(code));
    if (m.reopened) toast(tr('Phòng này vừa được mở lại. Ván cũ không còn, nhưng bạn bè bấm link là vào chung được.'), 7000);
    $('chatLog').replaceChildren();
    m.chat.forEach(addChat);
    voice.rejoin();
  } else if (m.t === 'token') saveToken(m.code, m.token);
  else if (m.t === 'state') { m.room.players.forEach(p => { if (p?.bot) p.name = tr(p.name); }); queue.push(m); drain(); }
  else if (m.t === 'chat') { addChat(m.m); if (m.m.seat !== me) beep(660, 60, 'sine', .07); }
  else if (m.t === 'ham') { m.nguoi?.forEach(p => { p.ten = tr(p.ten); }); ham.nhan(m); } // tên của máy thì dịch theo ngôn ngữ đang xem
  else if (m.t === 'voice') voice.sync(m);
  else if (m.t === 'rtc') voice.receive(m);
  else if (m.t === 'error') toast(tr(m.msg));
  else if (m.t === 'bye' || m.t === 'gone') { if (m.t === 'gone') forget(); goHome(); toast(tr(m.msg)); }
}
function forget() { store(sessionStorage, 'seat-' + code, null); store(localStorage, 'seat-' + code, null); }
function goHome() {
  voice.stop(); voice.sync({ list: [] });
  wanted = false; ws?.close(); ws = null;
  code = ''; room = null; me = -1; queue.length = 0;
  history.replaceState(null, '', location.pathname);
  showHome();
}

// ---------- Hầm thi ----------
ham = taoHam({ gui: m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); }, coTieng: () => soundOn });

// ---------- Đàm thoại ----------
const voice = createVoice({ send, toast, onChange: renderVoice });
$('voiceJoin').onclick = voice.join; $('voiceLeave').onclick = voice.leave; $('voiceMic').onclick = voice.toggleMic;
let voiceSeen = '';
function renderVoice() {
  if (!voice) return;
  show('voiceJoin', !voice.on); show('voiceLeave', voice.on); show('voiceMic', voice.on && !voice.waiting);
  $('voiceMic').disabled = !voice.mic;
  $('voiceMic').textContent = tr(!voice.mic ? 'Chỉ nghe' : voice.muted ? 'Micro: tắt' : 'Micro: bật');
  $('voiceMic').classList.toggle('off', voice.muted);
  $('voiceMic').setAttribute('aria-pressed', voice.mic && !voice.muted);
  const people = voice.people(), key = JSON.stringify(people.map(({ talk, ...p }) => p)) + voice.on;
  if (key !== voiceSeen) {
    voiceSeen = key;
    $('voiceList').replaceChildren(...people.map(p => {
      const b = document.createElement('button');
      b.style.setProperty('--c', COLORS[p.seat] ?? 'var(--ink)');
      b.textContent = p.name;
      const note = !p.mic ? 'chỉ nghe' : p.muted ? 'tắt mic' : p.off ? 'bạn đã tắt tiếng' : p.state === 'fail' ? 'không nối được' : p.state === 'wait' ? 'đang nối…' : '';
      if (note) { const s = document.createElement('small'); s.textContent = tr(note); b.append(' ', s); }
      b.disabled = !voice.on || p.mine;
      if (!b.disabled) { b.title = tr(p.off ? 'Nghe lại {0}' : 'Tắt tiếng {0} ở máy bạn', p.name); b.setAttribute('aria-pressed', p.off); }
      b.classList.toggle('off', p.off || p.muted || !p.mic);
      b.onclick = () => voice.hush(p.id);
      return b;
    }));
  }
  people.forEach((p, i) => $('voiceList').children[i].classList.toggle('talk', p.talk));
}

// Sắp vào ván: máy chủ hỏi từng người có muốn vào đàm thoại không. Trả lời hết, hoặc hết giờ, thì ván bắt đầu.
let askTimer;
function renderAsk(a) {
  const on = !!a?.seats.includes(me), was = !$('ask').hidden;
  if (on && (voice.on || !voice.usable())) return send({ t: 'ready' }); // đã vào rồi, hoặc trình duyệt không hỗ trợ
  show('ask', on);
  clearInterval(askTimer);
  if (!on) return;
  const end = performance.now() + a.left, tick = () => { $('askTime').textContent = tr('Ván tự bắt đầu sau {0} giây', Math.max(0, Math.ceil((end - performance.now()) / 1000))); };
  tick(); askTimer = setInterval(tick, 250);
  if (!was) { $('askYes').focus(); beep(660, 160, 'sine', .1, 1.3); }
}
const answerAsk = yes => { show('ask', false); clearInterval(askTimer); if (yes) voice.join(); send({ t: 'ready' }); };
$('askYes').onclick = () => answerAsk(true); $('askNo').onclick = () => answerAsk(false);
$('ask').onkeydown = e => { if (e.key === 'Escape') answerAsk(false); };

// ---------- Hàng đợi hoạt ảnh: phát lần lượt từng sự kiện ----------
const queue = [];
let busy = false;
async function drain() {
  if (busy) return;
  busy = true;
  while (queue.length) {
    const m = queue.shift();
    const skip = document.hidden || queue.length > 4 || !room?.game;
    try {
      if (m.ev?.type === 'start' && !document.hidden && queue.length <= 4) await openMatch(m);
      else if (m.ev && !skip) await playEvent(m);
    } catch (e) { console.error(e); }
    if (!wanted) break;
    room = m.room; me = m.you;
    room.end = performance.now() + (room.left ?? 0);
    render();
  }
  busy = false;
}

const KILLS = { kick: 'Ngựa của {0} bị đá về chuồng', huydiet: 'Ngựa của {0} bị hủy diệt, về chuồng', heat: 'Ngựa của {0} say nắng, về chuồng', amsat: 'Ngựa của {0} bị ám sát', link: 'Ngựa của {0} chết theo liên kết', hoang: 'Ngựa của {0} bị ngựa hoang đá về chuồng', expire: 'Ngựa của {0} hết hơi, về chuồng' };
let rustled; // cả ván có thể xào xạc hàng trăm lần: chỉ giữ một dòng mới nhất để không trôi mất tin nhắn
async function playEvent({ ev, you, room: next }) {
  const g = next.game;
  clearTimeout(autoTimer);
  setPace(next.opts.speed === '2');
  B.clearChoices();
  $('die').classList.remove('ready');
  if (ev.type === 'start') B.resetHorses();
  if (ev.id && ev.type !== 'move') feed(ev.id === 'xoaybai' ? tr('{0} dùng {1} với {2}', nameOf(ev.seat), CORES[ev.id].name, nameOf(ev.target)) : tr('{0} dùng {1}', nameOf(ev.seat), CORES[ev.id].name), ev.seat);
  if (ev.type === 'roll') {
    const d = $('die');
    d.style.setProperty('--c', COLORS[ev.seat]);
    let landed = !B.throwDice;
    const face = g.slip ?? ev.dice; // bị trượt thì vẫn thấy số ban đầu trước đã
    const thrown = B.throwDice?.(face, ev.seat, { bounce: n => beep(260 - n * 30, 70, 'square', .13 / n, .6) }).then(() => { landed = true; });
    if (fxLevel) {
      d.classList.add('rolling');
      for (let i = 0; i < (thrown ? 40 : TIME.roll < 1000 ? 5 : 8) && !(thrown && landed); i++) { showDice(ev.dice.map((n, k) => 1 + (n + k + i * 2 + (i >> 1)) % 6)); beep(170 + Math.random() * 120, 35, 'square', .03); await sleep(75); }
      await thrown;
      d.classList.remove('rolling');
    }
    showDice(face);
    beep(320, 90, 'triangle', .14);
    if (g.slip) {
      await sleep(200);
      feed(tr('{0} đổ {1} nhưng sàn trơn, còn {2}', nameOf(ev.seat), both(g.slip), both(ev.dice)), ev.seat);
      beep(700, 420, 'sine', .12, .3);
      await Promise.all([B.slipDice?.(ev.dice), sleep(TIME.slip - 300)]);
      showDice(ev.dice);
    }
    await sleep(TIME.rest);
  }
  if (ev.id && ev.type !== 'move') announce(ev.seat, ev.id);
  if (ev.picks) {
    await showPicks(ev.picks);
    for (const [seat, id] of ev.picks) {
      feed(tr('{0} chọn lõi {1}', nameOf(seat), CORES[id].name), seat);
      B.cheer?.(seat, CORES[id].tier);
      if (id === 'phanthan') B.resetHorses(seat);
    }
  }
  if (ev.id === 'lanhdia') {
    [98, 73, 55].forEach((f, i) => beep(f, 900, 'sawtooth', .13, .7, i * 180));
    beep(196, 1500, 'sine', .14, 4, 420);
    await B.expand(ev.seat);
  }
  if (ev.id === 'xoaybai') { beep(300, 300, 'sine', .12, 2); if (ev.seat === me || ev.target === me) toast(tr('Bạn đổi màu cờ, giờ cầm quân {0}', COLOR_NAMES[you])); await sleep(600); }
  const mine = g.fx.find(f => f.seat === me && f.why === 'move'); // cưỡi luôn con vừa đi
  if (mine) { mount = mine.horse; saddleUp(); }
  if (ev.quiz) await showAnswer(ev.quiz);
  if (ev.ham) await hamDone(ev.ham);
  await B.animate(g.fx, g.count, ev.fly, {
    rustle: f => { rustled?.remove(); rustled = feed(tr('Có tiếng xào xạc trong đống lá: ngựa của {0}', nameOf(f.seat)), f.seat); for (let i = 0; i < 5; i++) beep(900 + Math.random() * 1400, 60, 'sawtooth', .025, .6, i * 80); },
    hit: () => { beep(150, 260, 'sawtooth', .22, .3); beep(70, 320, 'square', .16, .5); beep(900, 90, 'square', .06, .4); },
    hop: p => beep(430 + p * 4, 60, 'triangle', .1, 1.25),
    road: tellRoad,
    step: () => beep(210, 60, 'square', .05, .7),
    slide: f => {
      const dead = f.to === null || f.to === -1;
      beep(dead ? 300 : 500, dead ? 300 : 160, dead ? 'sawtooth' : 'triangle', .1, dead ? .25 : 1.4);
      const who = nameOf(f.seat);
      if (f.leap) feed(tr('{0} nhót một phát tới ô viền màu', who), f.seat);
      else if (f.why === 'clone') feed(tr('Phân thân của {0} tan biến', who), f.seat);
      else if (dead && KILLS[f.why]) feed(tr(KILLS[f.why], who), f.seat);
      else if (f.why === 'saved') feed(tr('Ngựa của {0} được lõi bảo vệ, chỉ lùi lại', who), f.seat);
      else if (f.why === 'doom') feed(tr('Ngựa của {0} thoát chết, sống thêm 3 lượt', who), f.seat);
      else if (f.why === 'cong') feed(tr('Ngựa của {0} chui qua cổng dịch chuyển', who), f.seat);
      else if (f.why === 'xe') feed(tr('Giám thị Xe đẩy lùi ngựa của {0}', who), f.seat);
      else if (f.why === 'lui') feed(tr('Trả lời sai câu khó, ngựa của {0} lùi lại', who), f.seat);
      else if (f.why === 'quiz') feed(tr('Trả lời đúng, ngựa của {0} lên chuồng', who), f.seat);
      else if (f.why === 'da') feed(tr('Đá lăn đẩy lùi ngựa của {0}', who), f.seat);
      else if (f.why === 'tuva') feed(tr('{0} được xuất 1 quân nhờ {1}', who, ITEMS.tuva.name), f.seat);
      else if (['afk', 'vongua', 'huydiet'].includes(f.why)) feed(tr('{0} được xuất 1 quân nhờ {1}', who, CORES[f.why].name), f.seat);
    },
  });
  if (g.season && g.season.id !== room.game?.season?.id) await turnSeason(g.season);
  const won = g.rank.slice(room.game?.rank.length ?? 0);
  won.forEach(seat => B.win?.(seat));
  if (won.length) [523, 659, 784, 1047].forEach((f, i) => beep(f, 220, 'triangle', .16, 1, i * 130));
}
// Vật phẩm và biến cố: tiếng động, dòng nhật ký và tấm thẻ báo.
function tellRoad(f, list) {
  const up = (...hz) => hz.forEach((x, i) => beep(x, 260, 'triangle', .13, 1, i * 85));
  if (f.why === 'drop') { list.slice(0, 6).forEach((_, i) => beep(900 - i * 40, 260, 'sine', .06, .45, i * 55)); beep(180, 120, 'triangle', .12, .5, 420); }
  else if (f.why === 'loot' && f.k === 'hoi') { feed(tr('{0} vào ô câu hỏi', nameOf(f.seat)), f.seat); up(523, 784); }
  else if (f.why === 'loot') {
    const names = f.got.map(k => ITEMS[k].name), who = nameOf(f.seat);
    feed(tr(f.k === 'ruong' ? '{0} mở rương được {1}' : f.k ? '{0} nhặt được {1}' : '{0} được thưởng {1}', who, names.join(', ')), f.seat);
    f.got.length > 1 ? up(523, 659, 784, 1047, 1319) : up(659, 880, 1175);
    found(f);
  } else if (f.why === 'event') {
    const e = EVENTS[f.k];
    feed(`${tr('Biến cố: {0}', e.name)}. ${e.desc}`);
    if (f.k === 'da') [70, 62, 78].forEach((x, i) => beep(x, 420, 'sawtooth', .16, .7, i * 200)); else up(392, 523, 659, 988);
    if (!fxLevel) return;
    const d = document.createElement('div');
    d.className = 'arrive event'; d.style.setProperty('--e', e.color);
    d.innerHTML = `${sign(e)}<small>${tr('Biến cố trên đường')}</small><b>${e.name}</b><span>${e.desc}</span>`;
    $('banner').replaceChildren(d);
    setTimeout(() => d.remove(), 3000);
  } else if (f.why === 'roll') for (let i = 0; i < 12; i++) beep(85 + Math.random() * 45, 190, 'sawtooth', .11, .6, i * 145);
  else if (f.why === 'gallop') feed(tr('Ngựa hoang phóng tới {0} ô', +f.n));
  else if (f.why === 'tame') { feed(tr('{0} bắt được ngựa hoang', nameOf(f.seat)), f.seat); up(440, 554, 659, 880); }
  else if (f.why === 'flee') feed(tr('Ngựa hoang bỏ đi mất rồi'));
}
// Tấm thẻ nhỏ: ai vừa nhặt được món gì, món đó làm gì.
function found({ seat, got }) {
  if (!fxLevel) return;
  const d = document.createElement('div'), text = document.createElement('span'), who = document.createElement('small'), name = document.createElement('b');
  d.className = 'used found'; d.style.setProperty('--e', ITEMS[got[0]].color);
  who.textContent = seat === me ? tr('Bạn nhặt được') : tr('{0} nhặt được', nameOf(seat));
  name.textContent = got.map(k => ITEMS[k].name).join(', ');
  text.append(who, name);
  if (got.length === 1) { const tip = document.createElement('i'); tip.textContent = ITEMS[got[0]].desc; text.append(tip); }
  d.append(...got.map(k => { const s = document.createElement('span'); s.className = 'orb'; s.style.setProperty('--e', ITEMS[k].color); s.innerHTML = sign(ITEMS[k]); return s; }), text);
  $('banner').replaceChildren(d);
  setTimeout(() => d.remove(), 2600);
}
function showDice(list) {
  const d = $('die');
  d.classList.toggle('two', list.length === 2);
  d.innerHTML = list.map(n => (n > 6 ? `<b>${+n}</b>` : dieFace(n))).join('');
}

// ---------- Hiển thị ----------
const nameOf = s => room?.players[s]?.name ?? COLOR_NAMES[s];
const show = (id, on) => { $(id).hidden = !on; };

function render() {
  const g = room.game, isHost = room.host === me && me >= 0;
  setPace(room.opts.speed === '2');
  const entering = !!g && document.body.dataset.view !== 'play';
  document.body.dataset.view = g ? 'play' : 'lobby';
  if (entering) { scrollTo(0, 0); $('rules').open = false; B.intro?.(); }
  renderAsk(room.ask); renderQuiz(g);
  if (g?.phase !== 'ham') ham.dong();
  show('home', false); show('room', true); renderPick(g?.offer); show('lobby', !g); show('play', !!g);
  $('roomCode').textContent = room.code;
  if (boardSeat !== me) { B.drawBoard($('board'), me); boardSeat = me; }
  B.setNames(room.players.map(p => p?.name), g && !g.over ? g.turn : -1);
  B.placeHorses(g ? g.horses : room.players.map(p => p && Array(+room.opts.count).fill(-1)), +room.opts.count);
  B.clearChoices();
  if (g) B.decorate(g, me);
  saddleUp(g);
  renderPlayers(g);
  renderSeason(g);
  renderRoad(g);
  g ? renderPlay(g, isHost) : renderLobby(isHost);
}

function renderLobby(isHost) {
  B.setDice?.(null); B.season(null); setWeather('');
  const local = lan.length > 0;
  $('link').value = (local ? lan[0] : location.origin) + roomPath(room.code);
  show('share', !!navigator.share);
  show('lanNote', local);
  $('lanNote').textContent = tr('Link này dùng cho bạn bè chung Wi-Fi với bạn. Để chơi qua Internet, xem README.md.');

  $('seats').replaceChildren(...room.players.map((p, s) => {
    const li = document.createElement('li');
    li.dataset.s = s;
    li.style.setProperty('--c', COLORS[s]);
    const who = document.createElement('span');
    who.className = 'seatname';
    who.textContent = p ? p.name : COLOR_NAMES[s];
    const note = document.createElement('small');
    note.textContent = !p ? tr('Còn trống') : [s === me && tr('Bạn'), s === room.host && tr('Chủ phòng'), p.bot && tr('Máy'), !p.online && tr('Đang vắng'), p.wins && tr('Thắng {0}', p.wins)].filter(Boolean).join(', ');
    who.append(note);
    const btns = document.createElement('div');
    const add = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; btns.append(b); };
    if (!p) {
      li.className = 'empty';
      add(tr('Ngồi đây'), () => send({ t: 'sit', seat: s }));
      if (isHost) add(tr('Thêm máy'), () => send({ t: 'bot', seat: s }));
    } else if (isHost && s !== me) add(tr(p.bot ? 'Bỏ máy' : 'Mời ra'), () => send({ t: 'remove', seat: s }));
    li.append(who, btns);
    return li;
  }));
  const quizOn = room.opts.cores === '1', own = quizOn && room.opts.quiz === '1' && room.opts.topic === 'rieng';
  document.querySelectorAll('.quizOpt').forEach(e => { e.hidden = !quizOn || (e.classList.contains('topicOpt') && room.opts.quiz !== '1'); });
  document.querySelector('.hamOpt').hidden = !quizOn;
  show('ownBox', own && isHost); show('ownNote', own);
  $('ownNote').textContent = room.own ? tr('Bộ của mình đang có {0} câu', +room.own) : tr('Chưa có câu nào, tạm dùng câu hỏi trộn');
  document.querySelectorAll('[data-opt]').forEach(b => {
    b.setAttribute('aria-checked', room.opts[b.dataset.opt] === b.dataset.val);
    b.disabled = !isHost;
  });
  const n = room.players.filter(Boolean).length;
  $('start').disabled = !isHost || n < 2;
  const slow = room.ask?.seats.map(nameOf).join(', ');
  $('start').textContent = slow ? tr(isHost ? 'Đang hỏi {0}. Bấm để bắt đầu luôn' : 'Đang chờ {0}', slow) : !isHost ? tr('Chờ chủ phòng bắt đầu') : n < 2 ? tr('Cần ít nhất 2 người') : tr('Bắt đầu với {0} người', n);
}

// ---------- Góc nhìn ngựa: ngồi lên lưng hoặc nhìn bằng mắt con ngựa của mình (chỉ có trên bàn 3D) ----------
const VIEWS = { '': 'Góc nhìn: toàn bàn', lung: 'Góc nhìn: lưng ngựa', mat: 'Góc nhìn: mắt ngựa' };
let view = store(localStorage, 'view') ?? '', pull = store(localStorage, 'pull') !== 'off', mount = -1; // mount: con đang cưỡi
if (!(view in VIEWS)) view = '';
function saddleUp(g = room?.game) {
  const own = g?.horses[me], can = !!own && !!B.ride && !g.over && g.phase !== 'wait' && !g.rank.includes(me), on = can && view !== '';
  const racing = p => p !== null && p >= 0 && p <= 55, best = f => own.reduce((a, p, h) => (p !== null && f(p) && (a < 0 || p > own[a]) ? h : a), -1);
  if (on && !(own[mount] != null && (racing(own[mount]) || best(racing) < 0))) mount = Math.max(0, best(racing) >= 0 ? best(racing) : best(() => true)); // về tới chuồng thì sang con còn đang chạy
  show('view', can); show('pull', on); show('mount', on && own.filter(p => p !== null).length > 1);
  $('view').textContent = tr(VIEWS[view]);
  $('pull').textContent = tr(pull ? 'Lùi ra khi chọn: bật' : 'Lùi ra khi chọn: tắt');
  $('pull').setAttribute('aria-pressed', pull);
  document.body.dataset.ride = on ? view : '';
  B.ride?.({ mode: on ? view : '', seat: me, horse: mount, out: pull, hold: peeking });
}
$('view').onclick = () => { const all = Object.keys(VIEWS); view = all[(all.indexOf(view) + 1) % all.length]; store(localStorage, 'view', view); saddleUp(); };
$('pull').onclick = () => { pull = !pull; store(localStorage, 'pull', pull ? 'on' : 'off'); saddleUp(); };
$('mount').onclick = () => { const own = room.game.horses[me]; do mount = (mount + 1) % own.length; while (own[mount] === null); saddleUp(); };

// ---------- Câu hỏi đố vui ----------
const LETTERS = 'ABCD';
let quizTimer, quizKey = '';
const quizTitle = a => (a.kind === 'all' ? tr('Đố cả bàn') : tr(a.kind === 'cell' ? 'Ô câu hỏi của {0}' : 'Câu hỏi mở cửa chuồng của {0}', nameOf(a.seats?.[0] ?? a.answers[0].seat)));
const quizStake = a => tr(a.kind === 'all' ? 'Đúng được 1 vật phẩm, đúng nhanh nhất được 2' : a.kind === 'gate' ? 'Đúng thì ngựa lên chuồng' : a.hard ? 'Câu khó: đúng được 2 vật phẩm, sai thì lùi 3 ô' : 'Câu vừa: đúng được 1 vật phẩm');
function renderQuiz(g) {
  const a = g?.ask;
  clearInterval(quizTimer);
  show('quiz', !!a);
  if (!a) { quizKey = ''; return; }
  const mine = a.waiting.includes(me), end = room.end, bar = $('quizClock').firstElementChild;
  const tick = () => { bar.style.width = room.left ? `${Math.min(100, Math.max(0, (end - performance.now()) / room.total * 100))}%` : '0'; };
  tick(); quizTimer = setInterval(tick, 200);
  $('quizTitle').textContent = quizTitle(a);
  const wait = a.waiting.filter(s => s !== me).map(nameOf).join(', ');
  $('quizNote').textContent = a.stage === 'level' ? (mine ? '' : tr('{0} đang chọn mức câu hỏi', nameOf(a.seats[0]))) : mine ? quizStake(a) : a.mine !== null && wait ? tr('Còn chờ {0}', wait) : a.seats.includes(me) ? '' : quizStake(a);
  const key = `${a.no}|${a.stage}`, fresh = key !== quizKey;
  if (fresh) {
    quizKey = key;
    $('quiz').className = '';
    if (a.stage === 'level') {
      $('quizText').textContent = tr(mine ? 'Bạn chọn câu vừa hay câu khó?' : 'Câu vừa hay câu khó?');
      $('quizList').replaceChildren(...[[false, 'Câu vừa', 'Đúng được 1 vật phẩm'], [true, 'Câu khó', 'Đúng được 2 vật phẩm, sai lùi 3 ô']].map(([hard, name, tip]) => {
        const b = button('', () => { lockQuiz(b); send({ t: 'level', hard }); }), s = document.createElement('small');
        b.textContent = tr(name); s.textContent = tr(tip); b.append(s);
        return b;
      }));
    } else {
      const q = a[lang] ?? a.vi;
      $('quizText').textContent = q.q;
      $('quizList').replaceChildren(...q.a.map((text, i) => {
        const b = button(`<i>${LETTERS[i]}</i><span></span>`, () => { lockQuiz(b); send({ t: 'answer', i }); });
        b.lastElementChild.textContent = text;
        return b;
      }));
    }
    if (mine) { beep(587, 160, 'sine', .11, 1); beep(880, 220, 'sine', .11, 1, 130); }
  }
  [...$('quizList').children].forEach((b, i) => { b.disabled = !mine; if (a.stage === 'answer') b.classList.toggle('mine', a.mine === i); });
}
function lockQuiz(b) { for (const x of $('quizList').children) x.disabled = true; b.classList.add('mine'); beep(660, 70, 'triangle', .1); }
// Hết giờ hoặc ai cũng xong: tô đáp án đúng, ai đúng ai sai, được thưởng gì.
async function showAnswer(r) {
  const q = r.q[lang] ?? r.q.vi, my = r.answers.find(a => a.seat === me);
  clearInterval(quizTimer); quizKey = '';
  $('quiz').className = 'done'; show('quiz', true);
  $('quizTitle').textContent = quizTitle(r); $('quizText').textContent = q.q; $('quizClock').firstElementChild.style.width = '0';
  $('quizList').replaceChildren(...q.a.map((text, i) => {
    const b = button(`<i>${LETTERS[i]}</i><span></span>`, () => {}, i === r.q.ok ? 'right' : my?.i === i ? 'wrong mine' : '');
    b.lastElementChild.textContent = text; b.disabled = true;
    return b;
  }));
  $('quizNote').replaceChildren(...r.answers.map(a => {
    const p = document.createElement('span'), won = r.won[a.seat]?.map(k => ITEMS[k].name).join(', ');
    p.className = a.ok ? 'ok' : 'no'; p.style.setProperty('--c', COLORS[a.seat]);
    p.textContent = `${a.ok ? '✓' : '✗'} ${a.seat === me ? tr('Bạn') : nameOf(a.seat)}${a.first && r.answers.length > 1 ? ` (${tr('nhanh nhất')})` : ''}${won ? `: ${won}` : a.i === null ? `: ${tr('chưa kịp trả lời')}` : ''}`;
    if (a.ok) feed(won ? tr('{0} trả lời đúng, được {1}', nameOf(a.seat), won) : tr('{0} trả lời đúng', nameOf(a.seat)), a.seat);
    return p;
  }));
  const good = my ? my.ok : r.answers.some(a => a.ok);
  (good ? [659, 784, 1047] : [330, 262]).forEach((f, i) => beep(f, 260, 'triangle', .13, 1, i * 110));
  await sleep(TIME.quiz - 200);
  show('quiz', false);
}
addEventListener('keydown', e => {
  if ($('quiz').hidden || e.target.closest('input,textarea') || e.ctrlKey || e.metaKey) return;
  const i = '1234'.includes(e.key) ? +e.key - 1 : LETTERS.toLowerCase().indexOf(e.key.toLowerCase()), b = e.key.length === 1 && $('quizList').children[i];
  if (b && !b.disabled) { e.preventDefault(); b.click(); }
});
// Hầm thi vừa xong: xem bảng kết quả rồi đóng hầm, quay lại bàn cờ.
async function hamDone(r) {
  const name = s => (s === me ? tr('Bạn') : nameOf(s)), item = k => ITEMS[k].name;
  feed(tr(r.thang ? 'Cả bàn qua tầng {0} của Hầm thi' : 'Cả bàn thua ở tầng {0} của Hầm thi', +r.tang));
  for (const [s, list] of Object.entries(r.won)) feed(tr('{0} được thưởng {1}', nameOf(+s), list.map(item).join(', ')), +s);
  if (ham.ketQua(r, name, item)) await sleep(TIME.ham - 200);
  ham.dong();
}
// Bộ câu hỏi riêng: giữ lại trên máy này để lần sau khỏi dán lại.
$('ownText').value = store(localStorage, 'own') ?? '';
$('ownSave').onclick = () => { store(localStorage, 'own', $('ownText').value); send({ t: 'questions', text: $('ownText').value }); };

let clockTimer;
function renderPlay(g, isHost) {
  const left = room.left && Math.max(1, room.end - performance.now());
  const mine = !g.over && g.turn === me, die = $('die'), who = nameOf(g.turn);
  $('turnBox').style.setProperty('--c', COLORS[g.turn]);
  die.style.setProperty('--c', COLORS[g.turn]);
  showDice(g.dice ?? [6]);
  if (g.dice) B.setDice?.(g.dice);
  const canRoll = mine && g.phase === 'roll';
  die.disabled = !canRoll;
  die.classList.toggle('ready', canRoll);
  show('turnBox', !g.over);

  const p = room.players[g.turn], got = g.dice && both(g.dice);
  $('turnText').textContent = g.phase === 'pick' ? tr('Đang chọn lõi') : mine ? tr('Tới lượt bạn') : tr('Lượt của {0}', who);
  $('hint').textContent = g.phase === 'pick' ? tr('Lần chọn lõi thứ {0}', +g.offer.no)
    : g.phase === 'quiz' ? tr('Đang có câu hỏi')
    : g.phase === 'ham' ? tr('Cửa hầm đang mở, cả bàn cùng xuống')
    : g.phase === 'pass' ? tr('Đổ được {0}, không có nước đi', got)
    : g.phase === 'strike' ? tr(mine ? 'Vừa áp sát địch. Hạ luôn không?' : 'Đang tính ám sát')
    : mine ? (canRoll ? (g.extra ? tr('Bấm xúc xắc để đổ thêm 1 viên') : g.pl[me].bonus ? tr('Bấm xúc xắc để đổ, còn thêm {0} lần', g.pl[me].bonus) : tr('Bấm xúc xắc để đổ'))
      : g.split ? tr('Còn đi {0}', both(g.split))
      : tr(g.moves.length > 1 ? 'Đổ được {0}, chọn ngựa hoặc ô đích' : g.moves.length ? 'Đổ được {0}' : 'Đổ được {0}, không đi được', got))
    : !p?.online ? tr('Đang vắng, máy sẽ đi hộ')
    : g.phase === 'move' ? tr('Đổ được {0}, đang chọn ngựa', got) : tr(me < 0 ? 'Bạn đang xem ván này' : 'Đang đổ xúc xắc');
  const auto = g.moves.length === 1 && !g.reroll && !g.parts;
  if (mine && g.phase === 'move' && !auto) B.setMoves(me, g.moves, m => { mount = m.horse; act({ t: 'move', horse: m.horse, to: m.to }); saddleUp(); });
  if (canRoll) B.armDie?.(roll);
  renderActions(g, mine);
  renderAuto(g, canRoll);
  if (canRoll) beep(880, 90, 'sine', .08);

  const bar = $('clock').firstElementChild;
  clearInterval(clockTimer);
  show('clock', !g.over);
  const end = room.end;
  const tick = () => { $('pickTime').textContent = tr('{0} giây', Math.max(0, Math.ceil((end - performance.now()) / 1000))); bar.style.width = left ? `${Math.min(100, Math.max(0, (end - performance.now()) / room.total * 100))}%` : '0'; };
  tick();
  if (left && !g.over) clockTimer = setInterval(tick, 250);

  show('ranking', g.rank.length > 0);
  $('ranking').replaceChildren(...g.rank.map((s, i) => {
    const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span');
    li.dataset.s = s;
    li.style.setProperty('--c', COLORS[s]);
    a.textContent = tr(['Nhất: {0}', 'Nhì: {0}', 'Ba: {0}', 'Tư: {0}'][i], nameOf(s));
    b.textContent = s === me ? tr('Bạn') : '';
    li.append(a, b);
    return li;
  }));
  show('again', g.over && isHost);
}

// ---------- Kỳ ngộ bốn mùa ----------
const seasonIcon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SEASONS[k].icon}"/></svg>`;
const seasonTip = s => SEASONS[s.k].tip.replace('{n}', s.heat);
const nextSeason = s => tr('Còn {0} vòng<i> nữa là {1}</i>', +s.left, SEASONS[s.next].name);
const phone = matchMedia('(max-width: 600px)'); // cùng mốc với phần điện thoại trong style.css
let seasonOpen = false; // trên điện thoại, mùa thu lại thành nút tròn, bấm mới mở ra
function renderSeason(g) {
  const s = g?.season, box = $('season');
  show('season', !!s && !g.over);
  setWeather(s?.k ?? '');
  if (!s) return;
  const x = SEASONS[s.k];
  const open = seasonOpen && phone.matches;
  box.className = `s-${s.k}${open ? ' open' : ''}`;
  box.dataset.left = s.left || '';
  box.setAttribute('aria-label', `${x.name}: ${open ? x.rule : seasonTip(s)}${s.left ? `. ${nextSeason(s).replace(/<\/?i>/g, '')}` : ''}`);
  box.innerHTML = `${seasonIcon(s.k)}<b>${x.name}</b><span>${open ? x.rule : seasonTip(s)}</span>${s.left ? `<em>${nextSeason(s)}</em>` : ''}`;
  box.onclick = () => {
    if (!phone.matches) return toast(`${x.name}: ${x.rule}`, 8000);
    seasonOpen = !seasonOpen; renderSeason(room.game);
  };
}
// ---------- Biến cố trên đường: cái đang diễn ra, hoặc còn mấy vòng nữa thì tới ----------
const sign = x => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${x.icon}"/></svg>`;
const WAIT = { icon: 'M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9', color: '#7a5a86' };
function renderRoad(g) {
  const r = g?.road, box = $('road');
  show('road', !!r && !g.over);
  if (!r) return;
  const x = r.ev ? EVENTS[r.ev.k] : WAIT, left = r.ev ? r.ev.left : r.next, pick = Math.max(1, g.nextPick - g.round);
  const what = r.ev ? tr(r.ev.k === 'da' ? 'Đá lăn sau {0} vòng' : 'Còn {0} vòng', +left) : tr('Biến cố sau {0} vòng', +left), core = [tr('Lõi mới sau {0} vòng', +pick), g.ham && tr('Hầm thi sau {0} vòng', +g.ham.next)].filter(Boolean).join(' · ');
  box.style.setProperty('--e', x.color);
  box.dataset.left = left;
  box.innerHTML = `${sign(x)}<b>${r.ev ? x.name : what}</b><em>${r.ev ? `${what} · ${core}` : core}</em>`;
  box.onclick = () => toast(r.ev ? `${x.name}: ${x.desc} ${what}. ${core}.` : `${what}. ${core}.`, 7000);
}
addEventListener('pointerdown', e => { if (seasonOpen && !e.target.closest('#season')) { seasonOpen = false; renderSeason(room?.game); } });
phone.addEventListener('change', () => { if (room?.game) renderSeason(room.game); });
// Vào trận: bàn cờ còn trống mùa, xúc xắc tứ diện rơi xuống chọn mùa đầu tiên, rồi mới tới lượt chọn lõi.
async function openMatch(m) {
  const g = m.room.game;
  room = { ...m.room, end: 0, left: 0, game: { ...g, season: null, offer: null, phase: 'wait' } }; me = m.you;
  render();
  if (!g.season) return;
  $('turnText').textContent = tr('Vào trận'); $('hint').textContent = tr('Xúc xắc tứ diện chọn mùa đầu tiên');
  const on = { bounce: n => { beep(300 - n * 40, 110, 'square', .16 / n, .5); beep(900, 40, 'triangle', .05 / n); }, land: () => [523, 784, 1047].forEach((f, i) => beep(f, 380, 'triangle', .13, 1, i * 90)) };
  await Promise.all([fxLevel && B.throwSeason ? B.throwSeason(g.season.k, on) : flatD4(g.season.k, on), sleep(TIME.d4 - 200)]);
  await turnSeason(g.season, true);
}
// Bàn phẳng: tam giác lật qua bốn mùa, chậm dần rồi dừng.
async function flatD4(k, on) {
  const all = Object.keys(SEASONS), d = document.createElement('div'), n = fxLevel ? 13 : 0;
  d.className = 'd4';
  const face = (x, i) => { d.style.setProperty('--f', SEASONS[x].color); d.style.setProperty('--turn', `${i * 120}deg`); d.innerHTML = `<svg viewBox="0 0 120 108"><path d="M60 5L115 102H5Z"/></svg>${seasonIcon(x)}`; };
  $('banner').replaceChildren(d);
  for (let i = 0; i < n; i++) { face(all[(all.indexOf(k) + n - i) % 4], i); on.bounce(1 + i / 3); await sleep(60 + i * i * 1.3); }
  face(k, n); d.classList.add('done'); on.land();
  await sleep(1200);
  d.remove();
}
async function turnSeason(s, first) {
  const x = SEASONS[s.k];
  feed(tr(first ? 'Mùa đầu tiên là {0}: {1}' : 'Sang {0}: {1}', x.name, seasonTip(s)));
  [523, 659, 784, 988].forEach((f, i) => beep(s.k === 'dong' ? f * 1.5 : s.k === 'thu' ? f * .75 : f, 700, 'sine', .1, 1, i * 160));
  setWeather(s.k);
  if (fxLevel) {
    const d = document.createElement('div');
    d.className = 'arrive s-' + s.k;
    d.innerHTML = `${seasonIcon(s.k)}<b>${x.name}</b><i>${x.nick}</i><span>${seasonTip(s)}</span>`;
    $('banner').replaceChildren(d);
    setTimeout(() => d.remove(), 3000);
  }
  await Promise.all([B.season(s), sleep(TIME.season - 150)]);
}
// Cánh hoa, nắng, lá, tuyết: bay bằng CSS nên không bắt bàn cờ 3D phải vẽ lại liên tục.
let weather = null;
function setWeather(k) {
  const key = k + fxLevel;
  if (key === weather) return;
  weather = key;
  document.body.dataset.season = k;
  const n = !k || !fxLevel ? 0 : { xuan: 26, ha: 14, thu: 24, dong: 46 }[k] / (fxLevel === 2 ? 1 : 2);
  const many = (tag, count, css) => Array.from({ length: count }, () => { const e = document.createElement(tag); e.style.cssText = css(); return e; }), rnd = (a, b) => a + Math.random() * (b - a);
  const wet = k !== 'xuan' || !fxLevel ? [] : [ // mưa lất phất: hạt mưa rơi xiên và gợn nước loang trên bàn
    ...many('u', fxLevel === 2 ? 130 : 85, () => `left:${rnd(-4, 108)}%;--d:${rnd(.75, 1.5)}s;--w:${-rnd(0, 2)}s;--h:${rnd(18, 38)}px;--o:${rnd(.55, .95)}`),
    ...many('s', fxLevel === 2 ? 30 : 18, () => `left:${rnd(8, 90)}%;top:${rnd(14, 90)}%;--d:${rnd(1.1, 2)}s;--w:${-rnd(0, 2)}s;--s:${rnd(.6, 1.3)}`)];
  $('weather').replaceChildren(...wet, ...Array.from({ length: n }, () => {
    const i = document.createElement('i'), q = (a, b) => a + Math.random() * (b - a);
    i.style.cssText = `left:${q(-8, 100)}%;--d:${q(7, 15)}s;--w:${-q(0, 15)}s;--x:${q(20, 160)}px;--s:${q(.55, 1.25)};--r:${q(200, 900)}deg;--o:${q(.55, 1)}`;
    return i;
  }));
}
$('allSeasons').innerHTML = Object.entries(SEASONS).map(([k, x]) => `<p class="s-${k}"><span>${seasonIcon(k)}</span><span><b>${x.name}, ${x.nick.toLowerCase()}:</b> ${x.rule}</span></p>`).join('');

$('allItems').innerHTML = [...Object.values(EVENTS), ...Object.values(ITEMS)].map(x => `<p><span class="orb" style="--e:${x.color}">${sign(x)}</span><span><b>${x.name}:</b> ${x.desc}</span></p>`).join('');

// ---------- Lõi ----------
// Món đồ cho dùng ké một lõi: chưa có lõi đó thì gọi theo tên món đồ vừa nhặt.
const itemOf = id => Object.values(ITEMS).find(x => x.gives === id);
const borrowed = (g, seat, id) => (g.pl[seat]?.cores.includes(id) ? null : itemOf(id));
const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CORES[id].icon}"/></svg>`;
const act = m => { B.clearChoices(); $('act').hidden = true; send(m); };
function button(html, fn, cls = '') {
  const b = document.createElement('button');
  b.innerHTML = html; b.onclick = fn; b.className = cls;
  return b;
}

// Tự đổ: tới lượt thì xúc xắc tự lăn. Còn lõi bấm được thì dừng lại cho người chơi quyết định.
let autoRoll = store(localStorage, 'auto') === 'on', autoTimer;
function renderAuto(g, canRoll) {
  clearTimeout(autoTimer);
  show('auto', me >= 0 && !g.over);
  $('auto').setAttribute('aria-checked', autoRoll);
  if (!autoRoll || !canRoll) return;
  if (g.uses.some(u => u.ready)) { $('hint').textContent = tr('Dùng lõi hay đổ xúc xắc?'); return; }
  autoTimer = setTimeout(roll, TIME.roll < 1000 ? 250 : 500);
}
$('auto').onclick = () => {
  autoRoll = !autoRoll;
  store(localStorage, 'auto', autoRoll ? 'on' : 'off');
  if (room?.game) renderAuto(room.game, !$('die').disabled);
  if (autoRoll) toast(tr('Tới lượt bạn là xúc xắc tự lăn, bạn chỉ cần chọn ngựa'));
};

// Các nút của lượt mình: đổ lại, tách số, bỏ lượt, dùng lõi.
function renderActions(g, mine) {
  const box = $('act'), list = [];
  if (g.strike) {
    const kill = t => act({ t: 'strike', ...t }), many = g.strike.targets.length > 1;
    B.chooseHorse(g.strike.targets, tr('Ám sát ngựa này'), kill);
    for (const t of g.strike.targets) {
      const b = button(`${icon('amsat')}<span></span>`, () => kill(t), 'use t1');
      b.lastElementChild.textContent = tr(many ? 'Ám sát ngựa {0} số {1}' : 'Ám sát ngựa {0}', nameOf(t.seat), t.horse + 1);
      list.push(b);
    }
    list.push(button(tr('Để dành (còn {0})', +g.strike.left), () => act({ t: 'strike' })));
  }
  if (mine && g.phase === 'move') {
    if (g.parts) list.push(button(tr('Tách {0}', g.parts.join(' + ')), () => act({ t: 'split' })));
    if (g.reroll) list.push(button(tr('Đổ lại (còn {0})', +g.pl[me].left.dolai), () => act({ t: 'reroll' })));
    if (!g.moves.length) list.push(button(tr('Bỏ lượt'), () => act({ t: 'skip' })));
  }
  for (const u of g.uses) {
    const it = borrowed(g, me, u.id);
    const b = button(`${it ? sign(it) : icon(u.id)}${(it ?? CORES[u.id]).name}${u.left > 1 ? ' ' + tr('(còn {0})', +u.left) : ''}`, () => useCore(g, u), it ? 'use item' : 'use t' + CORES[u.id].tier);
    if (it) b.style.setProperty('--e', it.color);
    b.disabled = !u.ready;
    b.title = (it ?? CORES[u.id]).desc;
    list.push(b);
  }
  box.replaceChildren(...list);
  box.hidden = !list.length;
}

function useCore(g, u) {
  const box = $('act'), id = u.id;
  const back = button(tr('Thôi'), () => { B.clearChoices(); renderActions(g, true); if (!$('die').disabled) B.armDie?.(roll); });
  const step = (text, ...btns) => { const p = document.createElement('p'); p.textContent = text; box.replaceChildren(p, ...btns, back); };
  if (id === 'than') step(tr('Chọn số bạn muốn'), ...[1, 2, 3, 4, 5, 6].map(n => { const b = button(dieFace(n), () => act({ t: 'use', id, n }), 'num'); b.setAttribute('aria-label', tr('Số {0}', n)); return b; }));
  else if (id === 'random' || id === 'lanhdia') act({ t: 'use', id });
  else if (id === 'huydiet') step(tr('Mọi ngựa trên đường đua sẽ về chuồng, kể cả của bạn.'), button(tr('Hủy diệt'), () => act({ t: 'use', id }), 'main'));
  else if (id === 'xoaybai') step(tr('Đổi màu cờ với ai?'), ...u.players.map(s => { const b = button('', () => act({ t: 'use', id, seat: s }), 'foe'); b.textContent = nameOf(s); b.style.setProperty('--c', COLORS[s]); return b; }));
  else if (id === 'amsat') { step(tr('Bấm vào ngựa địch muốn hạ')); B.chooseHorse(u.targets, tr('Hạ ngựa này'), t => act({ t: 'use', id, ...t })); }
  else if (id === 'lienket') {
    step(tr('Bấm vào ngựa địch muốn nối'));
    B.chooseHorse(u.targets, tr('Nối với ngựa địch này'), t => {
      step(tr('Giờ bấm vào ngựa của bạn'));
      B.chooseHorse(u.mine.map(horse => ({ seat: me, horse })), tr('Nối bằng ngựa này'), m => act({ t: 'use', id, ...t, mine: m.horse }));
    });
  }
}

const tell = x => toast(`${x.name}: ${x.desc}`, 6000);
// Lõi không giới hạn số lượng: cái đang dùng được đứng trước, rồi tới đồ nhặt trên đường; lõi đã hết lượt gom lại khi quá đông.
const opened = new Set(); // ghế nào đang xem đủ cả lõi đã hết lượt
function coreChips(g, s, fresh) {
  const { cores, left } = g.pl[s], old = cores[cores.length - 1], spent = cores.filter(c => left[c] === 0), live = cores.filter(c => left[c] !== 0);
  const found = Object.keys(left).filter(c => left[c] > 0 && !cores.includes(c) && itemOf(c));
  const all = live.length + found.length + spent.length, fold = all > 8 && spent.length > 1 && !opened.has(s);
  const chip = (x, svg, n, cls, fn = () => tell(x)) => {
    const b = button(svg + (n !== undefined ? `<i>${+n}</i>` : ''), fn, 'core ' + cls);
    b.title = `${x.name}: ${x.desc}`; b.setAttribute('aria-label', b.title);
    return b;
  };
  const core = c => chip(CORES[c], icon(c), left[c], `t${CORES[c].tier}${left[c] === 0 ? ' spent' : ''}${fresh && c === old ? ' new' : ''}`);
  const list = [...live.map(core), ...found.map(c => { const x = itemOf(c), b = chip(x, sign(x), left[c], 'item'); b.style.setProperty('--e', x.color); return b; })];
  if (fold) list.push(chip({ name: tr('Lõi đã dùng hết'), desc: spent.map(c => CORES[c].name).join(', ') }, `+${spent.length}`, undefined, 'more', () => { opened.add(s); renderPlayers(room.game); }));
  else list.push(...spent.map(core));
  for (let i = cores.length; i < 3; i++) { const e = document.createElement('span'); e.className = 'core slot'; list.push(e); }
  return list;
}
// Bốn thẻ người chơi ở bốn góc, nằm cạnh đúng chuồng của họ: mình luôn ở góc dưới bên trái.
const CORNERS = ['pBL', 'pTL', 'pTR', 'pBR'];
let coresSeen = 0;
function renderPlayers(g) {
  const total = g ? Math.max(0, ...g.pl.map(p => p?.cores.length ?? 0)) : 0, fresh = total > coresSeen;
  coresSeen = total;
  CORNERS.forEach((id, k) => {
    const s = (Math.max(me, 0) + k) % 4, p = room.players[s], box = $(id);
    show(id, !!g && !!p);
    if (!g || !p) return;
    const place = g.rank.indexOf(s), home = g.horses[s]?.filter(x => x > 55).length ?? 0;
    box.style.setProperty('--c', COLORS[s]);
    box.dataset.s = s;
    box.classList.toggle('now', !g.over && g.turn === s && g.phase !== 'pick');
    const head = document.createElement('div'), name = document.createElement('b'), note = document.createElement('small'), pips = document.createElement('span');
    head.className = 'phead';
    name.textContent = p.name;
    note.textContent = place >= 0 ? tr(['Về nhất', 'Về nhì', 'Về ba', 'Về tư'][place]) : [s === me && tr('Bạn'), p.bot && tr('Máy'), !p.online && !p.bot && tr('Đang vắng')].filter(Boolean).join(', ');
    pips.className = 'pips';
    pips.title = tr('{0} trên {1} ngựa đã lên chuồng', home, g.count);
    pips.setAttribute('role', 'img'); pips.setAttribute('aria-label', pips.title);
    pips.innerHTML = Array.from({ length: g.count }, (_, i) => `<i${i < home ? ' class="on"' : ''}></i>`).join('');
    head.append(name, note, pips);
    if (g.domain?.seat === s) { const e = document.createElement('em'); e.textContent = tr('Lãnh địa còn {0} lượt', g.domain.n); head.append(e); }
    const cores = document.createElement('div');
    cores.className = 'pcores';
    if (g.useCores && g.pl[s]) cores.append(...coreChips(g, s, fresh));
    cores.classList.toggle('many', cores.children.length > 5);
    box.replaceChildren(head, ...(g.useCores ? [cores] : []));
  });
}

let offerKey = '', peeking = false;
function renderPick(o) {
  const on = !!o?.cards && !o.chosen;
  if (!on) peeking = false;
  show('pick', !!o && !peeking);
  show('peek', on);
  $('peek').textContent = tr(peeking ? 'Quay lại chọn lõi' : 'Xem bàn cờ');
  if (!o) { offerKey = ''; return; }
  $('pickTitle').textContent = on ? tr('Chọn 1 lõi {0}', TIERS[o.tier]) : o.chosen ? tr('Bạn đã chọn {0}', CORES[o.chosen].name) : tr('Mọi người đang chọn lõi');
  $('pickWait').textContent = o.waiting.length ? tr('Còn chờ {0}', o.waiting.map(s => (s === me ? tr('bạn') : nameOf(s))).join(', ')) : '';
  show('redraw', on); show('pickTime', on);
  $('redraw').disabled = o.redrawn;
  $('redraw').textContent = tr(o.redrawn ? 'Đã đổi thẻ' : 'Đổi cả 3 thẻ');
  $('pick').className = 't' + o.tier;
  const key = `${o.no}|${on}|${o.cards}`;
  if (key === offerKey) return; // người khác vừa chọn: giữ nguyên thẻ, không mất tiêu điểm bàn phím
  const again = on && offerKey.startsWith(`${o.no}|true|`);
  offerKey = key;
  if (o.chosen) {
    const mine = cardOf(o.chosen);
    if (mine) return void winCard(mine);
    const only = card(o.chosen, 0);
    only.disabled = true; only.classList.add('won', 'alone');
    return $('cards').replaceChildren(only);
  }
  dealCards(on ? o.cards : [], o.tier, again);
}

// ---------- Thẻ lõi ----------
const KNIGHT = '<svg class="knight" viewBox="0 0 42 46" aria-hidden="true"><path d="M12 38C12 31 17 29 17 24C13 25 10 28 7 26C4 24 5 21 7 18C9 14 11 11 14 8L14 2L20 6C29 7 34 16 32 27C32 32 30 35 30 38Z"/><rect x="7" y="37" width="28" height="8" rx="4"/></svg>';
const gem = id => `<span class="gem t${CORES[id].tier}"><span class="cut">${icon(id)}</span></span>`;
const face = html => `<span class="flip"><span class="front"><span class="in">${html}</span></span><span class="back"><span class="in">${KNIGHT}</span></span></span>`;
const cardOf = id => $('cards').querySelector(`.card[data-id="${id}"]`);
function card(id, i) {
  const b = button(face(`${gem(id)}<b>${CORES[id].name}</b><span class="desc">${CORES[id].desc}</span>`), () => {
    for (const x of $('cards').children) x.disabled = true;
    b.classList.add('chosen');
    send({ t: 'pick', id });
  }, `card t${CORES[id].tier}`);
  b.dataset.id = id;
  b.style.setProperty('--i', i);
  return b;
}

// Ba lá bay lên úp mặt rồi lật từng lá. Đổi thẻ thì chỉ lật lại cho nhanh.
const TUNE = [[392, 494, 587], [523, 659, 784], [659, 880, 1175]];
let dealTimer, lockTimer;
function dealCards(ids, tier, again) {
  const box = $('cards');
  box.replaceChildren(...ids.map(card));
  if (!ids.length) return;
  const wait = again ? 0 : 480; // lật bắt đầu sau khi thẻ bay tới nơi
  box.style.setProperty('--wait', wait + 'ms');
  box.classList.toggle('again', again);
  box.classList.add('dealing');
  box.classList.toggle('locked', fxLevel > 0); // khóa bấm nhầm khi thẻ còn đang bay
  clearTimeout(dealTimer); clearTimeout(lockTimer);
  lockTimer = setTimeout(() => box.classList.remove('locked'), wait + 650);
  dealTimer = setTimeout(() => box.classList.remove('dealing'), wait + 2000);
  ids.forEach((_, i) => {
    if (!again) beep(240 + i * 40, 130, 'sine', .07, 2.2, i * 110);
    beep(TUNE[tier][i], 320, tier === 2 ? 'sine' : 'triangle', .13, 1, wait + 200 + i * 170);
    if (tier === 2) beep(TUNE[tier][i] * 2, 420, 'sine', .05, 1, wait + 270 + i * 170);
  });
}

// Lá được chọn bay vào giữa và tỏa sáng, các lá còn lại rơi mất.
function winCard(el) {
  if (el.classList.contains('won')) return sleep(0);
  const box = $('cards'), a = box.getBoundingClientRect(), b = el.getBoundingClientRect(), tier = +el.className.match(/t(\d)/)[1];
  clearTimeout(dealTimer);
  box.classList.remove('dealing', 'locked');
  el.style.setProperty('--dx', `${a.x + a.width / 2 - b.x - b.width / 2}px`);
  el.style.setProperty('--dy', `${a.y + a.height / 2 - b.y - b.height / 2}px`);
  for (const x of box.children) { x.disabled = true; x.classList.add(x === el ? 'won' : 'lost'); }
  TUNE[tier].forEach((f, i) => beep(f, 520, 'triangle', .13, 1, i * 70));
  beep(TUNE[tier][0] * 2, 700, 'sine', .1, 1, 260);
  setTimeout(() => sparkle(el, tier), 330);
  return sleep(TIME.win);
}

// Hạt sáng bắn ra quanh thẻ.
const DUST = [['#ffffff', '#cfdcf2', '#9fb0cc'], ['#fff3b8', '#ffcb45', '#ff9d2e'], ['#ffffff', '#7fe3ff', '#b79bff', '#ff9fe0']];
function sparkle(el, tier) {
  if (!fxLevel || !el.isConnected) return;
  const host = $('rays'), h = host.getBoundingClientRect(), r = el.getBoundingClientRect(), n = fxLevel === 2 ? 44 : 22;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), ang = Math.random() * Math.PI * 2, far = 1.1 + Math.random() * .9, size = 6 + Math.random() * 12;
    const x = r.x - h.x + r.width / 2 + Math.cos(ang) * r.width * .4, y = r.y - h.y + r.height / 2 + Math.sin(ang) * r.height * .4;
    p.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${DUST[tier][i % DUST[tier].length]}`;
    host.append(p);
    p.animate([{ transform: 'translate(-50%,-50%) rotate(45deg) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(ang) * r.width * .5 * far}px,${Math.sin(ang) * r.height * .45 * far}px) rotate(${180 + Math.random() * 270}deg) scale(0)`, opacity: .9 }],
    { duration: 700 + Math.random() * 600, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => p.remove();
  }
}

// Mọi người chọn xong: cả bàn cùng lật lõi của mình.
async function showPicks(picks) {
  const mine = picks.find(([seat]) => seat === me), el = mine && cardOf(mine[1]), tier = CORES[picks[0][1]].tier;
  peeking = false;
  show('pick', true); show('peek', false); show('redraw', false); show('pickTime', false);
  $('pick').className = 't' + tier;
  $('pickWait').textContent = '';
  if (el && !el.classList.contains('won')) { $('pickTitle').textContent = tr('Bạn đã chọn {0}', CORES[mine[1]].name); await winCard(el); }
  const box = $('cards');
  $('pickTitle').textContent = tr('Lõi {0} của cả bàn', TIERS[tier]);
  box.replaceChildren(...picks.map(([seat, id], i) => {
    const d = document.createElement('div'), who = document.createElement('span');
    d.className = `card mini t${CORES[id].tier}`;
    d.style.setProperty('--i', i);
    d.innerHTML = face(`${gem(id)}<b>${CORES[id].name}</b>`);
    who.className = 'who'; who.textContent = seat === me ? tr('Bạn') : nameOf(seat); who.style.setProperty('--c', COLORS[seat]); who.dataset.s = seat;
    d.append(who);
    return d;
  }));
  box.dataset.n = picks.length;
  box.style.setProperty('--wait', '180ms');
  box.classList.remove('again', 'locked');
  box.classList.add('dealing');
  picks.forEach((_, i) => beep(TUNE[tier][i % 3] * (i > 2 ? 2 : 1), 260, 'triangle', .11, 1, 380 + i * 170));
  await sleep(TIME.reveal - 300);
  box.classList.add('leaving');
  await sleep(300);
  box.classList.remove('dealing', 'leaving');
  delete box.dataset.n;
  box.replaceChildren();
  offerKey = '';
  show('pick', false);
}

// Bành trướng lãnh địa: dải chữ lớn mang màu của đội vắt ngang bàn cờ.
function shout(seat, text) {
  const d = document.createElement('div'), who = document.createElement('small'), name = document.createElement('b');
  d.className = 'shout'; d.dataset.s = seat; d.style.setProperty('--c', COLORS[seat]);
  who.textContent = seat === me ? tr('Bạn') : nameOf(seat); name.textContent = text;
  d.append(who, name);
  $('banner').replaceChildren(d);
  setTimeout(() => d.remove(), 2200);
}

// Có người dùng lõi: tấm thẻ nhỏ lướt qua phía trên bàn cờ, không chặn ván.
function announce(seat, id) {
  if (!fxLevel) return;
  if (id === 'lanhdia') return shout(seat, CORES[id].name);
  const d = document.createElement('div'), who = document.createElement('small'), name = document.createElement('b');
  d.className = 'used t' + CORES[id].tier;
  who.textContent = seat === me ? tr('Bạn dùng') : tr('{0} dùng', nameOf(seat)); name.textContent = CORES[id].name;
  d.innerHTML = gem(id);
  const text = document.createElement('span'); text.append(who, name); d.append(text);
  $('banner').replaceChildren(d);
  setTimeout(() => d.remove(), 1700);
}
$('peek').onclick = () => { peeking = !peeking; renderPick(room?.game?.offer); saddleUp(); };
$('redraw').onclick = () => send({ t: 'redraw' });
$('allCores').replaceChildren(...TIERS.map((name, t) => {
  const box = document.createElement('div');
  box.innerHTML = `<h4>${name}</h4>` + Object.entries(CORES).filter(([, c]) => c.tier === t).map(([id, c]) => `<p><span class="core t${t}">${icon(id)}</span><span><b>${c.name}:</b> ${c.desc}</span></p>`).join('');
  return box;
}));

const QUICK = ['Đá nè!', 'Nhanh lên bạn ơi', 'Trời ơi xui quá', 'Tha cho tui đi', 'Hên ghê']; // gửi đi bằng tiếng Việt, ai xem thì dịch sang tiếng của người đó
function addChat({ name, text, seat }) {
  const p = document.createElement('p'), b = document.createElement('b');
  b.textContent = name + ': ';
  if (seat >= 0) b.style.setProperty('--c', COLORS[seat]);
  p.append(b, QUICK.includes(text) ? tr(text) : text);
  logLine(p);
}
function feed(text, seat) { const p = document.createElement('p'); p.className = 'ev'; p.textContent = text; if (seat >= 0) p.style.setProperty('--c', COLORS[seat]); logLine(p); return p; }
function logLine(p) {
  const log = $('chatLog');
  log.append(p);
  while (log.children.length > 80) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}

let toastTimer;
function toast(text, ms = 3500) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), ms);
}

// ---------- Trang đầu ----------
const hashCode = () => { const h = (new URLSearchParams(location.search).get('p') ?? location.hash.slice(1)).trim().toUpperCase(); return /^[A-Z0-9]{5}$/.test(h) ? h : ''; };
function showHome() {
  const invited = hashCode();
  document.body.dataset.view = 'home';
  show('home', true); show('room', false); show('codeForm', !invited);
  $('homeText').textContent = invited ? tr('Bạn được mời vào phòng {0}. Nhập tên rồi vào chơi thôi.', invited)
    : tr('Tạo phòng, gửi link cho bạn bè, rồi đua ngựa về chuồng. Chơi 2 đến 4 người, thiếu người thì thêm máy.');
  $('go').textContent = invited ? tr('Vào phòng {0}', invited) : tr('Tạo phòng mới');
  renderPick(null); renderAsk(null); renderQuiz(null); ham.dong(); setWeather(''); saddleUp(null);
  B.drawBoard($('board'), 0); boardSeat = null;
  B.placeHorses([[20, 59, -1, 3], [-1, 9, 57, -1], [-1, -1, 23, 60], [58, -1, 11, 36]]);
}
const enter = msg => { store(localStorage, 'name', myName()); connect(msg); };
$('nameForm').onsubmit = e => {
  e.preventDefault();
  if (!myName()) { $('name').focus(); return toast(tr('Bạn nhập tên trước nhé')); }
  const c = hashCode();
  enter(c ? joinMsg(c) : { t: 'create', name: myName() });
};
$('codeForm').onsubmit = e => {
  e.preventDefault();
  const c = $('code').value.trim().toUpperCase();
  if (c.length !== 5) { $('code').focus(); return toast(tr('Mã phòng gồm 5 ký tự')); }
  if (!myName()) { $('name').focus(); return toast(tr('Bạn nhập tên trước nhé')); }
  enter({ ...joinMsg(c), open: false }); // gõ mã tay thì có thể gõ nhầm: báo lỗi chứ đừng mở phòng trống
};
addEventListener('hashchange', () => { const c = location.hash.slice(1).toUpperCase(); if (/^[A-Z0-9]{5}$/.test(c) && c !== code) location.href = roomPath(c); }); // link kiểu cũ

// ---------- Nút trong phòng ----------
$('share').onclick = () => navigator.share({ title: document.title, text: tr('Vào phòng {0} chơi cá ngựa với mình', room.code), url: $('link').value }).catch(() => {}); // bấm hủy thì thôi
$('copy').onclick = async () => {
  const link = $('link');
  try { await navigator.clipboard.writeText(link.value); } catch { link.select(); document.execCommand('copy'); }
  toast(tr('Đã chép link, gửi cho bạn bè đi'));
};
for (const b of document.querySelectorAll('.langBtn')) { b.textContent = lang === 'en' ? 'Tiếng Việt' : 'English'; b.lang = lang === 'en' ? 'vi' : 'en'; b.onclick = switchLang; }
$('leave').onclick = () => {
  const b = $('leave');
  if (room?.game && !room.game.over && me >= 0 && !b.dataset.sure) { // hỏi lại khi đang giữa ván
    b.dataset.sure = 1; b.textContent = tr('Bấm lần nữa để rời');
    return setTimeout(() => { delete b.dataset.sure; b.textContent = tr('Rời phòng'); }, 3000);
  }
  send({ t: 'leave' }); forget(); goHome();
};
document.querySelectorAll('[data-opt]').forEach(b => { b.onclick = () => send({ t: 'opts', [b.dataset.opt]: b.dataset.val }); });
$('start').onclick = $('rematch').onclick = () => send({ t: 'start' });
$('toLobby').onclick = () => send({ t: 'lobby' });
const roll = () => { if ($('die').disabled) return; $('die').disabled = true; send({ t: 'roll' }); };
$('die').onclick = roll;
addEventListener('keydown', e => {
  if (e.key === ' ' && !e.target.closest('input,button,summary,a')) { e.preventDefault(); roll(); }
  if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,textarea') && !$('view').hidden) $('view').click();
});
$('chatForm').onsubmit = e => { e.preventDefault(); const t = $('chatText'); if (t.value.trim()) send({ t: 'chat', text: t.value }); t.value = ''; };
$('quick').append(...QUICK.map(t => {
  const b = document.createElement('button');
  b.textContent = tr(t); b.onclick = () => send({ t: 'chat', text: t });
  return b;
}));

// ---------- Bàn 3D ----------
// Trang mở ra với bàn phẳng, rồi đổi sang 3D khi thư viện tải xong. Máy không chạy được 3D thì giữ bàn phẳng.
let solid;
async function useBoard(deep) {
  if (deep) {
    try { solid ??= await (await import('./board3d.js')).start($('stage'), { motion: () => fxLevel, onLost: () => { solid = null; useBoard(false); } }); B = solid; }
    catch (e) { console.warn('Không mở được bàn 3D:', e); show('mode', false); deep = false; }
  }
  if (!deep) { B.clearChoices(); B = flat; }
  document.body.dataset.board = deep ? '3d' : '2d';
  $('mode').textContent = tr(deep ? 'Bàn: 3D' : 'Bàn: 2D');
  show('front', false);
  boardSeat = null;
  if (room) { if (!busy) render(); } else showHome();
}
$('mode').onclick = () => { const deep = document.body.dataset.board !== '3d'; store(localStorage, 'board', deep ? '3d' : '2d'); useBoard(deep); };
const showFx = () => { document.body.dataset.fx = fxLevel; $('fx').textContent = tr(['Hiệu ứng: tắt', 'Hiệu ứng: nhẹ', 'Hiệu ứng: đầy đủ'][fxLevel]); };
$('fx').onclick = () => { fxLevel = (fxLevel + 1) % 3; store(localStorage, 'fx', String(fxLevel)); showFx(); setWeather(document.body.dataset.season ?? ''); };
showFx();
$('showRules').onclick = () => { $('rules').open = true; $('rules').scrollIntoView({ behavior: fxLevel ? 'smooth' : 'auto' }); };
$('front').onclick = () => solid?.resetView();
$('stage').addEventListener('viewchange', e => show('front', e.detail));

$('name').value = store(localStorage, 'name') ?? '';
showHome();
useBoard(store(localStorage, 'board') !== '2d');
setInterval(() => { if (code) fetch('/healthz', { cache: 'no-store' }).catch(() => {}); }, 240_000); // còn người trong phòng thì giữ máy chủ thức
$('inApp').hidden = !/Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|TikTok|musical_ly/i.test(navigator.userAgent);
$('go').disabled = $('goCode').disabled = false; // khóa sẵn trong HTML để không bấm trước khi trang tải xong
// Đang ngồi trong phòng này rồi (tải lại trang, mở lại link): vào thẳng.
const again = hashCode();
if (again && (store(sessionStorage, 'seat-' + again) || store(localStorage, 'seat-' + again))) connect(joinMsg(again));
