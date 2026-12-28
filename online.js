// Chạy game và mở một link Internet tạm thời bằng Cloudflare Tunnel (miễn phí, không cần tài khoản).
// Link chỉ sống khi cửa sổ này còn mở.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.env.PORT ??= '3000';

// Máy chủ chạy riêng: tắt nó đi thì tự bật lại với mã mới, còn link giữ nguyên.
let server, closing = false;
function startServer() {
  const t = Date.now();
  server = spawn(process.execPath, [fileURLToPath(new URL('./server.js', import.meta.url))], { stdio: 'inherit' });
  server.on('exit', code => {
    if (closing) return;
    if (code === 2 || Date.now() - t < 3000) quit(1); // cổng bận, hoặc lỗi ngay khi mở
    setTimeout(startServer, 300);
  });
}
function quit(code) {
  closing = true;
  server?.kill();
  tunnel?.kill();
  process.exit(code);
}
let tunnel;
startServer();

const candidates = [
  process.env.CLOUDFLARED,
  'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
  'C:\\Program Files\\cloudflared\\cloudflared.exe',
];
const bin = candidates.find(p => p && existsSync(p)) ?? 'cloudflared';
tunnel = spawn(bin, ['tunnel', '--url', `http://127.0.0.1:${process.env.PORT}`], { stdio: ['ignore', 'pipe', 'pipe'] });

let found = false, tail = '';
const read = chunk => {
  tail = (tail + chunk).slice(-4000);
  const m = !found && /https:\/\/[a-z0-9]+(?:-[a-z0-9]+)+\.trycloudflare\.com/.exec(tail);
  if (!m) return;
  found = true;
  console.log(`\n  LINK CHƠI ONLINE:  ${m[0]}\n\n  Bạn cũng mở link này, tạo phòng, rồi bấm "Chép link" gửi bạn bè.\n  Đóng cửa sổ này là tắt game.\n`);
};
tunnel.stdout.on('data', read);
tunnel.stderr.on('data', read);
tunnel.on('error', e => {
  console.error(e.code === 'ENOENT'
    ? '\n  Chưa có cloudflared. Cài một lần bằng lệnh:\n\n    winget install --id Cloudflare.cloudflared\n\n  rồi mở lại cửa sổ này.\n'
    : e);
  quit(1);
});
tunnel.on('exit', c => {
  console.error(`\n  Đường truyền Internet đã đóng (mã ${c}).\n${found ? '' : tail}`);
  if (!closing) quit(1);
});
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => quit(0));
