/**
 * CT2a (13/11/2026): khối "Bố cục mẫu: Công viên nước Thanh Long" trong bảng địa danh của studio. Một lượt bấm:
 *   1. đổi tên địa danh (D1, lưu thẳng máy chủ như nút Lưu của bảng - đủ mọi trường để không mất ảnh / nhãn / thuộc tính);
 *   2. đưa bố cục mặt bằng (`loi/cong-vien-nuoc.ts`) vào BẢN NHÁP (hoàn tác được; áp lại thay đúng bộ `cvn-*`), ẩn nhà OSM cũ trong khu;
 *   3. liệt kê đối tượng studio đã vẽ trong khu (không xóa) + bay tới khu.
 * Gửi duyệt / xuất bản như mọi thay đổi khác.
 */
import { apBoCucCvn, boCucCvn, huongVaoKhu, laDiaDanhCvn, NHAN_HANG_MUC, NHA_CVN, NUOC_CVN, MAT_BANG_CVN, TEN_CONG_VIEN_NUOC, TIEN_TO_CVN } from '../loi/cong-vien-nuoc';
import { huongRaDuong } from '../loi/cong-trinh';
import * as CN from '../loi/chon-nhieu';
import { sangCanh } from '../loi/toa-do';
import { nut, oTich, tao } from './dom';
import { api, type DiaDanhMay } from './chung';
import type { NguCanh } from './ngu-canh';

/** Thân PUT đủ trường của địa danh (Worker GHI ĐÈ mọi cột - thiếu `anh` / `nhan` / `thuocTinh` là xóa chúng). */
export const thanDiaDanh = (g: DiaDanhMay, doi: Partial<Pick<DiaDanhMay, 'ten' | 'viDo' | 'kinhDo'>> = {}) => ({
  ten: doi.ten ?? g.ten, loai: g.loai, viDo: doi.viDo ?? g.viDo, kinhDo: doi.kinhDo ?? g.kinhDo, moTa: g.moTa, lienKet: g.lienKet,
  hienThi: g.hienThi === 1, thuTu: g.thuTu, anh: g.anh ?? null, nhan: g.nhan ?? [], thuocTinh: g.thuocTinh ?? {},
});

export const khoiBoCucCvn = (nc: NguCanh, g: DiaDanhMay): HTMLElement | null => {
  if (!laDiaDanhCvn(g.ten) || !nc.quyen.sua) return null;
  const daCo = nc.ds.some((t) => t.id.startsWith(TIEN_TO_CVN));
  let doiTen = g.ten !== TEN_CONG_VIEN_NUOC;
  const soHm = new Set([...MAT_BANG_CVN, ...NUOC_CVN, ...NHA_CVN].map((x) => x.hm)).size;
  const ap = async () => {
    const [x, z] = sangCanh(g.kinhDo, g.viDo, nc.gocUtm);
    const gan = huongRaDuong(x, z, nc.duongHien.map((d) => d.d), 80).duong;
    const kq = boCucCvn({ x, z, huong: huongVaoKhu({ x, z }, gan) }, nc.dlNha.nha);
    const r = apBoCucCvn(nc.ds, kq, CN.viTriOp);
    if (!window.confirm(`${daCo ? 'Áp LẠI' : 'Áp'} bố cục mẫu "${TEN_CONG_VIEN_NUOC}" (${soHm} hạng mục, ${kq.ops.length} thao tác) vào bản nháp?${kq.an.length ? `\nẨn ${kq.an.length} công trình cũ (dữ liệu gốc giữ nguyên).` : ''}${doiTen ? `\nĐổi tên địa danh "${g.ten}" -> "${TEN_CONG_VIEN_NUOC}" (lưu thẳng máy chủ).` : ''}`)) return;
    if (doiTen) {
      const kqTen = await api(`/api/studio/dia-danh/${encodeURIComponent(g.ma)}`, 'PUT', thanDiaDanh(g, { ten: TEN_CONG_VIEN_NUOC }));
      if (!kqTen.ok) { nc.bao(kqTen.message ?? 'Không đổi được tên địa danh - chưa áp bố cục.'); return; }
      await nc.napGhim();
    }
    if (!nc.apLenh(r.ds)) return;
    nc.kn.bayToi(kq.ranh.reduce((a, p) => a + p[0], 0) / kq.ranh.length, kq.ranh.reduce((a, p) => a + p[1], 0) / kq.ranh.length, 320);
    nc.bao(`Đã áp bố cục ${TEN_CONG_VIEN_NUOC} vào nháp${r.trongKhu.length ? ` - ${r.trongKhu.length} đối tượng đã vẽ trước nằm trong khu (Cây đối tượng, nhóm khác): rà và tự quyết giữ / xóa` : ''}. Hoàn tác: Ctrl+Z.`);
    nc.veBangTrai();
  };
  return tao('div', { lop: 'khoi', id: 'bo-cuc-cvn' },
    tao('h3', { textContent: 'Bố cục mẫu: Công viên nước' }),
    tao('p', { lop: 'tam', textContent: `Theo khảo sát video (CT2a): ${[...new Set([...MAT_BANG_CVN, ...NUOC_CVN, ...NHA_CVN].map((x) => NHAN_HANG_MUC[x.hm]))].join(', ')}. Mô hình máng trượt / núi đá / thác ở đợt sau.` }),
    g.ten !== TEN_CONG_VIEN_NUOC ? oTich(`Đổi tên thành "${TEN_CONG_VIEN_NUOC}"`, doiTen, (v) => { doiTen = v; }) : null,
    nut(daCo ? 'Áp lại bố cục mẫu' : 'Áp bố cục mẫu', () => { void ap(); }, 'chinh'),
  );
};
