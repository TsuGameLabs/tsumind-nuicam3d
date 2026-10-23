/**
 * TRANG GIỚI THIỆU (`index.html`) - gói riêng, rất nhỏ (trang vẫn là chữ tĩnh cho máy tìm kiếm). Kế hoạch B1 / B2: thủy vân + chống sao chép
 * theo cấu hình "Trang giới thiệu" (nạp trễ lúc trình duyệt rảnh). G2 mở rộng tệp này (song ngữ, nút nền tảng, biểu mẫu).
 */
declare const __PHIEN_BAN__: string;

const gan = () => {
  void import('./bao-ve/bao-ve').then((m) => m.ganBaoMat({ trang: 'gioi-thieu', phienBan: __PHIEN_BAN__, nguon: m.nguonCongKhai('gioi-thieu'), guiTinHieu: true })).catch(() => undefined);
};
if (typeof requestIdleCallback === 'function') requestIdleCallback(gan, { timeout: 3000 }); else setTimeout(gan, 1500);
