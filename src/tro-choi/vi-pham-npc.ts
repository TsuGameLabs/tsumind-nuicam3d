/** NHẮC VI PHẠM giao thông (D6, chỉ nhắc) + NPC trắc nghiệm (gói nội dung đã xuất bản). Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { nguoiDuocNhin } from '../loi/npc-tat-dinh';
import { dungNhanVat } from '../the-gioi/nhan-vat';
import { chuanHoa, type CauHinhNhanVat } from '../loi/nhan-vat';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiViPhamNpc = (nc: NguCanh) => {
  const { hoi, kho, layJson, matDuong, canh, caoMat, vl, nhieuNguoi, moHop, bao } = nc;
  // ---- Nhắc vi phạm giao thông (đợt 4 Phase D6). Chỉ nhắc, không phạt. Lời nhắc chỉ kèm trích luật khi gói nội dung có văn bản
  // ĐÃ THẨM ĐỊNH (Q6) - chưa có thì chỉ hướng dẫn cách làm đúng, không bịa trích dẫn.
  const oNhacVp = hoi<HTMLInputElement>('#nhac-vi-pham');
  try { oNhacVp.checked = kho?.getItem('ban-do-3d.nhac-vi-pham') !== '0'; } catch { /* riêng tư */ }
  oNhacVp.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.nhac-vi-pham', oNhacVp.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  let loiNhacVp: Record<string, { tieuDe: string; dung: string; muc: string }> = {};
  void import('../loi/vi-pham').then((m) => { nc.boViPham = m.taoBoPhatHien(matDuong); loiNhacVp = m.LOI_NHAC; });
  const theVp = hoi('#nhac-vp');
  let vpDang: { loai: string; t: number; ten: string | null } | null = null;
  let anVp: number | null = null;
  const ghiNhatKyVp = (khoa: string, ban: object) => {
    try { const ds = JSON.parse(kho?.getItem(khoa) ?? '[]') as object[]; ds.push(ban); kho?.setItem(khoa, JSON.stringify(ds.slice(-50))); } catch { /* riêng tư */ }
  };
  const hienViPham = (v: { loai: string; t: number; ten: string | null; tocDoKmh?: number; gioiHan?: number }) => {
    const l = loiNhacVp[v.loai];
    if (!l) return;
    vpDang = v;
    // U1 (d): thẻ nhắc không còn nền / viền - MÀU CHỮ nói mức (tin xanh dương / nhắc vàng / lỗi đỏ, bảng `LOI_NHAC`).
    theVp.dataset.muc = l.muc;
    hoi('#nhac-vp-td').textContent = t(l.tieuDe);
    hoi('#nhac-vp-chu').textContent = `${v.tocDoKmh !== undefined ? `${v.tocDoKmh} / ${v.gioiHan} km/h. ` : ''}${t(l.dung)}`;
    theVp.hidden = false;
    ghiNhatKyVp('ban-do-3d.vi-pham', { loai: v.loai, luc: Date.now(), ten: v.ten });
    nc.ghiSuKien({ loai: 'vi-pham', kieu: v.loai });
    if (anVp) clearTimeout(anVp);
    anVp = window.setTimeout(() => { theVp.hidden = true; }, 9000);
  };
  hoi('#nhac-vp-dong').addEventListener('click', () => { theVp.hidden = true; });
  // Đợt 8 P2 (Y15): "Góp ý" (U1: đổi chữ từ "Báo sai"; tuyến / bảng / id giữ tên cũ) -> hộp nhập lý do -> máy chủ (`/api/bao-sai`, D1) -> biên tập viên xử lý ở studio mục "Góp ý cảnh báo".
  // Chụp vị trí / tốc độ LÚC bị nhắc (người chơi có thể đã đi tiếp khi gõ lý do).
  const hopBs = hoi<HTMLDialogElement>('#hop-bao-sai');
  const oLyDo = hoi<HTMLTextAreaElement>('#bs-ly-do');
  const baoBs = hoi('#bs-bao');
  let bsDang: { loai: string; ten: string | null; x: number; z: number; tocDo?: number; gioiHan?: number } | null = null;
  for (const g of ['Tôi đang đi đúng làn đường', 'Chỗ này không có vỉa hè', 'Giới hạn tốc độ ở đây sai', 'Đường này hai chiều', 'Định vị bị lệch']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t(g);
    b.addEventListener('click', () => { oLyDo.value = oLyDo.value ? `${oLyDo.value.trim()}. ${b.textContent}` : b.textContent ?? ''; oLyDo.focus(); });
    hoi('#bs-goi-y').append(b);
  }
  hoi('#nhac-vp-sai').addEventListener('click', () => {
    if (!vpDang) return;
    const q = vl.viTri();
    const v = vpDang as typeof vpDang & { tocDoKmh?: number; gioiHan?: number };
    bsDang = { loai: v.loai, ten: v.ten, x: q.x, z: q.z, tocDo: v.tocDoKmh, gioiHan: v.gioiHan };
    theVp.hidden = true;
    if (anVp) clearTimeout(anVp);
    hoi('#bs-vp').textContent = `${hoi('#nhac-vp-td').textContent ?? ''}${v.ten ? ` - ${v.ten}` : ''}`;
    oLyDo.value = '';
    baoBs.textContent = '';
    hoi<HTMLButtonElement>('#bs-gui').disabled = false;
    moHop(hopBs);
    oLyDo.focus();
  });
  hoi('#bs-huy').addEventListener('click', () => hopBs.close());
  hoi<HTMLFormElement>('#bs-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!bsDang) return;
    const lyDo = oLyDo.value.trim();
    if (lyDo.length < 5) { baoBs.textContent = t('Hãy viết lý do ít nhất 5 chữ.'); return; }
    const nut = hoi<HTMLButtonElement>('#bs-gui');
    nut.disabled = true;
    ghiNhatKyVp('ban-do-3d.bao-sai', { ...bsDang, lyDo, luc: Date.now() });
    try {
      const r = await fetch('/api/bao-sai', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...bsDang, lyDo }) });
      if (!r.ok) {
        const b = await r.json().catch(() => null) as { message?: string } | null;
        baoBs.textContent = b?.message ?? t('Chưa gửi được - thử lại sau.');
        nut.disabled = false;
        return;
      }
    } catch { baoBs.textContent = t('Chưa gửi được (mất mạng?) - thử lại sau.'); nut.disabled = false; return; }
    hopBs.close();
    bsDang = null;
    bao(t('Cảm ơn góp ý của bạn - biên tập viên sẽ xem và điều chỉnh.'));
  });
  (window as any).__viPham = { hien: hienViPham, sanSang: () => Boolean(nc.boViPham) };
  // ---- NPC + trắc nghiệm (đợt 4 Phase D6): gói nội dung ĐÃ XUẤT BẢN (chưa có thì không có NPC nào). Nạp sau khởi động, không chặn.
  const hopHt = hoi<HTMLDialogElement>('#hoi-dap-npc');
  const nutNpc = hoi<HTMLButtonElement>('#npc-noi');
  let dsNpc: Array<{ npc: import('../loi/noi-dung').Npc; hinh: THREE.Object3D }> = [];
  let goiNd: import('../loi/noi-dung').GoiNoiDung | null = null;
  let npcGan: (typeof dsNpc)[number] | null = null;
  let demNpc = 0;
  hoi('#dong-hoi-dap-npc').addEventListener('click', () => hopHt.close());
  void layJson<{ data?: unknown } | null>('/api/noi-dung', null).then((tho) => {
    const g = (tho?.data ?? null) as import('../loi/noi-dung').GoiNoiDung | null;
    if (!g || g.v !== 1 || !Array.isArray(g.npc) || !g.npc.length) return;
    goiNd = g;
    const TP: Record<string, CauHinhNhanVat['trangPhuc']> = { cskv: 'cskv', csgt: 'cskv', 'truong-ap': 'du-khach', 'huong-dan-vien': 'ao-ba-ba', 'nguoi-dan': 'du-khach' };
    dsNpc = g.npc.filter((n) => Number.isFinite(n.x) && Number.isFinite(n.z)).map((npc) => {
      const hinh = dungNhanVat(chuanHoa({ gioiTinh: 'nam', trangPhuc: TP[npc.vai] ?? 'du-khach' })).nhom;
      hinh.position.set(npc.x, caoMat(npc.x, npc.z), npc.z);
      hinh.name = `npc:${npc.id}`;
      canh.add(hinh);
      return { npc, hinh };
    });
  });
  nutNpc.addEventListener('click', () => {
    if (!npcGan || !goiNd) return;
    nutNpc.hidden = true;
    void import('../giao-dien/hoi-thoai').then(({ moHoiThoai }) => moHoiThoai(hopHt, npcGan!.npc, goiNd!, t, kho, (d) => { if (d > 0) bao(`${t('Điểm tạm tính')} +${d}`); }, (cauHoi, chon) => nc.ghiSuKien({ loai: 'tra-loi', cauHoi, chon })));
  });
  /** Gọi mỗi khung: hiện nút "Trò chuyện" khi đứng gần NPC (đi bộ). */
  // Đợt 9 Q5 (Y16): NPC quay sang NGƯỜI ĐẾN SAU trong tầm 3,5 m (mình hoặc người cùng phòng); cuộc trò chuyện đang mở không bị đóng.
  const denNpc = new Map<string, Map<number, number>>();
  const nhinNpc = new Map<string, { x: number; z: number }>();
  const buocNpc = (dt: number, x: number, z: number, diBo: boolean) => {
    if (!dsNpc.length) return;
    for (const n of dsNpc) {
      const d = nhinNpc.get(n.npc.id);
      if (!d) continue;
      const h = Math.atan2(-(d.x - n.npc.x), -(d.z - n.npc.z));
      n.hinh.rotation.y += Math.atan2(Math.sin(h - n.hinh.rotation.y), Math.cos(h - n.hinh.rotation.y)) * Math.min(1, dt * 4);
    }
    demNpc += dt;
    if (demNpc < 0.25) return;
    demNpc = 0;
    const bay = performance.now();
    for (const n of dsNpc) {
      if (Math.hypot(n.npc.x - x, n.npc.z - z) > 80) { nhinNpc.delete(n.npc.id); continue; }
      const gan: number[] = [];
      if (Math.hypot(n.npc.x - x, n.npc.z - z) < 3.5) gan.push(-1);
      for (const k of nhieuNguoi.khac.values()) if (Number.isFinite(k.x) && Math.hypot(n.npc.x - k.x, n.npc.z - k.z) < 3.5) gan.push(k.id);
      const den = denNpc.get(n.npc.id) ?? denNpc.set(n.npc.id, new Map()).get(n.npc.id)!;
      const ai = nguoiDuocNhin(den, gan, bay);
      const k = ai === null ? null : ai === -1 ? { x, z } : nhieuNguoi.khac.get(ai) ?? null;
      if (k) nhinNpc.set(n.npc.id, { x: k.x, z: k.z }); else nhinNpc.delete(n.npc.id);
    }
    npcGan = diBo && !hopHt.open ? dsNpc.find((n) => Math.hypot(n.npc.x - x, n.npc.z - z) < 3.5) ?? null : null;
    nutNpc.hidden = !npcGan;
    if (npcGan) nutNpc.textContent = `${t('Trò chuyện với')} ${npcGan.npc.ten}`;
  };
  (window as any).__npc = () => ({ so: dsNpc.length, gan: npcGan?.npc.id ?? null });
  return { oNhacVp, hienViPham, buocNpc };
};
