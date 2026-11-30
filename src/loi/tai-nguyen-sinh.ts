/**
 * ST10 (14/11/2026) - TÀI NGUYÊN SINH TỪ MÃ VÀO STUDIO - phần THUẦN (không three.js / DOM), test ở
 * `src/loi/__tests__/tai-nguyen-sinh.test.ts`; bài thử trình duyệt `tools/thu/dot-st10.mjs`.
 *
 *   1. KIỂM KÊ `DANH_MUC_SINH`: mọi thứ trò chơi tự sinh / đặt cứng (đèn đường, cột điện, thùng rác, cây, nhà mẫu ven đường, ruộng lúa,
 *      cổng / biển cổng, cáp treo, lan can...) - nguồn mã + CÁCH SỬA ở studio: `ban-the` (bản thể ảo xem / chọn / sửa từng bản),
 *      `doi-tuong` (đã có mã riêng: nhà / đường / hồ OSM, khuôn viên công trình), `tham-so` (sửa qua tham số / vùng khác), `chua`.
 *   2. BẢN THỂ ẢO: vị trí TẤT ĐỊNH tính lại từ cùng dữ liệu + cùng hàm thuần trò chơi dùng (`viTriVenDuong` - bộ dựng `dungVenDuong`
 *      của trò chơi gọi CHÍNH hàm này, `datThungRac`, `bienThiCong`, `sinhCay`). KHÔNG chép cả thế giới vào D1: mã bản thể
 *      `sinh:<loại>:<x*10>_<z*10>` (cây: `sinh:cay:<cột>_<hàng>` của lưới 30 m) chỉ xuất hiện trong gói khi người dùng SỬA bản đó.
 *   3. CỤ THỂ HÓA: sửa một bản = patch `sua-sinh` (dời / xoay / co, mang điểm neo x, z để gom ô) hoặc `an` cùng mã. Trò chơi đọc qua
 *      `apPatch` (`anSinh`, `suaSinh`) rồi `apBanThe` - phần dựng là ST10g; trước đó trò chơi bỏ qua hai tập này.
 *   Dữ liệu nguồn đổi (sửa vỉa hè, dời đường) thì vị trí đổi -> mã cũ không còn khớp: `anSinh` / `suaSinh` tro vào bản không còn chỉ
 *   là no-op, studio đếm "không còn khớp" (`khongKhop`) để người dùng thấy, không áp nhầm sang bản khác.
 */
import { datDoc } from './cap-treo';
import { huongCanRaDuong, tamVungSang, thongSoDenDuong } from './den-duong';
import { tuyenCotDoc, bienThiCong, type CotDoc } from './bien-bao';
import { datThungRac } from './duoi-nuoc';
import { sinhCay, type DauVaoCay, type LoaiCay } from './cay';
import { docSuaSinh, type SuaSinh, type ThaoTac } from './the-gioi-patch';
import { chuanBiDuong, type DuongRong } from './mat-duong';
import { tuyenNganNhat } from './hinh-duong';

export type LoaiBanThe = 'den-duong' | 'cot-dien' | 'thung-rac' | 'bien-thi-cong' | 'cay';
export const LOAI_BAN_THE: readonly LoaiBanThe[] = ['den-duong', 'cot-dien', 'thung-rac', 'bien-thi-cong', 'cay'];
export const NHAN_BAN_THE: Record<LoaiBanThe, string> = {
  'den-duong': 'Đèn đường tự đặt', 'cot-dien': 'Cột điện tự đặt', 'thung-rac': 'Thùng rác vỉa hè', 'bien-thi-cong': 'Biển "đang thi công"', cay: 'Cây rừng tự sinh',
};
/** Màu điểm đánh dấu ở studio. */
export const MAU_BAN_THE: Record<LoaiBanThe, string> = { 'den-duong': '#ffd34d', 'cot-dien': '#b5b1a7', 'thung-rac': '#2e9d5b', 'bien-thi-cong': '#ff7a1a', cay: '#5fbf3a' };

export interface MucDanhMuc {
  ma: string; nhan: string;
  /** Tệp (từ gốc repo) + hàm sinh - vitest kiểm hàm còn trong tệp. */
  nguon: { tep: string; ham: string };
  sua: 'ban-the' | 'doi-tuong' | 'tham-so' | 'chua';
  /** Sửa bằng gì ở studio (nói thẳng, kể cả "chưa"). */
  cach: string;
}

