import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CAC_LOAI_XE_TD, KICH_XE_TD, XE_CHI_TU_DONG, laMayCongTrinh, loaiXeTheoDuong, type LoaiXeTD } from '../phuong-tien';
import { TOC_XE } from '../giao-thong';
import { thongSoDenDuong } from '../den-duong';
import { nguonGame } from './nguon-game';

const dem = (f: (r: number) => LoaiXeTD) => { const m = new Map<string, number>(); for (let i = 0; i < 1000; i += 1) { const l = f((i + 0.5) / 1000); m.set(l, (m.get(l) ?? 0) + 1); } return m; };

describe('Đợt 9 Q7 - Z27 xe chở hàng + máy công trình theo loại đường', () => {
  it('đường lớn có xe tải / xe ben / xe cẩu, không có máy công trình', () => {
    const m = dem((r) => loaiXeTheoDuong(r, { rong: 8, cap: 'secondary' }));
    expect((m.get('xe-tai') ?? 0) + (m.get('xe-ben') ?? 0)).toBeGreaterThan(80);
    for (const l of ['may-cay', 'may-ui', 'may-xuc']) expect(m.get(l) ?? 0).toBe(0);
  });
  it('đường ruộng: máy cày là chính, có máy xúc / máy ủi, không xe khách / ô tô', () => {
    const m = dem((r) => loaiXeTheoDuong(r, { rong: 3.5, cap: 'track', ganRuong: true }));
    expect(m.get('may-cay') ?? 0).toBeGreaterThan(350);
    expect((m.get('may-xuc') ?? 0) + (m.get('may-ui') ?? 0)).toBeGreaterThan(50);
    for (const l of ['xe-khach', 'o-to', 'xe-tai']) expect(m.get(l) ?? 0).toBe(0);
  });
  it('đường thi công: chỉ máy công trình + xe ben / xe cẩu; đường xóm không ruộng như cũ (không xe lớn)', () => {
    const m = dem((r) => loaiXeTheoDuong(r, { rong: 7, cap: 'tertiary', thiCong: true }));
    expect([...m.keys()].every((l) => ['may-xuc', 'may-ui', 'xe-ben', 'can-cau'].includes(l))).toBe(true);
    const x = dem((r) => loaiXeTheoDuong(r, { rong: 4, cap: 'residential' }));
    for (const l of [...XE_CHI_TU_DONG, 'o-to', 'xe-khach']) expect(x.get(l) ?? 0).toBe(0);
  });
  it('kích thước + tốc độ cho mọi loại; máy công trình chậm (< 20 km/h); có mô hình Blender + tệp đã đóng gói', () => {
    const tep = (JSON.parse(readFileSync('public/models/manifest.json', 'utf8')) as { tep: Record<string, { tamGiac: number }> }).tep;
    const py = readFileSync('tools/blender/xe.py', 'utf8');
    for (const l of CAC_LOAI_XE_TD) {
      expect(KICH_XE_TD[l].dai).toBeGreaterThan(1);
      expect(TOC_XE[l]).toBeGreaterThan(0);
      if (laMayCongTrinh(l)) expect(TOC_XE[l] * 3.6).toBeLessThan(20);
    }
    for (const l of XE_CHI_TU_DONG) { expect(tep[l]?.tamGiac, l).toBeLessThanOrEqual(2000); expect(py).toContain(`xong('${l}'`); }
  });
  it('xe tự động tấp lề kiểm tra lốp: người lái ra đứng cạnh bánh trước; tuyến qua ruộng xét bằng cùng phép với lớp lúa', () => {
    const x = readFileSync('src/the-gioi/xe-co.ts', 'utf8');
    expect(x).toContain('if (bam(x.ma, luotLop, 71) < 0.1) x.dauLop = 18;');
    expect(nguonGame()).toContain('(x, z) => laRuong(x, z, vaoRuong)');
  });
});

describe('Đợt 9 Q7 - Z28 đèn đường không chia đôi mặt đường', () => {
  it('vùng sáng ÔM mặt đất + độ lệch decal, chọn đèn GẦN nhất; đèn thật dịu, mép nón mềm', () => {
    const h = readFileSync('src/the-gioi/ha-tang.ts', 'utf8');
    expect(h).not.toContain('new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), vlVung');
    expect(h).toContain("mvPosition.xyz += normalize(-mvPosition.xyz) * 0.8;");
    expect(h).toContain('gienVs.sort(');
    expect(h).toContain("new THREE.SpotLight('#ffd7a0', 0, 30, 1.0, 1, 2)");
    expect(thongSoDenDuong(6).cuongDo).toBeLessThan(70);
  });
});
