/**
 * ST5 (13/11/2026) - CẦU THANG + NỀN MÓNG + RẢI THẢM CỎ ở studio. Cách chạy: đầu `chung.mjs` (cần dev server). ANH= lưu ảnh.
 *   dung - bản nháp có 2 nền móng (tường gạch; cột gỗ sàn ván), 2 cầu thang (một lên nền, một theo dốc có lan can) và 1 nét cỏ chạy
 *          QUA mặt bằng: studio dựng bằng hàm thuần (`luoiNenMong`, `luoiCauThang`, `gopCoTheoO`) - sàn phẳng trên điểm đất cao nhất,
 *          cột đủ số nhập, bậc + hộp va chạm, cỏ KHÔNG mọc trong mặt bằng / nền móng; tắt lớp ẩn đúng lớp.
 *   ve   - công cụ Cầu thang: bấm 3 điểm + Enter -> một thao tác 2 đoạn; bảng thuộc tính có từng đoạn, đổi cao bậc đoạn 1 ghi đúng
 *          đoạn đó; công cụ Nền móng: 4 đỉnh + bấm lại đỉnh đầu; cọ Rải cỏ: kéo chuột -> một nét `co-rai`, cỏ dựng ra InstancedMesh;
 *          Ctrl+Z bỏ nét.
 */
import { ANH, chay, kiem, moi } from './chung.mjs';

