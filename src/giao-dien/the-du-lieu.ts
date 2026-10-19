/**
 * Thẻ "Dữ liệu và riêng tư" - giao diện gói offline + thư mục thật (đợt 4 Phase E3), tách khỏi main.ts để nạp trễ (gói khởi động
 * sát trần 300 kB). Logic gói ở `goi-offline.ts`.
 */
type Hoi = <T extends HTMLElement = HTMLElement>(s: string) => T;
export interface PhuThuocDuLieu { hoi: Hoi; t: (s: string) => string; bao: (s: string) => void; kho: Storage | null; nap: () => Promise<[typeof import('./goi-offline'), unknown]> }

export const ganTheDuLieu = (d: PhuThuocDuLieu) => {
  const { hoi, t, bao, kho, nap } = d;
  if (daGan) return daGan;
  let dangTai = false; let dungTai = false;
  const veOffline = async () => {
    const [m, tho] = await nap();
    const dm = m.docDanhMuc(tho);
    const ds = hoi('#goi-offline');
    if (!dm) { ds.replaceChildren(); hoi('#o-nho').textContent = t('Chưa có danh mục gói (bản chạy thử trên máy dev).'); return; }
    const ql = m.taoQuanLyGoi({ caches, fetch: (...a) => fetch(...a), goc: location.origin });
    ds.replaceChildren(...await Promise.all(dm.goi.map(async (g) => {
      const li = document.createElement('li');
      const chu = document.createElement('span');
      const veChu = (s: { co: number; tong: number; coByte: number; tongByte: number }) => { chu.textContent = `${t(g.ten)} - ${m.coByte(s.coByte)} / ${m.coByte(s.tongByte)} (${s.co}/${s.tong} ${t('tệp')})${s.co === s.tong ? ` - ${t('sẵn sàng offline')}` : ''}`; };
      veChu(await ql.trangThai(g));
      const nut = (c: string, f: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t(c); b.addEventListener('click', f); return b; };
      const tai = nut('Tải', async () => {
        if (dangTai) { dungTai = true; return; }
        dangTai = true; dungTai = false; tai.textContent = t('Tạm dừng');
        try { await navigator.storage?.persist?.(); } catch { /* không hỗ trợ */ }
        const kq = await ql.tai(g, veChu, () => dungTai);
        dangTai = false; tai.textContent = t('Tải');
        if (kq === 'xong') { try { kho?.setItem('ban-do-3d.offline-ban', dm.ban); } catch { /* riêng tư */ } void ql.donCu(dm); }
        bao(kq === 'xong' ? t('Đã tải xong dữ liệu offline.') : kq === 'dung' ? t('Đã tạm dừng - bấm Tải để tải tiếp.') : t('Tải chưa xong (mất mạng?) - bấm Tải để tải tiếp.'));
        void veOffline();
      });
      li.append(chu, tai, nut('Xóa', async () => { await ql.xoa(g); try { kho?.removeItem('ban-do-3d.offline-ban'); } catch { /* riêng tư */ } void veOffline(); }));
      return li;
    })));
    try {
      const e = await navigator.storage?.estimate?.();
      const ben = await navigator.storage?.persisted?.();
      hoi('#o-nho').textContent = e ? `${t('Đang dùng')} ${m.coByte(e.usage ?? 0)} / ${m.coByte(e.quota ?? 0)}${ben ? ` · ${t('trình duyệt sẽ không tự xóa')}` : ''}` : '';
    } catch { /* không hỗ trợ */ }
    hoi('#thu-muc-that').hidden = !('showDirectoryPicker' in window);
  };
  // Thư mục thật (Q11, chỉ Chrome / Edge máy tính): chép gói ra thư mục / nạp lại - để chép dữ liệu offline sang máy khác.
  hoi('#xuat-thu-muc').addEventListener('click', async () => {
    try {
      const thuMuc = await (window as any).showDirectoryPicker({ mode: 'readwrite' });
      const c = await caches.open('ban-do-3d-goi');
      let n = 0;
      for (const yc of await c.keys()) {
        const r = await c.match(yc); if (!r) continue;
        const ten = encodeURIComponent(new URL(yc.url).pathname);
        const f = await (await thuMuc.getFileHandle(ten, { create: true })).createWritable();
        await f.write(await r.blob()); await f.close(); n += 1;
      }
      bao(`${t('Đã chép')} ${n} ${t('tệp')}`);
    } catch { /* người dùng hủy */ }
  });
  hoi('#nap-thu-muc').addEventListener('click', async () => {
    try {
      const [m, tho] = await nap();
      const dm = m.docDanhMuc(tho);
      const thuMuc = await (window as any).showDirectoryPicker();
      const c = await caches.open('ban-do-3d-goi');
      const theoUrl = new Map(dm?.goi.flatMap((g) => g.tep.map((x) => [x.u, x])) ?? []);
      let n = 0;
      for await (const [ten, h] of thuMuc.entries()) {
        const u = decodeURIComponent(ten);
        const x = theoUrl.get(u); if (!x || h.kind !== 'file') continue; // chỉ nạp tệp có trong danh mục hiện hành
        const f = await h.getFile();
        await c.put(new URL(u, location.origin).toString(), new Response(f, { headers: { 'x-bam': x.b, 'content-type': f.type || 'application/octet-stream' } }));
        n += 1;
      }
      bao(`${t('Đã nạp')} ${n} ${t('tệp')}`); void veOffline();
    } catch { /* người dùng hủy */ }
  });

  daGan = { veOffline };
  return daGan;
};
let daGan: { veOffline: () => Promise<void> } | null = null;
