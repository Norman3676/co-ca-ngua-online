// Vật phẩm và biến cố trên bàn 3D: đồ nằm trên ô, cổng dịch chuyển, tảng đá lăn, ngựa hoang.
import * as T from './vendor/three-0.188.min.js';
import { ITEMS, EVENTS } from './items.js';
import { T as TIME } from './timing.js';

const { sin, cos, PI, min, max, abs, hypot, atan2, random } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const INK = 0x35123f, GOLD = 0xffc629, WHITE = 0xffffff;
const PORTAL = [0x8f5cf7, 0x12b5a2]; // màu của hai cặp cổng
export const WILD = [0x6d4330, 0xf6dfae]; // lông và bờm ngựa hoang

const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, 18, 12).scale(sx, sy, sz).translate(x, y, z);
const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const rod = (r1, r2, h, x, y, z, seg = 16) => new T.CylinderGeometry(r1, r2, h, seg).translate(x, y, z);
const cut = r => { const g = new T.SphereGeometry(r, 4, 2).scale(.9, 1.15, .9).toNonIndexed(); g.computeVertexNormals(); return g; }; // viên đá tám mặt
const facing = g => g.rotateX(PI / 2); // khối nằm ngang dựng đứng lên, mặt quay về phía người chơi

// Mỗi món là một danh sách [khối, màu], đáy ở y = 0, cao khoảng 0.9.
const MODELS = {
  dao: () => [
    [new T.ConeGeometry(.13, .62, 4).scale(1, 1, .4).translate(0, .66, 0), 0xf3f0fa], [box(.4, .075, .13, 0, .34, 0), GOLD],
    [rod(.05, .05, .26, 0, .19, 0), 0xe2574c], [ball(.075, 0, .05, 0), GOLD]].map(([g, c]) => [g.rotateZ(-.55).translate(-.22, .06, 0), c]),
  khien: ({ slab }) => {
    const shape = k => { const s = new T.Shape(); s.moveTo(-.34 * k, .36 * k); s.quadraticCurveTo(0, .47 * k, .34 * k, .36 * k); s.quadraticCurveTo(.38 * k, -.16 * k, 0, -.46 * k); s.quadraticCurveTo(-.38 * k, -.16 * k, -.34 * k, .36 * k); return s; };
    return [[facing(slab(shape(1), .1, .03)).translate(0, .48, 0), 0x8a5426], [facing(slab(shape(.8), .1, .03)).translate(0, .48, .04), 0xe0a526], [ball(.11, 0, .5, .15, 1, 1, .6), WHITE], [box(.06, .6, .04, 0, .5, .15), 0x8a5426], [box(.5, .06, .04, 0, .5, .15), 0x8a5426]];
  },
  ngoc: () => [[cut(.36).translate(0, .47, 0), 0x4aa3e8], [cut(.2).translate(-.02, .56, .17), 0xc4e6ff], ...[[-.3, .78], [.31, .2]].map(([x, y]) => [ball(.05, x, y, .1), WHITE])],
  canh: () => [1, -1].flatMap(s => [[.32, .62, .3, .1, .5], [.27, .45, .25, .085, .3], [.2, .3, .18, .07, .08]].map(([x, y, l, h, a], i) => [new T.SphereGeometry(1, 16, 10).scale(l, h, .07).rotateZ(a).translate(x, y, 0).scale(s, 1, 1), [WHITE, 0xe3d8ff, 0xb9a2f2][i]])).concat([[ball(.1, 0, .42, .02), GOLD]])
    .map(([g, c]) => { if (g.index && g.boundingBox === null) { g.computeBoundingBox(); if (g.boundingBox.max.x <= .08) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; g.computeVertexNormals(); } } return [g, c]; }), // cánh trái là ảnh gương: lật lại chiều các mặt
  xu: () => [[facing(rod(.36, .36, .1, 0, 0, 0, 36)).translate(0, .46, 0), 0xe59a2e], [facing(rod(.28, .28, .13, 0, 0, 0, 36)).translate(0, .46, 0), 0xffd35c], [box(.09, .3, .05, 0, .46, .07), 0xb86a16], [box(.24, .07, .05, 0, .46, .07), 0xb86a16]],
  co: () => [0, 1, 2, 3].flatMap(i => { const a = i * PI / 2 + PI / 4, x = cos(a) * .2, y = .55 + sin(a) * .2; return [-.35, .35].map(d => [ball(.145, x + cos(a + d * 2.2) * .07, y + sin(a + d * 2.2) * .07, 0, 1, 1, .4), i % 2 ? 0x4fb35a : 0x66c766]); }).concat([[rod(.03, .035, .42, 0, .16, -.03).rotateZ(.14), 0x2f8644], [ball(.05, 0, .55, .05), 0xd9f7b0]]),
  gio: () => [[.13, .06], [.21, .27], [.29, .5], [.35, .74]].map(([r, y], i) => [new T.TorusGeometry(r, .055, 8, 30, PI * 1.72).rotateX(PI / 2).rotateY(i * 1.4).translate(sin(i * 1.7) * .05, y + .06, 0), i % 2 ? 0xa9ede6 : 0x3fb8b0]),
  tuva: ({ loft }) => [[loft([[-.34, .62, .045, .045], [-.24, .44, .06, .06], [-.08, .32, .09, .09], [.1, .33, .13, .13], [.25, .46, .19, .19], [.33, .62, .25, .25], [.35, .68, .26, .26]], 20), 0xc9653f],
    [new T.TorusGeometry(.25, .04, 8, 28).rotateX(PI / 2).rotateZ(-.42).translate(.345, .66, 0), GOLD], [ball(.06, -.35, .65, 0), GOLD], [new T.TorusGeometry(.1, .025, 8, 20).rotateY(PI / 2).translate(-.06, .32, 0), GOLD]],
  hoi: () => [[new T.TorusGeometry(.2, .075, 12, 28, PI * 1.32).rotateZ(-PI * .42).translate(0, .66, 0), 0xffffff], [rod(.075, .075, .15, .02, .4, 0), 0xffffff], [ball(.075, .02, .47, 0), 0xffffff], [ball(.095, .02, .17, 0), 0xffffff], [facing(rod(.42, .42, .08, 0, 0, 0, 36)).translate(0, .5, -.12), 0xd64f9c], [facing(rod(.46, .46, .05, 0, 0, 0, 36)).translate(0, .5, -.15), INK]],
  ruong: () => [[box(.72, .34, .48, 0, .19, 0), 0x9a5427], [box(.76, .07, .52, 0, .05, 0), GOLD], ...[-.27, .27].map(x => [box(.09, .36, .51, x, .19, 0), GOLD]), [box(.14, .16, .06, 0, .3, .25), GOLD], [ball(.03, 0, .3, .29), INK], [box(.62, .02, .38, 0, .355, 0), 0xffe79a]],
};
// Nắp rương xoay quanh bản lề phía sau.
const LID = () => [[new T.CylinderGeometry(.24, .24, .72, 20, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2).scale(1, .85, 1).translate(0, 0, .24), 0xb5662f], ...[-.27, .27].map(x => [new T.CylinderGeometry(.255, .255, .09, 20, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2).scale(1, .85, 1).translate(x, 0, .24), GOLD])];
const FLAT = ['hoi', 'khien', 'xu', 'co', 'canh', 'dao']; // những món mỏng: ngả ra sau cho dễ nhìn từ trên xuống

