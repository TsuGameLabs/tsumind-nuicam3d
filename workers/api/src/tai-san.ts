/**
 * Phase ST9 (13/11/2026) - TUYẾN TÀI SẢN & NHIỆM VỤ của studio (lõi `src/loi/tai-san.ts`, bảng D1 0028).
 *
 * Đọc mọi vai trò; ghi bản ghi vai Sửa (quản trị / biên tập); XUẤT BẢN vai Xuất bản (quản trị / xuất bản):
 *   GET    /api/studio/tai-san                       -> { homNay, vatPham, sanPham, nhiemVu (kèm trangThai lịch), danhHieu, dichVu, moHinh, xuatBan }
 *   POST   /api/studio/tai-san/:loai {bản ghi form}  -> tạo (loai = vat-pham | san-pham | nhiem-vu; form theo lược đồ ST7)        201
 *   PUT    /api/studio/tai-san/:loai/:ma             -> sửa
 *   DELETE /api/studio/tai-san/:loai/:ma             -> xóa mềm (vật phẩm còn nhiệm vụ dùng -> 422)
 *   GET    /api/studio/tai-san/xuat-ban              -> xem trước: số thêm / bỏ / đổi so với gói đang phục vụ, lỗi chặn, cảnh báo, bamGoc
 *   POST   /api/studio/tai-san/xuat-ban {bamGoc, ghiChu?} -> ghi `taiSan` vào gói nội dung MỚI (giữ NPC / câu hỏi / luật), 409 khi
 *          người khác vừa xuất bản (khóa `moi_nhat` duy nhất chặn cả hai lượt cùng lúc), 422 khi còn lỗi chặn
 *   GET    /api/studio/tai-san/lich-su               -> 20 gói nội dung gần nhất (phiên bản tài sản, người, lúc)
 * Công khai: phần `taiSan` đi trong `GET /api/noi-dung` (tuyến có sẵn, `diem.ts`) - đáp án câu hỏi nhiệm vụ chỉ ở cột `dap_an`.
 *
 * Bảng chưa có (Worker deploy trước migration 0028): ĐỌC trả danh sách rỗng, GHI trả 503.
 */
import type { CsdlGhi, Lenh } from './csdl';
import {
  dungGoiTaiSan, gopGoiNoiDung, kiemBuoc, kiemLich, laLoaiTaiSan, LoiTaiSan, MA_TAI_SAN, muoiCua, soGoi, TIEN_TO_MA, TOI_DA_MOI_LOAI,
  trangThaiLich, docGoiTaiSan, vatPhamCuaNhiemVu, type GoiTaiSan, type LoaiTaiSan, type NhiemVu, type SanPham, type VatPhamTg,
} from '../../../src/loi/tai-san';
import { chuyenGiaTri, kiemBatBuocLoi, kiemThuocTinh, LoiLuocDo, traDanhMuc, TRUONG_LOI } from '../../../src/loi/luoc-do-form';
import { ngayVN } from '../../../src/loi/gia-dich-vu';
import { logoHopLe } from '../../../src/loi/bien-cong';
import { docDanhMuc, docLuocDo } from './luoc-do';
import { docDichVu } from './dich-vu';

type Doc = Pick<CsdlGhi, 'tatCa'>;
const chuaCoBang = (e: unknown) => /no such table/i.test(String((e as Error)?.message));

/** Khóa form -> cột D1, theo đúng thứ tự `TRUONG_LOI` (trừ trường không có cột). */
const COT: Record<LoaiTaiSan, { bang: string; cot: Record<string, string> }> = {
  'vat-pham': { bang: 'vat_pham_the_gioi', cot: { ten: 'ten', moTa: 'mo_ta', anh: 'anh', moHinh: 'mo_hinh', viDo: 'vi_do', kinhDo: 'kinh_do', roiNgauNhien: 'roi_ngau_nhien', banKinh: 'ban_kinh', soLuong: 'so_luong', batTu: 'bat_tu', tatSau: 'tat_sau', thuTu: 'thu_tu', hienThi: 'hien_thi' } },
  'san-pham': { bang: 'san_pham_dia_phuong', cot: { ten: 'ten', loai: 'loai', saoOcop: 'sao_ocop', moTa: 'mo_ta', anh: 'anh', dichVu: 'dich_vu', noiBan: 'noi_ban', viDo: 'vi_do', kinhDo: 'kinh_do', thuTu: 'thu_tu', hienThi: 'hien_thi' } },
  'nhiem-vu': { bang: 'nhiem_vu', cot: { ten: 'ten', moTa: 'mo_ta', buoc: 'buoc', thuongDiem: 'thuong_diem', thuongXp: 'thuong_xp', danhHieu: 'danh_hieu', batTu: 'bat_tu', tatSau: 'tat_sau', thuTu: 'thu_tu', hienThi: 'hien_thi' } },
};
const TICH = new Set(['hienThi', 'roiNgauNhien']);

