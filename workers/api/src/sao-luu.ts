/**
 * SAO LƯU hằng ngày (đợt 9 Q18 - W7): một tệp JSON / ngày ở R2 `sao-luu/YYYY-MM-DD.json`, giữ 30 bản mới nhất. Gồm nội dung trò chơi
 * (địa danh, đơn vị + nhân sự, cấu hình), gói thế giới ĐANG DÙNG, thư viện tài nguyên (siêu dữ liệu - tệp R2 bất biến theo mã băm),
 * vai trò + phạm vi studio. Khôi phục: phần nội dung dùng định dạng của `/api/studio/nhap` (trang quản trị - Sao lưu), gói thế giới
 * xuất bản lại từ trường `theGioi.patch` (quy trình ở docs/HUONG_DAN_STUDIO_DOT_9.md).
 */
import type { CsdlGhi } from './csdl';
import type { KhoTep } from './tep';

export const GIU_SAO_LUU = 30;
export const ngayCua = (bayGio: number): string => new Date(bayGio).toISOString().slice(0, 10);

export const taoSaoLuu = async (db: CsdlGhi, bayGio: number): Promise<Record<string, unknown>> => {
  const bang = async (sql: string) => db.tatCa(sql);
  // ST8: bảng có từ migration 0027 - Worker deploy trước migration thì bỏ qua (mảng rỗng).
  const bangMoi = async (sql: string) => { try { return await db.tatCa(sql); } catch (e) { if (/no such table/i.test(String((e as Error).message))) return []; throw e; } };
  const [g] = await db.tatCa<{ bam: string; so: number | null; noiDung: string; luc: string }>('SELECT bam, so, noi_dung AS noiDung, xuat_ban_luc AS luc FROM goi_the_gioi WHERE moi_nhat = 1 LIMIT 1');
  const dd = await db.tatCa<Record<string, unknown> & { hienThi: number }>('SELECT ma, ten, loai, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, lien_ket AS lienKet, hien_thi AS hienThi, anh, nhan, thuoc_tinh AS thuocTinh FROM dia_danh ORDER BY thu_tu, ten');
  const dv = await db.tatCa<Record<string, unknown> & { ma: string; hienThi: number }>('SELECT ma, ten, loai, kieu, dia_chi AS diaChi, gio_lam_viec AS gioLamViec, vi_do AS viDo, kinh_do AS kinhDo, mo_ta AS moTa, sdt, hien_thi AS hienThi, ten_cong AS tenCong, logo FROM don_vi ORDER BY thu_tu, ten');
  const ns = await db.tatCa<{ dv: string; hoTen: string; chucVu: string | null; sdt: string | null }>('SELECT don_vi_ma AS dv, ho_ten AS hoTen, chuc_vu AS chucVu, sdt FROM nhan_su ORDER BY thu_tu, id');
  const ch = await db.tatCa<{ khoa: string; g: string }>('SELECT khoa, gia_tri AS g FROM cau_hinh');
  const cau = (k: string): string[] => { try { const v = JSON.parse(ch.find((x) => x.khoa === k)?.g ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  return {
    phienBan: 1, nguon: 'sao-luu-hang-ngay', luc: new Date(bayGio).toISOString(),
    diaDanh: dd.map((x) => ({ ...x, hienThi: x.hienThi === 1 })),
    donVi: dv.map((x) => ({ ...x, hienThi: x.hienThi === 1, nhanSu: ns.filter((n) => n.dv === x.ma).map(({ dv: _b, ...n }) => n) })),
    cskv: cau('cskv'), cauMau: cau('cau_mau'), cauHinh: ch,
    theGioi: g ? { bam: g.bam, so: g.so, luc: g.luc, patch: JSON.parse(g.noiDung) } : null,
    taiNguyen: await bang('SELECT ma, ten, nhom, the, tep, anh, tam_giac AS tamGiac, kich_thuoc AS kichThuoc, ti_le AS tiLe, phien_ban AS phienBan, an FROM tai_nguyen'),
    vaiTro: await bang('SELECT email, vai_tro AS vaiTro FROM studio_vai_tro'),
    phamVi: await bang('SELECT email, vong, ghi_chu AS ghiChu FROM studio_pham_vi'),
    dichVu: await bangMoi('SELECT ma, ten, nhom, don_vi AS donVi, mo_ta AS moTa, thu_tu AS thuTu, hien_thi AS hienThi, thuoc_tinh AS thuocTinh, da_xoa AS daXoa FROM dich_vu'),
    giaDichVu: await bangMoi('SELECT id, dich_vu AS dichVu, gia, ngay_ap_dung AS ngayApDung, ghi_chu AS ghiChu, huy, nguoi, luc FROM gia_dich_vu ORDER BY id'),
    nhanSuDichVu: await bangMoi('SELECT nghe, so_luong AS soLuong FROM nhan_su_dich_vu'),
    // ST9 (0028): tài sản & nhiệm vụ (cả bản ghi đã xóa mềm - đối chiếu gói cũ).
    vatPhamTheGioi: await bangMoi('SELECT * FROM vat_pham_the_gioi ORDER BY ma'),
    sanPhamDiaPhuong: await bangMoi('SELECT * FROM san_pham_dia_phuong ORDER BY ma'),
    nhiemVu: await bangMoi('SELECT * FROM nhiem_vu ORDER BY ma'),
    // ST6 (0029): NPC / câu hỏi (bản nháp + bản đang chạy, đủ đáp án) / văn bản luật.
    vanBanLuat: await bangMoi('SELECT * FROM van_ban_luat ORDER BY id'),
    cauHoi: await bangMoi('SELECT * FROM cau_hoi ORDER BY id'),
    npc: await bangMoi('SELECT * FROM npc ORDER BY id'),
  };
};

/** Ghi bản sao lưu của ngày (ghi đè nếu đã có) + xóa bản cũ quá `GIU_SAO_LUU`. Trả khóa. */
export const saoLuu = async (db: CsdlGhi, kho: KhoTep, bayGio: number): Promise<string> => {
  const khoa = `sao-luu/${ngayCua(bayGio)}.json`;
  await kho.put(khoa, new TextEncoder().encode(JSON.stringify(await taoSaoLuu(db, bayGio))), { httpMetadata: { contentType: 'application/json' } });
  if (kho.list && kho.delete) {
    const ds = (await kho.list({ prefix: 'sao-luu/' })).objects.map((o) => o.key).sort().reverse();
    for (const k of ds.slice(GIU_SAO_LUU)) await kho.delete(k);
  }
  return khoa;
};
/** Cron 15 phút: sao lưu MỘT lần mỗi ngày (bỏ qua nếu tệp của hôm nay đã có). */
export const saoLuuHangNgay = async (db: CsdlGhi, kho: KhoTep | undefined, bayGio = Date.now()): Promise<string | null> => {
  if (!kho) return null;
  if (await kho.get(`sao-luu/${ngayCua(bayGio)}.json`)) return null;
  return saoLuu(db, kho, bayGio);
};
