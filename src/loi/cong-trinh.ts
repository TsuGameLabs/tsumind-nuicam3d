/**
 * CÔNG TRÌNH CÔNG CỘNG (đợt 13/10/2026, Phase 6) - phần THUẦN: địa danh nào được dựng công trình gì, đặt ở đâu, quay mặt về đâu.
 * Mô hình là MẪU CHUNG theo kiểu thường gặp (`tools/blender/cong-trinh.py`) - giống KIỂU, không cam kết giống công trình thật.
 * Cơ quan lấy `kieu` từ `quantri./cms/map-3d` (migration 224); địa danh du lịch đoán theo TÊN và loại.
 * Tượng, điện thờ, tháp KHÔNG dựng phỏng đoán (người dùng chốt 12/10 và 13/10: chờ quét tại chỗ) - vẫn là cột mốc.
 */
import type { Poi } from './poi';
import { boDau } from './so-tay';

export const CAC_MAU_CONG_TRINH = ['tru-so', 'van-phong-ap', 'cong-an', 'tram-y-te', 'truong-hoc', 'cho', 'chua-khmer', 'chua', 'cong-chao'] as const;
export type MauCongTrinh = (typeof CAC_MAU_CONG_TRINH)[number];

/** Khuôn viên của từng mẫu (mét): rộng theo mặt tiền x sâu. Khớp `mong(...)` trong kịch bản Blender. */
export const KICH_CONG_TRINH: Record<MauCongTrinh, { rong: number; sau: number }> = {
  'tru-so': { rong: 40, sau: 32 }, 'van-phong-ap': { rong: 18, sau: 16 }, 'cong-an': { rong: 30, sau: 26 }, 'tram-y-te': { rong: 28, sau: 22 },
  'truong-hoc': { rong: 52, sau: 40 }, cho: { rong: 40, sau: 30 }, 'chua-khmer': { rong: 36, sau: 44 }, chua: { rong: 34, sau: 42 }, 'cong-chao': { rong: 24, sau: 6 },
};
export const banKinh = (m: MauCongTrinh): number => Math.hypot(KICH_CONG_TRINH[m].rong, KICH_CONG_TRINH[m].sau) / 2;

/** Chùa Khmer (Nam tông) nhận theo tên: từ Khmer phiên âm hay gặp ở vùng Bảy Núi, hoặc chữ "Khmer". */
const LA_KHMER = /khmer|kho ?me|svai|svay|chau |soai|som($| )|wat |ta ?pa|prey|krang/;

/**
 * Địa danh là CỔNG một khu vui chơi / du lịch (cổng chào + điểm xuất phát): "KDL ...", "Khu du lịch ...", "Lâm viên ...", "Công viên
 * nước ..." (CT2a: đổi tên "KDL Lâm Viên Núi Cấm" -> "Công viên nước Thanh Long" không làm mất cổng chào / điểm xuất phát).
 */
export const laCongKhu = (ten: string): boolean => /(^| )(kdl|khu du lich|lam vien|cong vien nuoc)( |$)/.test(boDau(ten).replace(/\s+/g, ' ').trim());

/** Mẫu công trình của một địa danh, hoặc `null` = chỉ có cột mốc. */
export const mauCuaPoi = (p: Pick<Poi, 'ten' | 'loai' | 'kieu'>): MauCongTrinh | null => {
  const ten = boDau(p.ten).replace(/\s+/g, ' ').trim();
  if (p.kieu) {
    // Cơ quan, đơn vị: kiểu do cán bộ chọn (hoặc máy chủ đoán). Văn phòng ấp nhỏ hơn hẳn trụ sở xã.
    if (p.kieu === 'tru-so') return /(^| )ap( |$)|van phong ap|nha van hoa/.test(ten) ? 'van-phong-ap' : 'tru-so';
    if (p.kieu === 'y-te') return 'tram-y-te';
    if (p.kieu === 'khac') return null;
    return p.kieu;
  }
  if (/^cho /.test(ten)) return 'cho';
  if (p.loai === 'tin-nguong' && /^(chua|thien vien|tinh xa|tu vien)( |$)/.test(ten)) return LA_KHMER.test(ten) ? 'chua-khmer' : 'chua';
  if (p.loai === 'tham-quan' && laCongKhu(ten)) return 'cong-chao';
  return null;
};

