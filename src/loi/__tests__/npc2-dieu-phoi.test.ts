/**
 * NPC2 (18/11/2026) - ĐỘI NPC DỊCH VỤ: lõi thuần `dieu-phoi-su-co.ts` (hàng đợi theo ưu tiên, giới hạn nhân sự, ước chờ, câu
 * trạng thái của modal, biển cảnh báo hai đầu, đèn xoay / còi, tuần tra) + `duong-do-thi.ts` (đồ thị đường, A* theo mét đường,
 * làn PHẢI, điểm vào xã). Kế hoạch 11/11 mục 5 dòng NPC2.
 */
import { describe, expect, it } from 'vitest';
import {
  CAC_LOAI_SU_CO, GIAY_PHA, KHOANG_BIEN, NGHE_CHINH, NGHE_KEM, NHAN_CHON, NHAN_SU_CO, PHUT_SUA, TOC_XE_DICH_VU, UU_TIEN,
  bienCanhBao, buocDoi, cauTrangThai, coiDichVu, daSua, denXoay, dieuPhoi, doiCuaSuCo, donViNghe, duNghe, dungDoi, giaySua,
  giayToi, hieuQuaChon, laTuanTra, mocSanSang, ngheCan, nhanDuoc, nhanNghe, quangVongTuan, sapHangDoi, uocCho,
  type DoiDichVu, type LoaiSuCo, type SuCo,
} from '../dieu-phoi-su-co';
import {
  CHIA_CANH, GOM_DINH, daiTuyenXe, diemCuaTuyen, diemVaoXa, dinhGan, dungDoThiDuong, lanPhai, timTuyenDuong, vongTuanTra,
  type TuyenDuongDT,
} from '../duong-do-thi';
import { diemTrenTuyen } from '../tuyen-duong';
import { NGHE_DICH_VU, nhanSuGoc } from '../gia-dich-vu';
import { lechLan } from '../giao-thong';
import { TU_DIEN_EN } from '../tu-dien-en';
import type { RanhGioi } from '../ranh-gioi';

const su = (ma: string, loai: LoaiSuCo, x = 0, z = 0, luc = 0, noi: string | null = null): SuCo => ({ ma, loai, x, z, luc, noi });
const cho0 = () => ({ x: 0, z: 0 });

