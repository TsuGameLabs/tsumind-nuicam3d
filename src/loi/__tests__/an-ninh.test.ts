/** Kế hoạch Q2 (26/10/2026): thẻ An ninh + Tài khoản studio (lõi thuần + Worker api trên SQLite thật đủ migration 0020). */
import { beforeAll, describe, expect, it } from 'vitest';
import {
  canGhiDangNhap, canhBaoNguong, chuCanhBao, CHU_KY_DANG_NHAP, cotTheoGio, docLocAnNinh, docLuc, docNguong, gopTaiKhoan, hinhBieuDo, lucD1, NGUONG_MAC_DINH,
  nhanLoaiTheoNguon, sqlDongAnNinh,
} from '../an-ninh';
import { nhanLoaiSuKien, nhanMucSuKien } from '../su-kien-an-ninh';
import { ghiDangNhapStudio, xuLyAnNinhQ2 } from '../../../workers/api/src/an-ninh';
import { xuLyAnNinhStudio } from '../../../workers/api/src/khach-la';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const BAY_GIO = Date.parse('2026-10-26T05:30:00Z');
const sp = (q: string) => new URLSearchParams(q);

describe('lõi: bộ lọc, câu SQL, biểu đồ, ngưỡng', () => {
  it('đọc thời gian: ngày VN -> nửa đêm VN theo UTC; ISO có / không múi giờ; rác -> null', () => {
    expect(docLuc('2026-10-26')).toBe('2026-10-25 17:00:00');
    expect(docLuc('2026-10-26T08:00:00+07:00')).toBe('2026-10-26 01:00:00');
    expect(docLuc('2026-10-26 01:02:03')).toBe('2026-10-26 01:02:03');
    expect(docLuc("2026-10-26'; DROP")).toBeNull();
    expect(docLuc('')).toBeNull();
  });
  it('bộ lọc: rác bị bỏ, mặc định 7 ngày, không xa hơn 90 ngày; giám sát không thấy nguồn đăng nhập', () => {
    const l = docLocAnNinh(sp('nguon=su-kien,rac,dang-nhap&muc=chan,xx&ip=1.2.3.4&tb=a b&tu=2020-01-01'), BAY_GIO, true);
    expect(l.nguon).toEqual(['su-kien', 'dang-nhap']);
    expect(l.muc).toEqual(['chan']);
    expect(l.ip).toBe('1.2.3.4');
    expect(l.thietBi).toBeNull();
    expect(l.tu).toBe(lucD1(BAY_GIO - 90 * 86_400_000));
    expect(docLocAnNinh(sp(''), BAY_GIO, true).tu).toBe(lucD1(BAY_GIO - 7 * 86_400_000));
    expect(docLocAnNinh(sp(''), BAY_GIO, false).nguon).not.toContain('dang-nhap');
    expect(docLocAnNinh(sp('nguon=dang-nhap'), BAY_GIO, false).nguon).toEqual(['su-kien', 'tin-hieu', 'thao-tac']);
    expect(docLocAnNinh(sp("ip=1.2.3.4' OR 1"), BAY_GIO, true).ip).toBeNull();
    expect(docLocAnNinh(sp('truoc=2026-10-26 01:00:00|su-kien|12'), BAY_GIO, true).truoc).toEqual({ luc: '2026-10-26 01:00:00', nguon: 'su-kien', id: 12 });
    expect(docLocAnNinh(sp('truoc=rac'), BAY_GIO, true).truoc).toBeNull();
  });
  it('số tham số khớp đúng câu với mọi tổ hợp lọc (SQLite từ chối tham số thừa)', () => {
    const dem = (sql: string) => Math.max(0, ...[...sql.matchAll(/\?(\d+)/g)].map((m) => Number(m[1])));
    for (const q of ['', 'muc=chan,nghi', 'ip=113.161.', 'loai=khach-la&tb=abc', 'den=2026-10-26&truoc=2026-10-25 01:00:00|tin-hieu|3', 'nguon=thao-tac&muc=thong-tin&ip=1.2.3.4']) {
      const s = sqlDongAnNinh(docLocAnNinh(sp(q), BAY_GIO, true));
      expect(dem(s.sql), q).toBe(s.thamSo.length);
    }
    expect(sqlDongAnNinh(docLocAnNinh(sp('ip=113.161.'), BAY_GIO, true)).thamSo).toContain('113.161.%');
  });
  it('biểu đồ: đủ 168 cột liên tục, cột cuối là giờ hiện tại, mức lạ bị bỏ', () => {
    const c = cotTheoGio([{ gio: '2026-10-26 05', muc: 'chan', so: 3 }, { gio: '2026-10-26 05', muc: 'rac', so: 9 }, { gio: '2026-10-19 06', muc: 'nghi', so: 2 }, { gio: '2020-01-01 00', muc: 'chan', so: 1 }], BAY_GIO);
    expect(c).toHaveLength(168);
    expect(c[167]).toEqual({ gio: '2026-10-26 05', so: { 'thong-tin': 0, nghi: 0, 'khach-la': 0, chan: 3 } });
    expect(c[0].gio).toBe('2026-10-19 06');
    expect(c[0].so.nghi).toBe(2);
    expect(c.reduce((t, x) => t + x.so.chan, 0)).toBe(3);
  });
  it('ngưỡng: đọc / kiểm, 0 = tắt, cảnh báo khi >= ngưỡng', () => {
    expect(docNguong({})).toEqual(NGUONG_MAC_DINH);
    expect(docNguong({ chan: 5, nghi: 0 })).toEqual({ ...NGUONG_MAC_DINH, chan: 5, nghi: 0 });
    expect(docNguong({ chan: -1 })).toBeNull();
    expect(docNguong({ chan: 1.5 })).toBeNull();
    expect(docNguong([])).toBeNull();
    expect(canhBaoNguong({ chan: 5, nghi: 100 }, { nghi: 0, 'khach-la': 20, chan: 5 })).toEqual([{ muc: 'chan', so: 5, nguong: 5 }]);
  });
  it('ghi đăng nhập: lần đầu ghi, trong 10 phút bỏ qua, sau 10 phút ghi lại', () => {
    const m = new Map<string, number>();
    expect(canGhiDangNhap(m, 'a', 0)).toBe(true);
    expect(canGhiDangNhap(m, 'a', CHU_KY_DANG_NHAP - 1)).toBe(false);
    expect(canGhiDangNhap(m, 'b', 1)).toBe(true);
    expect(canGhiDangNhap(m, 'a', CHU_KY_DANG_NHAP)).toBe(true);
  });
  it('gộp tài khoản: chủ sở hữu luôn có; mới đăng nhập trước', () => {
    const ds = gopTaiKhoan([{ email: 'b@x.vn', v: 'giam-sat' }, { email: 'b@x.vn', v: 'bien-tap' }], ['chu@x.vn'],
      [{ email: 'b@x.vn', lanDau: '2026-10-01 00:00:00', lanCuoi: '2026-10-26 00:00:00', soNgay: 3, soIp: 2, ip: '1.2.3.4', quocGia: 'VN', ua: 'UA' }],
      [{ email: 'b@x.vn', so: 7, cuoi: '2026-10-25 00:00:00' }, { email: 'cu@x.vn', so: 1, cuoi: '2026-01-01 00:00:00' }]);
    expect(ds.map((x) => x.email)).toEqual(['b@x.vn', 'chu@x.vn', 'cu@x.vn']);
    expect(ds[0]).toMatchObject({ vaiTro: ['giam-sat', 'bien-tap'], soIp: 2, ipCuoi: '1.2.3.4', soThaoTac: 7 });
    expect(ds[1]).toMatchObject({ chuSoHuu: true, vaiTro: [], lanCuoi: null });
  });
});

