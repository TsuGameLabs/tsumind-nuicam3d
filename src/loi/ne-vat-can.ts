/**
 * NÉ VẬT CẢN (đợt 8 P3, Y1 + Y6 + Y18) - phần THUẦN.
 *
 * 1. XE TỰ ĐỘNG bị chặn (R1): bản cũ chờ 5 / 9 giây rồi vào pha "lướt" 3,5 giây BỎ QUA va chạm -> xe đi xuyên người chơi / xe khác.
 *    Nay không bao giờ bỏ qua: CHỜ -> bấm CÒI -> LÙI một đoạn (nếu sau đuôi trống) -> LÁCH sang bên còn trống (dò từng độ lệch ngang
 *    trong bề rộng đường + lề) và vẫn dừng nếu hành lang lách có vật cản -> qua khỏi vật cản thì trở về làn.
 * 2. NGƯỜI ĐI BỘ tự động: dò QUẠT hướng xa hơn bước chân (rẽ trước khi chạm tường) và NHỚ BÊN đang né - bản cũ thử lệch trái / phải
 *    mỗi khung từ đầu nên gặp tường thì lắc qua lắc lại tại chỗ (giật).
 * 3. LƯỚI VẬT CẢN TĨNH (cột đèn, cột điện, thùng rác): tra nhanh vật cản tròn quanh một điểm cho người đi bộ, xe người chơi, bể trụ
 *    vật lý.
 */
import { vatChan, type VatCan, type XeDangChay } from './giao-thong';

// ---------------------------------------------------------------- 1. xe tự động
export type PhaNe = 'chay' | 'cho' | 'lui' | 'lach' | 've';
export interface TrangThaiNe {
  pha: PhaNe; t: number; /** Độ lệch ngang THÊM vào làn (m, dương = sang phải theo chiều chạy). */ lech: number; lechDich: number; daCoi: boolean;
  /** U4: vận tốc dạt ngang (m/giây) của lò xo lệch ngang; giây vùng phanh NỚI đã trống liên tục (vùng trễ thôi chặn). */
  vLech: number; tha: number;
}
export const taoTrangThaiNe = (): TrangThaiNe => ({ pha: 'chay', t: 0, lech: 0, lechDich: 0, daCoi: false, vLech: 0, tha: 0 });
/** U4: thôi chặn chỉ khi vùng phanh nới thêm 1,5 m trống liên tục `GIAY_THA` - người đứng sát mép vùng phanh không làm xe dừng / chạy từng khung. */
export const GIAY_THA = 0.4;

/**
 * U4: lệch ngang bằng LÒ XO BẬC HAI tới hạn (êm đầu / cuối) có trần vận tốc - thay bước tuyến tính `TOC_NGANG`. Tới nơi (sai < 1 cm, gần
 * đứng yên) thì đặt đúng đích.
 */
export const OMEGA_NGANG = 2.4;
export const buocLechNgang = (s: { lech: number; vLech: number }, dich: number, tran: number, dt: number): void => {
  if (dt <= 0) return;
  const lech = s.lech - dich;
  const tam = (s.vLech + OMEGA_NGANG * lech) * dt;
  const e = Math.exp(-OMEGA_NGANG * dt);
  let v = (s.vLech - OMEGA_NGANG * tam) * e;
  let x = dich + (lech + tam) * e;
  if (Math.abs(v) > tran) { v = Math.sign(v) * tran; x = s.lech + v * dt; if (Math.sign(dich - s.lech) !== Math.sign(dich - x)) x = dich; }
  if (Math.abs(x - dich) < 0.01 && Math.abs(v) < 0.05) { x = dich; v = 0; }
  s.lech = x; s.vLech = v;
};

