import { tr } from './i18n.js';

// Đàm thoại trong phòng: âm thanh đi thẳng giữa các trình duyệt (WebRTC), máy chủ chỉ chuyển lời mời kết nối.
// Mỗi lần vào đàm thoại được máy chủ cấp một số mới; người có số lớn hơn (vào sau) là người gọi trước.
const TALK = .02;      // âm lượng từ mức này trở lên thì coi là đang nói
const RETRIES = 3;     // số lần nối lại khi đứt đường truyền
// Mở trang với ?turn=1 để thử máy chủ TURN: máy này chỉ được đi đường trung chuyển, rồi báo kết quả.
const TEST = new URLSearchParams(location.search).get('turn') === '1';

export function createVoice({ send, toast: show, onChange }) {
  const toast = (text, ms) => show(tr(text), ms);
  let on = false, muted = false, stream = null, my = 0, list = [], ice = [], ctx = null, timer = 0, visit = 0, self = null;
  const peers = new Map(); // số → {pc, audio, state, off, talk, chain, ...}

  const hushed = new Set(); // tên những người mình đã tắt tiếng, để họ rớt mạng vào lại vẫn im
  const nameOf = id => list.find(x => x.id === id)?.name;

  const hasTurn = () => JSON.stringify(ice).includes('"turn');
  const usable = () => !!(navigator.mediaDevices?.getUserMedia && globalThis.RTCPeerConnection);

  async function join() {
    if (on) return;
    if (!usable()) return toast('Trình duyệt chỉ mở micro trên link https. Bạn hãy vào game bằng link https nhé.', 6000);
    on = true; muted = false;
    const v = ++visit;
    onChange();
    try { ctx ??= new AudioContext(); ctx.resume(); } catch {} // phải mở ngay trong lúc bấm nút
    let mic = null, why = '';
    try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { why = e.name === 'NotAllowedError' ? 'Bạn chưa cho phép dùng micro' : 'Không mở được micro'; }
    if (v !== visit) return mic?.getTracks().forEach(t => t.stop()); // đã rời phòng trong lúc chờ xin phép
    stream = mic;
    if (why) show(tr('{0}, nên bạn chỉ nghe được thôi.', tr(why)), 6000);
    self = meter(stream);
    stream?.getAudioTracks()[0].addEventListener('ended', () => { if (v === visit) toast('Micro vừa bị ngắt. Bạn rời rồi vào lại đàm thoại nhé.', 6000); });
    timer = setInterval(listen, 150);
    send({ t: 'voice', on: true, mic: !!stream });
    onChange();
  }

  function stop() {
    if (!on) return;
    visit++; on = false; my = 0;
    clearInterval(timer);
    for (const id of [...peers.keys()]) hangUp(id);
    stream?.getTracks().forEach(t => t.stop()); // tắt hẳn đèn micro
    stream = self = null;
    onChange();
  }
  const leave = () => { if (on) { stop(); send({ t: 'voice', on: false }); } };

  function toggleMic() {
    if (!stream) return;
    muted = !muted;
    stream.getAudioTracks().forEach(t => { t.enabled = !muted; });
    send({ t: 'voice', muted });
    onChange();
  }

  // ---------- Danh sách người trong đàm thoại, do máy chủ gửi ----------
  function sync(m) {
    list = m.list;
    if (m.full) { stop(); toast('Đàm thoại đã đủ người.'); }
    if (on && m.you) {
      if (my && my !== m.you) for (const id of [...peers.keys()]) hangUp(id);
      const first = !my;
      my = m.you; ice = m.ice ?? ice;
      if (TEST && first && !hasTurn()) toast('Thử TURN: máy chủ game chưa được khai báo TURN.', 15000);
      for (const id of [...peers.keys()]) if (!list.some(x => x.id === id)) hangUp(id);
      for (const x of list) if (x.id !== my && !peers.has(x.id)) { const p = open(x.id); if (my > x.id) offer(p); }
    }
    onChange();
  }
  // Mạng chập chờn: đường nối với máy chủ vừa mở lại thì xin vào đàm thoại lần nữa.
  function rejoin() { if (on && timer && my) { send({ t: 'voice', on: true, mic: !!stream }); if (muted) send({ t: 'voice', muted }); } }

  // ---------- Kết nối với từng người ----------
  function open(id) {
    const pc = new RTCPeerConnection({ iceServers: ice, ...(TEST && { iceTransportPolicy: 'relay' }) });
    const p = { id, pc, state: 'wait', off: false, talk: false, tries: 0, chain: Promise.resolve(), out: [], meter: null };
    p.audio = new Audio(); p.audio.autoplay = true; p.audio.setAttribute('playsinline', '');
    p.off = p.audio.muted = hushed.has(nameOf(id));
    peers.set(id, p);
    if (TEST && hasTurn()) p.test = setTimeout(() => toast('Thử TURN: KHÔNG nối được. Kiểm tra lại tên và mật khẩu TURN.', 15000), 20000);
    pc.ontrack = e => {
      const s = e.streams[0] ?? new MediaStream([e.track]);
      p.audio.srcObject = s; p.audio.play().catch(() => {});
      p.meter = meter(s);
    };
    pc.onicecandidate = e => { // gom nhiều đường kết nối vào một tin
      if (!e.candidate) return;
      p.out.push(e.candidate.toJSON());
      p.flush ??= setTimeout(() => { p.flush = null; for (const list = p.out.splice(0); list.length;) tell(p, { ice: list.splice(0, 8) }); }, 120);
    };
    pc.onconnectionstatechange = () => {
      if (peers.get(id) !== p) return;
      const s = pc.connectionState;
      p.state = s === 'connected' ? 'ok' : s === 'failed' ? 'fail' : 'wait';
      if (s === 'connected') { p.tries = 0; if (p.test) { clearTimeout(p.test); p.test = null; toast('Thử TURN: hoạt động tốt.', 15000); } }
      if (s === 'failed' && my > id && p.tries++ < RETRIES) { p.state = 'wait'; offer(p, true); }
      onChange();
    };
    return p;
  }
  function hangUp(id) {
    const p = peers.get(id);
    peers.delete(id);
    clearTimeout(p.flush); clearTimeout(p.test);
    p.pc.close(); p.audio.srcObject = null;
  }
  const tell = (p, data) => { if (peers.get(p.id) === p) send({ t: 'rtc', to: p.id, data }); };
  // Các bước với cùng một người chạy lần lượt, để mô tả luôn tới trước đường kết nối.
  const then = (p, f) => { p.chain = p.chain.then(() => peers.get(p.id) === p && f()).catch(e => console.warn('Đàm thoại:', e)); };

  const offer = (p, iceRestart = false) => then(p, async () => {
    if (!p.pc.getTransceivers().length) {
      if (stream) p.pc.addTrack(stream.getAudioTracks()[0], stream);
      else p.pc.addTransceiver('audio', { direction: 'recvonly' });
    }
    await p.pc.setLocalDescription(await p.pc.createOffer({ iceRestart }));
    tell(p, { sdp: p.pc.localDescription });
  });

  function receive({ from, data }) {
    if (!on || !my || !list.some(x => x.id === from)) return;
    const p = peers.get(from) ?? open(from);
    then(p, async () => {
      if (data?.sdp) {
        await p.pc.setRemoteDescription(data.sdp);
        if (data.sdp.type !== 'offer') return;
        if (stream && !p.pc.getSenders().some(s => s.track)) p.pc.addTrack(stream.getAudioTracks()[0], stream);
        await p.pc.setLocalDescription(await p.pc.createAnswer());
        tell(p, { sdp: p.pc.localDescription });
      } else if (Array.isArray(data?.ice)) for (const c of data.ice) await p.pc.addIceCandidate(c);
    });
  }

  // ---------- Ai đang nói ----------
  function meter(s) {
    if (!ctx || !s) return null;
    try {
      const a = ctx.createAnalyser(), buf = new Float32Array(a.fftSize = 512);
      ctx.createMediaStreamSource(s).connect(a);
      return () => { a.getFloatTimeDomainData(buf); return Math.sqrt(buf.reduce((t, x) => t + x * x, 0) / buf.length); };
    } catch { return null; }
  }
  let selfTalk = false;
  function listen() {
    let changed = false;
    const me = !muted && (self?.() ?? 0) > TALK;
    if (me !== selfTalk) { selfTalk = me; changed = true; }
    for (const p of peers.values()) { const t = (p.meter?.() ?? 0) > TALK; if (t !== p.talk) { p.talk = t; changed = true; } }
    if (changed) onChange();
  }

  // Tắt tiếng một người chỉ ở máy mình.
  function hush(id) { const p = peers.get(id); if (p) { p.off = p.audio.muted = !p.off; hushed[p.off ? 'add' : 'delete'](nameOf(id)); onChange(); } }

  return {
    usable, join, leave, stop, toggleMic, sync, receive, rejoin, hush,
    get on() { return on; }, get muted() { return muted; }, get mic() { return !!stream; }, get waiting() { return on && !my; },
    people: () => list.map(x => { const p = peers.get(x.id), mine = on && x.id === my; return { ...x, mine, off: !!p?.off, talk: mine ? selfTalk : !!p?.talk && !p.off, state: mine || !on ? 'ok' : p?.state ?? 'wait' }; }),
  };
}
