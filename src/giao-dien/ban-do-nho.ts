/**
 * BẢN ĐỒ NHỎ (Giai đoạn 1, mục 7.3): canvas 2D tự vẽ từ CHÍNH dữ liệu của dự án (lưới độ cao tô bóng + ranh giới + hồ + địa
 * danh) - không dùng tile của bên thứ ba. Nền vẽ MỘT lần; mỗi khung hình chỉ vẽ lại mũi tên vị trí người chơi.
 *
 * TT1 (c), 12/11/2026 - BẢN ĐỒ LỚN có BA KIỂU NỀN (Vệ tinh / Địa hình / Đường sá, xem `loi/ban-do-kieu.ts`): nền của mỗi kiểu
 * dựng MỘT lần rồi giữ lại, đổi kiểu không phải tính lại. Tuyến đường + nhãn hiện dần theo mức phóng (cấp đường lớn trước).
 */
import type { DiaHinh } from '../loi/dia-hinh';
import type { RanhGioi } from '../loi/ranh-gioi';
import type { Ho } from '../loi/nuoc';
import { MAU_LOAI, type Poi } from '../loi/poi';
import { hienDuong, hienNhanDuong, hienNhanPoi, netDuong, type KieuBanDo } from '../loi/ban-do-kieu';

/** Tuyến đường cho bản đồ (đúng phần `duong.json` / gói thế giới mà bản đồ cần). */
export interface DuongBanDo { cap: string; rong: number; ten?: string | null; diem: Array<[number, number]> }

export interface BanDoNho {
  ve: (x: number, z: number, huong: number) => void;
  /** Tọa độ điểm ảnh của canvas (đã tính tỉ lệ hiển thị) -> tọa độ cảnh. Dùng cho bản đồ lớn: bấm để dịch chuyển. */
  tuDiemAnh: (px: number, py: number) => [number, number];
  /** Bản đồ lớn: nhân độ phóng với `heSo` quanh điểm ảnh (px, py) - điểm dưới con trỏ / giữa hai ngón đứng yên. */
  phong: (heSo: number, px: number, py: number) => void;
  /** Bản đồ lớn: kéo nội dung đi (dx, dy) điểm ảnh canvas. */
  keo: (dx: number, dy: number) => void;
  /** Bản đồ lớn: đặt tâm khung nhìn (tọa độ cảnh); `k` = độ phóng (bỏ trống = giữ). */
  datTam: (x: number, z: number, k?: number) => void;
  /** Độ phóng hiện tại (1 = thấy toàn xã). */
  doPhong: () => number;
  /** TT1 (c): đổi kiểu nền bản đồ lớn (Vệ tinh / Địa hình / Đường sá). */
  datKieu: (k: KieuBanDo) => void;
  /** Kiểu nền đang dùng. */
  kieuDang: () => KieuBanDo;
  /** Số nét / nhãn của lượt vẽ gần nhất + số lượt đã vẽ - cho bài thử trình duyệt (cấp đường lớn hiện trước khi phóng to). */
  soDo: () => { duong: number; nhanDuong: number; nhanPoi: number; luot: number };
}

/** Giới hạn độ phóng của bản đồ lớn. */
export const PHONG_TOI_DA = 12;

/**
 * KHUNG NHÌN của bản đồ (THUẦN - phép thử đơn vị): độ phóng `k` trong [1, PHONG_TOI_DA], tâm (vx, vz) bị kẹp trong hình chữ nhật
 * của địa hình - kéo mấy cũng không trôi mất bản đồ.
 */
export const kepKhung = (k: number, vx: number, vz: number, d: Pick<DiaHinh, 'x0' | 'z0' | 'rong' | 'dai'>): { k: number; vx: number; vz: number } => {
  const kk = Math.min(PHONG_TOI_DA, Math.max(1, k));
  return { k: kk, vx: Math.min(d.x0 + d.rong, Math.max(d.x0, vx)), vz: Math.min(d.z0 + d.dai, Math.max(d.z0, vz)) };
};

/** Màu nét của từng kiểu nền: vỏ (viền ngoài) + lòng đường + màu mặt nước. */
const MAU_KIEU: Record<KieuBanDo, { vo: string; long: string; nuoc: string }> = {
  've-tinh': { vo: 'rgba(15, 23, 42, 0.6)', long: '#f1f5f9', nuoc: 'rgba(47, 127, 184, 0.55)' },
  'dia-hinh': { vo: 'rgba(60, 35, 12, 0.55)', long: '#ffe0b2', nuoc: '#2f7fb8' },
  'duong-sa': { vo: '#c3bcae', long: '#ffffff', nuoc: '#a9cfe6' },
};

