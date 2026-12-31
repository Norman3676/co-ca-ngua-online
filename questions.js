// Ngân hàng câu hỏi đố vui. Để ở ngoài thư mục public nên trình duyệt không tải được: đáp án chỉ máy chủ biết.
// Mỗi câu: [câu tiếng Việt, câu tiếng Anh, lựa chọn tiếng Việt, lựa chọn tiếng Anh (bỏ trống nếu giống)]. Lựa chọn đầu tiên luôn là đáp án đúng, lúc hỏi mới xáo.
// Kiến thức chung ở tầm sinh viên đại học: VUA là kiến thức nền của nhiều ngành, KHO đi sâu hơn.
const KT_VUA = [
  // Vật lý, thiên văn
  ['Đại lượng nào là đại lượng vectơ?', 'Which of these is a vector quantity?', ['Động lượng', 'Động năng', 'Nhiệt độ', 'Công'], ['Momentum', 'Kinetic energy', 'Temperature', 'Work']],
  ['Đơn vị SI của điện dung là gì?', 'What is the SI unit of capacitance?', ['Fara', 'Henry', 'Tesla', 'Weber'], ['Farad', 'Henry', 'Tesla', 'Weber']],
  ['Entropy của một hệ cô lập thay đổi thế nào theo thời gian?', 'How does the entropy of an isolated system change over time?', ['Không bao giờ giảm', 'Không bao giờ tăng', 'Luôn bằng 0', 'Dao động tuần hoàn'], ['It never decreases', 'It never increases', 'It is always 0', 'It oscillates']],
  ['Theo Heisenberg, không thể đồng thời biết chính xác vị trí và đại lượng nào của hạt?', 'By Heisenberg, a particle\'s position and which other quantity cannot both be known exactly?', ['Động lượng', 'Khối lượng', 'Điện tích', 'Spin'], ['Momentum', 'Mass', 'Charge', 'Spin']],
  ['Năng lượng của photon tỉ lệ thuận với đại lượng nào?', 'The energy of a photon is proportional to its what?', ['Tần số', 'Bước sóng', 'Biên độ', 'Tốc độ'], ['Frequency', 'Wavelength', 'Amplitude', 'Speed']],
  ['Sau 3 chu kỳ bán rã, còn lại bao nhiêu phần chất phóng xạ ban đầu?', 'After 3 half-lives, what fraction of a radioactive sample remains?', ['1/8', '1/3', '1/6', '1/9']],
  ['Phương trình nào mô tả hàm sóng của hệ lượng tử biến đổi theo thời gian?', 'Which equation describes how a quantum wave function evolves in time?', ['Schrödinger', 'Bernoulli', 'Navier–Stokes', 'Maxwell']],
  ['Theo Bernoulli, dòng khí chảy nhanh hơn thì áp suất tĩnh thế nào?', 'By Bernoulli, what happens to static pressure when a flow speeds up?', ['Giảm', 'Tăng', 'Không đổi', 'Bằng 0'], ['It drops', 'It rises', 'It stays the same', 'It becomes 0']],
  ['Suất điện động cảm ứng tỉ lệ với tốc độ biến thiên của đại lượng nào?', 'Induced EMF is proportional to the rate of change of what?', ['Từ thông', 'Điện trở', 'Điện tích', 'Nhiệt độ'], ['Magnetic flux', 'Resistance', 'Charge', 'Temperature']],
  ['Số Mach so sánh vận tốc của vật với vận tốc nào?', 'The Mach number compares an object\'s speed with the speed of what?', ['Âm thanh', 'Ánh sáng', 'Gió', 'Tự quay của Trái Đất'], ['Sound', 'Light', 'Wind', 'Earth\'s rotation']],
  ['Vũ trụ có tuổi khoảng bao nhiêu?', 'About how old is the universe?', ['13,8 tỉ năm', '4,5 tỉ năm', '138 tỉ năm', '1,38 tỉ năm'], ['13.8 billion years', '4.5 billion years', '138 billion years', '1.38 billion years']],
  ['Quỹ đạo của các hành tinh quanh Mặt Trời có hình gì?', 'What shape are planetary orbits around the Sun?', ['Elip', 'Tròn đều', 'Parabol', 'Hypebol'], ['Ellipse', 'Perfect circle', 'Parabola', 'Hyperbola']],
  ['Hành tinh nào có bề mặt nóng nhất hệ Mặt Trời?', 'Which planet has the hottest surface in the Solar System?', ['Sao Kim', 'Sao Thủy', 'Sao Hỏa', 'Sao Mộc'], ['Venus', 'Mercury', 'Mars', 'Jupiter']],
  ['Ranh giới mà từ bên trong không gì thoát khỏi lỗ đen gọi là gì?', 'What is the boundary beyond which nothing escapes a black hole?', ['Chân trời sự kiện', 'Đĩa bồi tụ', 'Điểm kỳ dị', 'Vành nhật hoa'], ['Event horizon', 'Accretion disk', 'Singularity', 'Corona']],
  // Hóa học
  ['Dung dịch pH 3 có nồng độ H⁺ gấp mấy lần dung dịch pH 5?', 'How many times more H⁺ does a pH 3 solution have than a pH 5 one?', ['100', '2', '20', '1000']],
  ['Nguyên tố nào có độ âm điện lớn nhất?', 'Which element is the most electronegative?', ['Flo', 'Oxy', 'Clo', 'Nitơ'], ['Fluorine', 'Oxygen', 'Chlorine', 'Nitrogen']],
  ['Các phân tử nước hút nhau chủ yếu bằng liên kết nào?', 'Water molecules attract each other mainly through which bonds?', ['Liên kết hydro', 'Liên kết ion', 'Liên kết kim loại', 'Liên kết cộng hóa trị'], ['Hydrogen bonds', 'Ionic bonds', 'Metallic bonds', 'Covalent bonds']],
  ['Chất xúc tác làm phản ứng nhanh hơn nhờ giảm cái gì?', 'A catalyst speeds up a reaction by lowering what?', ['Năng lượng hoạt hóa', 'Nhiệt phản ứng', 'Hằng số cân bằng', 'Khối lượng chất phản ứng'], ['Activation energy', 'Heat of reaction', 'Equilibrium constant', 'Mass of reactants']],
  ['Các đồng vị của một nguyên tố khác nhau ở số hạt nào?', 'Isotopes of an element differ in the number of what?', ['Neutron', 'Proton', 'Electron', 'Positron']],
  ['Nguyên lý Le Chatelier nói về điều gì?', 'What does Le Chatelier\'s principle describe?', ['Chuyển dịch cân bằng hóa học', 'Tốc độ khuếch tán khí', 'Cấu hình electron', 'Phân rã phóng xạ'], ['Shifts in chemical equilibrium', 'Rate of gas diffusion', 'Electron configuration', 'Radioactive decay']],
  ['Thép và gang khác nhau chủ yếu ở hàm lượng chất nào?', 'Steel and cast iron differ mainly in their content of what?', ['Cacbon', 'Đồng', 'Lưu huỳnh', 'Niken'], ['Carbon', 'Copper', 'Sulfur', 'Nickel']],
  ['Quy trình Haber–Bosch dùng để sản xuất chất gì?', 'What does the Haber–Bosch process produce?', ['Amoniac', 'Axit sunfuric', 'Nhôm', 'Etanol'], ['Ammonia', 'Sulfuric acid', 'Aluminium', 'Ethanol']],
  // Sinh học, y học
  ['Bào quan nào tạo ra phần lớn ATP của tế bào người?', 'Which organelle makes most of a human cell\'s ATP?', ['Ti thể', 'Ribosome', 'Bộ máy Golgi', 'Lysosome'], ['Mitochondrion', 'Ribosome', 'Golgi apparatus', 'Lysosome']],
  ['Quá trình tổng hợp mRNA từ khuôn DNA gọi là gì?', 'What is making mRNA from a DNA template called?', ['Phiên mã', 'Dịch mã', 'Nhân đôi', 'Đột biến'], ['Transcription', 'Translation', 'Replication', 'Mutation']],
  ['Base nào có trong RNA nhưng không có trong DNA?', 'Which base is found in RNA but not in DNA?', ['Uracil', 'Thymine', 'Guanine', 'Cytosine']],
  ['Công nghệ CRISPR-Cas9 dùng để làm gì?', 'What is CRISPR-Cas9 used for?', ['Chỉnh sửa gen', 'Chụp ảnh não', 'Lọc máu', 'Đo huyết áp'], ['Editing genes', 'Imaging the brain', 'Filtering blood', 'Measuring blood pressure']],
  ['Phần nào của não giữ thăng bằng và phối hợp vận động?', 'Which part of the brain handles balance and coordination?', ['Tiểu não', 'Thùy trán', 'Đồi thị', 'Hồi hải mã'], ['Cerebellum', 'Frontal lobe', 'Thalamus', 'Hippocampus']],
  ['Vitamin nào cần cho quá trình đông máu?', 'Which vitamin is needed for blood clotting?', ['Vitamin K', 'Vitamin C', 'Vitamin D', 'Vitamin B12']],
  ['Bệnh scorbut do thiếu vitamin nào?', 'Scurvy is caused by a lack of which vitamin?', ['Vitamin C', 'Vitamin A', 'Vitamin D', 'Vitamin K']],
  ['Vắc-xin đầu tiên, của Edward Jenner, phòng bệnh gì?', 'Edward Jenner\'s first vaccine protected against which disease?', ['Đậu mùa', 'Bại liệt', 'Lao', 'Sởi'], ['Smallpox', 'Polio', 'Tuberculosis', 'Measles']],
  ['Ai phát hiện ra penicillin?', 'Who discovered penicillin?', ['Alexander Fleming', 'Louis Pasteur', 'Robert Koch', 'Gregor Mendel']],
  ['Sinh vật nào có tế bào nhân sơ?', 'Which organism has prokaryotic cells?', ['Vi khuẩn', 'Nấm men', 'Tảo lục', 'Trùng roi'], ['Bacteria', 'Yeast', 'Green algae', 'Euglena']],
  // Toán, thống kê
  ['Đạo hàm của ln x là gì?', 'What is the derivative of ln x?', ['1/x', 'eˣ', 'x ln x', '−1/x²']],
  ['Khi n → ∞, (1 + 1/n)ⁿ tiến tới giá trị nào?', 'As n → ∞, (1 + 1/n)ⁿ approaches what?', ['e', '1', 'π', '∞']],
  ['Giới hạn của sin x / x khi x → 0 bằng bao nhiêu?', 'What is the limit of sin x / x as x → 0?', ['1', '0', '∞', 'π']],
  ['Ma trận vuông khả nghịch khi và chỉ khi định thức của nó thế nào?', 'A square matrix is invertible if and only if its determinant is what?', ['Khác 0', 'Bằng 1', 'Lớn hơn 0', 'Bằng 0'], ['Not 0', 'Equal to 1', 'Greater than 0', 'Equal to 0']],
  ['Tung hai xúc xắc cân đối, xác suất tổng bằng 7 là bao nhiêu?', 'Rolling two fair dice, what is the probability of a total of 7?', ['1/6', '1/7', '1/12', '7/36']],
  ['Trong phân phối chuẩn, khoảng bao nhiêu dữ liệu nằm trong ±1 độ lệch chuẩn?', 'In a normal distribution, about how much data lies within ±1 standard deviation?', ['68%', '50%', '95%', '99,7%'], ['68%', '50%', '95%', '99.7%']],
  ['Định lý Bayes dùng để tính loại xác suất nào?', 'Bayes\' theorem is used to compute which kind of probability?', ['Có điều kiện', 'Đều', 'Hình học', 'Tích lũy'], ['Conditional', 'Uniform', 'Geometric', 'Cumulative']],
  ['log₂ 4096 bằng bao nhiêu?', 'What is log₂ 4096?', ['12', '10', '11', '14']],
  ['Diện tích mặt cầu bán kính r là bao nhiêu?', 'What is the surface area of a sphere of radius r?', ['4πr²', '2πr²', 'πr²', '4/3 πr³']],
  ['Hai biến tương quan mạnh với nhau thì chưa thể kết luận điều gì?', 'Two variables are strongly correlated. What can you NOT conclude from that alone?', ['Biến này gây ra biến kia', 'Chúng biến thiên cùng nhau', 'Hệ số tương quan khác 0', 'Biết biến này giúp đoán biến kia'], ['One causes the other', 'They vary together', 'The correlation is not 0', 'One helps predict the other']],
  // Tin học, kỹ thuật
  ['Tìm kiếm nhị phân trên mảng đã sắp xếp có độ phức tạp bao nhiêu?', 'What is the time complexity of binary search on a sorted array?', ['O(log n)', 'O(n)', 'O(1)', 'O(n log n)']],
  ['Cấu trúc dữ liệu nào hoạt động theo kiểu vào sau ra trước?', 'Which data structure is last in, first out?', ['Ngăn xếp', 'Hàng đợi', 'Đồ thị', 'Bảng băm'], ['Stack', 'Queue', 'Graph', 'Hash table']],
  ['Số thập lục phân FF bằng bao nhiêu trong hệ thập phân?', 'What is hexadecimal FF in decimal?', ['255', '256', '225', '1515']],
  ['Giao thức nào đảm bảo dữ liệu tới đủ và đúng thứ tự?', 'Which protocol guarantees complete, in-order delivery?', ['TCP', 'UDP', 'IP', 'ICMP']],
  ['Cổng logic nào cho ra 1 chỉ khi hai đầu vào khác nhau?', 'Which logic gate outputs 1 only when its two inputs differ?', ['XOR', 'AND', 'NOR', 'NAND']],
  ['Linh kiện nào chủ yếu cho dòng điện đi theo một chiều?', 'Which component mainly lets current flow in one direction?', ['Điốt', 'Tụ điện', 'Cuộn cảm', 'Điện trở'], ['Diode', 'Capacitor', 'Inductor', 'Resistor']],
  ['Định luật Moore nói số bóng bán dẫn trên chip tăng gấp đôi sau khoảng bao lâu?', 'Moore\'s law says transistors on a chip double about every how long?', ['2 năm', '6 tháng', '5 năm', '10 năm'], ['2 years', '6 months', '5 years', '10 years']],
  ['Vật liệu bị nứt gãy sau rất nhiều lần chịu tải lặp lại gọi là hiện tượng gì?', 'Failure of a material after many repeated loads is called what?', ['Mỏi', 'Chảy dẻo', 'Ăn mòn', 'Giãn nở nhiệt'], ['Fatigue', 'Yielding', 'Corrosion', 'Thermal expansion']],
  ['Ai tạo ra nhân hệ điều hành Linux?', 'Who created the Linux kernel?', ['Linus Torvalds', 'Dennis Ritchie', 'Bill Gates', 'Tim Berners-Lee']],
  // Kinh tế
  ['Chi phí cơ hội là gì?', 'What is opportunity cost?', ['Giá trị của lựa chọn tốt nhất bị bỏ qua', 'Tiền đã chi không lấy lại được', 'Chi phí quảng cáo', 'Lãi suất vay vốn'], ['Value of the best option given up', 'Money spent and not recoverable', 'Advertising cost', 'Interest on loans']],
  ['Hệ số Gini đo điều gì?', 'What does the Gini coefficient measure?', ['Bất bình đẳng thu nhập', 'Tốc độ lạm phát', 'Nợ công', 'Năng suất lao động'], ['Income inequality', 'Inflation rate', 'Public debt', 'Labor productivity']],
  ['Hình ảnh "bàn tay vô hình" của thị trường gắn với nhà kinh tế nào?', 'The market\'s "invisible hand" is associated with which economist?', ['Adam Smith', 'Karl Marx', 'John Maynard Keynes', 'Milton Friedman']],
  ['Trong kế toán: Tài sản = Nợ phải trả + ?', 'In accounting: Assets = Liabilities + ?', ['Vốn chủ sở hữu', 'Doanh thu', 'Lợi nhuận gộp', 'Chi phí'], ['Equity', 'Revenue', 'Gross profit', 'Expenses']],
  ['Cơ quan nào thường điều hành chính sách tiền tệ của một nước?', 'Who usually runs a country\'s monetary policy?', ['Ngân hàng trung ương', 'Bộ Tài chính', 'Quốc hội', 'Sở giao dịch chứng khoán'], ['The central bank', 'The finance ministry', 'Parliament', 'The stock exchange']],
  // Lịch sử, địa lý
  ['Chính sách Đổi Mới của Việt Nam được khởi xướng năm nào?', 'In which year did Vietnam launch the Doi Moi reforms?', ['1986', '1975', '1991', '1995']],
  ['Hiệp định Paris về Việt Nam được ký năm nào?', 'In which year were the Paris Peace Accords on Vietnam signed?', ['1973', '1954', '1968', '1975']],
  ['Việt Nam gia nhập ASEAN năm nào?', 'In which year did Vietnam join ASEAN?', ['1995', '1967', '1986', '2007']],
  ['Vị vua cuối cùng của triều Nguyễn là ai?', 'Who was the last emperor of the Nguyen dynasty?', ['Bảo Đại', 'Khải Định', 'Duy Tân', 'Hàm Nghi'], ['Bao Dai', 'Khai Dinh', 'Duy Tan', 'Ham Nghi']],
  ['Ai soạn Bình Ngô đại cáo?', 'Who wrote Binh Ngo dai cao, the 1428 proclamation of victory?', ['Nguyễn Trãi', 'Lê Lợi', 'Trần Quốc Tuấn', 'Lý Thường Kiệt'], ['Nguyen Trai', 'Le Loi', 'Tran Quoc Tuan', 'Ly Thuong Kiet']],
  ['Bức tường Berlin sụp đổ năm nào?', 'In which year did the Berlin Wall fall?', ['1989', '1991', '1985', '1979']],
  ['Vụ ám sát châm ngòi Thế chiến thứ nhất xảy ra ở thành phố nào?', 'The assassination that triggered World War I happened in which city?', ['Sarajevo', 'Vienna', 'Berlin', 'Budapest']],
  ['Kế hoạch Marshall nhằm mục đích gì?', 'What was the Marshall Plan for?', ['Tái thiết Tây Âu', 'Đưa người lên Mặt Trăng', 'Chia đôi nước Đức', 'Thành lập NATO'], ['Rebuilding Western Europe', 'Landing on the Moon', 'Dividing Germany', 'Founding NATO']],
  ['Cách mạng công nghiệp lần thứ nhất bắt đầu ở nước nào?', 'Where did the First Industrial Revolution begin?', ['Anh', 'Pháp', 'Đức', 'Mỹ'], ['Britain', 'France', 'Germany', 'United States']],
  ['Thủ đô của Thổ Nhĩ Kỳ là thành phố nào?', 'What is the capital of Turkey?', ['Ankara', 'Istanbul', 'Izmir', 'Antalya']],
  ['Thủ đô của New Zealand là thành phố nào?', 'What is the capital of New Zealand?', ['Wellington', 'Auckland', 'Christchurch', 'Hamilton']],
  ['Hồ nào sâu nhất thế giới?', 'What is the deepest lake in the world?', ['Baikal', 'Tanganyika', 'Superior', 'Victoria']],
  ['Dãy núi nào dài nhất trên đất liền?', 'What is the longest mountain range on land?', ['Andes', 'Himalaya', 'Rocky', 'Alps']],
  ['Tầng ozone chủ yếu nằm ở tầng khí quyển nào?', 'The ozone layer is mainly in which part of the atmosphere?', ['Tầng bình lưu', 'Tầng đối lưu', 'Tầng trung lưu', 'Tầng nhiệt'], ['Stratosphere', 'Troposphere', 'Mesosphere', 'Thermosphere']],
  ['Dòng hải lưu ấm nào giúp Tây Âu ôn hòa hơn?', 'Which warm current keeps Western Europe milder?', ['Gulf Stream', 'Humboldt', 'California', 'Benguela']],
  // Văn học, triết học, xã hội
  ['"Tôi tư duy, nên tôi tồn tại" là câu của ai?', 'Who said "I think, therefore I am"?', ['René Descartes', 'Immanuel Kant', 'Plato', 'Friedrich Nietzsche']],
  ['Ai viết đối thoại "Cộng hòa"?', 'Who wrote the dialogue "The Republic"?', ['Plato', 'Aristotle', 'Homer', 'Cicero']],
  ['Tiểu thuyết "Số đỏ" là của nhà văn nào?', 'Who wrote the Vietnamese satirical novel "So do" (Dumb Luck)?', ['Vũ Trọng Phụng', 'Nam Cao', 'Ngô Tất Tố', 'Nguyễn Công Hoan'], ['Vu Trong Phung', 'Nam Cao', 'Ngo Tat To', 'Nguyen Cong Hoan']],
  ['"Đoạn trường tân thanh" là tên khác của tác phẩm nào?', '"Doan truong tan thanh" is another name for which work?', ['Truyện Kiều', 'Chinh phụ ngâm', 'Lục Vân Tiên', 'Cung oán ngâm khúc'], ['The Tale of Kieu', 'Chinh phu ngam', 'Luc Van Tien', 'Cung oan ngam khuc']],
  ['Ai viết "Chiến tranh và hòa bình"?', 'Who wrote "War and Peace"?', ['Lev Tolstoy', 'Fyodor Dostoevsky', 'Anton Chekhov', 'Maxim Gorky']],
  ['Ai vẽ bức "Guernica"?', 'Who painted "Guernica"?', ['Pablo Picasso', 'Salvador Dalí', 'Joan Miró', 'Francisco Goya']],
  ['Tháp nhu cầu 5 tầng là mô hình của ai?', 'Whose model is the hierarchy of needs?', ['Abraham Maslow', 'Sigmund Freud', 'Carl Jung', 'Ivan Pavlov']],
  ['Thí nghiệm con chó tiết nước bọt khi nghe tiếng chuông nói về điều gì?', 'Dogs salivating at the sound of a bell demonstrate what?', ['Phản xạ có điều kiện', 'Trí nhớ dài hạn', 'Bản năng sinh tồn', 'Hiệu ứng giả dược'], ['Classical conditioning', 'Long-term memory', 'Survival instinct', 'The placebo effect']],
  ['Hội đồng Bảo an Liên Hợp Quốc có mấy thành viên thường trực?', 'How many permanent members does the UN Security Council have?', ['5', '10', '15', '7']],
  ['Hiến pháp hiện hành của Việt Nam được thông qua năm nào?', 'Vietnam\'s current constitution was adopted in which year?', ['2013', '1992', '1980', '2001']],
];
const KT_KHO = [
  // Vật lý, thiên văn
  ['Hiện tượng nào chứng tỏ ánh sáng là sóng ngang?', 'Which phenomenon shows that light is a transverse wave?', ['Phân cực', 'Giao thoa', 'Nhiễu xạ', 'Tán sắc'], ['Polarization', 'Interference', 'Diffraction', 'Dispersion']],
  ['Hạt nào truyền tương tác mạnh giữa các quark?', 'Which particle carries the strong force between quarks?', ['Gluon', 'Photon', 'Boson W', 'Neutrino'], ['Gluon', 'Photon', 'W boson', 'Neutrino']],
  ['Proton được cấu tạo từ những quark nào?', 'Which quarks make up a proton?', ['Hai up, một down', 'Một up, hai down', 'Ba up', 'Ba down'], ['Two up, one down', 'One up, two down', 'Three up', 'Three down']],
  ['Số Reynolds là tỉ số giữa lực quán tính và lực nào?', 'The Reynolds number is the ratio of inertial forces to which forces?', ['Lực nhớt', 'Trọng lực', 'Lực đàn hồi', 'Sức căng bề mặt'], ['Viscous', 'Gravitational', 'Elastic', 'Surface tension']],
  ['Phương trình Navier–Stokes mô tả điều gì?', 'What do the Navier–Stokes equations describe?', ['Chuyển động của chất lưu nhớt', 'Truyền sóng điện từ', 'Độ cong không-thời gian', 'Phân rã hạt nhân'], ['Motion of viscous fluids', 'Electromagnetic waves', 'Curvature of spacetime', 'Nuclear decay']],
  ['Mạch RLC nối tiếp khi cộng hưởng có tổng trở bằng gì?', 'At resonance, the impedance of a series RLC circuit equals what?', ['R', '0', 'Vô cùng lớn', 'ωL'], ['R', '0', 'Infinity', 'ωL']],
  ['Einstein nhận giải Nobel nhờ giải thích hiện tượng nào?', 'Einstein\'s Nobel Prize was awarded for explaining what?', ['Hiệu ứng quang điện', 'Thuyết tương đối rộng', 'Chuyển động Brown', 'Sóng hấp dẫn'], ['The photoelectric effect', 'General relativity', 'Brownian motion', 'Gravitational waves']],
  ['Hạt không có spin bán nguyên, nhiều hạt ở chung một trạng thái được, gọi là gì?', 'Particles with integer spin that can share the same state are called what?', ['Boson', 'Fermion', 'Lepton', 'Quark']],
  ['Bức xạ nền vũ trụ ngày nay có nhiệt độ khoảng bao nhiêu?', 'What is the temperature of the cosmic microwave background today?', ['2,7 K', '27 K', '273 K', '0 K'], ['2.7 K', '27 K', '273 K', '0 K']],
  ['Kính viễn vọng James Webb quan sát chủ yếu ở dải nào?', 'In which band does the James Webb telescope mainly observe?', ['Hồng ngoại', 'Tia X', 'Sóng vô tuyến', 'Tia gamma'], ['Infrared', 'X-rays', 'Radio', 'Gamma rays']],
  ['Khối lượng tối đa của sao lùn trắng gọi là giới hạn gì?', 'The maximum mass of a white dwarf is called which limit?', ['Chandrasekhar', 'Roche', 'Schwarzschild', 'Hubble']],
  // Hóa học
  ['Số oxi hóa của mangan trong KMnO₄ là bao nhiêu?', 'What is the oxidation state of manganese in KMnO₄?', ['+7', '+2', '+4', '+6']],
  ['Nguyên tử cacbon trong benzen lai hóa kiểu gì?', 'What is the hybridization of the carbon atoms in benzene?', ['sp²', 'sp³', 'sp', 'sp³d']],
  ['Nước cường toan là hỗn hợp của axit nitric và axit nào?', 'Aqua regia is a mixture of nitric acid and which other acid?', ['Clohydric', 'Sunfuric', 'Photphoric', 'Axetic'], ['Hydrochloric', 'Sulfuric', 'Phosphoric', 'Acetic']],
  ['Phản ứng bậc một có chu kỳ bán hủy phụ thuộc nồng độ đầu thế nào?', 'How does the half-life of a first-order reaction depend on initial concentration?', ['Không phụ thuộc', 'Tỉ lệ thuận', 'Tỉ lệ nghịch', 'Tỉ lệ với bình phương'], ['It does not', 'Proportionally', 'Inversely', 'With its square']],
  ['Năng lượng tự do Gibbs của phản ứng tự xảy ra ở nhiệt độ, áp suất không đổi thế nào?', 'For a spontaneous reaction at constant T and P, ΔG is what?', ['Âm', 'Dương', 'Bằng 0', 'Vô cùng lớn'], ['Negative', 'Positive', 'Zero', 'Infinite']],
  ['Hai đồng phân là ảnh gương không chồng khít lên nhau gọi là gì?', 'Non-superimposable mirror-image isomers are called what?', ['Đồng phân đối quang', 'Đồng phân cis-trans', 'Đồng vị', 'Dạng thù hình'], ['Enantiomers', 'Cis-trans isomers', 'Isotopes', 'Allotropes']],
  // Sinh học, y học
  ['Enzyme nào nối các đoạn Okazaki?', 'Which enzyme joins Okazaki fragments?', ['DNA ligase', 'Helicase', 'Primase', 'RNA polymerase']],
  ['Chu trình Calvin diễn ra ở đâu?', 'Where does the Calvin cycle take place?', ['Chất nền lục lạp', 'Màng thylakoid', 'Chất nền ti thể', 'Nhân tế bào'], ['Chloroplast stroma', 'Thylakoid membrane', 'Mitochondrial matrix', 'Cell nucleus']],
  ['Insulin do tế bào nào tiết ra?', 'Which cells secrete insulin?', ['Tế bào beta của tuyến tụy', 'Tế bào alpha của tuyến tụy', 'Tế bào gan', 'Tế bào tuyến giáp'], ['Pancreatic beta cells', 'Pancreatic alpha cells', 'Liver cells', 'Thyroid cells']],
  ['HIV tấn công chủ yếu loại tế bào nào?', 'Which cells does HIV mainly attack?', ['Lympho T CD4', 'Hồng cầu', 'Tiểu cầu', 'Tế bào thần kinh'], ['CD4 T cells', 'Red blood cells', 'Platelets', 'Neurons']],
  ['Kháng thể được tiết ra bởi tế bào nào?', 'Which cells secrete antibodies?', ['Tương bào', 'Đại thực bào', 'Tế bào mast', 'Hồng cầu'], ['Plasma cells', 'Macrophages', 'Mast cells', 'Red blood cells']],
  ['Cân bằng Hardy–Weinberg nói về điều gì?', 'What does the Hardy–Weinberg principle describe?', ['Tần số alen trong quần thể', 'Tốc độ phản ứng enzyme', 'Nồng độ ion qua màng', 'Chuỗi thức ăn'], ['Allele frequencies in a population', 'Enzyme reaction rates', 'Ion levels across a membrane', 'Food chains']],
  ['Xương nhỏ nhất cơ thể người nằm ở đâu?', 'Where is the smallest bone in the human body?', ['Tai giữa', 'Ngón út', 'Mũi', 'Cổ tay'], ['Middle ear', 'Little finger', 'Nose', 'Wrist']],
  ['Bệnh hồng cầu hình liềm do đột biến gen quy định protein nào?', 'Sickle cell disease comes from a mutation in the gene for which protein?', ['Hemoglobin', 'Insulin', 'Collagen', 'Keratin']],
  ['Bộ ba mở đầu dịch mã phổ biến nhất trên mRNA là gì?', 'What is the most common start codon on mRNA?', ['AUG', 'UAA', 'UGA', 'GGC']],
  // Toán, thống kê
  ['Tổng các trị riêng của một ma trận vuông bằng gì?', 'The sum of the eigenvalues of a square matrix equals its what?', ['Vết', 'Định thức', 'Hạng', 'Chuẩn'], ['Trace', 'Determinant', 'Rank', 'Norm']],
  ['Chuỗi 1 + 1/2 + 1/3 + 1/4 + … có tính chất gì?', 'The series 1 + 1/2 + 1/3 + 1/4 + … does what?', ['Phân kỳ', 'Hội tụ về 2', 'Hội tụ về e', 'Hội tụ về π²/6'], ['Diverges', 'Converges to 2', 'Converges to e', 'Converges to π²/6']],
  ['i²⁰²³ bằng bao nhiêu?', 'What is i²⁰²³?', ['−i', 'i', '1', '−1']],
  ['Đạo hàm của xˣ (x > 0) là gì?', 'What is the derivative of xˣ (x > 0)?', ['xˣ(ln x + 1)', 'x·xˣ⁻¹', 'xˣ ln x', 'xˣ']],
  ['Tích phân của 1/(1 + x²) từ 0 đến 1 bằng bao nhiêu?', 'What is the integral of 1/(1 + x²) from 0 to 1?', ['π/4', 'π/2', 'ln 2', '1']],
  ['Ai chứng minh định lý lớn Fermat?', 'Who proved Fermat\'s Last Theorem?', ['Andrew Wiles', 'Leonhard Euler', 'Grigori Perelman', 'Carl Friedrich Gauss']],
  ['Grigori Perelman chứng minh giả thuyết nào?', 'Which conjecture did Grigori Perelman prove?', ['Poincaré', 'Riemann', 'Goldbach', 'Hodge']],
  ['Nhóm có phép toán giao hoán gọi là nhóm gì?', 'A group whose operation is commutative is called what?', ['Nhóm Abel', 'Nhóm Lie', 'Nhóm Galois', 'Nhóm đơn'], ['Abelian', 'Lie', 'Galois', 'Simple']],
  ['Sai lầm loại I trong kiểm định thống kê là gì?', 'What is a Type I error in hypothesis testing?', ['Bác bỏ giả thuyết không khi nó đúng', 'Giữ giả thuyết không khi nó sai', 'Chọn mẫu quá nhỏ', 'Tính sai trung bình'], ['Rejecting a true null hypothesis', 'Keeping a false null hypothesis', 'Using too small a sample', 'Miscalculating the mean']],
  ['Có bao nhiêu cách chọn 3 người từ 10 người?', 'In how many ways can you choose 3 people from 10?', ['120', '720', '30', '210']],
  ['Phương sai của tổng hai biến ngẫu nhiên độc lập X, Y là gì?', 'What is the variance of the sum of independent X and Y?', ['Var X + Var Y', 'Var X · Var Y', '(Var X + Var Y)²', '√(Var X + Var Y)']],
  // Tin học, kỹ thuật
  ['Trường hợp xấu nhất của quicksort cơ bản là bao nhiêu?', 'What is the worst case of basic quicksort?', ['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)']],
  ['Độ an toàn của RSA dựa vào độ khó của bài toán nào?', 'RSA relies on the difficulty of which problem?', ['Phân tích số lớn ra thừa số nguyên tố', 'Sắp xếp dãy số', 'Tìm đường đi ngắn nhất', 'Nén dữ liệu'], ['Factoring large numbers', 'Sorting numbers', 'Finding shortest paths', 'Compressing data']],
  ['Thuật toán Dijkstra có thể sai khi đồ thị có gì?', 'Dijkstra\'s algorithm can fail when a graph has what?', ['Cạnh trọng số âm', 'Chu trình', 'Quá 100 đỉnh', 'Cạnh có hướng'], ['Negative edge weights', 'Cycles', 'Over 100 vertices', 'Directed edges']],
  ['Chữ I trong ACID của cơ sở dữ liệu là gì?', 'What does the I in database ACID stand for?', ['Isolation', 'Integrity', 'Indexing', 'Iteration']],
  ['Số nguyên bù hai 8 bit nhỏ nhất là bao nhiêu?', 'What is the smallest 8-bit two\'s complement integer?', ['−128', '−127', '−255', '−256']],
  ['Bài toán dừng có tính chất gì, theo Alan Turing?', 'What did Alan Turing show about the halting problem?', ['Không giải được bằng thuật toán tổng quát', 'Giải được trong thời gian đa thức', 'Thuộc lớp P', 'Chỉ giải được bằng máy lượng tử'], ['No general algorithm solves it', 'It is solvable in polynomial time', 'It is in class P', 'Only quantum computers solve it']],
  ['Kiến trúc Transformer trong AI dựa trên cơ chế chính nào?', 'The Transformer architecture in AI is built mainly on which mechanism?', ['Chú ý (attention)', 'Tích chập', 'Hồi quy tuyến tính', 'Cây quyết định'], ['Attention', 'Convolution', 'Linear regression', 'Decision trees']],
  ['Động cơ tuabin khí hoạt động theo chu trình nào?', 'Gas turbine engines run on which cycle?', ['Brayton', 'Otto', 'Diesel', 'Rankine']],
  ['Bộ phận nào điều khiển máy bay liệng quanh trục dọc?', 'Which control surface rolls an aircraft about its longitudinal axis?', ['Cánh liệng', 'Bánh lái hướng', 'Bánh lái độ cao', 'Cánh tà'], ['Ailerons', 'Rudder', 'Elevator', 'Flaps']],
  ['Góc tấn vượt quá giá trị tới hạn thì cánh máy bay bị gì?', 'What happens when a wing exceeds its critical angle of attack?', ['Thất tốc', 'Tăng lực nâng mãi', 'Vượt tường âm', 'Giảm lực cản'], ['It stalls', 'Lift keeps rising', 'It breaks the sound barrier', 'Drag falls']],
  ['Động cơ nhiệt lý tưởng nào có hiệu suất cao nhất giữa hai nguồn nhiệt?', 'Which ideal engine is the most efficient between two heat reservoirs?', ['Carnot', 'Otto', 'Diesel', 'Stirling thực tế'], ['Carnot', 'Otto', 'Diesel', 'A real Stirling']],
  // Kinh tế
  ['Đường cong Phillips nói về quan hệ giữa thất nghiệp và gì?', 'The Phillips curve relates unemployment to what?', ['Lạm phát', 'Xuất khẩu', 'Dân số', 'Thuế'], ['Inflation', 'Exports', 'Population', 'Taxes']],
  ['Lý thuyết lợi thế so sánh gắn với ai?', 'Comparative advantage is associated with whom?', ['David Ricardo', 'Thomas Malthus', 'Alfred Marshall', 'Joseph Schumpeter']],
  ['Thị trường chỉ có một người mua gọi là gì?', 'A market with a single buyer is called what?', ['Độc quyền mua', 'Độc quyền bán', 'Độc quyền nhóm', 'Cạnh tranh hoàn hảo'], ['Monopsony', 'Monopoly', 'Oligopoly', 'Perfect competition']],
  ['Trong thế lưỡng nan của người tù, cân bằng Nash là gì?', 'In the prisoner\'s dilemma, what is the Nash equilibrium?', ['Cả hai cùng khai', 'Cả hai cùng im lặng', 'Một người khai', 'Không có cân bằng'], ['Both confess', 'Both stay silent', 'Only one confesses', 'There is none']],
  ['Khi suy thoái, Keynes khuyên chính phủ làm gì?', 'What did Keynes advise governments to do in a recession?', ['Tăng chi tiêu', 'Cắt chi tiêu', 'Tăng thuế', 'Giữ ngân sách cân bằng'], ['Spend more', 'Spend less', 'Raise taxes', 'Balance the budget']],
  ['Gửi tiền lãi kép 8% một năm thì sau khoảng bao lâu gấp đôi?', 'At 8% compound interest a year, money doubles in about how long?', ['9 năm', '12,5 năm', '6 năm', '16 năm'], ['9 years', '12.5 years', '6 years', '16 years']],
  // Lịch sử, địa lý, luật
  ['Bộ luật Hồng Đức gắn với vị vua nào?', 'The Hong Duc legal code is tied to which emperor?', ['Lê Thánh Tông', 'Lý Thái Tổ', 'Trần Nhân Tông', 'Gia Long'], ['Le Thanh Tong', 'Ly Thai To', 'Tran Nhan Tong', 'Gia Long']],
  ['Văn Miếu ở Thăng Long được dựng năm nào?', 'In which year was the Temple of Literature in Thang Long founded?', ['1070', '1010', '1225', '1442']],
  ['Ai là tác giả từ điển Việt – Bồ – La in năm 1651?', 'Who published the Vietnamese–Portuguese–Latin dictionary of 1651?', ['Alexandre de Rhodes', 'Pigneau de Béhaine', 'Trương Vĩnh Ký', 'Huỳnh Tịnh Của'], ['Alexandre de Rhodes', 'Pigneau de Behaine', 'Truong Vinh Ky', 'Huynh Tinh Cua']],
  ['Hòa ước Westphalia năm 1648 kết thúc cuộc chiến nào?', 'The Peace of Westphalia (1648) ended which war?', ['Chiến tranh Ba mươi năm', 'Chiến tranh Trăm năm', 'Chiến tranh Hoa Hồng', 'Chiến tranh Bảy năm'], ['Thirty Years\' War', 'Hundred Years\' War', 'Wars of the Roses', 'Seven Years\' War']],
  ['Constantinople rơi vào tay quân Ottoman năm nào?', 'In which year did Constantinople fall to the Ottomans?', ['1453', '1204', '1492', '1521']],
  ['Minh Trị Duy tân ở Nhật Bản bắt đầu năm nào?', 'In which year did Japan\'s Meiji Restoration begin?', ['1868', '1853', '1889', '1905']],
  ['Đại Hiến chương Magna Carta được ký năm nào?', 'In which year was the Magna Carta sealed?', ['1215', '1066', '1348', '1688']],
  ['Theo UNCLOS, vùng đặc quyền kinh tế rộng tối đa bao nhiêu hải lý?', 'Under UNCLOS, an exclusive economic zone extends up to how many nautical miles?', ['200', '12', '24', '350']],
  ['Theo UNCLOS, lãnh hải rộng tối đa bao nhiêu hải lý?', 'Under UNCLOS, the territorial sea extends up to how many nautical miles?', ['12', '3', '24', '200']],
  ['Tòa án Công lý Quốc tế đặt tại thành phố nào?', 'Where is the International Court of Justice?', ['La Hay', 'Geneva', 'Brussels', 'New York'], ['The Hague', 'Geneva', 'Brussels', 'New York']],
  ['Tính cả lãnh thổ hải ngoại, nước nào có nhiều múi giờ nhất?', 'Counting overseas territories, which country has the most time zones?', ['Pháp', 'Nga', 'Mỹ', 'Trung Quốc'], ['France', 'Russia', 'United States', 'China']],
  ['Thủ đô của Morocco là thành phố nào?', 'What is the capital of Morocco?', ['Rabat', 'Casablanca', 'Marrakesh', 'Fez']],
  ['Eo biển nào nối vịnh Ba Tư với vịnh Oman?', 'Which strait links the Persian Gulf and the Gulf of Oman?', ['Hormuz', 'Malacca', 'Bab el-Mandeb', 'Bosporus']],
  // Văn học, triết học, xã hội
  ['Ai viết "Phê phán lý tính thuần túy"?', 'Who wrote the "Critique of Pure Reason"?', ['Immanuel Kant', 'G. W. F. Hegel', 'David Hume', 'Baruch Spinoza']],
  ['Thuyết vị lợi gắn với triết gia nào?', 'Utilitarianism is associated with which philosopher?', ['Jeremy Bentham', 'Jean-Paul Sartre', 'Friedrich Nietzsche', 'Thomas Hobbes']],
  ['Học thuyết tam quyền phân lập gắn với tác phẩm "Tinh thần pháp luật" của ai?', 'Who set out the separation of powers in "The Spirit of the Laws"?', ['Montesquieu', 'Rousseau', 'Voltaire', 'John Locke']],
  ['Ai viết "Khế ước xã hội" (1762)?', 'Who wrote "The Social Contract" (1762)?', ['Jean-Jacques Rousseau', 'Thomas Hobbes', 'Denis Diderot', 'Voltaire']],
  ['Ai tiến hành thí nghiệm nhà tù Stanford?', 'Who ran the Stanford prison experiment?', ['Philip Zimbardo', 'Stanley Milgram', 'B. F. Skinner', 'Solomon Asch']],
  ['Chỉ để ý tới thông tin hợp với điều mình đã tin gọi là gì?', 'Noticing only information that fits what you already believe is called what?', ['Thiên kiến xác nhận', 'Hiệu ứng hào quang', 'Hiệu ứng mỏ neo', 'Thiên kiến sống sót'], ['Confirmation bias', 'Halo effect', 'Anchoring', 'Survivorship bias']],
  ['Tên gọi trường phái Ấn tượng xuất phát từ tranh của họa sĩ nào?', 'Impressionism got its name from a painting by whom?', ['Claude Monet', 'Edgar Degas', 'Paul Cézanne', 'Henri Matisse']],
  ['Ai viết "Trăm năm cô đơn"?', 'Who wrote "One Hundred Years of Solitude"?', ['Gabriel García Márquez', 'Jorge Luis Borges', 'Mario Vargas Llosa', 'Pablo Neruda']],
];
// Tiếng Anh: VUA khoảng B2, KHO khoảng C1.
const cloze = s => [`Điền vào chỗ trống: ${s}`, `Fill in the blank: ${s}`], near = s => [`Từ nào gần nghĩa nhất với "${s}"?`, `Which is closest in meaning to "${s}"?`], anti = s => [`Từ nào trái nghĩa với "${s}"?`, `Which word is the opposite of "${s}"?`], idiom = s => [`Thành ngữ "${s}" nghĩa là gì?`, `What does the idiom "${s}" mean?`];
const ANH_VUA = [
  [...cloze('By the time we arrived, the film ___.'), ['had started', 'has started', 'starts', 'was started']],
  [...cloze('If I ___ you, I would apologise.'), ['were', 'am', 'been', 'will be']],
  [...cloze('I failed. I wish I ___ harder last term.'), ['had studied', 'have studied', 'would study', 'study']],
  [...cloze('She suggested ___ a taxi.'), ['taking', 'to take', 'took', 'to taking']],
  [...cloze('After ten years, he is used to ___ up early.'), ['getting', 'get', 'got', 'gets']],
  [...cloze('The report must ___ by Friday.'), ['be finished', 'finish', 'finishing', 'be finish']],
  [...cloze('No sooner had he sat down ___ the phone rang.'), ['than', 'when', 'then', 'that']],
  [...cloze('Despite ___ tired, she kept working.'), ['being', 'she was', 'of being', 'was']],
  [...cloze('___ it was raining, we went out.'), ['Although', 'Despite', 'In spite of', 'Because of']],
  [...cloze('He denied ___ the money.'), ['stealing', 'to steal', 'steal', 'stole']],
  [...cloze('The man ___ car was stolen called the police.'), ['whose', 'who', 'which', 'whom']],
  [...cloze('The weather can ___ your mood.'), ['affect', 'effect', 'affection', 'effective']],
  [...cloze('There were ___ people than we expected.'), ['fewer', 'less', 'little', 'least']],
  [...cloze('She is capable ___ solving it alone.'), ['of', 'to', 'for', 'with']],
  [...cloze('He insisted ___ paying for dinner.'), ['on', 'in', 'at', 'for']],
  [...cloze('The number of students ___ increasing.'), ['is', 'are', 'were', 'have been']],
  [...cloze('You will not pass ___ you study.'), ['unless', 'because', 'so that', 'despite']],
  [...cloze('The more you practise, ___ you become.'), ['the better', 'better', 'the best', 'the good']],
  ['Số nhiều của "phenomenon" là gì?', 'What is the plural of "phenomenon"?', ['phenomena', 'phenomenons', 'phenomenas', 'phenomenon']],
  ['Số nhiều của "criterion" là gì?', 'What is the plural of "criterion"?', ['criteria', 'criterions', 'criterias', 'criterium']],
  [...near('postpone'), ['delay', 'cancel', 'attend', 'repeat']],
  [...near('reliable'), ['dependable', 'flexible', 'expensive', 'visible']],
  [...near('tedious'), ['boring', 'tiny', 'exciting', 'urgent']],
  [...near('inevitable'), ['unavoidable', 'invisible', 'invaluable', 'unlikely']],
  [...near('hence'), ['therefore', 'however', 'meanwhile', 'otherwise']],
  [...near('call off'), ['cancel', 'phone', 'begin', 'shout']],
  [...near('put up with'), ['tolerate', 'build', 'delay', 'admire']],
  [...near('take after'), ['resemble', 'chase', 'avoid', 'replace']],
  [...anti('scarce'), ['abundant', 'rare', 'tiny', 'expensive']],
  [...anti('optimistic'), ['pessimistic', 'realistic', 'idealistic', 'artistic']],
  [...anti('obsolete'), ['current', 'ancient', 'broken', 'absolute']],
  ['"Eventually" nghĩa là gì?', 'What does "eventually" mean?', ['cuối cùng', 'có thể', 'ngay lập tức', 'thỉnh thoảng'], ['in the end', 'possibly', 'immediately', 'sometimes']],
  ['"Actually" nghĩa là gì?', 'What does "actually" mean?', ['thật ra', 'hiện tại', 'hằng năm', 'gần như'], ['in fact', 'at present', 'every year', 'almost']],
  [...idiom('once in a blue moon'), ['very rarely', 'every month', 'at night', 'very often']],
  [...idiom('cost an arm and a leg'), ['be very expensive', 'cause an injury', 'take a long time', 'be worthless']],
  [...idiom('break the ice'), ['make people feel relaxed', 'cause an accident', 'keep a secret', 'lose control']],
];
const ANH_KHO = [
  [...near('ubiquitous'), ['found everywhere', 'very rare', 'easily broken', 'extremely loud']],
  [...near('ephemeral'), ['short-lived', 'eternal', 'heavy', 'fragrant']],
  [...near('meticulous'), ['very careful', 'careless', 'cheerful', 'stubborn']],
  [...near('ambiguous'), ['having more than one meaning', 'very large', 'eager to succeed', 'harmless']],
  [...near('candid'), ['frank', 'sweet', 'secretive', 'shy']],
  [...near('mitigate'), ['make less severe', 'copy', 'begin', 'make worse']],
  [...near('exacerbate'), ['make worse', 'explain', 'remove', 'calm down']],
  [...near('pragmatic'), ['practical', 'dramatic', 'theoretical', 'lazy']],
  [...near('resilient'), ['able to recover quickly', 'easily angered', 'silent', 'hard to understand']],
  [...near('plausible'), ['believable', 'enjoyable', 'impossible', 'praiseworthy']],
  [...near('alleviate'), ['relieve', 'lift up', 'accuse', 'prevent']],
  [...near('redundant'), ['unnecessary', 'plentiful', 'reliable', 'brief']],
  [...near('albeit'), ['although', 'because', 'therefore', 'unless']],
  [...near('notwithstanding'), ['despite', 'because of', 'according to', 'during']],
  [...near('deter'), ['discourage', 'decide', 'damage', 'detect']],
  [...near('scrutinize'), ['examine closely', 'ignore', 'write down', 'praise']],
  [...near('lucrative'), ['profitable', 'lucky', 'illegal', 'clear']],
  [...near('tacit'), ['understood without being said', 'very noisy', 'skilful with people', 'written down']],
  [...near('impartial'), ['unbiased', 'incomplete', 'impatient', 'unimportant']],
  [...near('a plethora of'), ['an excess of', 'a lack of', 'a type of', 'a piece of']],
  [...anti('benevolent'), ['malevolent', 'generous', 'fluent', 'turbulent']],
  [...anti('verbose'), ['concise', 'noisy', 'written', 'fluent']],
  [...anti('frugal'), ['extravagant', 'thrifty', 'fragile', 'humble']],
  [...anti('novice'), ['expert', 'beginner', 'writer', 'student']],
  [...cloze('Not only ___ late, but he also forgot his notes.'), ['was he', 'he was', 'he is', 'did he']],
  [...cloze('Had I known, I ___ come earlier.'), ['would have', 'will have', 'had', 'would']],
  [...cloze('Never ___ such a beautiful view.'), ['have I seen', 'I have seen', 'I saw', 'seen I have']],
  [...cloze('Little ___ that he was being watched.'), ['did he know', 'he knew', 'he did know', 'knew he']],
  [...cloze('The board demanded that he ___.'), ['resign', 'resigns', 'to resign', 'resigning']],
  [...cloze('Hardly had I left ___ it began to rain.'), ['when', 'then', 'that', 'so']],
  [...cloze('The wine ___ the meal perfectly.'), ['complements', 'compliments', 'complicates', 'compiles']],
  [...cloze('He refused the gift on ___.'), ['principle', 'principal', 'principality', 'principally']],
  [...idiom('beat around the bush'), ['avoid the main point', 'search carefully', 'win easily', 'work in the garden']],
  [...idiom('bite the bullet'), ['face something hard bravely', 'eat too quickly', 'tell a lie', 'start a fight']],
  [...idiom('hit the nail on the head'), ['say exactly the right thing', 'hurt yourself', 'work very hard', 'make a mess']],
  [...idiom('be on the fence'), ['be undecided', 'be in danger', 'be very proud', 'be on a farm']],
  ['"Loophole" là gì?', 'What is a "loophole"?', ['kẽ hở trong luật', 'mũi đan len', 'đường hầm bí mật', 'lỗi lặp lại'], ['a gap in a rule or law', 'a knitting stitch', 'a secret tunnel', 'a repeated mistake']],
];
export const BANK = { kt: [KT_VUA, KT_KHO], anh: [ANH_VUA, ANH_KHO] };
export const TOPICS = ['all', 'kt', 'tinh', 'anh', 'rieng'];
// Số giây để trả lời, theo mức vừa và khó. Nhân nhẩm nhiều chữ số cần lâu hơn hẳn câu kiến thức.
export const SECONDS = { kt: [20, 20], anh: [20, 20], tinh: [35, 50], rieng: [25, 25] };

