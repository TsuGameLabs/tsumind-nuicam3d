/**
 * ĐỒ THỊ ĐƯỜNG + TÌM TUYẾN CHO XE DỊCH VỤ (NPC2, 18/11/2026) - LÕI THUẦN, không three.js / DOM.
 *
 * Xe dịch vụ (thợ điện, công nhân, CSGT, Công an xã) KHÔNG được đi tắt qua ruộng / sân nhà như `tim-duong.ts` (A* trên lưới cho
 * người đi bộ): nó phải chạy TRÊN LÒNG ĐƯỜNG, ĐÚNG LÀN PHẢI, không ngược chiều. Nên ở đây là một đồ thị của chính các tuyến
 * đường OSM:
 *   - ĐỈNH = đỉnh gấp khúc của tuyến, gộp theo lưới `GOM_DINH` m (hai tuyến chạm nhau ở ngã ba có đỉnh trùng nhau tới vài cm).
 *   - CẠNH = một đoạn giữa hai đỉnh liền nhau của cùng một tuyến; đường một chiều (`motChieu`) chỉ có cạnh xuôi.
 *   - A* với hàm chặn dưới = khoảng cách thẳng (có thật, không bao giờ ước cao hơn) nên tuyến trả về là NGẮN NHẤT theo mét đường.
 * Tuyến trả về là danh sách điểm TRÊN TIM đường kèm bề rộng từng đoạn; `lanPhai` dịch nó sang làn phải (dịch theo pháp tuyến,
 * nối ở đỉnh bằng pháp tuyến trung bình nên không gãy góc).
 */
import { lechLan } from './giao-thong';
import { kcToiRanh, trongXa, type RanhGioi } from './ranh-gioi';

/** Một tuyến đường đủ dùng cho đồ thị (lấy từ `dlDuong.duong`). */
export interface TuyenDuongDT { diem: ReadonlyArray<readonly [number, number]>; rong: number; cap?: string; ten?: string | null; motChieu?: boolean }

/** Gộp đỉnh theo lưới (m): đỉnh của hai tuyến cách nhau dưới mức này là CÙNG một ngã. */
export const GOM_DINH = 2;
/** Cạnh dài hơn mức này bị chia nhỏ khi dựng đồ thị - xe cần điểm bám dày để bẻ lái mượt. */
export const CHIA_CANH = 25;

export interface DoThiDuong {
  /** Tọa độ từng đỉnh (x, z) - chỉ số là mã đỉnh. */
  dinh: Float64Array;
  soDinh: number;
  /** Cạnh đi ra từ mỗi đỉnh: `canh[i]` = [{ den, dai, rong, tuyen }]. */
  canh: Array<Array<{ den: number; dai: number; rong: number; tuyen: number }>>;
}

const khoa = (x: number, z: number): string => `${Math.round(x / GOM_DINH)}|${Math.round(z / GOM_DINH)}`;

/**
 * Dựng đồ thị từ danh sách tuyến. Đoạn dài hơn `CHIA_CANH` m được chia đều thành các cạnh con (đỉnh phụ nằm giữa đoạn) để tuyến
 * A* có điểm bám dày. THUẦN (không đọc gì ngoài `ds`).
 */
export const dungDoThiDuong = (ds: ReadonlyArray<TuyenDuongDT>): DoThiDuong => {
  const xs: number[] = [];
  const zs: number[] = [];
  const bang = new Map<string, number>();
  const canh: DoThiDuong['canh'] = [];
  const them = (x: number, z: number): number => {
    const k = khoa(x, z);
    const co = bang.get(k);
    if (co !== undefined) return co;
    const i = xs.length;
    xs.push(x); zs.push(z); canh.push([]);
    bang.set(k, i);
    return i;
  };
  const noi = (a: number, b: number, rong: number, tuyen: number, motChieu: boolean) => {
    if (a === b) return;
    const dai = Math.hypot(xs[b] - xs[a], zs[b] - zs[a]);
    if (dai <= 0) return;
    canh[a].push({ den: b, dai, rong, tuyen });
    if (!motChieu) canh[b].push({ den: a, dai, rong, tuyen });
  };
  ds.forEach((d, tuyen) => {
    const mc = d.motChieu === true;
    for (let i = 1; i < d.diem.length; i += 1) {
      const [ax, az] = d.diem[i - 1];
      const [bx, bz] = d.diem[i];
      const dai = Math.hypot(bx - ax, bz - az);
      const so = Math.max(1, Math.ceil(dai / CHIA_CANH));
      let truoc = them(ax, az);
      for (let k = 1; k <= so; k += 1) {
        const u = k / so;
        const nut = them(ax + (bx - ax) * u, az + (bz - az) * u);
        noi(truoc, nut, d.rong, tuyen, mc);
        truoc = nut;
      }
    }
  });
  return { dinh: Float64Array.from(xs.flatMap((x, i) => [x, zs[i]])), soDinh: xs.length, canh };
};

