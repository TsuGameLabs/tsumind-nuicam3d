/**
 * BẢN ĐỒ NHỎ (Giai đoạn 1, mục 7.3): canvas 2D tự vẽ từ CHÍNH dữ liệu của dự án (lưới độ cao tô bóng + ranh giới + hồ + địa
 * danh) - không dùng tile của bên thứ ba. Nền vẽ MỘT lần; mỗi khung hình chỉ vẽ lại mũi tên vị trí người chơi.
 */
import type { DiaHinh } from '../loi/dia-hinh';
import type { RanhGioi } from '../loi/ranh-gioi';
import type { Ho } from '../loi/nuoc';
import { MAU_LOAI, type Poi } from '../loi/poi';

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

/** `lon` = bản đồ lớn trong hộp thoại: có thu phóng, nền dựng ở độ phân giải gấp đôi, tên địa danh hiện khi đã phóng to. */
export const taoBanDoNho = (khung: HTMLCanvasElement, d: DiaHinh, ranh: RanhGioi, ho: Ho[], poi: Poi[], lon = false): BanDoNho => {
  const W = khung.width;
  const H = khung.height;
  const N = lon ? 2 : 1;
  const nen = document.createElement('canvas');
  nen.width = W * N;
  nen.height = H * N;
  const b = nen.getContext('2d') as CanvasRenderingContext2D;
  const tl = Math.min(W / d.rong, H / d.dai);
  const lx = (W - d.rong * tl) / 2;
  const lz = (H - d.dai * tl) / 2;
  // Khung nhìn: tâm (vx, vz) và độ phóng k. k = 1 và tâm giữa địa hình cho đúng hình bản đồ nhỏ như trước.
  let kv = { k: 1, vx: d.x0 + d.rong / 2, vz: d.z0 + d.dai / 2 };
  const sx = (x: number) => W / 2 + (x - kv.vx) * tl * kv.k;
  const sz = (z: number) => H / 2 + (z - kv.vz) * tl * kv.k;
  // Nền raster vẽ MỘT lần theo khung gốc (k = 1), ở độ phân giải N lần.
  const nx = (x: number) => (lx + (x - d.x0) * tl) * N;
  const nz = (z: number) => (lz + (z - d.z0) * tl) * N;

  // Nền: màu theo độ cao + bóng đổ từ tây bắc (so độ cao với ô bên trái-trên).
  const anh = b.createImageData(W * N, H * N);
  for (let py = 0; py < H * N; py += 1) {
    for (let px = 0; px < W * N; px += 1) {
      const c = Math.round((px / N - lx) / tl / d.buoc);
      const r = Math.round((py / N - lz) / tl / d.buoc);
      const i = (py * W * N + px) * 4;
      if (c < 1 || r < 1 || c >= d.cot || r >= d.hang) { anh.data[i + 3] = 0; continue; }
      const h = d.cao[r * d.cot + c];
      const bong = Math.max(-40, Math.min(40, (h - d.cao[(r - 1) * d.cot + c - 1]) * 2.2));
      const t = Math.min(1, h / 700);
      anh.data[i] = 120 - 70 * t + bong;
      anh.data[i + 1] = 160 - 50 * t + bong;
      anh.data[i + 2] = 95 - 40 * t + bong;
      anh.data[i + 3] = 255;
    }
  }
  b.putImageData(anh, 0, 0);
  // Hồ, ranh giới, địa danh: bản nhỏ vẽ luôn vào nền; bản lớn vẽ lại MỖI khung theo khung nhìn để nét khi phóng to.
  const veVecTo = (g: CanvasRenderingContext2D, fx: (x: number) => number, fz: (z: number) => number, coChu: boolean) => {
    g.fillStyle = '#2f7fb8';
    for (const h of ho) {
      g.beginPath();
      h.vong.forEach(([x, z], i) => (i ? g.lineTo(fx(x), fz(z)) : g.moveTo(fx(x), fz(z))));
      g.closePath();
      g.fill();
    }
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
    if (!coChu) return;
    // Tên địa danh: hiện khi đã phóng to (k >= 2), bỏ tên đè lên tên đã vẽ để chữ không chồng nhau.
    g.font = '600 15px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const daVe: Array<[number, number, number, number]> = [];
    for (const p of poi) {
      const x = fx(p.x) + r + 4;
      const y = fz(p.z);
      if (x < -200 || x > W || y < -20 || y > H + 20) continue;
      const w = g.measureText(p.ten).width;
      const o: [number, number, number, number] = [x, y - 9, x + w, y + 9];
      if (daVe.some((q) => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1])) continue;
      daVe.push(o);
      g.lineWidth = 4;
      g.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      g.strokeText(p.ten, x, y);
      g.fillStyle = '#f8fafc';
      g.fillText(p.ten, x, y);
    }
  };
  if (!lon) veVecTo(b, (x) => nx(x), (z) => nz(z), false);

  const ctx = khung.getContext('2d') as CanvasRenderingContext2D;
  ctx.imageSmoothingQuality = 'high';
  const tuDiemAnh = (px: number, py: number): [number, number] => [(px - W / 2) / (tl * kv.k) + kv.vx, (py - H / 2) / (tl * kv.k) + kv.vz];
  return {
    tuDiemAnh,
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
      ctx.clearRect(0, 0, W, H);
      if (lon) {
        // Nền: cắt đúng phần đang nhìn của ảnh nền (tọa độ ảnh nền = tọa độ khung gốc x N).
        const [x0, z0] = tuDiemAnh(0, 0);
        const [x1, z1] = tuDiemAnh(W, H);
        ctx.drawImage(nen, nx(x0), nz(z0), nx(x1) - nx(x0), nz(z1) - nz(z0), 0, 0, W, H);
        veVecTo(ctx, sx, sz, kv.k >= 2);
      } else ctx.drawImage(nen, 0, 0);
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
