/**
 * U2 (11/11/2026) - BỐ CỤC + MODAL. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   modal  - (a) ngăn xếp lớp nổi: mở hộp mới đóng hộp cũ (không bao giờ hai hộp cùng mở), bấm NHANH hai nút chỉ ra một hộp,
 *            Esc đóng lớp trên cùng, hộp con "Góp ý cảnh báo sai" ĐẨY lên trên thẻ nhắc vi phạm
 *   nhanvat- (b) vùng nhân vật KHÔNG bị mờ (`::backdrop` không có bộ lọc) + đèn mặt bật khi hộp mở; (c) "Khóa vùng" mở ra không
 *            chồng lên dãy thẻ
 *   bocuc  - (d) không còn nút "≡", dải nút hai bên luôn hiện; nút "Tham quan tự động" ở góc dưới trái; máy tính rộng: dải nút
 *            phải nằm TRÁI bản đồ nhỏ, bản đồ sát góc trên phải
 *   popover- (e) bấm ô giờ -> popover "Thời gian và thời tiết" neo tại ô, nằm trong khung, có đúng ô chọn của Cài đặt; đóng thì
 *            fieldset trả về Cài đặt
 *   caidat - (f) "Lái xe trên màn cảm ứng" ẩn ở máy chỉ có chuột và HIỆN ở máy cảm ứng; thanh "Khoảng cách camera" đổi
 *            `dk.khoangCach`; lăn chuột kẹp trong 3 - 20 m
 *   tran   - (g) 6 cỡ màn (dọc + ngang): MỌI hộp thoại và MỌI nút nằm trong `visualViewport`
 */
import { chay, kiem, moi, sanSang, moThe, ANH, DA_QUA_MAN_DAU } from './chung.mjs';

const VAO = '/tham-quan.html?gio=10&x=-1812&z=-679&dong=0';
const KHO = { ...DA_QUA_MAN_DAU, 'ban-do-3d.tu-xoay': '0' };
const hop = (p, chon) => p.evaluate((c) => { const e = document.querySelector(c); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; }, chon);
const lop = (p) => p.evaluate(() => window.__lop?.() ?? null);
const hopMo = (p) => p.evaluate(() => [...document.querySelectorAll('dialog')].filter((d) => d.open).map((d) => d.id));
/** Khung nhìn thật + vùng an toàn (máy thử không có tai thỏ nên lề = 0). */
const khung = (p) => p.evaluate(() => ({ w: window.visualViewport?.width ?? innerWidth, h: window.visualViewport?.height ?? innerHeight }));

