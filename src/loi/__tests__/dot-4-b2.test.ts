/** Đợt 4, Phase B2: khóa hình khuôn mặt + biểu cảm + chớp mắt trong tệp nhân vật; trọng số từ hồ sơ; thần thái. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { KENH_MAT, NHAN_BIEU_CAM, type BieuCam } from '../nhan-vat-v2';

const tenKhoa = (p: string) => {
  const b = readFileSync(p);
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  return Object.fromEntries(j.meshes.filter((m: { extras?: { targetNames?: string[] } }) => m.extras?.targetNames).map((m: { name: string; extras: { targetNames: string[] } }) => [m.name, m.extras.targetNames]));
};

describe('tệp nhân vật (bản thô)', () => {
  for (const g of ['nu', 'nam']) {
    it(`${g}: thân có đủ 22 khóa khuôn mặt + 10 biểu cảm + chớp mắt; lông mày / lông mi có khóa`, () => {
      const k = tenKhoa(`tai-nguyen-goc/models/nhan-vat-${g}.glb`);
      const than = k.base as string[];
      for (const kenh of KENH_MAT) { expect(than, kenh).toContain(`mat-${kenh}+`); expect(than).toContain(`mat-${kenh}-`); }
      for (const bc of Object.keys(NHAN_BIEU_CAM).filter((b) => b !== 'binh-thuong')) expect(than, bc).toContain(`bc-${bc}`);
      expect(than).toContain('chop-mat');
      const phu = Object.entries(k).filter(([n]) => n !== 'base');
      expect(phu.length).toBeGreaterThanOrEqual(2);
      for (const [, ds] of phu) expect((ds as string[]).length).toBeGreaterThan(5);
    });
  }
});

describe('trọng số khóa + thần thái', async () => {
  // Mô-đun three.js chạy được trong Node khi chỉ gọi hàm thuần.
  const { trongSoKhoa, THAN_THAI } = await import('../../the-gioi/mo-hinh');
  it('kênh dương -> khóa +, âm -> khóa -, 0 -> không khóa; biểu cảm bình thường không có khóa', () => {
    const ts = trongSoKhoa({ mat: { ...Object.fromEntries(KENH_MAT.map((k) => [k, 0])), matTo: 0.6, cam: -0.4 } as never, bieuCam: 'binh-thuong' });
    expect(ts).toEqual({ 'mat-matTo+': 0.6, 'mat-cam-': 0.4 });
    expect(trongSoKhoa({ bieuCam: 'vui-ve' })).toEqual({ 'bc-vui-ve': 1 });
  });
  it('mọi biểu cảm có tư thế đầu (thần thái) trong giới hạn nhỏ; cao quý ngẩng, buồn cúi', () => {
    for (const bc of Object.keys(NHAN_BIEU_CAM) as BieuCam[]) for (const v of THAN_THAI[bc]) expect(Math.abs(v)).toBeLessThanOrEqual(0.2);
    expect(THAN_THAI['cao-quy'][0]).toBeGreaterThan(0);
    expect(THAN_THAI.buon[0]).toBeLessThan(0);
  });
});
