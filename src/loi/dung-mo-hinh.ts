/**
 * TRÌNH DỰNG MÔ HÌNH 3D (ST11 - gộp E7, kế hoạch 11/11 mục 4 ST-M) - LÕI THUẦN (không three.js / DOM).
 *
 * Một mô hình người dựng = TÀI LIỆU `TaiLieuDung`: danh sách KHỐI tham số (hộp / trụ / cầu / nón / đa giác đùn / mẫu thư viện) theo thứ
 * tự + DÂY LED. Lớp three.js (`src/studio/trinh-dung.ts`) chỉ dựng hình từ tài liệu; mọi thao tác (đẩy / kéo mặt, nhóm / tách, nhân bản,
 * dời) là hàm thuần ở đây trả tài liệu MỚI (hoàn tác = giữ ảnh chụp cũ).
 *
 * CSG theo thứ tự: khối `phep = 'tru'` (khoét) / `'giao'` (giao) tác động lên các khối `cong` ĐỨNG TRƯỚC nó mà hộp bao chạm nhau
 * (`keHoachCsg`) - khối `cong` không bị khoét giữ nguyên lưới riêng (nhanh, nhiều vật liệu). Khối khoét / giao không hiện ở bản xuất.
 *
 * Tài liệu đi kèm tệp `.glb` (extras của nút gốc `mau`, khóa `dungMoHinh`) để "Đổi kiểu dáng" mở lại đúng tham số; đọc lại luôn qua
 * `docTaiLieuDung` (kẹp mọi số, lọc màu / mã) - không tin dữ liệu trong tệp.
 */
import { lonNhat, nhoNhat } from './mang';

export const LOAI_KHOI = ['hop', 'tru', 'cau', 'non', 'da-giac', 'mau'] as const;
export type LoaiKhoi = (typeof LOAI_KHOI)[number];
export const NHAN_LOAI_KHOI: Record<LoaiKhoi, string> = { hop: 'Hộp', tru: 'Trụ', cau: 'Cầu', non: 'Nón', 'da-giac': 'Đa giác đùn', mau: 'Mẫu thư viện' };
export const PHEP_KHOI = ['cong', 'tru', 'giao'] as const;
export type PhepKhoi = (typeof PHEP_KHOI)[number];
export const NHAN_PHEP_KHOI: Record<PhepKhoi, string> = { cong: 'Khối đặc', tru: 'Khoét (trừ)', giao: 'Giao (giữ phần chung)' };

/** Vật liệu PBR: màu sơn, độ nhám, kim loại, độ CŨ (bản đồ mài mòn sinh thủ tục), phát sáng (0 = không). */
export interface VatLieuDung { mau: string; nham: number; kimLoai: number; cu: number; phatSang: number }
export type Vec3 = [number, number, number];

export interface KhoiDung {
  id: string;
  ten: string;
  loai: LoaiKhoi;
  /** hop: rộng (x) / cao (y) / sâu (z). tru / non: [bán kính, cao, bán kính] (dùng [0], [1]). cau: [bán kính, ...]. da-giac: [_, cao, _].
   *  mau: tỉ lệ [x, y, z]. */
  kich: Vec3;
  /** Số cạnh của trụ / nón (3 = lăng trụ tam giác ... 48 = tròn). */
  canh: number;
  /** Đáy đa giác đùn (hệ cục bộ, mét, [x, z]). */
  diem: Array<[number, number]>;
  /** Mẫu thư viện: mã (`tn-...` hoặc mẫu dựng sẵn) + khóa R2 bất biến (để phiên bản mới của chính mẫu không đổi khối tham chiếu). */
  mau: { ma: string; tep: string | null } | null;
  /** Tâm ĐÁY (y = mặt dưới) - hệ của mô hình, mét. */
  viTri: Vec3;
  /** Góc xoay Euler XYZ, độ. */
  xoay: Vec3;
  vatLieu: VatLieuDung;
  phep: PhepKhoi;
  nhom: string | null;
}

export const KIEU_LED = ['deu', 'nhay', 'chay', 'cau-vong'] as const;
export type KieuLed = (typeof KIEU_LED)[number];
export const NHAN_KIEU_LED: Record<KieuLed, string> = { deu: 'Sáng đều', nhay: 'Nhấp nháy', chay: 'Chạy đuổi', 'cau-vong': 'Cầu vồng' };
export interface DayLed { id: string; ten: string; diem: Vec3[]; mau: string[]; kieu: KieuLed; /** Khoảng cách hai bóng (m). */ buoc: number; /** Bán kính bóng (m). */ co: number; /** Chu kỳ hiệu ứng (giây). */ nhip: number }

export interface TaiLieuDung { phienBan: 1; ten: string; khoi: KhoiDung[]; led: DayLed[] }

export const GIOI_HAN_DUNG = { khoi: 200, led: 24, diemLed: 200, bong: 2000, diemDaGiac: 64, kichMin: 0.01, kichMax: 200, viTriMax: 500 } as const;