type BanGhi = VatPhamTg | SanPham | NhiemVu;
const tuHang = (loai: LoaiTaiSan, h: Record<string, unknown>): BanGhi => {
  const r: Record<string, unknown> = { ma: h.ma };
  for (const k of Object.keys(COT[loai].cot)) r[k] = TICH.has(k) ? h[k] === 1 : h[k] ?? null;
  if (loai === 'nhiem-vu') { try { const b = JSON.parse(String(h.buoc ?? '[]')); r.buoc = Array.isArray(b) ? b : []; } catch { r.buoc = []; } }
  let tt: unknown = {};
  try { tt = JSON.parse(String(h.thuocTinh ?? '{}')); } catch { /* hỏng: rỗng */ }
  r.thuocTinh = tt && typeof tt === 'object' && !Array.isArray(tt) ? tt : {};
  return r as unknown as BanGhi;
};
/** Bản ghi hiện hành (bỏ đã xóa) của một loại; bảng chưa có -> rỗng. */
export const docTaiSan = async <T extends BanGhi>(db: Doc, loai: LoaiTaiSan): Promise<T[]> => {
  const { bang, cot } = COT[loai];
  try {
    const hang = await db.tatCa<Record<string, unknown>>(`SELECT ma, ${Object.entries(cot).map(([k, c]) => `${c} AS ${k}`).join(', ')}, thuoc_tinh AS thuocTinh FROM ${bang} WHERE da_xoa = 0 ORDER BY thu_tu, ten LIMIT 500`);
    return hang.map((h) => tuHang(loai, h) as T);
  } catch (e) { if (chuaCoBang(e)) return []; throw e; }
};
const docDanhHieu = async (db: Doc): Promise<Map<string, string>> =>
  new Map((await db.tatCa<{ ma: string; ten: string }>("SELECT ma, ten FROM vat_pham WHERE loai = 'danh-hieu' ORDER BY gia")).map((x) => [x.ma, x.ten]));
const docGoiMoiNhat = async (db: Doc): Promise<{ bam: string; noiDung: string; dapAn: string; luc: string; nguoi: string } | null> =>
  (await db.tatCa<{ bam: string; noiDung: string; dapAn: string; luc: string; nguoi: string }>('SELECT bam, noi_dung AS noiDung, dap_an AS dapAn, xuat_ban_luc AS luc, nguoi FROM goi_noi_dung WHERE moi_nhat = 1 LIMIT 1'))[0] ?? null;
const taiSanCua = (noiDung: string | undefined): GoiTaiSan | null => { try { return noiDung ? docGoiTaiSan((JSON.parse(noiDung) as { taiSan?: unknown }).taiSan) : null; } catch { return null; } };

export interface NguCanhTaiSan {
  db: CsdlGhi; email: string; sua: boolean; xuatBan: boolean; bayGio: number;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  kiemToan: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}

