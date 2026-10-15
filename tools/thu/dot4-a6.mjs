/**
 * ĐỢT 4 - PHASE A6, phép thử trình duyệt. Cách chạy: đầu tệp `chung.mjs`.
 *  - ranh: sát ranh (trong) -> "Bạn đã tới ranh giới"; ra ngoài 40 m -> "Bạn đang bên ngoài địa bàn" + viền đỏ; ra 200 m -> bị
 *          đưa về trong dải 100 m; vào lại trong xã -> hết cảnh báo.
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const KHO = { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'thap', 'ban-do-3d.nhan-vat': '{"gioiTinh":"nu"}' };

await chay({
  async ranh() {
    console.log('RANH GIỚI: hai bậc cảnh báo, dải 100 m');
    const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: KHO });
    // Tìm một đỉnh ranh giới mà đi thẳng ra ngoài (xa tâm) thì 3 m trong là "chạm", 40 m ngoài là "ngoài", 200 m là "vượt".
    const d = await p.evaluate(() => {
      const v = window.__ranh.vong;
      const [cx, cz] = v.reduce((a, q) => [a[0] + q[0] / v.length, a[1] + q[1] / v.length], [0, 0]);
      for (let i = 0; i < v.length; i += 7) {
        const [x, z] = v[i];
        const [dx, dz] = [x - cx, z - cz];
        const l = Math.hypot(dx, dz);
        const ra = (m) => [x + (dx / l) * m, z + (dz / l) * m];
        const [a, b, c] = [ra(-3), ra(40), ra(200)];
        if (window.__ranh.vung(...a) === 'cham' && window.__ranh.vung(...b) === 'ngoai' && window.__ranh.vung(...c) === 'vuot') return { a, b, c, vao: ra(-60) };
      }
      return null;
    });
    kiem(Boolean(d), 'tìm được chỗ thử trên ranh giới thật');
    if (!d) { await p.context().close(); return; }
    const chu = () => p.evaluate(() => ({ an: document.querySelector('#canh-bao').hidden, chu: document.querySelector('#canh-bao').textContent, vien: !document.querySelector('#vien-do').hidden }));
    await p.evaluate(([x, z]) => window.__den(x, z), d.a);
    await doLai(p);
    let c = await chu();
    kiem(!c.an && c.chu === 'Bạn đã tới ranh giới xã Núi Cấm.' && !c.vien, 'sát ranh (bên trong): "Bạn đã tới ranh giới xã Núi Cấm."', JSON.stringify(c));
    await p.evaluate(([x, z]) => window.__den(x, z), d.b);
    await doLai(p);
    await p.waitForTimeout(800);
    c = await chu();
    kiem(!c.an && c.chu === 'Bạn đang bên ngoài địa bàn xã Núi Cấm' && c.vien, 'ra ngoài 40 m: "Bạn đang bên ngoài địa bàn xã Núi Cấm" + viền đỏ', JSON.stringify(c));
    const ngoai = await doLai(p);
    kiem(Math.hypot(ngoai.x - d.b[0], ngoai.z - d.b[1]) < 3, 'được đứng ngoài xã 40 m (không bị đẩy về)');
    if (ANH) await p.screenshot({ path: `${ANH}/dot4-a6-ngoai-xa.png` });
    await p.evaluate(([x, z]) => window.__den(x, z), d.c);
    await doLai(p);
    const sau = await doLai(p);
    const kc = await p.evaluate(([x, z]) => window.__ranh.kc(x, z), [sau.x, sau.z]);
    kiem(kc <= 102, 'ra 200 m: bị đưa về trong dải 100 m', `cách ranh ${kc.toFixed(1)} m`);
    await p.evaluate(([x, z]) => window.__den(x, z), d.vao);
    await doLai(p);
    c = await chu();
    kiem(c.an && !c.vien, 'vào lại trong xã: hết cảnh báo, hết viền đỏ', JSON.stringify(c));
    await p.context().close();
  },
});
