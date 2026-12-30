/**
 * Phase SEC2 (14/11/2026): AN NINH THỜI GIAN THỰC + BIỂU ĐỒ (= AN2 + biểu đồ chặn theo mã thiết bị AN-A).
 * Lõi `src/loi/an-ninh-tong-hop.ts`, migration 0030 (trigger cộng dồn), tuyến `workers/api/src/an-ninh.ts`, kênh `truc-tiep.ts`,
 * trạm `TramAnNinh` (`workers/phong`), studio `an-ninh-truc-tiep.ts` + `bieu-do-cot.ts`.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import {
  canHoiDinhKy, canNoi, chonBuoc, chongCot, chuoiBoLoc, chuyenTruc, congTrucTiep, cotTheoBuoc, dauKhung, docBoLoc, docTinTram, kiemDongTrucTiep,
  laNguonTram, MAY_TRUC_DAU, mauKpi, phanTramNguong, sqlTongHop, taoBoGom, treNoiLai, veTuGiaoThuc, type MayTruc, type SuKienTruc,
} from '../an-ninh-tong-hop';
import { MUC_AN_NINH } from '../an-ninh';
import { GOC_STUDIO, GOC_TRO_CHOI } from '../ten-mien';
import { donTongHop, xuLyAnNinhQ2 } from '../../../workers/api/src/an-ninh';
import { ghiSuKien, xoaBoDemChan } from '../../../workers/api/src/khach-la';
import { choTrucTiep, datHenTrucTiep, datKenhTrucTiep, datLaiTrucTiep } from '../../../workers/api/src/truc-tiep';
import { docVe, docVeTram, taoVe, taoVeTram } from '../../../workers/api/src/ve-phong';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const GIO = 3_600_000;
const NGAY = 24 * GIO;
const BAY = Date.parse('2026-11-14T10:07:00Z');
const sp = (q: string) => new URLSearchParams(q);

describe('độ phân giải + khung', () => {
  it('chọn bước tự động: <= 24 giờ trong 48 giờ -> 5 phút; <= 14 ngày -> giờ; dài hơn -> ngày', () => {
    expect(chonBuoc(BAY - GIO, BAY, BAY)).toBe('5p');
    expect(chonBuoc(BAY - NGAY, BAY, BAY)).toBe('5p');
    expect(chonBuoc(BAY - 3 * NGAY, BAY - 2.5 * NGAY, BAY)).toBe('gio'); // ngắn nhưng ngoài 48 giờ: bảng 5 phút đã xóa
    expect(chonBuoc(BAY - 7 * NGAY, BAY, BAY)).toBe('gio');
    expect(chonBuoc(BAY - 30 * NGAY, BAY, BAY)).toBe('ngay');
  });
  it('khung ngày = nửa đêm giờ VN (17:00 UTC hôm trước)', () => {
    expect(new Date(dauKhung(BAY, 'ngay')).toISOString()).toBe('2026-11-13T17:00:00.000Z');
    expect(new Date(dauKhung(BAY, '5p')).toISOString()).toBe('2026-11-14T10:05:00.000Z');
    expect(new Date(dauKhung(BAY, 'gio')).toISOString()).toBe('2026-11-14T10:00:00.000Z');
  });
});

describe('bộ lọc <-> query URL', () => {
  it('mặc định 24 giờ, mọi nguồn; rác bị bỏ; quốc gia viết hoa', () => {
    const l = docBoLoc(sp('khung=xyz&nguon=abc&muc=chan,rac&loai=DROP TABLE&qg=vn&ip=1.2.3.4<script>'), BAY);
    expect(l).toMatchObject({ khung: '24h', tu: BAY - NGAY, den: BAY, nguon: ['may-chu', 'may-khach'], muc: ['chan'], loai: null, quocGia: 'VN', ip: null });
  });
  it('đối xứng: docBoLoc(chuoiBoLoc(l)) = l (khung nhanh + tùy chỉnh)', () => {
    for (const q of ['khung=7d&nguon=may-chu&muc=chan,nghi&loai=khach-la&qg=US&ip=113.161.', 'khung=tuy-chinh&tu=2026-11-10T08:30&den=2026-11-12T00:00', '']) {
      const l = docBoLoc(sp(q), BAY);
      expect(docBoLoc(sp(chuoiBoLoc(l)), BAY)).toEqual(l);
    }
    expect(chuoiBoLoc(docBoLoc(sp(''), BAY))).toBe('');
  });
  it('tùy chỉnh: giờ VN; ngược -> 1 giờ; tương lai kẹp về bây giờ; xa hơn 90 ngày kẹp', () => {
    const l = docBoLoc(sp('khung=tuy-chinh&tu=2026-11-10T08:30&den=2026-11-12T00:00'), BAY);
    expect(new Date(l.tu).toISOString()).toBe('2026-11-10T01:30:00.000Z');
    expect(docBoLoc(sp('khung=tuy-chinh&tu=2026-11-12&den=2026-11-11'), BAY).tu).toBe(Date.parse('2026-11-11T00:00:00+07:00') - GIO);
    expect(docBoLoc(sp('khung=tuy-chinh&den=2030-01-01'), BAY).den).toBe(BAY);
    expect(docBoLoc(sp('khung=tuy-chinh&tu=2020-01-01'), BAY).tu).toBe(BAY - 90 * NGAY);
    expect(docBoLoc(sp('khung=hom-nay'), BAY).tu).toBe(Date.parse('2026-11-14T00:00:00+07:00'));
  });
  it('SQL: không lọc chi tiết -> bảng tổng; loại / quốc gia / IP -> bảng thô; tham số đánh số liên tục', () => {
    const a = sqlTongHop(docBoLoc(sp('khung=7d&muc=chan'), BAY), 'gio');
    expect(a.sql).toContain('FROM an_ninh_tong');
    expect(a.sql).not.toContain('su_kien_an_ninh');
    const b = sqlTongHop(docBoLoc(sp('khung=1h&ip=113.161.&qg=VN'), BAY), '5p');
    expect(b.sql).toContain('FROM su_kien_an_ninh');
    expect(b.sql).toContain('ip LIKE');
    expect(b.sql).not.toContain('tin_hieu'); // máy khách không có IP / quốc gia
    for (const q of [a, b]) expect(Math.max(...[...q.sql.matchAll(/\?(\d+)/g)].map((m) => Number(m[1])))).toBe(q.thamSo.length);
  });
});

describe('dữ liệu cột', () => {
  it('khung thiếu = 0; ngày gộp từ hàng giờ theo nửa đêm VN; dòng ngoài khoảng / khóa lạ bị bỏ', () => {
    const tu = Date.parse('2026-11-11T17:00:00Z'); const den = Date.parse('2026-11-13T17:00:00Z');
    const d = cotTheoBuoc([
      { moc: '2026-11-11 16:00:00', muc: 'chan', so: 9 }, // trước khoảng
      { moc: '2026-11-11 17:00:00', muc: 'chan', so: 2 },
      { moc: '2026-11-12 16:00:00', muc: 'nghi', so: 3 }, // vẫn ngày 12/11 giờ VN
      { moc: '2026-11-12 17:00:00', muc: 'chan', so: 1 }, // sang ngày 13/11 giờ VN
      { moc: '2026-11-12 18:00:00', muc: 'la', so: 5 },
    ], tu, den, 'ngay', MUC_AN_NINH);
    expect(d.moc).toHaveLength(2);
    expect(d.so.chan).toEqual([2, 1]);
    expect(d.so.nghi).toEqual([3, 0]);
  });
  it('xếp chồng: ẩn chuỗi -> góp 0, trục Y co lại', () => {
    const d = { buoc: 'gio' as const, moc: [0, 3600], so: { chan: [5, 1], nghi: [20, 2] } };
    expect(chongCot(d, ['chan', 'nghi'], new Set(['chan', 'nghi'] as const)).max).toBe(25);
    const an = chongCot(d, ['chan', 'nghi'], new Set(['chan'] as const));
    expect(an.max).toBe(5);
    expect(an.chong).toEqual([[5, 1], [5, 1]]);
  });
  it('sự kiện trực tiếp: cộng đúng khung; khung nhanh CUỘN khi sang khung mới; tùy chỉnh trong quá khứ bỏ qua', () => {
    const d = cotTheoBuoc([], BAY - 15 * 60_000, BAY, '5p', MUC_AN_NINH);
    const n = d.moc.length;
    expect(congTrucTiep(d, 'chan', BAY - 60_000, true)).toBe(true);
    expect(d.so.chan.at(-1)).toBe(1);
    expect(congTrucTiep(d, 'nghi', BAY + 6 * 60_000, true)).toBe(true);
    expect(d.moc).toHaveLength(n);
    expect(d.so.nghi.at(-1)).toBe(1);
    expect(d.so.chan.at(-2)).toBe(1);
    expect(congTrucTiep(d, 'chan', BAY + 60 * 60_000, false)).toBe(false);
    expect(congTrucTiep(d, 'chan', BAY - 5 * GIO, true)).toBe(false);
  });
  it('KPI: vàng >= 80 %, đỏ >= 100 % ngưỡng; ngưỡng 0 = tắt', () => {
    expect([mauKpi(39, 50), mauKpi(40, 50), mauKpi(50, 50), mauKpi(999, 0)]).toEqual(['xanh', 'vang', 'do', 'xanh']);
    expect(phanTramNguong(40, 50)).toBe(80);
    expect(phanTramNguong(3, 0)).toBeNull();
  });
});

describe('kênh trực tiếp - máy khách', () => {
  it('backoff 1 -> 30 s, jitter +-20 %, không vượt 30 s', () => {
    expect(treNoiLai(0, 0.5)).toBe(1000);
    expect(treNoiLai(0, 0)).toBe(800);
    expect(treNoiLai(0, 0.999)).toBeLessThanOrEqual(1200);
    expect(treNoiLai(4, 0.5)).toBe(16_000);
    for (const r of [0, 0.5, 1]) expect(treNoiLai(50, r)).toBeLessThanOrEqual(30_000);
    expect(treNoiLai(5, 0)).toBe(24_000);
  });
  it('máy trạng thái: 3 lỗi liên tiếp -> Mất kết nối + hỏi 15 s; ẩn thẻ / tạm dừng -> dừng hẳn; quay lại -> nối; quá 3 kết nối không tự nối', () => {
    const chay = (ds: SuKienTruc[], m: MayTruc = MAY_TRUC_DAU) => ds.reduce(chuyenTruc, m);
    expect(chay(['mo']).tt).toBe('truc-tiep');
    expect(chay(['mo', 'dong']).tt).toBe('dang-noi-lai');
    const mat = chay(['mo', 'dong', 'dong', 'dong']);
    expect(mat.tt).toBe('mat-ket-noi');
    expect(canHoiDinhKy(mat)).toBe(true);
    expect(chay(['dong'], mat).lanLoi).toBe(4);
    expect(chay(['mo'], mat)).toMatchObject({ tt: 'truc-tiep', lanLoi: 0 });
    const an = chay(['mo', 'an']);
    expect(an.tt).toBe('tam-dung');
    expect(canNoi(an)).toBe(false);
    expect(chay(['dong'], an)).toEqual(an); // đóng do chính mình ẩn - không tính lỗi
    expect(chay(['hien'], an).tt).toBe('dang-noi');
    const dung = chay(['mo', 'tam-dung', 'an', 'hien']);
    expect(canNoi(dung)).toBe(false); // người dùng tạm dừng: hiện lại thẻ vẫn dừng
    expect(chay(['tiep-tuc'], dung).tt).toBe('dang-noi');
    const qua = chay(['qua-gioi-han', 'dong', 'an', 'hien']);
    expect(qua.tt).toBe('qua-gioi-han');
    expect(canNoi(qua)).toBe(false);
  });
  it('tin trạm: chỉ nhận đúng hình; dòng hỏng bị lọc', () => {
    const dong = { nguon: 'su-kien', id: 7, loai: 'khach-la', muc: 'khach-la', ip: '1.2.3.4', quocGia: 'VN', thietBi: null, chiTiet: null, ai: null, luc: '2026-11-14 10:00:00' };
    expect(docTinTram(JSON.stringify({ t: 'su-kien', ds: [dong, { ...dong, muc: 'xau' }, { ...dong, luc: 'hom qua' }] }))).toEqual({ t: 'su-kien', ds: [dong] });
    expect(docTinTram('pong')).toBeNull();
    expect(docTinTram(JSON.stringify({ t: 'su-kien', ds: [] }))).toBeNull();
    expect(kiemDongTrucTiep({ ...dong, nguon: 'dang-nhap' })).toBeNull(); // IP cán bộ không bao giờ đi qua trạm
    expect(kiemDongTrucTiep({ ...dong, ai: 'ai@xa.vn' })?.ai).toBeNull();
  });
});

describe('kênh trực tiếp - Worker', () => {
  afterEach(() => { datLaiTrucTiep(); });
  it('bộ gom 2 s: một lô cho mọi sự kiện trong cửa sổ; đầy thì gửi ngay; lỗi gửi nuốt im', async () => {
    const hen: Array<() => void> = [];
    const gui = vi.fn(async (_ds: number[]) => { throw new Error('tram vang'); });
    const g = taoBoGom<number>(gui, 2000, 3, (f) => { hen.push(f); });
    const p1 = g.them(1); const p2 = g.them(2);
    expect(p1).toBe(p2);
    expect(gui).not.toHaveBeenCalled();
    hen[0]();
    await p1;
    expect(gui).toHaveBeenCalledWith([1, 2]);
    void g.them(3); void g.them(4); const p = g.them(5); // đầy 3 -> gửi ngay, không chờ hẹn
    await p;
    expect(gui).toHaveBeenLastCalledWith([3, 4, 5]);
    const p6 = g.them(6);
    hen[1](); // hẹn của lô đã gửi sớm không được gửi non lô mới
    expect(g.cho()).toBe(1);
    hen[2](); await p6;
    expect(gui).toHaveBeenLastCalledWith([6]);
  });
  it('vé trạm: 60 s, mang email + cờ quản trị; vé phòng không dùng thay được (và ngược lại); giao thức con đúng dạng', async () => {
    const bi = 'k'.repeat(40);
    const ve = await taoVeTram(bi, 'qt@xa.vn', true, BAY);
    expect(await docVeTram(bi, ve, BAY + 59_000)).toEqual({ email: 'qt@xa.vn', quanTri: true });
    expect(await docVeTram(bi, ve, BAY + 61_000)).toBeNull();
    expect(await docVeTram('x'.repeat(40), ve, BAY)).toBeNull();
    expect(await docVeTram(bi, await taoVe(bi, 'tb-1', BAY), BAY)).toBeNull();
    expect(await docVe(bi, ve, BAY)).toBeNull();
    expect(veTuGiaoThuc(`an-ninh, ${ve}`)).toBe(ve);
    expect(veTuGiaoThuc(ve)).toBeNull();
    expect(veTuGiaoThuc(`chat, ${ve}`)).toBeNull();
    expect(laNguonTram(GOC_STUDIO)).toBe(true);
    expect(laNguonTram('https://abc123.tsudev-nuicam3d-studio.pages.dev')).toBe(true);
    expect(laNguonTram(GOC_TRO_CHOI)).toBe(false); // trang trò chơi không mở được trạm
    expect(laNguonTram('https://ke-xau.vn')).toBe(false);
  });
});

describe.skipIf(!coPython())('Worker SEC2 trên SQLite thật (đủ migration 0030)', { timeout: 180_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(() => { db = taoCsdlThat(); xoaBoDemChan(); });
  const ngu = (p: string[], m: string, q = '', o: { phienKhoa?: string; giamSat?: boolean } = {}) => ({
    db, email: 'qt@xa.vn', quanTri: o.giamSat ? false : true, giamSat: true, url: new URL(`https://noi-bo/api/studio/${p.join('/')}${q}`),
    bayGio: Date.now(), chuSoHuu: [], than: async () => ({}), phienKhoa: o.phienKhoa,
    ok: (d: unknown, s = 200) => new Response(JSON.stringify({ status: 'success', data: d }), { status: s }),
    loi: (s: number, mes: string) => new Response(JSON.stringify({ status: 'error', message: mes }), { status: s }),
    ghiNhatKy: () => ({ sql: 'SELECT 1', thamSo: [] }),
  });
  const goi = async (p: string[], m = 'GET', q = '', o: Parameters<typeof ngu>[3] = {}) => {
    const r = await xuLyAnNinhQ2(p, m, ngu(p, m, q, o));
    return { s: r!.status, d: (await r!.json()).data };
  };
  const sk = (loai: string, muc: 'chan' | 'nghi' | 'khach-la' | 'thong-tin', ip: string, qg = 'VN') =>
    ghiSuKien(db, { loai, muc, ip, quocGia: qg, tuyen: `GET /${loai}/${ip}`, ua: 'thu' });

  it('trigger 0030: mỗi sự kiện / tín hiệu cộng một vào khung giờ + khung 5 phút, đúng nguồn', async () => {
    await sk('khach-la', 'khach-la', '198.51.100.1');
    await sk('ip-bi-chan', 'chan', '198.51.100.2');
    await sk('ip-bi-chan', 'chan', '203.0.113.9', 'US');
    await db.chayLo([{ sql: "INSERT INTO tin_hieu (thiet_bi_id, loai) VALUES ('tb', 'devtools')", thamSo: [] }]);
    const r = await db.tatCa<{ buoc: string; nguon: string; muc: string; n: number }>('SELECT buoc, nguon, muc, SUM(so) AS n FROM an_ninh_tong GROUP BY buoc, nguon, muc ORDER BY 1, 2, 3');
    expect(r).toEqual([
      { buoc: '5p', nguon: 'may-chu', muc: 'chan', n: 2 }, { buoc: '5p', nguon: 'may-chu', muc: 'khach-la', n: 1 }, { buoc: '5p', nguon: 'may-khach', muc: 'nghi', n: 1 },
      { buoc: 'gio', nguon: 'may-chu', muc: 'chan', n: 2 }, { buoc: 'gio', nguon: 'may-chu', muc: 'khach-la', n: 1 }, { buoc: 'gio', nguon: 'may-khach', muc: 'nghi', n: 1 },
    ]);
    const [m] = await db.tatCa<{ moc: string }>("SELECT moc FROM an_ninh_tong WHERE buoc = '5p' LIMIT 1");
    expect(Number(m.moc.slice(14, 16)) % 5).toBe(0);
  });
  it('giây đầu của khung 5 phút: sự kiện vừa ghi có trong biểu đồ; khung bắt đầu đúng `den` thì không', async () => {
    const dau = Date.parse('2026-01-02T03:05:00Z');
    await db.chayLo([{ sql: "INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so) VALUES ('5p', '2026-01-02 03:05:00', 'may-chu', 'chan', 7)", thamSo: [] }]);
    const dem = async (den: number) => {
      const l = { khung: '1h' as const, tu: den - 3_600_000, den, nguon: ['may-chu' as const], muc: [], loai: null, quocGia: null, ip: null };
      const q = sqlTongHop(l, '5p');
      const dong = await db.tatCa<{ moc: string; muc: string; so: number }>(q.sql, ...q.thamSo);
      return cotTheoBuoc(dong, l.tu, l.den, '5p', ['chan']).so.chan.reduce((x, y) => x + y, 0);
    };
    expect(await dem(dau + 400)).toBe(7);
    expect(await dem(dau)).toBe(0);
  });
  it('tuyến tong-hop: bảng tổng + KPI; lọc IP / quốc gia đọc bảng thô; nguồn máy khách', async () => {
    const a = await goi(['an-ninh', 'tong-hop'], 'GET', '?khung=1h');
    expect(a.s).toBe(200);
    expect(a.d.cot.buoc).toBe('5p');
    const tong = (k: string) => (a.d.cot.so[k] as number[]).reduce((x, y) => x + y, 0);
    expect([tong('chan'), tong('khach-la'), tong('nghi')]).toEqual([2, 1, 1]);
    expect(a.d.kpi).toMatchObject({ dem60: { chan: 2, 'khach-la': 1, nghi: 1, 'thong-tin': 0 }, chan24h: 2, ipDangChan: 0, maDangChan: 0 });
    const us = await goi(['an-ninh', 'tong-hop'], 'GET', '?khung=24h&qg=US');
    expect((us.d.cot.so.chan as number[]).reduce((x, y) => x + y, 0)).toBe(1);
    expect((us.d.cot.so.nghi as number[]).reduce((x, y) => x + y, 0)).toBe(0);
    const ip = await goi(['an-ninh', 'tong-hop'], 'GET', '?khung=24h&ip=198.51.100.');
    expect((ip.d.cot.so.chan as number[]).reduce((x, y) => x + y, 0) + (ip.d.cot.so['khach-la'] as number[]).reduce((x, y) => x + y, 0)).toBe(2);
    const kh = await goi(['an-ninh', 'tong-hop'], 'GET', '?khung=7d&nguon=may-khach');
    expect(kh.d.cot.buoc).toBe('gio');
    expect((kh.d.cot.so.nghi as number[]).reduce((x, y) => x + y, 0)).toBe(1);
    expect((kh.d.cot.so.chan as number[]).reduce((x, y) => x + y, 0)).toBe(0);
  });
  it('tuyến chan-tb: vi phạm có mã theo bậc + 10 mã nhiều nhất (vi phạm chỉ theo IP không tính)', async () => {
    const luc = new Date(Date.now() - 60_000).toISOString().slice(0, 19).replace('T', ' ');
    await db.chayLo([
      { sql: "INSERT INTO vi_pham_tan_suat (ma_tb, ip, loai, dem, muc, luc) VALUES ('AAAA1111', '1.1.1.1', 'api', 300, 1, ?1)", thamSo: [luc] },
      { sql: "INSERT INTO vi_pham_tan_suat (ma_tb, ip, loai, dem, muc, luc) VALUES ('AAAA1111', '1.1.1.1', 'api', 300, 2, ?1)", thamSo: [luc] },
      { sql: "INSERT INTO vi_pham_tan_suat (ma_tb, ip, loai, dem, muc, luc) VALUES ('BBBB2222', NULL, 'trang', 90, 4, ?1)", thamSo: [luc] },
      { sql: "INSERT INTO vi_pham_tan_suat (ma_tb, ip, loai, dem, muc, luc) VALUES (NULL, '9.9.9.9', 'ip', 9000, 3, ?1)", thamSo: [luc] },
    ]);
    const r = await goi(['an-ninh', 'chan-tb'], 'GET', '?khung=24h');
    expect(r.s).toBe(200);
    const t = (k: string) => (r.d.cot.so[k] as number[]).reduce((x, y) => x + y, 0);
    expect([t('1'), t('2'), t('3'), t('4')]).toEqual([1, 1, 0, 1]);
    expect(r.d.top.map((x: { ma: string; lan: number; bac: number }) => [x.ma, x.lan, x.bac])).toEqual([['AAAA1111', 2, 2], ['BBBB2222', 1, 4]]);
  });
  it('vé trực tiếp: thiếu khóa -> 503; có khóa -> vé + địa chỉ trạm; chỉ POST', async () => {
    expect((await goi(['an-ninh', 've-truc-tiep'], 'POST')).s).toBe(503);
    expect((await goi(['an-ninh', 've-truc-tiep'], 'GET', '', { phienKhoa: 'k'.repeat(40) })).s).toBe(405);
    const r = await goi(['an-ninh', 've-truc-tiep'], 'POST', '', { phienKhoa: 'k'.repeat(40), giamSat: true });
    expect(r.s).toBe(200);
    expect(r.d.url).toBe('wss://phong-nuicam3d.tsumind.com/tram-an-ninh');
    expect(await docVeTram('k'.repeat(40), r.d.ve)).toEqual({ email: 'qt@xa.vn', quanTri: false });
  });
  it('dong?sau=<con trỏ>: chỉ dòng MỚI hơn, cũ -> mới', async () => {
    const dau = await goi(['an-ninh', 'dong'], 'GET', '?nguon=su-kien,tin-hieu');
    const moiNhat = dau.d.ds[0];
    const ct = `${moiNhat.luc}|${moiNhat.nguon}|${moiNhat.id}`;
    // Chưa ghi gì thêm: không dòng nào MỚI HƠN giây của con trỏ. (Dòng CÙNG giây của nguồn khác có thể trả lại -
    // cố ý, xem `sqlDongAnNinh`; máy khách chống trùng theo `nguon|id`.)
    const truoc = (await goi(['an-ninh', 'dong'], 'GET', `?nguon=su-kien,tin-hieu&sau=${encodeURIComponent(ct)}`)).d.ds as Array<{ ip: string | null; luc: string }>;
    expect(truoc.every((x) => x.luc === moiNhat.luc)).toBe(true);
    expect(truoc.some((x) => (x.ip ?? '').startsWith('198.51.100.7'))).toBe(false);
    await sk('khach-la', 'khach-la', '198.51.100.77');
    await sk('ip-bi-chan', 'chan', '198.51.100.78');
    const moi = await goi(['an-ninh', 'dong'], 'GET', `?nguon=su-kien,tin-hieu&sau=${encodeURIComponent(ct)}`);
    const ds = (moi.d.ds as Array<{ ip: string | null }>).filter((x) => (x.ip ?? '').startsWith('198.51.100.7'));
    expect(ds.map((x) => x.ip)).toEqual(['198.51.100.77', '198.51.100.78']);
  });
  /*
   * ĐỒNG HỒ: bài này KHÔNG dùng `vi.useFakeTimers`. Đồng hồ giả thay `setTimeout` TOÀN CỤC, mà kênh RPC worker -> chính của
   * vitest cũng hẹn bằng `setTimeout`: máy tải nặng thì `advanceTimersByTime` tua luôn hẹn chờ RPC và cả tệp đổ
   * `[vitest-worker]: Timeout calling "onTaskUpdate"` (gãy cổng hai lượt ngày 18/11). Thay vào đó bắn bộ hẹn 2 s bằng tay
   * (`datHenTrucTiep`) và chờ đủ dòng vào lô bằng `choTrucTiep` - không phụ thuộc số nhịp của D1 nên không có đua.
   * Phần "nghỉ đẩy 10 s" dùng `Date.now()` THẬT: cả bài chạy trong vài trăm ms nên luôn nằm trong cửa sổ nghỉ.
   */
  it('ghi sự kiện -> đẩy tới trạm sau 2 s (một lô, có id thật); trạm báo 0 người xem -> nghỉ đẩy 10 s', async () => {
    const cho: Array<() => void> = [];
    const msDaHen: number[] = [];
    datHenTrucTiep((f, ms) => { msDaHen.push(ms); cho.push(f); return 0; });
    const lo: unknown[][] = [];
    datKenhTrucTiep(async (ds) => { lo.push(ds); return 0; });
    const p1 = sk('khach-la', 'khach-la', '198.51.100.90');
    const p2 = sk('ip-bi-chan', 'chan', '198.51.100.91');
    await vi.waitUntil(() => choTrucTiep() === 2, { timeout: 20000, interval: 10 });
    expect(msDaHen).toEqual([2000]); // hẹn MỘT lần cho cả lô, đúng 2 s
    cho.splice(0).forEach((f) => f());
    await Promise.all([p1, p2]);
    expect(lo).toHaveLength(1);
    expect(lo[0]).toHaveLength(2);
    expect(lo[0][0]).toMatchObject({ nguon: 'su-kien', loai: 'khach-la', muc: 'khach-la', ip: '198.51.100.90' });
    expect(Number((lo[0][0] as { id: number }).id)).toBeGreaterThan(0);
    await sk('nghi', 'nghi', '198.51.100.92'); // trong 10 s nghỉ: ghi D1 nhưng không gọi trạm
    expect(choTrucTiep()).toBe(0); // không vào lô -> không có hẹn mới để bắn
    expect(cho).toHaveLength(0);
    expect(lo).toHaveLength(1);
  });
  it('cron: khung 5 phút > 48 giờ và khung giờ > 90 ngày bị xóa', async () => {
    await db.chayLo([
      { sql: "INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so) VALUES ('5p', datetime('now', '-49 hours'), 'may-chu', 'chan', 1)", thamSo: [] },
      { sql: "INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so) VALUES ('gio', datetime('now', '-49 hours'), 'may-chu', 'chan', 1)", thamSo: [] },
      { sql: "INSERT INTO an_ninh_tong (buoc, moc, nguon, muc, so) VALUES ('gio', datetime('now', '-91 days'), 'may-chu', 'chan', 1)", thamSo: [] },
    ]);
    await donTongHop(db);
    const r = await db.tatCa<{ buoc: string; n: number }>("SELECT buoc, COUNT(*) AS n FROM an_ninh_tong WHERE moc < datetime('now', '-48 hours') GROUP BY buoc");
    expect(r).toEqual([{ buoc: 'gio', n: 1 }]);
  });
  /*
   * HỒI QUY 22/11/2026 - lỗi làm cổng CI nhấp nháy đỏ nhiều ngày và LÀM MẤT dòng thật trên bảng trực tiếp:
   * `luc` chỉ có độ phân giải MỘT GIÂY. Điều kiện `sau=` cũ so theo thứ tự tổng (luc, nguon, id), nên khi con trỏ
   * đứng ở nguồn `tin-hieu` mà một dòng `su-kien` ghi vào CÙNG GIÂY thì `'su-kien' > 'tin-hieu'` = sai -> dòng đó
   * bị loại vĩnh viễn. Phép thử dưới đây ghi `luc` TƯỜNG MINH nên không phụ thuộc tốc độ máy.
   */
  it('dong?sau=: dòng CÙNG GIÂY của nguồn xếp trước con trỏ vẫn phải về (không mất dòng)', async () => {
    // Giây CỐ ĐỊNH nhưng nằm trong 48 giờ gần nhất: trigger 0030 cộng vào `an_ninh_tong` nên nếu lấy mốc quá cũ
    // thì làm sai phép thử cron dọn khung (các phép thử dùng CHUNG một CSDL).
    const giay = new Date(Date.now() - 30 * 60_000).toISOString().slice(0, 19).replace('T', ' ');
    await db.chayLo([
      { sql: "INSERT INTO tin_hieu (thiet_bi_id, loai, luc) VALUES ('tb-cungiay', 'devtools', ?1)", thamSo: [giay] },
    ]);
    const tin = (await db.tatCa<{ id: number }>("SELECT id FROM tin_hieu WHERE thiet_bi_id = 'tb-cungiay'"))[0];
    const ct = `${giay}|tin-hieu|${tin.id}`;
    // `su-kien` xếp TRƯỚC `tin-hieu` theo chữ, cùng giây -> điều kiện cũ loại mất dòng này.
    await db.chayLo([
      { sql: "INSERT INTO su_kien_an_ninh (loai, muc, ip, quoc_gia, tuyen, ua, luc) VALUES ('ip-bi-chan', 'chan', '198.51.100.99', 'VN', 'GET /x', 'thu', ?1)", thamSo: [giay] },
    ]);
    const r = await goi(['an-ninh', 'dong'], 'GET', `?nguon=su-kien,tin-hieu&sau=${encodeURIComponent(ct)}`);
    expect((r.d.ds as Array<{ ip: string | null }>).some((x) => x.ip === '198.51.100.99')).toBe(true);
    // Dòng của CHÍNH nguồn con trỏ, id <= con trỏ: vẫn không trả lại (không lặp vô hạn).
    // Dòng của CHÍNH nguồn con trỏ, CÙNG GIÂY, id <= con trỏ: vẫn không trả lại (không lặp vô hạn).
    expect((r.d.ds as Array<{ nguon: string; id: number; luc: string }>).some((x) => x.luc === giay && x.nguon === 'tin-hieu' && x.id <= tin.id)).toBe(false);
  });
});

