/**
 * NGƯỜI CHƠI & THIẾT BỊ - tuyến studio (kế hoạch Q1, 23/10/2026). Gọi từ `studio.ts` sau JWT Access + vai trò; lõi thuần (lọc, phân
 * trang, gộp trực tuyến, CSV) ở `src/loi/nguoi-choi.ts`.
 *
 *   GET    /api/studio/nguoi-choi?q=&loc=&hdh=&td=&qg=&pb=&trang=&co=   [quan-tri, giam-sat] một trang + tổng + số đang chơi + giá trị lọc
 *   GET    /api/studio/nguoi-choi?...&xuat=1                           [như trên] tối đa 5.000 dòng cho CSV (ghi nhật ký)
 *   GET    /api/studio/nguoi-choi/:ma                                  [như trên] chi tiết: lịch sử IP, tố cáo, tín hiệu, mã truy vết, sự kiện
 *   PUT    /api/studio/nguoi-choi/:ma/ten {ten}                        [như trên] sửa tên thiết bị (cùng bộ lọc tên của trò chơi)
 *   POST   /api/studio/nguoi-choi/:ma/da {lyDo?}                       [như trên] đá khỏi phòng chơi (phòng đóng WebSocket 4009)
 *   DELETE /api/studio/nguoi-choi/:ma                                  [quan-tri] xóa MỀM + dọn dữ liệu cá nhân + đá khỏi phòng
 *   POST   /api/studio/nguoi-choi/hang-loat {ma[], viec, gio?, lyDo?}  [viec xoa: quan-tri; còn lại: như trên] khoa | mo-khoa | da | xoa
 * Khóa một thiết bị vẫn qua `PUT /api/studio/thiet-bi/:id/khoa` (C3) - Q1 thêm: khóa xong thì đá khỏi phòng ngay.
 *
 * TRỰC TUYẾN: Worker phòng (`workers/phong`, entrypoint RPC `NoiBo`) qua Service Binding `PHONG` - entrypoint có tên KHÔNG có đường
 * vào từ Internet (chỉ Worker được bind gọi được), nên không cần khóa chung. Thiếu binding / phòng lỗi -> `coPhong: false`, lọc "Đang
 * chơi" trả rỗng, không chặn phần còn lại.
 * Mọi thao tác GHI thêm `nhat_ky` (mỗi thiết bị một dòng) trong cùng lô.
 */
import type { DongTrucTiep } from '../../../src/loi/an-ninh-tong-hop';
import type { CsdlGhi, Lenh } from './csdl';
import { bamIp } from './gioi-han';
import { locTenThietBi } from './danh-tinh';
import { docLocNguoiChoi, gopTrucTuyen, laIpTim, sqlChon, sqlDanhSach, TRAN_HANG_LOAT, type KetNoiTrucTuyen } from '../../../src/loi/nguoi-choi';

/** Hợp đồng RPC với `NoiBo` của `workers/phong/src/index.ts`. */
export interface PhongNoiBo {
  trucTuyen(): Promise<KetNoiTrucTuyen[]>;
  /** Đóng (4009) mọi kết nối của các thiết bị; trả số kết nối đã đóng. */
  da(tb: string[], lyDo: string): Promise<number>;
  /** SEC2: đẩy lô sự kiện an ninh tới `TramAnNinh`; trả số kết nối studio đang xem (0 -> isolate nghỉ đẩy 10 s). */
  dayAnNinh?(ds: DongTrucTiep[]): Promise<number>;
}

interface NguCanh {
  db: CsdlGhi; email: string; quanTri: boolean; giamSat: boolean; url: URL; muoi: string | undefined; phong: PhongNoiBo | undefined;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}

export const laMaThietBi = (x: unknown): x is string => typeof x === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(x);

/** Danh sách đang trong phòng (null = không hỏi được Worker phòng). */
export const layTrucTuyen = async (phong: PhongNoiBo | undefined): Promise<KetNoiTrucTuyen[] | null> => {
  if (!phong) return null;
  try { const ds = await phong.trucTuyen(); return Array.isArray(ds) ? ds : null; } catch { return null; }
};

/** Đá khỏi phòng - lỗi phòng nuốt im (thao tác chính - khóa / xóa - đã ghi xong). */
export const daKhoiPhong = async (phong: PhongNoiBo | undefined, tb: string[], lyDo: string): Promise<number | null> => {
  if (!phong || !tb.length) return null;
  try { return await phong.da(tb, lyDo); } catch { return null; }
};

