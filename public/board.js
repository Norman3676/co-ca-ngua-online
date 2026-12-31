// Vẽ bàn cờ 15x15 ô bằng SVG và đặt ngựa lên đó.
import { tr } from './i18n.js';
import { ITEMS, EVENTS } from './items.js';
import { T as TIME } from './timing.js';

const NS = 'http://www.w3.org/2000/svg';
export const COLORS = ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)'];
export const COLOR_NAMES = ['Đỏ', 'Xanh dương', 'Xanh lá', 'Vàng'];

// 56 ô đường đua, theo chiều kim đồng hồ, bắt đầu từ ô xuất quân của ghế 0. [cột, hàng]
const quarter = [
  ...[14, 13, 12, 11, 10, 9, 8].map(r => [6, r]),
  ...[5, 4, 3, 2, 1, 0].map(c => [c, 8]),
  [0, 7],
];
const cw = ([x, y]) => [14 - y, x];
const ccw = ([x, y]) => [y, 14 - x];
const times = (f, n, p) => { while (n--) p = f(p); return p; };
export const TRACK = [0, 1, 2, 3].flatMap(q => quarter.map(p => times(cw, q, p)));

// Toạ độ khi ghế `me` nhìn bàn cờ: chuồng của mình luôn ở góc dưới bên trái.
let me = 0;
const view = p => times(ccw, me, p);
export const spin = view;
export const lookFrom = seat => { me = Math.max(0, seat); };
const px = ([x, y]) => [x * 100 + 50, y * 100 + 50];

export function spot(seat, horse, pos, count = 4) {
  let p;
  if (pos === -1 || pos === null) {
    const [dx, dy] = count === 2 ? [[-1, 0], [1, 0]][horse % 2] : [[-1, -1], [1, -1], [-1, 1], [1, 1]][horse % 4];
    const [cx, cy] = px(view(times(cw, seat, [2.5, 11.5])));
    return [cx + dx * 95, cy + dy * 95 + 10];
  }
  if (pos <= 55) p = TRACK[(pos + seat * 14) % 56];
  else p = times(cw, seat, [7, 13 - (pos - 56)]);
  return px(view(p));
}

const horseShape = `
  <ellipse class="ring" cx="0" cy="26" rx="52" ry="26" fill="none" stroke="var(--ink)" stroke-width="8"/>
  <ellipse cx="4" cy="30" rx="41" ry="13" fill="#35123f" opacity=".22"/>
  <g class="body"><g transform="translate(-47 -76) scale(2.35)">
    <path d="M12 38C12 31 17 29 17 24C13 25 10 28 7 26C4 24 5 21 7 18C9 14 11 11 14 8L14 2L20 6C29 7 34 16 32 27C32 32 30 35 30 38Z" fill="var(--c)" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M20 7C28 8 33 17 31 27C31 32 29 35 29 37L25 37C25 33 27 30 26 25C26 17 24 11 20 7Z" fill="var(--ink)" opacity=".45"/>
    <path d="M10 18C12 14 13 12 16 10" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".75"/>
    <circle cx="16" cy="15" r="2" fill="var(--ink)"/><circle cx="8.6" cy="22" r="1" fill="var(--ink)"/>
    <rect x="7" y="37" width="28" height="8" rx="4" fill="var(--c)" stroke="var(--ink)" stroke-width="2.2"/>
    <path d="M11 40h12" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
  </g><g class="badge" transform="translate(30 -62)"><circle r="21" fill="#fff" stroke="var(--ink)" stroke-width="6"/><text y="11" text-anchor="middle" font-size="32" fill="var(--ink)"></text></g></g>`;

let plain = '', svg, layerH, layerT, yards = [], names = [], horses = {};

