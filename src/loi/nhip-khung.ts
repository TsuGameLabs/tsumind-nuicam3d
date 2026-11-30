/**
 * NT4 (30/11/2026) - NHỊP KHUNG + TỈ LỆ PHÂN GIẢI THEO THỜI GIAN KHUNG (mục 6.2 của
 * `docs/ke-hoach/KE_HOACH_NATIVE_29_11.md`). LÕI THUẦN - không DOM, không three.js, không `src/nen-tang/`.
 *
 * VÌ SAO CÓ TỆP NÀY khi `chat-luong.ts` đã có bộ thích ứng: bộ đó đo SỐ KHUNG MỖI GIÂY (trung bình 3 giây). Trung bình một
 * giây che mất đúng thứ người chơi cảm thấy - một khung 120 ms giữa ba mươi khung 16 ms vẫn ra "28 fps" nghe như ổn, mà tay
 * thì thấy giật. Chỉ tiêu mục 6.2 viết theo THỜI GIAN KHUNG (p99 <= 33 ms, không khung nào > 100 ms sau 10 giây đầu) nên
 * phần đo và phần điều khiển ở đây cũng tính theo thời gian khung:
 *   - `taoDoKhung`: phân vị p50 / p95 / p99 + khung lớn nhất, vành khuyên cố định -> KHÔNG cấp phát trong vòng lặp khung.
 *   - `taoTiLeDong`: hạ / nâng TỈ LỆ ĐIỂM ẢNH theo ngân sách thời gian khung của hạng máy (`src/loi/hang-may.ts`), có trễ.
 *   - `taoNhip`: nhịp khung (khóa 30 / 45 / 60) làm tròn về nửa nhịp thay vì trừ cứng 1,5 ms như `boKhung` của bản web.
 *
 * Bộ thích ứng cũ vẫn giữ nguyên việc đổi MỨC đồ họa (tầm nhìn, cây, bóng - thứ đổi chậm, một giây một lần là đủ); tệp này
 * chỉ lo phần đổi NHANH (tỉ lệ điểm ảnh, nhịp khung) mà mỗi khung đều phải nhìn thấy.
 */

/** Chỉ tiêu mục 6.2: thời gian khung p99 và trần tuyệt đối của một khung (ms). MỘT nguồn - `tools/dong-goi/chi-tieu-native.json` phải khớp (vitest NT4 kiểm). */
export const TRAN_P99_MS = 33;
export const TRAN_KHUNG_MS = 100;
/** Mục 6.2 chừa 10 giây đầu: lúc đó còn nạp ô địa hình / biên dịch vật liệu, khung dài là bình thường. */
export const GIAY_BO_QUA = 10;

export interface DoKhung {
  /** Ghi thời gian một khung (ms). Không cấp phát. */
  ghi: (ms: number) => void;
  so: () => number;
  /** Phân vị `q` (0..1) của cửa sổ đang giữ. Rỗng thì 0. */
  p: (q: number) => number;
  lonNhat: () => number;
  trungBinh: () => number;
  /** Số khung vượt `TRAN_KHUNG_MS` kể từ lần `xoa` gần nhất (tính CẢ khung đã rời cửa sổ). */
  soVuot: () => number;
  xoa: () => void;
}

/**
 * Cửa sổ đo thời gian khung. `so` = số khung giữ lại để tính phân vị (240 ~ bốn giây ở 60 khung/giây).
 * Hai mảng cố định: `mau` là vành khuyên, `tam` là chỗ sắp xếp - không tạo mảng mới mỗi lần đo.
 */
export const taoDoKhung = (so = 240): DoKhung => {
  const n = Math.max(1, Math.floor(so));
  const mau = new Float64Array(n);
  const tam = new Float64Array(n);
  let dem = 0;
  let i = 0;
  let lon = 0;
  let tong = 0;
  let vuot = 0;
  return {
    ghi(ms) {
      if (!Number.isFinite(ms) || ms < 0) return;
      // Mẫu bị đẩy ra khỏi vành khuyên thì trừ khỏi tổng - trung bình luôn là của đúng cửa sổ đang giữ.
      if (dem >= n) tong -= mau[i];
      mau[i] = ms;
      i = (i + 1) % n;
      dem += 1;
      tong += ms;
      if (ms > lon) lon = ms;
      if (ms > TRAN_KHUNG_MS) vuot += 1;
    },
    so: () => Math.min(dem, n),
    p(q) {
      const c = Math.min(dem, n);
      if (c === 0) return 0;
      tam.set(mau.subarray(0, c));
      tam.subarray(0, c).sort();
      const k = Math.min(c - 1, Math.max(0, Math.ceil(Math.min(1, Math.max(0, q)) * c) - 1));
      return tam[k];
    },
    lonNhat: () => lon,
    trungBinh: () => (dem === 0 ? 0 : tong / Math.min(dem, n)),
    soVuot: () => vuot,
    xoa() { dem = 0; i = 0; lon = 0; tong = 0; vuot = 0; },
  };
};

