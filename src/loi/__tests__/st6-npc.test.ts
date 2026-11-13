import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  apHanhDong, doiViTriHang, dungPhanNoiDung, goiChoiThu, gopPhanVaoGoi, hanhDongCo, hoSoHienThi, kiemCayThoai, kiemLuat, kiemNpc, kiemNpcTruoc,
  loaiNut, soPhan, suaHang, taoHang, vaiCho, type NpcNhap,
} from '../npc-studio';
import { bamDapAn, chamTam, type CauHoi, type NutThoai, type VanBanLuat } from '../noi-dung';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { xuLyDiem } from '../../../workers/api/src/diem';
import { taoSaoLuu } from '../../../workers/api/src/sao-luu';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import { themGhi } from './tro-giup/studio-ghi';
import { DUONG_DAN_THE, khopDuong } from '../dinh-tuyen-studio';

const N = (id: string, chu: string, tiep: Array<[string, string]> = [], cauHoiIds?: string[]): NutThoai => ({ id, chu, tiep: tiep.map(([nhan, den]) => ({ nhan, den })), ...(cauHoiIds ? { cauHoiIds } : {}) });
const LUAT: VanBanLuat = { id: 'nd168-d7', soHieu: '168/2024/NĐ-CP', ten: 'Nghị định xử phạt giao thông', dieuKhoan: 'Điều 7 khoản 1', trich: 'Phạt tiền ...', hieuLucTu: '2025-01-01', hieuLucDen: null, nguon: 'https://vbpl.vn/x' };
const CAU: CauHoi = { id: 'c1', chuDe: 'ttatgt', doKho: 2, cauHoi: 'Đội mũ bảo hiểm khi nào?', luaChon: ['Luôn luôn', 'Khi trời mưa'], dapAn: 0, giaiThich: 'Bắt buộc khi đi xe máy.', luatIds: [] };
const NPC = (them: Partial<NpcNhap> = {}): NpcNhap => kiemNpc({
  ten: 'Chú Tư', vai: 'huong-dan-vien', x: 10, z: -20, huong: 0,
  thoai: [N('chao', 'Chào con!', [['Hỏi đường', 'duong'], ['Đố vui', 'do']]), N('duong', 'Đi thẳng là tới chùa.'), N('do', 'Trả lời nhé.', [], ['c1'])], ...them,
});

