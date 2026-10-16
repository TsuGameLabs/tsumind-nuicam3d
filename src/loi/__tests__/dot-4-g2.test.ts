/** Đợt 4, Phase G2: giới hạn tần suất các tuyến ghi - theo IP đã băm + thiết bị, 429 + Retry-After, không lưu IP thô. */
import { describe, expect, it } from 'vitest';
import { TRAN_PHUT, bamIp, kiemGioiHan } from '../../../workers/api/src/gioi-han';
import type { CsdlGhi } from '../../../workers/api/src/dong-bo';

const csdl = () => {
  const dem = new Map<string, number>();
  const db: CsdlGhi = { tatCa: async (_s: string, k: unknown, ph: unknown) => { const x = `${k}@${ph}`; dem.set(x, (dem.get(x) ?? 0) + 1); return [{ dem: dem.get(x) }] as never; }, chayLo: async () => {} };
  return { db, dem };
};
const yc = (duong: string, ip = '1.2.3.4', method = 'POST') => new Request(`https://x${duong}`, { method, headers: { 'cf-connecting-ip': ip } });
const T = Date.UTC(2026, 9, 16, 5, 0, 10);

describe('giới hạn tần suất', () => {
  it('trong trần thì cho qua, vượt trần thì 429 + Retry-After (giây còn lại của phút)', async () => {
    const { db } = csdl();
    const tran = TRAN_PHUT['/api/tin-hieu'].ip;
    for (let i = 0; i < tran; i += 1) expect(await kiemGioiHan(yc('/api/tin-hieu'), db, 'muoi', null, T)).toBeNull();
    const r = await kiemGioiHan(yc('/api/tin-hieu'), db, 'muoi', null, T);
    expect(r?.status).toBe(429);
    expect(r?.headers.get('retry-after')).toBe('50');
  });
  it('IP khác / phút sau được đếm riêng; GET không bị đếm', async () => {
    const { db } = csdl();
    for (let i = 0; i < 20; i += 1) await kiemGioiHan(yc('/api/tin-hieu'), db, 'm', null, T);
    expect(await kiemGioiHan(yc('/api/tin-hieu', '5.6.7.8'), db, 'm', null, T)).toBeNull();
    expect(await kiemGioiHan(yc('/api/tin-hieu'), db, 'm', null, T + 60_000)).toBeNull();
    expect(await kiemGioiHan(yc('/api/diem', '1.2.3.4', 'GET'), db, 'm', null, T)).toBeNull();
  });
  it('theo thiết bị: hai thiết bị cùng IP (wifi chung) không chặn nhau ở trần thiết bị', async () => {
    const { db } = csdl();
    const tran = TRAN_PHUT['/api/su-kien'].thietBi!;
    for (let i = 0; i < tran; i += 1) await kiemGioiHan(yc('/api/su-kien'), db, 'm', 'tb-a', T);
    expect((await kiemGioiHan(yc('/api/su-kien'), db, 'm', 'tb-a', T))?.status).toBe(429);
    expect(await kiemGioiHan(yc('/api/su-kien'), db, 'm', 'tb-b', T)).toBeNull();
  });
  it('khoá đếm KHÔNG chứa IP thô; băm phụ thuộc muối', async () => {
    const { db, dem } = csdl();
    await kiemGioiHan(yc('/api/tin-hieu', '203.0.113.9'), db, 'muoi', null, T);
    expect([...dem.keys()].join()).not.toContain('203.0.113.9');
    expect(await bamIp('203.0.113.9', 'a')).not.toBe(await bamIp('203.0.113.9', 'b'));
  });
  it('bộ đếm hỏng thì cho qua (không khoá người chơi vì CSDL lỗi)', async () => {
    const db: CsdlGhi = { tatCa: async () => { throw new Error('D1'); }, chayLo: async () => {} };
    expect(await kiemGioiHan(yc('/api/tin-hieu'), db, 'm', null, T)).toBeNull();
  });
});
