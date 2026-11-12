/**
 * MÃ THIẾT BỊ + CHẶN LEO THANG (phase AN-A, 12/11/2026) - LÕI THUẦN, dùng chung trò chơi (gửi tín hiệu), Worker `ban-do-3d-api`
 * (tính mã, đếm, chặn), Pages Function (trang chặn) và studio (danh sách chặn).
 *
 *  - Mã = HMAC(bí mật Worker, chuỗi tín hiệu CHUNG giữa các trình duyệt + tiền tố IP /24 | /48) -> 40 bit -> Crockford `#XXXX-XXXX`.
 *    Tín hiệu chọn sao cho Chrome / Edge / Firefox trên CÙNG máy ra cùng chuỗi: GPU chuẩn hóa, độ phân giải VẬT LÝ (không phụ thuộc
 *    chiều xoay), số luồng, RAM (gom bậc), múi giờ, nền tảng, ngôn ngữ chính. Chỉ đạt XÁC SUẤT cao (kế hoạch mục 2.1) - là khóa chặn
 *    + tín hiệu rủi ro, KHÔNG phải định danh pháp lý. Không lưu chuỗi tín hiệu thô ở máy chủ, chỉ lưu mã.
 *  - Cookie `__Host-tb` (HttpOnly, Secure, Path=/, SameSite=Lax) mang mã đã ký -> khóa nhanh, không phải tính lại mỗi request.
 *  - Bộ đếm cửa sổ trượt 60 giây (6 ô 10 giây) trong isolate Worker: không ghi D1 mỗi request, chỉ ghi khi VI PHẠM.
 *  - Bậc chặn: 1 = 15 phút; tái phạm trong 24 h = 2 (1 giờ); >= 4 lần / 24 h = 3 (7 ngày); tái phạm sau khi từng ở bậc 3 (90 ngày)
 *    = 4 (30 ngày, CHỈ Quản trị mở sớm được). Theo IP chỉ khi một IP vượt `heSoIp` lần ngưỡng (CGNAT: cả trường / quán chung một IP).
 */
import { BANG_MA, dinhDangMa, laMaTruyVet, taoMaTruyVet } from './thuy-van';

export { dinhDangMa as dinhDangMaThietBi };

// ---------------------------------------------------------------- tín hiệu (máy khách đọc, máy chủ chuẩn hóa lại - không tin máy khách)
export interface TinHieuThietBi {
  /** WebGL UNMASKED_RENDERER (hoặc RENDERER). */
  gpu: string;
  /** screen.width / height (CSS px) + devicePixelRatio. */
  rong: number; cao: number; dpr: number;
  /** navigator.hardwareConcurrency. */
  luong: number;
  /** navigator.deviceMemory (GB, chỉ Chromium; vắng = 0). */
  ram: number;
  muiGio: string;
  /** navigator.platform / userAgentData.platform. */
  nenTang: string;
  ngonNgu: string;
}

const chuoi = (v: unknown, tran: number): string => (typeof v === 'string' ? v.normalize('NFKC').slice(0, tran) : '');
const so = (v: unknown, a: number, b: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0);

/** Đọc tín hiệu từ thân yêu cầu (mọi trường thiếu / sai kiểu -> giá trị rỗng, không ném). */
export const docTinHieu = (tho: unknown): TinHieuThietBi => {
  const o = tho && typeof tho === 'object' && !Array.isArray(tho) ? tho as Record<string, unknown> : {};
  return {
    gpu: chuoi(o.gpu, 200), rong: so(o.rong, 0, 20000), cao: so(o.cao, 0, 20000), dpr: so(o.dpr, 0, 8), luong: so(o.luong, 0, 1024),
    ram: so(o.ram, 0, 1024), muiGio: chuoi(o.muiGio, 64), nenTang: chuoi(o.nenTang, 40), ngonNgu: chuoi(o.ngonNgu, 35),
  };
};

/**
 * GPU giữa các trình duyệt: Chrome / Edge "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)",
 * Firefox "NVIDIA GeForce RTX 3060/PCIe/SSE2" hoặc "... , or similar" -> cùng "nvidia geforce rtx 3060". Bỏ hãng lặp, mã PCI,
 * tầng API (Direct3D / OpenGL / Vulkan / Metal), phiên bản driver, (R) / (TM).
 */
