import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  apBoCucCvn, boCucCvn, huongVaoKhu, laCongKhu, laDiaDanhCvn, MAT_BANG_CVN, NHA_CVN, NUOC_CVN, raThe, RANH_CVN, TEN_CONG_VIEN_NUOC, TIEN_TO_CVN,
} from '../cong-vien-nuoc';
import { mauCuaPoi } from '../cong-trinh';
import { diemXuatPhat, type Poi } from '../poi';
import { apPatch, diTruPatch, maNha, type ThaoTac } from '../the-gioi-patch';

const poi = (ten: string, cao = 20): Poi => ({ ma: ten, ten, loai: 'tham-quan', x: 0, z: 0, cao, doCao: null } as unknown as Poi);
type D = [number, number];
const trongDg = (x: number, z: number, vong: readonly D[]) => {
  let o = false;
  for (let i = 0, j = vong.length - 1; i < vong.length; j = i, i += 1) if (vong[i][1] > z !== vong[j][1] > z && x < ((vong[j][0] - vong[i][0]) * (z - vong[i][1])) / (vong[j][1] - vong[i][1]) + vong[i][0]) o = !o;
  return o;
};

describe('CT2a - đổi tên địa danh không mất cổng chào / điểm xuất phát', () => {
  it('laCongKhu nhận tên cũ lẫn tên mới', () => {
    for (const t of ['KDL Lâm Viên Núi Cấm', 'Khu du lịch Núi Cấm', TEN_CONG_VIEN_NUOC, 'CÔNG VIÊN NƯỚC Thanh Long']) expect(laCongKhu(t)).toBe(true);
    for (const t of ['Chùa Vạn Linh', 'Công viên Tịnh Biên', 'Hồ Thủy Liêm']) expect(laCongKhu(t)).toBe(false);
  });
  it('mauCuaPoi vẫn là cổng chào sau khi đổi tên', () => {
    expect(mauCuaPoi(poi('KDL Lâm Viên Núi Cấm'))).toBe('cong-chao');
    expect(mauCuaPoi(poi(TEN_CONG_VIEN_NUOC))).toBe('cong-chao');
  });
  it('điểm xuất phát vẫn là cổng khu sau khi đổi tên', () => {
    const ds = [poi('Chùa Vạn Linh', 5), poi(TEN_CONG_VIEN_NUOC, 24)];
    expect(diemXuatPhat(ds)?.ten).toBe(TEN_CONG_VIEN_NUOC);
  });
  it('laDiaDanhCvn: đề xuất bố cục cho địa danh khu Núi Cấm / công viên nước, không cho địa danh khác', () => {
    expect(laDiaDanhCvn('KDL Lâm Viên Núi Cấm')).toBe(true);
    expect(laDiaDanhCvn(TEN_CONG_VIEN_NUOC)).toBe(true);
    expect(laDiaDanhCvn('Khu du lịch Tà Pạ')).toBe(false);
    expect(laDiaDanhCvn('Chùa Vạn Linh')).toBe(false);
  });
  it('bản dự phòng poi.json còn địa danh khu (mã cố định để studio đổi tên đúng bản ghi)', () => {
    const d = JSON.parse(readFileSync('public/data/poi.json', 'utf8')) as { diem: Poi[] };
    const p = d.diem.filter((q) => laDiaDanhCvn(q.ten));
    expect(p.map((q) => q.ma)).toEqual(['osm-n11046777432']);
  });
});

