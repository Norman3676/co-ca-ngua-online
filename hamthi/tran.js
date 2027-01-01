// Một lần xuống Hầm thi, chạy trên máy chủ: chọn đồ, rồi đánh một phòng (quái hoặc Giám thị Xe) trong thời gian cho sẵn. 1 tới 4 người, máy cũng xuống được.
// Máy chủ giữ máu, câu đố, vị trí địch và lịch ra đòn.
// Đạn chỉ được báo lúc bắn ra; máy ai tự tính trúng đạn cho người đó, nên mạng chậm vẫn né được.
import { T, W, H, DAY, TAU, NAC, LAN, R, PHONG, TREN, BAN, DO, clamp, di } from '../public/hamthi/chung.js';
import { pick, mix, rnd, raDe } from './cauhoi.js';
const { PI, cos, sin, min, max, abs, floor, round, hypot, atan2 } = Math;
export const GIO = { do: 9, quai: 55, boss: 75 }; // giây: chọn đồ, đánh quái, đánh Xe
const DON = 13, DOI = 3; // sát thương một câu đúng; hai người cùng đúng trong DOI giây là đòn đôi
const xa = (a, b) => hypot(a.x - b.x, a.y - b.y);

export class Tran {
  constructor(nguoi, { lv = 3, mon = ['toan', 'iq', 'kt'], rieng = null, loai = 'boss', tang = 1 } = {}) {
    Object.assign(this, { lv, mon, rieng, dich: PHONG.indexOf(loai), tang, sang: 0, vach: [], daHoi: [], ev: [], giay: 0, soBang: 0, het: null, con: Object.keys(DO), xong: false, so: 0 });
    this.nguoi = nguoi.map(({ id, ten, may = false, mat = false }) => ({ id, ten, may, mat, tl: rnd(4, 7), dx: 0, dy: 0, doiHuong: 0, x: W / 2, y: H * .72, h: 1, c: 0, mau: 4, toida: 4, dmg: 1, doi: 0, cham: 1, toc: 235, tay: false, nhanh: false, khien: false, coKhien: false, mien: 0, guc: false, do: [], lay: false, dung: 0, sai: 0, cuu: 0 }));
    nguoi.forEach((p, i) => { for (const id of p.do ?? []) { DO[id].dung(this.nguoi[i]); this.nguoi[i].do.push(id); } }); // đồ giữ từ tầng trước
    this.vao(0);
  }
  bao(...e) { this.ev.push(e); }
  get choi() { return this.nguoi.filter(p => !p.mat); }
  get song() { return this.nguoi.filter(p => !p.mat && !p.guc); }
  get ph() { return { tren: TREN(this.loai), ban: this.ban, mo: this.xong }; }
  gan(o, ds = this.song) { return ds.reduce((a, p) => (!a || xa(p, o) < xa(a, o) ? p : a), null); }

