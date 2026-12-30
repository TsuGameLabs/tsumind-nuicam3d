/** Phase AN1 (27/10/2026): nền tảng API An ninh - Origin + CSRF, trần tần suất, kiểm đầu vào, RBAC tách quyền, nhật ký kiểm toán. */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { bamIp } from '../../../workers/api/src/gioi-han';
import { maCsrf } from '../../../workers/api/src/kiem-toan';
import { bangNhau, dsNguon, giayConLai, laTuyenAnNinh, nguonHopLe, quyenAnNinh } from '../bao-ve-studio';
import { kiemDauVao, maLoiCua, type LuocDo } from '../kiem-dau-vao';
import { DUONG_DAN_THE } from '../dinh-tuyen-studio';
import { quyenCua } from '../studio-quyen';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

describe('lõi: kiểm đầu vào theo lược đồ', () => {
  const LD: LuocDo = {
    kieu: 'doi-tuong',
    truong: {
      ten: { kieu: 'chu', tran: 10, batBuoc: true, ten: 'Tên' },
      so: { kieu: 'so', min: 0, max: 5, nguyen: true },
      loai: { kieu: 'chon', ds: ['a', 'b'] },
      ds: { kieu: 'mang', toiDa: 2, phanTu: { kieu: 'chon', ds: ['x', 'y'] } },
    },
  };
  it('chuẩn hóa: NFC + gom khoảng trắng, số từ chuỗi, trường vắng = null', () => {
    const kq = kiemDauVao(LD, { ten: '  Núi   Cấm ', so: '3', ds: ['x'] });
    expect(kq).toEqual({ ok: true, gt: { ten: 'Núi Cấm', so: 3, loai: null, ds: ['x'] } });
  });
  it('từ chối: trường lạ, thiếu bắt buộc, sai kiểu, ngoài khoảng, không nguyên, ngoài danh sách, mảng quá dài', () => {
    const sai = (x: unknown) => { const k = kiemDauVao(LD, x); return k.ok ? null : [k.code, k.truong]; };
    expect(sai({ ten: 'a', admin: true })).toEqual(['dau-vao-khong-hop-le', 'admin']);
    expect(sai({})).toEqual(['dau-vao-khong-hop-le', 'ten']);
    expect(sai({ ten: 5 })).toEqual(['dau-vao-khong-hop-le', 'ten']);
    expect(sai({ ten: 'a'.repeat(11) })).toEqual(['dau-vao-khong-hop-le', 'ten']);
    expect(sai({ ten: 'a', so: 9 })).toEqual(['dau-vao-khong-hop-le', 'so']);
    expect(sai({ ten: 'a', so: 1.5 })).toEqual(['dau-vao-khong-hop-le', 'so']);
    expect(sai({ ten: 'a', so: Infinity })).toEqual(['dau-vao-khong-hop-le', 'so']);
    expect(sai({ ten: 'a', loai: 'c' })).toEqual(['dau-vao-khong-hop-le', 'loai']);
    expect(sai({ ten: 'a', ds: ['x', 'y', 'x'] })).toEqual(['dau-vao-khong-hop-le', 'ds']);
    expect(sai({ ten: 'a', ds: ['z'] })).toEqual(['dau-vao-khong-hop-le', 'ds[0]']);
    expect(sai([])).toEqual(['dau-vao-khong-hop-le', '']);
    expect(sai({ ten: 'a', __proto__: { x: 1 } })).toBeNull(); // __proto__ trong literal là nguyên mẫu, không phải khóa riêng
    expect(sai(JSON.parse('{"ten":"a","__proto__":{"x":1}}'))).toEqual(['dau-vao-khong-hop-le', '__proto__']);
  });
  it('mã lỗi ổn định theo mã HTTP', () => {
    expect([400, 401, 403, 404, 409, 429, 503, 599, 418].map(maLoiCua)).toEqual(['dau-vao-khong-hop-le', 'chua-dang-nhap', 'khong-duoc-phep', 'khong-tim-thay', 'xung-dot', 'qua-nhanh', 'chua-san-sang', 'loi-may-chu', 'loi']);
  });
});

