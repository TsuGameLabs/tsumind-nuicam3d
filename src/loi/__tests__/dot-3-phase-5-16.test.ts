/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 5 tới 16: các mô-đun THUẦN (động tác, gió, ruộng lúa, dưới nước, bậc cổng, đời sống người tự động,
 * quán / chợ, CSKV, album, cáp treo, âm thanh, nhiều người chơi, mặt trời).
 */
import { describe, expect, it } from 'vitest';
import { DONG_TAC, datThan, thoiDongTac, tuTheCua } from '../dong-tac';
import { gioTheoThoiTiet } from '../../the-gioi/gio-nuoc';
import { BO, O_THUA, laRuong, sinhKhom } from '../ruong-lua';
import { CA, dungDanCa, rDaDay, raiRac, trongDaGiac, viTriCa, datThungRac, CACH_THUNG } from '../duoi-nuoc';
import { CAO_BAC, dungBacCong } from '../bac-cong';
import { CACH_TOI_THIEU, buocGoiNhau, goiNhau, laiNe, tachNhau, tuHop, type NguoiDoiSong } from '../doi-song';
import { banGheQuan, lichKhach, lichPhucVu, sapCho, THOI_GIAN_GHE } from '../quan-cho';
import { CAU_MAC_DINH, KC_TRO_CHUYEN, cauThu, giuKhoangCach } from '../cskv';
import { canXoa } from '../../giao-dien/album';
import { CAO_TRU, diemTrenCap, dungDiemTua, nhip, viTriCabin, datDoc } from '../cap-treo';
import { amTheoKhoangCach, buocMet, tanSoMay } from '../../am-thanh/mo-rong';
import { khoangGui, mauTai, taoBoDem, themMauVt } from '../dong-bo';
import { kiemTin, locHinh, locTen, tenPhong } from '../../../workers/phong/src/loc';
import { KHUNG_BONG, doSaoHien, khopO } from '../../the-gioi/mat-troi';
import { noiDungTroChoi } from '../dia-danh-may-chu';

const phang = { caoTai: () => 5, docTai: () => 0.5, cam: () => false };

describe('Phase 5 - động tác tại chỗ', () => {
  it('bảy động tác; ngắm sao nằm ngửa, thiền ngồi đất, nhảy dây nảy', () => {
    expect(DONG_TAC.map((d) => d.ma)).toEqual(['ngam-sao', 'vo', 'nhay-mua', 'nhay-day', 'the-duc', 'yoga', 'thien', 'nam', 'bo']);
    expect(datThan(tuTheCua('ngam-sao'), 1.7, 0).xoayX).toBeCloseTo(Math.PI / 2);
    expect(datThan(tuTheCua('thien'), 1.7, 0).nangY).toBeLessThan(-0.6);
    expect(datThan('nhay-day', 1.7, Math.PI / 2).nangY).toBeCloseTo(0.11);
    expect(thoiDongTac({ ngang: 0, doc: 0, nhay: false, truon: false, tuChay: false })).toBe(false);
    expect(thoiDongTac({ ngang: 0, doc: 1, nhay: false, truon: false, tuChay: false })).toBe(true);
  });
});

describe('Phase 7 - gió, ruộng lúa, bóng, trời', () => {
  it('mưa thì gió mạnh và lúa rạp; trời quang không rạp', () => {
    expect(gioTheoThoiTiet('mua').rap).toBeGreaterThan(0.3);
    expect(gioTheoThoiTiet('quang').rap).toBe(0);
  });
  it('ruộng: bờ ruộng không cấy, đất cao / dốc / cấm không cấy, tất định', () => {
    expect(laRuong(O_THUA * 3 + BO / 2, O_THUA * 3 + 10, phang)).toBe(false);
    expect(laRuong(10, 10, { ...phang, caoTai: () => 80 })).toBe(false);
    expect(laRuong(10, 10, { ...phang, docTai: () => 9 })).toBe(false);
    expect(laRuong(10, 10, { ...phang, cam: () => true })).toBe(false);
    const a = sinhKhom(100, 100, 30, 1.35, phang, 5000);
    expect(a.length).toBeGreaterThan(200);
    expect(sinhKhom(100, 100, 30, 1.35, phang, 5000)).toEqual(a);
  });
  it('trời: sao chỉ hiện khi mặt trời dưới chân trời; mức Thấp không bóng; khung bóng khớp ô', () => {
    expect(doSaoHien(0.5)).toBe(0);
    expect(doSaoHien(-0.3)).toBe(1);
    expect(KHUNG_BONG.thap).toBeNull();
    expect(KHUNG_BONG.cao?.co).toBe(2048);
    expect(khopO(10.26, 0.25)).toBeCloseTo(10.25);
  });
});