  // ---------- Phòng ----------
  vao(i) {
    const loai = PHONG[i], n = this.nguoi.length, hai = n > 1; Object.assign(this, { phong: i, loai, gio: GIO[loai], vach: [], xong: false, quai: [], be: [], de: [], boss: null, cho: 1.2, ban: BAN(loai), nghi: .5 });
    this.nguoi.forEach((p, k) => { p.lay = false; p.doiHuong = 0; p.x = i ? T + 34 + (k % 2) * 46 : W / 2 + (k - (n - 1) / 2) * 80; p.y = i ? H / 2 + 20 + (k - (n - 1) / 2) * 62 : H * .74; });
    this.bao('phong', this.nguoi.map(p => [p.id, round(p.x), round(p.y)]));
    if (loai === 'do') this.bayDo(min(5, max(3, this.choi.length + 1)));
    if (loai === 'quai') {
      const so = min(14, [0, 4, 7, 10, 12][n] + floor((this.tang - 1) / 2)), ds = Array.from({ length: so }, (_, k) => ['muc', 'tay', 'but', 'muc', 'but', 'tay', 'muc'][k % 7]), tr = TREN(loai);
      this.quai = ds.map((l, n) => { const u = (n + .5) / ds.length, m = l === 'tay' ? 18 : 13; return { id: ++this.so, loai: l, x: W - T - W * (n % 2 ? .28 : .14), y: tr + 34 + u * (DAY - tr - 68), mau: m, day: m, r: 19, t: rnd(1, 2.2), vx: 0, vy: 0, z: 0, gian: 0, sai: 0, choang: 0, ban: 0, nhay: 0, g: 0 }; });
    }
    if (loai === 'boss') { const m = round([0, 115, 250, 370, 480][n] * (1 + .12 * max(0, this.tang - 2))); this.boss = { x: W / 2, y: H * .6, mau: m, day: m, t: 2.2, nhip: 0, gian: 0, sai: 0, choang: 0, nham: null, cuoi: null, lan: 0, doi: 0, lao: null, tLao: 6, r: 46 }; }
  }
  bayDo(n) {
    const ds = mix([...this.con]).slice(0, n); this.con = this.con.filter(k => !ds.includes(k)); if (this.con.length < 4) this.con = Object.keys(DO);
    this.be = ds.map((id, i) => ({ id, x: W / 2 + (i - (n - 1) / 2) * min(200, 690 / (n - 1)), y: this.phong ? (TREN(this.loai) + DAY) / 2 - 18 : H * .38 }));
  }

  // ---------- Câu đố ----------
  moBang(them) {
    const c = raDe(this.de, them.cua ? max(1, this.lv - 1) : this.lv, this.mon, this.daHoi, this.rieng), d = { id: ++this.so, q: c.q, chon: c.chon, en: c.en, dung: c.dung, t: 0, bo: [], khoa: 0, vo: 0, cua: 0, cuu: 0, cho: 0, ...them };
    if (this.choi.some(p => p.tay)) d.bo.push(pick(d.chon.filter(s => s !== d.dung))); this.de.push(d); this.soBang++; this.bao('de'); return d;
  }
  cho3() { return [0, 1, 2].find(i => !this.de.some(d => !d.cuu && d.cho === i)); }
  chon(id, bang, s) {
    const p = this.nguoi.find(p => p.id === id), d = this.de.find(d => d.id === bang); if (!p || p.guc || p.mat || this.het || !d || d.khoa > 0 || d.bo.includes(s) || !d.chon.includes(s)) return;
    if (d.cuu && (d.cuu === p.id || xa(p, this.nguoi.find(q => q.id === d.cuu)) > 130)) return; // phải đứng cạnh mới cứu được
    const b = this.boss, q = d.cua && this.quai.find(q => q.id === d.cua); this.soBang++;
    if (s !== d.dung) {
      d.bo.push(s); d.khoa = d.vo = 1.1; p.sai++; this.bao('sai', p.id, d.id, s);
      if (d.cuu) return;
      if (q) { q.sai++; this.vong(q.x, q.y, 8, 165); return; }
      const hoi = min(b.day - b.mau, DON * p.dmg * (p.nhanh ? 1.7 : 1) * (1 + p.doi * .5) * .6); b.mau += hoi; b.sai = min(4, b.sai + 1); if (hoi >= 1) this.bao('hoi', round(hoi)); this.vong(b.x, b.y, 12, 165); return;
    }
    p.dung++; if (p.coKhien) p.khien = true; this.de = this.de.filter(o => o !== d);
    if (d.cuu) { const ban = this.nguoi.find(q => q.id === d.cuu); ban.guc = false; ban.mau = max(1, floor(ban.toida / 2)); ban.mien = 2.2; p.cuu++; return this.bao('cuu', p.id, ban.id); }
    const le = p.nhanh && d.t < 4; let st = DON * p.dmg * (le ? 2 : 1), cap = 0; this.de.forEach(o => { o.t *= .75; }); this.bao('xoadan');
    if (q) { q.choang = 1; this.cho = max(this.cho, .4); }
    else {
      const hai = this.song.length > 1; b.sai = max(0, b.sai - 1); b.choang = max(b.choang, (hai ? .5 : .8) + p.doi * .2); this.cho = max(this.cho, .8);
      if (hai && b.cuoi && b.cuoi !== p.id && this.giay - b.lan < DOI) { cap = DON; b.choang = 2.4; } else if (hai && b.cuoi === p.id) { st /= 2; } // một người trả lời hoài thì đòn nhẹ đi
      b.cuoi = b.nham = p.id; b.lan = cap ? -9 : this.giay; // ai vừa ra đòn thì Xe quay sang nhắm người đó
    }
    this.bao('dung', p.id, d.id, d.dung, le ? 1 : 0, cap ? 1 : 0);
    const khac = q && this.gan(q, this.quai.filter(o => o !== q));
    for (let i = 0; i <= p.doi; i++) this.danh(q ? (i && q.mau <= st ? khac : q) : b, i ? st * .55 : st + cap, p, i * .28);
  }
  danh(dich, st, p, tre) { if (!dich) return; if (dich !== this.boss) dich.ban++; (this.don ??= []).push({ dich, st, t: tre + .32 }); this.bao('but', p.id, dich === this.boss ? 0 : dich.id, round(tre * 100) / 100); }
  trung(id) { // máy người chơi báo mình vừa dính đòn
    const p = this.nguoi.find(p => p.id === id); if (!p || p.guc || p.mat || p.mien > 0 || this.het || this.nghi > 0) return; p.mien = 1.2;
    if (p.khien) { p.khien = false; return this.bao('do', id); }
    p.mau--; this.bao('dau', id); if (p.mau <= 0) { p.guc = true; this.bao('guc', id); if (!this.song.length) this.ket(false); }
  }
  // Điểm công: trả lời đúng, cứu bạn, trừ trả lời sai. Dùng để xếp người giỏi nhất.
  ket(thang) { if (this.het) return; this.het = { thang, loai: PHONG[this.dich], tang: this.tang, giay: round(this.giay), boss: this.boss ? round(max(0, this.boss.mau) / this.boss.day * 100) : null, nguoi: this.nguoi.map(p => ({ id: p.id, ten: p.ten, dung: p.dung, sai: p.sai, cuu: p.cuu, do: p.do, diem: max(0, p.dung * 10 + p.cuu * 15 - p.sai * 4) })) }; this.de = []; this.soBang++; this.bao(thang ? 'thang' : 'thua'); }

