import test from 'node:test';
import assert from 'node:assert/strict';
import { shore, ROCKS, POSTS } from '../public/island.js';
import { SMALL, BUSH, ROOTS } from '../public/seasons3d.js';

// Mọi vật trang trí phải đứng trọn trên thảm cỏ: không thò ra ngoài mép đảo, không đè lên bàn cờ.
const items = [
  ...SMALL.map(([x, z, s], i) => [`cây nhỏ ${i}`, x, z, .3 * s]),
  ...BUSH.flatMap(([x, z, r], i) => [[`bụi ${i}`, x, z, r], [`bụi phụ ${i}`, x + r * .9, z + r * .1, r * .7]]),
  ...ROOTS.map(([x, z], i) => [`rễ cây lớn ${i}`, x, z, .1]),
  ...ROCKS.map(([x, z, r], i) => [`đá ${i}`, x, z, r * 1.25]),
  ...POSTS.map(([x, z], i) => [`cọc rào ${i}`, x, z, .1]),
  // hoa, lá, tuyết rải ngẫu nhiên: xét bốn góc xa nhất có thể rơi vào
  ...[1, -1].flatMap(a => [1, -1].flatMap(b => [[`hoa ${a}${b}`, a * 8.6, b < 0 ? -9.65 : 9.35, .1], [`hoa ngang ${a}${b}`, a * 9.35, b * 8.6, .1], [`tuyết ${a}${b}`, a * 8.2, b < 0 ? -9.7 : 9.3, .5], [`tuyết ngang ${a}${b}`, a * 9.3, b * 8.2, .5]])),
];
const edge = Array.from({ length: 1440 }, (_, i) => { const a = i / 1440 * Math.PI * 2, r = shore(a) * .985; return [Math.cos(a) * r, Math.sin(a) * r]; });

test('cây, bụi, đá, hàng rào đều nằm trọn trên đảo', () => {
  for (const [name, x, z, foot] of items) {
    const inside = Math.hypot(x, z) < shore(Math.atan2(z, x)) * .985, gap = Math.min(...edge.map(([ex, ez]) => Math.hypot(ex - x, ez - z)));
    assert.ok(inside && gap - foot > .15, `${name} (${x}, ${z}) cách mép đảo ${(inside ? gap - foot : -gap - foot).toFixed(2)}`);
  }
});

test('không vật nào đè lên bàn cờ', () => {
  const q = 7.8 - .95;
  for (const [name, x, z, foot] of items) assert.ok(Math.hypot(Math.max(0, Math.abs(x) - q), Math.max(0, Math.abs(z) - q)) - .95 - foot > 0, `${name} (${x}, ${z}) đè lên bàn`);
});
