/**
 * E4 - NHẬP CAD trong studio (API giả lập). Cách chạy: đầu tệp `chung.mjs`. Kiểm: tệp DXF có BLOCK + hai INSERT (cột đèn, lớp `0`
 * trong block -> theo lớp của INSERT) và một 3DFACE mang cao độ -> bảng "Nhập / Xuất" đọc đúng 2 điểm + 1 vùng, ánh xạ lớp DXF
 * sang mô hình / nhà cao theo cao độ 3DFACE -> vào bản nháp thành thao tác studio.
 * Phần GeoJSON / 3DM / xuất 5 định dạng đã có bài thử riêng: `tools/thu/dot9-q19.mjs` - KHÔNG lặp lại ở đây.
 */
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chay, kiem, moi } from './chung.mjs';

const thu = mkdtempSync(join(tmpdir(), 'e4-'));
const tepDxf = join(thu, 'nhap-cad.dxf');
// Tọa độ ĐỘ (WGS84) quanh Núi Cấm - bảng nhập tự nhận là kinh / vĩ độ (`laKinhVi`), không cần chọn hệ tọa độ.
const [lon, lat] = [105.0185, 10.4895];
const f = (n) => n.toFixed(7);
writeFileSync(tepDxf, [
  // BLOCKS: block COT_DEN gồm MỘT điểm ở gốc, lớp `0` -> phải kế thừa lớp của INSERT.
  '0', 'SECTION', '2', 'BLOCKS',
  '0', 'BLOCK', '2', 'COT_DEN', '10', '0', '20', '0',
  '0', 'POINT', '8', '0', '10', '0', '20', '0',
  '0', 'ENDBLK', '0', 'ENDSEC',
  // ENTITIES: hai INSERT của block + một 3DFACE (mái nhà) cao 7,5 m.
  '0', 'SECTION', '2', 'ENTITIES',
  '0', 'INSERT', '8', 'HA_TANG_DEN', '2', 'COT_DEN', '10', f(lon), '20', f(lat),
  '0', 'INSERT', '8', 'HA_TANG_DEN', '2', 'COT_DEN', '10', f(lon + 0.0004), '20', f(lat),
  '0', '3DFACE', '8', 'MAI_NHA',
  '10', f(lon), '20', f(lat - 0.0006), '30', '7',
  '11', f(lon + 0.0004), '21', f(lat - 0.0006), '31', '7',
  '12', f(lon + 0.0004), '22', f(lat - 0.0003), '32', '8',
  '13', f(lon), '23', f(lat - 0.0003), '33', '8',
  '0', 'ENDSEC', '0', 'EOF',
].join('\n'));

const moStudio = async () => {
  const p = await moi('/studio.html', { kho: { 'ban-do-3d.da-xem-huong-dan': '1' }, khung: { width: 1280, height: 860 }, choGame: false });
  await p.route('**/api/studio/**', (r) => {
    const u = new URL(r.request().url()).pathname;
    const ok = (data, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify({ status: 'success', data }) });
    if (u.endsWith('/toi')) return ok({ email: 'thu@xa.vn', vaiTro: ['quan-tri'], phamVi: null });
    if (/\/(dia-danh|don-vi|gui-duyet|tai-nguyen|luoc-do-diem|hien-dien|the-gioi)$/.test(u)) return ok([]);
    return r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  await p.route('**/api/the-gioi', (r) => r.fulfill({ status: 404, body: '{}' }));
  await p.reload();
  await p.waitForFunction(() => window.__studio, null, { timeout: 180000 });
  return p;
};

/** Chọn giá trị cho ô ánh xạ của MỘT lớp DXF (nhãn ô = "<lớp> (<số>)"). */
const anhXaLop = (p, lop, gt) => p.evaluate(([l, v]) => {
  const o = [...document.querySelectorAll('#phai-than label')].find((e) => e.textContent.trim().startsWith(l));
  const s = o?.querySelector('select');
  if (!s) return `khong thay o anh xa cho ${l}`;
  if (![...s.options].some((x) => x.value === v)) return `o ${l} khong co lua chon ${v}: ${[...s.options].map((x) => x.value).join(',')}`;
  s.value = v; s.dispatchEvent(new Event('change', { bubbles: true }));
  return 'ok';
}, [lop, gt]);

await chay({
  async nhapCad() {
    console.log('NHẬP DXF: BLOCK + INSERT + 3DFACE -> ánh xạ -> bản nháp');
    const p = await moStudio();
    await p.click('[data-bang="nhap-xuat"]');
    await p.waitForSelector('#phai-than input[type=file]');
    await p.setInputFiles('#phai-than input[type=file]', tepDxf);
    await p.waitForSelector('#phai-than button:has-text("Nhập vào bản nháp")', { timeout: 30000 });
    const chu = await p.textContent('#phai-than');
    kiem(/3 đối tượng: 2 điểm, 0 đường, 1 vùng/.test(chu), 'đọc DXF: 2 INSERT bung thành 2 điểm + 1 mặt 3DFACE thành vùng', chu.slice(0, 160));
    kiem(/HA_TANG_DEN \(2\)/.test(chu), 'điểm trong block mang lớp `0` đã kế thừa lớp HA_TANG_DEN của INSERT');
    kiem(/MAI_NHA \(1\)/.test(chu), 'mặt 3DFACE mang lớp MAI_NHA');

    kiem(await anhXaLop(p, 'HA_TANG_DEN', 'mo:xoai') === 'ok', 'ánh xạ lớp HA_TANG_DEN -> mô hình');
    kiem(await anhXaLop(p, 'MAI_NHA', 'nha:z') === 'ok', 'ánh xạ lớp MAI_NHA -> nhà cao theo cao độ 3DFACE');
    await p.click('#phai-than button:has-text("Nhập vào bản nháp")');
    await p.waitForTimeout(1500);
    const ops = await p.evaluate(() => window.__studio.ds().map((t) => [t.loai, t.mo ?? t.cao ?? null]));
    kiem(ops.filter(([l]) => l === 'them').length === 2, 'hai mô hình vào bản nháp từ hai INSERT', JSON.stringify(ops));
    const nha = ops.find(([l]) => l === 'them-nha');
    kiem(nha && Number(nha[1]) === 7.5, 'nhà cao 7,5 m = cao độ trung bình của 3DFACE (7+7+8+8)/4, không phải mặc định 6', JSON.stringify(nha));
    kiem(ops.length === 3, 'đúng 3 thao tác, không sinh đối tượng rác', String(ops.length));
  },
});
