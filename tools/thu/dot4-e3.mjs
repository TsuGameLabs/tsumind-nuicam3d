/**
 * ĐỢT 4 - PHASE E3: chế độ máy bay. CHỈ chạy trên bản phát hành / xem trước (cần service worker + danh mục offline của bản build):
 *   GOC=https://<id>.<du-an-game>.pages.dev node tools/thu/dot4-e3.mjs
 */
import { chay, kiem, moi, moThe, sanSang, doLai } from './chung.mjs';

await chay({
  async 'may-bay'() {
    console.log('CHẾ ĐỘ MÁY BAY');
    const p = await moi('/tham-quan.html?gio=10', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' } });
    p.yeuCauLoi = [];
    p.on('response', (r) => { if (r.status() >= 400) p.yeuCauLoi.push(`${r.status()} ${r.url()}`); });
    await p.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready, null, { timeout: 30000 });
    await p.click('#mo-cai-dat');
    await moThe(p, 'du-lieu');
    await p.waitForSelector('#goi-offline li');
    await p.click('#goi-offline li button:has-text("Tải")');
    await p.waitForFunction(() => /sẵn sàng offline/.test(document.querySelector('#goi-offline').textContent), null, { timeout: 120000 }).catch(async () => {
      console.log('    goi:', await p.textContent('#goi-offline'), '| bao:', await p.textContent('#thong-bao'));
      console.log('    loi tai:', JSON.stringify(p.yeuCauLoi ?? []));
    });
    const chuGoi = await p.textContent('#goi-offline li span');
    kiem(/sẵn sàng offline/.test(chuGoi), 'tải gói Lõi xong: đủ mọi tệp', chuGoi);
    // Chờ service worker kiểm soát trang (lần đầu đăng ký: tải lại một lần khi còn mạng).
    if (!(await p.evaluate(() => Boolean(navigator.serviceWorker.controller)))) { await p.reload(); await sanSang(p); }
    kiem(await p.evaluate(() => Boolean(navigator.serviceWorker.controller)), 'service worker đang kiểm soát trang');
    await p.context().setOffline(true);
    await p.goto(`${process.env.GOC}/tham-quan?gio=10&x=-1812&z=-679`);
    await sanSang(p);
    const d = await doLai(p);
    kiem(d && d.fps !== undefined && !(await p.evaluate(() => navigator.onLine)), 'MẤT MẠNG: trang vẫn mở, trò chơi chạy (địa hình + mô hình từ gói)', JSON.stringify({ fps: d.fps, tamGiac: d.tamGiac }));
    const nv = await p.evaluate(() => { let n = 0; window.__canh.traverse((o) => { if (o.name === 'nhan-vat-that') n += 1; }); return n; });
    kiem(nv >= 1, 'mô hình nhân vật thật nạp được khi offline', String(nv));
    await p.context().setOffline(false);
    await p.context().close();
  },
});
