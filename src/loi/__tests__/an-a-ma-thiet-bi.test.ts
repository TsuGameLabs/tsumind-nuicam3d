/** Phase AN-A (12/11/2026): mã thiết bị chung trình duyệt + chặn leo thang (lõi thuần + Worker trên SQLite thật đủ migration 0023). */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  bacKeTiep, CHAN_MAC_DINH, chuanHoaGpu, chuoiTinHieu, CuaSoTruot, diemRuiRo, docCauHinhChan, docTinHieu, dongChan, loiCauHinhChan, nhanThoiHan,
  tachCookieMa, tienToIp, type TinHieuThietBi,
} from '../ma-thiet-bi';
import { docThongTinChan } from '../../giao-dien/ket-noi-bi-chan';
import { kiemChanTb, kyMa, xoaBoDemChanTb, xuLyChanTbStudio, xuLyMaThietBi } from '../../../workers/api/src/chan-thiet-bi';
import { xuLyBaoMat } from '../../../workers/api/src/bao-mat';
import { xoaBoDemChan } from '../../../workers/api/src/khach-la';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as moiTuyen } from '../../../functions/api/[[path]].js';
// @ts-expect-error tệp JS của Pages Function
import { onRequest as giuaTrang, trangChan } from '../../../functions/_middleware.js';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const CHROME_GPU = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const FF_GPU = 'NVIDIA GeForce RTX 3060/PCIe/SSE2';
const TH: TinHieuThietBi = { gpu: CHROME_GPU, rong: 1920, cao: 1080, dpr: 1, luong: 12, ram: 8, muiGio: 'Asia/Saigon', nenTang: 'Win32', ngonNgu: 'vi-VN' };