  // ---------- Đạn ----------
  dan(x, y, g, v, r = 9) { this.bao('d', round(x), round(y), round(cos(g) * v), round(sin(g) * v), r); }
  vong(x, y, n, v, l = .2) { for (let i = 0; i < n; i++) this.dan(x, y, i / n * TAU + l, v); }
  duong(ngang, v, cho = .9) { const tr = TREN(this.loai); v = round(ngang ? clamp(v, tr + 20, DAY - 20) : clamp(v, T + 20, W - T - 20)); this.vach.push({ ngang: !!ngang, v, t: cho }); this.bao('lan', ngang ? 1 : 0, v, cho); }

  // ---------- Vòng lặp ----------
  buoc(dt) {
    if (this.het) return; this.giay += dt; this.nghi = max(0, this.nghi - dt); this.cho -= dt; const cham = max(1, ...this.choi.map(p => p.cham));
    for (const p of this.nguoi) p.mien = max(0, p.mien - dt);
    if (!this.nghi && !this.sang) this.gio = max(0, this.gio - dt);
    if (!this.gio && this.loai !== 'do') return this.ket(false);
    for (const p of this.song) if (p.may) this.buocMay(p, dt);
    for (const l of this.vach) { l.t -= dt; if (l.t <= 0) for (const p of this.song) if (p.may && abs((l.ngang ? p.y : p.x) - l.v) < LAN + 9) this.trung(p.id); } this.vach = this.vach.filter(l => l.t > 0);
    for (const d of this.de) { d.t += dt; d.khoa = max(0, d.khoa - dt); } if (this.de.some(d => d.vo && !d.khoa)) { this.de = this.de.filter(d => !d.vo || d.khoa); this.soBang++; this.cho = max(this.cho, .7); }
    // đòn đã ném: tới nơi thì trừ máu
    for (const o of this.don ?? []) o.t -= dt; const toi = (this.don ?? []).filter(o => o.t <= 0); this.don = (this.don ?? []).filter(o => o.t > 0);
    for (const o of toi) {
      const q = o.dich; if (q === this.boss) { q.mau -= o.st; this.bao('an', 0, round(o.st)); if (q.mau <= 0) return this.ket(true); continue; }
      if (q.chet) continue; q.ban--; q.mau -= o.st; if (q.mau <= 0) { q.chet = true; this.bao('chet', q.id); } else this.bao('an', q.id, round(o.st));
    }
    // cứu: có người đứng cạnh thì mở bảng cứu, đi xa thì cất
    for (const g of this.nguoi.filter(p => p.guc && !p.mat)) { const ai = this.song.some(p => xa(p, g) < 100), d = this.de.find(d => d.cuu === g.id); if (ai && !d) this.moBang({ cuu: g.id, cho: 9 }); else if (d && !this.song.some(p => xa(p, g) < 130)) { this.de = this.de.filter(o => o !== d); this.soBang++; } }
    if (this.loai === 'quai') this.buocQuai(dt, cham); if (this.boss) this.buocXe(dt, cham);
    // nhặt đồ: mỗi người một món
    for (const p of this.song) if (!p.lay) { const o = this.be.find(o => xa(o, p) < 36); if (o) { p.lay = true; DO[o.id].dung(p); p.do.push(o.id); this.be = this.be.filter(q => q !== o); this.bao('nhat', p.id, o.id); } }
    if (this.loai !== 'do') return;
    if (!this.gio) for (const p of this.choi) if (!p.lay && this.be.length) { const o = pick(this.be); p.lay = true; DO[o.id].dung(p); p.do.push(o.id); this.be = this.be.filter(q => q !== o); this.bao('nhat', p.id, o.id); } // chần chừ quá thì hầm chọn hộ
    if (!this.sang && this.choi.every(p => p.lay)) { this.be = []; this.sang = 1; } // chọn xong thì cửa tự mở, không phải đi bộ
    else if (this.sang && (this.sang -= dt) <= 0) { this.sang = 0; this.vao(this.dich); }
  }
  buocQuai(dt, cham) {
    if (this.quai.some(q => q.chet)) { const cu = this.de.length; this.de = this.de.filter(d => !d.cua || !this.quai.find(q => q.id === d.cua)?.chet); if (cu !== this.de.length) this.soBang++; this.quai = this.quai.filter(q => !q.chet); }
    if (!this.quai.length) { this.bao('xoadan'); return this.ket(true); }
    if (this.nghi > 0 || !this.song.length) return;
    if (this.cho <= 0 && this.cho3() !== undefined) { const ds = this.quai.filter(q => !q.ban && !this.de.some(d => d.cua === q.id)).sort((a, b) => xa(a, this.gan(a)) - xa(b, this.gan(b))); if (ds[0]) { this.moBang({ cua: ds[0].id, cho: this.cho3() }); this.cho = .4; } }
    for (const q of this.quai) {
      const p = this.gan(q), g = atan2(p.y - q.y, p.x - q.x), d = this.de.find(d => d.cua === q.id); q.choang = max(0, q.choang - dt); if (q.choang > 0) continue;
      q.gian = min(3, (d ? floor(d.t / (NAC * 1.2 * cham)) : 0) + q.sai); const nh = d ? 1 + q.gian * .32 : .5; q.t -= dt * nh;
      if (q.loai === 'muc') { di(q, cos(g) * 58 * nh * dt, sin(g) * 58 * nh * dt, this.ph); if (q.gian > 1 && q.t <= 0) { q.t = 2.6; this.dan(q.x, q.y, g, 160); } }
      if (q.loai === 'but' && q.t <= 0) { q.t = 2.3; const k = floor(q.gian / 2); for (let i = -k; i <= k; i++) this.dan(q.x, q.y - 6, g + i * .24, 172); }
      if (q.loai === 'tay') { if (q.nhay > 0) { q.nhay -= dt; q.z = sin((1 - max(0, q.nhay) / .5) * PI) * 44; di(q, cos(q.g) * 250 * dt, sin(q.g) * 250 * dt, this.ph); if (q.nhay <= 0) { q.z = 0; const m = q.gian > 1 ? 8 : 4; for (let i = 0; i < m; i++) this.dan(q.x, q.y, i / m * TAU + PI / 4, 140, 7); } } else if (q.t <= 0) { q.t = 2; q.nhay = .5; q.g = g; } }
    }
  }
  buocXe(dt, cham) {
    const b = this.boss, bang = this.de.filter(d => !d.cuu); if (this.nghi > 0 || !this.song.length) return; b.choang = max(0, b.choang - dt);
    const can = this.nguoi.length > 2 ? 3 : this.nguoi.length > 1 ? (b.mau > b.day * .6 ? 2 : 3) : b.mau > b.day * .7 ? 1 : b.mau > b.day * .35 ? 2 : 3;
    if (bang.length < can && this.cho <= 0) { this.moBang({ cho: this.cho3() }); this.cho = .8; }
    b.gian = min(5, floor(max(0, ...bang.map(d => d.t)) / (NAC * cham)) + b.sai + (b.mau < b.day * .7 ? 1 : 0) + (b.mau < b.day * .35 ? 1 : 0)); // càng ít máu càng dữ
    if (b.lao) { const l = b.lao; l.t += dt; const k = clamp((l.t - .85) / .4, 0, 1), e = k * k * (3 - 2 * k); b.x = l.x0 + (l.x1 - l.x0) * e; b.y = l.y0 + (l.y1 - l.y0) * e; if (k >= 1) { b.lao = null; this.bao('dam', round(b.x), round(b.y)); this.thap(b, 2); } return; }
    if (b.choang > 0) return; const p = this.song.find(p => p.id === b.nham) ?? this.gan(b); b.nham = p.id; const ban = this.song.find(q => q !== p);
    b.t -= dt; b.tLao -= dt;
    if (b.tLao <= 0 && bang.length) { // lao thẳng một hàng hoặc một cột tới ngang người bị nhắm, như quân Xe
      b.tLao = 7.5 - b.gian * .7; const ngang = abs(p.x - b.x) > abs(p.y - b.y), x1 = ngang ? clamp(p.x, T + 70, W - T - 70) : b.x, y1 = ngang ? b.y : clamp(p.y, TREN('boss') + 120, DAY - 24);
      if (hypot(x1 - b.x, y1 - b.y) > 60) { b.lao = { x0: b.x, y0: b.y, x1, y1, t: 0 }; this.bao('lao', round(b.x), round(b.y), round(x1), round(y1)); return; }
    }
    if (b.t > 0 || !bang.length) return; const n = b.nhip++, G = b.gian, tre = [1, .95, .9, .85, .8, .72][G]; b.t = [1.8, 1.65, 1.5, 1.35, 1.2, 1.05][G];
    const cheo = q => { this.duong(true, q.y, tre); this.duong(false, q.x, tre); };
    const nham = ban && n % 3 === 2 ? ban : p; // cứ ba đòn thì một đòn nhắm người kia, để không ai đứng im được
    if (G === 0) this.duong(n % 2, n % 2 ? nham.y : nham.x, tre); else cheo(nham);
    if (G >= 2 && n % 2) this.thap(b, G >= 4 ? 5 : 3);
    if (G >= 3 && ban) { if (G >= 4) cheo(ban); else this.duong(n % 2, n % 2 ? ban.y : ban.x, tre); }
    if (G === 5) this.duong(n % 2, n % 2 ? rnd(TREN('boss') + 40, DAY - 40) : rnd(T + 60, W - T - 60), tre);
  }
  thap(b, n) { for (let i = 0; i < 4; i++) for (let j = 0; j < n; j++) this.dan(b.x, b.y - 10, i * PI / 2, 140 + j * 32, 8); } // bắn bốn hướng ngang dọc

