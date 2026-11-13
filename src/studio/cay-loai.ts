/**
 * ST2 (a): CÂY LOẠI ĐỐI TƯỢNG ở bảng Lớp (phím L) - loại -> kiểu con (mẫu mô hình: thùng rác, ghế đá...), đếm số bản, ô tick ẩn / hiện
 * từng loại (chỉ trong studio, nhớ trên máy - không vào gói), "Chỉ loại này", "Chọn tất cả", danh sách vị trí từng bản + bay tới.
 * Phần thuần: `src/loi/loc-chon-studio.ts`.
 */
import * as L from '../loi/loc-chon-studio';
import { NHAN_HT } from '../loi/ha-tang-tuyen';
import { NHAN_HH } from '../loi/hu-hong';
import { NHAN_BIEN } from '../loi/bien-bao';
import * as TS from './trinh-sua';
import { nut, tao } from './dom';
import { NHAN_VUNG } from './chung';
import { NHAN_VL_MB } from '../loi/mat-bang';
import { NHAN_VK } from '../loi/vach-ke-mat';
import { NHAN_VL_THANG } from '../loi/cau-thang';
import { NHAN_KIEU_NM } from '../loi/nen-mong';
import { NHAN_KIEU_CO } from '../loi/co-rai';
import type { NguCanh } from './ngu-canh';

/** Số dòng vị trí tối đa trong một nhánh mở (loại hàng nghìn bản: lọc / cô lập rồi xem). */
const TOI_DA_VI_TRI = 200;
let moKhoa: string | null = null;

export const nhanKieuCon = (nc: NguCanh, loai: string, con: string): string => {
  const bang: Record<string, Record<string, string> | undefined> = { 'ha-tang': NHAN_HT, 'hu-hong': NHAN_HH, 'bien-bao': NHAN_BIEN, vung: NHAN_VUNG, 'mat-bang': NHAN_VL_MB, 'vach-ke': NHAN_VK, 'cau-thang': NHAN_VL_THANG, 'nen-mong': NHAN_KIEU_NM, 'co-rai': NHAN_KIEU_CO };
  if (loai === 'them') return nc.thuVien.tenCua(con);
  return bang[loai]?.[con] ?? con;
};

export const khoiCayLoai = (nc: NguCanh): HTMLElement => {
  const cay = L.cayLoai(nc.ds);
  const veLai = () => { nc.apDs(nc.ds); nc.veBangPhai(); };
  const datAn = (s: Set<string>) => { nc.anLoai.clear(); for (const k of s) nc.anLoai.add(k); nc.luuBo(); if (nc.chon?.kieu === 'tao' && nc.opCua(nc.chon.id) && L.anTheoLoai(nc.opCua(nc.chon.id)!, nc.anLoai)) nc.datChon(null); veLai(); };
  const anCua = (n: L.NutCay) => nc.anLoai.has(n.khoa) || nc.anLoai.has(n.loai);
  const dong = (n: L.NutCay, nhan: string, cap: 0 | 1): HTMLElement => {
    const an = anCua(n);
    const tich = tao('input', { type: 'checkbox', checked: !an, title: an ? 'Hiện loại này' : 'Ẩn loại này (chỉ trong studio)' });
    tich.setAttribute('aria-label', `Hiện ${nhan}`);
    tich.addEventListener('change', () => datAn(L.doiAnLoai(cay, nc.anLoai, n.khoa, tich.checked)));
    const mo = moKhoa === n.khoa;
    const ten = tao('button', { type: 'button', lop: 'ten-loai', textContent: `${nhan} (${n.dem})`, title: 'Bấm: xem vị trí từng bản' });
    ten.setAttribute('aria-expanded', String(mo));
    ten.addEventListener('click', () => { moKhoa = mo ? null : n.khoa; nc.veBangPhai(); });
    const hang = tao('div', { lop: `dong-loai cap-${cap}${an ? ' an' : ''}` }, tich, ten,
      nut('Chỉ loại này', () => datAn(L.chiLoai(cay, n.khoa)), 'nho', 'Ẩn mọi loại khác (chỉ trong studio)'),
      nut('Chọn tất cả', () => {
        const ids = L.idTheoLoai(nc.ds, n.khoa).filter((id) => !nc.anDT.has(id) && !nc.khoaDT.has(id));
        if (an || !ids.length) { nc.bao(an ? 'Loại đang ẩn - tick để hiện trước.' : 'Không có bản nào chọn được (đang ẩn / khóa).'); return; }
        nc.datCongCu('chon'); nc.chonNhieu(ids); nc.bao(`Đã chọn ${ids.length} ${nhan.toLowerCase()}.`);
      }, 'nho', 'Chọn mọi bản của loại này'));
    hang.dataset.khoa = n.khoa;
    if (!mo) return hang;
    const vt = L.viTriTheoLoai(nc.ds, n.khoa);
    const ul = tao('ul', { lop: 'ds-vi-tri' }, ...vt.slice(0, TOI_DA_VI_TRI).map((v, i) => {
      const li = tao('li', {}, nut(`${i + 1}. ${nc.tenOp(nc.opCua(v.id)!)} · (${v.x}, ${v.z})`, () => {
        if (an || nc.anDT.has(v.id)) { nc.kn.bayToi(v.x, v.z, 120); return; }
        nc.datCongCu('chon'); nc.datChon({ kieu: 'tao', id: v.id }, true);
      }, 'lien', 'Bay tới + chọn'));
      li.dataset.id = v.id;
      return li;
    }), vt.length > TOI_DA_VI_TRI ? tao('li', { lop: 'tam', textContent: `... và ${vt.length - TOI_DA_VI_TRI} bản nữa.` }) : '');
    return tao('div', {}, hang, ul);
  };
  const nhanh = cay.map((n) => tao('div', { lop: 'nhanh-loai' }, dong(n, TS.NHAN_LOAI[n.loai as keyof typeof TS.NHAN_LOAI] ?? n.loai, 0),
    ...(n.conCay.length > 1 || (n.conCay.length === 1 && n.conCay[0].dem !== n.dem) || n.loai === 'them' ? n.conCay.map((c) => dong(c, nhanKieuCon(nc, n.loai, c.con!), 1)) : [])));
  return tao('section', { lop: 'cay-loai' },
    tao('h3', { textContent: 'Loại đối tượng đã vẽ / đặt' }),
    cay.length ? '' : tao('p', { lop: 'tam', textContent: 'Chưa có đối tượng tạo nào trong bản nháp.' }),
    ...nhanh,
    nc.anLoai.size ? nut('Hiện mọi loại', () => datAn(new Set()), 'nho') : '',
    tao('p', { lop: 'tam', textContent: 'Bỏ tick = ẩn trong studio (trò chơi không đổi). Bấm tên loại để xem vị trí từng bản; bấm một dòng để bay tới.' }));
};
