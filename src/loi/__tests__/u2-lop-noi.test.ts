/**
 * U2 (11/11/2026) - BỐ CỤC + MODAL. Bảy việc của dòng phase U2 (kế hoạch 11/11 mục 5):
 *   (a) `loi/lop-noi.ts`: ngăn xếp modal / popover MỘT nguồn, mở cái mới đóng cái cũ, bấm nhanh không chồng.
 *   (b) vùng nhân vật không còn bị mờ (`#tao-nhan-vat::backdrop` tắt cả màu lẫn bộ lọc) + đèn mặt cho khung xem trước.
 *   (c) "Khóa vùng" dựng lại bố cục LƯỚI - tab / ô tick không chồng.
 *   (d) bỏ hai nút "≡"; "Tham quan tự động" xuống góc dưới trái; máy tính rộng: dải nút phải nằm trái bản đồ nhỏ.
 *   (e) bấm ô giờ -> popover "Thời gian và thời tiết" neo tại ô, dùng lại fieldset của Cài đặt.
 *   (f) ẩn "Lái xe trên màn cảm ứng" khi chỉ có chuột; thanh "Khoảng cách camera" 3 - 20 m, mặc định 7 m, kẹp cuộn zoom.
 *   (g) bài thử tràn `tools/thu/dot-u2.mjs` (6 cỡ màn).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { KHOA_MO_MS, NGAN_RONG, dangMo, dongHetLop, dongLop, dongTren, kepLopNoi, moLop, tren, type MucLop } from '../lop-noi';
import { RONG_MAY_TINH, boCuc } from '../bo-cuc';
import { KC_CAM_MAC_DINH, KC_CAM_MAX, KC_CAM_MIN, kepKcCam } from '../camera';
import { nguonGame } from './nguon-game';

const html = readFileSync('tham-quan.html', 'utf8');
const css = readFileSync('src/tham-quan.css', 'utf8');
const lopNoi = readFileSync('src/giao-dien/quan-lop.ts', 'utf8');
const main = nguonGame();

const hop = (ma: string, luat: MucLop['luat'] = 'doc-quyen'): MucLop => ({ ma, kieu: 'modal', luat });
const pop = (ma: string, luat: MucLop['luat'] = 'doc-quyen'): MucLop => ({ ma, kieu: 'popover', luat });
/** Mở một dãy lớp cách nhau đủ lâu để không bị khóa bấm nhanh. */
const moDay = (...ds: MucLop[]) => ds.reduce((tt, m, i) => moLop(tt, m, i * (KHOA_MO_MS + 1)).ngan, NGAN_RONG);

