import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caoCoMatBang, luoiMatBang, MAU_VL_MB, VAT_LIEU_MB, type MatBang } from '../mat-bang';
import {
  BU_VAN, CO_VAN, DAI_MON, MAU_MON, MET_VAN, MON_VL, NEN_VAN, heSoMon, huongVanMb, kcToiVien, mauBuVan, monDuoc, monMepMb,
  monSonVach, nhieuLap, uvMatBang, vanMatBang,
} from '../van-mat-bang';
import type { Diem } from '../tam-giac';

const dat = (x: number, z: number) => 12 + x * 0.02 + Math.sin(z * 0.11) * 0.3;
/** Trung bình kênh R của một hàng ảnh (0..1). */
const sangHang = (a: Uint8Array, j: number) => {
  let s = 0;
  for (let i = 0; i < CO_VAN; i += 1) s += a[(j * CO_VAN + i) * 4];
  return s / CO_VAN / 255;
};
const sangCot = (a: Uint8Array, i: number) => {
  let s = 0;
  for (let j = 0; j < CO_VAN; j += 1) s += a[(j * CO_VAN + i) * 4];
  return s / CO_VAN / 255;
};

describe('ST4g - ảnh vân thủ tục của mặt bằng', () => {
  it('sinh đủ mọi vật liệu, đúng cỡ, TẤT ĐỊNH, giữ mức nền và gần như không kẹp thang', () => {
    for (const vl of VAT_LIEU_MB) {
      const a = vanMatBang(vl);
      expect(a.co).toBe(CO_VAN);
      expect(a.mau.length).toBe(CO_VAN * CO_VAN * 4);
      expect(a.nham.length).toBe(CO_VAN * CO_VAN);
      // Tất định: hai lượt sinh ra cùng byte.
      expect(Array.from(vanMatBang(vl).mau.subarray(0, 4096))).toEqual(Array.from(a.mau.subarray(0, 4096)));
      let it0 = 255; let cao = 0; let tong = 0; let no = 0; let n = 0;
      for (let k = 0; k < a.mau.length; k += 4) for (let q = 0; q < 3; q += 1) {
        const x = a.mau[k + q];
        it0 = Math.min(it0, x); cao = Math.max(cao, x); tong += x; n += 1;
        if (x === 255 || x === 0) no += 1;
      }
      // Có vân thật (không phải ảnh phẳng một màu) nhưng gần như không điểm nào kẹp hết thang -> không mất chi tiết.
      expect(cao - it0).toBeGreaterThan(12);
      expect(no / n).toBeLessThan(0.015);
      // GIỮ mức nền: ảnh chỉ ĐIỀU BIẾN, trung bình phải quanh `NEN_VAN` nên mặt bằng không bị tối / sáng đi.
      expect(tong / n / 255).toBeGreaterThan(NEN_VAN - 0.04);
      expect(tong / n / 255).toBeLessThan(NEN_VAN + 0.04);
      // Nhám: không bao giờ thành mặt gương, không vượt 1 sau khi nhân với nhám gốc.
      // `roughnessMap` đọc 0..255 (255 = nhám gốc): không điểm nào xuống dưới 0,34 (hóa mặt gương) hay vượt nhám gốc.
      for (let k = 0; k < a.nham.length; k += 997) { expect(a.nham[k]).toBeGreaterThan(0.34 * 255); expect(a.nham[k]).toBeLessThanOrEqual(255); }
    }
  });
  it('nhiễu LẶP LIỀN hai trục: mép phải nối mép trái, mép dưới nối mép trên', () => {
    for (const o of [4, 8, 16]) {
      expect(nhieuLap(1 - 1e-6, 0.37, o, 5)).toBeCloseTo(nhieuLap(0, 0.37, o, 5), 4);
      expect(nhieuLap(0.61, 1 - 1e-6, o, 5)).toBeCloseTo(nhieuLap(0.61, 0, o, 5), 4);
    }
    // Ảnh của nhựa cũng khớp hai mép (chênh nhỏ hơn biên độ vân trong lòng ảnh).
    const a = vanMatBang('nhua').mau;
    const lech = Math.abs(sangCot(a, 0) - sangCot(a, CO_VAN - 1));
    expect(lech).toBeLessThan(0.05);
  });
  it('NHỰA có MIẾNG VÁ: có vùng liền sẫm hơn nền rõ rệt (không phải nhiễu hạt lẻ)', () => {
    const a = vanMatBang('nhua').mau;
    // Đếm điểm sẫm hơn nền 8% mà có >= 5 láng giềng cũng sẫm -> là MẢNG, không phải hạt.
    const nguong = NEN_VAN * 0.92 * 255;
    const sam = (i: number, j: number) => a[((j + CO_VAN) % CO_VAN * CO_VAN + ((i + CO_VAN) % CO_VAN)) * 4] < nguong;
    let mang = 0;
    for (let j = 0; j < CO_VAN; j += 1) for (let i = 0; i < CO_VAN; i += 1) {
      if (!sam(i, j)) continue;
      let n = 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (sam(i + di, j + dj)) n += 1;
      if (n >= 5) mang += 1;
    }
    expect(mang).toBeGreaterThan(80);
  });
  it('VỆT BÁNH: hai dải dọc trục u sẫm hơn mặt ngoài dải, và nhám THẤP hơn (miết bóng)', () => {
    const a = vanMatBang('nhua');
    // Hai tâm dải ở v = 0,19 và 0,41 (ô lặp 8 m -> cách nhau ~1,76 m).
    const trong = [Math.round(0.19 * CO_VAN), Math.round(0.41 * CO_VAN)];
    const ngoai = [Math.round(0.72 * CO_VAN), Math.round(0.88 * CO_VAN)];
    const tbTrong = trong.reduce((s, j) => s + sangHang(a.mau, j), 0) / trong.length;
    const tbNgoai = ngoai.reduce((s, j) => s + sangHang(a.mau, j), 0) / ngoai.length;
    expect(tbTrong).toBeLessThan(tbNgoai - 0.02);
    const nham = (j: number) => { let s = 0; for (let i = 0; i < CO_VAN; i += 1) s += a.nham[j * CO_VAN + i]; return s / CO_VAN; };
    expect(trong.reduce((s, j) => s + nham(j), 0) / 2).toBeLessThan(ngoai.reduce((s, j) => s + nham(j), 0) / 2 - 5);
  });
  it('màu đỉnh được BÙ lại mức nền của ảnh (vân chỉ điều biến, không làm tối mặt bằng)', () => {
    expect(NEN_VAN * BU_VAN).toBeCloseTo(1, 10);
    for (const vl of VAT_LIEU_MB) {
      const b = mauBuVan(vl);
      for (let q = 0; q < 3; q += 1) {
        expect(b[q]).toBeLessThanOrEqual(1);
        expect(b[q]).toBeGreaterThanOrEqual(MAU_VL_MB[vl][q]);
      }
    }
  });
});

