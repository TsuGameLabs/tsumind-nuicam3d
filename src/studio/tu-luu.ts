/** TỰ LƯU IndexedDB 30 giây + khôi phục, NGOẠI TUYẾN, NGƯỜI XEM, PHẠM VI, HIỆN DIỆN (đợt 9 Q18). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { diTruPatch } from '../loi/the-gioi-patch';
import { taoHangCho, taoTuLuu } from './luu-tu-dong';
import * as CN from '../loi/chon-nhieu';
import * as TS from './trinh-sua';
import { hoi, nut } from './dom';
import { api, kho } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiTuLuu = (nc: NguCanh) => {
  // ---- Đợt 9 Q18 (W4.5): TỰ LƯU IndexedDB 30 giây + khôi phục khi localStorage mất / đầy; NGOẠI TUYẾN; NGƯỜI XEM; PHẠM VI; HIỆN DIỆN.
  const KHOA_LUC = 'ban-do-3d.studio-nhap-luc';
  const tuLuu = taoTuLuu({ layPatch: () => ({ patch: TS.xuatPatch(nc.ds).patch, so: nc.ds.length }), khiLuu: (luc) => { try { kho?.setItem(KHOA_LUC, String(luc)); } catch { /* đầy */ } } });
  void tuLuu.docBan().then((b) => {
    if (!b) return;
    const lucLs = (() => { try { return Number(kho?.getItem(KHOA_LUC)) || 0; } catch { return 0; } })();
    const lsCo = (() => { try { return kho?.getItem(TS.KHOA_NHAP) != null; } catch { return false; } })();
    if ((lsCo && b.luc <= lucLs + 1000) || b.so === 0) return;
    const p0 = hoi('#canh-goc');
    p0.hidden = false;
    p0.replaceChildren(`Có bản tự lưu (IndexedDB, ${new Date(b.luc).toLocaleString('vi-VN')}, ${b.so} thao tác) mới hơn nháp hiện tại. `, nut('Khôi phục bản tự lưu', () => { const p2 = diTruPatch(b.patch); if (p2) { nc.apLenh(Object.values(p2.patch.o).flat()); nc.bao('Đã khôi phục bản tự lưu.'); } p0.hidden = true; }), ' ', nut('Bỏ qua', () => { p0.hidden = true; }));
  });
  const hangCho = taoHangCho(async (than) => (await api('/api/studio/gui-duyet', 'POST', than)).ok, nc.bao);
  const veMang = () => { const e = hoi('#chi-so'); e.classList.toggle('ngoai-tuyen', !navigator.onLine); if (!navigator.onLine) nc.bao('NGOẠI TUYẾN - nháp vẫn lưu trên máy; gửi duyệt sẽ tự gửi khi có mạng.'); };
  addEventListener('offline', veMang); addEventListener('online', () => { veMang(); nc.bao('Đã có mạng lại.'); });
  if (nc.quyen.coMay && !nc.quyen.sua) nc.bao(`Chế độ XEM (${nc.vaiTro.join(', ')}): soạn thử được trên máy này nhưng không gửi duyệt / xuất bản.`);
  // Phạm vi khu vực của mình (biên tập theo xã / khu): viền tím đứt + cảnh báo khi nháp sửa ngoài phạm vi.
  if (nc.phamVi) { const l = nc.net(nc.phamVi, '#c084fc', true, 3); nc.canh.add(l); }
  // HIỆN DIỆN + KHÓA MỀM: 15 giây / lần báo đối tượng đang chọn; người khác đang chọn gì thì viền cam + tên.
  let nguoiKhac: Array<{ email: string; dangChon: string | null; x: number | null; z: number | null }> = [];
  const nhomKhac = new THREE.Group(); nc.canh.add(nhomKhac);
  nc.baoHienDien = async () => {
    if (!nc.quyen.coMay || document.visibilityState === 'hidden') return;
    const r = await api<typeof nguoiKhac>('/api/studio/hien-dien', 'POST', { dangChon: nc.chon?.id ?? null, x: nc.dk.target.x, z: nc.dk.target.z });
    if (!r.ok || !r.data) return;
    nguoiKhac = r.data;
    nc.huy(nhomKhac);
    for (const n of nguoiKhac) {
      const t = n.dangChon ? nc.opCua(n.dangChon) : undefined;
      const h = t ? TS.hinhCua(t) ?? (CN.viTriOp(t) ? [CN.viTriOp(t)!] : null) : n.dangChon ? nc.duongHien.find((x) => x.id === n.dangChon)?.d.diem ?? null : null;
      if (h && h.length > 1) nhomKhac.add(nc.net(h, '#fb923c', t?.loai !== 'them-duong', 3));
    }
    hoi('#chi-so').title = nguoiKhac.length ? `Đang mở studio: ${nguoiKhac.map((n) => n.email).join(', ')}` : 'Khung hình / giây · tam giác · lượt vẽ';
  };
  window.setInterval(() => { void nc.baoHienDien(); }, 15000);
  void nc.baoHienDien();
  nc.khoaMemCua = (id: string) => nguoiKhac.find((n) => n.dangChon === id)?.email ?? null;
  let truoc = performance.now(); let soKhung = 0;
  let demFps = 0; let mocFps = performance.now();
  nc.ve.info.autoReset = true;
  let mocGom = 0;
  nc.ve.setAnimationLoop(() => {
    const now = performance.now();
    if (now - mocGom > 400) { mocGom = now; nc.gomGhim(); } const dt = Math.min(0.1, (now - truoc) / 1000); truoc = now;
    if (nc.kn.cheDo() === 'mat-dat' && nc.phimGiu.size) {
      const toi2 = (nc.phimGiu.has('w') || nc.phimGiu.has('arrowup') ? 1 : 0) - (nc.phimGiu.has('s') || nc.phimGiu.has('arrowdown') ? 1 : 0);
      const phai = (nc.phimGiu.has('d') || nc.phimGiu.has('arrowright') ? 1 : 0) - (nc.phimGiu.has('a') || nc.phimGiu.has('arrowleft') ? 1 : 0);
      if (toi2 || phai) nc.kn.dich(phai * dt * 3, toi2 * dt * 3);
    }
    nc.kn.buoc(dt);
    nc.ve.render(nc.canh, nc.may);
    if (nc.tamTP) nc.datViTriGizmoTP();
    nc.nhanLcStudio?.capNhat();
    if ((soKhung += 1) % 6 === 0) { nc.veThuoc(); nc.veBdn(); }
    // Đợt 9 Q9 (P8): chỉ số hiệu năng mỗi giây.
    demFps += 1;
    if (now - mocFps > 1000) { const r = nc.ve.info.render; const mem = nc.ve.info.memory; const heap = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory; hoi('#chi-so').textContent = `${Math.round((demFps * 1000) / (now - mocFps))} FPS · ${(r.triangles / 1000).toFixed(0)}k tam giác · ${r.calls} lượt vẽ · ${mem.geometries} hình / ${mem.textures} ảnh${heap ? ` · ${Math.round(heap.usedJSHeapSize / 1048576)} MB` : ''}`; demFps = 0; mocFps = now; }
  });
  return { hangCho, luuNgay: tuLuu.luuNgay };
};
