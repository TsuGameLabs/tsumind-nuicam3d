/**
 * TRANG GIỚI THIỆU (`index.html`) - gói riêng, rất nhỏ (trang vẫn là chữ tĩnh cho máy tìm kiếm). Kế hoạch B1: thủy vân khi quản trị bật
 * cho "Trang giới thiệu" (nạp trễ lúc trình duyệt rảnh). G2 mở rộng tệp này (song ngữ, nút nền tảng, biểu mẫu).
 */
declare const __PHIEN_BAN__: string;

const gan = () => {
  void import('./giao-dien/thuy-van').then((m) => m.ganThuyVan({ trang: 'gioi-thieu', phienBan: __PHIEN_BAN__, nguon: m.nguonCongKhai('gioi-thieu') })).catch(() => undefined);
};
if (typeof requestIdleCallback === 'function') requestIdleCallback(gan, { timeout: 3000 }); else setTimeout(gan, 1500);
