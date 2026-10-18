/**
 * VẼ BONG BÓNG CÂU CHÀO (đợt 8 P1) lên canvas -> Sprite: nền chuyển màu, viền kép (viền ngoài màu + chỉ sáng bên trong), hoa văn mờ
 * theo kiểu, đuôi nhọn chỉ xuống đầu nhân vật. Chữ đặt bằng `fillText` (không HTML). Kiểu / màu: `loi/bong-bong.ts`.
 */
import * as THREE from 'three';
import { MAU_BONG, type DangBong } from '../loi/bong-bong';

const CO = 34;
const DEM = 22;
const DUOI = 16;

const hoaVan = (b: CanvasRenderingContext2D, kieu: DangBong['kieu'], x: number, y: number, w: number, h: number, vien: string) => {
  b.save();
  b.beginPath(); b.roundRect(x, y, w, h, 16); b.clip();
  b.strokeStyle = 'rgba(255,255,255,0.13)'; b.fillStyle = 'rgba(255,255,255,0.10)'; b.lineWidth = 1.5;
  if (kieu === 'trong-dong') {
    // Vòng đồng tâm + tia sao giữa (mặt trống đồng), rất mờ.
    const cx = x + w / 2; const cy = y + h / 2;
    for (let r = 10; r < w / 2 + 20; r += 12) { b.beginPath(); b.arc(cx, cy, r, 0, Math.PI * 2); b.stroke(); }
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; b.beginPath(); b.moveTo(cx, cy); b.lineTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); b.stroke(); }
  } else if (kieu === 'go') {
    for (let i = 0; i < 7; i++) {
      const yy = y + 6 + (i * h) / 7;
      b.beginPath(); b.moveTo(x, yy);
      for (let xx = x; xx <= x + w; xx += 18) b.quadraticCurveTo(xx + 9, yy + Math.sin(xx * 0.05 + i) * 4, xx + 18, yy);
      b.stroke();
    }
  } else if (kieu === 'may') {
    // Mây cuộn (vân mây) hai góc.
    for (const [mx, dao] of [[x + 14, 1], [x + w - 14, -1]] as const) {
      for (let k = 0; k < 2; k++) { b.beginPath(); b.arc(mx + dao * k * 10, y + h - 12 - k * 6, 8 - k * 2, Math.PI, Math.PI * 2.6); b.stroke(); }
    }
  } else if (kieu === 'hoa-sen') {
    // Cánh sen ở hai bên.
    for (const [cx, dao] of [[x + 16, 1], [x + w - 16, -1]] as const) {
      const cy = y + h / 2;
      for (const a of [-0.7, 0, 0.7]) {
        b.save(); b.translate(cx, cy); b.rotate(a * dao); b.beginPath();
        b.moveTo(0, 8); b.quadraticCurveTo(7, -2, 0, -12); b.quadraticCurveTo(-7, -2, 0, 8); b.fill(); b.restore();
      }
    }
  }
  // Ánh bóng (ngọc) ở nửa trên - mọi kiểu đều có một chút, kiểu Ngọc rõ hơn.
  const g = b.createLinearGradient(0, y, 0, y + h * 0.55);
  g.addColorStop(0, `rgba(255,255,255,${kieu === 'ngoc' ? 0.32 : 0.14})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  b.fillStyle = g; b.fillRect(x, y, w, h * 0.55);
  b.restore();
  // Bốn nút góc trang trí (chấm kim cương) màu viền.
  b.fillStyle = vien;
  for (const [cx, cy] of [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]]) {
    b.beginPath(); b.moveTo(cx, cy - 3.5); b.lineTo(cx + 3.5, cy); b.lineTo(cx, cy + 3.5); b.lineTo(cx - 3.5, cy); b.closePath(); b.fill();
  }
};

/** Vẽ bong bóng lên canvas mới (dùng cho Sprite trong cảnh và ô xem trước trong modal Nhân vật). `h` = chiều cao thân (px). */
export const veCanvasBong = (chu: string, dang: DangBong): { c: HTMLCanvasElement; h: number } => {
  const mau = MAU_BONG[dang.mau] ?? MAU_BONG[0];
  const c = document.createElement('canvas');
  const b = c.getContext('2d') as CanvasRenderingContext2D;
  const font = `700 ${CO}px system-ui, "Segoe UI", Roboto, sans-serif`;
  b.font = font;
  const wChu = Math.min(900, Math.ceil(b.measureText(chu).width));
  const w = wChu + DEM * 2 + 12;
  const h = CO + DEM + 6;
  c.width = w + 16; c.height = h + DUOI + 16;
  const x = 8; const y = 6;
  b.font = font;
  // Bóng đổ nhiều lớp.
  b.shadowColor = 'rgba(0,0,0,0.5)'; b.shadowBlur = 10; b.shadowOffsetY = 3;
  const nen = b.createLinearGradient(0, y, 0, y + h);
  nen.addColorStop(0, mau.nhat); nen.addColorStop(1, mau.dam);
  b.fillStyle = nen;
  b.beginPath(); b.roundRect(x, y, w, h, 16);
  // Đuôi chỉ xuống.
  b.moveTo(x + w / 2 - 11, y + h - 1); b.lineTo(x + w / 2, y + h + DUOI); b.lineTo(x + w / 2 + 11, y + h - 1);
  b.fill();
  b.shadowColor = 'transparent';
  hoaVan(b, dang.kieu, x, y, w, h, mau.vien);
  // Viền kép: ngoài màu viền, trong chỉ sáng mảnh.
  b.lineWidth = 3; b.strokeStyle = mau.vien;
  b.beginPath(); b.roundRect(x, y, w, h, 16); b.stroke();
  b.lineWidth = 1; b.strokeStyle = 'rgba(255,255,255,0.55)';
  b.beginPath(); b.roundRect(x + 4.5, y + 4.5, w - 9, h - 9, 12); b.stroke();
  b.fillStyle = mau.vien;
  b.beginPath(); b.moveTo(x + w / 2 - 9, y + h + 1); b.lineTo(x + w / 2, y + h + DUOI - 2); b.lineTo(x + w / 2 + 9, y + h + 1); b.closePath(); b.fill();
  b.fillStyle = '#fff'; b.textBaseline = 'middle'; b.textAlign = 'center';
  b.shadowColor = 'rgba(0,0,0,0.45)'; b.shadowBlur = 3; b.shadowOffsetY = 1;
  b.fillText(chu, x + w / 2, y + h / 2 + 1, wChu);
  return { c, h };
};

/** Bong bóng một câu. Sprite cao 0,42 m, gốc ở ĐÁY (đuôi) - đặt `position.y` = đỉnh đầu + khoảng hở. */
export const veBongBong = (chu: string, dang: DangBong): THREE.Sprite => {
  const { c, h } = veCanvasBong(chu, dang);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true }));
  const cao = 0.42 * (c.height / (h + 12));
  s.scale.set((c.width / c.height) * cao, cao, 1);
  s.center.set(0.5, 10 / c.height);
  s.renderOrder = 6;
  s.userData.goc = s.scale.clone();
  return s;
};

/** Đặt độ mờ + tỉ lệ phóng (bật lên / tan) - `hinhBong` của lõi. Không cấp phát. */
export const datHinhBong = (s: THREE.Sprite, mo: number, to: number) => {
  s.material.opacity = mo;
  const g = s.userData.goc as THREE.Vector3;
  s.scale.set(g.x * to, g.y * to, 1);
};

export const boBongBong = (s: THREE.Sprite) => { s.material.map?.dispose(); s.material.dispose(); };
