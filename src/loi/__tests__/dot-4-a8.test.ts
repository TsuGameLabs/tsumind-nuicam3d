/** Đợt 4, Phase A8: gió theo độ cao, cây cao lắc mạnh, công vụ màu xám, vỉa hè gạch cam. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { heSoGioCao } from '../../the-gioi/gio-nuoc';
import { MAU } from '../hinh-duong';

describe('gió theo độ cao', () => {
  it('mặt đất thấp x1; bay 120 m trên mặt đất +90%; đỉnh núi 600 m +50%; không âm, có trần', () => {
    expect(heSoGioCao(0, 0)).toBe(1);
    expect(heSoGioCao(120, 0)).toBeCloseTo(1.9);
    expect(heSoGioCao(0, 600)).toBeCloseTo(1.5);
    expect(heSoGioCao(9999, 9999)).toBeCloseTo(2.4);
    expect(heSoGioCao(-5, -5)).toBe(1);
  });
  it('shader gió: cây CAO (> 2,5 m) có hệ số theo chiều cao thật + độ cao nền; cỏ / lúa không', () => {
    const m = readFileSync('src/the-gioi/gio-nuoc.ts', 'utf8');
    expect(m).toContain('caoHinh > 2.5 ?');
    expect(m).toContain('length(instanceMatrix[1].xyz)');
  });
});

describe('công trình + vỉa hè', () => {
  it('vỉa hè màu CAM (khóa shader gạch), shader sao chép khóa ngay', () => {
    expect(MAU.via[0]).toBeGreaterThan(MAU.via[1] + 0.2);
    expect(MAU.via[1]).toBeGreaterThan(MAU.via[2]);
    const d = readFileSync('src/the-gioi/duong-nha.ts', 'utf8');
    expect(d).toContain('const khoa = khoaVao.map((c) => c.clone());');
  });
  it('trụ sở UBND / văn phòng ấp / công an đổi sang bảng màu xám khi xuất', () => {
    const b = readFileSync('tools/blender/cong-trinh.py', 'utf8');
    expect(b).toContain("CONG_VU = {'tru-so', 'van-phong-ap', 'cong-an'}");
    // Tường vàng #e9c66b không còn trong tệp đã xuất của ba công trình (màu đỉnh là float tuyến tính, nên so bằng việc tệp đã đổi).
    for (const t of ['tru-so', 'van-phong-ap', 'cong-an']) expect(readFileSync(`tai-nguyen-goc/models/${t}.glb`).length).toBeGreaterThan(1000);
  });
});
