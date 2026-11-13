/**
 * Phase ST8 (13/11/2026) - TUYẾN GIÁ DỊCH VỤ + NHÂN SỰ DỊCH VỤ (lõi `src/loi/gia-dich-vu.ts`, bảng D1 0027).
 *
 * Studio (sau Access; đọc mọi vai trò, ghi vai Sửa = quản trị / biên tập):
 *   GET    /api/studio/dich-vu                       -> { homNay, dichVu: [{...muc, heThong, giaHienHanh, giaSap, soLanDatGia}] }
 *   POST   /api/studio/dich-vu {ban ghi form}        -> mục mới (form theo lược đồ ST7 loại 'dich-vu')                        201
 *   PUT    /api/studio/dich-vu/:ma {ban ghi form}    -> sửa (mục hệ thống chưa có dòng D1 -> tạo dòng)
 *   DELETE /api/studio/dich-vu/:ma                   -> xóa mềm mục RIÊNG (mục hệ thống chỉ ẩn được) - lịch sử giá giữ
 *   GET    /api/studio/dich-vu/:ma/gia               -> lịch sử giá (mới trước) + trạng thái từng dòng
 *   POST   /api/studio/dich-vu/:ma/gia {gia, ngayApDung, ghiChu} -> một dòng giá mới (bất biến)                              201
 *   DELETE /api/studio/dich-vu/:ma/gia/:id           -> hủy dòng giá CHƯA tới ngày áp dụng
 *   GET    /api/studio/nhan-su-dich-vu               -> { nghe: [{ma, nhan, donVi, moTa, macDinh, soLuong}], toiDa }
 *   PUT    /api/studio/nhan-su-dich-vu {soLuong}     -> đặt số lượng mọi nghề
 * Công khai (Pages Function chuyển, cache CDN 5 phút): GET /api/gia-dich-vu -> { status, data: GoiDichVu } - CHỈ giá đang hiệu lực.
 *
 * Bảng chưa có (Worker deploy trước migration 0027): ĐỌC rơi về gốc trong mã, GHI trả 503.
 */
import type { CsdlGhi, Lenh } from './csdl';
import {
  DICH_VU_GOC, dungGoiDichVu, gopDichVu, gopNhanSu, huyDuoc, kiemMucGia, kiemNhanSu, laDichVuGoc, LoiDichVu, MA_DICH_VU, NGHE_DICH_VU, NHAN_SU_TOI_DA,
  ngayVN, giaHieuLuc, giaSapToi, trangThaiGia, type DichVu, type DongGia, type GoiDichVu,
} from '../../../src/loi/gia-dich-vu';
import { chuyenGiaTri, kiemBatBuocLoi, kiemThuocTinh, LoiLuocDo, traDanhMuc, TRUONG_LOI } from '../../../src/loi/luoc-do-form';
import { docDanhMuc, docLuocDo } from './luoc-do';

type Doc = Pick<CsdlGhi, 'tatCa'>;
const chuaCoBang = (e: unknown) => /no such table/i.test(String((e as Error)?.message));

const SQL_DV = 'SELECT ma, ten, nhom, don_vi AS donVi, mo_ta AS moTa, thu_tu AS thuTu, hien_thi AS hienThi, thuoc_tinh AS thuocTinh, da_xoa AS daXoa FROM dich_vu';
type HangDv = Omit<DichVu, 'hienThi' | 'thuocTinh'> & { hienThi: number; thuocTinh: string; daXoa: number };
const tuHang = (h: HangDv): DichVu => {
  let tt: unknown = {};
  try { tt = JSON.parse(h.thuocTinh || '{}'); } catch { /* hỏng: rỗng */ }
  return { ma: h.ma, ten: h.ten, nhom: h.nhom, donVi: h.donVi, moTa: h.moTa, thuTu: h.thuTu, hienThi: h.hienThi === 1, thuocTinh: tt && typeof tt === 'object' && !Array.isArray(tt) ? tt as Record<string, unknown> : {} };
};