type Diem = [number, number];
/** Điểm gần nhất trên một đoạn thẳng. */
const ganTrenDoan = (x: number, z: number, a: Diem, b: Diem): { x: number; z: number; kc: number } => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const dai2 = dx * dx + dz * dz;
  const t = dai2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / dai2)) : 0;
  const [px, pz] = [a[0] + dx * t, a[1] + dz * t];
  return { x: px, z: pz, kc: Math.hypot(px - x, pz - z) };
};

/**
 * Góc quay quanh trục Y để MẶT TRƯỚC (hướng -Z của mô hình) nhìn ra con đường gần nhất trong `tamXa` mét; không có đường thì nhìn
 * về hướng nam (góc PI - mặt tiền đón nắng, quy ước tạm). Cũng trả điểm trên đường (cho cổng chào đứng ngay mép đường).
 */
export const huongRaDuong = (x: number, z: number, duong: ReadonlyArray<{ diem: Diem[] }>, tamXa = 150): { huong: number; duong: { x: number; z: number; kc: number } | null } => {
  let gan: { x: number; z: number; kc: number } | null = null;
  for (const d of duong) {
    for (let i = 1; i < d.diem.length; i += 1) {
      // Lọc thô theo hộp bao trước khi tính chính xác.
      const [a, b] = [d.diem[i - 1], d.diem[i]];
      if (Math.min(a[0], b[0]) - x > tamXa || x - Math.max(a[0], b[0]) > tamXa || Math.min(a[1], b[1]) - z > tamXa || z - Math.max(a[1], b[1]) > tamXa) continue;
      const g = ganTrenDoan(x, z, a, b);
      if (g.kc <= tamXa && (!gan || g.kc < gan.kc)) gan = g;
    }
  }
  if (!gan || gan.kc < 0.5) return { huong: Math.PI, duong: gan };
  return { huong: Math.atan2(-(gan.x - x), -(gan.z - z)), duong: gan };
};

export interface ViTriCongTrinh { ma: string; mau: MauCongTrinh; x: number; z: number; huong: number }

/** Thứ tự ưu tiên khi hai khuôn viên chồng lên nhau: công trình đứng trước trong danh sách giữ chỗ, cái sau chỉ còn cột mốc. */
const UU_TIEN: MauCongTrinh[] = ['tru-so', 'cho', 'chua-khmer', 'chua', 'truong-hoc', 'tram-y-te', 'cong-an', 'van-phong-ap', 'cong-chao'];

/**
 * Xếp công trình cho danh sách địa danh: chọn mẫu, quay mặt ra đường, BỎ cái chồng lên công trình đã đặt (các phòng ban chung một
 * khuôn viên trụ sở; trường mẫu giáo sát vách trụ sở xã...). Hai khuôn viên được coi là chồng khi tâm cách nhau dưới 80% tổng bán kính.
 * Cổng chào đứng ngay trên con đường gần nhất (trong 60 m), quay dọc theo... mặt cổng vuông góc với đường.
 */
