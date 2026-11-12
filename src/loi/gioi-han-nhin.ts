/**
 * GIỚI HẠN KHUNG NHÌN 3D của bản đồ nhúng - THUẦN (kế hoạch R1, 21/10/2026, yêu cầu R-C: "không còn thu nhỏ tới mất bản đồ hay kéo bản đồ
 * ra khỏi khung"). Không three.js: chỉ hình học camera phối cảnh nhìn xuống một mặt phẳng ngang qua tâm nhìn.
 *
 * Quy ước như `MapControls` / `Spherical` của three.js: camera ở `tâm + kc * (sin(phi) sin(az), cos(phi), sin(phi) cos(az))`, `phi` = góc
 * với phương thẳng đứng (0 = nhìn thẳng xuống), `az` = góc phương vị (0 = phía trên màn hình là Bắc, -z).
 *
 * VẾT NHÌN = hình chiếu xuống mặt đất của các tia qua bốn góc khung - lấy mép trên ở `V_TREN` (không phải 1): 7,5% trên cùng của khung được
 * phép nhìn ra ngoài vùng có địa hình (sương mù + nền trời che), nhờ vậy địa hình luôn phủ >= 90% khung (có dư cho sai số). Ba giới hạn:
 *   - `xaToiDa`     khoảng cách xa nhất (nhìn thẳng xuống) mà vết nhìn còn lọt hộp địa hình -> lăn / chụm dừng ở đây;
 *   - `nghiengToiDa` ở một khoảng cách: nghiêng thêm nữa thì vết nhìn tràn hộp (xa thì bớt nghiêng - khỏi thấy chân trời trống);
 *   - `kepTam`      tâm nhìn được phép (hộp co theo vết nhìn) -> kéo / quán tính / bay tới không đưa bản đồ ra khỏi khung.
 * Kế hoạch T1 (22/10/2026, người dùng: BỎ sương mù): không còn "cắt ở mép sương" - tia dưới mép `V_TREN` phải chạm đất TRONG hộp; tia
 * không chạm đất (chân trời) tính như rất xa (`XA_SUONG` lớn) -> chỉ được thấy chân trời / vùng ngoài trong dải trên cùng của khung.
 * Vết nhìn tỉ lệ thuận với `kc` (mọi khoảng cách cùng nhân), nên `xaToiDa` là một phép chia, không phải dò.
 */
export interface Hop { x0: number; z0: number; x1: number; z1: number }
export interface ThongSoMay {
  /** Góc mở DỌC của camera (rad). */
  fovDoc: number;
  /** Rộng / cao của khung. */
  tiLe: number;
}
/** Hộp bao vết nhìn, TƯƠNG ĐỐI với tâm nhìn (mét). */
export interface VetNhin { minX: number; maxX: number; minZ: number; maxZ: number }

/** Mép trên của vết nhìn theo tọa độ chuẩn hóa của khung (-1 dưới .. 1 trên): 7,5% khung trên cùng được phép ra ngoài địa hình. */
export const V_TREN = 0.85;
/** Hệ số "cản" khi kéo / phóng quá biên (như cuộn quá đầu danh sách trên điện thoại). */
export const HE_SO_CAN = 0.3;
/** Độ sâu nhìn quy ước cho tia chạm đất rất xa / chân trời (x kc) - đủ lớn để không bao giờ lọt hộp (T1: bỏ sương, không cắt). */
export const XA_SUONG = 1000;

const goc: Array<[number, number]> = [[-1, -1], [1, -1], [-1, V_TREN], [1, V_TREN]];

/** Vết nhìn ở khoảng cách `kc`, nghiêng `phi`, phương vị `az` -> `ra`. */
export const vetNhin = (kc: number, phi: number, az: number, ts: ThongSoMay, ra: VetNhin): void => {
  const tf = Math.tan(ts.fovDoc / 2);
  const c = Math.cos(phi); const s = Math.sin(phi);
  const H = kc * c; const D = kc * s;
  const ca = Math.cos(az); const sa = Math.sin(az);
  ra.minX = Infinity; ra.maxX = -Infinity; ra.minZ = Infinity; ra.maxZ = -Infinity;
  for (let i = 0; i < 4; i += 1) {
    const u = goc[i][0]; const v = goc[i][1];
    // Khung camera cục bộ (az = 0): camera ở (0, H, D) nhìn về tâm (0, 0, 0); tới f = (0, -c, -s), lên = (0, s, -c), phải = (1, 0, 0).
    const hx = u * tf * ts.tiLe; const hz = -s - v * tf * c; const dy = -c + v * tf * s;
    // `t` = độ sâu nhìn tới chỗ chạm đất (thành phần "tới" của hướng tia bằng 1); không chạm (chân trời) hoặc quá sâu -> cắt ở mép sương.
    const t = dy < -1e-9 ? Math.min(H / -dy, XA_SUONG * kc) : XA_SUONG * kc;
    const lx = t * hx;
    const lz = D + t * hz;
    // Quay quanh trục đứng một góc az (cùng chiều `applyAxisAngle(Y, az)` của three.js).
    const x = lx * ca + lz * sa; const z = -lx * sa + lz * ca;
    if (x < ra.minX) ra.minX = x; if (x > ra.maxX) ra.maxX = x;
    if (z < ra.minZ) ra.minZ = z; if (z > ra.maxZ) ra.maxZ = z;
  }
};

