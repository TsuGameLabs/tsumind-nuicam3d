/**
 * BÁO LỖI TRÒ CHƠI (sau lỗi production 20/10/2026 "Maximum call stack size exceeded": người chơi thấy lỗi, nhà phát triển không
 * biết). Trang gửi báo cáo về CHÍNH Worker của trò chơi (`POST /api/bao-loi`, D1 `bao_loi` - migration 0015), không dùng dịch vụ
 * ngoài (CSP `connect-src 'self'`, không gửi dữ liệu người chơi ra bên thứ ba). Báo cáo KHÔNG có dữ liệu cá nhân: không IP, không
 * cookie, không vị trí, không tên; User-Agent rút về "trình duyệt + hệ điều hành"; ngăn xếp bỏ máy chủ / tham số đường dẫn.
 * Dùng chung trang (dựng + phân loại) và Worker (kiểm thân yêu cầu). THUẦN.
 */

/** Giai đoạn khởi động / chạy khi lỗi xảy ra - để đọc báo cáo biết hỏng ở đâu. */
export const GIAI_DOAN = ['tai-du-lieu', 'goi-the-gioi', 'dung-canh', 'lop-studio', 'vat-ly', 'nhan-vat', 'chay', 'khac'] as const;
export type GiaiDoan = (typeof GIAI_DOAN)[number];
export const LOAI_LOI = ['webgl', 'mang', 'bo-nho', 'du-lieu', 'khac'] as const;
export type LoaiLoi = (typeof LOAI_LOI)[number];

export interface BaoLoi {
  loai: LoaiLoi;
  thongDiep: string;
  nganXep: string;
  giaiDoan: GiaiDoan;
  /** Mã bản phát hành (tên tệp JS chính) - biết lỗi thuộc bản nào. */
  ban: string;
  trinhDuyet: string;
  /** Đang ở chế độ an toàn (bỏ gói thế giới) lúc lỗi. */
  anToan: boolean;
  /** Lớp tùy chọn hỏng nhưng trò chơi vẫn chạy (không chặn khởi động). */
  khongChan: boolean;
}

const cat = (s: string, n: number) => (s.length > n ? s.slice(0, n) : s);

/** Phân loại theo thông điệp - quyết định chữ hiện cho người chơi + có nên thử chế độ an toàn. */
export const phanLoaiLoi = (thongDiep: string): LoaiLoi => {
  const m = thongDiep.toLowerCase();
  if (/webgl|context lost|getcontext|shader|gpu|createprogram/.test(m)) return 'webgl';
  if (/failed to fetch|networkerror|network error|load failed|err_internet|timed? ?out|fetch/.test(m)) return 'mang';
  if (/out of memory|allocation failed|array buffer allocation|invalid array length|memory access out of bounds/.test(m)) return 'bo-nho';
  if (/call stack|too much recursion|recursion|is not a function|cannot read|undefined|null|json|unexpected token|nan/.test(m)) return 'du-lieu';
  return 'khac';
};

/** "Chrome 141 / Windows" - chỉ họ trình duyệt + bản chính + hệ điều hành (không dấu vân tay thiết bị). */
export const tomTrinhDuyet = (ua: string): string => {
  const he = /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Mac OS X|Macintosh/.test(ua) ? 'macOS'
    : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'khác';
  const t = /Edg\/(\d+)/.exec(ua) ? `Edge ${/Edg\/(\d+)/.exec(ua)![1]}`
    : /SamsungBrowser\/(\d+)/.exec(ua) ? `Samsung ${/SamsungBrowser\/(\d+)/.exec(ua)![1]}`
      : /(?:OPR|Opera)\/(\d+)/.exec(ua) ? `Opera ${/(?:OPR|Opera)\/(\d+)/.exec(ua)![1]}`
        : /Firefox\/(\d+)/.exec(ua) ? `Firefox ${/Firefox\/(\d+)/.exec(ua)![1]}`
          : /CriOS\/(\d+)/.exec(ua) ? `Chrome ${/CriOS\/(\d+)/.exec(ua)![1]}`
            : /Chrome\/(\d+)/.exec(ua) ? `Chrome ${/Chrome\/(\d+)/.exec(ua)![1]}`
              : /Version\/(\d+)[\d.]* .*Safari/.exec(ua) ? `Safari ${/Version\/(\d+)/.exec(ua)![1]}` : 'khác';
  return `${t} / ${he}`;
};

/** Ngăn xếp gọn: bỏ máy chủ + tham số (`https://nuicam3d.tsumind.com/assets/a.js?x=1:2:3` -> `/assets/a.js:2:3`), tối đa 25 dòng / 2.000 ký tự. */
export const gonNganXep = (s: string): string => cat(s.split('\n').slice(0, 25).map((l) => l.replace(/[a-z][a-z0-9+.-]*:\/\/[^/\s)]+/gi, '').replace(/\?[^:\s)]*/g, '').trim()).join('\n'), 2000);