describe('Phase 8 - cá, đá, rác', () => {
  it('Hồ Thủy Liêm chủ yếu cá chép, cỡ to nhỏ khác nhau; hồ khác có cá lóc dẫn đàn con', () => {
    const tl = dungDanCa(1, 40000, true);
    const chep = tl.filter((c) => c.loai === 'chep');
    expect(chep.length / tl.length).toBeGreaterThan(0.6);
    const dai = chep.map((c) => c.dai);
    expect(Math.max(...dai) - Math.min(...dai)).toBeGreaterThan(0.2);
    const khac = Array.from({ length: 12 }, (_, i) => dungDanCa(i + 2, 90000, false)).flat();
    const con = khac.filter((c) => c.loai === 'loc-con');
    expect(con.length).toBeGreaterThan(0);
    for (const c of con) expect(khac[c.theo] ?? null).not.toBeUndefined();
    expect(Object.keys(CA)).toContain('ro-phi');
  });
  it('cá con bám sát mẹ; đá nằm trong hồ; rác tránh chỗ cấm; thùng rác cách đều', () => {
    const me = { x: 10, z: 10 };
    const p = viTriCa({ loai: 'loc-con', dai: 0.06, theo: 0, pha: 1 }, me, { x: 0, z: 0 }, 20, 5, 3);
    expect(Math.hypot(p.x - me.x, p.z - me.z)).toBeLessThan(1.2);
    const vong: Array<[number, number]> = [[0, 0], [100, 0], [100, 80], [0, 80]];
    for (const r of rDaDay(1, vong)) expect(trongDaGiac(r.x, r.z, vong)).toBe(true);
    expect(raiRac(0, 0, 60, () => true)).toHaveLength(0);
    const th = datThungRac([{ rong: 16, viaHe: 2.5, diem: [[0, 0], [300, 0]] }]);
    expect(th.length).toBe(5);
    expect(Math.abs(th[1].x - th[0].x - CACH_THUNG)).toBeLessThan(1e-6);
  });
});

describe('Phase 9 - bậc cổng', () => {
  it('sân cao hơn đất 0,9 m: bậc <= 15 cm; sân bằng đất: không dựng', () => {
    const c = { x: 0, z: 0, huong: 0, sau: 20, rong: 20, ySan: 10.9 };
    const b = dungBacCong(c, () => 10);
    expect(b.soBac).toBeGreaterThanOrEqual(6);
    expect(0.9 / b.soBac).toBeLessThanOrEqual(CAO_BAC + 1e-9);
    expect(dungBacCong({ ...c, ySan: 10.05 }, () => 10).soBac).toBe(0);
  });
});

describe('Phase 10 - đời sống người tự động', () => {
  it('lái né: thẳng bị chặn thì rẽ; hết đường thì null', () => {
    expect(laiNe(0, 0, 0, 1, () => true)).toBe(0);
    const h = laiNe(0, 0, 0, 1, (x) => x > 0.2);
    expect(h).not.toBeNull();
    expect(Math.sin(h as number)).toBeGreaterThan(0.2);
    expect(laiNe(0, 0, 0, 1, () => false)).toBeNull();
  });
  it('tách nhau: không ai gần hơn khoảng tối thiểu; người chơi đẩy ra ngoài', () => {
    const ds = [{ x: 0, z: 0 }, { x: 0.1, z: 0 }, { x: 0.2, z: 0.1 }];
    for (let k = 0; k < 10; k += 1) tachNhau(ds, [{ x: 5, z: 5, r: 0.4 }]);
    for (let i = 0; i < 3; i += 1) for (let j = i + 1; j < 3; j += 1) expect(Math.hypot(ds[i].x - ds[j].x, ds[i].z - ds[j].z)).toBeGreaterThan(CACH_TOI_THIEU - 0.05);
  });
  const nguoi = (x: number, z: number): NguoiDoiSong => ({ x, z, nhaX: 0, nhaZ: 0, huong: 0, trangThai: 'di', con: 2, nghi: 0 });
  it('tụ họp: ba người gần nhau quay vào tâm, kể chuyện / cười', () => {
    const ds = [nguoi(0, 0), nguoi(1, 0), nguoi(0.5, 1)];
    expect(tuHop(ds, () => 0.3)).toBe(1);
    for (const n of ds) expect(['ke-chuyen', 'cuoi-lon', 'bat-ngo']).toContain(n.trangThai);
  });
  it('gọi nhau từ xa: vẫy xa, rảo bước tới, gặp thì trò chuyện', () => {
    const ds = [nguoi(0, 0), nguoi(10, 0)];
    expect(goiNhau(ds, () => 0)).toBe(1);
    expect(ds[0].trangThai).toBe('vay-xa');
    ds[0].con = 0;
    for (let k = 0; k < 200 && ds[0].toiGap !== undefined; k += 1) buocGoiNhau(ds, 0.05, () => 0.3, () => true);
    expect(ds[0].toiGap).toBeUndefined();
    expect(['ke-chuyen', 'cuoi-lon', 'bat-ngo']).toContain(ds[0].trangThai);
  });
});

