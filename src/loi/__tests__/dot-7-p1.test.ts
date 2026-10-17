/** Đợt 7: hình học đường (song song, mượt, giản lược, tách / nối, bắt điểm), chèn đỉnh, mặt cắt, sửa khuôn viên. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { apPatch, chenDinh, diTruPatch, maDuong, type ThaoTac } from '../the-gioi-patch';
import { batDiem, donGian, duongSongSong, huongDo, lamMuot, lechDuong, noiDuong, quangDuong, tachDuong, xoayHinh, type Diem } from '../hinh-hoc-duong';
import { chuanBiDuong } from '../mat-duong';
import { dungHinhDuong } from '../hinh-duong';
import { bangMau, dungHinhSua, hinhPhanSua, tamDay } from '../../the-gioi/sua-cong-trinh';

const THANG: Diem[] = [[0, 0], [100, 0]];

describe('đường song song (làn xe máy, đường gom)', () => {
  it('lệch đúng khoảng cách và đúng bên (phải = z dương khi đi theo +x)', () => {
    expect(lechDuong(THANG, 5)).toEqual([[0, 5], [100, 5]]);
    expect(lechDuong(THANG, -5)).toEqual([[0, -5], [100, -5]]);
  });
  it('không vát: cách tim gốc = rong/2 + vỉa hè + khe hở + rongMoi/2; bên trái đảo chiều', () => {
    const p = duongSongSong({ diem: THANG, rong: 10, viaHe: 2.5 }, { ben: 'phai', ho: 0.5, rong: 3, vat: 0 })!;
    expect(p).toEqual([[0, 9.5], [100, 9.5]]);
    const t = duongSongSong({ diem: THANG, rong: 10 }, { ben: 'trai', ho: 0.5, rong: 3, vat: 0 })!;
    expect(t).toEqual([[100, -7], [0, -7]]);
  });
  it('vát: hai đầu là ĐÚNG đỉnh đầu / cuối của đường gốc (nút giao thật), giữa chạy song song', () => {
    const p = duongSongSong({ diem: [[0, 0], [50, 0], [100, 0]], rong: 10 }, { ben: 'phai', ho: 0.5, rong: 3, vat: 10 })!;
    expect(p[0]).toEqual([0, 0]);
    expect(p[p.length - 1]).toEqual([100, 0]);
    expect(p.slice(1, -1).every(([, z]) => z === 7)).toBe(true);
    expect(p[1]).toEqual([10, 7]);
    expect(p).toContainEqual([50, 7]);
  });
  it('khúc cua vuông: điểm góc nằm đúng cách đều hai cạnh (miter)', () => {
    const p = lechDuong([[0, 0], [100, 0], [100, 100]], 5);
    expect(p[1]).toEqual([95, 5]);
  });
});

describe('làm mượt / giản lược / tách / nối / xoay', () => {
  it('làm mượt giữ hai đầu, thêm điểm ở khúc cua', () => {
    const m = lamMuot([[0, 0], [10, 0], [10, 10]]);
    expect(m[0]).toEqual([0, 0]);
    expect(m[m.length - 1]).toEqual([10, 10]);
    expect(m.length).toBeGreaterThan(3);
  });
  it('giản lược bỏ đỉnh gần thẳng hàng, giữ góc thật', () => {
    expect(donGian([[0, 0], [5, 0.1], [10, 0], [10, 10]])).toEqual([[0, 0], [10, 0], [10, 10]]);
  });
  it('tách tại đỉnh giữa thành hai đường chung đỉnh; nối lại tự đảo chiều', () => {
    const [a, b] = tachDuong([[0, 0], [5, 0], [10, 0]], 1)!;
    expect(a).toEqual([[0, 0], [5, 0]]);
    expect(b).toEqual([[5, 0], [10, 0]]);
    expect(tachDuong([[0, 0], [5, 0]], 0)).toBeNull();
    expect(noiDuong(a, [...b].reverse())).toEqual([[0, 0], [5, 0], [10, 0]]);
    expect(noiDuong([[0, 0], [1, 0]], [[5, 5], [6, 6]])).toBeNull();
  });
  it('xoay 90 độ quanh tâm; hướng la bàn của đoạn', () => {
    expect(xoayHinh([[10, 0]], Math.PI / 2, [0, 0])).toEqual([[0, 10]]);
    expect(huongDo([0, 0], [0, -10])).toBeCloseTo(0);
    expect(huongDo([0, 0], [10, 0])).toBeCloseTo(90);
    expect(quangDuong([[0, 0], [3, 4], [3, 10]])).toEqual([0, 5, 11]);
  });
});

describe('bắt điểm', () => {
  const D = [{ id: 'a', ten: 'Đường A', diem: [[0, 0], [50, 0], [100, 0]] as Diem[] }];
  it('ưu tiên ĐẦU đường hơn cạnh dù cạnh gần hơn chút', () => {
    expect(batDiem([1.5, 1], D, 4)).toMatchObject({ kieu: 'dau', diem: [0, 0], id: 'a', i: 0 });
  });
  it('đỉnh giữa, rồi điểm chiếu lên cạnh (kèm chỉ số đoạn)', () => {
    expect(batDiem([51, 1], D, 4)).toMatchObject({ kieu: 'dinh', diem: [50, 0] });
    expect(batDiem([30, 2], D, 4)).toMatchObject({ kieu: 'canh', diem: [30, 0], i: 1, ten: 'Đường A' });
  });
  it('ngoài bán kính: bắt góc 15 độ khi bật; bỏ qua chính đường đang sửa', () => {
    const g = batDiem([30, 9], D, 4, { truoc: [0, 0], goc: true })!;
    expect(g.kieu).toBe('goc');
    expect(Math.atan2(g.diem[1], g.diem[0]) * 180 / Math.PI).toBeCloseTo(15, 0);
    expect(batDiem([30, 2], D, 4, { bo: 'a' })).toBeNull();
  });
});

describe('chèn đỉnh vào đường sinh = nút giao thật', () => {
  it('chenDinh: chèn vào đoạn gần nhất; trùng đỉnh / quá xa thì giữ nguyên', () => {
    expect(chenDinh([[0, 0], [100, 0]], [40, 0.5])).toEqual([[0, 0], [40, 0.5], [100, 0]]);
    expect(chenDinh([[0, 0], [100, 0]], [100, 0])).toEqual([[0, 0], [100, 0]]);
    expect(chenDinh([[0, 0], [100, 0]], [40, 9])).toEqual([[0, 0], [100, 0]]);
  });
  it('thao tác chen-dinh qua diTruPatch + apPatch; trò chơi dựng NÚT GIAO ở đỉnh chung', () => {
    const goc = { cap: 'secondary', rong: 8, ten: 'ĐT 948', diem: [[0, 0], [200, 0]] as Diem[] };
    const ds: ThaoTac[] = [
      { loai: 'chen-dinh', id: 'cd-1', duong: maDuong(goc), diem: [80, 0] },
      { loai: 'them-duong', id: 'duong-moi-1', cap: 'service', rong: 4, ten: null, diem: [[80, 0], [80, 60]] },
    ];
    const p = diTruPatch(ds)!;
    expect(p.hong).toBe(0);
    const kq = apPatch(p.patch, [], [goc]);
    expect(kq.duong[0].diem).toEqual([[0, 0], [80, 0], [200, 0]]);
    const h = dungHinhDuong(chuanBiDuong(kq.duong, new Set()), () => 0);
    expect(h.soDo.soNut).toBeGreaterThanOrEqual(1);
  });
});

describe('mặt cắt ngang (vỉa hè, rãnh, cống)', () => {
  it('sua-duong nhận viaHe / ranh / sauRanh / cachCong; giá trị hỏng bị bỏ', () => {
    const p = diTruPatch([{ loai: 'sua-duong', id: 'duong:x:1', gt: { viaHe: 3, ranh: 0.6, sauRanh: 0.3, cachCong: 12, rong: 999 } }])!;
    expect(Object.values(p.patch.o).flat()[0]).toEqual({ loai: 'sua-duong', id: 'duong:x:1', gt: { viaHe: 3, ranh: 0.6, sauRanh: 0.3, cachCong: 12 } });
  });
  it('vỉa hè studio đặt thắng mặc định theo cấp; 0 = bỏ hè', () => {
    const [a, b, c] = chuanBiDuong([
      { cap: 'secondary', rong: 8, ten: null, diem: THANG },
      { cap: 'secondary', rong: 8, ten: null, diem: THANG, viaHe: 0 },
      { cap: 'service', rong: 4, ten: null, diem: THANG, viaHe: 1.5 },
    ], new Set());
    expect([a.viaHe, b.viaHe, c.viaHe]).toEqual([2.5, 0, 1.5]);
  });
  it('khoảng cách miệng cống: 0 = không cống, 12 m = dày hơn mặc định 24 m', () => {
    const d = (cachCong?: number) => dungHinhDuong([{ cap: 'secondary', rong: 8, ten: null, diem: [[0, 0], [200, 0]], viaHe: 2.5, cachCong }], () => 0).soDo.congDem;
    expect(d(0)).toBe(0);
    expect(d(12)).toBeGreaterThan(d(undefined));
  });
});

describe('sửa khuôn viên (bộ phận của mô hình công trình)', () => {
  const hop = (x: number, mau: string) => {
    const g = new THREE.BoxGeometry(2, 2, 2).translate(x, 1, 0);
    const c = new THREE.Color().setStyle(mau, THREE.SRGBColorSpace);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.getAttribute('position').count }, () => [c.r, c.g, c.b]).flat(), 3));
    return g;
  };
  const PHAN = [{ ten: 'nha-chinh', hinh: hop(0, '#a3a8ad') }, { ten: 'cay-1', hinh: hop(10, '#2f6b34') }];
  it('tâm đáy; bảng màu của bộ phận', () => {
    expect(tamDay(PHAN[1].hinh).toArray()).toEqual([10, 0, 0]);
    expect(bangMau(PHAN[0].hinh)).toEqual([{ mau: '#a3a8ad', so: 24 }]);
  });
  it('dời / xoay / co quanh tâm đáy; ẩn; đổi màu theo cặp', () => {
    const h = hinhPhanSua(PHAN[1], { dx: 5, co: 2 })!;
    h.computeBoundingBox();
    expect(h.boundingBox!.min.toArray().map((v) => Math.round(v))).toEqual([13, 0, -2]);
    expect(hinhPhanSua(PHAN[1], { an: true })).toBeNull();
    expect(bangMau(hinhPhanSua(PHAN[0], { mau: [['#a3a8ad', '#ff0000']] })!)).toEqual([{ mau: '#ff0000', so: 24 }]);
    expect(bangMau(PHAN[0].hinh)[0].mau).toBe('#a3a8ad'); // hình gốc không bị đổi
  });
  it('gộp lại một hình; ẩn hết = null', () => {
    expect(dungHinhSua(PHAN, {})!.getAttribute('position').count).toBe(48);
    expect(dungHinhSua(PHAN, { 'nha-chinh': { an: true } })!.getAttribute('position').count).toBe(24);
    expect(dungHinhSua(PHAN, { 'nha-chinh': { an: true }, 'cay-1': { an: true } })).toBeNull();
  });
  it('thao tác cong-trinh qua diTruPatch: bỏ bộ phận tên lạ / màu sai; dời cả khuôn viên', () => {
    const p = diTruPatch([{ loai: 'cong-trinh', id: 'ct:dv-2', ma: 'dv-2', dich: { dx: 3, dz: -2, xoay: 0.2 }, phan: { 'cay-1': { dx: 2, mau: [['#2f6b34', '#00ff00'], ['xanh', '#000000']] }, 'Tên Lạ!': { an: true } } }])!;
    const t = Object.values(p.patch.o).flat()[0] as Extract<ThaoTac, { loai: 'cong-trinh' }>;
    expect(t.phan).toEqual({ 'cay-1': { dx: 2, mau: [['#2f6b34', '#00ff00']] } });
    expect(t.dich).toEqual({ dx: 3, dz: -2, xoay: 0.2 });
    expect(apPatch(p.patch, [], []).congTrinh.get('dv-2')?.dich?.dx).toBe(3);
  });
});
