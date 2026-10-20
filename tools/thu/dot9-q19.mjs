/**
 * ĐỢT 9 Q19 - nhập / xuất chuyên nghiệp (studio, API giả lập). Cách chạy: đầu tệp `chung.mjs`. Kiểm: nhập GeoJSON WGS84 (đường +
 * vùng) -> ánh xạ -> thao tác; xuất GeoJSON / DXF / GLB / PNG / PDF (tệp tải về đúng loại, PDF bắt đầu %PDF); đường bay camera dời
 * máy quay; giờ trong ngày đổi màu trời; nhập mô hình Rhino .3dm (khối 100 đơn vị, Z lên) vào thư viện ra khối 1 m.
 */
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chay, kiem, moi, ANH } from './chung.mjs';

const thu = mkdtempSync(join(tmpdir(), 'q19-'));
const geo = join(thu, 'nhap.geojson');
const [lon, lat] = [105.0185, 10.4895];
writeFileSync(geo, JSON.stringify({ type: 'FeatureCollection', features: [
  { type: 'Feature', properties: { name: 'Đường nhập thử', highway: 'tertiary' }, geometry: { type: 'LineString', coordinates: [[lon, lat], [lon + 0.002, lat + 0.001]] } },
  { type: 'Feature', properties: { landuse: 'farmland' }, geometry: { type: 'Polygon', coordinates: [[[lon, lat - 0.002], [lon + 0.001, lat - 0.002], [lon + 0.001, lat - 0.001], [lon, lat - 0.002]]] } },
] }));
const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'], phamVi: null });
    if (u.endsWith('/tai-nguyen') && r.request().method() === 'POST') return ok({ ma: 'tn-thu000001', tep: `mo-hinh/${'a'.repeat(64)}.glb`, anh: null }, 201);
    if (/\/(dia-danh|don-vi|gui-duyet|tai-nguyen|luoc-do-diem|hien-dien|the-gioi)$/.test(u)) return ok([]);
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};

await chay({
  async nhapXuat() {
    console.log('NHẬP GIS, XUẤT 5 ĐỊNH DẠNG, ĐƯỜNG BAY, GIỜ TRONG NGÀY, RHINO .3dm');
    const p = await moStudio();
    await p.click('[data-bang="nhap-xuat"]'); await p.waitForSelector('#phai-than input[type=file]');
    await p.setInputFiles('#phai-than input[type=file]', geo);
    await p.waitForSelector('#phai-than button:has-text("Nhập vào bản nháp")', { timeout: 30000 });
    kiem(/2 đối tượng: 0 điểm, 1 đường, 1 vùng/.test(await p.textContent('#phai-than')), 'đọc GeoJSON: 1 đường + 1 vùng');
    await p.click('#phai-than button:has-text("Nhập vào bản nháp")'); await p.waitForTimeout(1200);
    const ops = await p.evaluate(() => window.__studio.ds().map((t) => [t.loai, t.cap ?? t.kieu, t.ten ?? null]));
    kiem(ops.some(([l, c, t]) => l === 'them-duong' && c === 'tertiary' && t === 'Đường nhập thử') && ops.some(([l, c]) => l === 'vung' && c === 'ruong-lua'), 'ánh xạ: đường xã + vùng ruộng lúa (từ highway / landuse)', JSON.stringify(ops));
    const tai = [];
    p.on('download', async (d) => { tai.push({ ten: d.suggestedFilename(), duong: await d.path() }); });
    for (const n of ['GeoJSON (WGS84)', 'DXF (UTM 48N)', 'GLB (lớp đang thấy)', 'Ảnh PNG', 'PDF A4 có tỉ lệ']) { await p.click(`#phai-than button:has-text("${n}")`); await p.waitForTimeout(n.startsWith('GLB') || n.startsWith('PDF') ? 6000 : 2000); }
    await p.waitForTimeout(3000);
    const duoi = tai.map((x) => x.ten.split('.').pop()).sort();
    kiem(['dxf', 'geojson', 'glb', 'pdf', 'png'].every((d) => duoi.includes(d)), 'xuất 5 định dạng', duoi.join(', '));
    const pdf = tai.find((x) => x.ten.endsWith('.pdf'));
    kiem(pdf && readFileSync(pdf.duong).subarray(0, 8).toString('latin1') === '%PDF-1.4', 'tệp PDF hợp lệ', pdf?.ten);
    const gj = tai.find((x) => x.ten.endsWith('.geojson'));
    kiem(gj && JSON.parse(readFileSync(gj.duong, 'utf8')).features.length > 100, 'GeoJSON có đủ đường / nhà / vùng (WGS84)', gj && String(JSON.parse(readFileSync(gj.duong, 'utf8')).features.length));
    // Đường bay: hai khung.
    await p.click('#phai-than button:has-text("Thêm khung hình hiện tại")');
    await p.evaluate(() => window.__studio.kn.bayToi(-1500, -1500, 400)); await p.waitForTimeout(2500);
    await p.click('#phai-than button:has-text("Thêm khung hình hiện tại")');
    await p.fill('#phai-than label:has-text("Thời lượng") input', '2'); await p.press('#phai-than label:has-text("Thời lượng") input', 'Tab');
    const m0 = await p.evaluate(() => window.__studio.may.position.x);
    await p.click('#phai-than button:has-text("Xem trước")'); await p.waitForTimeout(800);
    const m1 = await p.evaluate(() => window.__studio.may.position.x);
    kiem(Math.abs(m1 - m0) > 1, 'đường bay camera dời máy quay', `${m0.toFixed(0)} -> ${m1.toFixed(0)}`);
    // Giờ trong ngày.
    await p.click('[data-bang="nen"]'); await p.waitForTimeout(300);
    const t0 = await p.evaluate(() => window.__studio.canh.background.getHexString());
    await p.evaluate(() => { const r = [...document.querySelectorAll('#phai-than label')].find((l) => l.textContent.startsWith('Giờ trong ngày')).querySelector('input'); r.value = '18.5'; r.dispatchEvent(new Event('input', { bubbles: true })); });
    const t1 = await p.evaluate(() => window.__studio.canh.background.getHexString());
    kiem(t0 !== t1, 'giờ trong ngày đổi màu trời', `${t0} -> ${t1}`);
    // Rhino .3dm.
    await p.keyboard.press('5'); await p.waitForSelector('.luoi-tn .the-tn');
    await p.click('button:has-text("Nhập mô hình...")'); await p.waitForSelector('#hop-nhap-mo-hinh[open]');
    await p.setInputFiles('#hop-nhap-mo-hinh input[type=file]', 'tools/thu/mau/khoi-1m.3dm');
    await p.selectOption('#hop-nhap-mo-hinh select >> nth=1', 'cm'); await p.check('#hop-nhap-mo-hinh label.tich input');
    await p.click('#hop-nhap-mo-hinh button:has-text("Phân tích + tối ưu")');
    await p.waitForFunction(() => document.querySelector('#hop-nhap-mo-hinh .bao-cao-nhap table, #hop-nhap-mo-hinh .bao-cao-nhap .loi'), null, { timeout: 240000 });
    const bc = await p.textContent('#hop-nhap-mo-hinh .bao-cao-nhap');
    kiem(/1\.00 x 1\.00 x 1\.00 m/.test(bc), 'nhập Rhino .3dm (cm, Z lên) ra khối 1 m', bc.replace(/\s+/g, ' ').slice(0, 140));
    if (ANH) await p.screenshot({ path: `${ANH}/dot9-q19.png`, timeout: 180000 }).catch(() => null);
    await p.context().close();
  },
});
