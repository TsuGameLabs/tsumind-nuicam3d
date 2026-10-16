/**
 * ĐỢT 3 ngày 14/10/2026 - PHASE 4: nón cối, bàn tay nắm khi ngồi lái, tay / chân người lái tự động hướng RA TRƯỚC, mũ bảo hiểm cho
 * người lái xe máy tự động. Đọc thẳng tệp `.glb` đã dựng bằng Blender.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { NHAN_MU, chuanHoa } from '../nhan-vat';
import { luoiHien } from '../nhan-vat-that';
import { GOC_CHAN_NGOI, GOC_TAY_NGOI } from '../../the-gioi/nhan-vat';
import { TU_DIEN_EN } from '../tu-dien-en';

interface Glb { nodes: Array<{ name?: string; mesh?: number }>; animations?: Array<{ name: string; channels: Array<{ target: { node: number; path: string } }> }> }
const docGlb = (duong: string): Glb => {
  const b = readFileSync(duong);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as Glb;
};

describe('nón cối', () => {
  it('là một lựa chọn của "Mũ, nón", có bản dịch, bật đúng lưới', () => {
    expect(NHAN_MU['non-coi']).toBe('Nón cối');
    expect(TU_DIEN_EN['Nón cối']).toBeTruthy();
    expect(chuanHoa({ mu: 'non-coi' }).mu).toBe('non-coi');
    expect([...luoiHien({ toc: 'ngan', trangPhuc: 'du-khach', mu: 'non-coi' }).bat]).toContain('non-coi');
  });
  for (const g of ['nu', 'nam']) {
    it(`tệp nhân vật ${g} có lưới non-coi`, () => {
      expect(docGlb(`tai-nguyen-goc/models/nhan-vat-${g}.glb`).nodes.some((n) => n.name === 'non-coi' && n.mesh !== undefined)).toBe(true);
    });
  }
});

describe('bàn tay nắm khi ngồi lái', () => {
  for (const g of ['nu', 'nam']) {
    it(`${g}: hoạt ảnh "ngoi" xoay đủ ba đốt của bốn ngón mỗi tay + ngón cái`, () => {
      const t = docGlb(`tai-nguyen-goc/models/nhan-vat-${g}.glb`);
      const ngoi = t.animations?.find((a) => a.name === 'ngoi');
      expect(ngoi).toBeTruthy();
      const ten = new Set(ngoi!.channels.filter((c) => c.target.path === 'rotation').map((c) => t.nodes[c.target.node].name));
      for (const ben of ['l', 'r']) {
        for (const f of ['index', 'middle', 'ring', 'pinky']) for (const k of [1, 2, 3]) expect(ten.has(`${f}_0${k}_${ben}`), `${f}_0${k}_${ben}`).toBe(true);
        expect(ten.has(`thumb_02_${ben}`)).toBe(true);
      }
    });
  }
});

describe('người lái tự động (hình khối)', () => {
  it('tay và chân khi ngồi xe xoay RA TRƯỚC (góc dương; mặt trước là -Z) - gốc rễ "tay đặt ra sau lưng"', () => {
    expect(GOC_TAY_NGOI).toBeGreaterThan(0.5);
    expect(GOC_CHAN_NGOI).toBeGreaterThan(0.5);
    // Tay buông theo -Y, xoay quanh X góc a: đầu dưới tới z = -sin(a) * dài -> âm = phía trước.
    expect(-Math.sin(GOC_TAY_NGOI)).toBeLessThan(0);
  });
  it('mã nguồn: người lái xe máy tự động đội mũ bảo hiểm', () => {
    expect(readFileSync('src/the-gioi/xe-co.ts', 'utf8')).toContain("mu: canMuBaoHiem(loai) ? 'bao-hiem'");
  });
});

describe('dáng gọn (kịch bản Blender)', () => {
  it('có mục tiêu hình thu vai, hông, mông, đùi; khép chân trong mọi tư thế đi đứng; áo dài ôm thân', () => {
    const py = readFileSync('tools/blender/nhan-vat.py', 'utf8');
    for (const k of ['measure-shoulder-dist-decr', 'hip-scale-horiz-decr', 'buttocks-volume-decr', 'measure-thigh-circ-decr', '-leg-valgus-incr']) expect(py).toContain(k);
    expect(py).toContain("xoay(ra, 'thigh_' + ben, [('Y', dau * KHEP), ('X', -dau * bien_chan * s)])");
    expect(py).toMatch(/may_do\('ao-dai', vung_ao\(True, gau=Z_EO - 0\.03, co=Z_CO \+ 0\.035\), 0\.017/);
    // Ba lô bám đường cong lưng theo từng hàng.
    expect(py).toContain('y0 = ys + 0.05');
  });
});
