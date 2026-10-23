/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 1: ô chọn tự vẽ (quay theo vùng chơi), bản đồ lớn thu phóng, dải chữ ảnh chụp không chồng, màn tải
 * một lượt sóng + từng 1%, ngưỡng khóa chạy xa cần, nón của người tự động khớp giữa hai mức chi tiết, gợi ý Màn hình chính.
 * Phần bấm thật trên trình duyệt: `tools/thu/dot3-phase-1.mjs`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { datDanhSach, veHeVung } from '../../giao-dien/o-chon';
import { PHONG_TOI_DA, kepKhung } from '../../giao-dien/ban-do-nho';
import { datDaiChuAnh } from '../anh-chup';
import { BUOC_SONG, NGHI_SONG, NHO_SONG, buocHien, chuKySong } from '../../giao-dien/man-tai';
import { NGUONG_KHOA, docCan } from '../bo-cuc';
import { NHAN_MU, TI_LE_TRANG_PHUC, muTuDong } from '../nhan-vat';
import { canGoiYManHinhChinh } from '../../giao-dien/toan-man-hinh';
import { TU_DIEN_EN } from '../tu-dien-en';

describe('ô chọn tự vẽ', () => {
  it('đổi hộp bao màn hình sang hệ vùng chơi đã quay 90 độ', () => {
    // Vùng chơi quay quanh góc trên trái rồi dời sang phải: điểm trò chơi (gx, gy) nằm ở màn hình (W - gy, gx).
    const W = 390;
    const o = veHeVung({ left: 300, top: 100, right: 340, bottom: 260 }, W, true);
    expect(o).toEqual({ trai: 100, tren: 50, rong: 160, cao: 40 });
    expect(veHeVung({ left: 1, top: 2, right: 11, bottom: 22 }, W, false)).toEqual({ trai: 1, tren: 2, rong: 10, cao: 20 });
  });
  it('danh sách không bao giờ vượt khung, ưu tiên mở xuống, hết chỗ thì mở lên', () => {
    for (const [tren, caoDs] of [[20, 200], [300, 500], [330, 120], [5, 900], [180, 60]] as const) {
      const v = datDanhSach({ trai: 700, tren, rong: 160, cao: 36 }, caoDs, 844, 390);
      expect(v.trai).toBeGreaterThanOrEqual(8);
      expect(v.trai + v.rong).toBeLessThanOrEqual(844 - 8);
      expect(v.tren).toBeGreaterThanOrEqual(8);
      expect(v.tren + Math.min(caoDs, v.caoToiDa)).toBeLessThanOrEqual(390 - 8 + 0.001);
    }
    expect(datDanhSach({ trai: 10, tren: 20, rong: 160, cao: 36 }, 120, 844, 390).tren).toBe(60);
    expect(datDanhSach({ trai: 10, tren: 330, rong: 160, cao: 36 }, 120, 844, 390).tren).toBeLessThan(330);
  });
  it('mã nguồn: mọi select được nâng cấp trước khi mở cảnh; nhãn trỏ sang nút', () => {
    const ma = readFileSync('src/main.ts', 'utf8');
    expect(ma.indexOf('nangCapMoiOChon(document, vung);')).toBeGreaterThan(0);
    expect(ma.indexOf('nangCapMoiOChon(document, vung);')).toBeLessThan(ma.lastIndexOf('xongTai();')); // U1: xongTai = manTai.xong + gỡ thủy vân màn tải
    expect(readFileSync('src/giao-dien/o-chon.ts', 'utf8')).toContain('nhan.htmlFor = nut.id;');
  });
  it('CSS: màn ngang cuộn gốc theo trục dọc; vùng chơi quay thì trình duyệt KHÔNG nhận cử chỉ (mã tự cuộn)', () => {
    const css = readFileSync('src/tham-quan.css', 'utf8');
    expect(css).toContain('#dia-danh, dialog, dialog * { touch-action: pan-y; }');
    expect(css).toContain('#vung.xoay #dia-danh, #vung.xoay #dia-danh *, #vung.xoay dialog, #vung.xoay dialog * { touch-action: none; }');
    // pan-x ở bất cứ đâu = vuốt ngang qua đáy hộp thành cử chỉ "quay lại trang trước" (đo 14/10).
    expect(css).not.toMatch(/touch-action:[^;]*pan-x/);
    // overscroll-behavior trên MỌI phần tử con biến chữ `overflow: hidden` trong nút thành hộp cuộn nuốt cú vuốt.
    expect(css).not.toMatch(/dialog \* \{[^}]*overscroll-behavior/);
    expect(css).toContain('html, body { overscroll-behavior: none;');
    expect(readFileSync('src/main.ts', 'utf8')).toContain('ganCuonKhiXoay(vung);');
  });
  it('quán tính tắt dần', async () => {
    const { tatDan } = await import('../../giao-dien/cuon-xoay');
    expect(tatDan(1, 16)).toBeCloseTo(0.94);
    expect(tatDan(1, 160)).toBeLessThan(0.6);
    expect(tatDan(-2, 0)).toBe(-2);
  });
});

