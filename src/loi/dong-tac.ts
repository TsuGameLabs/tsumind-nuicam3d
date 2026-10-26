/**
 * ĐỘNG TÁC TẠI CHỖ (đợt 3 ngày 14/10/2026, Phase 5) - phần THUẦN. Người chơi chọn ở nút "Động tác"; nhân vật làm động tác đó cho tới
 * khi bấm phím đi / kéo cần điều khiển / nhảy / lên xe / bay. Tên `ma` là tên hoạt ảnh trong tệp nhân vật (`tools/blender/nhan-vat.py`).
 *
 * `tuThe` quyết định bản đồ đặt CẢ THÂN thế nào (hoạt ảnh chỉ xoay xương, gốc vẫn ở bàn chân):
 *  - `dung`: như thường.
 *  - `nam-ngua`: nằm ngửa trên đất (ngắm sao) - xoay thân +90 độ quanh trục ngang, mặt nhìn lên trời, nâng bằng độ dày lưng.
 *  - `ngoi-dat`: ngồi bệt (thiền) - hạ cả thân xuống cho mông chạm đất.
 *  - `nhay-day`: đứng, nhún nảy theo nhịp, có sợi dây quay quanh người.
 */
export type MaDongTac = 'ngam-sao' | 'vo' | 'nhay-mua' | 'nhay-day' | 'the-duc' | 'yoga' | 'thien' | 'nam' | 'bo';
export type TuThe = 'dung' | 'nam-ngua' | 'ngoi-dat' | 'nhay-day' | 'nam-sap' | 'bo';
export const DONG_TAC: Array<{ ma: MaDongTac; nhan: string; tuThe: TuThe }> = [
  { ma: 'ngam-sao', nhan: 'Ngắm sao', tuThe: 'nam-ngua' },
  { ma: 'vo', nhan: 'Múa võ', tuThe: 'dung' },
  { ma: 'nhay-mua', nhan: 'Nhảy hiện đại', tuThe: 'dung' },
  { ma: 'nhay-day', nhan: 'Nhảy dây', tuThe: 'nhay-day' },
  { ma: 'the-duc', nhan: 'Tập thể dục', tuThe: 'dung' },
  { ma: 'yoga', nhan: 'Yoga', tuThe: 'dung' },
  { ma: 'thien', nhan: 'Ngồi thiền', tuThe: 'ngoi-dat' },
  // Đợt 8 P4 (Y7): nằm sấp nghỉ; BÒ bằng tay và gối (tay chân đối) - bò là kiểu ĐI, không thôi khi bấm phím đi (phím Z bật / tắt).
  { ma: 'nam', nhan: 'Nằm nghỉ', tuThe: 'nam-sap' },
  { ma: 'bo', nhan: 'Bò', tuThe: 'bo' },
];
/** Động tác là một KIỂU ĐI (đi được trong lúc làm). */
export const laKieuDi = (ma: MaDongTac | 'khong' | null): boolean => ma === 'bo';
/** Hệ số tốc độ đi khi bò (so với đi bộ). */
export const HE_SO_BO = 0.28;
export const tuTheCua = (ma: MaDongTac | null): TuThe => DONG_TAC.find((d) => d.ma === ma)?.tuThe ?? 'dung';

