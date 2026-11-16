/**
 * ĐUÔI BONG BÓNG của khung tên NPC (NPC1 (c)). Khung tên vàng bo góc giữ nguyên; ở GÓC DƯỚI TRÁI mọc ra một đuôi kiểu bong bóng
 * chat: MỘT đường liền nối tiếp viền dưới của khung, cong xuống rồi chếch ra ngoài, trỏ về khung nội dung bên dưới. Cùng màu / độ
 * dày viền (`stroke: currentColor` + CSS `color`), lòng đuôi cùng màu đáy khung. Mọi NPC dùng chung (hỏi đáp, cảnh sát khu vực).
 * Dùng phần tử SVG thật, không `::before` / `::after` (bài thử dot9-q1 giữ hai giả phần tử của hộp là `none`).
 */
const NS = 'http://www.w3.org/2000/svg';
/** Đuôi trong hộp 16 x 12: bắt đầu trên viền dưới (y = 0), cong xuống, mũi ở (-1, 11) chếch ra ngoài bên trái, quay về viền ở x = 11. */
export const DUONG_DUOI = 'M3 0 C3 4 2 8 -1 11 C4 9.5 8.5 6 11 0';

export const ganDuoiBong = (khungTen: Element): void => {
  if (khungTen.querySelector(':scope > svg.duoi-bong')) return;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'duoi-bong');
  svg.setAttribute('viewBox', '-2 -1 16 13');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', DUONG_DUOI);
  svg.append(p);
  khungTen.append(svg);
};
