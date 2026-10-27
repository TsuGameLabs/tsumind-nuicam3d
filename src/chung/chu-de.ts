/**
 * NÚT SÁNG / TỐI của studio (phase X1). Lõi chọn chủ đề ở `src/loi/chu-de.ts`; token ở `src/chung/thiet-ke.css`.
 * Chưa chọn thì KHÔNG đặt `data-chu-de` - CSS tự theo `prefers-color-scheme` (kể cả khi hệ điều hành đổi lúc đang mở trang).
 */
import { KHOA_CHU_DE, chonChuDe, docChuDe, doiChuDe, nhanNutChuDe, type ChuDe } from '../loi/chu-de';

const docLuu = (): string | null => { try { return localStorage.getItem(KHOA_CHU_DE); } catch { return null; } };
const heToi = (): boolean => matchMedia('(prefers-color-scheme: dark)').matches;

/** Gọi sớm nhất có thể ở đầu mô-đun trang (trước khi dựng giao diện) để giảm nháy màu. */
export const apChuDeDaLuu = (): void => {
  const cd = docChuDe(docLuu());
  if (cd) document.documentElement.dataset.chuDe = cd;
};

/** Gắn hành vi cho một nút `<button>` sẵn có trong HTML. */
export const ganNutChuDe = (nut: HTMLButtonElement): void => {
  const ve = (cd: ChuDe) => {
    const n = nhanNutChuDe(cd);
    nut.textContent = n.chu;
    nut.title = n.goiY;
    nut.setAttribute('aria-pressed', String(cd === 'toi'));
  };
  const hienTai = (): ChuDe => chonChuDe(document.documentElement.dataset.chuDe ?? docLuu(), heToi());
  ve(hienTai());
  nut.addEventListener('click', () => {
    const cd = doiChuDe(hienTai());
    document.documentElement.dataset.chuDe = cd;
    try { localStorage.setItem(KHOA_CHU_DE, cd); } catch { /* chế độ riêng tư: chỉ đổi trong phiên */ }
    ve(cd);
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => ve(hienTai()));
};
