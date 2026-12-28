// Kỳ ngộ bốn mùa trên bàn 3D: cây lớn vươn cành về phía bàn cờ, và cảnh riêng của từng mùa.
import * as T from './vendor/three-0.188.min.js';

const { sin, cos, PI, min, max, abs, hypot, atan2 } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const G = -.5; // mặt cỏ
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = list => list[Math.floor(rnd() * list.length)];

// Ống thuôn chạy theo các điểm [x, y, z, bán kính]: thân và cành cây.
function limb(pts, seg = 8) {
  const pos = [], idx = [], up = new T.Vector3(.3, 1, .2).normalize();
  pts.forEach((p, i) => {
    const a = new T.Vector3(...pts[max(0, i - 1)]), b = new T.Vector3(...pts[min(pts.length - 1, i + 1)]);
    const d = b.sub(a).normalize(), u = up.clone().cross(d).normalize(), v = d.clone().cross(u);
    for (let k = 0; k < seg; k++) {
      const t = k / seg * PI * 2, r = p[3] * (1 + (rnd() - .5) * .22);
      pos.push(p[0] + (u.x * cos(t) + v.x * sin(t)) * r, p[1] + (u.y * cos(t) + v.y * sin(t)) * r, p[2] + (u.z * cos(t) + v.z * sin(t)) * r);
      if (i) { const m = (k + 1) % seg, x = (i - 1) * seg, y = i * seg; idx.push(x + k, y + k, x + m, x + m, y + k, y + m); }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}
const blob = (r, x, y, z, sy = .82) => { const g = new T.IcosahedronGeometry(r, 1).scale(1, sy, 1).rotateY(rnd() * 6).translate(x, y, z); g.computeVertexNormals(); return g; };

// Dáng bonsai: gốc xoè trên thảm cỏ phía sau bàn, thân uốn chữ S, một cành chính vươn ngang mép trên và rủ nhánh về phía bàn.
const LIMBS = [
  [[-5.9, G - .25, -10, .98], [-5.8, -.2, -10, .74], [-5.4, .25, -9.95, .6], [-4.95, .75, -9.8, .53], [-4.75, 1.25, -9.7, .47], [-5, 1.7, -9.75, .39], [-5.4, 2.1, -9.85, .29], [-5.5, 2.5, -9.9, .16], [-5.4, 2.8, -9.9, .05]],
  [[-4.85, 1, -9.75, .4], [-4.1, 1.35, -9.55, .36], [-3, 1.5, -9.3, .3], [-1.8, 1.72, -9.1, .25], [-.5, 1.64, -8.95, .2], [.9, 1.78, -8.85, .16], [2.3, 1.68, -8.7, .12], [3.7, 1.62, -8.55, .08], [5, 1.32, -8.35, .03]],
  [[-5.2, .55, -9.9, .38], [-6.1, 1.05, -9.85, .3], [-7.1, 1.35, -9.6, .22], [-8, 1.3, -9.2, .14], [-8.8, 1.45, -8.7, .05]],
  [[-3.1, 1.5, -9.3, .17], [-2.95, 1.4, -8.7, .12], [-2.8, 1.02, -8.1, .07], [-2.7, .8, -7.85, .02]],
  [[-.5, 1.64, -8.95, .13], [-.4, 1.5, -8.4, .09], [-.3, 1.05, -7.95, .05], [-.25, .82, -7.75, .02]],
  [[2.3, 1.68, -8.7, .1], [2.5, 1.45, -8.2, .06], [2.65, 1, -7.85, .02]],
  [[-1.8, 1.72, -9.1, .14], [-1.6, 2.15, -9.25, .08], [-1.3, 2.4, -9.3, .03]],
  [[.9, 1.78, -8.85, .1], [1.2, 2.15, -8.95, .06], [1.6, 2.35, -9, .02]],
  [[-7.1, 1.35, -9.6, .13], [-7.3, 1.85, -9.7, .07], [-7.1, 2.2, -9.7, .02]],
];
// Rễ nổi bám toả ra trên cỏ.
export const ROOTS = [[-7.3, -9.5], [-6.7, -8.95], [-5.4, -8.85], [-4.6, -9.4], [-4.7, -10.5], [-7, -10.6]];
// Tán lá thành từng tầng dẹt: [x, y, z, rộng, cao, sâu]
const PADS = [[-5.4, 2.75, -9.95, 1.5, .52, 1], [-4.1, 2.25, -9.5, 1.25, .48, .85], [-7.2, 2.15, -9.65, 1.3, .48, .9], [-8.6, 1.7, -8.85, .85, .38, .7], [-2.6, 2.1, -9.25, 1.25, .46, .85], [-1.1, 2.45, -9.3, 1.1, .42, .75], [.1, 2.05, -9, 1.15, .44, .8],
  [1.6, 2.35, -9, 1.1, .42, .74], [3, 2, -8.7, 1.1, .4, .74], [4.5, 1.62, -8.45, .85, .34, .6], [5.5, 1.3, -8.25, .5, .24, .4], [-2.75, .95, -8, .52, .27, .42], [-.28, .95, -7.85, .52, .27, .42], [2.65, 1.02, -7.85, .5, .25, .4], [-6, 1.6, -9.1, .8, .34, .55]];
const CROWN = PADS; // chỗ lá rụng khi chuyển mùa
// Cây con và bụi quanh đảo cũng đổi màu theo mùa.
export const SMALL = [[8.75, -8.75, 1.4], [-9.35, -4.9, .95], [9.4, -6.3, 1.1], [-9.35, 1.8, .8], [9.35, 2.6, .85], [9.3, -1.4, .7], [-9.3, -2.2, .75]];
export const BUSH = [[-8.9, 8.9, .5], [8.8, 9, .55], [-9.1, 6, .34], [9.2, 6.4, .36], [3.6, 9.2, .3], [-4.4, 9.25, .3], [-8.1, -10, .42], [-3.2, -10.4, .36]];

// core: màu lòng tán (tối), leaf: màu lá từ dưới lên trên, dense: độ dày
const LOOK = {
  '': { core: 0x7cc463, leaf: [0x4f9e4e, 0x6bb85a, 0x86cb68, 0xa3dc7c], soft: true, dots: [0xffffff, 0xffd34d, 0xff7d9c, 0xc9b6ff], bush: [0x4f9e4e, 0x6bb85a, 0x8fd070], dense: 1 },
  xuan: { core: 0xe77ba4, leaf: [0xf58cb3, 0xffb2cc, 0xffdfea, 0xfff4f8], dots: [0xffc4d8, 0xffffff, 0xf98bb2, 0xffe08a], bush: [0x7cc76a, 0x9ad67f, 0xbfe89c], flower: true, dense: 1.15 },
  ha: { core: 0x55a950, leaf: [0x2f8644, 0x429b4b, 0x5bb054, 0x7cc562], soft: true, dots: [0xffd34d, 0xffa62b, 0xffffff, 0xffd34d], bush: [0x2f8644, 0x429b4b, 0x64b858], dense: 1 },
  thu: { core: 0xcf8a1e, leaf: [0xe88d22, 0xf5b52c, 0xffd449, 0xffe98f], dots: [0xffd449, 0xf5b52c, 0xe88d22, 0xffe98f], bush: [0xe88d22, 0xf5b52c, 0xffd449], dense: .95 },
  dong: { core: null, leaf: [0xffffff, 0xeaf3ff], dots: [0xffffff, 0xeaf3ff, 0xffffff, 0xdce9fb], bush: null, dense: 0 },
};

// Một chiếc lá (gấp nhẹ ở sống lá) và một bông hoa năm cánh; pháp tuyến hướng thẳng ra ngoài cho tán lá sáng tối mềm như bông.
function card(tris) {
  const g = new T.BufferGeometry(), pos = tris.flat(2);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}
const LEAF = card([[[-.5, 0, 0], [0, .07, .23], [.12, 0, 0]], [[.12, 0, 0], [0, .07, .23], [.55, 0, 0]], [[-.5, 0, 0], [.12, 0, 0], [0, .07, -.23]], [[.12, 0, 0], [.55, 0, 0], [0, .07, -.23]]]);
// Lá xanh: tròn đầy như lá sồi non, xếp dày thành tán bông.
const ROUND = card(Array.from({ length: 8 }, (_, i) => { const at = k => { const a = k / 8 * PI * 2; return [cos(a) * (cos(a) > .9 ? .58 : .46), -.05, sin(a) * .36]; }; return [[0, .05, 0], at(i + 1), at(i)]; }));
const FLOWER = card([0, 1, 2, 3, 4].flatMap(i => {
  const at = (a, r, y) => [cos(a) * r, y, sin(a) * r], a = i / 5 * PI * 2, o = [0, 0, 0], l = at(a - .5, .36, .08), m = at(a, .5, .12), r = at(a + .5, .36, .08);
  return [[o, m, l], [o, r, m]];
}));

// Phủ lá kín mặt ngoài từng tán: lá phía trên sáng, phía dưới sẫm.
// soft: chuyển màu liền mạch theo độ cao thay vì xen kẽ từng mảng.
function fluff(pads, geo, colors, size, dense, soft) {
  const all = [], up = new T.Vector3(0, 1, 0), n = new T.Vector3(), c = new T.Color(), other = new T.Color(), d = new T.Object3D(), tilt = new T.Quaternion(), roll = new T.Quaternion();
  for (const [x, y, z, rx, ry, rz] of pads) {
    const count = Math.round((60 + 190 * rx * rz) * dense);
    for (let i = 0; i < count; i++) {
      const h = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - h * h), a = i * 2.39996; // rải đều quanh quả cầu
      if (h < -.55) continue;
      all.push([x + cos(a) * r * rx, y + h * ry, z + sin(a) * r * rz, cos(a) * r / rx, h / ry, sin(a) * r / rz, h]);
    }
  }
  const m = new T.InstancedMesh(geo, leafMat, all.length);
  all.forEach(([x, y, z, nx, ny, nz, h], i) => {
    const jit = soft ? .55 : .9;
    n.set(nx + (rnd() - .5) * jit, ny + .25 + (rnd() - .5) * jit * .55, nz + (rnd() - .5) * jit).normalize();
    d.quaternion.copy(tilt.setFromUnitVectors(up, n)).multiply(roll.setFromAxisAngle(up, rnd() * 6.3));
    d.position.set(x + (rnd() - .5) * .16, y + (rnd() - .5) * .1, z + (rnd() - .5) * .16);
    d.scale.setScalar(size * lerp(.75, 1.25, rnd())); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    const f = (h * .5 + .5 + (rnd() - .5) * (soft ? .22 : .5)) * (colors.length - (soft ? 1 : 0)), j = max(0, min(colors.length - 1, Math.floor(f)));
    c.set(colors[j]);
    if (soft && j < colors.length - 1) c.lerp(other.set(colors[j + 1]), max(0, min(1, f - j)));
    m.setColorAt(i, c);
  });
  m.receiveShadow = true; m.frustumCulled = false;
  return m;
}
const leafMat = new T.MeshStandardMaterial({ roughness: .78, side: T.DoubleSide });
// Mặt dưới của lá cũng nhận sáng như mặt trên, không thì tán lá lốm đốm mảng đen.
leafMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };

function foliage(k, merge, flat) {
  seed = 77;
  const L = LOOK[k], g = new T.Group(), parts = [];
  if (L.core) {
    const egg = ([x, y, z, rx, ry, rz], q = .86) => new T.IcosahedronGeometry(1, 2).scale(rx * q, ry * q, rz * q).translate(x, y, z);
    const small = SMALL.flatMap(([x, z, s]) => [[x, G + 1.12 * s, z, .62 * s, .46 * s, .6 * s], [x + .12 * s, G + 1.62 * s, z, .4 * s, .34 * s, .4 * s], [x - .32 * s, G + .95 * s, z + .22 * s, .36 * s, .3 * s, .36 * s]]);
    const bush = BUSH.flatMap(([x, z, r]) => [[x, G + r * .5, z, r, r * .7, r * .85], [x + r * .9, G + r * .38, z + r * .1, r * .7, r * .52, r * .65]]);
    for (const p of [...PADS, ...small]) parts.push([egg(p), L.core]);
    for (const p of bush) parts.push([egg(p), k === 'xuan' ? 0x5fae55 : L.core]);
    const shape = L.flower ? FLOWER : L.soft ? ROUND : LEAF, size = L.flower ? .3 : L.soft ? .235 : .34, many = L.dense * (L.flower ? 1.25 : L.soft ? 2.1 : 1);
    g.add(fluff(PADS, shape, L.leaf, size, many, L.soft), fluff(small, shape, L.leaf, size * .8, L.soft ? 1.5 : .9, L.soft), fluff(bush, k === 'thu' ? LEAF : ROUND, L.bush, k === 'thu' ? .26 : .19, k === 'thu' ? 1 : 1.6, k !== 'thu'));
  } else { // mùa Đông: cành trơ toả nhánh nhỏ, tuyết đọng trên cành, vài chiếc lá sót
    const sprout = (p, dir, len, r, left) => {
      const e = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len];
      parts.push([limb([[...p, r], [(p[0] + e[0]) / 2 + (rnd() - .5) * .1, (p[1] + e[1]) / 2 + .05, (p[2] + e[2]) / 2, r * .7], [...e, r * .35]], 5), 0x7a5560]);
      if (rnd() < .6) parts.push([blob(r * 1.5 + .035, (p[0] + e[0]) / 2, (p[1] + e[1]) / 2 + r + .03, (p[2] + e[2]) / 2, .5), 0xf8fbff]);
      if (left) for (let i = 0; i < 2; i++) sprout(e, [dir[0] + (rnd() - .5) * 1.5, dir[1] + (rnd() - .2) * .8, dir[2] + (rnd() - .5) * 1.1].map((v, _, l) => v / hypot(...l)), len * .68, r * .55, left - 1);
    };
    LIMBS.forEach((b, j) => {
      for (let i = 1; i < b.length; i++) for (let n = 0; n < 3; n++) { // tuyết phủ dọc mặt trên cành
        const t = rnd(), p = b[i - 1].map((v, q) => lerp(v, b[i][q], t));
        if (p[1] > .9) parts.push([blob(.07 + p[3] * .72, p[0], p[1] + p[3] * .82, p[2], .42), pick([0xffffff, 0xf0f6ff])]);
      }
      const e = b.at(-1), q = b.at(-2), d = [e[0] - q[0], e[1] - q[1] + .3, e[2] - q[2]], l = hypot(...d);
      sprout(e.slice(0, 3), d.map(v => v / l), .42, .045, j < 3 ? 2 : 1);
      for (let i = 2; i < b.length - 1; i += 2) sprout(b[i].slice(0, 3), [(rnd() - .5) * .9, .85, (rnd() - .6) * .6], .4 + rnd() * .2, .05, 1);
    });
    for (let i = 0; i < 8; i++) { const [x, y, z] = pick(PADS); parts.push([blob(.09, x + (rnd() - .5), y - .35, z, .5), pick([0xc98a35, 0xa8662f])]); }
    for (const [x, z, s] of SMALL) {
      for (let i = 0; i < 4; i++) sprout([x, G + .75 * s, z], [cos(i * 1.6 + x) * .55, .8, sin(i * 1.6 + x) * .5], .5 * s, .05 * s, 1);
      parts.push([blob(.2 * s, x, G + .86 * s, z, .45), 0xf8fbff]);
    }
    for (const [x, z, r] of BUSH) parts.push([blob(r * 1.3, x, G + r * .3, z, .6), 0xf6faff]);
    for (let i = 0; i < 30; i++) { const side = i % 4, t = (rnd() - .5) * 16.4, d = 8.7 + rnd() * .6, [x, z] = [[t, d], [t, -d - .4], [d, t], [-d, t]][side]; parts.push([blob(.22 + rnd() * .4, x, G + .02, z, .34), pick([0xffffff, 0xeaf3ff])]); }
    parts.push([blob(.95, -6.5, G + .08, -9.3, .3), 0xffffff], [blob(.8, -4.9, G + .06, -9.2, .28), 0xf0f6ff]); // tuyết vun quanh gốc
  }
  for (let i = 0; i < 90; i++) { // hoa, lá hay bông tuyết vương trên cỏ
    const side = i % 4, t = lerp(-8.6, 8.6, rnd()), d = lerp(8.35, 9.35, rnd()), [x, z] = [[t, d], [t, -d - .3], [d, t], [-d, t]][side];
    parts.push([new T.IcosahedronGeometry(lerp(.05, .095, rnd()), 0).translate(x, G + .1, z), L.dots[i % 4]]);
  }
  const m = new T.Mesh(merge(parts), flat);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return g;
}