export const VAT_LIEU_MAU: Record<'son-bong' | 'son-nham' | 'kim-loai' | 'son-cu' | 'be-tong' | 'go' | 'kinh' | 'phat-sang', { nhan: string; vl: VatLieuDung }> = {
  'son-bong': { nhan: 'Sơn bóng', vl: { mau: '#c8463c', nham: 0.18, kimLoai: 0, cu: 0, phatSang: 0 } },
  'son-nham': { nhan: 'Sơn nhám', vl: { mau: '#d9d2c3', nham: 0.85, kimLoai: 0, cu: 0, phatSang: 0 } },
  'kim-loai': { nhan: 'Kim loại', vl: { mau: '#b9bec4', nham: 0.3, kimLoai: 1, cu: 0, phatSang: 0 } },
  'son-cu': { nhan: 'Sơn cũ (mài mòn)', vl: { mau: '#6f8f6a', nham: 0.7, kimLoai: 0, cu: 0.7, phatSang: 0 } },
  'be-tong': { nhan: 'Bê tông', vl: { mau: '#a3a19b', nham: 0.95, kimLoai: 0, cu: 0.35, phatSang: 0 } },
  go: { nhan: 'Gỗ', vl: { mau: '#8a5a33', nham: 0.75, kimLoai: 0, cu: 0.2, phatSang: 0 } },
  kinh: { nhan: 'Kính tối', vl: { mau: '#2d3a44', nham: 0.05, kimLoai: 0.6, cu: 0, phatSang: 0 } },
  'phat-sang': { nhan: 'Phát sáng', vl: { mau: '#ffd27a', nham: 0.5, kimLoai: 0, cu: 0, phatSang: 1.5 } },
};

const kep = (v: unknown, a: number, b: number, md: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : md);
const lam = (v: number, k = 1000) => Math.round(v * k) / k;
const MAU = /^#[0-9a-f]{6}$/;
const mauHop = (v: unknown, md: string) => (typeof v === 'string' && MAU.test(v.toLowerCase()) ? v.toLowerCase() : md);
const MA = /^[a-z0-9-]{1,40}$/;
const chu = (v: unknown, md: string, max = 60) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : md);
const vec = (v: unknown, a: number, b: number, md: Vec3): Vec3 => (Array.isArray(v) ? [kep(v[0], a, b, md[0]), kep(v[1], a, b, md[1]), kep(v[2], a, b, md[2])] : [...md]);

export const VL_MAC_DINH: VatLieuDung = { mau: '#d9d2c3', nham: 0.8, kimLoai: 0, cu: 0, phatSang: 0 };
const docVatLieu = (v: unknown): VatLieuDung => {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return { mau: mauHop(o.mau, VL_MAC_DINH.mau), nham: kep(o.nham, 0, 1, 0.8), kimLoai: kep(o.kimLoai, 0, 1, 0), cu: kep(o.cu, 0, 1, 0), phatSang: kep(o.phatSang, 0, 5, 0) };
};

/** Mã mới không trùng trong tài liệu (`k1`, `k2`... / `l1`...). THUẦN (đếm theo mã đang có). */
export const maMoi = (tl: TaiLieuDung, tienTo: 'k' | 'l' | 'n'): string => {
  const co = new Set([...tl.khoi.map((k) => k.id), ...tl.led.map((l) => l.id), ...tl.khoi.map((k) => k.nhom ?? '')]);
  let i = 1;
  while (co.has(`${tienTo}${i}`)) i += 1;
  return `${tienTo}${i}`;
};

export const taiLieuMoi = (ten = 'Mô hình mới'): TaiLieuDung => ({ phienBan: 1, ten, khoi: [], led: [] });

/** Khối mặc định của từng loại, đặt trên mặt đất tại `viTri`. */
export const khoiMoi = (tl: TaiLieuDung, loai: LoaiKhoi, viTri: Vec3 = [0, 0, 0], mau: { ma: string; tep: string | null } | null = null): KhoiDung => ({
  id: maMoi(tl, 'k'),
  ten: `${NHAN_LOAI_KHOI[loai]} ${tl.khoi.filter((k) => k.loai === loai).length + 1}`,
  loai,
  kich: loai === 'hop' ? [2, 2, 2] : loai === 'tru' || loai === 'non' ? [0.8, 2, 0.8] : loai === 'cau' ? [1, 1, 1] : loai === 'da-giac' ? [1, 3, 1] : [1, 1, 1],
  canh: loai === 'tru' || loai === 'non' ? 24 : 0,
  diem: loai === 'da-giac' ? [[-2, -1.5], [2, -1.5], [2, 1.5], [0, 2.5], [-2, 1.5]] : [],
  mau: loai === 'mau' ? mau : null,
  viTri: [...viTri],
  xoay: [0, 0, 0],
  vatLieu: { ...VL_MAC_DINH },
  phep: 'cong',
  nhom: null,
});