const N = (tep: string, ham: string) => ({ tep, ham });
/** KIỂM KÊ mọi thứ trò chơi tự sinh / đặt cứng (`src/the-gioi/dung-the-gioi.ts` + lớp con). */
export const DANH_MUC_SINH: readonly MucDanhMuc[] = [
  { ma: 'den-duong', nhan: NHAN_BAN_THE['den-duong'], nguon: N('src/loi/tai-nguyen-sinh.ts', 'viTriVenDuong'), sua: 'ban-the', cach: 'Từng bản: ẩn / dời / xoay / co (`sua-sinh`). Cả tuyến: "Cột dọc tuyến" của đường.' },
  { ma: 'cot-dien', nhan: NHAN_BAN_THE['cot-dien'], nguon: N('src/loi/tai-nguyen-sinh.ts', 'viTriVenDuong'), sua: 'ban-the', cach: 'Từng bản như đèn; dây điện nối theo cột.' },
  { ma: 'thung-rac', nhan: NHAN_BAN_THE['thung-rac'], nguon: N('src/loi/duoi-nuoc.ts', 'datThungRac'), sua: 'ban-the', cach: 'Từng bản: ẩn / dời / xoay.' },
  { ma: 'bien-thi-cong', nhan: NHAN_BAN_THE['bien-thi-cong'], nguon: N('src/loi/bien-bao.ts', 'bienThiCong'), sua: 'ban-the', cach: 'Từng bản; tự có ở hai đầu tuyến mặt "Đang thi công".' },
  { ma: 'cay', nhan: NHAN_BAN_THE.cay, nguon: N('src/loi/cay.ts', 'sinhCay'), sua: 'ban-the', cach: 'Từng cây theo ô lưới 30 m (suy từ ảnh vệ tinh). Studio liệt kê XẤP XỈ: chưa trừ cây sát nhà mẫu ven đường.' },
  { ma: 'nha-osm', nhan: 'Nhà OpenStreetMap', nguon: N('src/the-gioi/duong-nha.ts', 'dungNha'), sua: 'doi-tuong', cach: 'Chọn nhà: ẩn / chiều cao (`an`, `sua-nha`).' },
  { ma: 'duong-osm', nhan: 'Đường OpenStreetMap', nguon: N('src/the-gioi/duong-nha.ts', 'dungDuong'), sua: 'doi-tuong', cach: 'Chọn đường: mặt cắt, tốc độ, vạch, cột (`sua-duong`, `chen-dinh`, `an`).' },
  { ma: 'ho-osm', nhan: 'Hồ OpenStreetMap', nguon: N('src/loi/nuoc.ts', 'khoetLongHo'), sua: 'doi-tuong', cach: 'Chọn hồ: mực nước (`sua-ho`).' },
  { ma: 'cong-trinh', nhan: 'Công trình công cộng 9 mẫu', nguon: N('src/the-gioi/cong-trinh.ts', 'dungCongTrinh'), sua: 'doi-tuong', cach: 'Chọn khuôn viên: dời / ẩn / đổi màu từng bộ phận (`cong-trinh`).' },
  { ma: 'bien-cong', nhan: 'Biển cổng cơ quan', nguon: N('src/the-gioi/bien-cong.ts', 'dungBienCong'), sua: 'doi-tuong', cach: 'Khuôn viên: kiểu biển, chữ riêng (`cong-trinh.kieuBien`, `tenCong`).' },
  { ma: 'bac-cong', nhan: 'Bậc cổng công trình', nguon: N('src/loi/bac-cong.ts', 'dungBacCong'), sua: 'tham-so', cach: 'Theo khuôn viên công trình (dời cả khuôn viên).' },
  { ma: 'bang-ten', nhan: 'Bảng tên + cột mốc địa danh', nguon: N('src/the-gioi/dia-danh.ts', 'dungDiaDanh'), sua: 'tham-so', cach: 'Theo địa danh (bảng Địa danh: vị trí, tên, hiện / ẩn).' },
  { ma: 'nha-mau', nhan: 'Nhà mẫu ven đường', nguon: N('src/loi/khu-dan-cu.ts', 'sinhNhaVenDuong'), sua: 'tham-so', cach: 'Không mọc trong ruộng lúa / công trình: khoanh vùng hoặc đặt công trình đè lên. Từng nhà: CHƯA (cần ảnh vệ tinh + mô hình như trò chơi).' },
  { ma: 'quan-cho', nhan: 'Quán nước / sạp chợ', nguon: N('src/the-gioi/quan-cho.ts', 'dungQuanCho'), sua: 'tham-so', cach: 'Theo nhà mẫu "quán" và địa danh loại chợ.' },
  { ma: 'ruong-lua', nhan: 'Khóm lúa đồng bằng', nguon: N('src/loi/ruong-lua.ts', 'sinhKhom'), sua: 'tham-so', cach: 'Vùng "Ruộng lúa" (mực nước) - khóm lúa sinh trong vùng.' },
  { ma: 'tham-co', nhan: 'Thảm cỏ tự sinh', nguon: N('src/the-gioi/tham-co.ts', 'dungThamCo'), sua: 'tham-so', cach: 'Rải cỏ (`co-rai`) / sơn đất thêm; thảm tự sinh chưa ẩn được từng đám.' },
  { ma: 'dai-phan-cach', nhan: 'Dải phân cách', nguon: N('src/loi/dai-phan-cach.ts', 'dungDaiPhanCach'), sua: 'doi-tuong', cach: 'Thuộc tính đường (`sua-duong.phanCach`).' },
  { ma: 'cap-treo', nhan: 'Cáp treo (ga, trụ, cabin)', nguon: N('src/the-gioi/ha-tang.ts', 'dungCapTreo'), sua: 'chua', cach: 'Tuyến cố định (`public/data/cap-treo.json`) + mô hình `cap-treo-*` (CT1m); GIÁ VÉ sửa ở trang Giá dịch vụ.' },
  { ma: 'lan-can-ho', nhan: 'Lan can hồ Thủy Liêm', nguon: N('src/the-gioi/ha-tang.ts', 'dungLanCan'), sua: 'chua', cach: 'Theo viền hồ OSM - CHƯA sửa ở studio.' },
];

