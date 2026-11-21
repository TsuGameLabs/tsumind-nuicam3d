/**
 * ST3 (12/11/2026): STUDIO DỰNG 3D ĐÚNG NHƯ TRÒ CHƠI + ĐẶT CHỒNG - phần THUẦN (không three.js / DOM).
 *
 * 1. `BANG_DUNG_3D`: mỗi kiểu thao tác patch (`ThaoTac['loai']`) ứng với bộ dựng 3D NÀO của trò chơi mà studio gọi lại (cùng hàm,
 *    cùng tệp), hoặc ghi rõ "chỉ dữ liệu" (không có hình riêng - áp vào đối tượng khác / chỉ là liên kết). Kiểu `Record` bắt tsc đòi
 *    đủ mọi kiểu; vitest đọc tệp nguồn kiểm hàm còn tồn tại (đổi tên bộ dựng mà quên bảng = đỏ).
 * 2. `hoNuocTuPatch`: danh sách "hồ" của lớp nước y như `chuanBiTheGioi` (src/the-gioi/dung-the-gioi.ts) - hồ OSM với mực nước
 *    studio sửa, vùng "Mặt nước" khoanh mới, sông / kênh vẽ mới (`songThanhHo`). Studio khoét lòng + dựng mặt nước từ đây.
 * 3. Đặt chồng: tia thẳng đứng trúng ĐỈNH BAO (AABB) của mô hình bên dưới (kế hoạch 11/11 mục 4 "Va chạm") - `hopTheGioi`,
 *    `yXepChong`.
 */
import type { ThaoTac } from './the-gioi-patch';
import { songThanhHo } from './ha-tang-tuyen';
import { lonNhat, nhoNhat } from './mang';
import type { Ho } from './nuoc';

export type LoaiThaoTac = ThaoTac['loai'];

/** `tro-choi` = studio dựng bằng đúng hàm của trò chơi; `chi-du-lieu` = không có hình riêng (ghi `ghiChu` vì sao). */
export interface MucDung3d {
  kieu: 'tro-choi' | 'chi-du-lieu';
  /** Đường dẫn tệp (từ gốc repo) + tên hàm dựng - vitest kiểm `export const <ham>` còn trong tệp. */
  boDung: Array<{ tep: string; ham: string }>;
  /** Phần trò chơi có mà studio CHƯA dựng (nói thẳng, không giấu). */
  thieu?: string;
  ghiChu: string;
}

const T = (tep: string, ham: string) => ({ tep, ham });
const DUONG = T('src/the-gioi/duong-nha.ts', 'dungDuong');
const NHA = T('src/the-gioi/duong-nha.ts', 'dungNha');
const DAT = T('src/loi/the-gioi-patch.ts', 'apSuaDat');
const DIA_HINH = T('src/the-gioi/canh.ts', 'dungDiaHinh');

