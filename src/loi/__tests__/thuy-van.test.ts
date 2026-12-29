/** Kế hoạch B1 (23/10/2026): thủy vân + mã truy vết + cấu hình bảo mật (lõi thuần + tuyến Worker trên SQLite thật). */
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BAO_VE_MAC_DINH } from '../bao-ve';
import {
  BANG_MA, boCucThuyVan, chuanHoaMa, coChuThuyVan, dinhDangMa, docCauHinhBaoMat, dongThuyVan, laMaTruyVet, nenHienThuyVan, tachTrinhDuyet,
  taoMaTruyVet, THUY_VAN_MAC_DINH, TRAN_KHOI,
} from '../thuy-van';
import { tomTrinhDuyet } from '../bao-loi';
import { donTruyVet, xuLyBaoMat } from '../../../workers/api/src/bao-mat';
import { kyCookie } from '../../../workers/api/src/danh-tinh';
import { TRAN_PHUT } from '../../../workers/api/src/gioi-han';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import { themGhi } from './tro-giup/studio-ghi';

describe('cấu hình thủy vân', () => {
  it('thiếu / rác -> mặc định; kẹp độ mờ, góc; lọc trang; giữ trường lạ của phase sau', () => {
    expect(docCauHinhBaoMat(null).thuyVan).toEqual(THUY_VAN_MAC_DINH);
    expect(docCauHinhBaoMat('x').thuyVan).toEqual(THUY_VAN_MAC_DINH);
    const c = docCauHinhBaoMat({ thuyVan: { cheDo: 'tu-dong', kieu: 'giua', doMo: 99, goc: -80.4, dong1: '  <b>THỬ</b>\n NGHIỆM ', trang: ['studio', 'la', 'nhung'] }, chongSaoChep: { bat: true } });
    expect(c.thuyVan).toEqual({ cheDo: 'tu-dong', kieu: 'giua', doMo: 30, goc: -45, dong1: 'bTHỬ/b NGHIỆM', trang: ['nhung', 'studio'] });
    expect(c.chongSaoChep).toEqual({ bat: true });
    expect(docCauHinhBaoMat({ thuyVan: { doMo: 0, dong1: '   ' } }).thuyVan).toMatchObject({ doMo: 3, dong1: THUY_VAN_MAC_DINH.dong1 });
    expect(docCauHinhBaoMat({ thuyVan: { dong1: 'x'.repeat(100) } }).thuyVan.dong1).toHaveLength(60);
  });
  it('hiện: Bật theo trang; Tự động chỉ khi có cờ; Tắt không bao giờ', () => {
    const tv = { ...THUY_VAN_MAC_DINH, trang: ['tro-choi' as const] };
    expect(nenHienThuyVan(tv, 'tro-choi', false)).toBe(true);
    expect(nenHienThuyVan(tv, 'studio', true)).toBe(false);
    expect(nenHienThuyVan({ ...tv, cheDo: 'tu-dong' }, 'tro-choi', false)).toBe(false);
    expect(nenHienThuyVan({ ...tv, cheDo: 'tu-dong' }, 'tro-choi', true)).toBe(true);
    expect(nenHienThuyVan({ ...tv, cheDo: 'tat' }, 'tro-choi', true)).toBe(false);
  });
  it('dòng chữ: dòng 1, phiên bản, mã có định dạng; không mã thì 2 dòng', () => {
    expect(dongThuyVan(THUY_VAN_MAC_DINH, 'v0.13.0 · build 261023.abc1234', 'K7Q2M9XA')).toEqual(['BẢN THỬ KỸ THUẬT', 'v0.13.0 · build 261023.abc1234', '#K7Q2-M9XA']);
    expect(dongThuyVan(THUY_VAN_MAC_DINH, 'v1', null)).toHaveLength(2);
  });
});

