/**
 * BÁO CÁO CSP (phase SEC1, 13/11/2026 - SPEC-SEC CLI-01 / CLI-03) - lõi THUẦN dùng bởi hai Pages Function `_middleware.js` (gắn tiêu
 * đề báo cáo) và Worker `workers/api/src/bao-cao-csp.ts` (nhận, làm gọn, gom).
 *
 * Vì sao LẤY MẪU: mỗi bản báo cáo trình duyệt gửi là MỘT lượt Pages Function + MỘT lượt Worker (gói free 100.000 lượt / ngày cho cả trò
 * chơi). Trusted Types ở chế độ Report-Only báo MỌI lượt gán `innerHTML` - nếu gắn cho mọi lượt tải trang thì vài trăm người chơi cùng
 * lúc là đốt hết hạn mức. Nên middleware chỉ gắn `report-to` + Report-Only cho `TI_LE_MAU` lượt tải trang (trò chơi 10 %, studio 100 % vì
 * vài người dùng); Worker còn trần tần suất theo IP + trần mỗi isolate (bản vượt trần bị bỏ, vẫn trả 204 để trình duyệt không gửi lại).
 *
 * Chỉ dùng `report-to` (Reporting API - trình duyệt GOM nhiều vi phạm thành một lượt gửi ~1 phút), KHÔNG `report-uri` (mỗi vi phạm một
 * POST). Trình duyệt không hỗ trợ `report-to` thì không gửi gì - chấp nhận.
 *
 * Không lưu dữ liệu cá nhân: URL bị chặn chỉ giữ NGUỒN (scheme + host - đường dẫn / tham số có thể mang token), trang chỉ giữ đường dẫn
 * (bỏ query), mẫu mã tối đa 40 ký tự do trình duyệt cắt sẵn. Không IP, không cookie.
 */

import { laNguonTroChoi, NGUON_STUDIO, XEM_TRUOC_STUDIO } from './ten-mien';

/** Tuyến nhận báo cáo (Pages Function của trang trò chơi chuyển sang Worker). */
export const DUONG_BAO_CAO = '/api/csp-bao-cao';
/** Tên điểm báo cáo trong `Reporting-Endpoints` và chỉ thị `report-to`. */
export const TEN_DIEM = 'csp';
/** Tỉ lệ lượt tải trang được gắn báo cáo. */
export const TI_LE_MAU = { troChoi: 0.1, studio: 1 } as const;
/** CSP Report-Only: Trusted Types (CLI-03) - quan sát trước, chặn sau (SPEC mục 11). */
export const CSP_THEO_DOI = "require-trusted-types-for 'script'";
/** Thân báo cáo tối đa (byte) - Function bỏ thân lớn hơn trước khi gọi Worker. */
export const THAN_TOI_DA = 32_768;
/** Số bản ghi tối đa đọc từ một thân. */
export const BAN_GHI_TOI_DA = 20;

export interface TieuDeBaoCao { csp: string; cspTheoDoi: string; diemBaoCao: string }

/** Lượt tải này có được gắn báo cáo không (`r` = số ngẫu nhiên [0, 1)). */
export const layMau = (r: number, tiLe: number): boolean => Number.isFinite(r) && r >= 0 && r < tiLe;

/** Thêm `report-to csp` vào CSP đang chặn (đã có `report-to` thì giữ nguyên) + dựng Report-Only + `Reporting-Endpoints`. */
export const tieuDeBaoCao = (csp: string, diem: string): TieuDeBaoCao => {
  const phan = csp.split(';').map((p) => p.trim()).filter(Boolean);
  if (!phan.some((p) => /^report-to(\s|$)/i.test(p))) phan.push(`report-to ${TEN_DIEM}`);
  return { csp: phan.join('; '), cspTheoDoi: `${CSP_THEO_DOI}; report-to ${TEN_DIEM}`, diemBaoCao: `${TEN_DIEM}="${diem}"` };
};

/** Một vi phạm đã làm gọn - khóa gom = mọi trường trừ `soLan`. */
export interface BanGhiCsp {
  cheDo: 'chan' | 'theo-doi';
  chiThi: string;
  chan: string;
  trang: string;
  tep: string;
  dong: number;
  mau: string;
}

const CHU = /^[a-z-]{1,40}$/;
const TU_KHOA_CHAN = new Set(['inline', 'eval', 'wasm-eval', 'trusted-types-sink', 'trusted-types-policy', 'data', 'blob', 'self', 'about', 'filesystem', 'mediastream']);
const sach = (s: unknown, tran: number): string => (typeof s === 'string' ? s.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, tran) : '');

/** URL bị chặn -> từ khóa của trình duyệt hoặc NGUỒN (không đường dẫn / tham số). */
export const gonChan = (u: unknown): string => {
  const s = sach(u, 2000);
  if (!s) return 'khong-ro';
  const k = s.toLowerCase().replace(/:$/, '');
  if (TU_KHOA_CHAN.has(k)) return k;
  try {
    const x = new URL(s);
    if (x.protocol === 'http:' || x.protocol === 'https:' || x.protocol === 'wss:' || x.protocol === 'ws:') return `${x.protocol}//${x.host}`.slice(0, 120);
    return x.protocol.replace(/:$/, '').slice(0, 20);
  } catch { return 'khong-ro'; }
};