describe('lõi: nguồn, CSRF, nhóm tuyến, quyền', () => {
  it('Origin: chỉ studio + bản xem trước Pages của đúng project; thêm qua STUDIO_NGUON', () => {
    const ds = dsNguon('https://thu.example.com, http://localhost:3010 rac');
    expect(ds[0]).toBe('https://studio-nuicam3d.tsumind.com');
    expect(ds.at(-1)).toBe('https://thu.example.com');
    expect(ds).not.toContain('http://localhost:3010');
    for (const o of ['https://studio-nuicam3d.tsumind.com', 'HTTPS://STUDIO-NUICAM3D.TSUMIND.COM', 'https://3148479a.tsudev-nuicam3d-studio.pages.dev', 'https://thu.example.com']) expect(nguonHopLe(o, ds), o).toBe(true);
    for (const o of [null, '', 'null', 'http://studio-nuicam3d.tsumind.com', 'https://studio-nuicam3d.tsumind.com.evil.vn', 'https://evil.pages.dev', 'https://a.tsudev-nuicam3d-studio.pages.dev.evil.vn', 'https://a.b.tsudev-nuicam3d-studio.pages.dev', 'https://nuicam3d.tsumind.com']) expect(nguonHopLe(o, ds), String(o)).toBe(false);
  });
  it('so sánh hằng thời gian; giây tới đầu phút kế', () => {
    expect(bangNhau('abc', 'abc')).toBe(true);
    expect(bangNhau('abc', 'abd')).toBe(false);
    expect(bangNhau('', 'a')).toBe(false);
    expect(giayConLai(Date.UTC(2026, 9, 27, 8, 0, 15))).toBe(45);
  });
  it('nhóm tuyến An ninh; quyền tách: Giám sát chỉ Xem, Quản trị đủ ba', () => {
    expect(['an-ninh', 'chan-ip', 'tai-khoan', 'kiem-toan'].every(laTuyenAnNinh)).toBe(true);
    expect(laTuyenAnNinh('dia-danh')).toBe(false);
    expect(quyenAnNinh(['quan-tri'])).toEqual({ xem: true, chan: true, nguong: true });
    expect(quyenAnNinh(['giam-sat'])).toEqual({ xem: true, chan: false, nguong: false });
    expect(quyenAnNinh(['an-ninh-chan'])).toEqual({ xem: true, chan: true, nguong: false });
    expect(quyenAnNinh(['an-ninh-nguong'])).toEqual({ xem: true, chan: false, nguong: true });
    expect(quyenAnNinh(['bien-tap'])).toEqual({ xem: false, chan: false, nguong: false });
    expect(quyenCua(['an-ninh-xem'])).toMatchObject({ anNinhXem: true, anNinhChan: false, giamSat: false });
  });
  it('mã CSRF: cùng phiên = cùng mã; email / sub / iat / khóa khác = mã khác', async () => {
    const a = await maCsrf('k', 'a@xa.vn', 's', 100);
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(await maCsrf('k', 'a@xa.vn', 's', 100)).toBe(a);
    for (const b of [await maCsrf('k', 'b@xa.vn', 's', 100), await maCsrf('k', 'a@xa.vn', 't', 100), await maCsrf('k', 'a@xa.vn', 's', 101), await maCsrf('k2', 'a@xa.vn', 's', 100)]) expect(b).not.toBe(a);
  });
  it('thẻ con Kiểm toán có đường dẫn + nằm trong _routes.json của studio (CSP NONCE)', () => {
    expect(DUONG_DAN_THE).toContain('/an-ninh/kiem-toan');
    expect(JSON.parse(readFileSync('studio-pages/_routes.json', 'utf8')).include).toContain('/an-ninh/kiem-toan');
  });
  it('lõi src/loi/ không đọc import.meta.env trần (Worker api nhập lõi - ở đó không có import.meta.env, deploy chết 27/10)', () => {
    const sai = readdirSync('src/loi').filter((f) => f.endsWith('.ts')).filter((f) => /import\.meta\.env\.[A-Z]/.test(readFileSync(`src/loi/${f}`, 'utf8').replace(/^\s*(\/\/|\*).*$/gm, '')));
    expect(sai).toEqual([]);
  });
  it('migration 0022: ba vai trò An ninh + bảng kiem_toan chỉ thêm', () => {
    const sql = readFileSync('workers/api/migrations/0022_kiem_toan_quyen_an_ninh.sql', 'utf8');
    for (const v of ['an-ninh-xem', 'an-ninh-chan', 'an-ninh-nguong']) expect(sql).toContain(`'${v}'`);
    expect(sql).toMatch(/kiem_toan_khong_sua BEFORE UPDATE/);
    expect(sql).toMatch(/kiem_toan_khong_xoa BEFORE DELETE ON kiem_toan WHEN old\.luc > datetime\('now', '-365 days'\)/);
  });
});

