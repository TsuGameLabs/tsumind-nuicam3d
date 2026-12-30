/** Phase AN-B (12/11/2026): URL ký - lõi thuần + Worker trên SQLite thật (đủ migration 0024) + Pages Function. */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  b64url, bangHangThoiGian, base32, bocFetchKy, capKy, docThamSoLk, docToken, docYeuCauLienKet, HAN_KY_MS, kiemKy, kyTuyen, LA_MA, maCuaToken,
  moLienKetKy, taoMaNgauNhien, taoToken, TUYEN_KY, tuyenCanKy, xinLienKetKy,
} from '../url-ky';
import { CHAN_MAC_DINH, docCauHinhChan, loiCauHinhChan } from '../ma-thiet-bi';
import { kyMa, xoaBoDemChanTb } from '../../../workers/api/src/chan-thiet-bi';
import { dungVeThaoTac, kiemKyTuyen, taoVeThaoTac, xoaDemKySai, xuLyLienKetStudio, xuLyUrlKy } from '../../../workers/api/src/url-ky';
import { xoaBoDemChan } from '../../../workers/api/src/khach-la';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as moiTuyen } from '../../../functions/api/[[path]].js';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const KHOA = 'khoa-thu-an-b-0123456789abcdef';
const ENV = { PHIEN_KHOA: KHOA };
const GOC = 'https://nuicam3d.tsumind.com';
const BAY = Date.parse('2026-11-12T10:00:00Z');
const hoan = () => {};

describe('lõi: mã hóa + so sánh', () => {
  it('base32 Crockford: 16 byte -> 26 ký tự, không I L O U; mã ngẫu nhiên khác nhau', () => {
    expect(base32(new Uint8Array(16))).toBe('0'.repeat(26));
    expect(base32(new Uint8Array(16).fill(255))).toBe(`7${'Z'.repeat(25)}`);
    const a = taoMaNgauNhien();
    expect(a).toMatch(LA_MA);
    expect(taoMaNgauNhien()).not.toBe(a);
    expect(b64url([251, 255])).toBe('-_8');
  });
  it('so sánh thời gian hằng', () => {
    expect(bangHangThoiGian('abc', 'abc')).toBe(true);
    expect(bangHangThoiGian('abc', 'abd')).toBe(false);
    expect(bangHangThoiGian('abc', 'ab')).toBe(false);
  });
});

describe('lõi: chữ ký tuyến động', () => {
  it('đúng tuyến + đúng thiết bị + còn hạn -> ok; khác tuyến / khác thiết bị / sửa hạn -> sai; quá hạn -> het-han', async () => {
    const het = BAY + HAN_KY_MS;
    const k = await kyTuyen(KHOA, '/api/the-gioi', het, 'K7Q2M9XA');
    expect(await kiemKy(KHOA, k, '/api/the-gioi', 'K7Q2M9XA', BAY)).toBe('ok');
    expect(await kiemKy(KHOA, k, '/api/tai-nguyen', 'K7Q2M9XA', BAY)).toBe('sai');
    expect(await kiemKy(KHOA, k, '/api/the-gioi', 'AAAAAAAA', BAY)).toBe('sai');
    expect(await kiemKy(KHOA, k, '/api/the-gioi', null, BAY)).toBe('sai');
    expect(await kiemKy('khoa-khac-0123456789', k, '/api/the-gioi', 'K7Q2M9XA', BAY)).toBe('sai');
    expect(await kiemKy(KHOA, `${(het + 1).toString(36)}.${k.split('.')[1]}`, '/api/the-gioi', 'K7Q2M9XA', BAY)).toBe('sai');
    expect(await kiemKy(KHOA, k, '/api/the-gioi', 'K7Q2M9XA', het + 1)).toBe('het-han');
    expect(await kiemKy(KHOA, null, '/api/the-gioi', null, BAY)).toBe('thieu');
    expect(await kiemKy(KHOA, 'rac', '/api/the-gioi', null, BAY)).toBe('sai');
    // Hạn xa hơn máy chủ có thể cấp = sai (không cần biết khóa).
    const xa = await kyTuyen(KHOA, '/api/the-gioi', BAY + 24 * 3_600_000, null);
    expect(await kiemKy(KHOA, xa, '/api/the-gioi', null, BAY)).toBe('sai');
  });
  it('capKy: đủ mọi tuyến, conLai 600 giây', async () => {
    const c = await capKy(KHOA, null, BAY);
    expect(Object.keys(c.ky).sort()).toEqual([...TUYEN_KY].sort());
    expect(c.conLai).toBe(600);
    for (const d of TUYEN_KY) expect(await kiemKy(KHOA, c.ky[d], d, null, BAY)).toBe('ok');
  });
});

