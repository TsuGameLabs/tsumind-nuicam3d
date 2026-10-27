/** BẢNG TRÁI: khung chung (tiêu đề, tìm, nút chung, đo đạc). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { chieuDai, chuVi, dienTich, type Diem } from '../loi/kiem-the-gioi';
import { hoi, nut, tao } from './dom';
import type { NguCanh } from './ngu-canh';

export const khoiBangTrai = (nc: NguCanh) => {
  // ================================================================ bảng trái
  const doDac = (h: Diem[], khep: boolean) => tao('p', { lop: 'tam', textContent: khep ? `Diện tích ${dienTich(h).toFixed(1)} m² · chu vi ${chuVi(h).toFixed(1)} m · ${h.length} đỉnh` : `Dài ${chieuDai(h).toFixed(1)} m · ${h.length} điểm` });
  const xemVanBan = (t: unknown) => tao('details', {}, tao('summary', { textContent: 'Xem dạng văn bản' }), tao('pre', { textContent: JSON.stringify(t, null, 1) }));
  const capNhatCheDo = () => {
    const m = nc.kn.cheDo();
    hoi('#che-do-nhin').textContent = m === '2d' ? '3D' : '2D';
    hoi('#mat-dat').setAttribute('aria-pressed', String(m === 'mat-dat'));
    if (m === 'mat-dat') nc.goiY('Nhìn mặt đất: kéo để nhìn quanh, W/A/S/D hoặc mũi tên để đi, Esc / G để thoát.'); else nc.capNhatGoiY();
  };
  // E2d: bảng của một TÒA NHÀ thêm khối "Đơn vị / địa danh trong tòa" ngay trên hàng nút chung.
  const nutChung = () => tao('div', {}, nc.khoiDonViToa() ?? '', nutChungHang());
  const nutChungHang = () => tao('div', { lop: 'hang' },
    nut('Bay tới', () => { if (nc.chon) { const p = nc.viTriCua(nc.chon); if (p) nc.kn.bayToi(p[0], p[1], 160); } }, '', 'F'),
    nut('Nhìn mặt đất', () => { const p = nc.chon ? nc.viTriCua(nc.chon) : null; if (p) { nc.kn.bayToi(p[0], p[1]); setTimeout(() => { nc.kn.datCheDo('mat-dat'); capNhatCheDo(); }, 650); } }),
    nut('Chơi thử tại đây', () => { const p = (nc.chon ? nc.viTriCua(nc.chon) : null) ?? [nc.dk.target.x, nc.dk.target.z]; window.open(`/tham-quan.html?nhap=1&x=${Math.round(p[0])}&z=${Math.round(p[1])}`, '_blank', 'noopener'); }),
  );
  return { doDac, xemVanBan, capNhatCheDo, nutChung };
};
