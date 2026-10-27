import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SO_LAN_TU_AN, TRANG_THAI_GOI_Y, bamGoiY, chonThietBi, demLuot, docKhoGoiY, goiYThaoTac, nenHienGoiY } from '../goi-y-thao-tac';
import { buocBay } from '../camera';
import { KHOANG_CAU, duocNoiCau } from '../../../workers/phong/src/loc';
import { TU_DIEN_EN } from '../tu-dien-en';
import { nguonGame } from './nguon-game';

const html = readFileSync('tham-quan.html', 'utf8');
const css = readFileSync('src/tham-quan.css', 'utf8');
const main = nguonGame();
const tvTai = readFileSync('src/giao-dien/thuy-van-tai.ts', 'utf8');

describe('H1 (a)(b)(c) - màn tải, hộp thông tin máy, nhãn bản thử', () => {
  it('màn rộng: đáy khối màn tải cách đáy 10vh, khổ hẹp giữ tâm 42%', () => {
    expect(css).toMatch(/@media \(min-width: 900px\) and \(min-aspect-ratio: 1\/1\) \{\s*#tai \.tai-khoi \{ top: auto; bottom: 10vh; transform: translateX\(-50%\); \}/);
    expect(css).toContain('#tai .tai-khoi { position: absolute; left: 50%; top: 42%;');
  });
  it('hộp thông tin máy: chữ >= 14px, nền đặc 0,8, chữ trắng ngà, không bóng chữ, rộng tối đa 26rem / 46vw', () => {
    expect(tvTai).toContain('font:500 max(14px,');
    expect(tvTai).toContain('background:rgb(2 6 23 / 0.8)');
    expect(tvTai).toContain('text-shadow:none');
    expect(tvTai).toMatch(/max-width:min\(26rem, 46vw,/);
    expect(tvTai).not.toContain('monospace');
  });
  it('#nhan-thu lùi vào 10vw từ mép phải, hai dòng căn giữa', () => {
    expect(css).toContain('#nhan-thu { right: calc(10vw + var(--at-phai)); align-items: center; text-align: center; }');
  });
});

describe('H1 (d) - câu chào 10-30 giây, phòng chặn câu dồn', () => {
  it('thanh kéo 10-30 bước 1, mặc định 10', () => {
    expect(html).toContain('<input type="range" id="nv-bong-giay" min="10" max="30" step="1" value="10" />');
  });
  it(`một người chỉ phát một câu mỗi ${KHOANG_CAU} ms`, () => {
    expect(duocNoiCau(undefined, 5000)).toBe(true);
    expect(duocNoiCau(5000, 5000 + KHOANG_CAU - 1)).toBe(false);
    expect(duocNoiCau(5000, 5000 + KHOANG_CAU)).toBe(true);
    expect(readFileSync('workers/phong/src/index.ts', 'utf8')).toContain('if (!duocNoiCau(the.cau, bay)) return;');
  });
});

describe('H1 (e) - mở "Nhân vật" khi đang bay', () => {
  it('không thôi bay khi mở hộp; camera bay nhường cho camera xem nhân vật quanh thân người bay', () => {
    const mo = main.slice(main.indexOf('const moTaoNv = () => {'), main.indexOf('/** Đang quay vòng camera ra trước mặt'));
    expect(mo).not.toContain('roiBay(');
    expect(main).toContain('if (bay && !xemNv) {');
    expect(main).toContain('if (bay && xemNv) { pBayXem.x = viTriBay.x;');
  });
  it('bay: phím C (xuong) hạ độ cao, Space thắng khi bấm cả hai', () => {
    const san = () => 0;
    const goc = { x: 0, y: 100, z: 0 };
    const vao = { ngang: 0, doc: 0, nhanh: false };
    expect(buocBay(goc, 0, 0, { ...vao, len: false, xuong: true }, 1, san).y).toBeLessThan(100);
    expect(buocBay(goc, 0, 0, { ...vao, len: true, xuong: true }, 1, san).y).toBeGreaterThan(100);
    expect(buocBay({ x: 0, y: 2.5, z: 0 }, 0, 0, { ...vao, len: false, xuong: true }, 1, san).y).toBe(2);
    expect(main).toContain('xuong: xuongBay') /* H2: C hoặc nút ▼ cảm ứng */; expect(main).toContain('dk.truon || bayXuongCham');
  });
});

describe('H1 (f) - gợi ý thao tác', () => {
  it('mỗi trạng thái x thiết bị có gợi ý, đúng phím của trò chơi', () => {
    for (const tt of TRANG_THAI_GOI_Y) for (const tb of ['phim', 'cam-ung', 'tay-cam'] as const) expect(goiYThaoTac(tt, tb).length).toBeGreaterThan(1);
    expect(goiYThaoTac('lai', 'phim').join(' · ')).toContain('W / ↑: tăng ga');
    expect(goiYThaoTac('bay', 'phim')).toEqual(expect.arrayContaining(['Space: lên', 'C: xuống']));
  });
  it('mọi ý gợi ý có bản dịch tiếng Anh', () => {
    for (const tt of TRANG_THAI_GOI_Y) for (const tb of ['phim', 'cam-ung', 'tay-cam'] as const) for (const s of goiYThaoTac(tt, tb)) expect(TU_DIEN_EN[s], s).toBeTruthy();
  });
  it('chọn thiết bị: tay cầm > cảm ứng > phím', () => {
    expect(chonThietBi({ tayCam: true, camUng: true })).toBe('tay-cam');
    expect(chonThietBi({ tayCam: false, camUng: true })).toBe('cam-ung');
    expect(chonThietBi({ tayCam: false, camUng: false })).toBe('phim');
  });
  it('tự ẩn sau 3 lượt khi chưa bấm "?"; bấm "?" thì nhớ lựa chọn, không đếm nữa', () => {
    let k = docKhoGoiY(null);
    const hien: boolean[] = [];
    for (let i = 0; i < SO_LAN_TU_AN + 1; i++) { hien.push(nenHienGoiY(k, 'lai')); k = demLuot(k, 'lai'); }
    expect(hien).toEqual([true, true, true, false]);
    expect(nenHienGoiY(k, 'bay')).toBe(true);
    k = bamGoiY(k, 'lai');
    expect(k.bat).toBe(true);
    expect(nenHienGoiY(k, 'lai')).toBe(true);
    expect(demLuot(k, 'bay')).toBe(k);
    k = bamGoiY(k, 'lai');
    expect(nenHienGoiY(k, 'di-bo')).toBe(false);
    expect(docKhoGoiY(JSON.stringify(k))).toEqual(k);
    expect(docKhoGoiY('{hong')).toEqual({ bat: null, dem: { 'di-bo': 0, lai: 0, bay: 0 } });
    expect(docKhoGoiY({ bat: 'x', dem: { lai: 99, bay: -2 } }).dem).toEqual({ 'di-bo': 0, lai: SO_LAN_TU_AN, bay: 0 });
  });
  it('HUD có nút "?" + chip; nút HUD chính có title', () => {
    expect(html).toContain('<button type="button" id="nut-goi-y" aria-label="Gợi ý thao tác" aria-pressed="false"');
    expect(html).toContain('<p id="chip-goi-y" hidden></p>');
    for (const id of ['tour', 'mo-dich-chuyen', 'mo-cai-dat', 'mo-nhan-vat', 'chup-anh']) expect(html).toMatch(new RegExp(`id="${id}" title="`));
    expect(css).toContain('#vung.dang-lai #goi-y-tt { bottom: calc(1.15rem + 7.5rem');
  });
});