describe('ST6 - NPC studio (lõi thuần)', () => {
  it('cây hội thoại: loại nút suy ra; trỏ hỏng, mồ côi, vòng không lối ra -> lỗi; vòng có lối ra -> cảnh báo', () => {
    expect(loaiNut(N('a', 'x', [['1', 'b']]))).toBe('noi');
    expect(loaiNut(N('a', 'x', [['1', 'b'], ['2', 'c']]))).toBe('nhanh');
    expect(loaiNut(N('a', 'x', [], ['c1']))).toBe('hoi');
    expect(loaiNut(N('a', 'x'))).toBe('ket');
    expect(kiemCayThoai(NPC().thoai, new Set(['c1']))).toEqual({ loi: [], canhBao: [] });
    expect(kiemCayThoai([]).loi[0]).toMatch(/ít nhất một nút/);
    expect(kiemCayThoai([N('a', 'x', [['đi', 'zz']])]).loi.join(' ')).toMatch(/trỏ tới nút "zz" không có/);
    expect(kiemCayThoai([N('a', 'x'), N('b', 'y')]).loi.join(' ')).toMatch(/mồ côi.*b/);
    const vong = kiemCayThoai([N('a', 'x', [['1', 'b']]), N('b', 'y', [['2', 'a']])]);
    expect(vong.loi.join(' ')).toMatch(/Vòng lặp không lối ra.*a, b/);
    const coRa = kiemCayThoai([N('a', 'x', [['lại', 'b'], ['thôi', 'c']]), N('b', 'y', [['về', 'a']]), N('c', 'bye')]);
    expect(coRa.loi).toEqual([]);
    expect(coRa.canhBao.join(' ')).toMatch(/vòng lặp/);
    expect(kiemCayThoai([N('a', 'x', [], ['khong-co'])], new Set(['c1'])).loi.join(' ')).toMatch(/câu hỏi "khong-co"/);
    expect(kiemCayThoai([N('a', 'x'), N('a', 'y')]).loi.join(' ')).toMatch(/trùng mã/);
  });
  it('kiểm NPC / luật: chuẩn hóa, tọa độ đủ cặp, góc về (-pi, pi], hồ sơ v2; luật hết hiệu lực trước có hiệu lực -> lỗi', () => {
    const n = kiemNpc({ ten: '  Chú   Tư ', vai: 'cskv', x: '1,5', z: 2, huong: Math.PI * 3, thoai: [], hoSo: { gioiTinh: 'nu' } });
    expect(n).toMatchObject({ ten: 'Chú Tư', x: 1.5, z: 2, huong: 3.142 });
    expect(n.hoSo).toMatchObject({ v: 2, gioiTinh: 'nu' });
    expect(kiemNpc({ ten: 'A', vai: 'cskv', thoai: [] })).toMatchObject({ x: null, z: null, huong: 0 });
    expect(() => kiemNpc({ ten: 'A', vai: 'cskv', x: 1, thoai: [] })).toThrow(/cả x và z/);
    expect(() => kiemNpc({ ten: 'A', vai: 'vua', thoai: [] })).toThrow(/Vai/);
    expect(() => kiemNpc({ ten: '', vai: 'cskv', thoai: [] })).toThrow(/tên/);
    expect(kiemLuat(LUAT)).toEqual(LUAT);
    expect(() => kiemLuat({ ...LUAT, hieuLucDen: '2024-01-01' })).toThrow(/hết hiệu lực/);
    expect(() => kiemLuat({ ...LUAT, nguon: 'javascript:x' })).toThrow(/http/);
    expect(() => kiemLuat({ ...LUAT, id: 'Có Dấu' })).toThrow(/Mã văn bản/);
    // Công an mặc sắc phục; gói cũ không hồ sơ -> sinh tất định theo mã.
    expect(hoSoHienThi({ id: 'npc-1', vai: 'csgt', hoSo: n.hoSo }).trangPhuc).toBe('cskv');
    expect(hoSoHienThi({ id: 'npc-1', vai: 'nguoi-dan' })).toEqual(hoSoHienThi({ id: 'npc-1', vai: 'nguoi-dan' }));
  });
  it('quy trình: không tự duyệt; gắn luật phải thẩm định; xuất bản chụp bản chạy; sửa bản chạy -> nháp mới, bản chạy giữ; gỡ', () => {
    const luat = new Map([[LUAT.id, LUAT]]);
    let h = taoHang({ ...NPC(), luatIds: [LUAT.id] }, 'bt@x', '2026-11-13');
    const ap = (hd: Parameters<typeof apHanhDong>[1], email: string, vai: string[]) => { const r = apHanhDong(h, hd, { email, vaiTro: vai }, luat, '2026-11-13'); if (!r.ok) throw new Error(r.loi); h = r.h; };
    ap('gui', 'bt@x', ['bien-tap']);
    expect(apHanhDong(h, 'duyet', { email: 'bt@x', vaiTro: ['bien-tap'] }, luat, '2026-11-13')).toMatchObject({ ok: false, loi: expect.stringMatching(/không tự duyệt/) });
    ap('duyet', 'bt2@x', ['bien-tap']);
    expect(h.trangThai).toBe('cho-tham-dinh');
    expect(apHanhDong(h, 'tham-dinh', { email: 'bt2@x', vaiTro: ['bien-tap'] }, luat, '2026-11-13')).toMatchObject({ ok: false });
    ap('tham-dinh', 'td@x', ['tham-dinh']);
    // Văn bản hết hiệu lực vào ngày xuất bản -> chặn.
    expect(apHanhDong(h, 'xuat-ban', { email: 'xb@x', vaiTro: ['xuat-ban'] }, new Map([[LUAT.id, { ...LUAT, hieuLucDen: '2026-01-01' }]]), '2026-11-13')).toMatchObject({ ok: false, loi: expect.stringMatching(/không có hiệu lực/) });
    expect(vaiCho('xuat-ban', ['giam-sat', 'xuat-ban'])).toBe('xuat-ban');
    ap('xuat-ban', 'xb@x', ['giam-sat', 'xuat-ban']);
    expect(h.trangThai).toBe('xuat-ban');
    expect(h.banXuatBan?.ten).toBe('Chú Tư');
    expect(hanhDongCo(h, ['xuat-ban'])).toEqual(['go']);
    h = suaHang(h, { ...h.noiDung, ten: 'Chú Năm' }, 'bt@x', '2026-11-14');
    expect(h).toMatchObject({ trangThai: 'soan', phienBan: 2, nguoiDuyet: null, phienBanXuatBan: 1 });
    expect(h.banXuatBan?.ten).toBe('Chú Tư');
    expect(hanhDongCo(h, ['bien-tap', 'xuat-ban'])).toEqual(['gui', 'go']);
    h = doiViTriHang(h, { x: 5, z: 6, huong: 1 }, 'bt@x', '2026-11-14');
    expect([h.noiDung.x, h.banXuatBan?.x, h.trangThai]).toEqual([5, 5, 'soan']);
    expect(apHanhDong(h, 'go', { email: 'bt@x', vaiTro: ['bien-tap'] }, luat, '2026-11-14')).toMatchObject({ ok: false });
    ap('go', 'xb@x', ['xuat-ban']);
    expect([h.banXuatBan, h.trangThai]).toEqual([null, 'soan']);
    expect(h.lichSu.map((x) => x.hanhDong)).toEqual(['tao', 'gui', 'duyet', 'tham-dinh', 'xuat-ban', 'sua', 'doi-vi-tri', 'go']);
  });
  it('trước gửi / xuất bản NPC: cây lỗi chặn; chưa vị trí / câu hỏi chưa chạy chặn xuất bản', () => {
    const co = new Set(['c1']);
    expect(kiemNpcTruoc('gui', NPC(), co, new Set(), new Set())).toBeNull();
    expect(kiemNpcTruoc('gui', NPC({ thoai: [N('a', 'x', [['1', 'zz']])] }), co, new Set(), new Set())).toMatch(/Cây hội thoại còn lỗi/);
    expect(kiemNpcTruoc('xuat-ban', NPC({ x: null, z: null }), co, co, new Set())).toMatch(/chưa có vị trí/);
    expect(kiemNpcTruoc('xuat-ban', NPC(), co, new Set(), new Set())).toMatch(/chưa xuất bản.*c1/);
    expect(kiemNpcTruoc('xuat-ban', NPC(), co, co, new Set())).toBeNull();
    expect(kiemNpcTruoc('gui', NPC({ luatIds: ['nd-x'] }), co, co, new Set())).toMatch(/nd-x/);
  });
  it('gói: chỉ bản chạy, câu hỏi chỉ answerHash, chỉ luật được trỏ; gộp giữ taiSan + đáp án nv:*; chơi thử chấm được', () => {
    const kq = dungPhanNoiDung([{ ...CAU, luatIds: [LUAT.id] }], [{ ...NPC(), id: 'npc-1' }, { ...NPC({ x: null, z: null }), id: 'npc-2' }], [LUAT, { ...LUAT, id: 'khac' }], 'm0', '2026-11-13');
    expect(kq.phan.npc.map((n) => n.id)).toEqual(['npc-1']);
    expect(kq.canhBao.join(' ')).toMatch(/chưa có vị trí/);
    expect(kq.phan.cauHoi[0]).toMatchObject({ id: 'c1', answerHash: bamDapAn('m0', 'c1', 0) });
    expect(JSON.stringify(kq.phan)).not.toMatch(/"dapAn"/);
    expect(kq.phan.luat.map((l) => l.id)).toEqual([LUAT.id]);
    expect(kq.dapAn).toEqual({ c1: { dapAn: 0, doKho: 2 } });
    const cu = { noiDung: JSON.stringify({ v: 1, muoi: 'm0', ngay: 'x', cauHoi: [], npc: [], luat: [], taiSan: { v: 1, phienBan: 3 } }), dapAn: JSON.stringify({ 'nv:a:1': { dapAn: 1, doKho: 1 }, cu: { dapAn: 0, doKho: 1 } }) };
    const g = gopPhanVaoGoi(cu, kq.phan, kq.dapAn, 'm0', '2026-11-13');
    expect(JSON.parse(g.noiDung)).toMatchObject({ muoi: 'm0', taiSan: { phienBan: 3 }, npc: [{ id: 'npc-1', huong: 0 }] });
    expect(JSON.parse(g.dapAn)).toEqual({ c1: { dapAn: 0, doKho: 2 }, 'nv:a:1': { dapAn: 1, doKho: 1 } });
    expect(soPhan(cu.noiDung, kq.phan)).toEqual({ cauHoi: { them: 1, bo: 0, doi: 0 }, npc: { them: 1, bo: 0, doi: 0 }, luat: { them: 1, bo: 0, doi: 0 } });
    // NPC có câu hỏi chưa chạy: bỏ câu khỏi nút + cảnh báo.
    expect(dungPhanNoiDung([], [{ ...NPC(), id: 'npc-1' }], [], 'm', 'd').phan.npc[0].thoai[2].cauHoiIds).toBeUndefined();
    const thu = goiChoiThu({ ...NPC(), id: 'npc-1' }, [CAU, { ...CAU, id: 'c9' }], []);
    expect(thu.goi.cauHoi.map((c) => c.id)).toEqual(['c1']);
    expect(chamTam(thu.goi, thu.goi.cauHoi[0], 0)).toBe(true);
  });
  it('đường dẫn studio /noi-dung/* có trong _routes.json; migration 0029 có mã băm', () => {
    expect(khopDuong('/noi-dung/npc')).toEqual({ ma: 'noi-dung', con: 'npc' });
    expect(khopDuong('/noi-dung/cho-duyet')).toEqual({ ma: 'noi-dung', con: 'cho-duyet' });
    const r = JSON.parse(readFileSync('studio-pages/_routes.json', 'utf8')) as { include: string[] };
    for (const d of DUONG_DAN_THE) expect(r.include).toContain(d);
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toMatch(/^[0-9a-f]{64} {2}0029_npc_cau_hoi_luat\.sql$/m);
  });
});