export const chuanHoaGpu = (s: string): string => {
  let t = s.toLowerCase();
  const angle = /^angle \((.*)\)\s*$/.exec(t);
  if (angle) {
    // "hãng, mô hình, tầng" -> lấy phần mô hình (phần tử giữa) nếu có.
    const phan = angle[1].split(',').map((x) => x.trim());
    t = phan.length >= 2 ? phan[1] : phan[0];
  }
  t = t
    .replace(/\(0x[0-9a-f]+\)/g, ' ').replace(/0x[0-9a-f]+/g, ' ')
    .replace(/\((r|tm|c)\)/g, ' ').replace(/[®™]/g, ' ')
    .replace(/,?\s*or similar/g, ' ')
    .replace(/\/pcie\/sse2|\/sse2|\/pcie/g, ' ')
    .replace(/\b(direct3d\s*\d*\w*|d3d\d+|opengl(\s*es)?|vulkan|metal|vs_\d_\d|ps_\d_\d|mesa|llvm\w*|gallium)\b[\s\d.]*/g, ' ')
    .replace(/\b(\d+\.){1,}\d+\b/g, ' ')
    .replace(/[(),]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  // Hãng bị nhắc hai lần ("nvidia nvidia geforce") -> một.
  t = t.replace(/^(\w+) \1\b/, '$1');
  return t.slice(0, 80);
};

/** Bậc RAM (Chromium làm tròn sẵn 0.25 / 0.5 / 1 / 2 / 4 / 8; trình duyệt khác không có) - không có = 0, KHÔNG đoán. */
const bacRam = (gb: number): number => (gb >= 8 ? 8 : gb >= 4 ? 4 : gb >= 2 ? 2 : gb > 0 ? 1 : 0);

/**
 * Chuỗi CHUẨN của tín hiệu (bản v1). Độ phân giải VẬT LÝ sắp lớn -> nhỏ (điện thoại xoay ngang / dọc cùng chuỗi). RAM KHÔNG vào chuỗi:
 * chỉ Chromium có `deviceMemory`, đưa vào thì cùng máy Chrome / Firefox ra hai mã. Firefox / Safari có thể làm nhiễu số luồng - chấp
 * nhận (mục 2.1: xác suất, không tuyệt đối).
 */
export const chuoiTinHieu = (t: TinHieuThietBi): string => {
  const w = Math.round(t.rong * (t.dpr || 1)); const h = Math.round(t.cao * (t.dpr || 1));
  const [lon, nho] = w >= h ? [w, h] : [h, w];
  const nn = t.ngonNgu.toLowerCase().split(/[-_]/)[0].replace(/[^a-z]/g, '').slice(0, 8);
  const nt = t.nenTang.toLowerCase().replace(/\s+/g, '').replace(/^(win32|win64|windows).*/, 'win').replace(/^macintel|^macos.*/, 'mac').replace(/^linux.*/, 'linux').slice(0, 16);
  return ['v1', chuanHoaGpu(t.gpu), `${lon}x${nho}`, String(Math.round(t.luong)), t.muiGio.trim(), nt, nn].join('|');
};

/** RAM chỉ để hiện / chấm điểm (không vào mã - xem `chuoiTinHieu`). */
export const ramGanDung = (t: TinHieuThietBi): number => bacRam(t.ram);

// ---------------------------------------------------------------- tiền tố IP (lai: cùng máy, cùng mạng -> cùng mã)
/** IPv4 -> a.b.c.0/24; IPv6 -> 3 nhóm đầu /48; lạ -> '' (mã chỉ còn theo tín hiệu). */
export const tienToIp = (ip: string | null | undefined): string => {
  const s = (ip ?? '').trim();
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
  if (v4) return v4.slice(1, 5).every((x) => Number(x) <= 255) ? `${Number(v4[1])}.${Number(v4[2])}.${Number(v4[3])}.0/24` : '';
  if (!s.includes(':') || !/^[0-9a-fA-F:.]+$/.test(s) || s.split('::').length > 2) return '';
  const [dau, cuoi = ''] = s.toLowerCase().split('::');
  const a = dau ? dau.split(':') : [];
  const b = cuoi ? cuoi.split(':') : [];
  const du = s.includes('::') ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] : a;
  if (du.length !== 8 || du.some((x) => !/^[0-9a-f]{1,4}$/.test(x))) return '';
  return `${du.slice(0, 3).map((x) => x.replace(/^0+(?=.)/, '')).join(':')}::/48`;
};