const X0 = -1900; const Z0 = -1590;
const nhap = { v: 1, o: { '-8_-7': [
  { loai: 'mat-bang', id: 'st5-mb', vl: 'nhua', vong: [[X0 + 40, Z0 + 30], [X0 + 60, Z0 + 30], [X0 + 60, Z0 + 45], [X0 + 40, Z0 + 45]] },
  { loai: 'nen-mong', id: 'st5-gach', kieu: 'gach', san: 'gach-men', vong: [[X0, Z0], [X0 + 16, Z0], [X0 + 16, Z0 + 10], [X0, Z0 + 10]] },
  { loai: 'nen-mong', id: 'st5-cot', kieu: 'cot', vlCot: 'go', soCot: 12, san: 'go-van', khe: 0.02, nang: 1.5, vong: [[X0 + 25, Z0], [X0 + 37, Z0], [X0 + 37, Z0 + 9], [X0 + 25, Z0 + 9]] },
  { loai: 'cau-thang', id: 'st5-len-nen', rong: 2, vl: 'be-tong', diem: [[X0 + 8, Z0 + 18], [X0 + 8, Z0 + 10]], doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 0 }] },
  { loai: 'cau-thang', id: 'st5-doc', rong: 1.6, vl: 'da', lanCan: true, diem: [[X0 - 10, Z0 + 20], [X0 - 10, Z0 + 40], [X0 + 5, Z0 + 40]], doan: [{ caoBac: 0.15, sauBac: 0.3, nghi: 2, chenh: 3 }, { caoBac: 0.18, sauBac: 0.6, nghi: 0, chenh: 1.44 }] },
  { loai: 'co-rai', id: 'st5-co', banKinh: 6, matDo: 2, kieu: 'co-hoa', diem: [[X0 + 30, Z0 + 37], [X0 + 70, Z0 + 37]] },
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
    console.log('ST5 (a) - DỰNG NỀN MÓNG + CẦU THANG + CỎ RẢI');
    const p = await moStudio();
    await cho(p, () => { const l = window.__studio.st3().lop; return l && l.nenMong === 2 && l.cauThang === 2 && l.coO >= 1; }, null, 90000);
    const l = await lop(p);
    kiem(l?.nenMong === 2 && l?.cauThang === 2, 'hai nền móng + hai cầu thang dựng thành lưới', JSON.stringify(l));
    kiem(Math.abs((l?.cotNm ?? 0) - 12) <= 3, `nền cột gỗ: số cột nhập 12 -> ${l?.cotNm} cột`);
    // Thang dốc: 20 bậc (chênh 3 m / 0,15) + chiếu nghỉ + ô đệm + 8 bậc (1,44 / 0,18); thang lên nền >= 1 bậc.
    kiem((l?.hopThang ?? 0) >= 31, `cầu thang có hộp va chạm từng mặt bước (${l?.hopThang})`);
    kiem((l?.buiCo ?? 0) > 200, `nét cỏ dựng thành InstancedMesh (${l?.buiCo} bụi, ${l?.coO} lưới)`);
    const kq = await p.evaluate(() => {
      const s = window.__studio;
      const nm = s.canh.getObjectByName('nen-mong:st5-gach');
      let hi = -Infinity; for (const [dx, dz] of [[0, 0], [16, 0], [16, 10], [0, 10]]) hi = Math.max(hi, s.caoTai(-1900 + dx, -1590 + dz));
      let maxY = -Infinity; const a = nm?.geometry.getAttribute('position'); if (a) for (let i = 0; i < a.count; i += 1) maxY = Math.max(maxY, a.getY(i));
      // Bụi cỏ trong mặt bằng (tâm thân bụi): phải bằng 0.
      const co = s.canh.getObjectByName('st5-co-rai'); let trongMb = 0; let tong = 0;
      const m4 = new (s.canh.matrixWorld.constructor)();
      for (const im of co?.children ?? []) for (let i = 0; i < im.count; i += 1) { im.getMatrixAt(i, m4); const x = m4.elements[12]; const z = m4.elements[14]; tong += 1; if (x > -1860 + 0.05 && x < -1840 - 0.05 && z > -1560 + 0.05 && z < -1545 - 0.05) trongMb += 1; }
      return { hi, maxY, trongMb, tong };
    });
    kiem(kq.maxY >= kq.hi + 0.4 && kq.maxY < kq.hi + 0.5, 'sàn gạch men phẳng ở đất cao nhất + 0,45 m', JSON.stringify(kq));
    kiem(kq.tong > 0 && kq.trongMb === 0, 'cỏ rải NÉ mặt bằng (0 bụi trong bãi nhựa)', JSON.stringify(kq));
    await bayVaCho(p, X0 + 15, Z0 + 20, 70);
    if (ANH) await p.screenshot({ path: `${ANH}/st5-dung.png` }).catch(() => undefined);
    const hien = () => p.evaluate(() => ['st5-cau-thang', 'st5-nen-mong', 'st5-co-rai'].map((n) => window.__studio.canh.getObjectByName(n).visible));
    kiem(JSON.stringify(await hien()) === '[true,true,true]', 'ba lớp đang hiện');
    await p.close();
  },
  async ve() {
    console.log('ST5 (b) - VẼ CẦU THANG (TỪNG ĐOẠN), NỀN MÓNG, CỌ CỎ; HOÀN TÁC');
    const p = await moStudio();
    const x = X0 + 100; const z = Z0 + 40;
    await bayVaCho(p, x + 15, z + 10, 80);
    const kd = await manHinh(p, x + 50, z + 40);
    await p.mouse.click(kd.x, kd.y); await p.waitForTimeout(1500);
    await p.evaluate(() => window.__studio.datCongCu('cau-thang'));
    kiem(await p.$eval('#trai', (e) => /Cao bậc/.test(e.textContent ?? '') && /Lan can/.test(e.textContent ?? '')).catch(() => false), 'bảng trái: Cao bậc + Lan can');
    for (const [dx, dz] of [[0, 0], [12, 0], [12, 10]]) await bam(p, x + dx, z + dz);
    await p.keyboard.press('Enter');
    await cho(p, () => window.__studio.ds().some((t) => t.loai === 'cau-thang' && t.id.startsWith('thang-')));
    const ct = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'cau-thang' && t.id.startsWith('thang-')));
    kiem(ct?.diem?.length === 3 && ct.doan.length === 2 && ct.lanCan === true, 'cầu thang 3 điểm = 2 đoạn, lan can mặc định', JSON.stringify(ct));
    kiem(await p.evaluate((id) => window.__studio.chon(), null) === ct?.id, 'vẽ xong -> chọn cầu thang');
    kiem(await p.$eval('#trai', (e) => /Đoạn 1/.test(e.textContent ?? '') && /Đoạn 2/.test(e.textContent ?? '')).catch(() => false), 'bảng thuộc tính: từng đoạn');
    const o = p.locator('#trai fieldset').first().locator('label:has-text("Cao bậc") input');
    await o.fill('0.2'); await o.press('Tab');
    await cho(p, (id) => window.__studio.ds().find((t) => t.id === id)?.doan?.[0]?.caoBac === 0.2, ct.id, 10000);
    const sau = await p.evaluate((id) => window.__studio.ds().find((t) => t.id === id)?.doan, ct.id);
    kiem(sau?.[0]?.caoBac === 0.2 && sau?.[1]?.caoBac === 0.15, 'đổi cao bậc đoạn 1 chỉ đổi đoạn 1', JSON.stringify(sau));
    // Nền móng.
    await p.evaluate(() => window.__studio.datCongCu('nen-mong'));
    kiem(await p.$eval('#trai', (e) => /Kiểu móng/.test(e.textContent ?? '') && /Sàn/.test(e.textContent ?? '')).catch(() => false), 'bảng trái: Kiểu móng + Sàn');
    await p.selectOption('#trai label:has-text("Kiểu móng") select', 'cot');
    await cho(p, () => /Độ thưa cột/.test(document.querySelector('#trai')?.textContent ?? ''), null, 10000);
    kiem(await p.$eval('#trai', (e) => /Độ thưa cột/.test(e.textContent ?? '')).catch(() => false), 'kiểu Cột chống -> hiện thanh Độ thưa cột');
    for (const [dx, dz] of [[25, 0], [40, 0], [40, 12], [25, 12]]) await bam(p, x + dx, z + dz);
    await bam(p, x + 25, z);
    await cho(p, () => window.__studio.ds().some((t) => t.loai === 'nen-mong' && t.id.startsWith('nm-')));
    const nm = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'nen-mong' && t.id.startsWith('nm-')));
    kiem(nm?.vong?.length === 4 && nm.kieu === 'cot' && nm.cachCot === 3, 'nền cột chống 4 đỉnh, độ thưa 3 m', JSON.stringify(nm));
    // Cọ cỏ: kéo chuột qua 3 điểm.
    await p.evaluate(() => window.__studio.datCongCu('co-rai'));
    kiem(await p.$eval('#trai', (e) => /Bán kính cọ/.test(e.textContent ?? '') && /Mật độ/.test(e.textContent ?? '')).catch(() => false), 'bảng trái: Bán kính cọ + Mật độ');
    const a = await manHinh(p, x, z + 25); const b = await manHinh(p, x + 20, z + 25); const c = await manHinh(p, x + 40, z + 28);
    await p.mouse.move(a.x, a.y); await p.mouse.down();
    for (const q of [b, c]) { await p.mouse.move(q.x, q.y, { steps: 6 }); await p.waitForTimeout(400); }
    await p.mouse.up(); await p.waitForTimeout(500);
    await cho(p, () => window.__studio.ds().some((t) => t.loai === 'co-rai' && t.id.startsWith('co-')));
    const cr = await p.evaluate(() => window.__studio.ds().find((t) => t.loai === 'co-rai' && t.id.startsWith('co-')));
    kiem(cr?.diem?.length >= 2 && cr.banKinh === 4 && cr.matDo === 2, 'kéo cọ -> một nét co-rai (bán kính 4, mật độ 2)', JSON.stringify(cr));
    await p.evaluate(() => window.__studio.st3Dung());
    await cho(p, () => (window.__studio.st3().lop?.buiCo ?? 0) > 0);
    kiem((await lop(p))?.buiCo > 100, `cỏ dựng ra (${(await lop(p))?.buiCo} bụi)`);
    if (ANH) await p.screenshot({ path: `${ANH}/st5-ve.png` }).catch(() => undefined);
    await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
    kiem(!(await p.evaluate(() => window.__studio.ds().some((t) => t.loai === 'co-rai' && t.id.startsWith('co-')))), 'Ctrl+Z bỏ nét cỏ');
    await p.close();
  },
});