describe('U2 (a) - ngăn xếp lớp nổi', () => {
  it('hộp `doc-quyen` mới ĐÓNG hộp cũ: không bao giờ có hai hộp cùng mở', () => {
    const tt = moDay(hop('cai-dat'), hop('tao-nhan-vat'));
    expect(tt.ngan.map((m) => m.ma)).toEqual(['tao-nhan-vat']);
    const kq = moLop(tt, hop('ban-do-lon'), 1e6);
    expect(kq.moRa).toBe(true);
    expect(kq.dong).toEqual(['tao-nhan-vat']);
    expect(kq.ngan.ngan.map((m) => m.ma)).toEqual(['ban-do-lon']);
  });

  it('hộp con `xep` ĐẨY lên trên, hộp dưới vẫn mở; đóng hộp dưới thì hộp trên đóng theo', () => {
    const tt = moDay(hop('album'), hop('xem-anh', 'xep'));
    expect(tt.ngan.map((m) => m.ma)).toEqual(['album', 'xem-anh']);
    expect(tren(tt)?.ma).toBe('xem-anh');
    const kq = dongLop(tt, 'album');
    // Đóng từ TRÊN xuống: lớp con đóng trước lớp cha.
    expect(kq.dong).toEqual(['xem-anh', 'album']);
    expect(kq.ngan.ngan).toEqual([]);
  });

  it('BẤM NHANH hai nút: lượt mở thứ hai bị bỏ (khóa theo khung)', () => {
    const a = moLop(NGAN_RONG, hop('cai-dat'), 1000);
    const b = moLop(a.ngan, hop('tao-nhan-vat'), 1000 + KHOA_MO_MS - 1);
    expect(b.moRa).toBe(false);
    expect(b.dong).toEqual([]);
    expect(b.ngan.ngan.map((m) => m.ma)).toEqual(['cai-dat']);
    // Quá hạn khóa thì mở được.
    expect(moLop(a.ngan, hop('tao-nhan-vat'), 1000 + KHOA_MO_MS).moRa).toBe(true);
    // Chuyển hộp THEO CHỦ Ý (Cài đặt -> Hướng dẫn) không bị khóa.
    expect(moLop(a.ngan, hop('huong-dan'), 1000, false).moRa).toBe(true);
  });

  it('mở lại hộp ĐANG mở: không làm gì (sự kiện bắn hai lần)', () => {
    const tt = moDay(hop('cai-dat'));
    const kq = moLop(tt, hop('cai-dat'), 1e6);
    expect(kq.moRa).toBe(false);
    expect(kq.dong).toEqual([]);
    expect(kq.ngan).toBe(tt);
  });

  it('popover không bao giờ nằm DƯỚI một lớp khác', () => {
    const tt = moDay(pop('pop-thoi-gian'));
    // Hộp con `xep` vẫn đóng popover đang mở.
    const kq = moLop(tt, hop('hop-bao-sai', 'xep'), 1e6);
    expect(kq.dong).toEqual(['pop-thoi-gian']);
    expect(kq.ngan.ngan.map((m) => m.ma)).toEqual(['hop-bao-sai']);
  });

  it('Esc đóng lớp TRÊN CÙNG; `dongHetLop` đóng từ trên xuống; lớp lạ thì không làm gì', () => {
    const tt = moDay(hop('album'), hop('xem-anh', 'xep'));
    expect(dongTren(tt).ngan.ngan.map((m) => m.ma)).toEqual(['album']);
    expect(dongHetLop(tt).dong).toEqual(['xem-anh', 'album']);
    expect(dongLop(tt, 'khong-co').ngan).toBe(tt);
    expect(dongTren(NGAN_RONG).dong).toEqual([]);
    expect(dangMo(tt, 'album')).toBe(true);
    expect(dangMo(tt, 'cai-dat')).toBe(false);
    expect(tren(NGAN_RONG)).toBe(null);
  });

  it('MỌI hộp thoại của trang đăng ký qua ngăn xếp; hai hộp con dùng luật `xep`', () => {
    const nhieu = readFileSync('src/tro-choi/nhieu-nguoi.ts', 'utf8');
    expect(nhieu).toContain("for (const h of document.querySelectorAll<HTMLDialogElement>('dialog')) quanLop.dangKyHop(");
    expect(nhieu).toContain("const LUAT_XEP = ['hop-bao-sai', 'xem-anh'];");
    expect(nhieu).toContain('const moHop = (h: HTMLDialogElement) => quanLop.mo(h);');
    // Không còn `showModal` / `show` rải rác trong mã trò chơi: chỉ ở lớp nối.
    expect(main).not.toMatch(/\.showModal\(\)/);
    expect(lopNoi).toContain("if (vung.classList.contains('xoay')) h.show(); else h.showModal();");
    // "Có hộp nào đang mở" đọc từ MỘT nguồn, không liệt kê từng hộp.
    const dkp = readFileSync('src/tro-choi/dieu-khien-phim.ts', 'utf8');
    expect(dkp).toContain('const coHopMo = () => nc.quanLop.coMo() || nc.nvSapMo;');
  });
});

describe('U2 (a) - kẹp vị trí popover trong visualViewport + vùng an toàn', () => {
  const khung = { trai: 0, tren: 0, rong: 1000, cao: 800 };
  const le = { tren: 0, phai: 0, duoi: 0, trai: 0 };
  const co = { rong: 320, cao: 300 };

  it('mặc định mở BÊN DƯỚI ô neo, căn mép phải theo ô', () => {
    const v = kepLopNoi({ trai: 700, tren: 100, rong: 200, cao: 30 }, co, khung, le);
    expect(v.duoi).toBe(true);
    expect(v.y).toBe(138);
    expect(v.x).toBe(580);
  });

  it('không đủ chỗ dưới thì LẬT lên trên ô neo', () => {
    const v = kepLopNoi({ trai: 700, tren: 600, rong: 200, cao: 30 }, co, khung, le);
    expect(v.duoi).toBe(false);
    expect(v.y).toBe(292);
  });

  it('KHÔNG BAO GIỜ tràn: kẹp trong khung đã trừ vùng an toàn', () => {
    const le2 = { tren: 44, phai: 20, duoi: 34, trai: 20 };
    const v = kepLopNoi({ trai: 980, tren: 10, rong: 200, cao: 30 }, co, khung, le2);
    expect(v.x + co.rong).toBeLessThanOrEqual(khung.rong - le2.phai);
    expect(v.y).toBeGreaterThanOrEqual(khung.tren + le2.tren);
    expect(v.y + co.cao).toBeLessThanOrEqual(khung.cao - le2.duoi);
  });

  it('bàn phím ảo đẩy khung lên (`visualViewport.offsetTop`) thì popover đi theo', () => {
    const k2 = { trai: 0, tren: 120, rong: 1000, cao: 400 };
    const v = kepLopNoi({ trai: 700, tren: 130, rong: 200, cao: 30 }, co, k2, le);
    expect(v.y).toBeGreaterThanOrEqual(k2.tren);
    expect(v.y + co.cao).toBeLessThanOrEqual(k2.tren + k2.cao);
  });

  it('popover to hơn cả khung: ghim mép trên - trái, không âm vô hạn', () => {
    const v = kepLopNoi({ trai: 10, tren: 10, rong: 50, cao: 20 }, { rong: 1200, cao: 900 }, khung, le);
    expect(v.x).toBe(8);
    expect(v.y).toBe(8);
  });
});

