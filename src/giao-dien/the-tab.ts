/**
 * THẺ DỌC cho hộp Cài đặt (đợt 4, Phase A1): danh sách thẻ bên trái, một bảng hiện một lúc. Theo mẫu ARIA "tabs": mũi tên lên /
 * xuống (cả trái / phải khi màn hẹp), Home, End; chọn thẻ là chuyển ngay (kích hoạt tự động). Nhớ thẻ đã mở ở máy người dùng -
 * bộ nhớ trình duyệt có thể bị chặn (cửa sổ ẩn danh) nên mọi lần đọc / ghi bọc try.
 */
import { mucKe } from './menu';

const KHOA = 'ban-do-3d.the-cai-dat';

export const ganTheTab = (danhSach: HTMLElement, khiDoi?: (id: string) => void): ((id: string) => void) => {
  const the = [...danhSach.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const chon = (id: string, dua = false) => {
    const muc = the.find((x) => x.id === id) ?? the[0];
    for (const x of the) {
      const dung = x === muc;
      x.setAttribute('aria-selected', String(dung));
      x.tabIndex = dung ? 0 : -1;
      const bang = document.getElementById(x.getAttribute('aria-controls') ?? '');
      if (bang) bang.hidden = !dung;
    }
    if (dua) muc.focus();
    try { localStorage.setItem(KHOA, muc.id); } catch { /* bộ nhớ bị chặn: chỉ không nhớ thẻ */ }
    khiDoi?.(muc.id);
  };
  for (const x of the) {
    x.addEventListener('click', () => chon(x.id));
    x.addEventListener('keydown', (e) => {
      const i = the.indexOf(x);
      const ma = e.key === 'ArrowLeft' ? 'ArrowUp' : e.key === 'ArrowRight' ? 'ArrowDown' : e.key;
      const k = mucKe(ma, i, the.length);
      if (k === null) return;
      e.preventDefault();
      chon(the[k].id, true);
    });
  }
  let daLuu: string | null = null;
  try { daLuu = localStorage.getItem(KHOA); } catch { /* như trên */ }
  if (daLuu && the.some((x) => x.id === daLuu)) chon(daLuu);
  return (id: string) => chon(id);
};