export const ledMoi = (tl: TaiLieuDung, diem: Vec3[] = [[-2, 3, 0], [2, 3, 0]]): DayLed => ({
  id: maMoi(tl, 'l'), ten: `Dây LED ${tl.led.length + 1}`, diem: diem.map((d) => [...d] as Vec3), mau: ['#ff3b3b', '#ffd23b', '#3bff6e', '#3b8bff'], kieu: 'chay', buoc: 0.25, co: 0.04, nhip: 2,
});

/** Đọc tài liệu từ dữ liệu NGOÀI (extras của .glb, tệp nháp): kẹp số, lọc mã / màu, cắt theo giới hạn. Không hợp lệ hẳn -> null. */
export const docTaiLieuDung = (v: unknown): TaiLieuDung | null => {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (o.phienBan !== 1 || !Array.isArray(o.khoi)) return null;
  const G = GIOI_HAN_DUNG;
  const khoi: KhoiDung[] = [];
  const daCo = new Set<string>();
  for (const x of o.khoi.slice(0, G.khoi)) {
    if (!x || typeof x !== 'object') continue;
    const k = x as Record<string, unknown>;
    const loai = (LOAI_KHOI as readonly unknown[]).includes(k.loai) ? (k.loai as LoaiKhoi) : null;
    const id = typeof k.id === 'string' && MA.test(k.id) && !daCo.has(k.id) ? k.id : null;
    if (!loai || !id) continue;
    const m = k.mau as Record<string, unknown> | null;
    const mau = loai === 'mau' && m && typeof m.ma === 'string' && /^[a-z0-9-]{1,60}$/.test(m.ma)
      ? { ma: m.ma, tep: typeof m.tep === 'string' && /^mo-hinh\/[0-9a-f]{64}\.glb$/.test(m.tep) ? m.tep : null } : null;
    if (loai === 'mau' && !mau) continue;
    const diem = Array.isArray(k.diem) ? k.diem.slice(0, G.diemDaGiac).filter((d): d is [number, number] => Array.isArray(d) && Number.isFinite(d[0]) && Number.isFinite(d[1]))
      .map((d) => [kep(d[0], -G.kichMax, G.kichMax, 0), kep(d[1], -G.kichMax, G.kichMax, 0)] as [number, number]) : [];
    if (loai === 'da-giac' && diem.length < 3) continue;
    daCo.add(id);
    khoi.push({
      id, loai, ten: chu(k.ten, NHAN_LOAI_KHOI[loai]),
      kich: vec(k.kich, loai === 'mau' ? 0.01 : G.kichMin, loai === 'mau' ? 100 : G.kichMax, [1, 1, 1]),
      canh: loai === 'tru' || loai === 'non' ? Math.round(kep(k.canh, 3, 64, 24)) : 0,
      diem: loai === 'da-giac' ? diem : [], mau,
      viTri: vec(k.viTri, -G.viTriMax, G.viTriMax, [0, 0, 0]), xoay: vec(k.xoay, -360, 360, [0, 0, 0]),
      vatLieu: docVatLieu(k.vatLieu),
      phep: (PHEP_KHOI as readonly unknown[]).includes(k.phep) ? (k.phep as PhepKhoi) : 'cong',
      nhom: typeof k.nhom === 'string' && MA.test(k.nhom) ? k.nhom : null,
    });
  }
  const led: DayLed[] = [];
  let bong = 0;
  for (const x of (Array.isArray(o.led) ? o.led : []).slice(0, G.led)) {
    if (!x || typeof x !== 'object') continue;
    const l = x as Record<string, unknown>;
    const id = typeof l.id === 'string' && MA.test(l.id) && !daCo.has(l.id) ? l.id : null;
    const diem = Array.isArray(l.diem) ? l.diem.slice(0, G.diemLed).filter((d): d is Vec3 => Array.isArray(d)).map((d) => vec(d, -G.viTriMax, G.viTriMax, [0, 0, 0])) : [];
    if (!id || diem.length < 2) continue;
    const mau = Array.isArray(l.mau) ? l.mau.map((c) => mauHop(c, '')).filter(Boolean).slice(0, 8) : [];
    const d: DayLed = {
      id, diem, ten: chu(l.ten, 'Dây LED'), mau: mau.length ? mau : ['#ffffff'],
      kieu: (KIEU_LED as readonly unknown[]).includes(l.kieu) ? (l.kieu as KieuLed) : 'deu',
      buoc: kep(l.buoc, 0.05, 5, 0.25), co: kep(l.co, 0.01, 0.3, 0.04), nhip: kep(l.nhip, 0.2, 20, 2),
    };
    bong += diemDen(d).length;
    if (bong > G.bong) break;
    daCo.add(id);
    led.push(d);
  }
  return { phienBan: 1, ten: chu(o.ten, 'Mô hình', 120), khoi, led };
};

// ---------------------------------------------------------------- Hình học thuần (xoay, hộp bao, chiếu tia)

/** Ma trận xoay 3x3 (hàng chính) của Euler XYZ (độ) - cùng quy ước `THREE.Euler` thứ tự 'XYZ'. */
export const maTranXoay = (x: Vec3): number[] => {
  const [a, b, c] = x.map((d) => (d * Math.PI) / 180);
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  // R = Rx * Ry * Rz
  return [
    cb * cc, -cb * sc, sb,
    ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb,
    sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb,
  ];
};
export const xoayVec = (m: number[], v: Vec3): Vec3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

