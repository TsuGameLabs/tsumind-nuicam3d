/**
 * HƯ HỎNG MẶT ĐƯỜNG (đợt 9 Q11 - Z2) - phần THUẦN. Thao tác studio `hu-hong`: ổ gà, ổ voi, sụt lún, sạt lở (tâm, bán kính, độ sâu).
 * Trò chơi: vẽ miếng lõm (màu tối dần vào tâm) + XE XÓC: độ lõm `lom(x, z)` trừ vào bốn điểm tiếp đất khi tính ngóc / nghiêng xe
 * (bánh sa xuống ổ thì thân xe chúi theo) + giảm tốc tối đa khi đi qua. Sạt lở thêm đống đất đá là vật cản.
 */
export const KIEU_HH = ['o-ga', 'o-voi', 'sut-lun', 'sat-lo'] as const;
export type KieuHh = (typeof KIEU_HH)[number];
export const NHAN_HH: Record<KieuHh, string> = { 'o-ga': 'Ổ gà', 'o-voi': 'Ổ voi', 'sut-lun': 'Sụt lún', 'sat-lo': 'Sạt lở' };
export const MAC_DINH_HH: Record<KieuHh, { r: number; sau: number; heSo: number }> = {
  'o-ga': { r: 0.45, sau: 0.08, heSo: 0.75 }, 'o-voi': { r: 1.2, sau: 0.2, heSo: 0.5 }, 'sut-lun': { r: 4, sau: 0.25, heSo: 0.65 }, 'sat-lo': { r: 5, sau: 0.6, heSo: 0.35 },
};
export const laKieuHh = (v: unknown): v is KieuHh => typeof v === 'string' && (KIEU_HH as readonly string[]).includes(v);
export interface HuHong { kieu: KieuHh; x: number; z: number; r: number; sau: number }

/** Mặt cắt lõm: 0 ngoài mép, `sau` ở tâm; ổ gà / ổ voi thành dốc đứng (đáy phẳng 60%), sụt lún / sạt lở lõm mượt. THUẦN. */
export const doLomTai = (h: HuHong, x: number, z: number): number => {
  const k = Math.hypot(x - h.x, z - h.z) / h.r;
  if (k >= 1) return 0;
  if (h.kieu === 'o-ga' || h.kieu === 'o-voi') return k < 0.6 ? h.sau : h.sau * (1 - (k - 0.6) / 0.4);
  const u = 1 - k;
  return h.sau * u * u * (3 - 2 * u);
};

/**
 * Chỉ mục theo ô 16 m: `lom(x, z)` = lõm sâu nhất phủ điểm đó, `heSo(x, z)` = hệ số tốc độ nhỏ nhất (1 nếu không có). KHÔNG cấp
 * phát khi tra (gọi mỗi khung hình). THUẦN.
 */
export const taoChiMucHuHong = (ds: readonly HuHong[]) => {
  const O = 16;
  const o = new Map<string, HuHong[]>();
  for (const h of ds) {
    for (let a = Math.floor((h.x - h.r) / O); a <= Math.floor((h.x + h.r) / O); a += 1) for (let b = Math.floor((h.z - h.r) / O); b <= Math.floor((h.z + h.r) / O); b += 1) {
      const k = `${a}|${b}`;
      (o.get(k) ?? o.set(k, []).get(k)!).push(h);
    }
  }
  const tim = (x: number, z: number) => o.get(`${Math.floor(x / O)}|${Math.floor(z / O)}`);
  return {
    so: ds.length,
    lom(x: number, z: number): number {
      const l = tim(x, z); if (!l) return 0;
      let m = 0; for (const h of l) m = Math.max(m, doLomTai(h, x, z));
      return m;
    },
    heSo(x: number, z: number): number {
      const l = tim(x, z); if (!l) return 1;
      let m = 1; for (const h of l) if (Math.hypot(x - h.x, z - h.z) < h.r) m = Math.min(m, MAC_DINH_HH[h.kieu].heSo);
      return m;
    },
  };
};

/** Lưới miếng lõm vẽ NỔI 2 cm trên mặt (không khoét được lưới đường): vòng tròn 20 cạnh x 4 vành, màu tối dần vào tâm. THUẦN. */
export const luoiHuHong = (h: HuHong, caoMat: (x: number, z: number) => number, mauNen: readonly number[]): { vt: number[]; mau: number[] } => {
  const vt: number[] = []; const mau: number[] = [];
  const SO = 20; const VANH = 4;
  const toi = h.kieu === 'sat-lo' ? [0.42, 0.33, 0.22] : [0.12, 0.11, 0.1];
  const P = (g: number, k: number) => {
    const x = h.x + Math.cos(g) * h.r * k * (1 + 0.12 * Math.sin(g * 3 + h.x));
    const z = h.z + Math.sin(g) * h.r * k * (1 + 0.12 * Math.cos(g * 2 + h.z));
    return [x, caoMat(x, z) + 0.02, z];
  };
  const M = (k: number) => { const f = Math.min(1, doLomTai(h, h.x + h.r * k, h.z) / (h.sau || 1)); return [0, 1, 2].map((i) => mauNen[i] + (toi[i] - mauNen[i]) * f); };
  for (let v = 0; v < VANH; v += 1) {
    const [k0, k1] = [v / VANH, (v + 1) / VANH];
    for (let s = 0; s < SO; s += 1) {
      const [g0, g1] = [(s / SO) * Math.PI * 2, ((s + 1) / SO) * Math.PI * 2];
      const [a, b, c, d] = [P(g0, k0), P(g1, k0), P(g1, k1), P(g0, k1)];
      const [m0, m1] = [M(k0), M(k1)];
      vt.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2], a[0], a[1], a[2], d[0], d[1], d[2], c[0], c[1], c[2]);
      mau.push(m0[0], m0[1], m0[2], m1[0], m1[1], m1[2], m0[0], m0[1], m0[2], m0[0], m0[1], m0[2], m1[0], m1[1], m1[2], m1[0], m1[1], m1[2]);
    }
  }
  return { vt, mau };
};
