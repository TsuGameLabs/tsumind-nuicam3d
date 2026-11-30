import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  chuThoiDiemGia, congNgay, DICH_VU_GOC, dinhDangGia, docGia, docGoiDichVu, dungGoiDichVu, giaCua, giaHieuLuc, giaSapToi, gopDichVu, gopNhanSu,
  goiDichVuGoc, huyDuoc, kiemMucGia, kiemNhanSu, laNgay, NGHE_DICH_VU, ngayVN, nhanSuGoc, trangThaiGia, type DongGia,
} from '../gia-dich-vu';
import { DANH_MUC_GOC, luocDoGoc, type LuocDoForm } from '../luoc-do-form';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { xuLy } from '../../../workers/api/src/xu-ly';
import { taoSaoLuu } from '../../../workers/api/src/sao-luu';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import { themGhi } from './tro-giup/studio-ghi';
import { DUONG_DAN_THE, khopDuong } from '../dinh-tuyen-studio';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as moiTuyen } from '../../../functions/api/[[path]].js';

const dg = (id: number, dichVu: string, gia: number, ngayApDung: string, huy = 0): DongGia => ({ id, dichVu, gia, ngayApDung, ghiChu: null, huy });

describe('ST8 - giá dịch vụ (lõi thuần)', () => {
  it('ngày giờ Việt Nam: 17:00 UTC đã sang ngày mới; ngày lịch thật', () => {
    expect(ngayVN(Date.UTC(2026, 10, 13, 16, 59))).toBe('2026-11-13');
    expect(ngayVN(Date.UTC(2026, 10, 13, 17, 0))).toBe('2026-11-14');
    expect(laNgay('2026-02-29')).toBe(false);
    expect(laNgay('2028-02-29')).toBe(true);
    expect(laNgay('13/11/2026')).toBe(false);
    expect(congNgay('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('định dạng + đọc giá VND', () => {
    expect(dinhDangGia(270000)).toBe('270.000đ');
    expect(dinhDangGia(1250000)).toBe('1.250.000đ');
    expect(dinhDangGia(0)).toBe('0đ');
    expect(docGia('360.000')).toBe(360000);
    expect(docGia('170 000đ')).toBe(170000);
    expect(docGia(12.5)).toBeNull();
    expect(docGia('-5')).toBeNull();
    expect(docGia('1e6')).toBeNull();
    expect(docGia(200_000_000)).toBeNull();
  });
  it('kiểm lần đặt giá: ngày thật, tối đa một năm trước; ghi chú gọn', () => {
    expect(kiemMucGia({ gia: '270.000', ngayApDung: '2026-11-13', ghiChu: '  Giá   niêm yết  ' }, '2026-11-13')).toEqual({ gia: 270000, ngayApDung: '2026-11-13', ghiChu: 'Giá niêm yết' });
    expect(kiemMucGia({ gia: 1, ngayApDung: '2020-01-01' }, '2026-11-13').ghiChu).toBeNull();
    expect(() => kiemMucGia({ gia: 'abc', ngayApDung: '2026-11-13' }, '2026-11-13')).toThrow(/số nguyên VND/);
    expect(() => kiemMucGia({ gia: 1, ngayApDung: '2026-13-01' }, '2026-11-13')).toThrow(/Ngày áp dụng/);
    expect(() => kiemMucGia({ gia: 1, ngayApDung: '2028-01-01' }, '2026-11-13')).toThrow(/một năm/);
  });
  it('giá hiệu lực = ngày <= hôm nay lớn nhất (cùng ngày: nhập sau); bỏ dòng hủy; sắp tới; trạng thái + hủy được', () => {
    const ds = [dg(1, 'a', 100, '2026-01-01'), dg(2, 'a', 200, '2026-11-01'), dg(3, 'a', 210, '2026-11-01'), dg(4, 'a', 300, '2026-12-01'), dg(5, 'a', 999, '2026-11-10', 1), dg(6, 'b', 50, '2027-01-01')];
    const hl = giaHieuLuc(ds, '2026-11-13');
    expect(hl.get('a')?.id).toBe(3);
    expect(hl.has('b')).toBe(false);
    expect(giaSapToi(ds, '2026-11-13').get('a')?.id).toBe(4);
    expect(giaHieuLuc(ds, '2026-12-01').get('a')?.gia).toBe(300);
    const tt = ds.filter((x) => x.dichVu === 'a').map((x) => trangThaiGia(x, ds, '2026-11-13'));
    expect(tt).toEqual(['cu', 'cu', 'dang-ap-dung', 'sap-ap-dung', 'da-huy']);
    expect(ds.map((x) => huyDuoc(x, '2026-11-13'))).toEqual([false, false, false, true, false, true]);
  });
  it('mục hệ thống luôn có (mã cáp treo CT1 dùng); D1 đè lên gốc; mục riêng xếp theo thứ tự', () => {
    expect(DICH_VU_GOC.map((d) => d.ma)).toEqual(['cap-treo-len-mot-chieu', 'cap-treo-len-khu-hoi', 'cap-treo-xuong', 'cong-vien-nuoc']);
    const ds = gopDichVu([{ ma: 'cap-treo-xuong', ten: 'Cáp xuống', nhom: 'cap-treo', donVi: 'vé', moTa: null, thuTu: 9, hienThi: false, thuocTinh: {} }, { ma: 'dv-1', ten: 'Thuê áo phao', nhom: 'khac', donVi: 'lượt', moTa: null, thuTu: 5, hienThi: true, thuocTinh: {} }]);
    expect(ds.map((d) => d.ma)).toEqual(['cap-treo-len-mot-chieu', 'cap-treo-len-khu-hoi', 'cong-vien-nuoc', 'dv-1', 'cap-treo-xuong']);
    expect(ds.find((d) => d.ma === 'cap-treo-xuong')).toMatchObject({ heThong: true, hienThi: false, ten: 'Cáp xuống' });
  });
  it('gói công khai: chỉ mục hiện, giá ĐANG hiệu lực (không lộ giá sắp tới / người nhập); chưa đặt = giá tham khảo không ngày', () => {
    const ds = gopDichVu([]);
    const g = dungGoiDichVu(ds, [{ ...dg(1, 'cap-treo-len-mot-chieu', 280000, '2026-11-01'), ghiChu: 'Giá ngày thường', nguoi: 'a@b.c' }, dg(2, 'cap-treo-len-mot-chieu', 300000, '2026-12-01')], nhanSuGoc(), '2026-11-13');
    expect(giaCua(g, 'cap-treo-len-mot-chieu')).toMatchObject({ gia: 280000, ngayApDung: '2026-11-01', ghiChu: 'Giá ngày thường' });
    expect(JSON.stringify(g)).not.toMatch(/a@b\.c|300000/);
    expect(giaCua(g, 'cap-treo-len-khu-hoi')).toMatchObject({ gia: 360000, ngayApDung: null });
    expect(giaCua(g, 'cap-treo-xuong')!.gia).toBe(170000);
    expect(giaCua(g, 'cong-vien-nuoc')).toBeNull();
    expect(chuThoiDiemGia(giaCua(g, 'cap-treo-len-mot-chieu')!)).toBe('Giá niêm yết tham khảo tại ngày 01/11/2026. Giá ngày thường');
    expect(chuThoiDiemGia(giaCua(g, 'cap-treo-xuong')!)).toMatch(/chưa cập nhật ngày áp dụng/);
    // Trò chơi kiểm lại: đúng gói -> giữ; mục hỏng bị bỏ; sai dạng -> null.
    expect(docGoiDichVu(JSON.parse(JSON.stringify(g)))).toEqual(g);
    const hong = { ...g, dichVu: [...g.dichVu, { ma: 'X X', ten: 'x', gia: 1 }, { ma: 'ok', ten: 'Ok', gia: 'nhiều' }], nhanSu: { 'tho-dien': 99, la: 3 } };
    const d = docGoiDichVu(hong)!;
    expect(d.dichVu).toHaveLength(g.dichVu.length);
    expect(d.nhanSu['tho-dien']).toBe(2);
    expect(docGoiDichVu({ ngay: 'x', dichVu: [] })).toBeNull();
    expect(goiDichVuGoc('2026-11-13').dichVu.map((x) => x.ma)).toContain('cap-treo-xuong');
  });
  it('nhân sự dịch vụ: mặc định theo NPC2; kiểm đủ nghề, đúng khoảng; D1 hỏng giữ mặc định', () => {
    expect(nhanSuGoc()).toEqual({ 'tho-dien': 2, 'tho-nuoc': 1, 'ky-thuat': 1, 'cong-nhan': 3, 'ky-su-dien': 1, csgt: 2, 'cong-an-xa': 1 });
    const du = Object.fromEntries(NGHE_DICH_VU.map((n) => [n.ma, '4']));
    expect(kiemNhanSu(du).csgt).toBe(4);
    expect(() => kiemNhanSu({ ...du, csgt: 11 })).toThrow(/CSGT/);
    expect(() => kiemNhanSu({ ...du, 'tho-dien': 1.5 })).toThrow(/Thợ điện/);
    expect(() => kiemNhanSu({ ...du, la: 1 })).toThrow(/Nghề lạ/);
    expect(() => kiemNhanSu({ csgt: 1 })).toThrow();
    expect(gopNhanSu([{ nghe: 'csgt', soLuong: 5 }, { nghe: 'tho-dien', soLuong: -1 }, { nghe: 'la', soLuong: 1 }])).toMatchObject({ csgt: 5, 'tho-dien': 2 });
  });
  it('lược đồ form loại "dịch vụ": trường lõi + danh mục hệ thống "Nhóm dịch vụ"; không có nhóm "Vị trí" rỗng', () => {
    const ld = luocDoGoc('dich-vu');
    expect(ld.truong.map((t) => t.khoa)).toEqual(['ten', 'nhom', 'donVi', 'moTa', 'thuTu', 'hienThi']);
    expect(ld.nhom.map((n) => n.id)).toEqual(['chung', 'hien-thi', 'them']);
    expect(luocDoGoc('dia-danh').nhom.map((n) => n.id)).toEqual(['chung', 'vi-tri', 'hien-thi', 'them']);
    expect(DANH_MUC_GOC.find((b) => b.ma === 'nhom-dich-vu')!.muc.map((m) => m.ma)).toEqual(['cap-treo', 'cong-vien-nuoc', 've-tham-quan', 'khac']);
  });
  it('đường dẫn studio /dich-vu + /dich-vu/nhan-su có trong _routes.json; migration 0027 có mã băm; Pages Function chuyển tuyến công khai', () => {
    expect(khopDuong('/dich-vu')).toEqual({ ma: 'dich-vu', con: '' });
    expect(khopDuong('/dich-vu/nhan-su')).toEqual({ ma: 'dich-vu', con: 'nhan-su' });
    const r = JSON.parse(readFileSync('studio-pages/_routes.json', 'utf8')) as { include: string[] };
    for (const d of DUONG_DAN_THE) expect(r.include).toContain(d);
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0027_gia_dich_vu.sql');
    expect(readFileSync('functions/api/[[path]].js', 'utf8')).toContain("duong === 'gia-dich-vu'");
  });
});

describe('ST8 - Pages Function /api/gia-dich-vu', () => {
  it('chỉ GET; chuyển tới Worker không kèm query / cookie; giữ bộ đệm 5 phút; Worker lỗi -> 503', async () => {
    const onRequest = moiTuyen as unknown as (c: unknown) => Promise<Response>;
    const goi: Request[] = [];
    const env = { API: { fetch: async (r: Request) => { goi.push(r); return new Response('{"status":"success","data":{}}', { headers: { 'x-nguon': 'd1' } }); } } };
    const r = await onRequest({ request: new Request('https://3d.vd/api/gia-dich-vu?x=1', { headers: { cookie: 'a=b' } }), params: { path: ['gia-dich-vu'] }, env });
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('public, max-age=300, s-maxage=300');
    expect(goi[0].url).toBe('https://api.noi-bo/api/gia-dich-vu');
    expect(goi[0].headers.get('cookie')).toBeNull();
    const loi = await onRequest({ request: new Request('https://3d.vd/api/gia-dich-vu'), params: { path: ['gia-dich-vu'] }, env: { API: { fetch: async () => new Response('x', { status: 500 }) } } });
    expect(loi.status).toBe(503);
    expect((await onRequest({ request: new Request('https://3d.vd/api/gia-dich-vu', { method: 'POST', body: '{}' }), params: { path: ['gia-dich-vu'] }, env })).status).toBe(404);
  });
});

const NHOM = 'tsudev.cloudflareaccess.com'; const AUD = 'aud-st8';
const BAY_GIO = Date.UTC(2026, 10, 13, 8); const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | Uint8Array | string): string => { const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b); return btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
describe.skipIf(!coPython())('ST8 - tuyến giá dịch vụ / nhân sự trên SQLite thật (đủ migration 0027)', { timeout: 180_000 }, () => {
  let khoa: CryptoKeyPair; let layKhoa: LayKhoa; let db: ReturnType<typeof taoCsdlThat>;
  const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn' };
  beforeAll(async () => {
    khoa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
    layKhoa = async () => ({ keys: [jwk] }); xoaBoDemKhoa(); db = taoCsdlThat();
    await db.chayLo([
      { sql: "INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES ('bt@xa.vn', 'bien-tap', 'chu@xa.vn')", thamSo: [] },
      { sql: "INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES ('gs@xa.vn', 'giam-sat', 'chu@xa.vn')", thamSo: [] },
    ]);
  });
  const goi = async (email: string, duong: string, method = 'GET', body?: unknown) => {
    const tt = b64url(JSON.stringify({ iss: `https://${NHOM}`, aud: [AUD], email, sub: 's', exp: giay + 600, nbf: giay - 10 }));
    const dau = b64url(JSON.stringify({ alg: 'RS256', kid: 'k1', typ: 'JWT' }));
    const ky = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', khoa.privateKey, new TextEncoder().encode(`${dau}.${tt}`));
    const h = new Headers({ 'cf-access-jwt-assertion': `${dau}.${tt}.${b64url(ky)}` });
    if (method !== 'GET') { h.set('content-type', 'application/json'); h.set('x-studio', '1'); await themGhi(h, ENV); }
    const r = await xuLyStudio(new Request(`https://noi-bo/api/studio/${duong}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) }), db, ENV, layKhoa, BAY_GIO);
    return { s: r!.status, b: await r!.json() as { data?: any; message?: string } };
  };
  const congKhai = async () => { const r = await xuLy(new Request('https://noi-bo/api/gia-dich-vu'), db); return { s: r.status, cc: r.headers.get('cache-control'), b: await r.json() as { data: any } }; };

  it('đọc mục hệ thống (chưa có dòng D1) mọi vai trò; giám sát không ghi được', async () => {
    const r = await goi('gs@xa.vn', 'dich-vu');
    expect(r.s).toBe(200);
    expect(r.b.data.homNay).toBe('2026-11-13');
    expect(r.b.data.dichVu.map((x: any) => x.ma)).toEqual(DICH_VU_GOC.map((d) => d.ma));
    expect(r.b.data.dichVu[0]).toMatchObject({ heThong: true, giaHienHanh: null, giaThamKhao: 270000 });
    expect((await goi('gs@xa.vn', 'dich-vu/cap-treo-xuong/gia', 'POST', { gia: 1, ngayApDung: '2026-11-13' })).s).toBe(403);
    expect((await goi('gs@xa.vn', 'nhan-su-dich-vu', 'PUT', { soLuong: nhanSuGoc() })).s).toBe(403);
    const c = await congKhai();
    expect(c.s).toBe(200); expect(c.cc).toBe('public, max-age=300, s-maxage=300');
    expect(c.b.data.dichVu.find((x: any) => x.ma === 'cap-treo-len-khu-hoi')).toMatchObject({ gia: 360000, ngayApDung: null });
  });
  it('đặt giá: áp dụng hôm nay -> công khai thấy ngay; giá tương lai không lộ, hủy được; giá đã áp dụng không hủy được', async () => {
    const m = 'dich-vu/cap-treo-len-mot-chieu/gia';
    const a = await goi('bt@xa.vn', m, 'POST', { gia: '280.000', ngayApDung: '2026-11-13', ghiChu: 'Giá niêm yết tại quầy' });
    expect(a.s).toBe(201); expect(a.b.data.apDungNgay).toBe(true);
    // Ngày "sắp áp dụng" phải ở tương lai của ĐỒNG HỒ THẬT, không được viết cứng: tuyến studio chạy theo ngày mock `BAY_GIO`
    // (2026-11-13) nhưng tuyến CÔNG KHAI `xuLy` đọc đồng hồ thật, nên ngày cứng '2026-12-01' biến thành "đang áp dụng" kể từ
    // 01/12/2026 và làm phép thử đỏ (đo 01/12/2026, phase CT1). +30 ngày: vẫn trong hạn đặt trước 1 năm của ngày mock.
    const SAP = congNgay(ngayVN(Date.now()), 30);
    const b = await goi('bt@xa.vn', m, 'POST', { gia: 300000, ngayApDung: SAP });
    expect(b.s).toBe(201); expect(b.b.data.apDungNgay).toBe(false);
    expect((await goi('bt@xa.vn', m, 'POST', { gia: 300000, ngayApDung: '2028-12-01' })).b.message).toMatch(/một năm/);
    expect((await goi('bt@xa.vn', 'dich-vu/khong-co/gia', 'POST', { gia: 1, ngayApDung: '2026-11-13' })).s).toBe(404);
    const c = await congKhai();
    const mc = c.b.data.dichVu.find((x: any) => x.ma === 'cap-treo-len-mot-chieu');
    expect(mc).toEqual({ ma: 'cap-treo-len-mot-chieu', ten: DICH_VU_GOC[0].ten, nhom: 'cap-treo', donVi: 'vé / người', moTa: DICH_VU_GOC[0].moTa, gia: 280000, ngayApDung: '2026-11-13', ghiChu: 'Giá niêm yết tại quầy' });
    expect(JSON.stringify(c.b.data)).not.toMatch(/300000|bt@xa\.vn/);
    const ls = await goi('gs@xa.vn', m);
    expect(ls.b.data.gia.map((x: any) => [x.gia, x.trangThai, x.huyDuoc])).toEqual([[300000, 'sap-ap-dung', true], [280000, 'dang-ap-dung', false]]);
    const [sap, dang] = ls.b.data.gia;
    expect((await goi('bt@xa.vn', `${m}/${dang.id}`, 'DELETE', {})).s).toBe(422);
    expect((await goi('bt@xa.vn', `${m}/${sap.id}`, 'DELETE', {})).s).toBe(200);
    expect((await goi('bt@xa.vn', `${m}/${sap.id}`, 'DELETE', {})).b.message).toMatch(/đã hủy/);
    const dsMuc = (await goi('bt@xa.vn', 'dich-vu')).b.data.dichVu.find((x: any) => x.ma === 'cap-treo-len-mot-chieu');
    expect(dsMuc).toMatchObject({ giaSap: null, soLanDatGia: 1 });
    expect(dsMuc.giaHienHanh.gia).toBe(280000);
  });
  it('mục: thêm theo lược đồ (nhóm phải trong danh mục), sửa mục hệ thống tạo dòng, ẩn thì công khai không thấy; xóa chỉ mục riêng', async () => {
    expect((await goi('bt@xa.vn', 'dich-vu', 'POST', { ten: 'Thuê phao', nhom: 'khong-co', donVi: 'lượt' })).b.message).toMatch(/Nhóm: giá trị không hợp lệ/);
    expect((await goi('bt@xa.vn', 'dich-vu', 'POST', { nhom: 'khac', donVi: 'lượt' })).b.message).toMatch(/Thiếu Tên dịch vụ/);
    const t = await goi('bt@xa.vn', 'dich-vu', 'POST', { ten: 'Thuê phao', nhom: 'cong-vien-nuoc', donVi: 'lượt', thuTu: 50, hienThi: true });
    expect(t.s).toBe(201);
    const ma = t.b.data.ma as string;
    expect(ma).toMatch(/^dv-[a-z0-9]+$/);
    await goi('bt@xa.vn', `dich-vu/${ma}/gia`, 'POST', { gia: 20000, ngayApDung: '2026-11-01' });
    const s = await goi('bt@xa.vn', 'dich-vu/cong-vien-nuoc', 'PUT', { ten: 'Vé Công viên nước Thanh Long', nhom: 'cong-vien-nuoc', donVi: 'vé / người', hienThi: false });
    expect(s.s).toBe(200);
    let c = await congKhai();
    expect(c.b.data.dichVu.map((x: any) => x.ma)).not.toContain('cong-vien-nuoc');
    expect(c.b.data.dichVu.find((x: any) => x.ma === ma)).toMatchObject({ ten: 'Thuê phao', gia: 20000 });
    expect((await goi('bt@xa.vn', 'dich-vu/cong-vien-nuoc', 'DELETE', {})).s).toBe(422);
    expect((await goi('bt@xa.vn', `dich-vu/${ma}`, 'DELETE', {})).s).toBe(200);
    c = await congKhai();
    expect(c.b.data.dichVu.map((x: any) => x.ma)).not.toContain(ma);
    expect((await goi('bt@xa.vn', `dich-vu/${ma}/gia`)).s).toBe(404);
  });
  it('lược đồ loại dịch vụ: thêm trường tùy biến -> mục lưu thuộc tính, công khai trả kèm; đổi khóa di trú bảng dich_vu', async () => {
    const goc = (await goi('chu@xa.vn', 'luoc-do')).b.data.luocDo.find((x: any) => x.loai === 'dich-vu');
    expect(goc.phienBan).toBe(0);
    const ld = goc.ld as LuocDoForm;
    const v1: LuocDoForm = { ...ld, truong: [...ld.truong, { id: 'gio', khoa: 'gio-chay', nhan: 'Giờ chạy', kieu: 'chu', tran: 60, nhom: 'them', rong: 1 }] };
    expect((await goi('chu@xa.vn', 'luoc-do/dich-vu', 'POST', { luocDo: v1, phienBanGoc: 0 })).s).toBe(201);
    expect((await goi('bt@xa.vn', 'dich-vu/cap-treo-xuong', 'PUT', { ten: 'Cáp treo xuống núi', nhom: 'cap-treo', donVi: 'vé / người', hienThi: true, thuocTinh: { 'gio-chay': '7h - 17h', la: 1 } })).s).toBe(200);
    let c = await congKhai();
    expect(c.b.data.dichVu.find((x: any) => x.ma === 'cap-treo-xuong').thuocTinh).toEqual({ 'gio-chay': '7h - 17h' });
    const v2 = JSON.parse(JSON.stringify(v1)) as LuocDoForm; v2.truong.find((t) => t.id === 'gio')!.khoa = 'gio-hoat-dong';
    const p2 = await goi('chu@xa.vn', 'luoc-do/dich-vu', 'POST', { luocDo: v2, phienBanGoc: 1 });
    expect(p2.s).toBe(201); expect(p2.b.data.banGhiDoi).toBe(1);
    c = await congKhai();
    expect(c.b.data.dichVu.find((x: any) => x.ma === 'cap-treo-xuong').thuocTinh).toEqual({ 'gio-hoat-dong': '7h - 17h' });
    // Danh mục "Nhóm dịch vụ" đang có bản ghi dùng mục "cap-treo" -> không xóa được mục đó (mục hệ thống càng không).
    const bo = (await goi('chu@xa.vn', 'luoc-do')).b.data.danhMuc.find((b: any) => b.ma === 'nhom-dich-vu');
    expect((await goi('chu@xa.vn', 'danh-muc/nhom-dich-vu', 'PUT', { nhan: bo.nhan, muc: bo.muc.filter((x: any) => x.ma !== 'cap-treo'), phienBanGoc: 0 })).s).toBe(400);
  });
  it('nhân sự dịch vụ: đọc mặc định, lưu đủ nghề, công khai trả số mới; thiếu nghề -> 400; sao lưu có bảng mới', async () => {
    const r = await goi('gs@xa.vn', 'nhan-su-dich-vu');
    expect(r.b.data.nghe.map((n: any) => [n.ma, n.soLuong])).toEqual(NGHE_DICH_VU.map((n) => [n.ma, n.macDinh]));
    expect((await goi('bt@xa.vn', 'nhan-su-dich-vu', 'PUT', { soLuong: { csgt: 3 } })).s).toBe(400);
    const moi = { ...nhanSuGoc(), csgt: 3, 'cong-nhan': 0 };
    expect((await goi('bt@xa.vn', 'nhan-su-dich-vu', 'PUT', { soLuong: moi })).s).toBe(200);
    expect((await congKhai()).b.data.nhanSu).toEqual(moi);
    const sl = await taoSaoLuu(db, BAY_GIO) as { giaDichVu: unknown[]; nhanSuDichVu: unknown[]; dichVu: unknown[] };
    expect(sl.giaDichVu.length).toBeGreaterThanOrEqual(3);
    expect(sl.nhanSuDichVu).toHaveLength(NGHE_DICH_VU.length);
    expect(sl.dichVu.length).toBeGreaterThanOrEqual(2);
    expect(congNgay('2026-11-13', 0)).toBe('2026-11-13');
  });
});