/** Ngân sách thời gian một khung (ms) để đạt `fps`. */
export const nganSachKhung = (fps: number): number => (Number.isFinite(fps) && fps > 0 ? 1000 / fps : 1000 / 60);

export interface ThamSoTiLeDong {
  /** Chỉ tiêu khung/giây của hạng máy (`docHangMay(...).fps`). */
  chiTieuFps: number;
  /** Trần tỉ lệ (thường 1 = đầy đủ theo mức đồ họa). */
  tran?: number;
  /** Sàn tỉ lệ - dưới đây ảnh vỡ hạt, không đáng đổi lấy khung hình. */
  san?: number;
  buoc?: number;
  /** Số khung mỗi lượt xét (mặc định 30 - nửa giây ở 60 khung/giây). */
  cuaSo?: number;
  /** Số lượt xét DƯ liền nhau mới nâng một bậc. */
  duLien?: number;
}

export interface TiLeDong {
  /** Gọi MỖI KHUNG với thời gian khung (ms). Trả tỉ lệ MỚI khi cần đổi, không thì `null`. */
  ghi: (ms: number) => number | null;
  tiLe: () => number;
  /** Đặt lại tỉ lệ từ ngoài (đổi mức đồ họa -> về đầy đủ của mức mới). */
  dat: (t: number) => void;
  nganSach: () => number;
  /** Đổi chỉ tiêu (hạ trần khung hình khi tiết kiệm pin, hoặc đổi hạng sau khi đo thật). */
  datChiTieu: (fps: number) => void;
  /** p95 của lượt xét vừa xong (ms) - cho nhật ký / bài thử. */
  p95: () => number;
}

/** Quá ngân sách bao nhiêu thì hạ (1,10 = chậm hơn 10 %) và dưới bao nhiêu thì coi là DƯ sức. */
const QUA = 1.1;
const DU = 0.75;
/** Chậm gấp hơn ngần này thì hạ HAI bậc một lượt (máy đang tụt hẳn, hạ từng bậc là chịu giật thêm mấy lượt). */
const QUA_NHIEU = 1.6;
const DU_LIEN_TOI_DA = 16;

/**
 * TỈ LỆ PHÂN GIẢI ĐỘNG theo thời gian khung. Chống dao động bằng ba thứ: ngưỡng hạ / nâng cách xa nhau (1,10 và 0,75 ngân
 * sách), nghỉ một lượt sau mỗi lần đổi, và "nâng rồi phải hạ ngay" thì số lượt chờ nâng nhân đôi (tối đa 16 lượt).
 * THUẦN - đồng hồ là số khung đã ghi.
 */
export const taoTiLeDong = (ts: ThamSoTiLeDong): TiLeDong => {
  const tran = ts.tran ?? 1;
  const san = Math.min(ts.san ?? 0.5, tran);
  const buoc = ts.buoc ?? 0.05;
  const cuaSo = Math.max(2, Math.floor(ts.cuaSo ?? 30));
  const duLien0 = Math.max(1, Math.floor(ts.duLien ?? 4));
  const do_ = taoDoKhung(cuaSo);
  let nganSach = nganSachKhung(ts.chiTieuFps);
  let tiLe = tran;
  let khung = 0;
  let du = 0;
  let duLien = duLien0;
  let luotNang = -1e9;
  let luot = 0;
  let nghi = true;
  let p95 = 0;
  const lam = (x: number): number => Math.round(Math.min(tran, Math.max(san, x)) * 100) / 100;
  return {
    tiLe: () => tiLe,
    nganSach: () => nganSach,
    p95: () => p95,
    dat(t) { tiLe = lam(t); du = 0; khung = 0; do_.xoa(); nghi = true; },
    datChiTieu(fps) { nganSach = nganSachKhung(fps); du = 0; khung = 0; do_.xoa(); },
    ghi(ms) {
      do_.ghi(ms);
      khung += 1;
      if (khung < cuaSo) return null;
      khung = 0;
      p95 = do_.p(0.95);
      do_.xoa();
      luot += 1;
      // Lượt ngay sau khi đổi tỉ lệ: ảnh mới cần vài khung để ổn định, số đo của nó không dùng được.
      if (nghi) { nghi = false; return null; }
      if (p95 > nganSach * QUA) {
        if (tiLe <= san) { du = 0; return null; }
        if (luot - luotNang <= 2) duLien = Math.min(DU_LIEN_TOI_DA, duLien * 2);
        tiLe = lam(tiLe - buoc * (p95 > nganSach * QUA_NHIEU ? 2 : 1));
        du = 0;
        nghi = true;
        return tiLe;
      }
      if (p95 < nganSach * DU) {
        du += 1;
        if (du >= duLien && tiLe < tran) {
          tiLe = lam(tiLe + buoc);
          du = 0;
          luotNang = luot;
          nghi = true;
          return tiLe;
        }
        return null;
      }
      du = 0;
      return null;
    },
  };
};

