/**
 * RANH GIỚI ẤP - phần Worker (kế hoạch M, 20/10/2026). Hai nhóm tuyến:
 *
 * CÔNG KHAI (chỉ đọc, qua Pages Function của trang trò chơi - trang nhúng gọi cùng origin; web khác trong `NGUON_NHUNG` gọi CORS):
 *   GET /api/ban-do/v1/ap                 -> GeoJSON FeatureCollection 7 ấp, WGS84 (EPSG:4326, RFC 7946)
 *   GET /api/ban-do/v1/ap?crs=vn2000      -> cùng, tọa độ VN-2000 An Giang (mét; `crs` trong properties)
 *   GET /api/ban-do/v1/ap/canh            -> { bam, ban: BanRanhAp } tọa độ CẢNH - cho trang nhúng / studio
 *   GET /api/ban-do/v1/xa                 -> GeoJSON ranh XÃ (TẠM - OSM)
 * Bản phục vụ = bản `cong_bo = 1` trong `ranh_ap_ban`; chưa có -> bản TẠM dựng từ OSM trong gói (`public/data/ranh-ap.json`).
 * Thuộc tính `trangThai` luôn đi kèm: TAM (chưa duyệt - bên nhúng PHẢI hiện dấu) hoặc DA_DUYET.
 *
 * STUDIO (gọi từ `studio.ts`, sau JWT Access + vai trò): xem `xuLyRanhApStudio`.
 */
import type { CsdlGhi, Lenh } from './csdl';
import type { CsdlDoc } from './xu-ly';
import { docBanRanh, kiemRanh, sangGeoJson, type BanRanhAp, type Diem } from '../../../src/loi/ranh-ap';
import { sangVn2000AnGiang, PROJ4_VN2000_AN_GIANG } from '../../../src/loi/vn2000';
import { sangLonLat } from '../../../src/loi/toa-do';
import { nguonHopLe } from '../../../src/loi/nhung';
import banTamGoc from '../../../public/data/ranh-ap.json';
import ranhXa from '../../../public/data/ranh-gioi.json';
import diaHinh from '../../../public/data/dia-hinh.json';

const GOC = diaHinh.gocUtm;
export const VONG_XA = ranhXa.vong[0] as Diem[];
const BAN_TAM = docBanRanh(banTamGoc)!;

export const bamNoiDung = async (s: string): Promise<string> => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** Bản đang phục vụ. `trangThai` công khai: DA_DUYET chỉ khi bản đã duyệt; còn lại TAM. */
export const banCongBo = async (db: CsdlDoc | null): Promise<{ bam: string; ban: BanRanhAp; nguonDuLieu: 'd1' | 'goi' }> => {
  const [r] = db ? await db.tatCa<{ bam: string; noiDung: string; trangThai: string; canCu: string | null }>("SELECT bam, noi_dung AS noiDung, trang_thai AS trangThai, can_cu AS canCu FROM ranh_ap_ban WHERE cong_bo = 1 LIMIT 1") : [];
  const ban = r ? docBanRanh(JSON.parse(r.noiDung)) : null;
  if (r && ban) {
    const duyet = r.trangThai === 'da-duyet';
    return { bam: r.bam.slice(0, 16), nguonDuLieu: 'd1', ban: { ...ban, trangThai: duyet ? 'DA_DUYET' : 'TAM', ghiChu: duyet ? `Đã duyệt. Căn cứ: ${r.canCu ?? ''}` : 'Ranh giới TẠM - CHƯA được cơ quan có thẩm quyền duyệt; không có giá trị pháp lý.' } };
  }
  return { bam: 'goi-osm', nguonDuLieu: 'goi', ban: BAN_TAM };
};

const HDR = { 'content-type': 'application/json; charset=utf-8', 'x-content-type-options': 'nosniff', vary: 'Origin' };
const corsCua = (req: Request): Record<string, string> => {
  const o = req.headers.get('origin');
  return o && nguonHopLe(o) ? { 'access-control-allow-origin': o, 'access-control-allow-methods': 'GET', 'access-control-max-age': '600' } : {};
};