describe('bản đồ lớn thu phóng', () => {
  const d = { x0: -1000, z0: -500, rong: 2000, dai: 1000 };
  it('kẹp độ phóng và tâm trong địa hình', () => {
    expect(kepKhung(0.2, 0, 0, d).k).toBe(1);
    expect(kepKhung(99, 0, 0, d).k).toBe(PHONG_TOI_DA);
    expect(kepKhung(2, -5000, 9000, d)).toEqual({ k: 2, vx: -1000, vz: 500 });
  });
  it('HTML có bốn nút và ô bản đồ không còn bắt cuộn hộp', () => {
    const html = readFileSync('tham-quan.html', 'utf8');
    for (const id of ['bd-phong-to', 'bd-thu-nho', 'bd-ve-giua', 'bd-toan-xa']) expect(html).toContain(`id="${id}"`);
    expect(readFileSync('src/tham-quan.css', 'utf8')).toContain('#ban-do-lon-khung { position: relative; align-self: center; width: min(100%, calc((88cqh');
  });
});

describe('dải chữ ảnh chụp', () => {
  // Hàm đo giả: mỗi ký tự rộng 0,55 cỡ chữ (gần đúng với chữ không chân).
  const doChu = (co: number) => (s: string) => s.length * co * 0.55;
  const TEN = 'Núi Cấm - An Giang';
  const PHU = 'Vị trí địa lý đang được xây dựng và phát triển';
  it('ảnh rộng: một hàng, hai khối chữ không chạm nhau', () => {
    const b = datDaiChuAnh(1920, 1080, doChu, TEN, PHU);
    expect(b.haiDong).toBe(false);
    expect(b.le + doChu(b.coTen)(TEN)).toBeLessThan(1920 - b.le - doChu(b.coPhu)(PHU));
  });
  it('ảnh hẹp (điện thoại dọc): hai hàng, mỗi hàng vừa bề ngang, hàng dưới nằm dưới hàng trên', () => {
    for (const [w, h] of [[390, 844], [360, 640], [1080, 2340]]) {
      const b = datDaiChuAnh(w, h, doChu, TEN, PHU);
      expect(b.haiDong).toBe(true);
      expect(doChu(b.coTen)(TEN)).toBeLessThanOrEqual(w - 2 * b.le);
      expect(doChu(b.coPhu)(PHU)).toBeLessThanOrEqual(w - 2 * b.le);
      expect(b.yPhu - b.coPhu / 2).toBeGreaterThanOrEqual(b.yTen + b.coTen / 2 - 0.5);
      expect(b.yPhu + b.coPhu / 2).toBeLessThanOrEqual(h);
      expect(b.yTen - b.coTen / 2).toBeGreaterThanOrEqual(h - b.cao);
    }
  });
});

describe('màn tải', () => {
  it('một lượt sóng qua cả câu rồi nghỉ ĐÚNG 2 giây trước lượt sau', () => {
    const n = 'Đang tải địa hình xã Núi Cấm...'.length;
    const T = chuKySong(n);
    // Chữ cuối nhô xong lúc (n-1)*BUOC + NHO; chữ đầu bắt đầu lượt sau lúc T.
    expect(T - ((n - 1) * BUOC_SONG + NHO_SONG)).toBe(NGHI_SONG);
    expect(NGHI_SONG).toBe(2000);
  });
  it('phần trăm tăng từng 1, không vượt, không lùi', () => {
    expect(buocHien(12, 47)).toBe(13);
    expect(buocHien(47, 47)).toBe(47);
    expect(buocHien(50, 40)).toBe(50);
    let x = 0;
    const da: number[] = [];
    while (x < 100) { x = buocHien(x, 100); da.push(x); }
    expect(da).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
  });
  it('CSS không còn hoạt ảnh gợn sóng lặp liên tục', () => {
    expect(readFileSync('src/tham-quan.css', 'utf8')).not.toContain('gon-song');
  });
});

