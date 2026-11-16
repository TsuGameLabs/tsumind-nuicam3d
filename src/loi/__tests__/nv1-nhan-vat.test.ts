/** NV1 (16/11/2026): nội y lớp nền, khoảng cách hai chân, hồ sơ công khai, bảng "Người đang chơi", lọc ở phòng chơi. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  KHOANG_CHAN_MAC_DINH, banKinhMatCa, chanToiThieu, chonMatNoiY, doiMoiChan, dungTrenHaiChan, khoangChanDich, manhNoiYHien, matThuocNoiY,
} from '../noi-y';
import { MAC_DINH_V2, NHAN_AO, NHAN_QUAN, chuanHoaV2, docMaChiaSe, maChiaSe } from '../nhan-vat-v2';
import { ngauNhienNv } from '../nhan-vat-modal';
import { luoiHien } from '../nhan-vat-that';
import {
  KHOA_HO_SO_CK, type NguoiTrongBang, chuKhoangCach, datDanhMucLoaiHinh, diemBayToi, docHoSoCk, docTuoi, dongNguoiDangChoi, dsLoaiHinh, luuHoSoCk, nhanLoaiHinh,
} from '../ho-so-cong-khai';
import { LOAI_HINH_NGUOI_CHOI_GOC } from '../tai-san';
import { kiemTin, locHoSo, locQue } from '../../../workers/phong/src/loc';

const khoGia = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };

describe('NV1 (a) nội y lớp nền', () => {
  it('chỉ hiện khi bỏ lớp ngoài; nam không có áo ngực', () => {
    expect(manhNoiYHien({ gioiTinh: 'nam', ao: 'theo-bo', quan: 'theo-bo' })).toEqual([]);
    expect(manhNoiYHien({ gioiTinh: 'nam', ao: 'khong', quan: 'khong' })).toEqual(['quan-lot']);
    expect(manhNoiYHien({ gioiTinh: 'nu', ao: 'khong', quan: 'dai' })).toEqual(['ao-nguc']);
    expect(manhNoiYHien({ gioiTinh: 'nu', ao: 'khong', quan: 'khong' })).toEqual(['quan-lot', 'ao-nguc']);
  });
  it('"Không áo / quần ngoài" bỏ lưới lớp ngoài; bộ toàn thân thì bị ép về theo bộ (không lộ)', () => {
    const h = chuanHoaV2({ ...MAC_DINH_V2, ao: 'khong', quan: 'khong' });
    const { bat } = luoiHien(h);
    expect([...bat].some((t) => t.startsWith('ao-') || t.startsWith('quan') || t === 'xa-rong')).toBe(false);
    expect(bat.has('than')).toBe(true);
    const aoDai = chuanHoaV2({ ...MAC_DINH_V2, gioiTinh: 'nu', trangPhuc: 'ao-dai', ao: 'khong', quan: 'khong' });
    expect([aoDai.ao, aoDai.quan]).toEqual(['theo-bo', 'theo-bo']);
    expect(NHAN_AO.khong).toBeTruthy();
    expect(NHAN_QUAN.khong).toBeTruthy();
  });
  it('ngẫu nhiên không bao giờ ra "Không ... ngoài"', () => {
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 400; i += 1) {
      const h = ngauNhienNv({ ...MAC_DINH_V2, gioiTinh: i % 2 ? 'nu' : 'nam' }, new Set(), r);
      expect(h.ao).not.toBe('khong');
      expect(h.quan).not.toBe('khong');
    }
  });
  const moc = { hang: 0.8, co: 1.35 }; // L = 0,55 m
  it('quần lót: chỉ xương hông / đùi, đúng dải độ cao; cánh tay không bao giờ lọt vào', () => {
    expect(matThuocNoiY('quan-lot', 'nam', 0.8, ['pelvis', 'thigh_l', 'thigh_l'], moc)).toBe(true);
    expect(matThuocNoiY('quan-lot', 'nam', 0.62, ['thigh_l', 'thigh_l', 'thigh_l'], moc)).toBe(false); // giữa đùi
    expect(matThuocNoiY('quan-lot', 'nam', 0.8, ['hand_l', 'thigh_l', 'thigh_l'], moc)).toBe(false);
    // Bikini nữ cắt cao hơn quần đùi nam ở đùi.
    expect(matThuocNoiY('quan-lot', 'nam', 0.75, ['thigh_r', 'thigh_r', 'thigh_r'], moc)).toBe(true);
    expect(matThuocNoiY('quan-lot', 'nu', 0.75, ['thigh_r', 'thigh_r', 'thigh_r'], moc)).toBe(false);
    expect(matThuocNoiY('quan-lot', 'nu', 0.85, ['pelvis', 'pelvis', 'spine_01'], moc)).toBe(true);
    expect(matThuocNoiY('quan-lot', 'nu', 1.0, ['spine_01', 'spine_01', 'spine_01'], moc)).toBe(false); // trên cạp
  });
  it('áo ngực ngắn: dải ngực, không vai / tay / bụng', () => {
    expect(matThuocNoiY('ao-nguc', 'nu', 1.2, ['spine_03', 'spine_03', 'spine_02'], moc)).toBe(true);
    expect(matThuocNoiY('ao-nguc', 'nu', 1.2, ['upperarm_l', 'spine_03', 'spine_03'], moc)).toBe(false);
    expect(matThuocNoiY('ao-nguc', 'nu', 1.0, ['spine_02', 'spine_02', 'spine_02'], moc)).toBe(false);
    expect(matThuocNoiY('ao-nguc', 'nu', 1.32, ['spine_03', 'spine_03', 'spine_03'], moc)).toBe(false);
  });
  it('chonMatNoiY: lưới có / không chỉ số', () => {
    const y = [0.8, 0.81, 0.82, 1.6, 1.6, 1.6];
    const x = ['pelvis', 'pelvis', 'pelvis', 'head', 'head', 'head'];
    expect(chonMatNoiY('quan-lot', 'nam', y, x, null, moc)).toEqual([0, 1, 2]);
    expect(chonMatNoiY('quan-lot', 'nam', y, x, [3, 4, 5, 2, 1, 0], moc)).toEqual([2, 1, 0]);
  });
});

describe('NV1 (b) khoảng cách hai chân', () => {
  it('bán kính mắt cá = nửa bề ngang dải đỉnh; ít đỉnh -> mặc định', () => {
    expect(banKinhMatCa([0.1, 0.14, 0.12, 0.17])).toBeCloseTo(0.035);
    expect(banKinhMatCa([0.1])).toBe(0.04);
  });
  it('0 = mắt cá chạm nhau; mặc định HẸP hơn dáng đứng cũ; tăng đơn điệu', () => {
    const r = 0.035;
    const dung = 0.2;
    expect(khoangChanDich(0, r, dung)).toBeCloseTo(chanToiThieu(r));
    expect(chanToiThieu(r)).toBeCloseTo(0.074);
    expect(khoangChanDich(KHOANG_CHAN_MAC_DINH, r, dung)).toBeLessThan(dung);
    expect(khoangChanDich(1, r, dung)).toBeGreaterThan(dung);
    expect(khoangChanDich(0.6, r, dung)).toBeGreaterThan(khoangChanDich(0.4, r, dung));
    expect(khoangChanDich(Number.NaN, r, dung)).toBeCloseTo(khoangChanDich(KHOANG_CHAN_MAC_DINH, r, dung));
    // Dáng đứng cũ đã sát (tệp lạ): khoảng vẫn mở được 5 cm.
    expect(khoangChanDich(1, r, 0.05)).toBeCloseTo(chanToiThieu(r) + 0.05);
  });
  it('mỗi khung: dời cả dáng (dich - dung), không bao giờ cho mắt cá chồng nhau', () => {
    const r = 0.035;
    expect(doiMoiChan(0.2, 0.2, 0.14, r)).toBeCloseTo(-0.03);
    // Bước đi đang khép (0,1) mà dời thêm -0,06 thì chạm: kẹp ở mức tối thiểu.
    const s = doiMoiChan(0.1, 0.2, 0.14, r);
    expect(0.1 + 2 * s).toBeCloseTo(chanToiThieu(r));
    expect(doiMoiChan(0.2, 0.2, 0.2, r)).toBe(0);
  });
  it('hồ sơ: lưu 2 chữ số 0..1, hồ sơ cũ -> mặc định, đi qua mã chia sẻ', () => {
    expect(chuanHoaV2({}).khoangChan).toBe(KHOANG_CHAN_MAC_DINH);
    expect(chuanHoaV2({ khoangChan: 1.7 }).khoangChan).toBe(1);
    expect(chuanHoaV2({ khoangChan: -1 }).khoangChan).toBe(0);
    expect(chuanHoaV2({ khoangChan: 0.333 }).khoangChan).toBe(0.33);
    expect(docMaChiaSe(maChiaSe(chuanHoaV2({ khoangChan: 0.12 })))?.khoangChan).toBe(0.12);
  });
  it('chỉ chỉnh khi đứng / đi trên hai chân', () => {
    for (const tt of ['dung', 'di', 'chay', 'voi']) expect(dungTrenHaiChan(tt)).toBe(true);
    for (const tt of ['boi', 'ngoi', 'nam', 'bo', 'truon', 'treo-du', 'yoga', 'thien', 'bay']) expect(dungTrenHaiChan(tt)).toBe(false);
  });
});

describe('NV1 (c) hồ sơ công khai', () => {
  it('tuổi 6-90, loại hình theo danh mục, quê <= 40 ký tự + lọc từ ngữ', () => {
    expect(locHoSo({ tuoi: 5 })).toBeUndefined();
    expect(locHoSo({ tuoi: 91 })).toBeUndefined();
    expect(locHoSo({ tuoi: 6, loai: 'khach-hanh-huong', que: '  An   Giang ' })).toEqual({ tuoi: 6, loai: 'khach-hanh-huong', que: 'An Giang' });
    expect(locHoSo({ loai: 'hacker' })).toBeUndefined();
    expect(locHoSo({ tuoi: '30' })).toBeUndefined();
    expect(locHoSo('x')).toBeUndefined();
    expect(locQue('Tri Tôn, An Giang')).toBe('Tri Tôn, An Giang');
    expect(locQue('x'.repeat(41))).toBe('');
    expect(locQue('<script>')).toBe('');
    expect(locQue('Xã vcl')).toBe('');
    expect(locQue('ubnd xa')).toBe('');
    expect(locQue('Long Xuyên')).toBe('Long Xuyên');
  });
  it('danh mục loại hình: MỘT nguồn với ST9, nhãn studio đè, mã lạ bỏ qua', () => {
    expect(Object.keys(LOAI_HINH_NGUOI_CHOI_GOC)).toEqual(dsLoaiHinh().map(([m]) => m));
    datDanhMucLoaiHinh({ 'loai-hinh-nguoi-choi': { 'nguoi-dan': 'Người dân Núi Cấm', la: 'X' } });
    expect(nhanLoaiHinh('nguoi-dan')).toBe('Người dân Núi Cấm');
    expect(nhanLoaiHinh('khac')).toBe('Khác');
    datDanhMucLoaiHinh(null);
    expect(nhanLoaiHinh('nguoi-dan')).toBe('Người dân địa phương');
    expect(nhanLoaiHinh(undefined)).toBe('');
  });
  it('lưu / đọc trên thiết bị, ô tuổi trống / sai = không khai', () => {
    const kho = khoGia();
    expect(docHoSoCk(kho)).toEqual({});
    luuHoSoCk(kho, { tuoi: 40, que: 'Cần Thơ' });
    expect(docHoSoCk(kho)).toEqual({ tuoi: 40, que: 'Cần Thơ' });
    kho.setItem(KHOA_HO_SO_CK, '{hỏng');
    expect(docHoSoCk(kho)).toEqual({});
    expect(docTuoi('')).toBeUndefined();
    expect(docTuoi('12')).toBe(12);
    expect(docTuoi('12.5')).toBeUndefined();
    expect(docTuoi('100')).toBeUndefined();
  });
  it('hồ sơ KHÔNG nằm trong mã chia sẻ nhân vật', () => {
    const ma = maChiaSe(chuanHoaV2({ ...MAC_DINH_V2, tuoi: 30, que: 'Tịnh Biên' } as never));
    const than = JSON.parse(Buffer.from(ma.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    expect(than.tuoi).toBeUndefined();
    expect(than.que).toBeUndefined();
  });
});

describe('NV1 (d) bảng "Người đang chơi" + phòng', () => {
  const ds: NguoiTrongBang[] = [
    { id: 1, ten: 'Tôi', hinh: {}, x: 0, z: 0 },
    { id: 2, ten: 'Lan', hinh: { gioiTinh: 'nu' }, x: 30, z: 40, hs: { tuoi: 20, loai: 'hoc-sinh-sinh-vien' } },
    { id: 3, ten: 'Bình', hinh: { gioiTinh: 'nam' }, x: 3, z: 4 },
    { id: 4, ten: 'Mới vào', hinh: {}, x: Number.NaN, z: Number.NaN },
  ];
  it('gần trước, không có chính mình, người chưa có vị trí xuống cuối', () => {
    const d = dongNguoiDangChoi(ds, { x: 0, z: 0 }, 1);
    expect(d.map((x) => x.id)).toEqual([3, 2, 4]);
    expect(d[1]).toMatchObject({ gioi: 'Nữ', tuoi: '20', loai: 'Học sinh - sinh viên', chuXa: '50 m', biet: true });
    expect(d[2]).toMatchObject({ chuXa: '?', biet: false });
    expect(Object.keys(d[0])).not.toContain('ma');
  });
  it('khoảng cách gọn, điểm bay tới không đè lên người', () => {
    expect(chuKhoangCach(12.4)).toBe('12 m');
    expect(chuKhoangCach(1234)).toBe('1,2 km');
    expect(chuKhoangCach(25_000)).toBe('25 km');
    const p = diemBayToi({ x: 100, z: 0 }, { x: 0, z: 0 });
    expect(p).toEqual({ x: 3, z: 0 });
    expect(diemBayToi({ x: 0, z: 0 }, { x: 0, z: 0 })).toEqual({ x: 3, z: 0 });
  });
  it('phòng nhận hồ sơ ở chào / hinh, lọc lại, tin quá cỡ bị bỏ', () => {
    const chao = kiemTin(JSON.stringify({ t: 'chao', ten: 'Lan', hinh: {}, hs: { tuoi: 20, loai: 'khac', que: 'An Giang', ip: '1.2.3.4' } }));
    expect(chao).toMatchObject({ t: 'chao', hs: { tuoi: 20, loai: 'khac', que: 'An Giang' } });
    expect((chao as unknown as { hs: Record<string, unknown> }).hs.ip).toBeUndefined();
    const hinh = kiemTin(JSON.stringify({ t: 'hinh', hinh: {}, hs: { tuoi: 3 } }));
    expect(hinh).toEqual({ t: 'hinh', hinh: {} });
    expect(kiemTin(JSON.stringify({ t: 'chao', ten: 'x', hinh: {}, rac: 'x'.repeat(3800) }))).toBeNull();
  });
  it('máy chủ phòng phát hồ sơ ở vao / chao-mung / hinh, không phát mã thiết bị', () => {
    const src = readFileSync('workers/phong/src/index.ts', 'utf8');
    expect(src.match(/\.\.\.\((?:the|t)\.hs \? \{ hs: (?:the|t)\.hs \} : \{\}\)/g)?.length).toBe(3);
    expect(src).not.toMatch(/hs: \{[^}]*tb/);
  });
});
