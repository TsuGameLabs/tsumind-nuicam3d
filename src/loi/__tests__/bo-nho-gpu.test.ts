import { describe, expect, it } from 'vitest';
import { byteKetCau, byteKhungVe, bytePxTheoDinhDang, doiChieuKpi, giayTaiMang, HO_SO_MANG, uocBoNhoGpu } from '../bo-nho-gpu';

describe('ước bộ nhớ GPU', () => {
  it('kết cấu RGBA8: rộng x cao x 4, mipmap thêm 1/3, cube x6', () => {
    expect(byteKetCau({ rong: 1024, cao: 1024 })).toBe(4 * 1048576);
    expect(byteKetCau({ rong: 1024, cao: 1024, mipmap: true })).toBe(Math.round((16 * 1048576) / 3));
    expect(byteKetCau({ rong: 256, cao: 256, lop: 6 })).toBe(256 * 256 * 4 * 6);
    expect(byteKetCau({ rong: 0, cao: 512 })).toBe(0);
    expect(byteKetCau({ rong: Number.NaN, cao: 512 })).toBe(0);
  });
  it('khung vẽ: trước + sau + độ sâu; MSAA cộng bộ đệm đa mẫu', () => {
    expect(byteKhungVe({ rong: 100, cao: 100 })).toBe(100 * 100 * 12);
    expect(byteKhungVe({ rong: 100, cao: 100, mau: 1 })).toBe(100 * 100 * 12);
    expect(byteKhungVe({ rong: 100, cao: 100, mau: 4 })).toBe(100 * 100 * 12 + 100 * 100 * 4 * 8);
  });
  it('cộng đủ bốn phần, bỏ số âm', () => {
    const r = uocBoNhoGpu({ boDem: [1000, -5, 24], ketCau: [{ rong: 2, cao: 2 }], bong: [{ rong: 2048, cao: 2048 }], khungVe: { rong: 10, cao: 10 } });
    expect(r).toEqual({ boDem: 1024, ketCau: 16, bong: 2048 * 2048 * 4, khungVe: 1200, tong: 1024 + 16 + 2048 * 2048 * 4 + 1200 });
  });
  it('byte / điểm ảnh theo hằng three.js', () => {
    expect(bytePxTheoDinhDang(1023, 1009)).toBe(4); // RGBA8
    expect(bytePxTheoDinhDang(1023, 1016)).toBe(8); // RGBA16F
    expect(bytePxTheoDinhDang(1028, 1015)).toBe(4); // R32F
    expect(bytePxTheoDinhDang(1030, 1009)).toBe(2); // RG8
    expect(bytePxTheoDinhDang(33776, 1009)).toBe(0.5); // BC1
    expect(bytePxTheoDinhDang(37808, 1009)).toBe(1); // ASTC 4x4
  });
});

describe('đối chiếu KPI', () => {
  it('trần (<=) và sàn FPS (>=), bỏ chỉ tiêu không đo', () => {
    const r = doiChieuKpi('thap', { luotVe: 120, tamGiac: 100_000, fps: 20, gpuMB: Number.NaN });
    const theo = Object.fromEntries(r.map((x) => [x.chiTieu, x]));
    expect(Object.keys(theo).sort()).toEqual(['fps', 'luotVe', 'tamGiac']);
    expect(theo.luotVe).toMatchObject({ dat: false, tran: 100, tiLe: 1.2 });
    expect(theo.tamGiac.dat).toBe(true);
    expect(theo.fps).toMatchObject({ dat: false, tiLe: 1.5 });
    expect(doiChieuKpi('cao', { fps: 60 })[0].dat).toBe(true);
  });
  it('thời gian mạng: vòng khứ hồi + byte / băng thông', () => {
    expect(giayTaiMang(9e6 / 8, HO_SO_MANG['4g'], 0)).toBe(1);
    expect(giayTaiMang(0, HO_SO_MANG['4g'])).toBe(0.68);
  });
});