describe('lõi: token link / vé', () => {
  it('đúng phạm vi -> ok; phạm vi khác / sửa mã / sửa hạn -> sai; quá hạn -> het-han', async () => {
    const ma = taoMaNgauNhien();
    const t = await taoToken(KHOA, 'vi-tri', ma, BAY + 1000);
    expect(t.length).toBeLessThanOrEqual(61);
    expect(maCuaToken(t)).toBe(ma);
    expect(await docToken(KHOA, 'vi-tri', t, BAY)).toEqual({ kq: 'ok', ma, het: BAY + 1000 });
    expect((await docToken(KHOA, 'thao-tac', t, BAY)).kq).toBe('sai');
    const [m, h, k] = t.split('.');
    expect((await docToken(KHOA, 'vi-tri', `${m.slice(0, 25)}${m[25] === '0' ? '1' : '0'}.${h}.${k}`, BAY)).kq).toBe('sai');
    expect((await docToken(KHOA, 'vi-tri', `${m}.${(BAY + 9e6).toString(36)}.${k}`, BAY)).kq).toBe('sai');
    expect((await docToken(KHOA, 'vi-tri', t, BAY + 2000)).kq).toBe('het-han');
    expect((await docToken(KHOA, 'vi-tri', 'x'.repeat(200), BAY)).kq).toBe('sai');
  });
  it('thân yêu cầu link: tọa độ trong 100 km, hạn 1..30 ngày, trường lạ -> null', () => {
    expect(docYeuCauLienKet({ x: 12.345, z: -3 })).toEqual({ duLieu: { x: 12.3, z: -3 }, hanMs: 7 * 86_400_000 });
    expect(docYeuCauLienKet({ x: 1, z: 2, huong: 1.5, ngay: 30 })?.hanMs).toBe(30 * 86_400_000);
    for (const sai of [null, [], { x: 1 }, { x: 2e5, z: 0 }, { x: 1, z: 2, ngay: 31 }, { x: 1, z: 2, la: 1 }, { x: '1', z: 2 }, { x: 1, z: 2, huong: 99 }]) expect(docYeuCauLienKet(sai)).toBeNull();
  });
  it('tham số ?lk=', () => {
    expect(docThamSoLk('?lk=ABC.def_-')).toBe('ABC.def_-');
    expect(docThamSoLk('?lk=<script>')).toBeNull();
    expect(docThamSoLk(`?lk=${'a'.repeat(62)}`)).toBeNull();
  });
});

