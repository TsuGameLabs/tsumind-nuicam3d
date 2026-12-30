/** Đợt 4, Phase G1: vệ sinh bản build + chống sao chép mức cân bằng + tín hiệu trình duyệt tự động (chỉ ghi nhận). */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { xuLyDiem } from '../../../workers/api/src/diem';
import type { CsdlGhi, Lenh } from '../../../workers/api/src/csdl';
import { nguonGame } from './nguon-game';

describe('cấu hình bản phát hành', () => {
  it('Rolldown bỏ console / debugger / chú thích giấy phép; không sourcemap; LICENSES.md phát hành kèm; bỏ chú thích HTML', () => {
    const v = readFileSync('vite.config.ts', 'utf8');
    expect(v).toContain('dropConsole: true, dropDebugger: true');
    expect(v).toContain("legalComments: 'none'");
    expect(v).toContain('worker: { rolldownOptions: { output: DAU_RA_SACH } }');
    expect(readFileSync('vite.studio.config.ts', 'utf8')).toContain('output: DAU_RA_SACH');
    expect(v).toContain('sourcemap: false');
    expect(v).toContain("fileName: 'LICENSES.md'");
    expect(v).toContain('bo-chu-thich-html');
  });
  it('máy quét vệ sinh nằm trong cổng phát hành', () => {
    expect(JSON.parse(readFileSync('package.json', 'utf8')).scripts['kiem-tra-phat-hanh']).toContain('tools/kiem-tra/ve-sinh.mjs');
  });
  it('LICENSES.md ghi công đủ thư viện vào gói phát hành (three, rapier, meshoptimizer)', () => {
    const l = readFileSync('LICENSES.md', 'utf8');
    for (const t of ['three.js', 'rapier3d', 'meshoptimizer']) expect(l).toContain(t);
  });
});

describe('tín hiệu trình duyệt tự động', () => {
  const csdl = () => {
    const ghi: Lenh[] = [];
    // SEC2: ghi tín hiệu bằng `INSERT ... RETURNING` (đẩy trực tiếp tới trạm An ninh) - đi qua `tatCa`.
    const db: CsdlGhi = {
      tatCa: async (sql: string, ...thamSo: unknown[]) => {
        if (sql.startsWith('INSERT INTO tin_hieu')) { ghi.push({ sql, thamSo }); return [{ id: ghi.length, luc: '2026-11-14 10:00:00' }] as never; }
        return (sql.includes('FROM tin_hieu') ? [{ n: ghi.length }] : []) as never;
      },
      chayLo: async (l) => { ghi.push(...l); },
    };
    return { db, ghi };
  };
  const yc = (body: unknown, origin = 'https://nuicam3d.tsumind.com') => new Request('https://nuicam3d.tsumind.com/api/tin-hieu', { method: 'POST', body: JSON.stringify(body), headers: { origin } });
  it('chỉ ghi nhận, tối đa một dòng / thiết bị / loại / giờ; loại lạ 400; nguồn lạ 403', async () => {
    const { db, ghi } = csdl();
    expect((await xuLyDiem(yc({ loai: 'webdriver' }), db, { PHIEN_KHOA: 'k'.repeat(40) }))!.status).toBe(200);
    expect((await xuLyDiem(yc({ loai: 'webdriver' }), db, { PHIEN_KHOA: 'k'.repeat(40) }))!.status).toBe(200);
    expect(ghi).toHaveLength(1);
    expect((await xuLyDiem(yc({ loai: 'hack' }), db, {}))!.status).toBe(400);
    expect((await xuLyDiem(yc({ loai: 'webdriver' }, 'https://ke-xau.vn'), db, {}))!.status).toBe(403);
  });
  it('trò chơi: chặn menu chuột phải / kéo ảnh trên khung chơi nhưng KHÔNG chặn ô nhập; tín hiệu một lần / phiên', () => {
    const m = nguonGame();
    expect(m).toMatch(/contextmenu[\s\S]{0,120}closest\('input, textarea/);
    expect(m).toContain("sessionStorage.getItem('ban-do-3d.tin-hieu')");
  });
});