describe('lõi studio (Q2b): nhãn, hình biểu đồ, câu cảnh báo', () => {
  it('nhãn loại theo nguồn; loại lạ hiện nguyên mã', () => {
    expect(nhanLoaiTheoNguon('su-kien', 'khach-la', nhanLoaiSuKien)).toBe('Phần mềm / terminal gọi tuyến đọc');
    expect(nhanLoaiTheoNguon('tin-hieu', 'devtools', nhanLoaiSuKien)).toContain('DevTools');
    expect(nhanLoaiTheoNguon('tin-hieu', 'moi', nhanLoaiSuKien)).toBe('Tín hiệu moi');
    expect(nhanLoaiTheoNguon('thao-tac', 'chan-ip', nhanLoaiSuKien)).toBe('Chặn IP / quốc gia');
    expect(nhanLoaiTheoNguon('thao-tac', 'la', nhanLoaiSuKien)).toBe('la');
    expect(nhanLoaiTheoNguon('dang-nhap', 'dang-nhap-studio', nhanLoaiSuKien)).toBe('Mở studio');
  });
  it('biểu đồ: cột cao nhất chạm đỉnh, khối xếp chồng liền nhau từ đáy, vạch nửa đêm VN', () => {
    const cot = cotTheoGio([{ gio: '2026-10-26 05', muc: 'chan', so: 3 }, { gio: '2026-10-26 05', muc: 'nghi', so: 1 }, { gio: '2026-10-26 04', muc: 'khach-la', so: 2 }], BAY_GIO);
    const h = hinhBieuDo(cot, 840, 140);
    expect(h.max).toBe(4);
    expect(h.cot).toHaveLength(168);
    expect(h.cot[167].x).toBeCloseTo(167 * 5);
    const k = h.cot[167].khoi;
    expect(k.map((x) => x.muc)).toEqual(['chan', 'nghi']);
    expect(k[0].y + k[0].h).toBeCloseTo(140);
    expect(k[1].y).toBeCloseTo(0);
    expect(k[1].y + k[1].h).toBeCloseTo(k[0].y);
    expect(h.cot[166].khoi[0].h).toBeCloseTo(70);
    expect(h.vach).toHaveLength(7);
    expect(h.vach.at(-1)!.nhan).toBe('26/10');
    expect(hinhBieuDo(cotTheoGio([], BAY_GIO), 840, 140).max).toBe(1);
  });
  it('câu cảnh báo: rỗng khi không vượt; có nhãn tiếng Việt + số + ngưỡng', () => {
    expect(chuCanhBao([], nhanMucSuKien)).toBe('');
    expect(chuCanhBao([{ muc: 'chan', so: 60, nguong: 50 }, { muc: 'khach-la', so: 20, nguong: 20 }], nhanMucSuKien))
      .toBe('Cảnh báo an ninh - 60 phút qua: Bị chặn 60 sự kiện (ngưỡng 50); Khách lạ 20 sự kiện (ngưỡng 20).');
  });
});