describe('hạ tầng SEC2 (đọc tệp)', () => {
  it('Worker phòng: Durable Object TRAM + migration v3; trạm ngủ đông, ping/pong tự trả, gắn email, 3 kết nối, kiểm nguồn + vé', () => {
    const w = readFileSync('workers/phong/wrangler.toml', 'utf8');
    expect(w).toMatch(/name = "TRAM"\s*\nclass_name = "TramAnNinh"/);
    expect(w).toMatch(/tag = "v3"\s*\nnew_sqlite_classes = \["TramAnNinh"\]/);
    const s = readFileSync('workers/phong/src/index.ts', 'utf8');
    expect(s).toContain("setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))");
    expect(s).toContain('this.ctx.acceptWebSocket(may, [email])');
    expect(s).toContain('getWebSockets(email).length >= TOI_DA_KET_NOI_TRAM');
    expect(s).toMatch(/laNguonTram\(req\.headers\.get\('Origin'\)\)/);
    expect(s).toContain('async dayAnNinh(ds: DongTrucTiep[])');
  });
  it('studio: CSP connect-src có trạm; migration 0030 có mã băm; uPlot chỉ nạp trễ', () => {
    expect(readFileSync('studio-pages/_headers', 'utf8')).toMatch(/connect-src 'self' blob: __PHONG_WSS__;/);
    expect(readFileSync('workers/api/migrations/MA_BAM.txt', 'utf8')).toContain('0030_an_ninh_tong_hop.sql');
    const bd = readFileSync('src/studio/bieu-do-cot.ts', 'utf8');
    expect(bd).not.toMatch(/^import [^t].*from 'uplot'/m);
    expect(bd).toContain("import('uplot')");
  });
});

