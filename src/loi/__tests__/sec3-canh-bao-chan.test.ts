/**
 * Phase SEC3 (15/11/2026): CẢNH BÁO + CHẶN (= AN3 + SPEC MON-03 / MON-04 / IAM-08).
 * Lõi `src/loi/canh-bao-chan.ts`, migration 0031, Worker `canh-bao.ts` + `khach-la.ts` (studio), studio `an-ninh-chan.ts`.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  anEmail, cauCanhBao, chuoiLocChan, docChoPhep, docLocChan, docLyDoChan, docMucChan, giaoNhau, kiemChanNham, laDangNhapLa, laLoi, mocCuaSo,
  mucWaf, nenBaoLai, noiDungTelegram, phienConMoi, sqlDsChan, tachChoPhep, taoBoDemTuChoi, tieuDeCoDem, trangThaiDong, type MucChan,
} from '../canh-bao-chan';
import { docNguong, loiTruongNguong, NGUONG_MAC_DINH, canhBaoNguong } from '../an-ninh';
import { bienDichChan, docCidr, khopChan } from '../khach-la';
import {
  cronCanhBao, datMoiTruongCanhBao, dongBoWaf, guiHangDoi, kiemDangNhapLa, kiemNguongSauSuKien, xoaBoDemCanhBao, xuLyCanhBaoStudio,
} from '../../../workers/api/src/canh-bao';
import { ghiSuKien, kiemKhach, layBoChan, xoaBoDemChan, xuLyAnNinhStudio } from '../../../workers/api/src/khach-la';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const BAY = Date.parse('2026-11-15T10:07:00Z');
const PHUT = 60_000;
const muc = (s: string): MucChan => { const m = docMucChan(s); if (laLoi(m)) throw new Error(m.loi); return m; };

describe('ngưỡng mở rộng (AN3)', () => {
  it('bản lưu cũ 3 mức đọc được; trường mới có miền riêng; telegram boolean', () => {
    expect(docNguong({ nghi: 5, 'khach-la': 1, chan: 2 })).toEqual({ ...NGUONG_MAC_DINH, nghi: 5, 'khach-la': 1, chan: 2 });
    expect(docNguong({ 'thong-tin': 100_000, cuaSo: 5, lamMoi: 1, tang: 10, telegram: false })).toMatchObject({ 'thong-tin': 100_000, cuaSo: 5, telegram: false });
    expect(docNguong({ cuaSo: 4 })).toBeNull();
    expect(docNguong({ tang: 1001 })).toBeNull();
    expect(docNguong({ telegram: 'co' })).toBeNull();
    expect(docNguong({ chan: 100_001 })).toBeNull();
  });
  it('kiểm tại chỗ: câu lỗi cho ô sai, null cho ô đúng', () => {
    expect(loiTruongNguong('chan', '')).toMatch(/0\.\.100/);
    expect(loiTruongNguong('chan', '1.5')).not.toBeNull();
    expect(loiTruongNguong('chan', '0')).toBeNull();
    expect(loiTruongNguong('cuaSo', '1441')).not.toBeNull();
  });
  it('vượt ngưỡng theo 4 mức (Thông tin có), 0 = tắt', () => {
    expect(canhBaoNguong({ 'thong-tin': 9, chan: 1 }, { ...NGUONG_MAC_DINH, 'thong-tin': 9, chan: 0 })).toEqual([{ muc: 'thong-tin', so: 9, nguong: 9 }]);
  });
  it('thời gian chờ 15 phút hoặc tăng >= 50 %', () => {
    const n = { lamMoi: 15, tang: 50 };
    expect(nenBaoLai(10, null, n, BAY)).toBe(true);
    expect(nenBaoLai(14, { so: 10, luc: BAY - 5 * PHUT }, n, BAY)).toBe(false);
    expect(nenBaoLai(15, { so: 10, luc: BAY - 5 * PHUT }, n, BAY)).toBe(true);
    expect(nenBaoLai(10, { so: 10, luc: BAY - 15 * PHUT }, n, BAY)).toBe(true);
  });
  it('đầu cửa sổ làm tròn khung 5 phút', () => {
    expect(mocCuaSo(BAY, 60)).toBe('2026-11-15 09:05:00');
  });
});

describe('Telegram + đăng nhập lạ', () => {
  it('tin nhắn không có IP, email đã che, có liên kết studio', () => {
    const t = noiDungTelegram({ loai: 'dang-nhap-la', muc: 'nghi', so: 0, nguong: 0, cuaSo: 0, chiTiet: JSON.stringify({ email: 'nguyen@tsumind.com', quocGia: 'US' }), luc: '2026-11-15 10:00:00' }, 'https://studio.vd');
    expect(t).toContain('ng***@tsumind.com');
    expect(t).toContain('17:00');
    expect(t).toContain('https://studio.vd/an-ninh/su-kien');
    expect(t).not.toMatch(/\d+\.\d+\.\d+\.\d+/);
    expect(anEmail('a@b.c')).toBe('a***@b.c');
    expect(cauCanhBao({ loai: 'nguong', muc: 'chan', so: 60, nguong: 50, cuaSo: 60, chiTiet: null })).toContain('60 sự kiện trong 60 phút');
  });
  it('quốc gia mới với tài khoản đã có lịch sử -> lạ; lần đầu -> không', () => {
    expect(laDangNhapLa('US', ['VN'], 3)).toBe(true);
    expect(laDangNhapLa('VN', ['VN'], 3)).toBe(false);
    expect(laDangNhapLa('US', [], 0)).toBe(false);
    expect(laDangNhapLa(null, ['VN'], 3)).toBe(false);
  });
});

describe('chặn: mục, lý do, chống chặn nhầm', () => {
  it('kiểm IPv4 / IPv6 / CIDR / ISO alpha-2', () => {
    expect(muc('1.2.3.4')).toMatchObject({ loai: 'ip', cidr: '1.2.3.4' });
    expect(muc('1.2.3.77/24')).toMatchObject({ loai: 'mang', cidr: '1.2.3.0/24' });
    expect(muc('2001:db8::1')).toMatchObject({ loai: 'ip' });
    expect(muc('cn')).toMatchObject({ loai: 'quoc-gia', quocGia: 'CN' });
    for (const x of ['', '1.2.3', '1.2.3.4/33', 'xx', 'abc', '10.0.0.0/7']) expect(laLoi(docMucChan(x))).toBe(true);
  });
  it('lý do: mẫu bắt buộc; "Khác" cần chữ', () => {
    expect(laLoi(docLyDoChan('', 'x'))).toBe(true);
    expect(laLoi(docLyDoChan('khac', 'ab'))).toBe(true);
    expect(docLyDoChan('spam', '  quá   nhiều ')).toEqual({ mau: 'spam', lyDo: 'quá nhiều' });
  });
  const b = { ipQuanTri: '203.0.113.50', choPhep: ['198.51.100.0/28'] };
  it('lỗi cứng: VN, dải riêng / loopback, IP của chính quản trị, trùng danh sách cho phép', () => {
    expect(kiemChanNham(muc('VN'), 24, b)).toHaveProperty('loi');
    for (const x of ['10.1.2.3', '127.0.0.1', '192.168.0.0/16', '::1', 'fe80::1', '100.64.1.1']) expect(kiemChanNham(muc(x), 24, b)).toHaveProperty('loi');
    expect((kiemChanNham(muc('203.0.113.0/24'), 24, b) as { loi: string }).loi).toMatch(/chính bạn/);
    expect((kiemChanNham(muc('198.51.100.5'), 24, b) as { loi: string }).loi).toMatch(/cho phép/);
    expect((kiemChanNham(muc('198.51.0.0/16'), 24, b) as { loi: string }).loi).toMatch(/cho phép/);
  });
  it('xác nhận lần hai: rộng hơn /16 (v6 /48), quốc gia, vĩnh viễn', () => {
    expect(kiemChanNham(muc('1.2.3.4'), 24, b)).toEqual({ xacNhan: [] });
    expect(kiemChanNham(muc('1.2.0.0/16'), 24, b)).toEqual({ xacNhan: [] });
    expect((kiemChanNham(muc('1.2.0.0/15'), 24, b) as { xacNhan: string[] }).xacNhan).toHaveLength(1);
    expect((kiemChanNham(muc('2001:db8::/47'), 24, b) as { xacNhan: string[] }).xacNhan).toHaveLength(1);
    expect((kiemChanNham(muc('CN'), 0, b) as { xacNhan: string[] }).xacNhan).toHaveLength(2);
  });
  it('phiên Access <= 5 phút', () => {
    expect(phienConMoi(Math.floor(BAY / 1000) - 300, BAY)).toBe(true);
    expect(phienConMoi(Math.floor(BAY / 1000) - 301, BAY)).toBe(false);
    expect(phienConMoi(0, BAY)).toBe(false);
  });
  it('giao nhau hai chiều', () => {
    expect(giaoNhau(docCidr('10.0.0.0/8')!, docCidr('10.1.2.3')!)).toBe(true);
    expect(giaoNhau(docCidr('10.1.2.3')!, docCidr('10.0.0.0/8')!)).toBe(true);
    expect(giaoNhau(docCidr('11.0.0.0/8')!, docCidr('10.1.2.3')!)).toBe(false);
  });
  it('danh sách cho phép: chuẩn hóa, bỏ trùng, ghi chú #, mục sai -> lỗi; khopChan bỏ qua IP cho phép', () => {
    expect(tachChoPhep('1.2.3.4 # văn phòng\n\n5.6.7.0/24, 1.2.3.4')).toEqual(['1.2.3.4', '5.6.7.0/24', '1.2.3.4']);
    expect(docChoPhep(['1.2.3.4', '1.2.3.4', '5.6.7.9/24'])).toEqual({ ds: ['1.2.3.4', '5.6.7.0/24'] });
    expect(laLoi(docChoPhep(['rac']))).toBe(true);
    const bo = bienDichChan([{ ma: 1, cidr: '1.2.3.0/24', quocGia: null, hetHan: null }], ['1.2.3.4']);
    expect(khopChan(bo, '1.2.3.4', null, BAY)).toBeNull();
    expect(khopChan(bo, '1.2.3.5', null, BAY)).toMatchObject({ ma: 1 });
  });
});

describe('danh sách chặn: lọc / sắp / trang', () => {
  it('query URL đối xứng; mặc định đang hiệu lực; tt= rỗng = mọi trạng thái', () => {
    for (const q of ['', 'q=CB-12&loai=ip,mang&tt=het-han,da-huy&sap=tu-choi&chieu=asc&trang=3', 'tt=']) {
      const l = docLocChan(new URLSearchParams(q));
      expect(docLocChan(new URLSearchParams(chuoiLocChan(l)))).toEqual(l);
    }
    expect(docLocChan(new URLSearchParams('')).trangThai).toEqual(['hieu-luc']);
    expect(docLocChan(new URLSearchParams('tt=')).trangThai).toEqual([]);
    expect(docLocChan(new URLSearchParams('sap=DROP&trang=-1'))).toMatchObject({ sap: 'ma', trang: 1 });
  });
  it('SQL: CB-n tìm theo mã; chữ tìm LIKE có thoát; phân trang 25', () => {
    const a = sqlDsChan(docLocChan(new URLSearchParams('q=cb-7')), '2026-11-15 10:00:00');
    expect(a.thamSo).toEqual(['2026-11-15 10:00:00', 7]);
    const b = sqlDsChan(docLocChan(new URLSearchParams('q=50%_&tt=&trang=2')), 'x');
    expect(b.thamSo).toEqual(['%50\\%\\_%']);
    expect(b.sql).toContain('LIMIT 25 OFFSET 25');
  });
  it('trạng thái dòng', () => {
    expect(trangThaiDong({ hetHan: null, huyLuc: null }, BAY)).toBe('hieu-luc');
    expect(trangThaiDong({ hetHan: '2026-11-15 10:00:00', huyLuc: null }, BAY)).toBe('het-han');
    expect(trangThaiDong({ hetHan: null, huyLuc: '2026-11-15 09:00:00' }, BAY)).toBe('da-huy');
  });
  it('bộ đếm từ chối gom 30 s', () => {
    const d = taoBoDemTuChoi();
    d.them(1); d.them(1); d.them(2);
    expect(d.lay(BAY)).toEqual([[1, 2], [2, 1]]);
    d.them(1);
    expect(d.lay(BAY + 10_000)).toBeNull();
    expect(d.lay(BAY + 30_000)).toEqual([[1, 1]]);
  });
  it('WAF: v4 mọi tiền tố >= /8, v6 /12../64; v6 một máy không đẩy', () => {
    expect(mucWaf([{ ma: 1, cidr: '1.2.3.4' }, { ma: 2, cidr: '2001:db8::/48' }, { ma: 3, cidr: '2001:db8::1' }, { ma: 4, cidr: null }]))
      .toEqual([{ ip: '1.2.3.4', comment: 'CB-1' }, { ip: '2001:db8::/48', comment: 'CB-2' }]);
  });
  it('tiêu đề (n) An ninh, không chồng tiền tố', () => {
    expect(tieuDeCoDem(3, 'Studio')).toBe('(3) An ninh - Studio');
    expect(tieuDeCoDem(4, '(3) An ninh - Studio')).toBe('(4) An ninh - Studio');
    expect(tieuDeCoDem(0, '(3) An ninh - Studio')).toBe('Studio');
    expect(tieuDeCoDem(120, 'S')).toBe('(99+) An ninh - S');
    expect(tieuDeCoDem(1, '(1) An ninh - (99+) An ninh - S')).toBe('(1) An ninh - S');
  });
});

describe('migration 0031', () => {
  it('có dòng mã băm', () => {
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0031_canh_bao_chan.sql');
  });
});

describe.skipIf(!coPython())('Worker SEC3 trên SQLite thật (đủ 0031)', () => {
  let db: ReturnType<typeof taoCsdlThat>;
  const tin: Array<{ url: string; body: string }> = [];
  const goiGia = async (url: string, init: RequestInit) => { tin.push({ url, body: String(init.body) }); return new Response('{"ok":true}', { status: 200 }); };
  beforeAll(() => { db = taoCsdlThat(); });
  beforeEach(() => {
    xoaBoDemChan(); xoaBoDemCanhBao(); tin.length = 0;
    datMoiTruongCanhBao({ TELEGRAM_BOT_TOKEN: '123:abcdefghijklmnopqrstuvwxyz', TELEGRAM_CHAT_ID: '-100123', CF_WAF_TOKEN: 't', CF_TAI_KHOAN: 'a'.repeat(32), CF_DS_IP: 'b'.repeat(32) }, goiGia);
  });
  const ok = (d: unknown, s = 200) => new Response(JSON.stringify({ status: 'success', data: d }), { status: s });
  const loi = (s: number, m: string, code?: string) => new Response(JSON.stringify({ status: 'error', message: m, code }), { status: s });
  const ghiNhatKy = (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => ({ sql: 'INSERT INTO nhat_ky (nguoi, hanh_dong, doi_tuong, chi_tiet) VALUES (?1, ?2, ?3, ?4)', thamSo: [nguoi, hanhDong, doiTuong, JSON.stringify(chiTiet ?? null)] });
  const kiemToan = (h: string, d: string | null, truoc: unknown, sau: unknown) => ({ sql: 'INSERT INTO kiem_toan (email, hanh_dong, doi_tuong, truoc, sau) VALUES (?1, ?2, ?3, ?4, ?5)', thamSo: ['qt@xa.vn', h, d, JSON.stringify(truoc), JSON.stringify(sau)] });
  const st = (p: string[], m: string, than: Record<string, unknown> = {}, q = '', o: { iat?: number; ip?: string } = {}) => xuLyAnNinhStudio(p, m, {
    db, email: 'qt@xa.vn', quanTri: true, giamSat: true, anNinh: { xem: true, chan: true }, url: new URL(`https://noi-bo/api/studio/${p.join('/')}${q}`),
    than: async () => than, ok, loi, ghiNhatKy, kiemToan, ipQuanTri: o.ip ?? '203.0.113.50', phienIat: o.iat ?? Math.floor(Date.now() / 1000),
  });
  const cb = (p: string[], m: string, than: Record<string, unknown> = {}) => xuLyCanhBaoStudio(p, m, {
    db, email: 'gs@xa.vn', bayGio: Date.now(), url: new URL(`https://noi-bo/api/studio/${p.join('/')}`), anNinh: { xem: true, chan: true, nguong: true },
    ok, loi, ghiNhatKy, than: async () => than,
  });
  const json = async (r: Response | null) => { const b = await r!.json(); return { s: r!.status, ...b }; };

  it('chặn: mẫu bắt buộc, chống tự chặn, cho phép, trùng -> 409, rộng -> 428 tới khi xác nhận + phiên mới', async () => {
    expect((await json(await st(['chan-ip'], 'POST', { muc: '198.51.100.9', gio: 24 }))).s).toBe(400);
    expect((await json(await st(['chan-ip'], 'POST', { muc: '203.0.113.50', mau: 'spam' }))).message).toMatch(/chính bạn/);
    const a = await json(await st(['chan-ip'], 'POST', { muc: '198.51.100.9', gio: 24, mau: 'tan-cong', lyDo: 'dò quét' }));
    expect(a.s).toBe(201);
    expect((await json(await st(['chan-ip'], 'POST', { muc: '198.51.100.9', mau: 'spam' }))).s).toBe(409);
    const r1 = await json(await st(['chan-ip'], 'POST', { muc: '100.0.0.0/12', mau: 'spam' }));
    expect([r1.s, r1.code]).toEqual([428, 'can-xac-nhan']);
    const r2 = await json(await st(['chan-ip'], 'POST', { muc: '100.0.0.0/12', mau: 'spam', xacNhan: true }, '', { iat: Math.floor(Date.now() / 1000) - 900 }));
    expect([r2.s, r2.code]).toEqual([428, 'phien-cu']);
    expect((await json(await st(['chan-ip'], 'POST', { muc: '100.0.0.0/12', mau: 'spam', xacNhan: true }))).s).toBe(201);
    // Danh sách cho phép: thêm mục trùng IP vừa chặn -> người dùng đó vào lại; chặn mục trùng cho phép -> 400.
    expect((await json(await st(['an-ninh', 'cho-phep'], 'PUT', { ds: ['198.51.100.9', 'rac'] }))).s).toBe(400);
    expect((await json(await st(['an-ninh', 'cho-phep'], 'PUT', { ds: ['198.51.100.9'] }))).data).toEqual({ ds: ['198.51.100.9'] });
    expect((await json(await st(['chan-ip'], 'POST', { muc: '198.51.100.0/24', mau: 'spam' }))).message).toMatch(/cho phép/);
    const yc = (ip: string) => new Request('https://noi-bo/api/the-gioi', { headers: { 'cf-connecting-ip': ip } });
    expect(await kiemKhach(yc('198.51.100.9'), db, () => {})).toBeNull();
    expect((await kiemKhach(yc('100.1.2.3'), db, () => {}))?.status).toBe(403);
    const kt = await db.tatCa<{ hanh_dong: string }>("SELECT hanh_dong FROM kiem_toan WHERE hanh_dong IN ('chan-ip', 'sua-cho-phep-ip') ORDER BY id");
    expect(kt.map((x) => x.hanh_dong)).toEqual(['chan-ip', 'chan-ip', 'sua-cho-phep-ip']);
  });

  it('danh sách: trang + tổng + lọc; lượt bị từ chối ghi gom; hủy hàng loạt giữ dòng + lý do; phiên bản tăng', async () => {
    const [pb0] = await db.tatCa<{ so: number }>('SELECT so FROM phien_ban_chan');
    const l = await json(await st(['chan-ip'], 'GET', {}, '?v=2&loai=mang'));
    expect(l.data).toMatchObject({ tong: 1, soTrang: 1 });
    const ma = l.data.ds[0].ma as number;
    const yc = new Request('https://noi-bo/api/the-gioi', { headers: { 'cf-connecting-ip': '100.2.3.4' } });
    const hoan: Promise<unknown>[] = [];
    for (let i = 0; i < 3; i += 1) await kiemKhach(yc, db, (p) => hoan.push(p));
    await Promise.all(hoan);
    const [r] = await db.tatCa<{ n: number }>('SELECT so_tu_choi AS n FROM chan_ip WHERE ma = ?1', ma);
    expect(r.n).toBeGreaterThanOrEqual(1); // lượt đầu ghi ngay, các lượt sau gom 30 s
    expect((await json(await st(['chan-ip', 'huy'], 'POST', { ma: [ma], lyDo: 'x' }))).s).toBe(400);
    expect((await json(await st(['chan-ip', 'huy'], 'POST', { ma: [ma, 99999], lyDo: 'nhầm nhà mạng' }))).data).toEqual({ ma: [ma] });
    const h = await json(await st(['chan-ip'], 'GET', {}, '?v=2&tt=da-huy'));
    expect(h.data.ds[0]).toMatchObject({ ma, huyBoi: 'qt@xa.vn', huyLyDo: 'nhầm nhà mạng' });
    expect((await json(await st(['chan-ip', String(ma)], 'PUT', { gio: 1 }))).s).toBe(409);
    expect((await kiemKhach(yc, db, () => {}))).toBeNull();
    const [pb1] = await db.tatCa<{ so: number }>('SELECT so FROM phien_ban_chan');
    expect(pb1.so).toBeGreaterThan(pb0.so);
    // Cột đếm KHÔNG tăng phiên bản.
    await db.chayLo([{ sql: 'UPDATE chan_ip SET so_tu_choi = so_tu_choi + 1', thamSo: [] }]);
    expect((await db.tatCa<{ so: number }>('SELECT so FROM phien_ban_chan'))[0].so).toBe(pb1.so);
  });

  it('ước tính ảnh hưởng: trực tuyến 15 phút + 24 giờ theo IP / dải / quốc gia', async () => {
    await db.chayLo([
      { sql: "INSERT INTO truy_cap (thiet_bi_id, ip_bam, ngay, ip, quoc_gia, luc) VALUES ('t1', 'b1', '2026-11-15', '192.0.2.10', 'US', datetime('now'))", thamSo: [] },
      { sql: "INSERT INTO truy_cap (thiet_bi_id, ip_bam, ngay, ip, quoc_gia, luc) VALUES ('t2', 'b2', '2026-11-15', '192.0.2.11', 'US', datetime('now', '-2 hours'))", thamSo: [] },
    ]);
    expect((await json(await st(['chan-ip', 'xem'], 'GET', {}, '?muc=192.0.2.0/24'))).data).toMatchObject({ tbTrucTuyen: 1, tb24h: 2 });
    expect((await json(await st(['chan-ip', 'xem'], 'GET', {}, '?muc=US'))).data).toMatchObject({ loai: 'quoc-gia', tb24h: 2 });
  });

  it('vượt ngưỡng -> một cảnh báo (chống lặp), Telegram gửi, xác nhận tắt; tăng >= 50 % báo lại', async () => {
    await db.chayLo([{ sql: "INSERT INTO cau_hinh (khoa, gia_tri, cap_nhat_luc, sua_boi) VALUES ('nguong_an_ninh', ?1, datetime('now'), 'qt') ON CONFLICT (khoa) DO UPDATE SET gia_tri = excluded.gia_tri", thamSo: [JSON.stringify({ ...NGUONG_MAC_DINH, chan: 3 })] }]);
    await db.chayLo([{ sql: 'DELETE FROM an_ninh_tong', thamSo: [] }, { sql: 'DELETE FROM canh_bao_an_ninh', thamSo: [] }]);
    xoaBoDemCanhBao();
    const t = Date.now();
    // Sự kiện đầu kiểm (1 < 3, chưa báo) rồi isolate nghỉ 30 s; lượt kiểm kế tiếp (ở đây: cron / sự kiện sau 30 s) thấy 3.
    for (let i = 0; i < 3; i += 1) await ghiSuKien(db, { loai: `thu-${i}`, muc: 'chan', ip: `192.0.2.${i}`, quocGia: null, tuyen: 'GET /x', ua: null }, t);
    expect(await db.tatCa("SELECT 1 FROM canh_bao_an_ninh WHERE loai = 'nguong'")).toHaveLength(0);
    await cronCanhBao(db, t + 1000);
    const ds = await db.tatCa<{ loai: string; so: number; telegram: string }>("SELECT loai, so, telegram FROM canh_bao_an_ninh WHERE loai = 'nguong'");
    expect(ds).toEqual([{ loai: 'nguong', so: 3, telegram: 'da-gui' }]);
    expect(tin.some((x) => x.url.includes('api.telegram.org/bot123:') && !/192\.0\.2/.test(x.body))).toBe(true);
    // Lần kiểm sau (hết 30 s isolate) cùng số -> không báo lại.
    xoaBoDemCanhBao();
    await kiemNguongSauSuKien(db, t + 31_000);
    expect(await db.tatCa("SELECT 1 FROM canh_bao_an_ninh WHERE loai = 'nguong'")).toHaveLength(1);
    for (let i = 3; i < 5; i += 1) await ghiSuKien(db, { loai: `thu-${i}`, muc: 'chan', ip: `192.0.2.${i}`, quocGia: null, tuyen: 'GET /x', ua: null }, t + 62_000);
    xoaBoDemCanhBao();
    await kiemNguongSauSuKien(db, t + 63_000); // 5 >= 3 x 1.5 -> báo lại trong thời gian chờ
    expect(await db.tatCa("SELECT 1 FROM canh_bao_an_ninh WHERE loai = 'nguong'")).toHaveLength(2);
    const g = await json(await cb(['an-ninh', 'canh-bao'], 'GET'));
    expect(g.data.soChua).toBeGreaterThanOrEqual(2);
    expect((await json(await cb(['an-ninh', 'canh-bao', 'xac-nhan'], 'POST', { id: 'het' }))).data.so).toBeGreaterThanOrEqual(2);
    expect((await json(await cb(['an-ninh', 'canh-bao'], 'GET'))).data.soChua).toBe(0);
  });

  it('đổi cấu hình nhạy cảm (trigger kiểm toán) + đăng nhập quốc gia lạ -> cảnh báo; Telegram tắt -> tat', async () => {
    await db.chayLo([kiemToan('dat-vai-tro', 'a@xa.vn', [], ['quan-tri']), kiemToan('xuat-csv-nguoi-choi', null, null, null)]);
    expect(await db.tatCa("SELECT 1 FROM canh_bao_an_ninh WHERE loai = 'cau-hinh' AND telegram = 'cho'")).toHaveLength(1);
    await db.chayLo([
      { sql: "INSERT INTO dang_nhap_studio (email, ip, quoc_gia, ngay) VALUES ('a@xa.vn', '1.1.1.1', 'VN', '2026-11-10')", thamSo: [] },
      { sql: "INSERT INTO dang_nhap_studio (email, ip, quoc_gia, ngay) VALUES ('a@xa.vn', '2.2.2.2', 'SG', '2026-11-15')", thamSo: [] },
    ]);
    const [moi] = await db.tatCa<{ id: number }>("SELECT id FROM dang_nhap_studio WHERE quoc_gia = 'SG'");
    await kiemDangNhapLa(db, 'a@xa.vn', 'SG', moi.id);
    expect(await db.tatCa("SELECT 1 FROM canh_bao_an_ninh WHERE loai = 'dang-nhap-la'")).toHaveLength(1);
    expect(await db.tatCa("SELECT 1 FROM canh_bao_an_ninh WHERE telegram = 'cho'")).toHaveLength(0); // đã gửi cả hai
    datMoiTruongCanhBao({}, goiGia);
    await db.chayLo([kiemToan('sua-chan-tu-dong', null, null, null)]);
    await guiHangDoi(db);
    expect(await db.tatCa("SELECT 1 FROM canh_bao_an_ninh WHERE telegram = 'tat'")).toHaveLength(1);
  });

  it('WAF: đẩy CIDR còn hiệu lực một lần theo phiên bản; lỗi API ghi trạng thái', async () => {
    const tt = await dongBoWaf(db, Date.now(), true);
    expect(tt).toMatchObject({ loi: null });
    const goiWaf = tin.filter((x) => x.url.includes('/rules/lists/'));
    expect(goiWaf).toHaveLength(1);
    await dongBoWaf(db); // cùng phiên bản, chưa tới 14 phút -> không gọi
    expect(tin.filter((x) => x.url.includes('/rules/lists/'))).toHaveLength(1);
    datMoiTruongCanhBao({ CF_WAF_TOKEN: 't', CF_TAI_KHOAN: 'a'.repeat(32), CF_DS_IP: 'b'.repeat(32) }, async () => new Response('{"errors":[{"message":"token sai"}]}', { status: 403 }));
    expect((await dongBoWaf(db, Date.now(), true))?.loi).toMatch(/403: token sai/);
    expect((await json(await cb(['an-ninh', 'ket-noi'], 'GET'))).data).toMatchObject({ telegram: { cauHinh: false }, waf: { cauHinh: true } });
  });

  it('bộ đệm: layBoChan đọc lại sau 5 s khi phiên bản đổi', async () => {
    const t = Date.now();
    await layBoChan(db, t);
    await db.chayLo([{ sql: "INSERT INTO chan_ip (cidr, boi) VALUES ('192.0.2.77', 'thu')", thamSo: [] }]);
    expect((await layBoChan(db, t + 1000)).ds.some((q) => q.cidr && q.cidr.tien === 32 && q.cidr.mang === docCidr('192.0.2.77')!.mang)).toBe(false);
    expect((await layBoChan(db, t + 5001)).ds.some((q) => q.cidr && q.cidr.mang === docCidr('192.0.2.77')!.mang)).toBe(true);
  });
});
