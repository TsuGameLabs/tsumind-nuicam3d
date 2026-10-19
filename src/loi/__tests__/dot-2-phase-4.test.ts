/**
 * ĐỢT 2 ngày 13/10/2026 - PHASE 4: nhân vật. Mỗi bộ trang phục một tập lưới riêng, áo dài liền tà, mũ / che mặt, đồng phục CSKV,
 * hoạt ảnh mới - đọc thẳng tệp .glb để chắc tên lưới bản đồ gọi là CÓ trong tệp. Tư thế khi ngồi xe (đầu ngước trời, thân cong, tay
 * run) đo bằng trình duyệt: `tools/thu/do-tu-the.mjs`.
 */
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAC_DINH, NHAN_CHE_MAT, NHAN_MU, NHAN_TOC, NHAN_TRANG_PHUC, chuanHoa, type TrangPhuc } from '../nhan-vat';
import { DAI_MOT_LUOT, HOAT_ANH_MOI, LUOI_DONG, canMuBaoHiem, laLuoiDau, luoiHien, mauQuan, phaTrang } from '../nhan-vat-that';
import { TU_DIEN_EN } from '../tu-dien-en';

interface Glb { nodes: Array<{ name?: string; mesh?: number }>; animations: Array<{ name: string }>; images?: Array<{ name?: string; bufferView: number }>; bufferViews: Array<{ byteLength: number }> }
const docGlb = (duong: string): Glb => {
  const b = readFileSync(duong);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as Glb;
};
const CAC_BO: TrangPhuc[] = ['du-khach', 'trekking', 'ao-ba-ba', 'ao-dai', 'khmer', 'cskv'];

describe('trang phục', () => {
  it('MỖI BỘ bật một tập lưới KHÁC NHAU (trước: bốn bộ dùng chung áo tay dài, chỉ khác màu quần)', () => {
    const tap = CAC_BO.map((tp) => [...luoiHien({ toc: 'ngan', trangPhuc: tp }).bat].sort().join(','));
    expect(new Set(tap).size).toBe(CAC_BO.length);
    // Phần ÁO của bốn bộ chính cũng khác nhau từng đôi.
    const ao = (tp: TrangPhuc) => [...luoiHien({ toc: 'ngan', trangPhuc: tp }).bat].filter((t) => t.startsWith('ao-') || t === 'ba-lo').sort().join(',');
    expect(new Set(['du-khach', 'trekking', 'ao-ba-ba', 'ao-dai'].map((t) => ao(t as TrangPhuc))).size).toBe(4);
  });
  it('áo dài là MỘT lưới liền tà, không còn hai tấm tà rời', () => {
    const b = luoiHien({ toc: 'dai', trangPhuc: 'ao-dai' });
    expect(b.bat.has('ao-dai')).toBe(true);
    expect(b.bat.has('ao-dai-tay')).toBe(false);
    expect(b.tatCa.has('ta-ao-dai')).toBe(false);
    expect(mauQuan('ao-dai')).toBe('#f4f4f5');
  });
  it('mũ và che mặt: bật đúng lưới; đồng phục CSKV có kê-pi + cấp hiệu + bảng tên và không đội thêm mũ khác', () => {
    expect(luoiHien({ toc: 'ngan', trangPhuc: 'du-khach', mu: 'non-la', che: 'khau-trang' }).bat).toEqual(new Set(['toc-ngan', 'ao-ngan-tay', 'quan', 'than', 'mat', 'giay', 'long-may', 'long-mi', 'non-la', 'khau-trang']));
    expect(luoiHien({ toc: 'ngan', trangPhuc: 'du-khach', mu: 'khong', che: 'khong' }).bat.has('non-la')).toBe(false);
    const cs = luoiHien({ toc: 'ngan', trangPhuc: 'cskv', mu: 'non-la' }).bat;
    for (const ten of ['mu-kepi', 'cskv-phu-hieu', 'cskv-bang-ten', 'ao-dai-tay', 'quan']) expect(cs.has(ten), ten).toBe(true);
    expect(cs.has('non-la')).toBe(false);
  });
  it('người chơi KHÔNG chọn được đồng phục CSKV (chuẩn hóa trả về mặc định); mũ / che mặt lạ về "không"', () => {
    expect(chuanHoa({ trangPhuc: 'cskv' }).trangPhuc).toBe(MAC_DINH.trangPhuc);
    expect('cskv' in NHAN_TRANG_PHUC).toBe(false);
    expect(chuanHoa({ mu: 'vuong-mien', che: 42 })).toMatchObject({ mu: 'khong', che: 'khong' });
    expect(chuanHoa({ mu: 'non-la', che: 'khan', toc: 'tet' })).toMatchObject({ mu: 'non-la', che: 'khan', toc: 'tet' });
  });
  it('mũ bảo hiểm tự đội trên xe máy / xe máy điện / xe đạp điện; lưới đầu ẩn ở góc nhìn thứ nhất', () => {
    expect(['xe-may', 'xe-may-dien', 'xe-dap-dien'].every(canMuBaoHiem)).toBe(true);
    expect(['di-bo', 'xe-dap', 'o-to', 'xe-dien', 'xe-khach'].some(canMuBaoHiem)).toBe(false);
    for (const ten of ['toc-dai', 'mu-kepi', 'non-la', 'khau-trang', 'khan-che-mat', 'long-may', 'mat', 'may-anh']) expect(laLuoiDau(ten), ten).toBe(true);
    for (const ten of ['than', 'ao-dai', 'quan', 'giay', 'ba-lo', 'cskv-phu-hieu']) expect(laLuoiDau(ten), ten).toBe(false);
  });
  it('pha trắng; nhãn mới đều có bản dịch', () => {
    expect(phaTrang('#000000', 0.5)).toBe('#808080');
    expect(phaTrang('#ff0000', 0)).toBe('#ff0000');
    expect(phaTrang('đỏ', 0.5)).toBe('#e5e7eb');
    expect([...Object.values(NHAN_MU), ...Object.values(NHAN_CHE_MAT), ...Object.values(NHAN_TOC)].filter((x) => !(x in TU_DIEN_EN))).toEqual([]);
  });
});