export const xuLyBanDoCongKhai = async (req: Request, db: CsdlDoc | null): Promise<Response | null> => {
  const url = new URL(req.url);
  if (!url.pathname.startsWith('/api/ban-do/v1/')) return null;
  const cors = corsCua(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, vary: 'Origin' } });
  if (req.method !== 'GET') return new Response(JSON.stringify({ status: 'error', message: 'Chỉ nhận GET.' }), { status: 405, headers: { ...HDR, ...cors, allow: 'GET' } });
  const duong = url.pathname.slice('/api/ban-do/v1/'.length);
  const traVe = (than: string, etag: string, nguon: string) => {
    if (req.headers.get('if-none-match') === `"${etag}"`) return new Response(null, { status: 304, headers: { ...cors, etag: `"${etag}"`, vary: 'Origin' } });
    return new Response(than, { status: 200, headers: { ...HDR, ...cors, 'cache-control': 'public, max-age=60, s-maxage=120', etag: `"${etag}"`, 'x-nguon': nguon } });
  };
  if (duong === 'ap' || duong === 'ap/canh') {
    const { bam, ban, nguonDuLieu } = await banCongBo(db);
    if (duong === 'ap/canh') return traVe(JSON.stringify({ status: 'success', data: { bam, ban } }), `${bam}-canh`, nguonDuLieu);
    const vn = url.searchParams.get('crs') === 'vn2000';
    const fc = sangGeoJson(ban, vn ? (x, z) => { const [l, b] = sangLonLat(x, z, GOC); return sangVn2000AnGiang(l, b); } : (x, z) => sangLonLat(x, z, GOC), vn ? 2 : 7) as { properties: Record<string, unknown> };
    fc.properties = { ...fc.properties, phienBan: bam, crs: vn ? { ten: 'VN-2000 / An Giang 104°45\' (TM-3, k0 0,9999)', proj4: PROJ4_VN2000_AN_GIANG } : { ten: 'WGS84', epsg: 4326 } };
    return traVe(JSON.stringify(fc), `${bam}-${vn ? 'vn' : 'w'}`, nguonDuLieu);
  }
  if (duong === 'xa') {
    const v = VONG_XA.map(([x, z]) => sangLonLat(x, z, GOC).map((n) => Math.round(n * 1e7) / 1e7));
    return traVe(JSON.stringify({ type: 'FeatureCollection', properties: { trangThai: 'TAM', ghiChu: ranhXa.trangThai, nguon: ranhXa.nguon, giayPhep: ranhXa.giayPhep }, features: [{ type: 'Feature', id: 'nui-cam', properties: { ten: 'Xã Núi Cấm', trangThai: 'TAM' }, geometry: { type: 'Polygon', coordinates: [[...v, v[0]]] } }] }), 'xa-osm-1', 'goi');
  }
  return new Response(JSON.stringify({ status: 'error', message: 'Không tìm thấy.' }), { status: 404, headers: { ...HDR, ...cors } });
};

// ---- STUDIO
type TraLoi = (data: unknown, status?: number) => Response;
type BaoLoi = (status: number, message: string) => Response;
type NhatKy = (nguoi: string, hanhDong: string, doiTuong: string | null, chiTiet: unknown) => Lenh;
export interface NguCanhRanh { db: CsdlGhi; email: string; sua: boolean; xuatBan: boolean; ok: TraLoi; loi: BaoLoi; ghiNhatKy: NhatKy; than: () => Promise<Record<string, unknown>> }

const COT = 'id, bam, trang_thai AS trangThai, cong_bo AS congBo, ghi_chu AS ghiChu, so_loi AS soLoi, so_canh_bao AS soCanhBao, tao_boi AS taoBoi, tao_luc AS taoLuc, xu_ly_boi AS xuLyBoi, xu_ly_luc AS xuLyLuc, ly_do AS lyDo, can_cu AS canCu';
const chuoi = (x: unknown, tran: number): string => (typeof x === 'string' ? x.normalize('NFC').trim().slice(0, tran) : '');

