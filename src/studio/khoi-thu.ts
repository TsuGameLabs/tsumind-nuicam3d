/**
 * ST1 (b) KHỐI THU GỌN theo ngữ cảnh - bảng thuộc tính: khối `.o` có tiêu đề `h3` thuộc danh sách thu gọn (`src/loi/giao-dien-studio.ts`)
 * thành `<details>` ĐÓNG mặc định (chọn tuyến đường: Cột dọc tuyến, Vạch kẻ + gạch vỉa hè, Biển báo, Đường song song). Mở / đóng nhớ
 * trên máy theo khối - bảng vẽ lại sau mỗi thao tác giữ nguyên trạng thái. Lớp `maKhoi` cho `moKhoi` (ribbon) mở thẳng khối.
 */
import { docNhoKhoi, khoiDangMo, laKhoiThuGon, maKhoi } from '../loi/giao-dien-studio';
import { kho } from './chung';
import { tao } from './dom';

const KHOA = 'ban-do-3d.studio-khoi-mo';
let nho: Record<string, boolean> | null = null;
const docNho = () => { if (!nho) { try { nho = docNhoKhoi(kho?.getItem(KHOA)); } catch { nho = {}; } } return nho; };

/** Đổi các khối thu gọn con TRỰC TIẾP của `goc` thành accordion (gọi sau mỗi lần vẽ bảng). */
export const thuGonKhoi = (goc: HTMLElement): void => {
  for (const o of [...goc.children]) {
    if (!(o instanceof HTMLDivElement) || !o.classList.contains('o')) continue;
    const h = o.firstElementChild;
    if (!(h instanceof HTMLHeadingElement) || h.tagName !== 'H3') continue;
    const tieuDe = h.textContent ?? '';
    if (!laKhoiThuGon(tieuDe)) continue;
    const ma = maKhoi(tieuDe);
    const d = tao('details', { lop: `o khoi-thu ${ma}`, open: khoiDangMo(tieuDe, docNho()) }, tao('summary', {}, tao('span', { lop: 'khoi-tieu-de', textContent: tieuDe })));
    d.append(...[...o.childNodes].filter((n) => n !== h));
    const ghi = (mo: boolean) => { const m = docNho(); m[ma] = mo; try { kho?.setItem(KHOA, JSON.stringify(m)); } catch { /* riêng tư */ } };
    // Ghi NGAY lúc bấm (sự kiện `toggle` đến sau một nhịp - bảng vẽ lại ngay sau thao tác sẽ đọc trạng thái cũ); `toggle` cho mở bằng mã.
    d.querySelector('summary')!.addEventListener('click', () => ghi(!d.open));
    d.addEventListener('toggle', () => ghi(d.open));
    o.replaceWith(d);
  }
};