// ---- CHUYỂN TIẾP (đợt 9 Q2, Z29): nằm / ngồi xuống không còn "đổ ập" một khung. Hoạt ảnh một lượt `<ma>-vao` (Blender, cùng mốc pha
// ở `tools/blender/nhan-vat.py` - `CHUYEN_NGAM_SAO`, `CHUYEN_THIEN`) được TUA theo pha `k` 0..1 do trò chơi giữ: vào = tua xuôi, đứng
// dậy = tua NGƯỢC cùng hoạt ảnh. Thân (gốc ở bàn chân) dời theo đúng hình học chân lúc đó để bàn chân / mông bám đất.
/** Thời lượng chuyển tiếp vào (giây) - khớp số khung của hoạt ảnh `-vao` (24 khung/giây). Đứng dậy nhanh hơn (`HE_SO_RA`). */
export const DAI_VAO: Partial<Record<TuThe, number>> = { 'nam-ngua': 2, 'ngoi-dat': 1.5 };
export const CLIP_VAO: Partial<Record<TuThe, 'ngam-sao-vao' | 'thien-vao'>> = { 'nam-ngua': 'ngam-sao-vao', 'ngoi-dat': 'thien-vao' };
export const HE_SO_RA = 1.35;
/** Tỉ lệ theo chiều cao người: xương chậu lúc đứng, đùi, cẳng chân, cổ chân tới đất (MPFB, H = L1 + L2 + CHAN). */
const [H, L1, L2, CHAN] = [0.53, 0.245, 0.245, 0.04];
/** Mốc pha - HỢP ĐỒNG với Blender: hết NGỒI XỔM (đùi gập 1,4 rad, gối 2,2 rad, tay với ra sau), hết NGỒI DUỖI CHÂN chống tay. */
export const MOC_NGAM_SAO = [0.3, 0.6] as const;
export const MOC_THIEN = 0.4;
const tron = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** Hông so với cổ chân khi đùi gập `dui`, gối gập `goi` (đơn vị chiều cao người): `y` cao, `f` bàn chân ở trước hông. */
const chanGap = (dui: number, goi: number) => ({ y: L1 * Math.cos(dui) + L2 * Math.cos(dui - goi) + CHAN, f: L1 * Math.sin(dui) + L2 * Math.sin(dui - goi) });
const XOM = chanGap(1.4, 2.2);

/**
 * Thân giữa chuyển tiếp: `xoayX` (rad, dương = ngửa ra sau, quanh bàn chân), `nangY` (m), `tien` (m, theo hướng mặt). `k` = pha
 * 0..1 (0 = đứng, 1 = tư thế nghỉ của động tác). Pha xổm: bàn chân đứng yên (thân lùi theo); pha ngồi: hông đứng yên (chân duỗi ra
 * trước); pha nằm: xoay QUANH HÔNG (gốc tiến lên bù phần hông bị xoay ra sau). THUẦN.
 */
export const datThanChuyen = (tt: TuThe, cao: number, k: number): { xoayX: number; nangY: number; tien: number } => {
  const moc = tt === 'nam-ngua' ? MOC_NGAM_SAO[0] : MOC_THIEN;
  if ((tt !== 'nam-ngua' && tt !== 'ngoi-dat') || k <= 0) return { xoayX: 0, nangY: 0, tien: 0 };
  if (k <= moc) { const a = tron(k / moc); const c = chanGap(1.4 * a, 2.2 * a); return { xoayX: 0, nangY: (c.y - H) * cao, tien: -c.f * cao }; }
  const tien = -XOM.f * cao;
  // Mông chạm đất: ngồi thiền xương chậu cách đất 12 cm (như trước), nằm / ngồi duỗi chân 12 cm theo người 1,7 m.
  const yNgoi = tt === 'ngoi-dat' ? 0.12 : 0.12 * (cao / 1.7);
  const hXom = (XOM.y - H) * cao;
  if (tt === 'ngoi-dat') return { xoayX: 0, nangY: hXom + (yNgoi - H * cao - hXom) * tron((k - moc) / (1 - moc)), tien };
  if (k <= MOC_NGAM_SAO[1]) return { xoayX: 0, nangY: hXom + (yNgoi - H * cao - hXom) * tron((k - moc) / (MOC_NGAM_SAO[1] - moc)), tien };
  const g = (tron((k - MOC_NGAM_SAO[1]) / (1 - MOC_NGAM_SAO[1])) * Math.PI) / 2;
  return { xoayX: g, nangY: yNgoi - H * cao * Math.cos(g), tien: tien + H * cao * Math.sin(g) };
};

