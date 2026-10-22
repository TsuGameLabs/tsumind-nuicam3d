import { describe, expect, it } from 'vitest';
import { BAC_PHAN_GIAI, THAM_SO, taoBoThichUng, tiLeDiemAnhThat } from '../chat-luong';
import { boKhung, cheDoPin, giamHieuUngMacDinh, nenTaiLaiSauMat, phanHang } from '../thiet-bi';

const ghiN = (b: ReturnType<typeof taoBoThichUng>, fps: number, n: number) => {
  const ra = [];
  for (let i = 0; i < n; i += 1) { const d = b.ghi(fps); if (d) ra.push(d); }
  return ra;
};

describe('O2 - tỉ lệ điểm ảnh theo bảng 2.8', () => {
  it('Thấp 0,75 - Vừa 1 - Cao min(DPR, 2); bậc nhân thêm, sàn 0,5', () => {
    expect(tiLeDiemAnhThat(3, 'thap')).toBe(0.75);
    expect(tiLeDiemAnhThat(3, 'vua')).toBe(1);
    expect(tiLeDiemAnhThat(3, 'cao')).toBe(2);
    expect(tiLeDiemAnhThat(1.25, 'cao')).toBe(1.25);
    expect(tiLeDiemAnhThat(2, 'vua', 0.7)).toBe(0.7);
    expect(tiLeDiemAnhThat(1, 'thap', 0.5)).toBe(0.5);
    expect(tiLeDiemAnhThat(Number.NaN, 'cao')).toBe(1);
  });
  it('mật độ cây 35 / 70 / 100 %', () => {
    expect([THAM_SO.thap.matDoCay, THAM_SO.vua.matDoCay, THAM_SO.cao.matDoCay]).toEqual([0.35, 0.7, 1]);
  });
});

describe('O2 - bộ thích ứng', () => {
  it('chậm: hạ PHÂN GIẢI trước, hết bậc mới hạ MỨC, Thấp đáy thì đứng', () => {
    const b = taoBoThichUng('cao');
    const doi = ghiN(b, 20, 60).map((d) => d.lyDo);
    expect(doi).toEqual(['ha-phan-giai', 'ha-phan-giai', 'ha-muc', 'ha-phan-giai', 'ha-phan-giai', 'ha-muc', 'ha-phan-giai', 'ha-phan-giai']);
    expect(b.trangThai()).toEqual({ muc: 'thap', heSo: BAC_PHAN_GIAI.at(-1) });
  });
  it('một giây giật lẻ không hạ (trung bình 3 giây)', () => {
    const b = taoBoThichUng('vua');
    expect(ghiN(b, 60, 5)).toEqual([]);
    expect(b.ghi(5)).toBeNull();
    expect(ghiN(b, 60, 5)).toEqual([]);
  });
  it('dư lâu: nâng bậc rồi nâng mức, không quá trần hạng máy', () => {
    const b = taoBoThichUng('thap', 'vua');
    expect(b.ghi(60)).toBeNull();
    const doi = ghiN(b, 60, 200);
    expect(doi.map((d) => d.lyDo)).toEqual(['nang-muc', 'nang-phan-giai', 'nang-phan-giai']);
    expect(b.trangThai()).toEqual({ muc: 'vua', heSo: 1 });
  });
  it('không dao động: nâng mức rồi tụt ngay thì cấm mức đó', () => {
    const b = taoBoThichUng('vua', 'cao');
    ghiN(b, 60, 25); // lên Cao (bậc thấp nhất)
    expect(b.trangThai().muc).toBe('cao');
    ghiN(b, 30, 4); // không giữ nổi -> về Vừa, cấm Cao
    expect(b.trangThai().muc).toBe('vua');
    expect(b.tran()).toBe('vua');
    expect(ghiN(b, 60, 300).filter((d) => d.lyDo === 'nang-muc')).toEqual([]);
  });
  it('nâng bậc rồi tụt ngay: lần chờ nâng sau dài gấp đôi', () => {
    const b = taoBoThichUng('vua');
    ghiN(b, 20, 9); // hạ 2 bậc (3 giây cửa sổ + 3 giây nghỉ mỗi lần)
    expect(b.trangThai().heSo).toBe(0.7);
    let n = 0;
    while (b.ghi(60)?.lyDo !== 'nang-phan-giai') n += 1;
    expect(n).toBeLessThanOrEqual(12);
    ghiN(b, 20, 6); // tụt lại
    n = 0;
    while (b.ghi(60)?.lyDo !== 'nang-phan-giai') n += 1;
    expect(n).toBeGreaterThanOrEqual(16);
  });
  it('khóa 30 khung (pin yếu): ngưỡng co theo, không đòi 50 và không nâng', () => {
    const b = taoBoThichUng('cao');
    b.datTranFps(30);
    expect(ghiN(b, 29, 30)).toEqual([]);
    expect(ghiN(b, 20, 6).length).toBeGreaterThan(0);
  });
  it('mất ngữ cảnh: Thấp + trần Thấp; đặt trần thấp hơn thì hạ ngay', () => {
    const b = taoBoThichUng('cao');
    expect(b.datTran('vua')).toMatchObject({ muc: 'vua', lyDo: 'ha-muc' });
    expect(b.datTran('cao')).toBeNull();
    expect(b.matNguCanh()).toMatchObject({ muc: 'thap', heSo: 1, lyDo: 'mat-ngu-canh' });
    expect(ghiN(b, 60, 200)).toEqual([]);
    expect(b.datMuc('cao').muc).toBe('thap');
  });
});

