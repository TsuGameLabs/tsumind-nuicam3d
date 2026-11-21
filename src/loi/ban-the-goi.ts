/**
 * ST10g (21/11/2026) - TRÒ CHƠI DỰNG BẢN SỬA của TÀI NGUYÊN SINH TỪ MÃ - phần THUẦN (không three.js / DOM),
 * test ở `src/loi/__tests__/st10g-ban-the-goi.test.ts`; bài thử trình duyệt `tools/thu/dot-st10g.mjs`.
 *
 * ST10 (14/11/2026) đã cho studio xem / sửa từng bản thể ảo mà trò chơi TỰ SINH (đèn đường, cột điện, thùng rác, biển "đang thi
 * công", cây rừng): mã `sinh:<loại>:<x*10>_<z*10>` (cây: `sinh:cay:<cột>_<hàng>`), thao tác `an` + `sua-sinh` (dời / xoay / co),
 * `apPatch` gom thành `anSinh` / `suaSinh`. Tới giờ TRÒ CHƠI bỏ qua hai tập đó - studio ẩn một cột đèn thì trong trò chơi cột vẫn
 * đứng. Tệp này là lớp mỏng giữa bộ sinh và bộ dựng: nhận ĐÚNG kết quả của bộ sinh (không sinh lại, không chép phép sinh) rồi áp
 * `apBanThe` của ST10 lên.
 *
 *   - MỖI BỘ DỰNG MỘT HÀM: `venDuongDaSua` (đèn + cột điện), `thungRacDaSua`, `bienThiCongDaSua`, `cayDaSua`. Hàm nào cũng trả
 *     THẲNG mảng gốc khi gói không có gì sửa loại đó - thế giới mặc định (71 nghìn cây) không tính thêm một mã nào.
 *   - DỜI ĐÈN thì tính lại TÂM VÙNG SÁNG (`tamVungSang`) và CO cả cột / cần / vùng sáng / cường độ theo `co` - dời cột mà vùng
 *     sáng nằm lại chỗ cũ là lỗi thấy ngay ban đêm.
 *   - DỜI CÂY thì lấy lại cao độ đất ở chỗ mới (`caoTai`) - cây giữ y cũ sẽ lơ lửng hoặc chìm nửa thân.
 *   - KHÔNG bỏ bản trùng mã: studio gộp hai bản cùng vị trí làm một (`boTrung`), trò chơi giữ cả hai nhưng áp CÙNG bản sửa cho cả
 *     hai nên hai vật vẫn trùng khít nhau - thấy y như studio, mà số đèn / thùng của trò chơi không đổi.
 *   - Mã trong gói không khớp bản thể nào (dữ liệu nguồn đã đổi: dời đường, sửa vỉa hè) chỉ là no-op; studio đếm bằng `khongKhop`.
 */
import { caoTai, type DiaHinh } from './dia-hinh';
import { tamVungSang, type ThongSoDenDuong } from './den-duong';
import type { Cay } from './cay';
import { apBanThe, loaiCuaMa, maBanThe, maCay, type BanThe, type DenVen, type LoaiBanThe, type SuaSinh } from './tai-nguyen-sinh';

/** Ẩn + sửa bản thể lấy từ gói patch (`apPatch`: `anSinh`, `suaSinh`). */
export interface BanTheGoi { an: ReadonlySet<string>; sua: ReadonlyMap<string, SuaSinh> }

/** Thế giới không có gói / gói không sửa bản thể nào (bản đồ nhúng, thử ngoại tuyến). */
export const GOI_RONG: BanTheGoi = { an: new Set(), sua: new Map() };

/** Gói (hoặc gói rỗng) + "có sửa gì không" - mọi hàm dưới vào bằng một đường. */
const doc = (bt?: BanTheGoi | null): { g: BanTheGoi; co: boolean } => { const g = bt ?? GOI_RONG; return { g, co: g.an.size > 0 || g.sua.size > 0 }; };

/** Loại bản thể mà gói có đụng tới - bộ dựng loại khác thoát ngay. THUẦN. */
export const loaiCoSua = (bt?: BanTheGoi | null): ReadonlySet<LoaiBanThe> => {
  const ra = new Set<LoaiBanThe>();
  if (!bt) return ra;
  for (const id of bt.an) { const l = loaiCuaMa(id); if (l) ra.add(l); }
  for (const id of bt.sua.keys()) { const l = loaiCuaMa(id); if (l) ra.add(l); }
  return ra;
};

/**
 * `apBanThe` của ST10 dựng bản mới bằng `{ ...b }` nên MỌI trường phụ đi theo (thông số đèn, loài cây) - hàm này chỉ nói lại điều
 * đó với TypeScript. Vitest `giu truong phu` canh: ST10 đổi cách dựng thì cổng đỏ ngay.
 */
const apGiu = <T extends BanThe>(ds: readonly T[], bt: BanTheGoi): Array<T & { co?: number; daSua?: true }> =>
  apBanThe(ds, bt.an, bt.sua) as Array<T & { co?: number; daSua?: true }>;

/** Thông số cột đèn khi người dùng CO bản thể: cột, cần, chụp, vùng sáng to theo; cường độ theo bình phương (giữ độ rọi ở tâm). */
export const nhanThongSoDen = (ts: ThongSoDenDuong, co: number): ThongSoDenDuong =>
  co === 1 ? ts : { cao: ts.cao * co, can: ts.can * co, banKinh: ts.banKinh * co, cuongDo: ts.cuongDo * co * co, ti: ts.ti * co };

