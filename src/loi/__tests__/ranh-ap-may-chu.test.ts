import { GOC_STUDIO } from '../ten-mien';
/** Website ngoài bất kỳ - từ 12/11/2026 không khách nhúng ngoài nào được phép (`NGUON_NHUNG_NGOAI` rỗng). */
const KHACH_NGOAI = 'https://khach-ngoai.example';
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { xuLyBanDoCongKhai } from '../../../workers/api/src/ranh-ap';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import { dichDinh, docBanRanh, type BanRanhAp } from '../ranh-ap';
import { themGhi } from './tro-giup/studio-ghi';

const banGoi = docBanRanh(JSON.parse(readFileSync('public/data/ranh-ap.json', 'utf8')))!;

describe('API bản đồ công khai v1 - không CSDL (lùi về bản TẠM trong gói)', () => {
  const goi = (duong: string, h: Record<string, string> = {}, method = 'GET') => xuLyBanDoCongKhai(new Request(`https://noi-bo/api/ban-do/v1/${duong}`, { method, headers: h }), null);
  it('GeoJSON WGS84 đủ 7 ấp, trạng thái TAM, có ETag', async () => {
    const r = (await goi('ap'))!;
    expect(r.status).toBe(200);
    expect(r.headers.get('etag')).toBe('"goi-osm-w"');
    const fc = await r.json() as { properties: { trangThai: string; crs: { epsg: number } }; features: Array<{ properties: { ma: string; trangThai: string } }> };
    expect(fc.properties.trangThai).toBe('TAM');
    expect(fc.properties.crs.epsg).toBe(4326);
    expect(fc.features.map((f) => f.properties.ma)).toEqual(['an-hoa', 'an-thanh', 'an-loi', 'thien-tue', 'vo-dau', 'tan-thanh', 'tan-dinh']);
  });
  it('VN-2000: tọa độ mét quanh E 5xx xxx / N 1 15x xxx', async () => {
    const fc = await (await goi('ap?crs=vn2000'))!.json() as { features: Array<{ geometry: { coordinates: number[][][] } }> };
    const [e, n] = fc.features[0].geometry.coordinates[0][0];
    expect(e).toBeGreaterThan(400000); expect(e).toBeLessThan(700000);
    expect(n).toBeGreaterThan(1100000); expect(n).toBeLessThan(1200000);
  });
  it('304 khi ETag khớp; tọa độ cảnh; ranh xã', async () => {
    expect((await goi('ap', { 'if-none-match': '"goi-osm-w"' }))!.status).toBe(304);
    const c = await (await goi('ap/canh'))!.json() as { data: { ban: BanRanhAp } };
    expect(c.data.ban.ap).toHaveLength(7);
    const xa = await (await goi('xa'))!.json() as { features: unknown[] };
    expect(xa.features).toHaveLength(1);
    expect((await goi('khac'))!.status).toBe(404);
    expect((await goi('ap', {}, 'POST'))!.status).toBe(405);
  });
  it('CORS chỉ cho studio; website ngoài không được', async () => {
    expect((await goi('ap', { origin: GOC_STUDIO }))!.headers.get('access-control-allow-origin')).toBe(GOC_STUDIO);
    expect((await goi('ap', { origin: KHACH_NGOAI }))!.headers.get('access-control-allow-origin')).toBeNull();
    expect((await goi('ap', { origin: 'https://la.example' }))!.headers.get('access-control-allow-origin')).toBeNull();
    expect((await goi('ap', { origin: GOC_STUDIO }, 'OPTIONS'))!.status).toBe(204);
  });
  it('Pages Function chuyển đúng ba đường, không mở proxy chung', () => {
    const f = readFileSync('functions/api/[[path]].js', 'utf8');
    expect(f).toContain("new Set(['ban-do/v1/ap', 'ban-do/v1/ap/canh', 'ban-do/v1/xa'])");
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0016_ranh_gioi_ap.sql');
  });
});

const NHOM = 'tsudev.cloudflareaccess.com';
const AUD = 'aud-studio-thu';
const BAY_GIO = Date.UTC(2026, 9, 20, 8);
const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | Uint8Array | string): string => {
  const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b);
  let s = ''; for (let i = 0; i < u.length; i += 1) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