/** Hộp bao CỤC BỘ (trước xoay, gốc ở tâm đáy) [minX, minY, minZ, maxX, maxY, maxZ]. Mẫu thư viện: cỡ do lớp three.js đo (`coMau`). */
export const hopCucBo = (k: KhoiDung, coMau?: Vec3): number[] => {
  const [a, b, c] = k.kich;
  if (k.loai === 'hop') return [-a / 2, 0, -c / 2, a / 2, b, c / 2];
  if (k.loai === 'tru' || k.loai === 'non') return [-a, 0, -a, a, b, a];
  if (k.loai === 'cau') return [-a, 0, -a, a, 2 * a, a];
  if (k.loai === 'da-giac') {
    const xs = k.diem.map((d) => d[0]); const zs = k.diem.map((d) => d[1]);
    return [nhoNhat(xs), 0, nhoNhat(zs), lonNhat(xs), b, lonNhat(zs)];
  }
  const s = coMau ?? [1, 1, 1];
  return [(-s[0] * a) / 2, 0, (-s[2] * c) / 2, (s[0] * a) / 2, s[1] * b, (s[2] * c) / 2];
};

/** Hộp bao THẾ GIỚI (hệ mô hình) sau xoay + dời. */
export const hopBao = (k: KhoiDung, coMau?: Vec3): number[] => {
  const h = hopCucBo(k, coMau);
  const m = maTranXoay(k.xoay);
  const ra = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 8; i += 1) {
    const p = xoayVec(m, [h[i & 1 ? 3 : 0], h[i & 2 ? 4 : 1], h[i & 4 ? 5 : 2]]);
    for (let j = 0; j < 3; j += 1) { ra[j] = Math.min(ra[j], p[j] + k.viTri[j]); ra[j + 3] = Math.max(ra[j + 3], p[j] + k.viTri[j]); }
  }
  return ra;
};
const chamNhau = (a: number[], b: number[]) => a[0] <= b[3] && b[0] <= a[3] && a[1] <= b[4] && b[1] <= a[4] && a[2] <= b[5] && b[2] <= a[5];

/**
 * Kế hoạch CSG: mỗi khối `cong` -> danh sách phép (khoét / giao) của các khối ĐỨNG SAU có hộp bao chạm nó, theo thứ tự. Khối
 * `cong` không có phép nào = lưới nguyên. Khối khoét / giao không thuộc kết quả.
 */
export const keHoachCsg = (tl: TaiLieuDung, coMau: (k: KhoiDung) => Vec3 | undefined = () => undefined): Array<{ id: string; phep: Array<{ id: string; phep: 'tru' | 'giao' }> }> => {
  const hop = new Map(tl.khoi.map((k) => [k.id, hopBao(k, coMau(k))]));
  return tl.khoi.flatMap((k, i) => (k.phep !== 'cong' ? [] : [{
    id: k.id,
    phep: tl.khoi.slice(i + 1).filter((d) => d.phep !== 'cong' && (d.phep === 'giao' || chamNhau(hop.get(k.id)!, hop.get(d.id)!))).map((d) => ({ id: d.id, phep: d.phep as 'tru' | 'giao' })),
  }]));
};

/** Hộp bao cả mô hình (khối đặc + LED) - để đặt camera, kiểm cỡ. Rỗng -> null. */
export const hopTaiLieu = (tl: TaiLieuDung, coMau: (k: KhoiDung) => Vec3 | undefined = () => undefined): number[] | null => {
  const ds = [...tl.khoi.filter((k) => k.phep === 'cong').map((k) => hopBao(k, coMau(k))), ...tl.led.map((l) => {
    const r = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const d of l.diem) for (let j = 0; j < 3; j += 1) { r[j] = Math.min(r[j], d[j] - l.co); r[j + 3] = Math.max(r[j + 3], d[j] + l.co); }
    return r;
  })];
  if (!ds.length) return null;
  return ds.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])]);
};

/**
 * Tham số t trên trục (điểm `goc`, hướng ĐƠN VỊ `huong`) gần tia chuột nhất (`tiaGoc`, `tiaHuong` đơn vị) - kéo mặt theo pháp tuyến.
 * Tia gần song song trục -> null (không đổi gì, tránh nhảy vô hạn).
 */
export const thamSoTrenTruc = (goc: Vec3, huong: Vec3, tiaGoc: Vec3, tiaHuong: Vec3): number | null => {
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const w: Vec3 = [goc[0] - tiaGoc[0], goc[1] - tiaGoc[1], goc[2] - tiaGoc[2]];
  const b = dot(huong, tiaHuong);
  const mau = 1 - b * b;
  if (mau < 1e-4) return null;
  return (b * dot(tiaHuong, w) - dot(huong, w)) / mau;
};

// ---------------------------------------------------------------- Thao tác (trả tài liệu MỚI)

