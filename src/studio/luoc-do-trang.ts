/**
 * ST7 (13/11/2026) - TRANG QUẢN TRỊ "LƯỢC ĐỒ & DANH MỤC" (`/luoc-do`, `/luoc-do/danh-muc`; vai Quản trị). Lõi `src/loi/luoc-do-form.ts`,
 * tuyến `workers/api/src/luoc-do.ts`.
 *
 * Lược đồ: chọn loại tài nguyên -> danh sách trường theo nhóm (KÉO THẢ đổi thứ tự / nhóm; nút lên / xuống cho bàn phím), sửa trường /
 * nhóm qua hộp thoại, XEM TRƯỚC FORM trực tiếp bên phải, "Xem trước di trú" (máy chủ đếm trên dữ liệu thật) rồi mới "Xuất bản"
 * (mất dữ liệu phải tích đồng ý), lịch sử phiên bản + "Hoàn tác về bản này". Bản nháp đang soạn nhớ trên máy (localStorage).
 * Danh mục: mục dropdown - thêm / sửa nhãn / xóa / kéo thả sắp xếp / ẩn; mục hệ thống chỉ ẩn / đổi nhãn; lịch sử + khôi phục.
 */
import {
  diChuyenNhom, diChuyenTruong, doiThuTuTruong, idMoi, KIEU_TRUONG, LOAI_TAI_NGUYEN, NHAN_KIEU, NHAN_LOAI_TN, TRUONG_LOI, truongDungBo,
  type DuLieuLuocDo, type GiaTri, type KetQuaXemTruoc, type KieuTruong, type LoaiTaiNguyen, type LuocDoForm, type MucDanhMuc, type NhomForm, type TruongForm,
} from '../loi/luoc-do-form';
import { boDau } from '../loi/dinh-tuyen-studio';
import { dungFormDong } from './form-dong';

export interface PhuThuocLd {
  api: <T>(duong: string, phuongThuc?: string, than?: unknown) => Promise<T>;
  moHop: (tieuDe: string, than: HTMLElement, luu: (f: HTMLFormElement) => Promise<void>, nhanLuu?: string) => void;
  thongBao: (chu: string, loi?: boolean) => void;
  bang: (cot: string[], dong: Array<Array<Node | string>>) => HTMLElement;
}
export type { DuLieuLuocDo };

const tao = <K extends keyof HTMLElementTagNameMap>(the: K, o: Partial<HTMLElementTagNameMap[K]> & { lop?: string } = {}, ...con: Array<Node | string | null | false>): HTMLElementTagNameMap[K] => {
  const { lop, ...tt } = o;
  const e = Object.assign(document.createElement(the), tt);
  if (lop) e.className = lop;
  for (const c of con) if (c !== null && c !== false) e.append(c);
  return e;
};
const nut = (nhan: string, bam: () => void, lop = '', tieuDe = '') => { const b = tao('button', { type: 'button', textContent: nhan, lop, title: tieuDe }); b.addEventListener('click', bam); return b; };
const sao = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const KHO = 'ban-do-3d.studio-luoc-do-nhap';
interface Nhap { loai: LoaiTaiNguyen; goc: number; ld: LuocDoForm; tuBan?: number }
const docNhap = (): Partial<Record<LoaiTaiNguyen, Nhap>> => { try { return JSON.parse(localStorage.getItem(KHO) ?? '{}') ?? {}; } catch { return {}; } };
const ghiNhap = (ds: Partial<Record<LoaiTaiNguyen, Nhap>>) => { try { localStorage.setItem(KHO, JSON.stringify(ds)); } catch { /* chế độ riêng tư */ } };

/** Slug a-z0-9- từ nhãn tiếng Việt (mã mục / khóa trường gợi ý). */
export const slug = (s: string, tran = 40): string => boDau(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, tran) || 'muc';

