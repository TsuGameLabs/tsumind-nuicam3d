/**
 * OUTBOX sự kiện điểm (đợt 4, Phase E2). Mọi sự kiện (trả lời câu hỏi, quãng đường, bị nhắc vi phạm) ghi xuống IndexedDB TRƯỚC, gửi
 * sau - chơi offline vẫn tích được, có mạng lại thì gửi. Mỗi sự kiện có `id` ngẫu nhiên: gửi lại không cộng trùng (máy chủ bỏ qua id
 * đã có). Gửi khi: mở trang, sự kiện `online`, thẻ hiện lại, mỗi 60 giây (Background Sync chỉ là thêm - Safari / Firefox không có).
 * Không có IndexedDB (chế độ riêng tư cũ) thì lùi về localStorage.
 */
export interface SuKienMay { id: string; loai: 'tra-loi' | 'quang-duong' | 'vi-pham'; luc: number; [k: string]: unknown }

const TEN_DB = 'ban-do-3d-outbox';
const KHOA_LS = 'ban-do-3d.outbox';
const TRAN = 500;

const moDb = (): Promise<IDBDatabase | null> => new Promise((ok) => {
  try {
    const r = indexedDB.open(TEN_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('su-kien', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ok(null);
  } catch { ok(null); }
});

export const maSuKien = (): string => {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return `sk-${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`;
};

export const taoOutbox = (guiLen: (lo: SuKienMay[]) => Promise<{ nhan: string[] } | null>) => {
  const db = moDb();
  const docLs = (): SuKienMay[] => { try { return JSON.parse(localStorage.getItem(KHOA_LS) ?? '[]') as SuKienMay[]; } catch { return []; } };
  const ghiLs = (ds: SuKienMay[]) => { try { localStorage.setItem(KHOA_LS, JSON.stringify(ds.slice(-TRAN))); } catch { /* đầy */ } };
  const tatCa = async (): Promise<SuKienMay[]> => {
    const d = await db;
    if (!d) return docLs();
    return new Promise((ok) => { const r = d.transaction('su-kien').objectStore('su-kien').getAll(); r.onsuccess = () => ok((r.result as SuKienMay[]).sort((a, b) => a.luc - b.luc)); r.onerror = () => ok([]); });
  };
  const them = async (s: Omit<SuKienMay, 'id' | 'luc'>): Promise<void> => {
    const su = { ...s, id: maSuKien(), luc: Date.now() } as SuKienMay;
    const d = await db;
    if (!d) { ghiLs([...docLs(), su]); return; }
    await new Promise<void>((ok) => { const tx = d.transaction('su-kien', 'readwrite'); tx.objectStore('su-kien').put(su); tx.oncomplete = () => ok(); tx.onerror = () => ok(); });
  };
  const xoa = async (ids: readonly string[]): Promise<void> => {
    const bo = new Set(ids);
    const d = await db;
    if (!d) { ghiLs(docLs().filter((x) => !bo.has(x.id))); return; }
    await new Promise<void>((ok) => { const tx = d.transaction('su-kien', 'readwrite'); for (const id of ids) tx.objectStore('su-kien').delete(id); tx.oncomplete = () => ok(); tx.onerror = () => ok(); });
  };
  let dangGui = false;
  const gui = async (): Promise<number> => {
    if (dangGui || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 0;
    dangGui = true;
    try {
      const ds = (await tatCa()).slice(0, 100);
      if (!ds.length) return 0;
      const r = await guiLen(ds);
      if (r?.nhan.length) await xoa(r.nhan);
      return r?.nhan.length ?? 0;
    } finally { dangGui = false; }
  };
  return { them, gui, tatCa };
};
