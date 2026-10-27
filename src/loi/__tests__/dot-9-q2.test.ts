import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CLIP_VAO, DAI_VAO, MOC_NGAM_SAO, MOC_THIEN, buocChuyen, datThan, datThanChuyen } from '../dong-tac';
import { batDauGoi, giayLen, phaLen, type TuTheLen } from '../goi-xe';
import { matNguoiLai, matTheoDau, nenAnDau } from '../chuyen-canh';
import { caoTen, coTen, KHE_TEN } from '../nhan-ten';
import { TOC_BAY, TOC_BAY_NHANH, buocBay } from '../camera';
import { nguonGame } from './nguon-game';

const main = nguonGame();
const py = readFileSync('tools/blender/nhan-vat.py', 'utf8');
const ra = (): TuTheLen => ({ x: 0, z: 0, nang: 0, huong: 0, ngoi: false, k: 0 });

describe('Đợt 9 Q2 - Z29 động tác có chuyển tiếp', () => {
  it('ngắm sao: đứng (k=0) -> nằm (k=1) liền mạch, khớp tư thế nghỉ của động tác', () => {
    expect(datThanChuyen('nam-ngua', 1.7, 0)).toEqual({ xoayX: 0, nangY: 0, tien: 0 });
    const cuoi = datThanChuyen('nam-ngua', 1.7, 1);
    expect(cuoi.xoayX).toBeCloseTo(Math.PI / 2);
    expect(datThan('nam-ngua', 1.7, 3)).toEqual(cuoi);
    // Không có bước nhảy: 400 bước nhỏ, mỗi bước đổi < 3 cm / 0,03 rad.
    let truoc = datThanChuyen('nam-ngua', 1.7, 0);
    for (let i = 1; i <= 400; i += 1) {
      const nay = datThanChuyen('nam-ngua', 1.7, i / 400);
      expect(Math.abs(nay.nangY - truoc.nangY) + Math.abs(nay.tien - truoc.tien)).toBeLessThan(0.03);
      expect(Math.abs(nay.xoayX - truoc.xoayX)).toBeLessThan(0.03);
      truoc = nay;
    }
  });
  it('ba pha: xổm (thân hạ, chưa ngửa) -> ngồi duỗi chân (mông chạm đất) -> ngả lưng quanh hông', () => {
    const xom = datThanChuyen('nam-ngua', 1.7, MOC_NGAM_SAO[0]);
    expect(xom.xoayX).toBe(0);
    expect(xom.nangY).toBeLessThan(-0.3);
    const ngoi = datThanChuyen('nam-ngua', 1.7, MOC_NGAM_SAO[1]);
    expect(ngoi.xoayX).toBe(0);
    // Xương chậu (0,53 chiều cao trên gốc) cách đất ~12 cm.
    expect(0.53 * 1.7 + ngoi.nangY).toBeCloseTo(0.12, 2);
    const giua = datThanChuyen('nam-ngua', 1.7, 0.8);
    // Xoay quanh HÔNG: hông giữ nguyên chỗ (độ cao + vị trí dọc) trong lúc ngả lưng.
    const hong = (t: { xoayX: number; nangY: number; tien: number }) => [t.nangY + 0.53 * 1.7 * Math.cos(t.xoayX), t.tien - 0.53 * 1.7 * Math.sin(t.xoayX)];
    expect(hong(giua)[0]).toBeCloseTo(hong(ngoi)[0], 5);
    expect(hong(giua)[1]).toBeCloseTo(hong(ngoi)[1], 5);
  });
  it('ngồi thiền: xổm rồi hạ mông, tư thế cuối = tư thế nghỉ (xương chậu cách đất 12 cm)', () => {
    const cuoi = datThanChuyen('ngoi-dat', 1.6, 1);
    expect(datThan('ngoi-dat', 1.6, 0)).toEqual(cuoi);
    expect(cuoi.nangY).toBeCloseTo(-(0.53 * 1.6 - 0.12));
    expect(datThanChuyen('ngoi-dat', 1.6, MOC_THIEN).nangY).toBeGreaterThan(cuoi.nangY);
  });
  it('pha tăng theo thời gian clip, đứng dậy nhanh hơn; động tác không chuyển tiếp luôn 1', () => {
    expect(buocChuyen('nam-ngua', 0, DAI_VAO['nam-ngua']! / 2, false)).toBeCloseTo(0.5);
    expect(buocChuyen('nam-ngua', 1, 0.5, true)).toBeLessThan(0.75);
    expect(buocChuyen('dung', 0, 0.01, false)).toBe(1);
    expect(CLIP_VAO['nam-ngua']).toBe('ngam-sao-vao');
  });
  it('HỢP ĐỒNG với Blender: cùng mốc pha + góc xổm; Múa võ, Nhảy hiện đại làm lại có bám chân xuống đất', () => {
    expect(py).toContain(`CHUYEN_NGAM_SAO = (${MOC_NGAM_SAO[0]}, ${MOC_NGAM_SAO[1]})`);
    expect(py).toContain(`CHUYEN_THIEN = ${MOC_THIEN}`);
    expect(py).toMatch(/def _xom\(\):[\s\S]*?\('X', -1\.4\)\][\s\S]*?\('X', 2\.2\)\]/);
    expect(py).toContain("tao_hanh_dong('ngam-sao-vao', 48, ngam_sao_vao)");
    expect(py).toContain("tao_hanh_dong('thien-vao', 36, thien_vao)");
    expect(DAI_VAO['nam-ngua']).toBe(48 / 24);
    expect(DAI_VAO['ngoi-dat']).toBe(36 / 24);
    expect(py).toContain("tao_hanh_dong('vo', 144, vo)");
    expect(py).toContain("tao_hanh_dong('nhay-mua', 96, nhay_mua)");
    expect(py).toContain("chau.keyframe_insert('location', frame=k + 1)");
  });
  it('main: thôi động tác = đứng dậy từ từ (người chưa đi được), tua clip theo pha', () => {
    expect(main).toContain('if (raTu) { huong = { x: 0, z: 0 }; vao.nhay = false; }');
    expect(main).toContain('nvThat.capNhat(dt, tt, ngoi, bay || phanLuc ? 1 : 0, phaClip, tayDung, dangBayNay);'); // U5: + đích IK tay khi lắp chong chóng
    expect(readFileSync('src/the-gioi/mo-hinh.ts', 'utf8')).toContain('a.timeScale = phaClip === undefined ? 1 : 0;');
  });
});