describe('máy khách: ghiStudio lấy mã từ /toi, phiên đổi thì lấy lại và thử ĐÚNG một lần', () => {
  it('403 csrf -> lấy mã mới -> thử lại; 403 khác -> không thử lại', async () => {
    vi.resetModules();
    const { ghiStudio } = await import('../../chung/studio-ghi');
    const goi: Array<[string, Record<string, string>]> = [];
    let ma = 'A';
    const traLoi = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { 'content-type': 'application/json' } });
    vi.stubGlobal('fetch', async (u: string, init: RequestInit = {}) => {
      goi.push([u, (init.headers ?? {}) as Record<string, string>]);
      if (u === '/api/studio/toi') return traLoi(200, { status: 'success', data: { csrf: ma } });
      if (u === '/api/studio/x') return (init.headers as Record<string, string>)['x-studio-csrf'] === 'B' ? traLoi(200, { status: 'success', data: 1 }) : traLoi(403, { status: 'error', code: 'csrf', message: 'đổi' });
      return traLoi(403, { status: 'error', code: 'khong-duoc-phep', message: 'cấm' });
    });
    try {
      ma = 'A';
      const r0 = await ghiStudio('/api/studio/y', 'POST', '{}');
      expect(r0.status).toBe(403);
      ma = 'B';
      const r = await ghiStudio('/api/studio/x', 'PUT', '{"a":1}');
      expect(r.status).toBe(200);
      expect(goi.map(([u]) => u)).toEqual(['/api/studio/toi', '/api/studio/y', '/api/studio/x', '/api/studio/toi', '/api/studio/x']);
      expect(goi[1][1]).toMatchObject({ 'x-studio': '1', 'content-type': 'application/json', 'x-studio-csrf': 'A' });
      expect(goi[4][1]['x-studio-csrf']).toBe('B');
    } finally { vi.unstubAllGlobals(); }
  });
});

const NHOM = 'tsudev.cloudflareaccess.com';
const AUD = 'aud-an1';
const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn', PHIEN_KHOA: 'khoa-thu-an1' };
const BAY_GIO = Date.UTC(2026, 9, 27, 8, 0, 20);
const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | string): string => {
  const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b);
  let s = ''; for (const x of u) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
