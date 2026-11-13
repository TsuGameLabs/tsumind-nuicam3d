/**
 * Phase ST7 (13/11/2026) - TUYẾN LƯỢC ĐỒ FORM + DANH MỤC của studio (lõi `src/loi/luoc-do-form.ts`, bảng D1 0026).
 *
 *   GET    /api/studio/luoc-do                         -> { luocDo: [{loai, nhan, phienBan, ld}], danhMuc: [{...bo, phienBan}] }  [mọi vai trò]
 *   GET    /api/studio/luoc-do/:loai/lich-su           -> [{phienBan, ghiChu, tuBan, nguoi, luc}]                                [Quản trị]
 *   GET    /api/studio/luoc-do/:loai/:so               -> lược đồ của phiên bản đó (để hoàn tác)                                 [Quản trị]
 *   POST   /api/studio/luoc-do/:loai/xem-truoc {luocDo} -> bản xem trước di trú (thay đổi, chặn, mất dữ liệu)                    [Quản trị]
 *   POST   /api/studio/luoc-do/:loai {luocDo, phienBanGoc, ghiChu?, dongYMatDuLieu?, tuBan?} -> xuất bản phiên bản mới + di trú
 *          `thuoc_tinh` trong CÙNG lô D1 (lỗi giữa chừng = không ghi gì)                                                      [Quản trị]
 *   GET    /api/studio/danh-muc/:bo/lich-su            -> các phiên bản (kèm mục) để hoàn tác                                    [Quản trị]
 *   PUT    /api/studio/danh-muc/:bo {nhan, muc, phienBanGoc, ghiChu?} -> phiên bản mới (tạo bộ mới khi phienBanGoc = 0)      [Quản trị]
 *   DELETE /api/studio/danh-muc/:bo {phienBanGoc}      -> xóa bộ (không hệ thống, không trường nào dùng)                         [Quản trị]
 *
 * Bảng chưa có (Worker deploy trước migration 0026): ĐỌC rơi về gốc trong mã, GHI trả 503 - không làm hỏng tuyến địa danh / đơn vị.
 */
import type { CsdlGhi, Lenh } from './csdl';
import {
  boSungLoi, chanXoaMuc, diTruThuocTinh, gopDanhMuc, kiemBoDanhMuc, kiemLuocDo, LOAI_CO_BAN_GHI, LOAI_TAI_NGUYEN, luocDoGoc, LoiLuocDo, nhanDanhMuc,
  NHAN_LOAI_TN, sapXepKhoa, traDanhMuc, truongDungBo, xemTruocDiTru,
  type BanGhiDiTru, type BoDanhMuc, type LoaiTaiNguyen, type LuocDoForm, type TruongCu,
} from '../../../src/loi/luoc-do-form';

type Doc = Pick<CsdlGhi, 'tatCa'>;
export type BoCoPhienBan = BoDanhMuc & { phienBan: number };

const laLoai = (x: string): x is LoaiTaiNguyen => (LOAI_TAI_NGUYEN as readonly string[]).includes(x);

/** Danh mục hiện hành (bản mới nhất mỗi bộ, bỏ bộ đã xóa) gộp với gốc trong mã. */
export const docDanhMuc = async (db: Doc): Promise<BoCoPhienBan[]> => {
  let hang: Array<{ bo: string; nhan: string; muc: string; daXoa: number; phienBan: number }> = [];
  try {
    hang = await db.tatCa('SELECT d.bo, d.nhan, d.muc, d.da_xoa AS daXoa, d.phien_ban AS phienBan FROM danh_muc d JOIN (SELECT bo, MAX(phien_ban) AS pb FROM danh_muc GROUP BY bo) m ON m.bo = d.bo AND m.pb = d.phien_ban');
  } catch { /* chưa áp 0026 */ }
  const ban = new Map(hang.map((h) => [h.bo, h.phienBan]));
  const tuD1 = hang.filter((h) => !h.daXoa).map((h): BoDanhMuc => { let muc = []; try { muc = JSON.parse(h.muc); } catch { /* hỏng: rỗng */ } return { ma: h.bo, nhan: h.nhan, muc: Array.isArray(muc) ? muc : [] }; });
  const xoa = new Set(hang.filter((h) => h.daXoa).map((h) => h.bo));
  return gopDanhMuc(tuD1).filter((b) => b.heThong || !xoa.has(b.ma)).map((b) => ({ ...b, phienBan: ban.get(b.ma) ?? 0 }));
};
/** Mã mục của một bộ (kể cả ẩn) - Worker kiểm cột `loai` / `kieu`. */
export const maTrongBo = (ds: readonly BoDanhMuc[], bo: string): string[] => (ds.find((b) => b.ma === bo)?.muc ?? []).map((m) => m.ma);

