// Ngôn ngữ của riêng người đang xem. Mọi câu trong mã đều viết bằng tiếng Việt; tr() đổi sang tiếng Anh nếu cần.
// Thêm câu mới: gọi tr('Câu có chỗ trống {0}', giá trị) rồi thêm bản dịch vào en.js. `npm test` sẽ báo câu nào còn thiếu.
import { EN, EN_PATTERNS } from './en.js';

const read = f => { try { return f(); } catch { return null; } };
const saved = read(() => localStorage.getItem('lang'));
// Link mời của người dùng tiếng Anh có ?lang=en; ai đã tự chọn ngôn ngữ thì giữ lựa chọn của họ.
export const lang = (saved ?? read(() => new URLSearchParams(location.search).get('lang'))) === 'en' ? 'en' : 'vi';

const fill = (s, v) => s.replace(/\{(\d)\}/g, (_, i) => v[i]);
export function tr(s, ...v) {
  if (lang === 'en') {
    const x = EN[s];
    if (x) return typeof x === 'function' ? x(...v) : fill(x, v);
    for (const [re, out] of EN_PATTERNS) { const m = re.exec(s); if (m) return fill(out, m.slice(1)); }
  }
  return fill(s.replace(/^[^|\s]+\|/, ''), v); // "lõi|Vàng": phần trước dấu | chỉ để phân biệt nghĩa
}

export function switchLang() {
  read(() => localStorage.setItem('lang', lang === 'en' ? 'vi' : 'en'));
  location.reload(); // đang trong phòng thì trang tự vào lại đúng ghế
}

// Dịch phần chữ viết sẵn trong index.html.
export function translatePage(root = document.body) {
  if (lang === 'vi') return;
  document.documentElement.lang = lang;
  document.title = tr(document.title);
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { const s = n.data.trim(); if (s && !n.parentElement.closest('[lang]:not(html)')) n.data = n.data.replace(s, () => tr(s)); }
  for (const a of ['placeholder', 'aria-label', 'title']) for (const e of root.querySelectorAll(`[${a}]`)) e.setAttribute(a, tr(e.getAttribute(a)));
}