describe('O2 - phân hạng máy, pin, giảm hiệu ứng', () => {
  it('GPU + DPR + mạng + WebGL2', () => {
    expect(phanHang({ diDong: false, webgl2: false }, 'cao')).toMatchObject({ muc: 'thap', tran: 'thap' });
    expect(phanHang({ diDong: false, gpu: 'ANGLE (NVIDIA GeForce RTX 3060)', soLoi: 12, boNhoGb: 16 }, 'vua')).toMatchObject({ muc: 'cao', tran: 'cao' });
    expect(phanHang({ diDong: true, gpu: 'Adreno (TM) 740', boNhoGb: 4, dpr: 3 }, 'thap')).toMatchObject({ muc: 'thap' });
    expect(phanHang({ diDong: true, gpu: 'Adreno (TM) 740', boNhoGb: 8, dpr: 3 }, 'thap')).toMatchObject({ muc: 'vua' });
    expect(phanHang({ diDong: false, soLoi: 12, boNhoGb: 16, mang: { saveData: true } }, 'cao')).toMatchObject({ muc: 'vua', tran: 'vua' });
    expect(phanHang({ diDong: false, gpu: 'SwiftShader' }, 'cao').muc).toBe('thap');
  });
  it('pin <= 20 % không sạc: khóa 30 + trần Vừa; không khai thì thôi', () => {
    expect(cheDoPin({ charging: false, level: 0.15 })).toEqual({ khoaFps: 30, tran: 'vua' });
    expect(cheDoPin({ charging: true, level: 0.1 })).toBeNull();
    expect(cheDoPin({ charging: false, level: 0.5 })).toBeNull();
    expect(cheDoPin(null)).toBeNull();
  });
  it('bỏ khung khi khóa', () => {
    expect(boKhung(1010, 1000, 30)).toBe(true);
    expect(boKhung(1032, 1000, 30)).toBe(false);
    expect(boKhung(1001, 1000, 0)).toBe(false);
    expect(boKhung(1001, -1, 30)).toBe(false);
  });
  it('giảm hiệu ứng theo hệ thống khi chưa chọn tay; mời tải lại sau 3 lần mất', () => {
    expect(giamHieuUngMacDinh(null, true)).toBe(true);
    expect(giamHieuUngMacDinh('0', true)).toBe(false);
    expect(giamHieuUngMacDinh('1', false)).toBe(true);
    expect(nenTaiLaiSauMat(1, 2)).toBe(false);
    expect(nenTaiLaiSauMat(3, 0)).toBe(true);
    expect(nenTaiLaiSauMat(1, 11)).toBe(true);
  });
});

describe('O2 - thưa cây đều', async () => {
  const { soCayTheoMatDo, xepThua } = await import('../cay');
  it('thứ tự băm tất định, nửa đầu phủ đều cả hai nửa ô', () => {
    const ds = Array.from({ length: 400 }, (_, i) => ({ x: (i % 20) * 7, z: Math.floor(i / 20) * 7 }));
    const a = xepThua(ds);
    expect(xepThua(ds)).toEqual(a);
    expect(a).toHaveLength(400);
    const dau = a.slice(0, soCayTheoMatDo(400, 0.35));
    expect(dau).toHaveLength(140);
    const trai = dau.filter((c) => c.x < 70).length;
    expect(trai).toBeGreaterThan(50);
    expect(trai).toBeLessThan(90);
  });
  it('số cây theo mật độ', () => {
    expect(soCayTheoMatDo(10, 1)).toBe(10);
    expect(soCayTheoMatDo(10, 0.7)).toBe(7);
    expect(soCayTheoMatDo(1, 0.35)).toBe(1);
    expect(soCayTheoMatDo(10, 0)).toBe(0);
    expect(soCayTheoMatDo(10, 2)).toBe(10);
  });
});
