/**
 * LỌC TÊN + KIỂM TIN (phần THUẦN, dùng chung cho máy chủ phòng chơi và trình duyệt - `src/loi/nhieu-nguoi.ts` nhập tệp này).
 * Tên hiển thị: chữ cái (kể cả có dấu), số, khoảng trắng, gạch nối; 2-20 ký tự; không chứa từ trong danh sách chặn (so sau khi bỏ
 * dấu + bỏ khoảng trắng). Không hợp lệ thì thành "Du khách" + số.
 */
export const TU_CHAN = ['dit', 'lon', 'cac', 'buoi', 'dmm', 'dcm', 'vcl', 'vkl', 'cut', 'dien', 'dong', 'thangngu', 'admin', 'quantri', 'ubnd', 'congan', 'chutich'];

export const boDau = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

export const locTen = (tho: unknown, so: number): string => {
  const macDinh = `Du khách ${so}`;
  if (typeof tho !== 'string') return macDinh;
  const s = tho.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 20) return macDinh;
  if (!/^[\p{L}\p{N} \-]+$/u.test(s)) return macDinh;
  const gon = boDau(s).toLowerCase().replace(/[\s\-]/g, '');
  // Từ chặn ngắn (<= 4 chữ) chỉ chặn khi là CẢ một từ; từ dài chặn khi xuất hiện bất kỳ đâu.
  const tu = boDau(s).toLowerCase().split(/[\s\-]+/);
  if (TU_CHAN.some((c) => (c.length <= 4 ? tu.includes(c) : gon.includes(c)))) return macDinh;
  return s;
};

/** Ô khu vực (phòng chơi) của một vị trí: lưới 600 m. */
export const O_PHONG = 600;
export const tenPhong = (x: number, z: number): string => `o${Math.floor(x / O_PHONG)}_${Math.floor(z / O_PHONG)}`;

export interface TinVaoTri { t: 'vt'; x: number; z: number; h: number; tt: string; pt: string }
/** `b` (đợt 8 P1) = mã kiểu bong bóng (`loi/bong-bong.ts maBong`): 0-99, đợt 9 Q1 thêm số giây hiện * 100 (tới 1099), H1 26/10 nâng tới 30 giây (3099) - tùy chọn, máy cũ không gửi. */
export interface TinCau { t: 'cau'; i: number; b?: number }
/** Đợt 5 P4: `maNv` = mã chia sẻ nhân vật v2 (`NC2.<base64url>.<kiểm>`) - người khác dựng ĐÚNG nhân vật đã tạo (mô hình thật). */
/**
 * Đợt 9 Q5: đi NHỜ xe (Z20) - `xin-di` / `tra-loi-di` chỉ chuyển tới ĐÚNG người `den` (không phát cả phòng); `do-vat` (Z24) = một vật
 * bị xe tông (mã vật, chỗ, vận tốc va) - phát cả phòng để mọi máy cùng thấy vật văng / cột cong.
 */
export interface TinXinDi { t: 'xin-di'; den: number }
export interface TinTraLoiDi { t: 'tra-loi-di'; den: number; ok: boolean }
export interface TinDoVat { t: 'do-vat'; ma: string; x: number; z: number; vx: number; vz: number }
/**
 * MP2 (18/11/2026) - ĐI CHUNG XE: MỘT loại tin `dc` cho cả sáu thao tác, chuyển tới ĐÚNG người `den` (không phát cả phòng).
 * `ma` = loại yêu cầu (`moi` / `xin` / `doi-lai` / `doi-cho` / `dung`); thiếu `ok` = lời yêu cầu, có `ok` = lời trả lời.
 * `cho` = số chỗ (0 = tay lái), `loai` = loại xe, `ds` = danh sách khách bàn giao khi đổi tay lái ([mã, chỗ]).
 * Phòng KHÔNG giữ trạng thái chuyến đi: mỗi máy tự chạy máy trạng thái thuần `src/loi/di-cung.ts` (phòng chỉ chuyển tin).
 */
export const MA_DI_CUNG = ['moi', 'xin', 'doi-lai', 'doi-cho', 'dung'] as const;
export type MaDiCung = (typeof MA_DI_CUNG)[number];
export interface TinDiCung { t: 'dc'; den: number; ma: MaDiCung; ok?: boolean; cho?: number; loai?: string; ds?: Array<[number, number]> }
export type TinVao = TinVaoTri | TinCau | TinXinDi | TinTraLoiDi | TinDoVat | TinDiCung | { t: 'chao'; ten: string; hinh: unknown; ve?: string; maNv?: string; hs?: HoSoCongKhai; gt?: number } | { t: 'hinh'; hinh: unknown; maNv?: string; hs?: HoSoCongKhai };

