/**
 * ST4 (13/11/2026) - MẶT BẰNG + VẠCH KẺ ở studio. Cách chạy: đầu `chung.mjs` (cần dev server). ANH= lưu ảnh.
 *   dung - bản nháp có 2 mặt bằng (nhựa bám địa hình + bó vỉa; bê tông phẳng dốc 2 %) và 8 vạch kẻ: studio dựng bằng hàm thuần
 *          (`luoiMatBang`, `gopVachTheoO`) - đỉnh mặt bám địa hình đúng nâng 5 cm, vạch trên mặt bằng nằm TRÊN mặt bằng, gộp một lưới
 *          mỗi ô 256 m; tắt lớp Vùng / Đường ẩn đúng lớp.
 *   ve   - công cụ Mặt bằng: bấm 4 đỉnh + bấm lại đỉnh đầu -> một thao tác `mat-bang`; công cụ Vạch kẻ > Dãy ô đỗ xe: điểm đầu bấm
 *          lệch góc mặt bằng 0,6 m -> BẮT đúng góc; đủ 2 điểm tự xong; bấm vạch (công cụ Chọn) -> bảng thuộc tính, đổi góc 60°, Delete xóa.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const X0 = -1900; const Z0 = -1590;
const nhap = { v: 1, o: { '-8_-7': [
  { loai: 'mat-bang', id: 'st4-bai', vl: 'nhua', boVia: 0.15, vong: [[X0, Z0], [X0 + 40, Z0], [X0 + 40, Z0 + 25], [X0, Z0 + 25]] },
  { loai: 'mat-bang', id: 'st4-san', vl: 'be-tong', doc: 2, huongDoc: 0, vong: [[X0 + 50, Z0], [X0 + 70, Z0], [X0 + 70, Z0 + 20], [X0 + 50, Z0 + 20]] },
  { loai: 'vach-ke', id: 'st4-o90', kieu: 'o-do', diem: [[X0 + 2, Z0 + 12], [X0 + 27, Z0 + 12]] },
  { loai: 'vach-ke', id: 'st4-o60', kieu: 'o-do', goc: 60, diem: [[X0 + 27, Z0 + 13], [X0 + 2, Z0 + 13]] },
  { loai: 'vach-ke', id: 'st4-mt', kieu: 'mui-ten', muiTen: 'thang-trai', diem: [[X0 + 32, Z0 + 20], [X0 + 32, Z0 + 5]] },
  { loai: 'vach-ke', id: 'st4-nb', kieu: 'nguoi-di-bo', diem: [[X0 + 45, Z0 - 6], [X0 + 45, Z0 + 2]] },
  { loai: 'vach-ke', id: 'st4-stop', kieu: 'chu', chu: 'STOP', diem: [[X0 + 36, Z0 + 3], [X0 + 36, Z0 - 5]] },
  { loai: 'vach-ke', id: 'st4-xl', kieu: 'o-xe-lan', diem: [[X0 + 30, Z0 + 24], [X0 + 34, Z0 + 24]] },
  { loai: 'vach-ke', id: 'st4-dao', kieu: 'dao', mau: 'vang', diem: [[X0 + 55, Z0 + 5], [X0 + 65, Z0 + 5], [X0 + 60, Z0 + 15]] },
  { loai: 'vach-ke', id: 'st4-net', kieu: 'net', net: 'doi-dut', mau: 'vang', diem: [[X0 - 20, Z0 - 10], [X0 + 80, Z0 - 10]] },
] } };
const moStudio = async (khung = { width: 1440, height: 900 }) => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify(nhap), 'ban-do-3d.studio-an-loai': '[]', 'ban-do-3d.studio-an': '[]' }, khung, choGame: false });
  p.setDefaultTimeout(120000);
  await p.route('**/api/**', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  await p.reload({ timeout: 180000 });
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  await p.waitForSelector('#tab-trai');
  return p;
};
const cho = (p, f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms }).catch(() => undefined);
const lop = (p) => p.evaluate(() => window.__studio.st3().lop);
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z), z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
const bamCanvas = async (p, m) => {
  await p.mouse.move(m.x, m.y);
  await p.waitForFunction(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [m.x, m.y], { timeout: 20000 }).catch(() => console.log('  (điểm bấm vẫn bị che)'));
  await p.mouse.click(m.x, m.y);
  await p.waitForTimeout(250);
};
const bam = async (p, x, z) => bamCanvas(p, await manHinh(p, x, z));
const bayVaCho = async (p, x, z, kc) => {
  await p.evaluate(([x, z, kc]) => { const k = window.__studio.kn; k.datCheDo('2d'); k.veBac(); k.bayToi(x, z, kc); }, [x, z, kc]);
  await p.waitForFunction(([x, z]) => { const t = window.__studio.quyDao.target; return Math.hypot(t.x - x, t.z - z) < 1; }, [x, z], { timeout: 120000 }).catch(() => console.log('  (camera chưa tới đích sau 2 phút)'));
  for (let i = 0, cu = ''; i < 40; i += 1) { await p.waitForTimeout(1500); const m = JSON.stringify(await manHinh(p, x + 20, z)); if (m === cu) break; cu = m; }
};

await chay({
  async dung() {
    console.log('ST4 (a) - DỰNG MẶT BẰNG + VẠCH KẺ');
    const p = await moStudio();
    await cho(p, () => window.__studio.st3().lop && window.__studio.st3().lop.matBang === 2 && window.__studio.st3().lop.vachKeO >= 1, null, 90000);
    const l = await lop(p);
    kiem(l?.matBang === 2, 'hai mặt bằng dựng thành lưới', JSON.stringify(l));
    kiem(l?.vachKeO === 1 && l.tamGiacVk > 200, `8 vạch cùng ô -> MỘT lưới decal (${l?.tamGiacVk} tam giác)`);
    const kq = await p.evaluate(() => {
      const s = window.__studio;
      const mb = s.canh.getObjectByName('mat-bang:st4-bai'); const san = s.canh.getObjectByName('mat-bang:st4-san'); const vk = s.canh.getObjectByName('st4-vach-ke');
      const lech = (m, n) => { const a = m.geometry.getAttribute('position'); let max = 0; for (let i = 0; i < Math.min(n, a.count); i += 1) max = Math.max(max, Math.abs(a.getY(i) - s.caoTai(a.getX(i), a.getZ(i)) - 0.05)); return max; };
      const ys = (m) => { const a = m.geometry.getAttribute('position'); const r = []; for (let i = 0; i < a.count; i += 1) r.push([a.getX(i), a.getY(i)]); return r; };
      const sanY = san ? ys(san) : [];
      const tay = sanY.filter(([x]) => x < -1900 + 51).map(([, y]) => y); const dong = sanY.filter(([x]) => x > -1900 + 69).map(([, y]) => y);
      // Vạch trên bãi nhựa: đỉnh nằm trên mặt bãi (địa hình + 5 cm) + nâng vạch.
      const v = vk?.children[0]?.geometry.getAttribute('position'); let duoiMat = 0;
      if (v) for (let i = 0; i < v.count; i += 1) { const x = v.getX(i); const z = v.getZ(i); if (x > -1900 + 1 && x < -1900 + 28 && z > -1590 + 1 && z < -1590 + 24 && v.getY(i) < s.caoTai(x, z) + 0.05) duoiMat += 1; }
      return { lechBai: mb ? lech(mb, 600) : -1, tay: tay.length ? Math.min(...tay) : null, dong: dong.length ? Math.max(...dong) : null, duoiMat };
    });
    kiem(kq.lechBai >= 0 && kq.lechBai < 0.01, 'mặt nhựa bám địa hình + 5 cm ở mọi đỉnh mặt', String(kq.lechBai));
    kiem(kq.tay !== null && kq.dong !== null && Math.abs(kq.tay - kq.dong - 0.4) < 0.02, 'sân bê tông phẳng dốc 2 % về phía đông (20 m -> 0,4 m)', JSON.stringify(kq));
    kiem(kq.duoiMat === 0, 'vạch trên bãi nằm TRÊN mặt bằng (không chìm)', String(kq.duoiMat));
    await bayVaCho(p, X0 + 30, Z0 + 10, 90);
    if (ANH) await p.screenshot({ path: `${ANH}/st4-dung.png` }).catch(() => undefined);
    await p.evaluate(() => window.__studio.st3Dung());
    const hien = () => p.evaluate(() => [window.__studio.canh.getObjectByName('st4-mat-bang').visible, window.__studio.canh.getObjectByName('st4-vach-ke').visible]);
    kiem(JSON.stringify(await hien()) === '[true,true]', 'hai lớp đang hiện');
    await p.close();
  },
  async ve() {
    console.log('ST4 (b) - VẼ MẶT BẰNG + KẺ Ô ĐỖ (BẮT ĐIỂM), CHỌN / SỬA / XOÁ');
    const p = await moStudio();
    const x = X0 + 100; const z = Z0 + 40;
    await bayVaCho(p, x + 15, z + 10, 80);
    const kd = await manHinh(p, x + 50, z + 40);
    await p.mouse.click(kd.x, kd.y); await p.waitForTimeout(1500);
    await p.evaluate(() => window.__studio.datCongCu('mat-bang'));
    kiem(await p.$eval('#trai', (e) => /Vật liệu/.test(e.textContent ?? '') && /Bó vỉa/.test(e.textContent ?? '')).catch(() => false), 'bảng trái: Vật liệu + Bó vỉa');
    await p.selectOption('#trai label:has-text("Vật liệu") select', 'gach');
    for (const [dx, dz] of [[0, 0], [30, 0], [30, 20], [0, 20]]) await bam(p, x + dx, z + dz);
    await bam(p, x, z);
    await cho(p, () => window.__studio.ds().some((t) => t.loai === 'mat-bang' && t.id.startsWith('mb-')));
    const mb = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'mat-bang' && t.id.startsWith('mb-')));
    kiem(mb?.vong?.length === 4 && mb.vl === 'gach' && mb.boVia === 0.15, 'mặt bằng gạch 4 đỉnh, bó vỉa mặc định 0,15 m', JSON.stringify(mb));
    const goc = mb?.vong?.[0] ?? [x, z];
    // Vạch kẻ: chọn kiểu qua menu ribbon (tuy kieuVk) như người dùng -> bảng trái đổi theo.
    await p.evaluate(() => { const s = window.__studio; s.tuyChon.vk.kieu = 'o-do'; s.datCongCu('vach-ke'); });
    kiem(await p.$eval('#trai', (e) => /Kiểu vạch/.test(e.textContent ?? '') && /Góc ô đỗ/.test(e.textContent ?? '')).catch(() => false), 'bảng trái: Kiểu vạch + Góc ô đỗ');
    // Cú bấm lệch có hệ thống (chiếu màn hình theo độ cao địa hình thô) - đo từ đỉnh đầu mặt bằng vừa vẽ rồi bù, để điểm bấm cách góc
    // đúng ~0,5 m (trong bán kính bắt 1,5 m, ngoài sai số).
    const bx = goc[0] - x; const bz = goc[1] - z;
    await bam(p, goc[0] - bx + 0.4, goc[1] - bz + 0.3);
    await bam(p, goc[0] - bx + 25, goc[1] - bz + 0.3);
    await cho(p, () => window.__studio.ds().some((t) => t.loai === 'vach-ke' && t.id.startsWith('vk-')));
    const vk = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'vach-ke' && t.id.startsWith('vk-')));
    kiem(vk?.kieu === 'o-do' && vk.diem.length === 2, 'đủ 2 điểm -> tự xong một vạch ô đỗ', JSON.stringify(vk));
    kiem(vk && Math.hypot(vk.diem[0][0] - goc[0], vk.diem[0][1] - goc[1]) < 0.02, 'điểm đầu BẮT đúng góc mặt bằng', JSON.stringify([vk?.diem?.[0], goc]));
    kiem(await p.evaluate(() => [...document.querySelectorAll('[data-cc]')].find((e) => e.tagName !== 'BUTTON')?.dataset.cc ?? null) === 'vach-ke', 'ở lại công cụ Vạch kẻ để kẻ tiếp');
    await p.evaluate(() => window.__studio.st3Dung());
    await cho(p, () => (window.__studio.st3().lop?.tamGiacVk ?? 0) > 0);
    if (ANH) await p.screenshot({ path: `${ANH}/st4-ve.png` }).catch(() => undefined);
    // Chọn vạch bằng cú bấm lên vạch (công cụ Chọn).
    await p.evaluate(() => window.__studio.datCongCu('chon'));
    const giua = [(vk.diem[0][0] + vk.diem[1][0]) / 2 + 1.25, (vk.diem[0][1] + vk.diem[1][1]) / 2 - 5];
    await bam(p, giua[0] - bx, giua[1] - bz);
    await cho(p, (id) => window.__studio.chon() === id, vk.id, 10000);
    kiem(await p.evaluate(() => window.__studio.chon()) === vk.id, 'bấm lên vạch đáy dãy ô -> chọn đúng vạch', String(await p.evaluate(() => window.__studio.chon())));
    const soO = Math.floor(Math.hypot(vk.diem[1][0] - vk.diem[0][0], vk.diem[1][1] - vk.diem[0][1]) / 2.5);
    kiem(await p.$eval('#trai', (e, n) => /Dãy ô đỗ xe/.test(e.textContent ?? '') && new RegExp(`· ${n} ô`).test(e.textContent ?? ''), soO).catch(() => false), `bảng thuộc tính: kiểu + số ô (${soO} ô)`);
    await p.selectOption('#trai label:has-text("Góc ô đỗ") select', '60').catch(() => undefined);
    await cho(p, (id) => window.__studio.ds().find((t) => t.id === id)?.goc === 60, vk.id, 10000);
    kiem(await p.evaluate((id) => window.__studio.ds().find((t) => t.id === id)?.goc, vk.id) === 60, 'đổi Góc ô đỗ 60° ghi vào thao tác');
    await p.keyboard.press('Delete'); await p.waitForTimeout(500);
    kiem(!(await p.evaluate((id) => window.__studio.ds().some((t) => t.id === id), vk.id)), 'Delete xóa vạch');
    await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
    kiem(await p.evaluate((id) => window.__studio.ds().some((t) => t.id === id), vk.id), 'Ctrl+Z -> vạch quay lại');
    await p.close();
  },
});
