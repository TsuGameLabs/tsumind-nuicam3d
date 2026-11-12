/**
 * CỘT MỐC ĐỊA DANH trong cảnh (Giai đoạn 1): mỗi điểm tham quan là một cột sáng mảnh + nhãn tên luôn quay về camera.
 * Nhãn vẽ bằng canvas 2D (chữ tiếng Việt rõ nét) rồi dán lên `Sprite`; chỉ hiện trong tầm `TAM_NHAN` để màn hình không
 * phủ kín chữ khi đứng trên đỉnh núi.
 */
import { coDiaDanh } from '../loi/gioi-han-nhin';
import * as THREE from 'three';
import { MAU_LOAI, type Poi } from '../loi/poi';


/**
 * Đợt 8 P1: nhãn kiểu trò chơi - nền chuyển màu tối có hoa văn lưỡi mác mờ, viền kép (vàng ngoài + chỉ sáng trong), hình thoi màu
 * LOẠI địa danh trước tên, đuôi nhọn chỉ xuống cột mốc. Đợt 9 Q1 (Z14): bỏ dải màu viền trái.
 */
const veNhan = (ten: string, mau: string): THREE.Sprite => {
  const o = document.createElement('canvas');
  const b = o.getContext('2d') as CanvasRenderingContext2D;
  const co = 44;
  const font = `700 ${co}px system-ui, "Segoe UI", Roboto, sans-serif`;
  b.font = font;
  const rong = Math.ceil(b.measureText(ten).width) + 76;
  const cao = 76;
  o.width = rong + 12;
  o.height = cao + 26;
  const [x0, y0] = [6, 4];
  b.font = font;
  b.shadowColor = 'rgba(0,0,0,0.55)'; b.shadowBlur = 10; b.shadowOffsetY = 3;
  const nen = b.createLinearGradient(0, y0, 0, y0 + cao);
  nen.addColorStop(0, 'rgba(30, 41, 59, 0.94)'); nen.addColorStop(1, 'rgba(10, 16, 28, 0.94)');
  b.fillStyle = nen;
  b.beginPath(); b.roundRect(x0, y0, rong, cao, 16);
  b.moveTo(x0 + rong / 2 - 12, y0 + cao - 1); b.lineTo(x0 + rong / 2, y0 + cao + 18); b.lineTo(x0 + rong / 2 + 12, y0 + cao - 1);
  b.fill();
  b.shadowColor = 'transparent';
  // Hoa văn lưỡi mác mờ.
  b.save(); b.beginPath(); b.roundRect(x0, y0, rong, cao, 16); b.clip();
  b.strokeStyle = 'rgba(255,255,255,0.06)'; b.lineWidth = 2;
  for (const yy of [y0 + 22, y0 + 58]) { b.beginPath(); for (let xx = x0 - 20; xx < x0 + rong + 20; xx += 28) { b.moveTo(xx, yy); b.lineTo(xx + 14, yy - 10); b.lineTo(xx + 28, yy); } b.stroke(); }
  const bong = b.createLinearGradient(0, y0, 0, y0 + cao * 0.5);
  bong.addColorStop(0, 'rgba(255,255,255,0.12)'); bong.addColorStop(1, 'rgba(255,255,255,0)');
  b.fillStyle = bong; b.fillRect(x0, y0, rong, cao * 0.5);
  b.restore();
  b.lineWidth = 3; b.strokeStyle = '#f2b84b';
  b.beginPath(); b.roundRect(x0, y0, rong, cao, 16); b.stroke();
  b.lineWidth = 1.2; b.strokeStyle = 'rgba(253, 230, 138, 0.45)';
  b.beginPath(); b.roundRect(x0 + 6, y0 + 6, rong - 12, cao - 12, 11); b.stroke();
  b.fillStyle = '#f2b84b';
  b.beginPath(); b.moveTo(x0 + rong / 2 - 9, y0 + cao + 1); b.lineTo(x0 + rong / 2, y0 + cao + 15); b.lineTo(x0 + rong / 2 + 9, y0 + cao + 1); b.closePath(); b.fill();
  // Hình thoi màu loại trước tên.
  b.fillStyle = mau; b.strokeStyle = '#fde68a'; b.lineWidth = 2;
  b.beginPath(); b.moveTo(x0 + 34, y0 + cao / 2 - 9); b.lineTo(x0 + 43, y0 + cao / 2); b.lineTo(x0 + 34, y0 + cao / 2 + 9); b.lineTo(x0 + 25, y0 + cao / 2); b.closePath(); b.fill(); b.stroke();
  b.fillStyle = '#fff8e7'; b.textBaseline = 'middle';
  b.shadowColor = 'rgba(0,0,0,0.6)'; b.shadowBlur = 4; b.shadowOffsetY = 2;
  b.fillText(ten, x0 + 56, y0 + cao / 2 + 2);
  const anh = new THREE.CanvasTexture(o);
  anh.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: anh, depthTest: false, fog: false, transparent: true }));
  // sizeAttenuation mặc định: kích thước theo mét của cảnh - 1 px canvas = 0,35 m ở đây. Gốc ở mũi đuôi (chỉ đúng đỉnh cột mốc).
  s.scale.set(o.width * 0.35, o.height * 0.35, 1);
  s.center.set(0.5, (o.height - (y0 + cao + 18)) / o.height);
  s.renderOrder = 5;
  return s;
};