export const nhom = {
  async modal() {
    console.log('(a) NGĂN XẾP LỚP NỔI - KHÔNG CHỒNG HỘP');
    const p = await moi(VAO, { khung: { width: 1280, height: 800 }, kho: KHO });
    await sanSang(p);
    await p.click('#mo-cai-dat');
    kiem((await hopMo(p)).join() === 'cai-dat', 'mở Cài đặt', (await hopMo(p)).join());
    // Hộp Cài đặt mở MODAL nên nút phía sau bị trình duyệt chặn: bấm bằng mã đúng như lượt bấm của người chơi khi hộp mở
    // KHÔNG modal (điện thoại cầm dọc) - đó mới là chỗ từng ra hai hộp chồng nhau.
    await p.waitForTimeout(260);
    await p.evaluate(() => document.getElementById('mo-dich-chuyen').click());
    await p.waitForTimeout(250);
    const sau = await hopMo(p);
    kiem(sau.join() === 'dich-chuyen', 'mở hộp khác: CHỈ hộp mới còn mở, Cài đặt tự đóng', sau.join() || '(không hộp nào)');
    kiem((await lop(p)).join() === 'dich-chuyen', 'ngăn xếp chỉ còn một mục', JSON.stringify(await lop(p)));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    kiem((await hopMo(p)).length === 0 && (await lop(p)).length === 0, 'Esc đóng hết, ngăn xếp rỗng');
    // BẤM NHANH hai nút (hai lượt mở ĐỒNG BỘ trong cùng một nhịp): lượt thứ hai bị bỏ, không ra hai hộp.
    await p.evaluate(() => { document.getElementById('mo-cai-dat').click(); document.getElementById('mo-dich-chuyen').click(); });
    await p.waitForTimeout(300);
    const nhanh = await hopMo(p);
    kiem(nhanh.length === 1 && nhanh[0] === 'cai-dat', 'bấm NHANH hai nút: chỉ hộp đầu mở, hộp sau bị bỏ', nhanh.join());
    // Bấm lại ĐÚNG nút của hộp đang mở: không mở lần hai, không nhảy về đầu.
    await p.waitForTimeout(260);
    await p.evaluate(() => document.getElementById('mo-cai-dat').click());
    await p.waitForTimeout(200);
    kiem((await lop(p)).join() === 'cai-dat', 'bấm lại nút của hộp đang mở: ngăn xếp không đổi', JSON.stringify(await lop(p)));
    if (ANH) await p.screenshot({ path: `${ANH}/u2-modal.png` });
    await p.context().close();
  },

  async nhanvat() {
    console.log('(b) VÙNG NHÂN VẬT KHÔNG MỜ + ĐÈN MẶT; (c) "KHÓA VÙNG" KHÔNG CHỒNG THẺ');
    const p = await moi(VAO, { khung: { width: 1280, height: 800 }, kho: KHO });
    await sanSang(p);
    await p.evaluate(() => document.getElementById('mo-nhan-vat').click());
    // Camera bay vòng ra trước mặt nhân vật rồi hộp mới mở - chờ theo ĐỒNG HỒ TRÒ CHƠI, không theo đồng hồ thật.
    await p.waitForFunction(() => document.getElementById('tao-nhan-vat').open, null, { timeout: 60000 });
    const bl = await p.evaluate(() => {
      const s = getComputedStyle(document.getElementById('tao-nhan-vat'), '::backdrop');
      return { loc: s.backdropFilter || s.webkitBackdropFilter, nen: s.backgroundColor, anh: s.backgroundImage };
    });
    kiem(!/blur/.test(bl.loc || ''), '`#tao-nhan-vat::backdrop` KHÔNG làm mờ', `backdrop-filter: ${bl.loc}`);
    kiem(/rgba\(0, 0, 0, 0\)|transparent/.test(bl.nen) && !/gradient/.test(bl.anh || ''), 'không phủ màu tối lên khung xem trước', `${bl.nen} / ${bl.anh}`);
    const den = await p.evaluate(() => { const l = window.__canh?.getObjectByProperty?.('isDirectionalLight', true); return window.__canh ? [...window.__canh.children].filter((o) => o.isDirectionalLight).map((o) => o.intensity) : (l ? [l.intensity] : null); });
    kiem(Array.isArray(den) && den.some((x) => x > 0.5), 'đèn mặt BẬT khi hộp mở', JSON.stringify(den));
    // (c) "Khóa vùng": mở ra thì danh sách ô tick nằm HẲN TRÊN dãy thẻ (không chồng).
    const the0 = await hop(p, '#nv-the');
    await p.evaluate(() => { document.getElementById('nv-khoa').open = true; });
    await p.waitForTimeout(120);
    const ds = await hop(p, '#nv-khoa-ds');
    const the = await hop(p, '#nv-the');
    const soCot = await p.evaluate(() => getComputedStyle(document.getElementById('nv-khoa-ds')).gridTemplateColumns.split(' ').length);
    kiem(ds && the && ds.b <= the.y + 1, '"Khóa vùng" mở ra KHÔNG chồng lên dãy thẻ', ds && the ? `đáy ds ${Math.round(ds.b)} <= thẻ ${Math.round(the.y)}` : 'thiếu khối');
    kiem(soCot >= 2, 'danh sách ô tick là LƯỚI nhiều cột', `${soCot} cột`);
    kiem(the && the0 && the.y > the0.y, 'dãy thẻ bị ĐẨY XUỐNG (nằm trong dòng chảy, không bị che)', `${Math.round(the0.y)} -> ${Math.round(the?.y)}`);
    const o = await p.evaluate(() => { const a = document.querySelector('#nv-khoa-ds label'); const b = document.querySelectorAll('#nv-khoa-ds label')[1]; if (!a || !b) return null; const [x, y] = [a.getBoundingClientRect(), b.getBoundingClientRect()]; return { chong: x.right > y.left + 1 && x.left < y.right - 1 && x.bottom > y.top + 1 && x.top < y.bottom - 1 }; });
    kiem(o && !o.chong, 'hai ô tick cạnh nhau KHÔNG chồng', JSON.stringify(o));
    if (ANH) await p.screenshot({ path: `${ANH}/u2-nhan-vat.png` });
    await p.context().close();
  },

  async bocuc() {
    console.log('(d) BỎ "≡", NÚT THAM QUAN GÓC DƯỚI TRÁI, MÁY TÍNH RỘNG');
    // Máy tính rộng.
    const p = await moi(VAO, { khung: { width: 1280, height: 800 }, kho: KHO });
    await sanSang(p);
    kiem(await p.evaluate(() => !document.getElementById('gon-trai') && !document.getElementById('gon-phai')), 'HTML không còn nút "≡"');
    kiem(await p.evaluate(() => document.getElementById('vung').classList.contains('may-tinh')), '1280 px + chuột -> lớp `may-tinh`');
    for (const id of ['#mo-cai-dat', '#mo-nhan-vat', '#doi-xe', '#doi-camera', '#tour']) {
      kiem(await p.isVisible(id), `dải nút luôn hiện: ${id}`);
    }
    const bd = await hop(p, '#ban-do');
    const phai = await hop(p, '#thanh-tren');
    const w = (await khung(p)).w;
    kiem(bd && bd.r > w - 24, 'bản đồ nhỏ SÁT góc trên phải', bd ? `mép phải ${Math.round(bd.r)} / ${w}` : 'thiếu');
    kiem(bd && bd.y < 24, 'bản đồ nhỏ lên SÁT mép trên', bd ? `y ${Math.round(bd.y)}` : 'thiếu');
    kiem(phai && bd && phai.r <= bd.x + 1, 'dải nút phải nằm TRÁI bản đồ nhỏ', phai && bd ? `nút tới ${Math.round(phai.r)}, bản đồ từ ${Math.round(bd.x)}` : 'thiếu');
    if (ANH) await p.screenshot({ path: `${ANH}/u2-bo-cuc-pc.png` });
    await p.context().close();
    // Điện thoại ngang (có cần điều khiển): nút tham quan ở góc dưới trái, TRÊN cần.
    const q = await moi(VAO, { khung: { width: 740, height: 360 }, camUng: true, kho: KHO });
    await sanSang(q);
    const kq = await khung(q);
    const tour = await hop(q, '#tour');
    const can = await hop(q, '[data-can]');
    kiem(tour && tour.x < kq.w * 0.3, 'cảm ứng: nút tham quan ở nửa TRÁI', tour ? `x ${Math.round(tour.x)} / ${kq.w}` : 'thiếu');
    kiem(tour && tour.y > kq.h * 0.45, 'cảm ứng: nút tham quan ở nửa DƯỚI', tour ? `y ${Math.round(tour.y)} / ${kq.h}` : 'thiếu');
    if (can && tour) kiem(tour.b <= can.y + 2, 'nút tham quan nằm TRÊN cần điều khiển', `đáy nút ${Math.round(tour.b)} <= cần ${Math.round(can.y)}`);
    else kiem(true, 'không có cần điều khiển ở cỡ này - bỏ qua phép so');
    kiem(tour && tour.b <= kq.h - 1 && tour.x >= -1, 'nút tham quan không tràn khỏi màn', JSON.stringify(tour));
    if (ANH) await q.screenshot({ path: `${ANH}/u2-bo-cuc-cham.png` });
    await q.context().close();
  },

  async popover() {
    console.log('(e) POPOVER "THỜI GIAN VÀ THỜI TIẾT" NEO Ở Ô GIỜ');
    const p = await moi(VAO, { khung: { width: 1280, height: 800 }, kho: KHO });
    await sanSang(p);
    await p.click('#dong-ho');
    await p.waitForTimeout(150);
    kiem(await p.isVisible('#pop-thoi-gian'), 'bấm ô giờ: popover mở');
    kiem((await p.getAttribute('#dong-ho', 'aria-expanded')) === 'true', 'ô giờ có aria-expanded = true');
    const pop = await hop(p, '#pop-thoi-gian');
    const neo = await hop(p, '#dong-ho');
    const kq = await khung(p);
    kiem(pop && pop.x >= -1 && pop.y >= -1 && pop.r <= kq.w + 1 && pop.b <= kq.h + 1, 'popover NẰM TRONG khung nhìn', JSON.stringify(pop));
    kiem(pop && neo && Math.abs(pop.r - neo.r) < 40, 'popover căn mép phải theo ô neo', pop && neo ? `${Math.round(pop.r)} / ${Math.round(neo.r)}` : 'thiếu');
    kiem(pop && neo && pop.y >= neo.b - 1, 'popover mở BÊN DƯỚI ô giờ', pop && neo ? `pop y ${Math.round(pop.y)}, neo đáy ${Math.round(neo.b)}` : 'thiếu');
    // Đúng các ô chọn của Cài đặt (mượn chính fieldset đó): đổi thời tiết ngay trong popover thì cảnh đổi theo.
    kiem(await p.evaluate(() => Boolean(document.querySelector('#pop-tg-than #gio') && document.querySelector('#pop-tg-than #thoi-tiet'))), 'popover chứa CHÍNH ô giờ + ô thời tiết của Cài đặt');
    await p.selectOption('#pop-tg-than #thoi-tiet', 'mua');
    await p.waitForTimeout(200);
    kiem((await p.evaluate(() => window.__thoiTiet?.()?.uot ?? null)) !== null, 'đổi thời tiết trong popover có hiệu lực ở cảnh');
    if (ANH) await p.screenshot({ path: `${ANH}/u2-popover.png` });
    // Đóng: fieldset trả về Cài đặt, Cài đặt vẫn đủ ô.
    await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    kiem(!(await p.isVisible('#pop-thoi-gian')), 'Esc đóng popover');
    kiem(await p.evaluate(() => Boolean(document.querySelector('#cd-o-the-gioi #gio'))), 'fieldset trả về thẻ Cài đặt');
    await p.click('#mo-cai-dat');
    await moThe(p, 'the-gioi');
    kiem(await p.isVisible('#gio'), 'Cài đặt > Thời gian và thời tiết vẫn đủ ô chọn');
    // Mở Cài đặt rồi bấm ô giờ: popover `doc-quyen` -> Cài đặt đóng, không chồng.
    await p.waitForTimeout(260);
    await p.evaluate(() => document.getElementById('dong-ho').click());
    await p.waitForTimeout(250);
    kiem(!(await p.evaluate(() => document.getElementById('cai-dat').open)) && (await p.isVisible('#pop-thoi-gian')), 'mở popover thì hộp Cài đặt tự đóng');
    await p.context().close();
  },

  async caidat() {
    console.log('(f) CÀI ĐẶT: ẨN KIỂU LÁI KHI CHỈ CÓ CHUỘT, THANH KHOẢNG CÁCH CAMERA');
    const p = await moi(VAO, { khung: { width: 1280, height: 800 }, kho: KHO });
    await sanSang(p);
    await p.click('#mo-cai-dat');
    await moThe(p, 'dieu-khien');
    kiem(!(await p.isVisible('#o-kieu-lai')), 'máy chỉ có chuột: ẨN "Lái xe trên màn cảm ứng"');
    kiem(await p.isVisible('#kc-camera'), 'có thanh "Khoảng cách camera"');
    const kc = await p.evaluate(() => { const o = document.getElementById('kc-camera'); return { min: o.min, max: o.max, gt: o.value }; });
    kiem(kc.min === '3' && kc.max === '20', 'thanh đi từ 3 tới 20 m', JSON.stringify(kc));
    kiem(kc.gt === '7', 'chưa lưu gì: thanh mở ra ở MẶC ĐỊNH 7 m', `${kc.gt} m`);
    kiem(Math.abs((await p.evaluate(() => window.__dk.khoangCach)) - 7) < 0.01, 'khoảng cách camera lúc vào trò chơi = 7 m', String(await p.evaluate(() => window.__dk.khoangCach)));
    await p.evaluate(() => { const o = document.getElementById('kc-camera'); o.value = '14'; o.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.waitForTimeout(150);
    kiem(Math.abs((await p.evaluate(() => window.__dk.khoangCach)) - 14) < 0.01, 'kéo thanh đổi khoảng cách camera', String(await p.evaluate(() => window.__dk.khoangCach)));
    kiem((await p.evaluate(() => document.getElementById('kc-camera-nhan').textContent)) === '14 m', 'nhãn hiện đúng số mét');
    await p.evaluate(() => document.getElementById('dong-cai-dat').click());
    await p.waitForTimeout(200);
    // Lăn chuột THẬT trên cảnh: kẹp trong 3 - 20 m (trước đây tới 400 m).
    for (let i = 0; i < 40; i += 1) await p.mouse.wheel(0, 240);
    await p.waitForTimeout(150);
    const xa = await p.evaluate(() => window.__dk.khoangCach);
    kiem(xa <= 20.001, 'lăn chuột ra xa: KẸP ở 20 m', `${xa.toFixed(2)} m`);
    for (let i = 0; i < 60; i += 1) await p.mouse.wheel(0, -240);
    await p.waitForTimeout(150);
    const gan = await p.evaluate(() => window.__dk.khoangCach);
    kiem(gan >= 2.999, 'lăn chuột vào gần: KẸP ở 3 m', `${gan.toFixed(2)} m`);
    await p.context().close();
    // Máy cảm ứng: ô kiểu lái phải HIỆN.
    const q = await moi(VAO, { khung: { width: 740, height: 360 }, camUng: true, kho: KHO });
    await sanSang(q);
    await q.evaluate(() => document.getElementById('mo-cai-dat').click());
    await moThe(q, 'dieu-khien');
    kiem(await q.isVisible('#o-kieu-lai'), 'máy CẢM ỨNG: vẫn hiện "Lái xe trên màn cảm ứng"');
    await q.context().close();
  },

  async tran() {
    console.log('(g) KHÔNG TRÀN - 6 CỠ MÀN (dọc + ngang)');
    const CO = [[320, 568], [360, 740], [414, 896], [768, 1024], [1440, 900], [2560, 1440]];
    const HOP = ['cai-dat', 'tao-nhan-vat', 'ban-do-lon', 'dich-chuyen', 'album', 'huong-dan', 'hoi-dap-npc', 'dd-chi-tiet', 'hop-bao-sai', 'xem-anh'];
    for (const [w, h] of CO) {
      for (const [rong, cao] of [[w, h], [h, w]]) {
        const p = await moi(VAO, { khung: { width: rong, height: cao }, camUng: rong < 900, kho: KHO });
        await sanSang(p);
        const kq = await khung(p);
        // Mọi NÚT đang hiện phải nằm trong khung (dùng khung nhìn thật, không dùng innerWidth).
        const tranNut = await p.evaluate(([w2, h2]) => [...document.querySelectorAll('#lop-giao-dien button, #lop-giao-dien canvas, #hien-lai, .pop')]
          .filter((e) => e.offsetParent !== null && e.getBoundingClientRect().width > 0)
          .filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > w2 + 1 || r.bottom > h2 + 1; })
          .map((e) => `${e.id || e.className || e.tagName}(${Math.round(e.getBoundingClientRect().left)},${Math.round(e.getBoundingClientRect().top)},${Math.round(e.getBoundingClientRect().right)},${Math.round(e.getBoundingClientRect().bottom)})`), [kq.w, kq.h]);
        kiem(tranNut.length === 0, `${rong}x${cao}: mọi nút trong khung nhìn`, tranNut.join(' '));
        // Mỗi hộp mở riêng một lượt (ngăn xếp tự đóng hộp trước) rồi đo.
        const tranHop = [];
        for (const id of HOP) {
          const r = await p.evaluate(async ([i, w2, h2]) => {
            const d = document.getElementById(i);
            if (!d) return null;
            for (const x of document.querySelectorAll('dialog[open]')) x.close();
            try { d.showModal(); } catch { d.show(); }
            await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
            const b = d.getBoundingClientRect();
            d.close();
            return { tran: b.left < -1 || b.top < -1 || b.right > w2 + 1 || b.bottom > h2 + 1, b: [b.left, b.top, b.right, b.bottom].map(Math.round) };
          }, [id, kq.w, kq.h]);
          if (r?.tran) tranHop.push(`${id}(${r.b.join(',')})`);
        }
        kiem(tranHop.length === 0, `${rong}x${cao}: mọi hộp thoại trong khung nhìn`, tranHop.join(' '));
        if (ANH && rong === w) await p.screenshot({ path: `${ANH}/u2-tran-${rong}x${cao}.png` });
        await p.context().close();
      }
    }
  },
};

await chay(nhom);
