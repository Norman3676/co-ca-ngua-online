// Danh mục lõi, dùng chung cho máy chủ và giao diện.
// uses: số lần bấm dùng. Không có uses là lõi tự có tác dụng.
export const TIERS = ['Bạc', 'Vàng', 'Kim Cương'];
export const CORES = {
  // Bạc
  afk: { tier: 0, name: 'AFK', desc: 'Cứ 3 lượt liền không đi được con nào, xuất miễn phí 1 ngựa.', icon: 'M5 7h7l-7 9h7M15 4h5l-5 6h5' },
  sau: { tier: 0, name: '666', desc: 'Sau 6 lần đổ không ra 6, lần kế tiếp chắc chắn ra 6.', icon: 'M4 4h16v16H4zM8.5 8v.01M8.5 12v.01M8.5 16v.01M15.5 8v.01M15.5 12v.01M15.5 16v.01' },
  danlac: { tier: 0, name: 'Đạn lạc', desc: 'Được tách số vừa đổ thành 2 nước đi: 5 = 2+3, 3 = 1+2.', icon: 'M4 12h6M10 12l9-6M10 12l9 6M15 5l4 1-1 4M18 14l1 4-4 1' },
  hoitho: { tier: 0, name: 'Hơi thở cuối cùng', desc: 'Ngựa bị đá lùi lại và sống thêm 3 lượt. Đá được ngựa hoặc lên chuồng thì thoát chết.', icon: 'M3 9h11a3 3 0 1 0-3-3M3 13h16a3 3 0 1 1-3 3M3 17h8' },
  cuarong: { tier: 0, name: 'Cửa rộng', desc: 'Đổ 2 hoặc 3 cũng được ra quân.', icon: 'M5 21V5h14v16M2 21h20M9 21V9h6v12' },
  dolai: { tier: 0, name: 'Đổ lại', desc: '3 lần được đổ lại xúc xắc sau khi thấy số.', uses: 3, icon: 'M19 12a7 7 0 1 1-2-5M19 3v5h-5' },
  ghim: { tier: 0, name: 'Ghìm cương', desc: 'Trên đường đua, được chọn đi ít hơn 1 ô.', icon: 'M19 12H6M11 6l-6 6 6 6M21 6v12' },
  // Vàng
  quatroi: { tier: 1, name: 'Quà trời cho', desc: 'Nhận ngay 5 lần đổ liên tiếp trong lượt tới.', icon: 'M4 10h16v11H4zM2 6h20v4H2zM12 6v15M12 6c-6 0-6-5-3-4s3 4 3 4 0-3 3-4 3 4-3 4' },
  capdoi: { tier: 1, name: 'Cặp đôi hoàn hảo', desc: 'Khi 2 ngựa của bạn ở trên cùng một đoạn đường màu, được đi gấp đôi số đổ.', icon: 'M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M13 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 20c0-7 10-7 10 0M14 15c4-1 7 1 7 5' },
  lienket: { tier: 1, name: 'Liên kết tâm linh', desc: 'Nối 1 ngựa địch với 1 ngựa mình: con này đi mấy ô thì con kia đi theo bấy nhiêu, một con chết thì con kia chết theo.', uses: 1, icon: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7' },
  amsat: { tier: 1, name: 'Ám sát', desc: '2 lần, hạ một ngựa địch đứng sát ngựa mình. Dùng ngay khi vừa áp sát, hoặc ở đầu lượt.', uses: 2, icon: 'M20 4L10 14M20 4l-5 1-7 7 4 4 7-7zM6 12l6 6M8 16l-4 4' },
  thaptu: { tier: 1, name: 'Thập tử nhất sinh', desc: 'Mỗi ngựa có thêm 1 mạng: lần đầu bị đá chỉ lùi lại.', icon: 'M12 20C2 13 4 5 9 5c2 0 3 2 3 2s1-2 3-2c5 0 7 8-3 15zM12 10v5M9.5 12.5h5' },
  vongua: { tier: 1, name: 'Vó ngựa hủy diệt', desc: 'Mỗi lần đá được ngựa, tự xuất thêm 1 quân.', icon: 'M7 20C2 12 5 4 12 4s10 8 5 16h-3c4-7 2-12-2-12s-6 5-2 12z' },
  tientri: { tier: 1, name: 'Tiên tri', desc: 'Xuất ngay 2 quân.', icon: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  giachet: { tier: 1, name: 'Giả chết', desc: 'Mỗi ngựa 1 lần: bị đá thì nhảy tới 6 ô, sống thêm 3 lượt, mỗi lượt đổ 2 lần. Đá được ngựa hoặc lên chuồng thì thoát chết.', icon: 'M5 11a7 7 0 1 1 14 0v4l-3 1v4H8v-4l-3-1zM8 10l3 3M11 10l-3 3M13 10l3 3M16 10l-3 3' },
  nhayrao: { tier: 1, name: 'Nhảy rào', desc: 'Ngựa của bạn nhảy qua đầu mọi ngựa khác.', icon: 'M3 16C6 4 18 4 21 16M17 13l4 3 1-5M12 21v-7M9 17h6' },
  nhot: { tier: 1, name: 'Nhót', desc: 'Đổ ra 1 thì được chọn: đi 1 ô, hoặc nhót một phát tới ô viền màu kế tiếp. Có ngựa chắn giữa đường thì không nhót được.', icon: 'M4 20v.01M5 15C6 5 15 4 17 12M13.5 9.5l3.5 3 2.5-4M12 19a5 2.5 0 1 0 10 0a5 2.5 0 1 0-10 0' },
  lanhdia: { tier: 1, name: 'Bành trướng lãnh địa', desc: 'Dùng 1 lần: cả bàn cờ hóa thành lãnh địa của bạn trong 5 lượt. Đổ ra 1 hoặc 6 thì được xuất quân ở cổng của bất kỳ chuồng nào.', uses: 1, icon: 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 6V2M12 22v-4M6 12H2M22 12h-4M10 4l2-2 2 2M10 20l2 2 2-2M4 10l-2 2 2 2M20 10l2 2-2 2M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4' },
  // Kim Cương
  huydiet: { tier: 2, name: 'Hủy diệt đấu trường', desc: 'Dùng 1 lần: mọi ngựa trên đường đua về chuồng, kể cả của bạn, rồi bạn xuất ngay 1 quân. Ngựa đã lên bậc thì an toàn.', uses: 1, icon: 'M12 2l2 6 6-3-3 6 6 2-6 2 2 6-6-3-3 5-1-6-7 1 5-5-5-4 7 0z' },
  random: { tier: 2, name: 'Random', desc: '2 lần, đổ một số từ 1 đến 48 rồi chọn ngựa đi bấy nhiêu ô, bay qua mọi vật cản. Sau đó vẫn được đổ tiếp.', uses: 2, icon: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 18v.01M3 3h18v18H3z' },
  xoaybai: { tier: 2, name: 'Xoay bài tự động', desc: 'Dùng 1 lần: đổi màu cờ với một đối thủ, bạn tiếp quản toàn bộ ngựa của họ và ngược lại.', uses: 1, icon: 'M4 9h14M14 4l5 5-5 5M20 16H6M10 11l-5 5 5 5' },
  phanthan: { tier: 2, name: 'Ảnh phân thân', desc: 'Một ngựa của bạn hóa thành 3 và tráo chỗ, chỉ bạn biết con thật. Phân thân đá trúng, bị đá hoặc tới cửa chuồng thì tan biến và tặng bạn 1 lần đổ.', icon: 'M9 20V9a3 3 0 0 1 6 0v11zM3 18v-7a2 2 0 0 1 3-2M21 18v-7a2 2 0 0 0-3-2' },
  than: { tier: 2, name: 'Xúc xắc thần', desc: '6 lần được tự chọn số thay vì đổ.', uses: 6, icon: 'M4 8l8-5 8 5v8l-8 5-8-5zM4 8l8 5 8-5M12 13v8' },
  song: { tier: 2, name: 'Song xúc xắc', desc: '20 lần đổ tới, đổ 2 viên và chọn 1 số để đi. Ra số được đổ thêm thì chỉ viên đó được đổ lại.', uses: 20, icon: 'M3 9h10v10H3zM11 9V5h10v10h-8M8 14v.01M17 10v.01' },
  giapvang: { tier: 2, name: 'Giáp vàng', desc: 'Chặn 5 cú đá: ngựa không về chuồng, chỉ lùi lại khoảng 6 ô.', uses: 5, icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8.5 12l2.5 3 5-6' },
};