// ------------------------------------------------------------------------------------------------ LƯỢC ĐỒ
let loaiDang: LoaiTaiNguyen = 'dia-danh';
export const veTrangLuocDo = async (khung: HTMLElement, d: PhuThuocLd): Promise<void> => {
  const du = await d.api<DuLieuLuocDo>('luoc-do');
  const dsNhap = docNhap();
  const hh = du.luocDo.find((x) => x.loai === loaiDang) ?? du.luocDo[0];
  let nhap: Nhap = dsNhap[hh.loai] && dsNhap[hh.loai]!.goc === hh.phienBan ? dsNhap[hh.loai]! : { loai: hh.loai, goc: hh.phienBan, ld: sao(hh.ld) };
  let xemTruoc: { bam: string; kq: KetQuaXemTruoc } | null = null;
  const bamLd = () => JSON.stringify(nhap.ld);
  const coThayDoi = () => bamLd() !== JSON.stringify(hh.ld) || Boolean(nhap.tuBan);
  const luuNhap = () => { const ds = docNhap(); if (coThayDoi()) ds[nhap.loai] = nhap; else delete ds[nhap.loai]; ghiNhap(ds); };
  const datLd = (ld: LuocDoForm) => { nhap = { ...nhap, ld }; xemTruoc = null; luuNhap(); ve(); };

  const chonLoai = tao('select', { id: 'ld-loai', 'aria-label': 'Loại tài nguyên' } as Partial<HTMLSelectElement>);
  for (const l of LOAI_TAI_NGUYEN) chonLoai.append(tao('option', { value: l, textContent: `${NHAN_LOAI_TN[l]}${dsNhap[l] ? ' (nháp)' : ''}`, selected: l === hh.loai }));
  chonLoai.addEventListener('change', () => { loaiDang = chonLoai.value as LoaiTaiNguyen; khung.replaceChildren(); void veTrangLuocDo(khung, d); });

  const vungSua = tao('div', { lop: 'ld-sua', id: 'ld-sua' });
  const vungXem = tao('div', { lop: 'ld-xem', id: 'ld-xem' });
  const vungDiTru = tao('div', { id: 'ld-di-tru' });
  const vungLichSu = tao('div', { id: 'ld-lich-su' });
  const trangThai = tao('p', { lop: 'tam', id: 'ld-trang-thai' });

  // -------- hộp thoại sửa trường / nhóm
  const suaTruong = (t: TruongForm | null) => {
    const laMoi = !t;
    const x: TruongForm = t ? sao(t) : { id: idMoi('t', nhap.ld.truong.map((q) => q.id)), khoa: '', nhan: '', kieu: 'chu', nhom: nhap.ld.nhom.at(-1)!.id, rong: 1 };
    const loi = TRUONG_LOI[nhap.loai].find((q) => `loi-${q.khoa}` === x.id);
    const o = (nhan: string, ten: string, gt: unknown, them: Partial<HTMLInputElement> = {}) => tao('label', {}, nhan, tao('input', { name: ten, value: gt === undefined || gt === null ? '' : String(gt), ...them }));
    const chon = (nhan: string, ten: string, gt: string, ds: Record<string, string>, khoa = false) => {
      const s = tao('select', { name: ten, disabled: khoa });
      for (const [k, v] of Object.entries(ds)) s.append(tao('option', { value: k, textContent: v, selected: k === gt }));
      return tao('label', {}, nhan, s);
    };
    const tich = (nhan: string, ten: string, gt: boolean, khoa = false) => tao('label', { lop: 'dong' }, tao('input', { type: 'checkbox', name: ten, checked: gt, disabled: khoa }), nhan);
    const kieuDs = loi ? { [x.kieu]: NHAN_KIEU[x.kieu] } : Object.fromEntries(KIEU_TRUONG.map((k) => [k, NHAN_KIEU[k]]));
    const than = tao('div', { lop: 'ld-hop' },
      loi ? tao('p', { lop: 'canh-bao', textContent: `Trường LÕI${loi.troChoiDoc ? ' (trò chơi đang đọc)' : ''}: khóa, kiểu, danh mục, ràng buộc cố định. Đổi được nhãn, gợi ý, nhóm, độ rộng, ${loi.batBuocCung ? '' : 'bắt buộc, ẩn, '}mặc định.` }) : null,
      tao('div', { lop: 'luoi-2' }, o('Nhãn', 'nhan', x.nhan, { required: true, maxLength: 120 }), o('Khóa (a-z, 0-9, -, _)', 'khoa', x.khoa, { required: true, maxLength: 40, disabled: Boolean(loi), pattern: loi ? undefined : '[a-z0-9_\\-]{1,40}' } as Partial<HTMLInputElement>)),
      tao('div', { lop: 'luoi-2' }, chon('Kiểu', 'kieu', x.kieu, kieuDs, Boolean(loi)), chon('Danh mục (kiểu Chọn)', 'danhMuc', x.danhMuc ?? '', { '': '(không)', ...Object.fromEntries(du.danhMuc.map((b) => [b.ma, b.nhan])) }, Boolean(loi))),
      tao('div', { lop: 'luoi-2' }, chon('Nhóm', 'nhom', x.nhom, Object.fromEntries(nhap.ld.nhom.map((n) => [n.id, n.nhan]))), chon('Độ rộng', 'rong', String(x.rong), { 1: 'Nửa hàng', 2: 'Cả hàng' })),
      o('Gợi ý dưới ô (tùy chọn)', 'goiY', x.goiY, { maxLength: 200 }),
      tao('div', { lop: 'luoi-2' }, o('Mặc định khi tạo mới', 'macDinh', x.macDinh, { maxLength: 200 }), o('Nhãn ô trống (kiểu Chọn)', 'nhanRong', x.nhanRong, { maxLength: 80 })),
      tao('div', { lop: 'luoi-2' }, o('Tối đa ký tự (chữ)', 'tran', x.tran, { inputMode: 'numeric', disabled: Boolean(loi) }), tao('div', { lop: 'luoi-2' }, o('Nhỏ nhất (số)', 'min', x.min, { inputMode: 'decimal', disabled: Boolean(loi) }), o('Lớn nhất (số)', 'max', x.max, { inputMode: 'decimal', disabled: Boolean(loi) }))),
      tao('div', { lop: 'hang' }, tich('Bắt buộc', 'batBuoc', Boolean(x.batBuoc), Boolean(loi?.batBuocCung)), tich('Ẩn trên form', 'an', Boolean(x.an), Boolean(loi?.batBuocCung)), tich('Số nguyên', 'nguyen', Boolean(x.nguyen), Boolean(loi))),
    );
    const oKhoa = than.querySelector<HTMLInputElement>('input[name=khoa]')!;
    if (laMoi) than.querySelector<HTMLInputElement>('input[name=nhan]')!.addEventListener('input', (e) => { if (!oKhoa.dataset.tay) oKhoa.value = slug((e.target as HTMLInputElement).value).replace(/-/g, '-'); });
    oKhoa.addEventListener('input', () => { oKhoa.dataset.tay = '1'; });
    d.moHop(laMoi ? 'Thêm trường' : `Sửa trường: ${x.nhan}`, than, async (f) => {
      const g = (ten: string) => ((f.elements.namedItem(ten) as HTMLInputElement | null)?.value ?? '').trim();
      const ti = (ten: string) => Boolean((f.elements.namedItem(ten) as HTMLInputElement | null)?.checked);
      const so = (ten: string) => (g(ten) === '' ? undefined : Number(g(ten).replace(',', '.')));
      const kieu = (loi ? x.kieu : g('kieu')) as KieuTruong;
      const y: TruongForm = { id: x.id, khoa: loi ? x.khoa : g('khoa'), nhan: g('nhan'), kieu, nhom: g('nhom'), rong: g('rong') === '1' ? 1 : 2 };
      if (!y.nhan) throw new Error('Thiếu nhãn.');
      if (!loi && !/^[a-z0-9_-]{1,40}$/.test(y.khoa)) throw new Error('Khóa chỉ gồm a-z, 0-9, - và _.');
      if (nhap.ld.truong.some((q) => q.id !== y.id && q.khoa.toLowerCase() === y.khoa.toLowerCase())) throw new Error(`Khóa "${y.khoa}" đã có.`);
      if (loi) { for (const k of ['danhMuc', 'tran', 'min', 'max', 'nguyen'] as const) if (x[k] !== undefined) (y as unknown as Record<string, unknown>)[k] = x[k]; }
      else {
        if (kieu === 'chon') { if (!g('danhMuc')) throw new Error('Kiểu Chọn cần một danh mục.'); y.danhMuc = g('danhMuc'); }
        if (kieu === 'chu' || kieu === 'van-ban' || kieu === 'lien-ket') y.tran = so('tran') ?? (kieu === 'van-ban' ? 2000 : 200);
        if (kieu === 'so') { if (so('min') !== undefined) y.min = so('min'); if (so('max') !== undefined) y.max = so('max'); if (ti('nguyen')) y.nguyen = true; }
      }
      if (loi?.batBuocCung || ti('batBuoc')) y.batBuoc = true;
      if (ti('an') && !y.batBuoc) y.an = true;
      if (g('goiY')) y.goiY = g('goiY');
      if (g('nhanRong') && kieu === 'chon') y.nhanRong = g('nhanRong');
      if (g('macDinh')) y.macDinh = (kieu === 'so' ? Number(g('macDinh').replace(',', '.')) : kieu === 'tich' ? /^(1|true|co|có)$/i.test(g('macDinh')) : g('macDinh')) as GiaTri;
      if (loi) y.loi = true;
      const ds = laMoi ? [...nhap.ld.truong, y] : nhap.ld.truong.map((q) => (q.id === y.id ? y : q));
      // Đổi nhóm qua hộp thoại -> chuyển xuống cuối nhóm mới.
      const ld2 = { ...nhap.ld, truong: ds };
      datLd(!laMoi && t && t.nhom !== y.nhom ? diChuyenTruong(ld2, y.id, null, y.nhom) : ld2);
    }, laMoi ? 'Thêm' : 'Lưu');
  };
  const suaNhom = (n: NhomForm | null) => {
    const x: NhomForm = n ? { ...n } : { id: idMoi('n', nhap.ld.nhom.map((q) => q.id)), nhan: '', soCot: 2 };
    const s = tao('select', { name: 'soCot' }, tao('option', { value: '1', textContent: 'Một cột', selected: x.soCot === 1 }), tao('option', { value: '2', textContent: 'Hai cột', selected: x.soCot === 2 }));
    d.moHop(n ? `Sửa nhóm: ${n.nhan}` : 'Thêm nhóm', tao('div', {}, tao('label', {}, 'Tên nhóm', tao('input', { name: 'nhan', value: x.nhan, required: true, maxLength: 80 })), tao('label', {}, 'Số cột', s)), async (f) => {
      const nhan = ((f.elements.namedItem('nhan') as HTMLInputElement).value ?? '').trim();
      if (!nhan) throw new Error('Thiếu tên nhóm.');
      const y: NhomForm = { id: x.id, nhan, soCot: s.value === '1' ? 1 : 2 };
      if (nhap.ld.nhom.length >= 12 && !n) throw new Error('Tối đa 12 nhóm.');
      datLd({ ...nhap.ld, nhom: n ? nhap.ld.nhom.map((q) => (q.id === y.id ? y : q)) : [...nhap.ld.nhom, y] });
    }, n ? 'Lưu' : 'Thêm');
  };

  // -------- danh sách trường (kéo thả)
  let dangKeo = '';
  const veSua = () => {
    const ds: HTMLElement[] = [];
    for (const [gi, n] of nhap.ld.nhom.entries()) {
      const truong = nhap.ld.truong.filter((t) => t.nhom === n.id);
      const dau = tao('div', { lop: 'ld-nhom-dau', 'data-nhom': n.id } as Partial<HTMLDivElement>,
        tao('strong', { textContent: n.nhan }), tao('span', { lop: 'tam', textContent: ` ${n.soCot} cột · ${truong.length} trường` }),
        tao('span', { lop: 'hang day-phai' },
          nut('↑', () => datLd(diChuyenNhom(nhap.ld, n.id, -1)), 'nho', 'Đưa nhóm lên'), nut('↓', () => datLd(diChuyenNhom(nhap.ld, n.id, 1)), 'nho', 'Đưa nhóm xuống'),
          nut('Sửa', () => suaNhom(n), 'nho'),
          nut('Xóa', () => { if (truong.length) { d.thongBao('Nhóm còn trường - chuyển trường sang nhóm khác trước.', true); return; } if (nhap.ld.nhom.length <= 1) return; datLd({ ...nhap.ld, nhom: nhap.ld.nhom.filter((q) => q.id !== n.id) }); }, 'nho nguy')));
      dau.dataset.vi = String(gi);
      const vung = tao('div', { lop: 'ld-nhom', 'data-nhom': n.id } as Partial<HTMLDivElement>, dau);
      vung.dataset.nhom = n.id;
      vung.addEventListener('dragover', (e) => { if (dangKeo) { e.preventDefault(); vung.classList.add('tha'); } });
      vung.addEventListener('dragleave', () => vung.classList.remove('tha'));
      vung.addEventListener('drop', (e) => {
        e.preventDefault(); vung.classList.remove('tha');
        const dich = (e.target as HTMLElement).closest<HTMLElement>('.ld-dong');
        const id = dangKeo || e.dataTransfer?.getData('text/plain') || '';
        dangKeo = '';
        if (id) datLd(diChuyenTruong(nhap.ld, id, dich?.dataset.id && dich.dataset.id !== id ? dich.dataset.id : null, n.id));
      });
      for (const t of truong) {
        const co = [t.loi ? 'Lõi' : '', t.batBuoc ? 'Bắt buộc' : '', t.an ? 'Ẩn' : '', t.rong === 2 ? 'Cả hàng' : 'Nửa hàng'].filter(Boolean);
        const dong = tao('div', { lop: `ld-dong${t.an ? ' an' : ''}`, draggable: true, title: 'Kéo để đổi thứ tự / nhóm' },
          tao('span', { lop: 'keo', textContent: '⠿', 'aria-hidden': 'true' } as Partial<HTMLSpanElement>),
          tao('span', { lop: 'ld-ten' }, tao('strong', { textContent: t.nhan }), tao('code', { textContent: t.khoa })),
          tao('span', { lop: 'nhan', textContent: t.kieu === 'chon' ? `${NHAN_KIEU.chon}: ${du.danhMuc.find((b) => b.ma === t.danhMuc)?.nhan ?? t.danhMuc}` : NHAN_KIEU[t.kieu] }),
          tao('span', { lop: 'tam', textContent: co.join(' · ') }),
          tao('span', { lop: 'hang day-phai' },
            nut('↑', () => datLd(doiThuTuTruong(nhap.ld, t.id, -1)), 'nho', 'Lên'), nut('↓', () => datLd(doiThuTuTruong(nhap.ld, t.id, 1)), 'nho', 'Xuống'),
            nut('Sửa', () => suaTruong(t), 'nho'),
            t.loi ? null : nut('Xóa', () => datLd({ ...nhap.ld, truong: nhap.ld.truong.filter((q) => q.id !== t.id) }), 'nho nguy')));
        dong.dataset.id = t.id;
        dong.addEventListener('dragstart', (e) => { dangKeo = t.id; e.dataTransfer?.setData('text/plain', t.id); dong.classList.add('dang-keo'); });
        dong.addEventListener('dragend', () => { dong.classList.remove('dang-keo'); dangKeo = ''; });
        vung.append(dong);
      }
      if (!truong.length) vung.append(tao('p', { lop: 'tam', textContent: 'Nhóm trống - kéo trường vào đây.' }));
      ds.push(vung);
    }
    vungSua.replaceChildren(
      tao('div', { lop: 'hang' }, nut('Thêm trường', () => suaTruong(null)), nut('Thêm nhóm', () => suaNhom(null))),
      ...ds,
    );
  };
  const veXem = () => {
    const f = dungFormDong(nhap.ld, du.danhMuc, {}, { laMoi: true, tienTo: 'ld-xem', dacBiet: Object.fromEntries(['anh', 'logo', 'nhan', 'nhanSu'].map((k) => [k, (t: TruongForm) => tao('div', {}, tao('span', { textContent: t.nhan }), tao('p', { lop: 'tam', textContent: '(điều khiển riêng: tải ảnh / danh sách)' }))])) });
    vungXem.replaceChildren(tao('h3', { textContent: 'Xem trước form' }), f.el, tao('div', { lop: 'hang' }, nut('Thử kiểm', () => d.thongBao(f.kiem() ?? 'Form hợp lệ.', Boolean(f.kiem())), 'nho')));
  };
  const veDiTru = () => {
    const thayDoi = coThayDoi();
    const ghiChu = tao('input', { id: 'ld-ghi-chu', maxLength: 300, placeholder: nhap.tuBan ? `Hoàn tác về v${nhap.tuBan}` : 'Ghi chú phiên bản (tùy chọn)' });
    const dongY = tao('input', { type: 'checkbox', id: 'ld-dong-y' });
    const kq = xemTruoc && xemTruoc.bam === bamLd() ? xemTruoc.kq : null;
    const nutXb = nut('Xuất bản lược đồ', async () => {
      try {
        const r = await d.api<{ phienBan: number; banGhiDoi: number }>(`luoc-do/${nhap.loai}`, 'POST', { luocDo: nhap.ld, phienBanGoc: nhap.goc, ghiChu: ghiChu.value.trim() || (nhap.tuBan ? `Hoàn tác về v${nhap.tuBan}` : null), dongYMatDuLieu: dongY.checked, ...(nhap.tuBan ? { tuBan: nhap.tuBan } : {}) });
        const ds = docNhap(); delete ds[nhap.loai]; ghiNhap(ds);
        d.thongBao(`Đã xuất bản lược đồ ${NHAN_LOAI_TN[nhap.loai]} v${r.phienBan}${r.banGhiDoi ? ` - chuyển ${r.banGhiDoi} bản ghi` : ''}.`);
        khung.replaceChildren(); await veTrangLuocDo(khung, d);
      } catch (e) { d.thongBao((e as Error).message, true); }
    }, 'chinh');
    nutXb.id = 'ld-xuat-ban';
    nutXb.disabled = !kq || kq.chan.length > 0 || (!thayDoi && nhap.goc > 0);
    if (kq?.matDuLieu.length) { nutXb.disabled = true; dongY.addEventListener('change', () => { nutXb.disabled = !dongY.checked; }); }
    const nutXt = nut('Xem trước di trú', async () => {
      try { xemTruoc = { bam: bamLd(), kq: await d.api<KetQuaXemTruoc>(`luoc-do/${nhap.loai}/xem-truoc`, 'POST', { luocDo: nhap.ld }) }; veDiTru(); } catch (e) { d.thongBao((e as Error).message, true); }
    });
    nutXt.id = 'ld-nut-xem-truoc';
    const ds = (tieuDe: string, l: string[], lop: string, id: string) => (l.length ? tao('div', { lop, id }, tao('strong', { textContent: `${tieuDe} (${l.length})` }), tao('ul', {}, ...l.map((x) => tao('li', { textContent: x })))) : null);
    vungDiTru.replaceChildren(
      tao('h3', { textContent: 'Xuất bản' }),
      tao('p', { lop: 'tam', textContent: thayDoi ? `Bản nháp khác bản hiện hành v${hh.phienBan}${nhap.tuBan ? ` (hoàn tác về v${nhap.tuBan})` : ''}. Xem trước di trú trước khi xuất bản.` : `Đang khớp bản hiện hành v${hh.phienBan}${hh.phienBan ? '' : ' (mặc định trong mã - xuất bản để chốt v1)'}.` }),
      tao('div', { lop: 'hang' }, nutXt, thayDoi ? nut('Bỏ bản nháp', () => { nhap = { loai: hh.loai, goc: hh.phienBan, ld: sao(hh.ld) }; xemTruoc = null; luuNhap(); ve(); }, 'nguy') : null),
      kq ? tao('div', { id: 'ld-ket-qua' },
        tao('p', { textContent: `${kq.soBanGhi} bản ghi hiện có · ${kq.soBanGhiDoi} bản ghi sẽ được chuyển thuộc tính.` }),
        ds('Chặn - không xuất bản được', kq.chan, 'ld-chan', 'ld-chan'),
        ds('Sẽ MẤT dữ liệu', kq.matDuLieu, 'ld-mat', 'ld-mat'),
        ds('Thay đổi', kq.thayDoi, 'ld-thay', 'ld-thay'),
        kq.matDuLieu.length ? tao('label', { lop: 'dong' }, dongY, 'Tôi đã xem và đồng ý xóa các dữ liệu trên') : null,
        tao('div', { lop: 'hang' }, ghiChu, nutXb)) : '',
    );
  };
  const veLichSu = async () => {
    try {
      const ls = await d.api<Array<{ phienBan: number; ghiChu: string | null; tuBan: number | null; nguoi: string; luc: string }>>(`luoc-do/${hh.loai}/lich-su`);
      vungLichSu.replaceChildren(tao('h3', { textContent: 'Lịch sử phiên bản' }), ls.length ? d.bang(['Bản', 'Ghi chú', 'Người', 'Lúc', ''], ls.map((x) => [
        `v${x.phienBan}${x.phienBan === hh.phienBan ? ' (hiện hành)' : ''}${x.tuBan ? ` ← v${x.tuBan}` : ''}`, x.ghiChu ?? '', x.nguoi, x.luc,
        x.phienBan === hh.phienBan ? '' : nut('Hoàn tác về bản này', async () => {
          try { const cu = await d.api<LuocDoForm>(`luoc-do/${hh.loai}/${x.phienBan}`); nhap = { loai: hh.loai, goc: hh.phienBan, ld: cu, tuBan: x.phienBan }; xemTruoc = null; luuNhap(); ve(); d.thongBao(`Đã nạp v${x.phienBan} làm bản nháp - xem trước di trú rồi xuất bản.`); } catch (e) { d.thongBao((e as Error).message, true); }
        }, 'nho'),
      ])) : tao('p', { lop: 'tam', textContent: 'Chưa xuất bản phiên bản nào - đang dùng lược đồ mặc định trong mã.' }));
    } catch (e) { vungLichSu.replaceChildren(tao('p', { lop: 'loi', textContent: (e as Error).message })); }
  };
  const ve = () => {
    trangThai.textContent = `${NHAN_LOAI_TN[nhap.loai]} · hiện hành v${hh.phienBan} · ${nhap.ld.truong.length} trường / ${nhap.ld.nhom.length} nhóm${coThayDoi() ? ' · CÓ BẢN NHÁP CHƯA XUẤT BẢN' : ''}`;
    veSua(); veXem(); veDiTru();
  };
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'Lược đồ form' }), tao('label', { lop: 'dong' }, 'Loại tài nguyên ', chonLoai), tao('a', { href: '/luoc-do/danh-muc', textContent: 'Danh mục dropdown →' })),
    tao('p', { lop: 'tam', textContent: 'Trường LÕI gắn với cột dữ liệu và trò chơi: chỉ đổi nhãn, bố cục, bắt buộc, ẩn. Trường tùy biến lưu trong thuộc tính của bản ghi; đổi khóa / kiểu được chuyển dữ liệu khi xuất bản.' }),
    !(['dia-danh', 'don-vi'] as string[]).includes(hh.loai) ? tao('p', { lop: 'canh-bao', textContent: 'Loại này chưa có trang dữ liệu - lược đồ soạn sẵn cho trang Tài sản & Nhiệm vụ.' }) :'',
    trangThai,
    tao('div', { lop: 'ld-khung' }, vungSua, vungXem),
    vungDiTru, vungLichSu,
  );
  ve();
  await veLichSu();
};