export const xepCongTrinh = (
  poi: ReadonlyArray<Pick<Poi, 'ma' | 'ten' | 'loai' | 'kieu' | 'x' | 'z'>>, duong: ReadonlyArray<{ diem: Diem[] }>, trongXa: (x: number, z: number) => boolean,
): ViTriCongTrinh[] => {
  const ungVien = poi.map((p) => ({ p, mau: mauCuaPoi(p) })).filter((u): u is { p: typeof poi[number]; mau: MauCongTrinh } => u.mau !== null && trongXa(u.p.x, u.p.z))
    .sort((a, b) => UU_TIEN.indexOf(a.mau) - UU_TIEN.indexOf(b.mau));
  const ra: ViTriCongTrinh[] = [];
  for (const { p, mau } of ungVien) {
    // Cùng mẫu trong 120 m = các phòng ban của MỘT cơ quan (mỗi phòng một điểm trên bản đồ 2D) - không dựng hai trụ sở cạnh nhau.
    if (ra.some((c) => { const kc = Math.hypot(c.x - p.x, c.z - p.z); return kc < (banKinh(c.mau) + banKinh(mau)) * 0.8 || (c.mau === mau && kc < 120); })) continue;
    const h = huongRaDuong(p.x, p.z, duong, mau === 'cong-chao' ? 60 : 150);
    if (mau === 'cong-chao' && h.duong && h.duong.kc > 0.5) {
      // Cổng bắc ngang đường: đặt lên tim đường, giữ hướng nhìn từ địa danh ra (cổng vuông góc với lối vào).
      ra.push({ ma: p.ma, mau, x: h.duong.x, z: h.duong.z, huong: h.huong });
    } else ra.push({ ma: p.ma, mau, x: p.x, z: p.z, huong: h.huong });
  }
  return ra;
};

/** Điểm đứng trước CỔNG của một công trình (cách mép trước khuôn viên `cach` mét) - chỗ đặt người chơi khi dịch chuyển tới. */
export const truocCong = (c: ViTriCongTrinh, cach = 7): { x: number; z: number } => {
  const xa = KICH_CONG_TRINH[c.mau].sau / 2 + cach;
  return { x: c.x - Math.sin(c.huong) * xa, z: c.z - Math.cos(c.huong) * xa };
};

/**
 * Đợt 8 P1 - CHỖ CẮM BẢNG TÊN của địa danh có khuôn viên: NGOÀI hàng rào phía trước, lệch sang phải cổng (cổng ở giữa mặt tiền),
 * mặt bảng nhìn ra đường. Trước đây bảng cắm cạnh cột mốc (giữa NHÀ) nên chìm trong khối nhà - "không thấy tên cơ quan". THUẦN.
 */
export const viTriBangCong = (c: ViTriCongTrinh): { x: number; z: number; huong: number } => {
  const rong = KICH_CONG_TRINH[c.mau].rong;
  const g = truocCong(c, 1.6);
  const ngang = Math.min(rong / 2 - 2, Math.max(4.5, rong * 0.22));
  return { x: g.x + Math.cos(c.huong) * ngang, z: g.z - Math.sin(c.huong) * ngang, huong: Math.atan2(-Math.sin(c.huong), -Math.cos(c.huong)) };
};

/** Điểm (x, z) có nằm trong khuôn viên một công trình không (hình chữ nhật đã quay, nới thêm `le` mét). */
export const trongKhuonVien = (c: ViTriCongTrinh, x: number, z: number, le = 0): boolean => {
  const [dx, dz] = [x - c.x, z - c.z];
  const [s, k] = [Math.sin(c.huong), Math.cos(c.huong)];
  // Tọa độ riêng của công trình: trục "trước" là (-sin, -cos).
  const truoc = -dx * s - dz * k;
  const ngang = dx * k - dz * s;
  return Math.abs(ngang) <= KICH_CONG_TRINH[c.mau].rong / 2 + le && Math.abs(truoc) <= KICH_CONG_TRINH[c.mau].sau / 2 + le;
};

/**
 * ĐỢT 5 P5 - KHÔNG LẤN LÒNG ĐƯỜNG / VỈA HÈ. Điểm lấy mẫu trên MẶT BẰNG một hình chữ nhật đã quay (lưới `chia` x `chia` + chu vi):
 * bản cũ chỉ thử tâm + bốn góc nên đường chạy ngang GIỮA một cạnh dài (ngã ba, hẻm sau nhà) lọt qua. THUẦN.
 */
export const diemMatBang = (x: number, z: number, huong: number, rong: number, sau: number, chia = 4): Array<[number, number]> => {
  const [s, c] = [Math.sin(huong), Math.cos(huong)];
  const ra: Array<[number, number]> = [];
  for (let i = 0; i <= chia; i += 1) for (let k = 0; k <= chia; k += 1) {
    const lx = (i / chia - 0.5) * rong;
    const lz = (k / chia - 0.5) * sau;
    ra.push([x + lx * c + lz * s, z - lx * s + lz * c]);
  }
  return ra;
};

