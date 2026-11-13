/**
 * ST7 (13/11/2026) - BỘ DỰNG FORM ĐỘNG từ lược đồ (`src/loi/luoc-do-form.ts`). Một bộ dùng chung cho trang quản trị (`/dia-danh`,
 * `/don-vi`, xem trước ở "Lược đồ & Danh mục") và World Editor (bảng trái). Không `innerHTML`: mọi chữ đặt bằng `textContent`.
 *
 * Giá trị: trường LÕI ở cấp đầu (`ten`, `loai`...), trường TUỲ BIẾN trong `thuocTinh`. `lay()` trả bản ghi ĐẦY ĐỦ = giá trị gốc + phần đã
 * sửa (trường ẩn / không có điều khiển riêng giữ nguyên giá trị cũ - sửa form không xóa dữ liệu nằm ngoài form).
 */
import {
  boCucForm, chuyenGiaTri, traDanhMuc, tuyChonDanhMuc, type BoDanhMuc, type LuocDoForm, type TruongForm,
} from '../loi/luoc-do-form';

const tao = <K extends keyof HTMLElementTagNameMap>(the: K, o: Partial<HTMLElementTagNameMap[K]> & { lop?: string } = {}, ...con: Array<Node | string | null | false>): HTMLElementTagNameMap[K] => {
  const { lop, ...tt } = o;
  const e = Object.assign(document.createElement(the), tt);
  if (lop) e.className = lop;
  for (const c of con) if (c !== null && c !== false) e.append(c);
  return e;
};

/** Điều khiển riêng của trường kiểu 'dac-biet' (ảnh, logo, nhân sự, nhãn): nhận giá trị hiện tại + hàm báo đổi. */
export type VeDacBiet = (t: TruongForm, gt: unknown, doi: (v: unknown) => void) => HTMLElement;
export interface TuyChonForm {
  dacBiet?: Record<string, VeDacBiet>;
  /** Bản ghi MỚI: điền giá trị mặc định của lược đồ. */
  laMoi?: boolean;
  /** Bảng hẹp (World Editor): mọi nhóm một cột. */
  motCot?: boolean;
  /** Xem trước: điều khiển bị khóa. */
  chiXem?: boolean;
  /** Tiền tố id phần tử (nhiều form cùng trang). */
  tienTo?: string;
}
export interface FormDong { el: HTMLElement; lay: () => Record<string, unknown>; kiem: () => string | null }

