/** Đợt 4, Phase R1: kiểm toán tài nguyên + rò bone texture khi dựng lại nhân vật. */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';

describe('kiểm toán tài nguyên', () => {
  it('nhân vật thật giải phóng skeleton (bone texture) + bộ nhớ đệm bộ trộn khi hủy', () => {
    const m = readFileSync('src/the-gioi/mo-hinh.ts', 'utf8');
    const huy = m.slice(m.indexOf('huy() {'), m.indexOf('huy() {') + 400);
    expect(huy).toContain('m.skeleton.dispose()');
    expect(huy).toContain('tron.uncacheRoot(canh)');
  });
  it('không .ts nào trong src chứa dữ liệu đồ họa thô (Base64 / chuỗi dài / tệp > 150 kB ngoài main.ts)', () => {
    const duyet = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? duyet(`${d}/${f}`) : f.endsWith('.ts') ? [`${d}/${f}`] : []));
    for (const f of duyet('src').filter((x) => !x.includes('__tests__'))) {
      const s = readFileSync(f, 'utf8');
      expect(s, f).not.toMatch(/data:(image|model|application)\/[a-z0-9.+-]+;base64,/);
      expect(s, f).not.toMatch(/[A-Za-z0-9+/]{500,}={0,2}/);
      if (!f.endsWith('main.ts')) expect(statSync(f).size, f).toBeLessThan(150_000);
    }
  });
  it('có báo cáo kiểm toán + bài đo rò rỉ + script pipeline', () => {
    expect(readFileSync('docs/kiem-toan-tai-nguyen.md', 'utf8')).toContain('RÒ BỘ NHỚ THẬT');
    expect(readFileSync('tools/thu/do-ro-ri.mjs', 'utf8')).toContain('SO_VONG');
    expect(readFileSync('tools/tai-nguyen/dung.mjs', 'utf8')).toContain('keepLeaves: true');
  });
});