describe.skipIf(!coPython())('tuyến /api/studio/ranh-ap trên SQLite thật', { timeout: 90_000 }, () => {
  let khoa: CryptoKeyPair; let layKhoa: LayKhoa; let db: ReturnType<typeof taoCsdlThat>;
  const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn' };
  beforeAll(async () => {
    khoa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
    layKhoa = async () => ({ keys: [jwk] });
    xoaBoDemKhoa();
    db = taoCsdlThat();
  });
  const goi = async (duong: string, method = 'GET', body?: unknown) => {
    const tt = b64url(JSON.stringify({ iss: `https://${NHOM}`, aud: [AUD], email: 'chu@xa.vn', sub: 's', exp: giay + 600, nbf: giay - 10 }));
    const dau = b64url(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
    const ky = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', khoa.privateKey, new TextEncoder().encode(`${dau}.${tt}`));
    const h = new Headers({ 'cf-access-jwt-assertion': `${dau}.${tt}.${b64url(ky)}` });
    if (method !== 'GET') { h.set('content-type', 'application/json'); h.set('x-studio', '1'); await themGhi(h, ENV); }
    const r = await xuLyStudio(new Request(`https://noi-bo/api/studio/${duong}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), db, ENV, layKhoa, BAY_GIO);
    return { s: r!.status, b: await r!.json() as { data?: any; message?: string } };
  };
  const congKhai = async () => (await (await xuLyBanDoCongKhai(new Request('https://noi-bo/api/ban-do/v1/ap/canh'), db))!.json() as { data: { bam: string; ban: BanRanhAp } }).data;

  it('lưu -> gửi duyệt -> duyệt (cần căn cứ) -> công khai DA_DUYET -> thu hồi', async () => {
    expect((await goi('ranh-ap', 'POST', { ban: { ap: [{ ma: 'x' }] } })).s).toBe(400);
    const luu = await goi('ranh-ap', 'POST', { ban: banGoi, ghiChu: 'Bản đầu từ OSM' });
    expect(luu.s).toBe(201);
    expect(luu.b.data.vanDe.filter((v: { muc: string }) => v.muc === 'loi')).toEqual([]);
    const id = luu.b.data.id as number;
    expect((await goi(`ranh-ap/${id}/duyet`, 'POST', { canCu: 'QĐ 1/2026' })).s).toBe(409);
    expect((await goi(`ranh-ap/${id}/gui-duyet`, 'POST', {})).s).toBe(200);
    expect((await goi(`ranh-ap/${id}/duyet`, 'POST', { canCu: '' })).s).toBe(400);
    expect((await goi(`ranh-ap/${id}/duyet`, 'POST', { canCu: 'QĐ 123/QĐ-UBND ngày 20/10/2026' })).s).toBe(200);
    const ck = await congKhai();
    expect(ck.ban.trangThai).toBe('DA_DUYET');
    expect(ck.ban.ghiChu).toContain('QĐ 123');
    const ds = await goi('ranh-ap');
    expect(ds.b.data.congBo.trangThai).toBe('DA_DUYET');
    expect(ds.b.data.ds[0]).toMatchObject({ id, trangThai: 'da-duyet', congBo: 1, ghiChu: 'Bản đầu từ OSM' });
    expect((await goi('ranh-ap/thu-hoi', 'POST', {})).s).toBe(200);
    expect((await congKhai()).bam).toBe('goi-osm');
  });
  it('bản LỖI (chồng) không gửi duyệt, không công bố; bản sạch công bố TẠM được; trả lại cần lý do', async () => {
    const hong = { ...banGoi, ap: banGoi.ap.map((a, i) => (i === 0 ? { ...a, hinh: [[a.hinh[0][0].map(([x, z]) => [x * 1.05, z * 1.05])]] } : a)) };
    const l1 = await goi('ranh-ap', 'POST', { ban: hong });
    expect(l1.b.data.vanDe.some((v: { loai: string }) => v.loai === 'chong')).toBe(true);
    expect((await goi(`ranh-ap/${l1.b.data.id}/gui-duyet`, 'POST', {})).s).toBe(409);
    expect((await goi(`ranh-ap/${l1.b.data.id}/cong-bo-tam`, 'POST', {})).s).toBe(409);
    const dinh = banGoi.ap[0].hinh[0][0][5];
    const sua = dichDinh(banGoi, dinh, [dinh[0] + 0.5, dinh[1]]);
    const l2 = await goi('ranh-ap', 'POST', { ban: sua });
    expect((await goi(`ranh-ap/${l2.b.data.id}/cong-bo-tam`, 'POST', {})).s).toBe(200);
    const ck = await congKhai();
    expect(ck.ban.trangThai).toBe('TAM');
    expect(ck.bam).toBe((l2.b.data.bam as string).slice(0, 16));
    expect((await goi(`ranh-ap/${l2.b.data.id}/gui-duyet`, 'POST', {})).s).toBe(200);
    expect((await goi(`ranh-ap/${l2.b.data.id}/tra-lai`, 'POST', { lyDo: '' })).s).toBe(400);
    expect((await goi(`ranh-ap/${l2.b.data.id}/tra-lai`, 'POST', { lyDo: 'Ranh An Hòa lệch kênh' })).s).toBe(200);
    const ct = await goi(`ranh-ap/${l2.b.data.id}`);
    expect(ct.b.data).toMatchObject({ trangThai: 'tra-lai', lyDo: 'Ranh An Hòa lệch kênh' });
    expect(ct.b.data.ban.ap).toHaveLength(7);
    expect((await goi('ranh-ap/goi')).b.data.ban.trangThai).toBe('TAM');
  });
});

describe('lối vào trang Ranh giới ấp (lỗi 20/10: trang có lên nhưng chỉ có nút trong tab "Thế giới")', () => {
  it('đầu trang quản trị + World Editor có nút; studio build có lối vào ranh-gioi', () => {
    expect(readFileSync('quan-tri.html', 'utf8')).toContain('href="/ranh-gioi.html"');
    expect(readFileSync('studio.html', 'utf8')).toContain('href="/ranh-gioi.html"');
    expect(readFileSync('vite.studio.config.ts', 'utf8')).toContain("'ranh-gioi': resolve(__dirname, 'ranh-gioi.html')");
  });
});
