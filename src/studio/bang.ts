/**
 * X2 (27/10/2026) - BẢNG CHUẨN dùng chung của trang quản trị: tiêu đề cột bấm để sắp xếp (`aria-sort`), ô tìm (không dấu) khi bảng
 * dài, phân trang. Hàng `<tr>` dựng MỘT lần rồi chỉ đổi thứ tự / ẩn - ô chọn, ô nhập trong hàng giữ nguyên trạng thái.
 * Lõi lọc / sắp / cắt trang: `loi/bang-quan-tri.ts`. Mọi chữ đặt bằng `textContent`.
 */
import { xepTrang, type TrangThaiBang } from '../loi/bang-quan-tri';
import { tao } from './dom';

export interface TuyChonBang {
  /** Số hàng mỗi trang (mặc định 25). `0` = không phân trang (bảng đã phân trang ở máy chủ). */
  co?: number;
  /** Hiện ô tìm khi số hàng vượt ngưỡng này (mặc định 10). */
  timKhi?: number;
  /** Cho bấm tiêu đề để sắp xếp (mặc định có; cột tiêu đề rỗng không bao giờ sắp). */
  sapXep?: boolean;
}

export const bangChuan = (cot: readonly string[], dong: ReadonlyArray<ReadonlyArray<Node | string>>, tc: TuyChonBang = {}): HTMLElement => {
  const co = tc.co ?? 25;
  const tt: TrangThaiBang = { q: '', cot: -1, tang: true, trang: 1, co: co || Number.MAX_SAFE_INTEGER };
  const hang = dong.map((d) => tao('tr', {}, ...d.map((x) => tao('td', {}, x))));
  const chu = hang.map((tr) => [...tr.cells].map((td) => td.textContent ?? ''));
  const than = tao('tbody');
  const dem = tao('span', { lop: 'tam bang-dem' });
  dem.setAttribute('aria-live', 'polite');
  const phan = tao('div', { lop: 'hang bang-trang' });
  const th = cot.map((c, i) => {
    const o = tao('th', { scope: 'col' });
    if (!c || tc.sapXep === false) { o.textContent = c; return o; }
    const b = tao('button', { type: 'button', lop: 'sap', textContent: c, title: `Sắp xếp theo "${c}"` });
    b.addEventListener('click', () => { tt.tang = tt.cot === i ? !tt.tang : true; tt.cot = i; tt.trang = 1; ve(); });
    o.append(b);
    return o;
  });

  const ve = (): void => {
    const kq = xepTrang(chu, tt);
    tt.trang = kq.trang;
    than.replaceChildren(...kq.chiSo.map((i) => hang[i]));
    if (!kq.tong) than.append(tao('tr', {}, tao('td', { colSpan: cot.length, lop: 'an', textContent: dong.length ? 'Không có hàng khớp.' : 'Chưa có dữ liệu.' })));
    th.forEach((o, i) => { if (o.firstElementChild) o.setAttribute('aria-sort', tt.cot === i ? (tt.tang ? 'ascending' : 'descending') : 'none'); });
    dem.textContent = tt.q ? `${kq.tong} / ${dong.length} hàng` : `${dong.length} hàng`;
    phan.hidden = kq.soTrang < 2;
    if (kq.soTrang < 2) return;
    const di = (t: number, nhan: string, ten: string) => {
      const b = tao('button', { type: 'button', textContent: nhan, disabled: t < 1 || t > kq.soTrang || t === kq.trang, title: ten });
      b.setAttribute('aria-label', ten);
      b.addEventListener('click', () => { tt.trang = t; ve(); });
      return b;
    };
    phan.replaceChildren(
      di(kq.trang - 1, '‹', 'Trang trước'),
      tao('span', { lop: 'tam', textContent: `Trang ${kq.trang} / ${kq.soTrang}` }),
      di(kq.trang + 1, '›', 'Trang sau'),
    );
  };

  const vo = tao('div', { lop: 'bang-chuan' });
  if (dong.length > (tc.timKhi ?? 10)) {
    const tim = tao('input', { type: 'search', placeholder: 'Lọc trong bảng...', lop: 'bang-tim' });
    tim.setAttribute('aria-label', 'Lọc hàng trong bảng');
    tim.addEventListener('input', () => { tt.q = tim.value; tt.trang = 1; ve(); });
    vo.append(tao('div', { lop: 'hang bang-dau' }, tim, dem));
  }
  vo.append(tao('div', { lop: 'bang-cuon' }, tao('table', {}, tao('thead', {}, tao('tr', {}, ...th)), than)), phan);
  ve();
  return vo;
};