let dem = 0;
export const dungFormDong = (ld: LuocDoForm, danhMuc: readonly BoDanhMuc[], goc: Record<string, unknown> = {}, tc: TuyChonForm = {}): FormDong => {
  const tien = tc.tienTo ?? `fd${(dem += 1)}`;
  const gt: Record<string, unknown> = { ...goc };
  const tt: Record<string, unknown> = { ...((goc.thuocTinh && typeof goc.thuocTinh === 'object') ? goc.thuocTinh as Record<string, unknown> : {}) };
  const doc = (t: TruongForm) => (t.loi ? gt[t.khoa] : tt[t.khoa]);
  const ghi = (t: TruongForm, v: unknown) => { if (t.loi) gt[t.khoa] = v; else if (v === null || v === undefined || v === '') delete tt[t.khoa]; else tt[t.khoa] = v; };
  if (tc.laMoi) for (const t of ld.truong) if (t.macDinh !== undefined && t.macDinh !== null && (doc(t) === undefined || doc(t) === null || doc(t) === '')) ghi(t, t.macDinh);
  // D1 trả cờ 0 / 1 - Worker coi mọi thứ khác `false` là "có" (hienThi), nên chuẩn hóa về boolean ngay từ đầu.
  for (const t of ld.truong) if (t.kieu === 'tich' && doc(t) !== undefined && doc(t) !== null) ghi(t, doc(t) === true || doc(t) === 1 || doc(t) === '1');

  const veTruong = (t: TruongForm): HTMLElement | null => {
    const id = `${tien}-${t.id}`;
    const v = doc(t);
    const nhan = tao('span', { textContent: t.nhan + (t.batBuoc ? ' *' : '') });
    const goiY = t.goiY ? tao('small', { lop: 'tam', id: `${id}-goi-y`, textContent: t.goiY }) : null;
    let dk: HTMLElement;
    switch (t.kieu) {
      case 'dac-biet': {
        const ve = tc.dacBiet?.[t.khoa];
        if (!ve) return null;
        const o = ve(t, v, (x) => ghi(t, x));
        return tao('div', { lop: `fd-truong${t.rong === 2 ? ' rong-2' : ''}`, id }, o, goiY);
      }
      case 'van-ban': {
        const a = tao('textarea', { rows: 3, value: v === null || v === undefined ? '' : String(v), maxLength: t.tran ?? 2000, required: Boolean(t.batBuoc), disabled: Boolean(tc.chiXem) });
        a.addEventListener('input', () => ghi(t, a.value.trim() || null));
        dk = a; break;
      }
      case 'chon': {
        const s = tao('select', { required: Boolean(t.batBuoc), disabled: Boolean(tc.chiXem) });
        const hienTai = v === null || v === undefined ? '' : String(v);
        if (!t.batBuoc || !hienTai) s.append(tao('option', { value: '', textContent: t.nhanRong ?? (t.batBuoc ? '(chọn)' : '(không chọn)') }));
        for (const m of tuyChonDanhMuc(danhMuc.find((b) => b.ma === t.danhMuc), hienTai || null)) s.append(tao('option', { value: m.ma, textContent: m.nhan, selected: m.ma === hienTai }));
        s.addEventListener('change', () => ghi(t, s.value || null));
        dk = s; break;
      }
      case 'tich': {
        const i = tao('input', { type: 'checkbox', checked: v === true || v === 1 || v === '1', disabled: Boolean(tc.chiXem), id: `${id}-o` });
        i.addEventListener('change', () => ghi(t, i.checked));
        return tao('label', { lop: `fd-truong dong${t.rong === 2 ? ' rong-2' : ''}`, id }, i, nhan, goiY);
      }
      default: {
        const loaiO = t.kieu === 'so' ? 'text' : t.kieu === 'ngay' ? 'date' : t.kieu === 'lien-ket' ? 'url' : 'text';
        const i = tao('input', { type: loaiO, value: v === null || v === undefined ? '' : String(v), required: Boolean(t.batBuoc), disabled: Boolean(tc.chiXem) });
        if (t.kieu === 'so') i.inputMode = 'decimal';
        if (t.tran && t.kieu !== 'so') i.maxLength = t.tran;
        i.addEventListener('input', () => {
          const s = i.value.trim();
          ghi(t, !s ? null : t.kieu === 'so' ? s.replace(',', '.') : s);
        });
        dk = i;
      }
    }
    dk.id = `${id}-o`;
    if (goiY) dk.setAttribute('aria-describedby', goiY.id);
    return tao('label', { lop: `fd-truong${t.rong === 2 ? ' rong-2' : ''}`, id }, nhan, dk, goiY);
  };

  const el = tao('div', { lop: 'form-dong' });
  for (const g of boCucForm(ld)) {
    const o = g.truong.map(veTruong).filter((x): x is HTMLElement => x !== null);
    if (!o.length) continue;
    const luoi = tao('div', { lop: `fd-luoi cot-${tc.motCot ? 1 : g.nhom.soCot}` }, ...o);
    el.append(tao('fieldset', { lop: 'fd-nhom' }, tao('legend', { textContent: g.nhom.nhan }), luoi));
  }

  const dm = traDanhMuc(danhMuc);
  const kiem = (): string | null => {
    for (const t of ld.truong) {
      if (t.kieu === 'dac-biet' || (t.an && !t.batBuoc)) continue;
      const v = doc(t);
      const trong = v === null || v === undefined || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
      if (trong) { if (t.batBuoc) return `Thiếu ${t.nhan}.`; continue; }
      if (t.kieu === 'tich') continue;
      if (chuyenGiaTri(t, v, dm) === undefined) return `${t.nhan}: giá trị không hợp lệ.`;
    }
    return null;
  };
  return { el, lay: () => ({ ...gt, thuocTinh: { ...tt } }), kiem };
};
