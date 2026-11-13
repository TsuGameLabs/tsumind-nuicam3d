import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  boCucForm, chanXoaMuc, chuyenGiaTri, DANH_MUC_GOC, diChuyenTruong, diTruThuocTinh, doiThuTuTruong, gopDanhMuc, kiemBoDanhMuc, kiemLuocDo,
  kiemThuocTinh, luocDoGoc, traDanhMuc, tuyChonDanhMuc, xemTruocDiTru, type LuocDoForm, type TruongForm,
} from '../luoc-do-form';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import { themGhi } from './tro-giup/studio-ghi';
import { DUONG_DAN_THE, khopDuong } from '../dinh-tuyen-studio';

const BO = new Set(DANH_MUC_GOC.map((b) => b.ma));
const DM = traDanhMuc(DANH_MUC_GOC);
const ld = (): LuocDoForm => JSON.parse(JSON.stringify(luocDoGoc('dia-danh', [{ khoa: 'gio-mo', nhan: 'Giờ mở cửa', kieu: 'chu' }])));
const them = (l: LuocDoForm, t: Partial<TruongForm> & { id: string; khoa: string }): LuocDoForm => ({ ...l, truong: [...l.truong, { nhan: t.khoa, kieu: 'chu', nhom: 'them', rong: 1, ...t } as TruongForm] });

