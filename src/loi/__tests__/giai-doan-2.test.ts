/** Giai đoạn 2 - cấu hình nhân vật và ngày/đêm (phần thuần). */
import { describe, expect, it } from 'vitest';
import { KHOA_NHAN_VAT, MAC_DINH, MAU_AO, chuanHoa, docNhanVat, luuNhanVat } from '../nhan-vat';
import { anhSangLuc, chuGio, chuanGio, laBanNgay } from '../thoi-gian';

describe('cấu hình nhân vật', () => {
  it('dữ liệu rác / thiếu trường về mặc định; chiều cao bị kẹp 1,50 - 1,85', () => {
    expect(chuanHoa(null)).toEqual(MAC_DINH);
    expect(chuanHoa({ gioiTinh: 'robot', toc: 42, da: 99, trangPhuc: '<script>' })).toEqual(MAC_DINH);
    expect(chuanHoa({ cao: 3 }).cao).toBe(1.85);
    expect(chuanHoa({ cao: 0.2 }).cao).toBe(1.5);
    expect(chuanHoa({ gioiTinh: 'nu', trangPhuc: 'ao-dai', mauAo: MAU_AO.length - 1, toc: 'bui' }))
      .toMatchObject({ gioiTinh: 'nu', trangPhuc: 'ao-dai', mauAo: MAU_AO.length - 1, toc: 'bui' });
  });

  it('lưu rồi đọc lại đúng; chưa lưu trả null; kho hỏng không ném', () => {
    const kho = new Map<string, string>();
    const k = { getItem: (x: string) => kho.get(x) ?? null, setItem: (x: string, v: string) => { kho.set(x, v); } };
    expect(docNhanVat(k)).toBeNull();
    luuNhanVat(k, { ...MAC_DINH, gioiTinh: 'nu', trangPhuc: 'ao-ba-ba' });
    expect(docNhanVat(k)).toMatchObject({ gioiTinh: 'nu', trangPhuc: 'ao-ba-ba' });
    kho.set(KHOA_NHAN_VAT, '{hong');
    expect(docNhanVat(k)).toBeNull();
    expect(docNhanVat(null)).toBeNull();
    expect(() => luuNhanVat({ setItem: () => { throw new Error('đầy'); } }, MAC_DINH)).not.toThrow();
  });
});

describe('ngày / đêm', () => {
  it('trưa sáng hơn đêm; đêm không tối đen; mặt trời luôn ở trên đường chân trời của nguồn sáng', () => {
    const trua = anhSangLuc(12);
    const dem = anhSangLuc(1);
    expect(trua.cuongDoMatTroi).toBeGreaterThan(dem.cuongDoMatTroi * 3);
    expect(dem.cuongDoMoiTruong).toBeGreaterThan(0.2);
    for (const g of [0, 3, 6, 9, 12, 15, 18, 21, 23.9]) {
      const a = anhSangLuc(g);
      expect(a.huong[1]).toBeGreaterThan(0);
      expect(Math.hypot(...a.huong)).toBeCloseTo(1, 5);
      for (const m of [...a.troi, ...a.matTroi]) { expect(m).toBeGreaterThanOrEqual(0); expect(m).toBeLessThanOrEqual(1); }
    }
  });

  it('sáng mặt trời ở phía ĐÔNG, chiều ở phía TÂY; nội suy liên tục qua nửa đêm', () => {
    expect(anhSangLuc(7).huong[0]).toBeGreaterThan(0);
    expect(anhSangLuc(17).huong[0]).toBeLessThan(0);
    const a = anhSangLuc(23.99).troi;
    const b = anhSangLuc(0.01).troi;
    expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])).toBeLessThan(0.02);
  });

  it('chuẩn giờ và hiển thị', () => {
    expect(chuanGio(25)).toBe(1);
    expect(chuanGio(-1)).toBe(23);
    expect(chuGio(6.5)).toBe('06:30');
    expect(laBanNgay(12)).toBe(true);
    expect(laBanNgay(22)).toBe(false);
  });
});

import { readFileSync } from 'node:fs';
import { taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { CAC_LOAI, bam, doRung, sinhCay } from '../cay';

describe('cây tự sinh', () => {
  const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
  const bin = readFileSync('public/data/dia-hinh.bin');
  const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
  const vao = (rung: number, trongNuoc = false, trongXa = true) => ({ d, trongXa: () => trongXa, trongNuoc: () => trongNuoc, rung: () => rung });

  it('băm tất định, trải đều trong [0, 1)', () => {
    expect(bam(3, 7, 1)).toBe(bam(3, 7, 1));
    expect(bam(3, 7, 1)).not.toBe(bam(3, 7, 2));
    let tong = 0;
    for (let i = 0; i < 2000; i += 1) { const v = bam(i, i * 31, 5); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); tong += v; }
    expect(tong / 2000).toBeGreaterThan(0.42);
    expect(tong / 2000).toBeLessThan(0.58);
  });

  it('độ rừng: tán rừng tối xanh > 0; ruộng lúa sáng, nhà, mây, nước = 0', () => {
    expect(doRung(40, 80, 35)).toBeGreaterThan(0.4);
    expect(doRung(120, 200, 90)).toBe(0);
    expect(doRung(200, 200, 200)).toBe(0);
    expect(doRung(150, 110, 90)).toBe(0);
    expect(doRung(40, 60, 110)).toBe(0);
  });

  it('rừng kín thì nhiều cây, lặp lại y hệt; ngoài xã / trong hồ thì không có; cây đứng đúng mặt đất', () => {
    const a = sinhCay(vao(1), 100, 100, 164, 164);
    const b = sinhCay(vao(1), 100, 100, 164, 164);
    expect(a.length).toBeGreaterThan(1000);
    expect(a).toEqual(b);
    for (const c of a.slice(0, 50)) {
      expect(CAC_LOAI).toContain(c.loai);
      expect(c.tiLe).toBeGreaterThan(0.7);
      expect(c.x).toBeGreaterThanOrEqual(d.x0 + 100 * d.buoc);
      expect(c.x).toBeLessThan(d.x0 + 164 * d.buoc);
    }
    expect(sinhCay(vao(1, true), 100, 100, 164, 164)).toHaveLength(0);
    expect(sinhCay(vao(1, false, false), 100, 100, 164, 164)).toHaveLength(0);
  });

  it('không rừng: chỉ còn thốt nốt thưa trên đồng thấp', () => {
    const dong = sinhCay(vao(0), 400, 150, 464, 214);
    expect(dong.length).toBeGreaterThan(3);
    expect(dong.length).toBeLessThan(300);
    expect(new Set(dong.map((c) => c.loai))).toEqual(new Set(['thot-not']));
  });
});