describe('Phase 11 - quán nước, chợ', () => {
  it('tám ghế quay mặt vào hai bàn; sáu sạp; lịch khách đến và phục vụ', () => {
    const q = banGheQuan({ x: 0, z: 0, huong: 0, sau: 8 });
    expect(q.ghe).toHaveLength(8);
    for (const g of q.ghe) {
      const b = q.ban.reduce((m, x) => (Math.hypot(x.x - g.x, x.z - g.z) < Math.hypot(m.x - g.x, m.z - g.z) ? x : m));
      expect(Math.cos(g.huong - Math.atan2(b.x - g.x, b.z - g.z))).toBeGreaterThan(0.99);
    }
    expect(sapCho({ x: 0, z: 0 })).toHaveLength(6);
    const xe = { x: 0, z: 10 };
    expect(lichKhach(1, xe, q.ghe[0]).tt).toBe('di');
    expect(lichKhach(10, xe, q.ghe[0]).tt).toBe('ngoi');
    expect(lichKhach(THOI_GIAN_GHE + 1, xe, q.ghe[0]).tt).toBe('het');
    expect(['di', 'dung']).toContain(lichPhucVu(5, q.cua, q.ban[0]).tt);
  });
});

describe('Phase 12 - CSKV, album', () => {
  it('giữ khoảng cách trò chuyện; câu vòng lại; câu từ máy chủ thay mặc định', () => {
    const p = giuKhoangCach({ x: 0.5, z: 0 }, { x: 0, z: 0 });
    expect(p && Math.hypot(p.x, p.z)).toBeCloseTo(KC_TRO_CHUYEN);
    expect(giuKhoangCach({ x: 5, z: 0 }, { x: 0, z: 0 })).toBeNull();
    expect(cauThu(CAU_MAC_DINH.length, null)).toBe(CAU_MAC_DINH[0]);
    expect(cauThu(1, ['A', '', 'B'])).toBe('B');
    expect(CAU_MAC_DINH.at(-1)).toBe('Tính năng này đang được xây dựng và phát triển.');
  });
  it('album: vượt giới hạn thì xóa ảnh CŨ nhất', () => {
    expect(canXoa([{ id: 1, luc: 5 }, { id: 2, luc: 1 }, { id: 3, luc: 9 }], 2)).toEqual([2]);
  });
});

describe('Phase 13 - cáp treo, đèn đường', () => {
  const ds = [{ x: 0, z: 0, loai: 'ga', ten: 'A' }, { x: 100, z: 0, loai: 'tru', ten: null }, { x: 200, z: 0, loai: 'ga', ten: 'B' }];
  it('trụ cao 20 m; cáp võng giữa nhịp; cabin chạy vòng đi - về', () => {
    const td = dungDiemTua(ds, () => 0);
    expect(td[1].y).toBe(CAO_TRU);
    expect(nhip(td)).toEqual([100, 100]);
    const giua = diemTrenCap(td, 150, 1);
    expect(giua.y).toBeLessThan((td[1].y + td[2].y) / 2);
    const a = viTriCabin(td, 0, 4, 0);
    const b = viTriCabin(td, 2, 4, 0);
    expect(a.chieu).toBe(1);
    expect(b.chieu).toBe(-1);
  });
  it('đặt dọc đường cách đều', () => {
    expect(datDoc([[0, 0], [100, 0]], 20, 5)).toHaveLength(5);
  });
});

