/**
 * CHỮ TRANG GIỚI THIỆU (kế hoạch G2, 26/10/2026). Tiếng Việt là chữ GỐC nằm sẵn trong `index.html` (máy tìm kiếm, không JS vẫn đọc
 * được); mỗi nút chữ dịch được mang `data-chu="<khóa>"`, bản tiếng Anh ở `CHU_EN` dưới đây. Đổi về tiếng Việt thì trang trả lại chữ
 * gốc đã nhớ lúc đổi lần đầu - không chép tiếng Việt hai nơi. Chữ dựng bằng mã (thông báo biểu mẫu...) có đủ hai thứ tiếng ở `CHU_DONG`.
 * Phép thử `gioi-thieu.test.ts`: khóa trong HTML và trong `CHU_EN` khớp HAI chiều.
 */
export type NgonNguGt = 'vi' | 'en';

export const CHU_EN: Record<string, string> = {
  nhan: 'Technical preview',
  chao: 'Hello, Explorer!',
  'mo-dau': 'Welcome to Núi Cấm commune, An Giang province - the legendary Thất Sơn region, home to the roughly 700 m summit of Núi Cấm, the Maitreya Buddha statue, Vạn Linh Pagoda, Thủy Liêm Lake and Khmer hamlets at the foot of the mountain. Walk, drive, ride the cable car, fly and chat with locals in a 3D world built from real terrain.',
  'bat-dau': 'Start exploring',
  'td-tai-ve': 'Play on your device',
  'tai-ve-mo': 'The game runs right in your browser, no install needed. Native builds for each platform are on the way - tap a platform to be notified at launch.',
  'sap-ra': 'Coming soon',
  'cai-pwa': 'Install as an app',
  'cai-pwa-mo': 'On this device, now',
  'td-nhiem-vu': 'Quests awaiting you',
  nv1: 'Sightseeing',
  'nv1-mo': 'Visit landmarks, listen to the guide\'s stories, take souvenir photos and tick off the places you have been in your notebook.',
  nv2: 'Public offices',
  'nv2-mo': 'Find the Commune People\'s Committee, the police station, the health station and schools; see addresses, opening hours and contacts.',
  nv3: 'Forest fire drills',
  'nv3-mo': 'Learn how to spot a forest fire on the mountain, raise the alarm and stay safe.',
  nv4: 'Search and rescue',
  'nv4-mo': 'Get familiar with emergency skills: calling rescue services, basic first aid, keeping yourself safe.',
  nv5: '"Digital literacy for all"',
  'nv5-mo': 'Practise basic digital skills through villagers\' questions in the game: online public services and staying safe online.',
  nv6: 'Road safety',
  'nv6-mo': 'Keep to your lane and the speed limit; the game reminds you when you go wrong - if a reminder is mistaken, tap "Feedback" so an editor can fix it.',
  'td-dieu-khien': 'Controls',
  'dk-may': 'Computer',
  'dk-dt': 'Phone',
  'dk-tc': 'Gamepad',
  'dk-may-1': 'W A S D or the arrow keys to move, Shift to run, Space to jump.',
  'dk-may-2': 'Drag the mouse to look around, scroll to zoom.',
  'dk-may-3': 'X switches vehicle, V switches camera, F hides the interface, M opens the map, Tab opens the place list.',
  'dk-dt-1': 'Use the joystick in the left corner to move.',
  'dk-dt-2': 'Jump and Run buttons are in the right corner.',
  'dk-dt-3': 'Drag one finger on the screen to look around, pinch to zoom.',
  'dk-tc-1': 'Left stick to move, right stick to look around.',
  'dk-tc-2': 'A to jump, B to run.',
  'td-muc-dich': 'Purpose',
  'muc-dich': 'The game connects residents, visitors and the local government: it entertains, introduces the Núi Cấm homeland, and helps everyone get to know public services, safety skills and digital skills - free, no sign-up required.',
  'td-dieu-khoan': 'Terms of use for game assets',
  dk1a: '3D models, images, sounds, place data and source code of the game belong to the project and may only be used to tour online on this site. You',
  dk1b: 'may not copy, download for redistribution, re-upload, modify and republish, or use commercially',
  dk1c: 'any asset without written consent from the managing body.',
  dk2: 'Photos and videos you take in the game may be shared for personal use and to promote the homeland, crediting "Núi Cấm 3D". Third-party open data (below) follows each source\'s own licence.',
  'td-rieng-tu': 'Device code and automatic blocking',
  rt1: 'To protect the game from software sending requests in bulk, the server computes a DEVICE CODE like #XXXX-XXXX from hardware traits shared across browsers (graphics card name, screen resolution, processor threads, time zone, operating system, language) plus the leading part of your network address. The server stores only the hashed code, not those traits. The code lives in a secure cookie the page cannot read.',
  rt2: 'A device sending too many requests in a minute is blocked temporarily: 15 minutes, 1 hour if repeated within 24 hours, 7 days for many repeats, 30 days for repeating after that. Violation logs and IP addresses are kept for 90 days, then deleted automatically. The code is only used for blocking and abuse prevention, never for advertising or identifying you.',
  rt3: 'Blocked by mistake (for example on a shared school or cafe network)? Send feedback in the game or via the TsuMIND Contact page with the device code shown on the block page; an administrator will look it up and unblock it. Personal data is processed under Decree 13/2023/ND-CP.',
  'td-nguon': 'Data sources',
  ng1: 'Elevation: Copernicus DEM GLO-30 - © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA.',
  ng2: 'Satellite imagery: contains modified Copernicus Sentinel data (2025-2026), Sentinel-2 image of 03/02/2026, cloudy patches filled from other passes of the same dry season.',
  ng3: 'Roads, buildings, boundaries and names of neighbouring communes (provisional): © OpenStreetMap contributors, ODbL 1.0. Character, vehicle and tree models are generated by the project\'s code; sounds are synthesised in the browser.',
  ng4: 'Geographic positions (under construction), lakes and the preliminary place list: © OpenStreetMap contributors, ODbL 1.0.',
  'chu-thich': 'Administrative boundaries on this site are not official data and have no legal value. All your game data stays on your device; photos / videos are never uploaded.',
  'ban-thu': 'Technical preview',
  'tsu-sp': 'More products',
  'tsu-dk': 'Terms',
  'tsu-rt': 'Privacy',
  'hnt-td': 'Coming soon',
  'hnt-1': 'We are working hard on the native build for',
  'hnt-2': '. Leave your email and we will let you know as soon as it launches.',
  'hnt-dang-ky': 'Notify me at launch',
  dong: 'Close',
  'hdk-td': 'Get notified at launch',
  'o-email': 'Email (required)',
  'o-ten': 'Name (optional)',
  'o-nen-tang': 'Platforms you want to play on',
  'o-ngon-ngu': 'Email language',
  'o-dong-y': 'I agree that Núi Cấm 3D may store this email.',
  'muc-dich-luu': 'Used only to tell you when the build for your chosen platforms launches; no advertising, never shared with anyone else. Deleted automatically once you have been notified, or after 12 months.',
  'dk-gui': 'Sign me up',
  'hios-1': 'On iPhone / iPad: tap Safari\'s Share button, choose "Add to Home Screen", then tap "Add".',
};