export function drawBoard(el, mySeat = 0) {
  svg = el;
  me = Math.max(0, mySeat);
  const at = p => px(view(p));
  let s = `<rect x="-30" y="-30" width="1560" height="1560" rx="90" fill="var(--ink)"/><rect width="1500" height="1500" rx="62" fill="#fff4df"/>`;
  s += `<path d="M600 0h300v600h600v300h-600v600h-300v-600h-600v-300h600z" fill="#fff"/>`;
  for (let q = 0; q < 4; q++) {
    const [cx, cy] = at(times(cw, q, [2.5, 11.5]));
    const c = COLORS[q];
    s += `<rect class="yard" data-q="${q}" x="${cx - 265}" y="${cy - 265}" width="530" height="530" rx="60" fill="${c}" stroke="var(--ink)" stroke-width="12"/>
      <circle cx="${cx}" cy="${cy}" r="200" fill="#fff"/>
      <text class="pname" data-q="${q}" x="${cx}" y="${cy < 750 ? cy - 214 : cy + 250}" text-anchor="middle" font-size="46" fill="${q === 3 ? '#35123f' : '#fff'}"></text>`;
  }
  TRACK.forEach((p, i) => {
    const [x, y] = at(p), q = Math.floor(i / 14), start = i % 14 === 0, gate = i % 14 === 13;
    const c = COLORS[gate ? (q + 1) % 4 : q];
    s += `<circle cx="${x}" cy="${y}" r="42" fill="${start ? c : '#fde3ea'}" stroke="${start || gate ? c : '#d9a3b4'}" stroke-width="${gate ? 14 : 5}"/>`;
    if (start) {
      const [nx, ny] = at(TRACK[i + 1]);
      s += `<path d="M-14 -20L16 0L-14 20" transform="translate(${x} ${y}) rotate(${Math.atan2(ny - y, nx - x) * 180 / Math.PI})" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  });
  for (let q = 0; q < 4; q++) for (let k = 1; k <= 6; k++) {
    const [x, y] = at(times(cw, q, [7, 14 - k]));
    s += `<rect x="${x - 43}" y="${y - 43}" width="86" height="86" rx="18" fill="${COLORS[q]}"/>
      <text x="${x}" y="${y + 21}" text-anchor="middle" font-size="60" fill="${q === 3 ? '#35123f' : '#fff'}">${k}</text>`;
  }
  s += `<circle cx="750" cy="750" r="47" fill="var(--gold)" stroke="var(--ink)" stroke-width="8"/>
    <path d="M750 716l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z" fill="var(--ink)"/>`;
  plain = s; land = -1; landRun++; seasonId = 0;
  svg.innerHTML = s + '<defs><clipPath id="landClip"><circle r="0"/></clipPath></defs><g id="domain"></g><g id="zones"></g><g id="things"></g><g id="links"></g><g id="targets"></g><g id="horses"></g>';
  layerT = svg.querySelector('#targets');
  layerH = svg.querySelector('#horses');
  yards = [...svg.querySelectorAll('.yard')].sort((a, b) => a.dataset.q - b.dataset.q);
  names = [...svg.querySelectorAll('.pname')].sort((a, b) => a.dataset.q - b.dataset.q);
  horses = {};
}

export function setNames(list, turn = -1) {
  list.forEach((n, q) => {
    names[q].textContent = n && n.length > 14 ? n.slice(0, 13) + '…' : n || '';
    yards[q].classList.toggle('now', q === turn);
  });
}

const placeAt = (h, [x, y]) => { h.style.transform = `translate(${x}px, ${y}px)`; h.dataset.y = y; };

// Nhiều ngựa chung một ô (đống lá, bàn sưởi): xếp lệch ra để thấy đủ. Trả về {"ghế-ngựa": [lệch x, lệch y]} theo đơn vị ô.
export function crowd(all) {
  const at = {}, out = {};
  all.forEach((list, s) => list?.forEach((p, h) => { if (p !== null && p >= 0 && p <= 55) (at[(p + s * 14) % 56] ??= []).push(`${s}-${h}`); }));
  for (const l of Object.values(at)) if (l.length > 1) l.forEach((k, i) => { const a = i / l.length * Math.PI * 2 + (l.length === 2 ? .5 : -Math.PI / 2); out[k] = [Math.cos(a) * .24, Math.sin(a) * .2]; });
  return out;
}

// Con đứng thấp hơn được vẽ đè lên con đứng cao hơn.
function sortDepth() {
  const active = document.activeElement;
  const cur = [...layerH.children], want = [...cur].sort((a, b) => a.dataset.y - b.dataset.y);
  if (cur.some((h, i) => h !== want[i])) { layerH.append(...want); if (layerH.contains(active)) active.focus(); }
}

export function placeHorses(all, count = 4) {
  const seen = new Set(), off = crowd(all);
  all.forEach((list, s) => list?.forEach((pos, h) => {
    if (pos === null) return; // phân thân đã tan, hoặc ngựa đang bị giấu
    const k = `${s}-${h}`;
    seen.add(k);
    let el = horses[k];
    if (!el) {
      el = horses[k] = document.createElementNS(NS, 'g');
      el.setAttribute('class', 'horse');
      el.style.setProperty('--c', COLORS[s]);
      el.innerHTML = horseShape;
      layerH.append(el);
    }
    const [x, y] = spot(s, h, pos, count), o = off[k] ?? [0, 0];
    placeAt(el, [x + o[0] * 100, y + o[1] * 100]);
  }));
  for (const k in horses) if (!seen.has(k)) { horses[k].remove(); delete horses[k]; }
  sortDepth();
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

const ensure = (s, h, from, count) => {
  if (!horses[`${s}-${h}`]) { // con vừa lộ diện từ chuồng bị giấu
    const el = horses[`${s}-${h}`] = document.createElementNS(NS, 'g');
    el.setAttribute('class', 'horse');
    el.style.setProperty('--c', COLORS[s]);
    el.innerHTML = horseShape;
    layerH.append(el);
    placeAt(el, spot(s, h, from, count));
    void el.getBoundingClientRect();
  }
  return horses[`${s}-${h}`];
};

// Phát lần lượt các diễn biến: đi từng ô, hoặc trượt một mạch (bị đá, bay, đi theo liên kết...).
export async function animate(fx, count, fly, on) {
  for (const f of fx) {
    if (f.why === 'clones') continue;
    if (f.road) { await playRoad(f, fx, on); continue; }
    if (f.why === 'rustle') { on.rustle?.(f); await sleep(380); continue; }
    const el = ensure(f.seat, f.horse, f.from, count);
    layerH.append(el);
    if (f.why === 'move' && !fly && !f.leap) {
      for (let p = f.from >= 0 && f.from !== null ? f.from + 1 : f.to; p <= f.to; p++) { // xuất quân: nhảy thẳng ra cổng
        placeAt(el, spot(f.seat, f.horse, p, count));
        el.classList.remove('hop');
        void el.getBoundingClientRect();
        el.classList.add('hop');
        on.hop(p);
        await sleep(150);
      }
      el.classList.remove('hop');
      if (f.dive) { on.rustle?.(f); el.style.opacity = 0; await sleep(300); }
      continue;
    }
    on.slide(f);
    el.style.transitionDuration = '.36s';
    if (f.to === null && f.why !== 'kick') el.style.opacity = 0; // tan biến
    else placeAt(el, spot(f.seat, f.horse, f.to, count));
    await sleep(380);
    el.style.transitionDuration = '';
  }
}

// Phân thân vừa tráo chỗ: vẽ lại từ đầu, không trượt, để không ai lần theo được.
export function resetHorses(seat) {
  for (const k in horses) if (seat === undefined || k.startsWith(seat + '-')) { horses[k].remove(); delete horses[k]; }
}

// Dấu trên ngựa: số lượt còn sống, mạng phụ, phân thân của mình, dây liên kết, chuồng bị giấu.
export function decorate(g, my) {
  season(g.season);
  setRoad(g.road);
  if ((g.domain?.seat ?? -1) !== land || (land >= 0 && !svg.querySelector('#domain').firstChild)) expand(g.domain?.seat ?? -1);
  for (const k in horses) {
    const [s, h] = k.split('-').map(Number), el = horses[k], doom = g.doom[s]?.[h], life = g.lives[s]?.[h], heat = g.season?.k === 'ha' && g.heat[s]?.[h], nap = g.sleep[s]?.[h];
    el.style.opacity = '';
    el.classList.toggle('clone', s === my && g.clones.includes(h));
    const b = el.querySelector('.badge');
    const burn = !heat ? 0 : g.season.heat + 1 - heat <= 2 ? 3 : heat / (g.season.heat + 1) >= .4 ? 2 : 1;
    for (const n of [1, 2, 3]) el.classList.toggle('burn' + n, burn === n);
    el.classList.toggle('nap', !!nap);
    b.style.display = nap || doom || heat || life ? 'inline' : 'none';
    b.firstChild.setAttribute('fill', nap ? '#bfe0ff' : doom ? '#ffc629' : burn === 3 ? '#ff4b2e' : heat ? '#ffb04a' : '#fff');
    b.lastChild.textContent = nap ? 'z' + nap : doom || (heat ? g.season.heat + 1 - heat : life ? '+1' : '');
  }
  const line = l => {
    const [p, q] = [l.a, l.b].map(x => [x, g.horses[x.seat]?.[x.horse]]);
    if (p[1] == null || q[1] == null) return '';
    const [x1, y1] = spot(p[0].seat, p[0].horse, p[1], g.count), [x2, y2] = spot(q[0].seat, q[0].horse, q[1], g.count);
    return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#a02fc4" stroke-width="9" stroke-linecap="round" stroke-dasharray="4 22" opacity=".85"/>`;
  };
  svg.querySelector('#links').innerHTML = g.links.map(line).join('')
    + g.hidden.map((on, s) => { if (!on) return ''; const [x, y] = px(view(times(cw, s, [2.5, 11.5]))); return `<text x="${x}" y="${y + 60}" text-anchor="middle" font-size="190" fill="${COLORS[s]}">?</text>`; }).join('');
}

// Vùng của mùa đang diễn ra: bóng cây, đống lá hoặc bàn sưởi.
let seasonId = 0;
export function season(s) {
  if ((s?.id ?? 0) === seasonId || !svg) return;
  seasonId = s?.id ?? 0;
  const at = i => px(view(TRACK[i])), box = svg.querySelector("#zones");
  box.innerHTML = !s ? '' : s.k === 'ha' ? s.cells.map(i => { const [x, y] = at(i); return `<circle cx="${x}" cy="${y}" r="47" fill="#2f8f4e" opacity=".5"/><path d="M${x - 20} ${y + 18}c0-26 14-38 40-38c0 26-14 40-38 38M${x - 20} ${y + 20}l22-22" fill="none" stroke="#e9ffe0" stroke-width="6" stroke-linecap="round"/>`; }).join('')
    : s.k === 'thu' ? s.cells.flatMap(i => { const [x, y] = at(i); return [0, 1, 2, 3, 4, 5, 6].map(n => { const a = n * 2.4 + i, d = n ? 34 : 0; return `<path transform="translate(${x + Math.cos(a) * d} ${y + Math.sin(a) * d}) rotate(${a * 57})" d="M-30 0C-14-26 14-26 32 0C14 26-14 26-30 0ZM-30 0H20" fill="${['#ffd449', '#f5b52c', '#ffe27a', '#e88d22'][(n + i) % 4]}" stroke="#a8641c" stroke-width="3"/>`; }); }).join('')
    : s.k === 'dong' ? s.cells.filter((_, n) => n % 2 === 0).map((_, n) => { const [a, b] = [at(s.cells[n * 2]), at(s.cells[n * 2 + 1])], flat = a[1] === b[1], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, turn = flat ? 0 : cx < 750 ? -90 : 90; return `<g transform="translate(${cx} ${cy}) rotate(${turn})"><rect x="-104" y="-60" width="208" height="120" rx="16" fill="#b97a4b" stroke="var(--ink)" stroke-width="6"/><rect x="-96" y="-52" width="192" height="104" rx="14" fill="#fff6e8"/><rect x="-86" y="-46" width="78" height="34" rx="16" fill="#fff" stroke="#e6cfc0" stroke-width="3"/><rect x="8" y="-46" width="78" height="34" rx="16" fill="#fff" stroke="#e6cfc0" stroke-width="3"/><rect x="-96" y="-6" width="192" height="58" rx="14" fill="#e0566c"/><rect x="-96" y="-8" width="192" height="14" rx="7" fill="#fff2f5"/><path d="M-60 6v46M-20 6v46M20 6v46M60 6v46M-96 30h192" stroke="#ffc9d3" stroke-width="4"/></g>`; }).join('') : '';
}

// ---------- Vật phẩm và biến cố ----------
const PORTAL = ['#8f5cf7', '#12b5a2'];
const cellPx = i => px(view(TRACK[i % 56]));
const glyph = (x, size = 58) => `<g transform="translate(${-size / 2} ${-size / 2}) scale(${size / 24})"><path d="${x.icon}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const token = k => `<circle r="41" fill="${ITEMS[k].color}" stroke="var(--ink)" stroke-width="6"/>${glyph(ITEMS[k])}`;
const spot2 = (i, html, cls = '') => { const [x, y] = cellPx(i); return `<g class="${cls}" style="transform:translate(${x}px,${y}px)">${html}</g>`; };
const wildHtml = `<g style="--c:#6d4330">${horseShape}</g>`, rockHtml = '<circle r="58" fill="#9a8a78" stroke="var(--ink)" stroke-width="7"/><path d="M-30 -22l24 10 34-16M-12 34l8-34" fill="none" stroke="#6f6152" stroke-width="8" stroke-linecap="round"/>';
const restPx = q => { const [a, b] = [cellPx(q * 14), cellPx(q * 14 + 1)]; return [a[0] + (a[0] - b[0]) * .8, a[1] + (a[1] - b[1]) * .8]; };
function setRoad(r) {
  const ev = r?.ev, stone = ev?.k === 'da' && restPx(ev.q);
  svg.querySelector('#things').innerHTML = !r ? '' : r.items.map(i => spot2(i.cell, token(i.k), 'thing')).join('')
    + (ev?.k === 'cong' ? ev.pairs.flatMap((p, n) => p.map(c => spot2(c, `<circle r="42" fill="#1b0b33" stroke="${PORTAL[n]}" stroke-width="11"/><path d="M0 -4a10 10 0 1 1 -10 10a20 20 0 1 1 26 14" fill="none" stroke="${PORTAL[n]}" stroke-width="7" stroke-linecap="round"/>`))).join('') : '')
    + (stone ? Array.from({ length: 12 }, (_, i) => spot2(ev.q * 14 + 1 + i, '<path d="M0 -28L30 24H-30Z" fill="#ff8a1f" stroke="var(--ink)" stroke-width="6" stroke-linejoin="round"/><path d="M0 -10V6M0 15v1" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/>')).join('') + `<g id="rock" style="transform:translate(${stone[0]}px,${stone[1]}px)">${rockHtml}</g>` : '')
    + (ev?.k === 'hoang' ? spot2(ev.cell, wildHtml, 'wild') : '');
}
async function playRoad(f, fx, on) {
  const box = svg.querySelector('#things'), R = TIME.road, add = html => { box.insertAdjacentHTML('beforeend', html); return box.lastElementChild; };
  const walk = async (el, cells, ms) => { el.style.transition = `transform ${ms}ms linear`; void el.getBoundingClientRect(); for (const c of cells) { const [x, y] = cellPx(c); el.style.transform = `translate(${x}px,${y}px)`; on.step?.(c); await sleep(ms); } };
  if (f.why === 'drop') {
    const at = fx.indexOf(f), same = [];
    for (let i = at; fx[i]?.road && fx[i].why === 'drop'; i++) same.push(fx[i]);
    add(spot2(f.cell, `<g class="fall">${token(f.k)}</g>`, 'thing'));
    if (fx[at - 1]?.road && fx[at - 1].why === 'drop') return; // cả loạt rơi cùng lúc
    on.road?.(f, same);
    return void await sleep(same.length > 1 ? 60 : R.drop);
  }
  on.road?.(f);
  if (f.why === 'loot') {
    const [x, y] = cellPx(f.cell), n = f.got.length;
    [...box.querySelectorAll('.thing')].filter(e => e.style.transform.replace(/\s/g, '') === `translate(${x}px,${y}px)`).forEach(e => e.remove());
    const el = document.createElementNS(NS, 'g');
    el.style.transform = `translate(${x}px,${y}px)`;
    el.innerHTML = `<g class="taken">${f.got.map((k, i) => `<g transform="translate(${(i - (n - 1) / 2) * 96} 0)">${token(k)}</g>`).join('')}</g>`;
    svg.append(el);
    await sleep(R.loot + (n > 1 ? R.more : 0));
    el.remove();
  } else if (f.why === 'gallop') {
    const el = box.querySelector('.wild');
    if (el) await walk(el, Array.from({ length: f.n }, (_, i) => f.from + i + 1), R.gallop / f.n);
  } else if (f.why === 'roll') {
    const el = box.querySelector('#rock') ?? add(`<g id="rock">${rockHtml}</g>`);
    await walk(el, Array.from({ length: 14 }, (_, i) => f.q * 14 + i), R.roll / 14);
    setRoad(null);
  } else if (f.why === 'event') await sleep(R.event);
  else { box.querySelector('.wild')?.remove(); await sleep(R.gone); }
}

// Bành trướng lãnh địa: một bản sao của bàn cờ, tô toàn màu của đội, lộ dần qua vòng tròn loang từ chuồng.
let land = -1, landRun = 0;
function grow(circle, from, to, ms) {
  const run = ++landRun;
  return new Promise(done => {
    const t0 = performance.now(), end = () => { if (run === landRun) circle.setAttribute('r', to); done(run === landRun); };
    if (document.body.dataset.fx === '0') return end();
    const guard = setTimeout(end, ms + 300);
    const step = now => {
      const t = Math.min(1, Math.max(0, now - t0) / ms);
      if (run !== landRun) return;
      circle.setAttribute('r', from + (to - from) * t * t * (3 - 2 * t));
      if (t < 1) requestAnimationFrame(step); else { clearTimeout(guard); end(); }
    };
    requestAnimationFrame(step);
  });
}
export async function expand(seat) {
  const box = svg.querySelector('#domain'), circle = svg.querySelector('#landClip circle');
  land = seat;
  if (seat < 0) { if (await grow(circle, 1900, 0, 900)) box.replaceChildren(); return; }
  const [x, y] = px(view(times(cw, seat, [2.5, 11.5]))), c = COLORS[seat], mix = n => `color-mix(in srgb, ${c} ${n}%, #fff)`;
  const g = document.createElementNS(NS, 'g');
  g.innerHTML = plain.replace(/var\(--c[0-3]\)/g, c).replaceAll('#fde3ea', mix(24)).replaceAll('#d9a3b4', mix(62)).replace('#fff4df', mix(52)).replace('h-300z" fill="#fff"', `h-300z" fill="${mix(12)}"`)
    .replace(/(<text[^>]*fill=")[^"]*/g, `$1${seat === 3 ? '#35123f' : '#fff'}`);
  g.querySelectorAll('.pname').forEach(t => { t.textContent = names[t.dataset.q].textContent; });
  // Lãnh địa mới đè lên cái cũ: cái cũ nằm yên bên dưới, ngoài vòng loang.
  const under = box.lastElementChild;
  if (under) { under.removeAttribute('clip-path'); box.replaceChildren(under); }
  g.setAttribute('clip-path', 'url(#landClip)');
  circle.setAttribute('cx', x); circle.setAttribute('cy', y);
  box.append(g);
  if (await grow(circle, 0, 1900, 1500)) under?.remove();
}

const clearHorse = el => {
  el.classList.remove('can');
  for (const a of ['tabindex', 'role', 'aria-label']) el.removeAttribute(a);
  el.onclick = el.onkeydown = null;
};
const arm = (el, label, fn) => {
  el.classList.add('can');
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', label);
  el.onclick = fn;
  el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); fn(); } };
};
const ring = (x, y) => {
  layerT.insertAdjacentHTML('beforeend', `<circle class="target" cx="${x}" cy="${y}" r="45" fill="#fff" fill-opacity=".01" stroke="var(--ink)" stroke-width="10" stroke-dasharray="20 15.3"/>`);
  return layerT.lastElementChild;
};
export function clearChoices() {
  layerT.replaceChildren();
  for (const k in horses) clearHorse(horses[k]);
}