describe('Đợt 9 Q2 - Z19 lên xe có hoạt cảnh', () => {
  const g0 = batDauGoi('o-to', 0, 0, 0);
  it('quay mặt vào xe trước, rồi bước từ chỗ đứng tới chỗ ngồi, cuối cùng nhìn theo mũi xe', () => {
    const g = { ...g0, pha: 'len' as const, tLen: 0, tuCho: g0.cua, huongTu: Math.PI, cho: [g0.den[0] - 0.4, g0.den[1]] as [number, number], nangCuoi: -0.3 };
    const dau = phaLen(g, ra());
    expect([dau.x, dau.z]).toEqual(g0.cua);
    expect(dau.huong).toBeCloseTo(Math.PI);
    const quay = phaLen({ ...g, tLen: 0.3 * giayLen('o-to') }, ra());
    expect([quay.x, quay.z]).toEqual(g0.cua);
    // Hướng vào xe: từ cửa (bên trái xe) nhìn sang phải.
    expect(Math.cos(quay.huong - Math.atan2(-(g.cho[0] - g0.cua[0]), -(g.cho[1] - g0.cua[1])))).toBeCloseTo(1, 5);
    const cuoi = phaLen({ ...g, tLen: giayLen('o-to') }, ra());
    expect(cuoi.x).toBeCloseTo(g.cho[0]);
    expect(cuoi.z).toBeCloseTo(g.cho[1]);
    expect(cuoi.nang).toBeCloseTo(-0.3);
    expect(Math.cos(cuoi.huong - g0.huong)).toBeCloseTo(1, 5);
    expect(cuoi.ngoi).toBe(true);
  });
  it('xe hai bánh: vắt chân (người nhấc lên giữa chừng), nhanh hơn ô tô', () => {
    const g = batDauGoi('xe-may', 0, 0, 1);
    expect(giayLen('xe-may')).toBeLessThan(giayLen('o-to'));
    const giua = phaLen({ ...g, pha: 'len', tLen: 0.55 * giayLen('xe-may') }, ra());
    expect(giua.nang).toBeGreaterThan(0.1);
  });
  it('main: pha `len` + camera quay dần ra sau xe, xong thì chuyển cảnh mượt (không nhảy)', () => {
    expect(main).toContain("goiXe.pha = 'len'; goiXe.tLen = 0;");
    expect(main).toContain('xoayLen = { tu: dk.xoay, den: dk.xoay + lech');
    expect(main).toContain("if (g.pha === 'len') batChuyenCanh(2, 0);");
  });
});

