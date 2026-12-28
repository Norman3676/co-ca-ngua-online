// Đảo cỏ bay đỡ bàn cờ: thảm cỏ, vách đất, hàng rào, đá (cây và hoa nằm ở seasons3d.js vì đổi theo mùa). Tất cả gộp thành một khối.
import * as T from './vendor/three-0.188.min.js';

const { sin, cos, PI, abs } = Math;
// Số ngẫu nhiên cố định để đảo của ai cũng giống nhau.
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const N = 80;
// Bán kính mép đảo theo góc. Mọi cây, bụi, đá, hàng rào phải nằm trong đường này (test/island.test.js canh việc đó).
export const shore = a => 11.5 / (abs(cos(a)) ** 4.6 + abs(sin(a)) ** 4.6) ** (1 / 4.6) + .24 * sin(a * 3 + 1) + .16 * sin(a * 7) + .09 * sin(a * 13 + 2)
  + 1.7 * Math.max(0, -sin(a + .32)) ** 5; // mỏm cỏ phía sau, chỗ cây lớn đứng

export const ROCKS = [[-8.2, 9.4, .3], [9.5, 7.8, .34], [-9.5, 7.6, .26], [6.4, 9.3, .24], [9.4, -4.2, .28], [-9.4, -.2, .26], [.8, 9.35, .18]];
export const POSTS = Array.from({ length: 8 }, (_, i) => [-1.8 + i * 1.2, -9.1]); // cọc hàng rào

// Chồng các vòng tròn méo lên nhau: mỗi vòng là [độ cao, tỉ lệ, độ gồ ghề].
function rings(list, cap) {
  const pos = [], idx = [];
  list.forEach(([y, k, rough = 0], i) => {
    for (let j = 0; j < N; j++) {
      const a = j / N * PI * 2, r = shore(a) * k * (1 + (rnd() - .5) * rough);
      pos.push(cos(a) * r, y + (rnd() - .5) * rough * 2, sin(a) * r);
      if (i) { const u = (i - 1) * N, v = i * N, m = (j + 1) % N; idx.push(u + j, u + m, v + j, u + m, v + m, v + j); }
    }
  });
  if (cap !== undefined) { const c = pos.length / 3; pos.push(0, cap, 0); for (let j = 0; j < N; j++) idx.push(c, (j + 1) % N, j); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

export function islandGeometry(merge) {
  const G = -.5, parts = [
    [rings([[G, .985], [G - .1, 1], [G - .55, 1.004, .012]], G), 0x79bd62],
    [rings([[G - .5, 1.012, .02], [G - .85, .985, .03]]), 0x57a04f],
    [rings([[G - .7, .985, .03], [G - 1.5, .93, .05]]), 0xb9775f],
    [rings([[G - 1.5, .93, .05], [G - 2.7, .78, .09]]), 0x9c5d5c],
    [rings([[G - 2.7, .78, .09], [G - 4.2, .52, .12], [G - 5.8, .24, .16], [G - 7, .02, .1]]), 0x7a4458],
  ];
  const ico = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new T.IcosahedronGeometry(r, 1).scale(sx, sy, sz).rotateY(rnd() * 6).translate(x, y, z);
  for (const [x, z, r] of ROCKS) parts.push([ico(r, x, G + r * .3, z, 1.25, .75, 1), 0xb9a7c4]);
  // Hàng rào gỗ phía sau
  for (const [x, z] of POSTS) parts.push([new T.BoxGeometry(.14, .75, .14).translate(x, G + .37, z), 0xfff4df]);
  for (const y of [.28, .56]) parts.push([new T.BoxGeometry(8.6, .09, .07).translate(2.4, G + y, -9.1), 0xfff4df]);
  return merge(parts);
}
