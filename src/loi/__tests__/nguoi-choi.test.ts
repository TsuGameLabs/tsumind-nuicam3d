/** Kế hoạch Q1 (23/10/2026): giám sát người chơi & thiết bị (lõi thuần + Worker api trên SQLite thật đủ migration 0019). */
import { beforeAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  cauLoc, docLocNguoiChoi, gopTrucTuyen, laIpTim, oCsv, soTrang, sqlDanhSach, taoCsv, thamSoLoc, thoiLuong, type KetNoiTrucTuyen,
} from '../nguoi-choi';
import { cauBiDa, docBiDa } from '../../giao-dien/nhieu-nguoi';
import { docPhienBan, donTruyCap, ngayVn } from '../../../workers/api/src/truy-cap';
import { xuLyNguoiChoiStudio, type PhongNoiBo } from '../../../workers/api/src/nguoi-choi';
import { kyCookie, xuLyDanhTinh } from '../../../workers/api/src/danh-tinh';
import { xuLyToCao } from '../../../workers/api/src/to-cao';
import { bamIp } from '../../../workers/api/src/gioi-han';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const KHOA = 'k'.repeat(40);
const CHROME_WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';
const SAFARI_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';

describe('lõi: bộ lọc, phân trang, câu SQL', () => {
  it('đọc bộ lọc: rác bị bỏ, trang >= 1, cỡ trang chỉ 25 / 50 / 100; đi vòng qua thamSoLoc giữ nguyên', () => {
    const l = docLocNguoiChoi(new URLSearchParams('q=  Máy   thử &loc=online,rac,khoa,online&hdh=Android&td=&trang=-3&co=7'));
    expect(l).toEqual({ q: 'Máy thử', loc: ['online', 'khoa'], chon: { hdh: 'Android' }, trang: 1, co: 50 });
    const l2 = { ...l, trang: 3, co: 100 };
    expect(docLocNguoiChoi(new URLSearchParams(thamSoLoc(l2)))).toEqual(l2);
    expect(thamSoLoc(docLocNguoiChoi(new URLSearchParams('')))).toBe('');
    expect(docLocNguoiChoi(new URLSearchParams('trang=2.7')).trang).toBe(2);
  });
  it('ô tìm là IP (v4 / v6) -> so bản băm; không phải IP -> LIKE có thoát % _', () => {
    expect(laIpTim('203.0.113.7')).toBe(true);
    expect(laIpTim(' 2001:db8::1 ')).toBe(true);
    expect(laIpTim('Máy 1')).toBe(false);
    const ip = cauLoc(docLocNguoiChoi(new URLSearchParams('q=203.0.113.7')), { ipBam: 'abc', online: null });
    expect(ip.where).toContain('c.ip_bam = ?1');
    expect(ip.thamSo).toEqual(['abc']);
    const ten = cauLoc(docLocNguoiChoi(new URLSearchParams('q=50%_x')), { ipBam: null, online: null });
    expect(ten.thamSo).toEqual(['%50\\%\\_x%', '50\\%\\_x%']);
  });
  it('số tham số khớp đúng câu (SQLite từ chối tham số thừa): danh sách trực tuyến chỉ có khi được dùng', () => {
    const dem = (sql: string) => Math.max(0, ...[...sql.matchAll(/\?(\d+)/g)].map((m) => Number(m[1])));
    for (const qs of ['', 'loc=online', 'loc=offline,khoa', 'q=abc&hdh=iOS&qg=VN', 'q=1.2.3.4&loc=online']) {
      for (const online of [null, ['a', 'b']]) {
        const l = docLocNguoiChoi(new URLSearchParams(qs));
        const q = sqlDanhSach(l, { ipBam: l.q && laIpTim(l.q) ? 'bam' : null, online });
        expect(dem(q.dem.sql), `${qs} dem`).toBe(q.dem.thamSo.length);
        expect(dem(q.ds.sql), `${qs} ds`).toBe(q.ds.thamSo.length);
      }
    }
    // Chưa nối phòng: "Đang chơi" = rỗng, "Không trực tuyến" không lọc.
    expect(cauLoc(docLocNguoiChoi(new URLSearchParams('loc=online')), { ipBam: null, online: null }).where).toMatch(/ AND 0$/);
    expect(cauLoc(docLocNguoiChoi(new URLSearchParams('loc=offline')), { ipBam: null, online: null }).where).toBe('t.xoa_luc IS NULL');
    expect(cauLoc(docLocNguoiChoi(new URLSearchParams('loc=da-xoa')), { ipBam: null, online: null }).where).toBe('t.xoa_luc IS NOT NULL');
    expect(sqlDanhSach(docLocNguoiChoi(new URLSearchParams('trang=3&co=25')), { ipBam: null, online: null }).ds.sql).toMatch(/LIMIT 25 OFFSET 50$/);
    expect(sqlDanhSach(docLocNguoiChoi(new URLSearchParams('trang=3')), { ipBam: null, online: null, xuat: true }).ds.sql).toMatch(/LIMIT 5000 OFFSET 0$/);
    expect([soTrang(0, 50), soTrang(50, 50), soTrang(51, 50)]).toEqual([1, 1, 2]);
  });
  it('gộp trực tuyến: một thiết bị hai kết nối giữ phòng MỚI nhất; kết nối không thiết bị đếm là khách', () => {
    const ds: KetNoiTrucTuyen[] = [
      { tb: 'a', ten: 'A', phong: 'o1_1', vao: 100 }, { tb: 'a', ten: 'A2', phong: 'o2_1', vao: 200 },
      { tb: null, ten: 'Du khách 3', phong: 'o1_1', vao: 50 }, { tb: 'b', ten: 'B', phong: 'o1_1', vao: 10 },
    ];
    const g = gopTrucTuyen(ds);
    expect(g.tong).toBe(4);
    expect(g.khach).toBe(1);
    expect(g.theo.get('a')).toEqual({ phong: 'o2_1', ten: 'A2', vao: 200, soKetNoi: 2 });
    expect(g.theo.get('b')?.soKetNoi).toBe(1);
  });
  it('CSV: BOM + CRLF, bọc dấu phẩy / nháy / xuống dòng, chặn công thức (tên do người chơi đặt)', () => {
    expect(oCsv('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(oCsv('+1')).toBe("'+1");
    expect(oCsv('-2')).toBe("'-2");
    expect(oCsv('@a')).toBe("'@a");
    expect(oCsv('a,b')).toBe('"a,b"');
    expect(oCsv(null)).toBe('');
    expect(oCsv(3)).toBe('3');
    const c = taoCsv([['ten', 'Tên'], ['n', 'Số']], [{ ten: 'Máy "A"\nB', n: 2 }]);
    expect(c).toBe('﻿Tên,Số\r\n"Máy ""A""\nB",2\r\n');
  });
  it('thời lượng trong phòng; phiên bản SemVer; ngày giờ VN', () => {
    expect([thoiLuong(5_000), thoiLuong(5 * 60_000), thoiLuong(60 * 60_000), thoiLuong(130 * 60_000)]).toEqual(['vừa vào', '5 phút', '1 giờ', '2 giờ 10 phút']);
    expect(docPhienBan('0.21.0')).toBe('0.21.0');
    for (const x of ['', null, 'v0.21.0', '0.21', '0.21.0 · build 1', '1.2.3<x>']) expect(docPhienBan(x), String(x)).toBeNull();
    expect(ngayVn(Date.parse('2026-10-23T17:30:00Z'))).toBe('2026-10-24');
    expect(ngayVn(Date.parse('2026-10-23T16:59:00Z'))).toBe('2026-10-23');
  });
  it('trò chơi: đóng 4009 = bị đá (lý do da / khoa / xoa, lạ -> da); câu báo có hạn + lý do khóa', () => {
    expect(docBiDa(4009, 'bi-da khoa')).toBe('khoa');
    expect(docBiDa(4009, 'bi-da xoa')).toBe('xoa');
    expect(docBiDa(4009, 'bi-da rac')).toBe('da');
    expect(docBiDa(4009, '')).toBe('da');
    expect(docBiDa(4003, 'bi-da khoa')).toBeNull();
    expect(docBiDa(1000, '')).toBeNull();
    const c = cauBiDa('khoa', { den: '2026-10-24 08:00:00', lyDo: 'Quấy rối' });
    expect(c).toContain('2026-10-24 08:00:00');
    expect(c).toContain('Lý do: Quấy rối');
    expect(cauBiDa('khoa', null)).not.toContain('Lý do');
    expect(cauBiDa('da', null, (s) => `[${s}]`)).toBe('[Quản trị đã đưa bạn ra khỏi phòng chơi nhiều người.] [Bạn vẫn chơi một mình bình thường.]');
  });
});

describe('cấu hình triển khai', () => {
  it('migration 0019 có mã băm; phòng có SoDanh (migration v2) + entrypoint NoiBo + đóng 4009; api bind đúng entrypoint', () => {
    const bam = readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8');
    expect(bam).toContain('0019_truy_cap_nguoi_choi.sql');
    const ph = readFileSync('workers/phong/wrangler.toml', 'utf8');
    expect(ph).toMatch(/name = "SO_DANH"\nclass_name = "SoDanh"/);
    expect(ph).toMatch(/tag = "v2"\nnew_sqlite_classes = \["SoDanh"\]/);
    const api = readFileSync('workers/api/wrangler.toml', 'utf8');
    expect(api).toMatch(/\[\[services\]\]\nbinding = "PHONG"\nservice = "ban-do-3d-phong"\nentrypoint = "NoiBo"/);
    const src = readFileSync('workers/phong/src/index.ts', 'utf8');
    expect(src).toContain('export class NoiBo extends WorkerEntrypoint<Env>');
    expect(src).toContain('export class SoDanh extends DurableObject<Env>');
    expect(src).toMatch(/w\.close\(4009, `bi-da \$\{/);
    // Đá khỏi phòng phải phát `ra` (đóng phía máy chủ không gọi webSocketClose - bẫy "người chơi ma" đợt 5 P4).
    expect(src).toMatch(/w\.close\(4009[^\n]*\n\s*this\.phat\(w, \{ t: 'ra', id: t\.id \}\);/);
    // Pages Function chuyển nhà mạng cho các tuyến ghi truy cập.
    expect(readFileSync('functions/api/[[path]].js', 'utf8')).toContain("['truy-vet', 'toi', 'thiet-bi', 've-phong'].includes(duong) && request.cf?.asn");
  });
});

describe.skipIf(!coPython())('Worker Q1 trên SQLite thật (đủ migration 0019)', { timeout: 180_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(() => { db = taoCsdlThat(); });
  const env = { PHIEN_KHOA: KHOA };
  const cookie = async (ma: string) => `tb=${await kyCookie(ma, KHOA)}`;
  const goi = (duong: string, o: { method?: string; ip?: string; qg?: string; ua?: string; cookie?: string; than?: unknown; asn?: string } = {}) => new Request(`https://api.noi-bo/api/${duong}`, {
    method: o.method ?? 'GET',
    headers: {
      'cf-connecting-ip': o.ip ?? '203.0.113.7', 'cf-ipcountry': o.qg ?? 'VN', 'user-agent': o.ua ?? CHROME_WIN, origin: 'https://nuicam3d.tsumind.com',
      ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.asn ? { 'x-asn': o.asn } : {}),
    },
    body: o.than === undefined ? undefined : JSON.stringify(o.than),
  });
  /** Tạo thiết bị qua đúng tuyến của trò chơi -> mã thiết bị. */
  const taoThietBi = async (ten: string, o: Parameters<typeof goi>[1] = {}): Promise<string> => {
    const r = await xuLyDanhTinh(goi('thiet-bi', { ...o, method: 'POST', than: { ten } }), db, env);
    expect(r!.status).toBe(201);
    return (await r!.json()).data.thietBi.ma;
  };
  const daGoi: Array<[string[], string]> = [];
  let dangChoi: KetNoiTrucTuyen[] = [];
  const phong: PhongNoiBo = {
    trucTuyen: async () => dangChoi,
    da: async (tb, lyDo) => { daGoi.push([tb, lyDo]); const n = dangChoi.filter((k) => k.tb && tb.includes(k.tb)).length; dangChoi = dangChoi.filter((k) => !k.tb || !tb.includes(k.tb)); return n; },
  };
  const studio = (p: string[], m: string, o: { than?: Record<string, unknown>; q?: string; quanTri?: boolean; giamSat?: boolean; coPhong?: boolean } = {}) => xuLyNguoiChoiStudio(p, m, {
    db, email: 'giam-sat@xa.vn', quanTri: o.quanTri ?? true, giamSat: o.giamSat ?? true, url: new URL(`https://noi-bo/api/studio/${p.join('/')}${o.q ?? ''}`),
    muoi: KHOA, phong: o.coPhong === false ? undefined : phong, than: async () => o.than ?? {},
    ok: (d, s = 200) => new Response(JSON.stringify({ status: 'success', data: d }), { status: s }),
    loi: (s, mes) => new Response(JSON.stringify({ status: 'error', message: mes }), { status: s }),
    ghiNhatKy: (nguoi, hanhDong, doiTuong, chiTiet) => ({ sql: 'INSERT INTO nhat_ky (nguoi, hanh_dong, doi_tuong, chi_tiet) VALUES (?1, ?2, ?3, ?4)', thamSo: [nguoi, hanhDong, doiTuong, JSON.stringify(chiTiet ?? null)] }),
  });
  const ds = async (q = '', o: Parameters<typeof studio>[2] = {}) => {
    const r = await studio(['nguoi-choi'], 'GET', { ...o, q: q ? `?${q}` : '' });
    expect(r!.status).toBe(200);
    return (await r!.json()).data as { tong: number; ds: Array<Record<string, any>>; chon: Array<{ k: string; v: string; n: number }>; trucTuyen: { coPhong: boolean; soThietBi: number; khach: number } };
  };
  let a = ''; let b = ''; let c = '';

  it('ghi truy cập: tạo thiết bị + mở trò chơi + xin vé phòng -> GỘP một dòng / (thiết bị, IP, ngày); tóm tắt trên thiet_bi', async () => {
    a = await taoThietBi('Máy A', { ip: '198.51.100.10', asn: 'AS45899 VNPT' });
    const ck = await cookie(a);
    for (let i = 0; i < 3; i += 1) expect((await xuLyDanhTinh(goi('toi?v=0.21.0', { cookie: ck, ip: '198.51.100.10' }), db, env))!.status).toBe(200);
    expect((await xuLyToCao(goi('ve-phong', { cookie: ck, ip: '198.51.100.10' }), db, env))!.status).toBe(200);
    // Đổi mạng (4G) cùng ngày -> dòng thứ hai.
    await xuLyDanhTinh(goi('toi', { cookie: ck, ip: '2001:db8::5', qg: 'VN', ua: SAFARI_IOS }), db, env);
    const tc = await db.tatCa<{ ip: string; ip_bam: string; so_lan: number; phien_ban: string | null; asn: string | null; he_dieu_hanh: string; trinh_duyet: string }>(
      'SELECT ip, ip_bam, so_lan, phien_ban, asn, he_dieu_hanh, trinh_duyet FROM truy_cap WHERE thiet_bi_id = ?1 ORDER BY dau_luc, ip', a);
    expect(tc).toHaveLength(2);
    const v4 = tc.find((x) => x.ip === '198.51.100.10')!;
    expect(v4).toMatchObject({ so_lan: 5, phien_ban: '0.21.0', asn: 'AS45899 VNPT', he_dieu_hanh: 'Windows' });
    expect(v4.trinh_duyet).toMatch(/^Chrome/);
    expect(v4.ip_bam).toBe(await bamIp('198.51.100.10', KHOA));
    const [t] = await db.tatCa<Record<string, string>>('SELECT ip_cuoi, ip_bam_cuoi, quoc_gia, he_dieu_hanh, phien_ban FROM thiet_bi WHERE id = ?1', a);
    expect(t).toMatchObject({ ip_cuoi: '2001:db8::5', quoc_gia: 'VN', he_dieu_hanh: 'iOS', phien_ban: '0.21.0' });
    b = await taoThietBi('Máy B', { ip: '203.0.113.50' });
    c = await taoThietBi('Điện thoại C', { ip: '203.0.113.50', ua: SAFARI_IOS });
    await xuLyDanhTinh(goi('toi?v=0.20.2', { cookie: await cookie(c), ip: '203.0.113.50', ua: SAFARI_IOS }), db, env);
  });

  it('danh sách: đang chơi lên đầu, tổng, giá trị lọc thật; lọc online / offline / cùng IP / HĐH / phiên bản; phân trang', async () => {
    dangChoi = [{ tb: c, ten: 'Điện thoại C', phong: 'o-3_-1', vao: Date.now() - 600_000 }, { tb: null, ten: 'Du khách 9', phong: 'o-3_-1', vao: Date.now() }];
    const t = await ds();
    expect(t.tong).toBe(3);
    expect(t.trucTuyen).toEqual({ coPhong: true, soThietBi: 1, khach: 1 });
    expect(t.ds[0]).toMatchObject({ ma: c, online: { phong: 'o-3_-1', soKetNoi: 1 } });
    expect(t.ds.find((x) => x.ma === b)!.online).toBeNull();
    expect(t.ds.find((x) => x.ma === b)!.soCungIp).toBe(1);
    expect(t.chon).toEqual(expect.arrayContaining([{ k: 'hdh', v: 'iOS', n: 2 }, { k: 'pb', v: '0.21.0', n: 1 }]));
    expect((await ds('loc=online')).ds.map((x) => x.ma)).toEqual([c]);
    expect((await ds('loc=offline')).tong).toBe(2);
    expect((await ds('loc=cung-ip')).ds.map((x) => x.ma).sort()).toEqual([b, c].sort());
    expect((await ds('loc=cung-ip,online')).ds.map((x) => x.ma)).toEqual([c]);
    expect((await ds('hdh=iOS')).tong).toBe(2);
    expect((await ds('pb=0.20.2')).ds.map((x) => x.ma)).toEqual([c]);
    expect((await ds('co=25&trang=2')).ds).toHaveLength(0);
    // Không nối được Worker phòng: vẫn trả danh sách, "Đang chơi" rỗng.
    const k = await ds('loc=online', { coPhong: false });
    expect(k.tong).toBe(0);
    expect(k.trucTuyen.coPhong).toBe(false);
  });

  it('tìm theo tên / mã / IP (cả IP cũ của thiết bị - qua bản băm)', async () => {
    expect((await ds('q=máy b')).ds.map((x) => x.ma)).toEqual([b]);
    expect((await ds(`q=${a.slice(0, 6)}`)).ds.map((x) => x.ma)).toEqual([a]);
    expect((await ds('q=203.0.113.50')).tong).toBe(2);
    // IP v4 cũ của A (IP cuối giờ là IPv6) vẫn tìm ra nhờ truy_cap.
    expect((await ds('q=198.51.100.10')).ds.map((x) => x.ma)).toEqual([a]);
    expect((await ds('q=%')).tong).toBe(0);
  });

  it('lọc khóa / tố cáo / mới / nghi DevTools / bị chặn IP', async () => {
    await db.chayLo([
      { sql: "UPDATE thiet_bi SET bi_khoa_den = datetime('now', '+2 hours'), ly_do_khoa = 'thu' WHERE id = ?1", thamSo: [b] },
      { sql: "INSERT INTO to_cao (nguoi_to, nguoi_bi, ly_do, ngay) VALUES (?1, ?2, 'spam', '2026-10-23')", thamSo: [a, c] },
      { sql: "INSERT INTO tin_hieu (thiet_bi_id, loai) VALUES (?1, 'devtools')", thamSo: [a] },
      { sql: "INSERT INTO su_kien_an_ninh (loai, muc, ip) VALUES ('ip-bi-chan', 'chan', '203.0.113.50')", thamSo: [] },
      { sql: "UPDATE thiet_bi SET tao_luc = datetime('now', '-3 days') WHERE id = ?1", thamSo: [a] },
    ]);
    expect((await ds('loc=khoa')).ds.map((x) => x.ma)).toEqual([b]);
    expect((await ds('loc=to-cao')).ds.map((x) => [x.ma, x.soToCao])).toEqual([[c, 1]]);
    expect((await ds('loc=moi')).ds.map((x) => x.ma).sort()).toEqual([b, c].sort());
    expect((await ds('loc=devtools')).ds.map((x) => [x.ma, x.soNghi])).toEqual([[a, 1]]);
    expect((await ds('loc=chan')).ds.map((x) => x.ma).sort()).toEqual([b, c].sort());
  });

  it('chi tiết: lịch sử IP, cùng IP, tố cáo, tín hiệu, đang chơi; xem được ghi nhật ký', async () => {
    const r = await studio(['nguoi-choi', a], 'GET');
    const d = (await r!.json()).data;
    expect(d.truyCap).toHaveLength(2);
    expect(d.tinHieu[0].loai).toBe('devtools');
    expect(d.online).toBeNull();
    expect(d.coPhong).toBe(true);
    const dc = (await (await studio(['nguoi-choi', c], 'GET'))!.json()).data;
    expect(dc.cungIp.map((x: { ma: string }) => x.ma)).toEqual([b]);
    expect(dc.toCao).toHaveLength(1);
    expect(dc.online.phong).toBe('o-3_-1');
    expect((await studio(['nguoi-choi', 'khong-co-thiet-bi-nay'], 'GET'))!.status).toBe(404);
    expect((await studio(['nguoi-choi', '../x'], 'GET'))!.status).toBe(400);
    expect(await db.tatCa("SELECT 1 FROM nhat_ky WHERE hanh_dong = 'xem-thiet-bi' AND doi_tuong = ?1", a)).toHaveLength(1);
  });

  it('sửa tên (lọc từ cấm), đá khỏi phòng (phòng nhận lệnh, nhật ký), quyền: chỉ Quản trị / Giám sát', async () => {
    const r = await studio(['nguoi-choi', b, 'ten'], 'PUT', { than: { ten: 'Máy  Phòng   Văn hóa' } });
    expect((await r!.json()).data.ten).toBe('Máy Phòng Văn hóa');
    expect((await (await studio(['nguoi-choi', b, 'ten'], 'PUT', { than: { ten: 'dmm' } }))!.json()).data.ten).toBe('Thiết bị');
    const da = await studio(['nguoi-choi', c, 'da'], 'POST', { than: { lyDo: 'spam câu chào' } });
    expect((await da!.json()).data.daDong).toBe(1);
    expect(daGoi.at(-1)).toEqual([[c], 'da']);
    expect((await ds('loc=online')).tong).toBe(0);
    expect((await studio(['nguoi-choi', c, 'da'], 'POST', { coPhong: false }))!.status).toBe(503);
    expect((await studio(['nguoi-choi'], 'GET', { giamSat: false }))!.status).toBe(403);
    expect((await studio(['nguoi-choi', b], 'DELETE', { quanTri: false }))!.status).toBe(403);
    const nk = await db.tatCa<{ hanh_dong: string }>("SELECT hanh_dong FROM nhat_ky WHERE hanh_dong IN ('doi-ten-thiet-bi', 'da-khoi-phong') ORDER BY id");
    expect(nk.map((x) => x.hanh_dong)).toEqual(['doi-ten-thiet-bi', 'doi-ten-thiet-bi', 'da-khoi-phong']);
  });

  it('hàng loạt: khóa (đá khỏi phòng, nhật ký từng thiết bị) / mở khóa; rác + quá trần bị từ chối', async () => {
    dangChoi = [{ tb: a, ten: 'Máy A', phong: 'o1_1', vao: Date.now() }];
    const k = await studio(['nguoi-choi', 'hang-loat'], 'POST', { than: { ma: [a, c, 'rac!'], viec: 'khoa', gio: 6, lyDo: 'Quấy rối' } });
    expect((await k!.json()).data).toEqual({ viec: 'khoa', so: 2, daDong: 1 });
    expect(daGoi.at(-1)).toEqual([[a, c], 'khoa']);
    expect((await ds('loc=khoa')).tong).toBe(3);
    expect(await db.tatCa("SELECT doi_tuong FROM nhat_ky WHERE hanh_dong = 'khoa-thiet-bi'")).toHaveLength(2);
    // Người chơi bị khóa xin vé lại -> thấy lý do.
    const v = await xuLyToCao(goi('ve-phong', { cookie: await cookie(a), ip: '198.51.100.10' }), db, env);
    expect(v!.status).toBe(403);
    expect((await v!.json()).khoa.lyDo).toBe('Quấy rối');
    await studio(['nguoi-choi', 'hang-loat'], 'POST', { than: { ma: [a, b, c], viec: 'mo-khoa' } });
    expect((await ds('loc=khoa')).tong).toBe(0);
    expect((await studio(['nguoi-choi', 'hang-loat'], 'POST', { than: { ma: [a], viec: 'khoa', gio: 0, lyDo: 'x' } }))!.status).toBe(400);
    expect((await studio(['nguoi-choi', 'hang-loat'], 'POST', { than: { ma: [a], viec: 'khoa', gio: 5 } }))!.status).toBe(400);
    expect((await studio(['nguoi-choi', 'hang-loat'], 'POST', { than: { ma: [], viec: 'da' } }))!.status).toBe(400);
    expect((await studio(['nguoi-choi', 'hang-loat'], 'POST', { than: { ma: [a], viec: 'nuke' } }))!.status).toBe(400);
    expect((await studio(['nguoi-choi', 'hang-loat'], 'POST', { than: { ma: Array.from({ length: 201 }, (_, i) => `thiet-bi-thu-${String(i).padStart(4, '0')}`), viec: 'da' } }))!.status).toBe(400);
    expect((await studio(['nguoi-choi', 'hang-loat'], 'POST', { than: { ma: [a], viec: 'xoa' }, quanTri: false }))!.status).toBe(403);
  });

  it('xuất CSV: tối đa 5.000 dòng theo bộ lọc, ghi nhật ký', async () => {
    const r = await studio(['nguoi-choi'], 'GET', { q: '?hdh=iOS&xuat=1&trang=9' });
    const d = (await r!.json()).data;
    expect(d.tong).toBe(2);
    expect(d.ds).toHaveLength(2);
    expect(await db.tatCa("SELECT 1 FROM nhat_ky WHERE hanh_dong = 'xuat-csv-nguoi-choi'")).toHaveLength(1);
  });

  it('xóa mềm: dọn dữ liệu cá nhân, ẩn khỏi danh sách; cookie cũ -> trò chơi coi như chưa có thiết bị và tạo thiết bị MỚI', async () => {
    await db.chayLo([{ sql: "INSERT INTO truy_vet (ma, thiet_bi_id, ip, ua, trang) VALUES ('ZZZZZZZZ', ?1, '203.0.113.50', 'x', 'tro-choi')", thamSo: [c] }]);
    const r = await studio(['nguoi-choi', c], 'DELETE');
    expect(r!.status).toBe(200);
    const [t] = await db.tatCa<Record<string, string | null>>('SELECT ten, xoa_luc, ip_cuoi, ip_bam_cuoi, tai_khoan_id, trinh_duyet FROM thiet_bi WHERE id = ?1', c);
    expect(t).toMatchObject({ ten: 'Đã xóa', ip_cuoi: null, ip_bam_cuoi: null, tai_khoan_id: null, trinh_duyet: null });
    expect(t.xoa_luc).toBeTruthy();
    expect(await db.tatCa('SELECT 1 FROM truy_cap WHERE thiet_bi_id = ?1', c)).toHaveLength(0);
    expect(await db.tatCa('SELECT ip FROM truy_vet WHERE thiet_bi_id = ?1', c)).toEqual([{ ip: null }]);
    expect((await ds()).ds.map((x) => x.ma)).not.toContain(c);
    expect((await ds('loc=da-xoa')).ds.map((x) => x.ma)).toEqual([c]);
    expect((await ds('loc=cung-ip')).tong).toBe(0);
    expect((await studio(['nguoi-choi', c, 'ten'], 'PUT', { than: { ten: 'Hồi sinh' } }))!.status).toBe(409);
    const ck = await cookie(c);
    expect((await (await xuLyDanhTinh(goi('toi', { cookie: ck, ip: '203.0.113.50' }), db, env))!.json()).data.thietBi).toBeNull();
    expect((await xuLyToCao(goi('ve-phong', { cookie: ck }), db, env))!.status).toBe(401);
    const moi = await xuLyDanhTinh(goi('thiet-bi', { method: 'POST', cookie: ck, than: { ten: 'Máy mới' } }), db, env);
    expect(moi!.status).toBe(201);
    expect((await moi!.json()).data.thietBi.ma).not.toBe(c);
    // Dòng cũ không bị "hồi sinh" bởi lần truy cập sau.
    expect((await db.tatCa<{ ten: string }>('SELECT ten FROM thiet_bi WHERE id = ?1', c))[0].ten).toBe('Đã xóa');
  });

  it('cron: IP thô > 90 ngày -> NULL (giữ băm, vẫn tìm được), dòng > 365 ngày -> xóa', async () => {
    await db.chayLo([
      { sql: "UPDATE truy_cap SET luc = datetime('now', '-91 days') WHERE thiet_bi_id = ?1 AND ip = '198.51.100.10'", thamSo: [a] },
      { sql: "INSERT INTO truy_cap (thiet_bi_id, ip_bam, ngay, ip, luc) VALUES (?1, 'cu', '2025-01-01', '192.0.2.9', datetime('now', '-400 days'))", thamSo: [a] },
      { sql: "UPDATE thiet_bi SET lan_cuoi = datetime('now', '-91 days') WHERE id = ?1", thamSo: [b] },
    ]);
    await donTruyCap(db);
    const tc = await db.tatCa<{ ip: string | null; ip_bam: string }>('SELECT ip, ip_bam FROM truy_cap WHERE thiet_bi_id = ?1 ORDER BY ip_bam', a);
    expect(tc.find((x) => x.ip_bam === 'cu')).toBeUndefined();
    expect(tc.some((x) => x.ip === null)).toBe(true);
    expect((await ds('q=198.51.100.10')).ds.map((x) => x.ma)).toEqual([a]);
    expect((await db.tatCa<{ ip_cuoi: string | null }>('SELECT ip_cuoi FROM thiet_bi WHERE id = ?1', b))[0].ip_cuoi).toBeNull();
  });
});
