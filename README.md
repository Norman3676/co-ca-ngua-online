# Cá ngựa đa vũ trụ hỗn loạn

2 đến 4 người chơi trên trình duyệt (máy tính hoặc điện thoại), không cần tài khoản. Cần Node.js 20 trở lên.

## Chơi với bạn bè

### Qua Internet, nhanh nhất

1. Cài công cụ tạo link của Cloudflare (một lần duy nhất):

   ```powershell
   winget install --id Cloudflare.cloudflared
   ```

2. Bấm đúp `choi-online.bat`. Cửa sổ sẽ hiện một link dạng `https://….trycloudflare.com`.
3. Mở link đó, tạo phòng, bấm **Chép link** và gửi cho bạn bè.

Máy bạn phải bật trong lúc chơi, và mỗi lần chạy lại sẽ có link mới. Ai có link đều vào được trang game.

### Cùng Wi-Fi

```powershell
npm start
```

Mở `http://localhost:3000`, tạo phòng rồi gửi link trong phòng. Nếu Windows hỏi về tường lửa, chọn cho phép mạng riêng (Private).

### Link cố định, không cần bật máy

Đưa thư mục này lên một dịch vụ chạy được Node.js và WebSocket (ví dụ Render, Railway, Fly.io):

- Lệnh cài: `npm install`
- Lệnh chạy: `npm start`
- Cổng lấy từ biến môi trường `PORT`; địa chỉ kiểm tra sức khỏe là `/healthz`

Với Render, file `render.yaml` đã khai báo sẵn những mục trên: đưa mã nguồn lên GitHub, rồi trên Render chọn **New > Blueprint** và chọn repo. Gói miễn phí sẽ ngủ sau 15 phút không có ai chơi, lần mở kế tiếp phải chờ khoảng một phút.

Chỉ chạy **một** bản máy chủ, vì các phòng nằm trong bộ nhớ. Khởi động lại máy chủ là mất các ván đang chơi.

## Đàm thoại

Trong phòng, bấm **Vào đàm thoại** để nói chuyện, tối đa 6 người. Trước ván đầu tiên, mỗi người được hỏi có muốn vào đàm thoại không; ai cũng trả lời hoặc sau 15 giây (`ASK_MS`) thì ván bắt đầu. Âm thanh truyền thẳng giữa các trình duyệt (WebRTC), máy chủ chỉ giúp kết nối. Trình duyệt chỉ cho dùng micro trên link `https` hoặc `localhost`, nên chơi cùng Wi-Fi bằng link `http://192.168…` thì không đàm thoại được.

Một số mạng (nhất là 4G với 4G) chặn kết nối thẳng. Khi đó cần thêm máy chủ TURN để trung chuyển âm thanh. Đặt các biến môi trường sau cho máy chủ game, **đừng ghi vào mã nguồn**:

| Biến | Giá trị |
| --- | --- |
| `TURN_USERNAME`, `TURN_PASSWORD` | Tên và mật khẩu do dịch vụ TURN cấp |
| `TURN_HOST` | Địa chỉ máy chủ, mặc định `global.relay.metered.ca` (dịch vụ Metered) |
| `ICE_SERVERS` | Tùy chọn: tự khai báo cả danh sách bằng JSON, thay cho các biến trên |

Kiểm tra: một người mở game với `?turn=1` ở cuối địa chỉ (ví dụ `https://ten-game.onrender.com/?turn=1`), tạo phòng rồi đàm thoại với một người khác. Trang sẽ báo TURN có hoạt động không.

## Ngôn ngữ

Mỗi người tự chọn tiếng Việt hoặc tiếng Anh ở trang đầu hoặc trong phòng chờ; người trong cùng phòng có thể xem hai thứ tiếng khác nhau. Link mời gửi từ giao diện tiếng Anh có `?lang=en`, nên người nhận mở ra cũng là tiếng Anh.

Mã nguồn viết bằng tiếng Việt, bản dịch nằm ở `public/en.js`. Thêm hoặc sửa một câu (kể cả lõi mới) thì sửa luôn ở đó; `npm test` sẽ báo câu nào còn thiếu.

## Lõi

Chủ phòng bật hoặc tắt lõi ở phòng chờ (tắt thì cũng không có vật phẩm và biến cố). Mỗi người chọn 1 trong 3 thẻ ở đầu ván, vòng 8, vòng 18, rồi cứ 12 vòng một lần cho tới hết ván, không giới hạn số lõi. Lõi đã dùng hết có thể gặp lại để nạp thêm. Các mốc này là `PICK_ROUNDS` và `PICK_EVERY` trong `game.js`. Danh sách đầy đủ nằm trong mục **Luật chơi** ở cuối trang game.

