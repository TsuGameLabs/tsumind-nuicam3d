/**
 * TỰ LƯU NHÁP + NGOẠI TUYẾN của studio (đợt 9 Q18 - W4.5 auto-save): ngoài localStorage (giới hạn ~5 MB, có thể đầy với lưới cao độ
 * nhập), bản nháp được ghi vào IndexedDB mỗi 30 giây khi có đổi + lúc rời trang; mở studio mà bản IndexedDB MỚI HƠN (localStorage
 * đầy / bị xóa) thì đề nghị khôi phục. Gửi duyệt khi MẤT MẠNG -> xếp hàng trong IndexedDB, có mạng lại thì tự gửi.
 */
const TEN_CSDL = 'ban-do-3d-studio';
const mo = (): Promise<IDBDatabase | null> => new Promise((ok) => {
  try {
    const r = indexedDB.open(TEN_CSDL, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch { ok(null); }
});
const ghi = async (k: string, v: unknown) => { const db = await mo(); if (!db) return false; return new Promise<boolean>((ok) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => ok(true); tx.onerror = () => ok(false); }); };
const doc = async <T>(k: string): Promise<T | null> => { const db = await mo(); if (!db) return null; return new Promise((ok) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok((r.result as T) ?? null); r.onerror = () => ok(null); }); };
const xoa = async (k: string) => { const db = await mo(); if (!db) return; db.transaction('kv', 'readwrite').objectStore('kv').delete(k); };

export interface BanTuLuu { patch: unknown; luc: number; so: number }
export const taoTuLuu = (o: { layPatch: () => { patch: unknown; so: number }; khiLuu?: (luc: number) => void; chuKy?: number }) => {
  let cuoi = '';
  const luuNgay = async () => {
    const { patch, so } = o.layPatch();
    const s = JSON.stringify(patch);
    if (s === cuoi) return false;
    const luc = Date.now();
    if (await ghi('nhap', { patch, luc, so } satisfies BanTuLuu)) { cuoi = s; o.khiLuu?.(luc); return true; }
    return false;
  };
  const hen = window.setInterval(() => { void luuNgay(); }, o.chuKy ?? 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void luuNgay(); });
  addEventListener('pagehide', () => { void luuNgay(); });
  return { luuNgay, docBan: () => doc<BanTuLuu>('nhap'), dung: () => window.clearInterval(hen) };
};

/** Hàng chờ gửi duyệt khi ngoại tuyến. `gui` trả true khi máy chủ nhận. */
export const taoHangCho = (gui: (than: unknown) => Promise<boolean>, bao: (s: string) => void) => {
  const xa = async () => {
    const ds = (await doc<unknown[]>('cho-gui')) ?? [];
    if (!ds.length || !navigator.onLine) return;
    const con: unknown[] = [];
    for (const t of ds) if (!(await gui(t))) con.push(t);
    if (con.length) await ghi('cho-gui', con); else await xoa('cho-gui');
    if (con.length < ds.length) bao(`Đã gửi ${ds.length - con.length} bản chờ (gửi lúc ngoại tuyến).`);
  };
  addEventListener('online', () => { void xa(); });
  void xa();
  return { them: async (than: unknown) => { await ghi('cho-gui', [...((await doc<unknown[]>('cho-gui')) ?? []), than]); }, xa };
};
