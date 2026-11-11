/**
 * ST2 (d): chọn một VẬT CHỨA (vùng, hàng rào khép, nhà / sân nền vẽ mới, khuôn viên công trình) -> bảng trái liệt kê các đối tượng
 * tạo có TÂM nằm trong đa giác, với Sửa (chọn + bay tới) / Ẩn - Hiện (chỉ studio) / Xóa từng cái, Chọn tất cả, Thêm mô hình vào đây.
 * Phần thuần: `trongVung` / `vongChua` / `vongKhuonVien` ở `src/loi/loc-chon-studio.ts`.
 */
import * as L from '../loi/loc-chon-studio';
import { tamDaGiac, type Diem } from '../loi/kiem-the-gioi';
import * as TS from './trinh-sua';
import { nut, tao } from './dom';
import type { NguCanh } from './ngu-canh';

const TOI_DA = 150;

export const khoiTrongVung = (nc: NguCanh, vong: readonly Diem[], boId?: string): HTMLElement => {
  const ds = L.trongVung(nc.ds, vong, boId);
  const ids = ds.map((t) => t.id);
  const doiAn = (id: string, an: boolean) => {
    if (an) nc.anDT.add(id); else nc.anDT.delete(id);
    nc.luuBo(); nc.apDs(nc.ds);
  };
  const dong = (t: (typeof ds)[number]) => {
    const an = nc.anDT.has(t.id) || L.anTheoLoai(t, nc.anLoai);
    const li = tao('li', { lop: an ? 'an' : '' },
      tao('span', { lop: 'ten-cay', textContent: `${nc.tenOp(t)} · ${TS.NHAN_LOAI[t.loai]}` }),
      nut('Sửa', () => { if (an) { nc.bao('Đối tượng đang ẩn - bấm "Hiện" trước.'); return; } nc.chonThem = []; nc.datChon({ kieu: 'tao', id: t.id }, true); }, 'nho', 'Chọn + bay tới để sửa'),
      nut(an ? 'Hiện' : 'Ẩn', () => doiAn(t.id, !an), 'nho', an ? 'Hiện lại trong studio' : 'Ẩn trong studio (không đổi gói)'),
      nut('Xóa', () => nc.apLenh(TS.xoaDoiTuong(nc.ds, t.id)), 'nho nguy', 'Xóa khỏi bản nháp (Ctrl+Z hoàn tác)'));
    li.dataset.id = t.id;
    return li;
  };
  const [cx, cz] = tamDaGiac(vong);
  return tao('section', { lop: 'trong-vung' },
    tao('h3', { textContent: `Đối tượng trong vùng (${ds.length})` }),
    ds.length ? tao('ul', { lop: 'ds-cay' }, ...ds.slice(0, TOI_DA).map(dong), ds.length > TOI_DA ? tao('li', { lop: 'tam', textContent: `... và ${ds.length - TOI_DA} nữa - dùng Cây đối tượng (O) để lọc.` }) : '')
      : tao('p', { lop: 'tam', textContent: 'Chưa có đối tượng tạo nào nằm trong (xét theo tâm).' }),
    tao('div', { lop: 'hang' },
      ds.length ? nut('Chọn tất cả', () => { const chon = ids.filter((id) => !nc.anDT.has(id) && !nc.khoaDT.has(id)); if (chon.length) nc.chonNhieu(chon); else nc.bao('Mọi đối tượng trong vùng đang ẩn / khóa.'); }, 'nho') : '',
      ds.length ? nut('Ẩn tất cả', () => { for (const id of ids) nc.anDT.add(id); nc.luuBo(); nc.apDs(nc.ds); }, 'nho') : '',
      ds.some((t) => nc.anDT.has(t.id)) ? nut('Hiện tất cả', () => { for (const id of ids) nc.anDT.delete(id); nc.luuBo(); nc.apDs(nc.ds); }, 'nho') : '',
      nut('Thêm mô hình vào đây', () => { nc.kn.bayToi(cx, cz, 160); nc.datCongCu('mo-hinh'); nc.thuVien.moHopDat(); }, 'nho', 'Mở "Đặt mô hình 3D" rồi bấm trong vùng để đặt')),
    tao('p', { lop: 'tam', textContent: 'Xét theo tâm đối tượng. Ẩn chỉ trong studio; Xóa vào bản nháp (hoàn tác được).' }));
};
