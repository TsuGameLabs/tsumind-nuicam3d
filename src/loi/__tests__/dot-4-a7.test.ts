/** Đợt 4, Phase A7: mưa chạm bề mặt, vũng nước, nắng gắt + mệt. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CU_CHI_MET, KIEU_TIA, NGUONG_MET, NGUONG_MO_HOI, buocPhoiNang, buocUot, cuChiMet, timVungNuoc } from '../thoi-tiet-loi';
import { taoDiaHinh } from '../dia-hinh';
import { TU_DIEN_EN } from '../tu-dien-en';
import { HOAT_ANH_DOT_4 } from '../nhan-vat-that';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8'));
const bin = readFileSync('public/data/dia-hinh.bin');
const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
const duong = JSON.parse(readFileSync('public/data/duong.json', 'utf8')).duong;

describe('mưa', () => {
  it('độ ướt: 60 giây mưa thì ướt hẳn, tạnh 120 giây thì khô', () => {
    let u = 0;
    for (let i = 0; i < 60; i += 1) u = buocUot(u, true, 1);
    expect(u).toBeCloseTo(1);
    for (let i = 0; i < 60; i += 1) u = buocUot(u, false, 1);
    expect(u).toBeCloseTo(0.5);
    for (let i = 0; i < 100; i += 1) u = buocUot(u, false, 1);
    expect(u).toBe(0);
  });
  it('tia văng theo bề mặt: mái / người tung tóe hơn đường; đất thấp nhất', () => {
    expect(KIEU_TIA.mai.so).toBeGreaterThan(KIEU_TIA.duong.so);
    expect(KIEU_TIA.nguoi.xa).toBeGreaterThan(KIEU_TIA.duong.xa);
    expect(KIEU_TIA.dat.cao).toBeLessThan(KIEU_TIA.duong.cao);
  });
  it('vũng nước trên dữ liệu thật: có cả chỗ trũng DEM lẫn lề đường, tất định, trong giới hạn', () => {
    const a = timVungNuoc(d, () => true, duong);
    const b = timVungNuoc(d, () => true, duong);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(100);
    expect(a.length).toBeLessThanOrEqual(700);
    expect(a.some((v) => v.r >= 1.6)).toBe(true); // chỗ trũng
    expect(a.some((v) => v.r < 1.6)).toBe(true); // lề đường
    expect(timVungNuoc(d, () => false, duong)).toEqual([]);
  });
});

describe('nắng gắt', () => {
  it('phơi nắng tăng theo giây, vào bóng giảm gấp ba, trần 120', () => {
    let g = 0;
    for (let i = 0; i < 30; i += 1) g = buocPhoiNang(g, true, false, 1);
    expect(g).toBe(30);
    expect(g).toBeGreaterThan(NGUONG_MO_HOI);
    g = buocPhoiNang(g, true, true, 5);
    expect(g).toBe(15);
    for (let i = 0; i < 300; i += 1) g = buocPhoiNang(g, true, false, 1);
    expect(g).toBe(120);
    expect(NGUONG_MET).toBeGreaterThan(NGUONG_MO_HOI);
  });
  it('cử chỉ mệt luân phiên: lau mồ hôi, thở dốc, nhìn quanh tìm bóng mát', () => {
    expect([0, 1, 2, 3].map(cuChiMet)).toEqual(['lau-mo-hoi', 'tho-doc', 'nhin-quanh', 'lau-mo-hoi']);
    expect(CU_CHI_MET).toContain(HOAT_ANH_DOT_4[0]);
  });
  it('thời tiết "Nắng gắt" có trong danh sách + bản dịch; tệp nhân vật có clip lau-mo-hoi', async () => {
    const { NHAN_THOI_TIET } = await import('../../the-gioi/thoi-tiet');
    expect(NHAN_THOI_TIET['nang-gat']).toBe('Nắng gắt');
    expect(TU_DIEN_EN['Nắng gắt']).toBeTruthy();
    for (const g of ['nu', 'nam']) expect(readFileSync(`tai-nguyen-goc/models/nhan-vat-${g}.glb`).includes('lau-mo-hoi')).toBe(true);
  });
});
