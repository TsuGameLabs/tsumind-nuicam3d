/**
 * CHECKIN + ALBUM (đợt 3 ngày 14/10/2026, Phase 12 - đợt 2 P5.3). Ảnh chỉ lưu trong IndexedDB của trình duyệt (không gửi máy chủ),
 * tối đa `TOI_DA_ANH` ảnh (đủ thì xóa ảnh cũ nhất). Trình duyệt chặn IndexedDB (riêng tư) thì Album chỉ sống trong phiên.
 */
export const TOI_DA_ANH = 40;
const TEN_CSDL = 'ban-do-3d-album';
const KHO = 'anh';

export interface AnhAlbum { id: number; luc: number; ten: string; blob: Blob }

/** Bỏ các ảnh cũ nhất khi vượt giới hạn: trả id phải xóa. THUẦN. */
export const canXoa = (ds: ReadonlyArray<{ id: number; luc: number }>, toiDa = TOI_DA_ANH): number[] =>
  [...ds].sort((a, b) => a.luc - b.luc).slice(0, Math.max(0, ds.length - toiDa)).map((a) => a.id);

const moCsdl = (): Promise<IDBDatabase | null> => new Promise((ok) => {
  try {
    const r = indexedDB.open(TEN_CSDL, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(KHO, { keyPath: 'id', autoIncrement: true }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ok(null);
  } catch { ok(null); }
});

export const taoAlbum = () => {
  let bo: AnhAlbum[] = [];
  let soTam = 1;
  const db = moCsdl();
  const lenh = async <T>(che: IDBTransactionMode, f: (k: IDBObjectStore) => IDBRequest<T>): Promise<T | null> => {
    const d = await db;
    if (!d) return null;
    return new Promise((ok) => { const r = f(d.transaction(KHO, che).objectStore(KHO)); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); });
  };
  return {
    async ds(): Promise<AnhAlbum[]> {
      const tu = await lenh<AnhAlbum[]>('readonly', (k) => k.getAll() as IDBRequest<AnhAlbum[]>);
      if (tu) bo = tu;
      return [...bo].sort((a, b) => b.luc - a.luc);
    },
    async them(blob: Blob, ten: string): Promise<void> {
      const anh = { luc: Date.now(), ten, blob };
      const id = await lenh<IDBValidKey>('readwrite', (k) => k.add(anh));
      bo.push({ ...anh, id: typeof id === 'number' ? id : -(soTam++) });
      for (const x of canXoa(bo)) await this.xoa(x);
    },
    async xoa(id: number): Promise<void> {
      await lenh('readwrite', (k) => k.delete(id));
      bo = bo.filter((a) => a.id !== id);
    },
  };
};
