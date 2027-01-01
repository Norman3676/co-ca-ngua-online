// Hầm thi trên máy người chơi: điều khiển, tự tính né đạn cho mình, rồi vẽ. Luật trận nằm ở máy chủ (hamthi/tran.js).
import { T, W, H, DAY, R, PHONG, TREN, BAN, LAN, DO, clamp, di, danTat } from './chung.js';
import * as V from './ve.js';
import { am, datTieng, moTieng } from './tieng.js';
import { tr } from '../i18n.js';

const { sin, min, max, abs, floor, hypot, random, PI } = Math, $ = id => document.getElementById(id), rnd = (a, b) => a + random() * (b - a);
const PHIM = { ArrowLeft: 'a', ArrowRight: 'd', ArrowUp: 'w', ArrowDown: 's', KeyA: 'a', KeyD: 'd', KeyW: 'w', KeyS: 's' };
const DUOI = 3 * 178 + 12; // màn hình dọc: chỗ xếp ba bảng câu hỏi bên dưới phòng

// gui: gửi tin cho máy chủ; coTieng: người chơi có đang bật âm thanh không.
export function taoHam({ gui, coTieng }) {
  const cv = $('hamCv'), x = cv.getContext('2d'), tamTay = matchMedia('(pointer: coarse)');
  let G = null, toi = 0, che = 'nghi', dem = 0; // che: nghi (đóng) | doc (đọc luật) | choi | het; toi: số của mình, 0 là người xem
  const moi = ds => ({ t: 0, phong: 0, loai: 'do', tren: T, ban: [], nguoi: ds.map(p => ({ ...p, x: W / 2, y: H * .74, tx: W / 2, ty: H * .74, vx: 0, vy: 0, huong: 1, buoc: 0, mau: 4, toida: 4, mien: 0, toc: 235, toi: p.id === toi })), quai: [], boss: null, de: [], cu: new Map(), be: [], dan: [], duong: [], lao: null, but: [], hat: [], chu: [], rung: 0, vao: .5, con: 0 });
  const ta = () => G?.nguoi.find(p => p.toi), ai = id => G.nguoi.find(p => p.id === id);
  function datPhong(i) { Object.assign(G, { phong: i, loai: PHONG[i], tren: TREN(PHONG[i]), ban: BAN(PHONG[i]), quai: [], boss: null, be: [], dan: [], duong: [], lao: null, but: [], vao: .5 }); am('cua'); }

  // ---------- Tin từ máy chủ ----------
  function nhan(m) {
    if (m.k === 'vao') {
      toi = m.you; G = moi(m.nguoi); datPhong(m.phong); G.tang = m.tang; G.dich = m.loai;
      const p = ta(); if (p) { p.x = p.tx = m.x; p.y = p.ty = m.y; }
      moTieng(); datTieng(coTieng()); mo(); m.doc > .3 ? doc(m) : batDau();
    } else if (!G) return;
    else if (m.k === 'bang') { const c = new Map(G.de.map(d => [d.id, d])); for (const d of G.de) if (d.nut) G.cu.set(d.id, d.nut); G.de = m.de.map(d => ({ tv: d.t, nut: [], ...c.get(d.id), ...d, cho_: d.khoa ? null : undefined })); }
    else if (m.k === 's') { if (che === 'doc') batDau(); anh(m); }
    else if (m.k === 'het') { che = 'het'; G.dan = []; G.duong = []; can = null; }
  }
  function anh(m) { // ảnh chụp trận từ máy chủ, 25 lần mỗi giây
    if (m.ph !== G.phong) datPhong(m.ph);
    G.con = m.con;
    for (const [id, px, py, h, c, mau, td, guc, mien, khien, ck, mat, toc, lay] of m.n) { const p = ai(id); if (!p) continue; Object.assign(p, { mau, toida: td, khien: !!khien, coKhien: !!ck, mat: !!mat, toc, lay: !!lay }); if (guc && !p.guc) p.buoc = 0; p.guc = !!guc; if (p.toi) { if (guc) { p.x = px; p.y = py; } } else { p.tx = px; p.ty = py; p.huong = h; p.chay = c; p.mien = mien; } }
    const q = new Map(G.quai.map(o => [o.id, o])); G.quai = m.q.map(([id, loai, qx, qy, z, gian, choang, bn, t, nhay]) => { const o = q.get(id) ?? { id, loai, x: qx, y: qy, dau: 0, vx: 0 }; if (gian > (o.gian ?? 0)) { am('gian'); no(o.x, o.y - 20, '#ff5b45', 6, 90); } return Object.assign(o, { tx: qx, ty: qy, z, gian, choang, ban: bn, t, nhay }); });
    if (m.b) { const [bx, by, mau, day, gian, choang, nham, lao] = m.b, b = G.boss ??= { x: bx, y: by, lun: 0, gian: 0, chet: 0 }; if (gian > b.gian) { am('gian'); b.lun = .3; } Object.assign(b, { tx: bx, ty: by, mau, day, gian, choang, nham, lao }); }
    G.be = m.be.map(o => ({ ...o })); for (const [id, t, khoa] of m.dt) { const d = G.de.find(d => d.id === id); if (d) { d.t = t; d.khoa = khoa; if (abs(d.tv - t) > .5) d.tv = t; } } for (const e of m.e) xay(e);
  }
  const no = (px, py, mau, n = 10, v = 160) => { for (let i = 0; i < n; i++) { const g = rnd(0, PI * 2), k = rnd(.3, 1) * v; G.hat.push({ x: px, y: py, vx: Math.cos(g) * k, vy: sin(g) * k, t: 0, d: rnd(.3, .7), r: rnd(3, 8), mau }); } };
  const noi = (px, py, s, mau = '#fff', kc = 26) => G.chu.push({ x: px, y: py, s, mau, co: kc, t: 0 });
  const nut = (id, s) => (G.cu.get(id) ?? G.de.find(d => d.id === id)?.nut ?? []).find(n => n.s === s);
  function xay([k, ...a]) { // sự kiện: chỉ để vẽ và phát tiếng, luật đã tính ở máy chủ
    const b = G.boss;
    if (k === 'phong') for (const [id, px, py] of a[0]) { const p = ai(id); if (p) Object.assign(p, { x: px, y: py, tx: px, ty: py, vx: 0, vy: 0 }); }
    if (k === 'd') { G.dan.push({ x: a[0], y: a[1], vx: a[2], vy: a[3], r: a[4], t: 0 }); if (!G.tiengBan || G.t - G.tiengBan > .08) { am('ban'); G.tiengBan = G.t; } }
    if (k === 'lan') { G.duong.push({ ngang: !!a[0], v: a[1], cho: a[2], t: 0 }); am('lan'); }
    if (k === 'lao') { G.lao = { x0: a[0], y0: a[1], x1: a[2], y1: a[3], t: 0 }; am('gian'); }
    if (k === 'dam') { G.rung = 9; no(a[0], a[1], '#e8c48a', 16, 260); am('bup'); }
    if (k === 'xoadan') { for (const d of G.dan) no(d.x, d.y, '#c9b3ff', 2, 60); G.dan = []; G.duong = G.duong.filter(l => l.t >= l.cho); }
    if (k === 'de') am('de');
    if (k === 'dung') { G.daDung = true; const p = ai(a[0]), n = nut(a[1], a[2]), nx = n ? n.x + n.w / 2 : p.x, ny = n ? n.y + n.h + 24 : p.y - 40; noi(nx, ny, a[3] ? tr('Nhanh quá!') : p.toi ? tr('Đúng rồi!') : tr('{0} đúng!', p.ten), '#fff3a8', 28); no(nx, ny - 30, '#8df09a', 14, 240); am('dung'); if (a[4] && b) { noi(b.x, b.y - 210, tr('ĐÒN ĐÔI!'), '#ffd35c', 48); am('doi'); G.rung = 12; } }
    if (k === 'sai') { const p = ai(a[0]), n = nut(a[1], a[2]); noi(n ? n.x + n.w / 2 : p.x, n ? n.y + n.h + 24 : p.y - 40, p.toi ? tr('Sai rồi!') : tr('{0} sai!', p.ten), '#ff8a7a', 28); G.rung = 7; am('sai'); }
    if (k === 'hoi' && b) { noi(b.x, b.y - 180, '+' + a[0], '#8df09a', 32); b.lun = .3; }
    if (k === 'but') G.but.push({ tu: ai(a[0]), dich: a[1], t: -a[2] });
    if (k === 'an') { if (!a[0]) { if (!b) return; b.lun = .35; G.rung = 8; no(b.x, b.y - 50, '#fff', 16, 240); noi(b.x + rnd(-24, 24), b.y - 180, '−' + a[1], '#ffd35c', 34); } else { const q = G.quai.find(q => q.id === a[0]); if (q) { q.dau = .2; noi(q.x, q.y - 44, tr('Còn nữa!'), '#ffd35c', 24); } } am('bup'); }
    if (k === 'chet') { const q = G.quai.find(q => q.id === a[0]); if (q) no(q.x, q.y, q.loai === 'tay' ? '#f79bb2' : '#5b2fa8', 18, 220); am('no'); }
    if (k === 'do' || k === 'dau') { const p = ai(a[0]); if (k === 'do') { noi(p.x, p.y - 40, tr('Đỡ!'), '#ffd35c'); no(p.x, p.y, '#ffd35c'); } else { no(p.x, p.y, '#e23b3b', 14); if (p.toi) G.rung = 9; } am(k); }
    if (k === 'guc') { const p = ai(a[0]); noi(p.x, p.y - 50, p.toi ? tr('Bạn gục rồi!') : tr('{0} gục rồi!', p.ten), '#ff8a7a', 32); am('guc'); }
    if (k === 'cuu') { const p = ai(a[1]); noi(p.x, p.y - 50, tr('Đứng dậy nào!'), '#8df09a', 32); no(p.x, p.y, '#8df09a', 22, 260); p.mien = 2.2; am('cuu'); }
    if (k === 'nhat') { const p = ai(a[0]); (p.do ??= []).push(a[1]); noi(p.x, p.y - 50, `${tr(DO[a[1]].ten)}!`, '#fff3a8', 28); no(p.x, p.y, '#ffd35c', 18, 220); am('nhat'); }
    if (k === 'thang') { if (b) b.chet = .01; G.dan = []; G.duong = []; am('thang'); }
    if (k === 'thua') am('thua');
  }

  // ---------- Điều khiển: WASD và chuột; màn cảm ứng thì một ngón kéo để chạy, ngón kia chạm đáp án ----------
  const phim = new Set(), dangMo = () => che !== 'nghi';
  let can = null, chuot = null, tl = 1, dpr = 1, kieu = 'ngang', nhin = W, cam = 0; // kieu: ngang | ben | duoi; nhin: thấy được bề rộng bao nhiêu; cam: mép trái đang nhìn
  addEventListener('keydown', e => { if (PHIM[e.code] && dangMo() && !e.target.closest?.('input,textarea')) { phim.add(PHIM[e.code]); e.preventDefault(); } });
  addEventListener('keyup', e => phim.delete(PHIM[e.code]));
  addEventListener('blur', () => { phim.clear(); can = null; });
  const diem = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / tl + cam, (e.clientY - r.top) / tl]; };
  const nutO = q => { for (const d of [...G.de].reverse()) for (const n of d.nut) if (V.trong(n, q)) return [d, n.s]; };
  $('hamSan').addEventListener('pointerdown', e => {
    if (che !== 'choi' || !ta()) return;
    e.preventDefault(); const n = nutO(diem(e));
    if (n) { const [d, s] = n; if (!ta().guc && d.khoa <= 0 && !d.bo.includes(s)) { d.cho_ = s; gui({ t: 'ham', k: 'chon', id: d.id, s }); } return; }
    if (e.pointerType !== 'mouse' && !can) can = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
  });
  $('hamSan').addEventListener('pointermove', e => { if (che !== 'choi') return; chuot = e.pointerType === 'mouse' ? diem(e) : null; cv.style.cursor = chuot && nutO(chuot) ? 'pointer' : ''; });
  addEventListener('pointermove', e => { if (can?.id !== e.pointerId) return; let a = e.clientX - can.x0, b = e.clientY - can.y0; const l = hypot(a, b); if (l > 52) { can.x0 += a * (1 - 52 / l); can.y0 += b * (1 - 52 / l); a *= 52 / l; b *= 52 / l; } can.dx = a; can.dy = b; });
  for (const s of ['pointerup', 'pointercancel']) addEventListener(s, e => { if (can?.id === e.pointerId) can = null; });
  const lai = () => { if (can) return hypot(can.dx, can.dy) < 7 ? [0, 0] : [can.dx / 36, can.dy / 36]; const k = c => (phim.has(c) ? 1 : 0); return [k('d') - k('a'), k('s') - k('w')]; };

  // ---------- Mỗi khung hình ----------
  let guiLuc = 0, guiCu = '';
  function trung() { const p = ta(); p.mien = 1.2; gui({ t: 'ham', k: 'trung', p: G.phong }); }
  function buoc(dt) {
    G.t += dt; G.vao = max(0, G.vao - dt); G.rung = max(0, G.rung - dt * 26); const p = ta(), b = G.boss, ph = { tren: G.tren, ban: G.ban, mo: false };
    for (const L of [G.hat, G.chu]) for (let i = L.length; i--;) { const o = L[i]; o.t += dt; if (o.vx !== undefined) { o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= .94; o.vy *= .94; } if (o.t > (o.d ?? 1)) L.splice(i, 1); }
    let [ix, iy] = p && !p.guc && che === 'choi' ? lai() : [0, 0]; const l = hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    if (p) { p.vx += (ix * p.toc - p.vx) * min(1, dt * 14); p.vy += (iy * p.toc - p.vy) * min(1, dt * 14); if (p.guc) p.vx = p.vy = 0; else di(p, p.vx * dt, p.vy * dt, ph, R); if (abs(p.vx) > 20) p.huong = p.vx > 0 ? 1 : -1; p.buoc += hypot(p.vx, p.vy) * dt; p.mien = max(0, p.mien - dt); }
    const em = min(1, dt * 13);
    for (const o of G.nguoi) if (!o.toi) { const nx = (o.tx - o.x) * em, ny = (o.ty - o.y) * em; o.x += nx; o.y += ny; o.vx = o.chay ? 100 : 0; o.vy = 0; o.buoc += o.chay ? hypot(nx, ny) : 0; }
    for (const q of G.quai) { q.x += (q.tx - q.x) * em; q.y += (q.ty - q.y) * em; q.dau = max(0, q.dau - dt); q.choang = max(0, q.choang - dt); q.t -= dt; }
    if (b) { const e2 = min(1, dt * 20); b.x += (b.tx - b.x) * e2; b.y += (b.ty - b.y) * e2; b.lun = max(0, b.lun - dt); b.choang = max(0, b.choang - dt); if (b.chet) { b.chet += dt; if (random() < dt * 14 && b.chet < 1.7) { no(b.x + rnd(-50, 50), b.y + rnd(-140, 20), ['#fff', '#ffd35c', '#c9b3ff'][floor(random() * 3)], 10, 200); am('no'); } } }
    if (G.lao && (G.lao.t += dt) > 1.4) G.lao = null; for (const d of G.de) { d.tv += dt; if (d.khoa > 0) d.khoa = max(0, d.khoa - dt); }
    for (const o of G.but) { o.t += dt; const d = o.dich ? G.quai.find(q => q.id === o.dich) : b; if (d) { o.dx = d.x; o.dy = d.y - (o.dich ? 10 : 70); } } G.but = G.but.filter(o => o.t < .32 && o.dx !== undefined);
    // trúng đòn: chỉ tính cho mình
    const so = p && !p.guc && p.mien <= 0 && !G.vao && che === 'choi' && !b?.chet;
    G.dan = G.dan.filter(d => { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; if (so && p.mien <= 0 && hypot(d.x - p.x, d.y - p.y + 4) < d.r + R - 8) { trung(); return false; } if (danTat(d, G)) { no(d.x, d.y, '#7a4fd0', 3, 60); return false; } return true; });
    for (const d of G.duong) { const cu = d.t; d.t += dt; if (cu < d.cho && d.t >= d.cho) am('phun'); if (so && p.mien <= 0 && d.t >= d.cho && d.t < d.cho + .22 && abs((d.ngang ? p.y : p.x) - d.v) < LAN + 9) trung(); } G.duong = G.duong.filter(d => d.t < d.cho + .3);
    if (so && p.mien <= 0) { if (b && b.choang <= 0 && hypot(b.x - p.x, (b.y - p.y) * 1.25) < 58) trung(); for (const q of G.quai) if (q.choang <= 0 && q.z < 14 && hypot(q.x - p.x, q.y - p.y) < 28) { trung(); break; } }
    // báo vị trí cho máy chủ, tối đa 20 lần mỗi giây
    if (p && che === 'choi' && G.t - guiLuc > .05) { const m = { t: 'ham', k: 'di', x: Math.round(p.x), y: Math.round(p.y), h: p.huong, c: hypot(p.vx, p.vy) > 25 ? 1 : 0, p: G.phong }, s = JSON.stringify(m); if (s !== guiCu || G.t - guiLuc > .4) { gui(m); guiCu = s; guiLuc = G.t; } }
    // màn dọc chỉ thấy một khúc phòng: máy quay đi theo mình
    const theo = p ?? G.nguoi.find(o => !o.guc && !o.mat), dich = clamp((theo?.x ?? W / 2) - nhin / 2, 0, max(0, W - nhin)); cam += (dich - cam) * min(1, dt * 7);
  }

  // ---------- Vẽ ----------
  function co() {
    const r = $('hamSan').getBoundingClientRect(); if (!r.width || !r.height) return;
    dpr = min(devicePixelRatio || 1, 2.5); kieu = r.width < r.height * .95 ? 'duoi' : tamTay.matches ? 'ben' : 'ngang';
    const cao = kieu === 'duoi' ? H + DUOI : H; tl = kieu === 'duoi' ? min(r.height / cao, r.width / 470) : min(r.width / (W + (kieu === 'ben' ? V.COT : 0)), r.height / H);
    nhin = kieu === 'duoi' ? min(W, r.width / tl) : W; const rong = kieu === 'ben' ? W + V.COT : nhin;
    cv.style.width = rong * tl + 'px'; cv.style.height = cao * tl + 'px'; cv.style.marginTop = max(0, (r.height - cao * tl) / 2) + 'px'; cv.width = rong * tl * dpr; cv.height = cao * tl * dpr;
    if (kieu !== 'duoi') cam = 0;
  }
  const khuBang = () => (kieu === 'ben' ? { x: W + V.COT / 2, tren: 6, buoc: 192, rong: 396 } : kieu === 'duoi' ? { x: cam + nhin / 2, tren: H + 8, buoc: 178, rong: min(nhin - 44, 560), duoi: true } : null);
  function ve() {
    V.dat(x, G, 'choi'); x.setTransform(tl * dpr, 0, 0, tl * dpr, 0, 0); if (kieu !== 'ngang') { x.fillStyle = '#143530'; x.fillRect(0, 0, W + V.COT, H + DUOI); } x.translate(-cam, 0);
    if (G.rung > 0 && !V.it) x.translate(rnd(-1, 1) * G.rung * .6, rnd(-1, 1) * G.rung * .6);
    const b = G.boss, { chu, o_, h_, d_, MUC } = V, p = ta(), giua = cam + nhin / 2;
    V.veSan(); if (G.lao) V.veLao(G.lao); G.duong.forEach(V.veDuong); G.be.forEach(V.veBe); G.nguoi.forEach(o => V.veMau(o, G.t));
    const ds = [...G.ban.map(b => [b.y + T, () => V.veBan(b)]), ...G.quai.map(q => [q.y + 14, () => V.veQuai(q)]), ...G.nguoi.map(o => [o.y + 20, () => { V.veTro(o); if (G.nguoi.length > 1) V.veTen(o); }])]; if (b) ds.push([b.y + 24, () => V.veXe(b)]); ds.sort((a, c) => a[0] - c[0]).forEach(d => d[1]());
    if (b && !b.chet && b.nham && G.nguoi.length > 1) { const n = ai(b.nham); if (n && !n.guc && !n.mat) V.veNham(n, G.t); }
    for (const o of G.but) { if (o.t < 0 || o.dx === undefined || !o.tu) continue; const k = o.t / .32, a = o.tu.x + (o.dx - o.tu.x) * k, c = o.tu.y - 20 + (o.dy - o.tu.y + 20) * k - sin(k * PI) * 60; x.save(); x.translate(a, c); x.rotate(G.t * 22); x.scale(1.7, 1.7); h_(-5, -18, 10, 28, 3, V.KHAN[o.tu.id], 3); d_([[-5, 10], [0, 22], [5, 10]], '#ffe6c2', 3); x.restore(); }
    for (const d of G.dan) { const s = min(1, d.t * 8); o_(d.x, d.y, (d.r + 3.5) * s, undefined, '#fff', 0); o_(d.x, d.y, d.r * s, undefined, '#5b22b8', 2.5); o_(d.x - d.r * .3, d.y - d.r * .35, d.r * .26 * s, undefined, '#d9c7ff', 0); }
    for (const h of G.hat) { x.globalAlpha = max(0, 1 - h.t / h.d); o_(h.x, h.y, h.r * (1 - h.t / h.d * .5), undefined, h.mau, 0); } x.globalAlpha = 1;
    if (b && !b.chet) { const w = min(440, nhin - 60), a = giua - w / 2, k = max(0, b.mau / b.day), y = H - 41; h_(a, y, w, 22, 11, '#0f2925', 4, MUC); if (k > .02) h_(a + 3, y + 3, (w - 6) * k, 16, 8, '#e23b3b', 0); chu(tr('Giám thị Xe'), giua, y + 12, 17, '#fff', 4, MUC); }
    const khu = khuBang(); for (const d of G.de) if (!b?.chet && che === 'choi') V.veBang(d, { khu, chuot, cham: 1, cua: d.cuu ? ai(d.cuu) : d.cua ? G.quai.find(q => q.id === d.cua) : b });
    if (khu?.duoi && !G.de.length && che === 'choi') chu(tr('Câu hỏi sẽ hiện ở đây'), giua, H + 90, 24, '#7fa59b');
    const goi = (s, y) => chu(s, giua, y, 25, MUC, 6, '#f7f1e1');
    if (G.be.length) goi(tr(p && !p.lay ? 'Mỗi người chọn một món' : 'Chờ bạn mình chọn'), H * .2);
    if (G.loai === 'quai' && G.de.length && !G.daDung) goi(tr('Bấm đáp án đúng để hạ con cùng màu'), DAY - 24);
    if (p?.guc && !b?.chet && G.nguoi.some(o => !o.guc && !o.mat)) goi(tr('Chờ bạn tới đứng cạnh và giải câu cứu'), DAY - 24);
    for (const c of G.chu) { x.globalAlpha = 1 - max(0, c.t - .6) / .4; chu(c.s, clamp(c.x, cam + 100, cam + nhin + (kieu === 'ben' ? V.COT : 0) - 100), c.y - c.t * 34, c.co * min(1, .6 + c.t * 4), c.mau, 7, MUC); } x.globalAlpha = 1;
    if (G.vao > 0) { x.fillStyle = `rgb(15 38 34 / ${G.vao / .5})`; x.fillRect(0, 0, W, H); }
    if (can) { const r = cv.getBoundingClientRect(), a = (can.x0 - r.left) / tl + cam, c = (can.y0 - r.top) / tl; x.globalAlpha = .35; o_(a, c, 52 / tl, undefined, '#fff', 0); x.globalAlpha = .8; o_(a + can.dx / tl, c + can.dy / tl, 24 / tl, undefined, MUC, 0); x.globalAlpha = 1; }
  }
  let cu = '';
  function thanh() { // tên, máu và đồ của từng người ở đầu trang
    const gio = Math.ceil(G.con); $('hamGio').textContent = che === 'choi' ? `0:${String(min(59, gio % 60)).padStart(2, '0')}`.replace(/^0/, floor(gio / 60)) : ''; $('hamGio').classList.toggle('gap', gio <= 10);
    const k = JSON.stringify(G.nguoi.map(p => [p.ten, p.mau, p.toida, p.do, p.guc, p.mat])); if (k === cu) return; cu = k;
    $('hamDoi').replaceChildren(...G.nguoi.map(p => {
      const d = document.createElement('div'), b = document.createElement('b'), t = document.createElement('span');
      d.className = `ng${p.guc ? ' guc' : ''}${p.mat ? ' mat' : ''}${p.toi ? ' toi' : ''}`; d.style.setProperty('--c', V.KHAN[p.id]); b.textContent = p.toi ? tr('Bạn') : p.ten;
      t.className = 'tim'; t.setAttribute('role', 'img'); t.setAttribute('aria-label', tr('Máu {0} trên {1}', +p.mau, +p.toida)); t.innerHTML = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M13 23C-3 12 5 1 13 8c8-7 16 4 0 15z"/></svg>'; t.append(String(max(0, p.mau)));
      d.append(b, t, ...(p.do ?? []).map(id => { const c = document.createElement('canvas'), y = c.getContext('2d'); c.width = c.height = 80; c.title = `${tr(DO[id].ten)}: ${tr(DO[id].ta)}`; y.translate(40, 40); y.scale(1.4, 1.4); V.dat(y, G, 'choi'); V.veDo(id); return c; }));
      return d;
    }));
  }

  // ---------- Mở, đóng, thẻ đọc luật và bảng kết quả ----------
  const the = (...con) => { const d = document.createElement('div'); d.className = 'hamThe'; d.append(...con); $('hamMan').replaceChildren(d); $('hamMan').hidden = false; return d; };
  const o = (t, s, c = '') => { const e = document.createElement(t); e.textContent = s; e.className = c; return e; };
  function mo() { $('ham').hidden = false; document.body.dataset.ham = '1'; document.activeElement?.blur?.(); cu = ''; co(); if (che === 'nghi') { truoc = performance.now(); requestAnimationFrame(vong); } che = 'doc'; }
  function doc(m) {
    const xe = m.loai === 'boss', dem_ = o('p', '', 'hamDem');
    the(o('h2', tr('Hầm thi, tầng {0}', +m.tang)), o('p', tr(xe ? 'Giám thị Xe canh tầng này. Trả lời đúng để ra đòn, thay nhau trả lời thì đòn mạnh hơn. Thấy vạch đỏ thì né ra.' : 'Cả bàn cùng xuống hầm. Bấm đáp án đúng để hạ con quái cùng màu, và né đạn của chúng.')),
      o('p', tr(tamTay.matches ? 'Một ngón kéo trong phòng để chạy, ngón kia chạm đáp án.' : 'Phím WASD hoặc mũi tên để chạy, chuột bấm đáp án.')),
      o('p', tr(xe ? 'Thắng: ai có công được 2 vật phẩm, giỏi nhất được 3. Thua: ngựa dẫn đầu của từng người lùi 6 ô.' : 'Thắng: ai có công được 1 vật phẩm, giỏi nhất được 2. Thua: ngựa dẫn đầu của từng người lùi 6 ô.'), 'hamThuong'), dem_);
    const het = performance.now() + m.doc * 1000, tick = () => { dem_.textContent = tr('Vào hầm sau {0} giây', max(0, Math.ceil((het - performance.now()) / 1000))); };
    clearInterval(dem); tick(); dem = setInterval(tick, 200);
  }
  function batDau() { clearInterval(dem); che = 'choi'; $('hamMan').hidden = true; }
  // r: kết quả máy chủ đã tính; ten: tên theo ghế; mon: tên vật phẩm của bàn cờ
  function ketQua(r, ten, mon) {
    if (!G) return false;
    che = 'het'; can = null; phim.clear(); const bang = document.createElement('table'), hang = (t, ds) => { const e = document.createElement('tr'); e.append(...ds.map(s => o(t, s))); return e; };
    bang.append(hang('th', ['', tr('Đúng'), tr('Sai'), tr('Cứu'), tr('Phần thưởng')]), ...r.people.map(p => { const e = hang('td', [ten(p.seat), p.dung, p.sai, p.cuu, r.won[p.seat]?.map(mon).join(', ') ?? (r.back.includes(p.seat) ? tr('lùi 6 ô') : '')]); e.style.setProperty('--c', V.KHAN[p.seat + 1]); if (p.seat === r.best) e.className = 'nhat'; return e; }));
    the(o('h2', tr(r.thang ? 'Qua tầng {0}!' : 'Thua ở tầng {0}', +r.tang)), o('p', tr(r.thang ? (r.loai === 'boss' ? 'Giám thị Xe đã đổ.' : 'Quái đã sạch bóng.') : 'Giám thị Xe leo lên bàn cờ, đẩy lùi ngựa dẫn đầu của từng người.')), bang);
    return true;
  }
  function dong() { if (che === 'nghi') return; clearInterval(dem); che = 'nghi'; G = null; can = null; phim.clear(); $('ham').hidden = true; $('hamMan').hidden = true; delete document.body.dataset.ham; }

  new ResizeObserver(() => { if (dangMo()) co(); }).observe($('hamSan')); tamTay.addEventListener('change', co);
  let truoc = 0;
  function vong(t) { if (che === 'nghi' || !G) return; const dt = clamp((t - truoc) / 1000 || 0, 0, .05); truoc = t; if (che !== 'doc') buoc(dt); else G.t += dt; thanh(); ve(); requestAnimationFrame(vong); }
  return { nhan, ketQua, dong, get mo() { return dangMo(); }, get G() { return G; } };
}