/**
 *   GET  /api/studio/ranh-ap                -> { congBo: {bam, trangThai, nguonDuLieu}, ds: 50 bản mới nhất (không nội dung) }   [mọi vai trò]
 *   GET  /api/studio/ranh-ap/:id            -> bản đầy đủ (nội dung + kết quả kiểm)                                              [mọi vai trò]
 *   POST /api/studio/ranh-ap {ban, ghiChu}  -> lưu bản nháp mới (bất biến)                                                       [Biên tập]
 *   POST /api/studio/ranh-ap/:id/gui-duyet  -> nhap|tra-lai -> cho-duyet (0 lỗi kiểm)                                             [Biên tập]
 *   POST /api/studio/ranh-ap/:id/duyet {canCu}  -> cho-duyet -> da-duyet + công bố                                                  [Xuất bản]
 *   POST /api/studio/ranh-ap/:id/tra-lai {lyDo}                                                                                   [Xuất bản]
 *   POST /api/studio/ranh-ap/:id/cong-bo-tam -> công bố bản (chưa duyệt) dưới dạng TẠM (0 lỗi kiểm)                               [Xuất bản]
 *   POST /api/studio/ranh-ap/thu-hoi        -> không bản nào công bố (lùi về bản TẠM OSM trong gói)                              [Xuất bản]
 */