/**
 * NV1 (16/11/2026): HỒ SƠ CÔNG KHAI người chơi tự khai - hiện ở bảng "Người đang chơi" của người cùng phòng. Mọi trường TÙY CHỌN; không
 * có IP / mã thiết bị. `loai` = mã danh mục hệ thống `loai-hinh-nguoi-choi` (ST9; `src/loi/tai-san.ts`
 * LOAI_HINH_NGUOI_CHOI_GOC lấy nhãn gốc từ đây - một nguồn). Quê quán tự nhập: <= 40 ký tự, chữ / số / khoảng trắng / , . - và qua bộ lọc từ ngữ như tên.
 */
export const LOAI_HINH_NGUOI_CHOI = ['khach-du-lich', 'khach-hanh-huong', 'nguoi-dan', 'hoc-sinh-sinh-vien', 'khac'] as const;
export type LoaiHinhNguoiChoi = (typeof LOAI_HINH_NGUOI_CHOI)[number];
/** Nhãn GỐC (mã lạ / studio chưa sửa) - MỘT nguồn: `src/loi/tai-san.ts` LOAI_HINH_NGUOI_CHOI_GOC trỏ về đây. */
export const NHAN_LOAI_HINH_GOC: Record<LoaiHinhNguoiChoi, string> = {
  'khach-du-lich': 'Khách du lịch', 'khach-hanh-huong': 'Khách hành hương', 'nguoi-dan': 'Người dân địa phương', 'hoc-sinh-sinh-vien': 'Học sinh - sinh viên', khac: 'Khác',
};
export const TUOI = { min: 6, max: 90 } as const;
export const DAI_QUE = 40;
export interface HoSoCongKhai { tuoi?: number; loai?: LoaiHinhNguoiChoi; que?: string }

/** Từ ngữ không phù hợp (cùng luật với tên): từ chặn ngắn chỉ khi là CẢ một từ, từ dài khi xuất hiện bất kỳ đâu. THUẦN. */
export const coTuChan = (s: string): boolean => {
  const tu = boDau(s).toLowerCase().split(/[\s,.\-]+/).filter(Boolean);
  const gon = tu.join('');
  return TU_CHAN.some((c) => (c.length <= 4 ? tu.includes(c) : gon.includes(c)));
};
/** Quê quán: chuẩn hóa khoảng trắng; sai ký tự / quá dài / từ chặn -> '' (bỏ trường). THUẦN. */
export const locQue = (tho: unknown): string => {
  if (typeof tho !== 'string') return '';
  const s = tho.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > DAI_QUE || !/^[\p{L}\p{N} ,.\-]+$/u.test(s) || coTuChan(s)) return '';
  return s;
};
/** Lọc hồ sơ công khai từ trình duyệt (máy chủ phòng + máy nhận cùng gọi). Không còn trường nào -> undefined. THUẦN. */
export const locHoSo = (tho: unknown): HoSoCongKhai | undefined => {
  if (!tho || typeof tho !== 'object') return undefined;
  const o = tho as Record<string, unknown>;
  const ra: HoSoCongKhai = {};
  const tuoi = typeof o.tuoi === 'number' ? Math.round(o.tuoi) : NaN;
  if (tuoi >= TUOI.min && tuoi <= TUOI.max) ra.tuoi = tuoi;
  if (typeof o.loai === 'string' && (LOAI_HINH_NGUOI_CHOI as readonly string[]).includes(o.loai)) ra.loai = o.loai as LoaiHinhNguoiChoi;
  const que = locQue(o.que);
  if (que) ra.que = que;
  return Object.keys(ra).length ? ra : undefined;
};
/** Mã nhân vật hợp lệ (cùng dạng `docMaChiaSe` của trò chơi kiểm); sai dạng thì bỏ - máy nhận dựng hình theo `hinh` v1. THUẦN. */
export const locMaNv = (v: unknown): string | undefined => (typeof v === 'string' && /^NC2\.[A-Za-z0-9_-]{8,1400}\.[0-9a-z]{4}$/.test(v) ? v : undefined);

/**
 * H1 (26/10/2026): câu chào hiện tới 30 giây trên máy người khác - một người chỉ được phát MỘT câu mỗi `KHOANG_CAU` ms (bấm liên tục
 * thì bỏ câu thừa, không chiếm màn người khác). `truoc` = lúc câu trước được phát (undefined = chưa có). THUẦN.
 */
export const KHOANG_CAU = 2000;
export const duocNoiCau = (truoc: number | undefined, bay: number): boolean => truoc === undefined || bay - truoc >= KHOANG_CAU;

const so = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const chuoi = (v: unknown, max: number): string | null => (typeof v === 'string' && v.length <= max && /^[a-z0-9-]*$/.test(v) ? v : null);

