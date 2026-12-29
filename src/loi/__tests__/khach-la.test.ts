/** Kế hoạch B3 (23/10/2026): khách lạ (phần mềm / terminal) + chặn IP / CIDR / quốc gia (lõi thuần + Worker trên SQLite thật). */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  bienDichChan, chamDiemKhach, chuanHoaCidr, cidrQuaRong, docCidr, docIp, khopChan, msHetHan, nenGhi, trongCidr, type DauHieuYeuCau,
} from '../khach-la';
import { docThongTinChan } from '../../giao-dien/ket-noi-bi-chan';
import { coCoAnNinh, donAnNinh, kiemKhach, xoaBoDemChan, xuLyAnNinhStudio } from '../../../workers/api/src/khach-la';
import { xuLyBaoMat } from '../../../workers/api/src/bao-mat';
// @ts-expect-error tệp JS của Pages Function
import { onRequest } from '../../../functions/api/[[path]].js';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';
const TRINH_DUYET: DauHieuYeuCau = { phuongThuc: 'POST', ua: CHROME, origin: 'https://nuicam3d.tsumind.com', secFetchSite: 'same-origin', secFetchMode: 'cors', acceptLanguage: 'vi-VN,vi;q=0.9' };
const CURL: DauHieuYeuCau = { phuongThuc: 'POST', ua: 'curl/8.5.0', origin: null, secFetchSite: null, secFetchMode: null, acceptLanguage: null };

