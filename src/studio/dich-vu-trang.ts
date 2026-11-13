/**
 * ST8 (13/11/2026) - TRANG QUẢN TRỊ "GIÁ DỊCH VỤ" (`/dich-vu`) + "NHÂN SỰ DỊCH VỤ" (`/dich-vu/nhan-su`). Lõi `src/loi/gia-dich-vu.ts`,
 * tuyến `workers/api/src/dich-vu.ts`.
 *
 * Giá dịch vụ: bảng mục (giá đang áp dụng + ngày, lần đổi sắp tới), form mục theo LƯỢC ĐỒ ST7 loại `dich-vu` (`form-dong.ts` - không
 * form cứng), hộp "Giá & lịch sử": đặt giá mới (giá, NGÀY ÁP DỤNG, ghi chú thời điểm - xem trước đúng dòng chữ trò chơi hiện cạnh nút
 * chọn), lịch sử từng lần đặt giá + trạng thái, hủy lần đặt giá CHƯA tới ngày. Nhân sự: số người / xe từng nghề cho đội NPC dịch vụ.
 */
import {
  chuThoiDiemGia, dinhDangGia, docGia, NHAN_TRANG_THAI_GIA, ngayHienThi, type DichVu, type DongGia, type NgheDichVu, type TrangThaiGia,
} from '../loi/gia-dich-vu';
import { nhanDanhMuc, type DuLieuLuocDo } from '../loi/luoc-do-form';
import { dungFormDong } from './form-dong';

export interface PhuThuocDv {
  api: <T>(duong: string, phuongThuc?: string, than?: unknown) => Promise<T>;
  moHop: (tieuDe: string, than: HTMLElement, luu: (f: HTMLFormElement) => Promise<void>, nhanLuu?: string) => void;
  thongBao: (chu: string, loi?: boolean) => void;
  bang: (cot: string[], dong: Array<Array<Node | string>>) => HTMLElement;
  kpi: (ds: Array<[nhan: string, gt: number | string, mau?: 'xanh' | 'do' | 'vang']>) => HTMLElement;
  xacNhan: (cau: string, lam: () => Promise<void>, nhanLuu?: string) => void;
  veLai: () => Promise<void>;
  sua: boolean;
}

const tao = <K extends keyof HTMLElementTagNameMap>(the: K, o: Partial<HTMLElementTagNameMap[K]> & { lop?: string } = {}, ...con: Array<Node | string | null | false>): HTMLElementTagNameMap[K] => {
  const { lop, ...tt } = o;
  const e = Object.assign(document.createElement(the), tt);
  if (lop) e.className = lop;
  for (const c of con) if (c !== null && c !== false) e.append(c);
  return e;
};
const nut = (nhan: string, bam: () => void, lop = '') => { const b = tao('button', { type: 'button', textContent: nhan, lop }); b.addEventListener('click', bam); return b; };

type MucDv = DichVu & { giaHienHanh: DongGia | null; giaSap: DongGia | null; soLanDatGia: number; giaThamKhao: number | null };
type DongLs = DongGia & { trangThai: TrangThaiGia; huyDuoc: boolean };

const oGia = (m: MucDv): HTMLElement => {
  if (m.giaHienHanh) return tao('span', {}, tao('strong', { textContent: dinhDangGia(m.giaHienHanh.gia) }), tao('small', { lop: 'tam', textContent: ` từ ${ngayHienThi(m.giaHienHanh.ngayApDung)}` }));
  if (m.giaThamKhao !== null) return tao('span', { title: 'Chưa đặt giá ở studio - trò chơi dùng giá tham khảo trong mã.' }, `${dinhDangGia(m.giaThamKhao)} `, tao('span', { lop: 'nhan', textContent: 'tham khảo' }));
  return tao('span', { lop: 'tam', textContent: 'Chưa niêm yết' });
};