/** Giây chờ trước khi bấm còi / trước khi lùi - người đi bộ tự động thì chờ lâu hơn (họ sẽ tự bước đi). */
export const GIAY_COI = 1.5;
export const GIAY_LUI = { xe: 3.5, 'nguoi-choi': 4, nguoi: 8 } as const;
export const DAI_LUI = 1.4;
export const TOC_LUI = 1.6;
export const TOC_LACH = 2.6;
export const TOC_NGANG = 1.3;
export const GIAY_LACH_TOI_DA = 14;

export interface DauVaoNe {
  /** Vật cản trong vùng phanh ở VỊ TRÍ HIỆN TẠI (đã cộng `lech`). */
  chan: VatCan | null;
  /** U4: vật cản trong vùng phanh NỚI thêm 1,5 m (vùng trễ). Thiếu = dùng `chan`. */
  chanNoi?: VatCan | null;
  /** Sau đuôi có trống `DAI_LUI` + lề không. */
  sauTrong: boolean;
  /** Độ lệch THÊM còn trống để lách (null = không có bên nào trống). */
  timLech: () => number | null;
  /** Làn gốc (lech = 0) phía trước đã trống chưa (đã qua vật cản). */
  lanGocTrong: () => boolean;
}
export interface KetQuaNe { /** Tốc độ đích (m/giây, âm = lùi), null = chạy bình thường theo tốc độ đều. */ toc: number | null; coi: boolean }

export const buocNe = (s: TrangThaiNe, v: DauVaoNe, dt: number): KetQuaNe => {
  s.t += dt;
  let coi = false;
  // Lệch ngang tiến dần về đích (xe không nhảy ngang) - U4: lò xo bậc hai, trần ~ `TOC_NGANG`.
  buocLechNgang(s, s.lechDich, TOC_NGANG * 1.3, dt);
  // Vùng trễ: đếm thời gian vùng phanh NỚI trống liên tục.
  const conChan = v.chanNoi === undefined ? v.chan : v.chanNoi;
  s.tha = conChan || v.chan ? 0 : s.tha + dt;
  switch (s.pha) {
    case 'chay':
      if (v.chan) { s.pha = 'cho'; s.t = 0; s.daCoi = false; }
      return { toc: v.chan ? 0 : null, coi };
    case 'cho': {
      // Vùng trễ (U4): vật còn trong vùng phanh NỚI vẫn tính là chặn (đồng hồ còi / lùi chạy tiếp); trống hẳn `GIAY_THA` mới đi.
      const bi = v.chan ?? conChan;
      if (!bi) { if (s.tha < GIAY_THA) return { toc: 0, coi }; s.pha = s.lech !== 0 || s.lechDich !== 0 ? 've' : 'chay'; s.t = 0; return { toc: null, coi }; }
      if (s.t > GIAY_COI && !s.daCoi && bi.la !== 'nguoi') { s.daCoi = true; coi = true; }
      if (s.t > GIAY_LUI[bi.la ?? 'xe']) {
        s.t = 0;
        if (v.sauTrong) s.pha = 'lui';
        else { const l = v.timLech(); if (l !== null) { s.pha = 'lach'; s.lechDich = l; } else s.t = GIAY_COI; }
      }
      return { toc: 0, coi };
    }
    case 'lui': {
      if (s.t * TOC_LUI >= DAI_LUI || !v.sauTrong) {
        s.t = 0;
        const l = v.timLech();
        if (l !== null) { s.pha = 'lach'; s.lechDich = l; } else { s.pha = 'cho'; s.t = GIAY_COI; s.daCoi = true; }
        return { toc: 0, coi };
      }
      return { toc: -TOC_LUI, coi };
    }
    case 'lach': {
      // Còn đang dạt ngang thì nhích chậm; hành lang lách có vật cản thì dừng (KHÔNG xuyên).
      const toi = Math.abs(s.lechDich - s.lech) < 0.05;
      if (s.t > 1.2 && v.lanGocTrong()) { s.pha = 've'; s.lechDich = 0; s.t = 0; }
      else if (s.t > GIAY_LACH_TOI_DA) { s.pha = 've'; s.lechDich = 0; s.t = 0; }
      return { toc: v.chan ? 0 : toi ? TOC_LACH : 0.8, coi };
    }
    case 've':
      s.lechDich = 0;
      if (Math.abs(s.lech) < 0.02) { s.lech = 0; s.pha = 'chay'; s.t = 0; return { toc: v.chan ? 0 : null, coi }; }
      if (v.chan) { s.pha = 'cho'; s.t = 0; s.daCoi = false; return { toc: 0, coi }; }
      return { toc: TOC_LACH, coi };
  }
  return { toc: null, coi };
};