const thay = (tl: TaiLieuDung, id: string, f: (k: KhoiDung) => KhoiDung): TaiLieuDung => ({ ...tl, khoi: tl.khoi.map((k) => (k.id === id ? f(k) : k)) });
export const suaKhoi = (tl: TaiLieuDung, id: string, sua: Partial<KhoiDung>): TaiLieuDung => thay(tl, id, (k) => ({ ...k, ...sua }));

/** Mặt có thể đẩy / kéo: 6 mặt hộp cục bộ, hoặc cạnh thứ i của đa giác đùn (`canh-i`). */
export type MatKhoi = 'x+' | 'x-' | 'y+' | 'y-' | 'z+' | 'z-' | `canh-${number}`;

/** Mặt cục bộ theo pháp tuyến CỤC BỘ của điểm bấm (+ điểm bấm cục bộ cho cạnh đa giác). */
export const matTheoPhapTuyen = (k: KhoiDung, n: Vec3, p: Vec3): MatKhoi | null => {
  const [ax, ay, az] = n.map(Math.abs);
  if (ay >= 0.7) return n[1] > 0 ? 'y+' : 'y-';
  if (k.loai === 'da-giac') return `canh-${canhGanNhat(k.diem, [p[0], p[2]])}`;
  if (k.loai === 'hop' || k.loai === 'mau') return ax >= az ? (n[0] > 0 ? 'x+' : 'x-') : (n[2] > 0 ? 'z+' : 'z-');
  // Trụ / nón / cầu: mặt bên = bán kính (coi như x+).
  return 'x+';
};

/** Cạnh của đa giác gần điểm `p` nhất (khoảng cách tới đoạn). */
export const canhGanNhat = (diem: Array<[number, number]>, p: [number, number]): number => {
  let tot = 0; let kc = Infinity;
  for (let i = 0; i < diem.length; i += 1) {
    const a = diem[i]; const b = diem[(i + 1) % diem.length];
    const dx = b[0] - a[0]; const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1]);
    if (d < kc) { kc = d; tot = i; }
  }
  return tot;
};

