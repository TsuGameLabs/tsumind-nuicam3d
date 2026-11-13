/**
 * ST5 (13/11/2026): CẦU THANG theo tuyến vẽ - phần THUẦN dùng chung studio (xem trước) và trò chơi (ST5g: dựng + va chạm từ `hop`).
 *
 * Tuyến = gấp khúc `diem`; mỗi ĐOẠN có độ cao bậc `caoBac`, chiều sâu bậc TỐI THIỂU `sauBac`, chiếu nghỉ `nghi` (m, ở cuối đoạn) và
 * `chenh` (m, chênh cao cả đoạn; vắng = theo địa hình ở cuối đoạn). Số bậc = số bậc cần để lên / xuống hết chênh, nhưng không quá số bậc
 * vừa đoạn (chiều dài trừ chiếu nghỉ, chia `sauBac`); bậc trải ĐỀU trên phần còn lại -> dốc thoải tự có bậc dài thưa, dốc đứng ra bậc
 * ngắn dày. Đoạn quá dốc (không đủ chỗ) thì thang kết thúc lệch địa hình - `boTriThang().lech` báo cho studio.
 * Chỗ gấp khúc có ô đệm vuông rộng = bề rộng thang (không hở góc). Lan can tùy chọn: trụ + tay vịn hai bên cao 0,9 m.
 * Va chạm: mỗi bậc / chiếu nghỉ / ô đệm là một hộp đặc tới dưới đất (`hop`); bậc cao <= 0,3 m = nhân vật bước lên được (ST5g).
 */
import { bam01, nhan, veHop, veThanh, type Hop, type Mau3 } from './khoi-hop';

type Diem = [number, number];

export const VL_THANG = ['da', 'be-tong', 'gach', 'go'] as const;
export type VatLieuThang = (typeof VL_THANG)[number];
export const NHAN_VL_THANG: Record<VatLieuThang, string> = { da: 'Đá', 'be-tong': 'Bê tông', gach: 'Gạch', go: 'Gỗ' };
export const MAU_VL_THANG: Record<VatLieuThang, Mau3> = { da: [0.58, 0.56, 0.52], 'be-tong': [0.68, 0.67, 0.64], gach: [0.66, 0.38, 0.28], go: [0.5, 0.34, 0.2] };
const MAU_LAN_CAN: Mau3 = [0.3, 0.3, 0.32];

export interface DoanThang {
  /** Độ cao một bậc (m). */
  caoBac: number;
  /** Chiều sâu bậc tối thiểu (m) - bậc thực tế dài hơn khi dốc thoải. */
  sauBac: number;
  /** Chiếu nghỉ phẳng ở cuối đoạn (m), 0 = không. */
  nghi: number;
  /** Chênh cao cả đoạn (m, dương = lên); vắng = theo địa hình. */
  chenh?: number;
}
export interface CauThang {
  diem: Diem[];
  rong: number;
  doan: DoanThang[];
  vl?: VatLieuThang;
  lanCan?: boolean;
  /** Cao độ chân thang (m); vắng = địa hình tại điểm đầu. */
  muc?: number;
}

export const GIOI_HAN_THANG = { rong: [0.6, 10], caoBac: [0.08, 0.3], sauBac: [0.2, 3], nghi: [0, 10], chenh: [-30, 30], muc: [-50, 2000], diem: 64 } as const;
export const DOAN_MAC_DINH: DoanThang = { caoBac: 0.15, sauBac: 0.3, nghi: 0 };
export const CAO_LAN_CAN = 0.9;
/** Bậc cao hơn mức này thì nhân vật không tự bước lên (ST5g so với bộ điều khiển nhân vật). */
export const BAC_DI_DUOC = 0.3;

/** Một mặt bước (bậc / chiếu nghỉ / ô đệm): tâm, hướng dọc `goc`, nửa sâu `hs`, nửa rộng `hr`, mặt trên `y`. */
export interface MatBuoc { x: number; z: number; goc: number; hs: number; hr: number; y: number; loai: 'bac' | 'nghi' | 'dem' }
export interface BoTriDoan { soBac: number; sauThuc: number; chenh: number; caoThuc: number }
export interface BoTriThang { mat: MatBuoc[]; doan: BoTriDoan[]; /** Cao độ cuối thang trừ địa hình ở điểm cuối (m). */ lech: number; tongBac: number }

/** Số bậc và chiều sâu bậc thực của một đoạn dài `L` cần lên / xuống `chenh`. THUẦN. */
export const soBacDoan = (L: number, d: DoanThang, chenh: number): BoTriDoan => {
  const chay = Math.max(0, L - d.nghi);
  const vua = Math.floor(chay / d.sauBac + 1e-6);
  const can = Math.round(Math.abs(chenh) / d.caoBac);
  const soBac = Math.max(0, Math.min(vua, can));
  return { soBac, sauThuc: soBac ? chay / soBac : 0, chenh, caoThuc: soBac * d.caoBac * Math.sign(chenh) };
};