describe('ST4g - hướng vân + uv theo thế giới', () => {
  it('huongVanMb lấy cạnh DÀI NHẤT, kẹp về [0, pi)', () => {
    expect(huongVanMb([[0, 0], [20, 0], [20, 5], [0, 5]])).toBeCloseTo(0, 6);
    // Cạnh dài nhất xoay 30 độ.
    const g = Math.PI / 6;
    const v: Diem[] = [[0, 0], [Math.cos(g) * 30, Math.sin(g) * 30], [Math.cos(g) * 30 - 4, Math.sin(g) * 30 + 4]];
    expect(huongVanMb(v)).toBeCloseTo(g, 6);
    // Cạnh đi theo chiều ngược vẫn ra cùng hướng vân (vệt bánh không có đầu / cuối).
    expect(huongVanMb([[0, 0], [-20, 0], [-20, 5], [0, 5]])).toBeCloseTo(0, 6);
  });
  it('uv là tọa độ THẾ GIỚI đã quay: u chạy theo cạnh dài, lặp đúng mỗi `met` mét', () => {
    const met = MET_VAN.nhua;
    const goc = Math.PI / 6;
    const vt = [0, 0, 0, Math.cos(goc) * met, 0, Math.sin(goc) * met, -Math.sin(goc) * met, 0, Math.cos(goc) * met];
    const uv = uvMatBang(vt, goc, met);
    expect(uv).toHaveLength(6);
    expect(uv[0]).toBeCloseTo(0, 6); expect(uv[1]).toBeCloseTo(0, 6);
    // Đi `met` mét DỌC hướng vân -> u tăng đúng 1, v không đổi.
    expect(uv[2]).toBeCloseTo(1, 6); expect(uv[3]).toBeCloseTo(0, 6);
    // Đi `met` mét NGANG -> v tăng 1, u không đổi.
    expect(uv[4]).toBeCloseTo(0, 6); expect(uv[5]).toBeCloseTo(1, 6);
  });
});