describe('cần điều khiển', () => {
  it('vùng khóa chạy tự động nằm XA vành cần (2,3 bán kính)', () => {
    expect(NGUONG_KHOA).toBe(2.3);
    expect(docCan(0, -1.9).khoa).toBe(false);
    expect(docCan(0, -2.31).khoa).toBe(true);
  });
});

describe('nón của người tự động', () => {
  it('mọi trang phục ra một mũ hợp lệ; áo bà ba phần lớn đội nón lá', () => {
    for (const [tp] of TI_LE_TRANG_PHUC) for (let r = 0; r < 1; r += 0.05) expect(Object.keys(NHAN_MU)).toContain(muTuDong(tp, r));
    expect(muTuDong('ao-ba-ba', 0.1)).toBe('non-la');
    expect(muTuDong('trekking', 0.1)).toBe('tai-beo');
  });
  it('hình khối ở xa đọc `c.mu`, không suy nón từ trang phục nữa; người tự động có đặt `mu`', () => {
    const khoi = readFileSync('src/the-gioi/nhan-vat.ts', 'utf8');
    expect(khoi).toContain("c.mu === 'non-la'");
    expect(khoi).not.toMatch(/c\.trangPhuc === 'ao-dai'\) \{\s*\/\/ Nón lá/);
    expect(readFileSync('src/loi/nhan-vat-npc.ts', 'utf8')).toContain('mu: muTuDong('); // đợt 4 Phase B5: hồ sơ NPC dời sang đây
    // Người lái xe máy đội mũ bảo hiểm (Phase 4), còn lại theo `muTuDong`.
    expect(readFileSync('src/the-gioi/xe-co.ts', 'utf8')).toContain("mu: canMuBaoHiem(loai) ? 'bao-hiem' : muTuDong(");
  });
});

describe('toàn màn hình, màn hình không tắt', () => {
  it('chỉ gợi ý "Thêm vào Màn hình chính" trên iPhone / iPad chưa mở từ biểu tượng', () => {
    const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1';
    const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15';
    const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/129.0 Mobile Safari/537.36';
    expect(canGoiYManHinhChinh(IPHONE, true, false)).toBe(true);
    expect(canGoiYManHinhChinh(IPHONE, true, true)).toBe(false);
    expect(canGoiYManHinhChinh(IPAD, true, false)).toBe(true);
    expect(canGoiYManHinhChinh(IPAD, false, false)).toBe(false);
    expect(canGoiYManHinhChinh(ANDROID, true, false)).toBe(false);
  });
  it('manifest toàn màn hình nằm ngang, hai trang HTML khai báo', () => {
    const m = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
    expect(m.display).toBe('fullscreen');
    expect(m.orientation).toBe('landscape');
    // Đợt 4 Phase G4: đường dẫn "đẹp" - Pages phục vụ trang ở /tham-quan, /tham-quan.html bị chuyển hướng 308 mỗi lần mở ứng dụng.
    expect(m.start_url).toBe('/tham-quan');
    expect(m.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
    for (const f of ['index.html', 'tham-quan.html']) expect(readFileSync(f, 'utf8')).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
  });
});

describe('chữ mới có bản dịch', () => {
  it('radio giờ, bản đồ, khung xem nhân vật', () => {
    for (const k of ['Đứng yên ở giờ đã kéo', 'Kéo để xem toàn cảnh nhân vật', 'Xem toàn xã', 'Về chỗ tôi đang đứng']) expect(TU_DIEN_EN[k]).toBeTruthy();
    const html = readFileSync('tham-quan.html', 'utf8');
    expect(html).toContain('type="radio" name="che-do-gio" value="thiet-bi" id="gio-thiet-bi"');
    expect(html).toContain('type="radio" name="che-do-gio" value="tu-troi" id="gio-tu-chay"');
    expect(html).not.toContain('Kéo để xoay nhân vật');
  });
});