/** Thông điệp đưa vào HMAC. */
export const thongDiepMa = (t: TinHieuThietBi, ip: string | null | undefined): string => `${chuoiTinHieu(t)}|${tienToIp(ip)}`;

/** 5 byte đầu của HMAC -> mã 8 ký tự (không dấu #). */
export const maTuBam = (b: ArrayLike<number>): string => taoMaTruyVet(b);
export const laMaThietBi = laMaTruyVet;

// ---------------------------------------------------------------- điểm rủi ro
export interface DauHieuRuiRo { webdriver?: boolean; headless?: boolean; uaHeadless?: boolean; khongGpu?: boolean; khongNgonNgu?: boolean }
/** 0..100. >= `nguongTurnstile` của cấu hình -> (khi có Turnstile) thử thách trước khi chặn; hiện chỉ ghi sự kiện `nghi`. */
export const diemRuiRo = (d: DauHieuRuiRo): number =>
  Math.min(100, (d.webdriver ? 60 : 0) + (d.headless ? 40 : 0) + (d.uaHeadless ? 50 : 0) + (d.khongGpu ? 15 : 0) + (d.khongNgonNgu ? 10 : 0));

// ---------------------------------------------------------------- cấu hình (D1 `cau_hinh` khóa `chan_thiet_bi`, sửa ở studio > An ninh)
export interface CauHinhChan {
  /** Bật / tắt chặn tự động (tắt: vẫn ghi vi phạm, không chặn). */
  bat: boolean;
  /** Request API / phút / mã thiết bị. */
  apiPhut: number;
  /** Lượt tải trang / phút / mã thiết bị. */
  trangPhut: number;
  /** Theo IP chỉ khi vượt heSoIp x ngưỡng (CGNAT). */
  heSoIp: number;
  /** Phút của bậc 1..4. */
  phut: [number, number, number, number];
  /** Số vi phạm / 24 h để lên bậc 3. */
  lanBac3: number;
  /** Điểm rủi ro coi là cao (0..100). */
  nguongRuiRo: number;
  /** AN-B: tuyến động (`src/loi/url-ky.ts TUYEN_KY`) THIẾU chữ ký -> 403 (tắt: cho qua, chữ ký SAI vẫn luôn 403). */
  kyBatBuoc: boolean;
  /** AN-B: số chữ ký sai / phút / mã (hoặc / IP) thì tính một vi phạm (leo bậc như request API). */
  kySaiPhut: number;
}
export const CHAN_MAC_DINH: CauHinhChan = {
  bat: true, apiPhut: 300, trangPhut: 30, heSoIp: 10, phut: [15, 60, 7 * 24 * 60, 30 * 24 * 60], lanBac3: 4, nguongRuiRo: 60, kyBatBuoc: true, kySaiPhut: 20,
};
const nguyen = (v: unknown, a: number, b: number, md: number): number => (typeof v === 'number' && Number.isInteger(v) && v >= a && v <= b ? v : md);