const json = (ds: string[]) => JSON.stringify(ds);
const nhatKyNhieu = (email: string, hanhDong: string, ds: string[], chiTiet: unknown): Lenh => ({
  sql: 'INSERT INTO nhat_ky (nguoi, hanh_dong, doi_tuong, chi_tiet) SELECT ?1, ?2, value, ?3 FROM json_each(?4)',
  thamSo: [email, hanhDong, chiTiet === undefined ? null : JSON.stringify(chiTiet).slice(0, 4000), json(ds)],
});

/** Khóa có hạn (giờ > 0) hoặc mở khóa (0) nhiều thiết bị một câu. */
export const lenhKhoa = (ds: string[], gio: number, lyDo: string | null): Lenh => (gio
  ? { sql: "UPDATE thiet_bi SET bi_khoa_den = datetime('now', ?2), ly_do_khoa = ?3 WHERE id IN (SELECT value FROM json_each(?1))", thamSo: [json(ds), `+${gio} hours`, lyDo] }
  : { sql: 'UPDATE thiet_bi SET bi_khoa_den = NULL, ly_do_khoa = NULL WHERE id IN (SELECT value FROM json_each(?1))', thamSo: [json(ds)] });

/**
 * Xóa MỀM: dòng `thiet_bi` giữ lại (khóa ngoại của điểm, tố cáo người khác) nhưng mất tên, tài khoản, UA, IP; xóa lịch sử truy cập,
 * tín hiệu, kháng nghị; xóa IP / UA khỏi mã truy vết + sự kiện an ninh của nó. Cookie cũ thành vô hiệu (`/api/toi` coi như chưa có).
 */
export const lenhXoa = (ds: string[]): Lenh[] => {
  const d = json(ds);
  const trong = 'IN (SELECT value FROM json_each(?1))';
  return [
    { sql: `UPDATE thiet_bi SET xoa_luc = datetime('now'), ten = 'Đã xóa', trinh_duyet = NULL, tai_khoan_id = NULL, ip_cuoi = NULL, ip_bam_cuoi = NULL, quoc_gia = NULL, he_dieu_hanh = NULL, trinh_duyet_gon = NULL, bi_khoa_den = NULL, ly_do_khoa = NULL WHERE id ${trong} AND xoa_luc IS NULL`, thamSo: [d] },
    { sql: `DELETE FROM truy_cap WHERE thiet_bi_id ${trong}`, thamSo: [d] },
    { sql: `DELETE FROM tin_hieu WHERE thiet_bi_id ${trong}`, thamSo: [d] },
    { sql: `DELETE FROM khang_nghi WHERE thiet_bi_id ${trong}`, thamSo: [d] },
    { sql: `UPDATE truy_vet SET ip = NULL, ua = NULL, asn = NULL WHERE thiet_bi_id ${trong}`, thamSo: [d] },
    { sql: `UPDATE su_kien_an_ninh SET ip = NULL, ua = NULL WHERE thiet_bi_id ${trong}`, thamSo: [d] },
  ];
};

const docGio = (x: unknown): number | null => {
  const n = Number(x);
  return Number.isInteger(n) && n >= 1 && n <= 8760 ? n : null;
};
const docLyDo = (x: unknown, tran = 300): string | null => (typeof x === 'string' ? x.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, tran) || null : null);

