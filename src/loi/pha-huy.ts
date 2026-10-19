/**
 * VA CHẠM PHÁ HỦY (đợt 9 Q6, Z24) - phần THUẦN. Xe người chơi tông vật ven đường:
 *  - THÙNG RÁC: chậm (< `TOC_VAN`) thì bị đẩy xê dịch; nhanh thì VĂNG (bay theo hướng xe, lăn rồi nằm nghiêng); rất nhanh (> `TOC_VO`)
 *    thì VỠ (mảnh văng, thùng mất). Xe chỉ chậm lại - không đứng khựng như đâm tường.
 *  - CỘT ĐÈN / CỘT ĐIỆN: đủ mạnh (> `TOC_CONG`) thì CONG quanh chân theo hướng tông (góc tăng theo lực, tối đa `GOC_CONG_TOI_DA`),
 *    đèn tắt; xe dừng / nảy lùi như cũ.
 * Sau `CHO_DUNG_LAI` giây, xe CÔNG NHÂN chạy tới, người xuống dựng lại / thay mới rồi đi (`lichDungLai`).
 * Mọi thứ là HÀM của (vật, lúc bị tông, vận tốc va) - máy nào nhận tin `do-vat` qua phòng chơi cũng vẽ ra cùng một cảnh.
 */
export type LoaiVat = 'thung' | 'den' | 'cot';
export type KieuDo = 'xe-dich' | 'van' | 'vo' | 'cong' | 'rung';
export const TOC_VAN = 2.5;
export const TOC_VO = 11;
export const TOC_CONG = 6;
export const GOC_CONG_TOI_DA = 1.15;
/** Giây từ lúc bị tông tới lúc xe công nhân bắt đầu chạy tới; các pha của lượt dựng lại (giây tính từ lúc xe chạy tới). */
export const CHO_DUNG_LAI = 75;
export const PHA_DUNG_LAI = { toi: 8, xuong: 2, lam: 9, len: 2, di: 8 } as const;
export const DAI_DUNG_LAI = PHA_DUNG_LAI.toi + PHA_DUNG_LAI.xuong + PHA_DUNG_LAI.lam + PHA_DUNG_LAI.len + PHA_DUNG_LAI.di;

export const loaiCuaMa = (ma: string): LoaiVat | null => {
  const l = ma.split(':')[0];
  return l === 'thung' || l === 'den' || l === 'cot' ? l : null;
};

/** Kiểu đổ theo loại vật + tốc độ va (m/giây). THUẦN. */
export const kieuDo = (loai: LoaiVat, toc: number): KieuDo => {
  if (loai === 'thung') return toc < TOC_VAN ? 'xe-dich' : toc < TOC_VO ? 'van' : 'vo';
  return toc >= TOC_CONG ? 'cong' : 'rung';
};

/** Xe sau cú tông: hệ số giữ tốc độ (thùng rác: giảm nhẹ; cột cong: dừng, nảy lùi như đâm). */
export const heSoTocSauVa = (k: KieuDo): number => (k === 'xe-dich' ? 0.85 : k === 'van' ? 0.75 : k === 'vo' ? 0.7 : k === 'cong' ? -0.15 : 0);

export interface VatDo {
  ma: string; loai: LoaiVat; kieu: KieuDo;
  /** Chỗ ban đầu, vận tốc va (m/giây, hướng xe), lúc bị tông (giây, đồng hồ chung). */
  x0: number; z0: number; vx: number; vz: number; t0: number;
}

/** Tư thế của thùng rác sau khi bị tông, `t` giây sau cú tông: dời ngang, nhấc lên, góc lật (rad quanh trục ngang vuông góc hướng bay). */
export interface TuTheVat { dx: number; dz: number; y: number; lat: number; quay: number; an: boolean }

/**
 * Quỹ đạo thùng rác (tất định): bay theo hướng va với ma sát mặt đất (dừng sau ~1 giây), một cú nảy cao theo tốc độ, lật dần tới nằm
 * nghiêng (pi/2); `xe-dich`: trượt 0,3-1 m, không lật; `vo`: ẩn (mảnh văng do lớp vẽ phát). Ghi vào `ra`. THUẦN.
 */