describe('Đợt 9 Q2 - Z30 góc thứ nhất khi lái', () => {
  it('mắt theo xương đầu: trên + trước gốc đầu, chỉ kẹp sát trần 6 cm (trước đây lùi 0,2 m + trần 0,14 m)', () => {
    const m = matTheoDau({ x: -0.35, y: 1.1, z: 0.1 }, 1.7, null);
    expect(m.y).toBeCloseTo(1.185);
    expect(m.z).toBeCloseTo(0.01);
    expect(matTheoDau({ x: 0, y: 1.1, z: 0 }, 1.7, 1.2).y).toBeCloseTo(1.14);
    // So với cách cũ ở ô tô: mắt cao hơn và không còn lùi sau đầu.
    const cu = matNguoiLai({ x: 0, y: 0.5, z: 0.2 }, 1.7, false);
    expect(cu.z).toBeGreaterThan(0.2);
  });
  it('đầu chỉ thu khi camera đã vào tới đầu lúc đang chuyển góc nhìn', () => {
    expect(nenAnDau(true, true, 1.5)).toBe(false);
    expect(nenAnDau(true, true, 0.1)).toBe(true);
    expect(nenAnDau(false, true, 0.1)).toBe(true);
    expect(nenAnDau(false, true, 0.8)).toBe(false);
    expect(nenAnDau(true, false, 9)).toBe(true);
    expect(main).toContain('const anDauNay = nenAnDau(ngoiTrong, Boolean(chuyen), kcDauCam);');
    expect(main).toContain('m = matTheoDau({ x: lxDau[0].x, y: lxDau[1].x, z: lxDau[2].x }, cauHinhNv.cao, tran ?? null);');
  });
});

describe('Đợt 9 Q2 - Z21 tên trên đầu, Z23 bay chậm hơn', () => {
  it('bảng tên bám xương đầu (nằm thì thấp xuống), không có xương thì theo chiều cao; to dần theo khoảng cách', () => {
    expect(caoTen(1.6, 0, 1.7, false)).toBeCloseTo(1.6 + KHE_TEN);
    expect(caoTen(0.3, 0, 1.7, false)).toBeLessThan(1);
    expect(caoTen(null, 0, 1.5, false)).toBeLessThan(caoTen(null, 0, 1.8, false));
    expect(caoTen(null, 0, 1.7, true)).toBeGreaterThan(caoTen(null, 0, 1.7, false));
    expect(coTen(5)).toBe(1);
    expect(coTen(32)).toBe(2);
    expect(coTen(500)).toBe(3);
    expect(readFileSync('src/the-gioi/nguoi-choi-khac.ts', 'utf8')).toContain('v.that.viTriDau(vDau)');
  });
  it('bay tự do 12 / 36 m/giây (trước 45 / 160)', () => {
    expect([TOC_BAY, TOC_BAY_NHANH]).toEqual([12, 36]);
    expect(buocBay({ x: 0, y: 300, z: 0 }, 0, 0, { ngang: 0, doc: 1, len: false, nhanh: true }, 1, () => 0).z).toBeCloseTo(-36);
  });
});