let khoa: CryptoKeyPair;
let layKhoa: LayKhoa;
const ky = async (email: string, iat = giay - 60): Promise<string> => {
  const dau = b64url(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
  const tt = b64url(JSON.stringify({ iss: `https://${NHOM}`, aud: [AUD], email, sub: `sub-${email}`, iat, exp: giay + 600, nbf: giay - 10 }));
  return `${dau}.${tt}.${b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', khoa.privateKey, new TextEncoder().encode(`${dau}.${tt}`)))}`;
};
const ORIGIN = 'https://studio-nuicam3d.tsumind.com';

describe.skipIf(!coPython())('Worker studio trên SQLite thật (đủ migration 0001-0022)', { timeout: 60_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(async () => {
    db = taoCsdlThat();
    khoa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
    layKhoa = async () => ({ keys: [jwk] });
  });
  beforeEach(() => xoaBoDemKhoa());

  interface Goi { method?: string; body?: unknown; origin?: string | null; csrf?: string | null; iat?: number; ip?: string }
  const goi = async (email: string, duong: string, o: Goi = {}) => {
    const h = new Headers({ 'cf-access-jwt-assertion': await ky(email, o.iat), 'user-agent': 'Thu/1.0', 'cf-connecting-ip': o.ip ?? '198.51.100.7' });
    const m = o.method ?? 'GET';
    if (m !== 'GET') {
      h.set('content-type', 'application/json'); h.set('x-studio', '1');
      if (o.origin !== null) h.set('origin', o.origin ?? ORIGIN);
      const ma = o.csrf === undefined ? await maCsrf(ENV.PHIEN_KHOA!, email, `sub-${email}`, o.iat ?? giay - 60) : o.csrf;
      if (ma !== null) h.set('x-studio-csrf', ma);
    }
    const r = await xuLyStudio(new Request(`https://noi-bo/api/studio/${duong}`, { method: m, headers: h, body: o.body === undefined ? undefined : JSON.stringify(o.body) }), db, ENV, layKhoa, BAY_GIO);
    if (!r) throw new Error('không xử lý');
    return { s: r.status, h: r.headers, b: await r.json() as { data?: any; code?: string; message?: string } };
  };

  it('/toi cấp mã CSRF đúng phiên; ghi thiếu / sai Origin -> 403 nguon; thiếu / sai / phiên cũ -> 403 csrf; đúng -> 200', async () => {
    const t = await goi('chu@xa.vn', 'toi');
    expect(t.b.data.csrf).toBe(await maCsrf(ENV.PHIEN_KHOA!, 'chu@xa.vn', 'sub-chu@xa.vn', giay - 60));
    const than = { vaiTro: ['an-ninh-xem'] };
    expect((await goi('chu@xa.vn', 'nguoi-dung/xem@xa.vn', { method: 'PUT', body: than, origin: null })).b).toMatchObject({ code: 'nguon' });
    expect((await goi('chu@xa.vn', 'nguoi-dung/xem@xa.vn', { method: 'PUT', body: than, origin: 'https://evil.vn' })).s).toBe(403);
    expect((await goi('chu@xa.vn', 'nguoi-dung/xem@xa.vn', { method: 'PUT', body: than, csrf: null })).b).toMatchObject({ code: 'csrf' });
    expect((await goi('chu@xa.vn', 'nguoi-dung/xem@xa.vn', { method: 'PUT', body: than, csrf: 'x'.repeat(43) })).b).toMatchObject({ code: 'csrf' });
    // Mã của phiên cũ (iat khác) không dùng được cho phiên mới.
    expect((await goi('chu@xa.vn', 'nguoi-dung/xem@xa.vn', { method: 'PUT', body: than, iat: giay - 30, csrf: t.b.data.csrf })).b).toMatchObject({ code: 'csrf' });
    expect((await goi('chu@xa.vn', 'nguoi-dung/xem@xa.vn', { method: 'PUT', body: than, origin: 'https://abc123.tsudev-nuicam3d-studio.pages.dev' })).s).toBe(200);
  });

  it('thân lỗi luôn có code; đầu vào có trường lạ -> 400 dau-vao-khong-hop-le', async () => {
    const r = await goi('chu@xa.vn', 'khong-co');
    expect(r.s).toBe(404);
    expect(r.b).toMatchObject({ code: 'khong-tim-thay' });
    expect((await goi('chu@xa.vn', 'chan-ip', { method: 'POST', body: { muc: '203.0.113.9', gio: 24, admin: 1 } })).b).toMatchObject({ code: 'dau-vao-khong-hop-le' });
    expect((await goi('chu@xa.vn', 'an-ninh/nguong', { method: 'PUT', body: { chan: 5, nghi: 1, 'khach-la': 2, sql: 1 } })).s).toBe(400);
    expect((await goi('chu@xa.vn', 'nguoi-dung/x@xa.vn', { method: 'PUT', body: { vaiTro: ['vua'] } })).b).toMatchObject({ code: 'dau-vao-khong-hop-le' });
  });

  it('RBAC tách quyền: Xem / Chặn / Đổi ngưỡng; Giám sát chỉ xem', async () => {
    for (const [e, v] of [['chan@xa.vn', 'an-ninh-chan'], ['nguong@xa.vn', 'an-ninh-nguong'], ['gs@xa.vn', 'giam-sat'], ['bt@xa.vn', 'bien-tap']]) {
      expect((await goi('chu@xa.vn', `nguoi-dung/${e}`, { method: 'PUT', body: { vaiTro: [v] } })).s).toBe(200);
    }
    expect((await goi('xem@xa.vn', 'chan-ip')).s).toBe(200);
    expect((await goi('xem@xa.vn', 'an-ninh/thong-ke')).s).toBe(200);
    expect((await goi('xem@xa.vn', 'chan-ip', { method: 'POST', body: { muc: '203.0.113.1' } })).s).toBe(403);
    expect((await goi('xem@xa.vn', 'an-ninh/nguong', { method: 'PUT', body: { chan: 5, nghi: 1, 'khach-la': 2 } })).s).toBe(403);
    expect((await goi('bt@xa.vn', 'chan-ip')).s).toBe(403);
    expect((await goi('bt@xa.vn', 'kiem-toan')).s).toBe(403);
    expect((await goi('gs@xa.vn', 'an-ninh/nguong', { method: 'PUT', body: { chan: 5, nghi: 1, 'khach-la': 2 } })).s).toBe(403);
    expect((await goi('gs@xa.vn', 'chan-ip', { method: 'POST', body: { muc: '203.0.113.1' } })).s).toBe(403);
    const c = await goi('chan@xa.vn', 'chan-ip', { method: 'POST', body: { muc: '203.0.113.1', gio: 24, mau: 'tan-cong', lyDo: 'dò quét' } });
    expect(c.s).toBe(201);
    expect((await goi('chan@xa.vn', `chan-ip/${c.b.data.ma}`, { method: 'PUT', body: { gio: 48 } })).s).toBe(200);
    expect((await goi('chan@xa.vn', `chan-ip/${c.b.data.ma}`, { method: 'DELETE', body: { lyDo: 'hết nguy cơ' } })).s).toBe(200);
    expect((await goi('chan@xa.vn', 'an-ninh/nguong', { method: 'PUT', body: { chan: 5, nghi: 1, 'khach-la': 2 } })).s).toBe(403);
    expect((await goi('nguong@xa.vn', 'an-ninh/nguong', { method: 'PUT', body: { chan: 7, nghi: 1, 'khach-la': 2 } })).s).toBe(200);
    expect((await goi('nguong@xa.vn', 'chan-ip', { method: 'POST', body: { muc: '203.0.113.2' } })).s).toBe(403);
  });

  it('kiểm toán: chặn / sửa hạn / gỡ / ngưỡng / vai trò có trước - sau + IP; IP chỉ Quản trị thấy; chỉ đọc', async () => {
    const qt = await goi('chu@xa.vn', 'kiem-toan');
    expect(qt.s).toBe(200);
    const theo = (h: string) => qt.b.data.ds.find((d: { hanhDong: string }) => d.hanhDong === h);
    expect(qt.b.data.ds.map((d: { hanhDong: string }) => d.hanhDong)).toEqual(expect.arrayContaining(['chan-ip', 'sua-han-chan-ip', 'huy-chan-ip', 'sua-nguong-an-ninh', 'dat-vai-tro']));
    expect(JSON.parse(theo('chan-ip').sau)).toMatchObject({ cidr: '203.0.113.1', gio: 24, lyDo: 'dò quét' });
    expect(theo('chan-ip').truoc).toBeNull();
    expect(JSON.parse(theo('sua-han-chan-ip').sau)).toMatchObject({ gio: 48 });
    expect(JSON.parse(theo('huy-chan-ip').truoc)).toMatchObject([{ cidr: '203.0.113.1' }]);
    expect(JSON.parse(theo('sua-nguong-an-ninh').truoc)).toMatchObject({ chan: 50 });
    expect(JSON.parse(theo('sua-nguong-an-ninh').sau)).toMatchObject({ chan: 7 });
    expect(theo('chan-ip')).toMatchObject({ email: 'chan@xa.vn', ip: '198.51.100.7', ua: 'Thu/1.0' });
    const xem = await goi('xem@xa.vn', 'kiem-toan?hanhDong=chan-ip');
    expect(xem.b.data.ds).toHaveLength(1);
    expect(xem.b.data.ds[0]).toMatchObject({ ip: null, ua: null, email: 'chan@xa.vn' });
    expect((await goi('xem@xa.vn', 'kiem-toan?email=chu@xa.vn')).b.data.ds.every((d: { email: string }) => d.email === 'chu@xa.vn')).toBe(true);
    expect((await goi('chu@xa.vn', "kiem-toan?hanhDong=x' OR 1")).s).toBe(400);
    expect((await goi('chu@xa.vn', 'kiem-toan', { method: 'DELETE', body: {} })).s).toBe(405);
    expect((await goi('chu@xa.vn', 'kiem-toan/1', { method: 'PUT', body: {} })).s).toBe(404);
    await expect(db.chayLo([{ sql: "UPDATE kiem_toan SET email = 'x@y.z'", thamSo: [] }])).rejects.toThrow(/chi them/);
    await expect(db.chayLo([{ sql: 'DELETE FROM kiem_toan', thamSo: [] }])).rejects.toThrow(/chi them/);
  });

  it('trần tần suất An ninh theo email + IP: đọc > 60 / ghi > 10 trong phút -> 429 + Retry-After; IP khác đếm riêng', async () => {
    const phut = Math.floor(BAY_GIO / 60_000);
    const ipB = await bamIp('198.51.100.7', ENV.PHIEN_KHOA!);
    await db.chayLo([
      { sql: 'INSERT INTO gioi_han (khoa, phut, dem) VALUES (?1, ?2, 60) ON CONFLICT (khoa, phut) DO UPDATE SET dem = 60', thamSo: [`an-ninh:doc:xem@xa.vn|${ipB}`, phut] },
      { sql: 'INSERT INTO gioi_han (khoa, phut, dem) VALUES (?1, ?2, 10) ON CONFLICT (khoa, phut) DO UPDATE SET dem = 10', thamSo: [`an-ninh:ghi:chan@xa.vn|${ipB}`, phut] },
    ]);
    const d = await goi('xem@xa.vn', 'chan-ip');
    expect(d.s).toBe(429);
    expect(d.b.code).toBe('qua-nhanh');
    expect(d.h.get('retry-after')).toBe('40');
    expect((await goi('xem@xa.vn', 'chan-ip', { ip: '198.51.100.8' })).s).toBe(200);
    expect((await goi('xem@xa.vn', 'dia-danh')).s).toBe(200); // ngoài nhóm An ninh: không tính trần này
    const g = await goi('chan@xa.vn', 'chan-ip', { method: 'POST', body: { muc: '203.0.113.3' } });
    expect(g.s).toBe(429);
    expect(g.h.get('retry-after')).toBe('40');
  });
});

describe('Pages Function studio chuyển Origin + X-Studio-Csrf tới Worker và Retry-After về trình duyệt', () => {
  it('chuyển đúng header', async () => {
    // @ts-expect-error tệp JS của Pages Function, không có khai báo kiểu
    const { onRequest } = await import('../../../studio-pages/functions/api/[[path]].js');
    const nhan: Request[] = [];
    const env = { API: { fetch: async (q: Request) => { nhan.push(q); return new Response('{"status":"error","code":"qua-nhanh"}', { status: 429, headers: { 'content-type': 'application/json', 'retry-after': '12' } }); } } };
    const req = new Request('https://studio-nuicam3d.tsumind.com/api/studio/chan-ip', { method: 'POST', headers: { origin: ORIGIN, 'x-studio-csrf': 'ma', 'x-studio': '1', 'content-type': 'application/json' }, body: '{}' });
    const r = await onRequest({ request: req, params: { path: ['studio', 'chan-ip'] }, env });
    expect(r.status).toBe(429);
    expect(r.headers.get('retry-after')).toBe('12');
    expect(nhan[0].headers.get('origin')).toBe(ORIGIN);
    expect(nhan[0].headers.get('x-studio-csrf')).toBe('ma');
  });
});
