/**
 * NGÀY / ĐÊM (Giai đoạn 2, mục 7.5) - phần THUẦN: từ giờ trong ngày (0-24) ra hướng mặt trời và bảng màu trời/ánh sáng.
 * Nội suy giữa các mốc; đêm KHÔNG tối đen (người chơi vẫn phải thấy đường): ánh trăng xanh nhạt.
 */
export interface AnhSang {
  /** Màu trời + sương mù. */
  troi: [number, number, number];
  /** Màu và cường độ ánh mặt trời / mặt trăng. */
  matTroi: [number, number, number];
  cuongDoMatTroi: number;
  /** Cường độ ánh sáng môi trường. */
  cuongDoMoiTruong: number;
  /** Hướng nguồn sáng chính (vector đơn vị, Y lên). */
  huong: [number, number, number];
}

interface Moc { gio: number; troi: [number, number, number]; mt: [number, number, number]; cmt: number; cmoi: number }

const h = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255];

const MOC: Moc[] = [
  { gio: 0, troi: h('#0b1530'), mt: h('#8fa8d8'), cmt: 0.25, cmoi: 0.35 },
  { gio: 4.5, troi: h('#101c3c'), mt: h('#8fa8d8'), cmt: 0.25, cmoi: 0.35 },
  { gio: 6, troi: h('#f2b48a'), mt: h('#ffc48a'), cmt: 0.9, cmoi: 0.7 },
  { gio: 8, troi: h('#a9cdea'), mt: h('#fff0d2'), cmt: 1.4, cmoi: 1.0 },
  { gio: 12, troi: h('#9fc7e8'), mt: h('#fff6e0'), cmt: 1.7, cmoi: 1.15 },
  { gio: 16, troi: h('#a6cbe6'), mt: h('#ffe9c4'), cmt: 1.4, cmoi: 1.0 },
  { gio: 17.8, troi: h('#f0a070'), mt: h('#ff9d5c'), cmt: 0.9, cmoi: 0.7 },
  { gio: 19, troi: h('#1a2548'), mt: h('#8fa8d8'), cmt: 0.3, cmoi: 0.4 },
  { gio: 24, troi: h('#0b1530'), mt: h('#8fa8d8'), cmt: 0.25, cmoi: 0.35 },
];

const tron = (a: number, b: number, t: number): number => a + (b - a) * t;
const tron3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [tron(a[0], b[0], t), tron(a[1], b[1], t), tron(a[2], b[2], t)];

/** Đưa giờ bất kỳ về [0, 24). */
export const chuanGio = (gio: number): number => ((gio % 24) + 24) % 24;

export const laBanNgay = (gio: number): boolean => { const g = chuanGio(gio); return g >= 5.5 && g < 18.5; };

export const anhSangLuc = (gioTho: number): AnhSang => {
  const gio = chuanGio(gioTho);
  let i = 0;
  while (i < MOC.length - 2 && gio >= MOC[i + 1].gio) i += 1;
  const a = MOC[i];
  const b = MOC[i + 1];
  const t = (gio - a.gio) / (b.gio - a.gio);
  // Mặt trời mọc ĐÔNG (+X) lúc 6 giờ, đỉnh lúc 12 giờ (hơi lệch NAM vì xã ở 10,5 độ vĩ bắc), lặn TÂY lúc 18 giờ.
  // Ban đêm nguồn sáng là mặt trăng, đi cung đối diện.
  const ngay = laBanNgay(gio);
  const goc = (((ngay ? gio - 6 : chuanGio(gio - 18)) / 12) * Math.PI);
  const cao = Math.max(0.12, Math.sin(goc));
  const ngang = Math.cos(goc);
  const dai = Math.hypot(ngang, cao, 0.25);
  return {
    troi: tron3(a.troi, b.troi, t),
    matTroi: tron3(a.mt, b.mt, t),
    cuongDoMatTroi: tron(a.cmt, b.cmt, t),
    cuongDoMoiTruong: tron(a.cmoi, b.cmoi, t),
    huong: [ngang / dai, cao / dai, 0.25 / dai],
  };
};

/** Giờ dạng "06:30" để hiện trên giao diện. */
export const chuGio = (gio: number): string => {
  const g = chuanGio(gio);
  const p = Math.floor((g % 1) * 60);
  return `${String(Math.floor(g)).padStart(2, '0')}:${String(p).padStart(2, '0')}`;
};
