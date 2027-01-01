/**
 * U4 (11/11/2026) - MENU NGỮ CẢNH + DI ĐỘNG BỀN. Ba việc của dòng phase U4 (kế hoạch 11/11 mục 5):
 *   (a) menu nổi tại điểm bấm (chuột phải bấm MỘT lần / chạm giữ 500 ms), cây mục theo trạng thái điều khiển, mục con danh sách xe,
 *       kẹp trong màn, đi lại bằng mũi tên, Esc đóng; giữ chuột phải + kéo vẫn xoay camera.
 *   (b) quay lại từ app khác (mục 2.1): `100dvh` / `interactive-widget`, manifest `display: fullscreen`, tính lại khung ở
 *       `pageshow` / `visibilitychange` / `resize`, GIỮ KHUNG CUỐI làm nền, `webglcontextlost/restored`, chạm đầu xin lại toàn màn
 *       hình + Wake Lock.
 *   (c) Wake Lock suốt màn tải; rảnh 15 phút phủ tối + giảm khung hình, 30 phút dừng vẽ + nhả Wake Lock.
 * Bài thử trình duyệt: `tools/thu/dot-u4-menu.mjs` (hậu tố vì `dot-u4.mjs` là của phase U4 CŨ 23/10).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { GIU_MO_MENU, buocChon, cayMenuNguCanh, type MucMenu } from '../menu-ngu-canh';
import { kepLopNoi } from '../lop-noi';
import { FPS_TOI, GIAY_NGUNG, GIAY_TOI, TOI_TOI_DA, doToi, giuWakeLock, phaRanh, tranFpsRanh } from '../ranh-roi';
import { DOI_TOI_DA, GIU_TOI_DA, laBam } from '../bam-de-di';
import type { TrangThaiDK } from '../trang-thai-dieu-khien';
import { nguonGame } from './nguon-game';

const html = readFileSync('tham-quan.html', 'utf8');
const css = readFileSync('src/tham-quan.css', 'utf8');
const menuDom = readFileSync('src/giao-dien/menu-ngu-canh.ts', 'utf8');
const ben = readFileSync('src/giao-dien/ben-di-dong.ts', 'utf8');
const vongLap = readFileSync('src/tro-choi/vong-lap.ts', 'utf8');
const main = nguonGame();
const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as Record<string, unknown>;

const XE = [{ ma: 'o-to', nhan: 'Ô tô 7 chỗ' }, { ma: 'xe-may', nhan: 'Xe máy' }];
const cay = (tt: TrangThaiDK, them: Partial<{ dangTour: boolean; coTour: boolean }> = {}) =>
  cayMenuNguCanh({ tt, xe: XE, dangTour: false, coTour: true, ...them });
const ma = (ds: MucMenu[]) => ds.map((m) => m.ma);

describe('U4 (a) - cây mục menu ngữ cảnh theo trạng thái', () => {
  it('đi bộ: có Chọn phương tiện (mục con là danh sách xe), Gọi taxi, Bay tự do, Chụp ảnh, Tham quan, Bản đồ, Cài đặt', () => {
    const ds = cay('di-bo');
    expect(ma(ds)).toEqual(['chon-xe', 'goi-taxi', 'bay', 'chup-anh', 'tour', 'ban-do', 'cai-dat']);
    expect(ds[0].con).toEqual(XE);
    expect(ds.every((m) => !m.tat)).toBe(true);
  });

  it('đang lái: đổi "Bay tự do" thành "Xuống xe, đi bộ"; Gọi taxi TẮT kèm lý do', () => {
    const ds = cay('lai');
    expect(ma(ds)).toContain('di-bo');
    expect(ma(ds)).not.toContain('bay');
    expect(ds.find((m) => m.ma === 'di-bo')?.nhan).toBe('Xuống xe, đi bộ');
    const taxi = ds.find((m) => m.ma === 'goi-taxi');
    expect(taxi?.tat).toBe(true);
    expect(taxi?.viSao).toBe('Đang trên xe');
  });

  it('đang bay: mục "Đi bộ" để hạ xuống', () => {
    expect(cay('bay').find((m) => m.ma === 'di-bo')?.nhan).toBe('Đi bộ');
  });

  it('HOẠT CẢNH (chờ xe / lên xe / cáp treo): mọi mục đụng nhân vật TẮT, còn Chụp ảnh / Bản đồ / Cài đặt', () => {
    for (const tt of ['cho-xe', 'len-xe', 'cap-treo'] as const) {
      const ds = cay(tt);
      for (const m of ds) {
        const dungDuoc = ['chup-anh', 'ban-do', 'cai-dat'].includes(m.ma);
        expect(Boolean(m.tat), `${tt}/${m.ma}`).toBe(!dungDuoc);
        if (m.tat) expect(m.viSao, `${tt}/${m.ma}`).toBeTruthy();
      }
    }
  });

  it('không có địa danh thì KHÔNG có mục Tham quan; đang tham quan thì đổi nhãn', () => {
    expect(ma(cay('di-bo', { coTour: false }))).not.toContain('tour');
    expect(cay('di-bo', { dangTour: true }).find((m) => m.ma === 'tour')?.nhan).toBe('Dừng tham quan');
    expect(cay('di-bo').find((m) => m.ma === 'tour')?.nhan).toBe('Tham quan tự động');
  });

  it('mũi tên lên / xuống BỎ QUA mục tắt và vòng lại', () => {
    const ds = cay('lai'); // `goi-taxi` tắt
    const i1 = buocChon(ds, -1, 1);
    expect(ds[i1].ma).toBe('chon-xe');
    const i2 = buocChon(ds, i1, 1);
    expect(ds[i2].tat).toBeFalsy();
    expect(ds[i2].ma).not.toBe('goi-taxi');
    // Vòng lại từ mục cuối về đầu.
    expect(buocChon(ds, ds.length - 1, 1)).toBe(0);
    expect(ds[buocChon(ds, 0, -1)].ma).toBe('cai-dat');
    // Danh sách rỗng / toàn mục tắt.
    expect(buocChon([], 0, 1)).toBe(-1);
    expect(buocChon([{ ma: 'a', nhan: 'a', tat: true }], -1, 1)).toBe(-1);
  });
});

describe('U4 (a) - mở menu: bấm MỘT lần, không phải kéo', () => {
  it('dùng lại ngưỡng của "bấm để đi" (6 px / 350 ms) - giữ chuột phải rồi kéo vẫn xoay camera', () => {
    expect(DOI_TOI_DA).toBe(6);
    expect(GIU_TOI_DA).toBe(350);
    expect(laBam(0, 0, 100, 1)).toBe(true);
    expect(laBam(20, 0, 100, 1)).toBe(false);
    expect(laBam(0, 0, 900, 1)).toBe(false);
    expect(menuDom).toContain("if (laBam(e.clientX - p.x, e.clientY - p.y, performance.now() - p.t, 1)) mo(e.clientX, e.clientY);");
    expect(menuDom).toContain('if (e.button === 2 &&');
  });

  it('cảm ứng: chạm GIỮ 500 ms, dời quá 6 px là thôi', () => {
    expect(GIU_MO_MENU).toBe(500);
    expect(menuDom).toContain('window.setTimeout(() => { giu = null; mo(x, y); navigator.vibrate?.(12); }, GIU_MO_MENU)');
    expect(menuDom).toContain('if (Math.hypot(e.clientX - giu.x, e.clientY - giu.y) > DOI_TOI_DA) thoiGiu();');
  });

  it('menu đăng ký vào NGĂN XẾP LỚP NỔI của U2 (không chồng hộp thoại, Esc đóng, kẹp trong khung)', () => {
    expect(menuDom).toContain("quanLop.dangKyPop(el, () => neo, { canh: 'trai',");
    expect(menuDom).toContain("el.className = 'pop menu-nc';");
    expect(css).toContain('#menu-nc-neo { position: absolute; width: 0; height: 0; pointer-events: none; }');
    expect(css).toMatch(/#menu-nc \{ width: max-content;[^}]*max-width: min\(18rem, calc\(100cqw - 1\.5rem\)\);/);
    // Phím mũi tên + Enter.
    for (const k of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Enter']) expect(menuDom, k).toContain(k);
  });

  it('mục con mở sang phải, có mũi tên SVG; nền kính + hoa văn như hộp thoại', () => {
    expect(menuDom).toContain("mui.innerHTML = '<path d=\"m9 6 6 6-6 6\"/>';");
    expect(css).toContain('#menu-nc .menu-nc-con { display: grid;');
    expect(css).toMatch(/#menu-nc \.mui-con \{ width: 1rem;/);
  });
});

describe('U4 (a) - menu mở SANG PHẢI từ điểm bấm, lật khi sát mép', () => {
  const khung = { trai: 0, tren: 0, rong: 1000, cao: 800 };
  const le = { tren: 0, phai: 0, duoi: 0, trai: 0 };
  const co = { rong: 180, cao: 260 };
  const diem = (x: number, y: number) => ({ trai: x, tren: y, rong: 0, cao: 0 });

  it('mở sang PHẢI và xuống dưới điểm bấm (`canh: trai`), khác popover ô giờ vốn căn mép phải', () => {
    const v = kepLopNoi(diem(400, 300), co, khung, le, 8, 'trai');
    expect(v.x).toBe(400);
    expect(v.duoi).toBe(true);
    expect(v.y).toBe(308);
    // Cùng điểm bấm nhưng căn mép phải (mặc định) thì menu nằm bên TRÁI điểm - đúng cho ô giờ, sai cho menu ngữ cảnh.
    expect(kepLopNoi(diem(400, 300), co, khung, le, 8, 'phai').x).toBe(220);
  });

  it('sát mép phải / mép dưới: kẹp vào trong khung, lật lên trên', () => {
    expect(kepLopNoi(diem(990, 300), co, khung, le, 8, 'trai').x + co.rong).toBeLessThanOrEqual(khung.rong);
    const duoi = kepLopNoi(diem(400, 795), co, khung, le, 8, 'trai');
    expect(duoi.duoi).toBe(false);
    expect(duoi.y + co.cao).toBeLessThanOrEqual(khung.cao);
  });
});

describe('U4 (b) - quay lại từ app khác', () => {
  it('viewport có `interactive-widget=resizes-content` + `viewport-fit=cover`', () => {
    expect(html).toContain('interactive-widget=resizes-content');
    expect(html).toContain('viewport-fit=cover');
  });

  it('manifest: `display: fullscreen` + `display_override`', () => {
    expect(manifest.display).toBe('fullscreen');
    expect(manifest.display_override).toEqual(['fullscreen', 'standalone']);
  });

  it('tính lại khung ở `pageshow` / `visibilitychange` / `orientationchange` / `visualViewport.resize`', () => {
    expect(ben).toContain("window.addEventListener('pageshow', veLai);");
    expect(ben).toContain("window.addEventListener('orientationchange', veLai);");
    expect(ben).toContain("document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') veLai(); });");
    expect(ben).toContain("window.visualViewport?.addEventListener('resize', tinhLaiKhung);");
    // Hai khung: trình duyệt còn đang đổi cỡ khung nhìn khi thanh địa chỉ trượt.
    expect(ben).toContain('requestAnimationFrame(() => { tinhLaiKhung(); requestAnimationFrame(tinhLaiKhung); });');
  });

  it('GIỮ KHUNG CUỐI: chụp ảnh nhỏ NGAY trong tác vụ vẽ, KHÔNG bật `preserveDrawingBuffer`', () => {
    expect(ben).toContain('ctx.drawImage(khung, 0, 0, w, h);');
    expect(vongLap).toContain('nc.benDiDong.sauKhiVe();');
    // Phải nằm NGAY SAU lượt vẽ - ngoài tác vụ đó bộ đệm WebGL đã bị xóa.
    const i = vongLap.indexOf('ve.render(canh, may);');
    const j = vongLap.indexOf('nc.benDiDong.sauKhiVe();');
    expect(j).toBeGreaterThan(i);
    expect(j - i).toBeLessThan(400);
    expect(main).not.toContain('preserveDrawingBuffer: true');
    expect(css).toMatch(/#khung-cuoi \{ position: absolute; inset: 0; z-index: 19;/);
  });

  it('lớp "Chạm để tiếp tục" TRONG SUỐT (không đen) và xin lại toàn màn hình + Wake Lock', () => {
    expect(ben).toContain("lopCham.textContent = dich('Chạm để tiếp tục');");
    expect(ben).toContain("void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);");
    expect(css).toMatch(/#cham-tiep \{ position: absolute; inset: 0; z-index: 22;[^}]*background: transparent;/);
    // Chỉ mời chạm khi THẬT cần (màn cảm ứng, chưa toàn màn hình).
    expect(ben).toContain("const canXinLai = () => window.matchMedia('(pointer: coarse)').matches && document.fullscreenEnabled && !document.fullscreenElement;");
  });

  it('mất / khôi phục ngữ cảnh WebGL vẫn được xử lý (đã có từ trước, không được bỏ)', () => {
    // Từ LO-0130 (01/01/2027) phần này ở module riêng; main chỉ nối.
    const mat = readFileSync('src/giao-dien/mat-do-hoa.ts', 'utf8');
    expect(main).toContain('ganMatDoHoa({');
    expect(mat).toContain("khung.addEventListener('webglcontextlost'");
    expect(mat).toContain("khung.addEventListener('webglcontextrestored'");
  });
});

describe('U4 (c) - Wake Lock + tiết kiệm pin khi rảnh', () => {
  it('Wake Lock xin NGAY lúc khởi động (trước U4 chỉ xin sau khi tải xong -> màn tắt khi đang tải)', () => {
    const i = main.indexOf('const giuMan = batGiuManHinh();');
    const j = main.indexOf("giaiDoan = 'nhan-vat';");
    expect(i).toBeGreaterThan(0);
    expect(j).toBeGreaterThan(0);
    expect(i).toBeLessThan(j);
  });

  it('mốc 15 / 30 phút, phủ tối dần, trần khung hình, nhả Wake Lock đúng pha', () => {
    expect([GIAY_TOI, GIAY_NGUNG]).toEqual([900, 1800]);
    expect(phaRanh(0)).toBe('thuc');
    expect(phaRanh(GIAY_TOI - 1)).toBe('thuc');
    expect(phaRanh(GIAY_TOI)).toBe('toi-dan');
    expect(phaRanh(GIAY_NGUNG - 1)).toBe('toi-dan');
    expect(phaRanh(GIAY_NGUNG)).toBe('ngung');
    expect(doToi(0)).toBe(0);
    expect(doToi(GIAY_TOI)).toBe(0);
    expect(doToi((GIAY_TOI + GIAY_NGUNG) / 2)).toBeCloseTo(TOI_TOI_DA / 2, 3);
    expect(doToi(GIAY_NGUNG)).toBe(TOI_TOI_DA);
    expect(doToi(GIAY_NGUNG * 10)).toBe(TOI_TOI_DA);
    // Không bao giờ đen hẳn: còn thấy mờ mờ cảnh.
    expect(TOI_TOI_DA).toBeLessThan(0.9);
    expect(tranFpsRanh('thuc')).toBe(0);
    expect(tranFpsRanh('toi-dan')).toBe(FPS_TOI);
    expect(giuWakeLock('thuc')).toBe(true);
    expect(giuWakeLock('toi-dan')).toBe(true);
    expect(giuWakeLock('ngung')).toBe(false);
  });

  it('vòng lặp: trần khung hình lấy mức NGẶT hơn giữa trần pin và trần rảnh; rảnh 30 phút thì DỪNG vẽ', () => {
    expect(vongLap).toContain('const tranKhung = nc.tranFpsRanh > 0 ? (nc.khoaFps > 0 ? Math.min(nc.khoaFps, nc.tranFpsRanh) : nc.tranFpsRanh) : nc.khoaFps;');
    expect(vongLap).toContain('if (phaRoi.dungVe) return false;');
    // Đồng hồ rảnh do module giữ và TỰ đặt lại khi người chơi thao tác.
    expect(ben).toContain("for (const sk of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'gamepadconnected'] as const) {");
    expect(ben).toContain('giayRoi = 0;');
    // Lớp phủ tối KHÔNG được dùng `transition`: dừng vẽ là đồng hồ hoạt ảnh đứng, độ mờ đóng băng giữa đường (đo 11/11).
    expect(css).toContain('#phu-toi { position: absolute; inset: 0; z-index: 21; background: #000; pointer-events: none; }');
    expect(css).not.toMatch(/#phu-toi \{[^}]*transition:/);
  });

  it('web KHÔNG tự khóa máy / tự giảm độ sáng - chỉ nhả Wake Lock (ghi rõ trong mã)', () => {
    const r = readFileSync('src/loi/ranh-roi.ts', 'utf8');
    expect(r).toContain('Trình duyệt KHÔNG được phép đổi độ sáng phần cứng hay khóa');
    expect(r).toContain('hệ điều hành tự khóa màn theo cài đặt của máy');
  });
});