describe('NPC2 - bảng nghề + hàng đợi theo ưu tiên', () => {
  it('mọi loại sự cố có nghề, ưu tiên, thời gian sửa, nhãn; nghề đều có trong bảng ST8', () => {
    const maNghe = new Set(NGHE_DICH_VU.map((n) => n.ma));
    for (const l of CAC_LOAI_SU_CO) {
      expect(ngheCan(l).length, l).toBeGreaterThan(0);
      for (const n of ngheCan(l)) expect(maNghe, `${l}: ${n}`).toContain(n);
      expect(maNghe).toContain(NGHE_CHINH[l]);
      expect(UU_TIEN[l]).toBeGreaterThan(0);
      expect(PHUT_SUA[l]).toBeGreaterThan(0);
      expect(NHAN_SU_CO[l].length).toBeGreaterThan(0);
    }
    // Va chạm giao thông gấp nhất, thùng rác đổ nhẹ nhất.
    expect(Math.min(...CAC_LOAI_SU_CO.map((l) => UU_TIEN[l]))).toBe(UU_TIEN['va-cham']);
    expect(new Set(CAC_LOAI_SU_CO).size).toBe(CAC_LOAI_SU_CO.length);
    expect(Math.max(...CAC_LOAI_SU_CO.map((l) => UU_TIEN[l]))).toBe(UU_TIEN['thung-rac']);
  });
  it('hàng đợi: ưu tiên nhỏ trước, cùng ưu tiên thì báo trước đi trước; sự cố hủy bị loại', () => {
    const ds = [su('c', 'thung-rac', 0, 0, 10), su('b', 'cot-dien', 0, 0, 50), su('a', 'va-cham', 0, 0, 90), su('d', 'cot-dien', 0, 0, 20)];
    expect(sapHangDoi(ds).map((s) => s.ma)).toEqual(['a', 'd', 'b', 'c']);
    expect(sapHangDoi([...ds, { ...su('e', 'va-cham'), huy: true }]).some((s) => s.ma === 'e')).toBe(false);
    expect(sapHangDoi([...ds, { ...su('f', 'va-cham'), xong: true }]).some((s) => s.ma === 'f')).toBe(false);
  });
  it('bảng đội theo nhân sự studio: nghề 0 người KHÔNG có đội, số người giữ nguyên', () => {
    const doi = dungDoi(nhanSuGoc());
    expect(doi.map((d) => d.nghe)).toEqual(NGHE_DICH_VU.map((n) => n.ma));
    expect(doi.find((d) => d.nghe === 'tho-dien')?.so).toBe(2);
    expect(doi.every((d) => d.pha === 'ranh' && d.viec === null && !d.trongXa)).toBe(true);
    const it0 = dungDoi({ ...nhanSuGoc(), 'tho-dien': 0, csgt: 0 });
    expect(it0.some((d) => d.nghe === 'tho-dien')).toBe(false);
    expect(it0.some((d) => d.nghe === 'csgt')).toBe(false);
    expect(nhanNghe('tho-dien')).toBe('Thợ điện');
    expect(donViNghe('csgt')).toBe('xe');
    expect(nhanNghe('nghe-la')).toBe('nghe-la');
  });
  it('đội chỉ nhận sự cố ĐÚNG nghề của mình', () => {
    const doi = dungDoi(nhanSuGoc());
    const dien = doi.find((d) => d.nghe === 'tho-dien')!;
    expect(nhanDuoc(dien, 'cot-dien')).toBe(true);
    expect(nhanDuoc(dien, 'cot-den')).toBe(true);
    expect(nhanDuoc(dien, 'ong-nuoc')).toBe(false);
    expect(nhanDuoc(doi.find((d) => d.nghe === 'csgt')!, 'va-cham')).toBe(true);
    // Nghề ĐI KÈM (kỹ sư điện) không nhận việc riêng, nhưng thiếu nó thì sự cố cột điện chưa làm được.
    expect(nhanDuoc(doi.find((d) => d.nghe === 'ky-su-dien')!, 'cot-dien')).toBe(false);
    expect(NGHE_KEM['cot-dien']).toBe('ky-su-dien');
    expect(duNghe(doi, 'cot-dien')).toBe(true);
    expect(duNghe(dungDoi({ ...nhanSuGoc(), 'ky-su-dien': 0 }), 'cot-dien')).toBe(false);
    expect(duNghe(dungDoi({ ...nhanSuGoc(), 'ky-su-dien': 0 }), 'cot-den')).toBe(true);
  });
});

