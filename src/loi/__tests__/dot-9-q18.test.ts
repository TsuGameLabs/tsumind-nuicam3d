import { beforeAll, describe, expect, it } from 'vitest';
import { laVongPhamVi, ngoaiPhamVi, soSanhPhienBan } from '../phien-ban';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { saoLuuHangNgay, GIU_SAO_LUU } from '../../../workers/api/src/sao-luu';
import type { KhoTep } from '../../../workers/api/src/tep';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import type { ThaoTac } from '../the-gioi-patch';
import { themGhi } from './tro-giup/studio-ghi';

const T = (id: string, x: number, z: number, co = 1): ThaoTac => ({ loai: 'them', id, mo: 'xoai', x, z, xoay: 0, co });
const patch = (ds: ThaoTac[]) => ({ v: 1, o: { '0_0': ds } });

describe('Đợt 9 Q18 - so sánh phiên bản + phạm vi (thuần)', () => {
  it('thêm / xóa / sửa theo mã, kèm trước / sau; giống hệt (khác thứ tự khóa) không tính sửa', () => {
    const a = [T('them-1', 0, 0), T('them-2', 5, 5)];
    const b = [{ co: 1, xoay: 0, z: 0, x: 0, mo: 'xoai', id: 'them-1', loai: 'them' } as ThaoTac, T('them-3', 9, 9), T('them-2', 5, 5, 2)];
    const d = soSanhPhienBan(a, b);
    expect(d.map((x) => `${x.kieu}:${x.ma}`).sort()).toEqual(['sua:them-2', 'them:them-3']);
    expect(soSanhPhienBan(b, a).map((x) => x.kieu).sort()).toEqual(['sua', 'xoa']);
    expect(d.find((x) => x.ma === 'them-2')!.truoc).toContain('"co":1');
  });
  it('ngoài phạm vi: thay đổi có tâm ngoài đa giác; thay đổi trong đa giác thì không', () => {
    const vong: Array<[number, number]> = [[-10, -10], [10, -10], [10, 10], [-10, 10]];
    expect(ngoaiPhamVi([], [T('them-1', 0, 0), T('them-2', 50, 0)], vong)).toEqual(['them-2']);
    expect(ngoaiPhamVi([T('them-9', 80, 80)], [], vong)).toEqual(['them-9']);
    expect(laVongPhamVi(vong)).toBe(true);
    expect(laVongPhamVi([[0, 0], [1, 1]])).toBe(false);
  });
});

describe('Đợt 9 Q18 - sao lưu hằng ngày', () => {
  it('một bản / ngày, giữ 30 bản mới nhất', async () => {
    const ds = new Map<string, Uint8Array>();
    const kho: KhoTep = { put: async (k, v) => { ds.set(k, new Uint8Array(v as ArrayBuffer)); }, get: async (k) => (ds.has(k) ? { body: new Blob([ds.get(k)!]).stream() } : null), list: async ({ prefix }) => ({ objects: [...ds.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, size: ds.get(key)!.length })) }), delete: async (k) => { ds.delete(k); } };
    for (let i = 1; i <= 32; i += 1) ds.set(`sao-luu/2026-09-${String(i).padStart(2, '0')}.json`, new Uint8Array(2));
    const db = { tatCa: async () => [], chayLo: async () => undefined } as never;
    const k = await saoLuuHangNgay(db, kho, Date.UTC(2026, 9, 20, 3));
    expect(k).toBe('sao-luu/2026-10-20.json');
    expect(await saoLuuHangNgay(db, kho, Date.UTC(2026, 9, 20, 9))).toBeNull();
    expect([...ds.keys()].filter((x) => x.startsWith('sao-luu/'))).toHaveLength(GIU_SAO_LUU);
    expect(ds.has('sao-luu/2026-09-01.json')).toBe(false);
    expect(JSON.parse(new TextDecoder().decode(ds.get(k!)))).toMatchObject({ nguon: 'sao-luu-hang-ngay', theGioi: null });
  });
});