describe('mã truy vết', () => {
  it('8 ký tự Crockford, đúng biên 0 / tối đa, không I L O U', () => {
    expect(taoMaTruyVet([0, 0, 0, 0, 0])).toBe('00000000');
    expect(taoMaTruyVet([255, 255, 255, 255, 255])).toBe('ZZZZZZZZ');
    expect(taoMaTruyVet([0, 0, 0, 0, 31])).toBe('0000000Z');
    for (let i = 0; i < 200; i += 1) {
      const m = taoMaTruyVet(crypto.getRandomValues(new Uint8Array(5)));
      expect(laMaTruyVet(m)).toBe(true);
      expect(m).not.toMatch(/[ILOU]/);
    }
    expect(BANG_MA).toHaveLength(32);
  });
  it('định dạng + chuẩn hóa chuỗi người dùng gõ / đọc từ ảnh', () => {
    expect(dinhDangMa('K7Q2M9XA')).toBe('#K7Q2-M9XA');
    expect(chuanHoaMa('#k7q2-m9xa')).toBe('K7Q2M9XA');
    expect(chuanHoaMa(' K7Q2 M9XA ')).toBe('K7Q2M9XA');
    expect(chuanHoaMa('#O1LI-0000')).toBe('01110000');
    expect(chuanHoaMa('K7Q2-M9X')).toBeNull();
    expect(chuanHoaMa('K7Q2-M9XU')).toBeNull();
  });
});

describe('bố cục', () => {
  it('giữa màn: một khối ở tâm; cỡ chữ theo khung, có trần', () => {
    expect(boCucThuyVan(800, 600, 'giua', -30, 300, 80)).toEqual([{ x: 400, y: 300 }]);
    expect(coChuThuyVan(390, 844, 'lap')).toBeGreaterThanOrEqual(12);
    expect(coChuThuyVan(5000, 5000, 'giua')).toBe(72);
    expect(coChuThuyVan(100, 100, 'giua')).toBe(18);
  });
  it('lặp: phủ đều cả bốn góc khung (mọi điểm trong khung có khối gần), ở mọi góc nghiêng', () => {
    for (const [w, h] of [[1920, 1080], [390, 844]]) for (const goc of [-45, -30, 0, 20, 45]) {
      const ds = boCucThuyVan(w, h, 'lap', goc, 220, 60);
      expect(ds.length).toBeGreaterThan(3);
      expect(ds.length).toBeLessThanOrEqual(TRAN_KHOI);
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) {
        expect(Math.min(...ds.slice(0, 600).map((p) => Math.hypot(p.x - x, p.y - y)))).toBeLessThan(260);
      }
    }
  });
  it('khung khổng lồ: không vượt trần', () => {
    expect(boCucThuyVan(20000, 20000, 'lap', 10, 10, 10).length).toBe(TRAN_KHOI);
  });
  it('tách trình duyệt / HĐH cho bảng truy_vet', () => {
    expect(tachTrinhDuyet(tomTrinhDuyet('Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36'))).toEqual({ trinhDuyet: 'Chrome 140', heDieuHanh: 'Android' });
    expect(tachTrinhDuyet(tomTrinhDuyet('curl/8.5.0'))).toEqual({ trinhDuyet: 'khác', heDieuHanh: 'khác' });
  });
});

describe('Pages Function + migration', () => {
  it('Pages Function chuyển ĐÚNG hai tuyến mới; migration có mã băm', () => {
    const f = readFileSync('functions/api/[[path]].js', 'utf8');
    expect(f).toContain("'truy-vet'");
    expect(f).toContain("duong === 'cau-hinh-bao-mat'");
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0017_thuy_van_truy_vet.sql');
    expect(TRAN_PHUT['/api/truy-vet']).toBeDefined();
  });
});

