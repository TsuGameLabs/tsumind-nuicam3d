/**
 * E1 (26/10/2026) - RIBBON World Editor. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   nut   - bấm LẦN LƯỢT mọi nút ribbon (mở đúng thẻ trước): công cụ -> `data-cc` được đánh dấu; thư viện -> công cụ Mô hình; bảng
 *           phụ -> `#phai` mở đúng bảng + nút ribbon đánh dấu; phím -> bộ xử lý phím nhận ĐÚNG phím (bản ghi keydown); lệnh -> hiệu ứng.
 *           Phím tắt cũ vẫn chạy (2 -> Đường, B -> Nền); phím đã đổi: tooltip + nút ribbon theo phím mới. Ctrl+F1 thu gọn / mở.
 *   khung - 390x844, 844x390, 1920x1080: không cuộn ngang cả trang, ribbon hiện, bản đồ còn chỗ (>= 40% chiều cao). ANH= lưu ảnh.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const hien = (p, ma) => p.evaluate((m) => window.__studio.rb.hien(m), ma);

const moStudio = async (khung = { width: 1280, height: 860 }, kho = {}) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', ...kho }, khung, choGame: false });
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};

await chay({
  async nut() {
    console.log('RIBBON - MỌI NÚT GỌI ĐÚNG VIỆC CŨ');
    const p = await moStudio();
    // Ghi mọi keydown mà bộ xử lý phím của studio nhận (nút ribbon kiểu `phim` phát lại qua đó).
    await p.evaluate(() => { window.__phim = []; addEventListener('keydown', (e) => window.__phim.push(`${e.ctrlKey ? 'ctrl+' : ''}${e.shiftKey ? 'shift+' : ''}${e.key.toLowerCase()}`), true); });
    // E1b: nút trong menu / Backstage / nhóm thu gọn - `rb.hien(ma)` mở đúng chỗ chứa trước khi bấm. Thẻ ngữ cảnh, tùy chọn vẽ, lớp,
    // liên kết trang khác: kiểm ở dot-e1b.mjs.
    const ds = await p.evaluate(() => [...document.querySelectorAll('#cong-cu [data-r]')].map((b) => ({ ma: b.dataset.r, the: b.dataset.the, cc: b.dataset.cc ?? null, nhom: b.dataset.nhom ?? null, bang: b.dataset.rBang ?? null })));
    kiem(ds.length >= 40, `ribbon có ${ds.length} nút`);
    const BO_QUA = new Set(['an-giao-dien', 'xuat-ban', 'xuat-ban-nhanh', 'tep-xuat-ban', 'tep-ranh-gioi', 'tep-quan-tri']); // kiểm riêng (ẩn ribbon / mở hộp / rời trang)
    const E1B = /^(ng-|duong-|ht-|lop-.|nha-chua$)/;
    const E2 = /^(lat-|co-gian-hinh$|mang$|can-|phan-bo-|tp-|xoay-diem$|day-mat$|dan$)/; // lệnh E2 (thẻ Sửa + Dán của E2c) - kiểm ở dot-e2.mjs
    for (const b of ds) {
      if (BO_QUA.has(b.ma) || E2.test(b.ma) || E1B.test(b.ma)) continue;
      await hien(p, b.ma);
      await p.evaluate(() => { window.__phim = []; });
      await p.click(`#cong-cu [data-r="${b.ma}"]`);
      await p.waitForTimeout(150);
      if (b.cc) kiem(await p.evaluate((c) => document.querySelector(`#cong-cu [data-cc="${c}"]`).getAttribute('aria-pressed') === 'true', b.cc), `${b.ma}: công cụ ${b.cc} bật`);
      else if (b.nhom) kiem(await p.evaluate(() => document.querySelector('#cong-cu [data-cc="mo-hinh"]').getAttribute('aria-pressed') === 'true'), `${b.ma}: thư viện lọc ${b.nhom} (công cụ Mô hình)`);
      else if (b.bang) {
        const m = await p.evaluate((x) => ({ mo: !document.querySelector('#phai').hidden, nut: document.querySelector(`#cong-cu [data-r-bang="${x}"]`).getAttribute('aria-pressed'), cu: document.querySelector(`.dai-nut [data-bang="${x}"]`)?.getAttribute('aria-pressed') ?? 'true' }), b.bang);
        kiem(m.mo && m.nut === 'true' && m.cu === 'true', `${b.ma}: bảng ${b.bang} mở, nút ribbon + nút bản đồ đánh dấu`, JSON.stringify(m));
        await hien(p, b.ma); await p.click(`#cong-cu [data-r="${b.ma}"]`); // bấm lại = đóng
      } else if (b.ma === 'thu-gon-trai') {
        const gon = await p.evaluate(() => document.querySelector('#trai').classList.contains('thu-gon'));
        kiem(gon, 'thu-gon-trai: bảng trái thu gọn');
        await hien(p, b.ma); await p.click(`#cong-cu [data-r="${b.ma}"]`);
      } else {
        const ky = await p.evaluate(() => window.__phim);
        kiem(ky.length > 0, `${b.ma}: phát phím ${ky.join(',')}`);
      }
      await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    }
    // Xuất bản (Ctrl+S) -> `moXuatBan`: nháp trống thì báo (không mở hộp) - y như nút / phím cũ.
    await hien(p, 'xuat-ban'); await p.click('#cong-cu [data-r="xuat-ban"]');
    kiem(await p.waitForFunction(() => /Không có thay đổi nào để xuất bản/.test(document.querySelector('#trang-thai')?.textContent ?? ''), null, { timeout: 10000 }).then(() => true, () => false), 'xuat-ban: gọi Xuất bản (nháp trống -> báo không có thay đổi)');
    // Ẩn giao diện -> Esc hiện lại.
    await hien(p, 'an-giao-dien'); await p.click('#cong-cu [data-r="an-giao-dien"]');
    const an = await p.evaluate(() => document.body.classList.contains('an-giao-dien') && getComputedStyle(document.querySelector('header.tren')).display === 'none');
    await p.keyboard.press('Escape');
    kiem(an && !(await p.evaluate(() => document.body.classList.contains('an-giao-dien'))), 'an-giao-dien: ẩn ribbon + bảng, Esc hiện lại');
    // Phím tắt cũ vẫn chạy.
    await p.mouse.click(640, 500); await p.keyboard.press('Escape');
    await p.keyboard.press('2');
    kiem(await p.evaluate(() => document.querySelector('#cong-cu [data-cc="duong"]').getAttribute('aria-pressed') === 'true'), 'phím 2 -> Đường (nút ribbon đánh dấu)');
    await p.keyboard.press('Escape'); await p.keyboard.press('b');
    kiem(await p.evaluate(() => document.querySelector('#cong-cu [data-r-bang="nen"]').getAttribute('aria-pressed') === 'true'), 'phím B -> bảng Nền (nút ribbon đánh dấu)');
    await p.keyboard.press('Escape');
    // Thu gọn Ctrl+F1, nhớ qua tải lại.
    await p.keyboard.press('Control+F1');
    const gon = await p.evaluate(() => document.querySelector('#cong-cu').classList.contains('gon') && getComputedStyle(document.querySelector('.rb-than')).display === 'none');
    kiem(gon, 'Ctrl+F1 thu gọn ribbon');
    await p.reload(); await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
    kiem(await p.evaluate(() => document.querySelector('#cong-cu').classList.contains('gon')), 'thu gọn nhớ qua tải lại');
    await p.click('#rb-the-ve');
    kiem(await p.evaluate(() => !document.querySelector('#cong-cu').classList.contains('gon')), 'bấm thẻ khi thu gọn -> mở lại');
    await p.context().close();
    // Phím đã đổi: 2 -> j. Nút ribbon phát phím MỚI (bộ xử lý dịch về công cụ cũ), tooltip ghi phím mới.
    const q = await moStudio(undefined, { 'ban-do-3d.studio-phim': JSON.stringify({ 2: 'j' }) });
    await hien(q, 'duong'); await q.hover('#cong-cu [data-r="duong"]');
    kiem((await q.getAttribute('#cong-cu [data-r="duong"]', 'data-tip')) === 'Đường mới (J)', 'phím đổi 2 -> J: tooltip ghi J');
    await q.keyboard.press('Escape');
    await hien(q, 'bat-luoi'); await q.click('#cong-cu [data-r="bat-luoi"]');
    kiem(await q.waitForFunction(() => /Bắt lưới/.test(document.querySelector('#trang-thai')?.textContent ?? ''), null, { timeout: 10000 }).then(() => true, () => false), 'nút Bắt lưới (phím X) báo trạng thái');
    await q.context().close();
  },
  async khung() {
    console.log('RIBBON - 3 KHUNG');
    for (const khung of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1920, height: 1080 }]) {
      const ten = `${khung.width}x${khung.height}`;
      const p = await moStudio(khung);
      const m = await p.evaluate(() => ({ cuonNgang: document.documentElement.scrollWidth > innerWidth + 1, rb: document.querySelector('.rb-than').getBoundingClientRect().height, banDo: document.querySelector('#khung').getBoundingClientRect().height, cao: innerHeight }));
      kiem(!m.cuonNgang, `${ten}: không cuộn ngang cả trang`);
      kiem(m.rb > 20, `${ten}: ribbon hiện (${Math.round(m.rb)}px)`);
      kiem(m.banDo >= m.cao * 0.4 || khung.height < 500 && m.banDo >= m.cao * 0.3, `${ten}: bản đồ cao ${Math.round(m.banDo)}px / ${m.cao}`);
      if (ANH) await p.screenshot({ path: `${ANH}/e1-${ten}.png` });
      await p.context().close();
    }
  },
});