// ------------------------------------------------------------------------------------------------ GIÁ DỊCH VỤ
export const veTrangDichVu = async (khung: HTMLElement, d: PhuThuocDv): Promise<void> => {
  const [du, ld] = await Promise.all([d.api<{ homNay: string; dichVu: MucDv[] }>('dich-vu'), d.api<DuLieuLuocDo>('luoc-do')]);
  const nhom = nhanDanhMuc(ld.danhMuc.find((b) => b.ma === 'nhom-dich-vu'));
  const ldDv = ld.luocDo.find((x) => x.loai === 'dich-vu')!.ld;

  const moForm = (m: MucDv | null) => {
    const f = dungFormDong(ldDv, ld.danhMuc, (m ?? {}) as unknown as Record<string, unknown>, { laMoi: !m, tienTo: 'qt-dich-vu' });
    const dau = m?.heThong ? tao('p', { lop: 'tam', textContent: `Mục hệ thống - trò chơi dùng mã "${m.ma}" (không xóa được, ẩn bằng ô "Hiện trong trò chơi").` }) : null;
    d.moHop(m ? `Sửa: ${m.ten}` : 'Thêm dịch vụ', tao('div', {}, dau, f.el), async () => {
      const l = f.kiem(); if (l) throw new Error(l);
      await d.api(m ? `dich-vu/${encodeURIComponent(m.ma)}` : 'dich-vu', m ? 'PUT' : 'POST', f.lay());
      await d.veLai();
    });
  };

  const moGia = async (m: MucDv): Promise<void> => {
    const ls = await d.api<{ homNay: string; gia: DongLs[] }>(`dich-vu/${encodeURIComponent(m.ma)}/gia`);
    const oSo = tao('input', { name: 'gia', inputMode: 'numeric', required: true, placeholder: 'vd 270.000', id: 'dv-gia', value: m.giaHienHanh ? String(m.giaHienHanh.gia) : m.giaThamKhao !== null ? String(m.giaThamKhao) : '' });
    const oNgay = tao('input', { name: 'ngayApDung', type: 'date', required: true, value: ls.homNay, id: 'dv-ngay' });
    const oGhi = tao('textarea', { name: 'ghiChu', rows: 2, maxLength: 300, id: 'dv-ghi-chu', placeholder: 'vd: Giá niêm yết tại quầy vé ga chân núi, áp dụng cả ngày lễ.' });
    const xem = tao('p', { lop: 'tam', id: 'dv-xem-truoc' });
    const capNhat = () => {
      const g = docGia(oSo.value);
      xem.textContent = g === null ? 'Giá chưa hợp lệ (số nguyên VND).' : `Trong trò chơi: ${m.ten} ${dinhDangGia(g)} - ${chuThoiDiemGia({ ngayApDung: oNgay.value || null, ghiChu: oGhi.value.trim() || null })}`;
    };
    for (const o of [oSo, oNgay, oGhi]) o.addEventListener('input', capNhat);
    capNhat();
    const dongLs = ls.gia.map((g) => [
      dinhDangGia(g.gia), ngayHienThi(g.ngayApDung),
      tao('span', { lop: `nhan${g.trangThai === 'dang-ap-dung' ? ' xanh' : g.trangThai === 'da-huy' ? ' do' : ''}`, textContent: NHAN_TRANG_THAI_GIA[g.trangThai] }),
      g.ghiChu ?? '', `${g.nguoi ?? ''}`, g.luc ? ngayHienThi(g.luc.slice(0, 10)) : '',
      d.sua && g.huyDuoc ? nut('Hủy', () => d.xacNhan(`Hủy giá ${dinhDangGia(g.gia)} dự kiến áp dụng từ ${ngayHienThi(g.ngayApDung)}?`, async () => { await d.api(`dich-vu/${encodeURIComponent(m.ma)}/gia/${g.id}`, 'DELETE', {}); await d.veLai(); }, 'Hủy giá'), 'nguy') : '',
    ] as Array<Node | string>);
    const than = tao('div', { lop: 'dv-gia' },
      d.sua ? tao('div', {},
        tao('label', {}, 'Giá (VND) *', oSo),
        tao('label', {}, 'Ngày áp dụng *', oNgay),
        tao('label', {}, 'Ghi chú thời điểm giá (hiện cùng nút chọn trong trò chơi)', oGhi),
        xem,
        tao('p', { lop: 'tam', textContent: 'Giá đã / đang áp dụng không sửa được (là lịch sử) - đặt sai thì đặt một giá mới. Giá ngày tương lai hủy được trước ngày đó.' }),
      ) : null,
      tao('h3', { textContent: `Lịch sử giá (${ls.gia.length})` }),
      ls.gia.length ? d.bang(['Giá', 'Áp dụng từ', 'Trạng thái', 'Ghi chú', 'Người đặt', 'Ngày nhập', ''], dongLs) : tao('p', { lop: 'tam', textContent: 'Chưa đặt giá lần nào.' }),
    );
    d.moHop(`Giá & lịch sử: ${m.ten}`, than, async () => {
      if (!d.sua) return;
      const r = await d.api<{ apDungNgay: boolean }>(`dich-vu/${encodeURIComponent(m.ma)}/gia`, 'POST', { gia: oSo.value, ngayApDung: oNgay.value, ghiChu: oGhi.value });
      d.thongBao(r.apDungNgay ? 'Giá mới đã áp dụng (trò chơi thấy sau tối đa 5 phút).' : `Đã lên lịch giá mới từ ${ngayHienThi(oNgay.value)}.`);
      await d.veLai();
    }, d.sua ? 'Đặt giá' : 'Đóng');
  };

  const ds = du.dichVu;
  khung.append(
    d.kpi([
      ['Mục dịch vụ', ds.length], ['Đang hiện', ds.filter((x) => x.hienThi).length, 'xanh'],
      ['Có giá đặt ở studio', ds.filter((x) => x.giaHienHanh).length], ['Sắp đổi giá', ds.filter((x) => x.giaSap).length, ds.some((x) => x.giaSap) ? 'vang' : undefined],
    ]),
    tao('div', { lop: 'hang' }, tao('h2', { textContent: `Giá dịch vụ (${ds.length})` }), d.sua ? nut('Thêm dịch vụ', () => moForm(null)) : null),
    tao('p', { lop: 'tam', textContent: `Hôm nay (giờ Việt Nam): ${ngayHienThi(du.homNay)}. Trò chơi chỉ đọc giá ĐANG áp dụng (bộ đệm 5 phút). Trường của form sửa ở "Lược đồ & Danh mục" (loại "Dịch vụ (giá)"), nhóm ở danh mục "Nhóm dịch vụ".` }),
    d.bang(['Tên', 'Nhóm', 'Đơn vị', 'Giá đang áp dụng', 'Sắp áp dụng', 'Hiện', ''], ds.map((m) => [
      tao('span', {}, m.ten, m.heThong ? tao('small', { lop: 'tam', textContent: ' (hệ thống)' }) : null),
      nhom[m.nhom] ?? m.nhom, m.donVi, oGia(m),
      m.giaSap ? `${dinhDangGia(m.giaSap.gia)} từ ${ngayHienThi(m.giaSap.ngayApDung)}` : '',
      tao('span', { lop: `nhan ${m.hienThi ? 'xanh' : ''}`, textContent: m.hienThi ? 'Hiện' : 'Ẩn' }),
      tao('div', { lop: 'hang' },
        nut(d.sua ? 'Giá & lịch sử' : 'Lịch sử giá', () => { void moGia(m).catch((e) => d.thongBao((e as Error).message, true)); }),
        d.sua ? nut('Sửa', () => moForm(m)) : null,
        d.sua && !m.heThong ? nut('Xóa', () => d.xacNhan(`Xóa dịch vụ "${m.ten}"? Lịch sử giá vẫn được giữ trong máy chủ.`, async () => { await d.api(`dich-vu/${encodeURIComponent(m.ma)}`, 'DELETE', {}); await d.veLai(); }, 'Xóa'), 'nguy') : null,
      ),
    ])),
  );
};

