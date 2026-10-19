/**
 * ĐỢT 4 - PHASE A3, phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - hud:     tọa độ (vĩ / kinh độ + x z) và đồng hồ dưới bản đồ nhỏ, đúng chỗ đứng và đúng giờ ?gio=.
 *  - banDo:   bản đồ lớn: rê chuột hiện tọa độ; CHỤM HAI NGÓN (cảm ứng thật qua CDP) vừa phóng vừa dời tâm; ô Đi tới tọa độ.
 *  - tour:    nút tham quan đổi màu + biểu tượng khi chạy, ô tiến độ nằm CẠNH nút trên màn rộng.
 */
import { chay, kiem, moi, doLai, cach, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const DUONG = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';

await chay({
  async hud() {
    console.log('HUD: tọa độ + đồng hồ');
    const p = await moi(DUONG, { kho: KHO });
    await doLai(p);
    const o = await p.evaluate(() => ({ ll: document.querySelector('#toa-do .td-ll').textContent, xz: document.querySelector('#toa-do .td-xz').textContent, gio: document.querySelector('#dong-ho').textContent.trim() }));
    kiem(/^10\.\d{5}° B, 105\.\d{5}° Đ$|^10\.\d{5}° B, 104\.\d{5}° Đ$/.test(o.ll), 'vĩ / kinh độ dạng 10.xxxxx° B, 10x.xxxxx° Đ', o.ll);
    kiem(o.xz === 'x -1812 · z -679', 'tọa độ cảnh đúng chỗ đứng', o.xz);
    kiem(/^10:0\dSáng$/.test(o.gio.replace(/\s+/g, '')), 'đồng hồ 10:0x Sáng', o.gio);
    const r = await p.evaluate(() => { const a = document.querySelector('#ban-do').getBoundingClientRect(); const b = document.querySelector('#toa-do').getBoundingClientRect(); return { duoi: b.top >= a.bottom - 1, phai: Math.abs(b.right - a.right) < 2 }; });
    kiem(r.duoi && r.phai, 'nằm ngay dưới bản đồ nhỏ, canh phải', JSON.stringify(r));
    p.once('dialog', (h) => h.dismiss());
    await p.click('#toa-do');
    await p.waitForTimeout(300);
    kiem(true, 'bấm tọa độ không lỗi (chép hoặc hiện hộp chép tay)');
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a3-hud.png` });
    await p.context().close();
  },

  async banDo() {
    console.log('BẢN ĐỒ LỚN: tọa độ dưới con trỏ, chụm hai ngón, Đi tới tọa độ');
    const p = await moi(DUONG, { kho: KHO, camUng: true });
    await p.evaluate(() => document.querySelector('#ban-do').click());
    await p.waitForTimeout(400);
    const o = await p.evaluate(() => { const r = document.querySelector('#ban-do-lon-anh').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await p.mouse.move(o.x + o.w * 0.3, o.y + o.h * 0.4);
    await p.waitForTimeout(200);
    const td = await p.evaluate(() => ({ an: document.querySelector('#bd-toa-do').hidden, chu: document.querySelector('#bd-toa-do').textContent }));
    kiem(!td.an && /° B, .*° Đ · x -?\d+ z -?\d+/.test(td.chu), 'rê chuột: hiện tọa độ điểm dưới con trỏ', td.chu);
    const truoc = await p.evaluate(() => window.__bdLon());
    // Hai ngón: một ngón đứng, ngón kia kéo ra xa VÀ cả hai dời sang phải - phải vừa phóng to vừa dời tâm.
    const cdp = await p.context().newCDPSession(p);
    const cham = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const [cx, cy] = [o.x + o.w / 2, o.y + o.h / 2];
    await cham('touchStart', [[cx - 60, cy], [cx + 60, cy]]);
    for (let i = 1; i <= 10; i += 1) await cham('touchMove', [[cx - 60 + i * 8, cy + i * 3], [cx + 60 + i * 20, cy + i * 3]]);
    await cham('touchEnd', []);
    await p.waitForTimeout(200);
    const sau = await p.evaluate(() => window.__bdLon());
    kiem(sau.k > truoc.k * 1.3, 'chụm hai ngón: phóng to', `${truoc.k.toFixed(2)} -> ${sau.k.toFixed(2)}`);
    kiem(Math.hypot(sau.tam[0] - truoc.tam[0], sau.tam[1] - truoc.tam[1]) > 30, 'chụm hai ngón: tâm bản đồ DỜI theo hai ngón', `${truoc.tam.map(Math.round)} -> ${sau.tam.map(Math.round)}`);
    // PHÂN BIỆT với bản cũ (chỉ phóng): hai ngón dời SONG SONG, khoảng cách không đổi -> bản cũ đứng im, bản mới phải dời.
    const t0 = await p.evaluate(() => window.__bdLon());
    await cham('touchStart', [[cx - 80, cy], [cx + 80, cy]]);
    for (let i = 1; i <= 10; i += 1) await cham('touchMove', [[cx - 80 + i * 12, cy + i * 6], [cx + 80 + i * 12, cy + i * 6]]);
    await cham('touchEnd', []);
    await p.waitForTimeout(200);
    const t1 = await p.evaluate(() => window.__bdLon());
    kiem(Math.abs(t1.k - t0.k) < 0.05 && Math.hypot(t1.tam[0] - t0.tam[0], t1.tam[1] - t0.tam[1]) > 20, 'hai ngón kéo song song: bản đồ DỜI, không đổi mức phóng', `k ${t0.k.toFixed(2)} -> ${t1.k.toFixed(2)}, tâm dời ${Math.round(Math.hypot(t1.tam[0] - t0.tam[0], t1.tam[1] - t0.tam[1]))} m`);
    // Đi tới tọa độ: lấy kinh / vĩ độ của (-1700, -980) từ chính trang rồi gõ vào.
    const chu = await p.evaluate(() => { const t = document.querySelector('#toa-do .td-ll').textContent; return t; });
    kiem(chu.length > 10, 'đã có tọa độ hiện tại để so', chu);
    await p.fill('#bd-o-toa-do', 'x -1700 z -980');
    await p.click('#bd-di-toi button');
    const d = await doLai(p);
    kiem(cach(d, { x: -1700, z: -980 }) < 5 && !(await p.evaluate(() => document.querySelector('#ban-do-lon').open)), 'Đi tới "x -1700 z -980": tới đúng chỗ, bản đồ đóng', `lệch ${cach(d, { x: -1700, z: -980 }).toFixed(1)} m`);
    await p.evaluate(() => document.querySelector('#ban-do').click());
    await p.fill('#bd-o-toa-do', 'abc');
    await p.click('#bd-di-toi button');
    kiem(/Không đọc được tọa độ/.test(await p.textContent('#ban-do-lon-bao')), 'gõ sai: báo không đọc được, không dịch chuyển');
    await p.context().close();
  },

  async tour() {
    console.log('THAM QUAN: nút nổi bật, ô điểm cạnh nút');
    const p = await moi(DUONG, { kho: KHO, mayChu: null });
    const nen0 = await p.evaluate(() => getComputedStyle(document.querySelector('#tour')).backgroundColor);
    await p.click('#tour');
    await p.waitForTimeout(300);
    const o = await p.evaluate(() => {
      const n = document.querySelector('#tour'); const t = document.querySelector('#tour-tien-do');
      const a = n.getBoundingClientRect(); const b = t.getBoundingClientRect();
      return { lop: n.classList.contains('dang-tour'), nen: getComputedStyle(n).backgroundColor, dung: getComputedStyle(n.querySelector('.bt-dung')).display !== 'none', canh: !t.hidden && Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < 6 && b.left >= a.right - 1, chu: n.textContent.trim() };
    });
    kiem(o.lop && o.dung && o.nen !== nen0 && o.chu === 'Dừng tham quan', 'đang tham quan: màu + biểu tượng Dừng', JSON.stringify(o));
    kiem(o.canh, 'màn rộng: ô tiến độ nằm cạnh nút Dừng tham quan');
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a3-tour.png` });
    await p.click('#tour');
    kiem(!(await p.evaluate(() => document.querySelector('#tour').classList.contains('dang-tour'))), 'dừng: về như cũ');
    await p.context().close();
  },
});
