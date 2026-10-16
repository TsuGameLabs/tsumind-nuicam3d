/**
 * HAI NGÔN NGỮ GIAO DIỆN (mục 2.2): tiếng Việt (gốc) và tiếng Anh. Kiểu "chuỗi gốc làm khoá": mã nguồn và HTML viết tiếng Việt,
 * `t('...')` trả bản dịch nếu đang ở tiếng Anh và CÓ trong từ điển, không thì trả nguyên chuỗi gốc - thiếu một dòng dịch thì
 * người dùng thấy tiếng Việt chứ không thấy mã khoá. Phép thử `ngon-ngu.test.ts` soát mọi chữ tĩnh của `tham-quan.html` và mọi
 * `t('...')` trong `main.ts` đều có bản dịch.
 * KHÔNG dịch: tên địa danh và nội dung giới thiệu (dữ liệu do cán bộ nhập).
 */
export type NgonNgu = 'vi' | 'en';
export const KHOA_NGON_NGU = 'ban-do-3d.ngon-ngu';

export const TU_DIEN_EN: Record<string, string> = {
  // --- Thanh trên, thanh dưới, nhãn nổi
  'BẢN THỬ KỸ THUẬT (đang phát triển)': 'TECHNICAL PREVIEW (in development)',
  'Đang tải tài nguyên...': 'Loading resources...', 'Đang khởi động...': 'Starting up...', 'Tiến độ tải': 'Loading progress', 'Núi Cấm 3D': 'Núi Cấm 3D',
  'Kéo để xem toàn cảnh nhân vật': 'Drag to see the whole character', 'Tự xoay ngang trên điện thoại': 'Auto-rotate to landscape on phones',
  'Điện thoại: cần điều khiển ở góc trái, nút Nhảy và Chạy ở góc phải, kéo một ngón để xoay góc nhìn. Giữ cần rồi vuốt lên quá vành để chạy tự động; chạm lại cần để dừng.': 'Phone: joystick bottom left, Jump and Run buttons bottom right, drag one finger to look around. Hold the joystick and swipe up past its rim to auto-run; touch the joystick again to stop.',
  'Tông da trắng': 'Fair skin', 'Tông da vàng': 'Light golden skin', 'Tông da bánh mật': 'Honey skin', 'Tông da rám nắng': 'Tanned skin', 'Tông da sạm': 'Dark tanned skin',
  'Tóc đen': 'Black hair', 'Tóc nâu đen': 'Dark brown hair', 'Tóc nâu hạt dẻ': 'Chestnut hair', 'Tóc muối tiêu': 'Salt-and-pepper hair', 'Tóc bạc': 'Silver hair',
  'Màu áo xanh dương': 'Blue', 'Màu áo cam đất': 'Terracotta', 'Màu áo xanh lá': 'Green', 'Màu áo tím': 'Purple', 'Màu áo hồng đậm': 'Deep pink', 'Màu áo trắng': 'White', 'Màu áo nâu': 'Brown', 'Màu áo đen': 'Black',
  'Lái xe: W ga, S phanh rồi lùi, A D bẻ lái, phím cách phanh tay. Xe phải chạy mới rẽ được - quay đầu thì tiến, lùi như xe thật.': 'Driving: W accelerates, S brakes then reverses, A D steer, Space is the handbrake. A vehicle only turns while moving - to turn around, go forward and back like a real one.',
  'Mũ, nón': 'Hat', 'Che mặt': 'Face cover', 'Không đội mũ': 'No hat', 'Nón lá': 'Conical hat (nón lá)', 'Nón cối': 'Pith helmet (nón cối)', 'Mũ lưỡi trai': 'Cap', 'Mũ tai bèo': 'Bucket hat', 'Mũ bảo hiểm': 'Helmet',
  'Không che mặt': 'No face cover', 'Khẩu trang': 'Face mask', 'Khăn che nắng': 'Sun scarf',
  'Tóc bob ngắn': 'Short bob', 'Tóc tết': 'Braid', 'Tóc bob dài': 'Long bob', 'Tóc cắt cao': 'Short crop',
  'Nhân vật chỉ lưu trên thiết bị này. Trang phục là mẫu minh hoạ. Lên xe máy, xe đạp điện thì nhân vật tự đội mũ bảo hiểm.': 'Your character is stored on this device only. Outfits are illustrative. On a motorbike or e-bike the character puts on a helmet automatically.',
  'Chọn phương tiện': 'Choose a vehicle', 'Chọn góc nhìn': 'Choose a view', 'Chọn thời tiết': 'Choose the weather',
  'Chọn phương tiện (phím X)': 'Choose a vehicle (X key)', 'Chọn góc nhìn (phím V)': 'Choose a view (V key)',
  'Thu gọn bảng thông tin': 'Collapse the information panel', 'Mở bảng thông tin': 'Expand the information panel',
  'Theo giờ của thiết bị': 'Follow this device\'s clock',
  'Kéo thanh để xem cảnh ở giờ khác; từ 18:00 đèn đường, đèn nhà và đèn xe bật.': 'Drag the slider to see another time of day; from 18:00 street, building and vehicle lights turn on.',
  'Bạn đã tới ranh giới xã Núi Cấm.': 'You have reached the boundary of Núi Cấm commune.',
  'Thoát': 'Exit', 'Địa danh': 'Places', 'Cài đặt': 'Settings', 'Nhân vật': 'Character', 'Chụp ảnh': 'Photo',
  'Đi bộ': 'On foot', 'Xe đạp': 'Bicycle', 'Xe máy': 'Motorbike', 'Xe đạp điện': 'E-bike', 'Xe máy điện': 'Electric scooter',
  'Ô tô 7 chỗ': '7-seat car', 'Xe điện du lịch': 'Electric tour cart', 'Xe khách 16 chỗ': '16-seat minibus',
  'Góc nhìn thứ ba': 'Third person', 'Góc nhìn thứ nhất': 'First person', 'Bay tự do': 'Free flight',
  'Ẩn giao diện': 'Hide interface', 'Hiện giao diện': 'Show interface',
  'Tham quan tự động': 'Guided tour', 'Dừng tham quan': 'Stop tour', 'Điểm': 'Stop',
  'Đang bơi': 'Swimming', 'Chạy': 'Run', 'Nhảy': 'Jump', 'Đang tải...': 'Loading...',
  'Đổi phương tiện (phím X)': 'Change vehicle (X key)', 'Đổi góc nhìn (phím V)': 'Change camera (V key)',
  'Ẩn giao diện để ngắm cảnh (phím F)': 'Hide the interface to enjoy the view (F key)',
  'Cảnh 3D xã Núi Cấm': '3D scene of Núi Cấm commune',
  'khung/giây': 'fps', 'tam giác': 'triangles', 'cao': 'altitude',
  // --- Bảng địa danh
  'Đọc bài giới thiệu': 'Read the full article', 'Yêu thích': 'Favourite', 'Chia sẻ vị trí này': 'Share this location',
  'Danh sách địa danh đang lấy tạm từ OpenStreetMap, chưa có nội dung giới thiệu.': 'The place list is provisional data from OpenStreetMap; descriptions are not available yet.',
  'Nghe giới thiệu': 'Listen (Vietnamese)', 'Dừng đọc': 'Stop reading',
  'độ cao khoảng': 'altitude about', 'Địa danh mới:': 'New place visited:',
  'Điểm tham quan': 'Attraction', 'Cơ sở tín ngưỡng': 'Place of worship', 'Đỉnh núi': 'Peak', 'Điểm ngắm cảnh': 'Viewpoint', 'Di tích': 'Heritage site',
  'Cơ quan, đơn vị': 'Public office', 'Công an': 'Police', 'Cơ sở y tế': 'Health facility', 'Trường học': 'School', 'Chợ': 'Market',
  'Đổi thời tiết': 'Change weather', 'Đồ hoạ': 'Graphics', 'Thời gian và thời tiết': 'Time and weather', 'Âm thanh và ảnh chụp': 'Sound and photos',
  'Trợ giúp và dữ liệu': 'Help and data',
  'Địa chỉ:': 'Address:', 'Giờ làm việc:': 'Working hours:', 'Điện thoại:': 'Phone:',
  // --- Hộp dịch chuyển
  'Dịch chuyển tới địa danh': 'Travel to a place', 'Tìm địa danh': 'Search places', 'Đóng': 'Close', 'Đã ghé': 'Visited',
  'Thổ địa Núi Cấm': 'Núi Cấm local expert', 'Nhà thám hiểm': 'Explorer', 'Người hành hương': 'Pilgrim', 'Du khách': 'Visitor', 'Chưa ghé điểm nào': 'No place visited yet',
  // --- Cài đặt
  'Chất lượng đồ hoạ': 'Graphics quality',
  '"Tự động" chọn theo cấu hình máy và tự hạ xuống khi hình bị giật.': '"Automatic" picks a level for your device and lowers it when the picture stutters.',
  'Tự động': 'Automatic', 'Thấp': 'Low', 'Vừa': 'Medium', 'Cao': 'High', 'Đang dùng mức:': 'Level in use:',
  'Giờ trong ngày:': 'Time of day:', 'Thời gian tự trôi (một ngày = 24 phút)': 'Time passes automatically (one day = 24 minutes)',
  'Thời tiết': 'Weather', 'Trời quang': 'Clear', 'Sương mù': 'Fog', 'Mưa': 'Rain',
  'Âm thanh môi trường (gió, nước)': 'Ambient sound (wind, water)', 'Hiện khung hình/giây và độ cao': 'Show frames per second and altitude',
  'Ảnh chụp có khung "Núi Cấm - An Giang"': 'Add the "Núi Cấm - An Giang" banner to photos',
  'Ngôn ngữ': 'Language', 'Tiếng Việt': 'Tiếng Việt', 'English': 'English',
  'Hướng dẫn': 'Help', 'Thoát kẹt': 'Unstuck', 'Chép liên kết vị trí': 'Copy location link', 'Xoá dữ liệu của tôi': 'Delete my data',
  'Trang không yêu cầu đăng ký. Nhân vật, cài đặt, vị trí gần nhất và sổ tay địa danh chỉ lưu trên thiết bị này, không gửi về máy chủ.':
    'No sign-up is required. Your character, settings, last position and place notebook are stored only on this device and are never sent to a server.',
  'Đã chép liên kết vị trí.': 'Location link copied.', 'Liên kết tới vị trí này:': 'Link to this location:',
  'Xoá nhân vật, cài đặt, vị trí và sổ tay địa danh đã lưu trên thiết bị này?': 'Delete the character, settings, position and place notebook stored on this device?',
  'Vị trí địa lý đang được xây dựng và phát triển': 'Geographic positions are under construction and development',
  // --- Nhân vật
  'Nhân vật của bạn': 'Your character', 'Giới tính': 'Gender', 'Dáng người': 'Build', 'Chiều cao:': 'Height:', 'Màu da': 'Skin tone',
  'Kiểu tóc': 'Hairstyle', 'Màu tóc': 'Hair colour', 'Trang phục': 'Outfit', 'Màu trang phục': 'Outfit colour', 'Xong': 'Done',
  'Nhân vật chỉ lưu trên thiết bị này. Trang phục là mẫu minh hoạ.':
    'Your character is stored only on this device. Outfits are illustrative.',
  'Nam': 'Male', 'Nữ': 'Female', 'Gầy': 'Slim', 'Ú': 'Chubby', 'Tóc ngắn': 'Short hair', 'Tóc dài': 'Long hair', 'Tóc búi': 'Bun', 'Đuôi ngựa': 'Ponytail',
  'Du khách hiện đại': 'Modern visitor', 'Trekking / leo núi': 'Trekking', 'Áo bà ba': 'Áo bà ba', 'Áo dài': 'Áo dài', 'Trang phục Khmer (minh hoạ)': 'Khmer attire (illustrative)',
  'Tông da': 'Skin tone', 'Màu áo': 'Colour',
  'Đang bật bộ gõ tiếng Việt: trò chơi vẫn đọc đúng phím, nhưng chuyển sang kiểu gõ E (tiếng Anh) sẽ mượt nhất.':
    'A Vietnamese input method is on: the game still reads your keys, but switching to English input is smoothest.',
  // --- Cài đặt dạng thẻ (đợt 4, Phase A1)
  'Âm thanh': 'Sound', 'Điều khiển': 'Controls', 'Nút cảm ứng': 'Touch buttons', 'Giao diện': 'Interface', 'Tài khoản': 'Account',
  'Dữ liệu và riêng tư': 'Data and privacy', 'Nhóm cài đặt': 'Settings groups',
  'Bàn phím: W A S D hoặc mũi tên để đi, Shift chạy, phím cách nhảy, C trườn, B bay / thả dù, X phương tiện (đổi nhanh), V góc nhìn, E xuống xe, Q còi, L đèn cos / pha, G động tác, T câu chào, M bản đồ, F ẩn giao diện, H hướng dẫn.':
    'Keyboard: W A S D or arrows to move, Shift run, space jump, C crawl, B fly / parachute, X vehicle (quick switch), V view, E get off, Q horn, L low / high beam, G gestures, T greetings, M map, F hide interface, H help.',
  'Bật bộ gõ tiếng Việt (Telex, VNI) vẫn điều khiển được; chuyển sang kiểu gõ E (tiếng Anh) là mượt nhất.':
    'Controls still work with a Vietnamese input method (Telex, VNI) on; English input is smoothest.',
  'Kéo đổi vị trí, đổi cỡ từng nút trên điện thoại và máy tính bảng sẽ có ở bản cập nhật kế tiếp.':
    'Dragging and resizing each button on phones and tablets is coming in the next update.',
  'Bạn đang chơi với tư cách khách. Đăng nhập bằng Google (tuỳ chọn, không bắt buộc) để lưu điểm theo tài khoản sẽ có ở bản cập nhật sau.':
    'You are playing as a guest. Optional Google sign-in to keep points with your account is coming in a later update.',
  // --- Nút cảm ứng, làm gọn (đợt 4, Phase A2)
  'Thả dù': 'Open parachute', 'Đáp đất ngay': 'Land now', 'Nút Chạy': 'Run button', 'Nút Nhảy': 'Jump button', 'Nút Còi': 'Horn button',
  'Cụm mũi tên lái': 'Steering arrows', 'Chân ga, chân phanh': 'Throttle and brake pedals',
  'Mở các nút bên trái': 'Open left buttons', 'Mở các nút bên phải': 'Open right buttons',
  'Đổi vị trí, cỡ và độ mờ của cần điều khiển, nút Chạy / Nhảy / Còi và cụm nút lái. Màn ngang và màn dọc lưu riêng.':
    'Change the position, size and opacity of the joystick, the Run / Jump / Horn buttons and the driving controls. Landscape and portrait are saved separately.',
  'Hình minh hoạ vị trí các nút trên màn hình': 'Illustration of button positions on screen',
  'Chỉnh vị trí và cỡ nút': 'Adjust button position and size', 'Khôi phục mặc định': 'Restore defaults',
  'Làm gọn giao diện: gom các nút hai bên vào nút ≡': 'Compact interface: fold side buttons into ≡',
  'Hợp với điện thoại: màn chơi thoáng hơn, bấm ≡ bên trái hoặc bên phải để mở các nút khi cần.':
    'Good for phones: a clearer screen; tap the left or right ≡ to open the buttons when needed.',
  'Đã đưa mọi nút về vị trí mặc định.': 'All buttons are back in their default positions.',
  'Kéo từng nút tới chỗ bạn muốn. Chọn một nút để đổi cỡ và độ mờ.': 'Drag each button where you want it. Select a button to change its size and opacity.',
  'Bộ nút đang chỉnh': 'Button set being edited', 'Bộ nút đi bộ': 'Walking buttons', 'Bộ nút lái xe (kiểu nút)': 'Driving buttons (button style)',
  'Cỡ': 'Size', 'Độ mờ': 'Opacity', 'Nút này về mặc định': 'Reset this button', 'Tất cả về mặc định': 'Reset all', 'Huỷ': 'Cancel', 'Lưu': 'Save', 'Đang chọn': 'Selected',
  // --- Toạ độ, đồng hồ, bản đồ lớn (đợt 4, Phase A3)
  'Đi tới toạ độ': 'Go to coordinates', 'Đi tới': 'Go',
  'Kéo để di chuyển, lăn chuột hoặc chụm hai ngón để phóng to và kéo cùng lúc. Rê chuột hoặc chạm giữ để xem toạ độ. Bấm một điểm trong ranh giới để dịch chuyển tới đó.':
    'Drag to move; scroll or pinch to zoom and pan at once. Hover or touch and hold to see coordinates. Click a point inside the boundary to go there.',
  'Toạ độ chỗ bạn đứng - bấm để chép': 'Your coordinates - click to copy', '10.48172, 104.99001': '10.48172, 104.99001',
  'Đã chép toạ độ.': 'Coordinates copied.', 'Toạ độ chỗ bạn đứng:': 'Your coordinates:',
  'Không đọc được toạ độ. Gõ "vĩ độ, kinh độ" như 10.48172, 104.99001 hoặc "x -1812 z -679".':
    'Could not read the coordinates. Type "latitude, longitude" like 10.48172, 104.99001 or "x -1812 z -679".',
  'Sáng': 'Morning', 'Trưa': 'Noon', 'Chiều': 'Afternoon', 'Tối': 'Evening', 'Đêm': 'Night',
  // --- Dù (đợt 4, Phase A4)
  'Loại dù': 'Parachute type', 'Dù lượn': 'Paraglider', 'Dù lượn gắn động cơ': 'Paramotor', 'Động cơ đeo lưng': 'Jetpack',
  // --- Phương tiện (đợt 4, Phase A5)
  'Đèn cos/pha': 'Low / high beam', 'Đèn tự động': 'Lights: auto', 'Đèn cos': 'Low beam', 'Đèn pha': 'High beam',
  'Hoạt cảnh gọi xe: xe chạy tới, nhân vật đi lại lên xe': 'Vehicle arrival scene: it drives up and your character walks over and gets on',
  'km/h': 'km/h', 'L': 'L', 'Đèn cos / pha (giữ: nháy pha)': 'Low / high beam (hold: flash)', 'Đồng hồ tốc độ': 'Speedometer',
  // --- Ranh giới (đợt 4, Phase A6)
  'Bạn đang bên ngoài địa bàn xã Núi Cấm': 'You are outside Núi Cấm commune', 'Điểm đó cách ranh giới xã quá 100 m.': 'That point is more than 100 m beyond the commune boundary.',
  // --- Thời tiết (đợt 4, Phase A7)
  'Nắng gắt': 'Scorching sun',
  // --- Nhân vật v2 (đợt 4, Phase B1)
  'Áo theo bộ': 'Top from outfit',
  'Áo thun cổ tròn': 'Crew-neck T-shirt',
  'Áo thun polo': 'Polo shirt',
  'Áo sơ mi': 'Shirt',
  'Áo sơ mi cách điệu': 'Stylised shirt',
  'Áo cộc tay': 'Short-sleeve top',
  'Áo dài tay': 'Long-sleeve top',
  'Áo croptop': 'Crop top',
  'Áo khoác': 'Jacket',
  'Quần theo bộ': 'Bottoms from outfit',
  'Quần dài': 'Trousers',
  'Quần tây': 'Dress trousers',
  'Quần thể thao': 'Track pants',
  'Quần ống loe': 'Flared trousers',
  'Quần lửng': 'Cropped trousers',
  'Quần đùi': 'Shorts',
  'Quần bơi': 'Swim shorts',
  'Váy liền': 'Dress',
  'Chân váy': 'Skirt',
  'Giày theo bộ': 'Shoes from outfit',
  'Giày thể thao': 'Sneakers',
  'Dép tổ ong': 'Honeycomb sandals',
  'Dép lào': 'Flip-flops',
  'Sandal': 'Sandals',
  'Giày da': 'Leather shoes',
  'Guốc': 'Clogs',
  'Trơn': 'Plain',
  'Sọc': 'Stripes',
  'Caro': 'Check',
  'Kẻ ô': 'Grid',
  'Chấm bi': 'Polka dots',
  'Hoa': 'Floral',
  'Rằn': 'Krama check',
  'Bình thường': 'Neutral',
  'Vui vẻ': 'Cheerful',
  'Tức giận': 'Angry',
  'Hậm hực': 'Sulky',
  'Buồn': 'Sad',
  'Ngạc nhiên': 'Surprised',
  'Cuốn hút': 'Charming',
  'Xinh đẹp': 'Beautiful',
  'Thông minh': 'Clever',
  'Trí tuệ': 'Wise',
  'Cao quý': 'Noble',
  'Cỡ mắt': 'Eye size',
  'Độ xếch mắt': 'Eye tilt',
  'Mí mắt': 'Eyelids',
  'Sống mũi': 'Nose bridge',
  'Cánh mũi': 'Nostril width',
  'Độ dày môi': 'Lip thickness',
  'Bề rộng miệng': 'Mouth width',
  'Cằm': 'Chin',
  'Gò má': 'Cheekbones',
  'Quai hàm': 'Jaw',
  'Mặt dài / tròn': 'Face long / round',
  // --- Hướng dẫn
  'Hướng dẫn nhanh': 'Quick guide',
  'Đi: W A S D hoặc phím mũi tên. Chạy: Shift. Nhảy: phím cách.': 'Move: W A S D or the arrow keys. Run: Shift. Jump: space bar.',
  'Xoay góc nhìn: kéo chuột. Thu phóng: lăn chuột.': 'Look around: drag the mouse. Zoom: mouse wheel.',
  'Phím X đổi phương tiện. Phím V đổi góc nhìn. Phím F ẩn giao diện.': 'X changes vehicle. V changes camera. F hides the interface.',
  'Phím M mở bản đồ. Phím Tab mở danh sách địa danh. Phím H mở hướng dẫn này.': 'M opens the map. Tab opens the place list. H opens this guide.',
  'Điện thoại: cần điều khiển ở góc trái, nút Nhảy và Chạy ở góc phải, kéo một ngón để xoay góc nhìn.':
    'Phone: joystick at the bottom left, Jump and Run buttons at the bottom right, drag one finger to look around.',
  'Tay cầm game: cần trái đi, cần phải xoay góc nhìn, nút A nhảy, nút B chạy.': 'Gamepad: left stick moves, right stick looks, A jumps, B runs.',
  'Tới gần cột mốc địa danh để xem giới thiệu. Mỗi địa danh đã ghé được ghi vào sổ tay của bạn.':
    'Walk up to a place marker to read about it. Every place you visit is recorded in your notebook.',
  'Bắt đầu tham quan': 'Start exploring',
  // --- Bản đồ, dự phòng, thông báo
  'Bản đồ xã Núi Cấm': 'Map of Núi Cấm commune',
  'Điểm đó nằm ngoài ranh giới xã.': 'That point is outside the commune boundary.',
  'Bản đồ nhỏ của xã - bấm để mở bản đồ lớn': 'Mini map of the commune - click to open the large map',
  'Bản đồ lớn - bấm một điểm trong xã để dịch chuyển tới đó': 'Large map - click a point inside the commune to travel there',
  'Bản đồ 2D của xã': '2D map of the commune',
  'Trình duyệt này không hỗ trợ đồ hoạ 3D (WebGL 2) nên trang hiện bản đồ 2D thay cho cảnh tham quan.':
    'This browser does not support 3D graphics (WebGL 2), so a 2D map is shown instead of the 3D scene.',
  'Về trang giới thiệu': 'Back to the introduction',
  'Trang tham quan 3D cần JavaScript và WebGL 2.': 'The 3D tour needs JavaScript and WebGL 2.',
  'Đang tải địa hình xã Núi Cấm...': 'Loading the terrain of Núi Cấm commune...',
  // --- Đợt 3 ngày 14/10/2026, Phase 16
  'Tên hiển thị': 'Display name', 'Chào': 'Say hi', 'Chào người chơi khác bằng câu mẫu (phím T)': 'Greet other players with a phrase (T key)',
  'Tên hiển thị (2-20 chữ) hiện trên đầu nhân vật khi chơi cùng người khác; tên không phù hợp bị thay bằng "Du khách".':
    'Your display name (2-20 characters) shows above your character when playing with others; inappropriate names become "Visitor".',
  'Chọn câu chào': 'Choose a phrase', 'Xin chào!': 'Hello!', 'Rất vui được gặp bạn!': 'Nice to meet you!', 'Đẹp quá!': 'So beautiful!', 'Cảm ơn bạn!': 'Thank you!',
  'Đi cùng nhé!': "Let's go together!", 'Hẹn gặp lại!': 'See you!', 'Bạn từ đâu tới?': 'Where are you from?', 'Chụp ảnh chung nhé!': "Let's take a photo!",
  // --- Đợt 3 ngày 14/10/2026, Phase 14
  'Âm thanh (gió, nước, bước chân, xe, chợ, chùa)': 'Sound (wind, water, footsteps, vehicles, market, pagoda)', 'Nhạc nền nhẹ': 'Soft background music',
  'Âm lượng hiệu ứng': 'Effects volume', 'Âm lượng nhạc nền': 'Music volume',
  // --- Đợt 3 ngày 14/10/2026, Phase 13
  'Lên cáp treo': 'Ride the cable car', 'Đang đi cáp treo': 'Riding the cable car', 'Đã tới ga': 'Arrived at the station',
  // --- Đợt 3 ngày 14/10/2026, Phase 12
  'Album ảnh Checkin': 'Check-in photo album', 'Album': 'Album', 'Checkin - chụp ảnh lưu vào Album': 'Check in - take a photo into the Album', 'Checkin': 'Check in',
  'Cảnh sát khu vực': 'Local police officer', 'Tiếp theo': 'Next', 'Album Checkin': 'Check-in album',
  'Ảnh chỉ lưu trên thiết bị này (tối đa 40 ảnh), không gửi về máy chủ.': 'Photos stay on this device only (up to 40), never sent to a server.',
  'Tải về': 'Download', 'Xoá': 'Delete', 'Đã lưu ảnh vào Album.': 'Photo saved to the Album.', 'Album chưa có ảnh nào.': 'The album is empty.',
  // --- Đợt 3 ngày 14/10/2026, Phase 5
  'Động tác tại chỗ (phím G)': 'Poses (G key)', 'Động tác': 'Poses', 'Chọn động tác': 'Choose a pose', 'Thôi động tác': 'Stop',
  'Ngắm sao': 'Stargazing', 'Múa võ': 'Martial arts', 'Nhảy hiện đại': 'Dance', 'Nhảy dây': 'Jump rope', 'Tập thể dục': 'Exercise', 'Yoga': 'Yoga', 'Ngồi thiền': 'Meditate',
  // --- Đợt 3 ngày 14/10/2026, Phase 2
  'Lái xe trên màn cảm ứng': 'Driving on touch screens', 'Cần điều khiển': 'Joystick',
  'Nút mũi tên + chân ga, chân phanh': 'Arrow buttons + accelerator and brake pedals',
  'Đi: W A S D hoặc phím mũi tên. Chạy: Shift. Nhảy: phím cách. Nằm trườn: giữ C.': 'Walk: W A S D or arrow keys. Run: Shift. Jump: Space. Crawl: hold C.',
  'Phím B hoặc nút "Đi bộ / Bay tự do": đổi chế độ. Thôi bay ở trên cao thì nhân vật bung dù hạ xuống đúng chỗ đang bay.':
    'B key or the "Walk / Free flight" button switches mode. Stop flying high up and your character opens a parachute and lands right where you were flying.',
  'Lái xe: W ga, S phanh rồi lùi, A D bẻ lái, phím cách phanh tay, Q bóp còi, E xuống xe. Xe phải chạy mới rẽ được - quay đầu thì tiến, lùi như xe thật.':
    'Driving: W accelerates, S brakes then reverses, A D steer, Space is the handbrake, Q sounds the horn, E gets off. Vehicles only turn while moving - like a real one.',
  'Phím X đổi phương tiện. Phím V đổi góc nhìn (thứ ba / thứ nhất - dùng cho cả đi bộ lẫn bay). Phím F ẩn giao diện.':
    'X changes vehicle. V changes view (third / first person - for both walking and flying). F hides the interface.',
  'Điện thoại: cần điều khiển ở góc trái, nút Nhảy và Chạy ở góc phải, kéo một ngón để xoay góc nhìn. Giữ cần rồi vuốt lên tới dấu khoá để chạy tự động; chạm lại cần để dừng. Đang lái xe: nút Còi thay nút Nhảy; Cài đặt có kiểu lái bằng nút mũi tên + chân ga, chân phanh.':
    'Phones: joystick bottom left, Jump and Run bottom right, drag one finger to look around. Hold the joystick and slide up to the lock mark to auto-run; touch it again to stop. While driving the Horn button replaces Jump; Settings offers arrow buttons + pedals for driving.',
  'Còi': 'Horn', 'Phanh': 'Brake', 'Ga': 'Gas', 'Phanh, lùi': 'Brake, reverse', 'Bẻ lái': 'Steer', 'Chạy nhanh': 'Go fast', 'Cách': 'Space',
  'Phanh tay': 'Handbrake', 'Xuống xe': 'Get off', 'Góc nhìn': 'View', 'Đi bộ / Bay tự do (phím B)': 'Walk / Free flight (B key)',
  'Xuống xe, đi bộ (phím E)': 'Get off and walk (E key)', 'Bóp còi': 'Sound the horn', 'Tiến': 'Forward', 'Rẽ trái': 'Turn left',
  'Rẽ phải': 'Turn right', 'Lùi': 'Reverse', 'Chân phanh': 'Brake pedal', 'Chân ga': 'Accelerator', 'Phím điều khiển xe': 'Driving keys',
  'Chọn chế độ': 'Choose mode', 'Đang thả dù - chờ chạm đất rồi mới bay lại được.': 'Parachuting - you can fly again after landing.',
  'W': 'W', 'S': 'S', 'A': 'A', 'D': 'D', 'Q': 'Q', 'E': 'E', 'V': 'V', 'Shift': 'Shift',
  // --- Đợt 3 ngày 14/10/2026, Phase 1
  'Đứng yên ở giờ đã kéo': 'Stay at the time I picked', 'Cách tính giờ trong trò chơi': 'How the in-game clock runs',
  'Phóng to (phím +)': 'Zoom in (+ key)', 'Thu nhỏ (phím -)': 'Zoom out (- key)', 'Phóng to': 'Zoom in', 'Thu nhỏ': 'Zoom out',
  'Về chỗ tôi đang đứng': 'Back to where I am', 'Xem toàn xã': 'Show the whole commune',
  'Kéo để di chuyển, lăn chuột hoặc chụm hai ngón để phóng to. Bấm một điểm trong ranh giới để dịch chuyển tới đó.':
    'Drag to move, scroll or pinch to zoom. Tap a point inside the boundary to teleport there.',
  'Chơi toàn màn hình trên iPhone: bấm nút Chia sẻ rồi chọn "Thêm vào Màn hình chính".':
    'Full screen on iPhone: tap Share, then "Add to Home Screen".',
  'Không khởi động được bản đồ 3D:': 'The 3D map could not start:', 'Trình duyệt cần hỗ trợ WebGL 2.': 'The browser must support WebGL 2.',
  // Đợt 4 Phase B4: modal nhân vật v2.
  "Biểu cảm": "Expression",
  "Bộ toàn thân (áo dài, Khmer) khoá ô áo và quần. Lên xe máy, xe đạp điện thì nhân vật tự đội mũ bảo hiểm.": "Full-body outfits (ao dai, Khmer) lock the top and bottom slots. On a motorbike or e-bike the character puts on a helmet automatically.",
  "Bộ trang phục": "Outfit set",
  "Giày dép": "Footwear",
  "Hiện cả kiểu của giới kia": "Show styles of the other gender too",
  "Hoa văn quần": "Bottom pattern",
  "Hoa văn áo": "Top pattern",
  "Hoàn tác (Ctrl+Z)": "Undo (Ctrl+Z)",
  "Hoàn tác": "Undo",
  "Hãy tự sao chép mã trong ô.": "Please copy the code from the box.",
  "Khoá vùng": "Lock areas",
  "Làm lại (Ctrl+Y)": "Redo (Ctrl+Y)",
  "Làm lại": "Redo",
  "Màu giày": "Shoe colour",
  "Màu quần": "Bottom colour",
  "Mã chia sẻ nhân vật": "Character share code",
  "Mã nhân vật không hợp lệ.": "Invalid character code.",
  "NC2....": "NC2....",
  "Ngẫu nhiên (giữ vùng đã khoá)": "Randomise (keeps locked areas)",
  "Ngẫu nhiên": "Randomise",
  "Nhóm tuỳ chỉnh": "Customisation groups",
  "Quần, váy": "Trousers, skirt",
  "Sao chép": "Copy",
  "Tên hiển thị (2-20 chữ) hiện trên đầu nhân vật khi chơi cùng người khác; tên không phù hợp bị thay bằng \"Du khách\". Mã chia sẻ không chứa tên.": "The display name (2-20 characters) shows above your character when playing with others; inappropriate names are replaced with \"Visitor\". Share codes do not include the name.",
  "Tóc ngắn rẽ ngôi": "Short parted hair",
  "Tóc xoăn": "Curly hair",
  "Áo": "Top",
  "Áp dụng": "Apply",
  "Ô trống": "Empty slot",
  "Đã lưu vào ô": "Saved to slot",
  "Đã mặc ô": "Wearing slot",
  "Đã sao chép mã nhân vật.": "Character code copied.",
  "Đã áp dụng nhân vật từ mã.": "Character applied from code.",
  "Đầu cạo": "Shaved head",
  "Đặt lại khuôn mặt": "Reset face",
  "Cơ bản": "Basics",
  "Mặt": "Face",
  "Tóc": "Hair",
  "Thân": "Body",
  "Lưu vào ô": "Save to slot",
  "Mặc": "Wear",
  // Đợt 4 Phase D6: nhắc vi phạm.
  "Nhắc nhở khi vi phạm giao thông (leo vỉa hè, quá tốc độ, ngược chiều) - chỉ nhắc, không phạt": "Remind me about traffic violations (riding on the sidewalk, speeding, wrong way) - reminders only, no penalties",
  "Báo thông báo sai": "Report a wrong reminder",
  "Đã hiểu": "Got it",
  "Cảm ơn bạn - đã ghi nhận thông báo sai để điều chỉnh.": "Thank you - the wrong reminder has been recorded.",
  "Xe đang chạy trên vỉa hè": "You are riding on the sidewalk",
  "Vỉa hè dành cho người đi bộ. Hãy đưa xe xuống lòng đường, đi sát lề phải.": "Sidewalks are for pedestrians. Move back onto the road and keep to the right.",
  "Vượt tốc độ cho phép": "Over the speed limit",
  "Giảm ga, giữ tốc độ dưới mức tối đa của đoạn đường và quan sát người đi bộ.": "Ease off, stay under the limit for this road and watch for pedestrians.",
  "Đi ngược chiều": "Wrong way",
  "Đây là đường một chiều. Hãy quay lại đi đúng chiều hoặc chọn đường khác.": "This is a one-way road. Turn around or take another road.",
  // Đợt 4 Phase D6: hội thoại NPC.
  "Điểm tạm tính": "Provisional points",
  "Trò chuyện với": "Talk to",
  "Câu hỏi": "Question",
  "Chính xác!": "Correct!",
  "Chưa đúng.": "Not quite.",
  "Câu tiếp": "Next question",
  "Tiếp tục": "Continue",
  "Tạm biệt": "Goodbye",
  "Trả lời câu hỏi": "Answer the questions",
  // Đợt 4 Phase E1: tài khoản.
  "Bạn đang chơi với tư cách khách.": "You are playing as a guest.",
  "Lưu tên thiết bị": "Save device name",
  "Máy chủ tài khoản chưa trả lời - vẫn chơi bình thường với tư cách khách.": "The account server is not responding - you can keep playing as a guest.",
  "Tên thiết bị này": "This device's name",
  "Ví dụ: Điện thoại của Lan": "Example: Lan's phone",
  "Đã lưu tên thiết bị.": "Device name saved.",
  "Đã đăng nhập Google": "Signed in with Google",
  "Đăng nhập Google chưa thành công - thử lại sau.": "Google sign-in did not complete - please try again later.",
  "Đăng nhập Google chưa được bật trên máy chủ.": "Google sign-in is not enabled on the server yet.",
  "Đăng nhập Google thành công.": "Signed in with Google.",
  "Đăng nhập bằng Google": "Sign in with Google",
  "Đăng nhập là tuỳ chọn: chỉ nhận tên hiển thị, không lấy email. Trong ứng dụng Zalo / Facebook, hãy mở trang bằng trình duyệt ngoài (Chrome, Safari) để đăng nhập Google.": "Signing in is optional: only your display name is used, never your email. Inside the Zalo / Facebook apps, open this page in an external browser (Chrome, Safari) to sign in with Google.",
  "Đăng xuất": "Sign out",
  // Đợt 4 Phase E2: điểm / cửa hàng.
  "Bảng xếp hạng": "Leaderboard",
  "Chưa tải được điểm (đang offline?) - điểm vẫn được giữ trên máy và gửi khi có mạng.": "Could not load your points (offline?) - they are kept on this device and sent when you are back online.",
  "Cửa hàng (chỉ đổi khi có mạng)": "Shop (online only)",
  "Danh hiệu": "Titles",
  "Xếp hạng chỉ tính điểm đã được máy chủ chấm lại và chỉ hiện người chơi đã đăng nhập.": "The leaderboard only counts points re-checked by the server and only shows signed-in players.",
  "cấp": "level",
  "Ý thức giao thông": "Road safety",
  "Điểm của bạn": "Your points",
  "Điểm thưởng": "Reward points",
  "Đã có": "Owned",
  "Đã đổi": "Redeemed",
  "Đổi": "Redeem",
  "điểm": "points",
  // Đợt 4 Phase E3: dữ liệu offline.
  "- tải trước để chơi khi không có mạng (chế độ máy bay). Tải đứt giữa chừng thì lần sau tải tiếp phần còn thiếu.": "- download ahead to play without a connection (airplane mode). An interrupted download resumes where it stopped.",
  "Chép gói ra thư mục...": "Copy packs to a folder...",
  "Chưa có danh mục gói (bản chạy thử trên máy dev).": "No pack list yet (development build).",
  "Dữ liệu offline": "Offline data",
  "Nạp gói từ thư mục...": "Load packs from a folder...",
  "Tạm dừng": "Pause",
  "Tải chưa xong (mất mạng?) - bấm Tải để tải tiếp.": "Download incomplete (connection lost?) - press Download to resume.",
  "Tải": "Download",
  "sẵn sàng offline": "ready offline",
  "trình duyệt sẽ không tự xoá": "protected from automatic clearing",
  "tệp": "files",
  "Đang dùng": "Using",
  "Đã chép": "Copied",
  "Đã nạp": "Loaded",
  "Đã tạm dừng - bấm Tải để tải tiếp.": "Paused - press Download to continue.",
  "Đã tải xong dữ liệu offline.": "Offline data downloaded.",
  "Lõi trò chơi": "Game core",
  // Đợt 4 Phase F1: chế độ chụp ảnh.
  "Chế độ ảnh": "Photo mode",
  "Chế độ chụp ảnh (phím P)": "Photo mode (P key)",
  "Chế độ chụp ảnh": "Photo mode",
  "Camera": "Camera",
  "Quỹ đạo quanh nhân vật": "Orbit around the character",
  "Tự do (W A S D, Q E)": "Free (W A S D, Q E)",
  "Tiêu cự (mm)": "Focal length (mm)",
  "Phơi sáng": "Exposure",
  "Bộ lọc màu": "Colour filter",
  "Gốc": "Original",
  "Rực rỡ": "Vivid",
  "Ấm": "Warm",
  "Lạnh": "Cool",
  "Trắng đen": "Black and white",
  "Phim xưa": "Vintage film",
  "Tỉ lệ khung": "Aspect ratio",
  "Theo màn hình": "Match screen",
  "1:1 (vuông)": "1:1 (square)",
  "9:16 (dọc)": "9:16 (portrait)",
  "Lưới 1/3": "Rule-of-thirds grid",
  "Ẩn người và xe tự động": "Hide people and traffic",
  "Dải chữ \"Núi Cấm - An Giang\"": "\"Núi Cấm - An Giang\" caption",
  "Độ phân giải": "Resolution",
  "Như màn hình": "Screen size",
  "Gấp 2 (dựng lại)": "2x (re-rendered)",
  "Gấp 4 (dựng lại)": "4x (re-rendered)",
  "Định dạng": "Format",
  "Chụp và tải về": "Shoot and download",
  "Chụp vào Album": "Shoot to Album",
  "Máy này chỉ dựng được gấp": "This device can only render at",
  "Đã lưu vào Album.": "Saved to the Album.",
  "Đang dựng ảnh...": "Rendering photo...",
};

