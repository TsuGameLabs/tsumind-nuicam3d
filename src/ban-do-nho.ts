/**
 * BẢN ĐỒ NHỎ (Giai đoạn 1, mục 7.3): canvas 2D tự vẽ từ CHÍNH dữ liệu của dự án (lưới độ cao tô bóng + ranh giới + hồ + địa
 * danh) - không dùng tile của bên thứ ba. Nền vẽ MỘT lần; mỗi khung hình chỉ vẽ lại mũi tên vị trí người chơi.
 */
import type { DiaHinh } from './loi/dia-hinh';
import type { RanhGioi } from './loi/ranh-gioi';
import type { Ho } from './loi/nuoc';
import { MAU_LOAI, type Poi } from './loi/poi';

export interface BanDoNho {
  ve: (x: number, z: number, huong: number) => void;
  /** Toạ độ điểm ảnh của canvas (đã tính tỉ lệ hiển thị) -> toạ độ cảnh. Dùng cho bản đồ lớn: bấm để dịch chuyển. */
  tuDiemAnh: (px: number, py: number) => [number, number];
}

export const taoBanDoNho = (khung: HTMLCanvasElement, d: DiaHinh, ranh: RanhGioi, ho: Ho[], poi: Poi[]): BanDoNho => {
  const W = khung.width;
  const H = khung.height;
  const nen = document.createElement('canvas');
  nen.width = W;
  nen.height = H;
  const b = nen.getContext('2d') as CanvasRenderingContext2D;
  const tl = Math.min(W / d.rong, H / d.dai);
  const lx = (W - d.rong * tl) / 2;
  const lz = (H - d.dai * tl) / 2;
  const sx = (x: number) => lx + (x - d.x0) * tl;
  const sz = (z: number) => lz + (z - d.z0) * tl;

  // Nền: màu theo độ cao + bóng đổ từ tây bắc (so độ cao với ô bên trái-trên).
  const anh = b.createImageData(W, H);
  for (let py = 0; py < H; py += 1) {
    for (let px = 0; px < W; px += 1) {
      const c = Math.round((px - lx) / tl / d.buoc);
      const r = Math.round((py - lz) / tl / d.buoc);
      const i = (py * W + px) * 4;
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
  b.fillStyle = '#2f7fb8';
  for (const h of ho) {
    b.beginPath();
    h.vong.forEach(([x, z], i) => (i ? b.lineTo(sx(x), sz(z)) : b.moveTo(sx(x), sz(z))));
    b.closePath();
    b.fill();
  }
  b.strokeStyle = '#ff2a2a';
  b.lineWidth = 1.5;
  b.setLineDash([5, 3]);
  for (const v of ranh.vong) {
    b.beginPath();
    v.forEach(([x, z], i) => (i ? b.lineTo(sx(x), sz(z)) : b.moveTo(sx(x), sz(z))));
    b.closePath();
    b.stroke();
  }
  b.setLineDash([]);
  for (const p of poi) {
    b.fillStyle = MAU_LOAI[p.loai];
    b.beginPath();
    b.arc(sx(p.x), sz(p.z), 2.4, 0, Math.PI * 2);
    b.fill();
  }

  const ctx = khung.getContext('2d') as CanvasRenderingContext2D;
  return {
    tuDiemAnh: (px, py) => [(px - lx) / tl + d.x0, (py - lz) / tl + d.z0],
    ve(x, z, huong) {
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(nen, 0, 0);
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
