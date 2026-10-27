/**
 * BỐ CỤC X3 (kế hoạch 26/10 mục 4 dòng X3, 27/10/2026): dải nút dọc bản đồ thành nút BIỂU TƯỢNG (chữ giữ cho trình đọc màn hình),
 * thanh truy cập nhanh (thêm Lưu nháp cạnh Hoàn tác / Làm lại) + Xuất bản góc phải có biểu tượng, thanh trạng thái thêm ô CHẾ ĐỘ (công cụ,
 * thành phần, số đang chọn) + nút bật / tắt bắt lưới. Bảng thuộc tính nằm bên PHẢI là việc của CSS (`studio.css` khối X3) - id
 * `#trai` / `#bang-trai` giữ nguyên cho mọi module + bài thử. Chữ thuần: `src/loi/thanh-trang-thai.ts`.
 */
import { chuBatLuoi, chuCheDo } from '../loi/thanh-trang-thai';
import { BT_NUT_CO_SAN, bieuTuong } from './bieu-tuong';
import { hoi, tao } from './dom';
import type { NguCanh } from './ngu-canh';

/** Gói chữ trần của nút vào `span.an-chu` (ẩn bằng mắt, còn cho trình đọc) rồi chèn biểu tượng đầu nút. */
const ganBieuTuong = (b: HTMLElement, ten: string, giuChu: boolean) => {
  if (b.querySelector(':scope > svg.bt')) return;
  if (!giuChu) for (const n of [...b.childNodes]) if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) n.replaceWith(tao('span', { lop: 'an-chu', textContent: n.textContent.trim() }));
  if (!b.getAttribute('aria-label') && b.title) b.setAttribute('aria-label', b.title);
  b.prepend(bieuTuong(ten, 18));
  b.classList.add('nut-bt');
};

export const khoiBoCuc = (nc: NguCanh, luuNhap: () => Promise<unknown>) => {
  for (const b of document.querySelectorAll<HTMLButtonElement>('.dai-nut button')) {
    const ten = BT_NUT_CO_SAN[b.dataset.bang ?? b.id];
    if (ten) ganBieuTuong(b, ten, false);
  }
  // Thanh truy cập nhanh: Lưu nháp (ghi ngay bản tự lưu IndexedDB - nháp localStorage vốn ghi theo từng thao tác) + biểu tượng.
  // Hoàn tác / Làm lại đã được ribbon (E1b) dời vào `.rb-nhanh` kèm biểu tượng - nút Lưu cùng kiểu `rb-q`, đứng SAU Làm lại (KeyTip
  // Hoàn tác giữ "1" như E1b).
  const luu = tao('button', { type: 'button', id: 'nut-luu', lop: 'rb-q', title: 'Lưu nháp trên máy này ngay (tự lưu vẫn chạy 30 giây / lần)' }, bieuTuong('luu', 20));
  luu.dataset.ktTen = 'Lưu';
  luu.setAttribute('aria-label', 'Lưu nháp');
  luu.addEventListener('click', () => { void luuNhap().then(() => nc.bao(`Đã lưu nháp trên máy (${new Date().toLocaleTimeString('vi-VN')}).`), () => nc.bao('Không lưu được nháp (bộ nhớ trình duyệt bị chặn?).')); });
  hoi('#lam-lai').after(luu);
  ganBieuTuong(hoi('#nut-xuat-ban'), 'xuat-ban', true);
  // Thanh trạng thái: ô chế độ + nút bắt lưới (ngay sau tọa độ). Phím X / ribbon cũng đổi bắt lưới nên đọc lại theo nhịp ngắn.
  const cheDo = tao('span', { id: 'tt-che-do', lop: 'tt-che-do' });
  const bat = tao('button', { type: 'button', id: 'tt-bat', lop: 'tt-bat' });
  bat.addEventListener('click', () => { nc.doiBatLuoi(); nc.bao(chuBatLuoi(nc.batLuoi).chu); veTT(); });
  hoi('#toa-do').after(cheDo, bat);
  let cu = '';
  const veTT = () => {
    const ten = chuCheDo(nc.cc, nc.tpBat() ? nc.cheDoTP : null, nc.idDangChon().length);
    const b = chuBatLuoi(nc.batLuoi);
    const moi = `${ten}|${b.chu}`;
    if (moi === cu) return;
    cu = moi;
    cheDo.textContent = ten;
    bat.replaceChildren(bieuTuong('bat-luoi', 14), b.chu);
    bat.title = b.mo;
    bat.setAttribute('aria-pressed', String(nc.batLuoi));
  };
  veTT();
  window.setInterval(veTT, 400);
};
