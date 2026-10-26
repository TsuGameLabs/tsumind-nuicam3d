import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { HE_SO_TANG_TOC, batGiuToc, doiGiuToc, kmh, ms, thoiGiuToc, tranTheoBien } from '../toc-do';
import { buocXe, thamSoXe } from '../lai-xe';
import { dangLui, docCheDoDen } from '../goi-xe';
import { kiemTin, locMaNv } from '../../../workers/phong/src/loc';
import { MAC_DINH_V2, KENH_MAT, maChiaSe } from '../nhan-vat-v2';
import { tachNhau } from '../doi-song';
import { hoSoNguoiKhac, trangThaiNguoiKhac } from '../../the-gioi/nguoi-choi-khac';

describe('Đợt 5 P3 - điều tốc', () => {
  const ts = thamSoXe('o-to');
  const chay = (vao: Parameters<typeof buocXe>[1], giay: number, tt = { huong: 0, toc: 0, lai: 0 }) => { let s = tt; for (let i = 0; i < giay * 60; i += 1) s = buocXe(s, vao, 1 / 60, ts); return s; };
  it('giới hạn theo biển: giữ ga + tăng tốc vẫn đứng ở 60 km/h', () => {
    const s = chay({ ga: 1, lai: 0, nhanh: true, phanhTay: false, heSoNhanh: HE_SO_TANG_TOC['o-to'], tran: ms(60) }, 20);
    expect(kmh(s.toc)).toBeCloseTo(60, 1);
  });
  it('không giới hạn: tăng tốc theo hệ số của loại xe', () => {
    const s = chay({ ga: 1, lai: 0, nhanh: true, phanhTay: false, heSoNhanh: HE_SO_TANG_TOC['o-to'] }, 30);
    expect(s.toc).toBeCloseTo(ts.tocToiDa * HE_SO_TANG_TOC['o-to'], 1);
    expect(HE_SO_TANG_TOC['xe-dap']).toBeLessThan(HE_SO_TANG_TOC['xe-may']);
  });
  it('giữ tốc độ: nhả ga vẫn giữ, không trôi về 0', () => {
    const s = chay({ ga: 0, lai: 0, nhanh: false, phanhTay: false, giu: ms(40) }, 10, { huong: 0, toc: ms(40), lai: 0 });
    expect(kmh(s.toc)).toBeCloseTo(40, 1);
  });
  it('bật / đổi / thôi giữ tốc độ', () => {
    expect(batGiuToc(0, 30)).toBeNull();
    expect(kmh(batGiuToc(ms(47), 30)!)).toBeCloseTo(45);
    expect(kmh(batGiuToc(ms(90), ms(60))!)).toBeCloseTo(60);
    expect(kmh(doiGiuToc(ms(45), 1, ms(60)))).toBeCloseTo(50);
    expect(kmh(doiGiuToc(ms(60), 1, ms(60)))).toBeCloseTo(60);
    expect(thoiGiuToc({ phanh: true, ga: 0, toc: 10, giu: 10 })).toBe(true);
    expect(thoiGiuToc({ phanh: false, ga: -1, toc: 10, giu: 10 })).toBe(true);
    expect(thoiGiuToc({ phanh: false, ga: 0, toc: 10, giu: 10 })).toBe(false);
    expect(tranTheoBien(false, 60)).toBeNull();
    expect(tranTheoBien(true, null)).toBeNull();
  });
  it('đèn: giá trị cũ "tu-dong" đọc thành tắt; đèn lùi', () => {
    expect(docCheDoDen('tu-dong')).toBe('tat');
    expect(docCheDoDen('pha')).toBe('pha');
    expect(dangLui({ ga: -1, toc: 0 })).toBe(true);
    expect(dangLui({ ga: 0, toc: 3 })).toBe(false);
  });
  it('xe đạp không có đồng hồ tốc độ; L đổi đèn lúc NHẤN', () => {
    const ma = readFileSync('src/main.ts', 'utf8');
    expect(ma).toContain("ptDung !== 'xe-dap'");
    expect(ma).toMatch(/if \(ma === 'KeyL'\) \{ giuDenTu = performance\.now\(\); khiBamL\(\); \}/);
  });
  it('bay tự do thẳng đứng, lơ lửng tối thiểu 1 m', () => {
    const ma = readFileSync('src/main.ts', 'utf8');
    expect(ma).toContain('viTriBay.y = kepChanBay(yChan, yMat, sanHoBay, dt) + cauHinhNv.cao * 0.93;'); // H2: cất cánh 1 m (HO_BAY_CAT_CANH), giữ xuống hạ sát đất
    expect(ma).toContain('nvThat.capNhat(dt, tt, ngoi, bay || phanLuc ? 1 : 0, phaClip, tayDung, dangBayNay);'); // U5: + đích IK tay khi lắp chong chóng
    expect(readFileSync('src/the-gioi/mo-hinh.ts', 'utf8')).toContain('if (bayDung > 0 && !ngoi)');
  });
});