const tam: VetNhin = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 };

/** Tỉ số "vết nhìn ở kc = 1 so với hộp" (lớn nhất hai trục). */
const tiSoVet = (hop: Hop, phi: number, az: number, ts: ThongSoMay): number => {
  vetNhin(1, phi, az, ts, tam);
  return Math.max((tam.maxX - tam.minX) / Math.max(1e-6, hop.x1 - hop.x0), (tam.maxZ - tam.minZ) / Math.max(1e-6, hop.z1 - hop.z0));
};

/** Khoảng cách xa nhất ở độ nghiêng `phi` (mặc định nhìn thẳng xuống) để vết nhìn lọt hộp. */
export const xaToiDa = (hop: Hop, ts: ThongSoMay, az: number, phi = 0): number => 1 / tiSoVet(hop, phi, az, ts);

/** Độ nghiêng lớn nhất (<= `tran`) ở khoảng cách `kc` để vết nhìn lọt hộp (dò nhị phân - vết nhìn lớn dần theo độ nghiêng). */
export const nghiengToiDa = (hop: Hop, ts: ThongSoMay, kc: number, az: number, tran: number): number => {
  if (kc * tiSoVet(hop, tran, az, ts) <= 1) return tran;
  if (kc * tiSoVet(hop, 0, az, ts) > 1) return 0;
  let lo = 0; let hi = tran;
  for (let i = 0; i < 18; i += 1) {
    const m = (lo + hi) / 2;
    if (kc * tiSoVet(hop, m, az, ts) <= 1) lo = m; else hi = m;
  }
  return lo;
};

/** Khoảng tâm được phép trên MỘT trục; vết nhìn rộng hơn hộp -> chỉ một điểm (giữa). */
const kep1 = (p: number, a: number, b: number, vMin: number, vMax: number): number => {
  const lo = a - vMin; const hi = b - vMax;
  if (lo > hi) return (lo + hi) / 2;
  return p < lo ? lo : p > hi ? hi : p;
};

/** Tâm nhìn (x, z) kẹp vào vùng được phép ở trạng thái camera hiện tại -> `ra`. */
export const kepTam = (hop: Hop, ts: ThongSoMay, kc: number, phi: number, az: number, x: number, z: number, ra: { x: number; z: number }): void => {
  vetNhin(kc, phi, az, ts, tam);
  ra.x = kep1(x, hop.x0, hop.x1, tam.minX, tam.maxX);
  ra.z = kep1(z, hop.z0, hop.z1, tam.minZ, tam.maxZ);
};

/**
 * Dời có CẢN: đang ở `p` (vượt biên `p - kep(p)`), muốn dời `d` trên một trục. Phần dời ĐI RA XA biên chỉ được `HE_SO_CAN`; dời vào trong
 * thì nguyên. `bien` = tâm được phép sau khi dời (`kep(p + d)`).
 */
export const doiCoCan = (p: number, d: number, bienTruoc: number, bienSau: number): number => {
  const vuot0 = p - bienTruoc;
  const raw = p + d;
  const vuot1 = raw - bienSau;
  if (Math.abs(vuot1) <= Math.abs(vuot0) || Math.abs(vuot1) < 1e-9) return raw;
  // Cùng phía với phần vượt cũ: chỉ phần vượt THÊM bị cản; đổi phía (hiếm, hộp một điểm) thì cản toàn bộ phần vượt mới.
  const coSan = Math.sign(vuot1) === Math.sign(vuot0) ? vuot0 : 0;
  return bienSau + coSan + (vuot1 - coSan) * HE_SO_CAN;
};

/** Khoảng cách có cản khi chụm / dolly quá `xa` (tối đa vượt ~ +30%). */
export const kcCoCan = (kcMuon: number, xa: number): number => (kcMuon <= xa ? kcMuon : xa * (1 + HE_SO_CAN * (1 - Math.exp(-(kcMuon / xa - 1)))));

/** Hệ số lò xo một khung (kéo về ~ 95% sau 250 ms). */
export const heSoLoXo = (dt: number): number => 1 - Math.exp(-dt * 12);

/*
 * ---- VL1 (11/11/2026) CỘT MÀU + NHÃN ĐỊA DANH THU NHỎ DẦN KHI LẠI GẦN. Người dùng: đứng sát công trình mà cột màu cao 60 m và
 * nhãn to vẫn che hết cảnh. Nay từ `XA_DAY` (60 m) trở ra thì nguyên cỡ; vào gần thì co dần VỀ PHÍA công trình; dưới `XA_HET`
 * (15 m) thì mất hẳn (người chơi đã thấy chính công trình, không cần cột chỉ đường nữa).
 */
export const XA_DAY = 60;
export const XA_HET = 15;

/** Hệ số cỡ của cột màu / nhãn địa danh theo khoảng cách (m): 0 khi < 15 m, 1 khi >= 60 m, trơn ở giữa. THUẦN. */
export const coDiaDanh = (kc: number): number => {
  if (!Number.isFinite(kc) || kc <= XA_HET) return 0;
  if (kc >= XA_DAY) return 1;
  const k = (kc - XA_HET) / (XA_DAY - XA_HET);
  // Trơn hai đầu (smoothstep) - không "nhảy" cỡ khi đi qua ngưỡng.
  return Number((k * k * (3 - 2 * k)).toFixed(4));
};
