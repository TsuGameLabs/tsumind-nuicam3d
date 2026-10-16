/** Đợt 4, Phase B3: áo / quần / giày dép tách slot -> lưới; hoa văn. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { AO_LUOI, GIAY_LUOI, QUAN_LUOI, luoiHien } from '../nhan-vat-that';
import { chuanHoaV2 } from '../nhan-vat-v2';

describe('slot -> lưới', () => {
  it('theo bộ: y như cũ (du khách = áo ngắn tay + quần)', () => {
    const h = luoiHien(chuanHoaV2({ trangPhuc: 'du-khach', toc: 'ngan' }));
    expect(h.bat.has('ao-ngan-tay') && h.bat.has('quan')).toBe(true);
  });
  it('áo polo + quần đùi thay phần áo / quần của bộ, không chồng hai áo', () => {
    const h = luoiHien(chuanHoaV2({ trangPhuc: 'trekking', ao: 'polo', quan: 'dui', toc: 'ngan' }));
    expect(h.bat.has('ao-polo')).toBe(true);
    expect(h.bat.has('ao-dai-tay')).toBe(false);
    expect(h.bat.has('quan-dui')).toBe(true);
    expect(h.bat.has('quan')).toBe(false);
    expect(h.bat.has('ba-lo')).toBe(true); // phụ kiện của bộ vẫn giữ
  });
  it('váy liền: chân váy + áo ngắn tay; dép: đế dép + giày (tô màu da)', () => {
    const h = luoiHien(chuanHoaV2({ gioiTinh: 'nu', trangPhuc: 'du-khach', quan: 'vay', giay: 'dep-to-ong', toc: 'dai' }));
    expect(h.bat.has('xa-rong') && h.bat.has('de-dep') && h.bat.has('giay')).toBe(true);
    expect(GIAY_LUOI['dep-to-ong'].chanTran).toBe(true);
    expect(GIAY_LUOI['giay-da'].chanTran).toBe(false);
  });
  it('mọi lưới slot đều nằm trong `tatCa` (không thì lưới không chọn vẫn HIỆN chồng lên)', () => {
    const t = luoiHien(chuanHoaV2({})).tatCa;
    for (const l of [...Object.values(AO_LUOI), ...Object.values(QUAN_LUOI).flat(), 'de-dep', 'de-guoc']) expect(t.has(l), l).toBe(true);
  });
  it('tệp thô có đủ lưới mới (hợp đồng tên với Blender)', () => {
    for (const g of ['nu', 'nam']) {
      const b = readFileSync(`tai-nguyen-goc/models/nhan-vat-${g}.glb`);
      const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
      const nut = new Set(j.nodes.map((n: { name: string }) => n.name));
      for (const l of ['ao-polo', 'ao-so-mi', 'ao-croptop', 'ao-khoac', 'quan-dui', 'quan-lung', 'quan-boi', 'de-dep', 'de-guoc']) expect(nut.has(l), `${g}: ${l}`).toBe(true);
    }
  });
  it('shader hoa văn: đủ 6 kiểu, theo toạ độ tư thế nghỉ', () => {
    const m = readFileSync('src/the-gioi/mo-hinh.ts', 'utf8');
    expect(m).toContain('vPosNghi = position;');
    for (const i of [1, 2, 3, 4, 5, 6]) expect(m).toContain(`uKieuHv == ${i}`);
  });
});
