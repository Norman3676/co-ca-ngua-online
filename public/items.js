// Vật phẩm rơi trên đường và biến cố, dùng chung cho máy chủ và giao diện.
// gives: vật phẩm tặng thêm lần dùng của lõi nào (dùng như lõi đó, không cần sở hữu lõi). Không có gives thì có tác dụng ngay.
export const ITEMS = {
  dao: { gives: 'amsat', color: '#e2574c', name: 'Dao găm', desc: 'Thêm 1 lần hạ ngựa địch đứng sát ngựa mình.', icon: 'M20 4L10 14M20 4l-5 1-7 7 4 4 7-7zM6 12l6 6M8 16l-4 4' },
  khien: { gives: 'giapvang', color: '#e0a526', name: 'Khiên gỗ', desc: 'Chặn 1 cú đá, ngựa chỉ lùi lại khoảng 6 ô.', icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 4v16M5 11h14' },
  ngoc: { gives: 'than', color: '#4aa3e8', name: 'Xúc xắc ngọc', desc: 'Thêm 1 lần tự chọn số thay vì đổ.', icon: 'M4 8l8-5 8 5v8l-8 5-8-5zM4 8l8 5 8-5M12 13v8' },
  canh: { gives: 'random', color: '#9a7be0', name: 'Đôi cánh', desc: 'Thêm 1 lần bay ngẫu nhiên từ 1 đến 48 ô, sau đó vẫn được đổ tiếp.', icon: 'M12 20V9M12 9C9 3 4 3 2 5c1 5 4 8 10 8M12 9c3-6 8-6 10-4-1 5-4 8-10 8' },
  xu: { gives: 'dolai', color: '#d8872f', name: 'Đồng xu', desc: 'Thêm 1 lần được đổ lại xúc xắc sau khi thấy số.', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9h6M12 7v10M9 15h6' },
  co: { color: '#4fb35a', name: 'Cỏ may mắn', desc: 'Được đổ thêm 1 lần ngay.', icon: 'M12 12c-3-6-9-3-6 0 3 2 6 0 6 0zM12 12c3-6 9-3 6 0-3 2-6 0-6 0zM12 12c-6 1-5 8-1 6 2-2 1-6 1-6zM12 12c5 1 6 6 3 9' },
  gio: { color: '#3fb8b0', name: 'Gió nâng', desc: 'Ngựa nhặt được chạy thêm 5 ô ngay.', icon: 'M3 9h11a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M3 17h8' },
  tuva: { color: '#c9653f', name: 'Tù và', desc: 'Gọi 1 ngựa trong chuồng ra đường. Hết ngựa trong chuồng thì được đổ thêm 1 lần.', icon: 'M3 14c4 0 9-2 13-8l5 5c-5 6-11 8-16 8zM16 6l5 5M6 14v5' },
  hoi: { color: '#d64f9c', name: 'Ô câu hỏi', desc: 'Chọn câu vừa hoặc khó. Câu vừa đúng được 1 vật phẩm. Câu khó đúng được 2, sai thì ngựa lùi 3 ô.', icon: 'M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .6-1.500 1.300-1.500 2.800M12 19v.01' },
  ruong: { color: '#f2b51d', name: 'Rương vàng', desc: 'Mở ra 2 vật phẩm ngẫu nhiên.', icon: 'M3 11V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v3M3 11h18v9H3zM12 9v5M10 12h4' },
};
export const EVENTS = {
  mua: { color: '#f2b51d', name: 'Mưa vật phẩm', desc: 'Sáu vật phẩm rơi xuống đường cùng lúc. Ai dừng đúng ô thì nhặt được.', icon: 'M6 13a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.500 4.500 0 0 1 1 9M8 16v4M12 15v6M16 16v4' },
  cong: { color: '#8f6bf0', name: 'Cổng dịch chuyển', desc: 'Hai cặp cổng mở ra trên đường. Dừng đúng một cổng thì hiện ra ở cổng cùng màu, có thể tiến hoặc lùi.', icon: 'M12 3a9 6 0 1 0 0 18M12 3a9 6 0 1 1 0 18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' },
  da: { color: '#8b7a66', name: 'Đá lăn', desc: 'Tảng đá sắp lăn qua một góc bàn. Hai vòng nữa, ngựa nào còn ở đoạn đường đó bị đẩy lùi 5 ô.', icon: 'M8 4l8 1 5 6-2 7-8 3-7-4-1-7zM8 4l3 6 10 1M11 10l-1 11' },
  hoang: { color: '#e06a3a', name: 'Ngựa hoang', desc: 'Ngựa hoang chạy quanh bàn, mỗi vòng phóng tới vài ô, trúng ngựa nào thì đá ngựa đó. Dừng đúng ô của nó thì bắt được, nhận 3 vật phẩm.', icon: 'M7 20C7 14 11 13 11 9 7 10 5 12 3 11c1-4 4-7 8-8l1-2 4 3c5 1 6 7 5 16M15 8v.01' },
};
