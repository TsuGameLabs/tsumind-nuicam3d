/** Đợt 4, Phase A4: bay nằm ngang, dù ram-air, ba loại dù, đáp đất ngay. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CAC_LOAI_DU, NHAN_LOAI_DU, THONG_SO_DU, TOC_DAP_NHANH, TRAN_DU, buocDu, docLoaiDu, type Du } from '../camera';
import { TU_DIEN_EN } from '../tu-dien-en';
import { nguonGame } from './nguon-game';

const phang = () => 0;
const chay = (du: Du, giay: number, len = false, huong = { x: 0, z: 0 }) => {
  let d = du;
  for (let t = 0; t < giay; t += 0.05) { const kq = buocDu(d, huong, 0.05, phang, len); d = kq.du; if (kq.chamDat) return { d, cham: true }; }
  return { d, cham: false };
};

describe('ba loại dù', () => {
  it('dù lượn hạ đều ~4,5 m/giây sau khi bung, phím cách không làm lên', () => {
    const a = chay({ x: 0, y: 200, z: 0, t: 5, loai: 'luon' }, 2, true).d;
    expect(200 - a.y).toBeCloseTo(9, 0);
  });
  it('dù động cơ: hạ chậm; giữ phím cách thì LÊN; không vượt trần', () => {
    expect(200 - chay({ x: 0, y: 200, z: 0, t: 0, loai: 'dong-co' }, 2).d.y).toBeCloseTo(2.4, 0);
    expect(chay({ x: 0, y: 50, z: 0, t: 0, loai: 'dong-co' }, 2, true).d.y).toBeGreaterThan(54);
    expect(chay({ x: 0, y: TRAN_DU - 1, z: 0, t: 0, loai: 'dong-co' }, 3, true).d.y).toBeLessThan(TRAN_DU + 0.5);
  });
  it('động cơ đeo lưng lên nhanh hơn dù động cơ; ngang nhanh hơn dù lượn', () => {
    expect(THONG_SO_DU['phan-luc'].len).toBeGreaterThan(THONG_SO_DU['dong-co'].len);
    const a = chay({ x: 0, y: 300, z: 0, t: 0, loai: 'luon' }, 2, false, { x: 1, z: 0 }).d;
    const b = chay({ x: 0, y: 300, z: 0, t: 0, loai: 'dong-co' }, 2, false, { x: 1, z: 0 }).d;
    expect(b.x).toBeGreaterThan(a.x * 1.5);
  });
  it('Đáp đất ngay: hạ 16 m/giây với MỌI loại, không lái ngang, kể cả đang giữ phím cách', () => {
    for (const loai of CAC_LOAI_DU) {
      const d = chay({ x: 0, y: 300, z: 0, t: 0, loai, nhanh: true }, 1, true, { x: 1, z: 1 }).d;
      expect(300 - d.y).toBeCloseTo(TOC_DAP_NHANH, 0);
      expect(d.x).toBe(0);
    }
  });
  it('chạm đất thì dừng, giữ loại dù trong trạng thái', () => {
    const kq = chay({ x: 0, y: 3, z: 0, t: 5, loai: 'phan-luc' }, 5);
    expect(kq.cham).toBe(true);
    expect(kq.d.loai).toBe('phan-luc');
  });
  it('đọc loại dù đã lưu; giá trị lạ -> dù lượn; nhãn có bản dịch', () => {
    expect(docLoaiDu('dong-co')).toBe('dong-co');
    expect(docLoaiDu('xyz')).toBe('luon');
    expect(docLoaiDu(null)).toBe('luon');
    expect(Object.values(NHAN_LOAI_DU).filter((x) => !(x in TU_DIEN_EN))).toEqual([]);
  });
});

describe('cánh dù ram-air (mô hình, kiểm bằng nguồn - module three.js cần DOM)', () => {
  const ma = readFileSync('src/the-gioi/du.ts', 'utf8');
  it('24 ô, sải 9 m, có miệng hút gió ở mép trước, ba hàng dây A/B/C + dây phanh xuống tay', () => {
    expect(ma).toContain('const SO_O = 24;');
    expect(ma).toContain('const SAI = 9;');
    expect(ma).toContain('MIỆNG HÚT GIÓ');
    for (const h of ["hang: 'A'", "hang: 'B'", "hang: 'C'", "hang: 'P'"]) expect(ma).toContain(h);
    expect(ma).toContain('treo.tayTrai');
  });
  // Đợt 5 P3 (người dùng 17/10): dáng bay đổi từ NẰM NGANG sang THẲNG ĐỨNG co một chân - kiểm ở dot-5-p3-p4.test.ts.
  it('main.ts: thân bay không còn xoay dọc theo hướng nhìn, chong chóng, dù vẽ sau khi đặt tư thế', () => {
    const m = nguonGame();
    expect(m).not.toContain('addScaledVector(vBay, -cauHinhNv.cao * 1.0)');
    // U3 (23/10/2026): thân bay đọc hướng thân (một nguồn sự thật, xoay mượt về `dk.xoay` - `loi/huong-than.ts`), không đọc `dk.xoay` trực tiếp.
    expect(m).toContain('nvThat.nhom.rotation.set(nghiengBay[0], nv.rotation.y, nghiengBay[1]);');
    expect(m).toContain('chongChong.quay(dt, '); // U5: quay theo tốc độ (hoạt cảnh lắp quay nhanh dần)
    expect(m.indexOf('du3d?.dat(hienDu')).toBeGreaterThan(m.indexOf('nvThat.capNhat(dt, tt, ngoi'));
  });
});