/** Kiểm một tin từ trình duyệt: sai kiểu / ngoài khoảng thì bỏ. THUẦN. */
export const kiemTin = (tho: string): TinVao | null => {
  if (tho.length > 3800) return null; // đợt 5 P4: tin chào mang thêm mã nhân vật v2 (<= ~1.4 kB); NV1: + hồ sơ công khai (<= ~150 B)
  let o: Record<string, unknown>;
  try { o = JSON.parse(tho); } catch { return null; }
  if (o.t === 'vt') {
    const x = so(o.x, -20000, 20000); const z = so(o.z, -20000, 20000); const h = so(o.h, -10, 10);
    const tt = chuoi(o.tt, 20); const pt = chuoi(o.pt, 20);
    return x === null || z === null || h === null || tt === null || pt === null ? null : { t: 'vt', x, z, h, tt, pt };
  }
  if (o.t === 'cau') {
    const i = so(o.i, 0, 29); const b = so(o.b, 0, 3099);
    return i === null ? null : { t: 'cau', i: Math.floor(i), ...(b === null ? {} : { b: Math.floor(b) }) };
  }
  // `ve`: vé phòng do Worker API cấp (đợt 4 Phase G3) - chuỗi base64url, phòng tự giải / kiểm.
  if (o.t === 'chao' && typeof o.ten === 'string') {
    const maNv = locMaNv(o.maNv); const hs = locHoSo(o.hs);
    // MP1: `gt` = phiên bản giao thức máy khách (2 = gói vị trí nhị phân); thiếu = máy khách JSON cũ.
    const gt = so(o.gt, 1, 99);
    return { t: 'chao', ten: o.ten, hinh: o.hinh, ...(typeof o.ve === 'string' && o.ve.length <= 600 ? { ve: o.ve } : {}), ...(maNv ? { maNv } : {}), ...(hs ? { hs } : {}), ...(gt === null ? {} : { gt: Math.floor(gt) }) };
  }
  if (o.t === 'hinh') { const maNv = locMaNv(o.maNv); const hs = locHoSo(o.hs); return { t: 'hinh', hinh: o.hinh, ...(maNv ? { maNv } : {}), ...(hs ? { hs } : {}) }; }
  if (o.t === 'xin-di') { const den = so(o.den, 1, 1e10); return den === null ? null : { t: 'xin-di', den: Math.floor(den) }; }
  if (o.t === 'tra-loi-di') { const den = so(o.den, 1, 1e10); return den === null || typeof o.ok !== 'boolean' ? null : { t: 'tra-loi-di', den: Math.floor(den), ok: o.ok }; }
  if (o.t === 'dc') {
    const den = so(o.den, 1, 1e10);
    const ma = MA_DI_CUNG.includes(o.ma as MaDiCung) ? (o.ma as MaDiCung) : null;
    if (den === null || ma === null) return null;
    // Trường CÓ MẶT mà sai kiểu / ngoài khoảng thì BỎ CẢ TIN, không âm thầm gỡ trường: `ok: 'co'` gỡ đi sẽ biến một lời TRẢ LỜI
    // thành một lời YÊU CẦU mới ở máy nhận, còn `cho: 99` gỡ đi thành lời xin ghế mặc định - cả hai đều là tin của máy khách lạ.
    const cho = o.cho === undefined ? undefined : so(o.cho, 0, 15);
    const loai = o.loai === undefined ? undefined : chuoi(o.loai, 20);
    const ds = o.ds === undefined ? undefined
      : Array.isArray(o.ds) && o.ds.length <= 16 && o.ds.every((c) => Array.isArray(c) && c.length === 2 && so(c[0], 1, 1e10) !== null && so(c[1], 0, 15) !== null)
        ? (o.ds as Array<[number, number]>).map(([i, c]) => [Math.floor(i), Math.floor(c)] as [number, number]) : null;
    if (cho === null || loai === null || ds === null || (o.ok !== undefined && typeof o.ok !== 'boolean')) return null;
    return {
      t: 'dc', den: Math.floor(den), ma, ...(o.ok === undefined ? {} : { ok: o.ok as boolean }),
      ...(cho === undefined ? {} : { cho: Math.floor(cho) }), ...(loai === undefined ? {} : { loai }), ...(ds === undefined ? {} : { ds }),
    };
  }
  if (o.t === 'do-vat') {
    const ma = typeof o.ma === 'string' && o.ma.length <= 40 && /^[a-z0-9:_-]+$/.test(o.ma) ? o.ma : null;
    const x = so(o.x, -20000, 20000); const z = so(o.z, -20000, 20000); const vx = so(o.vx, -80, 80); const vz = so(o.vz, -80, 80);
    return ma === null || x === null || z === null || vx === null || vz === null ? null : { t: 'do-vat', ma, x, z, vx, vz };
  }
  return null;
};

/** Hình nhân vật gửi đi: chỉ giữ các trường cấu hình đã biết, kiểu chuỗi / số ngắn (không nhận đối tượng lạ). THUẦN. */
export const locHinh = (h: unknown): Record<string, string | number> => {
  const ra: Record<string, string | number> = {};
  if (!h || typeof h !== 'object') return ra;
  for (const k of ['gioiTinh', 'dang', 'cao', 'da', 'toc', 'mauToc', 'trangPhuc', 'mauAo', 'mu', 'che']) {
    const v = (h as Record<string, unknown>)[k];
    if (typeof v === 'string' && v.length <= 20 && /^[a-z0-9-]*$/.test(v)) ra[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 10) ra[k] = v;
  }
  return ra;
};