/** Bước pha chuyển tiếp: vào thì tăng tới 1, ra (đứng dậy) thì giảm về 0 nhanh hơn. Tư thế không có chuyển tiếp: luôn 1. THUẦN. */
export const buocChuyen = (tt: TuThe, k: number, dt: number, ra: boolean): number => {
  const dai = DAI_VAO[tt];
  if (!dai) return ra ? 0 : 1;
  return ra ? Math.max(0, k - (dt * HE_SO_RA) / dai) : Math.min(1, k + dt / dai);
};

/**
 * Đặt thân theo tư thế: góc xoay quanh trục ngang (rad, dương = ngửa ra sau), độ dời đứng (m) theo chiều cao nhân vật `cao` và độ
 * dời theo hướng mặt `tien` (m). `pha` = pha của hoạt ảnh (rad) cho nhịp nảy khi nhảy dây. THUẦN.
 */
export const datThan = (tt: TuThe, cao: number, pha: number): { xoayX: number; nangY: number; tien: number } => {
  // Nằm ngửa / ngồi thiền: tư thế cuối của chuyển tiếp (liền mạch với hoạt ảnh `-vao`).
  if (tt === 'nam-ngua' || tt === 'ngoi-dat') return datThanChuyen(tt, cao, 1);
  if (tt === 'nhay-day') return { xoayX: 0, nangY: 0.11 * Math.abs(Math.sin(pha)), tien: 0 };
  // Nằm sấp: úp mặt xuống (xoay ÂM = chúi về trước), nâng bằng độ dày ngực.
  if (tt === 'nam-sap') return { xoayX: -Math.PI / 2, nangY: 0.13 * (cao / 1.7), tien: 0 };
  // Bò: thân gần nằm ngang (chúi 78 độ), hông cao bằng chiều dài đùi để gối chạm đất, bàn tay chống dưới vai.
  if (tt === 'bo') return { xoayX: -1.36, nangY: 0.47 * (cao / 1.7), tien: 0 };
  return { xoayX: 0, nangY: 0, tien: 0 };
};

/** Đang làm động tác mà người chơi đụng vào điều khiển (đi, nhảy, trườn) thì thôi. THUẦN. */
export const thoiDongTac = (v: { ngang: number; doc: number; nhay: boolean; truon: boolean; tuChay: boolean }, kieuDi = false): boolean =>
  (!kieuDi && Math.hypot(v.ngang, v.doc) > 0.05) || v.nhay || v.truon || v.tuChay;

// ---- H2 (26/10/2026): DÁNG BAY theo vận tốc - chong chóng tre (`quai = false`) và ĐỘNG CƠ ĐEO LƯNG (`quai = true`). Góc (rad) quay
// từng xương quanh trục của THÂN (như `mo-hinh.ts` `bayDung`): quanh trục TRÁI - âm = đưa ra TRƯỚC, dương = ra SAU (gối: dương = gập);
// quanh trục TRƯỚC - `dang` dương = tay dang ra ngoài. Nghiêng cả thân theo hướng bay do nơi gọi đặt (`nghiengBay`).
export interface DangBay {
  duiT: number; goiT: number; duiP: number; goiP: number;
  /** Cánh tay trên: đưa ra trước / sau (quanh trục trái) và dang ngang (quanh trục trước, dương = ra ngoài, hai bên đối xứng). */
  vaiT: number; vaiP: number; dangT: number; dangP: number;
  /** Cẳng tay gập (quanh trục trái, âm = gập lên trước). */
  khuyuT: number; khuyuP: number;
}