/** `lon` = bản đồ lớn trong hộp thoại: có thu phóng, nền dựng ở độ phân giải gấp đôi, tên địa danh hiện khi đã phóng to. */
export const taoBanDoNho = (
  khung: HTMLCanvasElement, d: DiaHinh, ranh: RanhGioi, ho: Ho[], poi: Poi[], lon = false,
  phu: { duong?: DuongBanDo[]; anh?: CanvasImageSource | null } = {},
): BanDoNho => {
  const W = khung.width;
  const H = khung.height;
  const N = lon ? 2 : 1;
  const tl = Math.min(W / d.rong, H / d.dai);
  const lx = (W - d.rong * tl) / 2;
  const lz = (H - d.dai * tl) / 2;
  // Khung nhìn: tâm (vx, vz) và độ phóng k. k = 1 và tâm giữa địa hình cho đúng hình bản đồ nhỏ như trước.
  let kv = { k: 1, vx: d.x0 + d.rong / 2, vz: d.z0 + d.dai / 2 };
  let kieu: KieuBanDo = 'dia-hinh';
  const duong = phu.duong ?? [];
  const dem = { duong: 0, nhanDuong: 0, nhanPoi: 0, luot: 0 };
  const sx = (x: number) => W / 2 + (x - kv.vx) * tl * kv.k;
  const sz = (z: number) => H / 2 + (z - kv.vz) * tl * kv.k;
  // Nền raster vẽ MỘT lần theo khung gốc (k = 1), ở độ phân giải N lần.
  const nx = (x: number) => (lx + (x - d.x0) * tl) * N;
  const nz = (z: number) => (lz + (z - d.z0) * tl) * N;

  // Nền "Địa hình": màu theo độ cao + bóng đổ từ tây bắc (so độ cao với ô bên trái-trên). `nhat` = nền giấy cho kiểu Đường sá.
  const veNenDiaHinh = (b: CanvasRenderingContext2D, nhat: boolean) => {
    const rong = W * N;
    const anh = b.createImageData(rong, H * N);
    const ra = anh.data;
    // LO-0130: cột địa hình của từng điểm ảnh tính MỘT lần, không cấp phát trong vòng - vòng cũ tốn hơn 1 giây lúc vào cảnh trên điện thoại.
    const cotCua = new Int32Array(rong);
    for (let px = 0; px < rong; px += 1) cotCua[px] = Math.round((px / N - lx) / tl / d.buoc);
    const [giuMau, gr, gg, gb] = nhat ? [0.22, 243 * 0.78, 241 * 0.78, 233 * 0.78] : [1, 0, 0, 0];
    for (let py = 0; py < H * N; py += 1) {
      const r = Math.round((py / N - lz) / tl / d.buoc);
      if (r < 1 || r >= d.hang) continue;
      const hang = r * d.cot;
      for (let px = 0; px < rong; px += 1) {
        const c = cotCua[px];
        if (c < 1 || c >= d.cot) continue;
        const i = (py * rong + px) * 4;
        const h = d.cao[hang + c];
        const bong = Math.max(-40, Math.min(40, (h - d.cao[hang - d.cot + c - 1]) * 2.2));
        const t = Math.min(1, h / 700);
        // Kiểu Đường sá: pha gần hết về màu giấy, chỉ còn bóng núi rất nhạt để đường và chữ nổi lên.
        ra[i] = (120 - 70 * t + bong) * giuMau + gr;
        ra[i + 1] = (160 - 50 * t + bong) * giuMau + gg;
        ra[i + 2] = (95 - 40 * t + bong) * giuMau + gb;
        ra[i + 3] = 255;
      }
    }
    b.putImageData(anh, 0, 0);
  };

  // Hồ, ranh giới, địa danh: bản nhỏ vẽ luôn vào nền; bản lớn vẽ lại MỖI khung theo khung nhìn để nét khi phóng to.
  const veVecTo = (g: CanvasRenderingContext2D, fx: (x: number) => number, fz: (z: number) => number, coChu: boolean) => {
    const mau = MAU_KIEU[kieu];
    g.fillStyle = lon ? mau.nuoc : '#2f7fb8';
    for (const h of ho) {
      g.beginPath();
      h.vong.forEach(([x, z], i) => (i ? g.lineTo(fx(x), fz(z)) : g.moveTo(fx(x), fz(z))));
      g.closePath();
      g.fill();
    }
    if (lon) veDuong(g, fx, fz);
    g.strokeStyle = '#ff2a2a';
    g.lineWidth = 1.5 * (lon ? 1.4 : 1);
    g.setLineDash([5, 3]);
    for (const v of ranh.vong) {
      g.beginPath();
      v.forEach(([x, z], i) => (i ? g.lineTo(fx(x), fz(z)) : g.moveTo(fx(x), fz(z))));
      g.closePath();
      g.stroke();
    }
    g.setLineDash([]);
    const r = lon ? Math.min(6, 3 + kv.k * 0.4) : 2.4;
    for (const p of poi) {
      g.fillStyle = MAU_LOAI[p.loai];
      g.beginPath();
      g.arc(fx(p.x), fz(p.z), r, 0, Math.PI * 2);
      g.fill();
    }
    if (!coChu) { dem.nhanPoi = 0; dem.nhanDuong = 0; return; }
    // Tên địa danh: hiện khi đã phóng to (k >= 2), bỏ tên đè lên tên đã vẽ để chữ không chồng nhau.
    g.font = '600 15px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    dem.nhanPoi = 0;
    const daVe: Array<[number, number, number, number]> = [];
    for (const p of poi) {
      const x = fx(p.x) + r + 4;
      const y = fz(p.z);
      if (x < -200 || x > W || y < -20 || y > H + 20) continue;
      const w = g.measureText(p.ten).width;
      const o: [number, number, number, number] = [x, y - 9, x + w, y + 9];
      if (daVe.some((q) => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1])) continue;
      daVe.push(o);
      dem.nhanPoi += 1;
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      g.strokeText(p.ten, x, y);
      g.fillStyle = '#f8fafc';
      g.fillText(p.ten, x, y);
    }
    veNhanDuong(g, fx, fz, daVe);
  };

  /** Tuyến đường (chỉ bản đồ lớn): hai lượt - vỏ đường trước, lòng đường sau, để chỗ giao nhau không bị viền cắt ngang. */
  const veDuong = (g: CanvasRenderingContext2D, fx: (x: number) => number, fz: (z: number) => number) => {
    if (!duong.length) return;
    const mau = MAU_KIEU[kieu];
    const hien = duong.filter((q) => q.diem.length > 1 && hienDuong(q.cap, kv.k));
    dem.duong = hien.length;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const lot of [true, false]) {
      g.strokeStyle = lot ? mau.vo : mau.long;
      for (const q of hien) {
        const net = netDuong(q.cap, q.rong * tl * kv.k);
        g.lineWidth = lot ? net + Math.min(3, net * 0.6) : net;
        g.beginPath();
        q.diem.forEach(([x, z], i) => (i ? g.lineTo(fx(x), fz(z)) : g.moveTo(fx(x), fz(z))));
        g.stroke();
      }
    }
  };

  /** Nhãn TÊN ĐƯỜNG: đặt ở giữa đoạn dài nhất của tuyến, dùng chung danh sách ô chữ đã vẽ với nhãn địa danh. */
  const veNhanDuong = (g: CanvasRenderingContext2D, fx: (x: number) => number, fz: (z: number) => number, daVe: Array<[number, number, number, number]>) => {
    dem.nhanDuong = 0;
    if (!duong.length) return;
    g.font = '600 13px system-ui, sans-serif';
    for (const q of duong) {
      if (!q.ten || q.diem.length < 2 || !hienNhanDuong(q.cap, kv.k)) continue;
      let dai = -1;
      let gx = 0;
      let gy = 0;
      for (let i = 1; i < q.diem.length; i += 1) {
        const [a, b] = [q.diem[i - 1], q.diem[i]];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l <= dai) continue;
        dai = l;
        gx = fx((a[0] + b[0]) / 2);
        gy = fz((a[1] + b[1]) / 2);
      }
      if (gx < 0 || gx > W || gy < 0 || gy > H) continue;
      const w = g.measureText(q.ten).width;
      const o: [number, number, number, number] = [gx - w / 2, gy - 8, gx + w / 2, gy + 8];
      if (daVe.some((p) => o[0] < p[2] && o[2] > p[0] && o[1] < p[3] && o[3] > p[1])) continue;
      daVe.push(o);
      dem.nhanDuong += 1;
      g.textAlign = 'center';
      g.lineWidth = 3.5;
      g.strokeStyle = 'rgba(248, 250, 252, 0.9)';
      g.strokeText(q.ten, gx, gy);
      g.fillStyle = '#1f2937';
      g.fillText(q.ten, gx, gy);
      g.textAlign = 'left';
    }
  };

  // Nền của từng kiểu dựng khi CẦN rồi giữ lại (đổi kiểu qua lại không tính lại lưới độ cao).
  const kho = new Map<KieuBanDo, HTMLCanvasElement>();
  const layNen = (k: KieuBanDo): HTMLCanvasElement => {
    const co = kho.get(k);
    if (co) return co;
    const c = document.createElement('canvas');
    c.width = W * N;
    c.height = H * N;
    const b = c.getContext('2d') as CanvasRenderingContext2D;
    // Vệ tinh: ảnh phủ ĐÚNG hình chữ nhật của lưới độ cao (cùng phép chiếu với mặt đất 3D). Chưa nạp được ảnh thì lùi về Địa hình.
    if (k === 've-tinh' && phu.anh) b.drawImage(phu.anh, nx(d.x0), nz(d.z0), d.rong * tl * N, d.dai * tl * N);
    else veNenDiaHinh(b, k === 'duong-sa');
    if (!lon) veVecTo(b, (x) => nx(x), (z) => nz(z), false);
    kho.set(k, c);
    return c;
  };
  // LO-0130: bản đồ nhỏ hiện ngay nên dựng nền luôn; nền bản đồ lớn (gấp hàng chục lần số điểm ảnh) dựng ở lượt vẽ đầu, lúc người chơi mở.
  let nen: HTMLCanvasElement | null = lon ? null : layNen(kieu);

  const ctx = khung.getContext('2d') as CanvasRenderingContext2D;
  ctx.imageSmoothingQuality = 'high';
  const tuDiemAnh = (px: number, py: number): [number, number] => [(px - W / 2) / (tl * kv.k) + kv.vx, (py - H / 2) / (tl * kv.k) + kv.vz];
  return {
    tuDiemAnh,
    kieuDang: () => kieu,
    soDo: () => ({ ...dem }),
    datKieu(k) {
      if (!lon || k === kieu) return;
      kieu = phu.anh || k !== 've-tinh' ? k : 'dia-hinh';
      nen = null;
    },
    phong(heSo, px, py) {
      const [x, z] = tuDiemAnh(px, py);
      const k = Math.min(PHONG_TOI_DA, Math.max(1, kv.k * heSo));
      // Giữ điểm (x, z) đứng yên dưới (px, py): tâm mới = điểm đó lùi lại đúng quãng của nó tới giữa khung.
      kv = kepKhung(k, x - (px - W / 2) / (tl * k), z - (py - H / 2) / (tl * k), d);
    },
    keo(dx, dy) { kv = kepKhung(kv.k, kv.vx - dx / (tl * kv.k), kv.vz - dy / (tl * kv.k), d); },
    datTam(x, z, k) { kv = kepKhung(k ?? kv.k, x, z, d); },
    doPhong: () => kv.k,
    ve(x, z, huong) {
      dem.luot += 1;
      ctx.clearRect(0, 0, W, H);
      if (lon) {
        // Nền: cắt đúng phần đang nhìn của ảnh nền (tọa độ ảnh nền = tọa độ khung gốc x N).
        const [x0, z0] = tuDiemAnh(0, 0);
        const [x1, z1] = tuDiemAnh(W, H);
        ctx.drawImage(nen ??= layNen(kieu), nx(x0), nz(z0), nx(x1) - nx(x0), nz(z1) - nz(z0), 0, 0, W, H);
        veVecTo(ctx, sx, sz, hienNhanPoi(kv.k));
      } else ctx.drawImage(nen ??= layNen(kieu), 0, 0);
      ctx.save();
      ctx.translate(sx(x), sz(z));
      ctx.rotate(-huong);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5, 6);
      ctx.lineTo(0, 3);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    },
  };
};

/**
 * CHỤM HAI NGÓN (đợt 4, Phase A3): một ngón dời từ `a0` sang `a1`, ngón kia đứng ở `b`. Trả hệ số phóng, điểm tâm mới (để phóng
 * quanh nó) và độ dời của TÂM hai ngón - áp cả hai thì điểm dưới ngón đứng yên: vừa thu phóng vừa kéo được (bản trước chỉ phóng).
 */
export const chumHaiNgon = (a0: { x: number; y: number }, a1: { x: number; y: number }, b: { x: number; y: number }): { k: number; cx: number; cy: number; dx: number; dy: number } => {
  const truoc = Math.hypot(a0.x - b.x, a0.y - b.y);
  const sau = Math.hypot(a1.x - b.x, a1.y - b.y);
  return { k: truoc > 4 ? sau / truoc : 1, cx: (a1.x + b.x) / 2, cy: (a1.y + b.y) / 2, dx: (a1.x - a0.x) / 2, dy: (a1.y - a0.y) / 2 };
};