let hienTai: NgonNgu = 'vi';
export const datNgonNgu = (nn: NgonNgu): void => { hienTai = nn; };
export const t = (goc: string): string => (hienTai === 'en' ? TU_DIEN_EN[goc] ?? goc : goc);

const hopLe = (x: unknown): x is NgonNgu => x === 'vi' || x === 'en';
/** Thứ tự ưu tiên: `?lang=` trên URL -> lựa chọn đã lưu -> tiếng Việt. */
export const docNgonNgu = (kho: Pick<Storage, 'getItem'> | null, truyVan = ''): NgonNgu => {
  const tuUrl = new URLSearchParams(truyVan).get('lang');
  if (hopLe(tuUrl)) return tuUrl;
  try { const x = kho?.getItem(KHOA_NGON_NGU); return hopLe(x) ? x : 'vi'; } catch { return 'vi'; }
};
export const luuNgonNgu = (kho: Pick<Storage, 'setItem'> | null, nn: NgonNgu): void => {
  try { kho?.setItem(KHOA_NGON_NGU, hopLe(nn) ? nn : 'vi'); } catch { /* riêng tư: bỏ qua */ }
};

/**
 * Chuỗi truy vấn của trang SAU KHI người dùng tự chọn ngôn ngữ trong Cài đặt: bỏ `lang=` (mọi lần xuất hiện), giữ nguyên các tham
 * số khác (`x`, `z`, `kiosk`...). Lỗi 13/10/2026: vào bằng liên kết `?lang=en` rồi chọn "Tiếng Việt" thì trang nạp lại VẪN tiếng
 * Anh - tham số trên URL thắng lựa chọn vừa lưu, và nạp lại bao nhiêu lần cũng thế.
 */