export const xuLyNguoiChoiStudio = async (p: string[], m: string, c: NguCanh): Promise<Response | null> => {
  if (p[0] !== 'nguoi-choi') return null;
  const { db, ok, loi } = c;
  if (!c.giamSat) return loi(403, 'Chỉ Quản trị / Giám sát xem được người chơi.');

  if (p.length === 1 && m === 'GET') {
    const l = docLocNguoiChoi(c.url.searchParams);
    const xuat = c.url.searchParams.get('xuat') === '1';
    const ipBam = l.q && laIpTim(l.q) && c.muoi ? await bamIp(l.q.trim(), c.muoi) : null;
    const tt = await layTrucTuyen(c.phong);
    const gop = tt ? gopTrucTuyen(tt) : null;
    const q = sqlDanhSach(l, { ipBam, online: gop ? [...gop.theo.keys()] : null, xuat });
    const [[dem], ds] = await Promise.all([db.tatCa<{ n: number }>(q.dem.sql, ...q.dem.thamSo), db.tatCa<Record<string, unknown>>(q.ds.sql, ...q.ds.thamSo)]);
    for (const d of ds) {
      const o = gop?.theo.get(d.ma as string);
      d.online = o ? { phong: o.phong, ten: o.ten, vao: o.vao, soKetNoi: o.soKetNoi } : null;
    }
    if (xuat) {
      await db.chayLo([c.ghiNhatKy(c.email, 'xuat-csv-nguoi-choi', null, { soDong: ds.length, loc: c.url.search.slice(0, 300) })]);
      return ok({ tong: dem?.n ?? 0, ds });
    }
    const chon = await db.tatCa<{ k: string; v: string; n: number }>(sqlChon());
    return ok({ tong: dem?.n ?? 0, trang: l.trang, co: l.co, ds, chon, trucTuyen: gop ? { coPhong: true, soThietBi: gop.theo.size, khach: gop.khach } : { coPhong: false, soThietBi: 0, khach: 0 } });
  }

  if (p.length === 2 && p[1] === 'hang-loat' && m === 'POST') {
    const b = await c.than();
    const ds = Array.isArray(b.ma) ? [...new Set(b.ma.filter(laMaThietBi))] : [];
    if (!ds.length) return loi(400, 'Chưa chọn thiết bị nào.');
    if (ds.length > TRAN_HANG_LOAT) return loi(400, `Tối đa ${TRAN_HANG_LOAT} thiết bị một lượt.`);
    const viec = b.viec;
    const lyDo = docLyDo(b.lyDo);
    if (viec === 'khoa') {
      const gio = docGio(b.gio);
      if (!gio) return loi(400, 'Số giờ khóa là số nguyên 1 - 8760.');
      if (!lyDo) return loi(400, 'Thiếu lý do khóa (người chơi nhìn thấy).');
      await db.chayLo([lenhKhoa(ds, gio, lyDo), nhatKyNhieu(c.email, 'khoa-thiet-bi', ds, { gio, lyDo, hangLoat: ds.length })]);
      return ok({ viec, so: ds.length, daDong: await daKhoiPhong(c.phong, ds, 'khoa') });
    }
    if (viec === 'mo-khoa') {
      await db.chayLo([lenhKhoa(ds, 0, null), nhatKyNhieu(c.email, 'mo-khoa-thiet-bi', ds, { hangLoat: ds.length })]);
      return ok({ viec, so: ds.length });
    }
    if (viec === 'da') {
      if (!c.phong) return loi(503, 'Worker api chưa nối Worker phòng chơi (Service Binding PHONG).');
      const daDong = await daKhoiPhong(c.phong, ds, 'da');
      await db.chayLo([nhatKyNhieu(c.email, 'da-khoi-phong', ds, { lyDo, daDong, hangLoat: ds.length })]);
      return ok({ viec, so: ds.length, daDong });
    }
    if (viec === 'xoa') {
      if (!c.quanTri) return loi(403, 'Chỉ Quản trị xóa được thiết bị.');
      await db.chayLo([...lenhXoa(ds), nhatKyNhieu(c.email, 'xoa-thiet-bi', ds, { hangLoat: ds.length })]);
      return ok({ viec, so: ds.length, daDong: await daKhoiPhong(c.phong, ds, 'xoa') });
    }
    return loi(400, 'Thao tác hàng loạt không hợp lệ (khoa / mo-khoa / da / xoa).');
  }

  const ma = p[1];
  if (!laMaThietBi(ma)) return loi(400, 'Mã thiết bị không hợp lệ.');
  const [tb] = await db.tatCa<Record<string, unknown>>(
    `SELECT t.id AS ma, t.ten, t.trinh_duyet AS ua, t.tao_luc AS taoLuc, t.lan_cuoi AS lanCuoi, t.ip_cuoi AS ipCuoi, t.quoc_gia AS quocGia,
            t.he_dieu_hanh AS heDieuHanh, t.trinh_duyet_gon AS trinhDuyet, t.phien_ban AS phienBan, t.xoa_luc AS xoaLuc,
            CASE WHEN t.bi_khoa_den > datetime('now') THEN t.bi_khoa_den END AS khoaDen, t.ly_do_khoa AS lyDoKhoa,
            t.tai_khoan_id AS taiKhoan, k.ten AS tenTaiKhoan, k.nha_cung_cap AS nhaCungCap, k.tao_luc AS tkTaoLuc
       FROM thiet_bi t LEFT JOIN tai_khoan k ON k.id = t.tai_khoan_id WHERE t.id = ?1`, ma);
  if (!tb) return loi(404, 'Không có thiết bị này.');

  if (p.length === 2 && m === 'GET') {
    const [truyCap, cungIp, toCao, khangNghi, tinHieu, truyVet, suKien, nhatKy, tt] = await Promise.all([
      db.tatCa(`SELECT ngay, ip, ip_bam AS ipBam, quoc_gia AS quocGia, asn, he_dieu_hanh AS heDieuHanh, trinh_duyet AS trinhDuyet, phien_ban AS phienBan,
                  so_lan AS soLan, dau_luc AS dauLuc, luc FROM truy_cap WHERE thiet_bi_id = ?1 ORDER BY luc DESC LIMIT 100`, ma),
      db.tatCa(`SELECT x.id AS ma, x.ten, x.lan_cuoi AS lanCuoi FROM thiet_bi x, thiet_bi t
                 WHERE t.id = ?1 AND t.ip_bam_cuoi IS NOT NULL AND x.ip_bam_cuoi = t.ip_bam_cuoi AND x.id <> t.id AND x.xoa_luc IS NULL ORDER BY x.lan_cuoi DESC LIMIT 20`, ma),
      db.tatCa('SELECT nguoi_to AS nguoiTo, ly_do AS lyDo, luc FROM to_cao WHERE nguoi_bi = ?1 ORDER BY luc DESC LIMIT 50', ma),
      db.tatCa('SELECT id, noi_dung AS noiDung, luc, trang_thai AS trangThai FROM khang_nghi WHERE thiet_bi_id = ?1 ORDER BY luc DESC LIMIT 20', ma),
      db.tatCa('SELECT loai, chi_tiet AS chiTiet, luc FROM tin_hieu WHERE thiet_bi_id = ?1 ORDER BY id DESC LIMIT 50', ma),
      db.tatCa('SELECT ma, trang, ip, quoc_gia AS quocGia, he_dieu_hanh AS heDieuHanh, trinh_duyet AS trinhDuyet, tao_luc AS taoLuc FROM truy_vet WHERE thiet_bi_id = ?1 ORDER BY tao_luc DESC LIMIT 50', ma),
      db.tatCa('SELECT id, loai, muc, ip, tuyen, luc FROM su_kien_an_ninh WHERE thiet_bi_id = ?1 ORDER BY id DESC LIMIT 50', ma),
      db.tatCa('SELECT id, luc, nguoi, hanh_dong AS hanhDong, chi_tiet AS chiTiet FROM nhat_ky WHERE doi_tuong = ?1 ORDER BY id DESC LIMIT 50', ma),
      layTrucTuyen(c.phong),
    ]);
    const o = tt ? gopTrucTuyen(tt).theo.get(ma) : undefined;
    // Xem chi tiết = xem IP thô của một người: ghi nhật ký (ai xem dữ liệu cá nhân của ai).
    await db.chayLo([c.ghiNhatKy(c.email, 'xem-thiet-bi', ma, undefined)]);
    return ok({ ...tb, online: o ? { phong: o.phong, ten: o.ten, vao: o.vao, soKetNoi: o.soKetNoi } : null, coPhong: tt !== null, truyCap, cungIp, toCao, khangNghi, tinHieu, truyVet, suKien, nhatKy });
  }
  if (tb.xoaLuc) return loi(409, 'Thiết bị đã bị xóa.');
  if (p.length === 3 && p[2] === 'ten' && m === 'PUT') {
    const ten = locTenThietBi((await c.than()).ten);
    await db.chayLo([{ sql: 'UPDATE thiet_bi SET ten = ?2 WHERE id = ?1', thamSo: [ma, ten] }, c.ghiNhatKy(c.email, 'doi-ten-thiet-bi', ma, { cu: tb.ten, moi: ten })]);
    return ok({ ma, ten });
  }
  if (p.length === 3 && p[2] === 'da' && m === 'POST') {
    if (!c.phong) return loi(503, 'Worker api chưa nối Worker phòng chơi (Service Binding PHONG).');
    const lyDo = docLyDo((await c.than()).lyDo);
    const daDong = await daKhoiPhong(c.phong, [ma], 'da');
    await db.chayLo([c.ghiNhatKy(c.email, 'da-khoi-phong', ma, { lyDo, daDong })]);
    return ok({ ma, daDong });
  }
  if (p.length === 2 && m === 'DELETE') {
    if (!c.quanTri) return loi(403, 'Chỉ Quản trị xóa được thiết bị.');
    await db.chayLo([...lenhXoa([ma]), c.ghiNhatKy(c.email, 'xoa-thiet-bi', ma, { ten: tb.ten })]);
    return ok({ ma, daDong: await daKhoiPhong(c.phong, [ma], 'xoa') });
  }
  return loi(405, 'Phương thức không hợp lệ.');
};
