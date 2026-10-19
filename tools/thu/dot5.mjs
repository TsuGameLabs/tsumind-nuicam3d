/**
 * ĐỢT 5 - phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs` (dev server :3010). Tham số = tên nhóm.
 *  - fpv:      lái xe máy góc thứ nhất, bẻ lái liên tục: hướng camera đổi ĐỀU mỗi khung (không gai), không lệch mũi xe quá xa.
 *  - lui:      lùi xe máy 4 giây: đầu không quay vòng (góc đầu so với tư thế nghỉ bị chặn), thân không nghiêng.
 *  - bay:      bật bay: chân cao hơn mặt đất >= 0,9 m, thân thẳng đứng, MỘT chân co (hai bàn chân chênh cao).
 *  - nhanVat:  bấm "Nhân vật": camera bay tới trước rồi hộp mới mở.
 *  - den:      L đổi đèn NGAY lúc nhấn (chưa nhả); lùi -> đèn hậu sáng; xe đạp không có đồng hồ tốc độ.
 *  - dieuToc:  ô tô giữ ga: đứng ở biển tốc độ; C giữ tốc độ, nhả ga vẫn giữ; phanh là thôi.
 *  - banDo:    quét cả xã: không nhà / khối OSM / công trình nào lấn lòng đường + hè; cần đèn quay ra đường; ban đêm có đèn chiếu thật.
 *  - hep:      điện thoại nằm ngang: bảng địa danh lên cột giữa, ẩn nhãn BẢN THỬ, không chồng đồng hồ tốc độ.
 *  - album:    Checkin -> ảnh vào Album -> Xem mở hộp (X đóng, Tải về); Cài đặt: hình minh họa theo kiểu lái.
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}', 'ban-do-3d.hoat-canh-xe': '0' };
// Đường tỉnh gần trụ sở (dùng lại tọa độ của bài thử đợt 4 A5).
const DUONG = (gio = 10, them = '') => `/tham-quan.html?gio=${gio}&x=-1812&z=-679&dong=0${them}`;
const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));
const chonMenu = async (p, nut, chu) => {
  await p.click(nut);
  await p.waitForTimeout(150);
  return p.evaluate(([n, c]) => { const b = [...document.querySelector(n).parentElement.querySelectorAll('[role="menuitemradio"]')].find((x) => x.textContent.trim() === c); b?.click(); return Boolean(b); }, [nut, chu]);
};
const giu = async (p, phim, giay) => { for (const k of phim) await p.keyboard.down(k); await choTg(p, giay); for (const k of phim) await p.keyboard.up(k); };
const goc = (a) => Math.atan2(Math.sin(a), Math.cos(a));

await chay({
  async fpv() {
    console.log('GÓC THỨ NHẤT KHI LÁI: bẻ lái mượt');
    const p = await moi(DUONG(), { kho: KHO });
    await chonMenu(p, '#doi-xe', 'Xe máy');
    await doLai(p);
    await p.keyboard.press('KeyV');
    await choTg(p, 1.5);
    await p.keyboard.down('KeyW'); await choTg(p, 2);
    await p.evaluate(() => { window.__ghiCam = []; });
    await p.keyboard.down('KeyA'); await choTg(p, 2.5); await p.keyboard.up('KeyA');
    await p.keyboard.down('KeyD'); await choTg(p, 2.5); await p.keyboard.up('KeyD');
    await p.keyboard.up('KeyW');
    const g = await p.evaluate(() => window.__ghiCam);
    // Tốc độ quay (rad / giây) mỗi khung; gai = khung có tốc độ quay lệch hẳn khung trước VÀ khung sau (khựng rồi vọt).
    const w = [];
    for (let i = 1; i < g.length; i += 1) if (g[i][0] > 0) w.push(goc(g[i][1] - g[i - 1][1]) / g[i][0]);
    let gai = 0;
    for (let i = 1; i < w.length - 1; i += 1) if (Math.abs(w[i] - w[i - 1]) > 1.2 && Math.abs(w[i] - w[i + 1]) > 1.2 && Math.sign(w[i] - w[i - 1]) === Math.sign(w[i] - w[i + 1])) gai += 1;
    kiem(g.length > 6, 'ghi được khung hình', `${g.length} khung`);
    kiem(gai <= Math.max(1, Math.floor(w.length * 0.05)), 'hướng camera đổi đều, không gai khựng / vọt', `${gai} gai / ${w.length} khung`);
    const lechMax = Math.max(...g.map((r) => Math.abs(goc(r[1] - (r[5] + Math.PI)))));
    kiem(lechMax < 0.9, 'camera bám mũi xe (lệch tối đa < 0,9 rad)', lechMax.toFixed(2));
    if (ANH) await p.screenshot({ path: `${ANH}/dot5-fpv-xe-may.png` });
    await p.context().close();
  },

  async lui() {
    console.log('LÙI XE MÁY: đầu không quay vòng, thân không nghiêng');
    const p = await moi(DUONG(), { kho: KHO });
    await chonMenu(p, '#doi-xe', 'Xe máy');
    await doLai(p);
    await p.evaluate(() => { window.__ghiTuThe = true; window.__tuThe(true); });
    await p.keyboard.down('KeyS'); await p.keyboard.down('KeyA'); await choTg(p, 4); await p.keyboard.up('KeyA'); await p.keyboard.up('KeyS');
    const tt = await p.evaluate(() => window.__tuThe());
    const cuoi = tt.slice(-Math.min(40, tt.length));
    const gocDau = Math.max(...cuoi.map((x) => x.gocDau));
    kiem(tt.length > 4, 'ghi được tư thế', `${tt.length} khung`);
    kiem(gocDau < 95, 'đầu ngoái ra sau nhưng không quay vòng (góc đầu < 95 độ)', `${gocDau.toFixed(0)} độ`);
    const lech = Math.max(...cuoi.map((x) => Math.abs(x.dauLech)));
    kiem(lech < 0.3, 'thân không ngả sang một bên khi lùi (đầu lệch ngang < 30 cm)', `${lech.toFixed(2)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot5-lui-xe-may.png` });
    await p.context().close();
  },

  async bay() {
    console.log('BAY TỰ DO: thẳng đứng, co một chân, cách mặt đất >= 1 m');
    const p = await moi(DUONG(), { kho: KHO });
    await p.keyboard.press('KeyB');
    await choTg(p, 3);
    const t = await p.evaluate(() => window.__thanBay());
    const d = await doLai(p);
    kiem(d.camera === 'bay' && t.hien, 'đang bay, nhân vật hiện', d.camera);
    const chanThap = Math.min(t.chanT[1], t.chanP[1]);
    const mat = await p.evaluate(([x, z]) => window.__caoMat?.(x, z) ?? null, [t.chau[0], t.chau[2]]);
    kiem(mat === null || chanThap - mat > 0.85, 'bàn chân thấp nhất cách mặt >= ~1 m', mat === null ? 'không đo được mặt' : `${(chanThap - mat).toFixed(2)} m`);
    kiem(t.dau[1] - t.chau[1] > 0.45, 'thân thẳng đứng (đầu cao hơn xương chậu)', `${(t.dau[1] - t.chau[1]).toFixed(2)} m`);
    kiem(Math.abs(t.chanT[1] - t.chanP[1]) > 0.18, 'một chân co lên (hai bàn chân chênh cao)', `${Math.abs(t.chanT[1] - t.chanP[1]).toFixed(2)} m`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot5-bay-thang-dung.png` });
    await p.context().close();
  },

  async nhanVat() {
    console.log('MỞ "NHÂN VẬT CỦA BẠN": camera bay tới trước rồi hộp mới hiện');
    const p = await moi(DUONG(), { kho: KHO });
    await chonMenu(p, '#doi-xe', 'Xe máy');
    await doLai(p);
    await p.evaluate(() => document.querySelector('#mo-nhan-vat').click());
    const a = await p.evaluate(() => window.__chuyen());
    kiem(a.dang && a.sapMo && !a.mo, 'vừa bấm: đang chuyển cảnh, hộp CHƯA mở', JSON.stringify(a));
    await p.waitForFunction(() => document.querySelector('#tao-nhan-vat').open, null, { timeout: 120000 });
    kiem(!(await p.evaluate(() => window.__chuyen().dang)), 'camera tới nơi rồi hộp mới mở');
    if (ANH) await p.screenshot({ path: `${ANH}/dot5-nhan-vat.png` });
    await p.click('#xong-nhan-vat');
    // Chromium phát sự kiện `close` của dialog ở khung vẽ KẾ TIẾP (máy 1-3 khung/giây = tới 1 giây) - chờ, đừng đo ngay.
    const ve = await p.waitForFunction(() => window.__chuyen().dang, null, { timeout: 30000 }).then(() => true, () => false);
    kiem(ve, 'đóng hộp: camera bay về góc cũ');
    await p.context().close();
  },

  async den() {
    console.log('ĐÈN NHẠY, ĐÈN HẬU, XE ĐẠP');
    const p = await moi(DUONG(20), { kho: KHO });
    await chonMenu(p, '#doi-xe', 'Ô tô 7 chỗ') || await chonMenu(p, '#doi-xe', 'Ô tô');
    await doLai(p);
    await p.keyboard.down('KeyL');
    const che = await p.evaluate(() => window.__denXe().che);
    await p.keyboard.up('KeyL');
    kiem(che === 'cos', 'L đổi đèn NGAY lúc nhấn (chưa nhả phím)', che);
    await p.keyboard.down('KeyS'); await choTg(p, 1.5);
    const hau = (await doLai(p)).denHau;
    await p.keyboard.up('KeyS');
    kiem(hau === true, 'đang lùi: đèn hậu sáng liên tục', String(hau));
    await chonMenu(p, '#doi-xe', 'Xe đạp');
    await doLai(p);
    kiem(await p.evaluate(() => document.querySelector('#dong-ho-toc').hidden), 'xe đạp: không có đồng hồ tốc độ');
    await p.context().close();
  },

  async dieuToc() {
    console.log('ĐIỀU TỐC: giới hạn theo biển, giữ tốc độ');
    const p = await moi(DUONG(), { kho: KHO });
    await chonMenu(p, '#doi-xe', 'Ô tô 7 chỗ') || await chonMenu(p, '#doi-xe', 'Ô tô');
    await doLai(p);
    // 3 giây (khoảng 45 m): lâu hơn là xe có thể đâm vật cản phía trước và đứng 0 km/h - đo nhầm.
    await giu(p, ['KeyW', 'ShiftLeft'], 3);
    const a = await p.evaluate(() => window.__dieuToc());
    kiem(a.gioiHan === null || a.toc * 3.6 <= a.gioiHan + 0.5, 'giữ ga + tăng tốc: không vượt biển', `${(a.toc * 3.6).toFixed(1)} km/h / biển ${a.gioiHan}`);
    await p.keyboard.down('KeyW'); await choTg(p, 1);
    await p.keyboard.press('KeyC');
    await p.keyboard.up('KeyW');
    await choTg(p, 3);
    const b = await p.evaluate(() => window.__dieuToc());
    const dich = b.giu === null ? null : Math.min(b.giu, b.bat && b.gioiHan !== null ? b.gioiHan / 3.6 : Infinity);
    kiem(dich !== null && Math.abs(b.toc - dich) < 0.8, 'C rồi nhả ga: xe giữ tốc độ (biển thấp hơn thì theo biển)', `${(b.toc * 3.6).toFixed(1)} / giữ ${b.giu && (b.giu * 3.6).toFixed(0)} km/h`);
    kiem(await p.evaluate(() => document.querySelector('#dong-ho-toc').classList.contains('dang-giu')), 'đồng hồ báo đang giữ tốc độ');
    if (ANH) await p.screenshot({ path: `${ANH}/dot5-giu-toc.png` });
    await p.keyboard.down('Space'); await choTg(p, 0.5); await p.keyboard.up('Space');
    kiem((await p.evaluate(() => window.__dieuToc())).giu === null, 'phanh: thôi giữ tốc độ');
    await p.context().close();
  },

  async banDo() {
    console.log('QUÉT BẢN ĐỒ: LẤN ĐƯỜNG, ĐÈN ĐƯỜNG');
    const p = await moi(DUONG(21), { kho: { ...KHO, 'ban-do-3d.do-hoa': 'cao' } });
    await choTg(p, 1);
    const q = await p.evaluate(() => window.__quetLanDuong());
    console.log('    ', JSON.stringify(q));
    kiem(q.nhaMau === 0, 'nhà mẫu không lấn đường / hè', `${q.nhaMau} / ${q.tongNhaMau}`);
    kiem(q.osm === 0, 'khối nhà OSM không đè lòng đường', String(q.osm));
    kiem(q.congTrinh.length === 0, 'công trình không lấn đường / hè', `${q.congTrinh.join(', ')} (đã dời ${q.soCongTrinhDoi})`);
    kiem(q.tongDen > 0 && q.denQuayVaoHe === 0, 'mọi cần đèn quay ra lòng đường', `${q.denQuayVaoHe} / ${q.tongDen}`);
    kiem(q.denThat > 0, 'ban đêm: có đèn chiếu thật gần người chơi', String(q.denThat));
    if (ANH) await p.screenshot({ path: `${ANH}/dot5-den-duong-dem.png` });
    await p.context().close();
  },

  async hep() {
    console.log('ĐIỆN THOẠI: BẢNG ĐỊA DANH');
    const p = await moi('/tham-quan.html?gio=10&dong=0', { kho: KHO, khung: { width: 740, height: 360 }, camUng: true });
    await p.waitForFunction(() => !document.querySelector('#dia-danh').hidden, null, { timeout: 120000 }).catch(() => {});
    const r = await p.evaluate(() => {
      const b = document.querySelector('#dia-danh');
      const n = document.querySelector('#nhan-thu');
      return { hien: !b.hidden, cha: b.parentElement.id, nhanAn: getComputedStyle(n).display === 'none', top: b.getBoundingClientRect().top, cao: innerHeight };
    });
    kiem(r.hien, 'đứng ở trụ sở: bảng địa danh hiện');
    kiem(r.cha === 'cot-giua' && r.nhanAn, 'màn hẹp: bảng lên cột giữa, nhãn BẢN THỬ ẩn', JSON.stringify(r));
    kiem(r.top < r.cao * 0.4, 'bảng ở nửa trên màn hình (đồng hồ tốc độ ở đáy không che)', `${Math.round(r.top)} / ${r.cao}`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot5-dien-thoai-dia-danh.png` });
    await p.context().close();
  },

  async album() {
    console.log('CHECKIN, ALBUM, CÀI ĐẶT');
    const p = await moi(DUONG(), { kho: KHO });
    await p.click('#checkin');
    await choTg(p, 3.5);
    await p.waitForTimeout(2600);
    await p.click('#mo-album');
    await p.waitForFunction(() => document.querySelectorAll('#album-ds img').length > 0, null, { timeout: 30000 });
    const nut = await p.evaluate(() => [...document.querySelectorAll('#album-ds button')].map((b) => b.textContent));
    kiem(nut.includes('Xem') && !nut.includes('Tải về'), 'Album: nút "Xem" thay "Tải về"', nut.join(', '));
    await p.evaluate(() => [...document.querySelectorAll('#album-ds button')].find((b) => b.textContent === 'Xem').click());
    kiem(await p.evaluate(() => document.querySelector('#xem-anh').open && document.querySelector('#xem-anh-img').naturalWidth > 0), 'Xem: hộp ảnh nổi mở');
    kiem(await p.evaluate(() => Boolean(document.querySelector('#xem-anh-tai')) && Boolean(document.querySelector('#xem-anh-dong'))), 'có nút X đóng và Tải về');
    if (ANH) await p.screenshot({ path: `${ANH}/dot5-xem-anh.png` });
    await p.click('#xem-anh-dong');
    kiem(await p.evaluate(() => !document.querySelector('#xem-anh').open), 'X đóng ảnh');
    await p.click('#dong-album');
    await p.click('#mo-cai-dat').catch(() => p.evaluate(() => document.querySelector('[aria-controls="cai-dat"], #cai-dat-mo')?.click()));
    await p.waitForTimeout(200);
    await p.click('#cd-the-dieu-khien').catch(() => {});
    await p.selectOption('#kieu-lai', 'nut').catch(() => {});
    const svg = await p.evaluate(() => ({ rect: document.querySelectorAll('#minh-hoa-nut rect').length, chu: document.querySelector('#minh-hoa-nut').textContent, trong: Boolean(document.querySelector('#cd-o-dieu-khien #minh-hoa-nut')) }));
    kiem(svg.trong, 'hình minh họa nút nằm trong thẻ Điều khiển');
    kiem(svg.rect >= 3 && svg.chu.includes('Ga'), 'chọn "nút mũi tên + ga, phanh": hình vẽ bàn đạp Ga / Phanh', JSON.stringify(svg));
    await p.context().close();
  },
});
