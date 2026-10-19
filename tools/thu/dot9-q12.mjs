/**
 * ĐỢT 9 Q12 - thư viện tài nguyên (studio, API giả lập có kho R2 trong bộ nhớ). Cách chạy: đầu tệp `chung.mjs`. Kiểm: công cụ Mô hình
 * có thẻ nhóm + ô mẫu + ảnh xem trước tự chụp; nhập một GLB thật (trụ sở của chính trò chơi, ~6.000 tam giác) -> báo cáo tam giác 3 mức + dung lượng
 * Meshopt -> tải lên (thân gửi đi là GLB hợp lệ); nhập OBJ (cm, trục Z lên) -> kích thước đúng mét; kéo thả ô mẫu mới vào bản đồ ->
 * thao tác `them` với mã `tn-...`, vật thể có THREE.LOD; bảng bản đặt có "Đổi mẫu".
 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chay, kiem, moi, ANH } from './chung.mjs';

const thuMuc = mkdtempSync(join(tmpdir(), 'q12-'));
const tepGlb = join(thuMuc, 'nha-mau.glb');
writeFileSync(tepGlb, readFileSync('public/models/tru-so.fbabc2cb.glb'));
// Khối lập phương 100 cm, trục Z lên (đáy z = 0).
const v = [[0, 0, 0], [100, 0, 0], [100, 100, 0], [0, 100, 0], [0, 0, 100], [100, 0, 100], [100, 100, 100], [0, 100, 100]];
const f = [[1, 2, 3, 4], [5, 8, 7, 6], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 8, 4], [4, 8, 5, 1]];
const tepObj = join(thuMuc, 'khoi.obj');
writeFileSync(tepObj, `o khoi\n${v.map((p) => `v ${p.join(' ')}`).join('\n')}\n${f.map((q) => `f ${q.join(' ')}`).join('\n')}\n`);

const kho = new Map();
let dm = [];
const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"status":"error"}' }));
  await p.route('**/api/tep/**', (r) => { const k = new URL(r.request().url()).pathname.slice('/api/tep/'.length); return kho.has(k) ? r.fulfill({ contentType: 'model/gltf-binary', body: kho.get(k) }) : r.fulfill({ status: 404, body: '' }); });
  await p.route('**/api/studio/**', async (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'] });
    if (u.endsWith('/tai-nguyen') && r.request().method() === 'POST') {
      const b = JSON.parse(r.request().postData());
      const buf = Buffer.from(b.tep, 'base64');
      const khoa = `mo-hinh/${'a'.repeat(63)}${dm.length}.glb`;
      kho.set(khoa, buf);
      const ma = `tn-thu${String(dm.length).padStart(6, '0')}`;
      dm.push({ ma, ten: b.ten, nhom: b.nhom, the: b.the.map((x) => x.trim()).filter(Boolean), tep: khoa, anh: null, tamGiac: b.tamGiac, kichThuoc: buf.length, tiLe: 1, phienBan: 1, nguon: b.nguon, nguoi: 'thu@xa.vn', capNhatLuc: 'nay', an: 0, _glb: buf.subarray(0, 4).toString('latin1'), _anh: Boolean(b.anh) });
      return ok({ ma, tep: khoa, anh: null }, 201);
    }
    if (u.endsWith('/tai-nguyen')) return ok(dm);
    if (u.endsWith('/dia-danh') || u.endsWith('/don-vi') || u.endsWith('/gui-duyet')) return ok([]);
    return r.fulfill({ status: 404, body: '{}' });
  });
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};
const nhap = async (p, tep, cauHinh) => {
  await p.click('button:has-text("Nhập mô hình...")');
  await p.waitForSelector('#hop-nhap-mo-hinh[open]');
  await p.setInputFiles('#hop-nhap-mo-hinh input[type=file]', tep);
  await cauHinh?.();
  await p.click('#hop-nhap-mo-hinh button:has-text("Phân tích + tối ưu")');
  await p.waitForFunction(() => document.querySelector('#hop-nhap-mo-hinh .bao-cao-nhap table, #hop-nhap-mo-hinh .bao-cao-nhap .loi'), null, { timeout: 240000 });
  return p.textContent('#hop-nhap-mo-hinh .bao-cao-nhap');
};

await chay({
  async thuVien() {
    console.log('THƯ VIỆN TÀI NGUYÊN: NHÓM, ẢNH XEM TRƯỚC, NHẬP GLB / OBJ, KÉO THẢ, LOD');
    const p = await moStudio();
    await p.keyboard.press('5');
    await p.waitForSelector('.luoi-tn .the-tn');
    const so = await p.$$eval('.luoi-tn .the-tn', (l) => l.length);
    const chip = await p.$$eval('.chip-nhom button', (l) => l.map((b) => b.textContent));
    kiem(so >= 10 && chip.includes('Thực vật') && chip.includes('Nhà'), 'công cụ Mô hình: ô mẫu + thẻ nhóm', `${so} mẫu; ${chip.join(', ')}`);
    await p.click('.chip-nhom button:has-text("Thực vật")');
    const tv = await p.$$eval('.luoi-tn .the-tn', (l) => l.map((x) => x.dataset.ma));
    kiem(tv.includes('xoai') && !tv.includes('nha-cap-4'), 'lọc theo nhóm Thực vật', tv.join(', '));
    await p.waitForFunction(() => [...document.querySelectorAll('.luoi-tn .the-tn img')].some((i) => !i.hidden && i.src.startsWith('data:image/webp')), null, { timeout: 240000 }).catch(() => null);
    kiem(await p.evaluate(() => [...document.querySelectorAll('.luoi-tn .the-tn img')].some((i) => !i.hidden && i.src.startsWith('data:image/webp'))), 'ảnh xem trước mẫu dựng sẵn tự chụp (WebP)');
    await p.click('.chip-nhom button:has-text("Tất cả")');
    const bc = await nhap(p, tepGlb);
    const muc = (/-> ([\d.]+) \/ ([\d.]+) \/ ([\d.]+)/.exec(bc) ?? []).slice(1).map((x) => Number(x.replace(/\./g, '')));
    kiem(muc.length === 3 && muc[1] < muc[0] && muc[2] < muc[1] && /Meshopt/.test(bc), 'nhập GLB: 3 mức chi tiết giảm dần + dung lượng Meshopt', bc.replace(/\s+/g, ' ').slice(0, 220));
    await p.click('#hop-nhap-mo-hinh button:has-text("Tải lên thư viện")');
    await p.waitForFunction(() => !document.querySelector('#hop-nhap-mo-hinh'), null, { timeout: 60000 });
    kiem(dm.length === 1 && dm[0]._glb === 'glTF' && dm[0]._anh && dm[0].nguon === 'nha-mau.glb', 'tải lên: thân là GLB hợp lệ + ảnh xem trước', JSON.stringify({ glb: dm[0]?._glb, anh: dm[0]?._anh, co: dm[0]?.kichThuoc, tg: dm[0]?.tamGiac }));
    const bc2 = await nhap(p, tepObj, async () => {
      await p.selectOption('#hop-nhap-mo-hinh select >> nth=1', 'cm');
      await p.check('#hop-nhap-mo-hinh label.tich input');
    });
    kiem(/1\.00 x 1\.00 x 1\.00 m/.test(bc2), 'nhập OBJ (cm, Z lên): chuẩn hoá ra khối 1 m', bc2.replace(/\s+/g, ' ').slice(0, 160));
    await p.click('#hop-nhap-mo-hinh button:has-text("Đóng")');
    // Kéo thả ô mẫu mới (tn-...) vào giữa khung 3D.
    await p.waitForSelector(`.the-tn[data-ma="${dm[0].ma}"]`);
    const kb = await p.$('#khung').then((e) => e.boundingBox());
    await p.dragAndDrop(`.the-tn[data-ma="${dm[0].ma}"]`, '#khung canvas', { targetPosition: { x: kb.width / 2, y: kb.height / 2 } });
    await p.waitForTimeout(1500);
    const op = await p.evaluate((ma) => window.__studio.ds().find((t) => t.loai === 'them' && t.mo === ma), dm[0].ma);
    kiem(Boolean(op), 'kéo thả ô mẫu vào bản đồ -> thao tác them (mã tn-...)', JSON.stringify(op));
    await p.waitForFunction((ma) => { let c = false; window.__studio.canh.traverse((o) => { if (o.userData.mo === ma && o.getObjectByProperty('isLOD', true)) c = true; }); return c; }, dm[0].ma, { timeout: 120000 }).catch(() => null);
    kiem(await p.evaluate((ma) => { let c = false; window.__studio.canh.traverse((o) => { if (o.userData.mo === ma && o.getObjectByProperty('isLOD', true)) c = true; }); return c; }, dm[0].ma), 'mô hình nhập nạp từ kho tệp, dựng THREE.LOD 3 mức');
    kiem(await p.evaluate(() => [...document.querySelectorAll('#bang-trai label')].some((l) => l.textContent.startsWith('Đổi mẫu'))), 'bảng bản đặt có "Đổi mẫu"');
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q12.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
  async chayTuyen() {
    console.log('TRÒ CHƠI: PHƯƠNG TIỆN ĐẶT THÊM CHẠY THEO TUYẾN');
    const nhapG = { v: 1, o: { '0_0': [{ loai: 'them', id: 'them-1', mo: 'xe-tai', x: 10, z: 10, xoay: 0, co: 1, tuyen: [[10, 10], [200, 10]], toc: 36 }] } };
    const p = await moi('/tham-quan.html?nhap=1&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'vua', 'ban-do-3d.studio-nhap': JSON.stringify(nhapG) } });
    await p.waitForFunction(() => window.__canh.getObjectByName('them:them-1'), null, { timeout: 300000 });
    const vt = () => p.evaluate(() => { const o = window.__canh.getObjectByName('them:them-1'); return [o.position.x, o.position.z]; });
    const a = await vt();
    const t0 = await p.evaluate(() => window.__tg);
    await p.waitForFunction((t) => window.__tg - t >= 2, t0, { timeout: 300000 });
    const b = await vt();
    kiem(Math.abs(b[0] - a[0]) > 5 && Math.abs(b[1] - 10) < 0.5, 'xe tải đặt thêm chạy dọc tuyến (10 m/giây)', `${a.map(Math.round)} -> ${b.map(Math.round)}`);
    await p.context().close();
  },
});
