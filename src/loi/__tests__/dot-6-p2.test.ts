/** Đợt 6 P2: đường mới / nhà mới trong WorldPatch, hình học + bộ kiểm "Vấn đề" của World Editor. */
import { describe, expect, it } from 'vitest';
import { apPatch, diTruPatch, maDuong, type ThaoTac } from '../the-gioi-patch';
import { bamDiem, chieuDai, dienTich, kiemTheGioi, tuCat, vuongGoc, type Diem } from '../kiem-the-gioi';
import { hoanDoiTuong, saoDuongSinh, suaThuocTinh, thayHinh, themDuongMoi, themNhaMoi, tomTatThayDoi, xoaDoiTuong } from '../../studio/trinh-sua';

const DUONG = [{ cap: 'residential', rong: 5, ten: 'Đường A', diem: [[0, 0], [100, 0]] as Diem[] }];

describe('WorldPatch: them-duong / them-nha', () => {
  it('đi qua diTruPatch (kiểm + gom ô) và apPatch nối vào danh sách trò chơi dựng', () => {
    let ds: ThaoTac[] = [];
    ds = themDuongMoi(ds, [[100, 0], [100, 80]], 'service', 'Hẻm 1').ds;
    ds = themNhaMoi(ds, [[10, 10], [20, 10], [20, 20], [10, 20]], 7).ds;
    const p = diTruPatch(ds)!;
    expect(p.hong).toBe(0);
    expect(Object.keys(p.patch.o)).toEqual(['0_0']);
    const kq = apPatch(p.patch, [], DUONG);
    expect(kq.duong.map((d) => d.ten)).toEqual(['Đường A', 'Hẻm 1']);
    expect(kq.duong[1]).toMatchObject({ cap: 'service', rong: 4 });
    expect(kq.nha).toEqual([{ cao: 7, loai: 'nha', vong: [[10, 10], [20, 10], [20, 20], [10, 20]] }]);
  });
  it('hỏng bị bỏ: cấp lạ, một điểm, nhà 2 đỉnh, cao 500 m, loại nhà lạ', () => {
    const hong = [
      { loai: 'them-duong', id: 'a', cap: 'cao-toc', rong: 5, diem: [[0, 0], [1, 1]] },
      { loai: 'them-duong', id: 'b', cap: 'service', rong: 5, diem: [[0, 0]] },
      { loai: 'them-nha', id: 'c', kieuNha: 'nha', cao: 5, vong: [[0, 0], [1, 1]] },
      { loai: 'them-nha', id: 'd', kieuNha: 'nha', cao: 500, vong: [[0, 0], [1, 0], [1, 1]] },
      { loai: 'them-nha', id: 'e', kieuNha: 'lau-dai', cao: 5, vong: [[0, 0], [1, 0], [1, 1]] },
    ];
    expect(diTruPatch(hong)!.hong).toBe(5);
  });
  it('vẽ lại cùng mã = bản sau thắng; `an` cùng mã ẩn đối tượng vẽ mới', () => {
    let { ds, id } = themDuongMoi([], [[0, 0], [10, 0]]);
    ds = thayHinh(ds, id, [[0, 0], [10, 0], [10, 10]]);
    expect(apPatch(diTruPatch(ds)!.patch, [], []).duong[0].diem).toHaveLength(3);
    expect(apPatch(diTruPatch([...ds, { loai: 'an', id }])!.patch, [], []).duong).toEqual([]);
  });
});