Tên, mô tả, bậc và số lần dùng của lõi sửa ở `public/cores.js`; tác dụng nằm trong `game.js`.

## Vật phẩm và biến cố trên đường

Từ vòng 2, vật phẩm rơi xuống đường đua, ngựa dừng đúng ô thì nhặt được. Từ vòng 11, cứ 8 vòng có một biến cố: mưa vật phẩm, cổng dịch chuyển, đá lăn hoặc ngựa hoang. Tên, màu và lời giải thích nằm ở `public/items.js`; số lượng và nhịp độ là `ROAD`, tỉ lệ từng món là `DROPS`, đều trong `game.js`.

## Câu hỏi đố vui

Có ba lúc hỏi: cứ 5 vòng đố cả bàn một câu, ngựa dừng đúng ô dấu hỏi, và khi kẹt ở cửa chuồng. Câu hỏi nằm ở `questions.js`, ngoài thư mục `public` để trình duyệt không tải được đáp án; thêm câu thì viết đủ tiếng Việt và tiếng Anh, đáp án đúng đứng đầu. Nhịp độ và mức phạt là `QUIZ` trong `game.js`.

Chủ phòng cũng có thể dán bộ câu hỏi riêng ở phòng chờ, mỗi dòng một câu: `câu hỏi | đáp án đúng | đáp án sai | đáp án sai`, tối đa 200 câu. Bộ này chỉ nằm trong phòng đó và mất khi phòng đóng.

## Hầm thi

Trận co-op ngắn xen giữa ván cờ: vòng 13 cửa hầm mở, sau đó cứ 20 vòng một lần, cả bàn (1 tới 4 người, máy cũng đánh cùng) xuống né đạn và trả lời câu hỏi để ra đòn. Mỗi lần sâu thêm một tầng: tầng lẻ gặp quái, tầng chẵn gặp Giám thị Xe; đồ nhặt dưới hầm giữ lại cho tầng sau. Chủ phòng tắt được ở phòng chờ.

Luật trận nằm ở `hamthi/tran.js` (máu địch, số quái, thời gian `GIO`), câu hỏi ở `hamthi/cauhoi.js`, phần chơi và hình vẽ ở `public/hamthi/`. Nhịp mở cửa, thưởng và phạt trên bàn cờ là `HAM` trong `game.js`.

## Kỳ ngộ bốn mùa

Xúc xắc tứ diện tung ở đầu trận chọn mùa đầu tiên, rồi cứ 8 vòng lại sang mùa kế tiếp theo thứ tự Xuân, Hạ, Thu, Đông cho tới hết ván. Các con số (tỉ lệ trượt, số lượt chịu nắng, số lượt ngủ...) nằm ở `SEASON` trong `game.js`; tên và lời giải thích ở `public/seasons.js`.

## Mã nguồn

| Tệp | Việc |
| --- | --- |
| `game.js` | Luật chơi, tác dụng của lõi và cách máy chọn nước |
| `public/cores.js` | Danh mục 25 lõi |
| `questions.js` | Bộ câu hỏi đố vui và cách đọc bộ câu hỏi riêng |
| `hamthi/`, `public/hamthi/` | Hầm thi: luật trận và câu hỏi; phần chơi và hình vẽ |
| `public/items.js` | Danh mục vật phẩm và biến cố |
| `public/board3d.js` | Bàn cờ 3D và các hiệu ứng |
| `public/road3d.js` | Vật phẩm và biến cố trên bàn 3D |
| `public/seasons3d.js` | Cây lớn và cảnh từng mùa trên bàn 3D |
| `public/island.js`, `sky.svg`, `clouds.svg` | Đảo cỏ và nền trời |
| `public/timing.js` | Thời lượng hoạt ảnh, máy chủ và trang web dùng chung |
| `public/voice.js` | Đàm thoại |
| `public/i18n.js`, `public/en.js` | Đổi ngôn ngữ và bản dịch tiếng Anh |
| `public/board.js` | Bàn phẳng, dùng khi máy không chạy được 3D |
| `public/vendor/` | Thư viện three.js 0.188 (giấy phép MIT), đã rút gọn |
| `server.js` | Phòng, lượt, xúc xắc, trò chuyện |
| `online.js` | Chạy máy chủ kèm link Internet tạm thời |
| `public/` | Giao diện |
| `test/` | Kiểm thử, chạy bằng `npm test` |
