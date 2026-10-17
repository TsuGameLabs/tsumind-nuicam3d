/**
 * CSDL THẬT cho phép thử Worker: SQLite qua `python3` (máy dev đã có; D1 chính là SQLite). Áp đủ migration của `workers/api` lên một
 * tệp tạm rồi chạy từng câu đúng như D1 (tham số `?1`, lô = MỘT giao dịch). Không có python3 -> `null`, phép thử tự bỏ qua.
 * Chậm (một tiến trình mỗi câu) - chỉ dùng cho bài kiểm câu SQL, không cho bài đo hiệu năng.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CsdlGhi, Lenh } from '../../../../workers/api/src/dong-bo';

const PY = `
import json, sqlite3, sys
db, viec = sys.argv[1], json.loads(sys.stdin.read())
c = sqlite3.connect(db, isolation_level=None)
c.row_factory = sqlite3.Row
c.execute('PRAGMA foreign_keys = ON')
if viec['kieu'] == 'script':
    c.executescript(viec['sql']); print('[]')
elif viec['kieu'] == 'doc':
    print(json.dumps([dict(r) for r in c.execute(viec['sql'], viec['thamSo']).fetchall()]))
else:
    c.execute('BEGIN')
    try:
        for l in viec['lo']: c.execute(l['sql'], l['thamSo'])
        c.execute('COMMIT')
    except Exception:
        c.execute('ROLLBACK'); raise
    print('[]')
`;

const chay = (tep: string, viec: unknown): unknown => {
  const r = spawnSync('python3', ['-I', '-c', PY, tep], { input: JSON.stringify(viec), encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr.trim().split('\n').at(-1) ?? 'sqlite lỗi');
  return JSON.parse(r.stdout);
};

export const coPython = (): boolean => spawnSync('python3', ['-c', 'import sqlite3'], { encoding: 'utf8' }).status === 0;

export const taoCsdlThat = (): CsdlGhi & { tep: string } => {
  const tep = join(mkdtempSync(join(tmpdir(), 'd1-thu-')), 'd1.sqlite');
  const thu = 'workers/api/migrations';
  for (const f of readdirSync(thu).filter((x) => x.endsWith('.sql')).sort()) chay(tep, { kieu: 'script', sql: readFileSync(join(thu, f), 'utf8') });
  const tham = (ds: unknown[]) => ds.map((x) => (typeof x === 'boolean' ? (x ? 1 : 0) : x === undefined ? null : x));
  return {
    tep,
    tatCa: async <T>(sql: string, ...thamSo: unknown[]) => chay(tep, { kieu: 'doc', sql, thamSo: tham(thamSo) }) as T[],
    chayLo: async (lo: Lenh[]) => { chay(tep, { kieu: 'lo', lo: lo.map((l) => ({ sql: l.sql, thamSo: tham(l.thamSo) })) }); },
  };
};
