import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  dangBat, docGoiTaiSan, dungGoiTaiSan, gopGoiNoiDung, kiemBuoc, kiemLich, loiDanBuoc, maCauNhiemVu, soGoi, trangThaiLich, viTriXuatHien,
  type NhiemVu, type SanPham, type VatPhamTg,
} from '../tai-san';
import { bamDapAn } from '../noi-dung';
import { boSungLoi, DANH_MUC_GOC, LOAI_CO_BAN_GHI, luocDoGoc, type LuocDoForm } from '../luoc-do-form';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { xuLyDiem } from '../../../workers/api/src/diem';
import { taoSaoLuu } from '../../../workers/api/src/sao-luu';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import { themGhi } from './tro-giup/studio-ghi';
import { DUONG_DAN_THE, khopDuong } from '../dinh-tuyen-studio';
import { xuatBuoc } from '../../studio/tai-san-trang';

const VP = (ma: string, them: Partial<VatPhamTg> = {}): VatPhamTg => ({
  ma, ten: `Vật ${ma}`, moTa: null, anh: null, moHinh: null, viDo: 10.5, kinhDo: 105.0, roiNgauNhien: false, banKinh: 50, soLuong: 1,
  batTu: null, tatSau: null, thuTu: 0, hienThi: true, thuocTinh: {}, ...them,
});
const NV = (ma: string, them: Partial<NhiemVu> = {}): NhiemVu => ({
  ma, ten: `Nhiệm vụ ${ma}`, moTa: null, buoc: [{ loai: 'toi-diem', moTa: null, viDo: 10.5, kinhDo: 105, banKinh: 20 }], thuongDiem: 50, thuongXp: 20, danhHieu: null,
  batTu: null, tatSau: null, thuTu: 0, hienThi: true, thuocTinh: {}, ...them,
});
const SP = (ma: string, them: Partial<SanPham> = {}): SanPham => ({
  ma, ten: `Sản phẩm ${ma}`, loai: 'ocop', saoOcop: 4, moTa: null, anh: null, dichVu: null, noiBan: null, viDo: null, kinhDo: null, thuTu: 0, hienThi: true, thuocTinh: {}, ...them,
});
const TC = { dichVu: new Set(['cap-treo-xuong']), danhHieu: new Map([['dh-nha-tham-hiem', 'Nhà thám hiểm Thất Sơn']]) };