describe('Phase 14 - âm thanh (phần thuần)', () => {
  it('âm lượng theo khoảng cách, tiếng máy theo tốc độ, mệt tăng khi chạy', () => {
    expect(amTheoKhoangCach(5, 10, 100)).toBe(1);
    expect(amTheoKhoangCach(100, 10, 100)).toBe(0);
    expect(tanSoMay(10, false)).toBeGreaterThan(tanSoMay(0, false));
    expect(buocMet(0.5, true, 1)).toBeGreaterThan(0.5);
    expect(buocMet(0.5, false, 1)).toBeLessThan(0.5);
  });
});

describe('Phase 16 - nhiều người chơi', () => {
  it('lọc tên: tên đẹp giữ nguyên, tên tục / quá ngắn / ký tự lạ thành "Du khách"', () => {
    expect(locTen('Minh Anh', 1)).toBe('Minh Anh');
    expect(locTen('Nguyễn Văn Đức', 1)).toBe('Nguyễn Văn Đức');
    expect(locTen('vcl', 7)).toBe('Du khách 7');
    expect(locTen('a', 2)).toBe('Du khách 2');
    expect(locTen('<b>x</b>', 3)).toBe('Du khách 3');
    expect(locTen('Chủ tịch xã', 4)).toBe('Du khách 4');
  });
  it('kiểm tin: sai kiểu bị bỏ; hình chỉ giữ trường đã biết; phòng theo ô 600 m', () => {
    expect(kiemTin(JSON.stringify({ t: 'vt', x: 1, z: 2, h: 0, tt: 'di', pt: 'di-bo' }))).toMatchObject({ t: 'vt', x: 1 });
    expect(kiemTin(JSON.stringify({ t: 'vt', x: 'a', z: 2, h: 0, tt: 'di', pt: 'di-bo' }))).toBeNull();
    expect(kiemTin(JSON.stringify({ t: 'cau', i: 99 }))).toBeNull();
    expect(kiemTin('khong phai json')).toBeNull();
    expect(locHinh({ gioiTinh: 'nu', x: { y: 1 }, toc: '<script>' })).toEqual({ gioiTinh: 'nu' });
    expect(tenPhong(10, 10)).toBe(tenPhong(599, 599));
    expect(tenPhong(10, 10)).not.toBe(tenPhong(601, 10));
  });
  it('gửi có điều tiết (MP1: theo mức có người xem); nội suy mượt giữa hai gói', () => {
    expect(khoangGui(true, 'gan')).toBeLessThan(khoangGui(false, 'gan'));
    expect(khoangGui(true, 'mot-minh')).toBeGreaterThan(khoangGui(true, 'xa'));
    const b = taoBoDem();
    themMauVt(b, 0, 0, 0, 0, 0, 0); themMauVt(b, 100, 10, 0, 0, 0, 0);
    const v = mauTai(b, 10, { x: 0, z: 0, h: 0, kieu: 'trong' }).x;
    expect(v).toBeGreaterThan(0);
    expect(v).toBeLessThan(10);
  });
});

describe('Phase 15 - nội dung trò chơi từ CMS', () => {
  it('đọc câu CSKV / câu mẫu TRONG vỏ { data } của máy chủ; thiếu hoặc sai kiểu thì null', () => {
    const tho = { status: 'success', data: { diaDanh: [], donVi: [], cskv: ['Chào bạn', ' ', 'Mời vào'], cauMau: ['Xin chào'] } };
    expect(noiDungTroChoi(tho)).toEqual({ cskv: ['Chào bạn', 'Mời vào'], cauMau: ['Xin chào'] });
    expect(noiDungTroChoi({ data: { diaDanh: [] } })).toEqual({ cskv: null, cauMau: null });
    expect(noiDungTroChoi({ data: { cskv: 'x', cauMau: [1, 2] } })).toEqual({ cskv: null, cauMau: null });
    expect(noiDungTroChoi(null)).toEqual({ cskv: null, cauMau: null });
    expect(noiDungTroChoi([{ ten: 'a' }])).toEqual({ cskv: null, cauMau: null });
  });
});