describe('lõi: bọc fetch', () => {
  const nhat = () => {
    const goi: Array<{ url: string; ky: string | null }> = [];
    let lan = 0;
    let traHetHan = false;
    const goc = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      goi.push({ url, ky: new Headers(init?.headers).get('x-ky') });
      if (traHetHan) { traHetHan = false; return new Response('{}', { status: 403, headers: { 'x-ky': 'het-han' } }); }
      return new Response('{}');
    };
    const xinKy = async () => { lan += 1; return { conLai: 600, ky: { '/api/the-gioi': `ky${lan}`, '/api/tai-nguyen': `tn${lan}` } }; };
    return { goi, goc, xinKy, lan: () => lan, hetHan: () => { traHetHan = true; } };
  };
  it('chỉ tuyến động cùng nguồn được ký; một lần xin cho nhiều lượt song song; giữ header cũ', async () => {
    const n = nhat();
    let gio = 0;
    const f = bocFetchKy(n.goc, () => GOC, n.xinKy, () => gio);
    await Promise.all([f('/api/the-gioi', { headers: { accept: 'application/json' } }), f('/api/tai-nguyen'), f('/data/poi.json'), f('https://khac.vn/api/the-gioi')]);
    expect(n.lan()).toBe(1);
    expect(Object.fromEntries(n.goi.map((g) => [g.url, g.ky]))).toEqual({ '/api/the-gioi': 'ky1', '/api/tai-nguyen': 'tn1', '/data/poi.json': null, 'https://khac.vn/api/the-gioi': null });
    gio = 541_000; // sau 9 phút + 1 giây -> xin lại
    await f(`${GOC}/api/the-gioi`);
    expect(n.lan()).toBe(2);
    expect(n.goi.at(-1)!.ky).toBe('ky2');
    expect(tuyenCanKy('/api/the-gioi?x=1', GOC)).toBe('/api/the-gioi');
    expect(tuyenCanKy('/api/the-gioix', GOC)).toBeNull();
  });
  it('403 het-han -> xin lại + thử ĐÚNG một lần; không xin được chữ ký -> gọi như cũ', async () => {
    const n = nhat();
    const f = bocFetchKy(n.goc, () => GOC, n.xinKy, () => 0);
    n.hetHan();
    const r = await f('/api/the-gioi');
    expect(r.status).toBe(200);
    expect(n.goi.map((g) => g.ky)).toEqual(['ky1', 'ky2']);
    const g2 = bocFetchKy(n.goc, () => GOC, async () => null, () => 0);
    await g2('/api/the-gioi');
    expect(n.goi.at(-1)!.ky).toBeNull();
  });
});

describe('lõi: cấu hình chặn mở rộng (AN-B)', () => {
  it('kyBatBuoc mặc định bật, kySaiPhut 3..1000', () => {
    expect(CHAN_MAC_DINH).toMatchObject({ kyBatBuoc: true, kySaiPhut: 20 });
    expect(docCauHinhChan({ kyBatBuoc: false, kySaiPhut: 2 })).toMatchObject({ kyBatBuoc: false, kySaiPhut: 20 });
    expect(loiCauHinhChan({ ...CHAN_MAC_DINH, kySaiPhut: 5000 })).toMatch(/kySaiPhut/);
    expect(loiCauHinhChan({ ...CHAN_MAC_DINH, kyBatBuoc: false })).toBeNull();
  });
});

