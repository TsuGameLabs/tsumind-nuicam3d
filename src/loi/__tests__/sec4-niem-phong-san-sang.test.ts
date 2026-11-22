/**
 * Phase SEC4 (16/11/2026): AN NINH HOÀN THIỆN (= AN4 + SPEC MON-02 / MON-06 / DAT-04).
 * Lõi `src/loi/niem-phong.ts`, `src/loi/san-sang.ts`; Worker `niem-phong.ts`, `sao-luu.ts`, `kiem-toan.ts`; migration 0032.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import {
  bamNoi, chuoiDong, dungNiem, GOC_CHUOI, khoaR2Niem, taoBanSao, xacMinhBanSao, xacMinhChuoi, type DongKiemToanGoc, type NiemKiemToan,
} from '../niem-phong';
import { cauSanSang, DUONG_KIEM, phanLoai, quyetDinhCanhBao, tomTatSanSang, type MauSanSang } from '../san-sang';
import { laLuotSec4, kiemSanSang, niemPhongKiemToan, xacMinhHangNgay, xacMinhKiemToan, xuLyNiemPhongStudio } from '../../../workers/api/src/niem-phong';
import { kiemSaoLuu, saoLuu, KHOA_SAO_LUU } from '../../../workers/api/src/sao-luu';
import { xuLyKiemToan } from '../../../workers/api/src/kiem-toan';
import type { KhoTep } from '../../../workers/api/src/tep';
import { coPython, taoCsdlThat } from './tro-giup/sqlite-python';

const BAY = Date.parse('2026-11-16T10:07:00Z');
const NGAY = 86_400_000;
const d1 = (t: number) => new Date(t).toISOString().slice(0, 19).replace('T', ' ');
const dong = (id: number, luc = d1(BAY), sau: string | null = '{"a":1}'): DongKiemToanGoc => ({ id, luc, email: 'qt@xa.vn', hanh_dong: 'chan-ip', doi_tuong: `ip-${id}`, truoc: null, sau, ip: '203.0.113.1', ua: 'UA' });
const khoGia = () => {
  const ds = new Map<string, Uint8Array>();
  const khoa = new Set<string>();
  const kho: KhoTep & { ds: Map<string, Uint8Array>; khoa: Set<string> } = {
    ds, khoa,
    put: async (k, v) => { if (khoa.has(k)) throw new Error('locked'); ds.set(k, v instanceof Uint8Array ? v : new Uint8Array(v)); },
    get: async (k) => (ds.has(k) ? { body: new Blob([ds.get(k)!]).stream() } : null),
    list: async ({ prefix }) => ({ objects: [...ds.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, size: ds.get(key)!.length })) }),
    delete: async (k) => { if (khoa.has(k)) throw new Error('locked'); ds.delete(k); },
  };
  return kho;
};

describe('chuỗi băm kiểm toán (MON-02)', () => {
  it('dạng chuẩn cố định thứ tự cột; băm nối tiếp xác định', async () => {
    expect(chuoiDong(dong(7))).toBe('[7,"2026-11-16 10:07:00","qt@xa.vn","chan-ip","ip-7",null,"{\\"a\\":1}","203.0.113.1","UA"]');
    const a = await bamNoi(GOC_CHUOI, [dong(1), dong(2)]);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(await bamNoi(GOC_CHUOI, [dong(1), dong(2)])).toBe(a);
    expect(await bamNoi(await bamNoi(GOC_CHUOI, [dong(1)]), [dong(2)])).toBe(a);
    expect(await bamNoi(GOC_CHUOI, [dong(2), dong(1)])).not.toBe(a);
    expect(khoaR2Niem(42)).toBe('kiem-toan/000000000042.json');
  });
  const chuoi = async () => {
    const n1 = { ...(await dungNiem(null, [dong(1), dong(2)], d1(BAY)))!, r2_luc: null };
    const n2 = { ...(await dungNiem(n1, [dong(3)], d1(BAY)))!, r2_luc: null };
    return [n1, n2] as NiemKiemToan[];
  };
  it('nguyên vẹn; phát hiện sửa / xóa / chen / cắt chuỗi', async () => {
    const niem = await chuoi();
    const tat = [dong(1), dong(2), dong(3)];
    const cua = (ds: DongKiemToanGoc[]) => async (a: number, b: number) => ds.filter((x) => x.id >= a && x.id <= b);
    const ok = await xacMinhChuoi(niem, cua(tat), 2, BAY);
    expect(ok).toMatchObject({ nguyenVen: true, soNiem: 2, soDongDaNiem: 3, chuaNiem: 2, hetHan: 0 });
    expect(ok.dauChuoi?.denId).toBe(3);
    expect((await xacMinhChuoi(niem, cua([dong(1), dong(2, d1(BAY), '{"a":2}'), dong(3)]), 0, BAY)).loi).toEqual([{ denId: 2, loai: 'sua' }]);
    expect((await xacMinhChuoi(niem, cua([dong(1), dong(3)]), 0, BAY)).loi).toEqual([{ denId: 2, loai: 'xoa' }]);
    expect((await xacMinhChuoi([niem[1]], cua(tat), 0, BAY)).loi[0]).toEqual({ denId: 3, loai: 'noi-chuoi' });
    const chen = [...tat, { ...dong(2), id: 2 }];
    expect((await xacMinhChuoi(niem, cua(chen), 0, BAY)).loi).toEqual([{ denId: 2, loai: 'them' }]);
  });
  it('niêm có dòng đầu quá 365 ngày mà thiếu dòng = hết hạn hợp lệ, không hỏng', async () => {
    const cu = d1(BAY - 400 * NGAY);
    const n1 = { ...(await dungNiem(null, [dong(1, cu), dong(2, cu)], cu))!, r2_luc: null };
    const kq = await xacMinhChuoi([n1], async () => [], 0, BAY);
    expect(kq).toMatchObject({ nguyenVen: true, hetHan: 1 });
  });
  it('bản sao R2: khớp / lệch băm / thiếu', async () => {
    const [n1] = await chuoi();
    expect(await xacMinhBanSao(n1, taoBanSao(n1, [dong(1), dong(2)]))).toBeNull();
    expect(await xacMinhBanSao(n1, taoBanSao(n1, [dong(1), dong(2, d1(BAY), 'x')]))).toBe('ban-sao-lech');
    expect(await xacMinhBanSao(n1, { ...taoBanSao(n1, [dong(1), dong(2)]), bam: 'f'.repeat(64) })).toBe('ban-sao-lech');
    expect(await xacMinhBanSao(n1, null)).toBe('thieu-ban-sao');
  });
});

describe('sẵn sàng (MON-06)', () => {
  it('phân loại: trang / api cần 2xx, phòng chỉ cần < 500; chậm > 4 s', () => {
    expect(phanLoai('trang', 200, 120)).toBe('tot');
    expect(phanLoai('api', 503, 50)).toBe('hong');
    expect(phanLoai('api', 302, 50)).toBe('hong');
    expect(phanLoai('phong', 426, 50)).toBe('tot');
    expect(phanLoai('phong', null, 10_000)).toBe('hong');
    expect(phanLoai('trang', 200, 4500)).toBe('cham');
  });
  it('cảnh báo khi 2 mẫu liền hỏng sau mẫu tốt; phục hồi khi tốt lại; một lần chập chờn thì im', () => {
    expect(quyetDinhCanhBao([false, false, true])).toBe('hong');
    expect(quyetDinhCanhBao([false, false])).toBe('hong');
    expect(quyetDinhCanhBao([false, false, false])).toBeNull();
    expect(quyetDinhCanhBao([false, true, true])).toBeNull();
    expect(quyetDinhCanhBao([true, false, false])).toBe('phuc-hoi');
    expect(quyetDinhCanhBao([true, false, true])).toBeNull();
    expect(cauSanSang('api', 'hong', 503)).toMatch(/mã 503/);
    expect(cauSanSang('api', 'hong', 503)).not.toMatch(/\d+\.\d+\.\d+\.\d+/);
  });
  it('tóm tắt: % chạy được theo cửa sổ, đếm mẫu thiếu 24 giờ, thời gian trung bình', () => {
    const m = (tt: MauSanSang['tt'], gioTruoc: number, ms = 100): MauSanSang => ({ muc: 'api', tt, ma: tt === 'hong' ? 503 : 200, ms, luc: d1(BAY - gioTruoc * 3_600_000) });
    const t = tomTatSanSang([m('tot', 0.1), m('hong', 0.4), m('cham', 1, 5000), m('tot', 50)], BAY);
    const api = t.find((x) => x.muc === 'api')!;
    expect(api.tyLe.gio24).toBe(66.67);
    expect(api.tyLe.ngay7).toBe(75);
    expect(api.thieu24).toBe(48 - 3);
    expect(api.msTb24).toBe(2550);
    expect(t.find((x) => x.muc === 'trang')!.tyLe.gio24).toBeNull();
  });
});

describe('cấu hình cron SEC4', () => {
  it('MỘT cron (gói Free 5 cron / tài khoản); lượt SEC4 ở phút 15 / 45; sao lưu chạy ở lượt đó', () => {
    const w = readFileSync('workers/api/wrangler.toml', 'utf8');
    expect(w).toMatch(/crons = \["\*\/15 \* \* \* \*"\]/);
    expect([0, 15, 30, 45].map((m) => laLuotSec4(Date.UTC(2026, 10, 16, 3, m)))).toEqual([false, true, false, true]);
    const i = readFileSync('workers/api/src/index.ts', 'utf8');
    expect(i.match(/saoLuuHangNgay\(/g)).toHaveLength(1);
    expect(i).toContain('laLuotSec4(e.scheduledTime)');
    expect(KHOA_SAO_LUU.test('2026-11-16')).toBe(true);
    expect(KHOA_SAO_LUU.test('2026-11-16-0930')).toBe(true);
    expect(KHOA_SAO_LUU.test('../x')).toBe(false);
  });
  /*
   * SEC4-sua2 (22/11/2026): cron SEC4 chưa bao giờ chạy trên production (lỗi 10072) nên KHÔNG ai thấy mục tiêu `api`
   * của bộ theo dõi hỏng: `DUONG_KIEM.api` = `/api/suc-khoe` mà Pages Function KHÔNG chuyển tiếp đường đó -> 404 ở
   * edge -> `phanLoai` xếp `hong` vĩnh viễn -> cảnh báo đỏ + Telegram SAI. Phép thử này giữ cho MỌI đường kiểm phải
   * thật sự tới được: `trang` là tệp tĩnh có trong `public/`, `api` là tuyến Pages Function chuyển tiếp, `phong` là
   * gốc của Worker phòng (bắt tay WebSocket, 426 được `phanLoai` miễn).
   */
  it('mọi DUONG_KIEM đều tới được thật: trang = tệp tĩnh, api = tuyến Pages Function chuyển tiếp', () => {
    expect(existsSync(`public${DUONG_KIEM.trang}`)).toBe(true);
    expect(DUONG_KIEM.api.startsWith('/api/')).toBe(true);
    const duong = DUONG_KIEM.api.slice('/api/'.length);
    const f = readFileSync('functions/api/[[path]].js', 'utf8');
    // Chuyển tiếp dạng `duong === '<tên>'` hoặc nằm trong một Set tuyến (TUYEN_DANH_TINH / TUYEN_BAN_DO...).
    const coNhanh = new RegExp(`duong === '${duong}'`).test(f);
    const coSet = new RegExp(`TUYEN_[A-Z_]+ = new Set\\(\\[[^\\]]*'${duong}'`).test(f);
    expect(coNhanh || coSet).toBe(true);
    expect(f).toContain("'https://api.noi-bo/api/suc-khoe'"); // đúng Worker nội bộ, không ra Internet
    expect(DUONG_KIEM.phong).toBe('/');
  });
});