/**
 * `tien` / `ngang` = điều khiển đang giữ (-1..1, hướng camera), `nhanh` = tăng tốc, `tg` = giây (nhiễu đung đưa), `giam` = giảm chuyển
 * động (không đung đưa). Bay thẳng: chân khép hơi gập kéo SAU thân; lơ lửng: chân thả lỏng đạp nhẹ luân phiên. Đeo lưng: hai tay nắm
 * QUAI trước ngực khi bay thẳng, rẽ thì dang nhẹ giữ thăng bằng (tay phía ngoài cua dang nhiều hơn). Chong chóng: tay dang nhẹ. THUẦN.
 */
export const taoDangBay = (): DangBay => ({ duiT: 0, goiT: 0, duiP: 0, goiP: 0, vaiT: 0, vaiP: 0, dangT: 0, dangP: 0, khuyuT: 0, khuyuP: 0 });
/** `ra` = đối tượng nhận kết quả (vòng lặp khung hình truyền vào để không cấp phát). */
export const dangBay = (o: { tien: number; ngang: number; nhanh: boolean; tg: number; quai: boolean; giam?: boolean }, ra: DangBay = taoDangBay()): DangBay => {
  const kep = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
  const di = kep(Math.hypot(o.tien, o.ngang), 0, 1);
  const lo = 1 - di;
  const re = kep(Math.abs(o.ngang), 0, 1);
  const n = o.giam ? 0 : 1;
  const w = o.tg * 2.1;
  // Đung đưa nhỏ (hai sóng lệch pha - không lặp đều như máy).
  const dua = n * (0.05 * Math.sin(w * 0.8) + 0.025 * Math.sin(w * 1.9 + 1.3));
  // Lơ lửng: đạp nhẹ luân phiên (đùi trước -0,2 ± 0,16, gối 0,45 ± 0,25).
  const duiLo = (pha: number) => -0.2 + n * 0.16 * Math.sin(w + pha);
  const goiLo = (pha: number) => 0.45 + n * 0.25 * Math.sin(w + pha + 0.9);
  // Bay: hai chân khép kéo sau thân (đùi +0,22, gối 0,5; tăng tốc kéo thẳng hơn).
  const duiDi = o.nhanh ? 0.3 : 0.22;
  const goiDi = o.nhanh ? 0.32 : 0.5;
  const duiT = lo * duiLo(0) + di * duiDi + dua;
  const duiP = lo * duiLo(Math.PI) + di * (duiDi - 0.04) - dua;
  const goiT = lo * goiLo(0) + di * goiDi;
  const goiP = lo * goiLo(Math.PI) + di * (goiDi + 0.06);
  ra.duiT = duiT; ra.goiT = goiT; ra.duiP = duiP; ra.goiP = goiP;
  // Rẽ phải (ngang > 0): tay TRÁI ở phía ngoài cua dang nhiều hơn.
  const ngoaiT = o.ngang > 0 ? 1 : o.ngang < 0 ? 0.4 : 0.7;
  const ngoaiP = o.ngang < 0 ? 1 : o.ngang > 0 ? 0.4 : 0.7;
  if (o.quai) {
    // Nắm quai: cánh tay trên ép sát thân hơi ra trước, cẳng tay gập ~1,9 rad (nắm tay ở trước ngực, ngang quai đeo).
    const nam = 1 - re;
    ra.vaiT = ra.vaiP = -0.3 * nam - 0.1 * re;
    ra.dangT = 0.1 * nam + 0.75 * re * ngoaiT + dua * 0.5;
    ra.dangP = 0.1 * nam + 0.75 * re * ngoaiP - dua * 0.5;
    ra.khuyuT = ra.khuyuP = -1.9 * nam - 0.35 * re;
    return ra;
  }
  const dang = 0.32 + 0.12 * lo;
  ra.vaiT = ra.vaiP = 0.12 * di;
  ra.dangT = dang + 0.3 * re * ngoaiT + dua * 0.5;
  ra.dangP = dang + 0.3 * re * ngoaiP - dua * 0.5;
  ra.khuyuT = ra.khuyuP = -0.25;
  return ra;
};
