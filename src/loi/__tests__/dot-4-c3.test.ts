/** Đợt 4, Phase C3: studio - JWT Cloudflare Access, vai trò, chuyển giao, CRUD nội dung, gói thế giới, giám sát (SQLite THẬT). */
import { DU_AN_PAGES } from '../ten-mien';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { kiemJwtAccess, nhomHopLe, xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { docTepNhap, xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { xuLy } from '../../../workers/api/src/xu-ly';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import { themGhi } from './tro-giup/studio-ghi';

const NHOM = 'tsudev.cloudflareaccess.com';
const AUD = 'aud-studio-thu';
const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn' };
const BAY_GIO = Date.UTC(2026, 9, 17, 8);

const b64url = (b: ArrayBuffer | Uint8Array | string): string => {
  const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b);
  return btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

let khoa: CryptoKeyPair;
let khoaLa: CryptoKeyPair;
let layKhoa: LayKhoa;
beforeAll(async () => {
  const tao = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as Promise<CryptoKeyPair>;
  khoa = await tao(); khoaLa = await tao();
  const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
  layKhoa = async (u) => { expect(u).toBe(`https://${NHOM}/cdn-cgi/access/certs`); return { keys: [jwk] }; };
});
beforeEach(() => xoaBoDemKhoa());

const ky = async (than: Record<string, unknown>, o: { kp?: CryptoKeyPair; kid?: string; alg?: string } = {}): Promise<string> => {
  const dau = b64url(JSON.stringify({ alg: o.alg ?? 'RS256', kid: o.kid ?? 'k1', typ: 'JWT' }));
  const tt = b64url(JSON.stringify(than));
  const cky = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', (o.kp ?? khoa).privateKey, new TextEncoder().encode(`${dau}.${tt}`));
  return `${dau}.${tt}.${b64url(cky)}`;
};
const giay = Math.floor(BAY_GIO / 1000);
const THAN = (email: string, them: Record<string, unknown> = {}) => ({ iss: `https://${NHOM}`, aud: [AUD], email, sub: 's', exp: giay + 600, nbf: giay - 10, ...them });

describe('JWT Cloudflare Access', () => {
  it('hợp lệ -> email chữ thường', async () => {
    expect(await kiemJwtAccess(await ky(THAN('Chu@Xa.VN')), ENV, layKhoa, BAY_GIO)).toEqual({ email: 'chu@xa.vn', sub: 's', iat: 0 });
  });
  it('từ chối: sai khóa, sai aud, sai iss, hết hạn, chưa tới nbf, alg lạ, kid lạ, rác, thiếu cấu hình', async () => {
    const hong = [
      await ky(THAN('a@b.vn'), { kp: khoaLa }),
      await ky(THAN('a@b.vn', { aud: ['khac'] })),
      await ky(THAN('a@b.vn', { iss: 'https://ke-gian.cloudflareaccess.com' })),
      await ky(THAN('a@b.vn', { exp: giay - 120 })),
      await ky(THAN('a@b.vn', { nbf: giay + 600 })),
      await ky(THAN('a@b.vn'), { alg: 'HS256' }),
      await ky(THAN('a@b.vn'), { kid: 'k-la' }),
      await ky(THAN('khong-phai-email')),
      'a.b.c', '', null,
    ];
    for (const j of hong) expect(await kiemJwtAccess(j, ENV, layKhoa, BAY_GIO)).toBeNull();
    const tot = await ky(THAN('a@b.vn'));
    expect(await kiemJwtAccess(tot, { ACCESS_AUD: AUD }, layKhoa, BAY_GIO)).toBeNull();
    expect(await kiemJwtAccess(tot, { ...ENV, ACCESS_TEAM_DOMAIN: 'evil.example.com' }, layKhoa, BAY_GIO)).toBeNull();
  });
  it('tên nhóm chỉ nhận <ten>.cloudflareaccess.com (không trỏ khóa sang máy chủ lạ)', () => {
    expect(nhomHopLe('tsudev.cloudflareaccess.com')).toBe(true);
    for (const d of ['cloudflareaccess.com.evil.vn', 'a.b.cloudflareaccess.com', 'x.cloudflareaccess.com/', undefined]) expect(nhomHopLe(d)).toBe(false);
  });
});

const TEP = {
  phienBan: 1,
  diaDanh: [
    { ma: 'qt-1', ten: 'Chùa Vạn Linh', loai: 'tin-nguong', viDo: 10.47, kinhDo: 104.98, moTa: 'Trên núi', lienKet: 'https://x.vn', hienThi: true },
    { ma: 'qt-2', ten: 'Điểm ẩn', loai: 'tham-quan', viDo: 10.48, kinhDo: 104.99, hienThi: false },
  ],
  donVi: [{ ma: 'dv-2', ten: 'UBND xã', kieu: 'tru-so', diaChi: 'Ấp 1', viDo: 10.49, kinhDo: 105.0, sdt: '0296 123 456', hienThi: true, nhanSu: [{ hoTen: 'Nguyễn A', chucVu: 'Chủ tịch', sdt: null }] }],
  cskv: ['Chào bạn'],
  cauMau: [],
};

// Mỗi câu SQL là một tiến trình python3 (~50-150 ms) - trần 30 giây mỗi bài thay cho 5 giây mặc định.
describe.skipIf(!coPython())('tuyến studio trên SQLite thật (đủ migration 0001-0008)', { timeout: 30_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(() => { db = taoCsdlThat(); });
  const goi = async (email: string | null, duong: string, init: { method?: string; body?: unknown; xStudio?: boolean; env?: MoiTruongStudio } = {}) => {
    const h = new Headers();
    if (email) h.set('cf-access-jwt-assertion', await ky(THAN(email)));
    if (init.method && init.method !== 'GET') { h.set('content-type', 'application/json'); if (init.xStudio !== false) h.set('x-studio', '1'); await themGhi(h, init.env ?? ENV); }
    const r = await xuLyStudio(new Request(`https://noi-bo/api/studio/${duong}`, { method: init.method ?? 'GET', headers: h, body: init.body === undefined ? undefined : JSON.stringify(init.body) }), db, init.env ?? ENV, layKhoa, BAY_GIO);
    if (!r) throw new Error('không xử lý');
    return { s: r.status, b: await r.json() as { data?: any; message?: string } };
  };

  it('ngoài /api/studio/ -> null (không nuốt tuyến của trò chơi)', async () => {
    expect(await xuLyStudio(new Request('https://noi-bo/api/toi'), db, ENV, layKhoa, BAY_GIO)).toBeNull();
  });
  it('đóng khi lỗi: thiếu cấu hình 503, thiếu / sai JWT 401, email chưa có vai trò 403', async () => {
    expect((await goi('chu@xa.vn', 'toi', { env: { STUDIO_CHU: 'chu@xa.vn' } })).s).toBe(503);
    expect((await goi(null, 'toi')).s).toBe(401);
    expect((await goi('la@xa.vn', 'toi')).s).toBe(403);
  });
  it('chủ sở hữu là quản trị; tuyến ghi thiếu x-studio bị chặn (CSRF)', async () => {
    const t = await goi('chu@xa.vn', 'toi');
    expect(t.s).toBe(200);
    expect(t.b.data).toEqual({ email: 'chu@xa.vn', vaiTro: ['quan-tri'], chuSoHuu: true, phamVi: null, csrf: expect.any(String) }); // đợt 9 Q18: + phạm vi khu vực; AN1: + mã CSRF
    expect((await goi('chu@xa.vn', 'nhap', { method: 'POST', body: TEP, xStudio: false })).s).toBe(403);
  });
  it('cấp vai trò + nhật ký; biên tập không cấp vai trò được', async () => {
    expect((await goi('chu@xa.vn', 'nguoi-dung/BienTap@Xa.vn', { method: 'PUT', body: { vaiTro: ['bien-tap', 'bien-tap'] } })).b.data).toEqual({ email: 'bientap@xa.vn', vaiTro: ['bien-tap'] });
    expect((await goi('chu@xa.vn', 'nguoi-dung/gs@xa.vn', { method: 'PUT', body: { vaiTro: ['giam-sat'] } })).s).toBe(200);
    expect((await goi('chu@xa.vn', 'nguoi-dung/x@xa.vn', { method: 'PUT', body: { vaiTro: ['vua'] } })).s).toBe(400);
    expect((await goi('bientap@xa.vn', 'nguoi-dung/z@xa.vn', { method: 'PUT', body: { vaiTro: ['quan-tri'] } })).s).toBe(403);
    expect((await goi('chu@xa.vn', 'nguoi-dung')).b.data).toEqual({ chuSoHuu: ['chu@xa.vn'], nguoiDung: [{ email: 'bientap@xa.vn', vaiTro: ['bien-tap'] }, { email: 'gs@xa.vn', vaiTro: ['giam-sat'] }] });
  });
  it('khôi phục từ tệp: thay toàn bộ, giữ dòng ẩn; bản công khai chỉ dòng hiện; xuất ra lại đúng tệp', async () => {
    expect((await goi('bientap@xa.vn', 'nhap', { method: 'POST', body: TEP })).s).toBe(403);
    const r = await goi('chu@xa.vn', 'nhap', { method: 'POST', body: TEP });
    expect(r.s).toBe(200);
    expect(r.b.data).toEqual({ diaDanh: 2, donVi: 1, cskv: 1, cauMau: 0 });
    const sl = (await goi('chu@xa.vn', 'xuat')).b.data;
    expect((await goi('bientap@xa.vn', 'xuat')).s).toBe(403);
    expect(sl).toMatchObject({ phienBan: 1, cskv: ['Chào bạn'], cauMau: [] });
    expect(sl.diaDanh.map((x: any) => [x.ma, x.hienThi])).toEqual([['qt-1', true], ['qt-2', false]]);
    expect(sl.donVi[0]).toMatchObject({ ma: 'dv-2', sdt: '0296 123 456', nhanSu: [{ hoTen: 'Nguyễn A', chucVu: 'Chủ tịch', sdt: null }], hienThi: true });
    expect(docTepNhap(sl).diaDanh).toHaveLength(2);
    const dd = (await goi('gs@xa.vn', 'dia-danh')).b.data;
    expect(dd.map((x: any) => [x.ma, x.hienThi])).toEqual([['qt-1', 1], ['qt-2', 0]]);
    const cong = await (await xuLy(new Request('https://noi-bo/api/ban-do-3d/public?kem=don-vi'), db)).json() as any;
    expect(cong.data.diaDanh.map((x: any) => x.ma)).toEqual(['qt-1']);
    expect(cong.data.donVi[0]).toMatchObject({ ma: 'dv-2', sdt: '0296 123 456', nhanSu: [{ hoTen: 'Nguyễn A', chucVu: 'Chủ tịch', sdt: null }] });
    expect(cong.data.cskv).toEqual(['Chào bạn']);
  });
  it('tệp hỏng báo ĐÚNG dòng, không nhập nửa vời; tệp rỗng địa danh bị từ chối', () => {
    expect(() => docTepNhap({ ...TEP, diaDanh: [TEP.diaDanh[0], { ...TEP.diaDanh[1], viDo: 99 }] })).toThrow(/Địa danh #2: Vĩ độ/);
    expect(() => docTepNhap({ ...TEP, diaDanh: [] })).toThrow(/không có địa danh/);
    expect(() => docTepNhap({ ...TEP, phienBan: 2 })).toThrow(/phienBan 1/);
  });
  it('CRUD địa danh / đơn vị / câu nói; giám sát chỉ xem', async () => {
    const tao = await goi('bientap@xa.vn', 'dia-danh', { method: 'POST', body: { ten: 'Hồ Thủy Liêm', loai: 'tham-quan', viDo: '10.46', kinhDo: 104.97, lienKet: 'javascript:x' } });
    expect(tao.s).toBe(400);
    const t2 = await goi('bientap@xa.vn', 'dia-danh', { method: 'POST', body: { ten: 'Hồ Thủy Liêm', loai: 'tham-quan', viDo: '10.46', kinhDo: 104.97 } });
    expect(t2.s).toBe(201);
    const ma = t2.b.data.ma as string;
    expect(ma).toMatch(/^st-[0-9a-f]{12}$/);
    expect((await goi('bientap@xa.vn', `dia-danh/${ma}`, { method: 'PUT', body: { ten: 'Hồ Thủy Liêm', loai: 'tham-quan', viDo: 10.46, kinhDo: 104.97, hienThi: false } })).s).toBe(200);
    expect((await goi('gs@xa.vn', `dia-danh/${ma}`, { method: 'DELETE', body: {} })).s).toBe(403);
    const dd = (await goi('gs@xa.vn', 'dia-danh')).b.data as any[];
    expect(dd.find((x) => x.ma === ma)).toMatchObject({ ten: 'Hồ Thủy Liêm', hienThi: 0, thuTu: 20 });
    expect((await goi('bientap@xa.vn', `dia-danh/${ma}`, { method: 'DELETE', body: {} })).s).toBe(200);
    expect((await goi('bientap@xa.vn', 'dia-danh/khong-co', { method: 'DELETE', body: {} })).s).toBe(404);

    const sua = await goi('bientap@xa.vn', 'don-vi/dv-2', { method: 'PUT', body: { ten: 'UBND xã Núi Cấm', kieu: 'tru-so', viDo: 10.49, kinhDo: 105, sdt: 'goi tui', nhanSu: [] } });
    expect(sua.s).toBe(400);
    expect((await goi('bientap@xa.vn', 'don-vi/dv-2', { method: 'PUT', body: { ten: 'UBND xã Núi Cấm', kieu: 'tru-so', viDo: 10.49, kinhDo: 105, nhanSu: [{ hoTen: 'B' }, { hoTen: 'C', chucVu: 'PCT' }] } })).s).toBe(200);
    const dv = (await goi('bientap@xa.vn', 'don-vi')).b.data as any[];
    expect(dv[0]).toMatchObject({ ten: 'UBND xã Núi Cấm', sdt: null, nhanSu: [{ hoTen: 'B', chucVu: null, sdt: null }, { hoTen: 'C', chucVu: 'PCT', sdt: null }] });

    expect((await goi('bientap@xa.vn', 'cau-hinh/cau_mau', { method: 'PUT', body: { giaTri: [' Xin chào ', '', 'Đi chậm thôi'] } })).b.data).toEqual({ khoa: 'cau_mau', giaTri: ['Xin chào', 'Đi chậm thôi'] });
    expect((await goi('bientap@xa.vn', 'cau-hinh/cskv', { method: 'PUT', body: { giaTri: [] } })).s).toBe(200);
    expect((await goi('bientap@xa.vn', 'cau-hinh/khac', { method: 'PUT', body: { giaTri: [] } })).s).toBe(400);
    expect((await goi('bientap@xa.vn', 'cau-hinh')).b.data).toEqual({ cskv: [], cauMau: ['Xin chào', 'Đi chậm thôi'] });
  });
  it('gói thế giới: xuất bản (kiểm diTruPatch), quay lại bản cũ; biên tập không xuất bản được', async () => {
    const p1 = { v: 1, o: { '0_0': [{ loai: 'an', id: 'nha:nha:abc' }] } };
    expect((await goi('bientap@xa.vn', 'the-gioi', { method: 'POST', body: { patch: p1, ghiChu: 'x' } })).s).toBe(403);
    expect((await goi('chu@xa.vn', 'the-gioi', { method: 'POST', body: { patch: { v: 9, o: {} } } })).s).toBe(400);
    expect((await goi('chu@xa.vn', 'the-gioi', { method: 'POST', body: { patch: { v: 1, o: { '0_0': [{ loai: 'la' }] } } } })).s).toBe(400);
    expect((await goi('chu@xa.vn', 'the-gioi', { method: 'POST', body: { patch: p1 } })).s).toBe(400); // thiếu ghi chú
    const a = await goi('chu@xa.vn', 'the-gioi', { method: 'POST', body: { patch: p1, ghiChu: 'Bản đầu', goc: null } });
    expect(a.s).toBe(201);
    // Chống ghi đè: bản nháp dựa trên "không có gói" trong khi đã có gói a -> 409; dựa đúng trên a -> được.
    const xung = await goi('chu@xa.vn', 'the-gioi', { method: 'POST', body: { patch: { v: 1, o: {} }, ghiChu: 'Bản hai', goc: null } });
    expect(xung.s).toBe(409);
    expect((xung.b as any).dangDung.bam).toBe(a.b.data.bam);
    const b = await goi('chu@xa.vn', 'the-gioi', { method: 'POST', body: { patch: { v: 1, o: {} }, ghiChu: 'Bản hai', goc: a.b.data.bam } });
    expect(b.s).toBe(201);
    expect((await goi('chu@xa.vn', `the-gioi/${a.b.data.bam}`)).b.data).toMatchObject({ bam: a.b.data.bam, moiNhat: false, patch: p1 });
    const ds = (await goi('chu@xa.vn', 'the-gioi')).b.data as any[];
    expect(ds.filter((x) => x.moiNhat === 1).map((x) => x.bam)).toEqual([b.b.data.bam]);
    expect((await goi('chu@xa.vn', `the-gioi/${a.b.data.bam}/moi-nhat`, { method: 'POST', body: {} })).s).toBe(200);
    const g = await (await xuLy(new Request('https://noi-bo/api/the-gioi'), db)).json() as any;
    expect(g.data.bam).toBe(a.b.data.bam);
  });
  it('giám sát: tố cáo, khóa / mở khóa thiết bị, chấp nhận kháng nghị gỡ khóa; nhật ký chỉ-thêm', async () => {
    await db.chayLo([
      { sql: "INSERT INTO thiet_bi (id, ten) VALUES ('tb1', 'Máy 1'), ('tb2', 'Máy 2'), ('tb3', 'Máy 3')", thamSo: [] },
      { sql: "INSERT INTO to_cao (nguoi_to, nguoi_bi, ly_do, ngay) VALUES ('tb2', 'tb1', 'spam', '2026-10-17'), ('tb3', 'tb1', 'ten-xau', '2026-10-17')", thamSo: [] },
    ]);
    expect((await goi('bientap@xa.vn', 'to-cao')).s).toBe(403);
    const tc = (await goi('gs@xa.vn', 'to-cao')).b.data as any[];
    expect(tc[0]).toMatchObject({ thietBi: 'tb1', ten: 'Máy 1', soLuot: 2, soNguoi: 2 });
    expect((await goi('gs@xa.vn', 'thiet-bi/tb1/khoa', { method: 'PUT', body: { gio: 24 } })).s).toBe(400);
    expect((await goi('gs@xa.vn', 'thiet-bi/tb1/khoa', { method: 'PUT', body: { gio: 24, lyDo: 'Spam' } })).s).toBe(200);
    expect((await goi('gs@xa.vn', 'to-cao')).b.data[0].lyDoKhoa).toBe('Spam');
    await db.chayLo([{ sql: "INSERT INTO khang_nghi (thiet_bi_id, noi_dung) VALUES ('tb1', 'Tôi không spam đâu ạ')", thamSo: [] }]);
    const kn = (await goi('gs@xa.vn', 'khang-nghi')).b.data as any[];
    expect(kn[0]).toMatchObject({ thietBi: 'tb1', trangThai: 'cho' });
    expect((await goi('gs@xa.vn', `khang-nghi/${kn[0].id}`, { method: 'PUT', body: { trangThai: 'chap-nhan' } })).s).toBe(200);
    expect((await goi('gs@xa.vn', `khang-nghi/${kn[0].id}`, { method: 'PUT', body: { trangThai: 'bac' } })).s).toBe(404);
    expect(await db.tatCa("SELECT bi_khoa_den AS k FROM thiet_bi WHERE id = 'tb1'")).toEqual([{ k: null }]);
    const nk = (await goi('gs@xa.vn', 'nhat-ky')).b.data as any[];
    expect(nk[0]).toMatchObject({ nguoi: 'gs@xa.vn', hanhDong: 'chap-nhan-khang-nghi', doiTuong: 'tb1' });
    expect(nk.map((x) => x.hanhDong)).toEqual(expect.arrayContaining(['dat-vai-tro', 'khoi-phuc-tu-tep', 'sua-don-vi', 'xuat-ban-the-gioi', 'khoa-thiet-bi']));
    const cu = await goi('gs@xa.vn', `nhat-ky?truoc=${nk[0].id}`);
    expect(cu.b.data[0].id).toBeLessThan(nk[0].id);
    await expect(db.chayLo([{ sql: 'DELETE FROM nhat_ky', thamSo: [] }])).rejects.toThrow(/chi them/);
  });
});

describe('ranh giới hai Pages Function + giao diện', () => {
  it('Pages Function của TRÒ CHƠI không chuyển /api/studio/* (kể cả kèm JWT giả)', async () => {
    // @ts-expect-error tệp JS của Pages Function, không có khai báo kiểu
    const { onRequest } = await import('../../../functions/api/[[path]].js');
    let goi = 0;
    const env = { API: { fetch: async () => { goi += 1; return new Response('{}'); } } };
    const r = await onRequest({ request: new Request('https://nuicam3d.tsumind.com/api/studio/toi', { headers: { 'cf-access-jwt-assertion': 'x' } }), params: { path: ['studio', 'toi'] }, env });
    expect(r.status).toBe(404);
    expect(goi).toBe(0);
  });
  it('Pages Function của STUDIO chuyển đúng JWT / x-studio / thân, không chuyển cookie; tuyến lạ 404', async () => {
    // @ts-expect-error tệp JS của Pages Function, không có khai báo kiểu
    const { onRequest } = await import('../../../studio-pages/functions/api/[[path]].js');
    const nhan: Request[] = [];
    const env = { API: { fetch: async (q: Request) => { nhan.push(q); return new Response('{"status":"success","data":1}', { headers: { 'content-type': 'application/json' } }); } } };
    const req = new Request('https://studio-nuicam3d.tsumind.com/api/studio/dia-danh?x=1', { method: 'POST', headers: { 'cf-access-jwt-assertion': 'jwt', 'x-studio': '1', 'content-type': 'application/json', cookie: 'CF_Authorization=bi-mat' }, body: '{"ten":"A"}' });
    expect((await onRequest({ request: req, params: { path: ['studio', 'dia-danh'] }, env })).status).toBe(200);
    expect(nhan[0].url).toBe('https://api.noi-bo/api/studio/dia-danh?x=1');
    expect(nhan[0].headers.get('cf-access-jwt-assertion')).toBe('jwt');
    expect(nhan[0].headers.get('cookie')).toBeNull();
    expect(await nhan[0].text()).toBe('{"ten":"A"}');
    expect((await onRequest({ request: new Request('https://s/api/toi'), params: { path: ['toi'] }, env })).status).toBe(404);
    expect((await onRequest({ request: new Request('https://s/api/ban-do-3d/public?kem=don-vi&x=1'), params: { path: ['ban-do-3d', 'public'] }, env })).status).toBe(200);
    expect(nhan.at(-1)!.url).toBe('https://api.noi-bo/api/ban-do-3d/public?kem=don-vi');
  });
  it('ô nhân sự: "Họ tên | Chức vụ | SĐT", dòng trống bị bỏ, viết lại khớp đọc', async () => {
    const { docNhanSu, vietNhanSu, quyenCua } = await import('../studio-quyen');
    const ds = docNhanSu('Nguyễn A | Chủ tịch | 0296 1\n\n  B  \n | thiếu tên');
    expect(ds).toEqual([{ hoTen: 'Nguyễn A', chucVu: 'Chủ tịch', sdt: '0296 1' }, { hoTen: 'B', chucVu: null, sdt: null }]);
    expect(docNhanSu(vietNhanSu(ds))).toEqual(ds);
    expect(quyenCua(['agent'])).toEqual({ sua: false, xuatBan: false, giamSat: false, quanTri: false, anNinhXem: false, anNinhChan: false, anNinhNguong: false });
    expect(quyenCua(['bien-tap', 'xuat-ban'])).toMatchObject({ sua: true, xuatBan: true, quanTri: false });
  });
  it('mã studio không vào bản build trò chơi; studio có cấu hình build + Pages riêng', () => {
    // Đọc đúng dòng `input` (chú thích trong tệp có nhắc tên trang studio - quét cả tệp là khớp nhầm).
    const input = /input: \{[^\n]*\}/.exec(readFileSync('vite.config.ts', 'utf8'))?.[0] ?? '';
    expect(input).toContain('tham-quan.html');
    expect(input).not.toMatch(/studio|quan-tri/);
    expect(readFileSync('vite.studio.config.ts', 'utf8')).toMatch(/dist-studio/);
    expect(readFileSync('studio-pages/wrangler.toml', 'utf8')).toMatch(new RegExp(`^name = "(${DU_AN_PAGES.studio.join('|')})"$`, 'm'));
    expect(readFileSync('studio-pages/_headers', 'utf8')).toMatch(/X-Robots-Tag: noindex/);
  });
});
