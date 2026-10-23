/**
 * THỦY VÂN + MÃ TRUY VẾT (kế hoạch B1, 23/10/2026) - LÕI THUẦN, dùng chung trò chơi / studio / Worker `ban-do-3d-api`.
 *  - Cấu hình bảo mật nằm ở D1 `cau_hinh` khóa `bao_mat` (JSON); quản trị sửa ở studio thẻ "Bảo mật". B2 thêm các lớp chống sao chép
 *    vào CÙNG đối tượng - `docCauHinhBaoMat` giữ nguyên trường lạ không biết (không xóa cấu hình của phase sau).
 *  - Mã truy vết: 8 ký tự Crockford base32 (40 bit ngẫu nhiên), hiện `#K7Q2-M9XA`; gắn PHIÊN chơi, studio tra ngược ra thiết bị /
 *    IP / trình duyệt. Không hiện IP lên màn hình.
 *  - B2: lớp chống sao chép / DevTools ở trường `baoVe` (`src/loi/bao-ve.ts`), chuẩn hóa cùng lúc.
 *  - Bố cục: lưới chéo lặp toàn màn hoặc một khối lớn giữa màn; trả TÂM từng khối (tọa độ màn hình) + góc - lớp vẽ chỉ việc vẽ.
 */

import { docCauHinhBaoVe, type CauHinhBaoVe } from './bao-ve';

export type TrangBaoMat = 'tro-choi' | 'gioi-thieu' | 'nhung' | 'studio';
export const TRANG_BAO_MAT: readonly TrangBaoMat[] = ['tro-choi', 'gioi-thieu', 'nhung', 'studio'];
export const NHAN_TRANG: Record<TrangBaoMat, string> = { 'tro-choi': 'Trò chơi', 'gioi-thieu': 'Trang giới thiệu', nhung: 'Bản đồ nhúng', studio: 'Studio' };

export type CheDoThuyVan = 'tat' | 'bat' | 'tu-dong';
export interface CauHinhThuyVan {
  cheDo: CheDoThuyVan;
  kieu: 'lap' | 'giua';
  /** Độ mờ phần trăm 3..30. */
  doMo: number;
  /** Góc nghiêng độ, -45..45 (âm = chữ đi lên sang phải). */
  goc: number;
  dong1: string;
  trang: TrangBaoMat[];
}
export interface CauHinhBaoMat { thuyVan: CauHinhThuyVan; baoVe: CauHinhBaoVe; [khac: string]: unknown }

export const THUY_VAN_MAC_DINH: CauHinhThuyVan = { cheDo: 'bat', kieu: 'lap', doMo: 8, goc: -30, dong1: 'BẢN THỬ KỸ THUẬT', trang: ['tro-choi'] };

const kep = (v: unknown, a: number, b: number, md: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : md);

/** Dòng 1: một dòng chữ in được, <= 60 ký tự; rỗng / rác -> mặc định. */
export const locDong1 = (v: unknown): string => {
  const s = typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  return s || THUY_VAN_MAC_DINH.dong1;
};

/** Chuẩn hóa cấu hình đọc từ D1 / máy chủ (mọi trường thiếu / hỏng -> mặc định). Giữ trường lạ của phase sau. */
export const docCauHinhBaoMat = (tho: unknown): CauHinhBaoMat => {
  const o = tho && typeof tho === 'object' && !Array.isArray(tho) ? tho as Record<string, unknown> : {};
  const tv = o.thuyVan && typeof o.thuyVan === 'object' ? o.thuyVan as Record<string, unknown> : {};
  const md = THUY_VAN_MAC_DINH;
  const trang = Array.isArray(tv.trang) ? TRANG_BAO_MAT.filter((t) => (tv.trang as unknown[]).includes(t)) : [...md.trang];
  return {
    ...o,
    thuyVan: {
      cheDo: tv.cheDo === 'tat' || tv.cheDo === 'bat' || tv.cheDo === 'tu-dong' ? tv.cheDo : md.cheDo,
      kieu: tv.kieu === 'giua' ? 'giua' : tv.kieu === 'lap' ? 'lap' : md.kieu,
      doMo: kep(tv.doMo, 3, 30, md.doMo),
      goc: kep(tv.goc, -45, 45, md.goc),
      dong1: locDong1(tv.dong1),
      trang,
    },
    baoVe: docCauHinhBaoVe(o.baoVe),
  };
};

/** Hiện thủy vân trên trang này? `coCo` = thiết bị / IP đang có tín hiệu DevTools hoặc phần mềm tự động (máy chủ báo). */
export const nenHienThuyVan = (tv: CauHinhThuyVan, trang: TrangBaoMat, coCo: boolean): boolean =>
  tv.trang.includes(trang) && (tv.cheDo === 'bat' || (tv.cheDo === 'tu-dong' && coCo));

