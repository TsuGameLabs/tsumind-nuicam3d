/**
 * Phase ST6 (13/11/2026) - TUYẾN NPC / CÂU HỎI / VĂN BẢN LUẬT của studio (lõi `src/loi/npc-studio.ts` + `noi-dung.ts`, bảng D1 0029).
 *
 * Đọc: mọi vai trò. Sửa NPC / câu hỏi: vai Sửa (quản trị / biên tập). Sửa văn bản luật: quản trị / thẩm định. Hành động duyệt: theo
 * bảng `DUOC` + ba luật cứng (không tự duyệt / tự thẩm định, gắn luật phải thẩm định, luật hết hiệu lực chặn xuất bản).
 *   GET    /api/studio/noi-dung                              -> { homNay, toi, luat, cauHoi, npc, goi }
 *   POST   /api/studio/noi-dung/luat {VanBanLuat}            -> tạo (mã người soạn đặt)                                          201
 *   PUT    /api/studio/noi-dung/luat/:id  | DELETE           -> sửa / xóa mềm (còn nội dung trỏ tới -> 422)
 *   POST   /api/studio/noi-dung/cau-hoi {CauHoi}             -> tạo bản nháp                                                     201
 *   POST   /api/studio/noi-dung/cau-hoi/nhap-csv {csv}       -> nhập nhiều câu (mã đã có = sửa bản nháp), lỗi theo số dòng
 *   PUT    /api/studio/noi-dung/cau-hoi/:id | DELETE         -> sửa (về "Đang soạn") / xóa mềm (đang chạy hoặc NPC dùng -> 422)
 *   POST   /api/studio/noi-dung/npc {NpcNhap}                -> tạo, mã npc-<hex>                                                201
 *   PUT    /api/studio/noi-dung/npc/:id | DELETE             -> sửa / xóa mềm (đang chạy -> 422, gỡ trước)
 *   PUT    /api/studio/noi-dung/npc/:id/vi-tri {x, z, huong} -> dời / xoay (World Editor) - ghi cả bản nháp lẫn bản đang chạy
 *   POST   /api/studio/noi-dung/:loai/:id/hanh-dong {hanhDong, ghiChu?} -> duyệt; "xuat-ban" / "go" DỰNG LẠI gói nội dung trong CÙNG lô
 *   GET    /api/studio/noi-dung/xuat-ban                     -> xem trước gói (thêm / bỏ / đổi so với gói đang phục vụ, cảnh báo)
 *   POST   /api/studio/noi-dung/xuat-ban {ghiChu?}           -> dựng lại gói từ các bản đang chạy (vai Xuất bản) - sau khi dời NPC
 * Gói: GIỮ `taiSan` (ST9) + đáp án `nv:*`. Hai người ghi gói cùng lúc: khóa `moi_nhat` duy nhất từ chối lô sau -> 409.
 * Bảng chưa có (Worker deploy trước migration 0029): ĐỌC trả rỗng, GHI trả 503.
 */
import type { CsdlGhi, Lenh } from './csdl';
import {
  apHanhDong, doiViTriHang, dungPhanNoiDung, gopPhanVaoGoi, hanhDongCo, kiemCauHoiNhap, kiemLuat, kiemNpc, kiemNpcTruoc, kiemViTri,
  laHanhDong, laLoaiDuyet, LoiNoiDung, MA_ND, MA_NPC_ST, npcDungCauHoi, soPhan, suaHang, taoHang, TRAN,
  type HangDuyet, type LoaiDuyet, type NpcNhap,
} from '../../../src/loi/npc-studio';
import { nhapCsvCauHoi, type CauHoi, type VanBanLuat } from '../../../src/loi/noi-dung';
import { muoiCua } from '../../../src/loi/tai-san';
import { ngayVN } from '../../../src/loi/gia-dich-vu';
import { noiVao } from '../../../src/loi/mang';

type Doc = Pick<CsdlGhi, 'tatCa'>;
const chuaCoBang = (e: unknown) => /no such table/i.test(String((e as Error)?.message));
const BANG: Record<LoaiDuyet, string> = { npc: 'npc', 'cau-hoi': 'cau_hoi' };