describe('CT2a - bố cục mặt bằng', () => {
  const neo = { x: -1919, z: -2491, huong: -Math.PI / 2 };
  const kq = boCucCvn(neo, [
    { loai: 'nha' as const, vong: [[-1960, -2600], [-1950, -2600], [-1950, -2590], [-1960, -2590]] },
    { loai: 'nha' as const, vong: [[-1500, -2600], [-1490, -2600], [-1490, -2590], [-1500, -2590]] },
  ]);

  it('raThe: v đi theo hướng vào khu, u sang phải', () => {
    const T = raThe({ x: 10, z: 20, huong: 0 });
    expect(T(0, 5)).toEqual([15, 20]);
    expect(T(3, 0)).toEqual([10, 23]);
  });
  it('huongVaoKhu: từ điểm trên đường tới cổng', () => {
    expect(huongVaoKhu({ x: 0, z: -10 }, { x: 0, z: 0 })).toBeCloseTo(-Math.PI / 2);
    expect(huongVaoKhu({ x: 0, z: 0 }, null)).toBeCloseTo(-Math.PI / 2);
  });
  it('đủ hạng mục kế hoạch: cổng, nhà vé, nhà xe, hồ tạo sóng, bể bơi, khu trượt, nhà hàng, lối đi', () => {
    const hm = new Set([...MAT_BANG_CVN, ...NUOC_CVN, ...NHA_CVN].map((x) => x.hm));
    for (const h of ['cong', 'nha-ve', 'nha-xe', 'ho-tao-song', 'be-boi', 'khu-truot', 'nha-hang', 'loi-di'] as const) expect(hm.has(h)).toBe(true);
  });
  it('mọi thao tác qua được bộ kiểm patch của máy chủ / trò chơi (không rơi thao tác nào)', () => {
    const r = diTruPatch(kq.ops);
    expect(r?.hong).toBe(0);
    const tong = Object.values(r!.patch.o).reduce((a, l) => a + l.length, 0);
    expect(tong).toBe(kq.ops.length);
  });
  it('mã cố định cvn-*, không trùng; thao tác tạo mang nhóm Outliner', () => {
    const tao = kq.ops.filter((t) => t.loai !== 'an');
    expect(new Set(tao.map((t) => t.id)).size).toBe(tao.length);
    for (const t of tao) { expect(t.id.startsWith(TIEN_TO_CVN)).toBe(true); expect((t as { nhom?: string }).nhom).toBe(TEN_CONG_VIEN_NUOC); }
  });
  it('mọi hạng mục nằm trong ranh khu; nước không chồng nhau', () => {
    for (const t of kq.ops) {
      const pts: D[] = 'vong' in t ? (t.vong as D[]) : 'diem' in t ? (t.diem as D[]) : 'x' in t ? [[t.x as number, t.z as number]] : [];
      if (t.loai === 'san-nen') continue;
      for (const [x, z] of pts) expect(trongDg(x, z, kq.ranh), `${t.id} (${x}, ${z})`).toBe(true);
    }
    const nuoc = kq.ops.filter((t): t is Extract<ThaoTac, { loai: 'vung' }> => t.loai === 'vung');
    for (const a of nuoc) for (const b of nuoc) if (a !== b) for (const [x, z] of a.vong) expect(trongDg(x, z, b.vong), `${a.id} trong ${b.id}`).toBe(false);
  });
  it('ẩn nhà OSM trong ranh (thao tác an, không xóa), giữ nhà ngoài ranh', () => {
    expect(kq.an).toEqual([maNha({ loai: 'nha' as const, vong: [[-1960, -2600], [-1950, -2600], [-1950, -2590], [-1960, -2590]] })]);
    const nha = [{ loai: 'nha' as const, vong: [[-1960, -2600], [-1950, -2600], [-1950, -2590], [-1960, -2590]] as D[] }];
    const ap = apPatch(diTruPatch(kq.ops)!.patch, nha as never, []);
    expect(ap.nha.length).toBe(0);
    expect(ap.matBang.length).toBe(MAT_BANG_CVN.length);
    expect(ap.congTrinhTs.length).toBe(NHA_CVN.length);
  });
  it('công trình nhìn đúng hướng: nhà vé quay mặt ra trục, tòa nhà tạo sóng nhìn về phía cổng', () => {
    const ct = (ma: string) => kq.ops.find((t) => t.id === `${TIEN_TO_CVN}${ma}`) as Extract<ThaoTac, { loai: 'cong-trinh-ts' }>;
    const mat = (h: number): D => [-Math.sin(h), -Math.cos(h)];
    // huong = -PI/2 -> vào khu = -z; phải (u+) = -x... raThe: (u, v) -> (x + v cos - u sin, z + v sin + u cos) = (x + u, z - v).
    const [mx, mz] = mat(ct('nha-tao-song').huong);
    expect(mx).toBeCloseTo(0); expect(mz).toBeCloseTo(1); // nhìn về cổng (+z)
    const [vx] = mat(ct('nha-ve').huong);
    expect(vx).toBeCloseTo(1); // nhà vé ở bên trái trục, nhìn sang phải (+x)
  });
  it('ranh khu vuông vức đủ lớn (>= 4 ha) và trong giới hạn thao tác san nền', () => {
    let dt = 0; for (let i = 0, j = RANH_CVN.length - 1; i < RANH_CVN.length; j = i, i += 1) dt += (RANH_CVN[j][0] + RANH_CVN[i][0]) * (RANH_CVN[j][1] - RANH_CVN[i][1]);
    expect(Math.abs(dt) / 2).toBeGreaterThan(40000);
  });
});

describe('CT2a - áp vào bản nháp', () => {
  const neo = { x: 0, z: 0, huong: Math.PI / 2 };
  const kq = boCucCvn(neo, [{ loai: 'nha' as const, vong: [[-5, 50], [5, 50], [5, 60], [-5, 60]] }]);
  const viTri = (t: ThaoTac): D | null => ('x' in t ? [t.x as number, t.z as number] : null);
  it('áp lại không nhân đôi; giữ thao tác ngoài bố cục; liệt kê đối tượng studio trong khu', () => {
    const cu: ThaoTac[] = [
      { loai: 'them', id: 'them-1', mo: 'thung-rac', x: 0, z: 40, xoay: 0, co: 1 },
      { loai: 'them', id: 'them-2', mo: 'thung-rac', x: 900, z: 900, xoay: 0, co: 1 },
    ];
    const a = apBoCucCvn(cu, kq, viTri);
    expect(a.trongKhu.map((t) => t.id)).toEqual(['them-1']);
    const b = apBoCucCvn(a.ds, kq, viTri);
    expect(b.ds.length).toBe(a.ds.length);
    expect(b.ds.filter((t) => t.loai === 'an').length).toBe(1);
    expect(b.ds.slice(0, 2).map((t) => t.id)).toEqual(['them-1', 'them-2']);
  });
});
