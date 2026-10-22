import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { chuoiPhienBan, DANG_PHIEN_BAN, ngayDung } from '../so-phien-ban';

describe('G1 - số phiên bản', () => {
  it('ngày dựng theo giờ Việt Nam', () => {
    expect(ngayDung(new Date('2026-10-22T10:00:00Z'))).toBe('261022');
    expect(ngayDung(new Date('2026-10-22T18:30:00Z'))).toBe('261023');
  });
  it('chuỗi SemVer + build YYMMDD.sha đúng dạng', () => {
    const s = chuoiPhienBan('0.11.0', new Date('2026-10-22T05:00:00Z'), '411e2e69abc\n');
    expect(s).toBe('v0.11.0 · build 261022.411e2e6');
    expect(s).toMatch(DANG_PHIEN_BAN);
    expect(chuoiPhienBan('v1.2.3', new Date('2026-01-05T00:00:00Z'), '')).toBe('v1.2.3 · build 260105.0000000');
  });
  it('package.json SemVer >= 0.11.0', () => {
    const v = JSON.parse(readFileSync('package.json', 'utf8')).version as string;
    expect(v).toMatch(/^\d+\.\d+\.\d+$/);
    const [a, b] = v.split('.').map(Number);
    expect(a > 0 || b >= 11).toBe(true);
  });
});

describe('G1 - phiên bản trong báo lỗi', () => {
  it('mã bản gọn, qua được bộ lọc của Worker', async () => {
    const { maBanBaoLoi } = await import('../so-phien-ban');
    const { docBaoLoi } = await import('../bao-loi');
    const ma = maBanBaoLoi('v0.11.0 · build 261022.411e2e6', 'tham-quan-abc');
    expect(ma).toBe('v0.11.0-261022.411e2e6');
    expect(maBanBaoLoi('dev', 'tham-quan-abc')).toBe('tham-quan-abc');
    const b = docBaoLoi({ thongDiep: 'x', ban: ma, giaiDoan: 'chay' });
    expect(typeof b !== 'string' && b.ban).toBe(ma);
  });
});