export function makeRoad(kit) {
  const { world, merge, mat, tween, wait, still, burst, redraw, out, springy, jolt, above, shockwave, cellOf, wildGeometry, horses, dust, zoomTo } = kit;
  const geo = {}, model = k => geo[k] ??= merge((k === 'lid' ? LID : MODELS[k])(kit));
  const rings = {}, ringGeo = new T.TorusGeometry(.4, .045, 8, 36).rotateX(PI / 2);
  const ringMat = k => rings[k] ??= new T.MeshStandardMaterial({ color: ITEMS[k].color, emissive: ITEMS[k].color, emissiveIntensity: .45, roughness: .4 });
  let phase = 0;

  function body(k) {
    const g = new T.Group(), m = new T.Mesh(model(k), mat);
    m.castShadow = true;
    if (FLAT.includes(k)) m.rotation.x = -.42;
    g.add(m);
    if (k === 'ruong') { const lid = new T.Mesh(model('lid'), mat); lid.castShadow = true; lid.position.set(0, .36, -.24); g.add(lid); g.userData.lid = lid; }
    return g;
  }

  // ---------- Vật phẩm nằm trên ô ----------
  const items = new Map();
  function addItem({ id, cell, k }) {
    const g = new T.Group(), ring = new T.Mesh(ringGeo, ringMat(k)), thing = body(k), it = { id, cell, k, g, thing, lift: 0 };
    ring.position.y = .115; thing.position.y = .2;
    g.add(ring, thing); g.position.copy(cellOf(cell));
    world.add(g); items.set(id, it);
    return it;
  }
  const removeItem = it => { world.remove(it.g); items.delete(it.id); };
  async function drop(list, on) {
    on.road?.(list[0], list);
    await Promise.all(list.map(async (f, i) => {
      if (items.has(f.id)) return;
      const it = addItem(f), late = min(300, i * 55), ms = TIME.road.drop;
      it.g.visible = false;
      await tween(ms, (_, t) => {
        const u = (t * ms - late) / (ms - 300);
        if (u <= 0) return;
        it.g.visible = true;
        const fall = min(1, u * 1.5), hop = max(0, u * 1.5 - 1) * 2; // rơi, rồi nảy một cái
        it.lift = 6 * (1 - fall * fall) + (hop > 0 ? .5 * 4 * hop * (1 - hop) * (hop < 1 ? 1 : 0) : 0);
        it.thing.rotation.y = (1 - min(1, u)) * 5;
      });
      it.g.visible = true; it.lift = 0;
      burst(above(cellOf(f.cell), .2), [ITEMS[f.k].color, WHITE], 7, { speed: 1.5, up: 1.6, size: .08, life: .45, g: 4 });
    }));
  }

  // Nhặt đồ: món đồ bay lên khỏi đầu ngựa, rương thì bật nắp, rồi thu vào con ngựa.
  async function loot(f, on) {
    on.road?.(f);
    const it = [...items.values()].find(x => x.cell === f.cell), p = cellOf(f.cell), main = f.k ? ITEMS[f.k].color : EVENTS.hoang.color;
    if (it) removeItem(it);
    if (still()) return;
    const many = f.got.length > 1, colors = [main, WHITE, GOLD];
    let g = null;
    if (f.k) {
      g = body(f.k); world.add(g);
      shockwave(above(p, .1), main, 1.6, 420);
      await tween(TIME.road.loot * .42, (k, t) => { g.position.set(p.x, .2 + 1.75 * k, p.z); g.rotation.y = (1 - k) * 7; g.scale.setScalar(1 + .45 * k); if (g.userData.lid) g.userData.lid.rotation.x = -1.9 * max(0, t - .45) / .55; }, out);
    }
    burst(V(p.x, 2.1, p.z), colors, many ? 34 : 20, { speed: many ? 3 : 2.2, up: many ? 4 : 2.6, size: .1, life: .7, g: 5 });
    let show = g ? [g] : [];
    if (many) {
      const got = f.got.map(k => { const b = body(k); b.scale.setScalar(.01); world.add(b); return b; });
      await tween(TIME.road.more, (_, t) => {
        const k = springy(t);
        if (g) g.scale.setScalar(max(.001, 1.45 * (1 - t)));
        got.forEach((b, i) => { b.position.set(p.x + (i - (got.length - 1) / 2) * 1.15 * k, 2 + .35 * k, p.z); b.scale.setScalar(max(.01, 1.25 * k)); b.rotation.y = (1 - t) * 4; });
      });
      if (g) world.remove(g);
      show = got;
    }
    await wait(TIME.road.loot * .28);
    const from = show.map(b => b.position.clone()), size = show.map(b => b.scale.x);
    await tween(TIME.road.loot * .24, (k, t) => show.forEach((b, i) => { b.position.set(lerp(from[i].x, p.x, k), lerp(from[i].y, .7, k), lerp(from[i].z, p.z, k)); b.scale.setScalar(max(.001, size[i] * (1 - t * .92))); }), t => t * t);
    show.forEach(b => world.remove(b));
    burst(above(p, .8), colors, 10, { speed: 1.2, up: 2, size: .07, life: .5, g: 2 });
  }

  // ---------- Cổng dịch chuyển ----------
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  let swirl, beam;
  function portal(cell, i) {
    swirl ??= [2, 5].map(arms => canvas(256, 256, x => {
      x.fillStyle = '#1b0b33'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
      x.translate(128, 128); x.lineCap = 'round'; x.strokeStyle = '#fff';
      for (let a = 0; a < arms; a++) for (let s = 0; s < 40; s++) { const r = 8 + s * 2.9, w = a / arms * PI * 2 + s * .12; x.globalAlpha = .25 + s / 55; x.lineWidth = (arms > 2 ? 5 : 11) + s * .16; x.beginPath(); x.moveTo(cos(w) * r, sin(w) * r); x.lineTo(cos(w + .12) * (r + 2.9), sin(w + .12) * (r + 2.9)); x.stroke(); }
    }));
    beam ??= canvas(4, 64, x => { const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.75)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); });
    const g = new T.Group(), color = PORTAL[i];
    const rim = new T.Mesh(new T.TorusGeometry(.4, .06, 10, 40).rotateX(PI / 2), new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .7, roughness: .3 }));
    const eye = new T.Mesh(new T.CircleGeometry(.39, 36).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: swirl[i], color: new T.Color(color).lerp(new T.Color(WHITE), .45), transparent: true, toneMapped: false }));
    const light = new T.Mesh(new T.CylinderGeometry(.46, .38, 1, 28, 1, true), new T.MeshBasicMaterial({ map: beam, color, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
    rim.position.y = .13; eye.position.y = .125; light.position.y = .62;
    g.add(rim, eye, light); g.position.copy(cellOf(cell));
    return Object.assign(g, { userData: { eye, dir: i ? -1 : 1 } });
  }

  // ---------- Đá lăn ----------
  let rockGeo, signs;
  function rock() {
    if (!rockGeo) {
      const g = new T.IcosahedronGeometry(.62, 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .1 * sin(x * 9 + y * 4) + .08 * sin(z * 11 - x * 5); p.setXYZ(i, x * k, y * k, z * k); }
      g.computeVertexNormals();
      rockGeo = merge([[g, 0x9a8a78], [ball(.2, .28, .38, .28, 1.3, .7, 1.1), 0x7fae5a], [ball(.15, -.4, .3, -.22, 1.2, .8, 1), 0x7fae5a], [ball(.14, .1, -.5, .2, 1.3, .6, 1), 0x6f6152]]);
    }
    const m = new T.Mesh(rockGeo, mat);
    m.castShadow = true;
    return m;
  }
  const quarter = q => Array.from({ length: 14 }, (_, i) => cellOf((q * 14 + i) % 56));
  const restAt = q => { const [a, b] = quarter(q); return a.clone().add(a.clone().sub(b).multiplyScalar(.95)).setY(.62); };
  function warning(q) { // biển báo nằm trên 12 ô sắp có đá lăn qua
    signs ??= { geo: new T.PlaneGeometry(.66, .66).rotateX(-PI / 2), mat: new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: canvas(128, 128, x => {
      x.lineJoin = 'round'; x.beginPath(); x.moveTo(64, 14); x.lineTo(118, 108); x.lineTo(10, 108); x.closePath(); x.fillStyle = '#ff8a1f'; x.strokeStyle = '#35123f'; x.lineWidth = 12; x.stroke(); x.fill();
      x.fillStyle = '#35123f'; x.fillRect(57, 44, 14, 32); x.fillRect(57, 84, 14, 13);
    }) }) };
    const g = new T.Group();
    for (const p of quarter(q).slice(1, 13)) { const m = new T.Mesh(signs.geo, signs.mat); m.position.copy(p).setY(.108); g.add(m); }
    return g;
  }
  async function roll(f, on) {
    on.road?.(f);
    const stone = event?.k === 'da' ? event.stone : null, path = [restAt(f.q), ...quarter(f.q)].map(p => p.clone().setY(.68));
    if (event?.k === 'da') event.stone = null;
    clearEvent();
    if (still()) return;
    const m = stone ?? rock(), axis = V(), turn = new T.Quaternion(), old = V();
    world.add(m); m.position.copy(path[0]);
    let puff = 0;
    await tween(TIME.road.roll, (k, t) => {
      const u = k * (path.length - 1), i = min(path.length - 2, Math.floor(u));
      old.copy(m.position); m.position.lerpVectors(path[i], path[i + 1], u - i);
      const d = m.position.clone().sub(old), l = d.length();
      if (l > .001) { axis.set(d.z, 0, -d.x).normalize(); m.quaternion.premultiply(turn.setFromAxisAngle(axis, l / .62)); }
      m.position.y = .68 + abs(sin(u * 2.4)) * .1;
      jolt(.16);
      if (t - puff > .05) { puff = t; dust(m.position.clone().setY(.1)); }
      for (const h of Object.values(horses())) { const far = hypot(h.root.position.x - m.position.x, h.root.position.z - m.position.z); if (!h.dropping && !h.bed) h.lift = max(0, .7 * (1 - far / 1.1)); } // đá lăn tới thì ngựa nhảy dựng lên
    }, t => t * t * .55 + t * .45);
    for (const h of Object.values(horses())) if (!h.dropping) h.lift = 0;
    burst(m.position.clone(), [0x9a8a78, 0x6f6152, 0x7fae5a], 34, { speed: 4, up: 4, size: .15 });
    jolt(.4); world.remove(m);
  }

  // ---------- Ngựa hoang ----------
  let wildGeo;
  function wild(cell) {
    const g = new T.Group(), m = new T.Mesh(wildGeo ??= wildGeometry(...WILD), mat);
    m.castShadow = true; g.add(m); g.position.copy(cellOf(cell)).setY(.1);
    const a = cellOf((cell + 1) % 56).sub(cellOf(cell)); g.rotation.y = atan2(-a.z, a.x);
    return g;
  }
  async function gallop(f, on) {
    on.road?.(f);
    if (still() || event?.k !== 'hoang') return;
    const g = event.groups[0], ms = TIME.road.gallop / f.n;
    for (let i = 1; i <= f.n; i++) {
      const a = g.position.clone(), b = cellOf((f.from + i) % 56).setY(.1), y = atan2(a.z - b.z, b.x - a.x), y0 = g.rotation.y, d = atan2(sin(y - y0), cos(y - y0));
      await tween(ms, (_, t) => { g.position.lerpVectors(a, b, t); g.position.y = .1 + 2 * t * (1 - t); g.rotation.y = y0 + d * min(1, t * 2); g.rotation.z = -.3 * cos(t * PI); });
      dust(b); on.step?.(i);
    }
    g.rotation.z = 0; event.at = (f.from + f.n) % 56;
  }
  async function vanish(f, on, caught) {
    on.road?.(f);
    if (event?.k !== 'hoang') return;
    const g = event.groups[0], p = g.position.clone();
    burst(above(p, .7), caught ? [GOLD, WHITE, WILD[1]] : [0xe9dccb, WHITE], caught ? 40 : 18, { speed: 3.4, up: 4, size: .12 });
    if (caught) jolt(.3);
    await tween(TIME.road.gone, (_, t) => { g.position.y = p.y + (caught ? 1.6 * sin(t * PI) : 0); g.rotation.y += .2; g.scale.setScalar(max(.001, 1 - t * t)); });
    clearEvent();
  }

  // ---------- Khớp với trạng thái ván ----------
  let event = null; // {key, k, groups, stone}
  function clearEvent() {
    if (!event) return;
    for (const g of [...event.groups, event.stone]) if (g) { world.remove(g); if (event.k === 'cong') g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }
    event = null; redraw();
  }
  function setEvent(ev) {
    const key = ev ? [ev.k, ev.until, ev.q ?? '', ev.pairs ?? ''].join('|') : '';
    if (event && event.key !== key) clearEvent();
    if (!ev) return;
    if (!event) {
      event = { key, k: ev.k, groups: [], stone: null, at: ev.cell };
      if (ev.k === 'cong') event.groups = ev.pairs.flatMap((p, i) => p.map(c => portal(c, i)));
      if (ev.k === 'da') { event.groups = [warning(ev.q)]; event.stone = rock(); }
      if (ev.k === 'hoang') event.groups = [wild(ev.cell)];
      const all = [...event.groups, event.stone].filter(Boolean), mine = event;
      for (const g of all) world.add(g);
      if (event.stone) { const to = restAt(ev.q); tween(700, (_, t) => { if (mine.stone) mine.stone.position.copy(to).setY(to.y + 6 * (1 - t) ** 2); }, out).then(() => { if (mine.stone) { mine.stone.position.copy(to); if (!still()) dust(to.clone().setY(.1), true); } }); }
      if (ev.k !== 'da') tween(520, (_, t) => { for (const g of mine.groups) g.scale.setScalar(max(.001, springy(t))); });
    } else if (ev.k === 'cong') ev.pairs.flat().forEach((c, i) => event.groups[i].position.copy(cellOf(c))); // bàn vừa xoay
    else if (ev.k === 'da') { world.remove(event.groups[0]); event.groups = [warning(ev.q)]; world.add(event.groups[0]); event.stone?.position.copy(restAt(ev.q)); }
    else if (ev.k === 'hoang') { world.remove(event.groups[0]); event.groups = [wild(ev.cell)]; world.add(event.groups[0]); }
  }
  function set(r) {
    const seen = new Set((r?.items ?? []).map(i => i.id));
    for (const it of [...items.values()]) if (!seen.has(it.id)) removeItem(it);
    for (const i of r?.items ?? []) { const it = items.get(i.id) ?? addItem(i); it.lift = 0; it.g.visible = true; it.g.position.copy(cellOf(i.cell)); }
    setEvent(r?.ev);
    redraw();
  }

  // Chỉ nhúc nhích khi bàn cờ đang vẽ vì lý do khác, để máy không phải vẽ liên tục.
  function pose(dt) {
    if (!still()) phase += dt;
    for (const it of items.values()) {
      it.thing.position.y = .2 + it.lift + .045 * sin(phase * 2.3 + it.id);
      if (!it.lift) it.thing.rotation.y = .4 * sin(phase * 1.2 + it.id * 2);
    }
    if (event?.k === 'cong') for (const g of event.groups) g.userData.eye.rotation.y = phase * 1.6 * g.userData.dir;
  }

  // Phát một diễn biến; trả về vị trí cuối đã phát xong (nhiều món rơi cùng lúc thì gộp lại).
  async function play(fx, i, on) {
    const f = fx[i];
    if (f.why === 'drop') { const list = [f]; while (fx[i + 1]?.why === 'drop' && fx[i + 1].road) list.push(fx[++i]); await drop(list, on); }
    else if (f.why === 'loot') await loot(f, on);
    else if (f.why === 'roll') await roll(f, on);
    else if (f.why === 'gallop') await gallop(f, on);
    else if (f.why === 'flee' || f.why === 'tame') await vanish(f, on, f.why === 'tame');
    else if (f.why === 'event') { on.road?.(f); zoomTo(null, 0, 300); await wait(TIME.road.event); }
    return i;
  }
  return { set, pose, play };
}
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