describe('U2 (b) - vùng nhân vật không bị mờ + đèn mặt', () => {
  it('`#tao-nhan-vat::backdrop` tắt CẢ màu lẫn bộ lọc làm mờ', () => {
    expect(css).toContain('#tao-nhan-vat::backdrop { background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none; }');
  });

  it('đèn mặt thêm vào cảnh lúc khởi động (cường độ 0), chỉ bật khi hộp mở', () => {
    const nv = readFileSync('src/tro-choi/nhan-vat-modal.ts', 'utf8');
    expect(nv).toContain("const denMatNv = new THREE.DirectionalLight('#fff6e8', 0);");
    expect(nv).toContain('canh.add(denMatNv, denMatNv.target);');
    const vl = readFileSync('src/tro-choi/vong-lap.ts', 'utf8');
    expect(vl).toContain('denMatNv.intensity = 0.9;');
    expect(vl).toContain('} else if (denMatNv.intensity !== 0) denMatNv.intensity = 0;');
    // Không cấp phát trong vòng lặp khung: vectơ tạm dựng một lần.
    expect(vl).toContain('const vLenMat = new THREE.Vector3();');
  });
});

describe('U2 (c) - "Khóa vùng" bố cục lưới', () => {
  it('chiếm hàng riêng trong dải công cụ và danh sách ô tick là LƯỚI', () => {
    expect(css).toMatch(/#nv-khoa \{ flex: 1 0 100%;/);
    expect(css).toContain('#nv-khoa-ds { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));');
    expect(css).not.toContain('#nv-khoa-ds { display: flex;');
  });
});

describe('U2 (d) - bỏ "≡", nút tham quan góc dưới trái, bố cục máy tính rộng', () => {
  it('HTML không còn nút "≡" lẫn ô "Làm gọn giao diện"', () => {
    for (const id of ['gon-trai', 'gon-phai', 'lam-gon']) expect(html, id).not.toContain(`id="${id}"`);
    expect(html).not.toContain('≡');
    expect(css).not.toContain('lam-gon');
    expect(readFileSync('src/tro-choi/giao-dien-nhanh.ts', 'utf8')).not.toContain('lam-gon');
  });

  it('nút "Tham quan tự động" xuống góc dưới trái, trên cần điều khiển, né vùng an toàn', () => {
    expect(css).toContain('#vung.gon .o-tour { position: absolute; left: calc(var(--cach) + var(--at-trai)); bottom: calc(var(--cach) + var(--at-duoi)); z-index: 3; }');
    expect(css).toContain('#vung.gon.cham .o-tour { left: calc(1.1rem + var(--at-trai)); bottom: calc(9.6rem + var(--at-duoi)); }');
  });

  it('cờ `mayTinh` chỉ bật khi >= 900 px VÀ có con trỏ chuột', () => {
    expect(RONG_MAY_TINH).toBe(900);
    expect(boCuc({ rong: 1440, cao: 900, camUng: false, tuXoay: true }).mayTinh).toBe(true);
    expect(boCuc({ rong: 899, cao: 900, camUng: false, tuXoay: true }).mayTinh).toBe(false);
    // Máy cảm ứng màn rộng (máy tính bảng ngang): vẫn bố cục cảm ứng.
    expect(boCuc({ rong: 1280, cao: 800, camUng: true, tuXoay: true }).mayTinh).toBe(false);
    expect(readFileSync('src/tro-choi/nhieu-nguoi.ts', 'utf8')).toContain("vung.classList.toggle('may-tinh', bc.mayTinh);");
  });

  it('máy tính rộng: bản đồ + tọa độ + giờ lên sát góc, dải nút phải nằm TRÁI bản đồ', () => {
    expect(css).toMatch(/#vung\.may-tinh #cot-phai \{ position: absolute; z-index: 2; top:[^}]*right:/);
    expect(css).toContain('#vung.may-tinh #hang-nut { padding-right: calc(var(--rong-bd) + 0.45rem); }');
    expect(css).toContain('#vung.may-tinh { --rong-bd: 236px; }');
  });
});

describe('U2 (e) - popover "Thời gian và thời tiết" neo tại ô giờ', () => {
  it('ô giờ là NÚT có `aria-haspopup`, trỏ tới popover', () => {
    expect(html).toMatch(/<button type="button" id="dong-ho" aria-haspopup="dialog" aria-expanded="false" aria-controls="pop-thoi-gian"/);
    expect(html).toContain('<div id="pop-thoi-gian" class="pop" role="dialog" aria-labelledby="pop-tg-td" hidden>');
  });

  it('dùng lại CHÍNH fieldset của Cài đặt (mượn khi mở, trả khi đóng) - không nhân đôi ô chọn', () => {
    const gd = readFileSync('src/tro-choi/giao-dien-nhanh.ts', 'utf8');
    expect(gd).toContain("const fsTheGioi = oTheGioi.querySelector('fieldset');");
    expect(gd).toContain('khiMo: () => { if (fsTheGioi) popThan.append(fsTheGioi);');
    expect(gd).toContain('khiDong: () => { if (fsTheGioi) oTheGioi.append(fsTheGioi);');
    // Ô chọn giờ / thời tiết chỉ xuất hiện MỘT lần trong HTML.
    for (const id of ['gio', 'thoi-tiet']) expect(html.match(new RegExp(`id="${id}"`, 'g'))?.length, id).toBe(1);
  });

  it('popover luôn trong khung: vị trí đặt bằng mã (`kepLopNoi`), không bằng tọa độ gõ tay', () => {
    expect(css).toMatch(/\.pop \{ position: absolute;[^}]*max-height: min\(28rem, 80cqh\); overflow-y: auto;/);
    expect(lopNoi).toContain('const v = kepLopNoi(');
    expect(lopNoi).toContain("el.dataset.ben = v.duoi ? 'duoi' : 'tren';");
    // Khung nhìn thật + vùng an toàn lấy từ trình duyệt, không gõ cứng.
    expect(lopNoi).toContain('window.visualViewport');
    // Điện thoại cầm DỌC: `#vung` quay 90 độ nên tọa độ phải đo trong hệ của vùng chơi, không phải hệ màn hình.
    expect(lopNoi).toContain("if (vung.classList.contains('xoay')) return { trai: 0, tren: 0, rong: vung.clientWidth, cao: vung.clientHeight };");
    expect(lopNoi).toContain('const v = kepLopNoi(oNeo(neo),');
    expect(lopNoi).toContain("so('--at-tren')");
  });
});

describe('U2 (f) - Cài đặt: ẩn kiểu lái khi chỉ có chuột, thanh khoảng cách camera', () => {
  it('"Lái xe trên màn cảm ứng" ẩn khi `(pointer: fine)` và không có điểm chạm', () => {
    expect(html).toContain('<div id="o-kieu-lai">');
    const cd = readFileSync('src/tro-choi/cai-dat.ts', 'utf8');
    expect(cd).toContain("const chiChuot = window.matchMedia('(pointer: fine)').matches && (navigator.maxTouchPoints ?? 0) === 0;");
    expect(cd).toContain("hoi('#o-kieu-lai').hidden = chiChuot;");
    // Chưa lưu gì thì thanh mở ra ở 7 m, KHÔNG phải 3 m (`Number(null)` là 0 - đo 11/11 bằng `dot-u2.mjs`).
    expect(cd).toContain('return v ? kepKcCam(Number(v)) : KC_CAM_MAC_DINH;');
  });

  it('thanh 3 - 20 m, mặc định 7 m; `kepKcCam` kẹp hai đầu và chữa giá trị hỏng', () => {
    expect([KC_CAM_MIN, KC_CAM_MAC_DINH, KC_CAM_MAX]).toEqual([3, 7, 20]);
    expect(html).toContain('<input type="range" id="kc-camera" min="3" max="20" step="0.5" value="7" />');
    expect(kepKcCam(1)).toBe(3);
    expect(kepKcCam(400)).toBe(20);
    expect(kepKcCam(12.5)).toBe(12.5);
    expect(kepKcCam(Number.NaN)).toBe(7);
  });

  it('lăn chuột thu phóng đi qua `kepKcCam` - không còn trần 400 m', () => {
    const dk = readFileSync('src/dieu-khien/dieu-khien.ts', 'utf8');
    expect(dk).toContain('tt.khoangCach = kepKcCam(tt.khoangCach * (e.deltaY > 0 ? 1.12 : 0.89));');
    expect(dk).not.toContain('Math.min(400, Math.max(3, tt.khoangCach');
  });
});
