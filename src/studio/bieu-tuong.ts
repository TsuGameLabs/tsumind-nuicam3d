/**
 * BIỂU TƯỢNG SVG của ribbon World Editor (kế hoạch E1b, 27/10/2026) - nội tuyến (không tải ngoài - CSP), nét `currentColor` trên lưới
 * 24 x 24, vẽ ở 20 px (nút nhỏ) / 32 px (nút lớn). Mỗi biểu tượng là các nét `d` nối bằng `|`; nét bắt đầu `!` là hình TÔ đặc.
 * Thêm biểu tượng: thêm khóa ở đây rồi ghi tên vào `bieuTuong` của nút / menu trong `ribbon-ds.ts` (test kiểm khóa có thật).
 */
export const BIEU_TUONG: Readonly<Record<string, string>> = {
  tep: 'M6 3h8l4 4v14H6z|M14 3v4h4|M9 12h6|M9 16h6',
  chon: '!M5 3l14 8-6 1.6L10 19z',
  chep: 'M8 8h11v13H8z|M5 16V3h11',
  dan: 'M8 4h8v3H8z|M6 5H5v16h14V5h-1|M9 12h6|M9 16h4',
  'nhan-ban': 'M8 8h11v13H8z|M5 16V3h11|M13.5 11.5v6|M10.5 14.5h6',
  'hoan-tac': 'M9 14L4 9l5-5|M4 9h10a6 6 0 0 1 0 12h-3',
  'lam-lai': 'M15 14l5-5-5-5|M20 9H10a6 6 0 0 0 0 12h3',
  tim: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z|M15.5 15.5L21 21',
  'xuat-ban': 'M12 15V3|M7 8l5-5 5 5|M4 15v5h16v-5',
  diem: 'M12 21s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z|M12 6.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
  duong: 'M5 21L9 3|M19 21L15 3|M12 5v2|M12 11v2|M12 17v2',
  vung: 'M4 8l6-4 10 4-2 11-12 1z|!M3 7h2v2H3z|!M9 3h2v2H9z|!M19 7h2v2h-2z',
  nha: 'M3 11l9-7 9 7|M5 10v10h14V10|M10 20v-6h4v6',
  'mat-bang': 'M3 8l9-4 9 4-9 4z|M3 8v8l9 4 9-4V8|M7 10.5l2 1|M12 12.5v7',
  'vach-ke': 'M4 21L8 3|M20 21L16 3|!M11 4h2v3h-2z|!M11 10h2v3h-2z|!M11 16h2v3h-2z',
  'cau-thang': 'M3 21h4v-4h4v-4h4V9h4V5h2|M3 21V17|M5 13l14-10',
  'nen-mong': 'M3 9h18v3H3z|M5 12v8|M12 12v8|M19 12v8|M2 20h20',
  'co-rai': 'M4 20q1-6 0-11|M8 20q0-5 3-9|M12 20q1-7-1-13|M16 20q0-6 4-9|M20 20q-1-4 1-7|M2 20h20',
  'cong-trinh': 'M4 21V7l8-4 8 4v14|M2 21h20|M8 10h2|M14 10h2|M8 14h2|M14 14h2|M10 21v-3h4v3',
  'ha-tang': 'M2 9h20|M4 9v10|M20 9v10|M2 9q10 8 20 0|M8 12v7|M16 12v7',
  'di-chuyen': 'M12 2v20|M2 12h20|M9 5l3-3 3 3|M9 19l3 3 3-3|M5 9l-3 3 3 3|M19 9l3 3-3 3',
  'tay-keo': 'M12 4v16|M4 12h16|M12 4l-2 2|M12 4l2 2|M20 12l-2-2|M20 12l-2 2|!M10 10h4v4h-4z',
  xoay: 'M20 12a8 8 0 1 1-2.3-5.7|M20 4v5h-5',
  'co-gian': 'M4 14v6h6|M4 20l7-7|M14 4h6v6|M20 4l-7 7',
  lat: 'M12 3v18|M9 6L3 18h6z|M15 6l6 12h-6z',
  'day-mat': 'M4 10l8-4 8 4v8l-8 4-8-4z|M12 14v8|M12 14L4 10|M12 14l8-4|M12 2v6|M10 4l2-2 2 2',
  mang: 'M3 3h5v5H3z|M10 3h5v5h-5z|M17 3h4v5h-4z|M3 10h5v5H3z|M3 17h5v4H3z',
  can: 'M4 3v18|M8 6h12v4H8z|M8 14h7v4H8z',
  'phan-bo': 'M3 3v18|M21 3v18|M7 8h3v8H7z|M14 8h3v8h-3z',
  'thanh-phan': 'M5 19L12 5l7 14z|!M3 17h4v4H3z|!M10 3h4v4h-4z|!M17 17h4v4h-4z',
  dinh: '!M9 9h6v6H9z|M4 20L12 12|M12 12L20 4',
  canh: 'M4 20L20 4|!M3 19h3v3H3z|!M18 2h3v3h-3z|!M10.5 10.5h3v3h-3z',
  'mat-tp': '!M5 18L12 5l7 13z',
  'chen-dinh': 'M4 20L20 4|!M10 10h4v4h-4z|M17 14v6|M14 17h6',
  'xoa-dinh': 'M4 20L20 4|!M10 10h4v4h-4z|M15 15l5 5|M20 15l-5 5',
  'vuong-goc': 'M5 3v16h16|M5 13h6v6',
  'bat-luoi': 'M6 3v13a6 6 0 0 0 12 0V3|M6 7h4|M14 7h4|M10 3v8|M14 3v8',
  xoa: 'M4 6h16|M9 6V3h6v3|M6 6l1 15h10l1-15|M10 10v7|M14 10v7',
  'dia-hinh': 'M2 20l6-10 4 6 3-4 7 8z|M8 10l2 3',
  rai: 'M12 21v-9|M12 12c0-4 3-7 7-7 0 4-3 7-7 7z|M12 15c0-3-2-5-6-5 0 3 2 5 6 5z|M4 21h16',
  'mo-hinh': 'M12 3l8 4.5v9L12 21l-8-4.5v-9z|M12 12l8-4.5|M12 12v9|M12 12L4 7.5',
  'dung-mo-hinh': 'M10 4l7 4v8l-7 4-7-4V8z|M10 12l7-4|M10 12v8|M10 12L3 8|M19 2v6|M16 5h6',
  cay: 'M12 22v-6|M12 2l6 9h-3l4 5H5l4-5H6z',
  xe: 'M3 16v-4l2-5h14l2 5v4z|M3 12h18|M7.5 16a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6z|M16.5 16a1.8 1.8 0 1 0 0 3.6a1.8 1.8 0 1 0 0-3.6z',
  'hu-hong': 'M3 20h18|M5 20c1-3 3-4 7-4s6 1 7 4|M12 4v7|!M11 13h2v2h-2z',
  'cay-dt': 'M4 4h6v4H4z|M14 10h6v4h-6z|M14 17h6v4h-6z|M7 8v11h7|M7 12h7',
  do: 'M3 17L17 3l4 4L7 21z|M7 13l2 2|M10 10l2 2|M13 7l2 2',
  'che-do': 'M12 3l9 5-9 5-9-5z|M3 13l9 5 9-5|M3 16.5l9 5 9-5',
  'mat-dat': 'M12 3a3 3 0 1 0 0 6a3 3 0 1 0 0-6z|M7 21v-6a5 5 0 0 1 10 0v6|M3 21h18',
  bac: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z|!M12 5l3 8h-6z|M9 13l3 6 3-6',
  'bay-toi': 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z|M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z|M12 1v4|M12 19v4|M1 12h4|M19 12h4',
  'phong-to': 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z|M15.5 15.5L21 21|M10.5 7.5v6|M7.5 10.5h6',
  'thu-nho': 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z|M15.5 15.5L21 21|M7.5 10.5h6',
  nen: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z|M9 3v15|M15 6v15',
  lop: 'M12 3l9 5-9 5-9-5z|M3 12l9 5 9-5',
  'goc-nhin': 'M3 7h4l2-3h6l2 3h4v13H3z|M12 10a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
  'bang-trai': 'M3 4h18v16H3z|M9 4v16|M5 8h2|M5 11h2',
  'an-giao-dien': 'M3 3l18 18|M10.6 6.1A9.5 9.5 0 0 1 21 12a14 14 0 0 1-2.5 3.4|M6.3 6.3A14 14 0 0 0 3 12a9.5 9.5 0 0 0 13.3 5.6',
  'thay-doi': 'M6 3v12|M18 9v12|M3 6h6|M15 18h6|M12 3l-3 18',
  'van-de': 'M12 3l10 18H2z|M12 10v5|!M11 17h2v2h-2z',
  'lich-su': 'M12 3a9 9 0 1 1-8.5 6|M3 4v5h5|M12 7v5l3 2',
  'phien-ban': 'M3 12V3h9l9 9-9 9z|M7.5 6a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3z',
  'nhap-xuat': 'M7 3v14|M3 13l4 4 4-4|M17 21V7|M13 11l4-4 4 4',
  phim: 'M2 6h20v12H2z|M6 10h1|M10 10h1|M14 10h1|M18 10h1|M7 14h10',
  khac: '!M5 11h2v2H5z|!M11 11h2v2h-2z|!M17 11h2v2h-2z',
  tang: 'M4 20V8h16v12|M4 14h16|M2 20h20|M8 4h8l4 4H4z',
  mai: 'M2 13L12 4l10 9|M5 11v9h14v-9|M9 20v-5h6v5',
  'ranh-gioi': 'M4 4l5 2 6-2 5 2v14l-5-2-6 2-5-2z|M9 6v14|M15 4v14',
  'quan-tri': 'M15 18l-6-6 6-6|M9 12h11',
  'cai-dat': 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z|M12 2v3|M12 19v3|M2 12h3|M19 12h3|M4.9 4.9l2.1 2.1|M17 17l2.1 2.1|M4.9 19.1L7 17|M17 7l2.1-2.1',
  'thong-tin': 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20z|M12 11v6|!M11 7h2v2h-2z',
  'tuy-bien': 'M6 9l6 6 6-6',
  'mo-hop': 'M6 6h12v12|M18 18L7 7',
  nhom: 'M4 5h16|M4 12h16|M4 19h16',
  luu: 'M5 3h11l3 3v15H5z|M8 3v5h7V3|M8 14h8v7H8z',
  // ST1: mũi tên nút Thu gọn / Mở rộng ngoài mép sidebar.
  'mui-trai': 'M15 5l-7 7 7 7', 'mui-phai': 'M9 5l7 7-7 7', 'mui-len': 'M5 15l7-7 7 7', 'mui-xuong': 'M5 9l7 7 7-7',
};