type NoiDungCua<L extends LoaiDuyet> = L extends 'npc' ? NpcNhap : CauHoi;
export type HangCo<L extends LoaiDuyet> = HangDuyet<NoiDungCua<L>> & { id: string };

const jsonOr = <T>(s: unknown, md: T): T => { try { return s === null || s === undefined ? md : JSON.parse(String(s)) as T; } catch { return md; } };
const docHang = async <L extends LoaiDuyet>(db: Doc, loai: L, id?: string): Promise<Array<HangCo<L>>> => {
  try {
    const r = await db.tatCa<Record<string, unknown>>(
      `SELECT id, noi_dung AS noiDung, trang_thai AS trangThai, phien_ban AS phienBan, nguoi_soan AS nguoiSoan, nguoi_duyet AS nguoiDuyet,
              nguoi_tham_dinh AS nguoiThamDinh, lich_su AS lichSu, ban_xuat_ban AS banXuatBan, phien_ban_xuat_ban AS phienBanXuatBan
       FROM ${BANG[loai]} WHERE da_xoa = 0 ${id ? 'AND id = ?1' : ''} ORDER BY cap_nhat_luc DESC LIMIT ${TRAN.moiLoai}`, ...(id ? [id] : []));
    return r.map((h) => ({
      id: String(h.id), noiDung: jsonOr(h.noiDung, {}) as NoiDungCua<L>, trangThai: h.trangThai as HangDuyet<unknown>['trangThai'], phienBan: Number(h.phienBan),
      nguoiSoan: String(h.nguoiSoan), nguoiDuyet: (h.nguoiDuyet as string | null) ?? null, nguoiThamDinh: (h.nguoiThamDinh as string | null) ?? null,
      lichSu: jsonOr(h.lichSu, []), banXuatBan: jsonOr(h.banXuatBan, null), phienBanXuatBan: (h.phienBanXuatBan as number | null) ?? null,
    }));
  } catch (e) { if (chuaCoBang(e)) return []; throw e; }
};
export const docLuat = async (db: Doc): Promise<VanBanLuat[]> => {
  try {
    return await db.tatCa<VanBanLuat>(`SELECT id, so_hieu AS soHieu, ten, dieu_khoan AS dieuKhoan, trich, hieu_luc_tu AS hieuLucTu, hieu_luc_den AS hieuLucDen, nguon
      FROM van_ban_luat WHERE da_xoa = 0 ORDER BY so_hieu, id`);
  } catch (e) { if (chuaCoBang(e)) return []; throw e; }
};
const lenhHang = <L extends LoaiDuyet>(loai: L, h: HangCo<L>): Lenh => ({
  sql: `INSERT INTO ${BANG[loai]} (id, noi_dung, trang_thai, phien_ban, nguoi_soan, nguoi_duyet, nguoi_tham_dinh, lich_su, ban_xuat_ban, phien_ban_xuat_ban, da_xoa, cap_nhat_luc)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, 0, datetime('now'))
        ON CONFLICT (id) DO UPDATE SET noi_dung = ?2, trang_thai = ?3, phien_ban = ?4, nguoi_soan = ?5, nguoi_duyet = ?6, nguoi_tham_dinh = ?7,
          lich_su = ?8, ban_xuat_ban = ?9, phien_ban_xuat_ban = ?10, da_xoa = 0, cap_nhat_luc = datetime('now')`,
  thamSo: [h.id, JSON.stringify(h.noiDung), h.trangThai, h.phienBan, h.nguoiSoan, h.nguoiDuyet, h.nguoiThamDinh, JSON.stringify(h.lichSu),
    h.banXuatBan === null ? null : JSON.stringify(h.banXuatBan), h.phienBanXuatBan],
});
const docGoi = async (db: Doc): Promise<{ bam: string; noiDung: string; dapAn: string; luc: string; nguoi: string } | null> =>
  (await db.tatCa<{ bam: string; noiDung: string; dapAn: string; luc: string; nguoi: string }>('SELECT bam, noi_dung AS noiDung, dap_an AS dapAn, xuat_ban_luc AS luc, nguoi FROM goi_noi_dung WHERE moi_nhat = 1 LIMIT 1'))[0] ?? null;