describe('ST7 - lược đồ form (lõi thuần)', () => {
  it('lược đồ gốc = form cứng cũ: đủ trường lõi + thuộc tính điểm cũ thành trường tùy biến; tự kiểm hợp lệ', () => {
    const g = ld();
    expect(g.truong.filter((t) => t.loi).map((t) => t.khoa)).toEqual(['ten', 'loai', 'moTa', 'lienKet', 'nhan', 'anh', 'viDo', 'kinhDo', 'thuTu', 'hienThi']);
    expect(g.truong.find((t) => t.khoa === 'gio-mo')).toMatchObject({ id: 'tt-gio-mo', kieu: 'chu' });
    expect(g.truong.find((t) => t.khoa === 'gio-mo')!.loi).toBeUndefined();
    expect(kiemLuocDo(g, 'dia-danh', BO)).toEqual(g);
    expect(xemTruocDiTru(g, kiemLuocDo(g, 'dia-danh', BO), [], DM)).toMatchObject({ chan: [], matDuLieu: [] });
  });
  it('kiểm lược đồ: khóa lạ / trùng lõi / __proto__ / id loi- giả / chọn thiếu danh mục / ẩn trường bắt buộc -> lỗi', () => {
    expect(() => kiemLuocDo(them(ld(), { id: 'a', khoa: 'Ten' }), 'dia-danh', BO)).toThrow(/a-z/);
    expect(() => kiemLuocDo(them(ld(), { id: 'a', khoa: 'ten' }), 'dia-danh', BO)).toThrow(/trùng trường lõi/);
    expect(() => kiemLuocDo(them(ld(), { id: 'a', khoa: '__proto__' }), 'dia-danh', BO)).toThrow(/khóa không hợp lệ/);
    expect(() => kiemLuocDo(them(ld(), { id: 'loi-gia', khoa: 'gia' }), 'dia-danh', BO)).toThrow(/trường lõi/);
    expect(() => kiemLuocDo(them(ld(), { id: 'a', khoa: 'x', kieu: 'chon', danhMuc: 'khong-co' }), 'dia-danh', BO)).toThrow(/danh mục/);
    expect(() => kiemLuocDo(them(ld(), { id: 'a', khoa: 'x', kieu: 'dac-biet' }), 'dia-danh', BO)).toThrow(/kiểu/);
    const an = ld(); an.truong[0].an = true;
    expect(() => kiemLuocDo(an, 'dia-danh', BO)).toThrow(/không ẩn được/);
    expect(() => kiemLuocDo(them(ld(), { id: 'a', khoa: 'x', kieu: 'so', min: 5, max: 1 }), 'dia-danh', BO)).toThrow(/nhỏ nhất/);
    expect(() => kiemLuocDo(them(ld(), { id: 'a', khoa: 'x', kieu: 'so', max: 3, macDinh: 9 }), 'dia-danh', BO)).toThrow(/mặc định/);
  });
  it('rào an toàn: đổi khóa / kiểu / xóa trường LÕI -> chặn (nói rõ trò chơi đang đọc)', () => {
    const cu = ld();
    const a = ld(); a.truong.find((t) => t.khoa === 'moTa')!.khoa = 'moTaNgan';
    expect(xemTruocDiTru(cu, a, [], DM).chan.join()).toMatch(/Không đổi khóa trường lõi "moTa".*trò chơi đang đọc/);
    const b = ld(); b.truong.find((t) => t.khoa === 'viDo')!.kieu = 'chu';
    expect(xemTruocDiTru(cu, b, [], DM).chan.join()).toMatch(/Không đổi kiểu trường lõi "viDo"/);
    const c = ld(); c.truong = c.truong.filter((t) => t.khoa !== 'thuTu');
    expect(xemTruocDiTru(cu, c, [], DM).chan.join()).toMatch(/Không xóa được trường lõi "Thứ tự.*gắn cột dữ liệu D1/);
    const d = ld(); d.truong.find((t) => t.khoa === 'ten')!.batBuoc = false;
    expect(xemTruocDiTru(cu, d, [], DM).chan.join()).toMatch(/luôn bắt buộc/);
    // Đổi NHÃN / nhóm / ẩn trường lõi không bắt buộc: được.
    const e = ld(); const mt = e.truong.find((t) => t.khoa === 'moTa')!; mt.nhan = 'Giới thiệu'; mt.an = true; mt.nhom = 'vi-tri';
    expect(xemTruocDiTru(cu, kiemLuocDo(e, 'dia-danh', BO), [], DM)).toMatchObject({ chan: [], matDuLieu: [] });
  });
  it('trường tùy biến: đổi khóa chuyển dữ liệu; đổi kiểu đếm giá trị không chuyển được; xóa trường đếm bản ghi mất', () => {
    const cu = them(ld(), { id: 'sl', khoa: 'suc-chua', kieu: 'chu', tran: 50 });
    const banGhi = [
      { ma: 'a', thuocTinh: { 'gio-mo': '7h-17h', 'suc-chua': '120' } },
      { ma: 'b', thuocTinh: { 'suc-chua': 'khoảng 50' } },
      { ma: 'c', thuocTinh: { 'rac-cu': 'x' } },
    ];
    const moi = JSON.parse(JSON.stringify(cu)) as LuocDoForm;
    const sc = moi.truong.find((t) => t.id === 'sl')!; sc.khoa = 'sucChua'.toLowerCase(); sc.kieu = 'so'; sc.nguyen = true; delete sc.tran;
    moi.truong = moi.truong.filter((t) => t.id !== 'tt-gio-mo');
    const xt = xemTruocDiTru(cu, kiemLuocDo(moi, 'dia-danh', BO), banGhi, DM);
    expect(xt.chan).toEqual([]);
    expect(xt.thayDoi.join('\n')).toMatch(/Đổi khóa "suc-chua" -> "succhua": chuyển 2 bản ghi/);
    expect(xt.matDuLieu.join('\n')).toMatch(/Xóa trường "Giờ mở cửa": mất giá trị của 1 bản ghi/);
    expect(xt.matDuLieu.join('\n')).toMatch(/1 giá trị không chuyển được.*bản ghi b/);
    expect(xt.matDuLieu.join('\n')).toMatch(/1 bản ghi có thuộc tính không nằm trong lược đồ/);
    expect(xt.soBanGhiDoi).toBe(3);
    expect(diTruThuocTinh(cu, moi, banGhi[0].thuocTinh, DM)).toEqual({ tt: { succhua: 120 }, mat: ['gio-mo'] });
    expect(diTruThuocTinh(cu, moi, banGhi[1].thuocTinh, DM).tt).toEqual({});
  });
  it('giá trị: chuyển kiểu + ràng buộc; thuộc tính theo lược đồ (khóa lạ bỏ, bắt buộc, danh mục)', () => {
    expect(chuyenGiaTri({ kieu: 'so', min: 0, max: 10 }, '3,5', DM)).toBe(3.5);
    expect(chuyenGiaTri({ kieu: 'so', nguyen: true }, '3.5', DM)).toBeUndefined();
    expect(chuyenGiaTri({ kieu: 'tich' }, 'có', DM)).toBe(true);
    expect(chuyenGiaTri({ kieu: 'ngay' }, '2026-11-13', DM)).toBe('2026-11-13');
    expect(chuyenGiaTri({ kieu: 'ngay' }, '13/11/2026', DM)).toBeUndefined();
    expect(chuyenGiaTri({ kieu: 'lien-ket', tran: 500 }, 'javascript:alert(1)', DM)).toBeUndefined();
    expect(chuyenGiaTri({ kieu: 'chon', danhMuc: 'loai-dia-danh' }, 'di-tich', DM)).toBe('di-tich');
    expect(chuyenGiaTri({ kieu: 'chon', danhMuc: 'loai-dia-danh' }, 'la', DM)).toBeUndefined();
    const l = them(them(ld(), { id: 'n', khoa: 'nam', kieu: 'so', nguyen: true, batBuoc: true }), { id: 'k', khoa: 'kieu-dd', kieu: 'chon', danhMuc: 'loai-dia-danh' });
    expect(kiemThuocTinh(l, { nam: '1990', 'kieu-dd': 'moc', la: 'bo' }, DM)).toEqual({ nam: 1990, 'kieu-dd': 'moc' });
    expect(() => kiemThuocTinh(l, {}, DM)).toThrow(/Thiếu nam/);
    expect(() => kiemThuocTinh(l, { nam: 'x' }, DM)).toThrow(/nam: giá trị không hợp lệ \(số nguyên\)/);
  });
  it('bố cục: kéo thả sang nhóm khác / trước trường khác; lên-xuống trong nhóm; ẩn bỏ khỏi form', () => {
    const l = ld();
    const a = diChuyenTruong(l, 'loi-hienThi', 'loi-ten');
    expect(a.truong[0]).toMatchObject({ id: 'loi-hienThi', nhom: 'chung' });
    const b = diChuyenTruong(l, 'loi-ten', null, 'them');
    expect(b.truong.at(-1)).toMatchObject({ id: 'loi-ten', nhom: 'them' });
    const c = doiThuTuTruong(l, 'loi-loai', -1);
    expect(c.truong.slice(0, 2).map((t) => t.khoa)).toEqual(['loai', 'ten']);
    expect(doiThuTuTruong(l, 'loi-ten', -1)).toBe(l);
    const d = ld(); d.truong.find((t) => t.khoa === 'moTa')!.an = true;
    expect(boCucForm(d).find((g) => g.nhom.id === 'chung')!.truong.map((t) => t.khoa)).not.toContain('moTa');
    expect(boCucForm(d, true).find((g) => g.nhom.id === 'chung')!.truong.map((t) => t.khoa)).toContain('moTa');
  });
  it('danh mục: mục hệ thống không xóa được; xóa mục đang dùng bị chặn; ẩn vẫn hiện cho bản ghi cũ', () => {
    const g = DANH_MUC_GOC[0];
    const moi = kiemBoDanhMuc({ ma: g.ma, nhan: g.nhan, muc: [...g.muc, { ma: 'tru-so-hanh-chinh', nhan: 'Trụ sở hành chính' }] }, g);
    expect(moi.muc.at(-1)).toEqual({ ma: 'tru-so-hanh-chinh', nhan: 'Trụ sở hành chính' });
    expect(moi.muc[0].heThong).toBe(true);
    expect(() => kiemBoDanhMuc({ ma: g.ma, nhan: 'x', muc: g.muc.slice(1) }, g)).toThrow(/tham-quan/);
    expect(() => kiemBoDanhMuc({ ma: 'moi', nhan: 'x', muc: [{ ma: 'a', nhan: 'A' }, { ma: 'a', nhan: 'B' }] }, undefined)).toThrow(/trùng/);
    expect(() => kiemBoDanhMuc({ ma: 'moi', nhan: 'x', muc: [{ ma: 'a', nhan: 'A', an: true }] }, undefined)).toThrow(/ít nhất một mục/);
    const bo2 = { ma: 'moi', nhan: 'Mới', muc: [{ ma: 'a', nhan: 'A' }, { ma: 'b', nhan: 'B' }] };
    expect(chanXoaMuc(bo2, { ...bo2, muc: [bo2.muc[0]] }, new Map([['b', 2]]))[0]).toMatch(/đang được 2 bản ghi dùng/);
    expect(chanXoaMuc(bo2, { ...bo2, muc: [bo2.muc[0]] }, new Map())).toEqual([]);
    const an = { ...bo2, muc: [bo2.muc[0], { ...bo2.muc[1], an: true }] };
    expect(tuyChonDanhMuc(an, null).map((x) => x.ma)).toEqual(['a']);
    expect(tuyChonDanhMuc(an, 'b').map((x) => x.nhan)).toEqual(['A', 'B (đã ẩn)']);
    expect(gopDanhMuc([{ ma: g.ma, nhan: 'Loại', muc: [{ ma: 'moi', nhan: 'Mới' }] }])[0].muc.map((m) => m.ma)).toContain('tham-quan');
  });
  it('trang "Lược đồ & Danh mục" có đường dẫn quản trị + có trong _routes.json của studio (CSP NONCE)', () => {
    expect(khopDuong('/luoc-do')).toEqual({ ma: 'luoc-do', con: '' });
    expect(khopDuong('/luoc-do/danh-muc')).toEqual({ ma: 'luoc-do', con: 'danh-muc' });
    const r = JSON.parse(readFileSync('studio-pages/_routes.json', 'utf8')) as { include: string[] };
    for (const d of DUONG_DAN_THE) expect(r.include).toContain(d);
  });
  it('migration 0026 có mã băm', () => {
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0026_luoc_do_danh_muc.sql');
  });
});

const NHOM = 'tsudev.cloudflareaccess.com'; const AUD = 'aud-st7';
const BAY_GIO = Date.UTC(2026, 10, 13, 8); const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | Uint8Array | string): string => { const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b); return btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
describe.skipIf(!coPython())('ST7 - tuyến lược đồ / danh mục trên SQLite thật (đủ migration 0026)', { timeout: 180_000 }, () => {
  let khoa: CryptoKeyPair; let layKhoa: LayKhoa; let db: ReturnType<typeof taoCsdlThat>;
  const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn' };
  beforeAll(async () => {
    khoa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
    layKhoa = async () => ({ keys: [jwk] }); xoaBoDemKhoa(); db = taoCsdlThat();
    await db.chayLo([{ sql: "INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES ('bt@xa.vn', 'bien-tap', 'chu@xa.vn')", thamSo: [] }]);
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
  const DD = { ten: 'Chùa thử', loai: 'tham-quan', viDo: 10.5, kinhDo: 105, hienThi: true };

  it('đọc lược đồ gốc (v0) mọi vai trò; Biên tập không sửa được', async () => {
    const r = await goi('bt@xa.vn', 'luoc-do');
    expect(r.s).toBe(200);
    expect(r.b.data.luocDo.map((x: any) => x.loai)).toEqual(['dia-danh', 'don-vi', 'npc', 'mo-hinh', 'nhiem-vu', 'vat-pham', 'dich-vu', 'san-pham']);
    expect(r.b.data.luocDo[0].phienBan).toBe(0);
    expect(r.b.data.danhMuc.find((b: any) => b.ma === 'loai-dia-danh').phienBan).toBe(0);
    expect((await goi('bt@xa.vn', 'luoc-do/dia-danh/xem-truoc', 'POST', { luocDo: r.b.data.luocDo[0].ld })).s).toBe(403);
  });
  it('danh mục: thêm "Trụ sở hành chính" -> địa danh dùng được; xóa khi đang dùng bị chặn; hoàn tác qua lịch sử', async () => {
    const g = (await goi('chu@xa.vn', 'luoc-do')).b.data.danhMuc.find((b: any) => b.ma === 'loai-dia-danh');
    expect((await goi('bt@xa.vn', 'dia-danh', 'POST', { ...DD, loai: 'tru-so-hanh-chinh' })).s).toBe(400);
    const s1 = await goi('chu@xa.vn', 'danh-muc/loai-dia-danh', 'PUT', { nhan: g.nhan, muc: [...g.muc, { ma: 'tru-so-hanh-chinh', nhan: 'Trụ sở hành chính' }], phienBanGoc: 0 });
    expect(s1.s).toBe(200); expect(s1.b.data.phienBan).toBe(1);
    expect((await goi('chu@xa.vn', 'danh-muc/loai-dia-danh', 'PUT', { nhan: g.nhan, muc: g.muc, phienBanGoc: 0 })).s).toBe(409);
    const t = await goi('bt@xa.vn', 'dia-danh', 'POST', { ...DD, loai: 'tru-so-hanh-chinh' });
    expect(t.s).toBe(201);
    const xoa = await goi('chu@xa.vn', 'danh-muc/loai-dia-danh', 'PUT', { nhan: g.nhan, muc: g.muc, phienBanGoc: 1 });
    expect(xoa.s).toBe(422); expect(xoa.b.message).toMatch(/đang được 1 bản ghi dùng/);
    const an = await goi('chu@xa.vn', 'danh-muc/loai-dia-danh', 'PUT', { nhan: g.nhan, muc: [...g.muc, { ma: 'tru-so-hanh-chinh', nhan: 'Trụ sở', an: true }], phienBanGoc: 1 });
    expect(an.s).toBe(200);
    const ls = await goi('chu@xa.vn', 'danh-muc/loai-dia-danh/lich-su');
    expect(ls.b.data.map((x: any) => x.phienBan)).toEqual([2, 1]);
    // Gói công khai cho trò chơi: nhãn mục (kể cả ẩn).
    const { danhMucCongKhai } = await import('../../../workers/api/src/luoc-do');
    expect((await danhMucCongKhai(db))['loai-dia-danh']['tru-so-hanh-chinh']).toBe('Trụ sở');
    // Bộ mới + xóa bộ; bộ hệ thống không xóa được.
    expect((await goi('chu@xa.vn', 'danh-muc/loai-cong-trinh', 'PUT', { nhan: 'Loại công trình', muc: [{ ma: 'nha-van-hoa', nhan: 'Nhà văn hóa' }], phienBanGoc: 0 })).s).toBe(200);
    expect((await goi('chu@xa.vn', 'danh-muc/kieu-cong-trinh', 'DELETE', { phienBanGoc: 0 })).s).toBe(422);
  });
  it('xuất bản lược đồ: trường tùy biến có kiểu -> bản ghi kiểm theo lược đồ; đổi kiểu cần đồng ý mất dữ liệu; lõi bị chặn; hoàn tác', async () => {
    const goc = (await goi('chu@xa.vn', 'luoc-do')).b.data.luocDo[0].ld as LuocDoForm;
    const v1 = them(them(goc, { id: 'nam', khoa: 'nam-xay', nhan: 'Năm xây', kieu: 'chu', tran: 40 }), { id: 'lct', khoa: 'loai-ct', nhan: 'Loại công trình', kieu: 'chon', danhMuc: 'loai-cong-trinh' });
    const xt = await goi('chu@xa.vn', 'luoc-do/dia-danh/xem-truoc', 'POST', { luocDo: v1 });
    expect(xt.s).toBe(200); expect(xt.b.data).toMatchObject({ chan: [], phienBanHienHanh: 0 });
    const p1 = await goi('chu@xa.vn', 'luoc-do/dia-danh', 'POST', { luocDo: v1, phienBanGoc: 0, ghiChu: 'Thêm năm xây' });
    expect(p1.s).toBe(201); expect(p1.b.data.phienBan).toBe(1);
    expect((await goi('chu@xa.vn', 'danh-muc/loai-cong-trinh', 'DELETE', { phienBanGoc: 1 })).b.message).toMatch(/đang được trường "Loại công trình"/);
    const a = await goi('bt@xa.vn', 'dia-danh', 'POST', { ...DD, thuocTinh: { 'nam-xay': '1990', 'loai-ct': 'nha-van-hoa' } });
    const b = await goi('bt@xa.vn', 'dia-danh', 'POST', { ...DD, ten: 'Đình', thuocTinh: { 'nam-xay': 'thế kỷ 19' } });
    expect([a.s, b.s]).toEqual([201, 201]);
    expect((await goi('bt@xa.vn', 'dia-danh', 'POST', { ...DD, thuocTinh: { 'loai-ct': 'khong-co' } })).b.message).toMatch(/Loại công trình: giá trị không hợp lệ/);
    // v2: "Năm xây" -> số nguyên, đổi khóa thành "nam".
    const v2 = JSON.parse(JSON.stringify(v1)) as LuocDoForm;
    Object.assign(v2.truong.find((t) => t.id === 'nam')!, { khoa: 'nam', kieu: 'so', nguyen: true, tran: undefined });
    const xt2 = await goi('chu@xa.vn', 'luoc-do/dia-danh/xem-truoc', 'POST', { luocDo: v2 });
    expect(xt2.b.data.matDuLieu.join()).toMatch(/1 giá trị không chuyển được/);
    expect((await goi('chu@xa.vn', 'luoc-do/dia-danh', 'POST', { luocDo: v2, phienBanGoc: 1 })).s).toBe(409);
    const p2 = await goi('chu@xa.vn', 'luoc-do/dia-danh', 'POST', { luocDo: v2, phienBanGoc: 1, dongYMatDuLieu: true });
    expect(p2.s).toBe(201); expect(p2.b.data.banGhiDoi).toBe(2);
    const ds = (await goi('bt@xa.vn', 'dia-danh')).b.data as Array<{ ma: string; thuocTinh: Record<string, unknown> }>;
    expect(ds.find((x) => x.ma === a.b.data.ma)!.thuocTinh).toEqual({ nam: 1990, 'loai-ct': 'nha-van-hoa' });
    expect(ds.find((x) => x.ma === b.b.data.ma)!.thuocTinh).toEqual({});
    // Lõi bị chặn.
    const v3 = JSON.parse(JSON.stringify(v2)) as LuocDoForm; v3.truong.find((t) => t.khoa === 'ten')!.khoa = 'tenGoi';
    const p3 = await goi('chu@xa.vn', 'luoc-do/dia-danh', 'POST', { luocDo: v3, phienBanGoc: 2, dongYMatDuLieu: true });
    expect(p3.s).toBe(422); expect(p3.b.message).toMatch(/trò chơi đang đọc/);
    // Hoàn tác về v1: khóa "nam" -> "nam-xay", số -> chữ.
    const cu = await goi('chu@xa.vn', 'luoc-do/dia-danh/1');
    const p4 = await goi('chu@xa.vn', 'luoc-do/dia-danh', 'POST', { luocDo: cu.b.data, phienBanGoc: 2, tuBan: 1, ghiChu: 'Hoàn tác về v1' });
    expect(p4.s).toBe(201);
    const ds2 = (await goi('bt@xa.vn', 'dia-danh')).b.data as Array<{ ma: string; thuocTinh: Record<string, unknown> }>;
    expect(ds2.find((x) => x.ma === a.b.data.ma)!.thuocTinh).toEqual({ 'nam-xay': '1990', 'loai-ct': 'nha-van-hoa' });
    const ls = await goi('chu@xa.vn', 'luoc-do/dia-danh/lich-su');
    expect(ls.b.data.map((x: any) => [x.phienBan, x.tuBan])).toEqual([[3, 1], [2, null], [1, null]]);
    // Tuyến cũ: GET trả trường tùy biến của lược đồ hiện hành; PUT -> 410.
    expect((await goi('chu@xa.vn', 'luoc-do-diem')).b.data.map((x: any) => x.khoa)).toEqual(['nam-xay', 'loai-ct']);
    expect((await goi('chu@xa.vn', 'luoc-do-diem', 'PUT', { truong: [] })).s).toBe(410);
  });
  it('đơn vị: trường lõi quản trị đặt bắt buộc + thuộc tính tùy biến lưu cột thuoc_tinh', async () => {
    const goc = (await goi('chu@xa.vn', 'luoc-do')).b.data.luocDo[1].ld as LuocDoForm;
    const v1 = them(goc, { id: 'ma-qhns', khoa: 'ma-qhns', nhan: 'Mã QHNS', kieu: 'chu', tran: 20 });
    v1.truong.find((t) => t.khoa === 'diaChi')!.batBuoc = true;
    expect((await goi('chu@xa.vn', 'luoc-do/don-vi', 'POST', { luocDo: v1, phienBanGoc: 0 })).s).toBe(201);
    const DV = { ten: 'Trạm y tế', viDo: 10.5, kinhDo: 105, kieu: 'y-te', hienThi: true };
    expect((await goi('bt@xa.vn', 'don-vi', 'POST', DV)).b.message).toMatch(/Thiếu Địa chỉ/);
    const t = await goi('bt@xa.vn', 'don-vi', 'POST', { ...DV, diaChi: 'Ấp 1', thuocTinh: { 'ma-qhns': '1234567' } });
    expect(t.s).toBe(201);
    const ds = (await goi('bt@xa.vn', 'don-vi')).b.data as Array<{ ma: string; diaChi: string; thuocTinh: Record<string, unknown> }>;
    expect(ds.find((x) => x.ma === t.b.data.ma)).toMatchObject({ diaChi: 'Ấp 1', thuocTinh: { 'ma-qhns': '1234567' } });
  });
});