describe.skipIf(!coPython())('Worker SEC4 trên SQLite thật (đủ 0032)', { timeout: 180_000 }, () => {
  let db: ReturnType<typeof taoCsdlThat>;
  beforeAll(() => { db = taoCsdlThat(); });
  const ok = (d: unknown, s = 200) => new Response(JSON.stringify({ status: 'success', data: d }), { status: s });
  const loi = (s: number, m: string) => new Response(JSON.stringify({ status: 'error', message: m }), { status: s });
  const them = (h: string, sau: unknown) => db.chayLo([{ sql: 'INSERT INTO kiem_toan (email, hanh_dong, doi_tuong, sau, ip) VALUES (?1, ?2, ?3, ?4, ?5)', thamSo: ['qt@xa.vn', h, 'dt', JSON.stringify(sau), '203.0.113.9'] }]);

  it('0032 dựng lại canh_bao_an_ninh mà trigger "thay đổi nhạy cảm" (0031) vẫn chạy + nhận loại mới', async () => {
    await them('dat-vai-tro', { vaiTro: 'quan-tri' });
    const [r] = await db.tatCa<{ loai: string }>("SELECT loai FROM canh_bao_an_ninh WHERE loai = 'cau-hinh'");
    expect(r.loai).toBe('cau-hinh');
    await db.chayLo([{ sql: "INSERT INTO canh_bao_an_ninh (loai, muc) VALUES ('san-sang', 'chan'), ('toan-ven', 'chan')", thamSo: [] }]);
    await db.chayLo([{ sql: "DELETE FROM canh_bao_an_ninh WHERE loai IN ('san-sang', 'toan-ven')", thamSo: [] }]);
  });

  it('niêm + bản sao R2 + xác minh nguyên vẹn; niêm thứ hai nối chuỗi; lượt trùng không ghi', async () => {
    const kho = khoGia();
    await them('chan-ip', { gio: 1 }); await them('go-chan-ip', {});
    const n1 = await niemPhongKiemToan(db, kho, BAY);
    expect(n1?.so_dong).toBe(3);
    expect(n1?.bam_truoc).toBe(GOC_CHUOI);
    expect(kho.ds.has(khoaR2Niem(n1!.den_id))).toBe(true);
    expect(await niemPhongKiemToan(db, kho, BAY)).toBeNull();
    await them('sua-nguong-an-ninh', { chan: 3 });
    const n2 = await niemPhongKiemToan(db, kho, BAY);
    expect(n2?.bam_truoc).toBe(n1!.bam);
    const [r2] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM niem_kiem_toan WHERE r2_luc IS NOT NULL');
    expect(r2.n).toBe(2);
    const kq = await xacMinhKiemToan(db, kho, true, BAY);
    expect(kq).toMatchObject({ nguyenVen: true, soNiem: 2, soDongDaNiem: 4, chuaNiem: 0, banSao: 2, gioiHan: false });
    // Bảng niêm chỉ thêm (trigger 0032).
    await expect(db.chayLo([{ sql: 'UPDATE niem_kiem_toan SET bam = ?1', thamSo: ['f'.repeat(64)] }])).rejects.toThrow(/chi them/);
    await expect(db.chayLo([{ sql: 'DELETE FROM niem_kiem_toan', thamSo: [] }])).rejects.toThrow(/chi them/);
  });

  it('kẻ có quyền D1 gỡ trigger rồi sửa dòng -> xác minh báo "sua" + cảnh báo toàn vẹn hằng ngày (03:15 VN)', async () => {
    const kho = khoGia();
    await niemPhongKiemToan(db, kho, BAY);
    await db.chayLo([{ sql: 'DROP TRIGGER kiem_toan_khong_sua', thamSo: [] }]);
    await db.chayLo([{ sql: "UPDATE kiem_toan SET sau = '{\"gio\":0}' WHERE hanh_dong = 'chan-ip'", thamSo: [] }]);
    const kq = await xacMinhKiemToan(db, undefined, false, BAY);
    expect(kq.nguyenVen).toBe(false);
    expect(kq.loi.map((x) => x.loai)).toContain('sua');
    expect(await xacMinhHangNgay(db, kho, Date.parse('2026-11-16T12:00:00Z'))).toBeNull();
    const hn = await xacMinhHangNgay(db, kho, Date.parse('2026-11-16T20:15:00Z'));
    expect(hn?.nguyenVen).toBe(false);
    const cb = await db.tatCa<{ muc: string; chiTiet: string }>("SELECT muc, chi_tiet AS chiTiet FROM canh_bao_an_ninh WHERE loai = 'toan-ven'");
    expect(cb).toHaveLength(1);
    expect(cb[0].muc).toBe('chan');
    expect(cb[0].chiTiet).not.toMatch(/203\.0\.113/);
  });

  it('tuyến studio: xác minh / sẵn sàng cần quyền xem; kiểm toán lọc q / tu / den', async () => {
    const url = (s: string) => new URL(`https://noi-bo/api/studio/${s}`);
    const khong = await xuLyNiemPhongStudio(['kiem-toan', 'xac-minh'], 'GET', { db, kho: undefined, anNinh: { xem: false }, url: url('kiem-toan/xac-minh'), bayGio: BAY, ok, loi });
    expect(khong?.status).toBe(403);
    const ss = await xuLyNiemPhongStudio(['an-ninh', 'san-sang'], 'GET', { db, kho: undefined, anNinh: { xem: true }, url: url('an-ninh/san-sang'), bayGio: BAY, ok, loi });
    expect(ss?.status).toBe(200);
    expect(await xuLyNiemPhongStudio(['an-ninh', 'dong'], 'GET', { db, kho: undefined, anNinh: { xem: true }, url: url('an-ninh/dong'), bayGio: BAY, ok, loi })).toBeNull();
    const kt = async (q: string) => (await (await xuLyKiemToan(['kiem-toan'], 'GET', { db, xem: true, quanTri: false, url: url(`kiem-toan?${q}`), ok, loi }))!.json()) as { data: { ds: Array<{ hanhDong: string; ip: string | null }> } };
    const r = await kt('q=CHAN');
    expect(r.data.ds.map((x) => x.hanhDong)).toEqual(['sua-nguong-an-ninh']);
    expect(r.data.ds[0].ip).toBeNull();
    expect((await kt('q=%25')).data.ds).toHaveLength(0);
    expect((await kt('tu=2099-01-01')).data.ds).toHaveLength(0);
    const sai = await xuLyKiemToan(['kiem-toan'], 'GET', { db, xem: true, quanTri: true, url: url('kiem-toan?tu=hom-qua'), ok, loi });
    expect(sai?.status).toBe(400);
  });

  it('sẵn sàng: ghi mẫu, 2 lần hỏng liền -> MỘT cảnh báo Bị chặn, tốt lại -> phục hồi', async () => {
    let hongApi = false;
    const goi = async (u: string) => {
      if (u.endsWith('/api/suc-khoe') && hongApi) return new Response('x', { status: 503 });
      if (u.startsWith('https://phong')) return new Response('', { status: 426 });
      return new Response('{}', { status: 200 });
    };
    const lan = async (t: number) => kiemSanSang(db, goi as never, BAY + t * 15 * 60_000);
    expect((await lan(0)).map((x) => x.tt)).toEqual(['tot', 'tot', 'tot']);
    hongApi = true; await lan(1); await lan(2); await lan(3);
    hongApi = false; await lan(4);
    const cb = await db.tatCa<{ muc: string; chiTiet: string }>("SELECT muc, chi_tiet AS chiTiet FROM canh_bao_an_ninh WHERE loai = 'san-sang' ORDER BY id");
    expect(cb.map((x) => [x.muc, JSON.parse(x.chiTiet).loai])).toEqual([['chan', 'hong'], ['thong-tin', 'phuc-hoi']]);
    const [n] = await db.tatCa<{ n: number }>("SELECT COUNT(*) AS n FROM san_sang WHERE muc = 'api'");
    expect(n.n).toBe(5);
  });

  it('sao lưu: mã băm lúc ghi; KIỂM khớp; tệp bị sửa -> báo; bản bấm tay không ghi đè bản ngày (Bucket Lock)', async () => {
    await db.chayLo([{ sql: "INSERT INTO studio_vai_tro (email, vai_tro, them_boi) VALUES ('qt@xa.vn', 'quan-tri', 'thu')", thamSo: [] }]);
    const kho = khoGia();
    const k = await saoLuu(db, kho, BAY);
    kho.khoa.add(k);
    const tay = await saoLuu(db, kho, BAY, true);
    expect(tay).toBe('sao-luu/2026-11-16-1007.json');
    const ok1 = await kiemSaoLuu(db, kho, '2026-11-16', 'qt@xa.vn');
    expect(ok1).toMatchObject({ khop: true, loi: [] });
    expect(ok1!.dem.vaiTro).toBe(1);
    kho.ds.set(tay, new TextEncoder().encode('{"phienBan":1}'));
    const hong = await kiemSaoLuu(db, kho, '2026-11-16-1007', 'qt@xa.vn');
    expect(hong!.khop).toBe(false);
    expect(hong!.loi[0]).toMatch(/KHÁC lúc ghi/);
    const [r] = await db.tatCa<{ kiemBoi: string }>('SELECT kiem_boi AS kiemBoi FROM sao_luu_bam WHERE khoa = ?1', tay);
    expect(r.kiemBoi).toBe('qt@xa.vn');
    expect(await kiemSaoLuu(db, kho, '2020-01-01', 'qt@xa.vn')).toBeNull();
  });
});
