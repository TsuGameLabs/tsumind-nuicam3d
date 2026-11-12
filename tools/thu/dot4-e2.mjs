/**
 * ĐỢT 4 - PHASE E2: Outbox -> sổ cái máy chủ. CHỈ chạy trên bản phát hành / xem trước (cần Worker + D1):
 *   GOC=https://<id>.<du-an-game>.pages.dev node tools/thu/dot4-e2.mjs
 * Kích một lần nhắc vi phạm (ghi sự kiện vào Outbox), mở thẻ Tài khoản (gửi Outbox + tải điểm) -> ý thức giao thông -3 do MÁY CHỦ tính;
 * gửi lại cùng sự kiện không trừ thêm.
 */
import { chay, kiem, moi, moThe } from './chung.mjs';

await chay({
  async 'so-cai'() {
    console.log('SỔ CÁI ĐIỂM');
    const p = await moi('/tham-quan.html?gio=10', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' } });
    await p.waitForFunction(() => document.querySelector('#tk-ten-thiet-bi').value !== '' && window.__viPham?.sanSang(), null, { timeout: 60000 });
    await p.evaluate(() => window.__viPham.hien({ loai: 'qua-toc-do', t: 0, ten: 'Thử', tocDoKmh: 70, gioiHan: 60 }));
    await p.waitForTimeout(1500);
    await p.click('#mo-cai-dat');
    await moThe(p, 'tai-khoan');
    await p.waitForFunction(() => /Ý thức giao thông: -3/.test(document.querySelector('#tk-diem').textContent), null, { timeout: 30000 }).catch(() => null);
    const d = await p.textContent('#tk-diem');
    kiem(/Ý thức giao thông: -3/.test(d), 'máy chủ ghi sổ cái: ý thức giao thông -3', d);
    kiem(await p.$$eval('#tk-cua-hang li', (l) => l.length) >= 3, 'cửa hàng hiện vật phẩm');
    const lai = await p.evaluate(async () => {
      const r = await fetch('/api/su-kien', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ suKien: [{ id: 'sk-gui-lai-thu-0001', loai: 'vi-pham', luc: Date.now(), kieu: 'thu' }] }) }).then((x) => x.json());
      const r2 = await fetch('/api/su-kien', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ suKien: [{ id: 'sk-gui-lai-thu-0001', loai: 'vi-pham', luc: Date.now(), kieu: 'thu' }] }) }).then((x) => x.json());
      return [r.data.yThuc, r2.data.yThuc];
    });
    kiem(lai[0] === -6 && lai[1] === -6, 'gửi lại cùng sự kiện: không trừ thêm', JSON.stringify(lai));
    const ma = await p.evaluate(() => fetch('/api/toi').then((r) => r.json()).then((j) => j.data.thietBi.ma));
    console.log(`    (thiết bị thử: ${ma})`);
    await p.context().close();
  },
});