/** Dựng báo cáo từ một lỗi bất kỳ (Error, chuỗi, đối tượng lạ). */
export const taoBaoLoi = (e: unknown, ctx: { giaiDoan: GiaiDoan; ban: string; ua: string; anToan: boolean; khongChan?: boolean }): BaoLoi => {
  const err = e as { message?: unknown; stack?: unknown; name?: unknown } | null;
  const ten = typeof err?.name === 'string' ? err.name : '';
  const tho = typeof err?.message === 'string' ? err.message : typeof e === 'string' ? e : (() => { try { return JSON.stringify(e) ?? String(e); } catch { return String(e); } })();
  const thongDiep = cat(`${ten && !tho.startsWith(ten) ? `${ten}: ` : ''}${tho}`.replace(/[a-z][a-z0-9+.-]*:\/\/[^/\s)]+/gi, ''), 300);
  return {
    loai: phanLoaiLoi(thongDiep), thongDiep, nganXep: typeof err?.stack === 'string' ? gonNganXep(err.stack) : '',
    giaiDoan: ctx.giaiDoan, ban: cat(ctx.ban, 40), trinhDuyet: tomTrinhDuyet(ctx.ua), anToan: ctx.anToan, khongChan: Boolean(ctx.khongChan),
  };
};

/**
 * Khóa gom: cùng thông điệp (bỏ số - tọa độ / chỉ số khác nhau vẫn là một lỗi) + dòng ngăn xếp đầu + bản + giai đoạn. Worker băm
 * SHA-256 chuỗi này làm khóa chính; cùng khóa chỉ tăng bộ đếm.
 */
export const chuoiKhoaLoi = (b: Pick<BaoLoi, 'thongDiep' | 'nganXep' | 'ban' | 'giaiDoan'>): string =>
  [b.thongDiep.replace(/\d+(\.\d+)?/g, '#'), b.nganXep.split('\n').find((l) => /\.(js|ts)/.test(l)) ?? '', b.ban, b.giaiDoan].join('|');

/** Kiểm thân yêu cầu ở Worker; `string` = thông báo lỗi. */
export const docBaoLoi = (b: unknown): BaoLoi | string => {
  if (!b || typeof b !== 'object') return 'Thân yêu cầu không hợp lệ.';
  const o = b as Record<string, unknown>;
  const chu = (v: unknown, n: number) => (typeof v === 'string' ? cat(v.replace(/\u0000/g, ''), n) : '');
  const thongDiep = chu(o.thongDiep, 300).trim();
  if (!thongDiep) return 'Thiếu thông điệp lỗi.';
  const giaiDoan = (GIAI_DOAN as readonly string[]).includes(o.giaiDoan as string) ? (o.giaiDoan as GiaiDoan) : 'khac';
  return {
    loai: (LOAI_LOI as readonly string[]).includes(o.loai as string) ? (o.loai as LoaiLoi) : phanLoaiLoi(thongDiep),
    thongDiep, nganXep: gonNganXep(chu(o.nganXep, 4000)), giaiDoan,
    ban: chu(o.ban, 40).replace(/[^\w.-]/g, ''), trinhDuyet: chu(o.trinhDuyet, 60), anToan: o.anToan === true, khongChan: o.khongChan === true,
  };
};

/** Bộ chặn tràn báo cáo trên MỘT trang: tối đa `toiDa` báo cáo, mỗi khóa một lần. */
export const taoBoChanBaoLoi = (toiDa = 5): ((khoa: string) => boolean) => {
  const da = new Set<string>();
  return (khoa) => { if (da.size >= toiDa || da.has(khoa)) return false; da.add(khoa); return true; };
};

/**
 * Sau khi khởi động hỏng: có gói thế giới (dữ liệu studio) mà chưa ở chế độ an toàn, lỗi không phải mạng / WebGL -> tự nạp lại BỎ
 * gói (`?an-toan=1`) để người chơi vẫn vào được thế giới gốc. Mỗi phiên tab chỉ tự thử một lần (`daThu`) - không vòng nạp lại.
 */
export const nenThuAnToan = (x: { coGoiTheGioi: boolean; anToan: boolean; daThu: boolean; loai: LoaiLoi }): boolean =>
  x.coGoiTheGioi && !x.anToan && !x.daThu && x.loai !== 'mang' && x.loai !== 'webgl';

/** Chữ cho người chơi theo loại lỗi (tiếng Việt gốc - trang dịch qua `t()`). Chỉ nhắc WebGL khi lỗi THẬT là WebGL. */
export const CHU_LOI: Record<LoaiLoi, string> = {
  webgl: 'Trình duyệt không dựng được đồ họa 3D (WebGL 2). Hãy cập nhật trình duyệt, bật "tăng tốc phần cứng" hoặc thử Chrome / Safari bản mới.',
  mang: 'Mất kết nối khi tải dữ liệu. Kiểm tra mạng rồi bấm Thử lại.',
  'bo-nho': 'Máy không đủ bộ nhớ để mở bản đồ 3D. Đóng bớt thẻ / ứng dụng khác rồi bấm Thử lại, hoặc chọn đồ họa Thấp.',
  'du-lieu': 'Dữ liệu bản đồ có lỗi. Lỗi đã được gửi cho đội phát triển - bấm Thử lại.',
  khac: 'Đã có lỗi không mong muốn. Lỗi đã được gửi cho đội phát triển - bấm Thử lại.',
};
