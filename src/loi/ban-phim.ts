/**
 * BÀN PHÍM CHỐNG BỘ GÕ TIẾNG VIỆT (đợt 4, Phase A1) - phần THUẦN, không đụng DOM.
 *
 * Lỗi người dùng báo 15/10/2026: bật Telex (Unikey / EVKey / bộ gõ của Windows) rồi giữ W/A/S/D thì nhân vật đi giật, dừng đột ngột.
 * Gốc rễ: bộ gõ chặn phím ở tầng hệ điều hành rồi gửi ký tự thay thế. Giữ W trong Telex = chuỗi gói "ư" (VK_PACKET), MỖI gói là
 * một cặp keydown + keyup liền nhau, `code` RỖNG, và giữa gói đầu với gói lặp thứ hai có quãng nghỉ ~0,5 giây (độ trễ lặp phím của
 * hệ điều hành). Trang đọc `e.code` thì không thấy phím nào; đọc theo keydown/keyup thì nhân vật đi một nhịp rồi đứng.
 *
 * Cách sửa: (1) `maPhim` suy mã phím vật lý từ cả `code`, `keyCode` lẫn KÝ TỰ mà bộ gõ gửi ra ("ư" -> W, "á" -> S, "đ" -> D...);
 * (2) `BoGiuPhim` coi phím do bộ gõ gửi là đang GIỮ cho tới khi hết hạn (gia hạn mỗi gói lặp), bỏ qua keyup giả của nó; phím thật
 * nhả sau 40 ms và huỷ nếu keydown tới lại ngay (một số bộ gõ chèn keyup giả giữa chuỗi lặp); (3) chỉ báo "bấm MỚI" khi phím đổi
 * từ nhả sang giữ, nên phím bật / tắt (X, V, B...) không nhảy liên tục theo gói lặp.
 */

export interface SuKienPhim {
  code?: string;
  key?: string;
  keyCode?: number;
}

/** Dấu thanh -> phím Telex sinh ra nó (dấu là phím bấm CUỐI cùng, nên ưu tiên trước dấu mũ / móc). */
const DAU_THANH: Record<string, string> = { '́': 'KeyS', '̀': 'KeyF', '̉': 'KeyR', '̃': 'KeyX', '̣': 'KeyJ' };
const MOC = new Set(['̛', '̆']); // ư ơ (móc), ă (trăng) - Telex gõ bằng W
const MU = '̂'; // â ê ô - Telex gõ bằng chính nguyên âm lặp lại

const tuKeyCode = (k: number | undefined): string | null => {
  if (k === undefined) return null;
  if (k >= 65 && k <= 90) return `Key${String.fromCharCode(k)}`;
  if (k >= 48 && k <= 57) return `Digit${k - 48}`;
  return ({ 32: 'Space', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 16: 'ShiftLeft', 9: 'Tab', 27: 'Escape' } as Record<number, string>)[k] ?? null;
};

const tuKyTu = (key: string | undefined): string | null => {
  if (!key || [...key].length !== 1) return null;
  const k = key.toLowerCase();
  if (k === 'đ') return 'KeyD';
  if (k === ' ') return 'Space';
  if (/^[a-z]$/.test(k)) return `Key${k.toUpperCase()}`;
  if (/^[0-9]$/.test(k)) return `Digit${k}`;
  const tach = k.normalize('NFD');
  const goc = tach[0];
  if (!/^[a-z]$/.test(goc)) return null;
  for (const d of tach.slice(1)) if (DAU_THANH[d]) return DAU_THANH[d];
  for (const d of tach.slice(1)) if (MOC.has(d)) return 'KeyW';
  if (tach.includes(MU)) return `Key${goc.toUpperCase()}`;
  return null;
};

/** Mã phím của sự kiện có `code` thật (bộ gõ không chen vào). */
const coMaThat = (e: SuKienPhim) => Boolean(e.code) && e.code !== 'Unidentified';

