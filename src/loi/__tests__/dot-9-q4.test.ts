import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { mucSauDoDau, mucTheoGpu, nenTaiNgam, nenToanManHinh } from '../thiet-bi';
import { taoBoTuDong } from '../chat-luong';
import { nguonGame } from './nguon-game';

const main = nguonGame();

describe('Đợt 9 Q4 - Z26 tải ngầm', () => {
  it('Wi-Fi / mạng dây: tải; 4G, Tiết kiệm dữ liệu, tắt công tắc: không', () => {
    expect(nenTaiNgam({ type: 'wifi' }, true)).toBe(true);
    expect(nenTaiNgam({ type: 'ethernet' }, false)).toBe(true);
    expect(nenTaiNgam({ type: 'cellular', effectiveType: '4g' }, true)).toBe(false);
    expect(nenTaiNgam({ type: 'wifi', saveData: true }, true)).toBe(false);
    expect(nenTaiNgam({ type: 'wifi' }, false, true)).toBe(false);
  });
  it('không khai loại mạng: máy tính tải (trừ 2G), điện thoại (iPhone không có navigator.connection) không', () => {
    expect(nenTaiNgam(undefined, false)).toBe(true);
    expect(nenTaiNgam(undefined, true)).toBe(false);
    expect(nenTaiNgam({ effectiveType: '4g' }, false)).toBe(true);
    expect(nenTaiNgam({ effectiveType: '2g' }, false)).toBe(false);
    expect(nenTaiNgam({ effectiveType: '4g' }, true)).toBe(false);
  });
  it('main: công tắc + hẹn 20 giây + dừng khi đổi mạng', () => {
    expect(main).toContain("(await ql.tai(g, () => {}, () => !duocTaiNgam())) !== 'xong'");
    expect(main).toContain("Number(thamSo.get('tai-ngam-sau') ?? 20000)");
    expect(readFileSync('tham-quan.html', 'utf8')).toContain('id="tai-ngam" checked');
  });
});

describe('Đợt 9 Q4 - Z26 toàn màn hình + khóa ngang, đồ họa theo GPU, chống chớp', () => {
  it('chỉ nơi có khóa hướng (Android) + màn cảm ứng, chưa toàn màn hình, không phải kiosk', () => {
    const tb = { coKhoaHuong: true, choToanManHinh: true, camUng: true, dangToanManHinh: false };
    expect(nenToanManHinh(tb)).toBe(true);
    expect(nenToanManHinh({ ...tb, coKhoaHuong: false })).toBe(false);
    expect(nenToanManHinh({ ...tb, camUng: false })).toBe(false);
    expect(nenToanManHinh({ ...tb, dangToanManHinh: true })).toBe(false);
    expect(nenToanManHinh({ ...tb, kiosk: true })).toBe(false);
    expect(main).not.toContain("if (!vung.classList.contains('xoay')) return;\n    const huong = window.screen.orientation");
  });
  it('GPU yếu -> Thấp; GPU mạnh -> Cao (máy tính) / Vừa (điện thoại); không rõ -> giữ đoán theo lõi', () => {
    expect(mucTheoGpu('ANGLE (Intel, Intel(R) HD Graphics 520 Direct3D11)', 'vua', { diDong: false })).toBe('thap');
    expect(mucTheoGpu('Mali-T720', 'vua', { diDong: true })).toBe('thap');
    expect(mucTheoGpu('Google SwiftShader', 'cao', { diDong: false })).toBe('thap');
    expect(mucTheoGpu('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)', 'vua', { diDong: false, soLoi: 12, boNhoGb: 16 })).toBe('cao');
    expect(mucTheoGpu('Adreno (TM) 740', 'thap', { diDong: true, boNhoGb: 8 })).toBe('vua');
    expect(mucTheoGpu('Apple GPU', 'vua', { diDong: false, soLoi: 8, boNhoGb: 8 })).toBe('cao');
    expect(mucTheoGpu('Some New GPU 9000', 'vua', { diDong: false })).toBe('vua');
    expect(mucTheoGpu(null, 'thap', { diDong: true })).toBe('thap');
  });
  it('5 giây đầu: < 22 khung/giây hạ một bậc, < 12 về Thấp; bộ tự động tính tiếp từ mức mới', () => {
    expect(mucSauDoDau('cao', 18)).toBe('vua');
    expect(mucSauDoDau('cao', 8)).toBe('thap');
    expect(mucSauDoDau('vua', 40)).toBe(null);
    expect(mucSauDoDau('thap', 5)).toBe(null);
    const b = taoBoTuDong('cao');
    b.datMuc('vua');
    expect(b.muc()).toBe('vua');
    for (let i = 0; i < 3; i += 1) expect(b.ghi(10)).toBe(null);
    expect(b.ghi(10)).toBe('thap');
  });
  it('chống chớp: nền tối + color-scheme, vẽ lại ngay sau đổi cỡ, đổi bố cục theo hướng màn hình', () => {
    const css = readFileSync('src/tham-quan.css', 'utf8');
    expect(css).toContain('html { color-scheme: dark; }');
    expect(css).toContain('#canh { width: 100%; height: 100%; display: block; background: var(--nen); }');
    expect(main).toContain('if (daVeKhungDau) ve.render(canh, may);');
    expect(main).toContain("window.matchMedia('(orientation: portrait)').addEventListener('change', doiCo);");
  });
});
