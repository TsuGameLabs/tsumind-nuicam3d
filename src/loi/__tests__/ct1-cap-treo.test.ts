/**
 * CT1 (30/11/2026) - LÕI chuyến cáp treo + vé: chọn cabin đúng chiều khi lên ở ga, tiến độ / thời gian còn lại, ga chân núi,
 * và các lựa chọn vé theo giá studio (ST8) kể cả lượt về của vé khứ hồi.
 */
import { describe, expect, it } from 'vitest';
import { CAO_GA, CAO_KEP, TOC_CABIN, chonCabinRoiGa, chuConLai, dungDiemTua, gaChanNui, nhip, tienDoCap, viTriCabin } from '../cap-treo';
import { conLuotVeSau, luaChonVe, MA_DICH_VU_VE } from '../ve-cap-treo';
import { dungGoiDichVu, goiDichVuGoc, gopDichVu, nhanSuGoc, type DongGia } from '../gia-dich-vu';

/** Tuyến thử: ga thấp -> ba trụ -> ga cao (như Núi Cấm: ga đầu ở chân núi). */
const DS = [
  { x: 0, z: 0, loai: 'ga', ten: 'Ga Lâm Viên' },
  { x: 0, z: -100, loai: 'tru', ten: null },
  { x: 0, z: -200, loai: 'tru', ten: null },
  { x: 0, z: -300, loai: 'tru', ten: null },
  { x: 0, z: -400, loai: 'ga', ten: 'Ga Ông Bướm' },
];
const CAO = (_x: number, z: number) => -z * 0.5; // càng xa ga đầu càng cao
const td = dungDiemTua(DS, CAO);
const ga = td.filter((q) => q.loai === 'ga');
const TONG = nhip(td).reduce((a, b) => a + b, 0);

describe('CT1 - chuyến cáp treo (lõi)', () => {
  it('ga chân núi là ga THẤP hơn; hợp đồng mô hình: sàn cabin = cáp - CAO_KEP', () => {
    expect(gaChanNui(ga)).toBe(0);
    expect(gaChanNui([...ga].reverse())).toBe(1);
    expect(ga[0].y).toBeCloseTo(CAO(0, 0) + CAO_GA, 6);
    // Sàn cabin khi kẹp ở ga: đúng cao độ sàn lên cabin của nhà ga (CAO_GA - CAO_KEP) - khách bước NGANG vào.
    expect(CAO_GA - CAO_KEP).toBeCloseTo(3.1, 6);
  });

  it('chọn cabin: đúng chiều và vừa rời ga - không lên cabin sắp tới ga đích', () => {
    const ds = [
      { chieu: 1 as const, s: TONG - 30 }, // sắp tới ga đích: không chọn
      { chieu: -1 as const, s: 40 }, // chiều về
      { chieu: 1 as const, s: 25 }, // vừa rời ga đầu: chọn khi đi từ ga đầu
      { chieu: -1 as const, s: TONG - 15 }, // vừa rời ga cuối: chọn khi đi từ ga cuối
    ];
    expect(chonCabinRoiGa(ds, true, TONG)).toBe(2);
    expect(chonCabinRoiGa(ds, false, TONG)).toBe(3);
    expect(chonCabinRoiGa([{ chieu: 1, s: 10 }], false, TONG)).toBeNull();
    expect(chonCabinRoiGa([], true, TONG)).toBeNull();
  });

  it('cabin đã chọn ở ga đầu đi được gần hết tuyến rồi mới tới ga đích', () => {
    const t0 = 0;
    const ds = Array.from({ length: 18 }, (_x, k) => viTriCabin(td, k, 18, t0));
    const k = chonCabinRoiGa(ds, true, TONG);
    expect(k).not.toBeNull();
    const dau = viTriCabin(td, k as number, 18, t0);
    expect(dau.chieu).toBe(1);
    // Còn lại gần hết tuyến (một khoảng cabin = TONG * 2 / 18).
    expect(TONG - dau.s).toBeGreaterThan(TONG - (2 * TONG) / 18 - 1);
    // Sau khi chạy hết quãng còn lại thì cabin đó ở sát ga cuối.
    const cuoi = viTriCabin(td, k as number, 18, t0 + (TONG - dau.s) / TOC_CABIN);
    expect(Math.hypot(cuoi.x - ga[1].x, cuoi.z - ga[1].z)).toBeLessThan(10);
  });

  it('tiến độ: 0 lúc rời ga, 1 lúc tới ga đích, cả hai chiều; thời gian còn lại theo TOC_CABIN', () => {
    expect(tienDoCap(0, TONG, 1).phan).toBe(0);
    expect(tienDoCap(TONG, TONG, 1).phan).toBe(1);
    expect(tienDoCap(TONG, TONG, -1).phan).toBe(0);
    expect(tienDoCap(0, TONG, -1).phan).toBe(1);
    expect(tienDoCap(TONG / 2, TONG, 1).giay).toBeCloseTo(TONG / 2 / TOC_CABIN, 6);
    expect(tienDoCap(TONG / 2, TONG, -1).giay).toBeCloseTo(TONG / 2 / TOC_CABIN, 6);
    // Ngoài khoảng (sai số dữ liệu) vẫn kẹp 0..1, không ra số âm.
    expect(tienDoCap(-50, TONG, 1).phan).toBe(0);
    expect(tienDoCap(TONG + 50, TONG, 1)).toEqual({ phan: 1, giay: 0 });
  });

  it('chữ thời gian còn lại: phút + giây', () => {
    expect(chuConLai(45)).toBe('45 giây');
    expect(chuConLai(440)).toBe('7 phút 20 giây');
    expect(chuConLai(-3)).toBe('0 giây');
  });
});

