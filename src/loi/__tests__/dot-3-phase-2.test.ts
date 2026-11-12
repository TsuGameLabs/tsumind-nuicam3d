/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 2: góc nhìn và chế độ là hai trục, thả dù, camera không xuyên tường, bay lùi, nút lái, còi, đèn xe,
 * trườn. Phần bấm thật trên trình duyệt: `tools/thu/dot3-phase-2.mjs`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CAO_TOI_THIEU_DU, KC_BAY_LUI, LE_TUONG, TOC_HA_DU, buocDu, buocLui, gopCheDo, kcAnToan, lamMuotKc, tachCheDo } from '../camera';
import { docNutLai } from '../../dieu-khien/dieu-khien';
import { laGioBatDenXe } from '../thoi-gian';
import { NOT_COI } from '../../am-thanh/co-ban';
import { viTriDen } from '../../the-gioi/den-xe';
import { nguonGame } from './nguon-game';

describe('góc nhìn và chế độ là hai trục', () => {
  it('bản lưu cũ "bay" = bay tự do + góc thứ nhất; gộp lại đọc ngược được', () => {
    expect(tachCheDo('bay')).toEqual({ goc: 'thu-nhat', cheDo: 'bay' });
    expect(tachCheDo('thu-nhat')).toEqual({ goc: 'thu-nhat', cheDo: 'di-bo' });
    expect(tachCheDo(undefined)).toEqual({ goc: 'thu-ba', cheDo: 'di-bo' });
    for (const goc of ['thu-ba', 'thu-nhat'] as const) expect(tachCheDo(gopCheDo(goc, 'di-bo')).goc).toBe(goc);
    expect(tachCheDo(gopCheDo('thu-ba', 'bay')).cheDo).toBe('bay');
  });
  it('HTML: nút chế độ riêng; menu góc nhìn chỉ còn hai mục (không còn "Bay tự do")', () => {
    const html = readFileSync('tham-quan.html', 'utf8');
    expect(html).toContain('id="doi-che-do"');
    const ma = nguonGame();
    expect(ma).toContain('taoMenu<GocNhin>(nutCamera, THU_TU_GOC');
    expect(ma).toContain("taoMenu<CheDoDiChuyen>(hoi('#doi-che-do')");
  });
});

describe('thả dù', () => {
  const dat = () => 10;
  it('hạ dần, chậm lại sau khi bung, chạm mặt thì dừng đúng mặt', () => {
    let du = { x: 0, y: 110, z: 0, t: 0 };
    let n = 0;
    let cham = false;
    let tocCuoi = 0;
    while (!cham && n < 10000) {
      const y0 = du.y;
      const k = buocDu(du, { x: 0, z: 0 }, 0.05, dat);
      du = k.du; cham = k.chamDat; n += 1;
      tocCuoi = (y0 - du.y) / 0.05;
    }
    expect(cham).toBe(true);
    expect(du.y).toBe(10);
    // 100 m: mất quá 15 giây (tốc độ hạ đều 4,5 m/giây) - không rơi bịch.
    expect(n * 0.05).toBeGreaterThan(15);
    expect(tocCuoi).toBeLessThanOrEqual(TOC_HA_DU + 1e-6);
  });
  it('lái ngang được theo hướng muốn đi', () => {
    const k = buocDu({ x: 0, y: 50, z: 0, t: 5 }, { x: 1, z: 0 }, 1, dat);
    expect(k.du.x).toBeCloseTo(5);
    expect(k.du.z).toBe(0);
  });
  it('mã nguồn: thôi bay sát đất thì đặt thẳng xuống; đang dù thì mục "Bay tự do" khóa và không lên xe được', () => {
    expect(CAO_TOI_THIEU_DU).toBe(3);
    const ma = nguonGame();
    expect(ma).toContain("{ khoa: (ma) => ma === 'bay' && du !== null,");
    expect(ma).toContain("const khongLenXe = () => cheDoDC === 'bay' || du !== null;");
  });
});

describe('camera không xuyên tường', () => {
  it('thoáng thì giữ khoảng đặt; chạm vật thì dừng trước vật LE_TUONG mét, không gần hơn 0,45 m', () => {
    expect(kcAnToan(9, null)).toBe(9);
    expect(kcAnToan(9, 12)).toBe(9);
    expect(kcAnToan(9, 4)).toBeCloseTo(4 - LE_TUONG);
    expect(kcAnToan(9, 0.1)).toBe(0.45);
  });
  it('vào gần thì nhảy ngay, ra xa thì lùi dần', () => {
    expect(lamMuotKc(9, 2, 0.016)).toBe(2);
    const x = lamMuotKc(2, 9, 0.016);
    expect(x).toBeGreaterThan(2);
    expect(x).toBeLessThan(3);
  });
  it('mã nguồn: góc thứ ba thả tia từ nhân vật ra chỗ camera (vl.tia)', () => {
    // CAM1 (11/11/2026): góc thứ ba nay dùng CHÙM tia (cầu quét) + `buocKcCam` chống "bơm" xa-gần, và phép đặt camera đã dọn
    // sang `the-gioi/goc-nhin.ts`. Xem `cam1-goc-nhin.test.ts`.
    expect(readFileSync('src/the-gioi/goc-nhin.ts', 'utf8')).toMatch(/const kc = s\.xemNv \? s\.muon : buocKcCam\(s\.bo, s\.muon, cham, s\.dt\);/);
    expect(readFileSync('src/loi/vat-ly.ts', 'utf8')).toContain('tia(o, h, xa) {');
  });
});