type Coc = { x: number; z: number; huong: number };

/**
 * ĐÈN ĐƯỜNG + CỘT ĐIỆN ven đường đã áp bản sửa studio. Nhận ĐÚNG kết quả `viTriVenDuong` (`src/the-gioi/ha-tang.ts` gọi hàm đó
 * rồi đưa qua đây) - không sinh lại vị trí. THUẦN.
 */
export const venDuongDaSua = <C extends Coc>(vt: { den: readonly DenVen[]; cot: readonly C[] }, bt?: BanTheGoi | null): { den: DenVen[]; cot: C[] } => {
  const { g, co } = doc(bt);
  if (!co) return { den: [...vt.den], cot: [...vt.cot] };
  const loai = loaiCoSua(g);
  const den = loai.has('den-duong')
    ? apGiu(vt.den.map((q) => ({ ...q, id: maBanThe('den-duong', q.x, q.z), loai: 'den-duong' as const })), g)
      .map((q): DenVen => {
        if (!q.daSua) return q;
        const ts = nhanThongSoDen(q.ts, q.co ?? 1);
        return { ...q, ts, tam: tamVungSang(q.x, q.z, q.huong, ts.can) };
      })
    : [...vt.den];
  const cot = loai.has('cot-dien')
    ? apGiu(vt.cot.map((c) => ({ ...c, id: maBanThe('cot-dien', c.x, c.z), loai: 'cot-dien' as const })), g) as C[]
    : [...vt.cot];
  return { den, cot };
};

/** THÙNG RÁC vỉa hè (`datThungRac`) đã áp bản sửa studio. THUẦN. */
export const thungRacDaSua = <C extends Coc>(ds: readonly C[], bt?: BanTheGoi | null): C[] => {
  const { g, co } = doc(bt);
  if (!co || !loaiCoSua(g).has('thung-rac')) return [...ds];
  return apGiu(ds.map((t) => ({ ...t, id: maBanThe('thung-rac', t.x, t.z), loai: 'thung-rac' as const })), g) as C[];
};

/** BIỂN "đang thi công" tự có ở hai đầu tuyến thi công (`bienThiCong`) đã áp bản sửa studio. THUẦN. */
export const bienThiCongDaSua = <C extends Coc>(ds: readonly C[], bt?: BanTheGoi | null): C[] => {
  const { g, co } = doc(bt);
  if (!co || !loaiCoSua(g).has('bien-thi-cong')) return [...ds];
  return apGiu(ds.map((b) => ({ ...b, id: maBanThe('bien-thi-cong', b.x, b.z), loai: 'bien-thi-cong' as const })), g) as C[];
};

/** Ô lưới của một mã `sinh:cay:<cột>_<hàng>` -> khóa SỐ (không dựng chuỗi cho 71 nghìn cây mỗi lượt dò). */
const KHOA_HANG = 1e5;
const khoaO = (cot: number, hang: number): number => cot * KHOA_HANG + hang;
const oCuaMaCay = (id: string): number | null => {
  if (loaiCuaMa(id) !== 'cay') return null;
  const [c, h] = id.slice(id.lastIndexOf(':') + 1).split('_').map(Number);
  return Number.isInteger(c) && Number.isInteger(h) && Math.abs(h) < KHOA_HANG ? khoaO(c, h) : null;
};

/**
 * CÂY RỪNG tự sinh (`sinhCay` theo ô lưới `d.buoc`) đã áp bản sửa studio: ẩn, dời (lấy lại cao độ đất), xoay, co (tỉ lệ cây).
 * Gọi ngay sau `sinhCay` của TỪNG ô dựng - chỉ ô có mã trong gói mới dựng mã chuỗi. THUẦN.
 */
export const cayDaSua = (ds: readonly Cay[], d: DiaHinh, bt?: BanTheGoi | null): readonly Cay[] => {
  const { g, co } = doc(bt);
  if (!co || !loaiCoSua(g).has('cay')) return ds;
  const o = new Set<number>();
  for (const id of g.an) { const k = oCuaMaCay(id); if (k !== null) o.add(k); }
  for (const id of g.sua.keys()) { const k = oCuaMaCay(id); if (k !== null) o.add(k); }
  if (!o.size) return ds;
  const ra: Cay[] = [];
  let doi = false;
  for (const c of ds) {
    const cot = Math.floor((c.x - d.x0) / d.buoc);
    const hang = Math.floor((c.z - d.z0) / d.buoc);
    if (!o.has(khoaO(cot, hang))) { ra.push(c); continue; }
    doi = true;
    const [b] = apGiu([{ id: maCay(cot, hang), loai: 'cay' as const, x: c.x, z: c.z, huong: c.xoay, co: c.tiLe, phu: c.loai }], g);
    if (!b) continue;
    const doiCho = b.x !== c.x || b.z !== c.z;
    ra.push({ ...c, x: b.x, z: b.z, y: doiCho ? caoTai(d, b.x, b.z) : c.y, xoay: b.huong, tiLe: b.co ?? c.tiLe });
  }
  return doi ? ra : ds;
};
