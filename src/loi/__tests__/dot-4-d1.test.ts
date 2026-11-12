/** Đợt 4, Phase D1: lược đồ WorldPatch (gom ô 256 m, di trú, kiểm), định danh đối tượng sinh, áp patch lên dữ liệu sinh. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PHIEN_BAN_PATCH, apPatch, diTruPatch, khoaO, maDuong, maNha } from '../the-gioi-patch';

const NHA = JSON.parse(readFileSync('public/data/nha.json', 'utf8')).nha;
const DUONG = JSON.parse(readFileSync('public/data/duong.json', 'utf8')).duong;

describe('định danh đối tượng sinh', () => {
  it('duy nhất trên dữ liệu thật + tất định', () => {
    const idN = NHA.map(maNha); const idD = DUONG.map(maDuong);
    expect(new Set(idN).size).toBe(idN.length);
    expect(new Set(idD).size).toBe(idD.length);
    expect(maNha(NHA[0])).toBe(maNha(JSON.parse(JSON.stringify(NHA[0]))));
  });
  it('khóa ô 256 m (cả tọa độ âm)', () => {
    expect(khoaO(10, 300)).toBe('0_1');
    expect(khoaO(-1, -257)).toBe('-1_-2');
  });
});

describe('di trú + kiểm', () => {
  it('v0 (mảng phẳng) -> v1 gom ô; thao tác hỏng bị bỏ và đếm', () => {
    const r = diTruPatch([
      { loai: 'them', id: 'cay-1', mo: 'cay-xoai', x: 300, z: 10, xoay: 0, co: 1 },
      { loai: 'them', id: 'x', mo: '../../etc', x: 0, z: 0 },
      { loai: 'sua-duong', id: maDuong(DUONG[0]), gt: { tocDo: 40, rong: 999 } },
      { loai: 'vung', id: 'v1', kieu: 'khu-cam', vong: [[0, 0], [10, 0], [10, 10]] },
      { loai: 'la' },
    ])!;
    expect(r.hong).toBe(2);
    expect(r.patch.v).toBe(PHIEN_BAN_PATCH);
    expect(r.patch.o['1_0'][0]).toMatchObject({ loai: 'them', mo: 'cay-xoai' });
    const sd = Object.values(r.patch.o).flat().find((t) => t.loai === 'sua-duong');
    expect(sd).toMatchObject({ gt: { tocDo: 40 } });
    expect((sd as { gt: object }).gt).not.toHaveProperty('rong');
  });
  it('phiên bản lạ hơn bản trò chơi biết -> null (không đoán nghĩa); rác -> null', () => {
    expect(diTruPatch({ v: 99, o: {} })).toBeNull();
    expect(diTruPatch('x')).toBeNull();
    expect(diTruPatch({ v: 1, o: { '0_0': [] } })?.hong).toBe(0);
  });
});

describe('áp patch', () => {
  it('ẩn / sửa nhà / sửa đường / thêm; thao tác trỏ vào đối tượng không còn thì bỏ qua + báo', () => {
    const p = diTruPatch({ v: 1, o: { '0_0': [
      { loai: 'an', id: maNha(NHA[0]) },
      { loai: 'sua-nha', id: maNha(NHA[1]), gt: { cao: 12 } },
      { loai: 'sua-duong', id: maDuong(DUONG[2]), gt: { ten: 'Đường Mới', tocDo: 30 } },
      { loai: 'them', id: 'ghe-1', mo: 'ghe-da', x: 1, z: 2, xoay: 0.5, co: 1 },
      { loai: 'an', id: 'nha:nha:khongcon' },
    ] } })!.patch;
    const kq = apPatch(p, NHA, DUONG);
    expect(kq.nha.length).toBe(NHA.length - 1);
    expect(kq.nha.find((n) => maNha(n) === maNha(NHA[1]))?.cao).toBe(12);
    expect(kq.duong.find((d) => maDuong(d) === maDuong(DUONG[2]))).toMatchObject({ ten: 'Đường Mới', tocDo: 30 });
    expect(kq.them.map((t) => t.id)).toEqual(['ghe-1']);
    expect(kq.boQua).toEqual(['nha:nha:khongcon']);
    expect(NHA[1].cao).not.toBe(12); // không đổi mảng gốc
  });
  it('patch rỗng: dữ liệu sinh y nguyên', () => {
    const kq = apPatch({ v: 1, o: {} }, NHA, DUONG);
    expect(kq.nha).toEqual(NHA);
    expect(kq.duong).toEqual(DUONG);
  });
});

describe('tuyến gói thế giới', async () => {
  const { xuLy } = await import('../../../workers/api/src/xu-ly');
  // @ts-expect-error tệp JS của Pages Function
  const { onRequest } = await import('../../../functions/api/[[path]].js');
  const db = (dong: unknown[]) => ({ tatCa: async (sql: string) => (sql.includes('goi_the_gioi') ? dong : []) as never });
  it('Worker: có gói -> {bam, patch} + ETag; chưa có -> 404', async () => {
    const r = await xuLy(new Request('https://x/api/the-gioi'), db([{ bam: 'abc', noiDung: '{"v":1,"o":{}}' }]));
    expect(r.status).toBe(200);
    expect(r.headers.get('etag')).toBe('"abc"');
    expect(await r.json()).toEqual({ status: 'success', data: { bam: 'abc', patch: { v: 1, o: {} } } });
    expect((await xuLy(new Request('https://x/api/the-gioi'), db([]))).status).toBe(404);
  });
  it('Pages: chuyển tới Worker; không có binding -> 404 (không lùi về máy chủ nguồn cũ)', async () => {
    const ctx = (env: unknown) => ({ request: new Request('https://ban-do-3d.tsudev.com/api/the-gioi'), params: { path: ['the-gioi'] }, env });
    const r = await onRequest(ctx({ API: { fetch: (q: Request) => xuLy(q, db([{ bam: 'h', noiDung: '{"v":1,"o":{}}' }])) } }));
    expect(r.status).toBe(200);
    expect((await onRequest(ctx({}))).status).toBe(404);
  });
});