/*
 * CỔNG CHỐNG TÁI DIỄN (19/11/2026): đồng hồ giả của vitest thay `setTimeout` TOÀN CỤC, mà kênh RPC worker -> chính của vitest cũng
 * hẹn bằng `setTimeout`. Máy tải nặng + `advanceTimersByTime` = tua luôn hẹn chờ RPC -> cả TỆP đổ `[vitest-worker]: Timeout
 * calling "onTaskUpdate"` và cổng phát hành gãy dù mã đúng (gãy hai lượt ngày 18/11, không ai đoán ra ngay vì chạy riêng thì xanh).
 * Cần giả thời gian thì CẮM bộ hẹn / đồng hồ vào mã (như `datHenTrucTiep`, `taoBoGom(..., hen)`, tham số `bayGio`), đừng giả toàn cục.
 */
describe('vệ sinh phép thử - không đồng hồ giả toàn cục', () => {
  it('không tệp thử nào GỌI đồng hồ giả toàn cục (useFakeTimers / advanceTimersByTime / setSystemTime)', () => {
    const goc = 'src/loi/__tests__';
    const xau: string[] = [];
    for (const f of readdirSync(goc)) {
      if (!f.endsWith('.test.ts')) continue;
      const ma = readFileSync(`${goc}/${f}`, 'utf8');
      // Bỏ chú thích để chính lời giải thích ở trên không tự báo lỗi.
      const code = ma.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      // Chỉ bắt LỜI GỌI (có dấu mở ngoặc) - nhắc tên trong tiêu đề / lời giải thích thì không tính.
      if (/\bvi\.(?:useFakeTimers|advanceTimersByTime(?:Async)?|setSystemTime)\s*\(/.test(code)) xau.push(f);
    }
    expect(xau).toEqual([]);
  });
  /*
   * 22/11/2026: bỏ đồng hồ giả KHÔNG hết bệnh - cổng lại đổ 7 lỗi cùng kiểu ở `an1-nen-tang-api.test.ts`. Hạn chờ RPC worker ->
   * tiến trình chính là 60 s (birpc, không khai báo được), nên máy 4 lõi + phép thử gọi `python3` / SQLite thật + phiên agent khác
   * = tiến trình chính bị bỏ đói > 60 s. Phải CHỪA lõi cho nó: `vitest.config.ts` đặt `maxWorkers = số lõi - 2`.
   */
  it('vitest.config.ts chừa lõi cho tiến trình chính (maxWorkers = số lõi - 2)', () => {
    const c = readFileSync('vitest.config.ts', 'utf8');
    expect(c).toMatch(/maxWorkers:\s*SO_WORKER/);
    expect(c).toMatch(/Math\.max\(1,\s*soLoi\s*-\s*2\)/);
  });
});