export interface Nhip {
  /** Khung `bayGio` (ms, cùng gốc với `requestAnimationFrame`) có nên VẼ không. */
  nen: (bayGio: number) => boolean;
  dat: (fps: number) => void;
  tran: () => number;
  /** Nhịp màn hình ước lượng được (ms) - khoảng cách NHỎ NHẤT giữa hai lượt gọi. 0 = chưa đủ số đo. */
  nhipManHinh: () => number;
}

/** Dung sai của nhịp: một phần tư nhịp màn hình, kẹp trong [1,5; 4] ms. */
export const dungSaiNhip = (nhipManHinh: number): number => Math.min(4, Math.max(1.5, (nhipManHinh > 0 ? nhipManHinh : 16.7) / 4));

/**
 * NHỊP KHUNG (khóa 30 / 45 / 60 khung/giây: tiết kiệm pin, màn hình 90 / 120 Hz, chế độ rảnh).
 *
 * Khác `boKhung` của bản web (trừ CỨNG 1,5 ms): dung sai ở đây tính theo NHỊP MÀN HÌNH đo được. Vì sao đổi: `requestAnimationFrame`
 * trên WebView Android không đều - cùng một màn 60 Hz mà khoảng cách hai khung dao động 13..20 ms. Trừ cứng 1,5 ms thì mỗi khung
 * tới sớm hơn 15,2 ms bị BỎ, khung sau phải chờ gần hai nhịp: đó đúng là kiểu giật "cứ vài giây nấc một cái" mà chỉ tiêu mục 6.2
 * (không khung nào > 100 ms) bắt phải tránh. Lấy dung sai = 1/4 nhịp màn hình thì nhịp dao động vẫn vẽ đủ, mà vẫn KHÔNG BAO GIỜ
 * vượt trần đã khóa (dung sai < nửa nhịp nên không bao giờ vẽ hai khung trong một nhịp).
 *
 * Mốc tính từ khung VỪA VẼ (không cộng dồn mốc hẹn) nên sai số không tích lại. Nghẽn lâu thì khung kế vẽ ngay rồi lấy mốc mới -
 * không vẽ dồn cho kịp (vẽ dồn chỉ làm nghẽn thêm). THUẦN.
 */
export const taoNhip = (tranFps = 0): Nhip => {
  let fps = Number.isFinite(tranFps) && tranFps > 0 ? tranFps : 0;
  let lanVe = -1;
  let truocGoi = -1;
  let nhip = 0;
  return {
    tran: () => fps,
    nhipManHinh: () => nhip,
    dat(f) { fps = Number.isFinite(f) && f > 0 ? f : 0; lanVe = -1; },
    nen(bayGio) {
      // Nhịp màn hình = khoảng cách NHỎ NHẤT giữa hai lượt gọi (khoảng cách lớn là khung bị nghẽn, không phải nhịp).
      if (truocGoi >= 0) { const d = bayGio - truocGoi; if (d > 0.5 && (nhip === 0 || d < nhip)) nhip = d; }
      truocGoi = bayGio;
      if (fps <= 0) { lanVe = bayGio; return true; }
      if (lanVe < 0 || bayGio < lanVe) { lanVe = bayGio; return true; }
      if (bayGio - lanVe < 1000 / fps - dungSaiNhip(nhip)) return false;
      lanVe = bayGio;
      return true;
    },
  };
};
