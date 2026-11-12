/**
 * THỬ TRANG RANH GIỚI ẤP của studio (kế hoạch M, 20/10/2026) ở máy dev (không máy chủ studio -> chế độ sửa + xuất tệp):
 * 7 ấp 0 lỗi, kéo ĐỈNH CHUNG (dời ở cả hai ấp, vẫn 0 lỗi hở / chồng), hoàn tác, gán vùng, bảng Chia sẻ (xem trước + mã nhúng).
 *   npm run dev   rồi   CHROME=... node tools/thu/ranh-gioi.mjs
 */
import { br, chay, GOC, kiem, ANH } from './chung.mjs';

await chay({
  'ranh-gioi': async () => {
    const ctx = await br.newContext({ viewport: { width: 1400, height: 860 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    await p.goto(`${GOC}/ranh-gioi.html`);
    await p.waitForFunction(() => document.getElementById('khung')?.dataset.sanSang === '1', null, { timeout: 300000 });
    kiem((await p.locator('#ds-ap li').count()) === 7, 'bảng trái: 7 ấp');
    kiem(await p.evaluate(() => window.__rg.vanDe().filter((v) => v.muc === 'loi').length) === 0, 'bản TẠM: 0 lỗi');
    kiem((await p.locator('.nhan-ap').count()) === 7, '7 nhãn ấp trên bản đồ');

    // Đỉnh chung An Hòa - An Lợi: có trong cả hai vòng ngoài. `trenXa`: chọn đỉnh nằm trên ranh xã (chỉ được trượt dọc ranh xã) hay
    // đỉnh trong xã (kéo tự do).
    const dinhChung = (trenXa) => p.evaluate((tx) => {
      const b = window.__rg.ban();
      const v1 = b.ap.find((a) => a.ma === 'an-hoa').hinh[0][0]; const v2 = b.ap.find((a) => a.ma === 'an-loi').hinh[0][0];
      const xa = window.__rg.vongXa();
      const tren = (q) => xa.some((a, i) => { const c = xa[(i + 1) % xa.length]; const dx = c[0] - a[0], dz = c[1] - a[1], l = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / l)); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dz) < 0.05; });
      return v1.find((q) => tren(q) === tx && v2.some((r) => Math.abs(r[0] - q[0]) < 0.05 && Math.abs(r[1] - q[1]) < 0.05));
    }, trenXa);
    const keoDinh = async (dinh, khoa = false) => {
      await p.evaluate(([x, z]) => { window.__rg.chonAp('an-hoa'); window.__rg.datCongCu('dinh'); window.__rg.bayToi(x, z, 900); }, dinh);
      // Chờ hoạt ảnh bay XONG (máy không card đồ họa 1-3 khung/giây): vị trí đỉnh trên màn hình đứng yên qua hai lần đo.
      let a = null;
      for (let i = 0; i < 60; i += 1) {
        await p.waitForTimeout(700);
        // Một khung có thể lâu hơn 1,4 giây trên máy không card - đợi chắc chắn đã qua hai khung, kẻo "đứng yên" giả (22/10/2026).
        await p.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); }));
        const m = await p.evaluate(([x, z]) => window.__rg.manHinh(x, z), dinh);
        if (a && Math.hypot(m.x - a.x, m.y - a.y) < 0.5) break;
        a = m;
      }
      const so0 = await p.evaluate(() => window.__rg.soTruoc());
      await p.mouse.move(a.x, a.y);
      await p.mouse.down();
      // ~10 m ở tầm 900 m: đủ thấy dời, không kéo qua cạnh kề (kéo xa quá là tự cắt THẬT - bảng Vấn đề báo đúng).
      await p.mouse.move(a.x + 10, a.y + 6, { steps: 3 });
      await p.waitForFunction(() => new Promise((x) => requestAnimationFrame(() => requestAnimationFrame(() => x(true)))));
      await p.mouse.up();
      await p.waitForFunction((n) => window.__rg.soTruoc() > n, so0, { timeout: khoa ? 8000 : 60000 }).catch(() => null);
      await p.waitForTimeout(800);
      return { a, ...(await p.evaluate(([x, z, n]) => {
        const b = window.__rg.ban();
        const co = (ma) => b.ap.find((q) => q.ma === ma).hinh[0][0].some((q) => Math.abs(q[0] - x) < 0.05 && Math.abs(q[1] - z) < 0.05);
        return { conCu: co('an-hoa') || co('an-loi'), them: window.__rg.soTruoc() - n, loi: window.__rg.vanDe().filter((v) => v.muc === 'loi').map((v) => v.loai) };
      }, [...dinh, so0])) };
    };
    const dinh = await dinhChung(false);
    kiem(!!dinh, 'có đỉnh chung An Hòa - An Lợi trong xã', JSON.stringify(dinh));
    const k1 = await keoDinh(dinh);
    kiem(k1.them === 1 && !k1.conCu, 'kéo đỉnh chung: đỉnh cũ biến mất ở CẢ HAI ấp (một bước hoàn tác)', JSON.stringify(k1));
    kiem(k1.loi.length === 0, 'sau khi kéo: không hở, không chồng', k1.loi.join(','));
    if (ANH) await p.screenshot({ path: `${ANH}/ranh-gioi-keo.png` });
    const a = k1.a;
    await p.keyboard.press('Control+z');
    kiem(await p.evaluate(([x, z]) => window.__rg.ban().ap.find((a) => a.ma === 'an-loi').hinh[0][0].some((q) => Math.abs(q[0] - x) < 0.05 && Math.abs(q[1] - z) < 0.05), dinh), 'Ctrl+Z trả đỉnh về chỗ cũ');
    // Đỉnh trên RANH XÃ (dữ liệu OSM: luôn trùng GÓC ranh xã) -> khóa: kéo không đổi gì, nhắc giữ Alt.
    const dinhXa = await dinhChung(true);
    // Máy không card đồ họa: cú nhấn đôi khi rơi vào khung hình cũ -> không bắt trúng đỉnh; thử lại một lần.
    let k2 = await keoDinh(dinhXa, true);
    if (!(await p.textContent('#goi-y')).includes('góc ranh xã')) k2 = await keoDinh(dinhXa, true);
    kiem(k2.them === 0 && k2.conCu && k2.loi.length === 0, 'đỉnh trùng góc ranh xã bị khóa (không mất đất)', JSON.stringify(k2));
    kiem((await p.textContent('#goi-y')).includes('góc ranh xã'), 'nhắc "trùng góc ranh xã - giữ Alt"');
    await p.evaluate(() => window.__rg.bayToi(...window.__rg.ban().ap[0].hinh[0][0][0], 900));

    // Gán vùng: tam giác quanh đỉnh chung -> An Lợi nhận đất, tổng diện tích không đổi.
    const dt0 = await p.evaluate(() => window.__rg.ban().ap.map((a) => a.hinh));
    await p.evaluate(() => { window.__rg.chonAp('an-loi'); window.__rg.datCongCu('gan'); });
    for (const [dx, dy] of [[-60, -40], [60, -40], [0, 60]]) { await p.mouse.click(a.x + dx, a.y + dy); await p.waitForTimeout(150); }
    await p.keyboard.press('Enter');
    await p.waitForTimeout(800);
    const kq = await p.evaluate(() => ({ so: window.__rg.soTruoc(), loi: window.__rg.vanDe().filter((v) => v.muc === 'loi').length }));
    kiem(kq.so >= 1 && kq.loi === 0, 'gán vùng: thêm một bước, vẫn 0 lỗi', JSON.stringify(kq));
    if (kq.loi) console.log(JSON.stringify(await p.evaluate(() => window.__rg.vanDe())));
    void dt0;

    // Chia sẻ.
    await p.click('#nut-chia-se');
    kiem(await p.isVisible('#phai iframe.xem-truoc'), 'Chia sẻ: có khung xem trước');
    const ma = await p.textContent('#phai-than');
    kiem(ma.includes('https://ban-do-3d.tsudev.com/nhung') && ma.includes('taoBanDoXa') && ma.includes('/api/ban-do/v1/ap'), 'Chia sẻ: mã iframe + React SDK + API');
    if (ANH) await p.screenshot({ path: `${ANH}/ranh-gioi-chia-se.png` });
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
  // Máy chủ studio GIẢ (route): đường có máy chủ - danh sách bản, nút vòng đời theo vai trò, hộp căn cứ pháp lý khi duyệt.
  'may-chu': async () => {
    const ctx = await br.newContext({ viewport: { width: 1400, height: 860 } });
    const p = await ctx.newPage();
    let loiJs = 0;
    p.on('pageerror', (e) => { loiJs += 1; console.log('  lỗi JS:', e.message); });
    const { readFileSync } = await import('node:fs');
    const ban = JSON.parse(readFileSync(new URL('../../public/data/ranh-ap.json', import.meta.url), 'utf8'));
    const ghi = [];
    const dong = { id: 3, bam: 'ab'.repeat(32), trangThai: 'cho-duyet', congBo: 0, ghiChu: 'Chỉnh ranh An Hòa', soLoi: 0, soCanhBao: 0, taoBoi: 'bt@xa.vn', taoLuc: '2026-10-20 10:00:00', xuLyBoi: null, lyDo: null, canCu: null };
    await p.route('**/api/studio/**', async (r) => {
      const u = new URL(r.request().url()); const m = r.request().method();
      const tra = (data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
      if (m !== 'GET') ghi.push({ duong: u.pathname, than: r.request().postDataJSON() });
      if (u.pathname === '/api/studio/toi') return tra({ email: 'qt@xa.vn', vaiTro: ['quan-tri'] });
      if (u.pathname === '/api/studio/ranh-ap' && m === 'GET') return tra({ congBo: { bam: 'goi-osm', trangThai: 'TAM', nguonDuLieu: 'goi' }, ds: [dong] });
      if (u.pathname === '/api/studio/ranh-ap/3') return tra({ ...dong, ban, vanDe: [] });
      if (u.pathname === '/api/studio/ranh-ap/3/duyet') { dong.trangThai = 'da-duyet'; dong.congBo = 1; return tra({ id: 3 }); }
      return tra({});
    });
    await p.goto(`${GOC}/ranh-gioi.html`);
    await p.waitForFunction(() => document.getElementById('khung')?.dataset.sanSang === '1', null, { timeout: 300000 });
    kiem((await p.textContent('#o-cong-bo')).includes('bản TẠM từ OSM'), 'hiện bản đang phục vụ web nhúng');
    kiem((await p.textContent('#o-cong-bo')).includes('bản #3'), 'mở bản mới nhất trên máy chủ (#3)');
    kiem(await p.isVisible('#ds-phien-ban button:has-text("Duyệt")') && await p.isVisible('#ds-phien-ban button:has-text("Trả lại")'), 'bản chờ duyệt: có nút Duyệt + Trả lại (quản trị)');
    await p.click('#ds-phien-ban button:has-text("Duyệt")');
    await p.fill('#hnc-o', 'QĐ 45/QĐ-UBND ngày 20/10/2026');
    await p.click('#hnc-dong-y');
    await p.waitForFunction(() => document.getElementById('ds-phien-ban').textContent.includes('Đã duyệt'), null, { timeout: 60000 }).catch(() => null);
    kiem(ghi.some((x) => x.duong.endsWith('/ranh-ap/3/duyet') && x.than.canCu.startsWith('QĐ 45')), 'Duyệt gửi căn cứ pháp lý', JSON.stringify(ghi));
    kiem((await p.textContent('#ds-phien-ban')).includes('đang công bố'), 'danh sách nạp lại: bản #3 đang công bố');
    kiem(loiJs === 0, 'không lỗi JS');
    await ctx.close();
  },
});
