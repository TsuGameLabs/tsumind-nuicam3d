import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { canhBaoNhap, docTaiNguyenVao, doanDonVi, khoangLod, laMaTn, nhomCuaMau, soLanDung } from '../thu-vien';
import { khoaHopLe, laGlb, luuMoHinh, luuAnhXem, phucVuTep, type KhoTep } from '../../../workers/api/src/tep';
import { xoaBoDemKhoa, type LayKhoa } from '../../../workers/api/src/access';
import { xuLyStudio, type MoiTruongStudio } from '../../../workers/api/src/studio';
import { xuLy } from '../../../workers/api/src/xu-ly';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';
import { themGhi } from './tro-giup/studio-ghi';

const glb = (n = 64): Uint8Array => {
  const b = new Uint8Array(n); const v = new DataView(b.buffer);
  v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, n, true); v.setUint32(12, n - 20, true); v.setUint32(16, 0x4e4f534a, true);
  return b;
};
const webp = () => { const b = new Uint8Array(40); b.set([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]); return b; };
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const khoGia = (): KhoTep & { ds: Map<string, Uint8Array> } => {
  const ds = new Map<string, Uint8Array>();
  return { ds, put: async (k, v) => { ds.set(k, new Uint8Array(v as ArrayBuffer)); }, get: async (k) => (ds.has(k) ? { body: new Blob([ds.get(k)!]).stream(), httpMetadata: { contentType: 'model/gltf-binary' } } : null) };
};

describe('Đợt 9 Q12 - lõi thư viện tài nguyên', () => {
  it('nhóm mẫu dựng sẵn theo tên tệp', () => {
    expect(nhomCuaMau('nha-cap-4')).toBe('nha');
    expect(nhomCuaMau('tru-so')).toBe('cong-trinh');
    expect(nhomCuaMau('xoai')).toBe('thuc-vat');
    expect(nhomCuaMau('xe-tai')).toBe('phuong-tien');
    expect(nhomCuaMau('ghe-da')).toBe('tien-ich');
  });
  it('kiểm dữ liệu sửa: tên, nhóm, thẻ (thường hóa, bỏ trùng, tối đa 12), tỉ lệ kẹp', () => {
    expect(docTaiNguyenVao({ ten: ' Cổng tre ', nhom: 'hang-rao', the: ['Tre', 'tre', ' ', 'x'.repeat(40), 'cổng'], tiLe: 500 })).toEqual({ ten: 'Cổng tre', nhom: 'hang-rao', the: ['tre', 'cổng'], tiLe: 100 });
    expect(() => docTaiNguyenVao({ ten: '', nhom: 'nha' })).toThrow();
    expect(() => docTaiNguyenVao({ ten: 'a', nhom: 'la' })).toThrow();
    expect(laMaTn('tn-abc123def456')).toBe(true);
    expect(laMaTn('xoai')).toBe(false);
  });
  it('đoán đơn vị, cảnh báo nhập, khoảng LOD, số lần dùng', () => {
    expect(doanDonVi(12)).toBe('m');
    expect(doanDonVi(1200)).toBe('cm');
    expect(doanDonVi(12000)).toBe('mm');
    const cb = canhBaoNhap({ tamGiacTruoc: 90000, tamGiacSau: [60000, 24000, 7000], coTruoc: 1, coSau: 9 * 1024 * 1024 }, [300, 10, 10]);
    expect(cb).toHaveLength(3);
    expect(canhBaoNhap({ tamGiacTruoc: 1000, tamGiacSau: [1000, 400, 120], coTruoc: 1, coSau: 1000 }, [5, 3, 4])).toEqual([]);
    const [a, b, c] = khoangLod(1);
    expect(a).toBe(0); expect(b).toBeGreaterThanOrEqual(25); expect(c).toBeGreaterThan(b);
    expect(soLanDung([{ loai: 'them', mo: 'tn-aaaaaaaa' } as never, { loai: 'them', mo: 'xoai' } as never, { loai: 'vung' }], 'tn-aaaaaaaa')).toBe(1);
  });
});

describe('Đợt 9 Q12 - kho tệp mô hình (R2)', () => {
  it('chỉ nhận GLB thật (đầu glTF, phiên bản 2, độ dài khớp, khối JSON), khóa theo mã băm, phục vụ lại được', async () => {
    expect(laGlb(glb())).toBe(true);
    const sai = glb(); sai[8] = 1;
    expect(laGlb(sai)).toBe(false);
    expect(laGlb(webp())).toBe(false);
    const kho = khoGia();
    const r = await luuMoHinh(kho, b64(glb()));
    expect(r.khoa).toMatch(/^mo-hinh\/[0-9a-f]{64}\.glb$/);
    expect(khoaHopLe(r.khoa)).toBe(true);
    await expect(luuMoHinh(kho, b64(webp()))).rejects.toThrow(/GLB/);
    const a = await luuAnhXem(kho, b64(webp()));
    expect(a).toMatch(/^anh\/[0-9a-f]{64}\.webp$/);
    const res = await phucVuTep(new Request(`https://x/api/tep/${r.khoa}`), kho);
    expect(res?.status).toBe(200);
    expect(khoaHopLe('mo-hinh/../x.glb')).toBe(false);
  });
  it('Pages Function của trò chơi + studio chuyển đúng tuyến tệp mô hình / ảnh / danh mục (không mở proxy chung)', () => {
    const f = readFileSync('functions/api/[[path]].js', 'utf8');
    expect(f).toContain('/^tep\\/mo-hinh\\/[0-9a-f]{64}\\.glb$/');
    expect(f).toContain("duong === 'tai-nguyen'");
    const st = readFileSync('studio-pages/functions/api/[[path]].js', 'utf8');
    expect(st).toContain("duong === 'tai-nguyen'");
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0012_tai_nguyen.sql');
  });
});