describe('NPC2 - điều phối: giới hạn nhân sự thật', () => {
  it('đội rảnh nhận việc đầu hàng đợi của nghề mình; mỗi sự cố chỉ MỘT đội', () => {
    const doi = dungDoi(nhanSuGoc());
    const ds = [su('t1', 'thung-rac', 10, 0, 5), su('d1', 'cot-dien', 20, 0, 10)];
    const kq = dieuPhoi(doi, ds, 100, cho0);
    expect(kq.gan).toContainEqual({ doi: 'doi-tho-dien', suCo: 'd1' });
    expect(kq.gan).toContainEqual({ doi: 'doi-cong-nhan', suCo: 't1' });
    // Một sự cố chỉ MỘT đội nhận (nghề đi kèm đi theo, không nhận riêng).
    expect(kq.gan.filter((g) => g.suCo === 'd1')).toHaveLength(1);
    expect(kq.doi.filter((d) => d.viec === 'd1')).toHaveLength(1);
    expect(kq.doi.find((d) => d.ma === 'doi-tho-dien')?.pha).toBe('toi');
  });
  it('cùng ưu tiên thì nhận sự cố GẦN đội nhất', () => {
    const doi = dungDoi({ ...nhanSuGoc(), 'tho-dien': 1 });
    const ds = [su('xa', 'cot-den', 500, 0, 1), su('gan', 'cot-den', 30, 0, 2)];
    const kq = dieuPhoi(doi, ds, 10, () => ({ x: 0, z: 0 }));
    expect(kq.gan.find((g) => g.doi === 'doi-tho-dien')?.suCo).toBe('gan');
  });
  it('đội đang bận KHÔNG nhận thêm - sự cố thứ hai nằm hàng đợi', () => {
    const doi = dungDoi({ ...nhanSuGoc(), 'tho-dien': 2 });
    const ds = [su('a', 'cot-dien', 10, 0, 1), su('b', 'cot-dien', 20, 0, 2)];
    const b1 = dieuPhoi(doi, ds, 0, cho0);
    expect(b1.gan.filter((g) => g.doi === 'doi-tho-dien')).toHaveLength(1);
    const b2 = dieuPhoi(b1.doi, ds, 5, cho0);
    expect(b2.gan.some((g) => g.doi === 'doi-tho-dien')).toBe(false);
    expect(b2.doi.find((d) => d.ma === 'doi-tho-dien')?.viec).toBe('a');
  });
  it('"Báo công ty điện lực" (đơn vị ngoài xã): chưa tới giờ `sanSang` thì chưa điều phối', () => {
    const doi = dungDoi(nhanSuGoc());
    const bay = 1000;
    const ngoai: SuCo = { ...su('p', 'cot-dien', 10, 0, bay), sanSang: mocSanSang(bay, true) };
    expect(ngoai.sanSang!).toBeGreaterThan(bay);
    expect(dieuPhoi(doi, [ngoai], bay, cho0).gan).toEqual([]);
    expect(dieuPhoi(doi, [ngoai], ngoai.sanSang! + 1, cho0).gan.some((g) => g.suCo === 'p')).toBe(true);
    // Gọi thợ của xã thì đi ngay.
    expect(mocSanSang(bay, false)).toBe(bay);
    expect(dieuPhoi(doi, [{ ...su('q', 'cot-dien', 10, 0, bay), sanSang: mocSanSang(bay, false) }], bay, cho0).gan.some((g) => g.suCo === 'q')).toBe(true);
  });
  it('nghề không có người thì sự cố đó không ai nhận (nằm hàng đợi)', () => {
    const doi = dungDoi({ ...nhanSuGoc(), 'tho-nuoc': 0 });
    const kq = dieuPhoi(doi, [su('n', 'ong-nuoc', 5, 0, 1)], 0, cho0);
    expect(kq.gan).toEqual([]);
    // Thiếu nghề ĐI KÈM: thợ điện có người nhưng không có kỹ sư điện -> sự cố cột điện vẫn nằm hàng đợi.
    const thieuKem = dieuPhoi(dungDoi({ ...nhanSuGoc(), 'ky-su-dien': 0 }), [su('k', 'cot-dien', 5, 0, 1)], 0, cho0);
    expect(thieuKem.gan).toEqual([]);
  });
});

describe('NPC2 - các pha của một đội', () => {
  const o = (conViec = false, loai: LoaiSuCo = 'cot-dien') => ({ loai, metToi: 450, metVe: 450, conViec });
  const doi = (pha: DoiDichVu['pha'], tuLuc = 0): DoiDichVu => ({ ma: 'd', nghe: 'tho-dien', so: 2, pha, viec: 'a', tuLuc, trongXa: pha !== 'ranh' });
  it('toi -> dat-bien -> sua -> don, thời gian tới nơi theo quãng đường', () => {
    const t = giayToi(450);
    expect(t).toBeCloseTo(450 / TOC_XE_DICH_VU, 5);
    expect(buocDoi(doi('toi'), t - 1, o()).pha).toBe('toi');
    expect(buocDoi(doi('toi'), t + 1, o()).pha).toBe('dat-bien');
    expect(buocDoi(doi('dat-bien'), GIAY_PHA['dat-bien'] - 1, o()).pha).toBe('dat-bien');
    expect(buocDoi(doi('dat-bien'), GIAY_PHA['dat-bien'] + 1, o()).pha).toBe('sua');
    expect(buocDoi(doi('sua'), giaySua('cot-dien') - 1, o()).pha).toBe('sua');
    expect(buocDoi(doi('sua'), giaySua('cot-dien') + 1, o()).pha).toBe('don');
    expect(giayToi(1)).toBe(4); // quãng rất ngắn vẫn mất vài giây
  });
  it('xong việc: CÒN việc thì ở lại xã (ranh), HẾT việc mới chạy ra ranh giới (ve)', () => {
    const conViec = buocDoi(doi('don'), GIAY_PHA.don + 1, o(true));
    expect(conViec.pha).toBe('ranh');
    expect(conViec.viec).toBe(null);
    expect(conViec.trongXa).toBe(true);
    const hetViec = buocDoi(doi('don'), GIAY_PHA.don + 1, o(false));
    expect(hetViec.pha).toBe('ve');
    const raRoi = buocDoi({ ...hetViec, tuLuc: 0 }, giayToi(450) + 1, o(false));
    expect(raRoi.pha).toBe('ranh');
    expect(raRoi.trongXa).toBe(false);
  });
  it('sự cố đang được sửa thì chưa xong; qua pha don là xong', () => {
    const d = (pha: DoiDichVu['pha']): DoiDichVu[] => [{ ma: 'd', nghe: 'tho-dien', so: 2, pha, viec: 'a', tuLuc: 0, trongXa: true }];
    for (const pha of ['toi', 'dat-bien', 'sua'] as const) expect(daSua(d(pha), 'a'), pha).toBe(false);
    expect(daSua(d('don'), 'a')).toBe(true);
    expect(daSua([], 'a')).toBe(true);
    expect(doiCuaSuCo(d('sua'), 'a')?.ma).toBe('d');
    expect(doiCuaSuCo(d('sua'), 'b')).toBe(null);
  });
});

