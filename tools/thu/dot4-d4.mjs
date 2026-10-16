/** ĐỢT 4 - PHASE D4: đề xuất của agent -> studio xem trước / áp dụng -> trò chơi dựng hiệu ứng vùng. Chỉ dev server. */
import { chay, kiem, moi, sanSang, doLai, ANH } from './chung.mjs';

const X = -1700; const Z = -1300;
const vuong = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
const DE_XUAT = { thaoTac: [
  { loai: 'vung', id: 'ag-vuon', kieu: 'vuon-cay', vong: vuong(X, Z, 30) },
  { loai: 'vung', id: 'ag-ruong', kieu: 'ruong-lua', vong: vuong(X + 80, Z, 35) },
  { loai: 'vung', id: 'ag-rao', kieu: 'hang-rao', vong: vuong(X + 80, Z, 36) },
  { loai: 'them', id: 'ag-sai', mo: 'khong-co', x: X, z: Z, xoay: 0, co: 1 },
] };

await chay({
  async 'de-xuat'() {
    console.log('ĐỀ XUẤT AGENT + HIỆU ỨNG VÙNG');
    const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' }, khung: { width: 1280, height: 760 }, choGame: false });
    await p.waitForFunction(() => window.__studio, null, { timeout: 120000 });
    await p.fill('#de-xuat', JSON.stringify(DE_XUAT));
    await p.click('#dx-xem');
    const kq = await p.textContent('#dx-kq');
    kiem(/Nhận 3 thao tác/.test(kq) && /khong-co/.test(kq), 'xem trước: nhận 3, báo lỗi mô hình lạ', kq.replace(/\n/g, ' | '));
    await p.click('#dx-ap');
    kiem((await p.evaluate(() => window.__studio.ds())).filter((t) => t.loai === 'vung').length === 3, 'Áp dụng: 3 vùng vào bản nháp');
    await p.evaluate(([x, z]) => { const s = window.__studio; const y = s.caoTai(x, z); s.quyDao.target.set(x + 40, y, z); s.may.position.set(x + 40, y + 260, z + 120); s.quyDao.update(); }, [X, Z]);
    await p.waitForTimeout(800);
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-d4-studio.png` });
    const [g] = await Promise.all([p.context().waitForEvent('page'), p.click('#choi-thu')]);
    await sanSang(g);
    let v = await g.evaluate(() => window.__vung());
    for (let i = 0; i < 20 && v.soVat === 0; i += 1) { await doLai(g); v = await g.evaluate(() => window.__vung()); }
    const ten = await g.evaluate(() => { const n = window.__canh.getObjectByName('vung-studio'); const r = {}; n?.children.forEach((c) => { const k = c.name.startsWith('vung:') ? c.name : 'mo-hinh'; r[k] = (r[k] ?? 0) + 1; }); return r; });
    kiem(ten['vung:ag-ruong'] === 1 && ten['vung:ag-rao:coc'] === 1 && (ten['mo-hinh'] ?? 0) >= 5, 'trò chơi: mặt lúa + cọc hàng rào + cây trong vườn', JSON.stringify(ten));
    if (ANH) {
      await g.evaluate(([x, z]) => window.__den(x + 40, z + 75), [X, Z]);
      await g.evaluate(() => { window.__dk.xoay = 0; window.__dk.ngang90 = 0.35; window.__dk.khoangCach = 30; window.__dk.lucKeo = performance.now() + 1e9; });
      await doLai(g); await doLai(g);
      await g.screenshot({ path: `${ANH}/dot4-d4-game.png` });
    }
    await p.context().close();
  },
});