/** Xe giả ở độ lệch ngang `lech` (m sang phải) so với `xe`. */
export const doiNgang = (xe: XeDangChay, lech: number): XeDangChay => ({ ...xe, x: xe.x - xe.fz * lech, z: xe.z + xe.fx * lech });

/**
 * Tìm độ lệch THÊM để lách: thử các mức xen kẽ hai bên (ưu tiên bên trái - lấn sang làn ngược như người thật vượt), giới hạn trong
 * `[minLech, maxLech]` (bề rộng mặt đường + lề, đã trừ độ lệch làn sẵn có). Hành lang = vùng phanh dài thêm 6 m ở độ lệch đó.
 */
export const timLechTrong = (xe: XeDangChay, ds: readonly VatCan[], minLech: number, maxLech: number): number | null => {
  const be = xe.rong + 0.6;
  for (const k of [1, 1.5, 2, 2.6]) {
    for (const dau of [-1, 1]) {
      const l = dau * be * k * 0.75;
      if (l < minLech || l > maxLech) continue;
      if (!vatChan({ ...doiNgang(xe, l), toc: Math.max(xe.toc, 6.5) }, ds)) return l;
    }
  }
  return null;
};

/**
 * Làn ở độ lệch `l` (m sang phải so với `xe`) trống trên CẢ CHIỀU DÀI THÂN XE + 6 m phía trước: chỉ khi đó mới về làn - dò mỗi
 * phía trước thì xe quay về khi vật cản còn ngay cạnh sườn và quệt vào nó.
 */
export const lanTrong = (xe: XeDangChay, l: number, ds: readonly VatCan[]): boolean => {
  const o = doiNgang(xe, l);
  for (const v of ds) {
    if (v.ma !== undefined && v.ma === xe.ma) continue;
    const dx = v.x - o.x; const dz = v.z - o.z;
    const doc = dx * xe.fx + dz * xe.fz;
    if (doc < -xe.dai / 2 - 0.6 - v.r || doc > xe.dai / 2 + 6 + v.r) continue;
    if (Math.abs(-dx * xe.fz + dz * xe.fx) < xe.rong / 2 + v.r + 0.35) return false;
  }
  return true;
};

/** Sau đuôi xe có trống không (dò vùng phanh quay ngược: nửa thân + 2,5 m, đủ cho quãng lùi `DAI_LUI`). */
export const sauDuoiTrong = (xe: XeDangChay, ds: readonly VatCan[]): boolean => !vatChan({ ...xe, fx: -xe.fx, fz: -xe.fz, toc: 0 }, ds);

// ---------------------------------------------------------------- 2. người đi bộ
const QUAT = [0.35, 0.7, 1.05, 1.45, 1.9, 2.4];
/**
 * Dò quạt: hướng đi mới cho người đang hướng `huong`, dò điểm cách `xa` mét (và điểm giữa). `ben` = bên đang né (+1 trái / -1 phải,
 * 0 = chưa né): thử bên đó TRƯỚC để không lắc. Trả `null` khi bị vây kín (quay đầu).
 */