const hex = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), (x) => x.toString(16).padStart(2, '0')).join('');

/** Dựng gói mới từ bản ĐANG CHẠY (có thể thay một hàng bằng bản sắp ghi - `thay`). */
const dungGoi = async (db: Doc, homNay: string, thay?: { loai: LoaiDuyet; h: HangCo<LoaiDuyet> }) => {
  const [cau, npc, luat, goc] = await Promise.all([docHang(db, 'cau-hoi'), docHang(db, 'npc'), docLuat(db), docGoi(db)]);
  const ap = <L extends LoaiDuyet>(loai: L, ds: Array<HangCo<L>>) => (thay?.loai === loai ? [...ds.filter((x) => x.id !== thay.h.id), thay.h as unknown as HangCo<L>] : ds);
  const chay = <L extends LoaiDuyet>(ds: Array<HangCo<L>>) => ds.filter((h) => h.banXuatBan).sort((a, b) => a.id.localeCompare(b.id));
  const muoiMoi = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, '0')).join('');
  const muoi = muoiCua(goc, muoiMoi);
  const kq = dungPhanNoiDung(
    chay(ap('cau-hoi', cau)).map((h) => ({ ...(h.banXuatBan as CauHoi), id: h.id })),
    chay(ap('npc', npc)).map((h) => ({ ...(h.banXuatBan as NpcNhap), id: h.id })),
    luat, muoi, homNay);
  return { kq, goc, muoi };
};
/** Hai lệnh thay gói (chỉ mục duy nhất `moi_nhat` chặn hai người cùng lúc). */
const lenhGoi = async (goc: { bam: string } | null, noiDung: string, dapAn: string, email: string): Promise<{ bam: string; lenh: Lenh[] }> => {
  const bam = await hex(`${noiDung}\n${dapAn}`);
  return {
    bam,
    lenh: [
      { sql: 'UPDATE goi_noi_dung SET moi_nhat = 0 WHERE moi_nhat = 1 AND bam IS ?1', thamSo: [goc?.bam ?? null] },
      { sql: 'INSERT INTO goi_noi_dung (bam, noi_dung, dap_an, nguoi, moi_nhat) VALUES (?1, ?2, ?3, ?4, 1) ON CONFLICT (bam) DO UPDATE SET moi_nhat = 1, xuat_ban_luc = datetime(\'now\'), nguoi = ?4', thamSo: [bam, noiDung, dapAn, email] },
    ],
  };
};

