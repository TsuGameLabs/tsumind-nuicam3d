/**
 * QUẢN LÝ LỚP NỔI (U2, 11/11/2026 - kế hoạch 11/11 mục 4) - phần THUẦN, không three.js / DOM.
 *
 * Trước U2 mỗi hộp thoại tự `showModal()` / `show()` và tự `close()`: trên điện thoại cầm DỌC vùng chơi bị quay 90 độ nên hộp phải
 * mở KHÔNG modal (`show`) - lúc đó trình duyệt không chặn nút phía sau, bấm "Cài đặt" rồi "Nhân vật" là HAI hộp cùng mở, chồng lên
 * nhau. Nay mọi hộp / popover đăng ký vào MỘT ngăn xếp ở đây:
 *   - `doc-quyen` (Cài đặt, Nhân vật, Bản đồ lớn, Địa danh, Album, Hướng dẫn, popover Thời gian): mở cái mới thì ĐÓNG hết cái cũ.
 *   - `xep` (hộp con: "Góp ý cảnh báo sai" mở từ thẻ nhắc vi phạm, "Xem ảnh" mở từ Album): ĐẨY lên trên, cái dưới vẫn mở; đóng cái
 *     dưới thì mọi cái nằm trên nó đóng theo.
 *   - KHOÁ THEO KHUNG (`KHOA_MO_MS`): hai lượt mở sát nhau (bấm nhanh hai nút, hoặc `pointerdown` + `click` cùng bắn) thì lượt sau
 *     bị bỏ. Chuyển hộp theo chủ ý (Cài đặt -> Hướng dẫn) gọi với `chanNhanh = false` nên không bị khóa.
 * `kepLopNoi` kẹp popover trong `visualViewport` + vùng an toàn (tai thỏ, thanh điều hướng) - bàn phím ảo đẩy khung lên thì popover
 * đi theo, không bao giờ tràn khỏi màn.
 */
export type KieuLop = 'modal' | 'popover';
export type LuatLop = 'doc-quyen' | 'xep';

export interface MucLop {
  readonly ma: string;
  readonly kieu: KieuLop;
  readonly luat: LuatLop;
}

/** Ngăn xếp lớp nổi + mốc lượt mở gần nhất (ms, cùng gốc thời gian với `bayGio` truyền vào). */
export interface NganLop {
  readonly ngan: readonly MucLop[];
  readonly mocMo: number;
}

export const NGAN_RONG: NganLop = { ngan: [], mocMo: -Infinity };

/** Hai lượt mở cách nhau dưới mức này = bấm nhanh / sự kiện bắn hai lần -> bỏ lượt sau. */
export const KHOA_MO_MS = 200;

export interface KetQuaLop {
  readonly ngan: NganLop;
  /** Mã các lớp phải ĐÓNG (theo đúng thứ tự trên xuống dưới). */
  readonly dong: readonly string[];
  /** Có mở lớp mới hay không (`false` = đã mở sẵn, hoặc bị khóa bấm nhanh). */
  readonly moRa: boolean;
}

export const dangMo = (tt: NganLop, ma: string): boolean => tt.ngan.some((m) => m.ma === ma);

export const tren = (tt: NganLop): MucLop | null => tt.ngan[tt.ngan.length - 1] ?? null;

/** Mở một lớp. `bayGio` = `performance.now()`; `chanNhanh = false` cho lượt chuyển hộp theo chủ ý (không phải người bấm nhanh). */
export const moLop = (tt: NganLop, muc: MucLop, bayGio: number, chanNhanh = true): KetQuaLop => {
  if (dangMo(tt, muc.ma)) return { ngan: tt, dong: [], moRa: false };
  if (chanNhanh && bayGio - tt.mocMo < KHOA_MO_MS) return { ngan: tt, dong: [], moRa: false };
  // `xep` vẫn đóng mọi popover đang mở: popover là lớp phụ trợ, không bao giờ nằm dưới một hộp khác.
  const bo = muc.luat === 'doc-quyen' ? tt.ngan : tt.ngan.filter((m) => m.kieu === 'popover');
  const dong = [...bo].reverse().map((m) => m.ma);
  const giu = tt.ngan.filter((m) => !dong.includes(m.ma));
  return { ngan: { ngan: [...giu, muc], mocMo: bayGio }, dong, moRa: true };
};

/** Đóng một lớp VÀ mọi lớp đang nằm trên nó. Lớp không có trong ngăn: không làm gì. */
export const dongLop = (tt: NganLop, ma: string): KetQuaLop => {
  const i = tt.ngan.findIndex((m) => m.ma === ma);
  if (i < 0) return { ngan: tt, dong: [], moRa: false };
  const dong = tt.ngan.slice(i).reverse().map((m) => m.ma);
  return { ngan: { ngan: tt.ngan.slice(0, i), mocMo: tt.mocMo }, dong, moRa: false };
};