// Tuyến studio trên SQLite thật (đủ migration). Mỗi câu SQL là một tiến trình python3 - trần 60 giây.
const NHOM = 'xanuicam.cloudflareaccess.com';
const AUD = 'aud-studio-thu';
const BAY_GIO = Date.UTC(2026, 9, 20, 8);
const giay = Math.floor(BAY_GIO / 1000);
const b64url = (b: ArrayBuffer | Uint8Array | string): string => {
  const u = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b);
  return btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
describe.skipIf(!coPython())('Đợt 9 Q12 - tuyến /api/studio/tai-nguyen + /api/tai-nguyen', { timeout: 60_000 }, () => {
  let khoa: CryptoKeyPair; let layKhoa: LayKhoa; let db: ReturnType<typeof taoCsdlThat>;
  const kho = khoGia();
  const ENV: MoiTruongStudio = { ACCESS_TEAM_DOMAIN: NHOM, ACCESS_AUD: AUD, STUDIO_CHU: 'chu@xa.vn', TEP: kho };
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
  it('tạo -> sửa -> phiên bản mới -> danh mục công khai -> ẩn (không còn công khai)', async () => {
    const tao = await goi('tai-nguyen', 'POST', { ten: 'Cổng tre', nhom: 'hang-rao', the: ['tre'], tiLe: 1, tep: b64(glb()), anh: b64(webp()), tamGiac: 1200, nguon: 'cong.fbx' });
    expect(tao.s).toBe(201);
    const ma = tao.b.data.ma as string;
    expect(laMaTn(ma)).toBe(true);
    expect((await goi('tai-nguyen', 'POST', { ten: 'X', nhom: 'nha', tep: b64(webp()) })).s).toBe(400);
    expect((await goi(`tai-nguyen/${ma}`, 'PUT', { ten: 'Cổng tre lớn', nhom: 'hang-rao', the: ['tre', 'cổng'], tiLe: 1.5 })).s).toBe(200);
    const pb = await goi(`tai-nguyen/${ma}/phien-ban`, 'POST', { tep: b64(glb(80)), tamGiac: 900 });
    expect(pb.b.data.phienBan).toBe(2);
    const ds = (await goi('tai-nguyen')).b.data as Array<Record<string, unknown>>;
    expect(ds[0]).toMatchObject({ ma, ten: 'Cổng tre lớn', the: ['tre', 'cổng'], tiLe: 1.5, phienBan: 2, tamGiac: 900, an: 0 });
    const cong = await (await xuLy(new Request('https://noi-bo/api/tai-nguyen'), db)).json() as { data: Array<Record<string, unknown>> };
    expect(cong.data.map((x) => x.ma)).toEqual([ma]);
    expect(cong.data[0].nguoi).toBeUndefined();
    expect((await goi(`tai-nguyen/${ma}`, 'DELETE', {})).s).toBe(200);
    const cong2 = await (await xuLy(new Request('https://noi-bo/api/tai-nguyen'), db)).json() as { data: unknown[] };
    expect(cong2.data).toEqual([]);
    expect((await goi(`tai-nguyen/${ma}/hien`, 'POST', {})).b.data.an).toBe(false);
  });
});

describe('Đợt 9 Q12 - phương tiện chạy theo tuyến', async () => {
  const { daiTichLuy, viTriTheoTuyen } = await import('../thu-vien');
  const { diTruPatch } = await import('../the-gioi-patch');
  it('đi tới cuối rồi quay đầu chạy về; hướng theo chiều chạy; tuyến khép kín chạy vòng', () => {
    const d: Array<[number, number]> = [[0, 0], [100, 0]];
    const dai = daiTichLuy(d);
    const ra = { x: 0, z: 0, huong: 0 };
    viTriTheoTuyen(d, dai, 10, 5, ra);
    expect(ra.x).toBeCloseTo(50); expect(-Math.sin(ra.huong)).toBeCloseTo(1);
    viTriTheoTuyen(d, dai, 10, 15, ra);
    expect(ra.x).toBeCloseTo(50); expect(-Math.sin(ra.huong)).toBeCloseTo(-1);
    const vong: Array<[number, number]> = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
    viTriTheoTuyen(vong, daiTichLuy(vong), 1, 45, ra);
    expect(ra.x).toBeCloseTo(5); expect(ra.z).toBeCloseTo(0);
  });
  it('gói thế giới giữ tuyen + toc hợp lệ, bỏ khi thiếu tốc độ', () => {
    const r = diTruPatch({ v: 1, o: { '0_0': [
      { loai: 'them', id: 'them-1', mo: 'xe-tai', x: 0, z: 0, xoay: 0, co: 1, tuyen: [[0, 0], [50, 0]], toc: 30 },
      { loai: 'them', id: 'them-2', mo: 'xe-tai', x: 0, z: 0, xoay: 0, co: 1, tuyen: [[0, 0], [50, 0]] },
    ] } })!;
    const [a, b] = r.patch.o['0_0'] as Array<Record<string, unknown>>;
    expect(a.tuyen).toEqual([[0, 0], [50, 0]]); expect(a.toc).toBe(30);
    expect(b.tuyen).toBeUndefined();
  });
});
