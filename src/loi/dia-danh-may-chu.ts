/**
 * ĐỊA DANH TỪ MÁY CHỦ (Giai đoạn 2, mục 9): danh sách chính thức sửa ở studio (D1 của Worker `ban-do-3d-api`, từ 17/10/2026),
 * đọc qua `GET /api/ban-do-3d/public` (Pages Function của trang này chuyển tới Worker).
 *
 * Từ đợt 13/10/2026 (Phase 2) câu trả lời còn mang CƠ QUAN, ĐƠN VỊ của `quantri./cms/ban-do` (`?kem=don-vi`).
 *
 * Phần THUẦN: đổi dòng máy chủ (kinh/vĩ độ) thành `Poi` của cảnh, bỏ dòng hỏng / nằm ngoài xã. Máy chủ không trả lời hoặc
 * trả danh sách rỗng thì trang lùi về tệp tạm `poi.json` - bản đồ không bao giờ trống địa danh vì một lượt gọi hỏng.
 */
import { logoHopLe } from './bien-cong';
import { LOAI_THEO_KIEU, NHAN_LOAI, type DonViTaiDiem, type KieuCongTrinh, type LoaiPoi, type NguoiLienHe, type Poi } from './poi';
import { boDau } from './so-tay';
import { sangCanh } from './toa-do';

export interface DongMayChu { ma?: unknown; ten?: unknown; loai?: unknown; viDo?: unknown; kinhDo?: unknown; moTa?: unknown; lienKet?: unknown }

export interface NguCanh {
  goc: { e: number; n: number };
  caoTai: (x: number, z: number) => number;
  trongXa: (x: number, z: number) => boolean;
}

/** Liên kết chỉ nhận http(s) - máy chủ đã kiểm, kiểm lại ở đây vì giá trị này đi thẳng vào `href`. */
export const lienKetAnToan = (tho: unknown): string | null => {
  const s = typeof tho === 'string' ? tho.trim() : '';
  return /^https?:\/\/[^\s<>"']+$/i.test(s) ? s : null;
};

const chu = (tho: unknown, tran: number): string | null => {
  const s = typeof tho === 'string' ? tho.trim().slice(0, tran) : '';
  return s || null;
};

/** Số điện thoại chỉ giữ chữ số, dấu cộng, cách, chấm, gạch, ngoặc - giá trị này đi vào `href="tel:"`. */
export const sdtAnToan = (tho: unknown): string | null => {
  const s = chu(tho, 40);
  return s && /^[0-9+ ().-]{3,40}$/.test(s) && /[0-9]{3}/.test(s) ? s : null;
};

/** Bóc vỏ: mảng trần / `{ data: mảng }` (hợp đồng cũ) hoặc `{ diaDanh, donVi }` / `{ data: { diaDanh, donVi } }` (từ 13/10/2026). */
const bocVo = (tho: unknown): { diaDanh: unknown[]; donVi: unknown[] } => {
  const trong = Array.isArray(tho) ? tho : ((tho as any)?.data ?? tho);
  if (Array.isArray(trong)) return { diaDanh: trong, donVi: [] };
  return { diaDanh: Array.isArray(trong?.diaDanh) ? trong.diaDanh : [], donVi: Array.isArray(trong?.donVi) ? trong.donVi : [] };
};

/**
 * NỘI DUNG TRÒ CHƠI từ CMS (đợt 3 Phase 15): câu CSKV và bảng câu mẫu, nằm TRONG vỏ `{ data: {...} }` như `diaDanh` / `donVi`.
 * Thiếu / sai kiểu = null (trò chơi dùng bộ câu mặc định). Chỉ giữ chuỗi khác rỗng. THUẦN.
 */
export const noiDungTroChoi = (tho: unknown): { cskv: string[] | null; cauMau: string[] | null } => {
  const trong = Array.isArray(tho) ? null : ((tho as any)?.data ?? tho);
  const ds = (v: unknown): string[] | null => {
    if (!Array.isArray(v)) return null;
    const kq = v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim());
    return kq.length ? kq : null;
  };
  return { cskv: ds(trong?.cskv), cauMau: ds(trong?.cauMau) };
};

/** Hai đơn vị cách nhau dưới ngần này mét là CÙNG một tòa nhà: gộp thành một điểm, liệt kê các đơn vị trong bảng thông tin. */
export const BAN_KINH_GOP = 30;
/** Địa danh nhập tay nằm trong tầm này của một đơn vị VÀ trùng tên thì nhường cho đơn vị (dữ liệu `/cms/ban-do` là nguồn chính). */
export const BAN_KINH_TRUNG = 400;