describe('ST4g - mép mòn', () => {
  const vuong: Diem[] = [[0, 0], [24, 0], [24, 24], [0, 24]];
  it('kcToiVien đo tới CẠNH (không phải đỉnh); heSoMon 1 ở mép, 0 từ DAI_MON trở vào', () => {
    expect(kcToiVien(12, 0, vuong)).toBeCloseTo(0, 6);
    expect(kcToiVien(12, 1, vuong)).toBeCloseTo(1, 6);
    expect(kcToiVien(12, 12, vuong)).toBeCloseTo(12, 6);
    expect(kcToiVien(-3, 12, vuong)).toBeCloseTo(3, 6);
    expect(heSoMon(0)).toBeCloseTo(1, 6);
    expect(heSoMon(DAI_MON)).toBe(0);
    expect(heSoMon(DAI_MON + 5)).toBe(0);
    expect(heSoMon(DAI_MON / 2)).toBeGreaterThan(0);
    expect(heSoMon(DAI_MON / 2)).toBeLessThan(1);
  });
  it('mặt BÁM ĐỊA HÌNH: đỉnh ở viền pha về màu bụi, đỉnh giữa mặt giữ màu vật liệu', () => {
    const mb: MatBang = { vong: vuong, vl: 'nhua' };
    expect(monDuoc(mb)).toBe(true);
    const l = luoiMatBang(mb, dat);
    const truoc = [...l.mau];
    const so = monMepMb(l.vt, l.mau, l.soTgMat, mb);
    expect(so).toBeGreaterThan(0);
    let doiOVien = 0; let doiOGiua = 0;
    for (let i = 0; i < l.soTgMat * 3; i += 1) {
      const doi = Math.abs(l.mau[i * 3] - truoc[i * 3]) > 1e-9;
      if (kcToiVien(l.vt[i * 3], l.vt[i * 3 + 2], vuong) < 1e-6) { if (doi) doiOVien += 1; } else if (kcToiVien(l.vt[i * 3], l.vt[i * 3 + 2], vuong) > DAI_MON + 0.01 && doi) doiOGiua += 1;
    }
    expect(doiOVien).toBeGreaterThan(0);
    expect(doiOGiua).toBe(0);
    // Pha ĐÚNG về màu bụi, đúng mức MON_VL, không vượt quá.
    const q = l.vt.findIndex((_, i) => i % 3 === 0 && kcToiVien(l.vt[i], l.vt[i + 2], vuong) < 1e-6) / 3;
    const cho = MON_VL.nhua;
    expect(l.mau[q * 3]).toBeCloseTo(truoc[q * 3] * (1 - cho) + MAU_MON[0] * cho, 6);
  });
  it('bó vỉa KHÔNG bị pha bụi (dải bê tông mới, nằm sau `soTgMat`)', () => {
    const mb: MatBang = { vong: vuong, vl: 'nhua', boVia: 0.15 };
    const l = luoiMatBang(mb, dat);
    expect(l.vt.length / 9).toBeGreaterThan(l.soTgMat);
    const truoc = [...l.mau];
    monMepMb(l.vt, l.mau, l.soTgMat, mb);
    for (let i = l.soTgMat * 3; i < l.mau.length / 3; i += 1) expect(l.mau[i * 3]).toBeCloseTo(truoc[i * 3], 12);
  });
  it('mặt PHẲNG (`muc` / `doc`) KHÔNG làm mòn - mọi đỉnh nằm trên viền, mòn sẽ phủ kín mặt', () => {
    for (const mb of [{ vong: vuong, vl: 'nhua', muc: 30 }, { vong: vuong, vl: 'nhua', doc: 2 }] as MatBang[]) {
      expect(monDuoc(mb)).toBe(false);
      const l = luoiMatBang(mb, dat);
      const truoc = [...l.mau];
      expect(monMepMb(l.vt, l.mau, l.soTgMat, mb)).toBe(0);
      expect(l.mau).toEqual(truoc);
    }
  });
  it('đất / cát không mòn thêm (đã là đất); vật liệu cứng thì mòn', () => {
    expect(MON_VL.dat).toBe(0);
    expect(MON_VL.cat).toBe(0);
    expect(monDuoc({ vong: vuong, vl: 'dat' })).toBe(false);
    expect(MON_VL.nhua).toBeGreaterThan(MON_VL.da);
  });
});