/** Chuẩn hóa cấu hình đọc từ D1 / studio; trường sai -> mặc định. Bậc phải TĂNG dần (không thì về mặc định cả dãy). */
export const docCauHinhChan = (tho: unknown): CauHinhChan => {
  const o = tho && typeof tho === 'object' && !Array.isArray(tho) ? tho as Record<string, unknown> : {};
  const md = CHAN_MAC_DINH;
  const p = Array.isArray(o.phut) && o.phut.length === 4 ? o.phut.map((x, i) => nguyen(x, 1, 366 * 24 * 60, md.phut[i])) : [...md.phut];
  const tang = p.every((x, i) => i === 0 || x > p[i - 1]);
  return {
    bat: typeof o.bat === 'boolean' ? o.bat : md.bat,
    apiPhut: nguyen(o.apiPhut, 30, 100000, md.apiPhut),
    trangPhut: nguyen(o.trangPhut, 5, 10000, md.trangPhut),
    heSoIp: nguyen(o.heSoIp, 2, 1000, md.heSoIp),
    phut: (tang ? p : [...md.phut]) as CauHinhChan['phut'],
    lanBac3: nguyen(o.lanBac3, 2, 100, md.lanBac3),
    nguongRuiRo: nguyen(o.nguongRuiRo, 1, 100, md.nguongRuiRo),
    kyBatBuoc: typeof o.kyBatBuoc === 'boolean' ? o.kyBatBuoc : md.kyBatBuoc,
    kySaiPhut: nguyen(o.kySaiPhut, 3, 1000, md.kySaiPhut),
  };
};

/** Kiểm cấu hình studio gửi lên: null = hợp lệ, chuỗi = lý do từ chối (không lặng lẽ thay bằng mặc định như `docCauHinhChan`). */
export const loiCauHinhChan = (tho: unknown): string | null => {
  if (!tho || typeof tho !== 'object' || Array.isArray(tho)) return 'Cấu hình không hợp lệ.';
  const o = tho as Record<string, unknown>;
  const la = Object.keys(o).find((k) => !(k in CHAN_MAC_DINH));
  if (la !== undefined) return `Trường lạ: ${la.slice(0, 40)}.`;
  const ch = docCauHinhChan(o);
  for (const k of Object.keys(o) as Array<keyof CauHinhChan>) {
    if (JSON.stringify(ch[k]) !== JSON.stringify(o[k])) return k === 'phut' ? 'Thời hạn 4 bậc (phút) phải tăng dần, mỗi bậc 1..527040.' : `Giá trị "${k}" ngoài khoảng cho phép.`;
  }
  return null;
};

// ---------------------------------------------------------------- bậc chặn
export interface KetQuaBac { muc: 1 | 2 | 3 | 4; phut: number; chiQuanTri: boolean }
/**
 * Bậc cho vi phạm MỚI. `lan24h` = số vi phạm trong 24 h qua KỂ CẢ lần này; `tungBac3` = trong 90 ngày từng bị chặn bậc >= 3.
 */
export const bacKeTiep = (lan24h: number, tungBac3: boolean, ch: CauHinhChan = CHAN_MAC_DINH): KetQuaBac => {
  const muc: KetQuaBac['muc'] = tungBac3 ? 4 : lan24h >= ch.lanBac3 ? 3 : lan24h >= 2 ? 2 : 1;
  return { muc, phut: ch.phut[muc - 1], chiQuanTri: muc === 4 };
};

export const NHAN_BAC: Record<number, string> = { 1: 'Bậc 1', 2: 'Bậc 2 (tái phạm)', 3: 'Bậc 3 (lặp lại nhiều lần)', 4: 'Bậc 4 (tái phạm sau bậc 3)' };

/** "15 phút", "1 giờ", "7 ngày", "30 ngày". */
export const nhanThoiHan = (phut: number): string => {
  if (phut % (24 * 60) === 0) return `${phut / (24 * 60)} ngày`;
  if (phut % 60 === 0) return `${phut / 60} giờ`;
  return `${phut} phút`;
};

// ---------------------------------------------------------------- cửa sổ trượt (Worker, trong isolate)
const SO_O = 6;
const DO_O = 10_000;
interface DemKhoa { o: Int32Array; moc: number; vuot: boolean; cham: number }
/**
 * Đếm request theo khóa trong 60 giây gần nhất (6 ô x 10 giây) - KHÔNG cấp phát mỗi lượt sau lần đầu của một khóa. Giới hạn số khóa
 * (`tran`) để isolate không phình bộ nhớ khi bị quét: đầy thì bỏ khóa chạm lâu nhất (Map giữ thứ tự chèn - chạm lại = xóa rồi chèn).
 */
export class CuaSoTruot {
  private readonly ds = new Map<string, DemKhoa>();
  constructor(private readonly tran = 5000) {}