describe('trình sửa: sửa hình đường sinh, xoá, hoàn từng mục, danh sách thay đổi', () => {
  it('saoDuongSinh = ẩn bản gốc + bản sao mang đủ thuộc tính; apPatch chỉ còn bản sao', () => {
    const goc = { id: maDuong(DUONG[0]), ...DUONG[0], mat: 'be-tong' as const, tocDo: 30 };
    const r = saoDuongSinh([], goc);
    const kq = apPatch(diTruPatch(r.ds)!.patch, [], DUONG);
    expect(kq.duong).toEqual([expect.objectContaining({ ten: 'Đường A', rong: 5, mat: 'be-tong', tocDo: 30 })]);
    expect(r.ds.filter((t) => t.loai === 'an')).toHaveLength(1);
  });
  it('xoá đối tượng TẠO = bỏ thao tác; xoá đối tượng SINH = thêm `an`; hoàn từng mục bỏ mọi thao tác của mã', () => {
    const { ds, id } = themNhaMoi([], [[0, 0], [5, 0], [5, 5], [0, 5]]);
    expect(xoaDoiTuong(ds, id)).toEqual([]);
    expect(xoaDoiTuong(ds, 'duong:x:1')).toHaveLength(2);
    const ds2 = suaThuocTinh(ds, id, { cao: 9, loai: 'an' });
    expect(ds2[0]).toMatchObject({ loai: 'them-nha', cao: 9 });
    expect(hoanDoiTuong([...ds2, { loai: 'an', id: 'k' }], id)).toEqual([{ loai: 'an', id: 'k' }]);
    expect(tomTatThayDoi([...ds2, { loai: 'an', id: 'k' }])).toEqual([
      { id, loai: 'them-nha', nhan: 'Nhà mới', soThaoTac: 1 }, { id: 'k', loai: 'an', nhan: 'Ẩn đối tượng', soThaoTac: 1 },
    ]);
  });
});

describe('hình học', () => {
  it('đo dài / diện tích', () => {
    expect(chieuDai([[0, 0], [3, 4], [3, 10]])).toBe(11);
    expect(dienTich([[0, 0], [10, 0], [10, 5], [0, 5]])).toBe(50);
  });
  it('tự cắt: hình nơ bướm có, chữ nhật không', () => {
    expect(tuCat([[0, 0], [10, 10], [10, 0], [0, 10]])).toBe(true);
    expect(tuCat([[0, 0], [10, 0], [10, 10], [0, 10]])).toBe(false);
  });
  it('bám: ưu tiên đỉnh, rồi cạnh, ngoài bán kính thì không', () => {
    expect(bamDiem([1, 1], [[[0, 0], [50, 0]]])).toEqual({ diem: [0, 0], kieu: 'dinh' });
    expect(bamDiem([20, 2], [[[0, 0], [50, 0]]])).toEqual({ diem: [20, 0], kieu: 'canh' });
    expect(bamDiem([20, 9], [[[0, 0], [50, 0]]])).toBeNull();
  });
  it('vuông góc: tứ giác méo nhẹ (xoay 30 độ) thành chữ nhật đúng góc; ngũ giác thì không làm', () => {
    const g = Math.PI / 6;
    const xoay = ([x, z]: Diem): Diem => [x * Math.cos(g) - z * Math.sin(g) + 100, x * Math.sin(g) + z * Math.cos(g) + 50];
    const meo: Diem[] = ([[0, 0], [20.6, 0.8], [19.7, 10.5], [-0.4, 9.6]] as Diem[]).map(xoay);
    const v = vuongGoc(meo)!;
    expect(v).toHaveLength(4);
    for (let i = 0; i < 4; i += 1) {
      const a = v[i]; const b = v[(i + 1) % 4]; const c = v[(i + 2) % 4];
      const tich = (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]);
      expect(Math.abs(tich)).toBeLessThan(0.5);
    }
    expect(dienTich(v)).toBeGreaterThan(190);
    // Ngũ giác đều: không xếp xen kẽ ngang / dọc được -> từ chối thay vì bóp méo.
    expect(vuongGoc([0, 1, 2, 3, 4].map((k): Diem => [10 * Math.cos((k * 2 * Math.PI) / 5), 10 * Math.sin((k * 2 * Math.PI) / 5)]))).toBeNull();
  });
});