describe('ST9 - tài sản & nhiệm vụ (lõi thuần)', () => {
  it('lịch bật / tắt: gồm hai đầu; trạng thái; ngày bật sau ngày tắt -> lỗi', () => {
    expect(dangBat({ batTu: '2026-11-13', tatSau: '2026-11-20' }, '2026-11-13')).toBe(true);
    expect(dangBat({ batTu: '2026-11-13', tatSau: '2026-11-20' }, '2026-11-21')).toBe(false);
    expect(dangBat({}, '2026-01-01')).toBe(true);
    expect(trangThaiLich({ hienThi: true, batTu: '2026-12-01', tatSau: null }, '2026-11-13')).toBe('chua-bat');
    expect(trangThaiLich({ hienThi: true, batTu: null, tatSau: '2026-11-01' }, '2026-11-13')).toBe('da-tat');
    expect(trangThaiLich({ hienThi: false, batTu: null, tatSau: null }, '2026-11-13')).toBe('an');
    expect(() => kiemLich({ batTu: '2026-12-01', tatSau: '2026-11-01' })).toThrow(/trước hoặc bằng/);
    expect(() => kiemLich({ batTu: '2026-13-01', tatSau: null })).toThrow(/Ngày bật/);
  });
  it('bước nhiệm vụ: đủ năm loại, chuẩn hóa chuỗi số; lỗi nói rõ bước', () => {
    const b = kiemBuoc([
      { loai: 'toi-diem', viDo: '10.51', kinhDo: '105,02', banKinh: '30' },
      { loai: 'noi-chuyen', npc: 'npc-1', moTa: '  Gặp   hướng dẫn viên ' },
      { loai: 'tra-loi', cauHoi: 'Núi Cấm cao bao nhiêu?', luaChon: ['705 m', '1000 m'], dapAn: 0 },
      { loai: 'nhat', vatPham: 'vp-1' },
      { loai: 'chup-anh', viDo: 10.5, kinhDo: 105, banKinh: 5 },
    ]);
    expect(b[0]).toEqual({ loai: 'toi-diem', moTa: null, viDo: 10.51, kinhDo: 105.02, banKinh: 30 });
    expect(b[1]).toEqual({ loai: 'noi-chuyen', moTa: 'Gặp hướng dẫn viên', npc: 'npc-1' });
    expect(() => kiemBuoc([])).toThrow(/ít nhất một bước/);
    expect(() => kiemBuoc(Array(13).fill({ loai: 'nhat', vatPham: 'a' }))).toThrow(/tối đa 12/);
    expect(() => kiemBuoc([{ loai: 'toi-diem', viDo: 11, kinhDo: 105, banKinh: 20 }])).toThrow(/Bước 1: tọa độ/);
    expect(() => kiemBuoc([{ loai: 'nhat', vatPham: 'a' }, { loai: 'tra-loi', cauHoi: 'x', luaChon: ['a', 'A'], dapAn: 0 }])).toThrow(/Bước 2: lựa chọn bị trùng/);
    expect(() => kiemBuoc([{ loai: 'tra-loi', cauHoi: 'x', luaChon: ['a', 'b'], dapAn: 2 }])).toThrow(/đáp án/);
    expect(() => kiemBuoc([{ loai: 'bay' }])).toThrow(/loại bước/);
    expect(loiDanBuoc(b[3], () => 'Nhang trầm')).toBe('Nhặt Nhang trầm.');
    expect(loiDanBuoc(b[2])).toBe('Núi Cấm cao bao nhiêu?');
  });
  it('studio: lựa chọn trống bị bỏ, đáp án dời theo', () => {
    const r = xuatBuoc({ loai: 'tra-loi', moTa: '', viDo: '', kinhDo: '', banKinh: '', npc: '', cauHoi: 'Hỏi', luaChon: ['', 'B', ' ', 'D'], dapAn: 3, vatPham: '' });
    expect(r).toEqual({ loai: 'tra-loi', moTa: null, cauHoi: 'Hỏi', luaChon: ['B', 'D'], dapAn: 1 });
  });
  it('rơi ngẫu nhiên: tất định theo mã + ngày, trong bán kính; cố định = một điểm', () => {
    const v = VP('vp-a', { roiNgauNhien: true, banKinh: 100, soLuong: 20 });
    const a = viTriXuatHien(v, '2026-11-13');
    expect(a).toHaveLength(20);
    expect(viTriXuatHien(v, '2026-11-13')).toEqual(a);
    expect(viTriXuatHien(v, '2026-11-14')).not.toEqual(a);
    const cos = Math.cos((10.5 * Math.PI) / 180);
    for (const p of a) expect(Math.hypot((p.viDo - 10.5) * 111_320, (p.kinhDo - 105) * 111_320 * cos)).toBeLessThanOrEqual(100.001);
    expect(viTriXuatHien(VP('x'), '2026-11-13')).toEqual([{ viDo: 10.5, kinhDo: 105 }]);
  });
  it('gói: chỉ bản ghi hiện + chưa hết lịch; câu hỏi chỉ mang answerHash; tham chiếu hỏng chặn / cảnh báo', () => {
    const nv = NV('nv-1', { buoc: [{ loai: 'nhat', moTa: null, vatPham: 'vp-1' }, { loai: 'tra-loi', moTa: null, cauHoi: 'Hỏi?', luaChon: ['A', 'B', 'C'], dapAn: 2 }], danhHieu: 'dh-nha-tham-hiem', batTu: '2026-11-01' });
    const kq = dungGoiTaiSan({
      vatPham: [VP('vp-1', { batTu: '2026-11-10' }), VP('vp-an', { hienThi: false }), VP('vp-het', { tatSau: '2026-11-12' })],
      sanPham: [SP('sp-1', { dichVu: 'cap-treo-xuong' }), SP('sp-2', { dichVu: 'khong-co' }), SP('sp-an', { hienThi: false })],
      nhiemVu: [nv, NV('nv-tuong-lai', { batTu: '2027-01-01', thuongDiem: 0, thuongXp: 0 })],
    }, TC, '2026-11-13', 'muoi', 3, '2026-11-13T01:00:00.000Z');
    expect(kq.loi).toEqual([]);
    expect(kq.goi.vatPham.map((x) => x.ma)).toEqual(['vp-1']);
    expect(kq.goi.sanPham.map((x) => x.ma)).toEqual(['sp-1', 'sp-2']);
    expect(kq.goi.nhiemVu.map((x) => x.ma)).toEqual(['nv-1', 'nv-tuong-lai']);
    const cau = kq.goi.nhiemVu[0].buoc[1];
    expect(cau).toEqual({ loai: 'tra-loi', moTa: null, id: 'nv:nv-1:2', cauHoi: 'Hỏi?', luaChon: ['A', 'B', 'C'], answerHash: bamDapAn('muoi', 'nv:nv-1:2', 2) });
    expect(kq.dapAn).toEqual({ [maCauNhiemVu('nv-1', 1)]: { dapAn: 2, doKho: 1 } });
    expect(kq.goi.nhiemVu[0].thuong).toEqual({ diem: 50, xp: 20, danhHieu: 'dh-nha-tham-hiem', tenDanhHieu: 'Nhà thám hiểm Thất Sơn' });
    expect(kq.canhBao.join(' ')).toMatch(/lịch của vật phẩm "Vật vp-1" không phủ/);
    expect(kq.canhBao.join(' ')).toMatch(/mục giá "khong-co"/);
    expect(kq.canhBao.join(' ')).toMatch(/không có phần thưởng/);
    const hong = dungGoiTaiSan({ vatPham: [VP('vp-an', { hienThi: false })], sanPham: [], nhiemVu: [NV('nv-2', { buoc: [{ loai: 'nhat', moTa: null, vatPham: 'vp-an' }], danhHieu: 'dh-la' })] }, TC, '2026-11-13', 'm', 1, '');
    expect(hong.loi).toHaveLength(2);
    // Trò chơi đọc lại đúng; bản ghi hỏng bị bỏ.
    expect(docGoiTaiSan(JSON.parse(JSON.stringify(kq.goi)))).toEqual(kq.goi);
    const g2 = JSON.parse(JSON.stringify(kq.goi));
    g2.vatPham.push({ ma: 'X', ten: 'x', viDo: 10.5, kinhDo: 105 }); g2.nhiemVu[0].buoc.push({ loai: 'bay' });
    const d = docGoiTaiSan(g2)!;
    expect(d.vatPham).toHaveLength(1);
    expect(d.nhiemVu.map((x) => x.ma)).toEqual(['nv-tuong-lai']);
    expect(docGoiTaiSan({ v: 2 })).toBeNull();
  });
  it('gộp vào gói nội dung: giữ NPC / câu hỏi / luật / muối + đáp án câu cũ; thay đáp án nv:*; so khác biệt', () => {
    const cu = { noiDung: JSON.stringify({ v: 1, muoi: 'm-cu', ngay: '2026-10-01', cauHoi: [{ id: 'c1' }], npc: [{ id: 'npc-1' }], luat: [], taiSan: { v: 1 } }), dapAn: JSON.stringify({ c1: { dapAn: 1, doKho: 2 }, 'nv:cu:1': { dapAn: 0, doKho: 1 } }) };
    const kq = dungGoiTaiSan({ vatPham: [VP('vp-1')], sanPham: [], nhiemVu: [] }, TC, '2026-11-13', 'm-cu', 2, 'x');
    const g = gopGoiNoiDung(cu, kq.goi, { 'nv:moi:1': { dapAn: 1, doKho: 1 } }, 'm-moi', '2026-11-13');
    const nd = JSON.parse(g.noiDung);
    expect(nd).toMatchObject({ v: 1, muoi: 'm-cu', ngay: '2026-11-13', cauHoi: [{ id: 'c1' }], npc: [{ id: 'npc-1' }], taiSan: { phienBan: 2 } });
    expect(JSON.parse(g.dapAn)).toEqual({ c1: { dapAn: 1, doKho: 2 }, 'nv:moi:1': { dapAn: 1, doKho: 1 } });
    expect(JSON.parse(gopGoiNoiDung(null, kq.goi, {}, 'm-moi', '2026-11-13').noiDung)).toMatchObject({ muoi: 'm-moi', npc: [], cauHoi: [] });
    const g2 = { ...kq.goi, vatPham: [{ ...kq.goi.vatPham[0], ten: 'Đổi' }, { ...kq.goi.vatPham[0], ma: 'vp-2' }] };
    expect(soGoi(kq.goi, g2).vatPham).toEqual({ them: 1, bo: 0, doi: 1 });
    expect(soGoi(null, kq.goi).vatPham).toEqual({ them: 1, bo: 0, doi: 0 });
  });
  it('lược đồ: ba loại có trường lõi + nhóm riêng; danh mục hệ thống mới; lược đồ cũ thiếu trường lõi được bổ sung', () => {
    expect(luocDoGoc('nhiem-vu').nhom.map((n) => n.id)).toEqual(['chung', 'buoc', 'thuong', 'lich', 'hien-thi', 'them']);
    expect(luocDoGoc('vat-pham').truong.map((t) => t.khoa)).toContain('roiNgauNhien');
    expect(luocDoGoc('san-pham').truong.find((t) => t.khoa === 'loai')).toMatchObject({ kieu: 'chon', danhMuc: 'loai-san-pham', batBuoc: true });
    expect(LOAI_CO_BAN_GHI).toEqual(expect.arrayContaining(['vat-pham', 'san-pham', 'nhiem-vu']));
    expect(DANH_MUC_GOC.map((b) => b.ma)).toEqual(expect.arrayContaining(['loai-san-pham', 'loai-hinh-nguoi-choi']));
    // ST7 cho soạn lược đồ 'vat-pham' khi chưa có trường lõi: bản đó (chỉ trường tùy biến) đọc lên phải đủ trường lõi.
    const cu: LuocDoForm = { loai: 'vat-pham', nhom: [{ id: 'them', nhan: 'Thuộc tính', soCot: 2 }], truong: [{ id: 'mau', khoa: 'mau', nhan: 'Màu', kieu: 'chu', nhom: 'them', rong: 1 }, { id: 'ten-cu', khoa: 'ten', nhan: 'Tên cũ', kieu: 'chu', nhom: 'them', rong: 1 }] };
    const bs = boSungLoi(cu);
    expect(bs.truong.filter((t) => t.loi).map((t) => t.khoa)).toEqual(luocDoGoc('vat-pham').truong.map((t) => t.khoa));
    expect(bs.truong.find((t) => t.id === 'mau')).toBeTruthy();
    expect(bs.truong.find((t) => t.id === 'ten-cu')).toBeUndefined();
    expect(bs.nhom.map((n) => n.id)).toEqual(['them', 'chung', 'vi-tri', 'lich', 'hien-thi']);
    expect(boSungLoi(luocDoGoc('dia-danh'))).toEqual(luocDoGoc('dia-danh'));
  });
  it('đường dẫn studio /tai-san/* có trong _routes.json; migration 0028 có mã băm', () => {
    expect(khopDuong('/tai-san')).toEqual({ ma: 'tai-san', con: '' });
    expect(khopDuong('/tai-san/xuat-ban')).toEqual({ ma: 'tai-san', con: 'xuat-ban' });
    const r = JSON.parse(readFileSync('studio-pages/_routes.json', 'utf8')) as { include: string[] };
    for (const d of DUONG_DAN_THE) expect(r.include).toContain(d);
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0028_tai_san_nhiem_vu.sql');
  });
});

