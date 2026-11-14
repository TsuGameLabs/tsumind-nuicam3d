import { describe, expect, it } from 'vitest';
import * as D from '../dung-mo-hinh';

const coKhoi = (...loai: D.LoaiKhoi[]) => {
  let tl = D.taiLieuMoi();
  for (const l of loai) tl = { ...tl, khoi: [...tl.khoi, D.khoiMoi(tl, l)] };
  return tl;
};
const gan = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 3));

describe('ST11 - trình dựng mô hình 3D (lõi thuần)', () => {
  it('mã mới không trùng; khối mặc định đặt trên mặt đất', () => {
    const tl = coKhoi('hop', 'tru', 'da-giac');
    expect(tl.khoi.map((k) => k.id)).toEqual(['k1', 'k2', 'k3']);
    for (const k of tl.khoi) expect(D.hopBao(k)[1]).toBeCloseTo(0);
    expect(D.maMoi(tl, 'l')).toBe('l1');
  });

  it('đẩy mặt hộp: mặt đối diện đứng yên (cả khi đã xoay); kéo quá thì không dưới 1 cm', () => {
    let tl = coKhoi('hop');
    tl = D.dayMat(tl, 'k1', 'x+', 1);
    gan(D.hopBao(tl.khoi[0]), [-1, 0, -1, 2, 2, 1]);
    tl = D.dayMat(tl, 'k1', 'y-', 0.5); // đáy hạ 0,5 m
    gan(D.hopBao(tl.khoi[0]), [-1, -0.5, -1, 2, 2, 1]);
    tl = D.dayMat(tl, 'k1', 'x-', -10);
    expect(tl.khoi[0].kich[0]).toBeCloseTo(0.01);
    expect(D.hopBao(tl.khoi[0])[3]).toBeCloseTo(2);
    // Xoay 90° quanh y: trục x cục bộ -> -z thế giới; đẩy x+ mở rộng về phía -z, mép +z đứng yên.
    let t2 = coKhoi('hop');
    t2 = D.suaKhoi(t2, 'k1', { xoay: [0, 90, 0] });
    const truoc = D.hopBao(t2.khoi[0]);
    t2 = D.dayMat(t2, 'k1', 'x+', 1);
    const sau = D.hopBao(t2.khoi[0]);
    expect(sau[5]).toBeCloseTo(truoc[5]);
    expect(sau[2]).toBeCloseTo(truoc[2] - 1);
  });

  it('đẩy đỉnh đa giác đùn = cao thêm; đẩy cạnh = dời hai đỉnh theo pháp tuyến ngoài, không lật hình', () => {
    let tl = coKhoi('da-giac');
    tl = D.dayMat(tl, 'k1', 'y+', 2);
    expect(tl.khoi[0].kich[1]).toBe(5);
    // Cạnh 0: (-2,-1.5) -> (2,-1.5) - pháp tuyến ngoài là -z.
    const c = D.canhGanNhat(tl.khoi[0].diem, [0, -1.6]);
    expect(c).toBe(0);
    tl = D.dayMat(tl, 'k1', `canh-${c}`, 1);
    expect(tl.khoi[0].diem[0]).toEqual([-2, -2.5]);
    expect(tl.khoi[0].diem[1]).toEqual([2, -2.5]);
    const giu = D.dayMat(tl, 'k1', 'canh-0', -100);
    expect(giu.khoi[0].diem).toEqual(tl.khoi[0].diem);
  });

  it('mặt theo pháp tuyến: trên / dưới, x / z của hộp, cạnh của đa giác, mặt bên trụ = bán kính', () => {
    const [h, t, d] = coKhoi('hop', 'tru', 'da-giac').khoi;
    expect(D.matTheoPhapTuyen(h, [0, 1, 0], [0, 2, 0])).toBe('y+');
    expect(D.matTheoPhapTuyen(h, [0, 0, -1], [0, 1, -1])).toBe('z-');
    expect(D.matTheoPhapTuyen(t, [0.7, 0, 0.7], [0.5, 1, 0.5])).toBe('x+');
    expect(D.matTheoPhapTuyen(d, [1, 0, 0], [2, 1, 0])).toBe('canh-1');
    const r = D.dayMat(coKhoi('tru'), 'k1', 'x+', 0.2).khoi[0];
    expect(r.kich[0]).toBeCloseTo(1);
  });

  it('kế hoạch CSG: khoét chỉ tác động lên khối ĐỨNG TRƯỚC có hộp bao chạm; khối khoét không thuộc kết quả', () => {
    let tl = coKhoi('hop', 'hop', 'hop');
    tl = D.suaKhoi(tl, 'k2', { viTri: [10, 0, 0] });
    tl = D.suaKhoi(tl, 'k3', { phep: 'tru', kich: [1, 1, 1] });
    const kh = D.keHoachCsg(tl);
    expect(kh.map((x) => x.id)).toEqual(['k1', 'k2']);
    expect(kh[0].phep).toEqual([{ id: 'k3', phep: 'tru' }]);
    expect(kh[1].phep).toEqual([]);
    // Khối thêm SAU khoét không bị khoét.
    tl = { ...tl, khoi: [...tl.khoi, { ...D.khoiMoi(tl, 'hop'), id: 'k4' }] };
    expect(D.keHoachCsg(tl).find((x) => x.id === 'k4')!.phep).toEqual([]);
  });

  it('chiếu tia lên trục (kéo theo pháp tuyến), tia song song trục -> null', () => {
    // Trục y qua gốc; tia nằm ngang ở cao 3 nhìn theo -z, cắt mặt phẳng x=0.
    expect(D.thamSoTrenTruc([0, 0, 0], [0, 1, 0], [0, 3, 10], [0, 0, -1])).toBeCloseTo(3);
    expect(D.thamSoTrenTruc([0, 0, 0], [0, 1, 0], [0, 3, 10], [0, 1, 0])).toBeNull();
  });

  it('nhóm / tách / chọn theo nhóm / nhân bản giữ nhóm riêng / xóa / thứ tự', () => {
    let tl = coKhoi('hop', 'tru', 'cau');
    tl = D.nhomLai(tl, new Set(['k1', 'k2']));
    const n = tl.khoi[0].nhom!;
    expect(tl.khoi[1].nhom).toBe(n);
    expect([...D.moRongNhom(tl, ['k1'])].sort()).toEqual(['k1', 'k2']);
    const { tl: t2, moi } = D.nhanBan(tl, new Set(['k1', 'k2']));
    expect(moi.size).toBe(2);
    const banSao = t2.khoi.filter((k) => moi.has(k.id));
    expect(banSao[0].nhom).toBe(banSao[1].nhom);
    expect(banSao[0].nhom).not.toBe(n);
    expect(banSao[0].viTri).toEqual([1, 0, 1]);
    expect(D.tachNhom(tl, new Set(['k2'])).khoi.every((k) => k.nhom === null)).toBe(true);
    expect(D.nhomLai(tl, new Set(['k3']))).toBe(tl);
    expect(D.xoaChon(t2, moi).khoi.length).toBe(3);
    expect(D.doiThuTu(tl, 'k3', -1).khoi.map((k) => k.id)).toEqual(['k1', 'k3', 'k2']);
    expect(D.doiThuTu(tl, 'k1', -1)).toBe(tl);
  });

  it('dây LED: bóng cách đều dọc đường gấp khúc, màu theo kiểu hiệu ứng', () => {
    const tl = D.taiLieuMoi();
    const l = { ...D.ledMoi(tl, [[0, 0, 0], [1, 0, 0], [1, 0, 1]]), buoc: 0.5 };
    const b = D.diemDen(l);
    expect(b.map((p) => p.join(','))).toEqual(['0,0,0', '0.5,0,0', '1,0,0', '1,0,0.5', '1,0,1']);
    expect(D.mauDen({ ...l, kieu: 'deu', mau: ['#ff0000', '#0000ff'] }, 1, 5, 0)).toEqual([0, 0, 1]);
    const tat = D.mauDen({ ...l, kieu: 'nhay', mau: ['#ffffff'], nhip: 2 }, 0, 5, 1.5);
    expect(tat[0]).toBeLessThan(0.1);
    const c0 = D.mauDen({ ...l, kieu: 'chay', mau: ['#ff0000', '#00ff00'] }, 0, 5, 0);
    const c1 = D.mauDen({ ...l, kieu: 'chay', mau: ['#ff0000', '#00ff00'] }, 0, 5, 0.6);
    expect(c0).not.toEqual(c1);
    const cv = D.mauDen({ ...l, kieu: 'cau-vong' }, 2, 5, 0.3);
    expect(Math.max(...cv)).toBeCloseTo(1);
  });

  it('đọc tài liệu từ tệp: kẹp số, bỏ màu / mã / mẫu sai, giới hạn bóng; khứ hồi JSON không đổi', () => {
    let tl = coKhoi('hop', 'mau');
    tl = D.suaKhoi(tl, 'k2', { mau: { ma: 'tn-abc123', tep: `mo-hinh/${'a'.repeat(64)}.glb` } });
    tl = { ...tl, led: [D.ledMoi(tl)] };
    expect(D.docTaiLieuDung(JSON.parse(JSON.stringify(tl)))).toEqual(tl);
    const xau = D.docTaiLieuDung({
      phienBan: 1, ten: 'x', khoi: [
        { ...tl.khoi[0], kich: [1e9, -5, 'a'], vatLieu: { mau: 'red', nham: 9, phatSang: -1 }, phep: 'no' },
        { ...tl.khoi[0] }, // trùng mã
        { ...tl.khoi[1], id: 'k9', mau: { ma: '../x', tep: 'abc' } },
        { ...D.khoiMoi(tl, 'da-giac'), id: 'k8', diem: [[0, 0], [1, 1]] }, // < 3 đỉnh
      ],
      led: [{ ...tl.led[0], buoc: 0.05, diem: [[0, 0, 0], [500, 0, 0]] }, { ...tl.led[0], id: 'l2' }],
    })!;
    expect(xau.khoi.length).toBe(1);
    expect(xau.khoi[0].kich).toEqual([200, 0.01, 1]);
    expect(xau.khoi[0].vatLieu).toEqual({ mau: '#d9d2c3', nham: 1, kimLoai: 0, cu: 0, phatSang: 0 });
    expect(xau.khoi[0].phep).toBe('cong');
    expect(xau.led.length).toBe(1); // dây thứ hai vượt trần bóng
    expect(D.diemDen(xau.led[0]).length).toBeLessThanOrEqual(D.GIOI_HAN_DUNG.bong);
    expect(D.docTaiLieuDung({ phienBan: 2, khoi: [] })).toBeNull();
    expect(D.docTaiLieuDung('x')).toBeNull();
  });

  it('bản đồ mài mòn: tất định theo hạt, cũ hơn thì tối hơn; cu = 0 trơn', () => {
    const a = D.banDoMon(32, 0.8, 7); const b = D.banDoMon(32, 0.8, 7);
    expect(a.mau).toEqual(b.mau);
    const tb = (x: Uint8Array) => x.reduce((s, v) => s + v, 0) / x.length;
    expect(tb(D.banDoMon(32, 0.9, 3).mau)).toBeLessThan(tb(D.banDoMon(32, 0.2, 3).mau));
    expect(tb(D.banDoMon(16, 0).mau)).toBe(255);
  });

  it('hoàn tác / làm lại theo ảnh chụp; thao tác mới xóa nhánh làm lại', () => {
    const l = D.taoLichSu(D.taiLieuMoi());
    const t1 = coKhoi('hop'); const t2 = coKhoi('hop', 'tru');
    l.dat(t1); l.dat(t2);
    expect(l.hoanTac()).toBe(t1);
    expect(l.lamLai()).toBe(t2);
    l.hoanTac(); l.dat(coKhoi('cau'));
    expect(l.coToi()).toBe(false);
  });

  it('thẻ gửi lên: thẻ chọn + tu-dung + thẻ thêm, không trùng; nhóm máy chủ hợp lệ', async () => {
    expect(D.theGuiLen('ha-tang', 'Cột, cot ,  ')).toEqual(['ha-tang', 'tu-dung', 'cột', 'cot']);
    const { laNhomTn } = await import('../thu-vien');
    for (const n of Object.values(D.NHOM_THEO_THE)) expect(laNhomTn(n)).toBe(true);
  });
});
