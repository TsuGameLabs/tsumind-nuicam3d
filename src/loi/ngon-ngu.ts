/**
 * HAI NGÔN NGỮ GIAO DIỆN (mục 2.2): tiếng Việt (gốc) và tiếng Anh. Kiểu "chuỗi gốc làm khóa": mã nguồn và HTML viết tiếng Việt,
 * `t('...')` trả bản dịch nếu đang ở tiếng Anh và CÓ trong từ điển, không thì trả nguyên chuỗi gốc - thiếu một dòng dịch thì
 * người dùng thấy tiếng Việt chứ không thấy mã khóa. Phép thử `ngon-ngu.test.ts` soát mọi chữ tĩnh của `tham-quan.html` và mọi
 * `t('...')` trong `main.ts` đều có bản dịch.
 * KHÔNG dịch: tên địa danh và nội dung giới thiệu (dữ liệu do cán bộ nhập).
 */
export type NgonNgu = 'vi' | 'en';
export const KHOA_NGON_NGU = 'ban-do-3d.ngon-ngu';

/** Từ điển đang dùng: rỗng với tiếng Việt; tiếng Anh nạp trễ từ `tu-dien-en.ts` (`napTuDien`). */
let tuDien: Record<string, string> = {};
export const caiTuDien = (d: Record<string, string>): void => { tuDien = d; };
export const napTuDien = async (nn: NgonNgu): Promise<void> => { if (nn === 'en') tuDien = (await import('./tu-dien-en')).TU_DIEN_EN; };

let hienTai: NgonNgu = 'vi';
export const datNgonNgu = (nn: NgonNgu): void => { hienTai = nn; };
export const t = (goc: string): string => (hienTai === 'en' ? tuDien[goc] ?? goc : goc);

const hopLe = (x: unknown): x is NgonNgu => x === 'vi' || x === 'en';
/** Thứ tự ưu tiên: `?lang=` trên URL -> lựa chọn đã lưu -> tiếng Việt. */
export const docNgonNgu = (kho: Pick<Storage, 'getItem'> | null, truyVan = ''): NgonNgu => {
  const tuUrl = new URLSearchParams(truyVan).get('lang');
  if (hopLe(tuUrl)) return tuUrl;
  try { const x = kho?.getItem(KHOA_NGON_NGU); return hopLe(x) ? x : 'vi'; } catch { return 'vi'; }
};
export const luuNgonNgu = (kho: Pick<Storage, 'setItem'> | null, nn: NgonNgu): void => {
  try { kho?.setItem(KHOA_NGON_NGU, hopLe(nn) ? nn : 'vi'); } catch { /* riêng tư: bỏ qua */ }
};

/**
 * Chuỗi truy vấn của trang SAU KHI người dùng tự chọn ngôn ngữ trong Cài đặt: bỏ `lang=` (mọi lần xuất hiện), giữ nguyên các tham
 * số khác (`x`, `z`, `kiosk`...). Lỗi 13/10/2026: vào bằng liên kết `?lang=en` rồi chọn "Tiếng Việt" thì trang nạp lại VẪN tiếng
 * Anh - tham số trên URL thắng lựa chọn vừa lưu, và nạp lại bao nhiêu lần cũng thế.
 */
export const boThamSoNgonNgu = (truyVan: string): string => {
  const q = new URLSearchParams(truyVan);
  q.delete('lang');
  const s = q.toString();
  return s ? `?${s}` : '';
};

const THUOC_TINH = ['aria-label', 'title', 'placeholder'];
/** Đặt ngôn ngữ rồi dịch mọi chữ TĨNH của trang: nút văn bản và ba thuộc tính đọc được. Chữ dựng bằng mã thì nơi dựng gọi `t`. */
export const apDungNgonNgu = (tl: Document, nn: NgonNgu): void => {
  datNgonNgu(nn);
  tl.documentElement.lang = nn;
  if (nn === 'vi') return;
  const duyet = tl.createTreeWalker(tl.body, 4 /* NodeFilter.SHOW_TEXT */);
  for (let n = duyet.nextNode(); n; n = duyet.nextNode()) {
    const tho = n.nodeValue ?? '';
    const gon = tho.replace(/\s+/g, ' ').trim();
    const dich = gon ? tuDien[gon] : undefined;
    if (dich) n.nodeValue = tho.replace(/\S[\s\S]*\S|\S/, dich);
  }
  for (const tt of THUOC_TINH) {
    for (const e of tl.querySelectorAll(`[${tt}]`)) {
      const dich = tuDien[e.getAttribute(tt) ?? ''];
      if (dich) e.setAttribute(tt, dich);
    }
  }
};
