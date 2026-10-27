/**
 * Phase AN1 (27/10/2026): KIỂM ĐẦU VÀO THEO LƯỢC ĐỒ cho tuyến ghi của studio (lõi thuần, Worker api + vitest dùng chung).
 * Thân yêu cầu là dữ liệu KHÔNG tin cậy: trường lạ bị TỪ CHỐI (không lặng lẽ bỏ), chữ chuẩn hóa NFC + cắt khoảng trắng + gom khoảng trắng
 * thừa, số phải hữu hạn và trong khoảng. Lỗi trả `{ code, message }` - message nói TRƯỜNG nào sai, không lộ chi tiết nội bộ.
 */

export type LuocDo =
  | { kieu: 'chu'; tran: number; batBuoc?: boolean; mau?: RegExp; ten?: string }
  | { kieu: 'so'; min: number; max: number; nguyen?: boolean; batBuoc?: boolean; ten?: string }
  | { kieu: 'chon'; ds: readonly string[]; batBuoc?: boolean; ten?: string }
  | { kieu: 'mang'; phanTu: LuocDo; toiDa: number; batBuoc?: boolean; ten?: string }
  | { kieu: 'doi-tuong'; truong: Record<string, LuocDo>; batBuoc?: boolean; ten?: string };

export type KetQuaKiem<T = unknown> = { ok: true; gt: T } | { ok: false; code: 'dau-vao-khong-hop-le'; message: string; truong: string };

class LoiKiem extends Error { constructor(public truong: string, tb: string) { super(tb); } }

const rong = (x: unknown) => x === undefined || x === null || (typeof x === 'string' && !x.trim());

const kiem = (ld: LuocDo, x: unknown, duong: string): unknown => {
  const ten = ld.ten ?? (duong || 'thân yêu cầu');
  if (rong(x) && ld.kieu !== 'doi-tuong') {
    if (ld.batBuoc) throw new LoiKiem(duong, `Thiếu ${ten}.`);
    return null;
  }
  switch (ld.kieu) {
    case 'chu': {
      if (typeof x !== 'string') throw new LoiKiem(duong, `${ten} phải là chữ.`);
      const s = x.normalize('NFC').replace(/\s+/g, ' ').trim();
      if (s.length > ld.tran) throw new LoiKiem(duong, `${ten} tối đa ${ld.tran} ký tự.`);
      if (ld.mau && !ld.mau.test(s)) throw new LoiKiem(duong, `${ten} không hợp lệ.`);
      return s;
    }
    case 'so': {
      const n = typeof x === 'string' && x.trim() ? Number(x) : x;
      if (typeof n !== 'number' || !Number.isFinite(n) || n < ld.min || n > ld.max || (ld.nguyen && !Number.isInteger(n))) {
        throw new LoiKiem(duong, `${ten} phải là số${ld.nguyen ? ' nguyên' : ''} trong khoảng ${ld.min} - ${ld.max}.`);
      }
      return n;
    }
    case 'chon':
      if (typeof x !== 'string' || !ld.ds.includes(x)) throw new LoiKiem(duong, `${ten} không hợp lệ.`);
      return x;
    case 'mang': {
      if (!Array.isArray(x)) throw new LoiKiem(duong, `${ten} phải là danh sách.`);
      if (x.length > ld.toiDa) throw new LoiKiem(duong, `${ten} tối đa ${ld.toiDa} phần tử.`);
      return x.map((v, i) => kiem(ld.phanTu, v, `${duong}[${i}]`));
    }
    case 'doi-tuong': {
      if (rong(x)) { if (ld.batBuoc) throw new LoiKiem(duong, `Thiếu ${ten}.`); x = {}; }
      if (typeof x !== 'object' || Array.isArray(x)) throw new LoiKiem(duong, `${ten} phải là đối tượng JSON.`);
      const o = x as Record<string, unknown>;
      const la = Object.keys(o).find((k) => !Object.prototype.hasOwnProperty.call(ld.truong, k));
      if (la !== undefined) throw new LoiKiem(duong ? `${duong}.${la}` : la, `Trường lạ: ${la.slice(0, 40)}.`);
      const ra: Record<string, unknown> = {};
      for (const [k, con] of Object.entries(ld.truong)) ra[k] = kiem(con, o[k], duong ? `${duong}.${k}` : k);
      return ra;
    }
  }
};

/** Kiểm `x` theo lược đồ. `gt` đã chuẩn hóa (chữ NFC + gọn, số từ chuỗi số, trường vắng = null). */
export const kiemDauVao = <T = Record<string, unknown>>(ld: LuocDo, x: unknown): KetQuaKiem<T> => {
  try { return { ok: true, gt: kiem(ld, x, '') as T }; } catch (e) {
    if (e instanceof LoiKiem) return { ok: false, code: 'dau-vao-khong-hop-le', message: e.message, truong: e.truong };
    throw e;
  }
};

/** Mã lỗi ổn định theo mã HTTP (thân lỗi `{ code, message }`, tài liệu 20261026 mục 6). */
export const MA_LOI: Record<number, string> = {
  400: 'dau-vao-khong-hop-le', 401: 'chua-dang-nhap', 403: 'khong-duoc-phep', 404: 'khong-tim-thay', 405: 'sai-phuong-thuc',
  409: 'xung-dot', 413: 'qua-lon', 422: 'khong-xu-ly-duoc', 429: 'qua-nhanh', 500: 'loi-may-chu', 503: 'chua-san-sang',
};
export const maLoiCua = (s: number): string => MA_LOI[s] ?? (s >= 500 ? 'loi-may-chu' : 'loi');
