/**
 * TÀI NGUYÊN - phần THUẦN (đợt 4, Phase R2-R3; tài liệu tài nguyên v2 mục 7): manifest -> đường dẫn có hash, hàng đợi giới hạn số
 * yêu cầu song song, thử lại có lùi dần, đếm tham chiếu.
 */
export interface MucManifest { duong: string; co: number; coTho?: number; tamGiac?: number; hoatAnh?: number }
export interface Manifest { phienBan: number; tep: Record<string, MucManifest> }

/** Mã tài nguyên từ đường dẫn cũ hoặc mã thẳng: '/models/xe-may.glb' -> 'xe-may'. */
export const maTaiNguyen = (vao: string): string => vao.replace(/^.*\//, '').replace(/\?.*$/, '').replace(/\.[0-9a-f]{8}\.glb$|\.glb$/, '');

/** Đường dẫn để tải: có trong manifest thì bản có HASH, không thì tên trần (bản dựng cũ / manifest hỏng). */
export const duongTaiNguyen = (m: Manifest | null, ma: string): string => m?.tep[ma]?.duong ?? `/models/${ma}.glb`;

/** Manifest hợp lệ tối thiểu (dữ liệu từ mạng - kiểm trước khi dùng). */
export const docManifest = (x: unknown): Manifest | null => {
  const o = x as Manifest | null;
  if (!o || typeof o !== 'object' || typeof o.phienBan !== 'number' || !o.tep || typeof o.tep !== 'object') return null;
  for (const [k, v] of Object.entries(o.tep)) if (!/^[a-z0-9-]+$/.test(k) || typeof v?.duong !== 'string' || !/^\/models\/[a-z0-9.-]+\.glb$/.test(v.duong)) return null;
  return o;
};

/** Hàng đợi: tối đa `toiDa` việc chạy cùng lúc, việc ưu tiên cao (số nhỏ) chạy trước. */
export const taoHangDoi = (toiDa = 6) => {
  let dangChay = 0;
  const cho: Array<{ uu: number; thu: number; chay: () => void }> = [];
  let dem = 0;
  const keTiep = () => {
    while (dangChay < toiDa && cho.length) {
      cho.sort((a, b) => a.uu - b.uu || a.thu - b.thu);
      const v = cho.shift()!;
      dangChay += 1;
      v.chay();
    }
  };
  return {
    them<T>(viec: () => Promise<T>, uuTien = 5): Promise<T> {
      return new Promise<T>((xong, hong) => {
        cho.push({ uu: uuTien, thu: (dem += 1), chay: () => { viec().then(xong, hong).finally(() => { dangChay -= 1; keTiep(); }); } });
        keTiep();
      });
    },
    dangChay: () => dangChay,
    dangCho: () => cho.length,
  };
};

/** Thử lại `lan` lần, chờ `cho0`, `2 x cho0`, ... giữa các lần (mạng yếu). Hỏng hết thì trả `null`. */
export const thuLai = async <T>(viec: () => Promise<T>, lan = 3, cho0 = 400, ngu: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms))): Promise<T | null> => {
  for (let i = 0; i < lan; i += 1) {
    try { return await viec(); } catch { if (i < lan - 1) await ngu(cho0 * 2 ** i); }
  }
  return null;
};

/** Bộ đếm tham chiếu: `lay` tăng, `tra` giảm; về 0 thì gọi `khiHet` (giải phóng). */
export const taoDemThamChieu = (khiHet: (ma: string) => void) => {
  const dem = new Map<string, number>();
  return {
    lay: (ma: string) => { dem.set(ma, (dem.get(ma) ?? 0) + 1); },
    tra: (ma: string) => { const n = (dem.get(ma) ?? 0) - 1; if (n <= 0) { dem.delete(ma); khiHet(ma); } else dem.set(ma, n); },
    so: (ma: string) => dem.get(ma) ?? 0,
  };
};