/**
 * Mã phím vật lý kiểu `KeyboardEvent.code` ('KeyW', 'Space'...) hoặc `null` khi không suy được (bỏ qua sự kiện).
 * `code` thật thắng (bộ gõ TSF của Windows vẫn giữ `code` dù `key === 'Process'`); rồi tới ký tự bộ gõ gửi ra; cuối cùng `keyCode`.
 */
export const maPhim = (e: SuKienPhim): string | null => {
  if (coMaThat(e)) return e.code as string;
  const kt = tuKyTu(e.key);
  if (kt) return kt;
  if (e.keyCode === 229 || e.keyCode === 231 || e.keyCode === 0) return null; // 229 = đang soạn, 231 = gói ký tự: không biết phím nào
  return tuKeyCode(e.keyCode);
};

/** Sự kiện do bộ gõ phát ra (không có `code` thật) - keyup của nó là GIẢ, không dùng để nhả phím. */
export const doBoGo = (e: SuKienPhim): boolean => !coMaThat(e);

export interface KetQuaNhan {
  ma: string | null;
  /** Phím vừa đổi từ nhả sang giữ (dùng cho phím tắt bật / tắt). */
  moi: boolean;
}

export class BoGiuPhim {
  private giuPhim = new Map<string, { hetHan: number; boGo: boolean; lap: boolean; daNha?: boolean }>();

  /**
   * @param treThat  ms giữ thêm sau keyup THẬT (huỷ nếu keydown tới lại) - chống keyup giả chèn giữa chuỗi lặp.
   * @param treDau   ms giữ sau gói ĐẦU của bộ gõ - phải dài hơn độ trễ lặp phím của hệ điều hành (mặc định Windows 500 ms).
   * @param treLap   ms giữ sau mỗi gói LẶP của bộ gõ (nhịp lặp ~33 ms).
   */
  constructor(private treThat = 40, private treDau = 650, private treLap = 140) {}

  nhan(e: SuKienPhim, t: number): KetQuaNhan {
    const ma = maPhim(e);
    if (!ma) return { ma: null, moi: false };
    const cu = this.giuPhim.get(ma);
    const boGo = doBoGo(e);
    if (boGo) {
      const lap = Boolean(cu);
      this.giuPhim.set(ma, { hetHan: t + (lap ? this.treLap : this.treDau), boGo: true, lap });
      return { ma, moi: !cu };
    }
    // Phím thật: keydown tới SAU một keyup thật là lần bấm MỚI (bấm X ba lần thật nhanh = ba lần), kể cả khi hạn nhả 40 ms chưa hết.
    this.giuPhim.set(ma, { hetHan: Infinity, boGo: false, lap: Boolean(cu) });
    return { ma, moi: !cu || Boolean(cu.daNha) || cu.boGo };
  }

  nha(e: SuKienPhim, t: number): void {
    const ma = maPhim(e);
    if (!ma) return;
    const cu = this.giuPhim.get(ma);
    if (!cu || doBoGo(e) || cu.boGo) return; // keyup của bộ gõ là giả: để hạn tự hết
    cu.hetHan = t + this.treThat;
    cu.daNha = true;
  }

  /** Nhả mọi phím đã hết hạn. Trả về có phím nào vừa nhả không. */
  nhip(t: number): boolean {
    let doi = false;
    for (const [ma, g] of this.giuPhim) if (g.hetHan <= t) { this.giuPhim.delete(ma); doi = true; }
    return doi;
  }

  /** Mốc hết hạn gần nhất (để hẹn giờ gọi `nhip`), `Infinity` nếu không có. */
  hanGanNhat(): number {
    let h = Infinity;
    for (const g of this.giuPhim.values()) h = Math.min(h, g.hetHan);
    return h;
  }

  co(...ma: string[]): boolean { return ma.some((m) => this.giuPhim.has(m)); }

  /** Đã thấy sự kiện của bộ gõ (để nhắc người chơi chuyển kiểu gõ một lần). */
  coBoGo(): boolean { for (const g of this.giuPhim.values()) if (g.boGo) return true; return false; }

  xoaHet(): void { this.giuPhim.clear(); }
}
