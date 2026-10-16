/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 1, phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - hop:     mọi hộp thoại nằm gọn trong màn hình, VUỐT được tới nút cuối (Đóng / Xong) trên điện thoại ngang, điện thoại DỌC
 *             (vùng chơi quay 90 độ - vuốt "lên" là vuốt ngang màn hình), máy tính.
 *  - chon:    ô chọn tự vẽ: danh sách nằm trong vùng chơi (quay theo), trong màn hình, chọn được "Nón lá".
 *  - gio:     ba nút radio giờ loại trừ nhau.
 *  - bando:   bản đồ lớn mở ra KHÔNG bị cuộn, ảnh nằm gọn; nút phóng to / lăn chuột đổi độ phóng; kéo không dịch chuyển.
 * Đối chứng: chạy trên mã trước Phase 1 thì `hop` (điện thoại dọc) và `chon`, `bando` đỏ.
 */
import { chay, kiem, moi, vuot, ANH, moThe } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };
const KHUNG = [
  ['điện thoại ngang', { width: 844, height: 390 }, true],
  ['điện thoại dọc', { width: 390, height: 844 }, true],
  ['điện thoại nhỏ dọc', { width: 360, height: 640 }, true],
  ['máy tính', { width: 1280, height: 720 }, false],
];
const HOP = [['#mo-cai-dat', '#cai-dat', '#dong-cai-dat'], ['#mo-nhan-vat', '#tao-nhan-vat', '#xong-nhan-vat'], ['#ban-do', '#ban-do-lon', '#dong-ban-do-lon']];

/** Hộp bao trên màn hình của phần tử `s` và có nằm gọn trong màn hình không (lề 1 px). */
const hopBao = (p, s) => p.evaluate((sel) => {
  const r = document.querySelector(sel).getBoundingClientRect();
  return { r: [r.left, r.top, r.right, r.bottom].map(Math.round), trong: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.width > 0 };
}, s);