describe('CT1 - vé cáp treo', () => {
  const goiGoc = goiDichVuGoc('2026-11-30');

  it('ga chân núi: hai lựa chọn Một chiều / Khứ hồi với giá niêm yết của studio', () => {
    const ds = luaChonVe('chan', false, goiGoc);
    expect(ds.map((c) => c.loai)).toEqual(['len-mot-chieu', 'len-khu-hoi']);
    expect(ds.map((c) => c.ma)).toEqual([MA_DICH_VU_VE['len-mot-chieu'], MA_DICH_VU_VE['len-khu-hoi']]);
    expect(ds.map((c) => c.nhan)).toEqual(['Một chiều 270.000đ', 'Khứ hồi 360.000đ']);
    // Chưa có dòng giá ở D1 -> giá THAM KHẢO trong mã, ghi rõ là tham khảo (mục 2.2 kế hoạch).
    expect(ds[0].chuGia).toBe('Giá niêm yết tham khảo (chưa cập nhật ngày áp dụng).');
    expect(ds.map((c) => c.khuHoi)).toEqual([false, true]);
  });

  it('ga trên núi: "Cáp treo xuống núi"; đang giữ lượt về khứ hồi thì thêm lựa chọn không mất thêm tiền', () => {
    const ds = luaChonVe('nui', false, goiGoc);
    expect(ds.map((c) => c.loai)).toEqual(['xuong']);
    expect(ds[0].nhan).toBe('Cáp treo xuống núi 170.000đ');
    const co = luaChonVe('nui', true, goiGoc);
    expect(co.map((c) => c.loai)).toEqual(['luot-ve', 'xuong']);
    expect(co[0].gia).toBeNull();
    expect(co[0].giaChu).toBe('Đã thanh toán');
  });

  it('giá + ngày áp dụng của studio đè lên giá tham khảo và vào đúng dòng ghi chú thời điểm', () => {
    const dong: DongGia[] = [
      { id: 1, dichVu: 'cap-treo-len-mot-chieu', gia: 300_000, ngayApDung: '2026-11-01', ghiChu: 'Theo thông báo của khu du lịch.', huy: 0 },
      { id: 2, dichVu: 'cap-treo-len-mot-chieu', gia: 320_000, ngayApDung: '2027-01-01', ghiChu: null, huy: 0 }, // sắp áp dụng: KHÔNG lộ
    ];
    const goi = dungGoiDichVu(gopDichVu([]), dong, nhanSuGoc(), '2026-11-30');
    const ds = luaChonVe('chan', false, goi);
    expect(ds[0].gia).toBe(300_000);
    expect(ds[0].nhan).toBe('Một chiều 300.000đ');
    expect(ds[0].chuGia).toBe('Giá niêm yết tham khảo tại ngày 01/11/2026. Theo thông báo của khu du lịch.');
    // Vé khứ hồi chưa đặt giá -> vẫn giá tham khảo trong mã.
    expect(ds[1].gia).toBe(360_000);
  });

  it('studio ẩn mục: nút vẫn có, không có giá (vẫn đi được - trò chơi không thu tiền)', () => {
    const an = gopDichVu([]).map((d) => (d.ma === 'cap-treo-xuong' ? { ...d, hienThi: false } : d));
    const goi = dungGoiDichVu(an, [], nhanSuGoc(), '2026-11-30');
    const ds = luaChonVe('nui', false, goi);
    expect(ds[0].gia).toBeNull();
    expect(ds[0].nhan).toBe('Cáp treo xuống núi');
    expect(ds[0].chuGia).toBe('');
    // Không có gói (ngoại tuyến hẳn, chưa nạp xong) cũng không ném lỗi.
    expect(luaChonVe('chan', false, null).map((c) => c.gia)).toEqual([null, null]);
  });

  it('lượt về: vé khứ hồi giữ lượt về, đi lượt về là hết, vé một chiều / xuống núi không đổi', () => {
    expect(conLuotVeSau('len-khu-hoi', false)).toBe(true);
    expect(conLuotVeSau('luot-ve', true)).toBe(false);
    expect(conLuotVeSau('len-mot-chieu', false)).toBe(false);
    expect(conLuotVeSau('xuong', true)).toBe(true);
  });
});