/**
 * ĐỒNG BỘ VỚI DOM THẬT. `<dialog>` phát sự kiện `close` KHÔNG đồng bộ (Chromium xếp vào hàng đợi tác vụ): máy yếu vẽ 1-3 khung/giây
 * thì tác vụ đó nằm chờ sau công việc WebGL hàng trăm mili giây - đo 11/11/2026 trên máy thử có lượt KHÔNG hề chạy trong nửa giây.
 * Vậy ngăn xếp không được tin một mình sự kiện: trước MỖI thao tác, lớp nào trình duyệt đã đóng (Esc, nút Đóng, `close()` ở nơi
 * khác) thì bỏ khỏi ngăn - và bỏ luôn những lớp nằm TRÊN nó (hộp con không còn chỗ dựa). `dong` trả về các lớp vẫn đang mở để
 * người gọi đóng thật.
 */
export const locConMo = (tt: NganLop, conMo: (ma: string) => boolean): KetQuaLop => {
  const i = tt.ngan.findIndex((m) => !conMo(m.ma));
  if (i < 0) return { ngan: tt, dong: [], moRa: false };
  const bo = tt.ngan.slice(i);
  return { ngan: { ngan: tt.ngan.slice(0, i), mocMo: tt.mocMo }, dong: [...bo].reverse().filter((m) => conMo(m.ma)).map((m) => m.ma), moRa: false };
};

/** Đóng lớp TRÊN CÙNG (phím Esc, bấm ra ngoài). */
export const dongTren = (tt: NganLop): KetQuaLop => {
  const t = tren(tt);
  return t === null ? { ngan: tt, dong: [], moRa: false } : dongLop(tt, t.ma);
};

/** Đóng HẾT (vào chế độ ảnh, ẩn giao diện, mất kết nối). */
export const dongHetLop = (tt: NganLop): KetQuaLop =>
  ({ ngan: { ngan: [], mocMo: tt.mocMo }, dong: [...tt.ngan].reverse().map((m) => m.ma), moRa: false });

/** Khung nhìn thật (`visualViewport`: `offsetLeft` / `offsetTop` / `width` / `height`). */
export interface KhungNhin { trai: number; tren: number; rong: number; cao: number }
/** Vùng an toàn của thiết bị (tai thỏ, thanh điều hướng) - px. */
export interface LeAnToan { tren: number; phai: number; duoi: number; trai: number }

/**
 * Chỗ đặt một popover neo vào ô `neo` (tọa độ trong khung nhìn): mặc định nằm DƯỚI ô và căn mép phải theo ô (ô giờ sát mép phải
 * màn); `canh = 'trai'` thì mở SANG PHẢI từ mép trái ô neo (menu ngữ cảnh mở tại điểm bấm). Không đủ chỗ dưới thì lật lên trên;
 * vẫn không đủ thì kẹp vào trong khung. Popover rộng / cao hơn cả khung thì ghim vào mép trên-trái (còn thấy tiêu đề, cuộn được).
 */
export const kepLopNoi = (
  neo: { trai: number; tren: number; rong: number; cao: number },
  co: { rong: number; cao: number },
  khung: KhungNhin,
  le: LeAnToan,
  cach = 8,
  /**
   * Căn theo mép nào của ô neo. `phai` (mặc định): mép PHẢI popover trùng mép phải ô neo - đúng cho ô giờ nằm sát mép phải màn.
   * `trai`: mép TRÁI trùng mép trái ô neo, tức MỞ SANG PHẢI - đúng cho menu ngữ cảnh mở tại điểm bấm (U4).
   */
  canh: 'phai' | 'trai' = 'phai',
): { x: number; y: number; duoi: boolean } => {
  const xTu = khung.trai + le.trai + cach;
  const xDen = khung.trai + khung.rong - le.phai - cach - co.rong;
  const yTu = khung.tren + le.tren + cach;
  const yDen = khung.tren + khung.cao - le.duoi - cach - co.cao;
  const duoi = neo.tren + neo.cao + cach <= yDen || neo.tren - cach - co.cao < yTu;
  const y = duoi ? neo.tren + neo.cao + cach : neo.tren - cach - co.cao;
  const x = canh === 'trai' ? neo.trai : neo.trai + neo.rong - co.rong;
  return { x: Math.min(Math.max(x, xTu), Math.max(xTu, xDen)), y: Math.min(Math.max(y, yTu), Math.max(yTu, yDen)), duoi };
};