/** Đỉnh gần (x, z) nhất trong bán kính `tam` m; không có thì `-1`. THUẦN. */
export const dinhGan = (dt: DoThiDuong, x: number, z: number, tam = 120): number => {
  let chon = -1;
  let min = tam * tam;
  for (let i = 0; i < dt.soDinh; i += 1) {
    const dx = dt.dinh[i * 2] - x;
    const dz = dt.dinh[i * 2 + 1] - z;
    const d = dx * dx + dz * dz;
    if (d < min) { min = d; chon = i; }
  }
  return chon;
};

export interface DoanTuyen { x: number; z: number; rong: number; tuyen: number }

/**
 * A* trên đồ thị: tuyến ngắn nhất theo mét ĐƯỜNG từ đỉnh `tu` tới đỉnh `den`. Trả danh sách điểm (gồm cả hai đầu) kèm bề rộng
 * đoạn ĐI TỚI điểm đó (điểm đầu lấy bề rộng của đoạn đầu tiên); không tới được thì `null`. THUẦN.
 */
export const timTuyenDuong = (dt: DoThiDuong, tu: number, den: number): DoanTuyen[] | null => {
  if (tu < 0 || den < 0 || tu >= dt.soDinh || den >= dt.soDinh) return null;
  if (tu === den) return [{ x: dt.dinh[tu * 2], z: dt.dinh[tu * 2 + 1], rong: 0, tuyen: -1 }];
  const g = new Float64Array(dt.soDinh).fill(Infinity);
  const cha = new Int32Array(dt.soDinh).fill(-1);
  const chaRong = new Float64Array(dt.soDinh);
  const chaTuyen = new Int32Array(dt.soDinh).fill(-1);
  const xong = new Uint8Array(dt.soDinh);
  const [dx, dz] = [dt.dinh[den * 2], dt.dinh[den * 2 + 1]];
  const uoc = (i: number): number => Math.hypot(dt.dinh[i * 2] - dx, dt.dinh[i * 2 + 1] - dz);
  // Hàng đợi ưu tiên đơn giản (mảng + lấy nhỏ nhất): đồ thị đường của một xã chỉ vài nghìn đỉnh.
  const mo: number[] = [tu];
  g[tu] = 0;
  while (mo.length) {
    let k = 0;
    for (let i = 1; i < mo.length; i += 1) if (g[mo[i]] + uoc(mo[i]) < g[mo[k]] + uoc(mo[k])) k = i;
    const i = mo.splice(k, 1)[0];
    if (i === den) break;
    if (xong[i]) continue;
    xong[i] = 1;
    for (const c of dt.canh[i]) {
      if (xong[c.den]) continue;
      const moi = g[i] + c.dai;
      if (moi >= g[c.den]) continue;
      g[c.den] = moi; cha[c.den] = i; chaRong[c.den] = c.rong; chaTuyen[c.den] = c.tuyen;
      mo.push(c.den);
    }
  }
  if (!Number.isFinite(g[den])) return null;
  const ra: DoanTuyen[] = [];
  for (let i = den; i !== -1; i = cha[i]) ra.push({ x: dt.dinh[i * 2], z: dt.dinh[i * 2 + 1], rong: chaRong[i], tuyen: chaTuyen[i] });
  ra.reverse();
  if (ra.length > 1) { ra[0].rong = ra[1].rong; ra[0].tuyen = ra[1].tuyen; }
  return ra;
};

/**
 * Dịch tuyến sang LÀN PHẢI theo chiều đi (Việt Nam đi bên phải): mỗi điểm dời theo pháp tuyến phải, ở đỉnh dùng pháp tuyến TRUNG
 * BÌNH của hai đoạn nên đường gấp khúc không bị gãy. Lệch lấy từ `lechLan` (cùng nguồn với xe tự động). THUẦN.
 */