/** Chữ dựng bằng mã (thông báo), đủ hai thứ tiếng. */
export const CHU_DONG = {
  tieuDe: { vi: 'Núi Cấm 3D - Tham quan xã Núi Cấm, An Giang', en: 'Núi Cấm 3D - Explore Núi Cấm commune, An Giang' },
  moTa: {
    vi: 'Xin chào Nhà khám phá! Tham quan xã Núi Cấm, tỉnh An Giang trong không gian 3D: du lịch, trụ sở công vụ, tập huấn phòng cháy chữa cháy rừng, cứu hộ cứu nạn, Bình dân học vụ số. Bản thử kỹ thuật.',
    en: 'Hello, Explorer! Tour Núi Cấm commune, An Giang province in 3D: sightseeing, public offices, forest fire drills, search and rescue, digital literacy. Technical preview.',
  },
  doiNgonNgu: { vi: 'English version', en: 'Phiên bản tiếng Việt' },
  dangGui: { vi: 'Đang gửi...', en: 'Sending...' },
  daNhan: { vi: 'Đã nhận! Chúng tôi sẽ báo bạn khi phát hành.', en: 'Got it! We will let you know at launch.' },
  loiMang: { vi: 'Chưa gửi được - kiểm tra kết nối rồi thử lại.', en: 'Could not send - check your connection and try again.' },
  loiNhanh: { vi: 'Bạn gửi quá nhanh - thử lại sau ít phút.', en: 'Too many attempts - please try again in a few minutes.' },
  // Lỗi kiểm dạng (`docDangKy` trả tiếng Việt) -> tiếng Anh theo đúng chuỗi.
  'Email không hợp lệ.': { vi: 'Email không hợp lệ.', en: 'Please enter a valid email.' },
  'Tên gọi dài quá 60 ký tự.': { vi: 'Tên gọi dài quá 60 ký tự.', en: 'Name must be at most 60 characters.' },
  'Chọn ít nhất một nền tảng.': { vi: 'Chọn ít nhất một nền tảng.', en: 'Choose at least one platform.' },
  'Cần đồng ý để chúng tôi lưu email.': { vi: 'Cần đồng ý để chúng tôi lưu email.', en: 'Please agree so we can store your email.' },
} as const satisfies Record<string, Record<NgonNguGt, string>>;

/** Chữ động theo ngôn ngữ; khóa lạ (lỗi máy chủ chưa dịch) trả nguyên. */
export const chuDong = (khoa: string, nn: NgonNguGt): string => (CHU_DONG as Record<string, Record<NgonNguGt, string>>)[khoa]?.[nn] ?? khoa;

/** Liên kết vào trò chơi mang ngôn ngữ đang chọn. */
export const lienKetVao = (nn: NgonNguGt): string => (nn === 'en' ? '/tham-quan.html?lang=en' : '/tham-quan.html');
