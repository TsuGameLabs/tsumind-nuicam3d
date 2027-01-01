/** LO-0130: phép dò ô cấm không đụng tấm địa hình của Rapier nhưng cho CÙNG kết quả; giao diện nhẹ trên điện thoại. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { giaoDienNhe } from '../chat-luong';
import { caoTai, datChamCau, docTai, maTranRapier, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { BAN_KINH_DO, taoVatLy } from '../vat-ly';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
const bin = readFileSync('public/data/dia-hinh.bin');
const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));

describe('datChamCau thay phép dò hình của Rapier', () => {
  it('khớp Rapier trên địa hình thật, cả chỗ thoải lẫn chỗ dốc nhất', async () => {
    const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
    await RAPIER.init();
    const world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    world.createCollider(RAPIER.ColliderDesc.heightfield(d.hang - 1, d.cot - 1, maTranRapier(d), { x: d.rong, y: 1, z: d.dai }));
    world.step();
    // 4000 điểm rải đều theo dãy cố định: lấy 12 điểm dốc nhất + 12 điểm đầu dãy, mỗi điểm thử bốn độ cao tâm.
    const diem = Array.from({ length: 4000 }, (_, i) => ({
      x: (((i * 0.618034) % 1) - 0.5) * d.rong * 0.9, z: (((i * 0.754878) % 1) - 0.5) * d.dai * 0.9,
    }));
    const doc = [...diem].sort((a, b) => docTai(d, b.x, b.z) - docTai(d, a.x, a.z)).slice(0, 12);
    const cau = new RAPIER.Ball(BAN_KINH_DO);
    let cham = 0;
    let lech = 0;
    for (const p of [...doc, ...diem.slice(0, 12)]) {
      for (const cao of [0.3, 0.55, 0.7, 0.95]) {
        const y = caoTai(d, p.x, p.z) + cao;
        const that = world.intersectionWithShape({ x: p.x, y, z: p.z }, { x: 0, y: 0, z: 0, w: 1 }, cau) !== null;
        if (that) cham += 1;
        if (datChamCau(d, p.x, y, p.z, BAN_KINH_DO) !== that) lech += 1;
      }
    }
    expect(cham).toBeGreaterThan(20);
    expect(cham).toBeLessThan(96);
    expect(lech).toBe(0);
  }, 60_000);

  it('camTai vẫn chặn ở hộp cản và cho qua chỗ trống', async () => {
    const cao = caoTai(d, 3000, 0);
    const vl = await taoVatLy(d, { x: 3050, z: 0, cao: caoTai(d, 3050, 0) });
    vl.themHop({ x: 3000, y: cao + 1, z: 0, nuaX: 1, nuaY: 3, nuaZ: 1, huong: 0 });
    vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    expect(vl.camTai(3001.2, 0, caoTai(d, 3001.2, 0))).toBe(true);
    expect(vl.camTai(3010, 0, caoTai(d, 3010, 0))).toBe(false);
  }, 60_000);
});

describe('giao diện nhẹ', () => {
  it('máy cảm ứng ở mọi mức; máy khác chỉ ở mức Thấp', () => {
    expect([giaoDienNhe('cao', true), giaoDienNhe('thap', false), giaoDienNhe('vua', false)]).toEqual([true, true, false]);
  });
  it('CSS tắt kính mờ và dải sáng dưới tên địa danh', () => {
    const css = readFileSync('src/tham-quan.css', 'utf8');
    expect(css).toMatch(/html\.gd-nhe \*, html\.gd-nhe ::backdrop \{[^}]*backdrop-filter: none !important/);
    expect(css).toMatch(/html\.gd-nhe #dia-danh h2::after \{ animation: none/);
  });
});