// Lãnh địa cho ra quân ở cổng chuồng khác: nói rõ cổng nào.
export const gateName = (seat, to) => (to ? tr('ra quân ở cổng {0}', COLOR_NAMES[(seat + to / 14) % 4]) : tr('ra quân'));

const moveName = (seat, m) => m.from < 0 ? gateName(seat, m.to) : m.to > 55 ? tr('lên bậc {0}', m.to - 55) : tr(m.leap ? 'nhót {0} ô' : 'đi {0} ô', m.to - m.from);
export const moveLabel = (seat, m) => tr(m.kick ? 'Ngựa {0}: {1}, đá ngựa đối phương' : 'Ngựa {0}: {1}', m.horse + 1, moveName(seat, m));

// Bật các con được đi. Con có nhiều đích thì bấm vào ô đích; bấm vào ngựa là chọn đích xa nhất.
export function setMoves(seat, moves, pick) {
  clearChoices();
  for (const m of moves) {
    const label = moveLabel(seat, m);
    const el = horses[`${seat}-${m.horse}`], far = moves.filter(x => x.horse === m.horse).every(x => x.to <= m.to);
    if (far && el) arm(el, label, () => pick(m));
    arm(ring(...spot(seat, m.horse, m.to)), label, () => pick(m));
  }
}

// Chọn một ngựa bất kỳ trong danh sách [{seat, horse}] (dùng cho lõi).
export function chooseHorse(list, label, pick) {
  clearChoices();
  for (const t of list) { const el = horses[`${t.seat}-${t.horse}`]; if (el) arm(el, label, () => pick(t)); }
}

const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const dieFace = n => `<svg viewBox="0 0 100 100" aria-hidden="true">${(PIPS[n] ?? []).map(i =>
  `<circle cx="${25 + (i % 3) * 25}" cy="${25 + Math.floor(i / 3) * 25}" r="${n === 1 ? 15 : 9.5}" fill="${n === 1 || n === 4 ? '#e2383f' : '#35123f'}"/>`).join('')}</svg>`;