const NHOM = 'tsudev.cloudflareaccess.com'; const AUD = 'aud-st9';
const BAY_GIO = Date.UTC(2026, 10, 13, 8); const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | Uint8Array | string): string => { const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b); return btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
describe.skipIf(!coPython())('ST9 - tuyến tài sản & nhiệm vụ trên SQLite thật (đủ migration 0028)', { timeout: 240_000 }, () => {
  let khoa: CryptoKeyPair; let layKhoa: LayKhoa; let db: ReturnType<typeof taoCsdlThat>;
  const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn' };
  beforeAll(async () => {
    khoa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
    layKhoa = async () => ({ keys: [jwk] }); xoaBoDemKhoa(); db = taoCsdlThat();
    await db.chayLo([
      { sql: "INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES ('bt@xa.vn', 'bien-tap', 'chu@xa.vn')", thamSo: [] },
      { sql: "INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES ('xb@xa.vn', 'xuat-ban', 'chu@xa.vn')", thamSo: [] },
      { sql: "INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES ('gs@xa.vn', 'giam-sat', 'chu@xa.vn')", thamSo: [] },
      // Gói nội dung có sẵn (NPC + câu hỏi) - xuất bản tài sản phải giữ nguyên.
      { sql: "INSERT INTO goi_noi_dung (bam, noi_dung, dap_an, nguoi, moi_nhat) VALUES ('goc', ?1, ?2, 'a@b.c', 1)", thamSo: [JSON.stringify({ v: 1, muoi: 'm0', ngay: '2026-10-01', cauHoi: [{ id: 'c1' }], npc: [{ id: 'npc-1' }], luat: [] }), JSON.stringify({ c1: { dapAn: 1, doKho: 2 } })] },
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
  const congKhai = async () => { const r = await xuLyDiem(new Request('https://noi-bo/api/noi-dung'), db, {} as never, BAY_GIO); return { s: r!.status, b: await r!.json() as { data: any } }; };
  let vp = ''; let nv = '';

  it('vật phẩm: tạo theo lược đồ (mặc định bán kính / số lượng), lịch sai -> 400, biên tập ghi được; xuất bản viên không sửa được', async () => {
    expect((await goi('xb@xa.vn', 'tai-san/vat-pham', 'POST', { ten: 'Nhang', viDo: 10.5, kinhDo: 105 })).s).toBe(403);
    expect((await goi('bt@xa.vn', 'tai-san/vat-pham', 'POST', { viDo: 10.5, kinhDo: 105 })).b.message).toMatch(/Thiếu Tên vật phẩm/);
    expect((await goi('bt@xa.vn', 'tai-san/vat-pham', 'POST', { ten: 'X', viDo: 12, kinhDo: 105 })).b.message).toMatch(/Vĩ độ/);
    expect((await goi('bt@xa.vn', 'tai-san/vat-pham', 'POST', { ten: 'X', viDo: 10.5, kinhDo: 105, batTu: '2026-12-01', tatSau: '2026-11-01' })).s).toBe(400);
    expect((await goi('bt@xa.vn', 'tai-san/vat-pham', 'POST', { ten: 'X', viDo: 10.5, kinhDo: 105, anh: 'http://x/y.png' })).b.message).toMatch(/Ảnh/);
    const t = await goi('bt@xa.vn', 'tai-san/vat-pham', 'POST', { ten: 'Nhang trầm', viDo: '10.52', kinhDo: 105.01, roiNgauNhien: true, moTa: 'Bó nhang', thuocTinh: { la: 1 } });
    expect(t.s).toBe(201);
    vp = t.b.data.ma;
    expect(vp).toMatch(/^vp-[0-9a-f]{12}$/);
    const ds = await goi('gs@xa.vn', 'tai-san');
    expect(ds.s).toBe(200);
    expect(ds.b.data.vatPham[0]).toMatchObject({ ma: vp, ten: 'Nhang trầm', viDo: 10.52, roiNgauNhien: true, banKinh: 50, soLuong: 1, hienThi: true, trangThai: 'dang-bat', dungBoi: [], thuocTinh: {} });
    expect(ds.b.data.danhHieu.map((x: any) => x.ma)).toContain('dh-nha-tham-hiem');
    expect(ds.b.data.xuatBan).toBeNull();
  });
  it('sản phẩm: loại theo danh mục, giá liên kết mục ST8 (mục không có -> 400), tọa độ đủ cặp', async () => {
    expect((await goi('bt@xa.vn', 'tai-san/san-pham', 'POST', { ten: 'Mật ong', loai: 'la' })).b.message).toMatch(/Loại/);
    expect((await goi('bt@xa.vn', 'tai-san/san-pham', 'POST', { ten: 'Mật ong', loai: 'ocop', dichVu: 'khong-co' })).b.message).toMatch(/Giá dịch vụ/);
    expect((await goi('bt@xa.vn', 'tai-san/san-pham', 'POST', { ten: 'Mật ong', loai: 'ocop', viDo: 10.5 })).b.message).toMatch(/cả vĩ độ và kinh độ/);
    expect((await goi('bt@xa.vn', 'tai-san/san-pham', 'POST', { ten: 'Mật ong', loai: 'ocop', saoOcop: 6 })).s).toBe(400);
    const t = await goi('bt@xa.vn', 'tai-san/san-pham', 'POST', { ten: 'Vé cáp treo xuống núi', loai: 'dich-vu', dichVu: 'cap-treo-xuong', noiBan: 'Ga đỉnh núi' });
    expect(t.s).toBe(201);
    expect((await goi('bt@xa.vn', 'tai-san/san-pham', 'POST', { ten: 'Mật ong rừng', loai: 'ocop', saoOcop: 4 })).s).toBe(201);
  });
  it('nhiệm vụ: bước "nhặt" phải trỏ vật phẩm có; danh hiệu phải có; xóa vật phẩm đang dùng -> 422', async () => {
    const buoc = [{ loai: 'toi-diem', viDo: 10.5, kinhDo: 105, banKinh: 20 }, { loai: 'nhat', vatPham: vp }, { loai: 'tra-loi', cauHoi: 'Chùa nào trên đỉnh?', luaChon: ['Vạn Linh', 'Phật Lớn'], dapAn: 1 }];
    expect((await goi('bt@xa.vn', 'tai-san/nhiem-vu', 'POST', { ten: 'Hành hương', buoc: [{ loai: 'nhat', vatPham: 'vp-khong' }] })).b.message).toMatch(/vật phẩm không có/);
    expect((await goi('bt@xa.vn', 'tai-san/nhiem-vu', 'POST', { ten: 'Hành hương', buoc, danhHieu: 'dh-la' })).b.message).toMatch(/Danh hiệu/);
    expect((await goi('bt@xa.vn', 'tai-san/nhiem-vu', 'POST', { ten: 'Hành hương' })).b.message).toMatch(/ít nhất một bước/);
    const t = await goi('bt@xa.vn', 'tai-san/nhiem-vu', 'POST', { ten: 'Hành hương', buoc, danhHieu: 'dh-nha-tham-hiem', batTu: '2026-11-01' });
    expect(t.s).toBe(201);
    nv = t.b.data.ma;
    const ds = (await goi('bt@xa.vn', 'tai-san')).b.data;
    expect(ds.nhiemVu[0]).toMatchObject({ ma: nv, thuongDiem: 50, thuongXp: 20, buoc: [{ loai: 'toi-diem' }, { loai: 'nhat', vatPham: vp }, { loai: 'tra-loi', dapAn: 1 }] });
    expect(ds.vatPham[0].dungBoi).toEqual(['Hành hương']);
    expect((await goi('bt@xa.vn', `tai-san/vat-pham/${vp}`, 'DELETE', {})).s).toBe(422);
  });
  it('xuất bản: xem trước; biên tập không xuất bản được; bamGoc sai -> 409; gói giữ NPC / câu hỏi, câu hỏi nhiệm vụ không lộ đáp án', async () => {
    const x = await goi('bt@xa.vn', 'tai-san/xuat-ban');
    expect(x.s).toBe(200);
    expect(x.b.data).toMatchObject({ bamGoc: 'goc', hienTai: null, phienBanMoi: 1, dem: { vatPham: 1, sanPham: 2, nhiemVu: 1 }, loi: [] });
    expect(x.b.data.so.nhiemVu).toEqual({ them: 1, bo: 0, doi: 0 });
    expect((await goi('bt@xa.vn', 'tai-san/xuat-ban', 'POST', { bamGoc: 'goc' })).s).toBe(403);
    expect((await goi('xb@xa.vn', 'tai-san/xuat-ban', 'POST', { bamGoc: 'khac' })).s).toBe(409);
    const p = await goi('xb@xa.vn', 'tai-san/xuat-ban', 'POST', { bamGoc: 'goc', ghiChu: 'Lần đầu' });
    expect(p.s).toBe(201);
    expect(p.b.data).toMatchObject({ phienBan: 1, vatPham: 1, nhiemVu: 1 });
    const c = await congKhai();
    expect(c.s).toBe(200);
    expect(c.b.data).toMatchObject({ v: 1, muoi: 'm0', cauHoi: [{ id: 'c1' }], npc: [{ id: 'npc-1' }], taiSan: { v: 1, phienBan: 1 } });
    const cau = c.b.data.taiSan.nhiemVu[0].buoc[2];
    expect(cau).toMatchObject({ id: `nv:${nv}:3`, answerHash: bamDapAn('m0', `nv:${nv}:3`, 1) });
    expect(JSON.stringify(c.b.data)).not.toMatch(/"dapAn"|bt@xa\.vn/);
    const [g] = await db.tatCa<{ dapAn: string }>('SELECT dap_an AS dapAn FROM goi_noi_dung WHERE moi_nhat = 1');
    expect(JSON.parse(g.dapAn)).toEqual({ c1: { dapAn: 1, doKho: 2 }, [`nv:${nv}:3`]: { dapAn: 1, doKho: 1 } });
    // Xuất bản lại với bamGoc cũ -> 409 (người khác đã xuất bản).
    expect((await goi('xb@xa.vn', 'tai-san/xuat-ban', 'POST', { bamGoc: 'goc' })).s).toBe(409);
    const ls = await goi('gs@xa.vn', 'tai-san/lich-su');
    expect(ls.b.data.map((r: any) => [r.phienBan, r.moiNhat])).toEqual([[1, 1], [null, 0]]);
  });
  it('ẩn vật phẩm nhiệm vụ cần -> xem trước báo lỗi chặn, POST 422; sửa nhiệm vụ rồi xuất bản phiên bản 2; sao lưu có bảng mới', async () => {
    const ds = (await goi('bt@xa.vn', 'tai-san')).b.data;
    const v = ds.vatPham[0];
    expect((await goi('bt@xa.vn', `tai-san/vat-pham/${vp}`, 'PUT', { ...v, hienThi: false })).s).toBe(200);
    const x = await goi('xb@xa.vn', 'tai-san/xuat-ban');
    expect(x.b.data.loi.join(' ')).toMatch(/Hành hương/);
    expect((await goi('xb@xa.vn', 'tai-san/xuat-ban', 'POST', { bamGoc: x.b.data.bamGoc })).s).toBe(422);
    const n = ds.nhiemVu[0];
    expect((await goi('bt@xa.vn', `tai-san/nhiem-vu/${nv}`, 'PUT', { ...n, buoc: n.buoc.filter((b: any) => b.loai !== 'nhat') })).s).toBe(200);
    expect((await goi('bt@xa.vn', `tai-san/vat-pham/${vp}`, 'DELETE', {})).s).toBe(200);
    const x2 = await goi('xb@xa.vn', 'tai-san/xuat-ban');
    expect(x2.b.data.loi).toEqual([]);
    expect(x2.b.data.so.vatPham).toEqual({ them: 0, bo: 1, doi: 0 });
    expect((await goi('chu@xa.vn', 'tai-san/xuat-ban', 'POST', { bamGoc: x2.b.data.bamGoc })).b.data.phienBan).toBe(2);
    expect((await congKhai()).b.data.taiSan.vatPham).toEqual([]);
    const sl = await taoSaoLuu(db, BAY_GIO) as { vatPhamTheGioi: Array<{ da_xoa: number }>; nhiemVu: unknown[]; sanPhamDiaPhuong: unknown[] };
    expect(sl.vatPhamTheGioi[0].da_xoa).toBe(1);
    expect(sl.nhiemVu).toHaveLength(1);
    expect(sl.sanPhamDiaPhuong).toHaveLength(2);
  });
  it('lược đồ loại vật phẩm: thêm trường tùy biến -> lưu thuộc tính; danh mục "Loại sản phẩm" đang dùng không xóa được mục', async () => {
    const goc = (await goi('chu@xa.vn', 'luoc-do')).b.data.luocDo.find((x: any) => x.loai === 'san-pham');
    const ld = goc.ld as LuocDoForm;
    const v1: LuocDoForm = { ...ld, truong: [...ld.truong, { id: 'han', khoa: 'han-dung', nhan: 'Hạn dùng', kieu: 'chu', tran: 60, nhom: 'them', rong: 1 }] };
    expect((await goi('chu@xa.vn', 'luoc-do/san-pham', 'POST', { luocDo: v1, phienBanGoc: 0 })).s).toBe(201);
    const sp = (await goi('bt@xa.vn', 'tai-san')).b.data.sanPham.find((x: any) => x.ten === 'Mật ong rừng');
    expect((await goi('bt@xa.vn', `tai-san/san-pham/${sp.ma}`, 'PUT', { ...sp, thuocTinh: { 'han-dung': '12 tháng' } })).s).toBe(200);
    expect((await goi('bt@xa.vn', 'tai-san')).b.data.sanPham.find((x: any) => x.ma === sp.ma).thuocTinh).toEqual({ 'han-dung': '12 tháng' });
    const bo = (await goi('chu@xa.vn', 'luoc-do')).b.data.danhMuc.find((b: any) => b.ma === 'loai-san-pham');
    expect((await goi('chu@xa.vn', 'danh-muc/loai-san-pham', 'PUT', { nhan: bo.nhan, muc: bo.muc.filter((x: any) => x.ma !== 'ocop'), phienBanGoc: 0 })).s).toBe(400);
  });
});