// ------------------------------------------------------------------------------------------------ DANH MỤC
let boDang = 'loai-dia-danh';
export const veTrangDanhMuc = async (khung: HTMLElement, d: PhuThuocLd): Promise<void> => {
  const du = await d.api<DuLieuLuocDo>('luoc-do');
  const bo = du.danhMuc.find((b) => b.ma === boDang) ?? du.danhMuc[0];
  boDang = bo.ma;
  let muc: MucDanhMuc[] = sao(bo.muc);
  let nhanBo = bo.nhan;
  const daLuu = new Set(bo.muc.map((m) => m.ma));
  const dung = truongDungBo(du.luocDo.map((x) => x.ld), bo.ma);
  const chonBo = tao('select', { id: 'dm-bo', 'aria-label': 'Danh mục' } as Partial<HTMLSelectElement>);
  for (const b of du.danhMuc) chonBo.append(tao('option', { value: b.ma, textContent: `${b.nhan}${b.heThong ? ' (hệ thống)' : ''}`, selected: b.ma === bo.ma }));
  chonBo.addEventListener('change', () => { boDang = chonBo.value; khung.replaceChildren(); void veTrangDanhMuc(khung, d); });
  const vung = tao('div', { id: 'dm-ds' });
  const tai = async () => { khung.replaceChildren(); await veTrangDanhMuc(khung, d); };
  let keo = -1;
  const ve = () => {
    const dong = muc.map((m, i) => {
      const oNhan = tao('input', { value: m.nhan, maxLength: 80, 'aria-label': `Nhãn mục ${m.ma}` } as Partial<HTMLInputElement>);
      oNhan.addEventListener('input', () => { m.nhan = oNhan.value; if (!daLuu.has(m.ma) && !oMa.dataset.tay) { m.ma = slug(oNhan.value); oMa.value = m.ma; } });
      const oMa = tao('input', { value: m.ma, maxLength: 40, disabled: daLuu.has(m.ma), 'aria-label': 'Mã mục' } as Partial<HTMLInputElement>);
      oMa.addEventListener('input', () => { oMa.dataset.tay = '1'; m.ma = oMa.value.trim(); });
      const oAn = tao('input', { type: 'checkbox', checked: Boolean(m.an) });
      oAn.addEventListener('change', () => { m.an = oAn.checked || undefined; });
      const r = tao('div', { lop: `ld-dong${m.an ? ' an' : ''}`, draggable: true },
        tao('span', { lop: 'keo', textContent: '⠿', 'aria-hidden': 'true' } as Partial<HTMLSpanElement>), oMa, oNhan,
        tao('label', { lop: 'dong' }, oAn, 'Ẩn'),
        m.heThong ? tao('span', { lop: 'nhan', textContent: 'Hệ thống' }) : null,
        tao('span', { lop: 'hang day-phai' },
          nut('↑', () => { if (i > 0) { [muc[i - 1], muc[i]] = [muc[i], muc[i - 1]]; ve(); } }, 'nho', 'Lên'),
          nut('↓', () => { if (i < muc.length - 1) { [muc[i + 1], muc[i]] = [muc[i], muc[i + 1]]; ve(); } }, 'nho', 'Xuống'),
          m.heThong ? null : nut('Xóa', () => { muc.splice(i, 1); ve(); }, 'nho nguy')));
      r.dataset.ma = m.ma;
      r.addEventListener('dragstart', () => { keo = i; r.classList.add('dang-keo'); });
      r.addEventListener('dragend', () => r.classList.remove('dang-keo'));
      r.addEventListener('dragover', (e) => e.preventDefault());
      r.addEventListener('drop', (e) => { e.preventDefault(); if (keo < 0 || keo === i) return; const [x] = muc.splice(keo, 1); muc.splice(i, 0, x); keo = -1; ve(); });
      return r;
    });
    vung.replaceChildren(...dong, nut('Thêm mục', () => { muc.push({ ma: '', nhan: '' }); ve(); [...vung.querySelectorAll('.ld-dong')].at(-1)?.querySelectorAll('input')[1]?.focus(); }));
  };
  const oTenBo = tao('input', { value: nhanBo, maxLength: 80, id: 'dm-ten' });
  oTenBo.addEventListener('input', () => { nhanBo = oTenBo.value; });
  const luu = nut('Lưu danh mục', async () => {
    try { await d.api(`danh-muc/${bo.ma}`, 'PUT', { nhan: nhanBo.trim(), muc: muc.map((m) => ({ ma: m.ma, nhan: m.nhan.trim(), ...(m.an ? { an: true } : {}) })), phienBanGoc: bo.phienBan }); d.thongBao('Đã lưu danh mục.'); await tai(); } catch (e) { d.thongBao((e as Error).message, true); }
  }, 'chinh');
  luu.id = 'dm-luu';
  const moi = nut('Tạo danh mục mới', () => {
    d.moHop('Tạo danh mục mới', tao('div', {}, tao('label', {}, 'Tên danh mục', tao('input', { name: 'nhan', required: true, maxLength: 80 })), tao('p', { lop: 'tam', textContent: 'Thêm mục ngay sau khi tạo. Dùng cho trường kiểu "Chọn từ danh mục" ở trang Lược đồ.' })), async (f) => {
      const nhan = ((f.elements.namedItem('nhan') as HTMLInputElement).value ?? '').trim();
      const ma = slug(nhan);
      if (du.danhMuc.some((b) => b.ma === ma)) throw new Error('Đã có danh mục cùng mã.');
      await d.api(`danh-muc/${ma}`, 'PUT', { nhan, muc: [{ ma: 'khac', nhan: 'Khác' }], phienBanGoc: 0 });
      boDang = ma; await tai();
    }, 'Tạo');
  });
  const lichSu = tao('div', { id: 'dm-lich-su' });
  khung.append(
    tao('div', { lop: 'hang' }, tao('h2', { textContent: 'Danh mục dropdown' }), tao('label', { lop: 'dong' }, 'Danh mục ', chonBo), moi, tao('a', { href: '/luoc-do', textContent: '← Lược đồ form' })),
    tao('p', { lop: 'tam', textContent: `${bo.heThong ? 'Danh mục HỆ THỐNG: mục gốc chỉ đổi nhãn / ẩn (trò chơi hiểu mã). ' : ''}Ẩn = không hiện khi chọn mới, bản ghi cũ vẫn giữ. Xóa mục đang có bản ghi dùng sẽ bị chặn. Kéo thả hoặc ↑ ↓ để sắp xếp. Hiện hành v${bo.phienBan}.` }),
    tao('p', { lop: 'tam', textContent: dung.length ? `Dùng ở: ${dung.map((x) => `${NHAN_LOAI_TN[x.loai]} › ${x.truong.nhan}`).join(', ')}` : 'Chưa trường nào dùng danh mục này.' }),
    tao('label', {}, 'Tên danh mục', oTenBo),
    vung,
    tao('div', { lop: 'hang' }, luu, bo.heThong ? null : nut('Xóa danh mục', async () => {
      if (!window.confirm(`Xóa danh mục "${bo.nhan}"?`)) return;
      try { await d.api(`danh-muc/${bo.ma}`, 'DELETE', { phienBanGoc: bo.phienBan }); boDang = 'loai-dia-danh'; d.thongBao('Đã xóa danh mục.'); await tai(); } catch (e) { d.thongBao((e as Error).message, true); }
    }, 'nguy')),
    lichSu,
  );
  ve();
  if (bo.phienBan > 0) {
    try {
      const ls = await d.api<Array<{ phienBan: number; nhan: string; muc: MucDanhMuc[]; daXoa: number; ghiChu: string | null; nguoi: string; luc: string }>>(`danh-muc/${bo.ma}/lich-su`);
      lichSu.replaceChildren(tao('h3', { textContent: 'Lịch sử' }), d.bang(['Bản', 'Số mục', 'Người', 'Lúc', ''], ls.map((x) => [
        `v${x.phienBan}${x.phienBan === bo.phienBan ? ' (hiện hành)' : ''}`, String(x.muc.length), x.nguoi, x.luc,
        x.phienBan === bo.phienBan ? '' : nut('Khôi phục bản này', () => { muc = sao(x.muc).map((m) => ({ ...m, heThong: bo.muc.find((q) => q.ma === m.ma)?.heThong })); nhanBo = x.nhan; oTenBo.value = x.nhan; ve(); d.thongBao(`Đã nạp v${x.phienBan} - bấm "Lưu danh mục" để áp dụng.`); }, 'nho'),
      ])));
    } catch { /* bỏ qua */ }
  }
};