/** Tên trụ sở xã như dữ liệu địa danh công khai (OSM / studio) viết: "UBND ..." / "Ủy ban nhân dân ..." (AGENTS.md B.4). */
const laTruSoXa = (ten: string): boolean => /(^|[^a-z])ubnd([^a-z]|$)/.test(ten) || ten.includes('uy ban nhan dan');
/** Hai tên chỉ cùng một nơi: tên này nằm trọn trong tên kia (không dấu), hoặc cả hai đều là trụ sở xã. */
export const trungTen = (a: string, b: string): boolean => {
  const [x, y] = [boDau(a).replace(/\s+/g, ' ').trim(), boDau(b).replace(/\s+/g, ' ').trim()];
  if (!x || !y) return false;
  return x.includes(y) || y.includes(x) || (laTruSoXa(x) && laTruSoXa(y));
};

/**
 * CƠ QUAN, ĐƠN VỊ từ `/cms/ban-do` thành điểm của cảnh. Các đơn vị chung tòa nhà (cách nhau dưới `BAN_KINH_GOP`) gộp một điểm
 * mang tên đơn vị đứng đầu theo thứ tự máy chủ; bảng thông tin liệt kê đủ từng đơn vị.
 */
export const donViTuMayChu = (tho: unknown[], nc: NguCanh): Poi[] => {
  const ra: Poi[] = [];
  for (const d of tho as Array<Record<string, unknown>>) {
    const ten = chu(d?.ten, 200);
    const viDo = Number(d?.viDo);
    const kinhDo = Number(d?.kinhDo);
    if (!ten || d?.viDo === null || d?.kinhDo === null || !Number.isFinite(viDo) || !Number.isFinite(kinhDo)) continue;
    const [x, z] = sangCanh(kinhDo, viDo, nc.goc);
    if (!nc.trongXa(x, z)) continue;
    const nhanSu: NguoiLienHe[] = (Array.isArray(d.nhanSu) ? d.nhanSu : []).slice(0, 60).flatMap((n: any) => {
      const hoTen = chu(n?.hoTen, 150);
      return hoTen ? [{ hoTen, chucVu: chu(n?.chucVu, 150), sdt: sdtAnToan(n?.sdt) }] : [];
    });
    const dv: DonViTaiDiem = { ...(typeof d.ma === 'string' ? { ma: d.ma.slice(0, 60) } : {}), ten, gioLamViec: chu(d.gioLamViec, 200), moTa: chu(d.moTa, 4000), sdt: sdtAnToan(d.sdt), nhanSu };
    // Đợt 9 Q8: tên trên cổng + logo (đơn vị đầu tiên có thì dùng; đơn vị chung tòa nhà bổ sung nếu đơn vị đầu chưa đặt).
    const tenCong = chu(d.tenCong, 120);
    const logo = logoHopLe(d.logo) ? d.logo : null;
    const chung = ra.find((p) => Math.hypot(p.x - x, p.z - z) < BAN_KINH_GOP);
    if (chung) {
      chung.donVi?.push(dv);
      if (chung.cong && !chung.cong.ten && tenCong) chung.cong.ten = tenCong;
      if (chung.cong && !chung.cong.logo && logo) chung.cong.logo = logo;
      continue;
    }
    const kieu = (typeof d.kieu === 'string' && d.kieu in LOAI_THEO_KIEU ? d.kieu : 'khac') as KieuCongTrinh;
    ra.push({
      ma: typeof d.ma === 'string' ? d.ma.slice(0, 60) : `dv-${ra.length}`, ten, loai: LOAI_THEO_KIEU[kieu], kieu,
      x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, cao: Math.round(nc.caoTai(x, z) * 10) / 10, doCao: null,
      moTa: dv.moTa, lienKet: null, diaChi: chu(d.diaChi, 400), donVi: [dv], cong: { ten: tenCong, logo },
    });
  }
  return ra;
};

/**
 * Danh sách điểm của cảnh từ câu trả lời của máy chủ: địa danh du lịch + cơ quan, đơn vị. Địa danh trùng với một đơn vị (cùng
 * tên, gần nhau) bị BỎ ở đây - trước Phase 2 cán bộ đã nhập tay trụ sở, công an, trạm y tế... vào danh sách địa danh; nay các
 * điểm đó đến từ `/cms/ban-do`, hiện cả hai là hai cột mốc chồng nhau. Không xóa gì ở máy chủ.
 */
