/**
 * Phase SEC5 (23/11/2026): TUYẾN BẪY (honeypot) - lõi thuần + Worker trên SQLite thật (migration 0033) + Pages Function.
 * Một lượt gọi đường bẫy = chặn AN-A bậc 2; phản hồi phải giống hệt đường không tồn tại.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BAY_BAC, BAY_API, BAY_TRANG, BAY_TUYEN_PAGES, BAY_WAF, chuanHoaDuong, laTuyenBay } from '../tuyen-bay';
import { nhanLoaiSuKien } from '../su-kien-an-ninh';
import { kyMa, xoaBoDemChanTb } from '../../../workers/api/src/chan-thiet-bi';
import { xoaBoDemBay, xuLyTuyenBay } from '../../../workers/api/src/tuyen-bay';
import { xoaBoDemChan } from '../../../workers/api/src/khach-la';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as moiTuyen } from '../../../functions/api/[[path]].js';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as giuaTrang } from '../../../functions/_middleware.js';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const GOC = 'https://nuicam3d.tsumind.com';
const KHOA = 'khoa-thu-sec5-0123456789';
const ENV = { PHIEN_KHOA: KHOA };
const BAY = Date.parse('2026-11-23T10:00:00Z');

describe('lõi: nhận đường bẫy', () => {
  it('đúng đường trong danh sách và mọi đường con của nó', () => {
    expect(laTuyenBay('/wp-login.php')).toBe('/wp-login.php');
    expect(laTuyenBay('/wp-admin')).toBe('/wp-admin');
    expect(laTuyenBay('/wp-admin/setup-config.php')).toBe('/wp-admin');
    expect(laTuyenBay('/api/admin/nguoi-dung')).toBe('/api/admin');
    expect(laTuyenBay('/.git/config')).toBe('/.git');
  });
  it('nhóm WAF đã chặn ở edge: so kiểu CHỨA, không khai trong _routes.json (không bao giờ tới Function)', () => {
    const r = JSON.parse(readFileSync('public/_routes.json', 'utf8'));
    for (const b of BAY_WAF) {
      expect(laTuyenBay(`${b}/x`), b).toBe(b);
      expect(laTuyenBay(`/api${b}`), b).toBe(b);
      expect(r.include, b).not.toContain(b);
    }
    expect(laTuyenBay('/x/vendor/autoload.php')).toBe('/vendor');
  });
  it('đuôi của nền tảng khác (PHP / ASP / JSP) là bẫy dù đường lạ', () => {
    expect(laTuyenBay('/abc/xyz.php')).toBe('duoi:php');
    expect(laTuyenBay('/api/x.aspx')).toBe('duoi:aspx');
    expect(laTuyenBay('/shell.php7')).toBe('duoi:php7');
  });
  it('chuẩn hóa: %xx, chữ hoa, `//`, `\\`, dấu / cuối, query', () => {
    expect(chuanHoaDuong('/WP-Admin/')).toBe('/wp-admin');
    expect(chuanHoaDuong('//wp-admin//x')).toBe('/wp-admin/x');
    expect(chuanHoaDuong('/a?b=1#c')).toBe('/a');
    expect(laTuyenBay('/%77p-login.php')).toBe('/wp-login.php');
    expect(laTuyenBay('/wp-admin\\x')).toBe('/wp-admin');
    expect(laTuyenBay('/%ZZ')).toBeNull();
  });
  it('KHÔNG bắt oan trang / tuyến THẬT của trò chơi', () => {
    const that = ['/', '/index.html', '/tham-quan', '/tham-quan.html', '/nhung', '/nhung.html', '/nhung-choi', '/sw.js', '/manifest.webmanifest',
      '/api/ban-do-3d/public', '/api/the-gioi', '/api/toi', '/api/thiet-bi', '/api/dang-nhap/google', '/api/ma-thiet-bi', '/api/kiem-trang',
      '/api/ky', '/api/lien-ket', '/api/csp-bao-cao', '/api/suc-khoe', '/api/gia-dich-vu', '/api/tai-nguyen', '/api/cau-hinh-bao-mat',
      '/api/ban-do/v1/ap', '/api/tep/logo/abc.png', '/api/studio/chan-thiet-bi', '/models/nha.glb', '/data/dia-hinh.bin', '/assets/main-abc12345.js'];
    for (const d of that) expect(laTuyenBay(d), d).toBeNull();
  });
  it('mọi đường bẫy dạng trang đều có trong public/_routes.json (không có thì Function không bao giờ thấy)', () => {
    const r = JSON.parse(readFileSync('public/_routes.json', 'utf8'));
    for (const t of BAY_TUYEN_PAGES) expect(r.include, t).toContain(t);
    expect(r.include.length).toBeLessThanOrEqual(100);
  });
  it('bẫy dưới /api/ không cần khai tuyến (đã có /api/*); bậc sàn là 2', () => {
    expect(BAY_API.every((b) => b.startsWith('/api/'))).toBe(true);
    expect(BAY_TRANG.every((b) => !b.startsWith('/api/'))).toBe(true);
    expect(BAY_BAC).toBe(2);
    expect(nhanLoaiSuKien('tuyen-bay')).toMatch(/máy quét/);
  });
});

const yc = (duongBay: string, o: { ip?: string; cookie?: string; m?: string } = {}) => {
  const h = new Headers({ 'cf-connecting-ip': o.ip ?? '203.0.113.9', 'user-agent': 'curl/8.5.0', 'x-khach': '1', 'x-bay': duongBay });
  if (o.cookie) h.set('cookie', o.cookie);
  return new Request('https://api.noi-bo/api/tuyen-bay', { method: o.m ?? 'POST', headers: h });
};

describe.skipIf(!coPython())('Worker: một lượt bẫy -> chặn bậc 2 (SQLite thật, migration 0033)', { timeout: 60_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  const cho: Array<Promise<unknown>> = [];
  const hoan = (p: Promise<unknown>) => { cho.push(p); };
  const xong = async () => { await Promise.all(cho.splice(0)); };

  beforeAll(() => { db = taoCsdlThat(); });
  beforeEach(() => { xoaBoDemChanTb(true); xoaBoDemChan(); xoaBoDemBay(); });

  const dem = async (sql: string, ...t: unknown[]) => (await db.tatCa<{ n: number }>(sql, ...t))[0]?.n ?? 0;

  it('không cookie mã thiết bị (máy quét): ghi vi phạm `bay` + quy tắc chan_ip tự động 1 giờ, KHÔNG chặn mã nào', async () => {
    const r = await xuLyTuyenBay(yc('/wp-login.php', { ip: '198.51.100.5' }), db, ENV, hoan, BAY) as Response;
    expect(r.status).toBe(204);
    expect(await r.text()).toBe('');
    await xong();
    const [v] = await db.tatCa<{ loai: string; muc: number; ip: string; ma_tb: string | null }>('SELECT loai, muc, ip, ma_tb FROM vi_pham_tan_suat');
    expect(v).toMatchObject({ loai: 'bay', muc: BAY_BAC, ip: '198.51.100.5', ma_tb: null });
    const [c] = await db.tatCa<{ cidr: string; boi: string; ly_do: string; het_han: string }>('SELECT cidr, boi, ly_do, het_han FROM chan_ip');
    expect(c).toMatchObject({ cidr: '198.51.100.5', boi: 'tu-dong' });
    expect(c.ly_do).toMatch(/tuyến bẫy/i);
    expect(Date.parse(`${c.het_han.replace(' ', 'T')}Z`) - BAY).toBe(60 * 60_000);
    expect(await dem('SELECT COUNT(*) AS n FROM chan_thiet_bi')).toBe(0);
  });

  it('có cookie mã thiết bị (trình duyệt thật): chặn ĐÚNG mã bậc 2, KHÔNG chặn cả IP (CGNAT)', async () => {
    const ma = 'K7Q2M9XA';
    const r = await xuLyTuyenBay(yc('/api/admin', { ip: '203.0.113.50', cookie: `__Host-tb=${await kyMa(ma, KHOA)}` }), db, ENV, hoan, BAY) as Response;
    expect(r.status).toBe(204);
    await xong();
    const [c] = await db.tatCa<{ muc: number; boi: string; ly_do: string; chi_quan_tri: number }>('SELECT muc, boi, ly_do, chi_quan_tri FROM chan_thiet_bi WHERE ma_tb = ?1', ma);
    expect(c).toMatchObject({ muc: BAY_BAC, boi: 'tu-dong', chi_quan_tri: 0 });
    expect(c.ly_do).toMatch(/tuyến bẫy/i);
    expect(await dem("SELECT COUNT(*) AS n FROM chan_ip WHERE cidr = '203.0.113.50'")).toBe(0);
    const [sk] = await db.tatCa<{ loai: string; muc: string; tuyen: string }>("SELECT loai, muc, tuyen FROM su_kien_an_ninh WHERE loai = 'tuyen-bay' ORDER BY id DESC");
    expect(sk).toMatchObject({ loai: 'tuyen-bay', muc: 'chan' });
    expect(sk.tuyen).toContain('/api/admin');
  });

  it('bị quét hàng loạt đường: D1 chỉ ghi MỘT vi phạm mỗi 60 giây mỗi IP (bộ đếm trong isolate)', async () => {
    const truoc = await dem('SELECT COUNT(*) AS n FROM vi_pham_tan_suat');
    for (const d of ['/wp-login.php', '/.env', '/phpmyadmin/index.php', '/api/admin', '/solr/admin/info', '/x.php']) {
      await xuLyTuyenBay(yc(d, { ip: '198.51.100.77' }), db, ENV, hoan, BAY + 1000) as Response;
    }
    await xong();
    expect(await dem('SELECT COUNT(*) AS n FROM vi_pham_tan_suat') - truoc).toBe(1);
  });

  it('tái phạm sau khi đã bị bẫy: leo lên bậc 3 (4 lần / 24 h), không tụt về bậc 2', async () => {
    for (let i = 0; i < 4; i += 1) {
      xoaBoDemBay();
      await xuLyTuyenBay(yc('/wp-login.php', { ip: '198.51.100.123' }), db, ENV, hoan, BAY + i * 1000) as Response;
      await xong();
    }
    const ds = await db.tatCa<{ muc: number }>("SELECT muc FROM vi_pham_tan_suat WHERE ip = '198.51.100.123' ORDER BY id");
    expect(ds.map((x) => x.muc)).toEqual([2, 2, 2, 3]);
  });

  it('đường KHÔNG phải bẫy / phương thức khác / không IP + không cookie: 204 im lặng, không ghi gì', async () => {
    const truoc = await dem('SELECT COUNT(*) AS n FROM vi_pham_tan_suat');
    for (const r of [
      await xuLyTuyenBay(yc('/tham-quan'), db, ENV, hoan, BAY) as Response,
      await xuLyTuyenBay(yc('/wp-login.php', { m: 'GET' }), db, ENV, hoan, BAY) as Response,
      await xuLyTuyenBay(new Request('https://api.noi-bo/api/tuyen-bay', { method: 'POST', headers: { 'x-bay': '/wp-login.php' } }), db, ENV, hoan, BAY) as Response,
    ]) expect(r.status).toBe(204);
    await xong();
    expect(await dem('SELECT COUNT(*) AS n FROM vi_pham_tan_suat')).toBe(truoc);
  });

  it('tuyến khác đi qua không bị nhận là bẫy', async () => {
    expect(await xuLyTuyenBay(new Request('https://api.noi-bo/api/the-gioi'), db, ENV, hoan, BAY)).toBeNull();
  });
});

describe('Pages Function: bẫy trả đúng cái 404 của đường không tồn tại', () => {
  const api = () => {
    const thay: Request[] = [];
    return { thay, env: { API: { fetch: async (q: Request) => { thay.push(q); return new Response(null, { status: 204 }); } } } };
  };
  it('/api/<bẫy>: 404 giống đường lạ + báo Worker kèm đường đã gọi và cookie mã thiết bị', async () => {
    const { thay, env } = api();
    const ck = '__Host-tb=K7Q2M9XA.abcdefghijklmnopqrstuvwxyz012345';
    const r = await moiTuyen({ request: new Request(`${GOC}/api/admin/x`, { headers: { cookie: `a=1; ${ck}` } }), params: { path: ['admin', 'x'] }, env }) as Response;
    expect(r.status).toBe(404);
    expect(await r.json()).toEqual({ message: 'Không tìm thấy.' });
    expect(new URL(thay[0].url).pathname).toBe('/api/tuyen-bay');
    expect(thay[0].headers.get('x-bay')).toBe('/api/admin/x');
    expect(thay[0].headers.get('cookie')).toBe(ck);
    // Giống HỆT phản hồi của một đường /api/ không có thật (không header lạ, không độ trễ khác).
    const la = await moiTuyen({ request: new Request(`${GOC}/api/khong-co-dau`), params: { path: ['khong-co-dau'] }, env }) as Response;
    expect(la.status).toBe(404);
    expect(await la.json()).toEqual({ message: 'Không tìm thấy.' });
  });
  it('middleware: /wp-login.php báo Worker rồi trả NGUYÊN phản hồi của Pages (không trang chặn, không nonce lạ)', async () => {
    const { thay, env } = api();
    const tiep = async () => new Response('404', { status: 404, headers: { 'content-type': 'text/html' } });
    const r = await giuaTrang({ request: new Request(`${GOC}/wp-login.php`), env, next: tiep }) as Response;
    expect(r.status).toBe(404);
    expect(thay).toHaveLength(1);
    expect(thay[0].headers.get('x-bay')).toBe('/wp-login.php');
  });
  it('middleware KHÔNG báo trùng với Function cho /api/<bẫy>', async () => {
    const { thay, env } = api();
    const tiep = async () => new Response('{}', { status: 404 });
    await giuaTrang({ request: new Request(`${GOC}/api/admin`), env, next: tiep });
    expect(thay).toHaveLength(0);
  });
  it('trang thật vẫn đi tiếp bình thường (middleware chỉ hỏi Worker chuyện chặn thiết bị)', async () => {
    const { thay, env } = api();
    const tiep = async () => new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } });
    const r = await giuaTrang({ request: new Request(`${GOC}/tham-quan`), env, next: tiep }) as Response;
    expect(r.status).toBe(200);
    expect(thay.every((q) => !new URL(q.url).pathname.includes('tuyen-bay'))).toBe(true);
  });
  it('tuyến /api/tuyen-bay KHÔNG mở ra ngoài qua Function (chỉ gọi nội bộ qua service binding)', () => {
    const js = readFileSync('functions/api/[[path]].js', 'utf8');
    expect(js).not.toMatch(/'tuyen-bay'/);
    expect(js).toContain('api.noi-bo/api/tuyen-bay');
  });
});