const KHOA = 'k'.repeat(40);
const NHOM = 'tsudev.cloudflareaccess.com'; const AUD = 'aud-b1';
const BAY_GIO = Date.UTC(2026, 9, 23, 8); const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | Uint8Array | string): string => { const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b); return btoa(Array.from(u, (x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

describe.skipIf(!coPython())('tuyến Worker B1 trên SQLite thật (đủ migration 0017)', { timeout: 120_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>; let khoa: CryptoKeyPair; let layKhoa: LayKhoa;
  const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn' };
  beforeAll(async () => {
    db = taoCsdlThat();
    khoa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
    layKhoa = async () => ({ keys: [jwk] }); xoaBoDemKhoa();
    await db.chayLo([{ sql: "INSERT INTO thiet_bi (id, ten, trinh_duyet) VALUES ('tb-sach-0000000001', 'Máy sạch', ''), ('tb-co-000000000001', 'Máy có cờ', '')", thamSo: [] }]);
    await db.chayLo([{ sql: "INSERT INTO tin_hieu (thiet_bi_id, loai) VALUES ('tb-co-000000000001', 'devtools')", thamSo: [] }]);
  });
  const congKhai = async (duong: string, o: { method?: string; origin?: string; tb?: string; body?: unknown } = {}) => {
    const h = new Headers({ 'cf-connecting-ip': '203.0.113.7', 'cf-ipcountry': 'VN', 'x-asn': 'AS7552 Viettel', 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
    if (o.origin !== undefined) h.set('origin', o.origin);
    if (o.tb) h.set('cookie', `tb=${await kyCookie(o.tb, KHOA)}`);
    const r = await xuLyBaoMat(new Request(`https://api.noi-bo/api/${duong}`, { method: o.method ?? 'GET', headers: h, body: o.body === undefined ? undefined : JSON.stringify(o.body) }), db, { PHIEN_KHOA: KHOA });
    return { r: r!, b: await r!.json() as { data?: any; message?: string } };
  };
  const studio = async (email: string, duong: string, method = 'GET', body?: unknown) => {
    const tt = b64url(JSON.stringify({ iss: `https://${NHOM}`, aud: [AUD], email, sub: 's', exp: giay + 600, nbf: giay - 10 }));
    const dau = b64url(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
    const ky = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', khoa.privateKey, new TextEncoder().encode(`${dau}.${tt}`));
    const h = new Headers({ 'cf-access-jwt-assertion': `${dau}.${tt}.${b64url(ky)}`, 'cf-connecting-ip': '198.51.100.2' });
    if (method !== 'GET') { h.set('content-type', 'application/json'); h.set('x-studio', '1'); await themGhi(h, ENV); }
    const r = await xuLyStudio(new Request(`https://noi-bo/api/studio/${duong}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), db, ENV, layKhoa, BAY_GIO);
    return { s: r!.status, b: await r!.json() as { data?: any; message?: string } };
  };

  it('GET /api/cau-hinh-bao-mat: chưa cấu hình -> mặc định, có bộ đệm công khai; tuyến lạ -> null', async () => {
    const { r, b } = await congKhai('cau-hinh-bao-mat');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('max-age=60');
    expect(b.data).toEqual({ thuyVan: THUY_VAN_MAC_DINH, baoVe: BAO_VE_MAC_DINH });
    expect(await xuLyBaoMat(new Request('https://api.noi-bo/api/khac'), db, {})).toBeNull();
  });
  it('POST /api/truy-vet: chặn nguồn lạ; khách không cookie; thiết bị có tín hiệu DevTools -> tuDong', async () => {
    expect((await congKhai('truy-vet', { method: 'POST', origin: 'https://la.vn', body: {} })).r.status).toBe(403);
    expect((await congKhai('truy-vet', { method: 'GET' })).r.status).toBe(405);
    const khach = await congKhai('truy-vet', { method: 'POST', origin: 'https://nuicam3d.tsumind.com', body: { trang: 'nhung' } });
    expect(khach.r.status).toBe(201);
    expect(laMaTruyVet(khach.b.data.ma)).toBe(true);
    expect(khach.b.data.tuDong).toBe(false);
    const sach = await congKhai('truy-vet', { method: 'POST', origin: 'https://nuicam3d.tsumind.com', tb: 'tb-sach-0000000001', body: { trang: 'tro-choi' } });
    expect(sach.b.data.tuDong).toBe(false);
    const co = await congKhai('truy-vet', { method: 'POST', origin: 'https://nuicam3d.tsumind.com', tb: 'tb-co-000000000001', body: { trang: 'la' } });
    expect(co.b.data.tuDong).toBe(true);
    const [dong] = await db.tatCa<Record<string, string>>('SELECT * FROM truy_vet WHERE ma = ?1', co.b.data.ma);
    expect(dong).toMatchObject({ thiet_bi_id: 'tb-co-000000000001', ip: '203.0.113.7', quoc_gia: 'VN', asn: 'AS7552 Viettel', trinh_duyet: 'Safari 17', he_dieu_hanh: 'iOS', trang: 'tro-choi' });
  });
  it('studio: đọc mọi vai trò, sửa chỉ Quản trị (ghi nhật ký + người sửa); trò chơi thấy cấu hình mới', async () => {
    await studio('chu@xa.vn', 'nguoi-dung/bt@xa.vn', 'PUT', { vaiTro: ['bien-tap'] });
    await studio('chu@xa.vn', 'nguoi-dung/gs@xa.vn', 'PUT', { vaiTro: ['giam-sat'] });
    expect((await studio('bt@xa.vn', 'cau-hinh/bao-mat')).b.data.thuyVan.cheDo).toBe('bat');
    expect((await studio('bt@xa.vn', 'cau-hinh/bao-mat', 'PUT', { giaTri: { thuyVan: { cheDo: 'tat' } } })).s).toBe(403);
    expect((await studio('chu@xa.vn', 'cau-hinh/bao-mat', 'PUT', { giaTri: 'rac' })).s).toBe(400);
    const moi = await studio('chu@xa.vn', 'cau-hinh/bao-mat', 'PUT', { giaTri: { thuyVan: { cheDo: 'tu-dong', kieu: 'giua', doMo: 12, goc: 15, dong1: 'THỬ', trang: ['tro-choi', 'studio'] } } });
    expect(moi.s).toBe(200);
    expect((await congKhai('cau-hinh-bao-mat')).b.data.thuyVan).toEqual({ cheDo: 'tu-dong', kieu: 'giua', doMo: 12, goc: 15, dong1: 'THỬ', trang: ['tro-choi', 'studio'] });
    const [r] = await db.tatCa<{ sua_boi: string }>("SELECT sua_boi FROM cau_hinh WHERE khoa = 'bao_mat'");
    expect(r.sua_boi).toBe('chu@xa.vn');
    const nk = (await studio('chu@xa.vn', 'nhat-ky')).b.data;
    expect(nk[0].hanhDong).toBe('sua-cau-hinh-bao-mat');
    // Khóa CSKV / câu mẫu cũ vẫn đi đường cũ.
    expect((await studio('chu@xa.vn', 'cau-hinh/cskv', 'PUT', { giaTri: ['Xin chào'] })).s).toBe(200);
  });
  it('mã cho phiên studio (gắn email Access) + tra mã: chỉ Quản trị / Giám sát, chuẩn hóa mã gõ tay', async () => {
    const ms = await studio('bt@xa.vn', 'truy-vet', 'POST', { trang: 'studio' });
    expect(ms.s).toBe(201);
    expect((await studio('bt@xa.vn', `truy-vet/${ms.b.data.ma}`)).s).toBe(403);
    const t = await studio('gs@xa.vn', `truy-vet/${encodeURIComponent(dinhDangMa(ms.b.data.ma).toLowerCase())}`);
    expect(t.s).toBe(200);
    expect(t.b.data).toMatchObject({ taiKhoan: 'access:bt@xa.vn', trang: 'studio', ip: '198.51.100.2' });
    const [v] = await db.tatCa<{ ma: string }>("SELECT ma FROM truy_vet WHERE thiet_bi_id = 'tb-co-000000000001'");
    const tc = await studio('chu@xa.vn', `truy-vet/${v.ma}`);
    expect(tc.b.data).toMatchObject({ thietBi: 'tb-co-000000000001', tenThietBi: 'Máy có cờ', quocGia: 'VN', soPhien: 1 });
    expect((await studio('chu@xa.vn', 'truy-vet/ZZZZZZZZ')).s).toBe(404);
    expect((await studio('chu@xa.vn', 'truy-vet/abc')).s).toBe(400);
  });
  it('cron xóa mã (kèm IP) quá 90 ngày', async () => {
    await db.chayLo([{ sql: "INSERT INTO truy_vet (ma, ip, trang, tao_luc) VALUES ('00000001', '1.1.1.1', 'tro-choi', datetime('now', '-91 days'))", thamSo: [] }]);
    const truoc = (await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM truy_vet'))[0].n;
    await donTruyVet(db);
    expect((await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM truy_vet'))[0].n).toBe(truoc - 1);
  });
});
