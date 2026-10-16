/**
 * STUDIO CLI (đợt 4, Phase D4) - cổng cho AGENT dựng cảnh ở terminal. Không cần máy chủ, không cần đăng nhập.
 *
 *   npx vite-node tools/studio-cli/main.ts -- kiem   --de-xuat de-xuat.json [--nhap nhap.json] [--ra nhap-moi.json] [--tran 200000]
 *   npx vite-node tools/studio-cli/main.ts -- vung   --nhap nhap.json            (liệt kê vùng đã khoanh - đầu vào cho agent)
 *
 * `kiem`: đề xuất (mảng thao tác WorldPatch, hoặc { thaoTac: [...] }) -> kiểm lược đồ + thư viện mô hình + ngân sách tam giác + không
 * đè đường / nhà (`src/loi/vung-the-gioi.ts`). In từng lỗi; có `--ra` thì ghi bản nháp MỚI = nháp cũ + phần được nhận (người duyệt
 * mở bằng studio: ô "Nhập đề xuất", hoặc dán vào localStorage). Thoát 1 nếu có lỗi -> agent biết phải sửa.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chuanBiDuong, taoChiMucDuong } from '../../src/loi/mat-duong';
import { diTruPatch, type ThaoTac } from '../../src/loi/the-gioi-patch';
import { kiemDeXuat } from '../../src/loi/vung-the-gioi';
import { xuatPatch } from '../../src/studio/trinh-sua';

const ts = process.argv.slice(2).filter((x) => x !== '--');
const lenh = ts[0];
const lay = (k: string) => { const i = ts.indexOf(`--${k}`); return i >= 0 ? ts[i + 1] : undefined; };
const docJson = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

const nhapCu: ThaoTac[] = (() => {
  const p = lay('nhap');
  if (!p) return [];
  const r = diTruPatch(docJson(p));
  if (!r) { console.error(`Bản nháp ${p} không đọc được.`); process.exit(2); }
  return Object.values(r.patch.o).flat();
})();

if (lenh === 'vung') {
  for (const t of nhapCu) if (t.loai === 'vung') console.log(JSON.stringify({ id: t.id, kieu: t.kieu, soDinh: t.vong.length, vong: t.vong }));
  process.exit(0);
}
if (lenh !== 'kiem') { console.error('Lệnh: kiem | vung (xem đầu tệp).'); process.exit(2); }

const deXuat = lay('de-xuat');
if (!deXuat) { console.error('Thiếu --de-xuat <tệp>.'); process.exit(2); }
const duong = chuanBiDuong(docJson('public/data/duong.json').duong, new Set());
const chiMuc = taoChiMucDuong(duong);
const mf = docJson('public/models/manifest.json').tep as Record<string, { tamGiac: number }>;
const kq = kiemDeXuat(docJson(deXuat), {
  moHinh: Object.fromEntries(Object.entries(mf).filter(([k]) => !k.startsWith('nhan-vat')).map(([k, v]) => [k, v.tamGiac])),
  trenDuong: (x, z, le) => chiMuc.tren(x, z, le),
  nha: docJson('public/data/nha.json').nha,
  tranTamGiac: Number(lay('tran') ?? 200000),
}, nhapCu);
for (const l of kq.loi) console.log(`LỖI  ${l}`);
console.log(`NHẬN ${kq.nhan.length} thao tác, ${kq.tamGiac.toLocaleString('vi-VN')} tam giác mô hình thêm.`);
const ra = lay('ra');
if (ra) {
  writeFileSync(ra, `${JSON.stringify(xuatPatch([...nhapCu, ...kq.nhan]).patch, null, 1)}\n`);
  console.log(`Đã ghi bản nháp mới: ${ra}`);
}
process.exit(kq.loi.length ? 1 : 0);
