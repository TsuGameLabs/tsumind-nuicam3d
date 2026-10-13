/** Giai đoạn 3 - phương tiện và tham quan tự động (phần thuần) + tốc độ thật của phương tiện trên địa hình. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { HE_SO_TOC, hieuLuc, keTiep } from '../phuong-tien';
import type { Poi } from '../poi';
import { taoTour, xepTuyen } from '../tour';
import { taoVatLy } from '../vat-ly';

describe('phương tiện', () => {
  it('đổi vòng qua tám lựa chọn rồi về đi bộ (mở rộng 13/10: thêm xe điện, xe khách); đang bơi thì luôn là đi bộ', () => {
    expect(keTiep('di-bo')).toBe('xe-dap');
    expect(keTiep('xe-dap')).toBe('xe-dap-dien');
    expect(keTiep('xe-dap-dien')).toBe('xe-may');
    expect(keTiep('xe-may-dien')).toBe('o-to');
    expect(keTiep('xe-khach')).toBe('di-bo');
    expect(hieuLuc('xe-may', true)).toBe('di-bo');
    expect(hieuLuc('xe-may', false)).toBe('xe-may');
  });

  it('xe máy đi xa hơn đi bộ đúng theo hệ số (đo trên đồng bằng thật)', async () => {
    const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
    const bin = readFileSync('public/data/dia-hinh.bin');
    const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
    const di = async (heSo: number) => {
      const vl = await taoVatLy(d, { x: 3000, z: 0, cao: caoTai(d, 3000, 0) });
      for (let i = 0; i < 60; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
      const x0 = vl.viTri().x;
      for (let i = 0; i < 300; i += 1) vl.buoc(1 / 60, { x: 1, z: 0 }, false, false, heSo);
      return vl.viTri().x - x0;
    };
    const bo = await di(HE_SO_TOC['di-bo']);
    const may = await di(HE_SO_TOC['xe-may']);
    expect(bo).toBeGreaterThan(15);
    expect(may / bo).toBeGreaterThan(2.6);
    expect(may / bo).toBeLessThan(3.6);
  });
});

describe('tham quan tự động', () => {
  const p = (ma: string, x: number, z: number): Poi => ({ ma, ten: ma, loai: 'tham-quan', x, z, cao: 0, doCao: null });

  it('xếp tuyến theo điểm gần nhất kế tiếp, không bỏ sót, không lặp', () => {
    const tuyen = xepTuyen([p('xa', 900, 0), p('gan', 10, 0), p('giua', 400, 0)], { x: 0, z: 0 });
    expect(tuyen.map((t) => t.ma)).toEqual(['gan', 'giua', 'xa']);
    expect(xepTuyen([], { x: 0, z: 0 })).toEqual([]);
  });

  it('đồng hồ: điểm đầu ngay lập tức, mỗi điểm đủ số giây, hết tuyến thì báo hết', () => {
    const t = taoTour([p('a', 0, 0), p('b', 1, 0)], 5);
    expect((t.buoc(0.1) as Poi).ma).toBe('a');
    expect(t.viTri()).toEqual({ so: 1, tong: 2 });
    expect(t.buoc(2)).toBeNull();
    expect(t.buoc(2)).toBeNull();
    expect((t.buoc(1.1) as Poi).ma).toBe('b');
    expect(t.buoc(4)).toBeNull();
    expect(t.buoc(1.5)).toBe('het');
  });
});