describe('lõi: tín hiệu chung giữa trình duyệt', () => {
  it('GPU: Chrome / Edge (ANGLE) và Firefox cùng máy -> cùng chuỗi', () => {
    expect(chuanHoaGpu(CHROME_GPU)).toBe('nvidia geforce rtx 3060');
    expect(chuanHoaGpu(FF_GPU)).toBe('nvidia geforce rtx 3060');
    expect(chuanHoaGpu('NVIDIA GeForce GTX 980, or similar')).toBe('nvidia geforce gtx 980');
    expect(chuanHoaGpu('ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(chuanHoaGpu('Intel(R) UHD Graphics 620'));
    expect(chuanHoaGpu('ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)')).toContain('apple m1');
  });
  it('chuỗi: Chrome / Firefox (không deviceMemory, GPU khác dạng) cùng máy ra cùng chuỗi; xoay màn hình không đổi', () => {
    const ff = { ...TH, gpu: FF_GPU, ram: 0, ngonNgu: 'vi', nenTang: 'Windows' };
    expect(chuoiTinHieu(ff)).toBe(chuoiTinHieu(TH));
    const dt = { ...TH, rong: 390, cao: 844, dpr: 3 };
    expect(chuoiTinHieu({ ...dt, rong: 844, cao: 390 })).toBe(chuoiTinHieu(dt));
    expect(chuoiTinHieu(dt)).toContain('2532x1170');
    expect(chuoiTinHieu({ ...TH, luong: 8 })).not.toBe(chuoiTinHieu(TH));
  });
  it('đọc tín hiệu từ thân lạ không ném, kẹp số + cắt chuỗi', () => {
    expect(docTinHieu(null).gpu).toBe('');
    const t = docTinHieu({ gpu: 'x'.repeat(999), rong: 1e9, luong: -5, muiGio: 7 });
    expect(t.gpu.length).toBe(200); expect(t.rong).toBe(20000); expect(t.luong).toBe(0); expect(t.muiGio).toBe('');
  });
  it('tiền tố IP: /24 cho IPv4, /48 cho IPv6, rác -> rỗng', () => {
    expect(tienToIp('203.0.113.77')).toBe('203.0.113.0/24');
    expect(tienToIp('2001:db8:abcd:12::1')).toBe('2001:db8:abcd::/48');
    expect(tienToIp('2001:0db8:0000::')).toBe('2001:db8:0::/48');
    for (const x of ['', null, '1.2.3', '300.1.1.1', 'abc', '1::2::3']) expect(tienToIp(x as string), String(x)).toBe('');
  });
  it('điểm rủi ro: webdriver / headless cao, trình duyệt thường 0', () => {
    expect(diemRuiRo({})).toBe(0);
    expect(diemRuiRo({ webdriver: true })).toBeGreaterThanOrEqual(CHAN_MAC_DINH.nguongRuiRo);
    expect(diemRuiRo({ webdriver: true, headless: true, uaHeadless: true })).toBe(100);
  });
  it('cookie: chỉ nhận mã Crockford 8 ký tự + chữ ký', () => {
    expect(tachCookieMa('a=1; __Host-tb=K7Q2M9XA.abcdefghijklmnopqrstuvwxyz012345; b=2')).toEqual({ ma: 'K7Q2M9XA', ky: 'abcdefghijklmnopqrstuvwxyz012345' });
    expect(tachCookieMa('__Host-tb=K7Q2M9XI.abcdefghijklmnopqrstuvwxyz012345')).toBeNull();
    expect(tachCookieMa('tb=K7Q2M9XA.abcdefghijklmnopqrstuvwxyz012345')).toBeNull();
  });
});

describe('lõi: bậc chặn + cấu hình + cửa sổ trượt', () => {
  it('bậc: 15 phút -> 1 giờ (tái phạm 24 h) -> 7 ngày (>= 4 lần / 24 h) -> 30 ngày chỉ Quản trị (tái phạm sau bậc 3)', () => {
    expect(bacKeTiep(1, false)).toEqual({ muc: 1, phut: 15, chiQuanTri: false });
    expect(bacKeTiep(2, false)).toEqual({ muc: 2, phut: 60, chiQuanTri: false });
    expect(bacKeTiep(3, false).muc).toBe(2);
    expect(bacKeTiep(4, false)).toEqual({ muc: 3, phut: 7 * 1440, chiQuanTri: false });
    expect(bacKeTiep(1, true)).toEqual({ muc: 4, phut: 30 * 1440, chiQuanTri: true });
    expect([15, 60, 10080, 43200].map(nhanThoiHan)).toEqual(['15 phút', '1 giờ', '7 ngày', '30 ngày']);
  });
  it('cấu hình: mặc định 300 / 30 / x10; bậc không tăng dần -> mặc định; studio gửi sai -> lý do, không lặng lẽ sửa', () => {
    expect(docCauHinhChan(null)).toEqual(CHAN_MAC_DINH);
    expect(CHAN_MAC_DINH).toMatchObject({ apiPhut: 300, trangPhut: 30, heSoIp: 10 });
    expect(docCauHinhChan({ phut: [60, 15, 100, 200] }).phut).toEqual(CHAN_MAC_DINH.phut);
    expect(loiCauHinhChan({ ...CHAN_MAC_DINH, apiPhut: 500 })).toBeNull();
    expect(loiCauHinhChan({ apiPhut: 5 })).toMatch(/apiPhut/);
    expect(loiCauHinhChan({ admin: 1 })).toMatch(/Trường lạ/);
    expect(loiCauHinhChan({ phut: [60, 15, 100, 200] })).toMatch(/tăng dần/);
  });
  it('cửa sổ 60 giây trượt theo ô 10 giây; vượt lần đầu báo MỘT lần mỗi đợt', () => {
    const c = new CuaSoTruot();
    let n = 0;
    for (let i = 0; i < 301; i += 1) n = c.dem('a', 1_000_000 + i);
    expect(n).toBe(301);
    expect(c.vuotLanDau('a', n, 300)).toBe(true);
    expect(c.vuotLanDau('a', c.dem('a', 1_000_400), 300)).toBe(false);
    // 61 giây sau mọi ô cũ đã trôi: đếm lại từ 1, cờ vượt đặt lại.
    expect(c.dem('a', 1_061_500)).toBe(1);
    expect(c.vuotLanDau('a', 1, 300)).toBe(false);
    // Trượt một phần: ô 10 giây đầu rơi ra, phần sau còn.
    const d = new CuaSoTruot();
    for (let i = 0; i < 10; i += 1) d.dem('b', 0 + i * 10_000);
    expect(d.dem('b', 100_000)).toBe(6);
  });
  it('trần số khóa: đầy thì bỏ khóa chạm lâu nhất', () => {
    const c = new CuaSoTruot(3);
    c.dem('a', 0); c.dem('b', 0); c.dem('c', 0); c.dem('a', 1); c.dem('d', 2);
    expect(c.soKhoa).toBe(3);
    expect(c.dem('b', 3)).toBe(1);
  });
  it('trang chặn: mã #XXXX-XXXX, giờ Việt Nam DD/MM/YYYY, bậc 4 nói rõ chỉ quản trị mở', () => {
    const d = dongChan({ ma: 'K7Q2M9XA', den: '2026-11-12T13:05:00.000Z', muc: 1 });
    expect(d.dong.join('\n')).toContain('#K7Q2-M9XA');
    expect(d.dong.join('\n')).toContain('20:05 ngày 12/11/2026');
    expect(dongChan({ ma: 'K7Q2M9XA', den: null, muc: 4 }).dong.join(' ')).toMatch(/chỉ quản trị viên/);
    expect(dongChan({ ma: null, den: null, muc: 1, ip: true }).dong[0]).toMatch(/Mạng/);
  });
  it('màn "Kết nối bị chặn" của trò chơi đọc được 403 chanTb', () => {
    expect(docThongTinChan({ chanTb: { ma: 'K7Q2M9XA', den: '2026-11-12T13:05:00.000Z', muc: 1, ip: false } })).toEqual({ ma: '#K7Q2-M9XA', den: '2026-11-12T13:05:00.000Z', thietBi: true });
    expect(docThongTinChan({ chanTb: { ma: null, den: null, ip: true } })?.ma).toBe('IP');
    expect(docThongTinChan({ chanTb: { ma: '<b>' } })).toBeNull();
  });
});

const KHOA = 'khoa-thu-an-a-0123456789';
const ENV = { PHIEN_KHOA: KHOA };
const GOC = 'https://nuicam3d.tsumind.com';
const BAY = Date.parse('2026-11-12T10:00:00Z');
const hoan = () => {};
const yc = (duong: string, o: { ip?: string; cookie?: string; m?: string; body?: unknown; khach?: boolean } = {}) => {
  const h = new Headers({ 'cf-connecting-ip': o.ip ?? '203.0.113.7', 'user-agent': 'Mozilla/5.0 Chrome/141', origin: GOC, 'content-type': 'application/json' });
  if (o.khach !== false) h.set('x-khach', '1');
  if (o.cookie) h.set('cookie', o.cookie);
  return new Request(`https://api.noi-bo${duong}`, { method: o.m ?? 'GET', headers: h, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
};
const cookieTu = (r: Response) => /__Host-tb=([^;]+)/.exec(r.headers.get('set-cookie') ?? '')?.[0] ?? '';

// Mỗi câu SQL là một tiến trình python3: máy dùng chung tải nặng thì vượt trần 5 s mặc định.
describe.skipIf(!coPython())('Worker: mã thiết bị (SQLite thật, migration 0023)', { timeout: 60_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(() => { db = taoCsdlThat(); });
  beforeEach(() => { xoaBoDemChanTb(true); xoaBoDemChan(); });

  const xinMa = async (o: Parameters<typeof yc>[1] = {}, tinHieu: unknown = TH) =>
    xuLyMaThietBi(yc('/api/ma-thiet-bi', { m: 'POST', body: { tinHieu, rui: {} }, ...o }), db, ENV, hoan, BAY) as Promise<Response>;

  it('cùng máy, cùng mạng /24: Chrome và Firefox ra CÙNG mã; mạng khác ra mã khác; cookie hợp lệ giữ mã cũ khi đổi mạng', async () => {
    const a = await xinMa();
    expect(a.status).toBe(200);
    const ma = ((await a.json()) as { data: { ma: string } }).data.ma;
    expect(ma).toMatch(/^#[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(a.headers.get('set-cookie')).toMatch(/^__Host-tb=[0-9A-Z]{8}\.[\w-]{32}; Path=\/; HttpOnly; Secure; SameSite=Lax/);
    const ff = await xinMa({ ip: '203.0.113.200' }, { ...TH, gpu: FF_GPU, ram: 0, nenTang: 'Windows', ngonNgu: 'vi' });
    expect(((await ff.json()) as { data: { ma: string } }).data.ma).toBe(ma);
    const khac = await xinMa({ ip: '198.51.100.7' });
    expect(((await khac.json()) as { data: { ma: string } }).data.ma).not.toBe(ma);
    const giu = await xinMa({ ip: '198.51.100.7', cookie: cookieTu(a) });
    expect(((await giu.json()) as { data: { ma: string } }).data.ma).toBe(ma);
  });
  it('chữ ký cookie sai -> bỏ qua cookie; Origin lạ -> 403', async () => {
    const gia = '__Host-tb=AAAAAAAA.abcdefghijklmnopqrstuvwxyz012345';
    const r = await xinMa({ cookie: gia });
    expect(((await r.json()) as { data: { ma: string } }).data.ma).not.toBe('#AAAA-AAAA');
    const h = yc('/api/ma-thiet-bi', { m: 'POST', body: {} }); h.headers.set('origin', 'https://la.example');
    expect((await xuLyMaThietBi(h, db, ENV, hoan, BAY))!.status).toBe(403);
  });

  it('leo thang: 301 request / phút -> bậc 1 (15 phút); tái phạm -> bậc 2 (1 giờ); lần 4 / 24 h -> bậc 3 (7 ngày); sau bậc 3 -> bậc 4 (30 ngày, chỉ Quản trị)', async () => {
    const ma = 'K7Q2M9XA';
    const cookie = `__Host-tb=${await kyMa(ma, KHOA)}`;
    const ban = async (t0: number) => {
      let chan: Response | null = null;
      for (let i = 0; i < 301 && !chan; i += 1) chan = await kiemChanTb(yc('/api/the-gioi', { cookie, ip: '203.0.113.9' }), db, ENV, hoan, t0 + i);
      return chan;
    };
    const bac = async () => (await db.tatCa<{ muc: number; hetHan: string; chiQuanTri: number }>('SELECT muc, het_han AS hetHan, chi_quan_tri AS chiQuanTri FROM chan_thiet_bi WHERE ma_tb = ?1', ma))[0];
    const r1 = await ban(BAY);
    expect(r1?.status).toBe(403);
    expect(r1?.headers.get('x-chan-tb')).toBe('#K7Q2-M9XA');
    expect(((await r1!.json()) as { chanTb: { muc: number } }).chanTb.muc).toBe(1);
    expect(await bac()).toMatchObject({ muc: 1, hetHan: '2026-11-12 10:15:00', chiQuanTri: 0 });
    // Đang chặn: request kế (kể cả rất chậm) vẫn 403 từ danh sách chặn.
    expect((await kiemChanTb(yc('/api/the-gioi', { cookie }), db, ENV, hoan, BAY + 60_000))?.status).toBe(403);
    // Hết hạn -> qua; vượt lần nữa trong 24 h -> bậc 2.
    xoaBoDemChanTb(true);
    expect(await kiemChanTb(yc('/api/the-gioi', { cookie }), db, ENV, hoan, BAY + 16 * 60_000)).toBeNull();
    await ban(BAY + 20 * 60_000);
    expect((await bac()).muc).toBe(2);
    xoaBoDemChanTb(true); await ban(BAY + 2 * 3_600_000);
    expect((await bac()).muc).toBe(2);
    xoaBoDemChanTb(true); await ban(BAY + 4 * 3_600_000);
    expect(await bac()).toMatchObject({ muc: 3, hetHan: '2026-11-19 14:00:00' });
    // 10 ngày sau (hết bậc 3, ngoài 24 h) mà tái phạm -> bậc 4.
    xoaBoDemChanTb(true); await ban(BAY + 10 * 86_400_000);
    expect(await bac()).toMatchObject({ muc: 4, chiQuanTri: 1, hetHan: '2026-12-22 10:00:00' });
    const vp = await db.tatCa<{ n: number }>("SELECT COUNT(*) AS n FROM vi_pham_tan_suat WHERE ma_tb = ?1 AND loai = 'api'", ma);
    expect(vp[0].n).toBe(5);
  }, 120_000);

  it('theo IP chỉ khi vượt 10 lần ngưỡng (không cookie, CGNAT) -> quy tắc chan_ip tự động', async () => {
    let chan: Response | null = null; let i = 0;
    for (; i < 3100 && !chan; i += 1) chan = await kiemChanTb(yc('/api/the-gioi', { ip: '192.0.2.44' }), db, ENV, hoan, BAY + i);
    expect(i).toBe(3001);
    expect(((await chan!.json()) as { chanTb: { ip: boolean } }).chanTb.ip).toBe(true);
    const [q] = await db.tatCa<{ boi: string; cidr: string }>("SELECT boi, cidr FROM chan_ip WHERE cidr = '192.0.2.44'");
    expect(q).toEqual({ boi: 'tu-dong', cidr: '192.0.2.44' });
  }, 60_000);

  it('lượt tải trang: 31 / phút -> chặn; studio, cron (không x-khach) không bao giờ đếm', async () => {
    const cookie = `__Host-tb=${await kyMa('TRANG000', KHOA)}`;
    let r: Response | null = null; let i = 0;
    for (; i < 40 && !r; i += 1) r = await kiemChanTb(yc('/api/kiem-trang', { cookie, ip: '203.0.113.50' }), db, ENV, hoan, BAY + i);
    expect(i).toBe(31);
    for (let k = 0; k < 400; k += 1) expect(await kiemChanTb(yc('/api/the-gioi', { khach: false, ip: '203.0.113.51' }), db, ENV, hoan, BAY + k)).toBeNull();
    expect(await kiemChanTb(yc('/api/studio/toi', { ip: '203.0.113.51' }), db, ENV, hoan, BAY)).toBeNull();
  }, 60_000);

  it('mã bị chặn: xin mã lại (đã xóa cookie) vẫn ra mã đó và 403', async () => {
    const a = await xinMa({ ip: '100.64.1.2' });
    const ma = ((await a.json()) as { data: { ma: string } }).data.ma.replace(/[#-]/g, '');
    await db.chayLo([{ sql: "INSERT INTO chan_thiet_bi (ma_tb, muc, het_han, boi) VALUES (?1, 1, '2026-11-12 11:00:00', 'tu-dong')", thamSo: [ma] }]);
    xoaBoDemChanTb();
    const b = await xinMa({ ip: '100.64.1.99' });
    expect(b.status).toBe(403);
    expect(b.headers.get('x-chan-tb')).toBe(`#${ma.slice(0, 4)}-${ma.slice(4)}`);
  });

  it('thủy vân: /api/truy-vet trả MÃ THIẾT BỊ khi có cookie; studio tra mã thiết bị ra phiên', async () => {
    const cookie = `__Host-tb=${await kyMa('TVTB0001', KHOA)}`;
    const r = await xuLyBaoMat(yc('/api/truy-vet', { m: 'POST', body: { trang: 'tro-choi' }, cookie }), db, ENV);
    expect(((await r!.json()) as { data: { ma: string; thietBi: boolean } }).data).toMatchObject({ ma: 'TVTB0001', thietBi: true });
    const khong = await xuLyBaoMat(yc('/api/truy-vet', { m: 'POST', body: { trang: 'tro-choi' } }), db, ENV);
    expect(((await khong!.json()) as { data: { thietBi: boolean } }).data.thietBi).toBe(false);
    const [p] = await db.tatCa<{ n: number }>("SELECT COUNT(*) AS n FROM truy_vet WHERE ma_tb = 'TVTB0001'");
    expect(p.n).toBe(1);
  });

  describe('studio', () => {
    const kt: Array<[string, string | null]> = [];
    const c = (o: { quanTri?: boolean; chan?: boolean; nguong?: boolean; than?: Record<string, unknown> } = {}) => ({
      db, email: 'qt@xa.vn', quanTri: o.quanTri ?? true, bayGio: BAY,
      anNinh: { xem: true, chan: o.chan ?? true, nguong: o.nguong ?? true },
      kiemToan: (h: string, d: string | null) => { kt.push([h, d]); return { sql: 'INSERT INTO kiem_toan (email, hanh_dong, doi_tuong) VALUES (?1, ?2, ?3)', thamSo: ['qt@xa.vn', h, d] }; },
      ok: (d: unknown, s = 200) => new Response(JSON.stringify({ data: d }), { status: s }),
      loi: (s: number, m: string) => new Response(JSON.stringify({ message: m }), { status: s }),
      ghiNhatKy: () => ({ sql: 'SELECT 1', thamSo: [] }),
      than: async () => o.than ?? {},
    });
    it('chặn tay cần lý do; mở khóa cần lý do; bậc 4 chỉ Quản trị mở; mọi thay đổi vào kiểm toán', async () => {
      expect((await xuLyChanTbStudio(['chan-thiet-bi'], 'POST', c({ than: { ma: '#STAD-0001', gio: 24 } })))!.status).toBe(400);
      expect((await xuLyChanTbStudio(['chan-thiet-bi'], 'POST', c({ chan: false, than: { ma: '#STAD-0001', gio: 24, lyDo: 'spam' } })))!.status).toBe(403);
      const r = await xuLyChanTbStudio(['chan-thiet-bi'], 'POST', c({ than: { ma: '#stad-0001', gio: 24 * 30, lyDo: 'Quét API' } }));
      expect(r!.status).toBe(201);
      expect(((await r!.json()) as { data: { ma: string; muc: number } }).data).toMatchObject({ ma: 'STAD0001', muc: 4 });
      expect((await xuLyChanTbStudio(['chan-thiet-bi', 'STAD0001', 'mo'], 'POST', c({ than: {} })))!.status).toBe(400);
      expect((await xuLyChanTbStudio(['chan-thiet-bi', 'STAD0001', 'mo'], 'POST', c({ quanTri: false, than: { lyDo: 'nhầm' } })))!.status).toBe(403);
      expect((await xuLyChanTbStudio(['chan-thiet-bi', 'STAD0001', 'mo'], 'POST', c({ than: { lyDo: 'Người chơi khiếu nại, đã xác minh' } })))!.status).toBe(200);
      const [d] = await db.tatCa<{ hetHan: string; moBoi: string }>("SELECT het_han AS hetHan, mo_boi AS moBoi FROM chan_thiet_bi WHERE ma_tb = 'STAD0001'");
      expect(d).toEqual({ hetHan: '2026-11-12 10:00:00', moBoi: 'qt@xa.vn' });
      expect(kt.map((x) => x[0])).toEqual(['chan-thiet-bi', 'mo-chan-thiet-bi']);
      const ct = await xuLyChanTbStudio(['chan-thiet-bi', '#STAD-0001'], 'GET', c({ quanTri: false }));
      expect(((await ct!.json()) as { data: { viPham: Array<{ loai: string; ip: unknown }> } }).data.viPham[0]).toMatchObject({ loai: 'tay', ip: null });
    });
    it('cấu hình: lưu + đọc lại; trường lạ / ngoài khoảng -> 400; thiếu quyền ngưỡng -> 403', async () => {
      expect((await xuLyChanTbStudio(['chan-thiet-bi', 'cau-hinh'], 'PUT', c({ nguong: false, than: { apiPhut: 500 } })))!.status).toBe(403);
      expect((await xuLyChanTbStudio(['chan-thiet-bi', 'cau-hinh'], 'PUT', c({ than: { apiPhut: 1 } })))!.status).toBe(400);
      expect((await xuLyChanTbStudio(['chan-thiet-bi', 'cau-hinh'], 'PUT', c({ than: { ...CHAN_MAC_DINH, apiPhut: 500 } })))!.status).toBe(200);
      const g = await xuLyChanTbStudio(['chan-thiet-bi', 'cau-hinh'], 'GET', c());
      expect(((await g!.json()) as { data: { apiPhut: number } }).data.apiPhut).toBe(500);
      await db.chayLo([{ sql: "DELETE FROM cau_hinh WHERE khoa = 'chan_thiet_bi'", thamSo: [] }]);
      xoaBoDemChanTb();
    });
  });
});

describe('Pages: trang chặn + chuyển cookie mã thiết bị', () => {
  it('trang chặn: 403 HTML không script, CSP chặt, mã + giờ Việt Nam, không cache', async () => {
    const r = trangChan({ ma: 'K7Q2M9XA', den: '2026-11-12T13:05:00.000Z', muc: 2 }) as Response;
    expect(r.status).toBe(403);
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(r.headers.get('content-security-policy')).toMatch(/^default-src 'none'; style-src 'nonce-[\w+/=]+';/);
    const html = await r.text();
    expect(html).toContain('#K7Q2-M9XA'); expect(html).toContain('20:05 ngày 12/11/2026'); expect(html).not.toMatch(/<script/i);
  });
  it('middleware: Worker báo chặn -> trang chặn; Worker lỗi / không binding / /api/* -> đi tiếp', async () => {
    const tiep = async () => new Response('<html></html>', { headers: { 'content-type': 'text/html', 'content-security-policy': "script-src 'self'" } });
    const goi: string[] = [];
    const api = (st: number) => ({ fetch: async (q: Request) => { goi.push(q.headers.get('cookie') ?? ''); return new Response(JSON.stringify({ chanTb: { ma: 'K7Q2M9XA', den: null, muc: 4 } }), { status: st }); } });
    const req = new Request(`${GOC}/tham-quan`, { headers: { cookie: 'x=1; __Host-tb=K7Q2M9XA.abcdefghijklmnopqrstuvwxyz012345; y=2' } });
    expect((await giuaTrang({ request: req, env: { API: api(403) }, next: tiep })).status).toBe(403);
    expect(goi[0]).toBe('__Host-tb=K7Q2M9XA.abcdefghijklmnopqrstuvwxyz012345');
    expect((await giuaTrang({ request: req, env: { API: api(200) }, next: tiep })).status).toBe(200);
    expect((await giuaTrang({ request: req, env: { API: { fetch: async () => { throw new Error('x'); } } }, next: tiep })).status).toBe(200);
    expect((await giuaTrang({ request: req, env: {}, next: tiep })).status).toBe(200);
    const n = goi.length;
    await giuaTrang({ request: new Request(`${GOC}/api/toi`), env: { API: api(403) }, next: tiep });
    expect(goi.length).toBe(n);
  });
  it('Function: tuyến công khai chỉ chuyển ĐÚNG cookie __Host-tb; /api/ma-thiet-bi nằm trong nhóm danh tính, trả x-chan-tb', async () => {
    const thay: Request[] = [];
    const env = { API: { fetch: async (q: Request) => { thay.push(q); return new Response('{}', { status: 403, headers: { 'content-type': 'application/json', 'x-chan-tb': '#K7Q2-M9XA', 'x-nguon': 'd1' } }); } } };
    const ck = 'tb=abc.def; __Host-tb=K7Q2M9XA.abcdefghijklmnopqrstuvwxyz012345; khac=1';
    await moiTuyen({ request: new Request(`${GOC}/api/the-gioi`, { headers: { cookie: ck } }), params: { path: ['the-gioi'] }, env });
    expect(thay[0].headers.get('cookie')).toBe('__Host-tb=K7Q2M9XA.abcdefghijklmnopqrstuvwxyz012345');
    const r = await moiTuyen({ request: new Request(`${GOC}/api/ma-thiet-bi`, { method: 'POST', headers: { cookie: ck, origin: GOC }, body: '{}' }), params: { path: ['ma-thiet-bi'] }, env });
    expect(r.headers.get('x-chan-tb')).toBe('#K7Q2-M9XA');
    expect(new URL(thay[1].url).pathname).toBe('/api/ma-thiet-bi');
  });
  it('kiem-trang KHÔNG mở ra ngoài qua Function (chỉ middleware gọi nội bộ)', () => {
    expect(readFileSync('functions/api/[[path]].js', 'utf8')).not.toMatch(/'kiem-trang'/);
  });
});