/** Kiểm bản ghi form: trường lõi theo định nghĩa TRONG MÃ (khóa / kiểu / ràng buộc), trường 'dac-biet' theo luật riêng, bắt buộc quản trị đặt, thuộc tính tùy biến. */
const kiemBanGhi = async (db: Doc, loai: LoaiTaiSan, b: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const [dm, { ld }] = await Promise.all([docDanhMuc(db), docLuocDo(db, loai)]);
  const tra = traDanhMuc(dm);
  const v: Record<string, unknown> = {};
  for (const d of TRUONG_LOI[loai]) {
    const x = b[d.khoa];
    if (d.kieu === 'dac-biet') {
      const rong = x === null || x === undefined || x === '';
      if (d.khoa === 'anh') { if (!rong && !logoHopLe(x)) throw new LoiTaiSan('Ảnh không hợp lệ - tải lại ảnh.'); v.anh = rong ? null : x; }
      else if (d.khoa === 'moHinh') { if (!rong && (typeof x !== 'string' || !MA_TAI_SAN.test(x))) throw new LoiTaiSan('Mô hình 3D không hợp lệ.'); v.moHinh = rong ? null : x; }
      else if (d.khoa === 'dichVu') {
        if (!rong && (typeof x !== 'string' || !(await docDichVu(db)).some((m) => m.ma === x))) throw new LoiTaiSan('Mục Giá dịch vụ không có (hoặc đã xóa).');
        v.dichVu = rong ? null : x;
      } else if (d.khoa === 'danhHieu') {
        if (!rong && (typeof x !== 'string' || !(await docDanhHieu(db)).has(x))) throw new LoiTaiSan('Danh hiệu không có trong cửa hàng điểm.');
        v.danhHieu = rong ? null : x;
      } else if (d.khoa === 'buoc') {
        const buoc = kiemBuoc(x);
        const coVp = new Set((await docTaiSan<VatPhamTg>(db, 'vat-pham')).map((m) => m.ma));
        const thieu = vatPhamCuaNhiemVu({ buoc }).filter((m) => !coVp.has(m));
        if (thieu.length) throw new LoiTaiSan(`Bước "nhặt" trỏ vật phẩm không có: ${thieu.join(', ')}.`);
        v.buoc = buoc;
      }
      continue;
    }
    const g = chuyenGiaTri(d, x, tra);
    if (g === undefined) throw new LoiLuocDo(`${d.nhan}: giá trị không hợp lệ.`);
    if (g === null && d.batBuocCung) throw new LoiLuocDo(`Thiếu ${d.nhan}.`);
    v[d.khoa] = g ?? (d.kieu === 'tich' || d.macDinh === undefined ? null : d.macDinh);
  }
  for (const k of TICH) if (k in v) v[k] = k === 'hienThi' ? v[k] !== false : v[k] === true;
  if ('thuTu' in v && v.thuTu === null) v.thuTu = 0;
  if (loai === 'nhiem-vu') { v.thuongDiem ??= 0; v.thuongXp ??= 0; }
  if ('batTu' in v) kiemLich({ batTu: v.batTu as string | null, tatSau: v.tatSau as string | null });
  if (loai === 'san-pham' && (v.viDo === null) !== (v.kinhDo === null)) throw new LoiTaiSan('Nhập đủ cả vĩ độ và kinh độ (hoặc bỏ trống cả hai).');
  kiemBatBuocLoi(ld, v);
  v.thuocTinh = kiemThuocTinh(ld, b.thuocTinh, tra);
  return v;
};
const lenhGhi = (loai: LoaiTaiSan, ma: string, v: Record<string, unknown>, nguoi: string): Lenh => {
  const { bang, cot } = COT[loai];
  const khoa = Object.keys(cot);
  const cotDs = [...khoa.map((k) => cot[k]), 'thuoc_tinh', 'nguoi'];
  const gt = [...khoa.map((k) => (TICH.has(k) ? (v[k] ? 1 : 0) : k === 'buoc' ? JSON.stringify(v[k]) : v[k] ?? null)), JSON.stringify(v.thuocTinh ?? {}), nguoi];
  const ts = cotDs.map((_, i) => `?${i + 2}`);
  return {
    sql: `INSERT INTO ${bang} (ma, ${cotDs.join(', ')}, da_xoa, cap_nhat_luc) VALUES (?1, ${ts.join(', ')}, 0, datetime('now'))
          ON CONFLICT (ma) DO UPDATE SET ${cotDs.map((c, i) => `${c} = ${ts[i]}`).join(', ')}, cap_nhat_luc = datetime('now')`,
    thamSo: [ma, ...gt],
  };
};
const maMoi = (loai: LoaiTaiSan): string => { const b = crypto.getRandomValues(new Uint8Array(6)); return `${TIEN_TO_MA[loai]}-${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`; };
const hex = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), (x) => x.toString(16).padStart(2, '0')).join('');

/** Dựng gói từ dữ liệu hiện hành (xem trước + xuất bản dùng chung). */
const dungTuD1 = async (db: Doc, homNay: string, bayGio: number) => {
  const [vatPham, sanPham, nhiemVu, dichVu, danhHieu, goc] = await Promise.all([
    docTaiSan<VatPhamTg>(db, 'vat-pham'), docTaiSan<SanPham>(db, 'san-pham'), docTaiSan<NhiemVu>(db, 'nhiem-vu'), docDichVu(db), docDanhHieu(db), docGoiMoiNhat(db),
  ]);
  const cu = taiSanCua(goc?.noiDung);
  const muoiMoi = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, '0')).join('');
  const muoi = muoiCua(goc, muoiMoi);
  const kq = dungGoiTaiSan({ vatPham, sanPham, nhiemVu }, { dichVu: new Set(dichVu.filter((d) => d.hienThi).map((d) => d.ma)), danhHieu }, homNay, muoi, (cu?.phienBan ?? 0) + 1, new Date(bayGio).toISOString());
  return { kq, goc, cu, muoi };
};