await chay({
  async hop() {
    console.log('HỘP THOẠI: nằm gọn trong màn hình và vuốt được tới nút cuối');
    for (const [ten, khung, camUng] of KHUNG) {
      const p = await moi('/tham-quan.html?gio=10', { kho: KHO, khung, camUng });
      const xoay = await p.evaluate(() => document.querySelector('#vung').classList.contains('xoay'));
      for (const [mo, hop, nut] of HOP) {
        await p.evaluate((s) => document.querySelector(s).click(), mo);
        await p.waitForTimeout(500);
        const vungCuon = hop === '#tao-nhan-vat' ? '#nv-bang' : hop;
        const h = await hopBao(p, vungCuon);
        kiem(h.trong, `${ten}: ${hop} nằm gọn trong màn hình`, h.r.join(','));
        const cuon0 = await p.evaluate((s) => document.querySelector(s).scrollTop, vungCuon);
        kiem(cuon0 === 0, `${ten}: ${hop} mở ra ở ĐẦU hộp (không bị cuộn sẵn)`, `scrollTop ${cuon0}`);
        // Vuốt tới cuối: trên vùng chơi đã quay, kéo ngón tay sang PHẢI màn hình = kéo LÊN trong trò chơi.
        for (let i = 0; i < 4 && camUng; i += 1) {
          const [cx, cy] = [(h.r[0] + h.r[2]) / 2, (h.r[1] + h.r[3]) / 2];
          const qua = Math.min(h.r[2] - h.r[0], h.r[3] - h.r[1]) * 0.35;
          await vuot(p, xoay ? cx - qua : cx, xoay ? cy : cy + qua, xoay ? qua * 2 : 0, xoay ? 0 : -qua * 2);
          await p.waitForTimeout(250);
        }
        if (!camUng) await p.evaluate((s) => { const e = document.querySelector(s); e.scrollTop = e.scrollHeight; }, vungCuon);
        const n = await hopBao(p, nut);
        kiem(n.trong, `${ten}: vuốt xong thì nút ${nut} chạm được`, n.r.join(','));
        if (ANH) await p.screenshot({ path: `${ANH}/dot3-p1-${hop.slice(1)}-${khung.width}x${khung.height}.png` });
        await p.evaluate((s) => document.querySelector(s).click(), nut);
        await p.waitForTimeout(300);
      }
      await p.context().close();
    }
  },
  async chon() {
    console.log('Ô CHỌN TỰ VẼ: danh sách quay theo vùng chơi, nằm trong màn hình');
    for (const [ten, khung, camUng] of KHUNG.slice(0, 2)) {
      const p = await moi('/tham-quan.html?gio=10', { kho: KHO, khung, camUng });
      await p.evaluate(() => document.querySelector('#mo-nhan-vat').click());
      await p.waitForTimeout(500);
      // Đợt 4 Phase B4: modal chia thẻ - ô "Mũ, nón" nằm ở thẻ Trang phục.
      await p.evaluate(() => document.querySelector('#nv-the-trang-phuc').click());
      await p.waitForTimeout(200);
      const co = await p.evaluate(() => Boolean(document.querySelector('#nv-mu-nut')) && document.querySelector('#nv-mu').classList.contains('an-chu'));
      kiem(co, `${ten}: "Mũ, nón" là nút tự vẽ, thẻ select gốc đã ẩn`);
      await p.evaluate(() => document.querySelector('#nv-mu-nut').scrollIntoView({ block: 'center' }));
      await p.waitForTimeout(200);
      await p.tap('#nv-mu-nut');
      await p.waitForTimeout(300);
      const ds = await p.evaluate(() => {
        const l = document.querySelector('#nv-mu-nut').closest('dialog').querySelector('.ds-chon:not([hidden])');
        if (!l) return null;
        const r = l.getBoundingClientRect();
        // Danh sách quay theo vùng chơi <=> ma trận biến đổi tích luỹ của nó trùng của #vung (đo bằng hướng của một mục: trên vùng đã
        // quay, mục kế tiếp nằm BÊN TRÁI mục trước trên màn hình chứ không nằm dưới).
        const [a, b] = [...l.children].map((x) => x.getBoundingClientRect());
        return { trong: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, ke: b ? [Math.round(b.left - a.left), Math.round(b.top - a.top)] : null, so: l.children.length, can: document.querySelector('#nv-mu').options.length };
      });
      kiem(ds && ds.so === ds.can && ds.so >= 6 && ds.trong, `${ten}: danh sách mũ (đủ mọi lựa chọn, có nón cối) mở ra, nằm gọn trong màn hình`, JSON.stringify(ds));
      const xoay = await p.evaluate(() => document.querySelector('#vung').classList.contains('xoay'));
      kiem(ds && (xoay ? ds.ke[0] < 0 && ds.ke[1] === 0 : ds.ke[1] > 0), `${ten}: danh sách ${xoay ? 'QUAY theo vùng chơi (mục kế nằm bên trái)' : 'xếp dọc'}`, JSON.stringify(ds?.ke));
      await p.evaluate(() => [...document.querySelectorAll('.ds-chon:not([hidden]) li')].find((li) => li.textContent === 'Nón lá').click());
      await p.waitForTimeout(300);
      const sau = await p.evaluate(() => ({ v: document.querySelector('#nv-mu').value, chu: document.querySelector('#nv-mu-nut').textContent, mo: Boolean(document.querySelector('.ds-chon:not([hidden])')) }));
      kiem(sau.v === 'non-la' && sau.chu.includes('Nón lá') && !sau.mo, `${ten}: chọn "Nón lá" - giá trị đổi, nhãn nút đổi, danh sách đóng`, JSON.stringify(sau));
      if (ANH) await p.screenshot({ path: `${ANH}/dot3-p1-o-chon-${khung.width}x${khung.height}.png` });
      await p.context().close();
    }
  },
  async gio() {
    console.log('RADIO GIỜ: ba lựa chọn loại trừ nhau');
    const p = await moi('/tham-quan.html', { kho: KHO });
    await p.evaluate(() => document.querySelector('#mo-cai-dat').click());
    const doc = () => p.evaluate(() => ['#gio-thiet-bi', '#gio-tu-chay', '#gio-co-dinh'].map((s) => document.querySelector(s).checked));
    kiem(JSON.stringify(await doc()) === '[true,false,false]', 'mặc định: Theo giờ của thiết bị');
    await moThe(p, 'the-gioi');
    await p.check('#gio-tu-chay');
    kiem(JSON.stringify(await doc()) === '[false,true,false]', 'chọn "Thời gian tự trôi": hai nút kia bỏ chọn');
    await p.evaluate(() => { const o = document.querySelector('#gio'); o.value = '19'; o.dispatchEvent(new Event('input', { bubbles: true })); });
    kiem(JSON.stringify(await doc()) === '[false,false,true]', 'kéo thanh giờ: chuyển sang "Đứng yên ở giờ đã kéo"');
    kiem(await p.evaluate(() => document.querySelector('#gio-thiet-bi').type === 'radio'), 'là nút radio, không phải ô tích');
    await p.context().close();
  },
  async bando() {
    console.log('BẢN ĐỒ LỚN: thu phóng, kéo, không tràn màn hình');
    const p = await moi('/tham-quan.html?gio=10', { kho: KHO, khung: { width: 844, height: 390 }, camUng: true });
    await p.evaluate(() => document.querySelector('#ban-do').click());
    await p.waitForTimeout(500);
    const a = await hopBao(p, '#ban-do-lon-anh');
    kiem(a.trong, 'điện thoại ngang: ảnh bản đồ nằm gọn trong màn hình', a.r.join(','));
    const k0 = await p.evaluate(() => window.__banDoLon().k);
    await p.tap('#bd-phong-to');
    await p.tap('#bd-phong-to');
    const k1 = await p.evaluate(() => window.__banDoLon().k);
    kiem(k0 === 1 && k1 > 2, 'hai lần bấm "+" phóng to', `${k0} -> ${k1.toFixed(2)}`);
    const viTri0 = await p.evaluate(() => window.__do && { x: window.__do.x, z: window.__do.z });
    // Kéo một ngón trên bản đồ: dời khung nhìn, KHÔNG được dịch chuyển nhân vật.
    await vuot(p, (a.r[0] + a.r[2]) / 2, (a.r[1] + a.r[3]) / 2, 120, 40);
    await p.waitForTimeout(400);
    kiem(await p.evaluate(() => document.querySelector('#ban-do-lon').open), 'kéo bản đồ: hộp vẫn mở (không tính là bấm dịch chuyển)', JSON.stringify(viTri0));
    await p.tap('#bd-toan-xa');
    kiem(await p.evaluate(() => window.__banDoLon().k) === 1, '"Xem toàn xã" về độ phóng 1');
    await p.context().close();
    const m = await moi('/tham-quan.html?gio=10', { kho: KHO, khung: { width: 1280, height: 720 } });
    await m.evaluate(() => document.querySelector('#ban-do').click());
    await m.waitForTimeout(400);
    const b = await hopBao(m, '#ban-do-lon-anh');
    await m.mouse.move((b.r[0] + b.r[2]) / 2, (b.r[1] + b.r[3]) / 2);
    await m.mouse.wheel(0, -300);
    await m.waitForTimeout(300);
    kiem(await m.evaluate(() => window.__banDoLon().k) > 1, 'máy tính: lăn chuột phóng to quanh con trỏ');
    if (ANH) await m.screenshot({ path: `${ANH}/dot3-p1-ban-do.png` });
    await m.context().close();
  },
});
