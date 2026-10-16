/**
 * ĐỢT 4 - PHASE D1: game áp gói thế giới (WorldPatch) đè lên dữ liệu sinh. Cách chạy: đầu tệp `chung.mjs`. Chỉ chạy trên dev server
 * (định danh đối tượng tính bằng chính module `/src/loi/the-gioi-patch.ts` qua Vite).
 */
import { chay, kiem, moi, doLai, sanSang, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nam"}' };

await chay({
  async patch() {
    console.log('GÓI THẾ GIỚI');
    const p = await moi('/tham-quan.html?gio=10&x=-1940&z=-1560&dong=0', { kho: KHO });
    await doLai(p);
    const goc = await p.evaluate(() => window.__theGioi());
    kiem(!goc.coGoi && goc.nha > 0, 'không có gói: thế giới sinh nguyên bản', JSON.stringify(goc));
    const goi = await p.evaluate(async () => {
      const m = await import('/src/loi/the-gioi-patch.ts');
      const nha = (await (await fetch('/data/nha.json')).json()).nha;
      return { v: 1, o: { '0_0': [
        { loai: 'an', id: m.maNha(nha[0]) },
        { loai: 'them', id: 'xoai-thu', mo: 'xoai', x: -1935, z: -1555, xoay: 0, co: 1.5 },
        { loai: 'an', id: 'nha:nha:khong-con' },
        { loai: 'rac' },
      ] } };
    });
    await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'success', data: { bam: 'thu', patch: goi } }) }));
    await p.reload();
    await sanSang(p);
    await doLai(p); await doLai(p);
    const sau = await p.evaluate(() => window.__theGioi());
    kiem(sau.coGoi && sau.nha === goc.nha - 1, 'có gói: nhà bị ẩn biến mất khỏi dữ liệu dựng', `${goc.nha} -> ${sau.nha}`);
    kiem(sau.them === 1 && sau.boQua.includes('nha:nha:khong-con'), 'thêm 1 mô hình; thao tác trỏ vào đối tượng không còn được báo', JSON.stringify(sau));
    const xoai = await p.evaluate(() => { let o = null; window.__canh.traverse((x) => { if (x.name === 'them:xoai-thu') o = { x: x.position.x, y: x.position.y, co: x.scale.x }; }); return o; });
    kiem(xoai && Math.abs(xoai.x + 1935) < 0.01 && xoai.co === 1.5 && xoai.y > 0, 'mô hình thêm nằm đúng chỗ, đúng cỡ, bám mặt đất', JSON.stringify(xoai));
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-d1.png` });
    await p.context().close();
  },
});
