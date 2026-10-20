/**
 * ĐỢT 9 Q17 - bản đồ nâng cao. Cách chạy: đầu tệp `chung.mjs`. Kiểm (studio): công cụ Rải (0) kéo nét -> thao tác `rai` + lớp
 * instancing; công cụ Đo (U) 3 điểm khép -> diện tích + tiết diện; vùng: Vẽ lỗ -> `lo`, chọn hai vùng -> Hợp; nền Bản đồ; ghim gom cụm
 * khi thu nhỏ. (Trò chơi): rải cây hiện bằng instancing.
 */
import { chay, kiem, moi, ANH } from './chung.mjs';

const nhap = { v: 1, o: { '-8_-7': [
  { loai: 'vung', id: 'vung-1', kieu: 'vuon-cay', vong: [[-1960, -1640], [-1920, -1640], [-1920, -1600], [-1960, -1600]] },
  { loai: 'vung', id: 'vung-2', kieu: 'vuon-cay', vong: [[-1940, -1640], [-1900, -1640], [-1900, -1600], [-1940, -1600]] },
] } };
const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.studio-nhap': JSON.stringify(nhap) }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'] });
    if (u.endsWith('/dia-danh')) return ok(Array.from({ length: 12 }, (_, i) => ({ ma: `dd${i}`, ten: `Điểm ${i}`, loai: i % 2 ? 'moc' : 'tham-quan', viDo: 10.49 + i * 0.0003, kinhDo: 105.02 + i * 0.0003, moTa: null, lienKet: null, hienThi: 1, thuTu: i, nhan: [], thuocTinh: {} })));
    if (u.endsWith('/luoc-do-diem')) return ok([{ khoa: 'so-hieu', nhan: 'Số hiệu', kieu: 'chu' }]);
    if (/\/(don-vi|gui-duyet|tai-nguyen)$/.test(u)) return ok([]);
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const manHinh = (p, x, z) => p.evaluate(([x, z]) => { const s = window.__studio; const r = s.raManHinh(x, s.caoTai(x, z), z); return r ? { x: r[0], y: r[1] } : null; }, [x, z]);
const bam = async (p, x, z) => { const s = await manHinh(p, x, z); await p.mouse.click(s.x, s.y); await p.waitForTimeout(350); };

