/** Đợt 4, Phase E1: danh tính khách (thiết bị) + đăng nhập Google trên Worker - cookie ký HMAC, chống CSRF, PKCE + state. */
import { describe, expect, it } from 'vitest';
import { docCookie, kyCookie, locTenThietBi, xuLyDanhTinh } from '../../../workers/api/src/danh-tinh';
import type { CsdlGhi, Lenh } from '../../../workers/api/src/csdl';
// @ts-expect-error tệp JS của Pages Function
import { onRequest } from '../../../functions/api/[[path]].js';

const KHOA = 'k'.repeat(40);
/** CSDL giả đủ cho các câu lệnh của danh-tinh.ts. */
const csdl = () => {
  const tb = new Map<string, { ten: string; tk: string | null }>(); const tk = new Map<string, { ten: string }>(); const tam = new Map<string, { verifier: string; tb: string }>();
  const db: CsdlGhi = {
    tatCa: async (sql: string, ...a: unknown[]) => {
      if (sql.includes('FROM thiet_bi t')) { const r = tb.get(a[0] as string); return (r ? [{ ten: r.ten, tk: r.tk, tkTen: r.tk ? tk.get(r.tk)?.ten : null, ncc: r.tk ? 'google' : null }] : []) as never; }
      if (sql.includes('FROM dang_nhap_tam')) { const r = tam.get(a[0] as string); return (r ? [{ verifier: r.verifier, tb: r.tb, luc: '' }] : []) as never; }
      return [] as never;
    },
    chayLo: async (lo: Lenh[]) => {
      for (const { sql, thamSo: a } of lo) {
        if (sql.startsWith('INSERT INTO thiet_bi')) tb.set(a[0] as string, { ten: a[1] as string, tk: null });
        else if (sql.startsWith('UPDATE thiet_bi SET ten')) tb.get(a[0] as string)!.ten = a[1] as string;
        else if (sql.startsWith('UPDATE thiet_bi SET tai_khoan_id = ?2')) tb.get(a[0] as string)!.tk = a[1] as string;
        else if (sql.startsWith('UPDATE thiet_bi SET tai_khoan_id = NULL')) tb.get(a[0] as string)!.tk = null;
        else if (sql.startsWith('INSERT INTO dang_nhap_tam')) tam.set(a[0] as string, { verifier: a[1] as string, tb: a[2] as string });
        else if (sql.startsWith('DELETE FROM dang_nhap_tam')) tam.delete(a[0] as string);
        else if (sql.startsWith('INSERT INTO tai_khoan')) tk.set(a[0] as string, { ten: a[2] as string });
      }
    },
  };
  return { db, tb, tk, tam };
};
const ENV = { PHIEN_KHOA: KHOA, GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'sec' };
const yc = (duong: string, o: RequestInit & { cookie?: string } = {}) => new Request(`https://nuicam3d.tsumind.com${duong}`, { ...o, headers: { origin: 'https://nuicam3d.tsumind.com', ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.headers as object ?? {}) } });

describe('cookie phiên', () => {
  it('ký -> đọc lại đúng mã; sửa một ký tự là từ chối; khóa khác là từ chối', async () => {
    const c = await kyCookie('abcdefghijklmnopqrstuv', KHOA);
    expect(await docCookie(`x=1; tb=${c}`, KHOA)).toBe('abcdefghijklmnopqrstuv');
    expect(await docCookie(`tb=${c.slice(0, -1)}A`, KHOA)).toBeNull();
    expect(await docCookie(`tb=${c}`, 'z'.repeat(40))).toBeNull();
    expect(await docCookie(null, KHOA)).toBeNull();
  });
  it('tên thiết bị qua bộ lọc', () => {
    expect(locTenThietBi('Điện thoại của Lan')).toBe('Điện thoại của Lan');
    expect(locTenThietBi('<script>')).toBe('Thiết bị');
    expect(locTenThietBi('ubnd')).toBe('Thiết bị');
  });
});

describe('thiết bị', () => {
  it('chưa có cookie: /api/toi rỗng; POST tạo thiết bị + Set-Cookie HttpOnly Secure SameSite=Lax; gọi lại với cookie thì nhận ra', async () => {
    const { db } = csdl();
    const r0 = await xuLyDanhTinh(yc('/api/toi'), db, ENV);
    expect((await r0!.json() as { data: { thietBi: null; google: boolean } }).data).toMatchObject({ thietBi: null, google: true });
    const r1 = await xuLyDanhTinh(yc('/api/thiet-bi', { method: 'POST', body: JSON.stringify({ ten: 'Máy tính nhà' }) }), db, ENV);
    expect(r1!.status).toBe(201);
    const sc = r1!.headers.get('set-cookie')!;
    expect(sc).toMatch(/HttpOnly/); expect(sc).toMatch(/Secure/); expect(sc).toMatch(/SameSite=Lax/);
    const cookie = sc.split(';')[0];
    const r2 = await xuLyDanhTinh(yc('/api/toi', { cookie }), db, ENV);
    expect((await r2!.json() as { data: { thietBi: { ten: string } } }).data.thietBi.ten).toBe('Máy tính nhà');
  });
  it('CSRF: tuyến ghi từ nguồn lạ -> 403; thiếu PHIEN_KHOA -> 503; tuyến không thuộc danh tính -> null', async () => {
    const { db } = csdl();
    expect((await xuLyDanhTinh(yc('/api/thiet-bi', { method: 'POST', headers: { origin: 'https://ke-xau.vn' } }), db, ENV))!.status).toBe(403);
    expect((await xuLyDanhTinh(yc('/api/toi'), db, {}))!.status).toBe(503);
    expect(await xuLyDanhTinh(yc('/api/the-gioi'), db, ENV)).toBeNull();
  });
});