describe.skipIf(!coPython())('Worker Q2 trên SQLite thật (đủ migration 0020)', { timeout: 180_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(() => { db = taoCsdlThat(); });
  const ngu = (p: string[], m: string, o: { q?: string; than?: Record<string, unknown>; quanTri?: boolean; giamSat?: boolean; bayGio?: number } = {}) => ({
    db, email: 'qt@xa.vn', quanTri: o.quanTri ?? true, giamSat: o.giamSat ?? true, url: new URL(`https://noi-bo/api/studio/${p.join('/')}${o.q ?? ''}`),
    bayGio: o.bayGio ?? Date.now(), chuSoHuu: ['chu@xa.vn'], than: async () => o.than ?? {},
    ok: (d: unknown, s = 200) => new Response(JSON.stringify({ status: 'success', data: d }), { status: s }),
    loi: (s: number, mes: string) => new Response(JSON.stringify({ status: 'error', message: mes }), { status: s }),
    ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => ({ sql: 'INSERT INTO nhat_ky (nguoi, hanh_dong, doi_tuong, chi_tiet) VALUES (?1, ?2, ?3, ?4)', thamSo: [nguoi, hanhDong, doiTuong, JSON.stringify(chiTiet ?? null)] }),
  });
  const goi = async (p: string[], m = 'GET', o: Parameters<typeof ngu>[2] = {}) => {
    const r = await xuLyAnNinhQ2(p, m, ngu(p, m, o));
    return { s: r!.status, d: (await r!.json()).data };
  };
  const yeuCau = (ip: string) => new Request('https://noi-bo/api/studio/toi', { headers: { 'cf-connecting-ip': ip, 'cf-ipcountry': 'VN', 'user-agent': 'Chrome thu' } });

  it('ghi đăng nhập: gộp một dòng / (email, IP, ngày); IP khác = dòng mới', async () => {
    const t = Date.now();
    await ghiDangNhapStudio(db, yeuCau('198.51.100.1'), 'qt@xa.vn', t);
    await ghiDangNhapStudio(db, yeuCau('198.51.100.1'), 'qt@xa.vn', t + 1000);
    await ghiDangNhapStudio(db, yeuCau('198.51.100.1'), 'qt@xa.vn', t + CHU_KY_DANG_NHAP + 1);
    await ghiDangNhapStudio(db, yeuCau('2001:db8::5'), 'qt@xa.vn', t + CHU_KY_DANG_NHAP + 2);
    const ds = await db.tatCa<{ ip: string; so_lan: number }>('SELECT ip, so_lan FROM dang_nhap_studio ORDER BY id');
    expect(ds).toEqual([{ ip: '198.51.100.1', so_lan: 2 }, { ip: '2001:db8::5', so_lan: 1 }]);
  });

  it('dòng an ninh gộp 4 nguồn, lọc + phân trang theo con trỏ; giám sát không thấy đăng nhập', async () => {
    await db.chayLo([
      ...Array.from({ length: 120 }, (_, i) => ({ sql: "INSERT INTO su_kien_an_ninh (loai, muc, ip, luc) VALUES ('khach-la', ?1, '203.0.113.9', datetime('now', ?2))", thamSo: [i % 2 ? 'chan' : 'khach-la', `-${i} minutes`] })),
      { sql: "INSERT INTO tin_hieu (thiet_bi_id, loai) VALUES ('tb1', 'devtools')", thamSo: [] },
      { sql: "INSERT INTO nhat_ky (nguoi, hanh_dong, doi_tuong) VALUES ('qt@xa.vn', 'khoa-thiet-bi', 'tb1'), ('qt@xa.vn', 'sua-dia-danh', 'x')", thamSo: [] },
    ]);
    const a = await goi(['an-ninh', 'dong']);
    expect(a.s).toBe(200);
    expect(a.d.ds).toHaveLength(100);
    expect(new Set(a.d.ds.map((r: { nguon: string }) => r.nguon))).toEqual(new Set(['su-kien', 'tin-hieu', 'dang-nhap', 'thao-tac']));
    const b = await goi(['an-ninh', 'dong'], 'GET', { q: `?truoc=${encodeURIComponent(a.d.tiep)}` });
    expect(a.d.ds.length + b.d.ds.length).toBe(120 + 1 + 1 + 2);
    expect(b.d.tiep).toBeNull();
    const ids = [...a.d.ds, ...b.d.ds].map((r: { nguon: string; id: number }) => `${r.nguon}${r.id}`);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('thao-tac2');
    const tb = await goi(['an-ninh', 'dong'], 'GET', { q: '?tb=tb1' });
    expect(tb.d.ds.map((r: { nguon: string }) => r.nguon).sort()).toEqual(['thao-tac', 'tin-hieu']);
    const chan = await goi(['an-ninh', 'dong'], 'GET', { q: '?muc=chan&ip=203.0.' });
    expect(chan.d.ds).toHaveLength(60);
    const gs = await goi(['an-ninh', 'dong'], 'GET', { quanTri: false, q: '?nguon=dang-nhap' });
    expect(gs.d.ds.some((r: { nguon: string }) => r.nguon === 'dang-nhap')).toBe(false);
    expect((await goi(['an-ninh', 'dong'], 'GET', { quanTri: false, giamSat: false })).s).toBe(403);
  });

  it('thống kê: 168 cột, đếm 60 phút, ngưỡng sửa được -> cảnh báo; giám sát không sửa được ngưỡng', async () => {
    const t = await goi(['an-ninh', 'thong-ke']);
    expect(t.d.cot).toHaveLength(168);
    expect(t.d.cot.reduce((s: number, c: { so: Record<string, number> }) => s + c.so.chan + c.so['khach-la'] + c.so.nghi, 0)).toBe(121);
    expect(t.d.dem60.chan).toBeGreaterThanOrEqual(29);
    expect(t.d.canhBao.map((x: { muc: string }) => x.muc)).toEqual(['khach-la']);
    expect((await goi(['an-ninh', 'nguong'], 'PUT', { quanTri: false, than: { chan: 1 } })).s).toBe(403);
    expect((await goi(['an-ninh', 'nguong'], 'PUT', { than: { chan: -2 } })).s).toBe(400);
    expect((await goi(['an-ninh', 'nguong'], 'PUT', { than: { chan: 10 } })).d).toEqual({ ...NGUONG_MAC_DINH, chan: 10 });
    const t2 = await goi(['an-ninh', 'thong-ke']);
    expect(t2.d.canhBao.map((x: { muc: string }) => x.muc)).toEqual(['khach-la', 'chan']);
    expect((await goi(['an-ninh', 'nguong'], 'GET', { quanTri: false })).d.chan).toBe(10);
  });

  it('sửa hạn chặn IP: tính lại từ bây giờ, 0 = vĩnh viễn, ghi nhật ký', async () => {
    const [r] = await db.tatCa<{ ma: number }>("INSERT INTO chan_ip (cidr, het_han, boi) VALUES ('192.0.2.0/24', datetime('now', '+1 hours'), 'qt@xa.vn') RETURNING ma");
    const c = ngu(['chan-ip', String(r.ma)], 'PUT', { than: { gio: 0 } });
    // SEC3: vĩnh viễn = xác nhận lần hai + phiên Access <= 5 phút.
    expect((await xuLyAnNinhStudio(['chan-ip', String(r.ma)], 'PUT', { ...c, quanTri: true }))!.status).toBe(428);
    const c1 = ngu(['chan-ip', String(r.ma)], 'PUT', { than: { gio: 0, xacNhan: true } });
    expect((await xuLyAnNinhStudio(['chan-ip', String(r.ma)], 'PUT', { ...c1, quanTri: true, phienIat: Math.floor(Date.now() / 1000) - 600 }))!.status).toBe(428);
    expect((await xuLyAnNinhStudio(['chan-ip', String(r.ma)], 'PUT', { ...c1, quanTri: true, phienIat: Math.floor(Date.now() / 1000) }))!.status).toBe(200);
    expect((await db.tatCa<{ h: string | null }>('SELECT het_han AS h FROM chan_ip WHERE ma = ?1', r.ma))[0].h).toBeNull();
    const c2 = ngu(['chan-ip', String(r.ma)], 'PUT', { than: { gio: 99999 } });
    expect((await xuLyAnNinhStudio(['chan-ip', String(r.ma)], 'PUT', c2))!.status).toBe(400);
    expect((await xuLyAnNinhStudio(['chan-ip', '999'], 'PUT', ngu([], 'PUT', { than: { gio: 1 } })))!.status).toBe(404);
    expect((await db.tatCa("SELECT 1 FROM nhat_ky WHERE hanh_dong = 'sua-han-chan-ip'"))).toHaveLength(1);
  });

  it('tài khoản studio: danh sách gộp + chi tiết; chỉ quản trị', async () => {
    await db.chayLo([{ sql: "INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES ('gs@xa.vn', 'giam-sat', 'qt@xa.vn')", thamSo: [] }]);
    const ds = await goi(['tai-khoan']);
    expect(ds.s).toBe(200);
    const qt = ds.d.find((x: { email: string }) => x.email === 'qt@xa.vn');
    expect(qt).toMatchObject({ soIp: 2, soNgay: 1, ipCuoi: '2001:db8::5', quocGiaCuoi: 'VN' });
    expect(qt.soThaoTac).toBeGreaterThanOrEqual(3);
    expect(ds.d.map((x: { email: string }) => x.email)).toEqual(expect.arrayContaining(['chu@xa.vn', 'gs@xa.vn']));
    const ct = await goi(['tai-khoan', 'QT@xa.vn']);
    expect(ct.d.dangNhap).toHaveLength(2);
    expect(ct.d.thaoTac.length).toBeGreaterThanOrEqual(3);
    expect((await goi(['tai-khoan'], 'GET', { quanTri: false })).s).toBe(403);
    expect((await goi(['tai-khoan', 'rac'])).s).toBe(400);
  });
});
