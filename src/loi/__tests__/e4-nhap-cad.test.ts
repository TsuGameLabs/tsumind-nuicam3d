/**
 * E4 (29/11/2026) - NHẬP CAD: hai thực thể DXF còn thiếu sau đợt 9 Q19 (`docDxf` chỉ đọc LINE / LWPOLYLINE / POLYLINE / POINT).
 *   3DFACE: tam giác / tứ giác -> vùng, cao độ trung bình ở `thuocTinh.z`.
 *   INSERT: tham chiếu BLOCK - bung thực thể của block theo điểm chèn + tỉ lệ + góc xoay, lớp `0` theo lớp của INSERT, lồng có chặn.
 * Phần đã có từ Q12 / Q19 (GLB / glTF / OBJ + MTL / FBX / DAE / 3DM, GeoJSON / KML / GPX / Shapefile, 4 hệ tọa độ, quy trình
 * kiểm -> chuẩn hóa -> tối ưu -> báo cáo) KHÔNG làm lại - xem `dot-9-q12.test.ts` và `dot-9-q19.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { docDxf } from '../nhap-gis';

const dxf = (...d: string[]) => d.join('\n');
const ENT = ['0', 'SECTION', '2', 'ENTITIES'];
const HET = ['0', 'ENDSEC', '0', 'EOF'];

describe('E4 - DXF 3DFACE', () => {
  it('tứ giác -> vùng 4 đỉnh; cao độ trung bình vào thuocTinh.z', () => {
    const r = docDxf(dxf(...ENT, '0', '3DFACE', '8', 'MAI_NHA',
      '10', '0', '20', '0', '30', '4',
      '11', '4', '21', '0', '31', '4',
      '12', '4', '22', '3', '32', '6',
      '13', '0', '23', '3', '33', '6', ...HET));
    expect(r).toHaveLength(1);
    expect(r[0].kieu).toBe('vung');
    expect(r[0].lop).toBe('MAI_NHA');
    expect(r[0].toaDo).toEqual([[0, 0], [4, 0], [4, 3], [0, 3]]);
    expect(r[0].thuocTinh.z).toBe(5);
  });

  it('góc 4 trùng góc 3 (quy ước tam giác của DXF) -> vùng 3 đỉnh, không ra đỉnh lặp', () => {
    const r = docDxf(dxf(...ENT, '0', '3DFACE', '8', 'SAN',
      '10', '0', '20', '0', '11', '2', '21', '0', '12', '1', '22', '2', '13', '1', '23', '2', ...HET));
    expect(r[0].toaDo).toEqual([[0, 0], [2, 0], [1, 2]]);
    expect(r[0].thuocTinh.z).toBeUndefined();
  });

  it('mặt suy biến (chỉ 2 đỉnh khác nhau) bị bỏ, không sinh vùng rác', () => {
    const r = docDxf(dxf(...ENT, '0', '3DFACE', '8', 'X',
      '10', '0', '20', '0', '11', '1', '21', '1', '12', '1', '22', '1', '13', '1', '23', '1', ...HET));
    expect(r).toEqual([]);
  });
});

describe('E4 - DXF INSERT (tham chiếu BLOCK)', () => {
  const BL = (ten: string, ...than: string[]) => ['0', 'SECTION', '2', 'BLOCKS',
    '0', 'BLOCK', '2', ten, '10', '0', '20', '0', ...than, '0', 'ENDBLK', '0', 'ENDSEC'];

  it('bung thực thể của block theo điểm chèn + tỉ lệ + góc xoay 90 độ', () => {
    const r = docDxf(dxf(
      ...BL('CONG_DEN', '0', 'LINE', '8', 'HA_TANG', '10', '0', '20', '0', '11', '1', '21', '0'),
      ...ENT, '0', 'INSERT', '8', 'HA_TANG', '2', 'CONG_DEN', '10', '10', '20', '20', '41', '2', '42', '2', '50', '90', ...HET));
    expect(r).toHaveLength(1);
    expect(r[0].kieu).toBe('duong');
    // (0,0) -> điểm chèn; (1,0) scale 2 = (2,0), xoay 90 độ = (0,2), dời = (10,22).
    expect(r[0].toaDo[0][0]).toBeCloseTo(10);
    expect(r[0].toaDo[0][1]).toBeCloseTo(20);
    expect(r[0].toaDo[1][0]).toBeCloseTo(10);
    expect(r[0].toaDo[1][1]).toBeCloseTo(22);
  });

  it('điểm gốc của block được trừ trước khi xoay / co giãn', () => {
    const r = docDxf(dxf(
      '0', 'SECTION', '2', 'BLOCKS', '0', 'BLOCK', '2', 'MOC', '10', '5', '20', '5',
      '0', 'POINT', '8', 'MOC_DO', '10', '5', '20', '5', '0', 'ENDBLK', '0', 'ENDSEC',
      ...ENT, '0', 'INSERT', '2', 'MOC', '10', '100', '20', '200', ...HET));
    expect(r[0].toaDo).toEqual([[100, 200]]);
  });

  it('thực thể trong block mang lớp `0` thì THEO lớp của INSERT (quy ước DXF)', () => {
    const r = docDxf(dxf(
      ...BL('HANG_RAO', '0', 'LINE', '8', '0', '10', '0', '20', '0', '11', '1', '21', '1'),
      ...ENT, '0', 'INSERT', '8', 'RANH_GIOI', '2', 'HANG_RAO', '10', '0', '20', '0', ...HET));
    expect(r[0].lop).toBe('RANH_GIOI');
    expect(r[0].thuocTinh.lop).toBe('RANH_GIOI');
  });

  it('INSERT trỏ tới block không có thật -> bỏ qua, không ném lỗi', () => {
    expect(docDxf(dxf(...ENT, '0', 'INSERT', '2', 'KHONG_CO', '10', '0', '20', '0', ...HET))).toEqual([]);
  });

  it('block lồng nhau: bung đúng hai cấp, và block tự chèn chính nó KHÔNG lặp vô hạn', () => {
    const hai = docDxf(dxf(
      '0', 'SECTION', '2', 'BLOCKS',
      '0', 'BLOCK', '2', 'TRONG', '10', '0', '20', '0', '0', 'POINT', '8', 'P', '10', '1', '20', '0', '0', 'ENDBLK',
      '0', 'BLOCK', '2', 'NGOAI', '10', '0', '20', '0', '0', 'INSERT', '2', 'TRONG', '10', '10', '20', '0', '0', 'ENDBLK',
      '0', 'ENDSEC',
      ...ENT, '0', 'INSERT', '2', 'NGOAI', '10', '100', '20', '0', ...HET));
    expect(hai).toHaveLength(1);
    expect(hai[0].toaDo[0][0]).toBeCloseTo(111);

    const vong = docDxf(dxf(
      '0', 'SECTION', '2', 'BLOCKS', '0', 'BLOCK', '2', 'TU_CHEN', '10', '0', '20', '0',
      '0', 'POINT', '8', 'P', '10', '1', '20', '1',
      '0', 'INSERT', '2', 'TU_CHEN', '10', '1', '20', '1', '0', 'ENDBLK', '0', 'ENDSEC',
      ...ENT, '0', 'INSERT', '2', 'TU_CHEN', '10', '0', '20', '0', ...HET));
    expect(vong.length).toBeGreaterThan(0);
    expect(vong.length).toBeLessThan(10);   // chặn độ sâu 4 cấp - không treo trình duyệt
  });
});

describe('E4 - không làm hỏng phần đã có của Q19', () => {
  it('LINE / LWPOLYLINE khép / POLYLINE + VERTEX / POINT vẫn đúng thứ tự và lớp', () => {
    const r = docDxf(dxf(...ENT, '0', 'LINE', '8', 'GIAO_THONG', '10', '1', '20', '2', '11', '3', '21', '4',
      '0', 'LWPOLYLINE', '8', 'THUA_DAT', '70', '1', '10', '0', '20', '0', '10', '5', '20', '0', '10', '5', '20', '5',
      '0', 'POLYLINE', '8', 'KENH', '70', '0', '0', 'VERTEX', '10', '0', '20', '0', '0', 'VERTEX', '10', '9', '20', '9', '0', 'SEQEND',
      '0', 'POINT', '8', 'MOC', '10', '7', '20', '8', ...HET));
    expect(r.map((d) => `${d.kieu}:${d.lop}`)).toEqual(['duong:GIAO_THONG', 'vung:THUA_DAT', 'duong:KENH', 'diem:MOC']);
    expect(r[2].toaDo).toEqual([[0, 0], [9, 9]]);
  });

  it('tệp không có SECTION / ENTITIES (danh sách thực thể trần) vẫn đọc được', () => {
    expect(docDxf(dxf('0', 'POINT', '8', 'A', '10', '1', '20', '2', '0', 'EOF'))).toHaveLength(1);
  });
});