  /** Cộng 1 và trả tổng 60 giây. */
  dem(khoa: string, bayGio: number): number {
    let d = this.ds.get(khoa);
    const oHienTai = Math.floor(bayGio / DO_O);
    if (!d) {
      if (this.ds.size >= this.tran) { const cu = this.ds.keys().next().value; if (cu !== undefined) this.ds.delete(cu); }
      d = { o: new Int32Array(SO_O), moc: oHienTai, vuot: false, cham: bayGio };
    } else this.ds.delete(khoa);
    this.ds.set(khoa, d);
    // Xóa các ô đã trôi qua kể từ lần chạm trước.
    const troi = Math.min(SO_O, oHienTai - d.moc);
    for (let i = 1; i <= troi; i += 1) d.o[(d.moc + i) % SO_O] = 0;
    if (oHienTai > d.moc) d.moc = oHienTai;
    if (troi >= SO_O) d.vuot = false;
    d.o[oHienTai % SO_O] += 1;
    d.cham = bayGio;
    let tong = 0;
    for (let i = 0; i < SO_O; i += 1) tong += d.o[i];
    if (tong === 0) d.vuot = false;
    return tong;
  }

  /** Lần ĐẦU vượt `gioi` trong một đợt (để chỉ ghi D1 / leo bậc MỘT lần mỗi đợt vượt). Hết vượt -> đặt lại. */
  vuotLanDau(khoa: string, tong: number, gioi: number): boolean {
    const d = this.ds.get(khoa);
    if (!d) return false;
    if (tong <= gioi) { d.vuot = false; return false; }
    if (d.vuot) return false;
    d.vuot = true;
    return true;
  }

  get soKhoa(): number { return this.ds.size; }
  xoa(): void { this.ds.clear(); }
}

// ---------------------------------------------------------------- cookie ký
/** Giá trị cookie `__Host-tb`: `<mã 8>.<chữ ký b64url>`. */
export const tachCookieMa = (header: string | null | undefined): { ma: string; ky: string } | null => {
  const m = /(?:^|;\s*)__Host-tb=([0-9A-Z]{8})\.([A-Za-z0-9_-]{22,64})(?:;|$)/.exec(header ?? '');
  return m && laMaThietBi(m[1]) ? { ma: m[1], ky: m[2] } : null;
};
export const datCookieMa = (giaTri: string): string => `__Host-tb=${giaTri}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`;

// ---------------------------------------------------------------- trang chặn (Pages Function + trò chơi)
export interface ThongTinChan { ma: string | null; den: string | null; muc: number; ip?: boolean }
/** Các dòng chữ của trang / hộp chặn (thời điểm hiện theo giờ Việt Nam DD/MM/YYYY HH:mm). */
export const dongChan = (c: ThongTinChan): { tieuDe: string; dong: string[] } => {
  const den = c.den ? Date.parse(c.den) : NaN;
  const gioVn = Number.isFinite(den) ? (() => {
    const d = new Date(den + 7 * 3_600_000);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())} ngày ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  })() : null;
  return {
    tieuDe: 'Tạm dừng truy cập',
    dong: [
      c.ip ? 'Mạng bạn đang dùng gửi quá nhiều yêu cầu tới máy chủ trong thời gian ngắn nên tạm bị chặn.'
        : 'Thiết bị này gửi quá nhiều yêu cầu tới máy chủ trong thời gian ngắn nên tạm bị chặn để bảo vệ trò chơi cho mọi người.',
      c.ma ? `Mã thiết bị: ${dinhDangMa(c.ma)}` : '',
      gioVn ? `Mở lại tự động lúc ${gioVn} (giờ Việt Nam).` : 'Chỉ quản trị viên mở lại được.',
      c.muc >= 4 ? 'Đây là lần tái phạm sau một lần chặn dài - chỉ quản trị viên mở sớm được.' : '',
      'Nếu bạn cho rằng đây là nhầm lẫn (ví dụ dùng chung mạng trường học / quán), hãy gửi góp ý kèm mã thiết bị ở trên theo hướng dẫn ở trang giới thiệu, mục "Mã thiết bị và chặn tự động".',
    ].filter(Boolean),
  };
};

/** Bảng ký tự mã - xuất lại cho bài kiểm. */
export { BANG_MA };