export const BANG_DUNG_3D: Readonly<Record<LoaiThaoTac, MucDung3d>> = {
  an: { kieu: 'chi-du-lieu', boDung: [], ghiChu: 'Ẩn đối tượng khác (đường / nhà / mô hình / biển) - các bộ dựng tương ứng bỏ qua mã bị ẩn.' },
  'sua-sinh': {
    kieu: 'tro-choi', boDung: [T('src/loi/tai-nguyen-sinh.ts', 'viTriVenDuong'), T('src/loi/tai-nguyen-sinh.ts', 'apBanThe')],
    thieu: 'mô hình thật của bản thể (đèn, cột, thùng, cây) ở chỗ mới là phần trò chơi ST10g - studio vẽ điểm đánh dấu theo loại',
    ghiChu: 'Cụ thể hóa bản thể sinh từ mã (ST10): vị trí tính lại bằng chính hàm trò chơi, áp dời / xoay / co.',
  },
  'sua-nha': { kieu: 'tro-choi', boDung: [NHA], ghiChu: 'Chiều cao nhà OSM - dựng lại lưới nhà.' },
  'sua-duong': {
    kieu: 'tro-choi', boDung: [DUONG, T('src/loi/dai-phan-cach.ts', 'dungDaiPhanCach')],
    thieu: 'cột đèn / cột điện dọc tuyến (`cotDoc`) và vạch kẻ / gạch vỉa hè tùy chỉnh chỉ hiện trong trò chơi (bảng thuộc tính ghi giá trị)',
    ghiChu: 'Bề rộng, mặt đường, dải phân cách.',
  },
  them: { kieu: 'tro-choi', boDung: [T('src/tai-nguyen/quan-ly.ts', 'banSaoMau')], ghiChu: 'Mô hình thư viện - cùng mẫu, cùng tỉ lệ thư viện; >= 40 bản thì InstancedMesh như trò chơi.' },
  'do-cao': { kieu: 'tro-choi', boDung: [DAT, DIA_HINH], ghiChu: 'Lưới độ cao + dựng lại địa hình.' },
  vung: { kieu: 'tro-choi', boDung: [T('src/the-gioi/vung.ts', 'dungVung'), T('src/the-gioi/canh.ts', 'dungMatNuoc')], thieu: 'khóm lúa trên ruộng (lớp lúa toàn xã của trò chơi) - studio hiện mặt nước ruộng', ghiChu: 'Ruộng (mặt nước ruộng), bãi đỗ, vườn cây, khu dân cư, hàng rào, khu cấm; "Mặt nước" vào lớp nước.' },
  rai: { kieu: 'tro-choi', boDung: [T('src/the-gioi/rai.ts', 'dungLopRai')], ghiChu: 'Rải mô hình tất định theo hạt.' },
  'ha-tang': { kieu: 'tro-choi', boDung: [T('src/the-gioi/ha-tang-tuyen.ts', 'dungLopHaTang'), T('src/loi/ha-tang-tuyen.ts', 'songThanhHo'), T('src/the-gioi/canh.ts', 'dungMatNuoc')], ghiChu: 'Cầu, cống, bờ, mương, rãnh, dây điện, mốc, pin; sông / kênh -> lớp nước (khoét lòng khi đủ rộng).' },
  'hu-hong': { kieu: 'tro-choi', boDung: [T('src/loi/hu-hong.ts', 'luoiHuHong')], ghiChu: 'Ổ gà / ổ voi / sụt lún / sạt lở - miếng lõm màu theo nền.' },
  'sua-ho': { kieu: 'tro-choi', boDung: [T('src/loi/nuoc.ts', 'khoetLongHo'), T('src/the-gioi/canh.ts', 'dungMatNuoc')], ghiChu: 'Mực nước hồ OSM - mặt nước + lòng khoét.' },
  'net-co': { kieu: 'tro-choi', boDung: [DAT, DIA_HINH], ghiChu: 'Nét cọ địa hình.' },
  'san-nen': { kieu: 'tro-choi', boDung: [DAT, DIA_HINH], ghiChu: 'San nền theo đa giác.' },
  'luoi-cao': { kieu: 'tro-choi', boDung: [DAT, DIA_HINH], ghiChu: 'Lưới cao độ nhập.' },
  'son-dat': { kieu: 'tro-choi', boDung: [T('src/the-gioi/son-dat.ts', 'dungLopSonDat')], ghiChu: 'Lớp vật liệu mặt đất.' },
  'cong-trinh-ts': { kieu: 'tro-choi', boDung: [T('src/the-gioi/cong-trinh-ts.ts', 'dungLopCongTrinhTs')], ghiChu: 'Công trình tham số.' },
  'them-duong': { kieu: 'tro-choi', boDung: [DUONG, T('src/loi/dai-phan-cach.ts', 'dungDaiPhanCach')], thieu: 'như `sua-duong`', ghiChu: 'Đường vẽ mới - dựng y như đường OSM.' },
  'them-nha': { kieu: 'tro-choi', boDung: [NHA], ghiChu: 'Nhà vẽ mới.' },
  'chen-dinh': { kieu: 'tro-choi', boDung: [DUONG], ghiChu: 'Chèn đỉnh vào đường sinh (nút giao) - dựng lại đường.' },
  'bien-bao': { kieu: 'tro-choi', boDung: [T('src/the-gioi/bien-bao.ts', 'dungBienBao')], ghiChu: 'Cột + mặt biển vẽ canvas.' },
  'cong-trinh': { kieu: 'tro-choi', boDung: [T('src/studio/khuon-vien.ts', 'taoKhuonVien'), T('src/the-gioi/cong-trinh.ts', 'dungCongTrinh')], ghiChu: 'Khuôn viên công trình công cộng (bộ phận dời / ẩn / đổi màu).' },
  'mat-bang': {
    kieu: 'tro-choi', boDung: [T('src/loi/mat-bang.ts', 'luoiMatBang')],
    thieu: 'vân thủ tục theo vật liệu (nhựa có vá, vệt bánh xe, mép mòn) + va chạm mặt là phần trò chơi (ST4g XONG 18/11) - studio tô màu vật liệu',
    ghiChu: 'Mặt bằng: lưới phủ địa hình (hoặc mặt phẳng có độ dốc thóat nước) + bó vỉa - cùng hàm thuần trò chơi ST4g dùng.',
  },
  'vach-ke': { kieu: 'tro-choi', boDung: [T('src/loi/vach-ke-mat.ts', 'gopVachTheoO'), T('src/loi/mat-bang.ts', 'caoCoMatBang')], ghiChu: 'Vạch kẻ đặt tự do: một lưới decal mỗi ô 256 m, nằm trên mặt bằng nếu có.' },
  'cau-thang': {
    kieu: 'tro-choi', boDung: [T('src/loi/cau-thang.ts', 'luoiCauThang')],
    thieu: 'vân vật liệu là phần trò chơi - studio tô màu vật liệu (va chạm bậc / lan can: ST5g XONG 21/11, `src/the-gioi/ket-cau.ts`)',
    ghiChu: 'Cầu thang theo tuyến: bậc / chiếu nghỉ / ô đệm góc + lan can - cùng hàm thuần trò chơi ST5g dùng.',
  },
  'nen-mong': {
    kieu: 'tro-choi', boDung: [T('src/loi/nen-mong.ts', 'luoiNenMong')],
    thieu: 'không (va chạm sàn `soTgSan` + cột `hop` và mặt đi `caoCoNenMong`: ST5g XONG 21/11, `src/the-gioi/ket-cau.ts`)',
    ghiChu: 'Nền móng: sàn phẳng trên điểm đất cao nhất, tường bao / cột chống xuống đất dốc, ván có khe.',
  },
  'co-rai': {
    kieu: 'tro-choi', boDung: [T('src/loi/co-rai.ts', 'gopCoTheoO'), T('src/loi/co-rai.ts', 'taoCamTai')],
    thieu: 'studio né theo HÌNH VẼ; gió lắc ngọn + ô cấm hỏi thêm vật lý (`vl.camTai`) là phần trò chơi (ST5g XONG 21/11)',
    ghiChu: 'Thảm cỏ rải bằng cọ: điểm tất định trên lưới thế giới, một InstancedMesh mỗi ô 256 m mỗi dạng cỏ.',
  },
  'gan-toa': { kieu: 'chi-du-lieu', boDung: [], ghiChu: 'Liên kết địa danh / đơn vị <-> tòa nhà; trò chơi chỉ tô sáng tòa khi tới gần, studio hiện ở bảng Gắn tòa.' },
};

