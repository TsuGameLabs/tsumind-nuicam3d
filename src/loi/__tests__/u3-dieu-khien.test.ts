/**
 * U3 (11/11/2026) - ĐIỀU KHIỂN CẢM ỨNG + LỖI ĐƠ. Bảy việc của dòng phase U3 (kế hoạch 11/11 mục 5):
 *   (a) `trang-thai-dieu-khien.ts` + HAI kịch bản lỗi người dùng báo (gọi xe rồi bấm di chuyển = đơ; khóa chạy + gọi xe = xe tự
 *       tăng tốc chạy thẳng không dừng), và mọi chỗ đổi bố cục / phương tiện / mất tiêu điểm cùng lớp lỗi.
 *   (b) chữ dưới biểu tượng cách >= 6 px.  (c) độ đậm mặc định 0,55 + chế độ "Sắp xếp".  (d) biểu tượng còi = kèn xe.
 *   (e) mũi tên = tam giác bo góc khoét đuôi, quay theo hướng.  (f) khóa chạy bám hướng camera.
 *   (g) đèn: L bật/tắt, K cos/pha, J passing 0,4 giây.
 * Bài thử trình duyệt: `tools/thu/dot-u3-dieu-khien.mjs` (hậu tố vì `dot-u3.mjs` là của phase U3 CŨ 23/10 - góc nhìn).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  CAC_TRANG_THAI_DK, GIAY_PASSING, LOP_DK, batTatDen, chanDauVao, doiCosPha, giuKhoaChay, huongKhoaChay, lopTheoTrangThai,
  canNhaDauVao, suyTrangThai, xoaDauVao, type DauVaoGiu, type TinhHinhDK,
} from '../trang-thai-dieu-khien';
import { MO_MAC_DINH, MO_MIN, kepViTri } from '../bo-tri-nut';
import { trangThaiDen } from '../goi-xe';
import { nguonGame } from './nguon-game';

const html = readFileSync('tham-quan.html', 'utf8');
const css = readFileSync('src/tham-quan.css', 'utf8');
const vongLap = readFileSync('src/tro-choi/vong-lap.ts', 'utf8');
const dkNguon = readFileSync('src/dieu-khien/dieu-khien.ts', 'utf8');
const main = nguonGame();

const yen: TinhHinhDK = { diCap: false, bay: false, goiXe: null, trenXe: false, tuChay: false };
const dauVaoDay = (): DauVaoGiu => ({ ngang: 0.8, doc: 1, chay: true, nhay: true, phanh: true, coi: true, truon: true, tuChay: true });

describe('U3 (a) - máy trạng thái điều khiển', () => {
  it('suy đúng từng trạng thái, theo thứ tự "ai đang nắm nhân vật"', () => {
    expect(suyTrangThai(yen)).toBe('di-bo');
    expect(suyTrangThai({ ...yen, tuChay: true })).toBe('chay-khoa');
    expect(suyTrangThai({ ...yen, goiXe: 'chay' })).toBe('cho-xe');
    expect(suyTrangThai({ ...yen, goiXe: 'di' })).toBe('cho-xe');
    expect(suyTrangThai({ ...yen, goiXe: 'len' })).toBe('len-xe');
    expect(suyTrangThai({ ...yen, trenXe: true })).toBe('lai');
    expect(suyTrangThai({ ...yen, bay: true })).toBe('bay');
    expect(suyTrangThai({ ...yen, diCap: true })).toBe('cap-treo');
    // Hoạt cảnh / cáp treo THẮNG mọi thứ: đang khóa chạy mà gọi xe thì là `cho-xe`, không phải `chay-khoa`.
    expect(suyTrangThai({ ...yen, tuChay: true, goiXe: 'chay' })).toBe('cho-xe');
    expect(suyTrangThai({ ...yen, trenXe: true, goiXe: 'len' })).toBe('len-xe');
    expect(suyTrangThai({ ...yen, diCap: true, trenXe: true, bay: true, goiXe: 'chay' })).toBe('cap-treo');
    expect(CAC_TRANG_THAI_DK).toHaveLength(7);
  });

  it('LỖI 1 (đơ): đang chờ xe / lên xe thì đầu vào của người chơi bị CHẶN', () => {
    expect(chanDauVao('cho-xe')).toBe(true);
    expect(chanDauVao('len-xe')).toBe(true);
    expect(chanDauVao('cap-treo')).toBe(true);
    for (const t of ['di-bo', 'chay-khoa', 'lai', 'bay'] as const) expect(chanDauVao(t), t).toBe(false);
    // Vòng lặp KHÔNG còn lối "người chơi tự đi = lên xe luôn" (gốc lỗi: `phuongTien` thành ô tô giữa hoạt cảnh).
    expect(vongLap).not.toContain('const tuDi =');
    expect(vongLap).toContain('if (chanDauVao(ttDk)) { vao.ngang = 0; vao.doc = 0; vao.chay = false; vao.nhay = false; }');
  });

  it('LỖI 2 (xe tự tăng tốc): khóa chạy chỉ sống khi ĐI BỘ, mọi trạng thái khác tắt', () => {
    expect(giuKhoaChay('di-bo')).toBe(true);
    expect(giuKhoaChay('chay-khoa')).toBe(true);
    for (const t of ['cho-xe', 'len-xe', 'lai', 'bay', 'cap-treo'] as const) expect(giuKhoaChay(t), t).toBe(false);
    expect(vongLap).toContain('if (dk.tuChay && !giuKhoaChay(ttDk)) dk.tuChay = false;');
    // Khóa chạy ép ga đầy mỗi khung - chỉ được ép khi KHÔNG bị chặn đầu vào.
    expect(vongLap).toContain("else if (dk.tuChay && !tayCam.coDung) { vao.ngang = 0; vao.doc = 1; vao.chay = true; }");
  });

  it('chỉ lượt BÀN GIAO quyền điều khiển mới nhả đầu vào - `di-bo` <-> `chay-khoa` thì KHÔNG', () => {
    // Nếu nhả ở đây thì xóa luôn cờ khóa chạy vừa bật: vuốt cần lên quá vành rồi nhả, khung sau khóa tự tắt (đo 11/11).
    expect(canNhaDauVao('di-bo', 'chay-khoa')).toBe(false);
    expect(canNhaDauVao('chay-khoa', 'di-bo')).toBe(false);
    expect(canNhaDauVao('di-bo', 'di-bo')).toBe(false);
    expect(canNhaDauVao('chay-khoa', 'cho-xe')).toBe(true);
    expect(canNhaDauVao('di-bo', 'lai')).toBe(true);
    expect(canNhaDauVao('lai', 'di-bo')).toBe(true);
    expect(canNhaDauVao('len-xe', 'lai')).toBe(true);
    expect(vongLap).toContain('const banGiao = canNhaDauVao(nc.ttDieuKhien, ttDk);');
    expect(vongLap).toContain('if (banGiao) { dk.nhaHet();');
  });

  it('mỗi lượt BÀN GIAO nhả sạch đầu vào đang giữ (ghi tại chỗ, không cấp phát)', () => {
    const v = dauVaoDay();
    xoaDauVao(v);
    expect(v).toEqual({ ngang: 0, doc: 0, chay: false, nhay: false, phanh: false, coi: false, truon: false, tuChay: false });
    expect(vongLap).toContain('if (ttDk !== nc.ttDieuKhien) {');
  });

  it('`nhaHet` xóa CHÍNH tập nút đang giữ trong bộ đọc - không thì khung sau nó ghi lại giá trị cũ', () => {
    // Gốc lỗi "đổi sang Nút mũi tên + chân ga thì xe tự tăng tốc": `apNutLai` ghi lại `ngang / doc / chay / phanh` từ tập `giu`.
    expect(dkNguon).toContain('nhaHet: () => { xoaDauVao(tt); phim.xoaHet(); for (const f of nhaTat) f(); },');
    expect(dkNguon).toContain('nhaTat.push(() => { if (!giu.size) return; giu.clear();');
    // Ngón đang đặt trên cần điều khiển cũng phải nhả (khung sau `dat` ghi lại hướng cũ).
    expect(dkNguon).toContain('nhaTat.push(() => { id = null; sapKhoa = false;');
    // Mất tiêu điểm / ẩn thẻ: bộ giữ phím đã xóa từ trước (đợt 4) - giữ nguyên.
    expect(dkNguon).toContain("window.addEventListener('blur', xoaHet);");
  });

  it('bố cục nút đổi theo TRẠNG THÁI, một nguồn lớp CSS', () => {
    expect(lopTheoTrangThai('lai')).toEqual({ 'dang-lai': true, 'dang-bay': false, 'cho-xe': false });
    expect(lopTheoTrangThai('bay')).toEqual({ 'dang-lai': false, 'dang-bay': true, 'cho-xe': false });
    expect(lopTheoTrangThai('cho-xe')).toEqual({ 'dang-lai': false, 'dang-bay': false, 'cho-xe': true });
    expect(lopTheoTrangThai('len-xe')['cho-xe']).toBe(true);
    expect(lopTheoTrangThai('di-bo')).toEqual({ 'dang-lai': false, 'dang-bay': false, 'cho-xe': false });
    expect(LOP_DK).toEqual(['dang-lai', 'dang-bay', 'cho-xe']);
    expect(vongLap).toContain('for (const l of LOP_DK) vung.classList.toggle(l, lop[l]);');
    // KHÔNG còn nơi thứ hai tự bật / tắt hai lớp này.
    expect(vongLap).not.toContain("vung.classList.toggle('dang-lai', laiGd)");
    expect(vongLap).not.toContain("vung.classList.toggle('dang-bay', bay)");
    // Đang chờ xe: cụm điều khiển mờ và KHÔNG bắt chạm.
    expect(css).toContain('#vung.cho-xe [data-can], #vung.cho-xe [data-nut], #vung.cho-xe #ban-lai, #vung.cho-xe #den-xe-nut { opacity: 0.25; pointer-events: none; }');
  });
});

describe('U3 (f) - khóa chạy bám hướng camera', () => {
  it('hướng đi và hướng thân đều bằng góc camera', () => {
    for (const a of [0, 0.7, Math.PI / 2, -2.1, Math.PI]) {
      const k = huongKhoaChay(a);
      expect(Math.hypot(k.x, k.z)).toBeCloseTo(1, 10);
      expect(k.than).toBe(a);
      // Hướng thân mà vòng lặp suy từ `huong` (`atan2(-x, -z)`) trùng đúng góc camera.
      expect(Math.atan2(-k.x, -k.z)).toBeCloseTo(Math.atan2(Math.sin(a), Math.cos(a)), 10);
    }
  });

  it('đặt lại MỖI KHUNG trong vòng lặp (không lệ thuộc `vao`)', () => {
    expect(vongLap).toContain('if (dk.tuChay && !dung && !bay && !tayCam.coDung) { const k = huongKhoaChay(dk.xoay); huong = { x: k.x, z: k.z }; }');
  });
});

describe('U3 (g) - đèn: bật/tắt tách khỏi cos/pha, passing', () => {
  it('L bật / tắt (bật về COS như xe thật); K đổi cos <-> pha; đèn tắt thì K không đổi', () => {
    expect(batTatDen('tat')).toBe('cos');
    expect(batTatDen('cos')).toBe('tat');
    expect(batTatDen('pha')).toBe('tat');
    expect(doiCosPha('cos')).toBe('pha');
    expect(doiCosPha('pha')).toBe('cos');
    expect(doiCosPha('tat')).toBe('tat');
  });

  it('passing nháy pha 0,4 giây, SÁNG cả khi đèn đang tắt (xin đường)', () => {
    expect(GIAY_PASSING).toBe(0.4);
    expect(trangThaiDen('tat', true)).toEqual({ bat: true, pha: true });
    expect(trangThaiDen('tat', false)).toEqual({ bat: false, pha: false });
    expect(trangThaiDen('cos', true)).toEqual({ bat: true, pha: true });
    expect(trangThaiDen('cos', false)).toEqual({ bat: true, pha: false });
    // Máy 1-3 khung/giây: 0,4 giây có thể LỌT giữa hai khung - phải bảo đảm nháy được vẽ ít nhất MỘT khung.
    expect(vongLap).toContain('const nhayPha = performance.now() < nc.henPassing || nc.passingKhung > 0;');
    expect(vongLap).toContain('if (nc.passingKhung > 0) nc.passingKhung -= 1;');
  });

  it('ba phím L / K / J nối vào bộ điều khiển và có trong trợ giúp phím', () => {
    const nhieu = readFileSync('src/tro-choi/nhieu-nguoi.ts', 'utf8');
    expect(nhieu).toContain("else if (ma === 'KeyK') nc.khiBamK(); else if (ma === 'KeyJ') nc.khiBamJ();");
    expect(html).toContain('<li><kbd>L</kbd><span>Bật / tắt đèn</span></li>');
    expect(html).toContain('<li><kbd>K</kbd><span>Đổi cos / pha</span></li>');
    expect(html).toContain('<li><kbd>J</kbd><span>Nháy pha xin đường</span></li>');
    expect(html).toContain('L bật / tắt đèn, K đổi cos / pha, J nháy pha xin đường');
    expect(html).not.toContain('Đèn tắt / cos / pha (giữ: nháy pha)');
  });

  it('màn cảm ứng khi lái: cụm BA nút đèn riêng, ẩn khi không lái', () => {
    expect(html).toContain('<div id="den-xe-nut" aria-label="Đèn xe">');
    for (const v of ['bat', 'cos-pha', 'passing']) expect(html, v).toContain(`data-den-nut="${v}"`);
    expect(css).toContain('#den-xe-nut { display: none; }');
    expect(css).toMatch(/#vung\.cham\.dang-lai #den-xe-nut \{ position: absolute;/);
    expect(main).toContain("for (const nut of vung.querySelectorAll<HTMLElement>('[data-den-nut]'))");
  });
});

describe('U3 (b) (c) (d) (e) - nút cảm ứng', () => {
  it('(b) chữ dưới biểu tượng cách >= 6 px', () => {
    const m = /\[data-nut\] \.nhan-nut \{ display: block; margin-top: ([\d.]+)rem;/.exec(css);
    expect(m, 'có luật .nhan-nut').toBeTruthy();
    // GỐC `html` là 14 px (`--co-chu`), KHÔNG phải 16 px - 0,4rem chỉ ra 5,6 px (đo 11/11 bằng `dot-u3.mjs`).
    expect(css).toContain('--co-chu: 14px');
    expect(Number(m![1]) * 14).toBeGreaterThanOrEqual(6);
    expect(css).toContain('#ban-lai .ban-lai-phai button { flex-direction: column; gap: 0.5rem;');
  });

  it('(c) độ đậm MẶC ĐỊNH 0,55, kẹp trong khoảng cho phép, chế độ "Sắp xếp" + nút "Mặc định"', () => {
    expect(MO_MAC_DINH).toBe(0.55);
    expect(MO_MAC_DINH).toBeGreaterThanOrEqual(MO_MIN);
    expect(kepViTri({ cx: 0.5, cy: 0.5, co: 1, mo: MO_MAC_DINH }).mo).toBe(0.55);
    expect(css).toContain('#vung { --mo-nut: 0.55; }');
    const cn = readFileSync('src/giao-dien/chinh-nut.ts', 'utf8');
    expect(cn).toContain('mo: MO_MAC_DINH');
    expect(cn).toContain("oMo.value = String(v?.mo ?? MO_MAC_DINH);");
    expect(html).toContain('>Sắp xếp nút cảm ứng<');
    expect(html).toContain('id="khoi-phuc-nut">Mặc định<');
    // Đang ở màn Sắp xếp thì nút hiện RÕ (không thì kéo không thấy).
    expect(css).toContain('#vung.chinh-nut [data-can], #vung.chinh-nut [data-nut], #vung.chinh-nut .ban-lai-trai, #vung.chinh-nut .ban-lai-phai { opacity: 1; }');
  });

  it('(d) biểu tượng còi là KÈN XE (loa kèn + bầu bóp + sóng âm), không phải loa âm lượng', () => {
    const bt = readFileSync('src/giao-dien/bieu-tuong.ts', 'utf8');
    expect(bt).toContain('rotate(-12 8 12)');
    expect(bt).toContain('M12.5 7.2c2.6 0 4 1.9 4 4.8s-1.4 4.8-4 4.8');
    expect(bt).not.toContain('M3 9.5v5h3.2l5.8 4V5.5l-5.8 4z');
  });

  it('(e) bốn mũi tên lái dùng CÙNG một hình tam giác bo góc khoét đuôi, quay theo hướng', () => {
    const HINH = 'M12 3.2 20.4 20.4 12 16.2 3.6 20.4Z';
    expect(html.match(new RegExp(HINH.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))).toHaveLength(4);
    for (const [ten, quay] of [['tien', '0'], ['trai', '-90'], ['phai', '90'], ['lui', '180']] as const) {
      expect(html, ten).toContain(`data-lai="${ten}" aria-label=`);
      expect(html, ten).toContain(`--quay: ${quay}deg`);
    }
    expect(css).toContain('transform: rotate(var(--quay, 0deg));');
    // Hình cũ (nét chữ V) đã bỏ khỏi cụm lái.
    expect(html.slice(html.indexOf('id="ban-lai"'), html.indexOf('id="dong-ho-toc"'))).not.toContain('m6 15 6-6 6 6');
  });
});