await chay({
  async studio() {
    console.log('RẢI, ĐO, LỖ VÙNG, PHÉP VÙNG, NỀN BẢN ĐỒ, GOM CỤM');
    const p = await moStudio();
    await p.evaluate(() => window.__studio.kn.bayToi(-1930, -1620, 160)); await p.waitForTimeout(3500);
    // Rải theo nét.
    await p.keyboard.press('0'); await p.waitForTimeout(400);
    for (let thu = 0; thu < 3; thu += 1) {
      const [a, b] = [await manHinh(p, -1990, -1560), await manHinh(p, -1930, -1560)];
      await p.mouse.move(a.x, a.y); await p.mouse.down(); for (let k = 1; k <= 6; k += 1) await p.mouse.move(a.x + ((b.x - a.x) * k) / 6, a.y + ((b.y - a.y) * k) / 6); await p.mouse.up();
      await p.waitForTimeout(2000);
      if (await p.evaluate(() => window.__studio.ds().some((t) => t.loai === 'rai'))) break;
    }
    const rai = await p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'rai'));
    await p.waitForFunction(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.isInstancedMesh && o.parent?.name === 'rai') n += o.count; }); return n > 0; }, null, { timeout: 240000 }).catch(() => null);
    const soBan = await p.evaluate(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.isInstancedMesh && o.parent?.name === 'rai') n = Math.max(n, o.count); }); return n; });
    kiem(rai.length === 1 && rai[0].diem.length >= 2 && soBan > 3, 'Rải theo nét cọ -> thao tác rai + cây bằng instancing', `${soBan} bản`);
    // Đo 3 điểm khép.
    await p.keyboard.press('u'); await p.waitForTimeout(300);
    for (const [x, z] of [[-1900, -1650], [-1870, -1650], [-1870, -1610]]) await bam(p, x, z);
    await p.evaluate(() => { const l = [...document.querySelectorAll('#bang-trai label')].find((e) => e.textContent.startsWith('Khép')); const i = l.querySelector('input'); i.click(); });
    await p.waitForTimeout(500);
    const kq = await p.textContent('#bang-trai .ket-qua-do');
    kiem(/Diện tích/.test(kq) && /600\.0 m²|5\d\d\.\d m²|6\d\d\.\d m²/.test(kq) && await p.$('#bang-trai svg.tiet-dien'), 'Đo: diện tích ~600 m² + tiết diện', kq.replace(/\s+/g, ' '));
    await p.keyboard.press('Escape'); await p.keyboard.press('v');
    // Vẽ lỗ trong vùng 1.
    await p.evaluate(() => window.__studio.datChon({ kieu: 'tao', id: 'vung-1' })); await p.waitForTimeout(600);
    await p.click('#bang-trai button:has-text("Vẽ lỗ")'); await p.waitForTimeout(300);
    for (const [x, z] of [[-1955, -1635], [-1945, -1635], [-1945, -1625]]) await bam(p, x, z);
    await p.keyboard.press('Enter'); await p.waitForTimeout(800);
    const lo = await p.evaluate(() => window.__studio.ds().find((t) => t.id === 'vung-1').lo);
    kiem(lo?.length === 1 && lo[0].length === 3, 'Vẽ lỗ -> vùng có lỗ', JSON.stringify(lo));
    // Chọn hai vùng -> Hợp.
    await p.evaluate(() => { window.__studio.datChon({ kieu: 'tao', id: 'vung-1' }); });
    await p.waitForTimeout(400);
    const s2 = await manHinh(p, -1905, -1620);
    await p.keyboard.down('Shift'); await p.mouse.click(s2.x, s2.y); await p.keyboard.up('Shift'); await p.waitForTimeout(800);
    const coNut = await p.$('#bang-trai button:has-text("Hợp")');
    kiem(Boolean(coNut), 'chọn hai vùng -> nút phép vùng');
    if (coNut) {
      await coNut.click(); await p.waitForTimeout(800);
      const v = await p.evaluate(() => window.__studio.ds().filter((t) => t.loai === 'vung'));
      kiem(v.length === 1 && v[0].vong.length >= 4, 'Hợp hai vùng -> còn một vùng', `${v.length} vùng, ${v[0]?.vong.length} đỉnh`);
    }
    // Nền Bản đồ.
    await p.keyboard.press('Escape'); await p.keyboard.press('b'); await p.waitForTimeout(400);
    await p.click('#phai-than label:has-text("Bản đồ (vẽ từ") input'); await p.waitForTimeout(2500);
    kiem(await p.evaluate(() => { let c = false; window.__studio.canh.traverse((o) => { if (o.material?.map?.isCanvasTexture && o.material.map.image?.width === 4096) c = true; }); return c; }), 'nền Bản đồ vẽ từ dữ liệu (canvas 4096)');
    // Gom cụm: thu nhỏ hẳn.
    await p.keyboard.press('Escape');
    await p.evaluate(() => window.__studio.kn.bayToi(-1900, -1600, 6000));
    await p.waitForFunction(() => { let n = 0; window.__studio.canh.traverse((o) => { if (o.isSprite && o.userData.cum) n += 1; }); return n >= 1; }, null, { timeout: 60000 }).catch(() => null);
    const cum = await p.evaluate(() => { let n = 0; let g = 0; window.__studio.canh.traverse((o) => { if (o.isSprite && o.userData.cum) n += 1; if (o.isSprite && o.userData.khoa) g += 1; }); return [n, g]; });
    kiem(cum[0] >= 1, 'thu nhỏ: ghim gom cụm có số đếm', `${cum[0]} cụm / ${cum[1]} ghim`);
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q17.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
  async game() {
    console.log('TRÒ CHƠI: RẢI CÂY BẰNG INSTANCING');
    const n2 = { v: 1, o: { '0_0': [{ loai: 'rai', id: 'rai-1', mau: ['xoai', 'dua'], vong: [[20, 20], [120, 20], [120, 120], [20, 120]], matDo: 200, hat: 3, coMin: 0.8, coMax: 1.2, docToiDa: 40, cachToiThieu: 3, tranhDuong: true, tranhNha: true }] } };
    const p = await moi('/tham-quan.html?nhap=1&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.studio-nhap': JSON.stringify(n2) } });
    await p.waitForFunction(() => window.__rai?.() > 0, null, { timeout: 300000 }).catch(() => null);
    kiem(await p.evaluate(() => window.__rai()) > 50, 'trò chơi: cây rải sinh lại tất định', String(await p.evaluate(() => window.__rai())));
    await p.context().close();
  },
});