describe('ST4g - sơn vạch mòn', () => {
  it('nhân màu trong 0,8..1, TẤT ĐỊNH theo lưới thế giới 0,5 m (vạch nối nhau liền vệt)', () => {
    const vt = [0, 10, 0, 0.1, 10, 0.1, 5, 10, 5, 5.05, 10, 5.05];
    const a = [1, 1, 0.9, 1, 1, 0.9, 1, 1, 0.9, 1, 1, 0.9];
    const b = [...a];
    monSonVach(vt, b);
    for (let i = 0; i < b.length; i += 1) {
      expect(b[i]).toBeLessThanOrEqual(a[i]);
      expect(b[i]).toBeGreaterThanOrEqual(a[i] * 0.8 - 1e-12);
    }
    // Hai đỉnh cách 0,1 m rơi vào cùng ô 0,5 m -> cùng hệ số; hai đỉnh cách 5 m thì khác.
    expect(b[0]).toBeCloseTo(b[3], 12);
    expect(Math.abs(b[0] - b[6])).toBeGreaterThan(0);
    const c = [...a];
    monSonVach(vt, c);
    expect(c).toEqual(b);
  });
});

describe('ST4g - trò chơi thực sự dựng và cho va chạm', () => {
  const lop = readFileSync('src/the-gioi/mat-bang.ts', 'utf8');
  const dtg = readFileSync('src/the-gioi/dung-the-gioi.ts', 'utf8');
  it('lớp trò chơi dùng ĐÚNG lõi ST4 + vật liệu thủ tục, va chạm CHỈ phần mặt', () => {
    expect(lop).toContain("luoiMatBang(mb, cao)");
    expect(lop).toContain("gopVachTheoO(dsVk, caoVk, khoaO)");
    expect(lop).toContain("monMepMb(l.vt, l.mau, l.soTgMat, mb)");
    expect(lop).toContain("uvMatBang(l.vt, huongVanMb(mb.vong), MET_VAN[mb.vl])");
    expect(lop).toContain("vanMatBang(vl)");
    expect(lop).toContain("roughnessMap: anhLap(raRgba(a.nham), a.co, false)");
    expect(lop).toContain("monSonVach(l.vt, l.mau)");
    // Va chạm lấy tam giác MẶT, không lấy bó vỉa (vành quanh bãi sẽ khóa xe trong bãi).
    expect(lop).toContain("for (let i = 0; i < l.soTgMat * 9; i += 1) vcVt.push(l.vt[i]);");
    expect(lop).toContain('t.wrapS = THREE.RepeatWrapping');
  });
  it('dựng đồng bộ trong `dungTheGioi`, nâng `caoMat`, và nạp TRỄ (không vào gói khởi động)', () => {
    expect(dtg).toContain("await import('./mat-bang')");
    expect(dtg).toContain("mbLop.caoCoMatBang(tg.matBang, datMat)");
    expect(dtg).toContain("mbLop.dungLopMatBang(tg.matBang, tg.vachKe, datMat)");
    // ST5g chèn sàn nền móng lên trước mặt bằng trong cùng chuỗi; mặt bằng vẫn thắng mặt đường / địa hình.
    expect(dtg).toContain("caoCoMb ? caoCoMb(x, z) : matDi(x, z) ?? caoTai(d, x, z)");
    expect(dtg).toContain('__st4g');
    // Không được nhập tĩnh lõi mặt bằng / vạch kẻ vào bộ dựng chính.
    expect(dtg).not.toMatch(/^import .*from '\.\.\/loi\/(mat-bang|vach-ke-mat|van-mat-bang)'/m);
    expect(readFileSync('src/main.ts', 'utf8')).not.toMatch(/^import .*from '\.\/loi\/(mat-bang|vach-ke-mat|van-mat-bang)'/m);
  });
  it('phần mặt vào Rapier như mặt đường (mặt đi được, gộp đỉnh trùng)', () => {
    expect(readFileSync('src/tro-choi/nhieu-nguoi.ts', 'utf8')).toContain('if (hinhMbVl) vl.themLuoi(...luoiCua(hinhMbVl), null, true);');
    expect(readFileSync('src/main.ts', 'utf8')).toContain('get hinhMbVl() { return hinhMbVl; },');
  });
  it('mặt bằng NÂNG cao độ mặt đi đúng chỗ, ngoài mặt bằng giữ nguyên', () => {
    const mb: MatBang = { vong: [[0, 0], [24, 0], [24, 24], [0, 24]], vl: 'be-tong', muc: 40 };
    const f = caoCoMatBang([mb], dat);
    expect(f(12, 12)).toBeCloseTo(40, 6);
    expect(f(100, 100)).toBeCloseTo(dat(100, 100), 6);
  });
});
