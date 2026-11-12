/** Đợt 8 P5 - bầu trời + nước + mưa: pha trăng, trạng thái trời theo thời tiết, cầu vồng sau mưa, hạt mưa mềm, nước trong. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHU_KY_TRANG, DICH_TROI, GIAY_CAU_VONG, buocTroi, doCauVong, doSangNgay, phaTrang, phanSangTrang } from '../bau-troi';
import { nguonGame } from './nguon-game';

describe('trăng theo ngày thật', () => {
  it('pha: trăng mới 06/01/2000 = 0, sau nửa chu kỳ = tròn; luôn trong [0, 1)', () => {
    const goc = Date.UTC(2000, 0, 6, 18, 14);
    expect(phaTrang(goc)).toBeCloseTo(0, 5);
    expect(phaTrang(goc + (CHU_KY_TRANG / 2) * 86_400_000)).toBeCloseTo(0.5, 5);
    expect(phaTrang(goc - 86_400_000)).toBeGreaterThan(0.9);
    // Rằm tháng 9 âm lịch 2026: 25/10/2026 (trăng tròn ~ 26/10) - pha gần 0,5.
    expect(Math.abs(phaTrang(Date.UTC(2026, 9, 26, 4)) - 0.5)).toBeLessThan(0.06);
    expect(phanSangTrang(0)).toBeCloseTo(0);
    expect(phanSangTrang(0.5)).toBeCloseTo(1);
  });
});

describe('trời theo thời tiết', () => {
  it('trời quang có nhiều mây; nắng gắt ít mây, chói; mưa u ám', () => {
    expect(DICH_TROI.quang.may).toBeGreaterThan(0.35);
    expect(DICH_TROI['nang-gat'].choi).toBeGreaterThan(0.5);
    expect(DICH_TROI['nang-gat'].may).toBeLessThan(DICH_TROI.quang.may);
    expect(DICH_TROI.mua.may).toBe(1);
    expect(DICH_TROI.mua.mayToi).toBeGreaterThan(0.6);
  });
  it('làm mượt tại chỗ, không giật', () => {
    const s = { may: 0, lopMay: 0, mayToi: 0, duc: 0, choi: 0, cauVong: 0 };
    buocTroi(s, 'mua', 0, 0.1);
    expect(s.may).toBeGreaterThan(0);
    expect(s.may).toBeLessThan(0.1);
    for (let i = 0; i < 400; i += 1) buocTroi(s, 'mua', 0, 0.1);
    expect(s.may).toBeCloseTo(1, 2);
  });
  it('cầu vồng: chỉ ngay sau khi tạnh, mặt trời thấp-vừa, rồi tan', () => {
    expect(doCauVong(null, 'quang', 0.3)).toBe(0);
    expect(doCauVong(30, 'mua', 0.3)).toBe(0);
    expect(doCauVong(30, 'quang', 0.3)).toBeGreaterThan(0.9);
    expect(doCauVong(30, 'quang', 0.9)).toBe(0);
    expect(doCauVong(30, 'quang', -0.1)).toBe(0);
    expect(doCauVong(GIAY_CAU_VONG + 1, 'quang', 0.3)).toBe(0);
    expect(doCauVong(GIAY_CAU_VONG * 0.9, 'quang', 0.3)).toBeLessThan(doCauVong(30, 'quang', 0.3));
    expect(doSangNgay(-0.3)).toBe(0);
    expect(doSangNgay(0.5)).toBe(1);
  });
});

describe('shader + tích hợp', () => {
  it('vòm trời nạp trễ, có mây / sao lấp lánh / ngân hà / trăng có pha / cầu vồng / chói', () => {
    const v = readFileSync('src/the-gioi/vom-troi.ts', 'utf8');
    for (const k of ['float lap =', 'nganHa', 'uPhaTrang', 'uCauVong', 'uChoi', 'fbm(vec3(uvm']) expect(v).toContain(k);
    const m = nguonGame();
    expect(m).toContain("void import('./the-gioi/vom-troi')");
    expect(m).not.toMatch(/import \{[^}]*\} from '\.\/the-gioi\/vom-troi'/);
    expect(m).toContain('buocTroi(sTroi, tt, doCauVong(');
  });
  it('mưa: hạt shader mềm (không còn LineSegments sắc), nước văng là giọt tròn mềm', () => {
    const t = readFileSync('src/the-gioi/thoi-tiet.ts', 'utf8');
    expect(t).not.toContain('LineSegments');
    expect(t).toContain('exp(-(q.x * q.x) / (rong * rong))');
    expect(t).toContain('blending: THREE.AdditiveBlending');
  });
  it('nước: trong hơn khi nhìn xuống, phản chiếu màu trời hiện tại', () => {
    const g = readFileSync('src/the-gioi/gio-nuoc.ts', 'utf8');
    expect(g).toContain('opacity: 0.6');
    expect(g).toContain('datTroi(c) {');
    expect(nguonGame()).toContain('vlNuoc.datTroi(canh.fog.color);');
  });
});