export interface BanThe { id: string; loai: LoaiBanThe; x: number; z: number; huong: number; /** Cây: loài + tỉ lệ. */ phu?: string; co?: number }

const r10 = (v: number) => Math.round(v * 10);
export const maBanThe = (loai: Exclude<LoaiBanThe, 'cay'>, x: number, z: number): string => `sinh:${loai}:${r10(x)}_${r10(z)}`;
export const maCay = (cot: number, hang: number): string => `sinh:cay:${cot}_${hang}`;
export const laMaSinh = (id: string): boolean => /^sinh:[a-z-]+:-?\d+_-?\d+$/.test(id);
export const loaiCuaMa = (id: string): LoaiBanThe | null => { const l = id.split(':')[1] as LoaiBanThe; return laMaSinh(id) && LOAI_BAN_THE.includes(l) ? l : null; };

type DuongVen = { rong: number; viaHe?: number; diem: Array<[number, number]>; cotDoc?: CotDoc | null; mat?: string };
export interface DenVen { x: number; z: number; huong: number; ts: ReturnType<typeof thongSoDenDuong>; tam: { x: number; z: number } }

/**
 * VỊ TRÍ đèn đường + cột điện ven đường - MỘT nguồn cho trò chơi (`dungVenDuong`) và studio. Cột dọc tuyến studio đặt (`cotDoc`)
 * THAY cách tự đặt theo vỉa hè của tuyến đó; tự đặt: đèn mỗi 32 m so le (lọc `hopLe` - ngã ba / tư), cột điện mỗi 45 m. THUẦN.
 */
