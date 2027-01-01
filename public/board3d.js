// Bàn cờ 3D. Có cùng các hàm với board.js nên app.js dùng cái nào cũng được.
import * as T from './vendor/three-0.188.min.js';
import { TRACK, spot, spin, lookFrom, moveLabel, crowd } from './board.js';
import { tr } from './i18n.js';
import { T as TIME, hits as strikes } from './timing.js';
import { islandGeometry } from './island.js';
import { makeSeasons } from './seasons3d.js';
import { makeRoad } from './road3d.js';
import { SEASONS } from './seasons.js';

const PAINT = [0xe2383f, 0x2470d8, 0x1c9a53, 0xeda900];
const CSS = ['#e2383f', '#2470d8', '#1c9a53', '#eda900'];
const INK = 0x35123f, GOLD = 0xffc629, SOFT = 0xfde3ea;
const FONT = '"Baloo 2", system-ui, sans-serif';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const { sin, cos, PI, min, max, abs, hypot, atan2, random } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const inOut = t => (t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const out = t => 1 - (1 - t) ** 3;
const springy = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

// Chiều cao mặt đứng của từng vị trí: chuồng, đường đua, rồi 6 bậc thang lên đài.
const stepH = k => .1 + k * .07;
const TOP_H = .66;
const floorAt = pos => (pos === null || pos < 0 ? .04 : pos <= 55 ? .1 : stepH(pos - 55));

const BIG = 1.28; // cỡ quân ngựa so với ô

// ---------- Hình khối ----------
function slab(shape, h, b = .05, seg = 24, round = 3) {
  const g = new T.ExtrudeGeometry(shape, { depth: h - b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: round, curveSegments: seg });
  return g.rotateX(-PI / 2);
}
function roundRect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
const disc = r => { const s = new T.Shape(); s.absarc(0, 0, r, 0, PI * 2); return s; };

// Khối thuôn theo một đường cong: mỗi điểm là [x, y, nửa dày trước-sau, nửa dày hai bên].
function loft(pts, seg = 28) {
  const pos = [], idx = [];
  pts.forEach(([x, y, a, b], i) => {
    const p = pts[max(0, i - 1)], n = pts[min(pts.length - 1, i + 1)];
    const l = hypot(n[0] - p[0], n[1] - p[1]) || 1, nx = -(n[1] - p[1]) / l, ny = (n[0] - p[0]) / l;
    for (let k = 0; k < seg; k++) {
      const c = cos(k / seg * PI * 2) * a, s = sin(k / seg * PI * 2) * b;
      pos.push(x + nx * c, y + ny * c, s);
      if (i) { const u = (i - 1) * seg, v = i * seg, m = (k + 1) % seg; idx.push(u + k, u + m, v + k, u + m, v + m, v + k); }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Gộp nhiều khối thành một, tô màu theo đỉnh: mỗi quân ngựa chỉ tốn một lần vẽ.
function merge(parts) {
  const pos = [], nor = [], col = [];
  for (const [geo, color] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo, c = new T.Color(color);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) col.push(c.r, c.g, c.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return g;
}

function horseGeometry(paint, nap = false, hair) { // nap: mắt nhắm, má hồng, mũ ngủ; hair: màu bờm riêng
  const dark = hair ?? new T.Color(paint).lerp(new T.Color(INK), .62);
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, r > .04 ? 18 : 12, r > .04 ? 12 : 8).scale(sx, sy, sz).translate(x, y, z);
  const ear = z => new T.ConeGeometry(.062, .2, 10).scale(1, 1, .75).rotateX(z * 2.2).rotateZ(.18).translate(-.01, 1.13, z);
  const base = [[0, 0], [.37, 0], [.385, .03], [.385, .075], [.36, .11], [.3, .13], [.29, .16], [.27, .19], [.2, .21], [0, .21]];
  const mane = [[.13, 1.1, .01, .01], [.09, 1.12, .05, .045], [0, 1.115, .075, .052], [-.09, 1.06, .062, .05], [-.16, .98, .085, .055],
    [-.215, .88, .065, .05], [-.25, .77, .088, .055], [-.27, .65, .065, .05], [-.285, .53, .085, .052], [-.285, .42, .06, .045], [-.27, .33, .05, .035], [-.25, .28, .01, .01]];
  return merge([
    ...(nap ? [] : [ // nằm trong chăn thì không thấy đế
      [new T.LatheGeometry(base.map(p => new T.Vector2(...p)), 48), paint],
      [new T.TorusGeometry(.285, .03, 8, 48).rotateX(PI / 2).translate(0, .165, 0), GOLD],
    ]),
    // Cổ và ngực
    [loft([[.0, .17, .26, .24], [.0, .26, .265, .225], [.0, .36, .26, .2], [-.03, .48, .235, .172], [-.055, .6, .212, .155], [-.045, .72, .195, .148],
      [-.01, .83, .18, .145], [.03, .93, .155, .14], [.05, 1.01, .11, .115], [.06, 1.07, .06, .07], [.065, 1.09, .005, .005]]), paint],
    // Đầu
    [loft([[-.09, 1.0, .005, .005], [-.07, .99, .07, .07], [-.01, .965, .13, .125], [.08, .91, .155, .14], [.17, .84, .142, .128], [.26, .765, .118, .108],
      [.34, .7, .104, .098], [.4, .65, .098, .096], [.445, .612, .075, .076], [.465, .595, .005, .005]]), paint],
    [loft(mane, 12), dark],
    [ear(.075), paint], [ear(-.075), paint],
    ...(nap ? [1, -1].flatMap(s => [
      [new T.TorusGeometry(.05, .013, 6, 12, PI).rotateZ(PI + .1).translate(.15, .95, s * .142), 0x1d0a23],
      [ball(.045, .2, .855, s * .118, 1.1, .75, .45), 0xff9db8], [ball(.018, .43, .66, s * .055), 0x1d0a23],
    ]).concat([
      [new T.TorusGeometry(.15, .042, 10, 24).rotateX(PI / 2).rotateZ(.35).translate(-.02, 1.08, 0), 0xffffff],
      [new T.ConeGeometry(.15, .34, 16).rotateZ(.5).translate(-.1, 1.22, 0), 0x7fb8f0], [new T.ConeGeometry(.07, .26, 12).rotateZ(1.5).translate(-.28, 1.33, 0), 0x7fb8f0], [ball(.06, -.42, 1.32, 0), 0xffffff],
    ]) : [1, -1].flatMap(s => [
      [ball(.05, .14, .945, s * .118, 1, 1.1, .6), 0xffffff],
      [ball(.032, .158, .945, s * .143, 1, 1.15, .5), 0x1d0a23],
      [ball(.011, .168, .96, s * .158), 0xffffff],
      [ball(.018, .43, .66, s * .055), 0x1d0a23],
    ])),
  ]).scale(BIG, BIG, BIG);
}

const swordGeometry = () => merge([
  [new T.ConeGeometry(.17, 1.7, 4).scale(1, 1, .35).rotateX(PI).translate(0, .85, 0), 0xf3f0fa],
  [new T.BoxGeometry(.72, .12, .16).translate(0, 1.74, 0), GOLD],
  [new T.CylinderGeometry(.065, .065, .42, 10).translate(0, 1.98, 0), INK],
  [new T.SphereGeometry(.12, 12, 8).translate(0, 2.24, 0), 0xe2383f],
]);

// Hộp bo góc cho xúc xắc: kéo các đỉnh về mặt cầu ở góc.
function dieGeometry(r = .17) {
  const g = new T.BoxGeometry(1, 1, 1, 10, 10, 10), p = g.attributes.position, v = V(), c = V(), h = .5 - r;
  const nor = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(max(-h, min(h, v.x)), max(-h, min(h, v.y)), max(-h, min(h, v.z)));
    v.sub(c);
    if (v.lengthSq() > 1e-9) v.normalize();
    nor.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
}

function paintTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
const textTexture = (text, color, w = 256, h = 256, size = 208) => paintTexture(w, h, x => {
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  do x.font = `700 ${size}px ${FONT}`; while (x.measureText(text).width > w * .96 && (size -= 4) > 20);
  x.fillText(text, w / 2, h / 2 + size * .06);
});

const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const pipTexture = n => paintTexture(512, 512, x => {
  x.scale(2, 2); x.fillStyle = '#fffdf8'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = n === 1 || n === 4 ? '#e2383f' : '#35123f';
  for (const i of PIPS[n]) { x.beginPath(); x.arc(64 + (i % 3) * 64, 64 + Math.floor(i / 3) * 64, n === 1 ? 36 : 23, 0, 7); x.fill(); }
});
// Thứ tự mặt của hộp: +x -x +y -y +z -z.
const FACES = [2, 5, 1, 6, 3, 4];
const UP = { 1: [0, 0], 6: [PI, 0], 2: [0, PI / 2], 5: [0, -PI / 2], 3: [-PI / 2, 0], 4: [PI / 2, 0] };

// ---------- Khởi động ----------
export async function start(stage, { motion = () => 2, onLost } = {}) {
  // Mức hiệu ứng: 0 tắt, 1 nhẹ (không rung, không phóng máy quay), 2 đầy đủ.
  const still = () => motion() === 0, full = () => motion() === 2;
  await Promise.race([Promise.all(['700 64px "Baloo 2"'].map(f => document.fonts.load(f, 'Ngựa 123'))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});

  const canvas = document.createElement('canvas'), hits = document.createElement('div');
  hits.className = 'hits';
  const tags = document.createElement('div'); // Zzz, mồ hôi, lửa: hoạt ảnh CSS bám theo ngựa
  tags.className = 'tags';
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  stage.replaceChildren(canvas, tags, hits);
  gl.toneMapping = T.NeutralToneMapping;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = T.PCFShadowMap;
  let ratio = 1;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); onLost?.(); });

  const scene = new T.Scene(), world = new T.Group();
  scene.add(world);
  const cam = new T.PerspectiveCamera(26, 1, 1, 120);

  // Ánh sáng: một phòng studio nhỏ để quân cờ bóng lên, cộng một đèn chính đổ bóng.
  {
    const room = new T.Scene(), box = new T.BoxGeometry();
    const wall = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(.78, .66, .72), side: T.BackSide }));
    wall.scale.set(20, 12, 20); room.add(wall);
    for (const [x, y, z, w, h, d, k] of [[0, 5.8, 0, 9, .1, 9, 5], [-9, 2, 4, .1, 5, 6, 5], [9, 3, -3, .1, 4, 5, 3], [0, 3, 9.5, 8, 2, .1, 2.4]]) {
      const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(k, k, k * .96) }));
      m.position.set(x, y, z); m.scale.set(w, h, d); room.add(m);
    }
    const gen = new T.PMREMGenerator(gl);
    scene.environment = gen.fromScene(room, .03).texture;
    scene.environmentIntensity = .29;
    gen.dispose();
  }
  const sun = new T.DirectionalLight(0xfff1dc, 2.15);
  sun.position.set(-7, 15, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  Object.assign(sun.shadow.camera, { left: -11.5, right: 11.5, top: 11.5, bottom: -11.5, near: 2, far: 40 });
  sun.shadow.normalBias = .03;
  sun.shadow.radius = 3;
  scene.add(sun);
  let island;
  const addIsland = () => { island = new T.Mesh(islandGeometry(merge), claim(new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true }), .5, .42, .86));
  island.castShadow = island.receiveShadow = true;
  scene.add(island); };

  // Bành trướng lãnh địa: màu của đội loang từ chuồng ra. Tính ngay trong shader theo khoảng cách tới tâm chuồng,
  // nên phủ được mọi vật liệu của bàn cờ mà không phải vẽ thêm lớp nào.
  const dom = {
    uO: { value: new T.Vector2() }, uC: { value: new T.Color() }, uR: { value: -5 }, uGlow: { value: 0 },
    uOld: { value: new T.Color() }, uWas: { value: 0 }, uT: { value: 0 },
  };
  const sea = { uSea: { value: new T.Color(0xffffff) }, uSeaK: { value: 0 } }; // màu của mùa, phủ lên mọi thứ
  function claim(m, keep, light = 0, take = 0) { // keep: giữ lại bao nhiêu màu gốc; light: pha trắng bao nhiêu để ô vẫn dễ đọc; take: ăn màu mùa bao nhiêu
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, dom, sea, { uKeep: { value: keep }, uLight: { value: light }, uTake: { value: take } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 landP = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            landP = instanceMatrix * landP;
          #endif
          vLand = (modelMatrix * landP).xz;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec2 vLand; uniform vec2 uO; uniform vec3 uC, uOld; uniform float uR, uGlow, uWas, uKeep, uLight, uT, uTake, uSeaK; uniform vec3 uSea;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb, uSea, uTake * uSeaK);
          vec2 landV = vLand - uO; float landA = atan(landV.y, landV.x);
          float landD = length(landV) + (sin(landA * 7. + uT * 5.) * .22 + sin(landA * 13. - uT * 7.) * .13) * uGlow;
          float landIn = smoothstep(uR + .12, uR - .12, landD);
          float landW = uLight * smoothstep(.05, .5, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))); // ô vốn đậm (cổng chuồng) thì giữ đậm
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uOld, vec3(1.), landW), uWas * (1. - uKeep));
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uC, vec3(1.), landW), landIn * (1. - uKeep));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float landE = exp(-pow((landD - uR) * 1.5, 2.)) * uGlow;
          totalEmissiveRadiance += mix(uC, vec3(1., .93, .7), .55) * landE * 1.5;`);
    };
    m.customProgramCacheKey = () => 'land';
    return m;
  }

  const std = (color, roughness = .42, extra) => new T.MeshStandardMaterial({ color, roughness, ...extra });
  const mat = {
    ink: std(INK, .32), cream: claim(std(0xfff0d6, .6), .06, .12, .5), white: claim(std(0xffffff, .5), .1, .62, .3), gold: std(GOLD, .24, { metalness: .35 }), goldDull: std(GOLD, .4),
    yard: PAINT.map(c => claim(std(c, .38), .03, 0, .05)), horse: std(0xffffff, .24, { vertexColors: true }), inst: claim(std(0xffffff, .5), .08, .5, .12),
  };
  const digits = {};
  const digit = (n, dark) => digits[`${n}|${dark}`] ??= new T.MeshStandardMaterial({ map: textTexture(n, dark ? '#35123f' : '#ffffff'), transparent: true, roughness: .5, depthWrite: false });
  const geo = {
    horse: PAINT.map(c => horseGeometry(c)), nap: [], die: dieGeometry(), sword: swordGeometry(), tip: new T.ConeGeometry(.2, .36, 4).rotateX(PI), ring: new T.TorusGeometry(.5, .075, 10, 64).rotateX(PI / 2),
    base: slab(roundRect(15.6, 15.6, .95), .5, .12), plate: slab(roundRect(15.02, 15.02, .65), .06, .03), arm: slab(roundRect(15, 3, .12), .03, .012),
    rim: slab(roundRect(5.5, 5.5, .66), .1, .04), dish: new T.CircleGeometry(2.06, 56).rotateX(-PI / 2),
    cellRim: slab(disc(.45), .06, .025, 24, 1), cell: slab(disc(.375), .1, .03, 24, 2), step: k => slab(roundRect(.9, .9, .17), stepH(k), .05),
    podium: slab(disc(.49), TOP_H, .06), flat: new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
  };
  { const s = roundRect(5.24, 5.24, .58); s.holes.push(disc(2)); geo.yard = slab(s, .24, .06, 40); }
  {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? .14 : .32, a = i * PI / 5 + PI / 2; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); }
    geo.star = slab(s, .07, .02);
    const c = new T.Shape([[-.17, -.2], [-.03, -.2], [.17, 0], [-.03, .2], [-.17, .2], [.03, 0]].map(p => new T.Vector2(...p)));
    geo.arrow = slab(c, .04, .012);
  }
  mat.die = FACES.map(n => new T.MeshStandardMaterial({ map: pipTexture(n), roughness: .22 }));

  addIsland();

  // ---------- Vòng vẽ: chỉ vẽ khi có gì đó đang động ----------
  const tweens = new Set();
  let want = false, last = 0, slow = 0, shake = 0, clock = 0;
  const jolt = k => { if (full()) shake = max(shake, k); };
  const redraw = () => { if (!want) { want = true; requestAnimationFrame(frame); } };
  // ms=0 khi người chơi tắt hiệu ứng. Có hẹn giờ dự phòng để ván không đứng khi trình duyệt ngừng vẽ (tab ẩn).
  function tween(ms, step, ease = t => t) {
    if (still()) ms = 1;
    return new Promise(done => {
      const t0 = performance.now();
      const tw = now => { const t = min(1, max(0, now - t0) / ms); step(ease(t), t); if (t >= 1) end(); };
      const end = () => { if (tweens.delete(tw)) { clearTimeout(guard); done(); } };
      const guard = setTimeout(() => { if (tweens.has(tw)) { step(ease(1), 1); end(); redraw(); } }, ms + 400);
      tweens.add(tw);
      redraw();
    });
  }
  const wait = ms => tween(ms, () => {});

  function frame(now) {
    want = false;
    clearTimeout(idle);
    if (level && sharp && last) resize(false); // bắt đầu chuyển động lại: về mức nét máy chạy kịp
    const dt = min(.05, (now - last) / 1000 || 0), real = last ? min(.25, (now - last) / 1000) : .016; // real: máy vẽ chậm thì máy quay vẫn lướt đúng thời gian
    // Máy yếu: giảm độ nét, rồi bỏ bóng đổ.
    if (last && now - last < 400) { slow = slow ? slow * .93 + (now - last) * .07 : now - last; if (++run > 24 && slow > 23) { run = 8; lighten(); } } // bỏ qua mấy khung đầu vốn hay giật
    last = now; clock = now / 1000;
    for (const tw of [...tweens]) tw(performance.now());
    sparksLive = stepSparks(dt);
    shake = max(0, shake - dt * 1.6);
    rideStep(real);
    pose();
    road.pose(dt);
    drawLinks();
    aim();
    gl.render(scene, cam);
    placeHits();
    const naps = full() && !document.hidden && Object.values(horses).some(h => h.bed);
    if (naps && !tweens.size && !sparksLive) setTimeout(redraw, 90); // ngựa thở: vẽ chậm cho nhẹ máy
    if (tweens.size || sparksLive || shake || ride.live || (picks.length && !still())) redraw();
    else { last = 0; slow = 0; run = 0; if (!sharp) idle = setTimeout(() => { if (!want && !tweens.size) { resize(true); redraw(); } }, 220); }
  }
  // Độ nét: vẽ lớn hơn màn hình rồi thu lại. Đang chuyển động mà máy hụt hơi thì hạ dần, đứng yên thì vẽ lại một khung nét nhất.
  const STEPS = [2, 1.6, 1.3, 1.15, 1];
  let level = 0, sharp = true, idle = 0, locked = false, run = 0; // run: số khung hình liên tục từ lúc bắt đầu động
  function lighten() {
    slow = 0;
    if (locked) return;
    if (level < STEPS.length - 1) { level++; resize(false); }
    else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  }
  function resize(best) {
    const dpr = devicePixelRatio || 1, cap = innerWidth <= 860 ? 5e6 : 9e6; // giới hạn số điểm ảnh để không ngốn bộ nhớ
    const next = max(1, min(max(dpr, STEPS[best ? 0 : level]), 3, Math.sqrt(cap / (CW * CH))));
    sharp = best || level === 0;
    if (abs(next - ratio) < .01 && gl.domElement.width === Math.floor(CW * next)) return;
    ratio = next;
    gl.setPixelRatio(ratio);
    gl.setSize(CW, CH, false);
  }

  // ---------- Góc nhìn: tự lùi ra vừa đủ để thấy trọn bàn ----------
  // Khung càng cao so với bề ngang thì càng nhìn từ trên xuống, để bàn lấp đầy khung và ô to, dễ bấm.
  const homeTilt = () => (W ? max(.84, min(H / W > 1.15 ? 1.2 : 1.12, .9 + (H / W - .81) * 1.7)) : .9);
  const eye = { az: 0, tilt: .9, swing: 0, moved: false, zoom: 0, focus: V() };
  const edge = [];
  for (const x of [-7.9, 7.9]) for (const z of [-7.9, 7.9]) edge.push([x, -.5, z], [x * .86, 1.35, z * .86]);
  edge.push([-6, 2.5, -9.2], [6, 2, -9]); // chừa chỗ cho cành cây vươn ngang mép trên
  let aspect = 1;
  function aim() {
    const az = eye.az + eye.swing, ct = cos(eye.tilt), st = sin(eye.tilt), tan = Math.tan(cam.fov * PI / 360);
    const back = V(sin(az) * ct, st, cos(az) * ct), right = V(cos(az), 0, -sin(az)), up = back.clone().cross(right);
    const flat = edge.map(p => { const v = V(...p); return [v.dot(right), v.dot(up), v.dot(back)]; });
    let lo = 14, hi = 90, mid, cy = 0;
    for (let i = 0; i < 22; i++) {
      const d = (lo + hi) / 2;
      let x = 0, y0 = 9, y1 = -9;
      for (const [r, u, f] of flat) { const z = (d - f) * tan; x = max(x, abs(r) / z / aspect); y0 = min(y0, u / z); y1 = max(y1, u / z); }
      if (x > .985 || (y1 - y0) / 2 > .975) lo = d; else { hi = d; mid = d; cy = (y0 + y1) / 2; }
    }
    const z = eye.zoom, target = eye.focus.clone().multiplyScalar(z), r = ride.k;
    cam.position.copy(back).multiplyScalar((mid ?? hi) * (1 - .4 * z)).add(target);
    cam.fov = 26; cam.near = 1;
    if (r > 0) { // nhập vào góc nhìn của ngựa: trượt dần từ góc nhìn toàn bàn sang
      const s = saddle();
      cam.position.lerp(s.from, r); target.lerp(s.to, r); cam.fov = lerp(26, s.fov, r); cam.near = .08;
    }
    if (shake) { const n = shake * (1 - .7 * r); cam.position.add(V((random() - .5) * n, (random() - .5) * n, (random() - .5) * n)); }
    cam.up.set(0, 1, 0);
    cam.lookAt(target);
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[9] += cy * (1 - z) * (1 - r) * H / CH;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    const k = r > 0 ? 1 : max(0, min(1, (cos(az) - .15) / .35)); // xoay ra sau lưng cây thì cây lùi đi, khỏi che bàn
    seasons.tree.visible = k > 0; seasons.tree.scale.setScalar(max(.001, k)); seasons.tree.position.set(0, -.5 * (1 - k), -10 * (1 - k));
  }
  // ---------- Góc nhìn ngựa ----------
  // up, back: máy quay cao và lùi sau con ngựa bao nhiêu; ahead, drop: nhìn về phía trước bao xa, cúi xuống bao nhiêu; lag: bám trễ mấy giây cho êm.
  const SEATS = {
    lung: { up: 2.35, back: 1.55, ahead: 3.4, drop: 1.65, fov: 60, lag: .2 }, mat: { up: 1.62, back: .05, ahead: 4, drop: 1.6, fov: 72, lag: .13 },
    lungTall: { up: 3.1, back: 2.5, ahead: 2.6, drop: 2.5, fov: 70, lag: .2 }, matTall: { up: 1.78, back: .1, ahead: 3.2, drop: 1.9, fov: 84, lag: .13 }, // màn hình dọc
  };
  // u, k: đã nhập vào ngựa tới đâu (0 toàn bàn, 1 trên ngựa); wide: đang lùi ra để chọn nước; x, z, a: chỗ đứng và hướng đang lướt tới.
  const ride = { mode: '', key: '', out: true, hold: false, wide: false, u: 0, k: 0, yaw: 0, pitch: 0, x: 0, z: 0, a: 0, vx: 0, vz: 0, va: 0, rise: 0, live: false };
  let herd = 4; // số ngựa mỗi bên
  const riding = (seat, horse) => !!ride.mode && ride.key === `${seat}-${horse}`;
  // Hướng đi của con ngựa: từ ô đang đứng tới ô kế tiếp; trong chuồng thì ngó ra cổng.
  function heading(seat, horse, pos) {
    const yard = pos === null || pos < 0, p = yard ? -1 : min(pos, 60), d = place(seat, horse, yard ? 0 : p + 1, herd).sub(place(seat, horse, p, herd));
    return atan2(d.x, d.z);
  }
  // Đuổi theo êm như lò xo: không giật, không vượt quá.
  function chase(now, to, v, lag, dt) {
    const w = 2 / lag, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x ** 3), d = now - to, t = (v + w * d) * dt;
    return [to + (d + t) * e, (v - w * t) * e];
  }
  function rideStep(dt) {
    const h = horses[ride.key], goal = ride.mode && h && !ride.wide && !ride.hold ? 1 : 0;
    ride.live = false;
    if (!goal && !ride.u) return;
    if (h) {
      const p = h.root.position, a = heading(h.seat, h.horse, h.at ?? h.pos), s = SEATS[ride.mode] ?? SEATS.lung;
      if (!ride.u || still()) Object.assign(ride, { x: p.x, z: p.z, a, vx: 0, vz: 0, va: 0, rise: 0 });
      else {
        const far = hypot(p.x - ride.x, p.z - ride.z), lag = s.lag + min(.3, far * .05); // sang con khác thì bay chậm lại
        [ride.x, ride.vx] = chase(ride.x, p.x, ride.vx, lag, dt); [ride.z, ride.vz] = chase(ride.z, p.z, ride.vz, lag, dt);
        const turn = atan2(sin(a - ride.a), cos(a - ride.a));
        [ride.a, ride.va] = chase(ride.a, ride.a + turn, ride.va, .3, dt);
        ride.rise = lerp(ride.rise, min(4, max(0, far - 2) * .5), min(1, dt * 5)); // đường bay dài thì nhấc cao lên cho khỏi đâm vào ngựa khác
        ride.live = far > .004 || abs(turn) > .003 || ride.rise > .01 || abs(ride.vx) + abs(ride.vz) + abs(ride.va) > .01;
      }
    }
    ride.u = still() ? goal : max(0, min(1, ride.u + (goal ? dt : -dt) / .75));
    ride.k = inOut(ride.u);
    if (ride.u !== goal) ride.live = true;
  }
  function saddle() {
    const m = ride.mode || ride.last || 'lung', s = SEATS[H > W * 1.1 ? m + 'Tall' : m], h = horses[ride.key], base = h ? floorAt(h.at ?? h.pos) : .1;
    const a = ride.a + ride.yaw, fx = sin(a), fz = cos(a), y = base + s.up + ride.rise;
    return { from: V(ride.x - fx * s.back, y, ride.z - fz * s.back), to: V(ride.x + fx * s.ahead, y - s.drop + ride.pitch * 3 - ride.rise * .5, ride.z + fz * s.ahead), fov: s.fov };
  }
  // mode: '' toàn bàn, 'lung' ngồi trên lưng, 'mat' nhìn bằng mắt ngựa; out: lùi ra khi chọn nước; hold: tạm lùi ra (đang xem bàn cờ).
  function rideAs({ mode = '', seat = 0, horse = 0, out: back = true, hold = false } = {}) {
    const key = mode ? `${seat}-${horse}` : ride.key, moved = key !== ride.key || !mode !== !ride.mode, was = horses[ride.key];
    if (mode) ride.last = mode;
    Object.assign(ride, { mode, key, out: back, hold, wide: back && picks.some(p => p.pull) });
    if (moved) for (const h of [was, horses[key]]) if (h && !h.bed) turnTo(h, facing(h.seat, h.horse, h.pos, herd), 300);
    redraw();
  }
  const zoomTo = (p, k, ms) => { // phóng tới chỗ đánh nhau; mức nhẹ thì đứng yên
    if (!full() && !eye.zoom) return;
    const a = eye.zoom;
    if (p) eye.focus.set(p.x, 0, p.z);
    tween(ms, t => { eye.zoom = lerp(a, k, t); }, inOut);
  };
  // Khung vẽ rộng hơn bàn cờ (tràn ra cả trang) để đảo cỏ và ngựa bay không bị cắt ở mép.
  let W = 0, H = 0, CW = 1, CH = 1, SX = 0, SY = 0;
  const app = stage.closest('main') ?? stage;
  function fit() {
    W = stage.clientWidth; H = stage.clientHeight;
    if (!W || !H) return;
    const box = stage.getBoundingClientRect(), small = innerWidth <= 860 || (innerWidth < 1080 && document.body.dataset.view === 'play');
    SX = box.left + scrollX; SY = box.top + scrollY;
    CW = document.documentElement.clientWidth;
    CH = Math.round(max(SY + H + (small ? 60 : 0), small ? 0 : app.getBoundingClientRect().bottom + scrollY + (document.body.dataset.view === 'play' ? 0 : 60)));
    canvas.style.cssText = `left:${-SX}px;top:${-SY}px;width:${CW}px;height:${CH}px`;
    aspect = cam.aspect = W / H;
    cam.setViewOffset(W, H, -SX, -SY, CW, CH);
    resize(false);
    if (!eye.moved) eye.tilt = homeTilt();
    redraw();
  }
  const watch = new ResizeObserver(fit);
  for (const el of new Set([stage, app, document.body])) watch.observe(el);

  // Kéo để xoay. Ngón tay kéo dọc vẫn cuộn trang.
  let drag = null, turned = false;
  stage.addEventListener('pointerdown', e => { if (e.button === 0) { drag = { x: e.clientX, y: e.clientY, az: eye.az, tilt: eye.tilt, yaw: ride.yaw, pitch: ride.pitch, on: false, id: e.pointerId, mouse: e.pointerType === 'mouse' }; turned = false; } });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) { if (hypot(dx, drag.mouse ? dy : 0) < 8) return; drag.on = turned = true; if (ride.k < .5) eye.moved = true; stage.setPointerCapture(e.pointerId); stage.classList.add('turning'); }
    if (ride.k >= .5) { // đang cưỡi ngựa: ngó quanh, thả tay thì nhìn lại phía trước
      ride.yaw = max(-2.8, min(2.8, drag.yaw - dx / W * 3.2));
      if (drag.mouse) ride.pitch = max(-.5, min(.7, drag.pitch - dy / H * 1.6));
      return redraw();
    }
    eye.az = drag.az - dx / W * 3.4;
    if (drag.mouse) eye.tilt = max(.42, min(1.5, drag.tilt + dy / H * 1.6));
    stage.dispatchEvent(new CustomEvent('viewchange', { detail: true }));
    redraw();
  });
  const drop = () => {
    if (drag?.on && (ride.yaw || ride.pitch)) { const y = ride.yaw, p = ride.pitch; tween(600, k => { if (drag?.on) return; ride.yaw = y * (1 - k); ride.pitch = p * (1 - k); }, inOut); }
    drag = null; stage.classList.remove('turning');
  };
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);
  stage.addEventListener('click', e => { if (turned) { turned = false; e.stopPropagation(); e.preventDefault(); } }, true);
  function intro() { // vào trận: máy quay lượn từ xa vào bàn
    if (!full()) return;
    eye.focus.set(0, 0, 0);
    tween(1500, k => { eye.swing = -.9 * (1 - k); eye.zoom = -1.1 * (1 - k); }, out).then(() => { eye.zoom = 0; });
  }
  function resetView() {
    const a = atan2(sin(eye.az), cos(eye.az)), t = eye.tilt;
    stage.dispatchEvent(new CustomEvent('viewchange', { detail: false }));
    return tween(500, k => { eye.az = a * (1 - k); eye.tilt = lerp(t, homeTilt(), k); }, inOut).then(() => { eye.moved = false; });
  }

  // ---------- Hạt: bụi, tia lửa, pháo giấy ----------
  const MAX = 320, sparks = [], dummy = new T.Object3D();
  const cloud = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ toneMapped: false }), MAX);
  cloud.frustumCulled = false; cloud.count = 0;
  scene.add(cloud);
  let sparksLive = false;
  function burst(p, colors, n, { speed = 3, up = 3, size = .09, life = .7, g = 9, spread = .1 } = {}) {
    if (still()) return;
    for (let i = 0; i < n && sparks.length < MAX; i++) {
      const a = random() * PI * 2, s = speed * (.35 + random() * .65);
      sparks.push({ p: V(p.x + cos(a) * spread, p.y, p.z + sin(a) * spread), v: V(cos(a) * s, up * (.3 + random() * .9), sin(a) * s), t: 0,
        life: life * (.6 + random() * .6), size: size * (.5 + random() * .8), g, c: new T.Color(colors[i % colors.length]) });
    }
    redraw();
  }
  function stepSparks(dt) {
    if (!sparks.length) { cloud.count = 0; return false; }
    for (let i = sparks.length; i--;) {
      const s = sparks[i];
      if ((s.t += dt) >= s.life) { sparks.splice(i, 1); continue; }
      s.v.y -= s.g * dt;
      s.p.addScaledVector(s.v, dt);
      if (s.p.y < .08) { s.p.y = .08; s.v.multiplyScalar(.5); s.v.y = abs(s.v.y) * .7; }
    }
    sparks.forEach((s, i) => {
      dummy.position.copy(s.p);
      dummy.scale.setScalar(s.size * min(1, (1 - s.t / s.life) * 1.8));
      dummy.updateMatrix();
      cloud.setMatrixAt(i, dummy.matrix);
      cloud.setColorAt(i, s.c);
    });
    cloud.count = sparks.length;
    cloud.instanceMatrix.needsUpdate = true;
    if (cloud.instanceColor) cloud.instanceColor.needsUpdate = true;
    return true;
  }
  const dust = (p, big) => burst(p, [0xffffff, 0xf6dfe6, 0xe9c6d2], big ? 16 : 6, { speed: big ? 2.6 : 1.3, up: big ? 1.6 : .8, size: big ? .1 : .065, life: .4, g: 3, spread: .3 });

  const wave = new T.Mesh(new T.RingGeometry(.86, 1, 64).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
  wave.visible = false; scene.add(wave);
  const shockwave = (p, color, size = 10, ms = 700) => {
    wave.material.color.set(color); wave.position.set(p.x, p.y + .15, p.z); wave.visible = true;
    return tween(ms, k => { wave.scale.setScalar(.2 + size * k); wave.material.opacity = .9 * (1 - k); }, out).then(() => { wave.visible = false; });
  };
  const bubble = new T.Mesh(new T.SphereGeometry(.85, 28, 18), new T.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: .4, depthWrite: false, toneMapped: false }));
  bubble.visible = false; scene.add(bubble);
  const shield = p => {
    bubble.position.set(p.x, p.y + .6, p.z); bubble.visible = true;
    return tween(420, k => { bubble.scale.setScalar(.6 + k * .7); bubble.material.opacity = .55 * (1 - k); }, out).then(() => { bubble.visible = false; });
  };

  // ---------- Bốn mùa ----------
  const seasons = makeSeasons({ scene, world, merge, slab, roundRect, tween, still, full, burst, redraw, sun, sea, out, springy, zoom: () => {},
    floor: [mat.cream, mat.white, mat.inst, ...mat.yard], cellOf: i => cellAt(TRACK[i]), tint: t => tint(t) });

  const road = makeRoad({ world, merge, slab, loft, mat: mat.horse, tween, wait, still, burst, redraw, out, springy, jolt, shockwave, dust,
    above: (p, y) => above(p, y), zoomTo: (...a) => zoomTo(...a), cellOf: i => cellAt(TRACK[i]), horses: () => horses, wildGeometry: (c, hair) => horseGeometry(c, false, hair) });

  // ---------- Bàn cờ ----------
  let inkOn = q => q === 3, called = [];
  let cells = null, board = null, rims = [], names = [], marks = [], drawn = null, quiet = false, nowSeat = -1;
  const place = (seat, horse, pos, count) => { const [x, y] = spot(seat, horse, pos, count); return V((x - 750) / 100, floorAt(pos), (y - 750) / 100); };
  const cellAt = p => { const [x, z] = spin(p); return V(x - 7, 0, z - 7); };

  function drawBoard(_, seat = 0) {
    const to = max(0, seat), old = drawn;
    lookFrom(to);
    if (board) { world.remove(board); board.traverse(o => { if (o.userData.own) { o.material.map?.dispose(); o.material.dispose(); } }); }
    board = new T.Group(); rims = []; names = []; marks = []; nowSeat = -1;
    const add = (g, m, x = 0, y = 0, z = 0, cast = true) => {
      const o = new T.Mesh(g, m);
      o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true;
      board.add(o);
      return o;
    };
    add(geo.base, mat.ink, 0, -.5);
    add(geo.plate, mat.cream, 0, -.02, 0, false);
    add(geo.arm, mat.white, 0, .03, 0, false); add(geo.arm, mat.white, 0, .031, 0, false).rotation.y = PI / 2;

    for (let q = 0; q < 4; q++) {
      const c = cellAt(yardCell(q));
      rims[q] = add(geo.rim, mat.ink, c.x, .03, c.z);
      add(geo.yard, mat.yard[q], c.x, .05, c.z);
      add(geo.dish, mat.white, c.x, .134, c.z, false);
      const label = add(geo.flat, new T.MeshStandardMaterial({ transparent: true, roughness: .5, depthWrite: false }), c.x, .296, c.z + 2.29, false);
      label.scale.set(4.2, 1, .53); label.visible = false; label.userData = { own: true, key: '' };
      names[q] = label;
      for (let k = 1; k <= 6; k++) {
        const p = cellAt(homeCell(q, k));
        add(steps[k] ??= geo.step(k), mat.yard[q], p.x, 0, p.z);
        const d = add(geo.flat, digit(k, inkOn(q)), p.x, stepH(k) + .006, p.z, false);
        d.scale.set(.74, 1, .74); d.userData = { k, q }; marks.push(d);
      }
    }
    cells = new T.InstancedMesh(geo.cell, mat.inst, 56);
    const edges = new T.InstancedMesh(geo.cellRim, mat.inst, 56), col = new T.Color();
    TRACK.forEach((c, i) => {
      const p = cellAt(c), q = Math.floor(i / 14), begin = i % 14 === 0, gate = i % 14 === 13, own = PAINT[gate ? (q + 1) % 4 : q];
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.position.set(p.x, .03, p.z); dummy.updateMatrix();
      edges.setMatrixAt(i, dummy.matrix); edges.setColorAt(i, col.set(begin || gate ? own : 0xe3a9bb));
      dummy.position.y = 0; dummy.updateMatrix();
      cells.setMatrixAt(i, dummy.matrix); cells.setColorAt(i, cellBase(i));
      if (begin) { const n = cellAt(TRACK[i + 1]); add(geo.arrow, mat.white, p.x, .08, p.z).rotation.y = atan2(p.z - n.z, n.x - p.x); }
    });
    for (const m of [cells, edges]) { m.receiveShadow = true; board.add(m); }
    add(geo.podium, mat.ink);
    const cap = add(geo.podium, mat.gold, 0, .02); cap.scale.set(.86, 1, .86);
    add(geo.star, mat.ink, 0, TOP_H).receiveShadow = false;
    world.add(board);
    for (const k in horses) removeHorse(k);

    // Đổi màu giữa ván: bàn cờ xoay một vòng sang phía chỗ ngồi mới.
    quiet = old !== null && old !== to;
    if (quiet) {
      const from = (((to - old) + 5) % 4 - 1) * PI / 2;
      eye.swing = from;
      tween(1100, k => { eye.swing = from * (1 - k); }, inOut);
    }
    drawn = to;
    seasons.refresh();
    road.set(null); // decorate() bày lại ngay sau đó
    setDice(null);
    redraw();
  }
  const steps = [];
  // Ô đường đua lún xuống và sáng màu của ngựa vừa giẫm vào.
  let tinted = null;
  const cellBase = i => {
    const c = new T.Color(i % 14 ? SOFT : PAINT[Math.floor(i / 14)]);
    return tinted && i % 14 && (tinted.all || tinted.cells.includes(i)) ? c.set(tinted.color) : c;
  };
  function tint(t) {
    tinted = t;
    if (!cells) return;
    for (let i = 0; i < 56; i++) cells.setColorAt(i, cellBase(i));
    cells.instanceColor.needsUpdate = true;
    redraw();
  }
  function press(seat, pos) {
    if (pos > 55 || pos < 0) return;
    const i = (pos + seat * 14) % 56, mesh = cells, p = cellAt(TRACK[i]), base = cellBase(i), lit = new T.Color(PAINT[seat]).lerp(new T.Color(0xffffff), .25), c = new T.Color();
    tween(620, (_, t) => {
      mesh.setColorAt(i, c.copy(lit).lerp(base, t * t)); mesh.instanceColor.needsUpdate = true;
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.position.set(p.x, -.07 * sin(min(1, t * 2) * PI), p.z); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.instanceMatrix.needsUpdate = true;
    });
  }

  // Chữ trên nền vàng phải sẫm, trên màu khác thì trắng; lãnh địa đổi màu nền nên chữ đổi theo.
  function recolor(seat) {
    inkOn = q => (seat < 0 ? q : seat) === 3;
    for (const m of marks) m.material = digit(m.userData.k, inkOn(m.userData.q));
    if (called.length) setNames(called, nowSeat);
  }
  function setNames(list, turn = -1) {
    called = list;
    list.forEach((n, q) => {
      const o = names[q], text = n || '', key = text + inkOn(q);
      if (o.userData.key !== key) {
        o.userData.key = key;
        o.material.map?.dispose();
        o.material.map = text ? textTexture(text, inkOn(q) ? '#35123f' : '#ffffff', 1536, 194, 160) : null;
        o.material.needsUpdate = true;
        o.visible = !!text;
      }
      rims[q].material = q === turn ? mat.goldDull : mat.ink;
      const y = q === turn ? 1 : 0;
      if (rims[q].userData.up !== y) { const a = rims[q].scale.x, b = y ? 1.035 : 1; rims[q].userData.up = y; tween(260, k => { rims[q]?.scale.set(lerp(a, b, k), 1, lerp(a, b, k)); }, springy); }
    });
    nowSeat = turn;
    redraw();
  }

  // ---------- Ngựa ----------
  // root: chỗ đứng; pivot: tâm để xoay khi bay; mesh: thân, co giãn từ chân đế.
  const horses = {};
  const facing = (seat, horse, pos, count) => {
    if (riding(seat, horse)) return heading(seat, horse, pos) - PI / 2; // đang cưỡi thì nhìn thẳng về phía trước
    if (pos === null || pos < 0) { const c = cellAt(yardCell(seat)); return c.x < 0 ? -.5 : PI + .5; }
    const p = min(pos, 60), a = place(seat, horse, p, count), b = place(seat, horse, p + 1, count);
    const way = atan2(a.z - b.z, b.x - a.x);
    return abs(sin(way)) > .9 ? way - (way > 0 ? .6 : -.6) : way; // đi dọc: nghiêng mặt ra cho dễ nhìn
  };
  function makeHorse(seat, horse, pos, count) {
    const root = new T.Group(), pivot = new T.Group(), mesh = new T.Mesh(geo.horse[seat], mat.horse);
    mesh.castShadow = mesh.receiveShadow = true;
    pivot.position.y = .5; mesh.position.y = -.5;
    pivot.add(mesh); root.add(pivot);
    root.position.copy(place(seat, horse, pos, count));
    root.rotation.y = facing(seat, horse, pos, count);
    world.add(root);
    return horses[`${seat}-${horse}`] = { root, pivot, mesh, seat, horse, pos, lift: 0, badge: null, ghost: false };
  }
  function removeHorse(k) {
    const h = horses[k];
    leaveBed(h); tag(h, '');
    if (h.mesh.material !== mat.horse) h.mesh.material.dispose();
    world.remove(h.root);
    delete horses[k];
  }
  const settle = (h, pos, count, o) => {
    h.inBed = !!h.bed; leaveBed(h);
    h.pos = h.at = pos;
    h.root.position.copy(place(h.seat, h.horse, pos, count));
    if (o) { h.root.position.x += o[0]; h.root.position.z += o[1]; }
    h.root.scale.setScalar(o ? .84 : 1);
    h.root.rotation.y = facing(h.seat, h.horse, pos, count);
    h.root.visible = true;
    h.pivot.rotation.set(0, 0, 0); h.mesh.scale.setScalar(1);
    if (!h.dropping) h.lift = 0;
  };
  function placeHorses(all, count = 4) {
    herd = count;
    const seen = new Set(), off = crowd(all);
    let n = 0;
    all.forEach((list, s) => list?.forEach((pos, h) => {
      if (pos === null) return;
      const k = `${s}-${h}`;
      seen.add(k);
      const old = horses[k];
      if (old) return settle(old, pos, count, off[k]);
      const me = makeHorse(s, h, pos, count);
      settle(me, pos, count, off[k]);
      if (quiet || still()) return;
      const late = n++ * 26; // rơi xuống lần lượt
      me.dropping = true; me.lift = 5; me.mesh.scale.setScalar(.001);
      tween(430 + late, (_, t) => {
        const u = max(0, (t * (430 + late) - late) / 430);
        me.lift = 5 * (1 - u * u); me.mesh.scale.setScalar(min(1, u * 4) || .001);
      }).then(() => { me.dropping = false; me.lift = 0; me.mesh.scale.setScalar(1); if (horses[k] === me) { dust(me.root.position); squash(me); } });
    }));
    for (const k in horses) if (!seen.has(k)) removeHorse(k);
    quiet = false;
    redraw();
  }
  function resetHorses(seat) { for (const k in horses) if (seat === undefined || k.startsWith(seat + '-')) removeHorse(k); redraw(); }

  const squash = (h, k = .22) => tween(170, (_, t) => { const s = sin(t * PI) * k; h.mesh.scale.set(1 + s * .5, 1 - s, 1 + s * .5); });
  function turnTo(h, a, ms = 130) {
    const from = h.root.rotation.y, d = atan2(sin(a - from), cos(a - from));
    if (abs(d) < .01) return;
    tween(ms, k => { h.root.rotation.y = from + d * k; }, out);
  }
  const look = (h, b) => { const a = h.root.position; if (hypot(b.x - a.x, b.z - a.z) > .05) turnTo(h, atan2(a.z - b.z, b.x - a.x)); };

  // ---------- Ngủ trên giường ----------
  let quiltGeo;
  const lump = () => quiltGeo ??= merge([[new T.SphereGeometry(1, 22, 14, 0, PI * 2, 0, PI * .55).scale(.5, .68, .6), 0xe0566c], [new T.TorusGeometry(.4, .075, 8, 26, PI).scale(1.08, 1.42, 1).translate(0, 0, -.32), 0xfff2f5], ...[[0, .67, .02], [.26, .5, .24], [-.26, .5, .24], [.26, .55, -.14], [-.26, .55, -.14], [0, .53, .37]].map(([x, y, z]) => [new T.SphereGeometry(.05, 8, 6).scale(1, .5, 1).translate(x, y, z), 0xffc9d3])]);
  function leaveBed(h) {
    if (!h.bed) return;
    world.remove(h.bed.quilt); h.bed = null;
    h.mesh.geometry = geo.horse[h.seat]; h.pivot.position.x = h.pivot.position.z = 0; h.pivot.quaternion.identity();
  }
  // slot: chỗ nằm khi nhiều con chung một ô. Con mới tới thì ngáp, nhún một cái rồi đổ kềnh xuống gối.
  function goToBed(h, bunk, slot, fresh) {
    const { head, side } = bunk, up = V(0, 1, 0), p = place(h.seat, h.horse, h.pos, 4).addScaledVector(side, slot);
    h.root.position.copy(p); h.root.rotation.y = 0; h.root.scale.setScalar(.8);
    const face = head.clone().cross(up), q1 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(face, head, up));
    q1.premultiply(new T.Quaternion().setFromAxisAngle(head, -.32)); // ngửa mặt ra một chút cho thấy mũi
    const quilt = new T.Mesh(lump(), mat.horse);
    quilt.castShadow = quilt.receiveShadow = true;
    quilt.position.copy(p).addScaledVector(head, -.3).setY(.3); quilt.rotation.y = atan2(-head.x, -head.z);
    world.add(quilt);
    const bed = h.bed = { quilt, k: 1, lay: head.clone().multiplyScalar(-.24).setY(.62), q0: h.pivot.quaternion.clone().identity(), q1 };
    h.mesh.geometry = geo.nap[h.seat] ??= horseGeometry(PAINT[h.seat], true);
    if (!fresh || still()) return;
    bed.k = 0; quilt.scale.setScalar(.001);
    tween(520, (_, t) => { if (h.bed === bed) h.mesh.scale.set(1 - .08 * sin(t * PI), 1 + .22 * sin(t * PI), 1); }) // vươn vai ngáp
      .then(() => tween(520, (_, t) => { if (h.bed === bed) { bed.k = springy(t); h.lift = 4 * .55 * t * (1 - t); } }))
      .then(() => { if (h.bed !== bed) return; h.lift = 0; burst(p.clone().setY(.7), [0xffffff, 0xfff2f5], 12, { speed: 1.4, up: 1.6, g: 2, size: .08, life: .8 }); return tween(360, (_, t) => { quilt.scale.setScalar(max(.001, springy(t))); }); });
  }

  // ---------- Nhãn hoạt ảnh bám theo ngựa ----------
  const TAG = { zzz: '<b>z</b><b>z</b><b>Z</b>', sweat: '<i></i><i></i><i></i>', fire: '<u></u><u></u><u></u><i></i><i></i>' };
  function tag(h, kind) {
    if ((h.tag?.kind ?? '') === kind) return;
    h.tag?.el.remove(); h.tag = null;
    if (!kind) return;
    const el = document.createElement('div');
    el.className = 'tag ' + kind; el.innerHTML = TAG[kind];
    tags.append(el); h.tag = { el, kind };
  }

  // Bay theo vòng cung tới b. turns: số vòng lộn nhào.
  function arc(h, b, ms, height, turns = 0, ease = t => t) {
    const a = h.root.position.clone();
    return tween(ms, (k, t) => {
      h.root.position.lerpVectors(a, b, k);
      h.lift = 4 * height * t * (1 - t);
      h.pivot.rotation.z = turns ? -turns * PI * 2 * t : -.28 * cos(t * PI);
      h.mesh.scale.set(1, 1 + .16 * sin(t * PI), 1);
    }, ease).then(() => { h.lift = 0; h.pivot.rotation.z = 0; h.mesh.scale.setScalar(1); });
  }

  const PURPLE = 0xa02fc4;
  const above = (p, y) => V(p.x, p.y + y, p.z);
  // Chữ nổ kiểu truyện tranh. Không chờ: tự hiện rồi tự tan.
  const pows = {};
  function pow(p, text, color = '#ffc629') {
    if (still()) return;
    const map = pows[text] ??= paintTexture(768, 768, x => {
      x.scale(2, 2); x.beginPath();
      for (let i = 0; i < 26; i++) { const r = i % 2 ? 118 : 160 + (i * 37 % 26), a = i / 26 * PI * 2; x.lineTo(192 + cos(a) * r, 192 + sin(a) * r); }
      x.closePath(); x.fillStyle = color; x.fill(); x.lineWidth = 12; x.lineJoin = 'round'; x.strokeStyle = '#35123f'; x.stroke();
      x.translate(192, 200); x.rotate(-.12); x.font = `800 92px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 16; x.strokeText(text, 0, 0); x.fillStyle = '#fff'; x.fillText(text, 0, 0);
    });
    const m = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, toneMapped: false }));
    m.position.copy(above(p, 2.7)); m.renderOrder = 8; m.scale.setScalar(.01);
    world.add(m);
    tween(780, (_, t) => { m.scale.setScalar(2.3 * (t < .3 ? springy(t / .3) : 1 + (t - .3) * .15)); m.material.opacity = t < .65 ? 1 : 1 - (t - .65) / .35; }).then(() => { world.remove(m); m.material.dispose(); });
  }
  // Sao quay vòng trên đầu con vừa bị đá.
  function dizzy(h) {
    if (still()) return;
    const ring = new T.Group();
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(geo.star, mat.gold); m.scale.setScalar(.62); m.position.set(cos(i * PI / 2) * .5, 0, sin(i * PI / 2) * .5); m.rotation.x = .7; ring.add(m); }
    ring.position.y = 1.75; h.root.add(ring);
    tween(1500, (_, t) => { ring.rotation.y = t * 11; ring.scale.setScalar(t > .8 ? max(.001, (1 - t) * 5) : 1); h.pivot.rotation.x = sin(t * 22) * .16 * (1 - t); }).then(() => { ring.removeFromParent(); h.pivot.rotation.x = 0; });
  }

  // Con tấn công chồm hai chân lên, lao tới giáng xuống đầu đối thủ.
  async function strike(h, v, goal, on) {
    zoomTo(goal, 1, 420);
    look(h, goal);
    if (v) look(v, h.root.position);
    await tween(TIME.rear, (_, t) => {
      const k = t < .75 ? out(t / .75) : 1;
      h.pivot.rotation.z = .72 * k + sin(t * 38) * .035 * k; h.lift = .3 * k;
      if (v) { v.pivot.rotation.x = sin(t * 46) * .09 * t; v.mesh.scale.set(1 + .06 * t, 1 - .14 * t, 1 + .06 * t); } // đối thủ co rúm
    });
    burst(h.root.position.clone(), [0xffffff, 0xe9c6d2], 14, { speed: 2.4, up: 1.2, life: .45, g: 3 });
    const a = h.root.position.clone();
    await tween(TIME.leap, (_, t) => {
      h.root.position.lerpVectors(a, goal, inOut(t));
      h.lift = .3 * (1 - t) + 4 * 1.7 * t * (1 - t) + (v ? .55 * t : 0);
      h.pivot.rotation.z = lerp(.72, -.62, t * t);
      h.mesh.scale.set(1, 1 + .25 * sin(t * PI), 1);
    });
    on.hit?.();
    jolt(.5);
    pow(goal, tr('BỐP!'));
    burst(above(goal, .6), [GOLD, 0xffffff, 0xff7a2f], 36, { speed: 5.5, up: 4, size: .11 });
    shockwave(above(goal, .1), 0xffffff, 2.6, 380);
    if (v) { v.pivot.rotation.x = 0; v.mesh.scale.set(1.35, .5, 1.35); } // khựng lại một nhịp cho cú đánh có lực
    await wait(TIME.freeze);
    if (v) v.mesh.scale.setScalar(1);
    const l = h.lift;
    tween(260, (_, t) => { h.lift = l * (1 - t) ** 2; h.pivot.rotation.z = -.62 * (1 - t); }).then(() => squash(h));
    h.mesh.scale.setScalar(1);
  }

  async function swordDrop(p, on) { // lõi Ám sát: gươm rơi từ trên trời
    const m = new T.Mesh(geo.sword, mat.horse);
    m.castShadow = true; world.add(m);
    zoomTo(p, .8, 300);
    await tween(TIME.sword - 90, (_, t) => { m.position.set(p.x, p.y + .55 + (1 - t * t) * 8, p.z); m.rotation.y = t * 9; });
    on.hit?.(); jolt(.35); pow(p, tr('PHẬP!'));
    burst(above(p, .6), [INK, PURPLE, 0xe2383f, 0xffffff], 30, { speed: 4 });
    await wait(90);
    tween(420, (_, t) => { m.scale.setScalar(t < .5 ? 1 : max(.001, 2 - 2 * t)); }).then(() => world.remove(m));
  }

  async function die(h, f, count, on) { // chết: bị đá thì bay lộn nhào về chuồng, còn lại thì gục xuống rồi hiện lại ở chuồng
    const p = h.root.position.clone(), home = place(f.seat, f.horse, -1, count);
    if (f.why === 'kick' || f.why === 'hoang') {
      if (f.why === 'hoang') { on.hit?.(); jolt(.5); pow(p, tr('BỐP!')); }
      burst(above(p, .6), [PAINT[f.seat], GOLD, 0xffffff], 26, { speed: 4.5, up: 4 });
      zoomTo(null, 0, 700);
      const trail = setInterval(() => burst(above(h.root.position, h.lift + .5), [PAINT[f.seat], 0xffffff], 2, { speed: .4, up: .3, g: 1, size: .12, life: .5 }), 35);
      if (f.to !== null) {
        await arc(h, home, TIME.knocked - 190, 4.6, 3);
        dust(home, true); jolt(.12);
        dizzy(h);
        await arc(h, home, 180, .45); // nảy thêm một cái
        squash(h);
      } else await tween(500, k => { h.lift = 6 * k; h.pivot.rotation.z = -k * 9; h.mesh.scale.setScalar(1 - k || .001); });
      clearInterval(trail);
    } else if (f.why === 'huydiet') {
      burst(above(p, .4), [0xff7a2f, GOLD, INK], 14, { speed: 4, up: 5 });
      if (f.to !== null) { await arc(h, home, 760, 4 + random() * 1.5, 2); dust(home); dizzy(h); } else await tween(400, k => h.mesh.scale.setScalar(1 - k || .001));
    } else {
      if (f.why === 'amsat') await swordDrop(p, on);
      if (f.why === 'heat') pow(p, tr('NÓNG!'), '#ff7a2f');
      zoomTo(null, 0, 600);
      burst(above(p, .5), f.why === 'amsat' ? [INK, PURPLE, 0xe2383f] : f.why === 'heat' ? [0xff7a2f, GOLD, 0xffffff] : [PURPLE, 0xd9a6ec], 18, { speed: 2.6, up: 2.4, g: 3 });
      await tween(280, k => { h.pivot.rotation.z = -k * PI / 2; h.lift = -.3 * k; }, t => t * t);
      await tween(140, k => h.mesh.scale.setScalar(1 - k || .001));
      if (f.to !== null) {
        settle(h, -1, count); h.lift = 0; h.mesh.scale.setScalar(.001);
        await tween(220, k => h.mesh.scale.setScalar(max(.001, k)), springy);
      }
    }
    if (f.to === null) h.root.visible = false;
  }

  // Số đếm bước hiện trên đầu ngựa khi nhảy.
  function count3(h, n) {
    if (!h.step) { h.step = new T.Sprite(); h.step.scale.setScalar(.72); h.step.renderOrder = 6; h.root.add(h.step); }
    h.step.material = badge(String(n), '#ffc629');
  }
  const uncount = h => { const s = h.step; if (s) { h.step = null; tween(450, (_, t) => { if (t > .6) s.scale.setScalar(max(.001, .72 * (1 - t) / .4)); }).then(() => s.removeFromParent()); } };

  async function animate(fx, count, fly, on) {
    for (let i = 0; i < fx.length; i++) {
      const f = fx[i], next = fx[i + 1];
      if (f.why === 'clones') continue;
      if (f.road) { i = await road.play(fx, i, on); continue; }
      if (f.why === 'rustle') { on.rustle?.(f); await seasons.rustle(); continue; }
      if (f.why === 'huydiet' && !(f.to >= 0 && f.to !== null)) { // cả bàn nổ cùng lúc
        const all = [f];
        while (fx[i + 1] && !(fx[i + 1].to >= 0 && fx[i + 1].to !== null)) all.push(fx[++i]);
        on.hit?.(); jolt(.7); pow(V(0, 1, 0), tr('BÙM!'), '#ff7a2f');
        shockwave(V(0, .3, 0), 0xff7a2f, 11, 800);
        burst(V(0, TOP_H, 0), [0xff7a2f, GOLD, 0xffffff], 60, { speed: 8, up: 6, size: .14 });
        await Promise.all(all.map(x => { on.slide(x); const h = horses[`${x.seat}-${x.horse}`]; return h && die(h, { ...x, why: 'huydiet' }, count, on); }));
        continue;
      }
      const known = horses[`${f.seat}-${f.horse}`], h = known ?? makeHorse(f.seat, f.horse, f.from, count);
      leaveBed(h); tag(h, ''); h.root.scale.setScalar(1);
      if (f.rise && !known) { // từ trong đống lá chui ra
        on.rustle?.(f); seasons.rustle();
        await tween(240, (_, t) => { h.mesh.scale.setScalar(max(.001, springy(t))); });
      }
      const hitting = strikes(f, next);
      const goal = place(f.seat, f.horse, f.to, count), foe = hitting ? horses[`${next.seat}-${next.horse}`] : null;
      if (f.why === 'move' && !fly && !f.leap) {
        const from = f.from ?? -1;
        for (let p = from < 0 ? f.to : from + 1; p <= f.to; p++) { // xuất quân: nhảy thẳng ra cổng
          const b = place(f.seat, f.horse, p, count), end = p === f.to;
          h.at = p;
          if (from >= 0 && f.to - from > 1 && p <= 55 + (from > 54 ? 0 : 6)) count3(h, p - from);
          if (end && hitting) { await strike(h, foe, b, on); on.hop(p); press(f.seat, p); break; }
          look(h, b);
          await arc(h, b, from < 0 ? TIME.exit : TIME.hop, from < 0 ? 2.2 + p * .05 : .72);
          on.hop(p);
          press(f.seat, p);
          dust(b, from < 0);
          if (end) squash(h);
        }
        uncount(h);
        if (f.dive) { on.rustle?.(f); seasons.rustle(); await tween(260, (_, t) => { h.lift = -.6 * t; h.mesh.scale.setScalar(max(.001, 1 - t)); }); h.root.visible = false; continue; }
        if (f.to > 55) burst(above(goal, .3), [GOLD, 0xffffff, PAINT[f.seat]], 30, { speed: 2.4, up: 5, life: .9 });
        if (!hitting) turnTo(h, facing(f.seat, f.horse, f.to, count));
        else setTimeout(() => turnTo(h, facing(f.seat, f.horse, f.to, count), 260), 500);
        continue;
      }
      on.slide(f); h.at = f.to;
      if (f.why === 'move') { // bay (lõi Random, Nhót)
        look(h, goal);
        const trail = setInterval(() => burst(above(h.root.position, h.lift + .3), [GOLD, 0xc9b6ff], 3, { speed: .5, up: .4, g: 1 }), 40);
        await arc(h, goal, TIME.fly - 40, 4.2, 1, inOut);
        clearInterval(trail);
        if (hitting) { on.hit?.(); pow(goal, tr('BỐP!')); }
        dust(goal, true); press(f.seat, f.to); jolt(.3); squash(h, .35);
        if (f.to > 55) burst(above(goal, .3), [GOLD, 0xffffff], 24, { up: 5 });
      } else if (f.to === null || f.to < 0) {
        if (f.why === 'clone' || f.why === 'end') {
          zoomTo(null, 0, 500);
          burst(above(h.root.position, .5), [0xffffff, 0xe6d9f2, PAINT[f.seat]], 26, { speed: 1.8, up: 1.8, g: 1, size: .15 });
          await tween(300, k => { h.mesh.scale.set(1 + k, max(.001, 1 - k), 1 + k); });
          h.root.visible = false;
        } else await die(h, f, count, on);
      } else if (f.why === 'saved') {
        if (f.by === 'amsat') await swordDrop(h.root.position.clone(), on);
        zoomTo(null, 0, 600);
        shield(h.root.position); burst(above(h.root.position, .6), [GOLD, 0xffffff], 20);
        await arc(h, goal, 520, 1.1);
        dust(goal); press(f.seat, f.to); squash(h);
      } else if (f.why === 'doom') {
        if (f.by === 'amsat') await swordDrop(h.root.position.clone(), on);
        zoomTo(null, 0, 700);
        burst(above(h.root.position, .5), [PURPLE, INK, 0xd9a6ec], 22, { g: 2 });
        await arc(h, goal, 620, 2.4, 1);
        dust(goal, true); press(f.seat, f.to); squash(h);
      } else if (f.why === 'cong') { // chui xuống cổng này, trồi lên ở cổng kia
        const p = h.root.position.clone(), glow = [0x8f5cf7, 0x12b5a2, 0xffffff];
        burst(above(p, .3), glow, 18, { speed: 1.4, up: 3, g: 2 });
        await tween(280, (k, t) => { h.root.rotation.y += .35; h.lift = -.5 * k; h.mesh.scale.setScalar(max(.001, 1 - t)); }, t => t * t);
        h.root.position.copy(goal);
        burst(above(goal, .3), glow, 26, { speed: 1.8, up: 4, g: 3 }); press(f.seat, f.to);
        await tween(320, (k, t) => { h.lift = .9 * sin(t * PI); h.mesh.scale.setScalar(max(.001, springy(t))); });
        h.lift = 0; h.mesh.scale.setScalar(1);
      } else if (f.why === 'da' || f.why === 'lui' || f.why === 'xe') { // đá lăn hất lùi lại
        dust(h.root.position.clone(), true);
        await arc(h, goal, 520, 1.5, -1);
        dust(goal, true); press(f.seat, f.to); squash(h);
      } else if (f.why === 'gio' || f.why === 'quiz') { // gió nâng đi một mạch
        look(h, goal);
        const trail = setInterval(() => burst(above(h.root.position, h.lift + .3), [0x3fb8b0, 0xd6fbf6, 0xffffff], 3, { speed: .5, up: .5, g: .5 }), 35);
        await arc(h, goal, 580, 1.3, 0, inOut);
        clearInterval(trail); dust(goal); press(f.seat, f.to); squash(h);
      } else { // ra quân miễn phí, đi theo liên kết
        const free = f.from === null || f.from < 0, tint = free ? [GOLD, 0xffffff] : [PURPLE, 0xd9a6ec];
        look(h, goal);
        await arc(h, goal, 520, free ? 2.2 : .8);
        burst(above(goal, .3), tint, 16); press(f.seat, f.to); squash(h);
      }
      turnTo(h, facing(f.seat, f.horse, f.to, count));
    }
    if (eye.zoom) zoomTo(null, 0, 400);
    await wait(TIME.gap);
  }

  // Bị động mỗi khung hình: độ cao của ngựa, ngựa được chọn nhún nhẹ, vòng đích thở.
  function pose() {
    for (const k in horses) {
      const mine = ride.k > .5 && k === ride.key; // con đang cưỡi: giấu dấu trên đầu cho khỏi che mắt
      horses[k].mesh.visible = !(mine && ride.mode === 'mat' && ride.k > .6);
      if (horses[k].badge) horses[k].badge.visible = !mine;
      if (horses[k].step) horses[k].step.visible = !mine;
      const h = horses[k], bob = h.can && !still() ? abs(sin(clock * 4.2)) * .16 : 0;
      if (h.bed) { // nằm nghiêng trên gối, chăn phập phồng theo nhịp thở
        const b = h.bed, air = still() ? 0 : sin(clock * 2.1 + h.seat + h.horse);
        h.pivot.position.set(b.lay.x * b.k, lerp(.5, b.lay.y, b.k) + h.lift, b.lay.z * b.k);
        h.pivot.quaternion.slerpQuaternions(b.q0, b.q1, min(1.06, b.k));
        if (b.k === 1) b.quilt.scale.set(1 + air * .02, 1 + air * .06, 1 + air * .02);
      } else h.pivot.position.y = .5 + h.lift + bob;
      if (h.badge) h.bed ? h.badge.position.set(h.bed.lay.x * -3.4, 1.35, h.bed.lay.z * -3.4) : h.badge.position.set(0, 1.9 + h.lift + bob, 0);
      if (h.step) h.step.position.y = (h.badge ? 2.5 : 2) + h.lift;
    }
    for (const p of picks) if (p.tip) { p.tip.position.y = p.at.y + p.up + (still() ? 0 : abs(sin(clock * 4.2)) * .22); p.tip.rotation.y = still() ? 0 : clock * 2; }
    for (const p of picks) if (p.ring) p.ring.scale.setScalar((p.hot ? 1.18 : 1) * (p.box ? 1.35 : 1) + (still() ? 0 : sin(clock * 5) * .05));
    if (dieCan && !still()) dice.forEach(d => { d.position.y = d.userData.y + abs(sin(clock * 3.4)) * .14; });
  }

  // ---------- Bành trướng lãnh địa ----------
  let land = -1, landRun = 0;
  const FULL_R = 26;
  function landAt(seat) { const c = cellAt(yardCell(seat)); dom.uO.value.set(c.x, c.z); dom.uC.value.set(PAINT[seat]); }
  async function expand(seat) {
    const run = ++landRun, prev = land;
    land = seat;
    if (seat < 0) { // hết hạn: rút về chuồng
      if (prev < 0) return;
      setTimeout(() => { if (run === landRun) recolor(-1); }, 500);
      landAt(prev); dom.uWas.value = 0;
      await tween(1000, (k, t) => { if (run === landRun) { dom.uR.value = lerp(20, -1, k); dom.uGlow.value = 1; dom.uT.value = t; } }, t => t * t);
      if (run === landRun) { dom.uR.value = -5; dom.uGlow.value = 0; redraw(); }
      return;
    }
    if (prev >= 0) { dom.uOld.value.set(PAINT[prev]); dom.uWas.value = 1; }
    landAt(seat);
    const c = cellAt(yardCell(seat)).setY(.4), colors = [PAINT[seat], 0xffffff, GOLD];
    dom.uR.value = 0; dom.uGlow.value = 1;
    burst(c, colors, 40, { speed: 3, up: 8, spread: 1.6, life: 1.1, size: .13 });
    jolt(.3);
    await tween(420, (_, t) => { if (run === landRun) { dom.uR.value = 2.1 * springy(t); dom.uT.value = t; } }); // ngưng tụ quanh chuồng một nhịp
    jolt(.65);
    setTimeout(() => { if (run === landRun) recolor(seat); }, 650);
    let spat = 0;
    await tween(1300, (k, t) => {
      if (run !== landRun) return;
      const R = lerp(2.1, 19.5, k);
      dom.uR.value = R; dom.uT.value = .4 + t * 1.6; dom.uGlow.value = 1 - max(0, t - .8) * 5;
      for (; spat < R - 2; spat += .9) for (let i = 0; i < 5; i++) { // tia lửa chạy dọc mép lan
        const a = random() * PI * 2, p = V(c.x + cos(a) * R, .3, c.z + sin(a) * R);
        if (abs(p.x) < 8 && abs(p.z) < 8) burst(p, colors, 2, { speed: .8, up: 3, life: .6 });
      }
      for (const key in horses) { const h = horses[key], d = hypot(h.root.position.x - c.x, h.root.position.z - c.z); if (!h.dropping) h.lift = max(0, .5 * (1 - abs(d - R) / 1.2)); } // sóng đi qua thì ngựa nảy lên
    }, t => t * t * (3 - 2 * t));
    for (const key in horses) if (!horses[key].dropping) horses[key].lift = 0;
    if (run === landRun) { dom.uR.value = FULL_R; dom.uGlow.value = 0; dom.uWas.value = 0; redraw(); }
  }
  function setLand(seat) {
    if (seat !== land) return void expand(seat);
    if (seat >= 0) landAt(seat); // bàn vừa xoay: tâm lan đổi chỗ
  }

  // ---------- Dấu trên ngựa, liên kết, chuồng bị giấu ----------
  const badges = {};
  // part: phần còn lại của vòng đếm (ngựa phơi nắng còn chịu được bao lâu)
  const badge = (text, fill, part = 0) => badges[text + fill + part] ??= new T.SpriteMaterial({ depthTest: false, toneMapped: false, map: paintTexture(256, 256, x => {
    x.scale(2, 2); x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fillStyle = fill; x.fill(); x.lineWidth = 12; x.strokeStyle = '#35123f'; x.stroke();
    if (part) { x.beginPath(); x.arc(64, 64, 43, -PI / 2, -PI / 2 + part * PI * 2); x.lineWidth = 11; x.strokeStyle = fill === '#ffffff' ? '#ff7a2f' : '#fff6d8'; x.stroke(); }
    x.fillStyle = '#35123f'; x.font = `700 ${text.length > 2 ? 52 : 70}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 70);
  }) });
  const unknown = CSS.map(c => () => new T.SpriteMaterial({ map: textTexture('?', c, 256, 256, 240), toneMapped: false }));
  let masks = [], links = [];
  function decorate(g, my) {
    setLand(g.domain?.seat ?? -1);
    road.set(g.road);
    seasons.set(g.season, true); // cảnh chuyển mùa đã phát ở season(); đây chỉ để khớp lại khi bị bỏ qua
    const beds = {};
    for (const k in horses) { const h = horses[k]; if (g.sleep[h.seat]?.[h.horse]) (beds[(h.pos + h.seat * 14) % 56] ??= []).push(h); }
    for (const [cell, list] of Object.entries(beds)) { const bunk = seasons.bunk(+cell); if (bunk) list.forEach((h, i) => goToBed(h, bunk, (i - (list.length - 1) / 2) * min(.5, .9 / list.length), !h.inBed)); }
    for (const k in horses) {
      const h = horses[k], doom = g.doom[h.seat]?.[h.horse], life = g.lives[h.seat]?.[h.horse], nap = g.sleep[h.seat]?.[h.horse];
      const heat = g.season?.k === 'ha' ? g.heat[h.seat]?.[h.horse] ?? 0 : 0, limit = (g.season?.heat ?? 0) + 1, left = limit - heat;
      // Cháy nắng theo ba mức: ửng đỏ, đổ mồ hôi, rồi bốc khói lửa khi chỉ còn 1-2 lượt.
      const burn = !heat ? 0 : left <= 2 ? 3 : heat / limit >= .4 ? 2 : 1;
      const text = nap ? String(nap) : doom ? String(doom) : heat ? String(left) : life ? '+1' : '';
      const fill = nap ? '#bfe0ff' : doom ? '#ffc629' : heat ? ['', '#ffffff', '#ffb04a', '#ff4b2e'][burn] : '#ffffff';
      if (h.badge) { h.root.remove(h.badge); h.badge = null; }
      if (text) { h.badge = new T.Sprite(badge(text, fill, !nap && !doom && heat ? left / limit : 0)); h.badge.scale.setScalar(burn === 3 ? .74 : .56); h.badge.renderOrder = 5; h.root.add(h.badge); }
      tag(h, nap ? 'zzz' : burn === 3 ? 'fire' : burn === 2 ? 'sweat' : '');
      const clone = h.seat === my && g.clones.includes(h.horse), look = clone ? 'clone' : doom ? 'doom' : heat ? 'heat' + heat : '';
      if ((h.look ?? '') !== look) {
        if (h.mesh.material !== mat.horse) h.mesh.material.dispose();
        const hot = heat / (limit - 1);
        h.mesh.material = !look ? mat.horse : Object.assign(mat.horse.clone(), clone ? { transparent: true, opacity: .45 } : doom ? { emissive: new T.Color(PURPLE), emissiveIntensity: .35 }
          : { emissive: new T.Color(0xff5a1f).lerp(new T.Color(0xff1a00), hot), emissiveIntensity: [0, .02, .07, .12][burn], color: new T.Color(0xffffff).lerp(new T.Color(0x857674), [0, 0, .15, .42][burn]) });
        h.look = look;
      }
    }
    for (const m of masks) { world.remove(m); m.material.map.dispose(); m.material.dispose(); }
    masks = g.hidden.flatMap((on, s) => {
      if (!on) return [];
      const m = new T.Sprite(unknown[s]()), c = cellAt(yardCell(s));
      m.position.set(c.x, 1.3, c.z); m.scale.setScalar(2.8); world.add(m);
      return [m];
    });
    for (const l of links) world.remove(l.dots);
    links = g.links.flatMap(l => {
      const [a, b] = [l.a, l.b].map(x => horses[`${x.seat}-${x.horse}`]);
      if (!a || !b) return [];
      const dots = new T.InstancedMesh(linkGeo, linkMat, 16);
      dots.frustumCulled = false; world.add(dots);
      return [{ a, b, dots }];
    });
    redraw();
  }
  const linkGeo = new T.SphereGeometry(.07, 10, 8), linkMat = new T.MeshBasicMaterial({ color: PURPLE, toneMapped: false });
  function drawLinks() {
    for (const { a, b, dots } of links) {
      dots.visible = a.root.visible && b.root.visible && !!a.root.parent && !!b.root.parent;
      const p = a.root.position, q = b.root.position, high = .8 + p.distanceTo(q) * .16;
      for (let i = 0; i < 16; i++) {
        const t = (i + .5) / 16;
        dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
        dummy.position.lerpVectors(p, q, t);
        dummy.position.y += .8 + 4 * high * t * (1 - t);
        dummy.updateMatrix(); dots.setMatrixAt(i, dummy.matrix);
      }
      dots.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------- Chọn ngựa / ô đích ----------
  // Mỗi lựa chọn là một nút HTML trong suốt đặt đúng chỗ trên màn hình: bấm, chạm và bàn phím đều dùng được.
  let picks = [];
  function hit(cls, label, fn, extra) {
    const b = document.createElement('button');
    b.className = 'hit ' + cls;
    b.setAttribute('aria-label', label);
    b.onclick = fn;
    hits.append(b);
    const p = { b, ...extra };
    b.onpointerenter = b.onfocus = () => { for (const x of picks) x.hot = x === p || (p.key && x.key === p.key); };
    b.onpointerleave = b.onblur = () => { for (const x of picks) x.hot = false; };
    picks.push(p);
    return p;
  }
  const addRing = (p, color, parent = world) => {
    const r = new T.Mesh(geo.ring, std(color, .3, { emissive: new T.Color(color), emissiveIntensity: .35 }));
    r.position.copy(p); r.position.y += .06;
    parent.add(r);
    return r;
  };
  const pointer = (p, color) => { // mũi tên nhún trên ô đích
    const m = new T.Mesh(geo.tip, std(color, .3, { emissive: new T.Color(color), emissiveIntensity: .3 }));
    m.position.set(p.x, p.y + .75, p.z); m.castShadow = true;
    world.add(m);
    return m;
  };
  function clearChoices() {
    for (const p of picks) { p.b.remove(); if (p.tip) { p.tip.material.dispose(); world.remove(p.tip); } if (p.ring) { p.ring.material.dispose(); p.ring.removeFromParent(); } if (p.h) p.h.can = false; }
    picks = []; dieCan = false; ride.wide = false;
    redraw();
  }
  function setMoves(seat, moves, pick) {
    clearChoices();
    for (const m of moves) {
      const label = moveLabel(seat, m), key = 'h' + m.horse;
      const h = horses[`${seat}-${m.horse}`], far = moves.filter(x => x.horse === m.horse).every(x => x.to <= m.to), p = place(seat, m.horse, m.to);
      hit('spot', label, () => pick(m), { key, at: p, pull: true, up: m.kick ? 2.1 : .6, ring: addRing(p, m.kick ? 0xff2e4c : GOLD), tip: pointer(p, m.kick ? 0xff2e4c : GOLD) });
      if (far && h) { h.can = true; hit('horse', label, () => pick(m), { key, h, ring: addRing(V(), GOLD, h.root) }); }
    }
    ride.wide = ride.out;
    aim(); placeHits(); // đặt nút đúng chỗ ngay, không chờ khung hình sau
    redraw();
  }
  function chooseHorse(list, label, pick) {
    clearChoices();
    for (const t of list) { const h = horses[`${t.seat}-${t.horse}`]; if (h) { h.can = true; hit('horse', label, () => pick(t), { h, pull: true, ring: addRing(V(), 0xff2e4c, h.root) }); } }
    ride.wide = ride.out;
    aim(); placeHits(); // đặt nút đúng chỗ ngay, không chờ khung hình sau
    redraw();
  }
  const screen = v => { v.project(cam); return [(v.x + 1) / 2 * CW - SX, (1 - v.y) / 2 * CH - SY]; };
  function placeHits() {
    const side = V().setFromMatrixColumn(cam.matrixWorld, 0), front = V().setFromMatrixColumn(cam.matrixWorld, 2).negate();
    const wide = (p, w) => abs(screen(p.clone().addScaledVector(side, w))[0] - screen(p.clone())[0]); // w ô ở chỗ đó rộng bao nhiêu điểm ảnh
    const near = p => p.clone().sub(cam.position).dot(front) < .7; // sau lưng hoặc sát máy quay thì không hiện
    for (const k in horses) {
      const h = horses[k];
      if (!h.tag) continue;
      const p = h.root.position;
      if (near(p) || (ride.k > .5 && k === ride.key)) { h.tag.el.style.display = 'none'; continue; }
      const unit = wide(p, 1), head = h.bed ? h.bed.lay : null, [x, y] = screen(V(p.x - (head ? head.x * 2.6 : 0), p.y + (h.tag.kind === 'fire' ? .1 : h.bed ? .7 : 1.25), p.z - (head ? head.z * 2.6 : 0)));
      h.tag.el.style.cssText = `left:${x}px;top:${y}px;font-size:${unit}px;z-index:${Math.round(y)}`;
    }
    for (const { b, h, at, box } of picks) {
      const p = h ? h.root.position : at, tall = h ? 1.5 : 0, w = box ?? (h ? .82 : .92);
      if (near(p)) { b.style.display = 'none'; continue; }
      const [x, y0] = screen(V(p.x, p.y + .03, p.z)), [, y1] = screen(V(p.x, p.y + tall, p.z));
      const px = wide(V(p.x, p.y, p.z), w), half = px * .38;
      b.style.cssText = `left:${x - px / 2}px;top:${y1 - half}px;width:${px}px;height:${max(px * .76, y0 - y1 + half * 2)}px;z-index:${Math.round(y0) + (h ? 1 : 0)}`;
    }
  }

  // ---------- Xúc xắc trên đài giữa bàn ----------
  let dice = [], shown = '', dieCan = false;
  const upright = (n, yaw) => new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(UP[n][0], 0, UP[n][1])));
  function clearDice() { for (const d of dice) { world.remove(d); if (d.isSprite) { d.material.map.dispose(); d.material.dispose(); } } dice = []; }
  function layDice(list) {
    clearDice();
    if (list.some(n => n > 6)) { // lõi Random: số tới 48, hiện trên đồng xu vàng
      const s = new T.Sprite(new T.SpriteMaterial({ toneMapped: false, map: paintTexture(512, 512, x => {
        x.scale(2, 2); x.beginPath(); x.arc(128, 128, 112, 0, 7); x.fillStyle = '#ffc629'; x.fill(); x.lineWidth = 18; x.strokeStyle = '#35123f'; x.stroke();
        x.fillStyle = '#35123f'; x.font = `700 140px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(list[0], 128, 140);
      }) }));
      s.scale.setScalar(1.7); s.position.set(0, TOP_H + 1, 0); s.userData.y = s.position.y;
      world.add(s); dice = [s];
      return;
    }
    const two = list.length === 2, size = two ? .52 : .68;
    dice = list.map((n, i) => {
      const d = new T.Mesh(geo.die, mat.die);
      d.scale.setScalar(size); d.castShadow = d.receiveShadow = true;
      d.userData = { y: TOP_H + .02 + size / 2, x: two ? (i ? .33 : -.33) : 0, q: upright(n, two ? (i ? -.2 : .25) : .3) };
      d.position.set(d.userData.x, d.userData.y, 0); d.quaternion.copy(d.userData.q);
      world.add(d);
      return d;
    });
  }
  function setDice(list) {
    const key = list ? list.join() : '';
    if (key !== shown) { shown = key; list ? layDice(list) : clearDice(); }
    redraw();
  }
  // Ném từ chuồng của người đổ: xúc xắc to, lộn nhiều vòng, nảy ba nhịp nhỏ dần rồi dừng trên đài.
  async function throwDice(list, seat, on = {}) {
    shown = list.join();
    layDice(list);
    const from = cellAt(yardCell(seat));
    if (dice[0].isSprite) {
      const m = dice[0], y = m.userData.y;
      await tween(TIME.roll - 200, (k, t) => { m.position.y = y + (1 - k) * 3; m.scale.set(1.7 * max(.05, abs(cos((1 - k) * PI * 7))), 1.7, 1); }, out);
      burst(V(0, y, 0), [GOLD, 0xffffff], 30, { up: 5 });
      return;
    }
    // [thời điểm chạm, vị trí so với chuồng, độ cao nảy trước đó, độ cao mặt chạm]
    const path = [[0, 1, 0, 1.2], [.36, .42, 3.4, .3], [.64, -.1, 2.3, TOP_H], [.83, .02, .95, TOP_H], [.94, 0, .28, TOP_H], [1, 0, .05, TOP_H]];
    await Promise.all(dice.map((d, i) => {
      const { x, y, q } = d.userData, size = d.scale.x, axis = V(from.z + (random() - .5) * 5, (random() - .5) * 3, -from.x + (random() - .5) * 5).normalize();
      const turns = PI * (7 + random() * 2), side = V(-from.z, 0, from.x).normalize().multiplyScalar(i ? .9 : dice.length > 1 ? -.9 : (random() - .5) * 1.4), spinQ = new T.Quaternion();
      let leg = 1;
      return tween(TIME.roll - 80 + i * 70, (_, t) => {
        while (leg < path.length - 1 && t > path[leg][0]) {
          on.bounce?.(leg); dust(d.position.clone().setY(path[leg][3]), leg < 3); jolt(leg === 1 ? .16 : .06);
          leg++;
        }
        const [t0, a0, , f0] = path[leg - 1], [t1, a1, high, f1] = path[leg], u = min(1, (t - t0) / (t1 - t0)), k = lerp(a0, a1, u), big = size * lerp(2.1, 1, min(1, t / .83) ** 1.5), loose = 1 - min(1, t / .9);
        d.scale.setScalar(big);
        d.position.set(from.x * k + side.x * loose + x * (1 - loose), lerp(f0, f1, u) + big / 2 + .02 + 4 * high * u * (1 - u), from.z * k + side.z * loose);
        d.quaternion.copy(q).premultiply(spinQ.setFromAxisAngle(axis, turns * (1 - min(1, t / .94)) ** 1.35));
        if (t >= 1) { d.position.set(x, y, 0); d.scale.setScalar(size); }
      });
    }));
    // Số vừa đổ bật lên cho cả bàn cùng thấy; đổ được 6 thì có pháo.
    const total = list.join('+'), m = new T.Sprite(badge(total, '#ffffff'));
    if (list.includes(6)) burst(V(0, TOP_H + .8, 0), [GOLD, 0xffffff, 0xff7a2f], 34, { up: 6, speed: 3 });
    m.renderOrder = 7; world.add(m);
    tween(900, (_, t) => { m.position.set(0, TOP_H + 1.3 + out(t) * .9, 0); m.scale.setScalar(max(.001, 1.5 * (t < .25 ? springy(t / .25) : t > .75 ? (1 - t) * 4 : 1))); }).then(() => world.remove(m));
  }
  // Sàn nồm: viên xúc xắc vừa dừng lại trượt đi, lật sang mặt nhỏ hơn.
  async function slipDice(list) {
    const was = dice.map(d => ({ p: d.position.clone(), q: d.quaternion.clone(), s: d.scale.x })), old = shown.split(',');
    shown = list.join(); layDice(list);
    pow(V(0, TOP_H, 0), tr('TRƯỢT!'), '#7fd0f5');
    burst(V(0, TOP_H + .1, 0), [0xdff2ff, 0x9bd8f5, 0xffffff], 26, { speed: 3.4, up: 2.4, size: .09 });
    const spinQ = new T.Quaternion(), axis = V(.35, 0, 1).normalize();
    await Promise.all(dice.map((d, i) => {
      if (String(list[i]) === old[i] || !was[i]) return null;
      const { x, y, q } = d.userData;
      return tween(TIME.slip - 350, (_, t) => {
        d.position.set(x + sin(t * PI) * 1.5, y + abs(sin(t * PI * 2)) * .3, sin(t * PI) * .5);
        d.quaternion.copy(q).premultiply(spinQ.setFromAxisAngle(axis, (1 - t) ** 2 * PI * 3));
        if (t >= 1) { d.position.set(x, y, 0); d.quaternion.copy(q); }
      });
    }));
  }
  // ---------- Xúc xắc tứ diện đầu trận: mỗi đỉnh là một mùa, đỉnh chỉ lên trời là mùa của trận ----------
  const KEYS = Object.keys(SEASONS), CORNER = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(p => V(...p).normalize());
  function d4Face(a, b, c) { // tô mỗi góc một màu, biểu tượng quay đầu về phía đỉnh của nó
    const P = [[256, 6], [4, 438], [508, 438]], M = [256, 294], k = [a, b, c].map(i => SEASONS[KEYS[i]]);
    return paintTexture(1024, 888, x => {
      x.scale(2, 2); x.lineJoin = x.lineCap = 'round';
      P.forEach((p, i) => {
        const [q, r] = [P[(i + 1) % 3], P[(i + 2) % 3]].map(o => [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2]);
        x.beginPath(); x.moveTo(...p); x.lineTo(...q); x.lineTo(...M); x.lineTo(...r); x.closePath();
        x.fillStyle = k[i].color; x.fill(); x.lineWidth = 9; x.strokeStyle = '#fff6e2'; x.stroke();
      });
      P.forEach((p, i) => {
        const at = [lerp(p[0], M[0], .56), lerp(p[1], M[1], .56)];
        x.save(); x.translate(...at); x.rotate(atan2(p[1] - M[1], p[0] - M[0]) + PI / 2); x.scale(4.6, 4.6); x.translate(-12, -12);
        x.lineWidth = 2; x.strokeStyle = '#35123f'; x.stroke(new Path2D(k[i].icon)); x.restore();
      });
      x.beginPath(); x.moveTo(...P[0]); x.lineTo(...P[1]); x.lineTo(...P[2]); x.closePath(); x.lineWidth = 16; x.strokeStyle = '#35123f'; x.stroke();
    });
  }
  function makeD4() {
    const pos = [], uv = [], mats = [], g = new T.BufferGeometry();
    for (let out = 0; out < 4; out++) {
      let f = [0, 1, 2, 3].filter(i => i !== out);
      const [a, b, c] = f.map(i => CORNER[i]), n = b.clone().sub(a).cross(c.clone().sub(a));
      if (n.dot(CORNER[out]) > 0) f = [f[0], f[2], f[1]]; // mặt phải quay ra ngoài
      for (const i of f) pos.push(...CORNER[i].toArray());
      uv.push(.5, 1 - 6 / 444, 4 / 512, 1 - 438 / 444, 508 / 512, 1 - 438 / 444);
      g.addGroup(out * 3, 3, out);
      mats.push(new T.MeshStandardMaterial({ map: d4Face(...f), roughness: .25 }));
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new T.Mesh(g, mats); m.castShadow = true;
    return m;
  }
  async function throwSeason(k, on = {}) {
    clearDice(); shown = '';
    const d = makeD4(), R = 2.6, i = KEYS.indexOf(k), up = V(0, 1, 0), base = TOP_H + .03 + R / 3;
    const q = new T.Quaternion().setFromUnitVectors(CORNER[i], up), back = CORNER[(i + 1) % 4].clone().applyQuaternion(q);
    q.premultiply(new T.Quaternion().setFromAxisAngle(up, atan2(back.x, -back.z) + .16)); // xoay cho một mặt nhìn thẳng ra người chơi
    const axis = V(.8, .5, -.4).normalize(), spinQ = new T.Quaternion(), path = [[0, 0, 0], [.4, 0, 0], [.64, 3, 0], [.82, 1.4, 0], [.93, .5, 0], [1, .12, 0]];
    world.add(d); zoomTo(V(), .45, 700);
    let leg = 1;
    await tween(1750, (_, t) => {
      while (leg < path.length - 1 && t > path[leg][0]) { on.bounce?.(leg); dust(V(0, TOP_H, 0), leg < 3); jolt(.42 / leg); squashAll(leg); leg++; }
      const [t0] = path[leg - 1], [t1, high] = path[leg], u = min(1, (t - t0) / (t1 - t0)), y = leg === 1 ? 13 * (1 - u * u) : 4 * high * u * (1 - u);
      d.position.set(sin(t * 5) * 1.6 * (1 - t), base + y, (1 - t) * 1.4);
      d.scale.setScalar(R * (leg === 1 ? 1 : 1 + .06 * sin(u * PI)));
      d.quaternion.copy(q).premultiply(spinQ.setFromAxisAngle(axis, PI * 9 * (1 - min(1, t / .95)) ** 1.5));
      if (t >= 1) { d.position.set(0, base, 0); d.quaternion.copy(q); }
    });
    on.land?.(); jolt(.35);
    const c = new T.Color(SEASONS[k].color).getHex(), tip = V(0, base + R, 0);
    burst(tip, [c, 0xffffff, GOLD], 60, { speed: 5, up: 6, size: .13, life: 1.2 });
    shockwave(V(0, TOP_H, 0), c, 9, 900);
    await tween(720, (_, t) => { d.scale.setScalar(R * (1 + .1 * sin(t * PI))); });
    zoomTo(null, 0, 500);
    await tween(430, (_, t) => { d.position.y = base + t * t * 6; d.rotation.y += .25; d.scale.setScalar(max(.001, R * (1 - t * t))); }); // bay lên hoá thành mùa
    burst(V(0, base + 5, 0), [c, 0xffffff], 40, { speed: 6, up: 3, life: 1.1 });
    world.remove(d); d.geometry.dispose(); for (const m of d.material) { m.map.dispose(); m.dispose(); }
    redraw();
  }
  const squashAll = leg => { for (const key in horses) { const h = horses[key]; if (!h.dropping) tween(260, (_, t) => { h.lift = sin(t * PI) * .5 / leg; }).then(() => { h.lift = 0; }); } }; // bàn rung, ngựa nảy theo

  function armDie(fn) { // bấm thẳng vào xúc xắc trên bàn để đổ
    if (!dice.length) layDice([6]), shown = '6';
    dieCan = true;
    const p = V(0, TOP_H, 0), h = hit('dice', tr('Đổ xúc xắc'), () => { clearChoices(); fn(); }, { at: p, box: 1.5, ring: addRing(V(0, .02, 0), GOLD) });
    h.b.tabIndex = -1; // đã có nút xúc xắc ở bảng bên cho bàn phím
    aim(); placeHits(); // đặt nút đúng chỗ ngay, không chờ khung hình sau
    redraw();
  }

  // ---------- Ăn mừng và hiệu ứng lõi ----------
  const TIER = [[0xcfd6e2, 0xffffff], [0xffcf4a, 0xffffff], [0xc9b6ff, 0xa02fc4, 0xffffff]];
  const cheer = (seat, tier) => { const c = cellAt(yardCell(seat)); burst(c.setY(.6), TIER[tier], 30, { speed: 2.6, up: 6, spread: 1.4, life: 1 }); };
  function win(seat) {
    for (let i = 0; i < 4; i++) setTimeout(() => burst(V((random() - .5) * 5, 2.5, (random() - .5) * 5), [...PAINT, GOLD, 0xffffff], 60, { speed: 4, up: 7, life: 1.8, g: 6, size: .11 }), i * 260);
    for (const k in horses) if (horses[k].seat === seat) { const h = horses[k]; tween(900, (_, t) => { h.lift = abs(sin(t * PI * 3)) * .7 * (1 - t); h.pivot.rotation.y = t * PI * 2; }).then(() => { h.pivot.rotation.y = 0; }); }
  }

  fit();
  aim();
  gl.compile(scene, cam);
  return { ride: rideAs, drawBoard, setNames, placeHorses, resetHorses, animate, decorate, setMoves, clearChoices, chooseHorse, setDice, throwDice, armDie, cheer, win, resetView, intro, expand, slipDice, throwSeason, season: s => seasons.set(s, false),
    quality: l => { level = l; locked = l !== undefined; level ??= 0; resize(false); redraw(); }, // cố định mức nét khi đo
    stats: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, slow, level, frame: want }) };
}

// Tâm chuồng và các bậc thang, theo toạ độ ô của bàn 15x15 trước khi xoay.
const quarterTurn = (q, [x, y]) => { while (q--) [x, y] = [14 - y, x]; return [x, y]; };
const yardCell = q => quarterTurn(q, [2.5, 11.5]);
const homeCell = (q, k) => quarterTurn(q, [7, 14 - k]);