/** Mục hiện hành (D1 gộp gốc, bỏ mục đã xóa). */
export const docDichVu = async (db: Doc): Promise<DichVu[]> => {
  let hang: HangDv[] = [];
  try { hang = await db.tatCa<HangDv>(SQL_DV); } catch (e) { if (!chuaCoBang(e)) throw e; }
  return gopDichVu(hang.filter((h) => !h.daXoa).map(tuHang));
};
const docDongGia = async (db: Doc, ma?: string): Promise<DongGia[]> => {
  try {
    const sql = 'SELECT id, dich_vu AS dichVu, gia, ngay_ap_dung AS ngayApDung, ghi_chu AS ghiChu, huy, nguoi, luc FROM gia_dich_vu';
    return ma ? await db.tatCa<DongGia>(`${sql} WHERE dich_vu = ?1 ORDER BY ngay_ap_dung DESC, id DESC LIMIT 500`, ma) : await db.tatCa<DongGia>(`${sql} WHERE huy = 0`);
  } catch (e) { if (chuaCoBang(e)) return []; throw e; }
};
export const docNhanSuDv = async (db: Doc): Promise<Record<string, number>> => {
  try { return gopNhanSu(await db.tatCa<{ nghe: string; soLuong: number }>('SELECT nghe, so_luong AS soLuong FROM nhan_su_dich_vu')); } catch (e) { if (chuaCoBang(e)) return gopNhanSu([]); throw e; }
};

/** Gói công khai cho trò chơi (giá đang hiệu lực theo ngày Việt Nam của `bayGio`). */
export const goiDichVuCongKhai = async (db: Doc, bayGio: number): Promise<GoiDichVu> => {
  const [ds, gia, ns] = await Promise.all([docDichVu(db), docDongGia(db), docNhanSuDv(db)]);
  return dungGoiDichVu(ds, gia, ns, ngayVN(bayGio));
};

export interface NguCanhDichVu {
  db: CsdlGhi; email: string; sua: boolean; bayGio: number;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  kiemToan: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}

/** Kiểm bản ghi form theo LƯỢC ĐỒ hiện hành (trường lõi theo định nghĩa trong mã, bắt buộc quản trị đặt, thuộc tính tùy biến). */
const kiemBanGhi = async (db: Doc, b: Record<string, unknown>): Promise<Omit<DichVu, 'ma' | 'heThong'>> => {
  const [dm, { ld }] = await Promise.all([docDanhMuc(db), docLuocDo(db, 'dich-vu')]);
  const tra = traDanhMuc(dm);
  const v: Record<string, unknown> = {};
  for (const d of TRUONG_LOI['dich-vu']) {
    const x = chuyenGiaTri(d, b[d.khoa], tra);
    if (x === undefined) throw new LoiLuocDo(`${d.nhan}: giá trị không hợp lệ.`);
    v[d.khoa] = x;
  }
  kiemBatBuocLoi(ld, v);
  return {
    ten: String(v.ten), nhom: String(v.nhom), donVi: String(v.donVi), moTa: (v.moTa as string | null) ?? null,
    thuTu: typeof v.thuTu === 'number' ? v.thuTu : 0, hienThi: v.hienThi !== false, thuocTinh: kiemThuocTinh(ld, b.thuocTinh, tra),
  };
};
const lenhGhiDv = (ma: string, d: Omit<DichVu, 'ma' | 'heThong'>): Lenh => ({
  sql: `INSERT INTO dich_vu (ma, ten, nhom, don_vi, mo_ta, thu_tu, hien_thi, thuoc_tinh, da_xoa, cap_nhat_luc) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, datetime('now'))
        ON CONFLICT (ma) DO UPDATE SET ten = ?2, nhom = ?3, don_vi = ?4, mo_ta = ?5, thu_tu = ?6, hien_thi = ?7, thuoc_tinh = ?8, cap_nhat_luc = datetime('now')`,
  thamSo: [ma, d.ten, d.nhom, d.donVi, d.moTa, d.thuTu, d.hienThi ? 1 : 0, JSON.stringify(d.thuocTinh)],
});
const maMoi = (): string => { const b = crypto.getRandomValues(new Uint8Array(6)); return `dv-${Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 10)}`; };