// Màu trời đất: màu phủ và độ phủ, màu nắng và độ gắt, độ nhám của sàn (nồm thì bóng loáng).
const AIR = {
  '': { sea: 0xffffff, k: 0, sun: 0xfff1dc, power: 2.15, rough: 1 },
  xuan: { sea: 0xffd3e4, k: .3, sun: 0xfff0f4, power: 1.95, rough: .16 },
  ha: { sea: 0xffd35e, k: .5, sun: 0xffe3a6, power: 2.75, rough: 1 },
  thu: { sea: 0xf0bd55, k: .5, sun: 0xffd9a8, power: 2.05, rough: 1 },
  dong: { sea: 0xf0f6ff, k: 1, sun: 0xeaf2ff, power: 2.05, rough: .8 },
};

export function makeSeasons({ scene, world, merge, slab, roundRect, tween, still, full, burst, redraw, sun, floor, sea, cellOf, tint, out, springy, zoom }) {
  const flat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true });
  const tree = new T.Group();
  scene.add(tree);
  // Thân cây: vỏ sẫm dần về gốc, rễ nổi, hốc cây và rêu.
  const bark = y => new T.Color(0x5d3a3a).lerp(new T.Color(0x9a6a58), max(0, min(1, (y + .4) / 2.6))).getHex(), smooth = [];
  for (const b of LIMBS) for (let i = 1; i < b.length; i++) smooth.push([limb([b[i - 1], b[i - 1].map((v, j) => lerp(v, b[i][j], .5) + (j < 3 ? (rnd() - .5) * .05 : 0)), b[i]], 11), bark((b[i][1] + b[i - 1][1]) / 2)], [blob(b[i][3] * 1.02, b[i][0], b[i][1], b[i][2], 1), bark(b[i][1])]);
  for (const [x, z] of ROOTS) smooth.push([limb([[-5.85, .05, -10, .42], [lerp(-5.85, x, .45), G + .3, lerp(-10, z, .45), .27], [lerp(-5.85, x, .8), G + .07, lerp(-10, z, .8), .15], [x, G - .06, z, .05]], 9), 0x5d3a3a]);
  for (let i = 0; i < 9; i++) { const [x, z] = ROOTS[i % 6], t = .35 + rnd() * .4; smooth.push([blob(.13 + rnd() * .09, lerp(-5.85, x, t), G + .42 * (1 - t) + .1, lerp(-10, z, t), .5), pick([0x7fb35a, 0x94c46a])]); }
  smooth.push([new T.SphereGeometry(.17, 12, 8).scale(1, 1.35, .5).translate(-5.02, .42, -9.36), 0x35202a]);
  const trunk = new T.Mesh(merge([...smooth, ...SMALL.map(([x, z, s]) => [new T.CylinderGeometry(.09 * s, .13 * s, .95 * s, 8).toNonIndexed().translate(x, G + .42 * s, z), 0x7a4a48])]), flat);
  trunk.castShadow = trunk.receiveShadow = true;
  tree.add(trunk);
  const crowns = {};
  const crown = k => crowns[k] ??= (() => { const m = foliage(k, merge, flat); m.visible = false; tree.add(m); return m; })();

  let now = '', zone = null, run = 0;
  crown('').visible = true;
  const baseRough = floor.map(m => m.roughness);
  function air(k, t, from) { // hoà không khí mùa cũ sang mùa mới
    const a = from, b = AIR[k];
    sea.uSea.value.set(a.sea).lerp(new T.Color(b.sea), t); sea.uSeaK.value = lerp(a.k, b.k, t);
    sun.color.set(a.sun).lerp(new T.Color(b.sun), t); sun.intensity = lerp(a.power, b.power, t);
    floor.forEach((m, i) => { m.roughness = baseRough[i] * lerp(a.rough, b.rough, t); });
  }

  // ---------- Vùng của từng mùa ----------
  // Bóng cây: tán lá vô hình treo trên cao theo đúng hướng nắng, nên bóng đổ thật rơi trúng các ô, loang lổ như nắng xuyên lá.
  const leafShape = (() => { const s = new T.Shape(); s.moveTo(-.5, 0); s.quadraticCurveTo(-.1, .34, .5, 0); s.quadraticCurveTo(-.1, -.34, -.5, 0); return s; })();
  const leafGeo = new T.ExtrudeGeometry(leafShape, { depth: .03, bevelEnabled: false, curveSegments: 3 }).rotateX(-PI / 2);
  const ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
  const dummy = new T.Object3D();
  function shade(cells) {
    const g = new T.Group(), ray = sun.position.clone().normalize().multiplyScalar(5.2), runs = [];
    for (const c of cells) (runs.length && c === runs.at(-1).at(-1) + 1 ? runs.at(-1) : runs[runs.push([]) - 1]).push(c);
    const spots = [];
    for (const r of runs) {
      const pts = r.map(cellOf);
      for (const p of pts) for (let i = 0; i < 17; i++) { const a = i * 2.4, d = .13 * Math.sqrt(i) * 1.12; spots.push([p.x + cos(a) * d, p.z + sin(a) * d, .34 + rnd() * .2]); }
      const mid = pts[Math.floor(pts.length / 2)], away = new T.Vector3(-2, 0, -9.2).sub(mid).setY(0).normalize(); // cành vươn từ phía cây tới
      const b = new T.Mesh(limb([[mid.x + away.x * 3, 0, mid.z + away.z * 3, .1], [mid.x + away.x * 1.4, 0, mid.z + away.z * 1.4, .07], [mid.x, 0, mid.z, .03]], 5), ghost);
      b.position.copy(ray); b.castShadow = true; g.add(b);
      for (let i = 0; i < 12; i++) { const t = .5 + rnd() * 1.6; spots.push([mid.x + away.x * t + (rnd() - .5) * .7, mid.z + away.z * t + (rnd() - .5) * .7, .3 + rnd() * .16]); }
    }
    const leaves = new T.InstancedMesh(leafGeo, ghost, spots.length);
    spots.forEach(([x, z, s], i) => { dummy.position.set(x + ray.x, ray.y + (rnd() - .5) * .6, z + ray.z); dummy.rotation.set((rnd() - .5) * .5, rnd() * 6, (rnd() - .5) * .5); dummy.scale.setScalar(s * 1.35); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix); });
    leaves.castShadow = true; leaves.frustumCulled = false;
    g.add(leaves);
    // Lớp bóng lá in thẳng lên mặt đường cho rõ ô nào mát: vẽ cả tán vào một tấm nên lá chồng nhau không bị đậm dồn.
    const size = 1536, canvas = document.createElement('canvas'), x = canvas.getContext('2d'), px = v => (v + 7.5) / 15 * size;
    canvas.width = canvas.height = size; x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round';
    for (const [sx, sz, s] of spots) { x.save(); x.translate(px(sx), px(sz)); x.rotate(rnd() * 6); x.scale(s * size / 15, s * size / 15); x.beginPath(); x.moveTo(-.62, 0); x.quadraticCurveTo(-.1, .52, .62, 0); x.quadraticCurveTo(-.1, -.52, -.62, 0); x.fill(); x.restore(); }
    const map = new T.CanvasTexture(canvas);
    const print = new T.Mesh(new T.PlaneGeometry(15, 15).rotateX(-PI / 2), new T.MeshBasicMaterial({ map, color: 0x1d5a3a, transparent: true, opacity: .4, depthWrite: false }));
    print.position.y = .125; print.renderOrder = 1; g.add(print);
    return { group: g, enter: t => { g.position.set(-(1 - t) * 7, 0, -(1 - t) * 9); print.material.opacity = .4 * t; }, leave: t => { g.position.set(-t * 7, 0, -t * 9); print.material.opacity = .4 * (1 - t); } }; // bóng trườn từ phía cây xuống bàn
  }

  const paper = new T.MeshStandardMaterial({ roughness: .75, side: T.DoubleSide });
  function pile(cells) {
    const g = new T.Group(), N = 46, all = [], colors = [0xffd449, 0xf5b52c, 0xffe98f, 0xe88d22, 0xf9c33a], c = new T.Color();
    const mound = new T.Mesh(merge(cells.map((i, n) => { const p = cellOf(i); return [blob(.66, p.x, .06, p.z, .62), [0xd99a26, 0xe3a832, 0xc98a22][n % 3]]; })), flat);
    mound.castShadow = mound.receiveShadow = true; g.add(mound);
    const m = new T.InstancedMesh(leafGeo, paper, cells.length * N);
    for (const i of cells) { const p = cellOf(i); for (let n = 0; n < N; n++) { const a = rnd() * PI * 2, d = Math.sqrt(rnd()) * .74, y = .5 * (1 - (d / .84) ** 2) + .05 + rnd() * .06; all.push({ x: p.x + cos(a) * d, y, z: p.z + sin(a) * d, r: [(rnd() - .5) * 1.1, rnd() * 6, (rnd() - .5) * 1.1], s: .3 + rnd() * .2, w: rnd(), a }); } }
    all.forEach((l, i) => m.setColorAt(i, c.set(colors[i % 5])));
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m);
    const lay = f => { all.forEach((l, i) => { const [dx, dy, dz, spin, s] = f(l); dummy.position.set(l.x + dx, l.y + dy, l.z + dz); dummy.rotation.set(l.r[0] + spin, l.r[1] + spin, l.r[2]); dummy.scale.setScalar(max(.001, l.s * s)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.instanceMatrix.needsUpdate = true; };
    lay(() => [0, 0, 0, 0, 1]);
    return {
      group: g,
      enter: t => { mound.scale.set(1, max(.001, t * t), 1); lay(l => { const u = min(1, max(0, (t * 1.7 - l.w * .7))); return [sin(u * 9 + l.a) * (1 - u) * .8, (1 - u) * 7, 0, (1 - u) * 7, u ? 1 : 0]; }); },
      leave: t => { mound.scale.set(1, max(.001, 1 - t * 1.4), 1); lay(l => { const u = max(0, t * 1.5 - l.w * .5); return [u * u * 9, u * (2.5 + l.w * 3), -u * u * 3, u * 9, 1 - min(1, u) * .8]; }); },
      rustle: () => tween(480, (_, t) => { if (t < 1) lay(l => { const k = sin(t * PI) * (l.w > .45 ? 1 : 0); return [sin(t * 30 + l.a) * .06 * k, abs(sin(t * 16 + l.a * 3)) * .22 * k, cos(t * 26 + l.a) * .06 * k, k * .5, 1]; }); else lay(() => [0, 0, 0, 0, 1]); }),
    };
  }

  const quilt = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  let bedGeo;
  function bed() { // giường gỗ có đầu giường, nệm, hai chiếc gối và chăn bông kẻ ô; đầu nằm về phía -z
    if (bedGeo) return bedGeo;
    const up = (g, x, y, z) => g.translate(x, y, z), parts = [[slab(roundRect(2.2, 1.42, .16), .13, .04, 6), 0xb97a4b], [up(slab(roundRect(2.06, 1.3, .2), .13, .05, 6), 0, .1, 0), 0xfff6e8]];
    parts.push([up(slab(roundRect(2.24, .56, .22), .1, .04, 8).rotateX(PI / 2), 0, .36, -.74), 0xa3663c], [up(new T.SphereGeometry(.15, 12, 10).scale(1, 1, .5), 0, .5, -.66), 0xff9db8]);
    for (const x of [-.52, .52]) parts.push([up(new T.SphereGeometry(.4, 16, 10).scale(1.08, .3, .58), x, .27, -.42), 0xffffff]);
    parts.push([up(slab(roundRect(2.14, .86, .2), .11, .05, 6), 0, .19, .26), 0xe0566c], [up(slab(roundRect(2.14, .17, .08), .13, .04, 5), 0, .19, -.12), 0xfff2f5]);
    for (const x of [-.8, -.4, 0, .4, .8]) parts.push([new T.BoxGeometry(.045, .012, .66).translate(x, .303, .32), 0xffc9d3]);
    for (const z of [.12, .36, .6]) parts.push([new T.BoxGeometry(2, .012, .045).translate(0, .304, z), 0xffc9d3]);
    return bedGeo = merge(parts);
  }
  let bunks = {};
  function beds(cells) {
    const g = new T.Group(), list = [];
    bunks = {};
    for (let i = 0; i < cells.length; i += 2) {
      const a = cellOf(cells[i]), b = cellOf(cells[i + 1]), m = new T.Mesh(bed(), quilt), axis = b.clone().sub(a).normalize();
      m.position.set((a.x + b.x) / 2, .08, (a.z + b.z) / 2);
      // Đầu giường quay về phía sau bàn, hoặc ra phía ngoài nếu giường nằm dọc.
      const head = abs(axis.x) > .5 ? new T.Vector3(0, 0, -1) : new T.Vector3(m.position.x < 0 ? -1 : 1, 0, 0);
      m.rotation.y = atan2(-head.x, -head.z);
      m.castShadow = m.receiveShadow = true; g.add(m); list.push(m);
      for (const c of [cells[i], cells[i + 1]]) bunks[c] = { head, side: new T.Vector3(-head.z, 0, head.x) };
    }
    const put = t => list.forEach((m, i) => { const u = min(1, max(0, t * 1.6 - i * .2)); m.position.y = .08 + (1 - out(u)) * 5; m.scale.setScalar(max(.001, u ? springy(u) : 0)); });
    return { group: g, enter: put, leave: t => list.forEach(m => m.scale.setScalar(max(.001, 1 - t))) };
  }

  // Mùa Xuân: vũng nước đọng bóng loáng và cánh hoa rơi vương trên bàn.
  const water = new T.MeshStandardMaterial({ color: 0xdff2ff, roughness: .02, metalness: .1, transparent: true, opacity: .62, depthWrite: false });
  function puddles() {
    seed = 31;
    const g = new T.Group(), list = [], c = new T.Color();
    for (let i = 0; i < 15; i++) {
      const s = new T.Shape(), R = .35 + rnd() * .5, w = [rnd() * 6, rnd() * 6];
      for (let k = 0; k <= 24; k++) { const a = k / 24 * PI * 2, r = R * (1 + .18 * sin(a * 3 + w[0]) + .1 * sin(a * 5 + w[1])); s[k ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r * .8); }
      const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .004, bevelEnabled: false, curveSegments: 4 }).rotateX(-PI / 2), water);
      const onTrack = i % 3 === 0, x = (rnd() - .5) * 13, z = (rnd() - .5) * 13;
      m.position.set(onTrack ? (rnd() - .5) * 2.4 : x, onTrack ? .125 : abs(x) > 1.6 && abs(z) > 1.6 ? .3 : .125, z);
      m.receiveShadow = true; g.add(m); list.push(m);
    }
    const n = 150, petals = new T.InstancedMesh(leafGeo, paper, n), at = Array.from({ length: n }, () => [(rnd() - .5) * 15, (rnd() - .5) * 15, rnd() * 6, .16 + rnd() * .12]);
    at.forEach((_, i) => petals.setColorAt(i, c.set([0xffb3cb, 0xffd3e0, 0xf98bb2][i % 3])));
    petals.frustumCulled = false; g.add(petals);
    const put = t => {
      list.forEach((m, i) => m.scale.setScalar(max(.001, out(min(1, max(0, t * 1.8 - i * .05))))));
      at.forEach(([x, z, r, s], i) => { const u = min(1, max(0, t * 1.8 - (i % 20) * .04)), inYard = abs(x) > 1.6 && abs(z) > 1.6; dummy.position.set(x + sin(u * 8 + r) * (1 - u), (inYard ? .3 : .13) + (1 - u) * 6, z); dummy.rotation.set(0, r + (1 - u) * 6, 0); dummy.scale.setScalar(u ? s : .001); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix); });
      petals.instanceMatrix.needsUpdate = true;
    };
    return { group: g, enter: put, leave: t => put(1 - t) };
  }

  const drop = z => { if (!z) return; world.remove(z.group); z.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); } if (o.isMesh && o.geometry !== leafGeo && o.geometry !== bedGeo && o.geometry !== LEAF && o.geometry !== FLOWER && o.geometry !== ROUND) o.geometry.dispose(); }); };
  const build = s => { seed = 5 + s.id * 97; const z = { ha: shade, thu: pile, dong: beds, xuan: puddles }[s.k](s.cells); world.add(z.group); return z; };

  let current = null;
  async function set(s, quick) {
    const id = s?.id ?? 0;
    if (id === (current?.id ?? 0)) return;
    const mine = ++run, old = zone, was = now, from = { ...AIR[was] };
    current = s; now = s?.k ?? ''; zone = null;
    const gone = crown(was), come = crown(now), fast = quick || still();
    tint(now === 'ha' ? { cells: s.cells, color: 0x9ccf86 } : now === 'dong' ? { all: true, color: 0xe3eefb } : null);
    if (old) { if (fast || !old.leave) drop(old); else tween(900, (_, t) => old.leave(t)).then(() => drop(old)); }
    if (fast) {
      gone.visible = false; come.visible = true; come.scale.setScalar(1);
      if (s) { zone = build(s); zone.enter(1); }
      air(now, 1, from); redraw();
      return;
    }
    if (s) zoom(true);
    const colors = LOOK[was].leaf ?? [0xffffff, 0xeaf3ff];
    for (const i of [2, 5, 8, 11, 13]) { const [x, y, z] = CROWN[i]; burst(new T.Vector3(x, y, z), colors, 11, { speed: 2, up: 1.4, g: 2.4, life: 1.5, size: .1, spread: .8 }); }
    // Lá cũ rụng, lá mới nảy; trời đất đổi màu; rồi cảnh vật của mùa hiện ra.
    if (gone !== come) {
      come.visible = true; come.scale.setScalar(1); come.position.y = 0;
      const pivot = (m, k) => { m.scale.setScalar(max(.001, k)); m.position.set(-2 * (1 - k), 2 * (1 - k), -9 * (1 - k)); };
      pivot(come, .001);
      await tween(520, (_, t) => { if (mine === run) pivot(gone, 1 - t * t); air(now, t * .5, from); });
      gone.visible = false; pivot(gone, 1);
      if (mine !== run) return;
      tween(700, (_, t) => { if (mine === run) pivot(come, springy(t)); }).then(() => { if (mine === run) pivot(come, 1); });
    }
    if (s) { zone = build(s); const z = zone; z.enter(0); tween(1500, (_, t) => { if (z === zone) z.enter(t); }); }
    await tween(800, (_, t) => { if (mine === run) air(now, .5 + t * .5, from); });
    if (s) { await tween(700, () => {}); zoom(false); }
  }

  return {
    set, tree,
    refresh() { // bàn vừa xoay: dựng lại vùng theo chỗ ngồi mới
      if (zone) { drop(zone); zone = null; }
      if (current) { zone = build(current); zone.enter(1); }
    },
    rustle() { if (!zone?.rustle || still()) return Promise.resolve(); const p = cellOf(current.cells[Math.floor(Math.random() * current.cells.length)]); burst(p.clone().setY(.5), LOOK.thu.leaf, 14, { speed: 1.8, up: 3, g: 5, size: .1, spread: .5, life: .9 }); return zone.rustle(); },
    get k() { return now; },
    bunk: cell => (now === 'dong' ? bunks[cell] : null),
  };
}
