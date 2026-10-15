/**
 * PHÉP THỬ TRÌNH DUYỆT - Phase 1 đợt 13/10/2026. BẤM THẬT vào giao diện (không gọi tắt qua URL): đổi ngôn ngữ ở ô chọn trong
 * Cài đặt, chọn địa danh / bấm bản đồ lớn ở cả ba chế độ camera, ghi nhớ vị trí qua một lần nạp lại, điểm vào lần đầu.
 *
 * Kho này KHÔNG cài playwright (giữ gói phụ thuộc nhỏ). Mượn bản đã cài ở nơi khác và trình duyệt Chromium có sẵn:
 *   npm run dev                                   # cổng 3008, ở một cửa sổ khác
 *   PLAYWRIGHT=~/projects/ubnd/backend/ CHROME=~/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome node tools/thu/phase-1.mjs
 * Tuỳ chọn: GOC=http://localhost:3008 (trang cần thử), ANH=<thư mục> (lưu ảnh chụp), tham số dòng lệnh = tên nhóm cần chạy.
 * Máy không có card đồ hoạ vẫn chạy được (SwiftShader, 1-3 khung/giây) - cả bộ mất khoảng 4 phút.
 * `/api/ban-do-3d/public` được trả bằng ảnh chụp dữ liệu máy chủ 13/10 (có "UBND xã Núi Cấm") để kết quả không phụ thuộc mạng.
 */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const { chromium } = createRequire(resolve(process.env.PLAYWRIGHT ?? '.') + '/')('playwright-core');
const GOC = process.env.GOC ?? 'http://localhost:3008';
const ANH = process.env.ANH ?? '';
const DU_LIEU = new URL('../../src/loi/__tests__/du-lieu/ban-do-3d-public-13-10.json', import.meta.url).pathname;
/** Toạ độ cảnh của "UBND xã Núi Cấm" trong ảnh chụp dữ liệu (10,482838 B; 105,024065 Đ). */
const UBND = { x: -1714.6, z: -984.6 };
const DA_QUA_MAN_DAU = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };

const br = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage'],
});
let hong = 0;
const kiem = (dung, ten, chiTiet = '') => { if (!dung) hong += 1; console.log(`${dung ? '  ✓' : '  ❌'} ${ten}${chiTiet ? ` - ${chiTiet}` : ''}`); };
const sanSang = (p) => p.waitForFunction(() => window.__do && window.__do.fps !== undefined, null, { timeout: 180000 });
/**
 * Số đo của một nhịp đo MỚI (trang thay `__do` mỗi giây thời gian khung hình). Chờ theo đồng hồ là sai trên máy chậm: ở 1-2
 * khung/giây một nhịp có thể dài hơn 2 giây và phép thử đọc lại số đo CŨ - đánh dấu bản đang có rồi chờ tới khi nó bị thay.
 */
const doLai = async (p) => {
  await p.evaluate(() => { window.__do._cu = true; });
  await p.waitForFunction(() => window.__do && !window.__do._cu, null, { timeout: 60000 });
  return p.evaluate(() => window.__do);
};
const cach = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Mở một phiên MỚI (localStorage trống + `kho`). `mayChu: false` = máy chủ địa danh không trả lời (trang lùi về tệp tạm). */
const moi = async (duong, { kho = DA_QUA_MAN_DAU, mayChu = true } = {}) => {
  const ctx = await br.newContext({ viewport: { width: 1100, height: 700 } });
  // Chỉ gieo localStorage ở lần mở ĐẦU của phiên - các lần nạp lại phải thấy đúng thứ trang đã tự ghi.
  await ctx.addInitScript((k) => {
    if (sessionStorage.getItem('_da-gieo')) return;
    sessionStorage.setItem('_da-gieo', '1');
    for (const [a, b] of Object.entries(k)) localStorage.setItem(a, b);
  }, kho);
  const p = await ctx.newPage();
  p.yeuCau = [];
  p.on('request', (r) => p.yeuCau.push(r.url()));
  p.on('pageerror', (e) => { hong += 1; console.log('  ❌ lỗi JS trên trang:', e.message); });
  await p.route('**/api/ban-do-3d/public*', (r) => (mayChu ? r.fulfill({ path: DU_LIEU, contentType: 'application/json' }) : r.fulfill({ status: 502, body: '{}' })));
  await p.goto(GOC + duong);
  await sanSang(p);
  return p;
};

// Cài đặt chia thẻ từ đợt 4 (Phase A1): mở đúng thẻ trước khi bấm ô trong đó.
const moThe = (p, the) => p.click(`#cd-the-${the}`);