export const tuTheThung = (v: VatDo, t: number, ra: TuTheVat): TuTheVat => {
  const toc = Math.hypot(v.vx, v.vz);
  const [ux, uz] = toc > 1e-6 ? [v.vx / toc, v.vz / toc] : [1, 0];
  const s = Math.max(0, t);
  ra.an = v.kieu === 'vo';
  if (v.kieu === 'xe-dich') {
    const d = Math.min(1, 0.3 + toc * 0.25) * (1 - Math.exp(-6 * s));
    ra.dx = ux * d; ra.dz = uz * d; ra.y = 0; ra.lat = 0; ra.quay = 0.4 * (1 - Math.exp(-6 * s));
    return ra;
  }
  // Văng: vận tốc ban đầu ~ 1,1 lần tốc độ xe, ma sát k = 3 (đi hết ~ v / k mét), nảy cao h = v^2 / 60 (tối đa 1,6 m) trong 0,6 giây đầu.
  const v0 = toc * 1.1;
  const k = 3;
  const d = (v0 / k) * (1 - Math.exp(-k * s));
  const cao = Math.min(1.6, (toc * toc) / 60);
  ra.dx = ux * d; ra.dz = uz * d;
  ra.y = s < 0.6 ? cao * 4 * (s / 0.6) * (1 - s / 0.6) : 0;
  ra.lat = Math.min(Math.PI / 2, s * 4);
  ra.quay = Math.min(2.5, toc * 0.12) * (1 - Math.exp(-2 * s));
  return ra;
};

/** Góc cong của cột (rad) `t` giây sau cú tông: tăng mềm trong 0,35 giây tới góc theo tốc độ va. THUẦN. */
export const gocCong = (v: VatDo, t: number): number => {
  if (v.kieu !== 'cong') return 0;
  const toc = Math.hypot(v.vx, v.vz);
  const goc = Math.min(GOC_CONG_TOI_DA, 0.18 + (toc - TOC_CONG) * 0.07);
  const k = Math.min(1, Math.max(0, t) / 0.35);
  return goc * (1 - (1 - k) ** 3);
};

export type PhaDungLai = 'cho' | 'toi' | 'xuong' | 'lam' | 'len' | 'di' | 'xong';
/** Lượt dựng lại tại `t` giây sau cú tông: pha + tiến độ 0..1 trong pha. Hết pha `lam` là vật về như cũ. THUẦN. */
export const lichDungLai = (t: number): { pha: PhaDungLai; k: number } => {
  let s = t - CHO_DUNG_LAI;
  if (s < 0) return { pha: 'cho', k: 0 };
  for (const p of ['toi', 'xuong', 'lam', 'len', 'di'] as const) {
    if (s < PHA_DUNG_LAI[p]) return { pha: p, k: s / PHA_DUNG_LAI[p] };
    s -= PHA_DUNG_LAI[p];
  }
  return { pha: 'xong', k: 1 };
};
/** Vật đã được dựng lại chưa (từ pha `len` trở đi vật đứng như cũ). */
export const daDungLai = (t: number): boolean => { const p = lichDungLai(t).pha; return p === 'len' || p === 'di' || p === 'xong'; };

/**
 * Chỗ xe công nhân: đỗ cạnh vật (lệch `LECH_DO` m sang lề, cùng hướng đường `huong`), chạy tới từ 40 m phía sau, đi tiếp 40 m khi xong.
 * Trả vị trí + có hiện không. THUẦN.
 */
export const xeCongNhan = (vat: { x: number; z: number }, huong: number, t: number): { x: number; z: number; hien: boolean; dung: boolean } => {
  const { pha, k } = lichDungLai(t);
  const [fx, fz] = [-Math.sin(huong), -Math.cos(huong)];
  const [ox, oz] = [vat.x - fz * 2.2 - fx * 3, vat.z + fx * 2.2 - fz * 3];
  if (pha === 'cho' || pha === 'xong') return { x: ox, z: oz, hien: false, dung: true };
  const e = (u: number) => 1 - (1 - u) ** 2;
  if (pha === 'toi') { const d = 40 * (1 - e(k)); return { x: ox - fx * d, z: oz - fz * d, hien: true, dung: false }; }
  if (pha === 'di') { const d = 40 * k * k; return { x: ox + fx * d, z: oz + fz * d, hien: true, dung: false }; }
  return { x: ox, z: oz, hien: true, dung: true };
};