export const tuMayChu = (tho: unknown, nc: NguCanh): Poi[] => {
  const vo = bocVo(tho);
  const donVi = donViTuMayChu(vo.donVi, nc);
  const tenTaiDiem = (p: Poi): string[] => [p.ten, ...(p.donVi ?? []).map((v) => v.ten)];
  const diaDanh = diaDanhTuMayChu(vo.diaDanh, nc).filter(
    (p) => !donVi.some((v) => Math.hypot(v.x - p.x, v.z - p.z) < BAN_KINH_TRUNG && tenTaiDiem(v).some((ten) => trungTen(ten, p.ten))),
  );
  return [...diaDanh, ...donVi];
};

const diaDanhTuMayChu = (ds: unknown[], nc: NguCanh): Poi[] => {
  const ra: Poi[] = [];
  for (const d of ds as DongMayChu[]) {
    const ten = typeof d?.ten === 'string' ? d.ten.trim().slice(0, 200) : '';
    const viDo = Number(d?.viDo);
    const kinhDo = Number(d?.kinhDo);
    if (!ten || !Number.isFinite(viDo) || !Number.isFinite(kinhDo)) continue;
    const [x, z] = sangCanh(kinhDo, viDo, nc.goc);
    if (!nc.trongXa(x, z)) continue;
    const loai = (typeof d.loai === 'string' && d.loai in NHAN_LOAI ? d.loai : 'tham-quan') as LoaiPoi;
    const moTa = typeof d.moTa === 'string' ? d.moTa.trim().slice(0, 4000) : '';
    ra.push({
      ma: typeof d.ma === 'string' ? d.ma.slice(0, 60) : `mc-${ra.length}`, ten, loai,
      x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, cao: Math.round(nc.caoTai(x, z) * 10) / 10, doCao: null,
      moTa: moTa || null, lienKet: lienKetAnToan(d.lienKet),
      ...(typeof (d as { anh?: unknown }).anh === 'string' && /^(logo|anh)\/[0-9a-f]{64}\.(png|jpg|webp)$/.test((d as { anh: string }).anh) ? { anh: (d as { anh: string }).anh } : {}),
      ...(Array.isArray((d as { nhan?: unknown }).nhan) ? { nhan: ((d as { nhan: unknown[] }).nhan).filter((x): x is string => typeof x === 'string').slice(0, 12).map((x) => x.slice(0, 40)) } : {}),
    });
  }
  return ra;
};

export interface DongThongTin { kieu: 'nhan' | 'don-vi' | 'nguoi'; chu: string; sdt?: string | null }

/**
 * Nội dung bảng thông tin của một điểm là cơ quan, đơn vị - phần THUẦN (nơi vẽ chỉ việc đổ ra bằng `textContent`). Thứ tự: địa
 * chỉ, giờ làm việc chung, rồi từng đơn vị tại điểm (tên chỉ in khi điểm có từ hai đơn vị) kèm số điện thoại và danh bạ ĐƯỢC PHÉP.
 * `t` dịch nhãn; tên đơn vị, tên người, chức vụ là dữ liệu nên giữ nguyên.
 */
export const thongTinDonVi = (p: Pick<Poi, 'diaChi' | 'donVi'>, t: (s: string) => string): DongThongTin[] => {
  const dv = p.donVi ?? [];
  const ra: DongThongTin[] = [];
  if (p.diaChi) ra.push({ kieu: 'nhan', chu: `${t('Địa chỉ:')} ${p.diaChi}` });
  const gio = [...new Set(dv.map((v) => v.gioLamViec).filter((g): g is string => Boolean(g)))];
  if (gio.length === 1) ra.push({ kieu: 'nhan', chu: `${t('Giờ làm việc:')} ${gio[0]}` });
  for (const v of dv) {
    const rieng = gio.length > 1 && v.gioLamViec ? ` (${v.gioLamViec})` : '';
    if (dv.length > 1 || v.sdt || rieng) ra.push({ kieu: 'don-vi', chu: dv.length > 1 ? `${v.ten}${rieng}` : `${t('Điện thoại:')}${rieng}`, sdt: v.sdt });
    for (const n of v.nhanSu) ra.push({ kieu: 'nguoi', chu: n.chucVu ? `${n.hoTen} - ${n.chucVu}` : n.hoTen, sdt: n.sdt });
  }
  return ra;
};