describe('NPC2 - ước chờ + câu trạng thái của modal tông cột', () => {
  it('đội rảnh: tới ngay; đội bận: ước chờ theo việc còn lại', () => {
    const doi = dungDoi(nhanSuGoc());
    const ranh = uocCho(doi, [], 'cot-dien', 0, 400)!;
    expect(ranh).toBeGreaterThan(0);
    const dangLam = doi.map((d) => (d.nghe === 'tho-dien' ? { ...d, viec: 'x', pha: 'sua' as const, tuLuc: 0 } : d));
    const ds = [su('x', 'cot-dien', 0, 0, 0, 'Đường lên Núi Cấm')];
    expect(uocCho(dangLam, ds, 'cot-dien', 0, 400)!).toBeGreaterThan(ranh);
    // Sửa gần xong thì chờ ít hơn.
    expect(uocCho(dangLam, ds, 'cot-dien', giaySua('cot-dien') - 300, 400)!).toBeLessThan(uocCho(dangLam, ds, 'cot-dien', 0, 400)!);
    expect(uocCho(dungDoi({ ...nhanSuGoc(), 'tho-dien': 0 }), [], 'cot-dien', 0)).toBe(null);
    expect(uocCho(dungDoi({ ...nhanSuGoc(), 'ky-su-dien': 0 }), [], 'cot-dien', 0)).toBe(null);
  });
  it('câu trạng thái nói đúng số người / nơi đang sửa / ước chờ', () => {
    const doi = dungDoi(nhanSuGoc());
    expect(cauTrangThai(doi, [], 'cot-dien', 0)).toContain('đang rảnh');
    const ban = doi.map((d) => (d.nghe === 'tho-dien' ? { ...d, viec: 'x', pha: 'sua' as const, tuLuc: 0 } : d));
    const chu = cauTrangThai(ban, [su('x', 'cot-dien', 0, 0, 0, 'Đường lên Núi Cấm')], 'cot-dien', 0);
    expect(chu).toContain('Cả 2');
    expect(chu).toContain('Đường lên Núi Cấm');
    expect(chu).toMatch(/ước chờ ~\d+ phút/);
    expect(cauTrangThai(dungDoi({ ...nhanSuGoc(), 'tho-dien': 0 }), [], 'cot-dien', 0)).toContain('Xã chưa có');
    expect(cauTrangThai(dungDoi({ ...nhanSuGoc(), 'ky-su-dien': 0 }), [], 'cot-dien', 0)).toContain('Kỹ sư điện');
    // Không mang gạch dài (quy ước gạch nối ASCII).
    expect(chu).not.toMatch(/[\u2013\u2014]/); // gạch nối CHỈ ASCII (AGENTS.md mục 7.1)
  });
  it('lựa chọn trong modal: gọi thợ / báo điện lực / gọi công an / chờ / bỏ đi', () => {
    expect(Object.keys(NHAN_CHON)).toEqual(['tho-dien', 'dien-luc', 'cong-an', 'cho', 'bo-di']);
    expect(hieuQuaChon('tho-dien')).toEqual({ moi: 'cot-dien', cho: false, ngoaiXa: false });
    expect(hieuQuaChon('dien-luc')).toEqual({ moi: 'cot-dien', cho: false, ngoaiXa: true });
    // "Gọi Công an xã" mở việc của CHÍNH nghề đó (`bao-tin`), không phải việc của CSGT - câu trạng thái trong modal mới khớp nút.
    expect(hieuQuaChon('cong-an')).toEqual({ moi: 'bao-tin', cho: false, ngoaiXa: false });
    expect(NGHE_CHINH['bao-tin']).toBe('cong-an-xa');
    expect(NGHE_CHINH['va-cham']).toBe('csgt');
    expect(hieuQuaChon('cho')).toEqual({ moi: null, cho: true, ngoaiXa: false });
    expect(hieuQuaChon('bo-di')).toEqual({ moi: null, cho: false, ngoaiXa: false });
  });
  it('mọi chữ của lõi (nhãn sự cố, nhãn lựa chọn, nhãn nghề) đều có bản dịch', () => {
    const chu = [...CAC_LOAI_SU_CO.map((l) => NHAN_SU_CO[l]), ...Object.values(NHAN_CHON), ...NGHE_DICH_VU.map((n) => n.nhan)];
    expect(chu.filter((c) => !(c in TU_DIEN_EN))).toEqual([]);
  });
});