export const doQuat = (x: number, z: number, huong: number, xa: number, diDuoc: (x: number, z: number, tx?: number, tz?: number) => boolean, ben: number): { huong: number; ben: number } | null => {
  const thu = (h: number) => diDuoc(x + Math.sin(h) * xa * 0.5, z + Math.cos(h) * xa * 0.5, x, z) && diDuoc(x + Math.sin(h) * xa, z + Math.cos(h) * xa, x, z);
  if (thu(huong)) return { huong, ben: 0 };
  const dau = ben >= 0 ? 1 : -1;
  for (const d of QUAT) {
    if (thu(huong + d * dau)) return { huong: huong + d * dau, ben: dau };
    if (thu(huong - d * dau)) return { huong: huong - d * dau, ben: -dau };
  }
  return null;
};

// ---------------------------------------------------------------- 3. lưới vật cản tĩnh
/** `maVat` (đợt 9 Q6): mã vật (`thung:<i>`, `den:<i>`, `cot:<i>`) - vật đã bị tông đổ thì tắt khỏi lưới (`tat`). */
export interface VatCanTron { x: number; z: number; r: number; maVat?: string }
export interface LuoiVatCan { quanh: (x: number, z: number, r: number, toiDa: number) => VatCanTron[]; cham: (x: number, z: number, r: number) => boolean; so: number; tat: (ma: string, co: boolean) => void }

export const taoLuoiVatCan = (ds: readonly VatCanTron[], o = 24): LuoiVatCan => {
  const luoi = new Map<string, VatCanTron[]>();
  const k = (i: number, j: number) => `${i},${j}`;
  for (const v of ds) {
    const kk = k(Math.floor(v.x / o), Math.floor(v.z / o));
    const a = luoi.get(kk);
    if (a) a.push(v); else luoi.set(kk, [v]);
  }
  const tat = new Set<string>();
  const duyet = (x: number, z: number, r: number, f: (v: VatCanTron) => boolean | void) => {
    const [i0, i1, j0, j1] = [Math.floor((x - r) / o), Math.floor((x + r) / o), Math.floor((z - r) / o), Math.floor((z + r) / o)];
    for (let i = i0; i <= i1; i += 1) for (let j = j0; j <= j1; j += 1) for (const v of luoi.get(k(i, j)) ?? []) if (!(v.maVat && tat.has(v.maVat)) && f(v) === true) return true;
    return false;
  };
  return {
    so: ds.length,
    quanh(x, z, r, toiDa) {
      const ra: Array<VatCanTron & { d: number }> = [];
      duyet(x, z, r, (v) => { const d = Math.hypot(v.x - x, v.z - z); if (d <= r) ra.push({ ...v, d }); });
      return ra.sort((a, b) => a.d - b.d).slice(0, toiDa).map(({ d: _d, ...v }) => v);
    },
    cham: (x, z, r) => duyet(x, z, r + 1, (v) => Math.hypot(v.x - x, v.z - z) < v.r + r),
    tat(ma, co) { if (co) tat.add(ma); else tat.delete(ma); },
  };
};

// ---------------------------------------------------------------- 4. va chạm xe - xe (xe người chơi)
/** Mức va chạm theo tốc độ tương đối (m/giây): < 1,5 chạm nhẹ (dừng), < 5 va (mảnh vỡ ít), còn lại va mạnh. */
export const mucVaCham = (toc: number): 0 | 1 | 2 => (toc < 1.5 ? 0 : toc < 5 ? 1 : 2);
/** Khoảng trống thật giữa thân xe (hộp gần đúng bằng nửa dài theo hướng chạy) và vật cản - âm là đã chạm. */
export const khoangHo = (xe: XeDangChay, v: VatCan): number => {
  const dx = v.x - xe.x; const dz = v.z - xe.z;
  const doc = Math.abs(dx * xe.fx + dz * xe.fz) - xe.dai / 2;
  const ngang = Math.abs(-dx * xe.fz + dz * xe.fx) - xe.rong / 2;
  return Math.max(doc, ngang) - v.r;
};