// Tính nhẩm: số ngẫu nhiên nên không bao giờ hết câu. Đáp án nhiễu cùng chữ số cuối với đáp án đúng, nhìn hàng đơn vị thì không loại trừ được.
function sum(rand, hard) {
  const r = (a, b) => a + rand(b - a + 1), odd = (a, b) => { let x = r(a, b); if (x % 10 === 0) x += x < b ? 1 : -1; return x; }; // tránh số tròn chục cho khỏi dễ
  const kind = rand(hard ? 8 : 6);
  let q, en, ok, wrong = [];
  if (!hard) {
    if (kind === 0) { const a = odd(23, 98), b = odd(13, 89); q = `${a} × ${b} = ?`; ok = a * b; }
    else if (kind === 1) { const a = odd(234, 987), b = r(6, 9); q = `${a} × ${b} = ?`; ok = a * b; }
    else if (kind === 2) { const a = odd(31, 98); q = `${a}² = ?`; ok = a * a; }
    else if (kind === 3) { const a = r(456, 987), b = r(367, 899), c = r(128, 349); q = `${a} + ${b} − ${c} = ?`; ok = a + b - c; }
    else if (kind === 4) { const p = [15, 35, 45, 65, 85][rand(5)], n = 20 * odd(12, 48); q = `${p}% của ${n} là bao nhiêu?`; en = `What is ${p}% of ${n}?`; ok = n * p / 100; }
    else { const a = odd(23, 79), b = odd(24, 89); q = `${a * b} ÷ ${a} = ?`; ok = b; }
  } else if (kind === 0) { const a = odd(213, 897), b = odd(23, 89); q = `${a} × ${b} = ?`; ok = a * b; }
  else if (kind === 1) { const a = odd(23, 89), b = odd(17, 69), c = odd(24, 79), d = odd(13, 59); q = `${a} × ${b} + ${c} × ${d} = ?`; ok = a * b + c * d; }
  else if (kind === 2) { const a = odd(56, 98), b = odd(23, 54); q = `${a}² − ${b}² = ?`; ok = a * a - b * b; }
  else if (kind === 3) { const a = odd(112, 259); q = `${a}² = ?`; ok = a * a; }
  else if (kind === 4) { const a = odd(13, 29); q = `${a}³ = ?`; ok = a ** 3; }
  else if (kind === 5) { const a = odd(37, 98), b = odd(213, 689); q = `${a * b} ÷ ${a} = ?`; ok = b; }
  else if (kind === 6) { const a = odd(67, 189); q = `√${a * a} = ?`; ok = a; }
  else {
    const m = odd(23, 79), n = r(2345, 9876); q = `${n} chia ${m} dư bao nhiêu?`; en = `What is the remainder of ${n} ÷ ${m}?`; ok = n % m;
    while (wrong.length < 3) { const x = rand(m); if (x !== ok && !wrong.includes(x)) wrong.push(x); }
  }
  const steps = [10, 20, 30, ...(ok >= 700 ? [40, 90, 100, 110, 200] : []), ...(ok >= 9000 ? [300, 900, 1000] : [])];
  while (wrong.length < 3) { const x = ok + steps[rand(steps.length)] * (rand(2) ? 1 : -1); if (x > 0 && x !== ok && !wrong.includes(x)) wrong.push(x); }
  return [q, en ?? q, [ok, ...wrong].map(String)];
}

