/**
 * THỦY VÂN MÀN TẢI (kế hoạch U1, 23/10/2026): LUÔN HIỆN trên `#tai` (không theo công tắc studio) - chữ lặp chéo mờ + một khối thông
 * tin rõ ở góc dưới (phiên bản, trình duyệt / HĐH, loại / mẫu máy, màn hình, GPU, ngôn ngữ / múi giờ, giờ chạy, mã truy vết). Không IP.
 *  - Xin mã truy vết NGAY (`POST /api/truy-vet`) và CHIA SẺ Promise cho lớp B1 (`ganThuyVan({ maSan })`) - một phiên một mã.
 *  - GPU: màn tải chạy trước bộ dựng hình -> KHÔNG tạo ngữ cảnh WebGL riêng; `datGpu` nhận tên khi trò chơi đã đọc được.
 *  - UA-CH `getHighEntropyValues` (chỉ Chromium, Promise) -> hiện dần; không có thì giữ kết quả phân tích UA.
 *  - Tự dựng lại khi bị gỡ / ẩn / đổi kiểu bằng `giuLop` (chung với B1). Gỡ khi `go()` (màn tải xong).
 */
import { docThongTinMay, dongThuyVanTai, type UaData } from '../loi/thong-tin-may';
import { dinhDangMa, type TrangBaoMat } from '../loi/thuy-van';
import { dungLai, giuLop, kieuCung, veThuyVan, xinMaCongKhai, type KetQuaMa } from './ve-thuy-van';

export interface ThuyVanTai {
  /** Mã truy vết của phiên (chia cho lớp B1). */
  ma: Promise<KetQuaMa>;
  datGpu: (ten: string | null) => void;
  go: () => void;
}

const KIEU_NEN = kieuCung('position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;display:block;visibility:visible;opacity:1;margin:0;padding:0;border:0;transform:none;filter:none;clip-path:none');
// H1 (26/10/2026): chữ >= 14 px CSS, nền tối ĐẶC 0,8, chữ trắng ngà không viền / bóng (hết "loang"), tương phản ~15:1; phông hệ
// thống (phông đơn cách của máy dựng dấu tiếng Việt lệch). Hộp nằm TRÊN canvas thủy vân (cùng z-index, gắn sau) - chữ chéo không đè lên.
// Rộng tối đa còn chừa chỗ cho khối màn tải ở giữa (22rem): `50vw - 12.5rem` - màn rộng hạ khối xuống đáy cũng không chồng.
const KIEU_KHOI = kieuCung('position:absolute;left:calc(0.75rem + var(--at-trai, 0px));bottom:calc(0.75rem + var(--at-duoi, 0px));z-index:3;pointer-events:none;display:block;visibility:visible;opacity:1;margin:0;padding:0.6rem 0.8rem;border:0;border-radius:10px;max-width:min(26rem, 46vw, max(15rem, calc(50vw - 12.5rem)), calc(100% - 1.5rem));box-sizing:border-box;background:rgb(2 6 23 / 0.8);color:rgb(254 252 232);text-shadow:none;box-shadow:none;font:500 max(14px, min(0.95rem, 1.6vmin + 0.45rem))/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;font-variant-numeric:tabular-nums;text-align:left;white-space:pre-line;overflow-wrap:anywhere;transform:none;filter:none;clip-path:none;user-select:none');
const TV = { kieu: 'lap', goc: -30, doMo: 10 } as const;

export const ganThuyVanTai = (goc: HTMLElement, o: { trang: TrangBaoMat; phienBan: string }): ThuyVanTai => {
  const ma = xinMaCongKhai(o.trang);
  let chuMa: string | null = null;
  let uaData: UaData | undefined;
  let gpu: string | null = null;
  const nav = navigator as Navigator & { userAgentData?: UaData & { getHighEntropyValues?: (k: string[]) => Promise<UaData> } };
  const tt = () => docThongTinMay(navigator.userAgent, uaData, { w: screen.width, h: screen.height, dpr: devicePixelRatio || 1 }, gpu,
    navigator.language || '', (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } })());

  const cv = document.createElement('canvas');
  const khoi = document.createElement('div');
  for (const el of [cv, khoi]) el.setAttribute('aria-hidden', 'true');
  let tat = false;
  const veNen = () => {
    if (tat) return;
    dungLai(cv, KIEU_NEN, goc);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(goc.clientWidth * dpr)); const h = Math.max(1, Math.round(goc.clientHeight * dpr));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, w, h);
    const t = tt();
    veThuyVan(g, w, h, TV, ['BẢN THỬ KỸ THUẬT', o.phienBan.trim(), `${t.trinhDuyet} · ${t.heDieuHanh}`, chuMa ?? ''].filter(Boolean), dpr);
  };
  const veKhoi = () => {
    if (tat) return;
    dungLai(khoi, KIEU_KHOI, goc);
    const s = dongThuyVanTai(tt(), o.phienBan, chuMa, new Date()).join('\n');
    if (khoi.textContent !== s) khoi.textContent = s;
  };
  const veHet = () => { veNen(); veKhoi(); };
  veHet();
  const giuNen = giuLop(cv, goc, veNen, { lech: () => cv.width !== Math.round(goc.clientWidth * Math.min(2, devicePixelRatio || 1)) });
  const giuKhoi = giuLop(khoi, goc, veKhoi);
  const dongHo = window.setInterval(veKhoi, 1000);
  addEventListener('resize', giuNen.henVe);
  void ma.then((k) => { if (k) { chuMa = dinhDangMa(k.ma); veHet(); } });
  void nav.userAgentData?.getHighEntropyValues?.(['platformVersion', 'model', 'fullVersionList'])
    .then((d) => { uaData = { ...d, brands: nav.userAgentData?.brands, mobile: nav.userAgentData?.mobile }; veHet(); }).catch(() => undefined);

  return {
    ma,
    datGpu: (ten) => { if (ten && ten !== gpu) { gpu = ten; veKhoi(); } },
    go: () => {
      tat = true;
      giuNen.huy(); giuKhoi.huy(); clearInterval(dongHo); removeEventListener('resize', giuNen.henVe);
      cv.remove(); khoi.remove();
    },
  };
};