export const xuLyDichVuStudio = async (p: string[], m: string, c: NguCanhDichVu): Promise<Response | null> => {
  if (p[0] !== 'dich-vu' && p[0] !== 'nhan-su-dich-vu') return null;
  const { db, ok, loi } = c;
  const homNay = ngayVN(c.bayGio);
  const chay = async (lenh: Lenh[]): Promise<Response | null> => {
    try { await db.chayLo(lenh); return null; } catch (e) { if (chuaCoBang(e)) return loi(503, 'Máy chủ chưa áp migration 0027 (giá dịch vụ).'); throw e; }
  };
  try {
    // ---- nhân sự dịch vụ
    if (p[0] === 'nhan-su-dich-vu') {
      if (p.length !== 1) return loi(404, 'Không có tuyến này.');
      if (m === 'GET') {
        const ns = await docNhanSuDv(db);
        return ok({ toiDa: NHAN_SU_TOI_DA, nghe: NGHE_DICH_VU.map((n) => ({ ...n, soLuong: ns[n.ma] })) });
      }
      if (m !== 'PUT') return loi(405, 'Chỉ GET / PUT.');
      if (!c.sua) return loi(403, 'Vai trò của bạn không sửa được nhân sự dịch vụ.');
      const cu = await docNhanSuDv(db);
      const moi = kiemNhanSu((await c.than()).soLuong);
      const lenh: Lenh[] = NGHE_DICH_VU.map((n) => ({
        sql: "INSERT INTO nhan_su_dich_vu (nghe, so_luong, nguoi, luc) VALUES (?1, ?2, ?3, datetime('now')) ON CONFLICT (nghe) DO UPDATE SET so_luong = ?2, nguoi = ?3, luc = datetime('now')",
        thamSo: [n.ma, moi[n.ma], c.email],
      }));
      lenh.push(c.ghiNhatKy(c.email, 'sua-nhan-su-dich-vu', null, moi), c.kiemToan('sua-nhan-su-dich-vu', null, cu, moi));
      return (await chay(lenh)) ?? ok(moi);
    }

    // ---- danh sách / mục mới
    if (p.length === 1) {
      if (m === 'GET') {
        const [ds, gia] = await Promise.all([docDichVu(db), docDongGia(db)]);
        const hl = giaHieuLuc(gia, homNay); const sap = giaSapToi(gia, homNay);
        const dem = new Map<string, number>(); for (const g of gia) dem.set(g.dichVu, (dem.get(g.dichVu) ?? 0) + 1);
        return ok({
          homNay,
          dichVu: ds.map((d) => ({ ...d, giaHienHanh: hl.get(d.ma) ?? null, giaSap: sap.get(d.ma) ?? null, soLanDatGia: dem.get(d.ma) ?? 0, giaThamKhao: DICH_VU_GOC.find((g) => g.ma === d.ma)?.giaThamKhao ?? null })),
        });
      }
      if (m !== 'POST') return loi(405, 'Chỉ GET / POST.');
      if (!c.sua) return loi(403, 'Vai trò của bạn không sửa được dịch vụ.');
      if ((await docDichVu(db)).length >= 200) return loi(422, 'Tối đa 200 mục dịch vụ.');
      const d = await kiemBanGhi(db, await c.than());
      const ma = maMoi();
      return (await chay([lenhGhiDv(ma, d), c.ghiNhatKy(c.email, 'tao-dich-vu', ma, d), c.kiemToan('tao-dich-vu', ma, null, d)])) ?? ok({ ma }, 201);
    }

    const ma = p[1] ?? '';
    if (!MA_DICH_VU.test(ma)) return loi(404, 'Không có dịch vụ này.');
    const ds = await docDichVu(db);
    const cu = ds.find((x) => x.ma === ma);
    if (!cu) return loi(404, 'Không có dịch vụ này (hoặc đã xóa).');

    // ---- sửa / xóa mục
    if (p.length === 2) {
      if (m !== 'PUT' && m !== 'DELETE') return loi(405, 'Chỉ PUT / DELETE.');
      if (!c.sua) return loi(403, 'Vai trò của bạn không sửa được dịch vụ.');
      if (m === 'DELETE') {
        if (laDichVuGoc(ma)) return loi(422, 'Mục hệ thống (trò chơi dùng mã này) không xóa được - bỏ tích "Hiện trong trò chơi" để ẩn.');
        return (await chay([{ sql: "UPDATE dich_vu SET da_xoa = 1, cap_nhat_luc = datetime('now') WHERE ma = ?1", thamSo: [ma] }, c.ghiNhatKy(c.email, 'xoa-dich-vu', ma, undefined), c.kiemToan('xoa-dich-vu', ma, { ten: cu.ten }, null)])) ?? ok({ ma });
      }
      const d = await kiemBanGhi(db, await c.than());
      const { heThong: _h, ma: _m, ...truoc } = cu;
      return (await chay([lenhGhiDv(ma, d), c.ghiNhatKy(c.email, 'sua-dich-vu', ma, d), c.kiemToan('sua-dich-vu', ma, truoc, d)])) ?? ok({ ma });
    }

    // ---- giá
    if (p[2] !== 'gia') return loi(404, 'Không có tuyến này.');
    if (p.length === 3 && m === 'GET') {
      const ls = await docDongGia(db, ma);
      return ok({ homNay, gia: ls.map((g) => ({ ...g, huy: Boolean(g.huy), trangThai: trangThaiGia(g, ls, homNay), huyDuoc: huyDuoc(g, homNay) })) });
    }
    if (!c.sua) return loi(403, 'Vai trò của bạn không đặt được giá.');
    if (p.length === 3 && m === 'POST') {
      const g = kiemMucGia(await c.than(), homNay);
      const [{ n } = { n: 0 }] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM gia_dich_vu WHERE dich_vu = ?1', ma).catch((e) => { if (chuaCoBang(e)) return [{ n: 0 }]; throw e; });
      if (n >= 500) return loi(422, 'Mục này đã có 500 lần đặt giá - liên hệ quản trị dọn lịch sử.');
      const lenh: Lenh[] = [{ sql: 'INSERT INTO gia_dich_vu (dich_vu, gia, ngay_ap_dung, ghi_chu, nguoi) VALUES (?1, ?2, ?3, ?4, ?5)', thamSo: [ma, g.gia, g.ngayApDung, g.ghiChu, c.email] }];
      lenh.push(c.ghiNhatKy(c.email, 'dat-gia-dich-vu', ma, g), c.kiemToan('dat-gia-dich-vu', ma, null, g));
      return (await chay(lenh)) ?? ok({ ma, ...g, apDungNgay: g.ngayApDung <= homNay }, 201);
    }
    if (p.length === 4 && m === 'DELETE' && /^\d{1,12}$/.test(p[3])) {
      const [g] = await db.tatCa<DongGia>('SELECT id, dich_vu AS dichVu, gia, ngay_ap_dung AS ngayApDung, ghi_chu AS ghiChu, huy FROM gia_dich_vu WHERE id = ?1 AND dich_vu = ?2', Number(p[3]), ma);
      if (!g) return loi(404, 'Không có lần đặt giá này.');
      if (!huyDuoc(g, homNay)) return loi(422, g.huy ? 'Lần đặt giá này đã hủy.' : 'Giá đã / đang áp dụng là lịch sử - không hủy được. Đặt một giá mới để thay.');
      return (await chay([{ sql: 'UPDATE gia_dich_vu SET huy = 1 WHERE id = ?1 AND huy = 0', thamSo: [g.id] }, c.ghiNhatKy(c.email, 'huy-gia-dich-vu', ma, { id: g.id }), c.kiemToan('huy-gia-dich-vu', ma, { id: g.id, gia: g.gia, ngayApDung: g.ngayApDung }, null)])) ?? ok({ id: g.id });
    }
    return loi(404, 'Không có tuyến này.');
  } catch (e) {
    if (e instanceof LoiDichVu || e instanceof LoiLuocDo) return loi(400, e.message);
    throw e;
  }
};