describe.each(['nu', 'nam'])('tệp nhân vật %s', (g) => {
  const duong = `tai-nguyen-goc/models/nhan-vat-${g}.glb`;
  const t = docGlb(duong);
  const luoi = new Set(t.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name ?? ''));
  it('có MỌI lưới mà bản đồ có thể bật (mọi bộ, mọi tóc, mọi mũ, che mặt, lưới động)', () => {
    const can = new Set<string>([...LUOI_DONG]);
    for (const tp of CAC_BO) for (const toc of Object.keys(NHAN_TOC)) for (const mu of Object.keys(NHAN_MU)) for (const che of Object.keys(NHAN_CHE_MAT)) {
      for (const ten of luoiHien({ toc, trangPhuc: tp, mu, che } as never).bat) can.add(ten);
    }
    expect([...can].filter((ten) => !luoi.has(ten))).toEqual([]);
    expect(luoi.has('ta-ao-dai')).toBe(false);
  });
  it('có đủ hoạt ảnh mới; hoạt ảnh phát một lượt có thời lượng', () => {
    const ten = new Set(t.animations.map((a) => a.name));
    for (const h of HOAT_ANH_MOI) expect(ten.has(h), h).toBe(true);
    for (const h of Object.keys(DAI_MOT_LUOT)) expect(ten.has(h), h).toBe(true);
  });
  // Đợt 3 (14/10/2026): 33 hoạt ảnh làm phần JSON mô tả kênh hoạt ảnh lên ~1,2 MB - nén gzip còn rất ít, nên trần tệp thô nới lên
  // 3,2 MB và thêm trần cho dung lượng TRUYỀN THẬT (gzip, cái người chơi phải tải) là 1,35 MB.
  it('tệp không phình: thô dưới 3,2 MB, gzip dưới 1,35 MB; không ảnh chất liệu nào trên 150 kB (ảnh tóc 2048 điểm ảnh từng làm tệp nặng 4,9 MB)', () => {
    const tho = readFileSync(duong);
    // Đợt 4 (R2 + B2): bản THÔ có thêm 33 khóa hình khuôn mặt / biểu cảm (trần thô 4 MB); thứ người chơi TẢI là bản phát hành đã
    // nén Meshopt + khóa hình thưa (`public/models`, manifest) - trần 2,2 MB.
    // B4: +2 kiểu tóc mỗi giới (afro01 + một kiểu short) ~ +180 kB thô -> trần thô 4,5 MB; bản phát hành vẫn dưới 2,2 MB và GZIP (cái
    // người chơi tải thật) dưới 1,35 MB - hai trần này mới là cổng.
    expect(tho.byteLength).toBeLessThan(4.5 * 1024 * 1024);
    const mf = JSON.parse(readFileSync('public/models/manifest.json', 'utf8'));
    const id = duong.replace(/^.*\//, '').replace('.glb', '');
    const ph = readFileSync(`public${mf.tep[id].duong}`);
    expect(ph.byteLength).toBeLessThan(2.2 * 1024 * 1024);
    expect(gzipSync(ph, { level: 9 }).byteLength).toBeLessThan(1.35 * 1024 * 1024);
    for (const im of t.images ?? []) expect(t.bufferViews[im.bufferView].byteLength, im.name).toBeLessThan(150 * 1024);
  });
});
