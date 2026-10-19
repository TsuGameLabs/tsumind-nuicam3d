/**
 * ĐỢT 9 Q7 - phép thử trình duyệt (xe tự động mới + đèn đường). Cách chạy: đầu tệp `chung.mjs`. Kiểm: giao thông tự động có xe chở
 * hàng / máy công trình (theo luật loại đường), mô hình của chúng nạp được; ban đêm vùng sáng đèn đường là lưới ôm mặt đất cho các đèn
 * GẦN người chơi nhất trước.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const choTg = (p, giay) => p.evaluate(() => window.__tg).then((t0) => p.waitForFunction(([a, g]) => window.__tg - a >= g, [t0, giay], { timeout: 300000 }));

await chay({
  async xeVaDen() {
    console.log('XE CHỞ HÀNG / MÁY CÔNG TRÌNH + ĐÈN ĐƯỜNG');
    const p = await moi('/tham-quan.html?dong=0&gio=21', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' } });
    await choTg(p, 2);
    const loai = await p.evaluate(() => window.__do.xe?.loai ?? {});
    const moi_ = ['xe-tai', 'xe-ben', 'may-cay', 'may-ui', 'may-xuc', 'can-cau'].filter((l) => loai[l]);
    kiem(moi_.length >= 2, 'giao thông tự động có xe chở hàng / máy công trình', JSON.stringify(loai));
    const so = await p.evaluate(() => { let n = 0; window.__canh.traverse((o) => { if (o.isGroup && o.parent?.name === 'xe-co' && o.children.length > 2) n += 1; }); return n; });
    kiem(so > 0, 'xe tự động dùng mô hình thật (đã nạp)', `${so} xe`);
    const vs = await p.evaluate(() => {
      let r = null; const q = window.__viTriNv();
      window.__canh.traverse((o) => { if (!r && o.isMesh && !o.isInstancedMesh && o.material?.blending === 2 && o.geometry.drawRange.count > 0) { const a = o.geometry.attributes.position; r = { dr: o.geometry.drawRange.count, kc: Math.hypot(a.getX(0) - q.x, a.getZ(0) - q.z) }; } });
      const gan = Math.min(...window.__venDuong().den.map((d) => Math.hypot(d.tx - q.x, d.tz - q.z)));
      return r && { ...r, gan };
    });
    kiem(vs && Math.abs(vs.kc - vs.gan) < 1, 'vùng sáng đèn đường: lưới ôm mặt đất, đĩa đầu tiên là đèn GẦN nhất', JSON.stringify(vs));
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q7.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
});
