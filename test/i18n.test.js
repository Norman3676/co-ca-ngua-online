import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EN, EN_PATTERNS } from '../public/en.js';
import { CORES, TIERS } from '../public/cores.js';
import { SEASONS } from '../public/seasons.js';
import { ITEMS, EVENTS } from '../public/items.js';
import { DO } from '../public/hamthi/chung.js';
import { tr } from '../public/i18n.js';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const VI = /[à-ỹÀ-ỸđĐ]/;
const missing = list => [...new Set(list)].filter(s => !(s in EN) && !EN_PATTERNS.some(([re]) => re.test(s)));
// Câu trong nháy đơn, bỏ chú thích.
const strings = src => [...src.replace(/(^|\s)\/\/.*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1]).filter(s => VI.test(s));

test('tiếng Anh: đủ tên và mô tả của mọi lõi, mùa, vật phẩm, biến cố', () => {
  const all = [...[CORES, ITEMS, EVENTS].flatMap(Object.values).flatMap(c => [c.name, c.desc]), ...Object.values(SEASONS).flatMap(x => [x.name, x.nick, x.tip, x.rule]), ...TIERS.map(n => 'lõi|' + n)];
  assert.deepEqual(missing([...all, ...Object.values(DO).flatMap(x => [x.ten, x.ta]), 'Cứu đồng đội']), []);
});

test('tiếng Anh: đủ chữ trong index.html', () => {
  const html = read('public/index.html').replace(/^[\s\S]*<body[^>]*>/, '');
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').split(/<[^>]*>/).map(s => s.trim()).filter(s => VI.test(s));
  const attrs = [...html.matchAll(/(?:placeholder|aria-label|title)="([^"]*)"/g)].map(m => m[1]).filter(s => VI.test(s));
  assert.deepEqual(missing([...text, ...attrs]), []);
});

test('tiếng Anh: đủ câu trong mã, không có câu nào ghép ngoài tr()', () => {
  const skip = ['Tiếng Việt', 'Ngựa 123', 'Không mở được bàn 3D:', 'Đàm thoại:', 'lõi|'];
  for (const f of ['app.js', 'voice.js', 'board.js', 'board3d.js', 'road3d.js', 'hamthi/choi.js']) {
    const src = read('public/' + f);
    assert.deepEqual(missing(strings(src)).filter(s => !skip.includes(s)), [], f);
    const joined = src.replace(/(^|\s)\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''").match(/`[^`]*`/g) ?? [];
    assert.deepEqual(joined.filter(s => VI.test(s)), [], f);
  }
});

test('tiếng Anh: đủ thông báo từ máy chủ', () => {
  const src = read('server.js'), errors = [...(src + read('game.js')).matchAll(/new Error\('([^']+)'\)/g)].map(m => m[1]);
  const msgs = [...src.matchAll(/msg: ['`]([^'`]+)['`]/g)].map(m => m[1].replace('${code}', 'ABCDE'));
  assert.ok(errors.length > 10 && msgs.length >= 3);
  assert.deepEqual(missing([...errors, ...msgs, ...strings(/BOT_NAMES = .*/.exec(src)[0])]), []);
});

test('tiếng Anh: chỗ trống khớp với câu gốc', () => {
  const slots = s => [...new Set(s.match(/\{\w\}/g) ?? [])].sort().join();
  for (const [vi, en] of Object.entries(EN)) {
    if (typeof en === 'function') { assert.match(en(1), /\b1\b/); assert.match(en(2), /\b2\b/); assert.notEqual(en(1).replace('1', '2'), en(2)); }
    else assert.equal(slots(en), slots(vi), vi);
    if (typeof en === 'string') assert.ok(!VI.test(en), en);
  }
  assert.equal(tr('Lượt của {0}', 'An {1}'), 'Lượt của An {1}'); // mặc định là tiếng Việt, tên người chơi giữ nguyên
  assert.equal(tr('lõi|Vàng'), 'Vàng');
});
