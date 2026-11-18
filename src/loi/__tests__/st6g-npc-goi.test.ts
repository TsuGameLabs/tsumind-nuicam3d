/**
 * ST6g (18/11/2026) - TRÒ CHƠI DỰNG NPC TỪ GÓI XUẤT BẢN: lõi thuần `src/loi/npc-goi.ts`. Kế hoạch 11/11 mục 5 dòng
 * "ST4g / ST5g / ST6g / ST10g" + mục 6 dòng ST6 ("CHƯA: trò chơi dựng NPC theo `huong` / `hoSo` + thay NPC cứng = ST6g").
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  BAN_KINH_NPC, CAO_NPC, TAM_HIEN, TAM_THAT, TAM_THAY_CSKV, boCskvTrung, huongNpc, locNpcGoi, mucHienNpc, quyHuong,
} from '../npc-goi';
import { hoSoHienThi } from '../npc-studio';
import type { Npc } from '../noi-dung';
import type { RanhGioi } from '../ranh-gioi';

const XA: RanhGioi = { trangThai: '', nguon: '', giayPhep: '', vong: [[[0, 0], [1000, 0], [1000, 1000], [0, 1000]]] };
const npc = (id: string, p: Partial<Npc> = {}): Npc => ({ id, ten: `NPC ${id}`, vai: 'nguoi-dan', x: 500, z: 500, thoai: [], luatIds: [], ...p });

describe('ST6g - lọc NPC của gói', () => {
  it('giữ bản ghi đúng, suy hồ sơ hiển thị + hướng; gói CŨ (không có huong / hoSo) vẫn chạy', () => {
    const ds = locNpcGoi([npc('a'), npc('b', { huong: 1.2 })], XA);
    expect(ds.map((n) => n.npc.id)).toEqual(['a', 'b']);
    expect(ds[0].huong).toBe(0);
    expect(ds[1].huong).toBeCloseTo(1.2, 6);
    // Hồ sơ v2 đầy đủ (dựng được mô hình thật), đúng bản `hoSoHienThi` của ST6.
    expect(ds[0].hoSo.v).toBe(2);
    expect(ds[0].hoSo).toEqual(hoSoHienThi(npc('a')));
    expect(typeof ds[0].hoSo.gioiTinh).toBe('string');
  });
  it('gói cũ: hồ sơ sinh TẤT ĐỊNH theo mã (lượt nào cũng ra đúng người đó), mã khác ra người khác', () => {
    const lan1 = locNpcGoi([npc('a'), npc('b'), npc('c')], XA).map((n) => JSON.stringify(n.hoSo));
    const lan2 = locNpcGoi([npc('a'), npc('b'), npc('c')], XA).map((n) => JSON.stringify(n.hoSo));
    expect(lan2).toEqual(lan1);
    expect(new Set(lan1).size).toBeGreaterThan(1);
  });
  it('hồ sơ của studio được dùng; công an mặc sắc phục dù hồ sơ ghi khác', () => {
    const hs = { ...hoSoHienThi(npc('x')), trangPhuc: 'ao-dai' as const };
    const ds = locNpcGoi([npc('x', { hoSo: hs }), npc('c', { vai: 'cskv', hoSo: hs })], XA);
    expect(ds[0].hoSo.trangPhuc).toBe('ao-dai');
    expect(ds[1].hoSo.trangPhuc).toBe('cskv');
  });
  it('bỏ bản ghi SAI mà không làm hỏng cả gói', () => {
    const ds = locNpcGoi([
      null, 'chuoi', 42, {}, { id: '', ten: 'x' }, npc('ok1'),
      { ...npc('nan'), x: Number.NaN }, { ...npc('inf'), z: Number.POSITIVE_INFINITY },
      npc('ngoai', { x: 99999, z: 99999 }), npc('ok1'), npc('ok2'),
    ], XA);
    expect(ds.map((n) => n.npc.id)).toEqual(['ok1', 'ok2']);
    expect(locNpcGoi(undefined, XA)).toEqual([]);
    expect(locNpcGoi({}, XA)).toEqual([]);
    expect(locNpcGoi([npc('a')], null).length).toBe(1); // chưa có ranh giới thì không lọc theo vùng
    expect(locNpcGoi(Array.from({ length: 500 }, (_, i) => npc(`n${i}`)), XA, 10)).toHaveLength(10);
  });
  it('hướng lạ (NaN / vô cực / ngoài vòng) được quy về (-pi, pi]', () => {
    expect(quyHuong(Number.NaN)).toBe(0);
    expect(quyHuong(Number.POSITIVE_INFINITY)).toBe(0);
    expect(quyHuong('1.2')).toBe(0);
    expect(quyHuong(undefined)).toBe(0);
    expect(quyHuong(Math.PI * 2 + 0.5)).toBeCloseTo(0.5, 6);
    expect(Math.abs(quyHuong(-Math.PI * 3))).toBeCloseTo(Math.PI, 6); // nửa vòng: +pi hay -pi đều cùng một hướng
    for (const h of [-7, -1, 0, 1, 7, 100]) { const q = quyHuong(h); expect(q).toBeGreaterThan(-Math.PI - 1e-9); expect(q).toBeLessThanOrEqual(Math.PI + 1e-9); }
  });
});

describe('ST6g - mức dựng + hướng + va chạm', () => {
  it('gần thì mô hình THẬT, xa thì hình khối, ngoài tầm thì ẩn; chưa nạp mô hình thì luôn hình khối', () => {
    expect(mucHienNpc(5, true)).toBe('that');
    expect(mucHienNpc(TAM_THAT - 1, true)).toBe('that');
    expect(mucHienNpc(TAM_THAT + 1, true)).toBe('khoi');
    expect(mucHienNpc(TAM_HIEN + 1, true)).toBe('an');
    expect(mucHienNpc(5, false)).toBe('khoi');
    expect(mucHienNpc(TAM_HIEN + 1, false)).toBe('an');
    expect(TAM_THAT).toBeLessThan(TAM_HIEN);
  });
  it('hướng: giữ `huong` của studio khi không ai tới, quay sang người tới gần', () => {
    const n = { x: 10, z: 10 };
    expect(huongNpc(n, 0.7, null)).toBeCloseTo(0.7, 6);
    // Người đứng ở -Z so với NPC: NPC nhìn về -Z nên góc 0.
    expect(huongNpc(n, 0.7, { x: 10, z: 0 })).toBeCloseTo(0, 6);
    // Người ở +X: nhìn về +X -> góc -pi/2 (quy ước (-sin h, -cos h)).
    expect(huongNpc(n, 0, { x: 20, z: 10 })).toBeCloseTo(-Math.PI / 2, 6);
  });
  it('viên nang va chạm của NPC đứng: hợp lý với người (bán kính ~0,4 m, cao ~1,7 m)', () => {
    expect(BAN_KINH_NPC).toBeGreaterThan(0.3);
    expect(BAN_KINH_NPC).toBeLessThan(0.6);
    expect(CAO_NPC).toBeGreaterThan(1.5);
    expect(CAO_NPC).toBeLessThan(2);
  });
});

describe('ST6g - NPC của studio THAY CSKV "cứng"', () => {
  const cskv = [{ x: 100, z: 100 }, { x: 400, z: 400 }, { x: 800, z: 800 }];
  it('công an của gói đứng trùng chỗ -> bỏ CSKV cứng đó, giữ các chỗ khác', () => {
    const goi = locNpcGoi([npc('c1', { vai: 'cskv', x: 105, z: 100 }), npc('c2', { vai: 'csgt', x: 400, z: 420 })], XA);
    const bo = boCskvTrung(cskv, goi);
    expect([...bo].sort()).toEqual([0, 1]);
    expect(bo.has(2)).toBe(false);
  });
  it('NPC vai KHÁC (người dân, hướng dẫn viên) không thay CSKV; gói rỗng thì không bỏ ai', () => {
    const khac = locNpcGoi([npc('d1', { vai: 'nguoi-dan', x: 100, z: 100 }), npc('h1', { vai: 'huong-dan-vien', x: 400, z: 400 })], XA);
    expect(boCskvTrung(cskv, khac).size).toBe(0);
    expect(boCskvTrung(cskv, []).size).toBe(0);
    expect(boCskvTrung([], locNpcGoi([npc('c', { vai: 'cskv' })], XA)).size).toBe(0);
  });
  it('xa hơn TAM_THAY_CSKV thì KHÔNG thay (hai người ở hai nơi khác nhau)', () => {
    const xa = locNpcGoi([npc('c', { vai: 'cskv', x: 100 + TAM_THAY_CSKV + 5, z: 100 })], XA);
    expect(boCskvTrung(cskv, xa).size).toBe(0);
    const sat = locNpcGoi([npc('c', { vai: 'cskv', x: 100 + TAM_THAY_CSKV - 1, z: 100 })], XA);
    expect(boCskvTrung(cskv, sat).has(0)).toBe(true);
  });
});

describe('ST6g - trò chơi thực sự dùng lõi này', () => {
  it('NPC của gói dựng theo hồ sơ + hướng + va chạm, có mức dựng theo khoảng cách', () => {
    const vp = readFileSync('src/tro-choi/vi-pham-npc.ts', 'utf8');
    expect(vp).toContain('locNpcGoi(g.npc, ranh)');
    expect(vp).toContain('mucHienNpc(kc, Boolean(boNv))');
    expect(vp).toContain('boNv?.tao(n.hoSo)');
    expect(vp).toContain('huongNpc(n.npc, n.huong, d)');
    expect(vp).toContain('nuaY: CAO_NPC / 2');
    // Không còn đoán trang phục theo vai (bảng `TP` của bản trước ST6g).
    expect(vp).not.toContain("TP[npc.vai]");
  });
  it('CSKV "cứng" bị thay được bỏ trong vòng lặp khung', () => {
    expect(readFileSync('src/tro-choi/canh-sat.ts', 'utf8')).toContain('boCskvTrung(dsCskv, nc.npcGoi())');
    expect(readFileSync('src/tro-choi/vong-lap.ts', 'utf8')).toContain('const biThay = cskvBiThay(dt);');
  });
});