/** Chiều quay của đa giác (diện tích có dấu > 0: ngược chiều kim đồng hồ trong mặt x-z nhìn từ +y xuống... theo công thức shoelace). */
const dienTichCoDau = (d: Array<[number, number]>) => d.reduce((s, a, i) => { const b = d[(i + 1) % d.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/**
 * ĐẨY / KÉO mặt `mat` một đoạn `d` mét theo pháp tuyến ngoài (kiểu SketchUp): mặt đối diện ĐỨNG YÊN. Hộp: cỡ trục đó + d, tâm dời
 * d/2 theo trục đã xoay (y-: đáy hạ xuống, viTri.y dời). Trụ / nón / cầu: mặt bên = bán kính + d; đỉnh = cao + d. Đa giác đùn: đỉnh =
 * đùn cao thêm; cạnh i = dời hai đỉnh của cạnh theo pháp tuyến ngoài của cạnh. Mẫu thư viện: tỉ lệ theo trục. Cỡ không dưới 1 cm.
 */
export const dayMat = (tl: TaiLieuDung, id: string, mat: MatKhoi, d: number): TaiLieuDung => thay(tl, id, (k) => {
  const MIN = GIOI_HAN_DUNG.kichMin;
  const m = maTranXoay(k.xoay);
  const doi = (v: Vec3): Vec3 => { const w = xoayVec(m, v); return [lam(k.viTri[0] + w[0]), lam(k.viTri[1] + w[1]), lam(k.viTri[2] + w[2])]; };
  if (mat.startsWith('canh-')) {
    if (k.loai !== 'da-giac') return k;
    const i = Number(mat.slice(5)); const n = k.diem.length;
    if (!(i >= 0 && i < n)) return k;
    const a = k.diem[i]; const b = k.diem[(i + 1) % n];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // Pháp tuyến ngoài của cạnh theo chiều quay của đa giác.
    const s = dienTichCoDau(k.diem) > 0 ? 1 : -1;
    const nx = (s * (b[1] - a[1])) / len; const nz = (-s * (b[0] - a[0])) / len;
    const diem = k.diem.map((p, j) => (j === i || j === (i + 1) % n ? [lam(p[0] + nx * d), lam(p[1] + nz * d)] as [number, number] : p));
    return dienTichCoDau(diem) * dienTichCoDau(k.diem) > 0 ? { ...k, diem } : k;
  }
  const truc = mat[0] === 'x' ? 0 : mat[0] === 'y' ? 1 : 2;
  const dau = mat[1] === '+' ? 1 : -1;
  const kich = [...k.kich] as Vec3;
  if (k.loai === 'tru' || k.loai === 'non' || k.loai === 'cau') {
    if (truc === 1 && k.loai !== 'cau') {
      const cao = Math.max(MIN, kich[1] + d);
      return { ...k, kich: [kich[0], lam(cao), kich[2]], viTri: dau > 0 ? k.viTri : doi([0, -(cao - kich[1]), 0]) };
    }
    const r = Math.max(MIN, kich[0] + d);
    return { ...k, kich: [lam(r), k.loai === 'cau' ? lam(r) : kich[1], lam(r)], viTri: k.loai === 'cau' && truc === 1 && dau < 0 ? doi([0, -2 * (r - kich[0]), 0]) : k.viTri };
  }
  if (k.loai === 'da-giac') {
    if (truc !== 1) return k;
    const cao = Math.max(MIN, kich[1] + d);
    return { ...k, kich: [kich[0], lam(cao), kich[2]], viTri: dau > 0 ? k.viTri : doi([0, -(cao - kich[1]), 0]) };
  }
  if (k.loai === 'mau') {
    // Tỉ lệ: d tính theo phần TRĂM cỡ hiện tại / mét không biết cỡ thật ở lõi -> lớp three.js đổi d mét thành d / cỡ mẫu trước khi gọi.
    const moi = Math.max(0.01, kich[truc] + d);
    kich[truc] = lam(moi);
    const dich: Vec3 = [0, 0, 0];
    if (truc === 1) { if (dau < 0) dich[1] = -(moi - k.kich[1]); } else dich[truc] = (dau * (moi - k.kich[truc])) / 2;
    return { ...k, kich, viTri: doi(dich) };
  }
  // Hộp.
  const moi = Math.max(MIN, kich[truc] + d);
  const them = moi - kich[truc];
  kich[truc] = lam(moi);
  const dich: Vec3 = [0, 0, 0];
  if (truc === 1) { if (dau < 0) dich[1] = -them; } else dich[truc] = (dau * them) / 2;
  return { ...k, kich, viTri: doi(dich) };
});

/** Dời các khối + dây LED theo vector (hệ mô hình). */
export const diChuyen = (tl: TaiLieuDung, ids: ReadonlySet<string>, d: Vec3): TaiLieuDung => ({
  ...tl,
  khoi: tl.khoi.map((k) => (ids.has(k.id) ? { ...k, viTri: [lam(k.viTri[0] + d[0]), lam(k.viTri[1] + d[1]), lam(k.viTri[2] + d[2])] as Vec3 } : k)),
  led: tl.led.map((l) => (ids.has(l.id) ? { ...l, diem: l.diem.map((p) => [lam(p[0] + d[0]), lam(p[1] + d[1]), lam(p[2] + d[2])] as Vec3) } : l)),
});

/** Mở rộng phần chọn theo NHÓM: chọn một khối trong nhóm = cả nhóm. */
export const moRongNhom = (tl: TaiLieuDung, ids: Iterable<string>): Set<string> => {
  const ra = new Set(ids);
  const nhom = new Set(tl.khoi.filter((k) => ra.has(k.id) && k.nhom).map((k) => k.nhom));
  for (const k of tl.khoi) if (k.nhom && nhom.has(k.nhom)) ra.add(k.id);
  return ra;
};

/** NHÓM các khối đang chọn (>= 2) thành một nhóm mới (nhóm cũ của chúng bị thay). */
export const nhomLai = (tl: TaiLieuDung, ids: ReadonlySet<string>): TaiLieuDung => {
  if (tl.khoi.filter((k) => ids.has(k.id)).length < 2) return tl;
  const n = maMoi(tl, 'n');
  return { ...tl, khoi: tl.khoi.map((k) => (ids.has(k.id) ? { ...k, nhom: n } : k)) };
};
/** TÁCH nhóm của các khối đang chọn (mọi khối cùng nhóm thôi nhóm). */
export const tachNhom = (tl: TaiLieuDung, ids: ReadonlySet<string>): TaiLieuDung => {
  const nhom = new Set(tl.khoi.filter((k) => ids.has(k.id) && k.nhom).map((k) => k.nhom));
  return nhom.size ? { ...tl, khoi: tl.khoi.map((k) => (k.nhom && nhom.has(k.nhom) ? { ...k, nhom: null } : k)) } : tl;
};

/** NHÂN BẢN: khối / LED chọn chép thành mã mới, lệch `lech`; nhóm chép thành nhóm mới. Trả tài liệu + mã mới (để chọn). */
export const nhanBan = (tl: TaiLieuDung, ids: ReadonlySet<string>, lech: Vec3 = [1, 0, 1]): { tl: TaiLieuDung; moi: Set<string> } => {
  let ra = tl;
  const moi = new Set<string>();
  const doiNhom = new Map<string, string>();
  for (const k of tl.khoi.filter((x) => ids.has(x.id))) {
    let nhom: string | null = null;
    const id = maMoi(ra, 'k');
    // Nhóm mới đăng ký ngay bằng chính khối chép đầu tiên (maMoi thấy nhóm đó ở lần gọi sau).
    if (k.nhom) { if (!doiNhom.has(k.nhom)) doiNhom.set(k.nhom, maMoi(ra, 'n')); nhom = doiNhom.get(k.nhom)!; }
    ra = { ...ra, khoi: [...ra.khoi, { ...k, id, nhom, ten: `${k.ten} (bản sao)`.slice(0, 60), viTri: [lam(k.viTri[0] + lech[0]), lam(k.viTri[1] + lech[1]), lam(k.viTri[2] + lech[2])], diem: k.diem.map((d) => [...d] as [number, number]), vatLieu: { ...k.vatLieu } }] };
    moi.add(id);
  }
  for (const l of tl.led.filter((x) => ids.has(x.id))) {
    const id = maMoi(ra, 'l');
    ra = { ...ra, led: [...ra.led, { ...l, id, ten: `${l.ten} (bản sao)`.slice(0, 60), mau: [...l.mau], diem: l.diem.map((p) => [lam(p[0] + lech[0]), lam(p[1] + lech[1]), lam(p[2] + lech[2])] as Vec3) }] };
    moi.add(id);
  }
  return { tl: ra, moi };
};

export const xoaChon = (tl: TaiLieuDung, ids: ReadonlySet<string>): TaiLieuDung => ({ ...tl, khoi: tl.khoi.filter((k) => !ids.has(k.id)), led: tl.led.filter((l) => !ids.has(l.id)) });

/** Đổi thứ tự khối (thứ tự quyết định khoét tác động lên khối nào). */
export const doiThuTu = (tl: TaiLieuDung, id: string, buoc: -1 | 1): TaiLieuDung => {
  const i = tl.khoi.findIndex((k) => k.id === id); const j = i + buoc;
  if (i < 0 || j < 0 || j >= tl.khoi.length) return tl;
  const khoi = [...tl.khoi]; [khoi[i], khoi[j]] = [khoi[j], khoi[i]];
  return { ...tl, khoi };
};

/** Bắt lưới: làm tròn tới bội của `buoc` (0 = tắt). */
export const batLuoi = (v: number, buoc: number): number => (buoc > 0 ? lam(Math.round(v / buoc) * buoc) : lam(v));

// ---------------------------------------------------------------- Dây LED

/** Vị trí các bóng dọc đường gấp khúc, cách đều `buoc` (bóng đầu ở điểm đầu, tối đa `GIOI_HAN_DUNG.bong`). */
export const diemDen = (l: DayLed): Vec3[] => {
  const ra: Vec3[] = [];
  let du = 0;
  for (let i = 0; i + 1 < l.diem.length && ra.length < GIOI_HAN_DUNG.bong; i += 1) {
    const a = l.diem[i]; const b = l.diem[i + 1];
    const dai = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    let t = du;
    while (t <= dai + 1e-9 && ra.length < GIOI_HAN_DUNG.bong) {
      const f = dai ? t / dai : 0;
      ra.push([lam(a[0] + (b[0] - a[0]) * f), lam(a[1] + (b[1] - a[1]) * f), lam(a[2] + (b[2] - a[2]) * f)]);
      t += l.buoc;
    }
    du = t - dai;
  }
  return ra;
};

const hexSo = (h: string): Vec3 => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

/**
 * Màu (RGB 0..1, nhân độ sáng) của bóng thứ `i` / `n` tại thời điểm `t` giây. `deu`: màu theo bóng xoay vòng bảng màu. `nhay`: cả dây
 * bật / tắt nửa chu kỳ, đổi màu mỗi chu kỳ. `chay`: màu trôi dọc dây (một bóng / bước nhịp). `cau-vong`: sắc độ chạy dọc dây. Ghi vào `ra`.
 */
export const mauDen = (l: DayLed, i: number, n: number, t: number, ra: Vec3 = [0, 0, 0]): Vec3 => {
  const c = l.mau.length;
  let rgb: Vec3; let sang = 1;
  if (l.kieu === 'deu') rgb = hexSo(l.mau[i % c]);
  else if (l.kieu === 'nhay') { const pha = t / l.nhip; rgb = hexSo(l.mau[Math.floor(pha) % c]); sang = pha % 1 < 0.5 ? 1 : 0.08; }
  else if (l.kieu === 'chay') { const buoc = Math.floor((t / l.nhip) * Math.max(4, c * 2)); rgb = hexSo(l.mau[(((i - buoc) % c) + c) % c]); }
  else {
    const h = ((i / Math.max(1, n)) + t / l.nhip) % 1;
    const f = (k: number) => { const x = (k + h * 6) % 6; return Math.max(0, Math.min(1, Math.abs(x - 3) - 1)); };
    rgb = [f(0), f(4), f(2)];
  }
  ra[0] = rgb[0] * sang; ra[1] = rgb[1] * sang; ra[2] = rgb[2] * sang;
  return ra;
};

// ---------------------------------------------------------------- Mài mòn thủ tục

/**
 * BẢN ĐỒ MÀI MÒN (độ CŨ 0..1) cỡ `co` x `co`, trả hai kênh Uint8 (`mau` nhân màu sơn, `nham` cộng độ nhám): nhiễu giá trị nhiều tầng
 * (hạt `hat` cố định -> cùng tài liệu ra cùng ảnh) + vệt chảy dọc + loang ở mép dưới. cu = 0 -> toàn 255 / 0.
 */
export const banDoMon = (co: number, cu: number, hat = 1): { mau: Uint8Array; nham: Uint8Array } => {
  const mau = new Uint8Array(co * co).fill(255);
  const nham = new Uint8Array(co * co);
  if (cu <= 0) return { mau, nham };
  let s = (hat * 2654435761) >>> 0;
  const ngau = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const luoi = (n: number) => Array.from({ length: (n + 1) * (n + 1) }, ngau);
  const tang = [4, 8, 16, 32].map((n) => ({ n, g: luoi(n) }));
  const nhieu = (x: number, y: number) => {
    let v = 0; let a = 0.5; let tong = 0;
    for (const { n, g } of tang) {
      const fx = x * n; const fy = y * n; const ix = Math.min(n - 1, Math.floor(fx)); const iy = Math.min(n - 1, Math.floor(fy));
      const tx = fx - ix; const ty = fy - iy; const sx = tx * tx * (3 - 2 * tx); const sy = ty * ty * (3 - 2 * ty);
      const p = (i: number, j: number) => g[j * (n + 1) + i];
      v += a * ((p(ix, iy) * (1 - sx) + p(ix + 1, iy) * sx) * (1 - sy) + (p(ix, iy + 1) * (1 - sx) + p(ix + 1, iy + 1) * sx) * sy);
      tong += a; a *= 0.5;
    }
    return v / tong;
  };
  const vet = Array.from({ length: Math.max(1, Math.round(6 * cu)) }, () => ({ x: ngau(), r: 0.01 + ngau() * 0.02, dai: 0.3 + ngau() * 0.6 }));
  for (let y = 0; y < co; y += 1) {
    for (let x = 0; x < co; x += 1) {
      const u = x / co; const v = y / co;
      // Loang + bong sơn: ngưỡng theo độ cũ; mép dưới (v gần 1) cũ hơn.
      const n = nhieu(u, v) + (v - 0.5) * 0.25 * cu;
      const bong = Math.max(0, Math.min(1, (n - (1 - cu * 0.55)) * 6));
      let chay = 0;
      for (const c of vet) if (Math.abs(u - c.x) < c.r && v < c.dai) chay = Math.max(chay, (1 - Math.abs(u - c.x) / c.r) * (1 - v / c.dai) * 0.5 * cu);
      const toi = Math.min(1, bong * 0.55 + chay + (nhieu(v * 3 % 1, u) - 0.5) * 0.2 * cu);
      mau[y * co + x] = Math.round(255 * (1 - Math.max(0, toi) * 0.6));
      nham[y * co + x] = Math.round(255 * Math.min(1, bong * 0.6 + cu * 0.15));
    }
  }
  return { mau, nham };
};

// ---------------------------------------------------------------- Hoàn tác

/** Ngăn xếp hoàn tác theo ẢNH CHỤP tài liệu (tài liệu bất biến - chỉ giữ tham chiếu), tối đa `max` bước. */
export const taoLichSu = (dau: TaiLieuDung, max = 100) => {
  const lui: TaiLieuDung[] = []; const toi: TaiLieuDung[] = [];
  let hien = dau;
  return {
    hien: () => hien,
    dat: (moi: TaiLieuDung) => { if (moi === hien) return; lui.push(hien); if (lui.length > max) lui.shift(); toi.length = 0; hien = moi; },
    hoanTac: () => { const x = lui.pop(); if (x) { toi.push(hien); hien = x; } return hien; },
    lamLai: () => { const x = toi.pop(); if (x) { lui.push(hien); hien = x; } return hien; },
    coLui: () => lui.length > 0,
    coToi: () => toi.length > 0,
  };
};

/** Thẻ thư viện gợi ý cho mục mới (theo thẻ người dùng chọn ở hộp Lưu). */
export const THE_THU_VIEN_DUNG = { nha: 'Nhà', 'ha-tang': 'Hạ tầng', 'trang-tri': 'Trang trí', 'tien-ich': 'Tiện ích', 'den-led': 'Đèn / LED' } as const;
export type TheDung = keyof typeof THE_THU_VIEN_DUNG;
/** Nhóm thư viện (lược đồ máy chủ) ứng với thẻ - Worker chỉ nhận `NHOM_TN`, thẻ là chữ tự do. */
export const NHOM_THEO_THE: Record<TheDung, 'nha' | 'cong-trinh' | 'tuy-chinh' | 'tien-ich' | 'den'> = { nha: 'nha', 'ha-tang': 'cong-trinh', 'trang-tri': 'tuy-chinh', 'tien-ich': 'tien-ich', 'den-led': 'den' };
/** Thẻ gửi lên máy chủ: thẻ chọn + `tu-dung` (lọc "mô hình tự dựng" trong modal Đặt mô hình 3D). */
export const theGuiLen = (the: TheDung, them: string): string[] => [...new Set([the, 'tu-dung', ...them.split(',').map((x) => x.trim().toLowerCase()).filter((x) => x && x.length <= 30)])].slice(0, 12);