export const xuLyRanhApStudio = async (p: string[], m: string, c: NguCanhRanh): Promise<Response | null> => {
  if (p[0] !== 'ranh-ap') return null;
  const { db, ok, loi } = c;
  if (m === 'GET' && p.length === 1) {
    const cb = await banCongBo(db);
    return ok({ congBo: { bam: cb.bam, trangThai: cb.ban.trangThai, nguonDuLieu: cb.nguonDuLieu }, ds: await db.tatCa(`SELECT ${COT} FROM ranh_ap_ban ORDER BY id DESC LIMIT 50`) });
  }
  if (m === 'GET' && p.length === 2) {
    if (p[1] === 'goi') return ok({ id: null, ban: BAN_TAM, vanDe: kiemRanh(BAN_TAM, VONG_XA) });
    const [r] = await db.tatCa<Record<string, unknown> & { noiDung: string }>(`SELECT ${COT}, noi_dung AS noiDung FROM ranh_ap_ban WHERE id = ?1`, Number(p[1]));
    if (!r) return loi(404, 'Không tìm thấy bản ranh giới.');
    const ban = docBanRanh(JSON.parse(r.noiDung));
    const { noiDung: _, ...thongTin } = r;
    return ok({ ...thongTin, ban, vanDe: ban ? kiemRanh(ban, VONG_XA) : [] });
  }
  if (m !== 'POST') return null;
  if (p.length === 1) {
    if (!c.sua) return loi(403, 'Vai trò của bạn không làm được thao tác này.');
    const b = await c.than();
    const ban = docBanRanh(b.ban);
    if (!ban) return loi(400, 'Dữ liệu ranh giới không hợp lệ (mã ấp, vòng >= 3 đỉnh, tọa độ hữu hạn, tối đa 60.000 đỉnh).');
    const noiDung = JSON.stringify({ ...ban, trangThai: 'NHAP' });
    if (noiDung.length > 3_000_000) return loi(413, 'Bản ranh giới quá lớn.');
    const vd = kiemRanh(ban, VONG_XA);
    const bam = await bamNoiDung(noiDung);
    const ghiChu = chuoi(b.ghiChu, 300);
    const soLoi = vd.filter((v) => v.muc === 'loi').length;
    const [r] = await db.tatCa<{ id: number }>('INSERT INTO ranh_ap_ban (bam, noi_dung, ghi_chu, so_loi, so_canh_bao, tao_boi) VALUES (?1, ?2, ?3, ?4, ?5, ?6) RETURNING id', bam, noiDung, ghiChu, soLoi, vd.length - soLoi, c.email);
    await db.chayLo([c.ghiNhatKy(c.email, 'luu-ranh-ap', String(r.id), { bam: bam.slice(0, 16), soLoi, ghiChu })]);
    return ok({ id: r.id, bam, vanDe: vd }, 201);
  }
  if (p.length === 2 && p[1] === 'thu-hoi') {
    if (!c.xuatBan) return loi(403, 'Chỉ Xuất bản / Quản trị được thu hồi.');
    await db.chayLo([{ sql: 'UPDATE ranh_ap_ban SET cong_bo = 0 WHERE cong_bo = 1', thamSo: [] }, c.ghiNhatKy(c.email, 'thu-hoi-ranh-ap', null, undefined)]);
    return ok({ congBo: null });
  }
  if (p.length !== 3) return null;
  const id = Number(p[1]);
  const [r] = await db.tatCa<{ trangThai: string; soLoi: number; congBo: number }>('SELECT trang_thai AS trangThai, so_loi AS soLoi, cong_bo AS congBo FROM ranh_ap_ban WHERE id = ?1', id);
  if (!r) return loi(404, 'Không tìm thấy bản ranh giới.');
  const b = await c.than();
  const congBo = (trangThai: string, them: Record<string, unknown>): Lenh[] => [
    { sql: 'UPDATE ranh_ap_ban SET cong_bo = 0 WHERE cong_bo = 1 AND id <> ?1', thamSo: [id] },
    { sql: "UPDATE ranh_ap_ban SET cong_bo = 1, trang_thai = ?2, xu_ly_boi = ?3, xu_ly_luc = datetime('now'), can_cu = COALESCE(?4, can_cu) WHERE id = ?1", thamSo: [id, trangThai, c.email, (them.canCu as string) ?? null] },
  ];
  switch (p[2]) {
    case 'gui-duyet': {
      if (!c.sua) return loi(403, 'Vai trò của bạn không làm được thao tác này.');
      if (r.trangThai !== 'nhap' && r.trangThai !== 'tra-lai') return loi(409, 'Bản này đã gửi duyệt / đã xử lý.');
      if (r.soLoi > 0) return loi(409, `Còn ${r.soLoi} lỗi (hở / chồng / tự cắt / ra ngoài xã) - sửa rồi lưu bản mới.`);
      await db.chayLo([{ sql: "UPDATE ranh_ap_ban SET trang_thai = 'cho-duyet' WHERE id = ?1", thamSo: [id] }, c.ghiNhatKy(c.email, 'gui-duyet-ranh-ap', String(id), undefined)]);
      return ok({ id, trangThai: 'cho-duyet' });
    }
    case 'duyet': {
      if (!c.xuatBan) return loi(403, 'Chỉ Xuất bản / Quản trị được duyệt.');
      if (r.trangThai !== 'cho-duyet') return loi(409, 'Chỉ duyệt bản đang chờ duyệt.');
      const canCu = chuoi(b.canCu, 300);
      if (canCu.length < 5) return loi(400, 'Ghi căn cứ pháp lý (số quyết định / nguồn bản đồ) trước khi duyệt.');
      await db.chayLo([...congBo('da-duyet', { canCu }), c.ghiNhatKy(c.email, 'duyet-ranh-ap', String(id), { canCu })]);
      return ok({ id, trangThai: 'da-duyet', congBo: true });
    }
    case 'tra-lai': {
      if (!c.xuatBan) return loi(403, 'Chỉ Xuất bản / Quản trị được trả lại.');
      if (r.trangThai !== 'cho-duyet') return loi(409, 'Chỉ trả lại bản đang chờ duyệt.');
      const lyDo = chuoi(b.lyDo, 300);
      if (!lyDo) return loi(400, 'Ghi lý do trả lại.');
      await db.chayLo([{ sql: "UPDATE ranh_ap_ban SET trang_thai = 'tra-lai', xu_ly_boi = ?2, xu_ly_luc = datetime('now'), ly_do = ?3 WHERE id = ?1", thamSo: [id, c.email, lyDo] }, c.ghiNhatKy(c.email, 'tra-lai-ranh-ap', String(id), { lyDo })]);
      return ok({ id, trangThai: 'tra-lai' });
    }
    case 'cong-bo-tam': {
      if (!c.xuatBan) return loi(403, 'Chỉ Xuất bản / Quản trị được công bố.');
      if (r.trangThai === 'tra-lai') return loi(409, 'Bản đã bị trả lại - không công bố.');
      if (r.soLoi > 0) return loi(409, `Còn ${r.soLoi} lỗi - không công bố bản lỗi.`);
      await db.chayLo([...congBo(r.trangThai, {}), c.ghiNhatKy(c.email, 'cong-bo-tam-ranh-ap', String(id), undefined)]);
      return ok({ id, trangThai: r.trangThai, congBo: true });
    }
    default: return null;
  }
};
