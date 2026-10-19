/**
 * CỎ VÀ CÂY BỤI GẦN NGƯỜI CHƠI (mục 8.2) - phần THUẦN. Không rải cả xã (hàng triệu bụi): chỉ sinh trong một vòng tròn quanh
 * người chơi, trên lưới ô `BUOC` mét cố định trong hệ tọa độ cảnh và băm TẤT ĐỊNH theo ô - đi đi lại lại vẫn thấy đúng bụi cỏ
 * cũ. Chỗ ảnh vệ tinh xanh đậm (rừng) ra cây bụi; chỗ còn lại ra cỏ thưa hơn; dốc quá 38 độ, hồ nước, ngoài xã thì không có.
 */
import { bam } from './cay';

export const BUOC_CO = 5;
export interface Bui { loai: 'bui' | 'co'; x: number; z: number; tiLe: number; xoay: number }
export interface DauVaoCo {
  trongXa: (x: number, z: number) => boolean;
  trongNuoc: (x: number, z: number) => boolean;
  doc: (x: number, z: number) => number;
  rung: (x: number, z: number) => number;
}

export const sinhBui = (v: DauVaoCo, tamX: number, tamZ: number, banKinh: number, toiDa: number): Bui[] => {
  const ra: Bui[] = [];
  const c0 = Math.floor((tamX - banKinh) / BUOC_CO);
  const c1 = Math.ceil((tamX + banKinh) / BUOC_CO);
  const r0 = Math.floor((tamZ - banKinh) / BUOC_CO);
  const r1 = Math.ceil((tamZ + banKinh) / BUOC_CO);
  for (let r = r0; r <= r1 && ra.length < toiDa; r += 1) {
    for (let c = c0; c <= c1 && ra.length < toiDa; c += 1) {
      const x = (c + bam(c, r, 21)) * BUOC_CO;
      const z = (r + bam(c, r, 22)) * BUOC_CO;
      if (Math.hypot(x - tamX, z - tamZ) > banKinh) continue;
      if (!v.trongXa(x, z) || v.trongNuoc(x, z) || v.doc(x, z) > 38) continue;
      const rung = v.rung(x, z);
      const xs = bam(c, r, 23);
      const loai = rung > 0.15 && xs < 0.55 ? 'bui' : xs < 0.42 ? 'co' : null;
      if (loai) ra.push({ loai, x, z, tiLe: 0.7 + bam(c, r, 24) * 0.8, xoay: bam(c, r, 25) * Math.PI * 2 });
    }
  }
  return ra;
};