export const boThamSoNgonNgu = (truyVan: string): string => {
  const q = new URLSearchParams(truyVan);
  q.delete('lang');
  const s = q.toString();
  return s ? `?${s}` : '';
};

const THUOC_TINH = ['aria-label', 'title', 'placeholder'];
/** Đặt ngôn ngữ rồi dịch mọi chữ TĨNH của trang: nút văn bản và ba thuộc tính đọc được. Chữ dựng bằng mã thì nơi dựng gọi `t`. */
export const apDungNgonNgu = (tl: Document, nn: NgonNgu): void => {
  datNgonNgu(nn);
  tl.documentElement.lang = nn;
  if (nn === 'vi') return;
  const duyet = tl.createTreeWalker(tl.body, 4 /* NodeFilter.SHOW_TEXT */);
  for (let n = duyet.nextNode(); n; n = duyet.nextNode()) {
    const tho = n.nodeValue ?? '';
    const gon = tho.replace(/\s+/g, ' ').trim();
    const dich = gon ? TU_DIEN_EN[gon] : undefined;
    if (dich) n.nodeValue = tho.replace(/\S[\s\S]*\S|\S/, dich);
  }
  for (const tt of THUOC_TINH) {
    for (const e of tl.querySelectorAll(`[${tt}]`)) {
      const dich = TU_DIEN_EN[e.getAttribute(tt) ?? ''];
      if (dich) e.setAttribute(tt, dich);
    }
  }
};