// Rút một câu chưa hỏi. used là danh sách mã câu đã hỏi trong ván; hết câu mới thì hỏi lại từ đầu.
export function draw({ rand, topic = 'all', own = [], used, hard }) {
  let t = topic === 'rieng' && !own.length ? 'all' : topic, item, id;
  if (t === 'all') t = ['kt', 'tinh', 'anh'][rand(3)];
  if (t === 'tinh') item = sum(rand, hard);
  else {
    const list = t === 'rieng' ? own : BANK[t][hard ? 1 : 0], name = i => `${t}${t === 'rieng' ? '' : hard ? 2 : 1}-${i}`;
    let fresh = list.map((_, i) => i).filter(i => !used.includes(name(i)));
    if (!fresh.length) { for (let i = used.length; i--;) if (list.some((_, k) => name(k) === used[i])) used.splice(i, 1); fresh = list.map((_, i) => i); }
    const i = fresh[rand(fresh.length)];
    id = name(i); item = list[i]; used.push(id);
  }
  const [vi, en, a, b = a] = item, order = a.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  return { topic: t, sec: SECONDS[t][hard ? 1 : 0], ok: order.indexOf(0), vi: { q: vi, a: order.map(i => a[i]) }, en: { q: en, a: order.map(i => b[i]) } };
}

// Bộ câu hỏi chủ phòng dán vào: mỗi dòng "câu hỏi | đáp án đúng | đáp án sai | ...", ngăn bằng dấu | hoặc dán thẳng từ bảng tính (phím Tab).
export const OWN_MAX = 200;
export function parseOwn(text) {
  const tidy = (s, max) => s.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max), list = [];
  for (const line of String(text ?? '').slice(0, 40000).split(/\r?\n/)) {
    const [q, ...a] = line.split(line.includes('|') ? '|' : '\t').map(x => tidy(x, 160)), opts = [...new Set(a.map(x => x.slice(0, 80)).filter(Boolean))].slice(0, 4);
    if (q && opts.length > 1 && list.length < OWN_MAX) list.push([q, q, opts]);
  }
  return list;
}
