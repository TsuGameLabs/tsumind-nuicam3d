/** Đợt 4, Phase B5: NPC sinh từ seed bằng hồ sơ v2; ngân sách tam giác; 1.000 hồ sơ ngẫu nhiên đều dựng được, không chồng lớp áo / quần. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { LUOI_DONG, luoiHien } from '../nhan-vat-that';
import { TRAN_TAM_GIAC_NV, hoSoNpc } from '../nhan-vat-npc';
import { ngauNhienNv } from '../nhan-vat-modal';
import { chuanHoaV2, type HoSoV2 } from '../nhan-vat-v2';

const docTho = (g: string) => {
  const b = readFileSync(`tai-nguyen-goc/models/nhan-vat-${g}.glb`);
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  const tg = new Map<string, number>();
  for (const nd of j.nodes) if (nd.mesh !== undefined) tg.set(nd.name, j.meshes[nd.mesh].primitives.reduce((s: number, p: { indices: number }) => s + j.accessors[p.indices].count / 3, 0));
  return { nut: new Set<string>(j.nodes.map((n: { name: string }) => n.name)), tg };
};
const THO = { nu: docTho('nu'), nam: docTho('nam') };
const DUOI = ['quan', 'quan-rong', 'quan-lung', 'quan-dui', 'quan-boi', 'xa-rong'];

const kiemHoSo = (h: HoSoV2) => {
  const { bat } = luoiHien(h);
  const tep = THO[h.gioiTinh];
  for (const l of bat) expect(tep.nut.has(l), `${h.gioiTinh}: thiếu lưới ${l}`).toBe(true);
  expect([...bat].filter((l) => l.startsWith('ao-')).length, JSON.stringify(h)).toBeLessThanOrEqual(1);
  expect([...bat].filter((l) => DUOI.includes(l)).length, `lớp dưới: ${[...bat].join(',')}`).toBe(1);
  // Tam giác cả khi lưới động (mũ bảo hiểm, máy ảnh, hoa) cùng bật - trường hợp xấu nhất.
  const tong = [...bat, ...LUOI_DONG].reduce((s, l) => s + (tep.tg.get(l) ?? 0), 0);
  expect(tong).toBeLessThanOrEqual(TRAN_TAM_GIAC_NV.thap);
  return tong;
};

describe('NPC từ seed', () => {
  it('tất định: cùng (điểm, thứ tự) ra cùng người; người khác nhau thì khác', () => {
    expect(JSON.stringify(hoSoNpc(3, 1))).toBe(JSON.stringify(hoSoNpc(3, 1)));
    const ds = new Set(Array.from({ length: 50 }, (_, i) => JSON.stringify(hoSoNpc(i, 0))));
    expect(ds.size).toBe(50);
  });
  it('đa dạng: đủ hai giới, nhiều kiểu tóc, có người đổi slot, có hoa văn, có biểu cảm khác bình thường', () => {
    const ds = Array.from({ length: 300 }, (_, n) => hoSoNpc(n % 60, Math.floor(n / 60)));
    expect(new Set(ds.map((h) => h.gioiTinh)).size).toBe(2);
    expect(new Set(ds.map((h) => h.toc)).size).toBeGreaterThanOrEqual(8);
    expect(ds.some((h) => h.ao !== 'theo-bo') && ds.some((h) => h.hoaVanAo !== 'tron') && ds.some((h) => h.bieuCam !== 'binh-thuong')).toBe(true);
    expect(ds.every((h) => !['tuc-gian', 'ham-huc', 'buon'].includes(h.bieuCam))).toBe(true);
    expect(ds.every((h) => h.trangPhuc !== 'cskv')).toBe(true);
  });
});

describe('1.000 hồ sơ ngẫu nhiên', () => {
  it('NPC + ngẫu nhiên của người chơi: mọi lưới có trong tệp, một áo, một lớp dưới, <= trần tam giác mức Thấp', () => {
    let r = 12345;
    const rnd = () => { r = (r * 1664525 + 1013904223) % 4294967296; return r / 4294967296; };
    let max = 0;
    for (let n = 0; n < 500; n += 1) max = Math.max(max, kiemHoSo(hoSoNpc(n % 97, Math.floor(n / 97))));
    let h = chuanHoaV2({});
    for (let n = 0; n < 500; n += 1) { h = ngauNhienNv(chuanHoaV2({ ...h, gioiTinh: n % 2 ? 'nam' : 'nu' }), new Set(), rnd); max = Math.max(max, kiemHoSo(h)); }
    expect(max).toBeGreaterThan(9000); // thước đo có thật (thân đã 6.000)
  });
  it('mọi bộ trang phục x mọi slot (kể cả cảnh sát khu vực của NPC) đều hợp lệ', () => {
    for (const trangPhuc of ['du-khach', 'trekking', 'ao-ba-ba', 'ao-dai', 'khmer', 'cskv'] as const)
      for (const quan of ['theo-bo', 'dai', 'ong-loe', 'lung', 'dui', 'boi', 'vay', 'chan-vay'] as const)
        for (const gioiTinh of ['nam', 'nu'] as const) kiemHoSo(chuanHoaV2({ trangPhuc, quan, gioiTinh, ao: 'polo', mu: 'non-coi', che: 'khan' }));
  });
});

describe('dung lượng sau đợt B', () => {
  it('gzip bản phát hành không phình quá 30% so với trước đợt B (bản R5: nữ 1.030.000 B gzip là MỐC đo 16/10)', () => {
    const mf = JSON.parse(readFileSync('public/models/manifest.json', 'utf8'));
    const gz = gzipSync(readFileSync(`public${mf.tep['nhan-vat-nu'].duong}`), { level: 9 }).byteLength;
    expect(gz).toBeLessThan(MOC_GZIP_TRUOC_B * 1.3);
  });
});
const MOC_GZIP_TRUOC_B = 1_030_000;