/** Bố trí mọi mặt bước của thang (chưa dựng hình). */
export const boTriThang = (ct: CauThang, cao: (x: number, z: number) => number): BoTriThang => {
  const mat: MatBuoc[] = []; const doan: BoTriDoan[] = [];
  const p = ct.diem; const hr = ct.rong / 2;
  let y = ct.muc ?? cao(p[0][0], p[0][1]);
  let tong = 0;
  for (let i = 0; i + 1 < p.length; i += 1) {
    const a = p[i]; const b = p[i + 1];
    const dx = b[0] - a[0]; const dz = b[1] - a[1]; const L = Math.hypot(dx, dz);
    const d = ct.doan[i] ?? ct.doan[ct.doan.length - 1] ?? DOAN_MAC_DINH;
    if (L < 1e-3) { doan.push({ soBac: 0, sauThuc: 0, chenh: 0, caoThuc: 0 }); continue; }
    const ux = dx / L; const uz = dz / L; const goc = Math.atan2(dz, dx);
    if (i > 0) mat.push({ x: a[0], z: a[1], goc, hs: hr, hr, y, loai: 'dem' });
    const bt = soBacDoan(L, d, d.chenh ?? cao(b[0], b[1]) - y);
    doan.push(bt);
    const buoc = bt.soBac ? d.caoBac * Math.sign(bt.chenh) : 0;
    for (let k = 0; k < bt.soBac; k += 1) {
      const s = (k + 0.5) * bt.sauThuc;
      y += buoc;
      mat.push({ x: a[0] + ux * s, z: a[1] + uz * s, goc, hs: bt.sauThuc / 2, hr, y, loai: 'bac' });
    }
    tong += bt.soBac;
    const chay = bt.soBac ? bt.soBac * bt.sauThuc : 0;
    const conLai = L - chay;
    if (conLai > 1e-3) { const s = chay + conLai / 2; mat.push({ x: a[0] + ux * s, z: a[1] + uz * s, goc, hs: conLai / 2, hr, y, loai: 'nghi' }); }
  }
  const c = p[p.length - 1];
  return { mat, doan, lech: Math.round((y - cao(c[0], c[1])) * 100) / 100, tongBac: tong };
};

export interface LuoiThang { vt: number[]; mau: number[]; /** Hộp đặc từng mặt bước (va chạm đi được). */ hop: Hop[]; /** Hộp lan can (chắn ngang). */ hopLanCan: Hop[] }

/** Đáy hộp: thấp hơn địa hình thấp nhất dưới bốn góc 0,2 m, tối thiểu dày 0,15 m. */
const dayMat = (m: MatBuoc, cao: (x: number, z: number) => number): number => {
  const c = Math.cos(m.goc); const s = Math.sin(m.goc);
  let thap = Infinity;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) thap = Math.min(thap, cao(m.x + a * m.hs * c - b * m.hr * s, m.z + a * m.hs * s + b * m.hr * c));
  return Math.min(m.y - 0.15, thap - 0.2);
};