const NHOM = {
  async 'ngon-ngu'() {
    console.log('ĐỔI NGÔN NGỮ bằng ô chọn trong Cài đặt');
    for (const [ten, duong] of [['vào thẳng', '/tham-quan.html'], ['vào bằng liên kết ?lang=en', '/tham-quan.html?lang=en'], ['vào bằng liên kết chia sẻ ?x=&z=&lang=en', '/tham-quan.html?x=-1700&z=-980&lang=en']]) {
      const p = await moi(duong);
      const truoc = await p.evaluate(() => document.documentElement.lang);
      const dich = truoc === 'en' ? 'vi' : 'en';
      await p.click('#mo-cai-dat');
      await moThe(p, 'ngon-ngu-tab');
      await Promise.all([p.waitForNavigation({ waitUntil: 'commit', timeout: 60000 }), p.selectOption('#ngon-ngu', dich)]);
      await sanSang(p);
      const doc = () => p.evaluate(() => ({ lang: document.documentElement.lang, nut: document.querySelector('#mo-cai-dat').textContent, o: document.querySelector('#ngon-ngu').value, url: location.search }));
      const sau = await doc();
      const nhan = dich === 'en' ? 'Settings' : 'Cài đặt';
      kiem(sau.lang === dich && sau.nut === nhan && sau.o === dich, `${ten}: ${truoc} -> ${dich}`, JSON.stringify(sau));
      kiem(!sau.url.includes('lang=') && sau.url.includes('x=') === duong.includes('x='), `${ten}: URL bỏ lang=, giữ tham số khác`, sau.url || '(trống)');
      await p.reload();
      await sanSang(p);
      const lai = await doc();
      kiem(lai.lang === dich && lai.nut === nhan, `${ten}: nạp lại vẫn ${dich}`);
      await p.context().close();
    }
  },

  async 'dich-chuyen'() {
    console.log('DỊCH CHUYỂN: chọn địa danh + bấm bản đồ lớn, ba chế độ camera');
    for (const soLanV of [0, 1, 2]) {
      const p = await moi('/tham-quan.html');
      for (let i = 0; i < soLanV; i += 1) await p.keyboard.press('KeyV');
      const a = await doLai(p);
      await p.click('#mo-dich-chuyen');
      await p.locator('#dich-chuyen-ds li button:not(.sao)').filter({ hasText: 'Điện Giếng Nước' }).click();
      const b = await doLai(p);
      if (ANH) await p.screenshot({ path: `${ANH}/dich-chuyen-${a.camera}-dia-danh.png` });
      kiem(b.poiGan === 'Điện Giếng Nước' && cach(a, b) > 1000, `${a.camera}: nhân vật tới địa danh`, `${Math.round(cach(a, b))} m`);
      kiem(Math.hypot(b.may[0] - b.x, b.may[2] - b.z) < 60, `${a.camera}: CAMERA theo tới địa danh`, `camera cách nhân vật ${Math.round(Math.hypot(b.may[0] - b.x, b.may[2] - b.z))} m`);
      await p.click('#ban-do');
      // Bấm vào giữa đồng bằng phía đông (trong ranh giới): 62% bề ngang, 55% bề dọc của bản đồ lớn.
      const o = await p.locator('#ban-do-lon-anh').boundingBox();
      await p.mouse.click(o.x + o.width * 0.62, o.y + o.height * 0.55);
      const c = await doLai(p);
      if (ANH) await p.screenshot({ path: `${ANH}/dich-chuyen-${a.camera}-ban-do.png` });
      kiem(cach(b, c) > 1000, `${a.camera}: bấm bản đồ lớn thì nhân vật tới nơi`, `${Math.round(cach(b, c))} m`);
      kiem(Math.hypot(c.may[0] - c.x, c.may[2] - c.z) < 60, `${a.camera}: CAMERA theo tới điểm bấm`);
      await p.context().close();
    }
  },

  async 'diem-vao'() {
    console.log('ĐIỂM VÀO + GHI NHỚ VỊ TRÍ');
    let p = await moi('/tham-quan.html');
    let d = await doLai(p);
    kiem(d.diemVao === 'tru-so' && cach(d, UBND) < 45, 'lần đầu trên thiết bị: đứng ở trụ sở UBND xã', `${d.diemVao}, cách ${Math.round(cach(d, UBND))} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/diem-vao-tru-so.png` });
    // Đi nơi khác, đổi xe + góc nhìn, chờ qua một nhịp ghi (5 giây) rồi nạp lại.
    await p.evaluate(() => window.__den(1500, 300));
    // Ba lần phím X: đi bộ -> xe đạp -> xe đạp điện -> xe máy (từ Phase 4 có thêm xe điện).
    for (let i = 0; i < 3; i += 1) await p.keyboard.press('KeyX');
    await p.keyboard.press('KeyV');
    await p.waitForTimeout(7500);
    await p.reload();
    await sanSang(p);
    d = await doLai(p);
    kiem(d.diemVao === 'da-luu' && cach(d, { x: 1500, z: 300 }) < 5, 'nạp lại: đứng đúng vị trí gần nhất', `${d.diemVao}, lệch ${cach(d, { x: 1500, z: 300 }).toFixed(1)} m`);
    kiem(d.phuongTien === 'xe-may' && d.camera === 'thu-nhat', 'nạp lại: giữ phương tiện và góc nhìn', `${d.phuongTien}, ${d.camera}`);
    kiem(await p.evaluate(() => document.querySelector('#doi-xe').textContent === 'Xe máy' && document.querySelector('#doi-camera').textContent === 'Góc nhìn thứ nhất'), 'nạp lại: nhãn hai nút khớp trạng thái');
    // Rời trang ngay sau khi di chuyển (chưa tới nhịp 5 giây): sự kiện rời trang phải ghi.
    await p.evaluate(() => window.__den(-2327, -2362));
    await p.waitForTimeout(700);
    await p.reload();
    await sanSang(p);
    d = await doLai(p);
    kiem(cach(d, { x: -2327, z: -2362 }) < 5, 'rời trang giữa chừng: vị trí vẫn được ghi', `lệch ${cach(d, { x: -2327, z: -2362 }).toFixed(1)} m`);
    // Liên kết chia sẻ thắng vị trí đã lưu.
    await p.goto(`${GOC}/tham-quan.html?x=900&z=100`);
    await sanSang(p);
    d = await doLai(p);
    kiem(d.diemVao === 'lien-ket' && cach(d, { x: 900, z: 100 }) < 5, 'liên kết chia sẻ ?x=&z= thắng vị trí đã lưu');
    // Thoát kẹt: về trụ sở, không về điểm vào.
    await p.click('#mo-cai-dat');
    await moThe(p, 'du-lieu');
    await p.click('#thoat-ket');
    d = await doLai(p);
    kiem(cach(d, UBND) < 45, 'Thoát kẹt đưa về trụ sở UBND', `cách ${Math.round(cach(d, UBND))} m`);
    // Xoá dữ liệu của tôi: lần vào sau là "lần đầu".
    p.once('dialog', (h) => h.accept());
    await p.click('#mo-cai-dat');
    await moThe(p, 'du-lieu');
    await Promise.all([p.waitForNavigation({ waitUntil: 'commit', timeout: 60000 }), p.click('#xoa-du-lieu')]);
    await sanSang(p);
    kiem(await p.evaluate(() => localStorage.getItem('ban-do-3d.vi-tri')) === null, '"Xoá dữ liệu của tôi" xoá cả vị trí đã lưu');
    await p.context().close();

    p = await moi('/tham-quan.html', { mayChu: false });
    d = await doLai(p);
    kiem(d.nguonPoi === 'tep-tam' && d.diemVao === 'cong' && d.poiGan === 'KDL Lâm Viên Núi Cấm', 'máy chủ không trả lời (không có trụ sở trong dữ liệu): đứng ở cổng khu du lịch', `${d.diemVao}, ${d.poiGan}`);
    kiem(!p.yeuCau.some((u) => u.includes('nha-san')) && d.soNhaMau > 0, 'không còn tải nha-san.glb; khu dân cư vẫn có nhà', `${d.soNhaMau} nhà mẫu`);
    await p.context().close();

    p = await moi('/tham-quan.html?kiosk=1', { kho: { ...DA_QUA_MAN_DAU, 'ban-do-3d.vi-tri': '{"x":1500,"z":300}' } });
    d = await doLai(p);
    await p.waitForTimeout(6000);
    kiem(d.diemVao === 'tru-so' && await p.evaluate(() => localStorage.getItem('ban-do-3d.vi-tri')) === '{"x":1500,"z":300}', 'kiosk: không đọc, không ghi vị trí');
    await p.context().close();
  },

  async 'mat-dat'() {
    console.log('MẶT ĐẤT ở trụ sở UBND, mức Cao, 12 giờ trưa (xem ảnh)');
    const p = await moi('/tham-quan.html', { kho: { ...DA_QUA_MAN_DAU, 'ban-do-3d.do-hoa': 'cao' } });
    await p.evaluate(() => { const g = document.querySelector('#gio'); g.value = '12'; g.dispatchEvent(new Event('input')); });
    await p.waitForTimeout(4000);
    if (ANH) await p.screenshot({ path: `${ANH}/mat-dat-ubnd-cao.png` });
    kiem((await doLai(p)).muc === 'cao', 'đang ở mức Cao');
    await p.context().close();
  },
};

const chon = process.argv.slice(2);
for (const [ten, chay] of Object.entries(NHOM)) if (!chon.length || chon.includes(ten)) await chay();
await br.close();
console.log(hong ? `\n❌ ${hong} mục hỏng.` : '\n✓ Mọi mục đạt.');
process.exit(hong ? 1 : 0);