const NHOM = 'xanuicam.cloudflareaccess.com'; const AUD = 'aud-q18';
const BAY_GIO = Date.UTC(2026, 9, 20, 8); const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | Uint8Array | string): string => { const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b); return btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
describe.skipIf(!coPython())('Đợt 9 Q18 - tuyến studio trên SQLite thật (đủ migration 0014)', { timeout: 120_000 }, () => {
  let khoa: CryptoKeyPair; let layKhoa: LayKhoa; let db: ReturnType<typeof taoCsdlThat>;
  const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn' };
  beforeAll(async () => {
    khoa = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    const jwk = { ...(await crypto.subtle.exportKey('jwk', khoa.publicKey)), kid: 'k1' };
    layKhoa = async () => ({ keys: [jwk] }); xoaBoDemKhoa(); db = taoCsdlThat();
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
  it('R4 (22/10/2026): ngoài xã chỉ sửa nhẹ - mô hình ngoài xã bị chặn, sửa độ cao ngoài xã (trong vành) được (gửi duyệt - cùng luật xuất bản)', async () => {
    const ngoai = await goi('chu@xa.vn', 'gui-duyet', 'POST', { patch: patch([T('m-ngoai', 11000, 1000)]), ghiChu: 'R4 ngoai' });
    expect(ngoai.s).toBe(400);
    expect(ngoai.b.message).toMatch(/Ngoài xã Núi Cấm/);
    const dc = { loai: 'do-cao', id: 'dc-ngoai', x: 11000, z: 1000, banKinh: 80, doi: 4 } as unknown as ThaoTac;
    expect((await goi('chu@xa.vn', 'gui-duyet', 'POST', { patch: patch([dc]), ghiChu: 'R4 do cao' })).s).toBeLessThan(300);
    expect((await goi('chu@xa.vn', 'gui-duyet', 'POST', { patch: patch([dc, T('m-xa', 99000, 0)]), ghiChu: 'R4 ngoai vanh' })).s).toBe(400);
  });
  it('xuất bản đánh số + nhật ký từng đối tượng; khôi phục chỉ quản trị; vai trò Người xem', async () => {
    const a = await goi('chu@xa.vn', 'the-gioi', 'POST', { patch: patch([T('them-1', 0, 0)]), ghiChu: 'Lần 1' });
    expect(a.s).toBe(201); expect(a.b.data.so).toBe(1);
    const b = await goi('chu@xa.vn', 'the-gioi', 'POST', { patch: patch([T('them-1', 0, 0, 2), T('them-2', 3, 3)]), ghiChu: 'Lần 2', goc: a.b.data.bam });
    expect(b.b.data.so).toBe(2);
    const nk = await goi('chu@xa.vn', 'nhat-ky-doi-tuong?ma=them-1');
    expect(nk.b.data.map((x: any) => `${x.so}:${x.kieu}`)).toEqual(['2:sua', '1:them']);
    expect(nk.b.data[0].truoc).toContain('"co":1');
    expect((await goi('chu@xa.vn', 'nguoi-dung/xem@xa.vn', 'PUT', { vaiTro: ['nguoi-xem'] })).s).toBe(200);
    expect((await goi('xem@xa.vn', 'the-gioi')).b.data.map((x: any) => x.so)).toEqual([2, 1]);
    expect((await goi('xem@xa.vn', 'the-gioi', 'POST', { patch: patch([]), ghiChu: 'x' })).s).toBe(403);
    await goi('chu@xa.vn', 'nguoi-dung/xb@xa.vn', 'PUT', { vaiTro: ['xuat-ban'] });
    expect((await goi('xb@xa.vn', `the-gioi/${a.b.data.bam}/moi-nhat`, 'POST', {})).s).toBe(403);
    expect((await goi('chu@xa.vn', `the-gioi/${a.b.data.bam}/moi-nhat`, 'POST', {})).s).toBe(200);
  });
  it('phạm vi: biên tập viên bị chặn gửi duyệt thay đổi ngoài khu vực; nhật ký: chỉ của mình', async () => {
    await goi('chu@xa.vn', 'nguoi-dung/bt@xa.vn', 'PUT', { vaiTro: ['bien-tap'] });
    expect((await goi('chu@xa.vn', 'pham-vi/bt@xa.vn', 'PUT', { vong: [[-10, -10], [10, -10], [10, 10], [-10, 10]], ghiChu: 'Ấp 1' })).s).toBe(200);
    expect((await goi('bt@xa.vn', 'toi')).b.data.phamVi).toHaveLength(4);
    const dang = (await goi('chu@xa.vn', 'the-gioi')).b.data.find((x: any) => x.moiNhat);
    const g = (await goi('chu@xa.vn', `the-gioi/${dang.bam}`)).b.data.patch;
    const ds = Object.values(g.o).flat() as ThaoTac[];
    const xa = await goi('bt@xa.vn', 'gui-duyet', 'POST', { patch: patch([...ds, T('them-50', 500, 500)]), ghiChu: 'xa' });
    expect(xa.s).toBe(403); expect(xa.b.message).toMatch(/NGOÀI khu vực/);
    expect((await goi('bt@xa.vn', 'gui-duyet', 'POST', { patch: patch([...ds, T('them-51', 1, 1)]), ghiChu: 'gần' })).s).toBe(201);
    const nk = (await goi('bt@xa.vn', 'nhat-ky')).b.data;
    expect(nk.every((x: any) => x.nguoi === 'bt@xa.vn')).toBe(true);
    expect(nk.length).toBeGreaterThan(0);
  });
  it('hiện diện: thấy người khác đang chọn gì (khóa mềm)', async () => {
    await goi('chu@xa.vn', 'hien-dien', 'POST', { dangChon: 'them-1', x: 1, z: 2 });
    const r = await goi('bt@xa.vn', 'hien-dien', 'POST', { dangChon: null });
    expect(r.b.data).toEqual([{ email: 'chu@xa.vn', dangChon: 'them-1', x: 1, z: 2 }]);
  });
});