type Vung = Extract<ThaoTac, { loai: 'vung' }>;
type HaTang = Extract<ThaoTac, { loai: 'ha-tang' }>;

/** Diện tích đa giác (m2, công thức dây giày) - cùng cách tính với `chuanBiTheGioi`. */
const dienTich = (v: ReadonlyArray<[number, number]>): number => {
  let s = 0;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i += 1) s += (v[j][0] + v[i][0]) * (v[j][1] - v[i][1]);
  return Math.abs(s) / 2;
};

/** Các thao tác ẢNH HƯỞNG lớp nước - đổi khóa này mới phải khoét lại lòng hồ + dựng lại mặt nước. */
export const khoaNuoc = (ds: readonly ThaoTac[]): string => JSON.stringify(ds.filter((t) =>
  t.loai === 'sua-ho' || (t.loai === 'vung' && t.kieu === 'mat-nuoc') || (t.loai === 'ha-tang' && t.kieu === 'song')));

/**
 * Hồ của lớp nước sau khi áp patch - CÙNG luật với trò chơi: hồ OSM lấy mực studio sửa (`sua-ho`, mã `ho:<osm>`); vùng mặt nước
 * >= 2 ha lấy bờ THẤP nhất - 0,2 m (lòng được khoét), nhỏ hơn lấy bờ CAO nhất + 5 cm; sông / kênh chia đoạn ~60 m (`songThanhHo`).
 * `caoTai` = độ cao địa hình SAU các phép sửa đất, TRƯỚC khi khoét.
 */