describe('bay lùi', () => {
  it('đang lùi thì hệ số tiến về 1, thôi lùi về 0', () => {
    let l = 0;
    for (let i = 0; i < 60; i += 1) l = buocLui(l, -1, 0.05);
    expect(l).toBeGreaterThan(0.95);
    for (let i = 0; i < 60; i += 1) l = buocLui(l, 0, 0.05);
    expect(l).toBeLessThan(0.05);
    expect(KC_BAY_LUI).toBeGreaterThan(3);
  });
});

describe('lái xe', () => {
  it('nút lái: ga = tiến (đợt 8 P4: nhanh ở nút Tăng tốc riêng), lùi, bẻ lái, phanh', () => {
    expect(docNutLai(new Set(['ga']))).toEqual({ ngang: 0, doc: 1, chay: false, phanh: false });
    expect(docNutLai(new Set(['tang-toc']))).toEqual({ ngang: 0, doc: 1, chay: true, phanh: false });
    expect(docNutLai(new Set(['lui', 'trai']))).toEqual({ ngang: -1, doc: -1, chay: false, phanh: false });
    expect(docNutLai(new Set(['tien', 'phai', 'phanh']))).toEqual({ ngang: 1, doc: 1, chay: false, phanh: true });
  });
  it('còi: ô tô và xe máy hai nốt, xe đạp là chuông', () => {
    expect(NOT_COI['o-to']).toHaveLength(2);
    expect(NOT_COI['xe-may'][0]).toBeGreaterThan(NOT_COI['o-to'][0]);
    expect(NOT_COI.chuong).toHaveLength(1);
    const ma = readFileSync('src/dieu-khien/dieu-khien.ts', 'utf8');
    expect(ma).toContain("tt.coi = co('KeyQ') || nutCoi;");
    // Ctrl KHÔNG được dùng cho động tác (Ctrl+W đóng thẻ).
    expect(ma).not.toMatch(/Control(Left|Right)/);
    expect(ma).toContain("tt.truon = co('KeyC');");
  });
  it('HTML: nút Còi, nút Đi bộ khi lái, cụm nút lái, gợi ý phím', () => {
    const html = readFileSync('tham-quan.html', 'utf8');
    for (const s of ['data-nut="coi"', 'id="xuong-xe"', 'data-lai="ga"', 'data-lai="phanh"', 'data-lai="tien"', 'data-lai="lui"', 'id="goi-y-phim"', 'id="kieu-lai"']) expect(html).toContain(s);
  });
});

describe('đèn xe', () => {
  it('bật từ 18:00 tới trước 06:00', () => {
    expect(laGioBatDenXe(18)).toBe(true);
    expect(laGioBatDenXe(23.9)).toBe(true);
    expect(laGioBatDenXe(5.99)).toBe(true);
    expect(laGioBatDenXe(6)).toBe(false);
    expect(laGioBatDenXe(12)).toBe(false);
    expect(laGioBatDenXe(17.99)).toBe(false);
  });
  it('đèn pha ở mũi (-Z), đèn hậu ở đuôi; ô tô hai đèn, hai bánh một đèn', () => {
    const hop = { min: { x: -1, y: 0, z: -2.2 }, max: { x: 1, y: 1.6, z: 2.2 } };
    const o = viTriDen(hop, false);
    expect(o.pha).toHaveLength(2);
    expect(o.pha[0].z).toBeLessThan(-2.2);
    expect(o.hau[0].z).toBeGreaterThan(2.2);
    expect(viTriDen(hop, true).pha).toHaveLength(1);
  });
  it('MỘT đèn chiếu cho cả cảnh (thêm / bớt đèn làm three.js biên dịch lại mọi shader)', () => {
    const ma = nguonGame();
    expect(ma.match(/taoDenChieu\(/g)).toHaveLength(1);
    expect(readFileSync('src/the-gioi/den-xe.ts', 'utf8')).not.toMatch(/new THREE\.SpotLight[\s\S]*new THREE\.SpotLight/);
  });
});