/**
 * X3 (27/10/2026): biểu tượng của nút CÓ SẴN trong `studio.html` - dải nút dọc bản đồ (`.dai-nut`, khóa = `data-bang` hoặc `id`) và
 * nút Xuất bản góc phải (`#nut-xuat-ban`; Hoàn tác / Làm lại do ribbon tự gắn). Nút đổi chữ theo trạng thái (`#che-do-nhin`, `#la-ban`,
 * `#nut-chu-de`) KHÔNG nằm đây (ghi `textContent` sẽ xóa biểu tượng). Test: mọi khóa có trong studio.html, mọi giá trị có trong BIEU_TUONG.
 */
export const BT_NUT_CO_SAN: Readonly<Record<string, string>> = {
  'phong-to': 'phong-to', 'thu-nho': 'thu-nho', 'mat-dat': 'mat-dat',
  cay: 'cay-dt', 'goc-nhin': 'goc-nhin', nen: 'nen', 'du-lieu': 'lop', 'van-de': 'van-de', 'thay-doi': 'thay-doi', 'lich-su': 'lich-su',
  'phien-ban': 'phien-ban', 'nhap-xuat': 'nhap-xuat', phim: 'phim', khac: 'khac',
  'nut-xuat-ban': 'xuat-ban',
};

const NS = 'http://www.w3.org/2000/svg';

/** Dựng `<svg>` cỡ `co` px (mặc định 20). Khóa lạ -> ô vuông rỗng (test chặn trước khi tới đây). */
export const bieuTuong = (ten: string, co = 20): SVGSVGElement => {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', String(co));
  s.setAttribute('height', String(co));
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('class', 'bt');
  for (const d of (BIEU_TUONG[ten] ?? 'M4 4h16v16H4z').split('|')) {
    const p = document.createElementNS(NS, 'path');
    const to = d.startsWith('!');
    p.setAttribute('d', to ? d.slice(1) : d);
    if (to) p.setAttribute('class', 'to');
    s.append(p);
  }
  return s;
};