/** Lưới thang (tam giác rời + màu sRGB) + hộp va chạm. */
export const luoiCauThang = (ct: CauThang, cao: (x: number, z: number) => number): LuoiThang => {
  const bt = boTriThang(ct, cao);
  const vt: number[] = []; const mau: number[] = []; const hop: Hop[] = []; const hopLanCan: Hop[] = [];
  const goc = MAU_VL_THANG[ct.vl ?? 'da'];
  for (const m of bt.mat) {
    const day = dayMat(m, cao);
    const h: Hop = { x: m.x, y: (m.y + day) / 2, z: m.z, hx: m.hs, hy: (m.y - day) / 2, hz: m.hr, goc: m.goc };
    hop.push(h);
    veHop(vt, mau, h, nhan(goc, 0.9 + bam01(m.x, m.z) * 0.14), true);
  }
  if (ct.lanCan && bt.mat.length) {
    // Hai bên: điểm đầu / cuối mỗi mặt bước ở mép, cao CAO_LAN_CAN trên mặt; trụ khi đi được >= 1,5 m kể từ trụ trước.
    for (const ben of [-1, 1]) {
      const lech = (m: MatBuoc, t: number): number[] => {
        const c = Math.cos(m.goc); const s = Math.sin(m.goc); const n = ben * (m.hr - 0.06);
        return [m.x + t * m.hs * c - n * s, m.y, m.z + t * m.hs * s + n * c];
      };
      let truoc: number[] | null = null; let quang = Infinity;
      const tru = (q: number[]) => {
        veThanh(vt, mau, [q[0], q[1], q[2]], [q[0], q[1] + CAO_LAN_CAN, q[2]], 0.05, MAU_LAN_CAN);
        hopLanCan.push({ x: q[0], y: q[1] + CAO_LAN_CAN / 2, z: q[2], hx: 0.03, hy: CAO_LAN_CAN / 2, hz: 0.03, goc: 0 });
      };
      for (const m of bt.mat) {
        if (m.loai === 'dem') continue;
        // Bậc: tay vịn nối mép trước của các bậc liên tiếp (dốc theo thang); chiếu nghỉ: hai đầu.
        for (const t of m.loai === 'nghi' ? [-1, 1] : [-1]) {
          const q = lech(m, t);
          if (truoc) {
            const l = Math.hypot(q[0] - truoc[0], q[2] - truoc[2]);
            veThanh(vt, mau, [truoc[0], truoc[1] + CAO_LAN_CAN, truoc[2]], [q[0], q[1] + CAO_LAN_CAN, q[2]], 0.05, MAU_LAN_CAN);
            hopLanCan.push({ x: (q[0] + truoc[0]) / 2, y: (q[1] + truoc[1]) / 2 + CAO_LAN_CAN / 2, z: (q[2] + truoc[2]) / 2, hx: l / 2, hy: CAO_LAN_CAN / 2, hz: 0.03, goc: Math.atan2(q[2] - truoc[2], q[0] - truoc[0]) });
            quang += l;
          }
          if (quang >= 1.5) { tru(q); quang = 0; }
          truoc = q;
        }
      }
      const cuoi = bt.mat[bt.mat.length - 1];
      const q = lech(cuoi, 1);
      if (truoc) veThanh(vt, mau, [truoc[0], truoc[1] + CAO_LAN_CAN, truoc[2]], [q[0], q[1] + CAO_LAN_CAN, q[2]], 0.05, MAU_LAN_CAN);
      tru(q);
    }
  }
  return { vt, mau, hop, hopLanCan };
};

const so = (x: unknown, [a, b]: readonly [number, number]): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : undefined);
const tron = (x: number, k = 100) => Math.round(x * k) / k;
export const laVlThang = (x: unknown): x is VatLieuThang => typeof x === 'string' && (VL_THANG as readonly string[]).includes(x);

/** Chuẩn hóa một đoạn (thiếu / sai -> mặc định). */
export const chuanHoaDoan = (x: unknown): DoanThang => {
  const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const ra: DoanThang = {
    caoBac: tron(so(o.caoBac, GIOI_HAN_THANG.caoBac) ?? DOAN_MAC_DINH.caoBac),
    sauBac: tron(so(o.sauBac, GIOI_HAN_THANG.sauBac) ?? DOAN_MAC_DINH.sauBac),
    nghi: tron(so(o.nghi, GIOI_HAN_THANG.nghi) ?? 0),
  };
  const c = so(o.chenh, GIOI_HAN_THANG.chenh); if (c !== undefined) ra.chenh = tron(c);
  return ra;
};

/** Chuẩn hóa phần riêng của thao tác `cau-thang`. `doan` luôn đúng số đoạn (thiếu thì chép đoạn cuối, thừa thì cắt). */
export const chuanHoaCauThang = (t: Record<string, unknown>, diem: Diem[] | null): CauThang | null => {
  if (!diem || diem.length < 2 || diem.length > GIOI_HAN_THANG.diem) return null;
  const rong = so(t.rong, GIOI_HAN_THANG.rong);
  if (rong === undefined) return null;
  const vao = Array.isArray(t.doan) ? t.doan.slice(0, diem.length - 1).map(chuanHoaDoan) : [];
  while (vao.length < diem.length - 1) vao.push(vao.length ? { ...vao[vao.length - 1] } : { ...DOAN_MAC_DINH });
  const ra: CauThang = { diem, rong: tron(rong), doan: vao };
  if (laVlThang(t.vl)) ra.vl = t.vl;
  if (t.lanCan === true) ra.lanCan = true;
  const muc = so(t.muc, GIOI_HAN_THANG.muc); if (muc !== undefined) ra.muc = tron(muc);
  return ra;
};

/** Đồng bộ `doan` khi hình thang đổi số điểm (studio sửa đỉnh): giữ đoạn cũ theo chỉ số, thêm bằng đoạn cuối. */
export const khopSoDoan = (doan: readonly DoanThang[], soDiem: number): DoanThang[] => {
  const ra = doan.slice(0, Math.max(1, soDiem - 1)).map((d) => ({ ...d }));
  while (ra.length < soDiem - 1) ra.push({ ...(ra[ra.length - 1] ?? DOAN_MAC_DINH) });
  return ra;
};