/** URL tài liệu -> đường dẫn (bỏ query / hash) nếu nguồn hợp lệ; null = bỏ bản ghi. */
export const gonTrang = (u: unknown, nguonHopLe: (o: string) => boolean): string | null => {
  try {
    const x = new URL(sach(u, 2000));
    if (!nguonHopLe(x.origin)) return null;
    return x.pathname.slice(0, 120) || '/';
  } catch { return null; }
};

/** Tệp nguồn của vi phạm: cùng nguồn trang -> đường dẫn; nguồn khác -> chỉ nguồn. */
const gonTep = (u: unknown, nguonHopLe: (o: string) => boolean): string => {
  const s = sach(u, 2000);
  if (!s) return '';
  try {
    const x = new URL(s);
    if (x.protocol !== 'http:' && x.protocol !== 'https:') return gonChan(s);
    return nguonHopLe(x.origin) ? x.pathname.slice(0, 120) : x.origin.slice(0, 120);
  } catch { return gonChan(s); }
};

const banGhi = (b: Record<string, unknown>, nguonHopLe: (o: string) => boolean): BanGhiCsp | null => {
  const trang = gonTrang(b.documentURL ?? b['document-uri'], nguonHopLe);
  if (trang === null) return null;
  const chiThiTho = sach(b.effectiveDirective ?? b['effective-directive'] ?? b['violated-directive'], 80).split(/\s+/)[0]?.toLowerCase() ?? '';
  if (!CHU.test(chiThiTho)) return null;
  const cheDoTho = sach(b.disposition, 20);
  const dong = Number(b.lineNumber ?? b['line-number']);
  return {
    cheDo: cheDoTho === 'report' ? 'theo-doi' : 'chan',
    chiThi: chiThiTho,
    chan: gonChan(b.blockedURL ?? b['blocked-uri']),
    trang,
    tep: gonTep(b.sourceFile ?? b['source-file'], nguonHopLe),
    dong: Number.isInteger(dong) && dong > 0 && dong < 1e7 ? dong : 0,
    mau: sach(b.sample ?? b['script-sample'], 40),
  };
};

/**
 * Đọc thân báo cáo: `application/reports+json` (Reporting API - MẢNG `{type: 'csp-violation', body}`) hoặc `application/csp-report`
 * (dạng cũ `{"csp-report": {...}}`). Trả mảng bản ghi đã làm gọn (bỏ bản ghi của trang lạ / sai dạng), hoặc chuỗi lỗi.
 */
export const docBaoCaoCsp = (loaiNoiDung: string | null, than: string, nguonHopLe: (o: string) => boolean): BanGhiCsp[] | string => {
  const loai = (loaiNoiDung ?? '').split(';')[0]!.trim().toLowerCase();
  if (loai !== 'application/reports+json' && loai !== 'application/csp-report' && loai !== 'application/json') return 'Kiểu nội dung không hợp lệ.';
  if (than.length > THAN_TOI_DA) return 'Thân quá lớn.';
  let j: unknown;
  try { j = JSON.parse(than); } catch { return 'JSON hỏng.'; }
  const ds: Record<string, unknown>[] = [];
  if (Array.isArray(j)) {
    for (const r of j.slice(0, BAN_GHI_TOI_DA)) {
      if (r && typeof r === 'object' && (r as { type?: unknown }).type === 'csp-violation') {
        const b = (r as { body?: unknown }).body;
        if (b && typeof b === 'object') ds.push(b as Record<string, unknown>);
      }
    }
  } else if (j && typeof j === 'object' && (j as Record<string, unknown>)['csp-report'] && typeof (j as Record<string, unknown>)['csp-report'] === 'object') {
    ds.push((j as Record<string, Record<string, unknown>>)['csp-report']!);
  } else return 'Không phải báo cáo CSP.';
  const ra: BanGhiCsp[] = [];
  for (const b of ds) { const g = banGhi(b, nguonHopLe); if (g) ra.push(g); }
  return ra;
};

/** Chuỗi khóa gom (Worker băm SHA-256). */
export const chuoiKhoaCsp = (g: BanGhiCsp): string => [g.cheDo, g.chiThi, g.chan, g.trang, g.tep, String(g.dong), g.mau].join('\u001f');

/** Gom các bản ghi trùng trong MỘT thân -> [bản ghi, số lần]. */
export const gomBanGhi = (ds: readonly BanGhiCsp[]): Array<[BanGhiCsp, number]> => {
  const m = new Map<string, [BanGhiCsp, number]>();
  for (const g of ds) { const k = chuoiKhoaCsp(g); const c = m.get(k); if (c) c[1] += 1; else m.set(k, [g, 1]); }
  return [...m.values()];
};

/** Trang được nhận báo cáo: trò chơi (+ xem trước, localhost) và studio (+ xem trước). */
export const nguonBaoCao = (o: string): boolean => laNguonTroChoi(o) || NGUON_STUDIO.includes(o) || XEM_TRUOC_STUDIO.test(o);
/** Nguồn được gửi báo cáo CHÉO nguồn (preflight CORS): chỉ studio - studio đứng sau Access nên báo cáo gửi sang trang trò chơi. */
export const nguonGuiCheo = (o: string | null): boolean => !!o && (NGUON_STUDIO.includes(o) || XEM_TRUOC_STUDIO.test(o));

/** Nhãn tiếng Việt cho studio. */
export const nhanCheDo = (c: string): string => (c === 'theo-doi' ? 'Theo dõi (Report-Only)' : 'Đang chặn');