const NHOM = 'tsudev.cloudflareaccess.com'; const AUD = 'aud-st6';
const BAY_GIO = Date.UTC(2026, 10, 13, 8); const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | Uint8Array | string): string => { const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b); return btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
describe.skipIf(!coPython())('ST6 - tuyến NPC / câu hỏi / luật trên SQLite thật (đủ migration 0029)', { timeout: 240_000 }, () => {
  let khoa: CryptoKeyPair; let layKhoa: LayKhoa; let db: ReturnType<typeof taoCsdlThat>;
  const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn' };
  beforeAll(async () => {
    khoa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
    layKhoa = async () => ({ keys: [jwk] }); xoaBoDemKhoa(); db = taoCsdlThat();
    await db.chayLo([
      ...[['bt@xa.vn', 'bien-tap'], ['bt2@xa.vn', 'bien-tap'], ['td@xa.vn', 'tham-dinh'], ['xb@xa.vn', 'xuat-ban'], ['gs@xa.vn', 'giam-sat']].map(([e, v]) => ({ sql: 'INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES (?1, ?2, \'chu@xa.vn\')', thamSo: [e, v] })),
      // Gói có sẵn phần tài sản ST9 - xuất bản NPC phải giữ.
      { sql: "INSERT INTO goi_noi_dung (bam, noi_dung, dap_an, nguoi, moi_nhat) VALUES ('goc', ?1, ?2, 'a@b.c', 1)", thamSo: [JSON.stringify({ v: 1, muoi: 'm0', ngay: '2026-10-01', cauHoi: [], npc: [], luat: [], taiSan: { v: 1, phienBan: 2 } }), JSON.stringify({ 'nv:x:1': { dapAn: 1, doKho: 1 } })] },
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
  const congKhai = async () => { const r = await xuLyDiem(new Request('https://noi-bo/api/noi-dung'), db, {} as never, BAY_GIO); return (await r!.json() as { data: any }).data; };
  const hd = (email: string, loai: string, id: string, hanhDong: string) => goi(email, `noi-dung/${loai}/${id}/hanh-dong`, 'POST', { hanhDong });
  let npc = '';

  it('luật: chỉ thẩm định / quản trị sửa; câu hỏi: tạo, CSV (lỗi theo dòng), mã trùng 409', async () => {
    expect((await goi('bt@xa.vn', 'noi-dung/luat', 'POST', LUAT)).s).toBe(403);
    expect((await goi('td@xa.vn', 'noi-dung/luat', 'POST', LUAT)).s).toBe(201);
    expect((await goi('td@xa.vn', 'noi-dung/luat', 'POST', LUAT)).s).toBe(409);
    expect((await goi('td@xa.vn', 'noi-dung/cau-hoi', 'POST', CAU)).s).toBe(403);
    const c = await goi('bt@xa.vn', 'noi-dung/cau-hoi', 'POST', { ...CAU, luatIds: [LUAT.id] });
    expect(c.s).toBe(201);
    expect((await goi('bt@xa.vn', 'noi-dung/cau-hoi', 'POST', CAU)).s).toBe(409);
    const csv = 'ma,chu_de,do_kho,cau_hoi,a,b,c,d,dap_an,giai_thich,luat\nc2,antt,1,Gọi số nào khi cần công an?,113,114,,,A,Số khẩn cấp công an.,\nsai,xx,9,?,a,,,,Z,,';
    const n = await goi('bt@xa.vn', 'noi-dung/cau-hoi/nhap-csv', 'POST', { csv });
    expect(n.b.data).toMatchObject({ them: 1, sua: 0, loi: [{ dong: 3 }] });
    // Nhập lại y hệt: không đổi gì.
    expect((await goi('bt@xa.vn', 'noi-dung/cau-hoi/nhap-csv', 'POST', { csv })).b.data).toMatchObject({ them: 0, sua: 0 });
    const ds = (await goi('gs@xa.vn', 'noi-dung')).b.data;
    expect(ds.cauHoi.map((x: any) => [x.id, x.trangThai]).sort()).toEqual([['c1', 'soan'], ['c2', 'soan']]);
    expect(ds.luat.map((x: any) => x.id)).toEqual([LUAT.id]);
  });
  it('NPC: tạo; cây lỗi chặn gửi; xuất bản cần câu hỏi đã chạy + vị trí; gói giữ taiSan, không lộ đáp án', async () => {
    const r = await goi('bt@xa.vn', 'noi-dung/npc', 'POST', { ...NPC({ x: null, z: null }), thoai: [N('a', 'Chào', [['x', 'zz']])] });
    expect(r.s).toBe(201);
    npc = r.b.data.id;
    expect(npc).toMatch(/^npc-[0-9a-f]{12}$/);
    expect((await hd('bt@xa.vn', 'npc', npc, 'gui')).s).toBe(422);
    expect((await goi('bt@xa.vn', `noi-dung/npc/${npc}`, 'PUT', NPC())).s).toBe(200);
    // PUT không gửi tọa độ -> giữ (chưa đặt).
    expect((await goi('bt@xa.vn', 'noi-dung')).b.data.npc[0].noiDung.x).toBeNull();
    expect((await hd('bt@xa.vn', 'npc', npc, 'gui')).s).toBe(200);
    expect((await hd('bt@xa.vn', 'npc', npc, 'duyet')).s).toBe(422); // tự duyệt
    expect((await hd('bt2@xa.vn', 'npc', npc, 'duyet')).b.data.trangThai).toBe('da-duyet');
    expect((await hd('xb@xa.vn', 'npc', npc, 'xuat-ban')).b.message).toMatch(/chưa có vị trí/);
    expect((await goi('bt@xa.vn', `noi-dung/npc/${npc}/vi-tri`, 'PUT', { x: 12.345, z: -7, huong: 1.5 })).b.data).toMatchObject({ x: 12.35, z: -7, dangChay: false });
    expect((await hd('xb@xa.vn', 'npc', npc, 'xuat-ban')).b.message).toMatch(/Câu hỏi chưa xuất bản.*c1/);
    // Câu c1 gắn luật -> phải thẩm định.
    expect((await hd('bt@xa.vn', 'cau-hoi', 'c1', 'gui')).s).toBe(200);
    expect((await hd('bt2@xa.vn', 'cau-hoi', 'c1', 'duyet')).b.data.trangThai).toBe('cho-tham-dinh');
    expect((await hd('bt2@xa.vn', 'cau-hoi', 'c1', 'tham-dinh')).s).toBe(403);
    expect((await hd('td@xa.vn', 'cau-hoi', 'c1', 'tham-dinh')).b.data.trangThai).toBe('da-duyet');
    const xc = await hd('xb@xa.vn', 'cau-hoi', 'c1', 'xuat-ban');
    expect(xc.b.data).toMatchObject({ trangThai: 'xuat-ban', goi: { tom: { cauHoi: 1, npc: 0, luat: 1 } } });
    const x = await hd('xb@xa.vn', 'npc', npc, 'xuat-ban');
    expect(x.s).toBe(200);
    const g = await congKhai();
    expect(g).toMatchObject({ v: 1, muoi: 'm0', taiSan: { phienBan: 2 }, npc: [{ id: npc, ten: 'Chú Tư', x: 12.35, z: -7, huong: 1.5 }], cauHoi: [{ id: 'c1', answerHash: bamDapAn('m0', 'c1', 0) }], luat: [{ id: LUAT.id }] });
    expect(g.npc[0].hoSo).toMatchObject({ v: 2 });
    expect(JSON.stringify(g)).not.toMatch(/"dapAn"|xa\.vn/);
    const [d] = await db.tatCa<{ dapAn: string }>('SELECT dap_an AS dapAn FROM goi_noi_dung WHERE moi_nhat = 1');
    expect(JSON.parse(d.dapAn)).toEqual({ c1: { dapAn: 0, doKho: 2 }, 'nv:x:1': { dapAn: 1, doKho: 1 } });
  });
  it('sửa NPC đang chạy -> nháp mới, gói giữ bản cũ; gỡ câu hỏi NPC đang dùng -> 422; xóa bản đang chạy -> 422; dời + xuất bản lại gói', async () => {
    expect((await goi('bt@xa.vn', `noi-dung/npc/${npc}`, 'PUT', { ...NPC(), ten: 'Chú Năm' })).b.data).toMatchObject({ trangThai: 'soan', phienBan: 2 });
    expect((await congKhai()).npc[0].ten).toBe('Chú Tư');
    expect((await hd('xb@xa.vn', 'cau-hoi', 'c1', 'go')).b.message).toMatch(/NPC đang chạy dùng/);
    expect((await goi('bt@xa.vn', `noi-dung/npc/${npc}`, 'DELETE', {})).s).toBe(422);
    expect((await goi('td@xa.vn', `noi-dung/luat/${LUAT.id}`, 'DELETE', {})).s).toBe(422);
    expect((await goi('bt@xa.vn', `noi-dung/npc/${npc}/vi-tri`, 'PUT', { x: 1, z: 2, huong: 0 })).b.data.dangChay).toBe(true);
    const xt = await goi('gs@xa.vn', 'noi-dung/xuat-ban');
    expect(xt.b.data.so.npc).toEqual({ them: 0, bo: 0, doi: 1 });
    expect((await goi('bt@xa.vn', 'noi-dung/xuat-ban', 'POST', {})).s).toBe(403);
    expect((await goi('xb@xa.vn', 'noi-dung/xuat-ban', 'POST', { ghiChu: 'dời NPC' })).s).toBe(201);
    expect((await congKhai()).npc[0]).toMatchObject({ ten: 'Chú Tư', x: 1, z: 2 });
    // Gỡ NPC (bản nháp vẫn còn) -> gói không còn NPC; sau đó gỡ được câu hỏi.
    const go = await hd('xb@xa.vn', 'npc', npc, 'go');
    expect(go.b.data).toMatchObject({ trangThai: 'soan', goi: { tom: { npc: 0 } } });
    expect((await congKhai()).npc).toEqual([]);
    expect((await hd('xb@xa.vn', 'cau-hoi', 'c1', 'go')).b.data.trangThai).toBe('luu-tru');
    expect((await congKhai()).taiSan).toMatchObject({ phienBan: 2 });
    const sl = await taoSaoLuu(db, BAY_GIO);
    expect((sl.npc as unknown[]).length).toBe(1);
    expect((sl.vanBanLuat as unknown[]).length).toBe(1);
  });
});
