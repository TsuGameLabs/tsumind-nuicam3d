import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HO_BAY_CAT_CANH, HO_BAY_MIN, buocSanBay, kepChanBay } from '../dap-dat';
import { buocBay } from '../camera';
import { CHU_KY_SONG, GLSL_RA_DA, SO_SONG, TOC_QUET, cuongDoRaDa, trenKhong } from '../vong-ra-da';
import { dangBay, taoDangBay } from '../dong-tac';

describe('H2 (b) - hạ sát đất', () => {
  it('giữ xuống: sàn theo người xuống tới 0,05 m, không thấp hơn; giữ lên: về lại 1 m', () => {
    expect(buocSanBay(HO_BAY_CAT_CANH, 0.6, true, false)).toBeCloseTo(0.6);
    expect(buocSanBay(0.6, 0.01, true, false)).toBe(HO_BAY_MIN);
    expect(buocSanBay(0.2, 0.2, false, false)).toBe(0.2);
    expect(buocSanBay(0.2, 0.5, false, true)).toBeCloseTo(0.5);
    expect(buocSanBay(0.5, 3, false, true)).toBe(HO_BAY_CAT_CANH);
    // Cả hai phím: giữ nguyên.
    expect(buocSanBay(0.3, 0.3, true, true)).toBe(0.3);
  });
  it('chân không bao giờ dưới mặt + 0,05 m; dưới sàn thì kéo lên mượt, không nhảy vọt; không tự đáp', () => {
    expect(kepChanBay(9, 10, 1, 1 / 60)).toBeCloseTo(10 + HO_BAY_MIN);
    const y = kepChanBay(10.05, 10, 1, 1 / 60);
    expect(y).toBeGreaterThan(10.05);
    expect(y).toBeLessThan(10.2);
    expect(kepChanBay(10.05, 10, HO_BAY_MIN, 1)).toBeCloseTo(10.05);
    // Mô phỏng: giữ C 3 giây từ độ cao 1 m -> dừng ở 0,05 m, thả phím vẫn ở đó (không rơi, không bật lên 1 m).
    let san = HO_BAY_CAT_CANH; let chan = 101; const mat = 100; const cao = 1.7;
    for (let i = 0; i < 180; i += 1) {
      const mat0 = buocBay({ x: 0, y: chan + cao * 0.93, z: 0 }, 0, 0, { ngang: 0, doc: 0, len: false, xuong: true, nhanh: false }, 1 / 60, () => mat, cao * 0.93 + HO_BAY_MIN);
      chan = mat0.y - cao * 0.93;
      san = buocSanBay(san, chan - mat, true, false);
      chan = kepChanBay(chan, mat, san, 1 / 60);
    }
    expect(chan - mat).toBeCloseTo(HO_BAY_MIN, 3);
    for (let i = 0; i < 120; i += 1) { san = buocSanBay(san, chan - mat, false, false); chan = kepChanBay(chan, mat, san, 1 / 60); }
    expect(chan - mat).toBeCloseTo(HO_BAY_MIN, 3);
  });
  it('buocBay giữ mặc định 2 m cho nơi gọi cũ, nhận khoảng hở riêng', () => {
    const vao = { ngang: 0, doc: 0, len: false, xuong: true, nhanh: false };
    expect(buocBay({ x: 0, y: 2.5, z: 0 }, 0, 0, vao, 1, () => 0).y).toBe(2);
    expect(buocBay({ x: 0, y: 2.5, z: 0 }, 0, 0, vao, 1, () => 0, 1.63).y).toBeCloseTo(1.63);
  });
});