describe('bộ kiểm "Vấn đề"', () => {
  it('đường ngắn = LỖI; đầu cụt / thiếu tên đường xã = cảnh báo; đường nối đúng thì không', () => {
    const ds: ThaoTac[] = [
      { loai: 'them-duong', id: 'ngan', cap: 'service', rong: 4, ten: null, diem: [[500, 500], [502, 500]] },
      { loai: 'them-duong', id: 'cut', cap: 'tertiary', rong: 7, ten: null, diem: [[50, 1], [50, 200]] },
      { loai: 'them-duong', id: 'tot', cap: 'service', rong: 4, ten: null, diem: [[100, 0], [100, 60], [50, 60]] },
    ];
    const vd = kiemTheGioi(ds, { duong: [{ id: 'g', diem: DUONG[0].diem }, ...ds.map((t) => ({ id: t.id, diem: (t as { diem: Diem[] }).diem }))], nha: [] });
    expect(vd.filter((v) => v.id === 'ngan').map((v) => v.ma)).toContain('duong-ngan');
    expect(vd.find((v) => v.ma === 'duong-ngan')!.muc).toBe('loi');
    expect(vd.filter((v) => v.id === 'cut').map((v) => v.ma).sort()).toEqual(['duong-cut', 'thieu-ten']);
    expect(vd.filter((v) => v.id === 'tot')).toEqual([]);
  });
  it('nhà: tự cắt / quá nhỏ = LỖI; lấn đường, chồng nhà, ngoài vùng = cảnh báo; thao tác trỏ mất', () => {
    const ds: ThaoTac[] = [
      { loai: 'them-nha', id: 'no', kieuNha: 'nha', cao: 4, vong: [[0, 0], [10, 10], [10, 0], [0, 10]] },
      { loai: 'them-nha', id: 'be', kieuNha: 'nha', cao: 4, vong: [[0, 100], [2, 100], [2, 102], [0, 102]] },
      { loai: 'them-nha', id: 'lan', kieuNha: 'nha', cao: 4, vong: [[40, -3], [50, -3], [50, 6], [40, 6]] },
      { loai: 'them-nha', id: 'xa', kieuNha: 'nha', cao: 4, vong: [[9000, 100], [9010, 100], [9010, 110], [9000, 110]] },
      { loai: 'an', id: 'nha:nha:mat' },
    ];
    const vd = kiemTheGioi(ds, {
      duong: [], nha: [{ id: 'cu', vong: [[40, 0], [60, 0], [60, 10], [40, 10]] }],
      trenDuong: (_x, z) => Math.abs(z) < 2.5, trongVungChoi: (x) => x < 5000, boQua: ['nha:nha:mat'],
    });
    const theo = (id: string) => vd.filter((v) => v.id === id).map((v) => `${v.muc}:${v.ma}`).sort();
    expect(theo('no')).toContain('loi:tu-cat');
    expect(theo('be')).toEqual(['loi:nha-nho']);
    expect(theo('lan')).toEqual(['canh-bao:nha-chong', 'canh-bao:nha-tren-duong']);
    expect(theo('xa')).toEqual(['canh-bao:ngoai-vung']);
    expect(theo('nha:nha:mat')).toEqual(['canh-bao:tro-mat']);
  });
});

describe('nháp dựa trên bản phát hành (chống xoá sạch khi xuất bản)', () => {
  it('soSanhGoi: mới / đổi / bỏ theo đối tượng; hoàn một mục về như gốc', async () => {
    const { soSanhGoi, hoanVeGoc } = await import('../../studio/trinh-sua');
    const goc: ThaoTac[] = [{ loai: 'an', id: 'a' }, { loai: 'sua-nha', id: 'b', gt: { cao: 5 } }, { loai: 'an', id: 'c' }];
    const nhap: ThaoTac[] = [{ loai: 'an', id: 'a' }, { loai: 'sua-nha', id: 'b', gt: { cao: 9 } }, { loai: 'an', id: 'd' }];
    expect(soSanhGoi(goc, nhap)).toEqual([
      { id: 'b', kieu: 'doi', nhan: 'Sửa nhà' }, { id: 'd', kieu: 'moi', nhan: 'Ẩn đối tượng' }, { id: 'c', kieu: 'bo', nhan: 'Ẩn đối tượng' },
    ]);
    expect(soSanhGoi(goc, goc)).toEqual([]);
    expect(soSanhGoi(goc, hoanVeGoc(goc, nhap, 'b')).map((x) => x.id)).toEqual(['d', 'c']);
    expect(soSanhGoi(goc, hoanVeGoc(goc, nhap, 'c')).map((x) => x.id)).toEqual(['b', 'd']);
  });
  it('lưu / đọc gốc qua kho', async () => {
    const { luuGoc, docGoc } = await import('../../studio/trinh-sua');
    const m = new Map<string, string>();
    const kho = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
    expect(docGoc(kho)).toBeNull();
    luuGoc(kho, 'abc', [{ loai: 'an', id: 'x' }]);
    expect(docGoc(kho)).toEqual({ bam: 'abc', ds: [{ loai: 'an', id: 'x' }] });
  });
});