describe('NPC2 - biển cảnh báo, đèn xoay, còi, tuần tra', () => {
  it('biển đặt HAI đầu đoạn, cách sự cố KHOANG_BIEN m, lệch về lề phải từng chiều', () => {
    const b = bienCanhBao(0, 0, 0, -1, 6); // đường chạy theo -Z
    expect(b).toHaveLength(2);
    expect(Math.hypot(b[0].x, b[0].z)).toBeCloseTo(Math.hypot(KHOANG_BIEN, 2.4), 1);
    expect(b[0].z).toBeGreaterThan(0);
    expect(b[1].z).toBeLessThan(0);
    // Hai biển nhìn NGƯỢC nhau (mỗi biển đón một chiều xe).
    expect(Math.abs(Math.atan2(Math.sin(b[0].huong - b[1].huong), Math.cos(b[0].huong - b[1].huong)))).toBeCloseTo(Math.PI, 5);
    // Hai biển ở hai lề ĐỐI nhau.
    expect(Math.sign(b[0].x)).toBe(-Math.sign(b[1].x));
  });
  it('đèn xoay nhấp khi có việc, tắt khi rảnh; còi chỉ khi đang chạy tới việc gấp', () => {
    expect(denXoay('ranh', 1.23)).toBe(0);
    const ds = [0, 0.1, 0.2, 0.3].map((t) => denXoay('sua', t));
    expect(Math.max(...ds)).toBeGreaterThan(0.6);
    expect(Math.min(...ds)).toBeLessThan(0.4);
    expect(ds.every((v) => v >= 0 && v <= 1)).toBe(true);
    expect(coiDichVu('toi', 'va-cham')).toBe(true);
    expect(coiDichVu('toi', 'cot-dien')).toBe(true);
    expect(coiDichVu('toi', 'thung-rac')).toBe(false);
    expect(coiDichVu('sua', 'va-cham')).toBe(false);
    expect(coiDichVu('toi', null)).toBe(false);
  });
  it('tuần tra: CSGT / Công an xã chạy VÒNG (không quay đầu ngược chiều)', () => {
    expect(laTuanTra('csgt')).toBe(true);
    expect(laTuanTra('cong-an-xa')).toBe(true);
    expect(laTuanTra('tho-dien')).toBe(false);
    expect(quangVongTuan(0, 100)).toBe(0);
    expect(quangVongTuan(150, 100)).toBe(50);
    expect(quangVongTuan(-10, 100)).toBe(90);
    expect(quangVongTuan(5, 0)).toBe(0);
    // Vòng kín: quãng luôn tăng theo thời gian rồi về 0, không bao giờ chạy lùi (so với `quangQuaLai`).
    const ds = [0, 30, 60, 90, 99].map((t) => quangVongTuan(t, 100));
    expect(ds).toEqual([0, 30, 60, 90, 99]);
  });
});

