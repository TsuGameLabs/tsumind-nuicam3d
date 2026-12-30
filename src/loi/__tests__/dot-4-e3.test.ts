/** Đợt 4, Phase E3: gói offline - trạng thái, tải tiếp sau khi đứt, tạm dừng, tệp đổi mã băm thì tải lại, dọn bản cũ, danh mục hỏng. */
import { describe, expect, it } from 'vitest';
import { docDanhMuc, taoQuanLyGoi, type Goi } from '../../giao-dien/goi-offline';

const GOC = 'https://nuicam3d.tsumind.com';
const cachesGia = () => {
  const m = new Map<string, Response>();
  const c = {
    match: async (u: string) => m.get(u)?.clone(), put: async (u: string, r: Response) => { m.set(u, r); },
    delete: async (u: string | Request) => m.delete(typeof u === 'string' ? u : u.url), keys: async () => [...m.keys()].map((u) => new Request(u)),
  };
  return { cs: { open: async () => c } as unknown as CacheStorage, m };
};
const G: Goi = { ma: 'loi', ten: 'Lõi', moTa: '', tep: [{ u: '/a.html', c: 10, b: 'h1' }, { u: '/assets/x-AbCdEfGh.js', c: 20, b: 'h2' }, { u: '/data/d.json', c: 30, b: 'h3' }] };

describe('gói offline', () => {
  it('tải đủ -> trạng thái đủ; mỗi tệp gắn x-bam', async () => {
    const { cs, m } = cachesGia();
    const ql = taoQuanLyGoi({ caches: cs, fetch: (async () => new Response('x')) as typeof fetch, goc: GOC });
    expect(await ql.tai(G, () => {}, () => false)).toBe('xong');
    expect(await ql.trangThai(G)).toEqual({ co: 3, tong: 3, coByte: 60, tongByte: 60 });
    expect(m.get(`${GOC}/data/d.json`)?.headers.get('x-bam')).toBe('h3');
  });
  it('đứt mạng giữa chừng -> lần sau chỉ tải phần còn thiếu', async () => {
    const { cs } = cachesGia();
    let lan = 0; const goi: string[] = [];
    const f = (async (u: string) => { goi.push(u); lan += 1; if (lan === 2) throw new Error('mất mạng'); return new Response('x'); }) as unknown as typeof fetch;
    const ql = taoQuanLyGoi({ caches: cs, fetch: f, goc: GOC });
    expect(await ql.tai(G, () => {}, () => false)).toBe('loi');
    expect((await ql.trangThai(G)).co).toBe(1);
    goi.length = 0;
    expect(await ql.tai(G, () => {}, () => false)).toBe('xong');
    expect(goi).toEqual([`${GOC}/assets/x-AbCdEfGh.js`, `${GOC}/data/d.json`]);
  });
  it('tạm dừng sau tệp hiện tại', async () => {
    const { cs } = cachesGia();
    let n = 0;
    const ql = taoQuanLyGoi({ caches: cs, fetch: (async () => { n += 1; return new Response('x'); }) as typeof fetch, goc: GOC });
    expect(await ql.tai(G, () => {}, () => n >= 1)).toBe('dung');
    expect(n).toBe(1);
  });
  it('tệp ĐỔI nội dung (mã băm khác, tên giữ nguyên) -> tải lại; dọn tệp băm cũ không còn trong danh mục', async () => {
    const { cs, m } = cachesGia();
    const ql = taoQuanLyGoi({ caches: cs, fetch: (async () => new Response('x')) as typeof fetch, goc: GOC });
    await ql.tai(G, () => {}, () => false);
    const G2: Goi = { ...G, tep: [G.tep[0], { u: '/assets/x-ZZZZZZZZ.js', c: 20, b: 'h9' }, { ...G.tep[2], b: 'h4' }] };
    expect((await ql.trangThai(G2)).co).toBe(1);
    await ql.tai(G2, () => {}, () => false);
    expect(await ql.donCu({ v: 1, ban: 'b2', goi: [G2] })).toBe(1);
    expect(m.has(`${GOC}/assets/x-AbCdEfGh.js`)).toBe(false);
    expect(m.has(`${GOC}/a.html`)).toBe(true);
  });
  it('danh mục hỏng / đường dẫn lạ bị lọc', () => {
    expect(docDanhMuc({ v: 2 })).toBeNull();
    expect(docDanhMuc({ v: 1, ban: 'x', goi: [{ ma: 'loi', tep: [{ u: '/../etc', c: 1, b: 'a' }, { u: 'http://x', c: 1, b: 'a' }, { u: '/ok', c: 1, b: 'a' }] }] })!.goi[0].tep.map((t) => t.u)).toEqual(['/ok']);
  });
});