  // ---------- Máy cùng xuống hầm: chạy né, thỉnh thoảng trả lời, chạy tới cứu bạn ----------
  buocMay(p, dt) {
    const guc = this.nguoi.find(q => q.guc && !q.mat), dichs = this.boss ? [this.boss] : this.quai; let g = null;
    if (this.loai === 'do') { if (!p.lay && this.gio < GIO.do - 1.5) g = this.gan(p, this.be); }
    else if (guc && this.gan(guc, this.song.filter(q => q.may)) === p) { if (xa(p, guc) > 60) g = guc; }
    else if ((p.doiHuong -= dt) <= 0) { // chọn chỗ thoáng nhất trong vài chỗ ngẫu nhiên
      p.doiHuong = rnd(.7, 1.6); const tr = TREN(this.loai), cho = Array.from({ length: 7 }, () => ({ x: rnd(T + 30, W - T - 30), y: rnd(tr + 30, DAY - 30) }));
      const diem = c => min(260, ...dichs.map(q => xa(q, c))) - xa(c, p) * .35; p.toi = cho.reduce((a, c) => (diem(c) > diem(a) ? c : a));
    }
    g ??= p.toi; let dx = g ? g.x - p.x : 0, dy = g ? g.y - p.y : 0;
    for (const l of this.vach) if (l.t < .75) { const k = (l.ngang ? p.y : p.x) - l.v; if (abs(k) < LAN + 22) { const s = (k || 1) > 0 ? 200 : -200; if (l.ngang) dy = s; else dx = s; } } // thấy vạch đỏ thì né ngang ra
    const d = hypot(dx, dy); p.c = d > 12 ? 1 : 0; if (d > 12) { if (abs(dx) > 8) p.h = dx > 0 ? 1 : -1; di(p, dx / d * min(d, p.toc * .8 * dt), dy / d * min(d, p.toc * .8 * dt), this.ph, R); }
    if (this.loai === 'do' || this.nghi) return;
    if (rnd(0, 1) < dt * ((dichs.some(q => !(q.choang > 0) && !(q.z > 14) && xa(q, p) < (this.boss ? 52 : 27)) ? 1.1 : 0) + .008 * (1 + (this.boss?.gian ?? 1)))) this.trung(p.id); // chạm địch lâu, hoặc lỡ dính đạn
    if ((p.tl -= dt) > 0) return; const de = this.de.filter(d => !d.khoa && d.cuu !== p.id && (!d.cuu || xa(p, this.nguoi.find(q => q.id === d.cuu)) < 120)), c = de.find(d => d.cuu) ?? (de.length && pick(de));
    if (c) { p.tl = rnd(...(p.nhip ?? [5.5, 9])); this.chon(p.id, c.id, rnd(0, 1) < (p.chuan ?? .7) ? c.dung : pick(c.chon.filter(s => s !== c.dung && !c.bo.includes(s)))); } else p.tl = .6;
  }

  // ---------- Gói gửi xuống máy người chơi ----------
  chup() {
    const v = n => round(n * 10) / 10, b = this.boss, ev = this.ev; this.ev = [];
    return { t: 'ham', k: 's', g: v(this.giay), con: v(this.gio), ph: this.phong, x: this.xong ? 1 : 0, n: this.nguoi.map(p => [p.id, round(p.x), round(p.y), p.h, p.c, p.mau, p.toida, p.guc ? 1 : 0, v(p.mien), p.khien ? 1 : 0, p.coKhien ? 1 : 0, p.mat ? 1 : 0, round(p.toc), p.lay ? 1 : 0]),
      q: this.quai.map(q => [q.id, q.loai, round(q.x), round(q.y), round(q.z), q.gian, v(q.choang), q.ban, v(q.t), v(q.nhay)]), be: this.be, b: b && [v(b.x), v(b.y), v(b.mau), b.day, b.gian, v(b.choang), b.nham, b.lao ? v(b.lao.t) : 0],
      dv: this.soBang, dt: this.de.map(d => [d.id, v(d.t), v(d.khoa)]), e: ev };
  }
  bang() { return this.de.map(({ dung, ...d }) => ({ ...d, bo: [...d.bo] })); }
}