describe('Google', () => {
  const taoThietBi = async (db: CsdlGhi) => (await xuLyDanhTinh(yc('/api/thiet-bi', { method: 'POST' }), db, ENV))!.headers.get('set-cookie')!.split(';')[0];
  it('chưa cấu hình -> 503; cấu hình rồi -> 302 sang Google với PKCE S256, state, chỉ openid profile', async () => {
    const { db, tam } = csdl();
    expect((await xuLyDanhTinh(yc('/api/dang-nhap/google'), db, { PHIEN_KHOA: KHOA }))!.status).toBe(503);
    const cookie = await taoThietBi(db);
    const r = await xuLyDanhTinh(yc('/api/dang-nhap/google', { cookie }), db, ENV);
    const u = new URL(r!.headers.get('location')!);
    expect(u.host).toBe('accounts.google.com');
    expect(u.searchParams.get('scope')).toBe('openid profile');
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    expect(tam.has(u.searchParams.get('state')!)).toBe(true);
  });
  it('quay về: state lạ / của thiết bị khác -> lỗi; đúng -> gắn tài khoản; aud sai -> lỗi', async () => {
    const { db, tb } = csdl();
    const cookie = await taoThietBi(db);
    const khac = await taoThietBi(db);
    const loc = (await xuLyDanhTinh(yc('/api/dang-nhap/google', { cookie }), db, ENV))!.headers.get('location')!;
    const state = new URL(loc).searchParams.get('state')!;
    const token = (aud: string) => async () => new Response(JSON.stringify({ id_token: `x.${btoa(JSON.stringify({ sub: '123', name: 'Lan', aud, iss: 'https://accounts.google.com' }))}.y` }));
    expect((await xuLyDanhTinh(yc(`/api/dang-nhap/google/ve?state=la&code=c`, { cookie }), db, ENV, token('cid') as never))!.headers.get('location')).toMatch(/dang-nhap=loi/);
    expect((await xuLyDanhTinh(yc(`/api/dang-nhap/google/ve?state=${state}&code=c`, { cookie: khac }), db, ENV, token('cid') as never))!.headers.get('location')).toMatch(/dang-nhap=loi/);
    const loc2 = (await xuLyDanhTinh(yc('/api/dang-nhap/google', { cookie }), db, ENV))!.headers.get('location')!;
    const st2 = new URL(loc2).searchParams.get('state')!;
    expect((await xuLyDanhTinh(yc(`/api/dang-nhap/google/ve?state=${st2}&code=c`, { cookie }), db, ENV, token('khac') as never))!.headers.get('location')).toMatch(/dang-nhap=loi/);
    const loc3 = (await xuLyDanhTinh(yc('/api/dang-nhap/google', { cookie }), db, ENV))!.headers.get('location')!;
    const st3 = new URL(loc3).searchParams.get('state')!;
    expect((await xuLyDanhTinh(yc(`/api/dang-nhap/google/ve?state=${st3}&code=c`, { cookie }), db, ENV, token('cid') as never))!.headers.get('location')).toMatch(/dang-nhap=ok/);
    expect([...tb.values()].some((x) => x.tk === 'google:123')).toBe(true);
  });
});

describe('Pages Function chuyển tuyến danh tính', () => {
  it('chuyển nguyên phương thức + cookie + origin, trả nguyên Set-Cookie', async () => {
    let nhan: Request | null = null;
    const env = { API: { fetch: async (r: Request) => { nhan = r; return new Response('{}', { status: 201, headers: { 'set-cookie': 'tb=x; HttpOnly', 'content-type': 'application/json' } }); } } };
    const req = new Request('https://nuicam3d.tsumind.com/api/thiet-bi', { method: 'POST', body: '{"ten":"a"}', headers: { cookie: 'tb=old', origin: 'https://nuicam3d.tsumind.com', 'content-type': 'application/json' } });
    const r = await onRequest({ request: req, params: { path: ['thiet-bi'] }, env });
    expect(r.status).toBe(201);
    expect(r.headers.get('set-cookie')).toBe('tb=x; HttpOnly');
    expect(nhan!.method).toBe('POST');
    expect(nhan!.headers.get('cookie')).toBe('tb=old');
    expect(await nhan!.text()).toBe('{"ten":"a"}');
  });
});
