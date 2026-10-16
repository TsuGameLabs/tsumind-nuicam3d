/** Đợt 4, Phase C1: Worker API + D1 (hợp đồng phản hồi y hệt máy chủ UBND), Pages Function lùi về máy chủ cũ, migration bất biến. */
import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { xuLy, type CsdlDoc } from '../../../workers/api/src/xu-ly';
// @ts-expect-error tệp JS của Pages Function, không có khai báo kiểu
import { onRequest } from '../../../functions/api/[[path]].js';

const DD = [{ ma: 'a', ten: 'Chùa', loai: 'chua', viDo: 10.5, kinhDo: 105, moTa: null, lienKet: null }];
const csdl = (o: { dd?: unknown[]; dv?: unknown[]; ns?: unknown[]; ch?: unknown[] } = {}): CsdlDoc => ({
  tatCa: async (sql: string) => {
    if (sql.includes('COUNT(*)')) return [{ n: (o.dd ?? DD).length }] as never;
    if (sql.includes('FROM dia_danh')) return (o.dd ?? DD) as never;
    if (sql.includes('FROM don_vi')) return (o.dv ?? []) as never;
    if (sql.includes('FROM nhan_su')) return (o.ns ?? []) as never;
    if (sql.includes('FROM cau_hinh')) return (o.ch ?? []) as never;
    return [] as never;
  },
});
const goi = (duong: string, db: CsdlDoc | null, method = 'GET') => xuLy(new Request(`https://x${duong}`, { method }), db);

describe('Worker xu-ly', () => {
  it('không tham số: hợp đồng CŨ - data là mảng địa danh, có cache + x-nguon d1', async () => {
    const r = await goi('/api/ban-do-3d/public', csdl());
    expect(r.status).toBe(200);
    expect(r.headers.get('x-nguon')).toBe('d1');
    expect(r.headers.get('cache-control')).toContain('max-age=60');
    expect(await r.json()).toEqual({ status: 'success', data: DD });
  });
  it('kem=don-vi: { diaDanh, donVi(+nhanSu theo đơn vị), cskv, cauMau }; cấu hình hỏng thì vắng mặt', async () => {
    const r = await goi('/api/ban-do-3d/public?kem=don-vi', csdl({
      dv: [{ ma: 'dv-1', ten: 'UBND', loai: null, kieu: 'tru-so', diaChi: null, gioLamViec: null, viDo: 10.4, kinhDo: 105, moTa: null, sdt: null }],
      ns: [{ donVi: 'dv-1', hoTen: 'A', chucVu: 'CT', sdt: null }, { donVi: 'khac', hoTen: 'B', chucVu: null, sdt: null }],
      ch: [{ khoa: 'cskv', giaTri: '["Xin chào"]' }, { khoa: 'cau_mau', giaTri: '{hỏng' }],
    }));
    const { data } = await r.json() as { data: Record<string, unknown> };
    expect(data.diaDanh).toEqual(DD);
    expect((data.donVi as Array<{ nhanSu: unknown[] }>)[0].nhanSu).toEqual([{ hoTen: 'A', chucVu: 'CT', sdt: null }]);
    expect(data.cskv).toEqual(['Xin chào']);
    expect('cauMau' in data).toBe(false);
  });
  it('D1 chưa có dữ liệu / chưa nối: 503 + x-nguon trong (KHÔNG trả rỗng)', async () => {
    for (const db of [csdl({ dd: [] }), null]) {
      const r = await goi('/api/ban-do-3d/public?kem=don-vi', db);
      expect(r.status).toBe(503);
      expect(r.headers.get('x-nguon')).toBe('trong');
    }
  });
  it('tuyến lạ 404, phương thức khác GET 405, sức khoẻ trả số địa danh', async () => {
    expect((await goi('/api/khac', csdl())).status).toBe(404);
    expect((await goi('/api/ban-do-3d/public', csdl(), 'POST')).status).toBe(405);
    const s = await goi('/api/suc-khoe', csdl());
    expect(((await s.json()) as { data: { diaDanh: number } }).data.diaDanh).toBe(1);
  });
});

describe('Pages Function', () => {
  const ctx = (env: unknown, duong = 'ban-do-3d/public', q = '?kem=don-vi') => ({ request: new Request(`https://3d.xanuicam.vn/api/${duong}${q}`), params: { path: duong.split('/') }, env });
  it('Worker có dữ liệu: phục vụ từ D1, không gọi máy chủ cũ', async () => {
    const f = vi.spyOn(globalThis, 'fetch');
    const env = { API: { fetch: (req: Request) => xuLy(req, csdl()) } };
    const r = await onRequest(ctx(env));
    expect(r.headers.get('x-nguon')).toBe('d1');
    expect(f).not.toHaveBeenCalled();
    f.mockRestore();
  });
  it('Worker trống / ném lỗi / không có binding: lùi về api.xanuicam.vn với đúng tham số kem', async () => {
    for (const env of [{ API: { fetch: (req: Request) => xuLy(req, csdl({ dd: [] })) } }, { API: { fetch: async () => { throw new Error('x'); } } }, {}]) {
      const f = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"data":[]}', { status: 200 }));
      const r = await onRequest(ctx(env));
      expect(r.headers.get('x-nguon')).toBe('ubnd');
      expect(f.mock.calls[0][0]).toBe('https://api.xanuicam.vn/api/ban-do-3d/public?kem=don-vi');
      f.mockRestore();
    }
  });
  it('vẫn chỉ đúng một tuyến: đường khác 404, không chạm Worker', async () => {
    const api = { fetch: vi.fn() };
    expect((await onRequest(ctx({ API: api }, 'auth/me', ''))).status).toBe(404);
    expect(api.fetch).not.toHaveBeenCalled();
  });
});

describe('migration D1 bất biến', () => {
  it('mọi tệp .sql có mã băm khớp MA_BAM.txt (sửa tệp đã áp dụng = lệch lược đồ production)', () => {
    const thu = 'workers/api/migrations';
    const ghi = new Map(readFileSync(`${thu}/MA_BAM.txt`, 'utf8').trim().split('\n').map((d) => { const [h, t] = d.split(/\s+/); return [t, h]; }));
    const tep = readdirSync(thu).filter((f) => f.endsWith('.sql')).sort();
    expect(tep.length).toBeGreaterThan(0);
    tep.forEach((t, i) => {
      expect(t.startsWith(String(i + 1).padStart(4, '0')), `đánh số liên tục: ${t}`).toBe(true);
      expect(createHash('sha256').update(readFileSync(`${thu}/${t}`)).digest('hex'), t).toBe(ghi.get(t));
    });
  });
  it('wrangler.toml của Worker không mở workers.dev', () => {
    expect(readFileSync('workers/api/wrangler.toml', 'utf8')).toMatch(/^workers_dev = false$/m);
  });
});
