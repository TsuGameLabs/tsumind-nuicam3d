import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BIEN_NHUN, CAO_CHON, TAM_BAM, TAM_DAU, TAM_GOI_Y, coCauHoi, dauCuaNpc, goiYTroChuyen, nhunDau, npcGanNhat, phaTuMa, tiaTrungNpc } from '../npc-cau-hoi';

const nut = (cauHoiIds?: string[]) => ({ id: 'a', chu: 'Chào', tiep: [], cauHoiIds });

describe('NPC1 - dấu trên đầu', () => {
  it('"?" chỉ cho NPC có câu hỏi, "!" (nhiệm vụ) ưu tiên', () => {
    expect(dauCuaNpc({ thoai: [nut(), nut(['c1'])] })).toBe('?');
    expect(dauCuaNpc({ thoai: [nut(), nut([])] })).toBeNull();
    expect(dauCuaNpc({ thoai: [nut()] }, true)).toBe('!');
    expect(coCauHoi({ thoai: [] })).toBe(false);
  });
  it('nhún nhẹ, pha tất định theo mã', () => {
    for (let t = 0; t < 5; t += 0.37) expect(Math.abs(nhunDau(t, 1))).toBeLessThanOrEqual(BIEN_NHUN + 1e-9);
    expect(phaTuMa('cskv-1')).toBe(phaTuMa('cskv-1'));
    expect(phaTuMa('cskv-1')).not.toBe(phaTuMa('cskv-2'));
    expect(phaTuMa('x')).toBeGreaterThanOrEqual(0);
    expect(phaTuMa('x')).toBeLessThan(6.29);
  });
  it('tầm: dấu 40 m, gợi ý 3,5 m (như nút cũ), bấm trong 8 m', () => {
    expect(TAM_DAU).toBe(40);
    expect(TAM_GOI_Y).toBe(3.5);
    expect(TAM_BAM).toBeGreaterThan(TAM_GOI_Y);
  });
});

describe('NPC1 - tia chọn NPC', () => {
  const ds = [{ x: 10, y: 0, z: 0 }, { x: 20, y: 0, z: 0 }];
  it('trúng NPC gần nhất trên đường tia', () => {
    expect(tiaTrungNpc(0, 1, 0, 1, 0, 0, ds, 100)).toBe(0);
    expect(tiaTrungNpc(30, 1, 0, -1, 0, 0, ds, 100)).toBe(1);
  });
  it('vật cản (toiDa) che NPC thì không trúng', () => {
    expect(tiaTrungNpc(0, 1, 0, 1, 0, 0, ds, 5)).toBe(-1);
  });
  it('trượt bên cạnh / trên đầu / dưới chân thì không trúng', () => {
    expect(tiaTrungNpc(0, 1, 2, 1, 0, 0, ds, 100)).toBe(-1);
    expect(tiaTrungNpc(0, CAO_CHON + 0.5, 0, 1, 0, 0, [ds[0]], 100)).toBe(-1);
    expect(tiaTrungNpc(0, -0.5, 0, 1, 0, 0, [ds[0]], 100)).toBe(-1);
  });
  it('camera nhìn từ trên xuống trúng nắp đầu', () => {
    expect(tiaTrungNpc(10, 10, 0, 0, -1, 0, ds, 100)).toBe(0);
    const n = Math.hypot(1, 1);
    expect(tiaTrungNpc(5, 7, 0, 1 / n, -1 / n, 0, ds, 100)).toBe(0);
  });
  it('tia hướng ngược không trúng', () => {
    expect(tiaTrungNpc(0, 1, 0, -1, 0, 0, ds, 100)).toBe(-1);
  });
});

describe('NPC1 - NPC gần + gợi ý + giao diện', () => {
  it('NPC gần nhất trong tầm', () => {
    const ds = [{ x: 0, z: 3 }, { x: 0, z: 1 }, { x: 0, z: 9 }];
    expect(npcGanNhat(ds, 0, 0, TAM_GOI_Y)).toBe(1);
    expect(npcGanNhat(ds, 0, 20, TAM_GOI_Y)).toBe(-1);
  });
  it('gợi ý theo thiết bị, có bản tiếng Anh', () => {
    const tu = readFileSync('src/loi/tu-dien-en.ts', 'utf8');
    for (const c of [true, false]) expect(tu).toContain(`"${goiYTroChuyen(c)}":`);
    expect(goiYTroChuyen(false)).toContain('E');
  });
  it('gợi ý KHÔNG phải nút (chạm xuyên xuống cảnh), hộp mở qua lớp nổi, đuôi bong bóng dùng chung', () => {
    const html = readFileSync('tham-quan.html', 'utf8');
    expect(html).toContain('<p id="npc-noi" role="status" hidden>');
    expect(html).not.toContain('<button type="button" id="npc-noi"');
    expect(html).toContain('class="ht-ten"><span class="ht-ten-chu"></span></h2>');
    const css = readFileSync('src/tham-quan.css', 'utf8');
    expect(css).toMatch(/#npc-noi \{ pointer-events: none;/);
    expect(css).toContain('#hoi-dap-npc { overflow: visible; }');
    const vp = readFileSync('src/tro-choi/vi-pham-npc.ts', 'utf8');
    expect(vp).toContain("ganDuoiBong(hoi('#hoi-dap-npc-td'))");
    expect(vp).toContain("ganDuoiBong(hoi('#hoi-thoai .hoi-thoai-ten'))");
    expect(vp).toMatch(/moHoiThoai\([^\n]*moHop\)\)/);
    expect(readFileSync('src/giao-dien/hoi-thoai.ts', 'utf8')).not.toContain('hop.showModal()');
    expect(readFileSync('src/tro-choi/dieu-khien-phim.ts', 'utf8')).toContain("if (!nc.troChuyenNpc()) xuongXe();");
    expect(readFileSync('src/tro-choi/bang-dia-danh.ts', 'utf8')).toContain('if (nc.bamTrungNpc(may.position, vBam, kc ?? 1500)) return;');
  });
});