// ------------------------------------------------------------------------------------------------ NHÂN SỰ DỊCH VỤ
export const veTrangNhanSu = async (khung: HTMLElement, d: PhuThuocDv): Promise<void> => {
  const du = await d.api<{ toiDa: number; nghe: Array<NgheDichVu & { soLuong: number }> }>('nhan-su-dich-vu');
  const o = new Map<string, HTMLInputElement>();
  const dong = du.nghe.map((n) => {
    const i = tao('input', { type: 'number', min: '0', max: String(du.toiDa), step: '1', value: String(n.soLuong), disabled: !d.sua, id: `ns-${n.ma}` });
    i.setAttribute('aria-label', `Số ${n.donVi} - ${n.nhan}`);
    o.set(n.ma, i);
    return [n.nhan, tao('span', {}, i, ` ${n.donVi}`), String(n.macDinh), n.moTa] as Array<Node | string>;
  });
  const luu = nut('Lưu số lượng', () => {
    const soLuong = Object.fromEntries([...o].map(([k, i]) => [k, i.value]));
    luu.disabled = true;
    d.api('nhan-su-dich-vu', 'PUT', { soLuong })
      .then(async () => { d.thongBao('Đã lưu nhân sự dịch vụ (trò chơi thấy sau tối đa 5 phút).'); await d.veLai(); })
      .catch((e) => d.thongBao((e as Error).message, true))
      .finally(() => { luu.disabled = false; });
  }, 'chinh');
  luu.id = 'ns-luu';
  const tong = (dv: string) => du.nghe.filter((n) => n.donVi === dv).reduce((s, n) => s + n.soLuong, 0);
  khung.append(
    d.kpi([['Người (thợ, công nhân, kỹ sư)', tong('người')], ['Xe tuần tra', tong('xe')]]),
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'Nhân sự dịch vụ' }), d.sua ? luu : null),
    tao('p', { lop: 'tam', textContent: `Số người / xe của đội NPC dịch vụ trong trò chơi (sửa cột, đường, tuần tra). Mỗi nghề 0..${du.toiDa}; 0 = không có đội đó (sự cố loại đó chờ mãi / modal báo không có người).` }),
    d.bang(['Nghề', 'Số lượng', 'Mặc định', 'Việc'], dong),
  );
};