// ---------------------------------------------------------------- mã truy vết
/** Crockford base32: bỏ I L O U (dễ nhầm khi đọc từ ảnh chụp). */
export const BANG_MA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** 5 byte (40 bit) -> 8 ký tự. Thiếu byte coi như 0. */
export const taoMaTruyVet = (b: ArrayLike<number>): string => {
  let n = 0n;
  for (let i = 0; i < 5; i += 1) n = (n << 8n) | BigInt((b[i] ?? 0) & 255);
  let s = '';
  for (let i = 0; i < 8; i += 1) { s = BANG_MA[Number(n & 31n)] + s; n >>= 5n; }
  return s;
};

export const laMaTruyVet = (s: unknown): s is string => typeof s === 'string' && /^[0-9ABCDEFGHJKMNPQRSTVWXYZ]{8}$/.test(s);

/** `K7Q2M9XA` -> `#K7Q2-M9XA`. */
export const dinhDangMa = (ma: string): string => `#${ma.slice(0, 4)}-${ma.slice(4)}`;

/** Chuỗi người dùng gõ / đọc từ ảnh -> mã chuẩn hoặc null. Bỏ `#`, `-`, khoảng; chữ thường; I / L -> 1, O -> 0 (luật Crockford). */
export const chuanHoaMa = (s: string): string | null => {
  const m = s.toUpperCase().replace(/[#\s-]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  return laMaTruyVet(m) ? m : null;
};

/** Các dòng chữ của thủy vân: dòng 1, phiên bản, mã (nếu có). */
export const dongThuyVan = (tv: CauHinhThuyVan, phienBan: string, ma: string | null): string[] =>
  [tv.dong1, phienBan.trim(), ma ? dinhDangMa(ma) : ''].filter(Boolean);

// ---------------------------------------------------------------- bố cục
/** Cỡ chữ (px CSS) theo khung: giữa màn lớn, lặp nhỏ. */
export const coChuThuyVan = (w: number, h: number, kieu: CauHinhThuyVan['kieu']): number => {
  const ngan = Math.max(1, Math.min(w, h));
  return kieu === 'giua' ? Math.round(Math.min(72, Math.max(18, ngan * 0.07))) : Math.round(Math.min(22, Math.max(12, ngan * 0.03)));
};

export const TRAN_KHOI = 600;

/**
 * Tâm các khối chữ (tọa độ màn hình) phủ khung `w` x `h`. `rong` / `cao` = cỡ một khối chữ (đã đo). Lặp: lưới so le trong hệ quay
 * theo `goc`, phủ đường chéo rồi giữ khối có tâm trong khung nới một khối; giữa: một khối ở tâm. Trần `TRAN_KHOI` (khung khổng lồ).
 */
export const boCucThuyVan = (w: number, h: number, kieu: CauHinhThuyVan['kieu'], goc: number, rong: number, cao: number): Array<{ x: number; y: number }> => {
  if (kieu === 'giua' || w <= 0 || h <= 0) return [{ x: w / 2, y: h / 2 }];
  const bx = Math.max(40, rong * 1.5); const by = Math.max(30, cao * 2.2);
  const r = Math.hypot(w, h) / 2 + Math.max(bx, by);
  const a = (goc * Math.PI) / 180; const c = Math.cos(a); const s = Math.sin(a);
  const ra: Array<{ x: number; y: number }> = [];
  const le = Math.max(rong, cao);
  for (let j = -Math.ceil(r / by); j <= Math.ceil(r / by); j += 1) {
    const doi = (j & 1) * bx / 2;
    for (let i = -Math.ceil(r / bx) - 1; i <= Math.ceil(r / bx); i += 1) {
      const u = i * bx + doi; const v = j * by;
      const x = w / 2 + u * c - v * s; const y = h / 2 + u * s + v * c;
      if (x < -le || y < -le || x > w + le || y > h + le) continue;
      ra.push({ x, y });
      if (ra.length >= TRAN_KHOI) return ra;
    }
  }
  return ra;
};

/** "Chrome 140 / Android" (`tomTrinhDuyet` của bao-loi) -> hai trường cho bảng `truy_vet`. */
export const tachTrinhDuyet = (tom: string): { trinhDuyet: string; heDieuHanh: string } => {
  const [td, hdh] = tom.split(' / ');
  return { trinhDuyet: (td ?? '').slice(0, 40), heDieuHanh: (hdh ?? '').slice(0, 40) };
};
