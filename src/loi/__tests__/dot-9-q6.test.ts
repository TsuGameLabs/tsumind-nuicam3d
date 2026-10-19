import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHO_DUNG_LAI, DAI_DUNG_LAI, GOC_CONG_TOI_DA, daDungLai, gocCong, heSoTocSauVa, kieuDo, lichDungLai, loaiCuaMa, tuTheThung, xeCongNhan, type TuTheVat, type VatDo } from '../pha-huy';
import { lechNgang, taoBoPhatHien, LOI_NHAC } from '../vi-pham';
import { taoLuoiVatCan } from '../ne-vat-can';
import { diTruPatch } from '../the-gioi-patch';

const tt = (): TuTheVat => ({ dx: 0, dz: 0, y: 0, lat: 0, quay: 0, an: false });
const vat = (loai: VatDo['loai'], toc: number): VatDo => ({ ma: `${loai}:3`, loai, kieu: kieuDo(loai, toc), x0: 0, z0: 0, vx: toc, vz: 0, t0: 100 });

describe('Đợt 9 Q6 - Z24 va chạm phá hủy', () => {
  it('thùng rác: chậm xê dịch, nhanh văng, rất nhanh vỡ; cột: đủ mạnh mới cong; xe chỉ chậm lại khi tông thùng', () => {
    expect([kieuDo('thung', 1), kieuDo('thung', 6), kieuDo('thung', 15)]).toEqual(['xe-dich', 'van', 'vo']);
    expect([kieuDo('den', 3), kieuDo('cot', 9)]).toEqual(['rung', 'cong']);
    expect(heSoTocSauVa('van')).toBeGreaterThan(0.5);
    expect(heSoTocSauVa('cong')).toBeLessThan(0);
    expect(loaiCuaMa('thung:12')).toBe('thung');
    expect(loaiCuaMa('nha:1')).toBe(null);
  });
  it('thùng văng theo hướng xe, nảy lên rồi nằm nghiêng, dừng lại (quỹ đạo tất định)', () => {
    const v = vat('thung', 8);
    const a = tuTheThung(v, 0.3, tt());
    expect(a.dx).toBeGreaterThan(0);
    expect(a.y).toBeGreaterThan(0);
    const b = tuTheThung(v, 3, tt());
    expect(b.y).toBe(0);
    expect(b.lat).toBeCloseTo(Math.PI / 2);
    expect(tuTheThung(v, 10, tt()).dx - b.dx).toBeLessThan(0.01);
    expect(tuTheThung(v, 3, tt())).toEqual(b);
    expect(tuTheThung(vat('thung', 20), 1, tt()).an).toBe(true);
  });
  it('cột cong mềm tới góc theo lực, có trần', () => {
    const v = vat('den', 12);
    expect(gocCong(v, 0)).toBe(0);
    expect(gocCong(v, 1)).toBeGreaterThan(0.3);
    expect(gocCong(vat('cot', 80), 1)).toBeCloseTo(GOC_CONG_TOI_DA);
  });
  it('tổ công nhân: chờ, xe chạy tới, đỗ, làm, dựng lại rồi đi', () => {
    expect(lichDungLai(10).pha).toBe('cho');
    expect(lichDungLai(CHO_DUNG_LAI + 1).pha).toBe('toi');
    expect(daDungLai(CHO_DUNG_LAI + 12)).toBe(false);
    expect(daDungLai(CHO_DUNG_LAI + 20)).toBe(true);
    expect(lichDungLai(CHO_DUNG_LAI + DAI_DUNG_LAI + 1).pha).toBe('xong');
    const toi = xeCongNhan({ x: 0, z: 0 }, 0, CHO_DUNG_LAI + 0.1);
    const do_ = xeCongNhan({ x: 0, z: 0 }, 0, CHO_DUNG_LAI + 12);
    expect(toi.hien && !toi.dung).toBe(true);
    expect(do_.dung).toBe(true);
    expect(Math.hypot(toi.x - do_.x, toi.z - do_.z)).toBeGreaterThan(30);
  });
  it('vật đổ tắt khỏi lưới vật cản, dựng lại thì bật', () => {
    const l = taoLuoiVatCan([{ x: 0, z: 0, r: 0.4, maVat: 'thung:0' }]);
    expect(l.cham(0, 0, 0.3)).toBe(true);
    l.tat('thung:0', true);
    expect(l.cham(0, 0, 0.3)).toBe(false);
    l.tat('thung:0', false);
    expect(l.quanh(0, 0, 2, 4).length).toBe(1);
  });
  it('main: tông vật có mã -> báo phòng + lớp phá hủy nạp trễ; bể trụ không còn khởi tạo NaN', () => {
    const m = readFileSync('src/main.ts', 'utf8');
    expect(m).toContain('nhieuNguoi.guiDoVat({ ma, x: v.x0, z: v.z0, vx: v.vx, vz: v.vz });');
    expect(m).toContain("import('./the-gioi/pha-huy')");
    expect(m).toContain('let viTriTru = { x: 1e9, z: 1e9 };');
    expect(m).not.toContain('let viTriTru = { x: Number.NaN');
  });
});