export const viTriVenDuong = (ds: readonly DuongVen[], hopLe?: (x: number, z: number, tx: number, tz: number) => boolean): { den: DenVen[]; cot: Array<{ x: number; z: number; huong: number }> } => {
  const den: DenVen[] = [];
  const cot: Array<{ x: number; z: number; huong: number }> = [];
  for (const d of ds) {
    if (d.cotDoc) {
      const ts = thongSoDenDuong(d.rong);
      for (const t of tuyenCotDoc(d.diem, d.cotDoc)) {
        if (d.cotDoc.kieu === 'den') {
          for (const p0 of datDoc(t.diem, d.cotDoc.cach, d.rong / 2 + 0.6, t.soLe)) { const huong = huongCanRaDuong(p0.huong); den.push({ x: p0.x, z: p0.z, huong, ts, tam: tamVungSang(p0.x, p0.z, huong, ts.can) }); }
        } else for (const p of datDoc(t.diem, d.cotDoc.cach, d.rong / 2 + (d.viaHe ?? 0) + 0.6, t.soLe)) cot.push(p);
      }
      continue;
    }
    if (!d.viaHe) continue;
    const ts = thongSoDenDuong(d.rong);
    for (const p0 of datDoc(d.diem, 32, d.rong / 2 + 0.6, true)) {
      const huong = huongCanRaDuong(p0.huong);
      const tam = tamVungSang(p0.x, p0.z, huong, ts.can);
      if (hopLe && !hopLe(p0.x, p0.z, tam.x, tam.z)) continue;
      den.push({ x: p0.x, z: p0.z, huong, ts, tam });
    }
    for (const p of datDoc(d.diem, 45, d.rong / 2 + d.viaHe - 0.3)) cot.push(p);
  }
  return { den, cot };
};

/**
 * ĐƯỜNG ĐÃ CHUẨN BỊ như trò chơi (`chuanBiTheGioi`): "Đường lên Núi Cấm" = đường ngắn nhất từ đường tỉnh lên Chùa Vạn Linh (rộng gấp
 * đôi, không vỉa hè) + vỉa hè mặc định theo cấp. MỘT nguồn cho trò chơi và studio - lệch là đèn / thùng rác lệch chỗ. THUẦN.
 */
export const duongNhuTroChoi = <T extends DuongRong>(dsTho: T[], poi: ReadonlyArray<{ ten: string; x: number; z: number }>): T[] => {
  const chua = poi.find((q) => q.ten === 'Chùa Vạn Linh');
  return chuanBiDuong(dsTho, new Set(chua ? tuyenNganNhat(dsTho, (q) => q.cap === 'secondary', chua) : []));
};

/** Bản thể ảo dọc đường (đèn, cột điện, thùng rác, biển thi công) từ đường ĐÃ chuẩn bị (`chuanBiDuong`) - cùng đầu vào trò chơi. THUẦN. */
export const banTheVenDuong = (ds: readonly DuongVen[], hopLe?: (x: number, z: number, tx: number, tz: number) => boolean): BanThe[] => {
  const ra: BanThe[] = [];
  const { den, cot } = viTriVenDuong(ds, hopLe);
  for (const d of den) ra.push({ id: maBanThe('den-duong', d.x, d.z), loai: 'den-duong', x: d.x, z: d.z, huong: d.huong });
  for (const c of cot) ra.push({ id: maBanThe('cot-dien', c.x, c.z), loai: 'cot-dien', x: c.x, z: c.z, huong: c.huong });
  for (const t of datThungRac(ds)) ra.push({ id: maBanThe('thung-rac', t.x, t.z), loai: 'thung-rac', x: t.x, z: t.z, huong: t.huong });
  for (const d of ds) if (d.mat === 'thi-cong') for (const b of bienThiCong(d.diem, d.rong)) ra.push({ id: maBanThe('bien-thi-cong', b.x, b.z), loai: 'bien-thi-cong', x: b.x, z: b.z, huong: b.huong });
  return boTrung(ra);
};

/** Cây tự sinh toàn lưới (cùng `sinhCay` trò chơi), mã theo ô lưới. THUẦN. */
export const banTheCay = (v: DauVaoCay): BanThe[] => {
  const { d } = v;
  return sinhCay(v, 0, 0, d.cot, d.hang).map((c) => {
    const cot = Math.floor((c.x - d.x0) / d.buoc); const hang = Math.floor((c.z - d.z0) / d.buoc);
    return { id: maCay(cot, hang), loai: 'cay' as const, x: c.x, z: c.z, huong: c.xoay, phu: c.loai satisfies LoaiCay, co: c.tiLe };
  });
};