describe('H2 (d) - vòng ra-đa', () => {
  it('ngoài bán kính = 0; mờ dần ra rìa (trừ viền mảnh); tâm sáng', () => {
    expect(cuongDoRaDa(5, 0, 4, 0, false)).toBe(0);
    expect(cuongDoRaDa(0, 0, 4, 0, false)).toBe(1);
    expect(cuongDoRaDa(3.99, 0, 4, 0, true)).toBeLessThan(0.05);
  });
  it(`${SO_SONG} sóng lan RA ngoài theo thời gian`, () => {
    // Đỉnh sóng (s -> 1) ở k*SO_SONG - t/CHU_KY = n -> k tăng theo t.
    // Trên một tia cố định (tia quét đổi theo góc, không theo k): đỉnh trong khoảng 0,2-0,45 là sóng thứ nhất.
    const dinh = (t: number) => { let tot = -1; let kTot = 0; for (let k = 0.2; k < 0.45; k += 0.001) { const v = cuongDoRaDa(k * 10, 0, 10, t, false); if (v > tot) { tot = v; kTot = k; } } return kTot; };
    expect(dinh(0)).toBeCloseTo(1 / SO_SONG, 2);
    expect(dinh(0.1 * CHU_KY_SONG)).toBeCloseTo(1.1 / SO_SONG, 2);
  });
  it('tia quét quay theo thời gian; giảm chuyển động: tĩnh (không đổi theo t)', () => {
    const a = cuongDoRaDa(0, 5, 10, 0, false);
    const b = cuongDoRaDa(0, 5, 10, Math.PI / 2 / TOC_QUET, false);
    expect(Math.abs(a - b)).toBeGreaterThan(0.05);
    for (const t of [0, 0.7, 3.1]) expect(cuongDoRaDa(3, 4, 10, t, true)).toBeCloseTo(cuongDoRaDa(3, 4, 10, 0, true));
  });
  it('GLSL dùng đúng hằng số của lõi', () => {
    expect(GLSL_RA_DA).toContain(`k * ${SO_SONG.toFixed(1)}`);
    expect(GLSL_RA_DA).toContain(`/ ${CHU_KY_SONG.toFixed(3)}`);
    expect(GLSL_RA_DA).toContain(`t * ${TOC_QUET.toFixed(3)}`);
  });
  it('trên không: bay / dù luôn; rơi cao > 1,5 m; đứng đất / bơi thì không', () => {
    const o = { bay: false, du: false, doCaoChan: 0, dungDat: true, boi: false };
    expect(trenKhong(o)).toBe(false);
    expect(trenKhong({ ...o, bay: true })).toBe(true);
    expect(trenKhong({ ...o, du: true })).toBe(true);
    expect(trenKhong({ ...o, dungDat: false, doCaoChan: 4 })).toBe(true);
    expect(trenKhong({ ...o, dungDat: false, doCaoChan: 0.5 })).toBe(false);
    expect(trenKhong({ ...o, dungDat: false, boi: true, doCaoChan: 4 })).toBe(false);
  });
  it('vá shader: một lần mỗi vật liệu + khóa bộ đệm chương trình; main không còn vòng phẳng vẽ đè', () => {
    const c = readFileSync('src/the-gioi/chieu-ra-da.ts', 'utf8');
    expect(c).toContain('customProgramCacheKey');
    expect(c).toContain('userData[DA_VA]');
    const m = readFileSync('src/main.ts', 'utf8');
    expect(m).not.toContain('dungVongDap(');
    expect(m).toContain('raDa.dat(');
  });
});

describe('H2 (a, c) - lắp không bay vòng, mũi tên theo vị trí thật', () => {
  it('main không còn tạm chuyển thứ ba khi lắp; mũi tên dùng viTriBay khi bay', () => {
    const m = readFileSync('src/main.ts', 'utf8');
    const lap = m.slice(m.indexOf('const batDauLap'), m.indexOf('function huyLap'));
    expect(lap).not.toContain("gocNhin = 'thu-ba'");
    expect(m).toContain("cheDoDC === 'bay' ? vMuiTen.set(viTriBay.x");
  });
});

describe('H2 (e) - dáng bay theo vận tốc', () => {
  const vao = { tien: 0, ngang: 0, nhanh: false, tg: 0, quai: false, giam: true };
  it('bay thẳng: hai chân kéo SAU thân, gối hơi gập; lơ lửng: đùi hơi ra trước (đạp nhẹ)', () => {
    const di = dangBay({ ...vao, tien: 1 });
    expect(di.duiT).toBeGreaterThan(0.1); expect(di.duiP).toBeGreaterThan(0.1);
    expect(di.goiT).toBeGreaterThan(0.2);
    const lo = dangBay(vao);
    expect(lo.duiT).toBeLessThan(0);
  });
  it('lơ lửng đạp luân phiên theo thời gian (giảm chuyển động thì đứng yên)', () => {
    const a = dangBay({ ...vao, giam: false, tg: 0 });
    const b = dangBay({ ...vao, giam: false, tg: 0.7 });
    expect(Math.abs(a.duiT - b.duiT)).toBeGreaterThan(0.02);
    expect(dangBay({ ...vao, tg: 0.7 })).toEqual(dangBay({ ...vao, tg: 0 }));
  });
  it('động cơ đeo lưng: nắm quai khi bay thẳng (khuỷu gập ~1,9), rẽ thì dang tay - tay ngoài cua dang nhiều hơn', () => {
    const thang = dangBay({ ...vao, tien: 1, quai: true });
    expect(thang.khuyuT).toBeLessThan(-1.5);
    const rePhai = dangBay({ ...vao, tien: 0.3, ngang: 1, quai: true });
    expect(rePhai.khuyuT).toBeGreaterThan(-1);
    expect(rePhai.dangT).toBeGreaterThan(rePhai.dangP);
    expect(rePhai.dangT).toBeGreaterThan(thang.dangT + 0.3);
  });
  it('ghi vào đối tượng truyền vào (không cấp phát trong vòng lặp)', () => {
    const ra = taoDangBay();
    expect(dangBay({ ...vao, tien: 1 }, ra)).toBe(ra);
  });
});
