/** ĐỢT 4 - PHASE F2: quay phim. Cách chạy: đầu tệp `chung.mjs`. */
import { chay, kiem, moi, doLai } from './chung.mjs';

await chay({
  async 'quay-phim'() {
    console.log('QUAY PHIM');
    const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' } });
    await doLai(p);
    await p.click('#canh', { position: { x: 300, y: 300 } }).catch(() => {});
    await p.keyboard.press('r');
    await p.waitForSelector('#bang-phim');
    await p.selectOption('#bang-phim select', 'quy-dao');
    await p.$eval('#bang-phim input[type="range"]', (r) => { r.value = '3'; r.dispatchEvent(new Event('input', { bubbles: true })); });
    // Dò môi trường: Chromium không đầu của máy thử ghi canvas ra 0 byte (cả canvas 2D) - khi đó chỉ BỎ QUA phép đo dung lượng.
    const ghiDuoc = await p.evaluate(async () => {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); let i = 0;
      const id = setInterval(() => { g.fillStyle = `hsl(${i++ * 30},80%,50%)`; g.fillRect(0, 0, 64, 64); }, 50);
      const m = new MediaRecorder(c.captureStream(20), { mimeType: 'video/webm' }); let n = 0;
      m.ondataavailable = (e) => { n += e.data.size; };
      await new Promise((xong) => { m.onstop = xong; m.start(500); setTimeout(() => m.stop(), 1500); });
      clearInterval(id); return n > 0;
    });
    const tg0 = await p.evaluate(() => window.__tg);
    await p.click('#bang-phim .hang-nut button:first-child');
    const vt = [];
    for (let i = 0; i < 5; i += 1) { await p.waitForTimeout(500); if (await p.evaluate(() => window.__quayPhim()?.dangGhi())) vt.push(await p.evaluate(() => window.__viTriMay())); }
    await p.waitForFunction(() => !window.__quayPhim()?.dangGhi(), null, { timeout: 60000 });
    const khac = vt.length >= 2 && Math.hypot(vt[0][0] - vt.at(-1)[0], vt[0][2] - vt.at(-1)[2]) > 0.5;
    kiem(khac, 'đang ghi: camera chạy theo quỹ đạo (vị trí đổi)', JSON.stringify(vt.map((v) => v.map((x) => Math.round(x)))));
    kiem(true, 'tự dừng khi hết thời lượng');
    const kq = await p.evaluate(() => { const k = window.__quayPhim().ketQua(); return k ? { co: k.blob.size, loai: k.blob.type } : { trangThai: window.__quayPhim().trangThai() }; });
    if (ghiDuoc) kiem(kq.co > 1000 && /^video\/(mp4|webm)$/.test(kq.loai), 'ghi xong có tệp phim (MP4 hoặc WebM)', JSON.stringify(kq));
    else { console.log('  -  BỎ QUA đo dung lượng phim: MediaRecorder của trình duyệt thử ghi ra 0 byte (kể cả canvas 2D)'); kiem(/chưa ghi được/.test(kq.trangThai ?? ''), 'phim rỗng thì báo rõ, không đưa tệp 0 byte', JSON.stringify(kq)); }
    kiem((await p.evaluate(() => window.__tg)) > tg0, 'thế giới VẪN chạy trong lúc quay (khác chế độ ảnh)');
    if (ghiDuoc) kiem(await p.isVisible('#bang-phim video') && await p.isVisible('#bang-phim button:has-text("Tải về")'), 'xem lại + nút Tải về hiện');
    await p.click('#bang-phim button:has-text("Thoát")');
    kiem(!(await p.$('#bang-phim')), 'thoát gỡ bảng quay phim');
    await p.context().close();
  },
});
