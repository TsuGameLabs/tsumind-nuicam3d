/**
 * KHU DÂN CƯ VEN ĐƯỜNG (mục 8.5) - phần THUẦN: đặt nhà MẪU dọc các tuyến đường của OpenStreetMap.
 *
 * OSM chỉ có 14 công trình cho cả xã nên cảnh trống trơn. Không có dữ liệu mở về từng căn nhà (và cũng không được dựng lại nhà
 * cụ thể của ai - mục 11.1), nên nhà được SUY RA: đi dọc đường, chỗ nào ảnh vệ tinh cho thấy đất xây dựng (sáng, không xanh lá)
 * thì đặt một căn nhà mẫu quay mặt ra đường; giữa đồng thì chỉ lác đác. TẤT ĐỊNH (băm theo tuyến + quãng) - quay lại vẫn thấy
 * đúng căn nhà cũ. Đây là minh họa khu dân cư, KHÔNG phải bản đồ nhà thật.
 */
import { bam } from './cay';
import { daiTuyen, diemTrenTuyen } from './tuyen-duong';

import { diemMatBang } from './cong-trinh';
/** Nhà sàn đã BỎ khỏi bộ nhà mẫu (người dùng chốt 13/10/2026). */
// Đợt 3 ngày 14/10/2026: `nha-pho` là nhà CẤP BỐN xám mái tôn cửa kéo (không còn nhà hai tầng vàng); `nha-pho-ghe` = cùng mẫu có ghế đá trước sân.
export type MauNha = 'nha-pho' | 'nha-pho-ghe' | 'nha-cap-4' | 'nha-ton' | 'quan';
export const CAC_MAU_NHA: MauNha[] = ['nha-pho', 'nha-pho-ghe', 'nha-cap-4', 'nha-ton', 'quan'];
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
  // Khoảng 1/5 nhà mặt tiền có ghế đá trước sân (0,36-0,45 trong 0-0,45).
  if (rong >= 6) return t < 0.36 ? 'nha-pho' : t < 0.45 ? 'nha-pho-ghe' : t < 0.6 ? 'quan' : t < 0.85 ? 'nha-cap-4' : 'nha-ton';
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

/** Kích thước mặt bằng của một mẫu nhà (mét): rộng theo mặt tiền (X), sâu (Z), cao; `tam` = tâm hộp bao trong tọa độ mô hình. */
export interface KichNha { rong: number; sau: number; cao: number; tam: [number, number, number] }

/** Bốn góc + tâm mặt bằng của một căn nhà đã quay (tọa độ cảnh), co / nới `le` mét. */
export const gocNha = (n: Pick<NhaMau, 'x' | 'z' | 'huong'>, k: KichNha, le = 0): Array<[number, number]> => {
  const [s, c] = [Math.sin(n.huong), Math.cos(n.huong)];
  const dat = (lx: number, lz: number): [number, number] => { const [x, z] = [lx + k.tam[0], lz + k.tam[2]]; return [n.x + x * c + z * s, n.z - x * s + z * c]; };
  const [a, b] = [k.rong / 2 + le, k.sau / 2 + le];
  return [dat(0, 0), dat(a, b), dat(a, -b), dat(-a, b), dat(-a, -b)];
};

/**
 * LỌC NHÀ CHỒNG LẤN (đợt 2 ngày 13/10/2026, Phase 3): bỏ căn nào có góc nằm trên MẶT ĐƯỜNG (ngã ba, đường cắt ngang phía sau - lưới
 * ô 15 m lúc sinh không biết tới các đường khác) và căn nào đè lên căn đã nhận (hai tuyến đường sát nhau cùng đặt nhà vào một chỗ).
 * Giữ thứ tự: căn đứng trước được ưu tiên - kết quả tất định.
 */
export const locNhaChong = (ds: NhaMau[], kich: Partial<Record<MauNha, KichNha>>, trenDuong: (x: number, z: number, le: number) => boolean): NhaMau[] => {
  const O = 24;
  const luoi = new Map<string, Array<{ x: number; z: number; r: number }>>();
  const ra: NhaMau[] = [];
  for (const n of ds) {
    const k = kich[n.mau];
    if (!k) { ra.push(n); continue; }
    if (gocNha(n, k, 0.3).some(([x, z]) => trenDuong(x, z, 0.5))) continue;
    // Đợt 5 P5: thử cả lưới 5 x 5 trên mặt bằng - đường chạy ngang giữa một cạnh (hẻm sau nhà, ngã ba) lọt qua phép thử năm điểm cũ.
    { const [tx, tz] = gocNha(n, k)[0]; if (diemMatBang(tx, tz, n.huong, k.rong + 0.6, k.sau + 0.6).some(([x, z]) => trenDuong(x, z, 0.3))) continue; }
    // Hai căn coi là đè nhau khi tâm cách nhau dưới 85% tổng "bán kính mặt bằng" (nửa cạnh ngắn + nửa cạnh dài chia đôi).
    const r = (k.rong + k.sau) / 4;
    const [cx, cz] = gocNha(n, k)[0];
    const [ox, oz] = [Math.floor(cx / O), Math.floor(cz / O)];
    let de = false;
    for (let a = ox - 1; a <= ox + 1 && !de; a += 1) for (let b = oz - 1; b <= oz + 1 && !de; b += 1) {
      for (const q of luoi.get(`${a}|${b}`) ?? []) if (Math.hypot(q.x - cx, q.z - cz) < (q.r + r) * 0.85) { de = true; break; }
    }
    if (de) continue;
    const kh = `${ox}|${oz}`;
    (luoi.get(kh) ?? luoi.set(kh, []).get(kh)!).push({ x: cx, z: cz, r });
    ra.push(n);
  }
  return ra;
};