export interface NguCanhNoiDung {
  db: CsdlGhi; email: string; vaiTro: readonly string[]; sua: boolean; suaLuat: boolean; xuatBan: boolean; bayGio: number;
  ok: (d: unknown, s?: number) => Response; loi: (s: number, m: string) => Response;
  ghiNhatKy: (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
  kiemToan: (hanhDong: string, doiTuong: string | null, truoc: unknown, sau: unknown) => Lenh;
  than: () => Promise<Record<string, unknown>>;
}

export const xuLyNoiDungStudio = async (p: string[], m: string, c: NguCanhNoiDung): Promise<Response | null> => {
  if (p[0] !== 'noi-dung') return null;
  const { db, ok, loi } = c;
  const homNay = ngayVN(c.bayGio);
  const chay = async (lenh: Lenh[]): Promise<Response | null> => {
    try { await db.chayLo(lenh); return null; } catch (e) {
      if (chuaCoBang(e)) return loi(503, 'Máy chủ chưa áp migration 0029 (NPC, câu hỏi, văn bản luật).');
      if (/UNIQUE|constraint/i.test(String((e as Error).message))) return loi(409, 'Gói nội dung vừa được người khác xuất bản - tải lại trang rồi thử lại.');
      throw e;
    }
  };
  const thayGoi = async (thay: { loai: LoaiDuyet; h: HangCo<LoaiDuyet> } | undefined, ghiChu: string) => {
    const { kq, goc, muoi } = await dungGoi(db, homNay, thay);
    const gop = gopPhanVaoGoi(goc, kq.phan, kq.dapAn, muoi, homNay);
    if (gop.noiDung.length > 1_000_000) throw new LoiNoiDung('Gói nội dung quá lớn (> 1 MB) - bớt nội dung.');
    const g = await lenhGoi(goc, gop.noiDung, gop.dapAn, c.email);
    const tom = { cauHoi: kq.phan.cauHoi.length, npc: kq.phan.npc.length, luat: kq.phan.luat.length };
    return { ...g, tom, canhBao: kq.canhBao, nhatKy: [c.ghiNhatKy(c.email, 'xuat-ban-noi-dung', g.bam, { ...tom, ghiChu }), c.kiemToan('xuat-ban-noi-dung', g.bam, goc ? { bam: goc.bam } : null, tom)] };
  };

  try {
    if (p.length === 1) {
      if (m !== 'GET') return loi(405, 'Chỉ GET.');
      const [luat, cauHoi, npc, goc] = await Promise.all([docLuat(db), docHang(db, 'cau-hoi'), docHang(db, 'npc'), docGoi(db)]);
      const kem = <L extends LoaiDuyet>(h: HangCo<L>) => ({ ...h, hanhDong: hanhDongCo(h, c.vaiTro) });
      return ok({
        homNay, toi: { email: c.email, vaiTro: c.vaiTro, sua: c.sua, suaLuat: c.suaLuat, xuatBan: c.xuatBan },
        luat, cauHoi: cauHoi.map(kem), npc: npc.map(kem),
        goi: goc ? { bam: goc.bam, luc: goc.luc, nguoi: goc.nguoi } : null,
      });
    }

    // ---- xuất bản lại gói (sau khi dời NPC / sửa luật)
    if (p[1] === 'xuat-ban' && p.length === 2) {
      if (m === 'GET') {
        const { kq, goc } = await dungGoi(db, homNay);
        return ok({ hienTai: goc ? { bam: goc.bam, luc: goc.luc, nguoi: goc.nguoi } : null, dem: { cauHoi: kq.phan.cauHoi.length, npc: kq.phan.npc.length, luat: kq.phan.luat.length }, so: soPhan(goc?.noiDung ?? null, kq.phan), canhBao: kq.canhBao });
      }
      if (m !== 'POST') return loi(405, 'Chỉ GET / POST.');
      if (!c.xuatBan) return loi(403, 'Vai trò của bạn không xuất bản được (cần Quản trị / Xuất bản).');
      const b = await c.than();
      const g = await thayGoi(undefined, typeof b.ghiChu === 'string' ? b.ghiChu.replace(/\s+/g, ' ').trim().slice(0, 300) : '');
      return (await chay([...g.lenh, ...g.nhatKy])) ?? ok({ bam: g.bam, ...g.tom, canhBao: g.canhBao }, 201);
    }

    // ---- văn bản luật
    if (p[1] === 'luat') {
      if (m === 'GET') return ok(await docLuat(db));
      if (!c.suaLuat) return loi(403, 'Chỉ Quản trị / Thẩm định pháp lý sửa được thư viện luật.');
      if (p.length === 2 && m === 'POST') {
        const l = kiemLuat(await c.than());
        const [co] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM van_ban_luat WHERE id = ?1', l.id).catch((e) => { if (chuaCoBang(e)) return [{ n: 0 }]; throw e; });
        if (co?.n) return loi(409, `Mã "${l.id}" đã có (kể cả bản đã xóa) - chọn mã khác.`);
        return (await chay([lenhLuat(l, c.email), c.ghiNhatKy(c.email, 'tao-luat', l.id, { soHieu: l.soHieu }), c.kiemToan('tao-luat', l.id, null, l)])) ?? ok({ id: l.id }, 201);
      }
      const id = p[2] ?? '';
      if (p.length !== 3 || !MA_ND.test(id)) return loi(404, 'Không có tuyến này.');
      const cu = (await docLuat(db)).find((x) => x.id === id);
      if (!cu) return loi(404, 'Không có văn bản này (hoặc đã xóa).');
      if (m === 'DELETE') {
        const [cau, npc] = await Promise.all([docHang(db, 'cau-hoi'), docHang(db, 'npc')]);
        const dung = [...cau.filter((h) => [h.noiDung, h.banXuatBan].some((x) => x?.luatIds?.includes(id))).map((h) => `câu ${h.id}`),
          ...npc.filter((h) => [h.noiDung, h.banXuatBan].some((x) => x?.luatIds?.includes(id))).map((h) => `NPC ${h.noiDung.ten}`)];
        if (dung.length) return loi(422, `Văn bản đang được dùng: ${dung.slice(0, 8).join(', ')} - bỏ gắn trước.`);
        return (await chay([{ sql: "UPDATE van_ban_luat SET da_xoa = 1, nguoi = ?2, cap_nhat_luc = datetime('now') WHERE id = ?1", thamSo: [id, c.email] }, c.ghiNhatKy(c.email, 'xoa-luat', id, undefined), c.kiemToan('xoa-luat', id, cu, null)])) ?? ok({ id });
      }
      if (m !== 'PUT') return loi(405, 'Chỉ PUT / DELETE.');
      const l = kiemLuat(await c.than(), id);
      return (await chay([lenhLuat(l, c.email), c.ghiNhatKy(c.email, 'sua-luat', id, { soHieu: l.soHieu }), c.kiemToan('sua-luat', id, cu, l)])) ?? ok({ id });
    }

    const loai = p[1] ?? '';
    if (!laLoaiDuyet(loai)) return loi(404, 'Không có tuyến này.');

    // ---- nhập CSV câu hỏi
    if (loai === 'cau-hoi' && p[2] === 'nhap-csv' && p.length === 3) {
      if (m !== 'POST') return loi(405, 'Chỉ POST.');
      if (!c.sua) return loi(403, 'Vai trò của bạn không sửa được câu hỏi.');
      const b = await c.than();
      const csv = typeof b.csv === 'string' ? b.csv : '';
      if (csv.length > 500_000) return loi(413, 'Tệp CSV quá 500 kB.');
      const r = nhapCsvCauHoi(csv);
      const ds = new Map((await docHang(db, 'cau-hoi')).map((h) => [h.id, h]));
      if (ds.size + r.cauHoi.filter((q) => !ds.has(q.id)).length > TRAN.moiLoai) return loi(422, `Tối đa ${TRAN.moiLoai} câu hỏi.`);
      const lenh: Lenh[] = [];
      let them = 0; let sua = 0;
      for (const q of r.cauHoi) {
        const cu = ds.get(q.id);
        const s = cu ? suaHang(cu, q, c.email, homNay) : null;
        if (cu && s === cu) continue;
        const h = { ...(s ?? taoHang(q, c.email, homNay)), id: q.id };
        if (cu) sua += 1; else them += 1;
        lenh.push(lenhHang('cau-hoi', h as HangCo<'cau-hoi'>));
      }
      if (lenh.length) { const e = await chay([...lenh, c.ghiNhatKy(c.email, 'nhap-csv-cau-hoi', null, { them, sua, loi: r.loi.length })]); if (e) return e; }
      return ok({ them, sua, loi: r.loi });
    }

    // ---- tạo
    if (p.length === 2) {
      if (m !== 'POST') return loi(405, 'Chỉ POST.');
      if (!c.sua) return loi(403, 'Vai trò của bạn không sửa được NPC / câu hỏi.');
      const ds = await docHang(db, loai);
      if (ds.length >= TRAN.moiLoai) return loi(422, `Tối đa ${TRAN.moiLoai} bản ghi mỗi loại.`);
      const b = await c.than();
      if (loai === 'cau-hoi') {
        const q = kiemCauHoiNhap(b);
        const [co] = await db.tatCa<{ n: number }>('SELECT COUNT(*) AS n FROM cau_hoi WHERE id = ?1', q.id).catch((e) => { if (chuaCoBang(e)) return [{ n: 0 }]; throw e; });
        if (co?.n) return loi(409, `Mã câu hỏi "${q.id}" đã có (kể cả bản đã xóa) - chọn mã khác.`);
        const h = { ...taoHang(q, c.email, homNay), id: q.id };
        return (await chay([lenhHang('cau-hoi', h), c.ghiNhatKy(c.email, 'tao-cau-hoi', q.id, undefined), c.kiemToan('tao-cau-hoi', q.id, null, q)])) ?? ok({ id: q.id }, 201);
      }
      const n = kiemNpc(b);
      const id = `npc-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(16).padStart(2, '0')).join('')}`;
      const h = { ...taoHang(n, c.email, homNay), id };
      return (await chay([lenhHang('npc', h), c.ghiNhatKy(c.email, 'tao-npc', id, { ten: n.ten }), c.kiemToan('tao-npc', id, null, { ten: n.ten, vai: n.vai })])) ?? ok({ id }, 201);
    }

    const id = p[2] ?? '';
    if (!(loai === 'npc' ? MA_NPC_ST : MA_ND).test(id)) return loi(404, 'Không có tuyến này.');
    const [cu] = await docHang(db, loai, id);
    if (!cu) return loi(404, 'Không có bản ghi này (hoặc đã xóa).');

    // ---- hành động duyệt
    if (p[3] === 'hanh-dong' && p.length === 4) {
      if (m !== 'POST') return loi(405, 'Chỉ POST.');
      const b = await c.than();
      const hd = b.hanhDong;
      if (!laHanhDong(hd)) return loi(400, 'Hành động không hợp lệ.');
      const luat = await docLuat(db);
      const mapLuat = new Map(luat.map((l) => [l.id, l]));
      if (loai === 'npc') {
        const cau = await docHang(db, 'cau-hoi');
        const chan = kiemNpcTruoc(hd, cu.noiDung as NpcNhap, new Set(cau.map((h) => h.id)), new Set(cau.filter((h) => h.banXuatBan).map((h) => h.id)), new Set(mapLuat.keys()));
        if (chan) return loi(422, chan);
      } else if (hd === 'go') {
        const npc = (await docHang(db, 'npc')).filter((h) => h.banXuatBan).map((h) => ({ id: h.id, ...(h.banXuatBan as NpcNhap) }));
        const dung = npcDungCauHoi(id, npc);
        if (dung.length) return loi(422, `NPC đang chạy dùng câu hỏi này: ${dung.join(', ')} - gỡ / sửa NPC trước.`);
      }
      const r = apHanhDong(cu as HangDuyet<CauHoi | NpcNhap>, hd, { email: c.email, vaiTro: c.vaiTro }, mapLuat, homNay, typeof b.ghiChu === 'string' ? b.ghiChu : undefined);
      if (!r.ok) return loi(r.loi.startsWith('Vai') ? 403 : 422, r.loi);
      const moi = { ...r.h, id } as HangCo<LoaiDuyet>;
      const lenh: Lenh[] = [lenhHang(loai, moi as HangCo<typeof loai>), c.ghiNhatKy(c.email, `${hd}-${loai}`, id, { phienBan: moi.phienBan }), c.kiemToan(`${hd}-${loai}`, id, { trangThai: cu.trangThai }, { trangThai: moi.trangThai, phienBan: moi.phienBan })];
      let goi: { bam: string; tom: unknown; canhBao: string[] } | null = null;
      if (hd === 'xuat-ban' || hd === 'go') {
        const g = await thayGoi({ loai, h: moi }, `${hd} ${loai} ${id}`);
        noiVao(lenh, g.lenh); noiVao(lenh, g.nhatKy);
        goi = { bam: g.bam, tom: g.tom, canhBao: g.canhBao };
      }
      return (await chay(lenh)) ?? ok({ id, trangThai: moi.trangThai, phienBan: moi.phienBan, goi });
    }

    // ---- dời / xoay NPC
    if (loai === 'npc' && p[3] === 'vi-tri' && p.length === 4) {
      if (m !== 'PUT') return loi(405, 'Chỉ PUT.');
      if (!c.sua) return loi(403, 'Vai trò của bạn không dời được NPC.');
      const vt = kiemViTri(await c.than());
      const moi = { ...doiViTriHang(cu as HangDuyet<NpcNhap>, vt, c.email, homNay), id };
      return (await chay([lenhHang('npc', moi), c.ghiNhatKy(c.email, 'doi-vi-tri-npc', id, vt)])) ?? ok({ id, ...vt, dangChay: Boolean(moi.banXuatBan) });
    }

    if (p.length !== 3) return loi(404, 'Không có tuyến này.');
    if (m !== 'PUT' && m !== 'DELETE') return loi(405, 'Chỉ PUT / DELETE.');
    if (!c.sua) return loi(403, 'Vai trò của bạn không sửa được NPC / câu hỏi.');
    if (m === 'DELETE') {
      if (cu.banXuatBan) return loi(422, 'Bản ghi đang chạy trong trò chơi - gỡ khỏi trò chơi trước khi xóa.');
      if (loai === 'cau-hoi') {
        const npc = (await docHang(db, 'npc')).map((h) => ({ id: h.id, ...h.noiDung }));
        const dung = npcDungCauHoi(id, npc);
        if (dung.length) return loi(422, `NPC đang dùng câu hỏi này: ${dung.join(', ')} - sửa cây hội thoại trước.`);
      }
      return (await chay([{ sql: `UPDATE ${BANG[loai]} SET da_xoa = 1, cap_nhat_luc = datetime('now') WHERE id = ?1`, thamSo: [id] }, c.ghiNhatKy(c.email, `xoa-${loai}`, id, undefined), c.kiemToan(`xoa-${loai}`, id, { trangThai: cu.trangThai }, null)])) ?? ok({ id });
    }
    const b = await c.than();
    if (loai === 'cau-hoi') {
      const q = kiemCauHoiNhap(b, id);
      const moi = { ...suaHang(cu as HangDuyet<CauHoi>, q, c.email, homNay), id };
      return (await chay([lenhHang('cau-hoi', moi), c.ghiNhatKy(c.email, 'sua-cau-hoi', id, { phienBan: moi.phienBan }), c.kiemToan('sua-cau-hoi', id, cu.noiDung, q)])) ?? ok({ id, trangThai: moi.trangThai, phienBan: moi.phienBan });
    }
    // Sửa NPC: vị trí / hướng CHỈ đổi qua tuyến `vi-tri` (World Editor) - thân PUT có tọa độ cũng bị bỏ qua.
    const goc = cu.noiDung as NpcNhap;
    const n = kiemNpc({ ...b, x: goc.x, z: goc.z, huong: goc.huong });
    const moi = { ...suaHang(cu as HangDuyet<NpcNhap>, n, c.email, homNay), id };
    return (await chay([lenhHang('npc', moi), c.ghiNhatKy(c.email, 'sua-npc', id, { ten: n.ten, phienBan: moi.phienBan }), c.kiemToan('sua-npc', id, { ten: goc.ten }, { ten: n.ten, phienBan: moi.phienBan })])) ?? ok({ id, trangThai: moi.trangThai, phienBan: moi.phienBan });
  } catch (e) {
    if (e instanceof LoiNoiDung) return loi(400, e.message);
    throw e;
  }
};

const lenhLuat = (l: VanBanLuat, nguoi: string): Lenh => ({
  sql: `INSERT INTO van_ban_luat (id, so_hieu, ten, dieu_khoan, trich, hieu_luc_tu, hieu_luc_den, nguon, da_xoa, nguoi, cap_nhat_luc)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 0, ?9, datetime('now'))
        ON CONFLICT (id) DO UPDATE SET so_hieu = ?2, ten = ?3, dieu_khoan = ?4, trich = ?5, hieu_luc_tu = ?6, hieu_luc_den = ?7, nguon = ?8, nguoi = ?9, cap_nhat_luc = datetime('now')`,
  thamSo: [l.id, l.soHieu, l.ten, l.dieuKhoan, l.trich, l.hieuLucTu, l.hieuLucDen, l.nguon, nguoi],
});
