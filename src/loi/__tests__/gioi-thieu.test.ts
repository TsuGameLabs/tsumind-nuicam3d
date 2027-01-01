/** Kế hoạch G2 (26/10/2026): trang giới thiệu song ngữ + đăng ký nhận tin phát hành (lõi, Worker, Pages Function, migration). */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHU_DONG, CHU_EN, chuDong, lienKetVao } from '../gioi-thieu-chu';
import { docDangKy, docNenTang, gopNenTang, laEmail, NEN_TANG, vietNenTang } from '../dang-ky';
import { TRAN_DONG, xuLyDangKy, xuLyDangKyStudio } from '../../../workers/api/src/dang-ky';
import { TRAN_PHUT } from '../../../workers/api/src/gioi-han';
import type { CsdlGhi, Lenh } from '../../../workers/api/src/csdl';

const html = readFileSync('index.html', 'utf8');
const than = html.slice(html.indexOf('<body>'));

describe('chữ song ngữ', () => {
  const khoaHtml = new Set([...than.matchAll(/data-chu="([a-z0-9-]+)"/g)].map((m) => m[1]));
  it('khóa trong HTML và CHU_EN khớp hai chiều, không bản dịch rỗng', () => {
    expect(khoaHtml.size).toBeGreaterThan(40);
    expect([...khoaHtml].filter((k) => !(k in CHU_EN))).toEqual([]);
    expect(Object.keys(CHU_EN).filter((k) => !khoaHtml.has(k))).toEqual([]);
    for (const v of Object.values(CHU_EN)) expect(v.trim().length).toBeGreaterThan(0);
  });
  it('nút có data-chu chỉ chứa chữ (đổi textContent không làm mất thẻ con)', () => {
    for (const m of than.matchAll(/<(\w+)[^>]*data-chu="[^"]+"[^>]*>([\s\S]*?)<\/\1>/g)) expect(m[2]).not.toMatch(/</);
  });
  it('mọi lỗi kiểm dạng có bản tiếng Anh; chữ động đủ hai thứ tiếng', () => {
    for (const x of [{}, { email: 'a@b.vn' }, { email: 'a@b.vn', nenTang: ['steam'] }, { email: 'a@b.vn', nenTang: ['steam'], dongY: true, ten: 'x'.repeat(61) }]) {
      const l = docDangKy(x);
      expect(typeof l).toBe('string');
      expect(chuDong(l as string, 'en')).not.toBe(l);
    }
    for (const v of Object.values(CHU_DONG)) { expect(v.vi).toBeTruthy(); expect(v.en).toBeTruthy(); }
    expect(lienKetVao('en')).toBe('/tham-quan.html?lang=en');
    expect(lienKetVao('vi')).toBe('/tham-quan.html');
  });
  it('trang: tiếng Việt sẵn trong HTML, nút English là liên kết thật (không JS vẫn dùng được), 7 nền tảng + Cài, hộp là dialog', () => {
    expect(html).toContain('<html lang="vi" data-chu-de="toi">');
    expect(than).toMatch(/id="doi-ngon-ngu" href="\/\?lang=en"/);
    expect([...than.matchAll(/data-nen-tang="([a-z-]+)"/g)].map((m) => m[1])).toEqual([...NEN_TANG]);
    expect([...than.matchAll(/name="nenTang" value="([a-z-]+)"/g)].map((m) => m[1])).toEqual([...NEN_TANG]);
    expect(than).toContain('id="cai-pwa"');
    expect((than.match(/<dialog /g) ?? []).length).toBe(3);
    expect(than).toMatch(/class="bay" aria-hidden="true">Web<input type="text" name="web" tabindex="-1"/);
    expect(than).not.toMatch(/[\u2013\u2014]/);
  });
  it('khung dùng CHUNG token với hộp trò chơi', () => {
    const khung = readFileSync('src/giao-dien/khung.css', 'utf8');
    expect(khung).toMatch(/--bo-hop: 14px/);
    expect(khung).toMatch(/\.khung-hop \{ border: 1px solid var\(--vien-hop\); border-radius: var\(--bo-hop\); background: var\(--nen-khung\)/);
    expect(readFileSync('src/tham-quan.css', 'utf8')).toMatch(/^@import '\.\/chung\/thiet-ke\.css';\n@import '\.\/chung\/con-tro\.css';\n@import '\.\/giao-dien\/khung\.css';/);
    expect(readFileSync('src/gioi-thieu.css', 'utf8')).toMatch(/^@import '\.\/chung\/thiet-ke\.css';\n@import '\.\/chung\/con-tro\.css';\n@import '\.\/giao-dien\/khung\.css';/);
    expect(readFileSync('src/tham-quan.css', 'utf8')).toContain('border-radius: var(--bo-hop);\n  background: var(--nen-khung);');
  });
});

describe('kiểm biểu mẫu (lõi)', () => {
  it('email', () => {
    expect(laEmail('ten.ho+tag@tsumind.com')).toBe(true);
    for (const x of ['', 'a', 'a@b', 'a b@c.vn', 'a@-b.vn', `${'a'.repeat(65)}@b.vn`, 'a@b.vn<script>']) expect(laEmail(x)).toBe(false);
  });
  it('chuẩn hóa: email thường, tên bỏ ký tự lạ, nền tảng lọc + đúng thứ tự, bẫy', () => {
    const b = docDangKy({ email: '  An@Mail.VN ', ten: ' An‮  Ba\u0007 ', nenTang: ['steam', 'x', 'windows', 'steam'], ngonNgu: 'en', dongY: true, web: '' });
    expect(b).toEqual({ email: 'an@mail.vn', ten: 'An Ba', nenTang: ['windows', 'steam'], ngonNgu: 'en', bay: false });
    expect(docDangKy({ email: 'a@b.vn', nenTang: ['linux'], dongY: true, web: 'http://spam' })).toMatchObject({ bay: true, ngonNgu: 'vi' });
    expect(docDangKy({ email: 'a@b.vn', nenTang: ['linux'], dongY: 'true' })).toBeTypeOf('string');
  });
  it('cột nền tảng', () => {
    expect(vietNenTang(['steam', 'windows'])).toBe(',windows,steam,');
    expect(docNenTang(',windows,la,steam,')).toEqual(['windows', 'steam']);
    expect(gopNenTang(',linux,', ['windows', 'linux'])).toBe(',windows,linux,');
  });
});

/** CSDL giả theo đúng câu lệnh của `dang-ky.ts`. */
const taoDb = () => {
  const bang = new Map<string, { id: number; email: string; ten: string; nen_tang: string; ngon_ngu: string }>();
  let id = 0;
  const nhatKy: unknown[][] = [];
  const db: CsdlGhi & { bang: typeof bang; nhatKy: typeof nhatKy } = {
    bang, nhatKy,
    tatCa: async <T>(sql: string, ...t: unknown[]): Promise<T[]> => {
      if (sql.startsWith('SELECT nen_tang')) { const d = bang.get(t[0] as string); return (d ? [{ nenTang: d.nen_tang }] : []) as T[]; }
      if (sql.startsWith('UPDATE dang_ky_phat_hanh SET nen_tang = ?2')) { const d = bang.get(t[0] as string)!; d.nen_tang = t[1] as string; if (t[2]) d.ten = t[2] as string; d.ngon_ngu = t[3] as string; return []; }
      if (sql.startsWith('SELECT COUNT(*) AS n FROM dang_ky_phat_hanh WHERE')) return [{ n: [...bang.values()].filter((d) => d.nen_tang.includes((t[0] as string).slice(1, -1))).length }] as T[];
      if (sql.startsWith('SELECT COUNT(*)')) return [{ n: bang.size }] as T[];
      if (sql.startsWith('INSERT INTO dang_ky_phat_hanh')) { if (!bang.has(t[0] as string)) bang.set(t[0] as string, { id: ++id, email: t[0] as string, ten: t[1] as string, nen_tang: t[2] as string, ngon_ngu: t[3] as string }); return []; }
      if (sql.startsWith('SELECT id, email')) return [...bang.values()].map((d) => ({ id: d.id, email: d.email, ten: d.ten, nenTang: d.nen_tang, ngonNgu: d.ngon_ngu, taoLuc: '', suaLuc: '' })) as T[];
      if (sql.startsWith('SELECT id FROM')) return [...bang.values()].filter((d) => d.id === t[0]).map((d) => ({ id: d.id })) as T[];
      throw new Error(`sql lạ: ${sql}`);
    },
    chayLo: async (lenh: Lenh[]) => {
      for (const l of lenh) {
        if (l.sql.startsWith('DELETE FROM dang_ky_phat_hanh WHERE id')) { for (const [k, d] of bang) if (d.id === l.thamSo[0]) bang.delete(k); }
        else if (l.sql.startsWith('UPDATE dang_ky_phat_hanh SET nen_tang = replace')) { for (const d of bang.values()) d.nen_tang = d.nen_tang.replace(l.thamSo[0] as string, ','); }
        else if (l.sql.startsWith("DELETE FROM dang_ky_phat_hanh WHERE nen_tang = ','")) { for (const [k, d] of bang) if (d.nen_tang === ',') bang.delete(k); }
        else if (l.sql.startsWith('INSERT INTO nhat_ky')) nhatKy.push(l.thamSo);
        else throw new Error(`lô lạ: ${l.sql}`);
      }
    },
  };
  return db;
};
const goi = (b: unknown, origin = 'https://nuicam3d.tsumind.com', method = 'POST') => new Request('https://api.noi-bo/api/dang-ky-phat-hanh', { method, headers: { origin, 'content-type': 'application/json' }, body: method === 'POST' ? JSON.stringify(b) : undefined });
const HOP_LE = { email: 'an@mail.vn', ten: 'An', nenTang: ['windows'], ngonNgu: 'vi', dongY: true, web: '' };

describe('Worker POST /api/dang-ky-phat-hanh', () => {
  it('nhận, gộp nền tảng khi đăng ký lại, cùng câu trả lời (không lộ email đã có)', async () => {
    const db = taoDb();
    const r1 = await xuLyDangKy(goi(HOP_LE), db);
    const r2 = await xuLyDangKy(goi({ ...HOP_LE, ten: '', nenTang: ['steam'], email: 'AN@mail.vn' }), db);
    expect(r1!.status).toBe(202); expect(r2!.status).toBe(202);
    expect(await r1!.text()).toBe(await r2!.text());
    expect(db.bang.get('an@mail.vn')).toMatchObject({ ten: 'An', nen_tang: ',windows,steam,' });
  });
  it('bẫy -> 202 nhưng không lưu; sai nguồn 403; sai dạng 400; GET 405; tuyến khác null', async () => {
    const db = taoDb();
    expect((await xuLyDangKy(goi({ ...HOP_LE, web: 'x' }), db))!.status).toBe(202);
    expect(db.bang.size).toBe(0);
    expect((await xuLyDangKy(goi(HOP_LE, 'https://la.vn'), db))!.status).toBe(403);
    expect((await xuLyDangKy(goi({ ...HOP_LE, dongY: false }), db))!.status).toBe(400);
    expect((await xuLyDangKy(goi(null, undefined, 'GET'), db))!.status).toBe(405);
    expect(await xuLyDangKy(new Request('https://api.noi-bo/api/bao-loi', { method: 'POST' }), db)).toBeNull();
  });
  it('trần tổng: đầy -> 503, email cũ vẫn gộp được', async () => {
    const db = taoDb();
    await xuLyDangKy(goi(HOP_LE), db);
    for (let i = 1; i < TRAN_DONG; i++) db.bang.set(`x${i}@a.vn`, { id: 1e6 + i, email: `x${i}@a.vn`, ten: '', nen_tang: ',linux,', ngon_ngu: 'vi' });
    expect((await xuLyDangKy(goi({ ...HOP_LE, email: 'moi@a.vn' }), db))!.status).toBe(503);
    expect((await xuLyDangKy(goi({ ...HOP_LE, nenTang: ['linux'] }), db))!.status).toBe(202);
  });
  it('có giới hạn tần suất; Pages Function chuyển ĐÚNG tuyến này', () => {
    expect(TRAN_PHUT['/api/dang-ky-phat-hanh']).toEqual({ ip: 5 });
    expect(readFileSync('functions/api/[[path]].js', 'utf8')).toMatch(/TUYEN_DANH_TINH = new Set\(\[[^\]]*'dang-ky-phat-hanh', 'ma-thiet-bi', 'ky', 'lien-ket'\]\)/);
  });
  it('migration mới có dòng mã băm', () => {
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toMatch(/^[0-9a-f]{64} {2}0021_dang_ky_phat_hanh\.sql$/m);
  });
});

describe('studio /api/studio/dang-ky-phat-hanh', () => {
  const ngu = (db: ReturnType<typeof taoDb>, quanTri = true, b: Record<string, unknown> = {}) => ({
    db, email: 'qt@studio.vn', quanTri,
    ok: (d: unknown, s = 200) => new Response(JSON.stringify({ status: 'success', data: d }), { status: s }),
    loi: (s: number, m: string) => new Response(JSON.stringify({ status: 'error', message: m }), { status: s }),
    ghiNhatKy: (nguoi: string, hd: string, dt: string | null, ct: unknown): Lenh => ({ sql: 'INSERT INTO nhat_ky', thamSo: [nguoi, hd, dt, JSON.stringify(ct ?? null)] }),
    than: async () => b,
  });
  it('chỉ Quản trị; danh sách + đếm theo nền tảng; xóa; đã báo phát hành gỡ nền tảng, dòng hết nền tảng thì xóa', async () => {
    const db = taoDb();
    await xuLyDangKy(goi(HOP_LE), db);
    await xuLyDangKy(goi({ ...HOP_LE, email: 'b@x.vn', nenTang: ['windows', 'steam'] }), db);
    await xuLyDangKy(goi({ ...HOP_LE, email: 'c@x.vn', nenTang: ['linux'] }), db);
    expect((await xuLyDangKyStudio(['dang-ky-phat-hanh'], 'GET', ngu(db, false)))!.status).toBe(403);
    const ds = await (await xuLyDangKyStudio(['dang-ky-phat-hanh'], 'GET', ngu(db)))!.json();
    expect(ds.data.dem).toMatchObject({ windows: 2, steam: 1, linux: 1, macos: 0 });
    expect(ds.data.ds[1].nenTang).toEqual(['windows', 'steam']);
    const r = await (await xuLyDangKyStudio(['dang-ky-phat-hanh', 'da-bao'], 'POST', ngu(db, true, { nenTang: 'windows' })))!.json();
    expect(r.data).toEqual({ nenTang: 'windows', soDong: 2 });
    expect([...db.bang.keys()]).toEqual(['b@x.vn', 'c@x.vn']);
    expect(db.bang.get('b@x.vn')!.nen_tang).toBe(',steam,');
    expect((await xuLyDangKyStudio(['dang-ky-phat-hanh', 'da-bao'], 'POST', ngu(db, true, { nenTang: 'xbox' })))!.status).toBe(400);
    expect((await xuLyDangKyStudio(['dang-ky-phat-hanh', String(db.bang.get('c@x.vn')!.id)], 'DELETE', ngu(db)))!.status).toBe(200);
    expect([...db.bang.keys()]).toEqual(['b@x.vn']);
    // Nhật ký không chứa email người đăng ký.
    expect(JSON.stringify(db.nhatKy)).not.toMatch(/@x\.vn|@mail/);
    expect(await xuLyDangKyStudio(['bao-loi'], 'GET', ngu(db))).toBeNull();
  });
});

describe('lời giới thiệu không dùng ba cụm chủ dự án đã bỏ (01/01/2027)', () => {
  const BA_CUM = /nguồn\s+mở|quảng\s+cáo|miễn\s+phí|open[\s-]source|advertis|free of charge|- free\b|isAccessibleForFree|"offers"/iu;
  it.each(['index.html', 'tham-quan.html', 'nhung.html', 'src/loi/gioi-thieu-chu.ts', 'src/loi/tu-dien-en.ts'])('%s', (tep) => {
    expect(readFileSync(tep, 'utf8')).not.toMatch(BA_CUM);
  });
});
