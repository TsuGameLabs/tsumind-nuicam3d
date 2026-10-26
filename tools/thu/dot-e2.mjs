/**
 * E2 (26/10/2026) - BIẾN ĐỔI HÌNH World Editor. Cách chạy: đầu tệp `chung.mjs` (cần dev server :3010).
 *   a - E2a: nút thẻ Sửa của ribbon trên phần chọn: chưa chọn -> báo; lật đông-tây / bắc-nam (lật hai lần = bản gốc, một bước hoàn
 *       tác); co giãn 200% neo tây bắc (khung bao gấp đôi, góc tây bắc đứng yên); căn / phân bố (thiếu đối tượng -> báo); Mảng mở khối
 *       ở bảng trái; lưới cao độ bị bỏ qua có lý do.
 */
import { chay, kiem, moi } from './chung.mjs';

const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const baoCo = (p, re) => p.waitForFunction((s) => new RegExp(s).test(document.querySelector('#trang-thai')?.textContent ?? ''), re.source, { timeout: 10000 }).then(() => true, () => false);
const bam = async (p, ma) => { await p.click('#rb-the-sua'); await p.click(`#cong-cu [data-r="${ma}"]`); await p.waitForTimeout(150); };
const khung = (p, ids) => p.evaluate((ids) => {
  const pts = window.__studio.ds().filter((t) => ids.includes(t.id)).flatMap((t) => t.vong ?? (typeof t.x === 'number' ? [[t.x, t.z]] : []));
  const xs = pts.map((q) => q[0]); const zs = pts.map((q) => q[1]);
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
}, ids);

await chay({
  async a() {
    console.log('E2a - LẬT / CO GIÃN / MẢNG / CĂN TỪ RIBBON');
    const p = await moStudio();
    await p.evaluate(() => {
      const s = window.__studio;
      s.datCongCu('chon');
      s.apLenh([...s.ds(),
        { loai: 'them-nha', id: 'nha-moi-901', kieuNha: 'nha', cao: 4.5, vong: [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]] },
        { loai: 'vung', id: 'vung-901', kieu: 'ruong-lua', vong: [[20, 0], [30, 0], [30, 10], [20, 10]] },
        { loai: 'luoi-cao', id: 'dh-901', x0: 40, z0: 40, buoc: 2, cot: 2, hang: 2, min: 0, max: 1, du: 'AAAAAAAAAAA=', cheDo: 'thay' }]);
    });
    await bam(p, 'lat-dong-tay');
    kiem(await baoCo(p, /Chọn đối tượng trước/), 'chưa chọn -> báo chọn trước');

    const ids = ['nha-moi-901', 'vung-901'];
    await p.evaluate((ids) => window.__studio.chonNhieu(ids), ids);
    const goc = await p.evaluate(() => JSON.stringify(window.__studio.ds()));
    const k0 = await khung(p, ids);
    await bam(p, 'lat-dong-tay');
    const nha1 = await p.evaluate(() => window.__studio.ds().find((t) => t.id === 'nha-moi-901').vong);
    kiem(await baoCo(p, /Đã lật đông-tây 2 đối tượng/), 'lật đông-tây 2 đối tượng (báo)');
    kiem(JSON.stringify(await khung(p, ids)) === JSON.stringify(k0) && nha1.some((q) => q[0] === 30), 'lật quanh tâm chung: khung bao giữ, nhà sang phía đông', JSON.stringify(nha1));
    await bam(p, 'lat-dong-tay');
    kiem(await p.evaluate(() => JSON.stringify(window.__studio.ds())) === goc, 'lật hai lần = bản gốc');
    await bam(p, 'lat-bac-nam');
    await p.keyboard.press('Control+z');
    kiem(await p.evaluate(() => JSON.stringify(window.__studio.ds())) === goc, 'lật bắc-nam + Ctrl+Z = bản gốc (một bước hoàn tác)');

    await bam(p, 'co-gian-hinh');
    const mo = await p.evaluate(() => document.querySelector('#bang-trai details.bien-doi')?.open === true);
    kiem(mo, 'Co giãn hình: mở khối "Lật / co giãn" ở bảng trái');
    await p.evaluate(() => {
      const k = document.querySelector('#bang-trai details.bien-doi');
      for (const i of k.querySelectorAll('input[type=number]')) { i.value = '200'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }
      const s = k.querySelector('select'); s.value = 'tay-bac'; s.dispatchEvent(new Event('change', { bubbles: true }));
      [...k.querySelectorAll('button')].find((b) => b.textContent === 'Co giãn').click();
    });
    const k1 = await khung(p, ids);
    kiem(k1[0] === k0[0] && k1[1] === k0[1] && k1[2] === k0[0] + (k0[2] - k0[0]) * 2 && k1[3] === k0[1] + (k0[3] - k0[1]) * 2, `co giãn 200% neo tây bắc: ${JSON.stringify(k0)} -> ${JSON.stringify(k1)}`);
    await p.keyboard.press('Control+z');

    await bam(p, 'phan-bo-x');
    kiem(await baoCo(p, /từ 3 đối tượng/), 'phân bố với 2 đối tượng -> báo cần 3');
    await bam(p, 'can-tay');
    const c = await p.evaluate(() => window.__studio.ds().filter((t) => ['nha-moi-901', 'vung-901'].includes(t.id)).map((t) => t.vong.reduce((a, q) => a + q[0], 0) / t.vong.length));
    kiem(Math.abs(c[0] - c[1]) < 0.02, `căn tây: tâm x bằng nhau (${c.map((x) => x.toFixed(2)).join(', ')})`);
    await p.keyboard.press('Control+z');

    await p.evaluate(() => window.__studio.chonNhieu(['nha-moi-901', 'dh-901']));
    await bam(p, 'lat-bac-nam');
    kiem(await baoCo(p, /Đã lật bắc-nam 1 đối tượng; bỏ qua 1 \(lưới cao độ/), 'lưới cao độ bị bỏ qua có lý do');
    await p.keyboard.press('Control+z');

    await p.evaluate(() => window.__studio.chonNhieu(['nha-moi-901']));
    await p.waitForTimeout(200);
    await bam(p, 'mang');
    kiem(await p.evaluate(() => document.querySelector('#bang-trai details.mang')?.open === true), 'Mảng: mở khối "Mảng / nhân bản"');
    await p.context().close();
  },
});