/**
 * Đẩy một công trình (khuôn viên chữ nhật) RA KHỎI dải đường + vỉa hè: tìm điểm mặt bằng lấn sâu nhất, dời tâm theo hướng từ tim
 * đường tới điểm đó đúng phần lấn + `le` m; lặp tối đa 12 lần (hai đường kẹp hai bên thì dừng ở chỗ lấn ít nhất). `lan(x, z)` trả
 * phần lấn (m, > 0 = đang trên đường / hè) và điểm gần nhất trên tim đường, null = không lấn. THUẦN.
 */
export const luiKhoiDuong = (
  c: { x: number; z: number; huong: number }, rong: number, sau: number,
  lan: (x: number, z: number) => { sau: number; x: number; z: number } | null, le = 0.6,
): { x: number; z: number; daDoi: number } => {
  let { x, z } = c;
  let daDoi = 0;
  for (let lan0 = 0; lan0 < 12; lan0 += 1) {
    let toi: { sau: number; px: number; pz: number; x: number; z: number } | null = null;
    for (const [px, pz] of diemMatBang(x, z, c.huong, rong, sau)) {
      const l = lan(px, pz);
      if (l && l.sau > 0 && (!toi || l.sau > toi.sau)) toi = { sau: l.sau, px, pz, x: l.x, z: l.z };
    }
    if (!toi) break;
    // Đẩy theo hướng từ tim đường tới TÂM công trình (không theo điểm lấn sâu nhất: điểm đó có thể nằm BÊN KIA tim đường - đẩy ngược).
    const [dx, dz] = [x - toi.x, z - toi.z];
    const d = Math.hypot(dx, dz);
    const [ux, uz] = d > 1e-3 ? [dx / d, dz / d] : [-Math.sin(c.huong), -Math.cos(c.huong)];
    x += ux * (toi.sau + le); z += uz * (toi.sau + le);
    daDoi += toi.sau + le;
  }
  return { x, z, daDoi };
};

/**
 * ĐẶT CÔNG TRÌNH như trò chơi vẫn làm (tách khỏi `main.ts` ở đợt 7 để studio đặt đúng y hệt): xếp theo địa danh, dời khuôn viên ra
 * khỏi dải đường + hè (cổng chào CỐ Ý bắc ngang đường - bỏ qua); kẹp giữa hai đường mà dời không hết lấn thì tìm chỗ TRỐNG gần nhất
 * theo vòng xoắn (bước 4 m, tối đa 80 m). `lanDuong(x, z)`: phần lấn vào đường + hè (xem `luiKhoiDuong`). THUẦN.
 */
export const datCongTrinh = (
  poi: Parameters<typeof xepCongTrinh>[0], duong: ReadonlyArray<{ diem: Diem[] }>, trongXa: (x: number, z: number) => boolean,
  lanDuong: (x: number, z: number) => { sau: number; x: number; z: number } | null,
): { ds: ViTriCongTrinh[]; soDoi: number } => {
  const ds = xepCongTrinh(poi, duong, trongXa);
  let soDoi = 0;
  for (const c of ds) {
    if (c.mau === 'cong-chao') continue;
    const k = KICH_CONG_TRINH[c.mau];
    const r = luiKhoiDuong(c, k.rong, k.sau, lanDuong);
    if (r.daDoi > 0) { c.x = r.x; c.z = r.z; soDoi += 1; }
    const lan = (x: number, z: number) => diemMatBang(x, z, c.huong, k.rong, k.sau).some(([px, pz]) => lanDuong(px, pz) !== null);
    if (lan(c.x, c.z)) {
      outer: for (let rr = 4; rr <= 80; rr += 4) for (let g = 0; g < 16; g += 1) {
        const [x, z] = [c.x + Math.sin((g / 16) * Math.PI * 2) * rr, c.z + Math.cos((g / 16) * Math.PI * 2) * rr];
        if (trongXa(x, z) && !lan(x, z)) { c.x = x; c.z = z; soDoi += 1; break outer; }
      }
    }
  }
  return { ds, soDoi };
};
