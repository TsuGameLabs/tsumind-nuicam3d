/**
 * KHU DÂN CƯ VEN ĐƯỜNG (mục 8.5) - phần THUẦN: đặt nhà MẪU dọc các tuyến đường của OpenStreetMap.
 *
 * OSM chỉ có 14 công trình cho cả xã nên cảnh trống trơn. Không có dữ liệu mở về từng căn nhà (và cũng không được dựng lại nhà
 * cụ thể của ai - mục 11.1), nên nhà được SUY RA: đi dọc đường, chỗ nào ảnh vệ tinh cho thấy đất xây dựng (sáng, không xanh lá)
 * thì đặt một căn nhà mẫu quay mặt ra đường; giữa đồng thì chỉ lác đác. TẤT ĐỊNH (băm theo tuyến + quãng) - quay lại vẫn thấy
 * đúng căn nhà cũ. Đây là minh hoạ khu dân cư, KHÔNG phải bản đồ nhà thật.
 */
import { bam } from './cay';
import { daiTuyen, diemTrenTuyen } from './tuyen-duong';

/** Nhà sàn đã BỎ khỏi bộ nhà mẫu (người dùng chốt 13/10/2026). */
export type MauNha = 'nha-pho' | 'nha-cap-4' | 'nha-ton' | 'quan';
export const CAC_MAU_NHA: MauNha[] = ['nha-pho', 'nha-cap-4', 'nha-ton', 'quan'];
export interface NhaMau { mau: MauNha; x: number; z: number; huong: number; son: number }

/** Điểm ảnh vệ tinh (0..255) có phải đất xây dựng / sân / đường không: đủ sáng và KHÔNG ngả xanh lá. */
export const laDatXayDung = (r: number, g: number, b: number): boolean => (r + g + b) / 765 > 0.38 && g <= Math.max(r, b) + 6;

export interface DauVaoKhuDanCu {
  duong: Array<{ rong: number; diem: Array<[number, number]> }>;
  trongXa: (x: number, z: number) => boolean;
  trongNuoc: (x: number, z: number) => boolean;
  doc: (x: number, z: number) => number;
  xayDung: (x: number, z: number) => boolean;
  /** Các điểm phải chừa ra (công trình thật của OSM, cột mốc địa danh): không đặt nhà mẫu trong 22 m quanh đó. */
  tranh: Array<[number, number]>;
}

const BUOC = 22;
const O_CHONG = 15;

const chonMau = (rong: number, t: number): MauNha => {
  if (rong >= 6) return t < 0.45 ? 'nha-pho' : t < 0.6 ? 'quan' : t < 0.85 ? 'nha-cap-4' : 'nha-ton';
  return t < 0.52 ? 'nha-cap-4' : t < 0.9 ? 'nha-ton' : 'quan';
};

export const sinhNhaVenDuong = (v: DauVaoKhuDanCu, toiDa: number): NhaMau[] => {
  const ra: NhaMau[] = [];
  const daChiem = new Set<string>();
  const o = (x: number, z: number) => `${Math.floor(x / O_CHONG)}|${Math.floor(z / O_CHONG)}`;
  for (const [x, z] of v.tranh) for (let dx = -1; dx <= 1; dx += 1) for (let dz = -1; dz <= 1; dz += 1) daChiem.add(o(x + dx * O_CHONG, z + dz * O_CHONG));
  v.duong.forEach((du, soTuyen) => {
    if (du.rong < 3 || du.diem.length < 2) return;
    const dai = daiTuyen(du.diem);
    for (let k = 0, s = BUOC / 2; s < dai && ra.length < toiDa; k += 1, s += BUOC) {
      for (const ben of [1, -1]) {
        const h = (n: number) => bam(soTuyen * 2 + (ben === 1 ? 0 : 1), k, n);
        const p = diemTrenTuyen(du.diem, s);
        // Pháp tuyến của đường (vuông góc hướng đi). Hướng đi = (-sin, -cos) của `huong`.
        const nx = -Math.cos(p.huong) * ben;
        const nz = Math.sin(p.huong) * ben;
        const lui = du.rong / 2 + 8 + h(41) * 5;
        const x = p.x + nx * lui;
        const z = p.z + nz * lui;
        if (!v.trongXa(x, z) || v.trongNuoc(x, z) || v.doc(x, z) > 14) continue;
        if (h(42) > (v.xayDung(x, z) ? 0.78 : 0.035)) continue;
        const khoa = o(x, z);
        if (daChiem.has(khoa)) continue;
        daChiem.add(khoa);
        // Mặt tiền (+Z của mô hình) quay về phía đường = ngược pháp tuyến.
        ra.push({ mau: chonMau(du.rong, h(43)), x, z, huong: Math.atan2(-nx, -nz), son: Math.floor(h(44) * 8) });
        if (ra.length >= toiDa) break;
      }
    }
  });
  return ra;
};
