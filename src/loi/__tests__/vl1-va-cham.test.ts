/**
 * VL1 (11/11/2026) - VA CHẠM + PHÁ HUỶ. Sáu việc của dòng phase VL1 (kế hoạch 11/11 mục 5 + mục 4 "Va chạm"):
 *   (a) collider cho mô hình đặt từ studio KỂ CẢ bản gộp `InstancedMesh` - gốc lỗi "đặt ở studio thì đi xuyên".
 *   (b) thùng rác là VẬT ĐỘNG (CCD) - va với người / xe / tường / thùng khác; đứng yên thì chặn.
 *   (c) gỡ kẹt xe: phát hiện kẹt rồi đẩy ra theo pháp tuyến + cho lùi / xoay tại chỗ.
 *   (d) mảnh vỡ theo LOẠI xe, bung tại điểm va, trần 60 mảnh, tự dọn 30 giây.
 *   (e) bỏ bảng gỗ nâu tự đặt ở địa danh.
 *   (f) cột màu + nhãn địa danh thu nhỏ dần < 60 m, mất hẳn < 15 m.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BAN_GOP, dangLamVatCan, docKieuVaCham, hopTuBao, truTuBao, type Bao } from '../va-cham-mo-hinh';
import { DAY_RA, GIAY_CHO_LUI, GIAY_KET, TOC_KET, buocGoKet, taoTrangThaiKet } from '../go-ket';
import { MANH, MANH_BON_BANH, MANH_HAI_BANH, SONG_MANH, TRAN_MANH, khoiLuongXe, manhTheoXe } from '../manh-vo';
import { XA_DAY, XA_HET, coDiaDanh } from '../gioi-han-nhin';
import { TOC_XOAY_KET, buocXe, thamSoXe } from '../lai-xe';
import { nguonGame } from './nguon-game';

const dungTg = readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8');
const vatLy = readFileSync('src/loi/vat-ly.ts', 'utf8');
const vongLap = readFileSync('src/tro-choi/vong-lap.ts', 'utf8');
const main = nguonGame();
const bao: Bao = { minX: -0.5, minY: 0, minZ: -0.25, maxX: 0.5, maxY: 2, maxZ: 0.25 };

describe('VL1 (a) - collider cho mô hình đặt từ studio, kể cả bản gộp', () => {
  it('mẫu >= 40 bản mặc định dùng HỘP; ít bản hơn giữ lưới tam giác; người dựng ghi rõ thì theo', () => {
    expect(BAN_GOP).toBe(40);
    expect(docKieuVaCham(undefined, 50)).toBe('hop');
    expect(docKieuVaCham(undefined, 3)).toBe('luoi');
    expect(docKieuVaCham('tru', 50)).toBe('tru');
    expect(docKieuVaCham('khong', 3)).toBe('khong');
    expect(docKieuVaCham('rac', 50)).toBe('hop');
  });

  it('hộp suy từ bao của mẫu: nhân tỉ lệ, quay quanh trục Y, tâm nhích lên theo bao', () => {
    const h = hopTuBao(bao, { x: 10, y: 5, z: -2, xoay: 0, co: 2 });
    expect(h).toEqual({ x: 10, y: 7, z: -2, nuaX: 1, nuaY: 2, nuaZ: 0.5, huong: 0 });
    // Bao lệch tâm: quay 90 độ thì tâm hộp đi theo.
    const lech: Bao = { minX: 0, minY: 0, minZ: 0, maxX: 2, maxY: 1, maxZ: 2 };
    const q = hopTuBao(lech, { x: 0, y: 0, z: 0, xoay: Math.PI / 2, co: 1 });
    expect(q.x).toBeCloseTo(1, 6);
    expect(q.z).toBeCloseTo(-1, 6);
    expect(q.huong).toBeCloseTo(Math.PI / 2, 9);
  });

  it('trụ suy từ bao: bán kính = nửa cạnh ngang lớn hơn, CHÂN trụ ở mặt đất', () => {
    const t = truTuBao(bao, { x: 1, y: 3, z: 1, xoay: 0, co: 1 });
    expect(t.r).toBeCloseTo(0.5, 6);
    expect(t.cao).toBeCloseTo(2, 6);
    expect(t.y).toBeCloseTo(3, 6);
  });

  it('mẫu MỎNG / THẤP (thảm cỏ, vệt sơn) KHÔNG làm vật cản', () => {
    expect(dangLamVatCan({ minX: -1, minY: 0, minZ: -1, maxX: 1, maxY: 0.02, maxZ: 1 }, 1)).toBe(false);
    expect(dangLamVatCan(bao, 1)).toBe(true);
    // Thu nhỏ còn 10% thì cao 0,2 m - dưới bậc tự bước, thôi làm vật cản.
    expect(dangLamVatCan(bao, 0.1)).toBe(false);
  });

  it('nhánh GỘP trong `dung-the-gioi.ts` nay THÊM vật cản (gốc lỗi "đi xuyên mô hình studio")', () => {
    expect(dungTg).toContain('const kieu = docKieuVaCham(');
    expect(dungTg).toContain("if (kieu === 'tru') v.vaChamTru?.(truTuBao(bao, dat));");
    expect(dungTg).toContain('else v.vaChamHop?.(hopTuBao(bao, dat));');
    expect(dungTg).toContain('if (!dangLamVatCan(bao, k)) continue;');
    // Ngưỡng gộp đọc từ lõi, không gõ lại số 40.
    expect(dungTg).toContain('if (n < BAN_GOP) continue;');
    expect(vatLy).toContain('themTruTinh(v) {');
    expect(main).toContain('vaChamHop: (h) => { if (themVaChamHop) themVaChamHop(h); else choHop.push(h); },');
  });
});

describe('VL1 (b) - thùng rác là vật động có CCD', () => {
  it('thế giới vật lý có vật động: CCD bật, đọc / hất / đặt lại được', () => {
    expect(vatLy).toContain('.setCcdEnabled(true)');
    expect(vatLy).toContain('themVatDong(v) {');
    expect(vatLy).toContain('doVatDong(ma, ra) {');
    expect(vatLy).toContain('hatVatDong(ma, vx, vy, vz, xoay = 0) {');
    expect(vatLy).toContain('datVatDong(ma, x, y, z, huong) {');
  });

  it('mỗi thùng rác được tạo thành một hộp động, tư thế đọc về dựng hình mỗi khung', () => {
    const nhieu = readFileSync('src/tro-choi/nhieu-nguoi.ts', 'utf8');
    expect(nhieu).toContain('nc.maThung = nc.thungRac.map((t) => vl.themVatDong({');
    expect(vongLap).toContain('rac.dongBoVatLy(nc.maThung, p.x, p.z, (m, ra) => vl.doVatDong(m, ra), nc.thungVo);');
    const racTs = readFileSync('src/the-gioi/rac.ts', 'utf8');
    expect(racTs).toContain('dongBoVatLy(ma: readonly number[], x0: number, z0: number,');
    // Chỉ đồng bộ thùng trong 90 m và KHÔNG cấp phát trong vòng lặp khung.
    expect(racTs).toContain('if (!t || Math.abs(t.x - x0) > 90 || Math.abs(t.z - z0) > 90) continue;');
    expect(racTs).toContain('const tuThe = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };');
  });

  it('quỹ đạo gõ tay cũ ĐÃ BỎ - cú tông chỉ còn là một xung lực', () => {
    const loi = readFileSync('src/loi/pha-huy.ts', 'utf8');
    expect(loi).not.toContain('export const tuTheThung');
    expect(loi).not.toContain('export interface TuTheVat');
    const tg = readFileSync('src/the-gioi/pha-huy.ts', 'utf8');
    expect(tg).toContain('d.hatThung(i, v.vx * 0.9, 1.6 + toc0 * 0.12, v.vz * 0.9, (v.vx - v.vz) * 0.35);');
    expect(tg).toContain("if (v.loai === 'thung') { if (dung && !v.daDung) { v.daDung = true; d.dungThung(v.i); d.voThung(v.i, false); } }");
    expect(readFileSync('src/the-gioi/rac.ts', 'utf8')).not.toContain('datThung(i: number, tt:');
  });
});

describe('VL1 (c) - gỡ kẹt xe', () => {
  it('phải kẹt liên tục 1 giây mới gỡ: đạp ga + tốc gần 0 + mũi đang chạm', () => {
    const tt = taoTrangThaiKet();
    expect(buocGoKet(tt, { ga: 1, toc: 0, cham: true }, 0.5).day).toBe(0);
    const kq = buocGoKet(tt, { ga: 1, toc: 0, cham: true }, 0.6);
    expect(kq.day).toBe(DAY_RA);
    expect(kq.choLui).toBe(true);
    expect(tt.conGo).toBe(GIAY_CHO_LUI);
    expect(GIAY_KET).toBe(1);
  });

  it('không đạp ga / không chạm / đang nhích thì KHÔNG gỡ (không gỡ oan lúc vừa phanh trước vật cản)', () => {
    for (const v of [{ ga: 0, toc: 0, cham: true }, { ga: 1, toc: 0, cham: false }, { ga: 1, toc: 2, cham: true }]) {
      const tt = taoTrangThaiKet();
      for (let i = 0; i < 20; i += 1) expect(buocGoKet(tt, v, 0.2).day, JSON.stringify(v)).toBe(0);
    }
    expect(TOC_KET).toBe(0.3);
  });

  it('sau khi đẩy ra: cho lùi tự do 1,6 giây rồi thôi, đồng hồ kẹt đặt lại', () => {
    const tt = taoTrangThaiKet();
    buocGoKet(tt, { ga: 1, toc: 0, cham: true }, 1.2);
    let n = 0;
    while (buocGoKet(tt, { ga: 1, toc: 0, cham: true }, 0.2).choLui && n < 40) n += 1;
    expect(n * 0.2).toBeCloseTo(GIAY_CHO_LUI, 2);
    // Hết lượt gỡ mà vẫn kẹt thì đồng hồ kẹt đếm LẠI từ đầu (gỡ tiếp sau 1 giây nữa).
    expect(tt.giay).toBeGreaterThan(0);
    expect(tt.giay).toBeLessThan(GIAY_KET);
  });

  it('đang gỡ kẹt thì xe XOAY TẠI CHỖ chậm được (xe đứng im vốn không quay)', () => {
    const ts = thamSoXe('o-to');
    const tt = { huong: 0, toc: 0, lai: 0.5 };
    const thuong = buocXe(tt, { ga: 0, lai: 1, nhanh: false, phanhTay: false }, 0.1, ts);
    expect(thuong.huong).toBeCloseTo(0, 9);
    const go = buocXe(tt, { ga: 0, lai: 1, nhanh: false, phanhTay: false, goKet: true }, 0.1, ts);
    expect(go.huong).toBeGreaterThan(0);
    expect(TOC_XOAY_KET).toBeGreaterThan(0);
    // Chạy bình thường thì `goKet` không đổi gì đáng kể (xoay tại chỗ chỉ khi gần đứng yên).
    const chay = { huong: 0, toc: 8, lai: 0 };
    expect(buocXe(chay, { ga: 1, lai: 1, nhanh: false, phanhTay: false, goKet: true }, 0.1, ts).huong)
      .toBeCloseTo(buocXe(chay, { ga: 1, lai: 1, nhanh: false, phanhTay: false }, 0.1, ts).huong, 9);
  });

  it('vòng lặp nối bộ gỡ kẹt và đẩy xe theo PHÁP TUYẾN tiếp xúc', () => {
    expect(vongLap).toContain('const go = buocGoKet(nc.ketXe, { ga: vao.doc, toc: nc.trangThaiXe.toc, cham: nc.biChanTruoc }, dt);');
    expect(vongLap).toContain('vl.dichChuyen(q0.x + ((q0.x - va.x) / L) * go.day, vl.chan(), q0.z + ((q0.z - va.z) / L) * go.day);');
    expect(vongLap).toContain('goKet: nc.choLuiTuDo,');
  });
});

describe('VL1 (d) - mảnh vỡ theo loại xe', () => {
  it('bộ mảnh khác nhau: xe hai bánh (gương, ốp, kính đèn) vs ô tô (cản, kính, đèn, tôn)', () => {
    expect(MANH_HAI_BANH).toEqual(['guong', 'op-nhua', 'kinh-den']);
    expect(MANH_BON_BANH).toEqual(['can', 'kinh', 'kinh-den', 'ton']);
    expect(manhTheoXe(true, 120, 10).bo).toBe(MANH_HAI_BANH);
    expect(manhTheoXe(false, 1600, 10).bo).toBe(MANH_BON_BANH);
    for (const k of [...MANH_HAI_BANH, ...MANH_BON_BANH]) expect(MANH[k].mau, k).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('số mảnh + tốc độ bung theo KHỐI LƯỢNG và tốc độ va, trần 60 mảnh', () => {
    const nhe = manhTheoXe(true, 120, 4);
    const nang = manhTheoXe(false, 1600, 14);
    expect(nang.so).toBeGreaterThan(nhe.so);
    expect(nang.toc).toBeGreaterThan(nhe.toc);
    expect(manhTheoXe(false, 3500, 40).so).toBe(TRAN_MANH);
    expect(TRAN_MANH).toBe(60);
    expect(SONG_MANH).toBe(30);
    // Va rất nhẹ vẫn có vài mảnh (không im lặng).
    expect(manhTheoXe(true, 18, 0.5).so).toBeGreaterThanOrEqual(4);
  });

  it('khối lượng từng loại xe; mảnh bung TẠI điểm va và sống 30 giây', () => {
    expect(khoiLuongXe('xe-may')).toBeLessThan(khoiLuongXe('o-to'));
    expect(khoiLuongXe('xe-khach')).toBeGreaterThan(khoiLuongXe('o-to'));
    expect(khoiLuongXe('khong-co-loai-nay')).toBeGreaterThan(0);
    const mv = readFileSync('src/the-gioi/manh-vo.ts', 'utf8');
    expect(mv).toContain('const ts = manhTheoXe(haiBanh, khoiLuong, toc);');
    expect(mv).toContain('a.song = SONG_MANH;');
    expect(mv).toContain('const SO = TRAN_MANH;');
    // Tỏa trong 0,35 m quanh điểm va (trước đây 0,6 m - rải quanh cả thân xe).
    expect(mv).toContain('a.x = x + (ngau() - 0.5) * 0.35;');
    expect(main).toContain('const kl = khoiLuongXe(phuongTien);');
  });
});

describe('VL1 (e) (f) - bảng gỗ nâu + cột màu địa danh', () => {
  it('(e) `dungBangTen` đã BỎ khỏi mã và khỏi mọi chỗ dùng', () => {
    const ht = readFileSync('src/the-gioi/ha-tang.ts', 'utf8');
    expect(ht).not.toContain('export const dungBangTen');
    expect(ht).toContain('`dungBangTen` (bảng gỗ nâu hai cột tự cắm ở mỗi địa danh) ĐÃ BỎ');
    for (const f of ['src/main.ts', 'src/the-gioi/dung-the-gioi.ts', 'src/tro-choi/vong-lap.ts', 'src/ban-do/the-gioi-tinh.ts']) {
      expect(readFileSync(f, 'utf8'), f).not.toContain('bangTenDd');
    }
  });

  it('(f) cỡ cột màu / nhãn: 0 dưới 15 m, 1 từ 60 m, trơn ở giữa', () => {
    expect([XA_HET, XA_DAY]).toEqual([15, 60]);
    expect(coDiaDanh(0)).toBe(0);
    expect(coDiaDanh(XA_HET)).toBe(0);
    expect(coDiaDanh(XA_DAY)).toBe(1);
    expect(coDiaDanh(1000)).toBe(1);
    const giua = coDiaDanh((XA_HET + XA_DAY) / 2);
    expect(giua).toBeGreaterThan(0.4);
    expect(giua).toBeLessThan(0.6);
    // Tăng đơn điệu, trơn hai đầu (không nhảy cỡ khi đi qua ngưỡng).
    let truoc = -1;
    for (let kc = 10; kc <= 70; kc += 2) { const v = coDiaDanh(kc); expect(v).toBeGreaterThanOrEqual(truoc); truoc = v; }
    expect(coDiaDanh(Number.NaN)).toBe(0);
  });

  it('(f) cột co VỀ PHÍA công trình (chân vẫn ở mặt đất) và nhãn hạ theo', () => {
    const dd = readFileSync('src/the-gioi/dia-danh.ts', 'utf8');
    expect(dd).toContain('const k = coDiaDanh(kc);');
    expect(dd).toContain('n.cot.scale.y = k;');
    expect(dd).toContain('n.cot.position.y = n.cao + 30 * k;');
    expect(dd).toContain('n.s.position.y = n.cao + 2 + 60 * k;');
    // Chỉ ghi lại khi cỡ ĐỔI - không đụng ma trận mỗi khung.
    expect(dd).toContain('if (k === n.co) continue;');
  });
});