export interface LopDiaDanh {
  nhom: THREE.Group;
  /**
   * Gọi mỗi khung hình: ẩn/hiện nhãn theo khoảng cách tới camera (`tam` mét - theo mức đồ họa). VL1: cột màu và nhãn còn THU NHỎ
   * DẦN về phía công trình khi lại gần (< 60 m) và mất hẳn dưới 15 m (`loi/gioi-han-nhin.ts coDiaDanh`).
   */
  capNhat: (may: THREE.Vector3, tam: number) => void;
  /** U1 (11/11/2026): bật / tắt CẢ cụm cột màu trong một lượt (đồ họa Thấp tắt - `loi/chat-luong.ts` `hienCotDiaDanh`). */
  datCot: (hien: boolean) => void;
}

export const dungDiaDanh = (ds: Poi[]): LopDiaDanh => {
  const nhom = new THREE.Group();
  nhom.name = 'dia-danh';
  // Cột màu nằm trong nhóm con riêng: đổi mức đồ họa chỉ đặt `visible` MỘT lần, không đi qua từng cột.
  const cumCot = new THREE.Group();
  cumCot.name = 'dia-danh-cot';
  nhom.add(cumCot);
  const nhan: Array<{ s: THREE.Sprite; cot: THREE.Mesh; x: number; z: number; cao: number; coS: number; co: number }> = [];
  for (const p of ds) {
    const mau = MAU_LOAI[p.loai];
    const cot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 60, 8),
      new THREE.MeshBasicMaterial({ color: mau, transparent: true, opacity: 0.55, fog: false })
    );
    cot.position.set(p.x, p.cao + 30, p.z);
    cumCot.add(cot);
    const s = veNhan(p.ten, mau);
    s.position.set(p.x, p.cao + 62, p.z);
    nhom.add(s);
    nhan.push({ s, cot, x: p.x, z: p.z, cao: p.cao, coS: s.scale.x, co: -1 });
  }
  return {
    nhom,
    capNhat(may, tam) {
      for (const n of nhan) {
        const kc = Math.hypot(n.x - may.x, n.z - may.z);
        const k = coDiaDanh(kc);
        n.s.visible = k > 0 && kc < tam;
        n.cot.visible = k > 0;
        if (k === n.co) continue;
        n.co = k;
        if (k <= 0) continue;
        // Cột co VỀ PHÍA công trình: cao 60 m * k, chân vẫn ở mặt đất nên tâm hạ theo.
        n.cot.scale.y = k;
        n.cot.position.y = n.cao + 30 * k;
        const tyS = n.s.scale.y / Math.max(1e-6, n.s.scale.x);
        n.s.scale.set(n.coS * k, n.coS * k * tyS, 1);
        n.s.position.y = n.cao + 2 + 60 * k;
      }
    },
    datCot(hien) { cumCot.visible = hien; },
  };
};