export const lanPhai = (tuyen: ReadonlyArray<DoanTuyen>): DoanTuyen[] => {
  const n = tuyen.length;
  if (n === 0) return [];
  if (n === 1) return [{ ...tuyen[0] }];
  const phai = (i: number): [number, number] => {
    const a = tuyen[i];
    const b = tuyen[i + 1];
    const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    // Chiều đi (fx, fz); bên PHẢI của chiều đi trong hệ (x sang phải, z vào màn) là (-fz, fx).
    return [-(b.z - a.z) / d, (b.x - a.x) / d];
  };
  const ra: DoanTuyen[] = [];
  for (let i = 0; i < n; i += 1) {
    const t = tuyen[i];
    const p1 = i > 0 ? phai(i - 1) : phai(0);
    const p2 = i < n - 1 ? phai(i) : phai(n - 2);
    let [px, pz] = [p1[0] + p2[0], p1[1] + p2[1]];
    const l = Math.hypot(px, pz);
    if (l < 1e-6) { [px, pz] = p2; } else { px /= l; pz /= l; }
    const e = lechLan(t.rong, false);
    ra.push({ ...t, x: t.x + px * e, z: t.z + pz * e });
  }
  return ra;
};

/** Dài tuyến (m). THUẦN. */
export const daiTuyenXe = (tuyen: ReadonlyArray<DoanTuyen>): number => {
  let d = 0;
  for (let i = 1; i < tuyen.length; i += 1) d += Math.hypot(tuyen[i].x - tuyen[i - 1].x, tuyen[i].z - tuyen[i - 1].z);
  return d;
};

/**
 * ĐIỂM VÀO XÃ của xe dịch vụ: đỉnh đồ thị NGOÀI xã (hoặc sát mép trong `SAT_MEP` m) gần `x, z` nhất - xe xuất hiện ở đó rồi chạy
 * vào, không "mọc" ra giữa xã. Không có đỉnh nào ngoài xã (đồ thị chỉ trong xã) thì lấy đỉnh sát ranh nhất. THUẦN.
 */
export const SAT_MEP = 25;
export const diemVaoXa = (dt: DoThiDuong, ranh: RanhGioi, x: number, z: number): number => {
  let chon = -1;
  let min = Infinity;
  let duPhong = -1;
  let minRanh = Infinity;
  for (let i = 0; i < dt.soDinh; i += 1) {
    const [px, pz] = [dt.dinh[i * 2], dt.dinh[i * 2 + 1]];
    const kcRanh = kcToiRanh(ranh, px, pz);
    if (kcRanh < minRanh) { minRanh = kcRanh; duPhong = i; }
    if (trongXa(ranh, px, pz) && kcRanh > SAT_MEP) continue;
    const d = Math.hypot(px - x, pz - z);
    if (d < min) { min = d; chon = i; }
  }
  return chon === -1 ? duPhong : chon;
};

/**
 * VÒNG TUẦN TRA (NPC2): xe CSGT / Công an xã chạy đi rồi chạy về trên CÙNG tuyến nhưng mỗi chiều ở LÀN PHẢI của chiều đó - thành
 * một vòng kín, không bao giờ đi ngược chiều (khác `quangQuaLai` của xe thường: xe đó quay đầu tại chỗ). THUẦN.
 */
export const vongTuanTra = (tuyen: ReadonlyArray<DoanTuyen>): DoanTuyen[] => {
  if (tuyen.length < 2) return lanPhai(tuyen);
  const ve = [...tuyen].reverse();
  // Bề rộng của chiều về phải dịch một bậc: `rong` của một điểm là bề rộng đoạn ĐI TỚI nó.
  const veRong = ve.map((p, i) => ({ ...p, rong: ve[Math.min(ve.length - 1, i + 1)].rong, tuyen: ve[Math.min(ve.length - 1, i + 1)].tuyen }));
  return [...lanPhai(tuyen), ...lanPhai(veRong)];
};

/** `DoanTuyen[]` -> danh sách điểm cho `tuyen-duong.ts` (`diemTrenTuyen`). THUẦN. */
export const diemCuaTuyen = (tuyen: ReadonlyArray<DoanTuyen>): Array<[number, number]> => tuyen.map((p) => [p.x, p.z]);
