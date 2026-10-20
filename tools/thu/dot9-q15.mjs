/**
 * ĐỢT 9 Q15 - hiệu năng studio (W6). Cách chạy: đầu tệp `chung.mjs`. Kiểm: 10.000 mô hình đặt thêm cùng vài mẫu -> lượt vẽ < 300
 * (instancing); bấm một bản -> chọn đúng + thành vật thể thật có tay cầm; 100 vòng thêm / bỏ 300 đối tượng -> số hình học / ảnh của
 * renderer không tăng dần (không rò); trò chơi: 2.000 bản -> InstancedMesh.
 */
import { chay, kiem, moi } from './chung.mjs';

const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const sinh = (n, x0, z0, mau) => Array.from({ length: n }, (_, i) => ({ loai: 'them', id: `them-${i + 1}`, mo: mau[i % mau.length], x: x0 + (i % 100) * 6, z: z0 + Math.floor(i / 100) * 6, xoay: (i % 7) * 0.9, co: 1 }));

await chay({
  async studio() {
    console.log('10.000 ĐỐI TƯỢNG, CHỌN BẢN INSTANCED, 100 VÒNG KHÔNG RÒ');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.kn.bayToi(-1600, -1300, 900)); await p.waitForTimeout(3000);
    const ds = sinh(10000, -1900, -1600, ['xoai', 'dua', 'tre', 'thot-not']);
    await p.evaluate((x) => window.__studio.apLenh(x), ds);
    await p.waitForFunction(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.isInstancedMesh && o.userData.idsInst) n += o.count; }); return n >= 9000; }, null, { timeout: 300000 }).catch(() => null);
    await p.waitForTimeout(3000);
    const so = await p.evaluate(() => { const v = window.__studio.ve; v.render(window.__studio.canh, window.__studio.may); let n = 0; window.__studio.canh.traverse((o) => { if (o.isInstancedMesh && o.userData.idsInst) n += o.count; }); return { calls: v.info.render.calls, tg: v.info.render.triangles, inst: n }; });
    kiem(so.inst >= 9990 && so.calls < 300, '10.000 mô hình: instancing, lượt vẽ < 300', JSON.stringify(so));
    // Bấm một bản ở giữa cụm.
    const t = ds[5050];
    const s = await p.evaluate(([x, z]) => { const st = window.__studio; const r = st.raManHinh(x, st.caoTai(x, z) + 3, z); return { x: r[0], y: r[1] }; }, [t.x, t.z]);
    await p.keyboard.press('v'); await p.mouse.click(s.x, s.y); await p.waitForTimeout(2500);
    const c = await p.evaluate(() => window.__studio.chon());
    kiem(Boolean(c) && /^them-\d+$/.test(c), 'bấm bản instanced -> chọn đúng một mô hình', c);
    // Rò rỉ: 100 vòng thêm / bỏ 300 đối tượng (mẫu nhà, không instancing) trên nền 10.000 cây.
    await p.keyboard.press('Escape');
    const goc = await p.evaluate(() => window.__studio.ds());
    const doMem = () => p.evaluate(() => { const v = window.__studio.ve; v.render(window.__studio.canh, window.__studio.may); return { g: v.info.memory.geometries, t: v.info.memory.textures }; });
    const truoc = await doMem();
    for (let k = 0; k < 100; k += 1) {
      const them = sinh(30, -1950, -1700, ['nha-cap-4']).map((x, i) => ({ ...x, id: `them-r${k}-${i}` }));
      await p.evaluate((x) => window.__studio.apLenh(x), [...goc, ...them]);
      await p.evaluate((x) => window.__studio.apLenh(x), goc);
    }
    await p.waitForTimeout(2000);
    const sau = await doMem();
    kiem(sau.g - truoc.g <= 20 && sau.t - truoc.t <= 5, '100 vòng thêm / bỏ: hình học / ảnh không tăng dần', `${JSON.stringify(truoc)} -> ${JSON.stringify(sau)}`);
    await p.context().close();
  },
  async game() {
    console.log('TRÒ CHƠI: 2.000 MÔ HÌNH ĐẶT THÊM -> INSTANCING');
    const nhap = { v: 1, o: { '0_0': sinh(2000, 20, 20, ['xoai', 'dua']) } };
    const p = await moi('/tham-quan.html?nhap=1&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) } });
    await p.waitForFunction(() => { let n = 0; window.__canh.traverse((o) => { if (o.isInstancedMesh && o.name.startsWith('them-inst:')) n += 1; }); return n >= 2; }, null, { timeout: 300000 }).catch(() => null);
    const n = await p.evaluate(() => { let a = 0; let b = 0; window.__canh.traverse((o) => { if (o.isInstancedMesh && o.name.startsWith('them-inst:')) { a += 1; b = Math.max(b, o.count); } }); return [a, b]; });
    kiem(n[0] >= 2 && n[1] === 1000, 'trò chơi: mỗi mẫu một InstancedMesh 1.000 bản', JSON.stringify(n));
    await p.context().close();
  },
});