/** Hai bản trùng mã (đường chồng nhau đặt đúng cùng chỗ) - giữ bản đầu, trò chơi cũng chỉ áp sửa một lần cho mã đó. */
const boTrung = (ds: BanThe[]): BanThe[] => { const da = new Set<string>(); return ds.filter((b) => (da.has(b.id) ? false : (da.add(b.id), true))); };

// ---- Cụ thể hóa (patch). `SuaSinh` + `docSuaSinh` ở `the-gioi-patch.ts` (gói patch không kéo theo các bộ sinh).
export type { SuaSinh };
export type ThaoTacSuaSinh = Extract<ThaoTac, { loai: 'sua-sinh' }>;

/** Áp ẩn / sửa lên danh sách bản thể (bản ẩn bỏ ra, bản sửa dời / xoay / co). Không đổi mảng gốc. THUẦN - trò chơi ST10g + studio. */
export const apBanThe = (ds: readonly BanThe[], an: ReadonlySet<string>, sua: ReadonlyMap<string, SuaSinh>): Array<BanThe & { daSua?: true }> => {
  const ra: Array<BanThe & { daSua?: true }> = [];
  for (const b of ds) {
    if (an.has(b.id)) continue;
    const s = sua.get(b.id);
    ra.push(s ? { ...b, x: b.x + (s.dx ?? 0), z: b.z + (s.dz ?? 0), huong: b.huong + (s.xoay ?? 0), co: (b.co ?? 1) * (s.co ?? 1), daSua: true } : b);
  }
  return ra;
};

/** Mã sinh trong patch (ẩn / sửa) KHÔNG còn bản thể nào khớp - dữ liệu nguồn đã đổi. Chỉ xét loại đã liệt kê (`loaiDaCo`). THUẦN. */
export const khongKhop = (ds: readonly ThaoTac[], banThe: readonly BanThe[], loaiDaCo: ReadonlySet<LoaiBanThe>): string[] => {
  const co = new Set(banThe.map((b) => b.id));
  const ra = new Set<string>();
  for (const t of ds) if ((t.loai === 'an' || t.loai === 'sua-sinh') && laMaSinh(t.id)) { const l = loaiCuaMa(t.id); if (l && loaiDaCo.has(l) && !co.has(t.id)) ra.add(t.id); }
  return [...ra];
};

/** Studio: CỤ THỂ HÓA bản `b` (gộp vào sửa cũ cùng mã; về mặc định hết thì bỏ thao tác). Trả danh sách thao tác MỚI. THUẦN. */
export const cuTheHoa = (ds: readonly ThaoTac[], b: Pick<BanThe, 'id' | 'x' | 'z'>, gt: SuaSinh): ThaoTac[] => {
  const cu = ds.find((t): t is ThaoTacSuaSinh => t.loai === 'sua-sinh' && t.id === b.id);
  const moi = docSuaSinh({ ...cu?.gt, ...gt });
  const con = ds.filter((t) => !(t.loai === 'sua-sinh' && t.id === b.id));
  return moi ? [...con, { loai: 'sua-sinh', id: b.id, x: Math.round(b.x * 10) / 10, z: Math.round(b.z * 10) / 10, gt: moi }] : con;
};
/** Studio: ẩn bản (giữ sửa cũ - hiện lại thì về đúng chỗ đã sửa). */
export const anBanThe = (ds: readonly ThaoTac[], id: string): ThaoTac[] => (ds.some((t) => t.loai === 'an' && t.id === id) ? [...ds] : [...ds, { loai: 'an', id }]);
export const hienBanThe = (ds: readonly ThaoTac[], id: string): ThaoTac[] => ds.filter((t) => !(t.loai === 'an' && t.id === id));
/** Về nguyên bản sinh: bỏ cả ẩn lẫn sửa của mã. */
export const khoiPhucBanThe = (ds: readonly ThaoTac[], id: string): ThaoTac[] => ds.filter((t) => !((t.loai === 'an' || t.loai === 'sua-sinh') && t.id === id));

/** Đếm theo loại (bảng Lớp). */
export const demTheoLoai = (ds: readonly BanThe[]): Record<LoaiBanThe, number> => {
  const ra = Object.fromEntries(LOAI_BAN_THE.map((l) => [l, 0])) as Record<LoaiBanThe, number>;
  for (const b of ds) ra[b.loai] += 1;
  return ra;
};
