/** CHỤP ẢNH, CHECKIN + ALBUM, chế độ chụp ảnh (F1), quay phim (F2). Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { DAI_MOT_LUOT } from '../loi/nhan-vat-that';
import { taoAlbum } from '../giao-dien/album';
import { LOP_XE_MINH } from '../loi/anh-sang';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiChupQuay = (nc: NguCanh) => {
  const { hoi, ve, canh, amThanh, xeCo, may, vung, dk, moHop, bao } = nc;
  // ---- Chụp ảnh (mục 7.6): ẩn giao diện, dựng một khung hình rồi lưu NGAY trong cùng lượt (bộ đệm vẽ chưa bị xóa).
  /** B2: màn đen DevTools đang phủ -> không vẽ / mô phỏng. */
  hoi('#chup-anh').addEventListener('click', () => { nc.chupAnh = true; });
  // ---- CHECKIN + ALBUM (Phase 12): nhân vật giơ máy ảnh, lóe trắng, ảnh nổi lên rồi bay vào nút Album; ảnh lưu IndexedDB.
  const album = taoAlbum();
  const denFlash = new THREE.PointLight('#ffffff', 0, 14, 2);
  denFlash.layers.enable(LOP_XE_MINH); // AS1 (c): đèn chớp vẫn soi thân xe người chơi
  canh.add(denFlash);
  const vFlash = new THREE.Vector3();
  const mayAnh = new THREE.PerspectiveCamera(60, 1, 0.2, 30000);
  mayAnh.layers.enable(LOP_XE_MINH);
  hoi('#checkin').addEventListener('click', () => { if (nc.checkinCon <= 0) { nc.checkinCon = DAI_MOT_LUOT['chup-anh']; nc.checkinDaChup = false; } });
  const hopAlbum = hoi<HTMLDialogElement>('#album');
  const veAlbum = async () => {
    const ds = await album.ds();
    const ul = hoi('#album-ds');
    for (const im of ul.querySelectorAll('img')) URL.revokeObjectURL(im.src);
    ul.replaceChildren(...(ds.length ? ds.map((a) => {
      const li = document.createElement('li');
      const url = URL.createObjectURL(a.blob);
      const im = document.createElement('img'); im.src = url; im.alt = a.ten;
      const p0 = document.createElement('p'); p0.className = 'hang-nut';
      // Đợt 5 P7: "Tải về" -> "Xem": mở ảnh trong hộp nổi (nút X đóng + nút Tải về).
      const tai = document.createElement('button'); tai.type = 'button'; tai.textContent = t('Xem');
      tai.addEventListener('click', () => moXemAnh(url, a.ten));
      const xoa = document.createElement('button'); xoa.type = 'button'; xoa.textContent = t('Xóa');
      xoa.addEventListener('click', () => { void album.xoa(a.id).then(veAlbum); });
      p0.append(tai, xoa); li.append(im, p0);
      return li;
    }) : [Object.assign(document.createElement('li'), { textContent: t('Album chưa có ảnh nào.') })]));
  };
  hoi('#mo-album').addEventListener('click', () => { void veAlbum().then(() => moHop(hopAlbum)); });
  const hopXemAnh = hoi<HTMLDialogElement>('#xem-anh');
  const anhXem = hoi<HTMLImageElement>('#xem-anh-img');
  let tenXem = '';
  const moXemAnh = (url: string, ten: string) => { anhXem.src = url; anhXem.alt = ten; tenXem = ten; hoi('#xem-anh-td').textContent = ten; moHop(hopXemAnh); };
  hoi('#xem-anh-dong').addEventListener('click', () => hopXemAnh.close());
  hoi('#xem-anh-tai').addEventListener('click', () => { const l = document.createElement('a'); l.href = anhXem.src; l.download = `${tenXem}.png`; l.click(); });
  hopXemAnh.addEventListener('click', (e) => { if (e.target === hopXemAnh) hopXemAnh.close(); });
  hoi('#dong-album').addEventListener('click', () => hopAlbum.close());
  // ---- Chế độ chụp ảnh (đợt 4 Phase F1): module nạp trễ; khi mở thì vòng lặp chính đóng băng thế giới (xem đầu `vong`).
  (window as any).__thuyVan = () => nc.thuyVan;
  const moCheDoAnh = () => {
    if (nc.cheDoAnh || nc.coHopMo()) return;
    void import('../giao-dien/che-do-anh').then((m) => {
      nc.cheDoAnh = m.moCheDoAnh({
        ve, canh, may, vung, tam: () => nc.nv.position.clone(), t, bao,
        anTuDong: (an) => { if (nc.nguoi) nc.nguoi.nhom.visible = !an; xeCo.nhom.visible = !an && nc.muc !== 'thap'; },
        vaoAlbum: (b, ten) => { void album.them(b, ten); },
        inThuyVan: (g, w, h) => nc.thuyVan?.veLen(g, w, h),
        thoat: () => { nc.cheDoAnh = null; },
      });
    });
  };
  hoi('#che-do-anh').addEventListener('click', moCheDoAnh);
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey && !(e.target as HTMLElement).closest?.('input, textarea, select') && !nc.coHopMo()) moCheDoAnh(); });
  (window as any).__cheDoAnh = () => nc.cheDoAnh;
  // ---- Quay phim (đợt 4 Phase F2): module nạp trễ; thế giới VẪN chạy, camera phim áp ngay trước khi vẽ (xem `ve.render` trong `vong`).
  const moQuayPhim = () => {
    if (nc.quayPhim || nc.coHopMo()) return;
    nc.cheDoAnh?.dong();
    void import('../giao-dien/quay-phim').then((m) => {
      nc.quayPhim = m.moQuayPhim({
        ve, may, vung, t, bao, tam: () => nc.nv.position.clone(), huong: () => dk.xoay, luongAm: () => amThanh.luongGhi(),
        tranGiay: nc.muc === 'thap' ? 15 : 30, thoat: () => { nc.quayPhim = null; },
        thuyVan: () => (nc.thuyVan?.dangHien() ? nc.thuyVan : null),
      });
    });
  };
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey && !(e.target as HTMLElement).closest?.('input, textarea, select') && !nc.coHopMo()) moQuayPhim(); });
  addEventListener('che-do-anh:quay-phim', moQuayPhim);
  (window as any).__quayPhim = () => nc.quayPhim;
  (window as any).__viTriMay = () => may.position.toArray();
  // Đợt 5 P7: CHỚP ĐÈN trước (đèn flash thật ở máy ảnh trên tay + lóe trắng màn hình), RỒI ảnh mới hiện và bay vào Album.
  const loeManHinh = () => { const loe = hoi('#loe'); loe.hidden = false; loe.style.animation = 'none'; void loe.offsetWidth; loe.style.animation = ''; window.setTimeout(() => { loe.hidden = true; }, 520); };
  const bayVaoAlbum = (blob: Blob) => {
    const im = hoi<HTMLImageElement>('#anh-bay');
    im.src = URL.createObjectURL(blob);
    window.setTimeout(() => {
      im.hidden = false;
      Object.assign(im.style, { left: '50%', top: '50%', width: '46%', opacity: '1', transform: 'translate(-50%, -50%)' });
    }, 380);
    window.setTimeout(() => {
      // Nút Album ở dãy nút trên bên phải: bay về góc đó (tọa độ phần trăm của vùng chơi - đúng cả khi giao diện bị quay).
      Object.assign(im.style, { left: '86%', top: '4%', width: '3%', opacity: '0.2' });
    }, 1300);
    window.setTimeout(() => { im.hidden = true; URL.revokeObjectURL(im.src); bao(t('Đã lưu ảnh vào Album.')); }, 2300);
  };
  return { album, denFlash, vFlash, mayAnh, loeManHinh, bayVaoAlbum };
};