/** Lược đồ hiện hành; chưa có phiên bản nào -> gốc (địa danh: kèm thuộc tính điểm cũ `cau_hinh.luoc_do_diem`). */
export const docLuocDo = async (db: Doc, loai: LoaiTaiNguyen): Promise<{ ld: LuocDoForm; phienBan: number }> => {
  try {
    const [r] = await db.tatCa<{ noiDung: string; phienBan: number }>('SELECT noi_dung AS noiDung, phien_ban AS phienBan FROM luoc_do WHERE loai = ?1 ORDER BY phien_ban DESC LIMIT 1', loai);
    // ST9: lược đồ xuất bản trước khi mã thêm trường lõi -> bổ sung trường lõi thiếu.
    if (r) return { ld: boSungLoi({ ...(JSON.parse(r.noiDung) as LuocDoForm), loai }), phienBan: r.phienBan };
  } catch { /* chưa áp 0026 */ }
  let cu: TruongCu[] = [];
  if (loai === 'dia-danh') {
    try { const [c] = await db.tatCa<{ g: string }>("SELECT gia_tri AS g FROM cau_hinh WHERE khoa = 'luoc_do_diem'"); const v = c ? JSON.parse(c.g) : []; cu = Array.isArray(v) ? v : []; } catch { /* không có */ }
  }
  return { ld: luocDoGoc(loai, cu), phienBan: 0 };
};

// ST8: `dich_vu` (cột danh mục `nhom`) - bảng có từ migration 0027. ST9 (0028): vật phẩm / nhiệm vụ không có trường lõi kiểu danh
// mục (cột `ten` chỉ để giữ dạng), sản phẩm có `loai`.
const BANG: Partial<Record<LoaiTaiNguyen, { bang: string; cot: string }>> = {
  'dia-danh': { bang: 'dia_danh', cot: 'loai' }, 'don-vi': { bang: 'don_vi', cot: 'kieu' }, 'dich-vu': { bang: 'dich_vu', cot: 'nhom' },
  'vat-pham': { bang: 'vat_pham_the_gioi', cot: 'ten' }, 'san-pham': { bang: 'san_pham_dia_phuong', cot: 'loai' }, 'nhiem-vu': { bang: 'nhiem_vu', cot: 'ten' },
};
const docBanGhi = async (db: Doc, loai: LoaiTaiNguyen): Promise<BanGhiDiTru[]> => {
  const b = BANG[loai];
  if (!b) return [];
  let hang: Array<{ ma: string; tt: string | null; c: string | null }>;
  try { hang = await db.tatCa(`SELECT ma, thuoc_tinh AS tt, ${b.cot} AS c FROM ${b.bang}`); } catch (e) {
    // Worker deploy trước migration của bảng (vd 0027 `dich_vu`): chưa có bản ghi - không làm hỏng danh mục / lược đồ loại khác.
    if (/no such table/i.test(String((e as Error).message))) return [];
    throw e;
  }
  return hang.map((h) => { let tt: unknown = {}; try { tt = JSON.parse(h.tt ?? '{}'); } catch { /* hỏng */ } return { ma: h.ma, thuocTinh: tt && typeof tt === 'object' && !Array.isArray(tt) ? tt as Record<string, unknown> : {}, loi: { [b.cot]: h.c } }; });
};
/** Mã mục -> số bản ghi đang dùng (mọi trường lõi / tùy biến của mọi lược đồ hiện hành trỏ tới bộ `bo`). */
const demDung = async (db: Doc, bo: string): Promise<Map<string, number>> => {
  const dem = new Map<string, number>();
  for (const loai of LOAI_CO_BAN_GHI) {
    const { ld } = await docLuocDo(db, loai);
    const ds = truongDungBo([ld], bo);
    if (!ds.length) continue;
    for (const r of await docBanGhi(db, loai)) {
      for (const { truong } of ds) {
        const v = truong.loi ? r.loi?.[truong.khoa] : r.thuocTinh[truong.khoa];
        if (typeof v === 'string' && v) dem.set(v, (dem.get(v) ?? 0) + 1);
      }
    }
  }
  return dem;
};

export interface NguCanhLuocDo {
  db: CsdlGhi; email: string; quanTri: boolean;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  kiemToan: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}

const soNguyen = (x: unknown): number => (typeof x === 'number' && Number.isInteger(x) && x >= 0 ? x : -1);
const ghiChuCua = (x: unknown): string | null => (typeof x === 'string' && x.trim() ? x.normalize('NFC').trim().slice(0, 300) : null);