describe('NPC2 - đồ thị đường: A* theo mét đường, làn PHẢI', () => {
  /** Hai tuyến chữ T: ngang (z = 0) và dọc (x = 50) - ngã ba ở (50, 0). */
  const ds: TuyenDuongDT[] = [
    { diem: [[0, 0], [100, 0]], rong: 6, ten: 'Ngang' },
    { diem: [[50, 0], [50, 80]], rong: 5, ten: 'Dọc' },
  ];
  it('dựng đồ thị: gộp đỉnh ngã ba, chia cạnh dài, cạnh hai chiều', () => {
    const dt = dungDoThiDuong(ds);
    expect(dt.soDinh).toBeGreaterThan(5);
    const nga = dinhGan(dt, 50, 0, 1);
    expect(nga).toBeGreaterThanOrEqual(0);
    // Ngã ba có >= 3 nhánh (hai chiều của tuyến ngang + nhánh dọc).
    expect(dt.canh[nga].length).toBeGreaterThanOrEqual(3);
    // Cạnh nào cũng ngắn hơn trần chia nhỏ.
    expect(dt.canh.flat().every((c) => c.dai <= CHIA_CANH + 0.001)).toBe(true);
    // Hai chiều: mọi cạnh đều có cạnh ngược lại (đường hai chiều).
    for (const [i, cs] of dt.canh.entries()) for (const c of cs) expect(dt.canh[c.den].some((k) => k.den === i)).toBe(true);
    expect(dinhGan(dt, 9999, 9999, 50)).toBe(-1);
    expect(GOM_DINH).toBeGreaterThan(0);
  });
  it('đường MỘT CHIỀU chỉ có cạnh xuôi', () => {
    const dt = dungDoThiDuong([{ diem: [[0, 0], [20, 0]], rong: 5, motChieu: true }]);
    const a = dinhGan(dt, 0, 0, 1);
    const b = dinhGan(dt, 20, 0, 1);
    expect(timTuyenDuong(dt, a, b)).not.toBe(null);
    expect(timTuyenDuong(dt, b, a)).toBe(null);
  });
  it('A*: tuyến đi THEO ĐƯỜNG (qua ngã ba), không bay thẳng', () => {
    const dt = dungDoThiDuong(ds);
    const tu = dinhGan(dt, 0, 0, 2);
    const den = dinhGan(dt, 50, 80, 2);
    const tuyen = timTuyenDuong(dt, tu, den)!;
    expect(tuyen).not.toBe(null);
    expect(tuyen[0].x).toBeCloseTo(0, 5);
    expect(tuyen[tuyen.length - 1].z).toBeCloseTo(80, 5);
    // Dài tuyến ~ 50 + 80 = 130 m (đi theo đường), không phải 94 m đường chim bay.
    expect(daiTuyenXe(tuyen)).toBeCloseTo(130, 0);
    // Mọi điểm nằm trên một trong hai tuyến (z = 0 hoặc x = 50).
    expect(tuyen.every((p) => Math.abs(p.z) < 0.01 || Math.abs(p.x - 50) < 0.01)).toBe(true);
    // Bề rộng đoạn đi theo tuyến đang chạy.
    expect(tuyen.some((p) => p.rong === 6)).toBe(true);
    expect(tuyen.some((p) => p.rong === 5)).toBe(true);
    expect(timTuyenDuong(dt, tu, tu)).toHaveLength(1);
    expect(timTuyenDuong(dt, -1, den)).toBe(null);
    expect(timTuyenDuong(dungDoThiDuong([{ diem: [[0, 0], [10, 0]], rong: 5 }, { diem: [[500, 0], [510, 0]], rong: 5 }]), 0, 3)).toBe(null);
  });
  it('làn PHẢI: xe lệch sang phải tim đường theo chiều đi, hai chiều KHÔNG đối đầu', () => {
    const dt = dungDoThiDuong(ds);
    const a = dinhGan(dt, 0, 0, 2);
    const b = dinhGan(dt, 100, 0, 2);
    const xuoi = lanPhai(timTuyenDuong(dt, a, b)!);
    const nguoc = lanPhai(timTuyenDuong(dt, b, a)!);
    const e = lechLan(6, false);
    // Chạy theo +X: bên phải là +Z; chạy theo -X: bên phải là -Z (cùng quy ước `xe-co.ts`: x - fz * lech, z + fx * lech).
    expect(xuoi[2].z).toBeCloseTo(e, 5);
    expect(nguoc[2].z).toBeCloseTo(-e, 5);
    expect(Math.sign(xuoi[2].z)).toBe(-Math.sign(nguoc[2].z));
    // Giữ nguyên số điểm + không dịch quá nửa lòng đường.
    expect(xuoi).toHaveLength(timTuyenDuong(dt, a, b)!.length);
    expect(xuoi.every((p) => Math.abs(p.z) <= 6 / 2)).toBe(true);
    expect(lanPhai([])).toEqual([]);
    expect(lanPhai([{ x: 1, z: 2, rong: 5, tuyen: 0 }])).toEqual([{ x: 1, z: 2, rong: 5, tuyen: 0 }]);
  });
  it('góc gấp: đỉnh dùng pháp tuyến trung bình nên làn không gãy', () => {
    const dt = dungDoThiDuong([{ diem: [[0, 0], [40, 0], [40, 40]], rong: 6 }]);
    const tuyen = timTuyenDuong(dt, dinhGan(dt, 0, 0, 2), dinhGan(dt, 40, 40, 2))!;
    const lan = lanPhai(tuyen);
    for (let i = 1; i < lan.length; i += 1) {
      const d = Math.hypot(lan[i].x - lan[i - 1].x, lan[i].z - lan[i - 1].z);
      expect(d, `đoạn ${i}`).toBeLessThan(CHIA_CANH * 1.6);
    }
    expect(daiTuyenXe(lan)).toBeGreaterThan(60);
  });
  it('vòng tuần tra: đi và về CÙNG tuyến nhưng mỗi chiều một làn phải -> vòng kín, không ngược chiều', () => {
    const dt = dungDoThiDuong([{ diem: [[0, 0], [100, 0]], rong: 6 }]);
    const tuyen = timTuyenDuong(dt, dinhGan(dt, 0, 0, 2), dinhGan(dt, 100, 0, 2))!;
    const vong = vongTuanTra(tuyen);
    expect(vong).toHaveLength(tuyen.length * 2);
    const e = lechLan(6, false);
    // Nửa đầu ở làn +Z (chiều +X), nửa sau ở làn -Z (chiều -X).
    expect(vong[2].z).toBeCloseTo(e, 5);
    expect(vong[vong.length - 3].z).toBeCloseTo(-e, 5);
    // Vòng KÍN: điểm đầu và điểm cuối gần nhau (chỉ cách nhau bề ngang hai làn).
    expect(Math.hypot(vong[0].x - vong[vong.length - 1].x, vong[0].z - vong[vong.length - 1].z)).toBeLessThan(2 * e + 0.01);
    // Dài vòng ~ 2 x dài tuyến; chạy quanh vòng rồi về chỗ cũ.
    const dai = daiTuyenXe(vong);
    expect(dai).toBeGreaterThan(daiTuyenXe(tuyen) * 1.8);
    const ds = diemCuaTuyen(vong);
    expect(ds[0]).toEqual([vong[0].x, vong[0].z]);
    const p0 = diemTrenTuyen(ds, quangVongTuan(0, dai));
    const p1 = diemTrenTuyen(ds, quangVongTuan(dai, dai));
    expect(Math.hypot(p1.x - p0.x, p1.z - p0.z)).toBeLessThan(0.01);
    expect(vongTuanTra([]).length).toBe(0);
    expect(vongTuanTra([{ x: 1, z: 1, rong: 5, tuyen: 0 }])).toHaveLength(1);
  });
  it('điểm vào xã: đỉnh NGOÀI xã (hoặc sát mép) gần sự cố nhất', () => {
    // Xã = hình vuông [0, 100] x [0, 100]; đường ngang đi xuyên qua từ x = -60 tới x = 160.
    const ranh: RanhGioi = { trangThai: '', nguon: '', giayPhep: '', vong: [[[0, 0], [100, 0], [100, 100], [0, 100]]] };
    const dt = dungDoThiDuong([{ diem: [[-60, 50], [160, 50]], rong: 6 }]);
    const vaoTrai = diemVaoXa(dt, ranh, 10, 50);
    const vaoPhai = diemVaoXa(dt, ranh, 90, 50);
    expect(dt.dinh[vaoTrai * 2]).toBeLessThan(26);
    expect(dt.dinh[vaoPhai * 2]).toBeGreaterThan(74);
    // Đồ thị NẰM HẲN trong xã: lấy đỉnh sát ranh nhất (không trả -1).
    const trong = dungDoThiDuong([{ diem: [[40, 50], [60, 50]], rong: 6 }]);
    expect(diemVaoXa(trong, ranh, 50, 50)).toBeGreaterThanOrEqual(0);
  });
});