export const hoNuocTuPatch = (hoOsm: readonly Ho[], ds: readonly ThaoTac[], caoTai: (x: number, z: number) => number): Ho[] => {
  const suaHo = new Map<string, number>();
  const vung: Vung[] = []; const song: HaTang[] = [];
  for (const t of ds) {
    if (t.loai === 'sua-ho') suaHo.set(t.id, t.muc);
    else if (t.loai === 'vung' && t.kieu === 'mat-nuoc' && t.vong.length >= 3) vung.push(t);
    else if (t.loai === 'ha-tang' && t.kieu === 'song' && t.diem.length >= 2) song.push(t);
  }
  const ra: Ho[] = hoOsm.map((h) => (suaHo.has(`ho:${h.osm}`) ? { ...h, muc: suaHo.get(`ho:${h.osm}`)! } : h));
  for (const v of vung) {
    const cs = v.vong.map(([x, z]) => caoTai(x, z));
    const dt = dienTich(v.vong);
    const tam: [number, number] = [v.vong.reduce((a, q) => a + q[0], 0) / v.vong.length, v.vong.reduce((a, q) => a + q[1], 0) / v.vong.length];
    ra.push({ osm: -1, ten: null, dienTich: dt, muc: v.muc ?? (dt >= 20000 ? nhoNhat(cs) - 0.2 : lonNhat(cs) + 0.05), tam, vong: v.vong });
  }
  for (const t of song) for (const h of songThanhHo(t.diem, t.rong ?? 20, caoTai, t.muc, t.id)) ra.push(h);
  return ra;
};

// ---------------------------------------------------------------- đặt chồng

/** Hộp bao: [minX, minY, minZ, maxX, maxY, maxZ]. */
export type Hop = readonly [number, number, number, number, number, number];

/**
 * Hộp bao THẾ GIỚI của một bản đặt: hộp CỤC BỘ của mẫu (cỡ 1) -> co `k`, xoay `xoay` quanh trục đứng, dời tới (x, y, z).
 * Cùng phép biến đổi với `veThem` (position, rotation.y, scale đều).
 */
export const hopTheGioi = (hop: Hop, x: number, y: number, z: number, xoay: number, k: number): Hop => {
  const c = Math.cos(xoay); const s = Math.sin(xoay);
  let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
  for (const px of [hop[0], hop[3]]) for (const pz of [hop[2], hop[5]]) {
    // Xoay quanh Y của three.js: x' = x cos + z sin, z' = -x sin + z cos.
    const wx = (px * c + pz * s) * k; const wz = (-px * s + pz * c) * k;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx; if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  }
  return [x + x0, y + hop[1] * k, z + z0, x + x1, y + hop[4] * k, z + z1];
};

export type CheDoDat = 'xep-chong' | 'bam-dat';
export const NHAN_CHE_DO_DAT: Record<CheDoDat, string> = { 'xep-chong': 'Xếp chồng (lên đỉnh mô hình bên dưới)', 'bam-dat': 'Bám mặt đất' };
export const laCheDoDat = (v: unknown): v is CheDoDat => v === 'xep-chong' || v === 'bam-dat';

/**
 * Độ cao đặt mô hình MỚI tại (x, z): đỉnh cao nhất trong các hộp `duoi` mà chân mô hình mới (nửa rộng `rx`, `rz` - đã co 15% để
 * hai vật chỉ chạm mép không bị tính là chồng) chồng lên. Không chồng lên hộp nào hoặc đỉnh không cao hơn mặt đất -> `undefined`
 * (bám mặt đất như cũ, không lưu `y`). Hộp hoàn toàn dưới đất (đã chôn) bị bỏ qua.
 */
export const yXepChong = (x: number, z: number, caoDat: number, duoi: readonly Hop[], rx = 0, rz = 0): number | undefined => {
  const ax = Math.max(0, rx) * 0.85; const az = Math.max(0, rz) * 0.85;
  let y = caoDat;
  for (const h of duoi) {
    if (x + ax < h[0] || x - ax > h[3] || z + az < h[2] || z - az > h[5]) continue;
    if (h[4] > y) y = h[4];
  }
  return y > caoDat + 0.01 ? Math.round(y * 100) / 100 : undefined;
};