describe('Đợt 9 Q6 - Z25 làn đường, Z12 tốc độ tối thiểu', () => {
  // Đường hai chiều rộng 8 m dọc trục z (điểm từ z=0 tới z=-100: hướng tuyến (0, -1)).
  const g = { kc: 0, rong: 8, ngoai: 8, cap: 'tertiary', ten: 'Thử', x: 0, z: 0, fx: 0, fz: -1 };
  const bo = (gg: Record<string, unknown> = {}) => taoBoPhatHien({ gan: (x: number, z: number) => ({ ...g, ...gg, z, kc: Math.abs(x) }), trongLong: () => true });
  const chay = (b: ReturnType<typeof bo>, x: number, kmh: number, giay: number, xe: Array<{ x: number; z: number; fx: number; fz: number; toc: number }> = []) => {
    const ra: string[] = [];
    for (let t = 0; t <= giay; t += 0.1) for (const v of b.buoc({ t, x, z: -t * kmh / 3.6, toc: kmh / 3.6, fx: 0, fz: -1, laiXe: true, xe: xe.map((v) => ({ ...v, z: v.z - t * kmh / 3.6 })) })) ra.push(v.loai);
    return ra;
  };
  it('lệch ngang: bên phải chiều đi là dương', () => {
    // Đi về -z (hướng 0): bên phải là +x (cùng quy ước `goi-xe.ts`: phải = (-fz, fx)).
    expect(lechNgang(2, 0, { x: 0, z: 0 }, 0, -1)).toBeGreaterThan(0);
    expect(lechNgang(-2, 0, { x: 0, z: 0 }, 0, -1)).toBeLessThan(0);
  });
  it('đúng làn: không nhắc; sai làn lâu: nhắc sai làn; đè tim đường: nhắc lấn làn', () => {
    expect(chay(bo(), 2, 40, 8)).toEqual([]);
    expect(chay(bo(), -2, 40, 8)).toContain('sai-lan');
    expect(chay(bo(), -0.2, 40, 8)).toContain('lan-lan');
    expect(chay(bo({ motChieu: true }), -2, 40, 8)).not.toContain('sai-lan');
  });
  it('vượt có xe ngược chiều phía trước: vượt ẩu; vượt khi trống đường: không', () => {
    const cungChieu = { x: 2, z: 0, fx: 0, fz: -1, toc: 8 };
    const nguoc = { x: -2, z: -30, fx: 0, fz: 1, toc: 10 };
    expect(chay(bo(), -1.2, 50, 1, [cungChieu, nguoc])).toContain('vuot-au');
    expect(chay(bo(), -1.2, 50, 1, [cungChieu])).not.toContain('vuot-au');
  });
  it('tốc độ tối thiểu: chậm lâu thì nhắc, có xe chắn trước thì không', () => {
    expect(chay(bo({ tocMin: 40 }), 2, 20, 7)).toContain('cham-toi-thieu');
    expect(chay(bo({ tocMin: 40 }), 2, 20, 7, [{ x: 2, z: -10, fx: 0, fz: -1, toc: 5 }])).not.toContain('cham-toi-thieu');
    expect(LOI_NHAC['vuot-au'].tieuDe).toBe('Vượt ẩu');
  });
  it('gói thế giới nhận tocMin (5-100 km/h); đồng hồ luôn hiện biển tối đa + biển tối thiểu', () => {
    const p = diTruPatch({ v: 1, o: { '0_0': [{ loai: 'sua-duong', id: 'duong:x:1', gt: { tocMin: 30, tocDo: 60 } }] } });
    expect(JSON.stringify(p)).toContain('"tocMin":30');
    const m = readFileSync('src/main.ts', 'utf8');
    expect(m).toContain("const bien = gioiHanDang !== null ? String(gioiHanDang) : '';");
    expect(readFileSync('tham-quan.html', 'utf8')).toContain('class="dht-min"');
  });
});