const yc = (duong: string, o: { ip?: string; cookie?: string; m?: string; body?: unknown; khach?: boolean; ky?: string; origin?: string } = {}) => {
  const h = new Headers({ 'cf-connecting-ip': o.ip ?? '203.0.113.7', 'user-agent': 'Mozilla/5.0 Chrome/141', origin: o.origin ?? GOC, 'content-type': 'application/json' });
  if (o.khach !== false) h.set('x-khach', '1');
  if (o.cookie) h.set('cookie', o.cookie);
  if (o.ky) h.set('x-ky', o.ky);
  return new Request(`https://api.noi-bo${duong}`, { method: o.m ?? 'GET', headers: h, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
};

describe.skipIf(!coPython())('Worker: URL ký (SQLite thật, migration 0024)', { timeout: 60_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(() => { db = taoCsdlThat(); });
  beforeEach(() => { xoaBoDemChanTb(true); xoaBoDemChan(); xoaDemKySai(); });
  const MA = 'K7Q2M9XA';
  const cookie = async () => `__Host-tb=${await kyMa(MA, KHOA)}`;

  it('tuyến động: thiếu -> 403 thieu; có chữ ký đúng -> qua; hết hạn -> 403 het-han; studio / không x-khach / tuyến khác không kiểm', async () => {
    const ck = await cookie();
    const r = await kiemKyTuyen(yc('/api/the-gioi', { cookie: ck }), db, ENV, hoan, BAY);
    expect(r!.status).toBe(403);
    expect(r!.headers.get('x-ky')).toBe('thieu');
    const c = await capKy(KHOA, MA, BAY);
    expect(await kiemKyTuyen(yc('/api/the-gioi', { cookie: ck, ky: c.ky['/api/the-gioi'] }), db, ENV, hoan, BAY)).toBeNull();
    expect((await kiemKyTuyen(yc('/api/the-gioi', { cookie: ck, ky: c.ky['/api/the-gioi'] }), db, ENV, hoan, BAY + HAN_KY_MS + 1))!.headers.get('x-ky')).toBe('het-han');
    expect(await kiemKyTuyen(yc('/api/the-gioi', { khach: false }), db, ENV, hoan, BAY)).toBeNull();
    expect(await kiemKyTuyen(yc('/api/suc-khoe', { cookie: ck }), db, ENV, hoan, BAY)).toBeNull();
    expect(await kiemKyTuyen(yc('/api/the-gioi', { cookie: ck }), db, {}, hoan, BAY)).toBeNull();
  });
  it('/api/ky cấp chữ ký gắn mã thiết bị của cookie', async () => {
    const r = await xuLyUrlKy(yc('/api/ky', { cookie: await cookie() }), db, ENV, hoan, BAY);
    const d = ((await r!.json()) as { data: { ky: Record<string, string> } }).data;
    expect(await kiemKy(KHOA, d.ky['/api/tai-nguyen'], '/api/tai-nguyen', MA, BAY)).toBe('ok');
    expect(await kiemKy(KHOA, d.ky['/api/tai-nguyen'], '/api/tai-nguyen', null, BAY)).toBe('sai');
  });
  it('kyBatBuoc tắt: thiếu chữ ký được qua, chữ ký SAI vẫn 403', async () => {
    await db.chayLo([{ sql: "INSERT INTO cau_hinh (khoa, gia_tri) VALUES ('chan_thiet_bi', ?1)", thamSo: [JSON.stringify({ ...CHAN_MAC_DINH, kyBatBuoc: false })] }]);
    xoaBoDemChanTb();
    expect(await kiemKyTuyen(yc('/api/the-gioi', { cookie: await cookie() }), db, ENV, hoan, BAY)).toBeNull();
    expect((await kiemKyTuyen(yc('/api/the-gioi', { cookie: await cookie(), ky: `${(BAY + 1000).toString(36)}.${'a'.repeat(32)}` }), db, ENV, hoan, BAY))!.headers.get('x-ky')).toBe('sai');
    await db.chayLo([{ sql: "DELETE FROM cau_hinh WHERE khoa = 'chan_thiet_bi'", thamSo: [] }]);
    xoaBoDemChanTb();
  });
  it('chữ ký sai vượt kySaiPhut / phút -> MỘT vi phạm AN-A (bậc 1) + 403 chanTb; mã bị chặn', async () => {
    const ck = `__Host-tb=${await kyMa('SAKK0001', KHOA)}`;
    const gia = `${(BAY + 1000).toString(36)}.${'b'.repeat(32)}`;
    let cuoi: Response | null = null;
    for (let i = 0; i < 21; i += 1) cuoi = await kiemKyTuyen(yc('/api/the-gioi', { cookie: ck, ky: gia }), db, ENV, hoan, BAY + i);
    expect(cuoi!.status).toBe(403);
    expect(((await cuoi!.json()) as { chanTb?: { ma: string; muc: number } }).chanTb).toMatchObject({ ma: 'SAKK0001', muc: 1 });
    const vp = await db.tatCa<{ loai: string; dem: number }>("SELECT loai, dem FROM vi_pham_tan_suat WHERE ma_tb = 'SAKK0001'");
    expect(vp).toEqual([{ loai: 'api', dem: 21 }]);
    const [c] = await db.tatCa<{ lyDo: string }>("SELECT ly_do AS lyDo FROM chan_thiet_bi WHERE ma_tb = 'SAKK0001'");
    expect(c.lyDo).toMatch(/chữ ký URL sai/);
  });

  it('link: tạo -> mở -> thu hồi bởi đúng thiết bị; thiết bị khác không thu hồi được; Origin lạ -> 403', async () => {
    const ck = await cookie();
    expect((await xuLyUrlKy(yc('/api/lien-ket', { m: 'POST', cookie: ck, body: { x: 10, z: 20 }, origin: 'https://la.example' }), db, ENV, hoan, BAY))!.status).toBe(403);
    expect((await xuLyUrlKy(yc('/api/lien-ket', { m: 'POST', cookie: ck, body: { x: 'a' } }), db, ENV, hoan, BAY))!.status).toBe(400);
    const r = await xuLyUrlKy(yc('/api/lien-ket', { m: 'POST', cookie: ck, body: { x: 10.04, z: -20, huong: 1 } }), db, ENV, hoan, BAY);
    expect(r!.status).toBe(201);
    const { token, het } = ((await r!.json()) as { data: { token: string; het: string } }).data;
    expect(het).toBe('2026-11-19T10:00:00.000Z');
    const mo = await xuLyUrlKy(yc(`/api/lien-ket/${token}`), db, ENV, hoan, BAY + 1000);
    expect(((await mo!.json()) as { data: unknown }).data).toEqual({ x: 10, z: -20, huong: 1, het });
    expect((await xuLyUrlKy(yc(`/api/lien-ket/${token}`), db, ENV, hoan, BAY + 8 * 86_400_000))!.status).toBe(410);
    const khac = `__Host-tb=${await kyMa('KHAC0001', KHOA)}`;
    expect((await xuLyUrlKy(yc(`/api/lien-ket/${token}`, { m: 'DELETE', cookie: khac }), db, ENV, hoan, BAY))!.status).toBe(403);
    expect((await xuLyUrlKy(yc(`/api/lien-ket/${token}`, { m: 'DELETE', cookie: ck }), db, ENV, hoan, BAY))!.status).toBe(200);
    expect((await xuLyUrlKy(yc(`/api/lien-ket/${token}`), db, ENV, hoan, BAY + 2000))!.status).toBe(410);
    // Token làm giả (mã thật, chữ ký bịa) -> 403, không lộ dữ liệu.
    const [m, h] = token.split('.');
    expect((await xuLyUrlKy(yc(`/api/lien-ket/${m}.${h}.${'A'.repeat(22)}`), db, ENV, hoan, BAY))!.status).toBe(403);
  });
  it('link: tối đa 30 / thiết bị / 24 giờ', async () => {
    const ck = `__Host-tb=${await kyMa('NHEM0001', KHOA)}`;
    for (let i = 0; i < 30; i += 1) expect((await xuLyUrlKy(yc('/api/lien-ket', { m: 'POST', cookie: ck, body: { x: i, z: 0 } }), db, ENV, hoan, BAY + i))!.status).toBe(201);
    expect((await xuLyUrlKy(yc('/api/lien-ket', { m: 'POST', cookie: ck, body: { x: 1, z: 0 } }), db, ENV, hoan, BAY + 100))!.status).toBe(429);
  });
  it('vé thao tác: dùng ĐÚNG một lần, đúng hành động, trong hạn; token link không dùng làm vé được', async () => {
    const v = await taoVeThaoTac(db, KHOA, 'qt@xa.vn', 'mo-khoa', 'K7Q2M9XA', BAY);
    expect(await dungVeThaoTac(db, KHOA, v.token, 'duyet', BAY)).toBeNull();
    const v2 = await taoVeThaoTac(db, KHOA, 'qt@xa.vn', 'mo-khoa', 'K7Q2M9XA', BAY);
    expect(await dungVeThaoTac(db, KHOA, v2.token, 'mo-khoa', BAY + 1000)).toEqual({ doiTuong: 'K7Q2M9XA', boi: 'qt@xa.vn' });
    expect(await dungVeThaoTac(db, KHOA, v2.token, 'mo-khoa', BAY + 2000)).toBeNull();
    const v3 = await taoVeThaoTac(db, KHOA, 'qt@xa.vn', 'mo-khoa', null, BAY);
    expect(await dungVeThaoTac(db, KHOA, v3.token, 'mo-khoa', BAY + 11 * 60_000)).toBeNull();
    const lk = await taoToken(KHOA, 'vi-tri', maCuaToken(v3.token)!, BAY + 60_000);
    expect(await dungVeThaoTac(db, KHOA, lk, 'mo-khoa', BAY)).toBeNull();
  });
  it('studio: danh sách, thu hồi cần lý do + quyền chặn, vé chỉ Quản trị; kiểm toán', async () => {
    const kt: string[] = [];
    const c = (o: { quanTri?: boolean; chan?: boolean; than?: Record<string, unknown> } = {}) => ({
      db, email: 'qt@xa.vn', quanTri: o.quanTri ?? true, bayGio: BAY, bi: KHOA,
      anNinh: { xem: true, chan: o.chan ?? true, nguong: true },
      kiemToan: (h: string, d: string | null) => { kt.push(h); return { sql: 'INSERT INTO kiem_toan (email, hanh_dong, doi_tuong) VALUES (?1, ?2, ?3)', thamSo: ['qt@xa.vn', h, d] }; },
      ok: (d: unknown, s = 200) => new Response(JSON.stringify({ data: d }), { status: s }),
      loi: (s: number, m: string) => new Response(JSON.stringify({ message: m }), { status: s }),
      ghiNhatKy: () => ({ sql: 'SELECT 1', thamSo: [] }),
      than: async () => o.than ?? {},
    });
    const r = await xuLyUrlKy(yc('/api/lien-ket', { m: 'POST', body: { x: 1, z: 1 } }), db, ENV, hoan, BAY);
    const ma = maCuaToken(((await r!.json()) as { data: { token: string } }).data.token)!;
    const ds = ((await (await xuLyLienKetStudio(['lien-ket'], 'GET', c()))!.json()) as { data: Array<{ ma: string; conHan: boolean }> }).data;
    expect(ds.find((d) => d.ma === ma)?.conHan).toBe(true);
    expect((await xuLyLienKetStudio(['lien-ket', ma, 'thu-hoi'], 'POST', c({ than: {} })))!.status).toBe(400);
    expect((await xuLyLienKetStudio(['lien-ket', ma, 'thu-hoi'], 'POST', c({ chan: false, than: { lyDo: 'spam' } })))!.status).toBe(403);
    expect((await xuLyLienKetStudio(['lien-ket', ma, 'thu-hoi'], 'POST', c({ than: { lyDo: 'Link lan truyền sai mục đích' } })))!.status).toBe(200);
    expect((await xuLyLienKetStudio(['lien-ket', ma, 'thu-hoi'], 'POST', c({ than: { lyDo: 'lần hai' } })))!.status).toBe(409);
    expect((await xuLyLienKetStudio(['ve-thao-tac'], 'POST', c({ quanTri: false, than: { hanhDong: 'mo-khoa' } })))!.status).toBe(403);
    expect((await xuLyLienKetStudio(['ve-thao-tac'], 'POST', c({ than: { hanhDong: 'MO KHOA' } })))!.status).toBe(400);
    expect((await xuLyLienKetStudio(['ve-thao-tac'], 'POST', c({ than: { hanhDong: 'mo-khoa', doiTuong: 'K7Q2M9XA' } })))!.status).toBe(201);
    expect(kt).toEqual(['thu-hoi-lien-ket', 'tao-ve-thao-tac']);
  });
});

describe('máy khách: tạo / mở link qua Function', () => {
  it('xinLienKetKy -> URL /tham-quan?lk=; lỗi -> null; moLienKetKy phân biệt không dùng được / lỗi mạng', async () => {
    const tk = await taoToken(KHOA, 'vi-tri', taoMaNgauNhien(), BAY);
    const ok = async () => new Response(JSON.stringify({ data: { token: tk } }), { status: 201 });
    expect(await xinLienKetKy(ok, GOC, 1, 2)).toBe(`${GOC}/tham-quan?lk=${tk}`);
    expect(await xinLienKetKy(async () => new Response('', { status: 503 }), GOC, 1, 2)).toBeNull();
    expect(await moLienKetKy(async () => new Response(JSON.stringify({ data: { x: 5, z: 6, het: 'x' } })), tk)).toEqual({ x: 5, z: 6 });
    expect(await moLienKetKy(async () => new Response('{}', { status: 410 }), tk)).toBe('khong-dung');
    expect(await moLienKetKy(async () => { throw new Error('mang'); }, tk)).toBe('loi');
  });
});

describe('Pages Function: chuyển chữ ký + tuyến link', () => {
  it('x-ky đúng dạng được chuyển, sai dạng bị bỏ; 403 kèm x-ky trả lại trang; /api/ban-do-3d/public 403 không thành 503', async () => {
    const thay: Request[] = [];
    const env = { API: { fetch: async (q: Request) => { thay.push(q); return new Response('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-ky': 'thieu' } }); } } };
    const ky = `${(BAY).toString(36)}.${'a'.repeat(32)}`;
    const r = await moiTuyen({ request: new Request(`${GOC}/api/the-gioi`, { headers: { 'x-ky': ky } }), params: { path: ['the-gioi'] }, env });
    expect(thay[0].headers.get('x-ky')).toBe(ky);
    expect(r.status).toBe(403);
    expect(r.headers.get('x-ky')).toBe('thieu');
    await moiTuyen({ request: new Request(`${GOC}/api/tai-nguyen`, { headers: { 'x-ky': 'rac<>' } }), params: { path: ['tai-nguyen'] }, env });
    expect(thay[1].headers.get('x-ky')).toBeNull();
    const p = await moiTuyen({ request: new Request(`${GOC}/api/ban-do-3d/public?kem=don-vi`), params: { path: ['ban-do-3d', 'public'] }, env });
    expect(p.status).toBe(403);
    expect(p.headers.get('x-ky')).toBe('thieu');
  });
  it('lien-ket/<token> đúng dạng mới đi qua; ky + lien-ket trong nhóm danh tính', async () => {
    const thay: string[] = [];
    const env = { API: { fetch: async (q: Request) => { thay.push(new URL(q.url).pathname); return new Response('{}'); } } };
    const tk = await taoToken(KHOA, 'vi-tri', taoMaNgauNhien(), BAY);
    await moiTuyen({ request: new Request(`${GOC}/api/lien-ket/${tk}`), params: { path: ['lien-ket', tk] }, env });
    expect((await moiTuyen({ request: new Request(`${GOC}/api/lien-ket/abc`), params: { path: ['lien-ket', 'abc'] }, env })).status).toBe(404);
    await moiTuyen({ request: new Request(`${GOC}/api/ky`), params: { path: ['ky'] }, env });
    expect(thay).toEqual([`/api/lien-ket/${tk}`, '/api/ky']);
  });
  it('Worker index nối kiemKyTuyen TRƯỚC xuLy (gói thế giới) và cron dọn lien_ket_ky', () => {
    const src = readFileSync('workers/api/src/index.ts', 'utf8');
    expect(src.indexOf('kiemKyTuyen(req')).toBeGreaterThan(src.indexOf('xuLyMaThietBi(req'));
    expect(src.indexOf('kiemKyTuyen(req')).toBeLessThan(src.indexOf('return await xuLy(req'));
    expect(src).toContain('donLienKet(boc(env.DB))');
  });
});