export const xuLyLuocDoStudio = async (p: string[], m: string, c: NguCanhLuocDo): Promise<Response | null> => {
  if (p[0] !== 'luoc-do' && p[0] !== 'danh-muc') return null;
  const { db, ok, loi } = c;
  try {
    if (p[0] === 'luoc-do' && p.length === 1 && m === 'GET') {
      const danhMuc = await docDanhMuc(db);
      const luocDo = [];
      for (const loai of LOAI_TAI_NGUYEN) { const r = await docLuocDo(db, loai); luocDo.push({ loai, nhan: NHAN_LOAI_TN[loai], phienBan: r.phienBan, ld: r.ld }); }
      return ok({ luocDo, danhMuc });
    }
    if (!c.quanTri) return loi(403, 'Chỉ Quản trị sửa lược đồ và danh mục.');

    if (p[0] === 'luoc-do') {
      const loai = p[1] ?? '';
      if (!laLoai(loai)) return loi(404, 'Không có loại tài nguyên này.');
      if (p[2] === 'lich-su' && p.length === 3 && m === 'GET') {
        return ok(await db.tatCa('SELECT phien_ban AS phienBan, ghi_chu AS ghiChu, tu_ban AS tuBan, nguoi, luc FROM luoc_do WHERE loai = ?1 ORDER BY phien_ban DESC LIMIT 100', loai));
      }
      if (p.length === 3 && /^\d{1,6}$/.test(p[2]) && m === 'GET') {
        const [r] = await db.tatCa<{ noiDung: string }>('SELECT noi_dung AS noiDung FROM luoc_do WHERE loai = ?1 AND phien_ban = ?2', loai, Number(p[2]));
        return r ? ok({ ...(JSON.parse(r.noiDung) as LuocDoForm), loai }) : loi(404, 'Không có phiên bản này.');
      }
      const laXemTruoc = p[2] === 'xem-truoc' && p.length === 3;
      if (m !== 'POST' || !(laXemTruoc || p.length === 2)) return loi(404, 'Không có tuyến này.');
      const b = await c.than();
      const danhMuc = await docDanhMuc(db);
      const moi = kiemLuocDo(b.luocDo, loai, new Set(danhMuc.map((x) => x.ma)));
      const { ld: cu, phienBan } = await docLuocDo(db, loai);
      const banGhi = await docBanGhi(db, loai);
      const dm = traDanhMuc(danhMuc);
      const xt = xemTruocDiTru(cu, moi, banGhi, dm);
      if (laXemTruoc) return ok({ ...xt, phienBanHienHanh: phienBan });
      if (soNguyen(b.phienBanGoc) !== phienBan) return loi(409, `Lược đồ đã có phiên bản mới hơn (v${phienBan}) - tải lại rồi xem trước lần nữa.`);
      if (xt.chan.length) return loi(422, `Không xuất bản được: ${xt.chan[0]}`);
      if (xt.matDuLieu.length && b.dongYMatDuLieu !== true) return loi(409, `Xuất bản sẽ xóa dữ liệu - xác nhận rõ trong bản xem trước: ${xt.matDuLieu[0]}`);
      if (!xt.thayDoi.length && phienBan > 0) return loi(400, 'Không có thay đổi nào so với bản hiện hành.');
      const tuBan = soNguyen(b.tuBan);
      const lenh: Lenh[] = [{
        sql: 'INSERT INTO luoc_do (loai, phien_ban, noi_dung, ghi_chu, tu_ban, nguoi) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
        thamSo: [loai, phienBan + 1, JSON.stringify(moi), ghiChuCua(b.ghiChu), tuBan > 0 ? tuBan : null, c.email],
      }];
      const bg = BANG[loai];
      let doi = 0;
      if (bg) {
        for (const r of banGhi) {
          const kq = diTruThuocTinh(cu, moi, r.thuocTinh, dm);
          if (JSON.stringify(sapXepKhoa(kq.tt)) === JSON.stringify(sapXepKhoa(r.thuocTinh))) continue;
          doi += 1;
          lenh.push({ sql: `UPDATE ${bg.bang} SET thuoc_tinh = ?2 WHERE ma = ?1`, thamSo: [r.ma, JSON.stringify(kq.tt)] });
        }
      }
      lenh.push(c.ghiNhatKy(c.email, 'xuat-ban-luoc-do', loai, { phienBan: phienBan + 1, tuBan: tuBan > 0 ? tuBan : null, thayDoi: xt.thayDoi.slice(0, 20), banGhiDoi: doi }));
      lenh.push(c.kiemToan('xuat-ban-luoc-do', loai, { phienBan, soTruong: cu.truong.length }, { phienBan: phienBan + 1, soTruong: moi.truong.length, matDuLieu: xt.matDuLieu }));
      try { await db.chayLo(lenh); } catch (e) {
        if (/UNIQUE|PRIMARY/i.test(String((e as Error).message))) return loi(409, 'Có người vừa xuất bản lược đồ này - tải lại rồi thử lại.');
        if (/no such table/i.test(String((e as Error).message))) return loi(503, 'Máy chủ chưa áp migration 0026 (lược đồ).');
        throw e;
      }
      return ok({ phienBan: phienBan + 1, banGhiDoi: doi }, 201);
    }

    // ---- danh mục
    const bo = p[1] ?? '';
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(bo)) return loi(404, 'Không có danh mục này.');
    const ds = await docDanhMuc(db);
    const cu = ds.find((x) => x.ma === bo);
    if (p[2] === 'lich-su' && p.length === 3 && m === 'GET') {
      const h = await db.tatCa<{ phienBan: number; nhan: string; muc: string; daXoa: number; ghiChu: string | null; nguoi: string; luc: string }>('SELECT phien_ban AS phienBan, nhan, muc, da_xoa AS daXoa, ghi_chu AS ghiChu, nguoi, luc FROM danh_muc WHERE bo = ?1 ORDER BY phien_ban DESC LIMIT 50', bo);
      return ok(h.map((x) => ({ ...x, muc: JSON.parse(x.muc) })));
    }
    if (p.length !== 2 || (m !== 'PUT' && m !== 'DELETE')) return loi(404, 'Không có tuyến này.');
    const b = await c.than();
    const phienBan = cu?.phienBan ?? 0;
    if (soNguyen(b.phienBanGoc) !== phienBan) return loi(409, `Danh mục đã đổi (v${phienBan}) - tải lại trang rồi sửa lại.`);
    const dsLd = await Promise.all(LOAI_TAI_NGUYEN.map(async (l) => (await docLuocDo(db, l)).ld));
    let lenh: Lenh;
    let sau: BoDanhMuc | null = null;
    if (m === 'DELETE') {
      if (!cu) return loi(404, 'Không có danh mục này.');
      if (cu.heThong) return loi(422, 'Danh mục hệ thống không xóa được.');
      const dung = truongDungBo(dsLd, bo);
      if (dung.length) return loi(422, `Danh mục đang được trường "${dung[0].truong.nhan}" (${NHAN_LOAI_TN[dung[0].loai]}) dùng - đổi trường đó trước.`);
      lenh = { sql: 'INSERT INTO danh_muc (bo, phien_ban, nhan, muc, da_xoa, ghi_chu, nguoi) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6)', thamSo: [bo, phienBan + 1, cu.nhan, JSON.stringify(cu.muc), ghiChuCua(b.ghiChu), c.email] };
    } else {
      if (!cu && ds.length >= 30) return loi(422, 'Tối đa 30 danh mục.');
      sau = kiemBoDanhMuc({ ...b, ma: bo }, cu);
      const chan = chanXoaMuc(cu, sau, await demDung(db, bo));
      if (chan.length) return loi(422, chan[0]);
      lenh = { sql: 'INSERT INTO danh_muc (bo, phien_ban, nhan, muc, ghi_chu, nguoi) VALUES (?1, ?2, ?3, ?4, ?5, ?6)', thamSo: [bo, phienBan + 1, sau.nhan, JSON.stringify(sau.muc.map(({ heThong: _h, ...x }) => x)), ghiChuCua(b.ghiChu), c.email] };
    }
    try {
      await db.chayLo([lenh, c.ghiNhatKy(c.email, m === 'DELETE' ? 'xoa-danh-muc' : 'sua-danh-muc', bo, { phienBan: phienBan + 1, soMuc: sau?.muc.length ?? 0 }),
        c.kiemToan(m === 'DELETE' ? 'xoa-danh-muc' : 'sua-danh-muc', bo, cu ? { phienBan, muc: cu.muc.map((x) => x.ma) } : null, sau ? { phienBan: phienBan + 1, muc: sau.muc.map((x) => x.ma) } : null)]);
    } catch (e) {
      if (/UNIQUE|PRIMARY/i.test(String((e as Error).message))) return loi(409, 'Có người vừa sửa danh mục này - tải lại rồi thử lại.');
      if (/no such table/i.test(String((e as Error).message))) return loi(503, 'Máy chủ chưa áp migration 0026 (danh mục).');
      throw e;
    }
    return ok({ ma: bo, phienBan: phienBan + 1 });
  } catch (e) {
    if (e instanceof LoiLuocDo) return loi(400, e.message);
    throw e;
  }
};

/** Gói công khai cho trò chơi: nhãn mục của mọi bộ (kể cả mục ẩn - bản ghi cũ còn dùng). */
export const danhMucCongKhai = async (db: Doc): Promise<Record<string, Record<string, string>>> =>
  Object.fromEntries((await docDanhMuc(db)).map((b) => [b.ma, nhanDanhMuc(b)]));