describe('Đợt 5 P4 - người chơi khác', () => {
  const hoSo = { ...MAC_DINH_V2, mat: Object.fromEntries(KENH_MAT.map((k) => [k, 0.9])) as never };
  const ma = maChiaSe(hoSo);
  it('mã nhân vật đi qua phòng: hợp lệ, tin chào vừa giới hạn', () => {
    expect(locMaNv(ma)).toBe(ma);
    expect(locMaNv('NC2.<script>.abcd')).toBeUndefined();
    const tin = JSON.stringify({ t: 'chao', ten: 'Nguyễn Văn An', hinh: hoSo, maNv: ma, ve: 'x'.repeat(500) });
    expect((kiemTin(tin) as { maNv?: string }).maNv).toBe(ma);
    expect(kiemTin(JSON.stringify({ t: 'hinh', hinh: {}, maNv: ma }))).toMatchObject({ t: 'hinh', maNv: ma });
  });
  it('dựng đúng hồ sơ v2 từ mã; mã hỏng thì lùi về hình v1', () => {
    expect(hoSoNguoiKhac({ hinh: {}, maNv: ma })).toMatchObject({ ao: hoSo.ao, quan: hoSo.quan });
    expect(hoSoNguoiKhac({ hinh: { gioiTinh: 'nam' }, maNv: 'NC2.hong.0000' }).gioiTinh).toBe('nam');
    expect(trangThaiNguoiKhac('di', 'xe-may')).toBe('ngoi');
    expect(trangThaiNguoiKhac('chay', 'di-bo')).toBe('chay');
  });
  it('máy chủ phát "ra" cho kết nối cũ bị thay; máy khách bỏ tin mang mã của mình', () => {
    expect(readFileSync('workers/phong/src/index.ts', 'utf8')).toMatch(/w\.close\(4001, 'thay ket noi'\);[^\n]*\n\s*this\.phat\(w, \{ t: 'ra', id: cu\.id \}\);/);
    expect(readFileSync('src/giao-dien/nhieu-nguoi.ts', 'utf8')).toContain("if (m.t !== 'chao-mung' && m.t !== 'ten' && m.id === toiId) return;");
  });
});

describe('Đợt 5 P4 - người tự động không xuyên tường', () => {
  it('tách nhau không đẩy người vào chỗ cấm', () => {
    const a = { x: 0, z: 0 }; const b = { x: 0.2, z: 0 };
    tachNhau([a, b], [], (x) => x <= 0.05);
    expect(a.x).toBeLessThan(0);
    expect(b.x).toBe(0.2);
  });
  it('lớp người qua lại dò tường bằng tia + chặn khuôn viên công trình; quay thân mượt', () => {
    const m = readFileSync('src/main.ts', 'utf8');
    expect(m).toContain('vl.tiaTuong(vDoNpc, vHuongNpc, L + 0.3)');
    expect(m).toContain('trongCongTrinh(x, z, 0.6)');
    expect(readFileSync('src/the-gioi/nguoi-qua-lai.ts', 'utf8')).toContain('n.goc.rotation.y = n.huongVe + Math.PI;');
  });
});
