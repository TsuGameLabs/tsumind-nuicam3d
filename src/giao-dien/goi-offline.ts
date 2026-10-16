/**
 * QUẢN LÝ GÓI OFFLINE (đợt 4, Phase E3). Danh mục `/offline-manifest.json` sinh lúc build (mọi tệp + cỡ + mã băm). Mỗi tệp là MỘT
 * mục trong Cache API (bộ đệm riêng `TEN_BO_DEM`; `sw.js` tìm trong mọi bộ đệm nên phục vụ được ngay) kèm header `x-bam`: tải đứt giữa chừng thì lần
 * sau chỉ tải tệp còn thiếu / đã đổi; tạm dừng = dừng sau tệp đang tải. Dọn tệp có mã băm trong tên không còn trong danh mục.
 * Phụ thuộc tiêm vào (Cache API, fetch) để phép thử chạy được ngoài trình duyệt.
 */
/**
 * Bộ đệm RIÊNG của gói (không dùng chung `ban-do-3d-v2` của sw.js): sw.js làm mới `/data/*` mỗi lần mở trang và ghi đè mục bằng bản
 * không có `x-bam` -> gói trông như thiếu tệp (đo 16/10: 59/61). Service worker vẫn phục vụ được vì `caches.match` quét MỌI bộ đệm.
 */
export const TEN_BO_DEM = 'ban-do-3d-goi';

export interface TepGoi { u: string; c: number; b: string }
export interface Goi { ma: string; ten: string; moTa: string; tep: TepGoi[] }
export interface DanhMuc { v: 1; ban: string; goi: Goi[] }
export interface TrangThaiGoi { co: number; tong: number; coByte: number; tongByte: number }

export const docDanhMuc = (tho: unknown): DanhMuc | null => {
  const d = tho as DanhMuc | null;
  if (!d || d.v !== 1 || !Array.isArray(d.goi)) return null;
  const goi = d.goi.filter((g) => g && typeof g.ma === 'string' && Array.isArray(g.tep)).map((g) => ({
    ...g, tep: g.tep.filter((t) => typeof t?.u === 'string' && t.u.startsWith('/') && !t.u.includes('..') && Number.isFinite(t.c) && typeof t.b === 'string'),
  }));
  return { v: 1, ban: String(d.ban ?? ''), goi };
};

export const taoQuanLyGoi = (dep: { caches: CacheStorage; fetch: typeof fetch; goc: string }) => {
  const url = (u: string) => new URL(u, dep.goc).toString();
  const boDem = () => dep.caches.open(TEN_BO_DEM);
  const coSan = async (c: Cache, t: TepGoi) => (await c.match(url(t.u)))?.headers.get('x-bam') === t.b;

  return {
    async trangThai(g: Goi): Promise<TrangThaiGoi> {
      const c = await boDem();
      let co = 0; let coByte = 0;
      for (const t of g.tep) if (await coSan(c, t)) { co += 1; coByte += t.c; }
      return { co, tong: g.tep.length, coByte, tongByte: g.tep.reduce((s, t) => s + t.c, 0) };
    },
    /** Tải các tệp còn thiếu / đã đổi. `dung()` trả true = tạm dừng sau tệp hiện tại. */
    async tai(g: Goi, tienDo: (s: TrangThaiGoi) => void, dung: () => boolean): Promise<'xong' | 'dung' | 'loi'> {
      const c = await boDem();
      const tongByte = g.tep.reduce((s, t) => s + t.c, 0);
      let co = 0; let coByte = 0;
      for (const t of g.tep) {
        if (await coSan(c, t)) { co += 1; coByte += t.c; continue; }
        if (dung()) return 'dung';
        try {
          // `cache: 'reload'`: bỏ qua bộ đệm HTTP của trình duyệt - lấy đúng bản đang phát hành.
          const r = await dep.fetch(url(t.u), { cache: 'reload', credentials: 'same-origin' });
          if (!r.ok) return 'loi';
          const than = await r.arrayBuffer();
          const h = new Headers(r.headers);
          h.set('x-bam', t.b);
          await c.put(url(t.u), new Response(than, { status: 200, headers: h }));
          co += 1; coByte += t.c;
          tienDo({ co, tong: g.tep.length, coByte, tongByte });
        } catch { return 'loi'; }
      }
      return 'xong';
    },
    async xoa(g: Goi): Promise<void> {
      const c = await boDem();
      for (const t of g.tep) await c.delete(url(t.u));
    },
    /** Dọn tệp có mã băm trong tên (bản cũ) không còn trong danh mục - sau mỗi lần phát hành mới. */
    async donCu(dm: DanhMuc): Promise<number> {
      const c = await boDem();
      const con = new Set(dm.goi.flatMap((g) => g.tep.map((t) => url(t.u))));
      let n = 0;
      for (const yc of await c.keys()) {
        const p = new URL(yc.url).pathname;
        if (/^\/(assets|models)\/.+[.-][0-9a-zA-Z_-]{8}\.(js|css|glb)$/.test(p) && !con.has(yc.url)) { await c.delete(yc); n += 1; }
      }
      return n;
    },
  };
};

export const coByte = (n: number): string => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} kB`);