describe('chấm điểm khách lạ', () => {
  it('trình duyệt thật: sạch ở cả đọc lẫn ghi; Safari cũ (không Sec-Fetch) vẫn sạch', () => {
    expect(chamDiemKhach(TRINH_DUYET)).toEqual({ diem: 0, muc: 'sach', lyDo: [] });
    expect(chamDiemKhach({ ...TRINH_DUYET, phuongThuc: 'GET', origin: null }).muc).toBe('sach');
    expect(chamDiemKhach({ ...TRINH_DUYET, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.4 Mobile/15E148 Safari/604.1', secFetchSite: null, secFetchMode: null }).muc).toBe('sach');
  });
  it('curl / wget / python / Go / node / UA trống: khách lạ ngay cả khi giả đủ header khác', () => {
    expect(chamDiemKhach(CURL).muc).toBe('khach-la');
    for (const ua of ['curl/8.5.0', 'Wget/1.21.4', 'python-requests/2.31.0', 'Python/3.12 aiohttp/3.9.1', 'Go-http-client/2.0', 'node', 'node-fetch/1.0', 'axios/1.6.7', 'PostmanRuntime/7.36.0', 'okhttp/4.12.0', 'Java/17.0.2', 'Deno/1.40.0', 'Bun/1.0.25', 'Python/3.11 websockets/12.0', 'sqlmap/1.8', '']) {
      const k = chamDiemKhach({ ...TRINH_DUYET, ua });
      expect(k.muc, ua).toBe('khach-la');
    }
  });
  it('trình duyệt tự động: chỉ nghi (không chặn) khi đủ header; UA giả trình duyệt mà thiếu header -> khách lạ ở tuyến ghi', () => {
    expect(chamDiemKhach({ ...TRINH_DUYET, ua: CHROME.replace('Chrome/', 'HeadlessChrome/') }).muc).toBe('nghi');
    const gia = chamDiemKhach({ ...CURL, ua: CHROME });
    expect(gia.muc).toBe('khach-la');
    expect(gia.lyDo).toEqual(['thieu-origin', 'thieu-sec-fetch', 'thieu-ngon-ngu']);
    // Cùng kẻ đó ở tuyến ĐỌC: 2 điểm = nghi (vẫn trả dữ liệu, ghi sự kiện).
    expect(chamDiemKhach({ ...CURL, ua: CHROME, phuongThuc: 'GET' }).muc).toBe('nghi');
  });
  it('POST chéo trang -> +2; phòng chơi (WebSocket sang workers.dev) không tính chéo trang; điểm bot Cloudflare thấp -> +2', () => {
    expect(chamDiemKhach({ ...TRINH_DUYET, secFetchSite: 'cross-site' }).lyDo).toContain('cheo-trang');
    expect(chamDiemKhach({ ...TRINH_DUYET, secFetchSite: 'cross-site', choCheoTrang: true }).muc).toBe('sach');
    expect(chamDiemKhach({ ...TRINH_DUYET, diemBot: 5 }).lyDo).toContain('cf-bot');
    expect(chamDiemKhach({ ...TRINH_DUYET, diemBot: 80 }).muc).toBe('sach');
  });
});

describe('IP / CIDR', () => {
  it('IPv4: đọc, từ chối rác / số 0 đầu / > 255', () => {
    expect(docIp('203.0.113.7')).toEqual({ ban: 4, so: BigInt(0xcb007107) });
    for (const x of ['1.2.3', '1.2.3.4.5', '256.1.1.1', '01.2.3.4', 'a.b.c.d', '', null, 7]) expect(docIp(x), String(x)).toBeNull();
  });
  it('IPv6: rút gọn ::, đủ 8 nhóm, IPv4 nhúng; ::ffff:a.b.c.d = IPv4', () => {
    expect(docIp('2001:db8::1')).toEqual({ ban: 6, so: (BigInt('0x20010db8') << BigInt(96)) | BigInt(1) });
    expect(docIp('2001:0db8:0000:0000:0000:0000:0000:0001')).toEqual(docIp('2001:db8::1'));
    expect(docIp('::')).toEqual({ ban: 6, so: BigInt(0) });
    expect(docIp('::1')).toEqual({ ban: 6, so: BigInt(1) });
    expect(docIp('::ffff:203.0.113.7')).toEqual(docIp('203.0.113.7'));
    expect(docIp('64:ff9b::1.2.3.4')?.ban).toBe(6);
    expect(docIp('fe80::1%eth0')).toEqual(docIp('fe80::1'));
    for (const x of ['1::2::3', '12345::', 'g::1', '1:2:3:4:5:6:7:8:9', '1:2:3:4:5:6:7', '::ffff:1.2.3.256']) expect(docIp(x), x).toBeNull();
  });
  it('CIDR v4 / v6: khớp trong mạng, không khớp ngoài mạng, không lẫn hai họ', () => {
    const c4 = docCidr('203.0.113.0/24')!;
    expect(trongCidr(docIp('203.0.113.255')!, c4)).toBe(true);
    expect(trongCidr(docIp('203.0.114.0')!, c4)).toBe(false);
    expect(trongCidr(docIp('::ffff:203.0.113.9')!, c4)).toBe(true);
    const c6 = docCidr('2001:db8:abcd::/48')!;
    expect(trongCidr(docIp('2001:db8:abcd:ffff::1')!, c6)).toBe(true);
    expect(trongCidr(docIp('2001:db8:abce::1')!, c6)).toBe(false);
    expect(trongCidr(docIp('203.0.113.1')!, c6)).toBe(false);
    expect(trongCidr(docIp('1.2.3.4')!, docCidr('0.0.0.0/0')!)).toBe(true);
    expect(trongCidr(docIp('1.2.3.4')!, docCidr('1.2.3.4')!)).toBe(true);
    expect(trongCidr(docIp('1.2.3.5')!, docCidr('1.2.3.4')!)).toBe(false);
    for (const x of ['1.2.3.0/33', '1.2.3.0/-1', '::/129', '1.2.3.0/24/1', '1.2.3.0/x']) expect(docCidr(x), x).toBeNull();
  });
  it('chuẩn hóa để lưu: xóa bit thừa, rút gọn IPv6 (RFC 5952), IP đơn không có /', () => {
    expect(chuanHoaCidr('203.0.113.77/24')).toBe('203.0.113.0/24');
    expect(chuanHoaCidr(' 203.0.113.7 ')).toBe('203.0.113.7');
    expect(chuanHoaCidr('2001:0DB8:0:0:1:0:0:1')).toBe('2001:db8::1:0:0:1');
    expect(chuanHoaCidr('2001:db8:abcd:1234::/48')).toBe('2001:db8:abcd::/48');
    expect(chuanHoaCidr('::ffff:1.2.3.0/120')).toBe('1.2.3.0/24');
    expect(chuanHoaCidr('::')).toBe('::');
    expect(cidrQuaRong(docCidr('10.0.0.0/7')!)).toBe(true);
    expect(cidrQuaRong(docCidr('10.0.0.0/8')!)).toBe(false);
    expect(cidrQuaRong(docCidr('2001::/15')!)).toBe(true);
  });
  it('bộ chặn: IP / mạng / quốc gia, bỏ quy tắc hết hạn, quy tắc rác bị bỏ', () => {
    const bay = Date.UTC(2026, 9, 23, 8);
    const bo = bienDichChan([
      { ma: 1, cidr: '198.51.100.0/24', quocGia: null, hetHan: '2026-10-23 07:00:00' },
      { ma: 2, cidr: '2001:db8::/32', quocGia: null, hetHan: null },
      { ma: 3, cidr: null, quocGia: 'cn', hetHan: '2026-10-24 08:00:00' },
      { ma: 4, cidr: 'rac', quocGia: null, hetHan: null },
    ]);
    expect(bo.ds).toHaveLength(3);
    expect(khopChan(bo, '198.51.100.9', 'VN', bay)).toBeNull();
    expect(khopChan(bo, '2001:db8:1::5', null, bay)).toEqual({ ma: 2, hetHanMs: Infinity });
    expect(khopChan(bo, '1.1.1.1', 'CN', bay)).toEqual({ ma: 3, hetHanMs: Date.UTC(2026, 9, 24, 8) });
    expect(khopChan(bo, null, null, bay)).toBeNull();
    expect(msHetHan('2026-10-23T08:00:00.000Z')).toBe(bay);
    expect(msHetHan('rac')).toBe(Infinity);
  });
  it('chống lặp sự kiện: cùng khóa trong 10 phút chỉ một lần; quá trần thì dọn', () => {
    const m = new Map<string, number>();
    expect(nenGhi(m, 'a', 0)).toBe(true);
    expect(nenGhi(m, 'a', 599_999)).toBe(false);
    expect(nenGhi(m, 'a', 600_000)).toBe(true);
    for (let i = 0; i < 10; i += 1) nenGhi(m, `k${i}`, 0, 1000, 5);
    expect(m.size).toBeLessThanOrEqual(5);
  });
  it('màn "Kết nối bị chặn": đọc thân 403 và lý do đóng 4003; rác -> null', () => {
    expect(docThongTinChan({ status: 'error', chan: { ma: 'CB-12', den: '2026-10-24T08:00:00.000Z' } })).toEqual({ ma: 'CB-12', den: '2026-10-24T08:00:00.000Z' });
    expect(docThongTinChan({ chan: { ma: 'CB-3', den: null } })).toEqual({ ma: 'CB-3', den: null });
    expect(docThongTinChan('chan-ip CB-7')).toEqual({ ma: 'CB-7', den: null });
    for (const x of [null, {}, { chan: { ma: '<b>' } }, 've khong hop le', 'chan-ip <x>']) expect(docThongTinChan(x)).toBeNull();
  });
});

describe('Pages Function + migration + tiêu đề', () => {
  it('mọi tuyến gửi dấu hiệu người gọi + x-khach; không chuyển cookie ở tuyến đọc; trả x-chan ở tuyến danh tính', async () => {
    const thay: Request[] = [];
    const env = { API: { fetch: async (r: Request) => { thay.push(r); return new Response(JSON.stringify({ status: 'error', chan: { ma: 'CB-1' } }), { status: 403, headers: { 'content-type': 'application/json', 'x-chan': 'CB-1' } }); } } };
    const h = { 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'curl/8', 'sec-fetch-site': 'same-origin', 'accept-language': 'vi', cookie: 'tb=x' };
    await onRequest({ request: new Request('https://nuicam3d.tsumind.com/api/the-gioi', { headers: h }), params: { path: ['the-gioi'] }, env });
    expect(thay[0].headers.get('x-khach')).toBe('1');
    expect(thay[0].headers.get('cf-connecting-ip')).toBe('203.0.113.7');
    expect(thay[0].headers.get('user-agent')).toBe('curl/8');
    expect(thay[0].headers.get('cookie')).toBeNull();
    const r = await onRequest({ request: new Request('https://nuicam3d.tsumind.com/api/toi', { headers: h }), params: { path: ['toi'] }, env });
    expect(r.status).toBe(403);
    expect(r.headers.get('x-chan')).toBe('CB-1');
    expect(thay[1].headers.get('cookie')).toBe('tb=x');
    expect(thay[1].headers.get('sec-fetch-site')).toBe('same-origin');
  });
  it('migration 0018 có mã băm; phòng chơi nối CÙNG D1; COOP + CORP ở trò chơi và studio', () => {
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0018_khach_la_chan_ip.sql');
    const ph = readFileSync('workers/phong/wrangler.toml', 'utf8');
    expect(ph).toContain('binding = "DB"');
    expect(ph).toContain(/database_id = "([^"]+)"/.exec(readFileSync('workers/api/wrangler.toml', 'utf8'))![1]);
    for (const tep of ['public/_headers', 'studio-pages/_headers']) {
      const s = readFileSync(tep, 'utf8');
      expect(s, tep).toContain('Cross-Origin-Opener-Policy: same-origin');
      // SEC1: CORP `same-site` ở luật /* phủ cả /models/* và /data/* (khai một lần - Pages nối giá trị trùng, xem sec1-bien-tieu-de).
      expect(s, tep).toMatch(/^\/\*\n(?: .*\n)*?  Cross-Origin-Resource-Policy: same-site/m);
    }
  });
});

describe.skipIf(!coPython())('Worker B3 trên SQLite thật (đủ migration 0018)', { timeout: 120_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  const hoan: Array<Promise<unknown>> = [];
  const choGhi = async () => { await Promise.all(hoan.splice(0)); };
  beforeAll(() => { db = taoCsdlThat(); });
  beforeEach(() => { xoaBoDemChan(); });
  const yc = (duong: string, o: { method?: string; ip?: string; qg?: string; khach?: boolean; h?: Record<string, string> } = {}) => {
    const h = new Headers({ 'cf-connecting-ip': o.ip ?? '203.0.113.7', 'cf-ipcountry': o.qg ?? 'VN', ...(o.khach === false ? {} : { 'x-khach': '1' }), ...o.h });
    return new Request(`https://api.noi-bo/api/${duong}`, { method: o.method ?? 'GET', headers: h, body: o.method && o.method !== 'GET' ? '{}' : undefined });
  };
  const TD = { 'user-agent': CHROME, origin: 'https://nuicam3d.tsumind.com', 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'cors', 'accept-language': 'vi' };
  const studio = (p: string[], m: string, than: Record<string, unknown> = {}, quanTri = true, q = '') => xuLyAnNinhStudio(p, m, {
    db, email: 'chu@xa.vn', quanTri, giamSat: true, phienIat: Math.floor(Date.now() / 1000), url: new URL(`https://noi-bo/api/studio/${p.join('/')}${q}`), than: async () => than,
    ok: (d, s = 200) => new Response(JSON.stringify({ status: 'success', data: d }), { status: s }),
    loi: (s, mes) => new Response(JSON.stringify({ status: 'error', message: mes }), { status: s }),
    ghiNhatKy: (nguoi, hanhDong, doiTuong, chiTiet) => ({ sql: 'INSERT INTO nhat_ky (nguoi, hanh_dong, doi_tuong, chi_tiet) VALUES (?1, ?2, ?3, ?4)', thamSo: [nguoi, hanhDong, doiTuong, JSON.stringify(chiTiet ?? null)] }),
  });

  it('trình duyệt sạch đi tiếp; curl đọc vẫn đi tiếp (ghi sự kiện), curl GHI -> 403; lượt nội bộ (không x-khach) không chấm', async () => {
    expect(await kiemKhach(yc('toi', { h: TD }), db, (p) => hoan.push(p))).toBeNull();
    expect(await kiemKhach(yc('thiet-bi', { method: 'POST', h: TD }), db, (p) => hoan.push(p))).toBeNull();
    expect(await kiemKhach(yc('ban-do-3d/public', { h: { 'user-agent': 'curl/8.5.0' } }), db, (p) => hoan.push(p))).toBeNull();
    const r = await kiemKhach(yc('su-kien', { method: 'POST', ip: '192.0.2.50', h: { 'user-agent': 'python-requests/2.31' } }), db, (p) => hoan.push(p), 'tb-may-1');
    expect(r?.status).toBe(403);
    expect((await r!.json()).ma).toBe('KHACH-LA');
    expect(await kiemKhach(yc('ban-do-3d/public', { khach: false }), db, (p) => hoan.push(p))).toBeNull();
    // Lặp lại cùng kịch bản: không sinh thêm dòng (chống lặp 10 phút).
    await kiemKhach(yc('su-kien', { method: 'POST', ip: '192.0.2.50', h: { 'user-agent': 'python-requests/2.31' } }), db, (p) => hoan.push(p), 'tb-may-1');
    await choGhi();
    const ds = await db.tatCa<{ loai: string; muc: string; ip: string; thiet_bi_id: string | null; tuyen: string; chi_tiet: string }>('SELECT loai, muc, ip, thiet_bi_id, tuyen, chi_tiet FROM su_kien_an_ninh ORDER BY id');
    expect(ds.map((x) => [x.loai, x.muc, x.tuyen])).toEqual([['khach-la', 'khach-la', 'GET /api/ban-do-3d/public'], ['ghi-tu-khach-la', 'khach-la', 'POST /api/su-kien']]);
    expect(ds[1]).toMatchObject({ ip: '192.0.2.50', thiet_bi_id: 'tb-may-1' });
    expect(JSON.parse(ds[1].chi_tiet).lyDo).toContain('ua-cong-cu');
  });
  it('thủy vân Tự động bật cho IP / thiết bị có sự kiện; /api/truy-vet trả tuDong theo IP', async () => {
    expect(await coCoAnNinh(db, 'tb-may-1', null)).toBe(true);
    expect(await coCoAnNinh(db, null, '192.0.2.50')).toBe(true);
    expect(await coCoAnNinh(db, 'tb-khac', '198.51.100.1')).toBe(false);
    const tv = async (ip: string) => (await (await xuLyBaoMat(new Request('https://api.noi-bo/api/truy-vet', { method: 'POST', headers: { origin: 'https://nuicam3d.tsumind.com', 'cf-connecting-ip': ip }, body: '{}' }), db, {}))!.json()).data.tuDong;
    expect(await tv('192.0.2.50')).toBe(true);
    expect(await tv('198.51.100.1')).toBe(false);
  });
  it('studio: xem trước số thiết bị dùng IP, chặn (mặc định 24 h) -> 403 + mã ở MỌI tuyến (kể cả đọc), trừ studio; gỡ -> thông', async () => {
    await db.chayLo([{ sql: "INSERT INTO truy_vet (ma, thiet_bi_id, ip, trang) VALUES ('AAAAAAAA', 'tb-a', '198.51.100.20', 'tro-choi'), ('BBBBBBBB', 'tb-b', '198.51.100.21', 'tro-choi'), ('CCCCCCCC', 'tb-c', '203.0.113.99', 'tro-choi')", thamSo: [] }]);
    const xem = await (await studio(['chan-ip', 'xem'], 'GET', {}, true, '?muc=198.51.100.0/24'))!.json();
    // 3 phiên: hai thiết bị + một phiên khách (không cookie) của bài trước ở 198.51.100.1.
    expect(xem.data).toMatchObject({ muc: '198.51.100.0/24', soPhien: 3, soThietBi: 2 });
    expect((await studio(['chan-ip'], 'POST', { muc: '10.0.0.0/7' }))!.status).toBe(400);
    expect((await studio(['chan-ip'], 'POST', { muc: 'VN' }))!.status).toBe(400);
    expect((await studio(['chan-ip'], 'POST', { muc: 'rac' }))!.status).toBe(400);
    expect((await studio(['chan-ip'], 'POST', { muc: '1.2.3.4', gio: 99999 }))!.status).toBe(400);
    expect((await studio(['chan-ip'], 'POST', { muc: '1.2.3.4' }, false))!.status).toBe(403);
    // SEC3: mẫu lý do bắt buộc.
    expect((await studio(['chan-ip'], 'POST', { muc: '198.51.100.77/24', lyDo: 'x' }))!.status).toBe(400);
    const tao = await studio(['chan-ip'], 'POST', { muc: '198.51.100.77/24', mau: 'tan-cong', lyDo: '  quét   tuyến ' });
    expect(tao!.status).toBe(201);
    const { data: q } = await tao!.json();
    expect(q).toMatchObject({ cidr: '198.51.100.0/24', quocGia: null, gio: 24 });
    const r = await kiemKhach(yc('ban-do-3d/public', { ip: '198.51.100.5', h: TD }), db, (p) => hoan.push(p));
    expect(r?.status).toBe(403);
    expect(r!.headers.get('x-chan')).toBe(`CB-${q.ma}`);
    const b = await r!.json();
    expect(b.chan.ma).toBe(`CB-${q.ma}`);
    expect(Date.parse(b.chan.den) - Date.now()).toBeGreaterThan(23 * 3600_000);
    // Không có x-khach (lượt nội bộ) vẫn bị chặn theo IP; studio thì không.
    expect((await kiemKhach(yc('the-gioi', { ip: '198.51.100.5', khach: false }), db, (p) => hoan.push(p)))?.status).toBe(403);
    expect(await kiemKhach(yc('studio/toi', { ip: '198.51.100.5' }), db, (p) => hoan.push(p))).toBeNull();
    expect(await kiemKhach(yc('ban-do-3d/public', { ip: '198.51.101.5', h: TD }), db, (p) => hoan.push(p))).toBeNull();
    // Quốc gia + vĩnh viễn.
    // SEC3: quốc gia + vĩnh viễn = xác nhận lần hai (428 khi thiếu).
    expect((await studio(['chan-ip'], 'POST', { muc: 'kp', gio: 0, mau: 'spam' }))!.status).toBe(428);
    const qg = await (await studio(['chan-ip'], 'POST', { muc: 'kp', gio: 0, mau: 'spam', xacNhan: true }))!.json();
    expect((await kiemKhach(yc('toi', { ip: '1.1.1.1', qg: 'KP', h: TD }), db, (p) => hoan.push(p)))?.status).toBe(403);
    const ds = await (await studio(['chan-ip'], 'GET'))!.json();
    expect(ds.data.map((x: { ma: number }) => x.ma)).toEqual([qg.data.ma, q.ma]);
    expect(ds.data[0]).toMatchObject({ quocGia: 'KP', hetHan: null, boi: 'chu@xa.vn' });
    expect(ds.data[1].lyDo).toBe('quét tuyến');
    expect((await studio(['chan-ip', String(q.ma)], 'DELETE'))!.status).toBe(400); // SEC3: hủy cần lý do
    expect((await studio(['chan-ip', String(q.ma)], 'DELETE', { lyDo: 'nhầm mạng' }))!.status).toBe(200);
    expect(await kiemKhach(yc('ban-do-3d/public', { ip: '198.51.100.5', h: TD }), db, (p) => hoan.push(p))).toBeNull();
    await choGhi();
    const nk = await db.tatCa<{ hanh_dong: string }>("SELECT hanh_dong FROM nhat_ky WHERE hanh_dong LIKE '%chan-ip' ORDER BY id");
    expect(nk.map((x) => x.hanh_dong)).toEqual(['chan-ip', 'chan-ip', 'huy-chan-ip']);
    const sk = await (await studio(['an-ninh'], 'GET'))!.json();
    expect(sk.data.some((x: { loai: string; muc: string }) => x.loai === 'ip-bi-chan' && x.muc === 'chan')).toBe(true);
  });
  it('SEC3 hiệu lực <= 5 s: quy tắc thêm thẳng vào D1 (isolate khác) có hiệu lực ở lần kiểm phiên bản kế tiếp', async () => {
    const t0 = Date.now();
    expect(await kiemKhach(yc('toi', { ip: '192.0.2.200', h: TD }), db, (p) => hoan.push(p), null, t0)).toBeNull();
    await db.chayLo([{ sql: "INSERT INTO chan_ip (cidr, boi) VALUES ('192.0.2.200', 'thu')", thamSo: [] }]);
    expect(await kiemKhach(yc('toi', { ip: '192.0.2.200', h: TD }), db, (p) => hoan.push(p), null, t0 + 3_000)).toBeNull();
    expect((await kiemKhach(yc('toi', { ip: '192.0.2.200', h: TD }), db, (p) => hoan.push(p), null, t0 + 5_100))?.status).toBe(403);
    await choGhi();
  });
  it('cron: sự kiện > 90 ngày và quy tắc hết hạn > 90 ngày bị xóa', async () => {
    await db.chayLo([
      { sql: "INSERT INTO su_kien_an_ninh (loai, muc, luc) VALUES ('cu', 'nghi', datetime('now', '-91 days'))", thamSo: [] },
      { sql: "INSERT INTO chan_ip (cidr, het_han, boi) VALUES ('192.0.2.1', datetime('now', '-91 days'), 'thu')", thamSo: [] },
    ]);
    await donAnNinh(db);
    expect(await db.tatCa("SELECT 1 FROM su_kien_an_ninh WHERE loai = 'cu'")).toHaveLength(0);
    expect(await db.tatCa("SELECT 1 FROM chan_ip WHERE cidr = '192.0.2.1'")).toHaveLength(0);
  });
});