export const xuLyTaiSanStudio = async (p: string[], m: string, c: NguCanhTaiSan): Promise<Response | null> => {
  if (p[0] !== 'tai-san') return null;
  const { db, ok, loi } = c;
  const homNay = ngayVN(c.bayGio);
  const chay = async (lenh: Lenh[]): Promise<Response | null> => {
    try { await db.chayLo(lenh); return null; } catch (e) { if (chuaCoBang(e)) return loi(503, 'Máy chủ chưa áp migration 0028 (tài sản & nhiệm vụ).'); throw e; }
  };
  try {
    if (p.length === 1) {
      if (m !== 'GET') return loi(405, 'Chỉ GET.');
      const [vatPham, sanPham, nhiemVu, dichVu, danhHieu, moHinh, goc] = await Promise.all([
        docTaiSan<VatPhamTg>(db, 'vat-pham'), docTaiSan<SanPham>(db, 'san-pham'), docTaiSan<NhiemVu>(db, 'nhiem-vu'), docDichVu(db), docDanhHieu(db),
        db.tatCa<{ ma: string; ten: string; nhom: string }>('SELECT ma, ten, nhom FROM tai_nguyen WHERE an = 0 ORDER BY nhom, ten'), docGoiMoiNhat(db),
      ]);
      const cu = taiSanCua(goc?.noiDung);
      return ok({
        homNay,
        vatPham: vatPham.map((v) => ({ ...v, trangThai: trangThaiLich(v, homNay), dungBoi: nhiemVu.filter((n) => vatPhamCuaNhiemVu(n).includes(v.ma)).map((n) => n.ten) })),
        sanPham, nhiemVu: nhiemVu.map((n) => ({ ...n, trangThai: trangThaiLich(n, homNay) })),
        danhHieu: [...danhHieu].map(([ma, ten]) => ({ ma, ten })), dichVu: dichVu.map((d) => ({ ma: d.ma, ten: d.ten, hienThi: d.hienThi })), moHinh,
        xuatBan: cu ? { phienBan: cu.phienBan, luc: cu.xuatBanLuc, nguoi: goc?.nguoi ?? null } : null,
      });
    }

    // ---- xuất bản vào gói nội dung
    if (p[1] === 'xuat-ban' && p.length === 2) {
      const { kq, goc, cu, muoi } = await dungTuD1(db, homNay, c.bayGio);
      const tom = { vatPham: kq.goi.vatPham.length, sanPham: kq.goi.sanPham.length, nhiemVu: kq.goi.nhiemVu.length };
      if (m === 'GET') {
        return ok({ bamGoc: goc?.bam ?? null, hienTai: cu ? { phienBan: cu.phienBan, luc: cu.xuatBanLuc, nguoi: goc?.nguoi ?? null } : null, phienBanMoi: kq.goi.phienBan, dem: tom, so: soGoi(cu, kq.goi), loi: kq.loi, canhBao: kq.canhBao });
      }
      if (m !== 'POST') return loi(405, 'Chỉ GET / POST.');
      if (!c.xuatBan) return loi(403, 'Vai trò của bạn không xuất bản được (cần Quản trị / Xuất bản).');
      const b = await c.than();
      const bamGoc = typeof b.bamGoc === 'string' && b.bamGoc ? b.bamGoc : null;
      if (bamGoc !== (goc?.bam ?? null)) return loi(409, 'Gói nội dung vừa được người khác xuất bản - tải lại trang để xem bản mới rồi xuất bản lại.');
      if (kq.loi.length) return loi(422, `Chưa xuất bản được: ${kq.loi.join(' ')}`);
      const gop = gopGoiNoiDung(goc, kq.goi, kq.dapAn, muoi, homNay);
      if (gop.noiDung.length > 1_000_000) return loi(422, 'Gói nội dung quá lớn (> 1 MB) - bớt mô tả / bản ghi.');
      const bam = await hex(gop.noiDung);
      const ghiChu = typeof b.ghiChu === 'string' ? b.ghiChu.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
      try {
        await db.chayLo([
          // Gói cũ phải ĐÚNG là bamGoc; người khác chen giữa -> còn hai dòng moi_nhat = 1 -> chỉ mục duy nhất từ chối cả lô.
          { sql: 'UPDATE goi_noi_dung SET moi_nhat = 0 WHERE moi_nhat = 1 AND bam IS ?1', thamSo: [bamGoc] },
          { sql: 'INSERT INTO goi_noi_dung (bam, noi_dung, dap_an, nguoi, moi_nhat) VALUES (?1, ?2, ?3, ?4, 1)', thamSo: [bam, gop.noiDung, gop.dapAn, c.email] },
          c.ghiNhatKy(c.email, 'xuat-ban-tai-san', bam, { phienBan: kq.goi.phienBan, ...tom, ghiChu }),
          c.kiemToan('xuat-ban-tai-san', bam, cu ? { phienBan: cu.phienBan } : null, { phienBan: kq.goi.phienBan, ...tom }),
        ]);
      } catch (e) {
        if (/UNIQUE|constraint/i.test(String((e as Error).message))) return loi(409, 'Gói nội dung vừa được người khác xuất bản - tải lại trang rồi xuất bản lại.');
        throw e;
      }
      return ok({ bam, phienBan: kq.goi.phienBan, ...tom, canhBao: kq.canhBao }, 201);
    }
    if (p[1] === 'lich-su' && p.length === 2 && m === 'GET') {
      return ok(await db.tatCa("SELECT bam, xuat_ban_luc AS luc, nguoi, moi_nhat AS moiNhat, json_extract(noi_dung, '$.taiSan.phienBan') AS phienBan, length(noi_dung) AS co FROM goi_noi_dung ORDER BY xuat_ban_luc DESC, rowid DESC LIMIT 20"));
    }

    // ---- bản ghi
    const loai = p[1] ?? '';
    if (!laLoaiTaiSan(loai)) return loi(404, 'Không có tuyến này.');
    if (p.length === 2) {
      if (m !== 'POST') return loi(405, 'Chỉ POST.');
      if (!c.sua) return loi(403, 'Vai trò của bạn không sửa được tài sản / nhiệm vụ.');
      if ((await docTaiSan(db, loai)).length >= TOI_DA_MOI_LOAI) return loi(422, `Tối đa ${TOI_DA_MOI_LOAI} bản ghi mỗi loại.`);
      const v = await kiemBanGhi(db, loai, await c.than());
      const ma = maMoi(loai);
      return (await chay([lenhGhi(loai, ma, v, c.email), c.ghiNhatKy(c.email, `tao-${loai}`, ma, { ten: v.ten }), c.kiemToan(`tao-${loai}`, ma, null, v)])) ?? ok({ ma }, 201);
    }
    const ma = p[2] ?? '';
    if (p.length !== 3 || !MA_TAI_SAN.test(ma)) return loi(404, 'Không có tuyến này.');
    if (m !== 'PUT' && m !== 'DELETE') return loi(405, 'Chỉ PUT / DELETE.');
    if (!c.sua) return loi(403, 'Vai trò của bạn không sửa được tài sản / nhiệm vụ.');
    const ds = await docTaiSan(db, loai);
    const cu = ds.find((x) => x.ma === ma);
    if (!cu) return loi(404, 'Không có bản ghi này (hoặc đã xóa).');
    if (m === 'DELETE') {
      if (loai === 'vat-pham') {
        const dung = (await docTaiSan<NhiemVu>(db, 'nhiem-vu')).filter((n) => vatPhamCuaNhiemVu(n).includes(ma));
        if (dung.length) return loi(422, `Vật phẩm đang dùng trong nhiệm vụ: ${dung.map((n) => n.ten).join(', ')} - sửa nhiệm vụ trước.`);
      }
      return (await chay([{ sql: `UPDATE ${COT[loai].bang} SET da_xoa = 1, nguoi = ?2, cap_nhat_luc = datetime('now') WHERE ma = ?1`, thamSo: [ma, c.email] }, c.ghiNhatKy(c.email, `xoa-${loai}`, ma, undefined), c.kiemToan(`xoa-${loai}`, ma, { ten: cu.ten }, null)])) ?? ok({ ma });
    }
    const v = await kiemBanGhi(db, loai, await c.than());
    return (await chay([lenhGhi(loai, ma, v, c.email), c.ghiNhatKy(c.email, `sua-${loai}`, ma, { ten: v.ten }), c.kiemToan(`sua-${loai}`, ma, cu, v)])) ?? ok({ ma });
  } catch (e) {
    if (e instanceof LoiTaiSan || e instanceof LoiLuocDo) return loi(400, e.message);
    throw e;
  }
};
