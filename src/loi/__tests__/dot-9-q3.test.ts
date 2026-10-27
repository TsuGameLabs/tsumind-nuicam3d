/**
 * ĐỢT 9 Q3 (Z13) - rà lỗi vật lý tận gốc. Đo trên DỮ LIỆU THẬT (địa hình + 97 km đường) với Rapier chạy trong Node.
 * Phần trình duyệt: `tools/thu/rong-bien.mjs` (bot dịch tới nhiều điểm đường, đi bộ / lái, ghi kẹt / chìm / giật lùi / rung).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { caoTai, taoDiaHinh, type MoTaDiaHinh } from '../dia-hinh';
import { taoVatLy } from '../vat-ly';
import { dungBacCong } from '../bac-cong';
import { dungHinhDuong, type DuongVao } from '../hinh-duong';
import { chuanBiDuong, taoMatDi } from '../mat-duong';
import { BUOC_LEN, TOC_ROI, yBamMat } from '../bam-mat';
import { nguonGame } from './nguon-game';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8')) as MoTaDiaHinh;
const bin = readFileSync('public/data/dia-hinh.bin');
const d = taoDiaHinh(mt, new Int16Array(bin.buffer, bin.byteOffset, bin.byteLength / 2));
const [x0, z0] = [-1700, -960];
const cao = caoTai(d, x0, z0);
const tho = (JSON.parse(readFileSync('public/data/duong.json', 'utf8')) as { duong: DuongVao[] }).duong;
const hd = dungHinhDuong(chuanBiDuong(tho, new Set()), (x, z) => caoTai(d, x, z));
const chiSo = (n: number) => Uint32Array.from({ length: n / 3 }, (_, i) => i);
/** Pháp tuyến ngang của tam giác (chưa chuẩn hóa độ dài) + tâm. */
const phapTuyen = (v: ArrayLike<number>, i: number) => {
  const [ax, ay, az, bx, by, bz] = [v[i + 3] - v[i], v[i + 4] - v[i + 1], v[i + 5] - v[i + 2], v[i + 6] - v[i], v[i + 7] - v[i + 1], v[i + 8] - v[i + 2]];
  return { nx: ay * bz - az * by, ny: az * bx - ax * bz, nz: ax * by - ay * bx, cx: (v[i] + v[i + 3] + v[i + 6]) / 3, cy: (v[i + 1] + v[i + 4] + v[i + 7]) / 3, cz: (v[i + 2] + v[i + 5] + v[i + 8]) / 3 };
};

describe('Đợt 9 Q3 - cầu thang (bậc cổng công trình)', () => {
  // Sân cao 1,2 m (hộp) + bậc cổng dựng bằng `dungBacCong` như trò chơi, lưới bật FIX_INTERNAL_EDGES (như `main.ts`).
  const dung = async () => {
    const vl = await taoVatLy(d, { x: x0, z: z0, cao });
    vl.themHop({ x: x0, y: cao - 0.9, z: z0 - 12, nuaX: 5, nuaY: 2.1, nuaZ: 5, huong: 0 });
    const b = dungBacCong({ x: x0, z: z0 - 12, huong: Math.PI, sau: 10, rong: 10, ySan: cao + 1.2 }, (x, z) => caoTai(d, x, z));
    vl.themLuoi(new Float32Array(b.vt), chiSo(b.vt.length), null, true);
    return { vl, soBac: b.soBac };
  };
  it('mặt đứng của bậc quay RA NGOÀI (về phía người đi lên)', () => {
    const b = dungBacCong({ x: 0, z: 0, huong: 0, sau: 10, rong: 10, ySan: 1.2 }, () => 0);
    let dung = 0;
    for (let i = 0; i < b.vt.length; i += 9) {
      const n = phapTuyen(b.vt, i);
      if (Math.abs(n.ny) > 1e-6 || Math.abs(n.nx) > 1e-6) continue;
      // Hướng 0: trước công trình = -z, bậc đi ra phía -z: mặt đứng phải quay về -z.
      expect(n.nz).toBeLessThan(0);
      dung += 1;
    }
    expect(dung).toBeGreaterThan(10);
  });
  it('ĐI BỘ lên hết cầu thang tới mặt sân ở 60 và 20 khung / giây (trước: kẹt lơ lửng ở bậc 3-4, chỉ chạy mới lên)', async () => {
    for (const dt of [1 / 60, 1 / 20]) {
      const { vl, soBac } = await dung();
      expect(soBac).toBeGreaterThan(6);
      vl.dichChuyen(x0, cao, z0 - 2);
      let cuc = -Infinity;
      for (let i = 0; i < 3 / dt; i += 1) { vl.buoc(dt, { x: 0, z: -1 }, false, false); cuc = Math.max(cuc, vl.chan()); if (vl.viTri().z < z0 - 9) break; }
      expect(cuc - cao, `dt ${dt}`).toBeGreaterThan(1.15);
      expect(vl.viTri().z).toBeLessThan(z0 - 8);
    }
  }, 60000);
  it('đi xuống: không tụt > 25 cm trong một bước', async () => {
    const { vl } = await dung();
    vl.dichChuyen(x0, cao + 1.2, z0 - 10);
    for (let i = 0; i < 20; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
    let y = vl.chan();
    for (let i = 0; i < 150; i += 1) { vl.buoc(1 / 60, { x: 0, z: 1 }, false, false); expect(y - vl.chan()).toBeLessThan(0.25); y = vl.chan(); }
    expect(vl.chan() - cao).toBeLessThan(0.2);
  }, 60000);
});

describe('Đợt 9 Q3 - bó vỉa', () => {
  it('mặt đứng bó vỉa CẢ HAI bên quay ra lòng đường (trước: một bên ngược - 1.845 / 3.700 mặt)', () => {
    const v = hd.mat.vt;
    const md = taoMatDi(new Float32Array(v));
    let dung = 0; let nguoc = 0;
    for (let i = 0; i < v.length; i += 9) {
      if (Math.abs(hd.mat.mau[i] - 0.79) > 0.005 || Math.abs(hd.mat.mau[i + 1] - 0.775) > 0.006) continue;
      const n = phapTuyen(v, i);
      const L = Math.hypot(n.nx, n.nz);
      if (L < 1e-9 || Math.abs(n.ny) / Math.hypot(n.nx, n.ny, n.nz) > 0.3) continue;
      const [hp, hm] = [md(n.cx + (n.nx / L) * 0.3, n.cz + (n.nz / L) * 0.3), md(n.cx - (n.nx / L) * 0.3, n.cz - (n.nz / L) * 0.3)];
      if (hp === null || hm === null || Math.abs(hp - hm) < 0.05) continue;
      if (hp < hm) dung += 1; else nguoc += 1;
    }
    expect(dung).toBeGreaterThan(3000);
    expect(nguoc).toBe(0);
  });
  it('từ lòng đường bước lên hè ở 40 chỗ thật: lên được hết (trước: 20 / 40)', async () => {
    const v = hd.mat.vt;
    const ds: Array<[number, number, number, number, number]> = [];
    for (let i = 0; i < v.length; i += 9) {
      if (Math.abs(hd.mat.mau[i] - 0.79) > 0.005 || Math.abs(hd.mat.mau[i + 1] - 0.775) > 0.006) continue;
      const n = phapTuyen(v, i);
      const L = Math.hypot(n.nx, n.nz);
      if (L > 1e-6) ds.push([n.cx, n.cy, n.cz, n.nx / L, n.nz / L]);
    }
    const vl = await taoVatLy(d, { x: 0, z: 0, cao: caoTai(d, 0, 0) });
    vl.themLuoi(new Float32Array(v), chiSo(v.length), null, true);
    let len = 0;
    for (let k = 0; k < 40; k += 1) {
      const [cx, cy, cz, nx, nz] = ds[(k * 7919) % ds.length];
      vl.dichChuyen(cx + nx * 1.2, cy - 0.1, cz + nz * 1.2);
      for (let i = 0; i < 20; i += 1) vl.buoc(1 / 60, { x: 0, z: 0 }, false, false);
      const y0 = vl.chan();
      let cuc = -Infinity; let xa = -Infinity;
      for (let i = 0; i < 60; i += 1) {
        vl.buoc(1 / 60, { x: -nx, z: -nz }, false, false);
        const q = vl.viTri(); const t = (q.x - cx) * -nx + (q.z - cz) * -nz;
        if (t > 0.35 && t < 1) cuc = Math.max(cuc, vl.chan());
        xa = Math.max(xa, t);
      }
      if (xa > 0.5 && cuc > y0 + 0.12) len += 1;
    }
    expect(len).toBe(40);
  }, 120000);
});

describe('Đợt 9 Q3 - người tự động bám mặt trên cùng', () => {
  it('lên bậc từng nấc (<= 0,45 m), không nhảy lên mái; bước khỏi mép thì rơi mượt', () => {
    const san = (y: number) => (y >= 1.2 ? 1.2 : y >= 0.15 ? 0.15 : 0);
    expect(yBamMat(undefined, 0, san, 0.1)).toBe(0.15);
    expect(yBamMat(0, 0, san, 0.1)).toBe(0.15);
    expect(yBamMat(0.15, 0, san, 0.1)).toBe(0.15);
    // Mái 5 m: đứng dưới đất thì không bị nhấc lên mái.
    expect(yBamMat(0, 0, (y) => (y >= 5 ? 5 : 0), 0.1)).toBe(0);
    // Rơi khỏi bục 1,2 m: mỗi khung tụt tối đa TOC_ROI * dt.
    expect(yBamMat(1.2, 0, () => 0, 0.05)).toBeCloseTo(1.2 - TOC_ROI * 0.05);
    expect(BUOC_LEN).toBeLessThanOrEqual(0.45);
  });
  it('main + lớp người: truyền mặt Rapier cho NPC; mô hình studio có va chạm', () => {
    const main = nguonGame();
    expect(main).toContain('}, ngChoi, ns.nguoi, ns.that, coVaCham ? matDuoiNpc : undefined,');
    expect(main).toContain('themVaCham = (o) => vl.themLuoi(...luoiTuMoHinh(o));');
    expect(readFileSync('src/the-gioi/nguoi-qua-lai.ts', 'utf8')).toContain('n.y = matDuoi ? yBamMat(n.y, mat, (y) => matDuoi(n.x, n.z, y), dt) : mat;');
  });
  it('lưới va chạm từ mô hình studio chặn người (tường trong mô hình)', async () => {
    const { luoiTuMoHinh } = await import('../../the-gioi/va-cham');
    const THREE = await import('three');
    const o = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 8));
    o.add(m);
    o.position.set(x0 + 5, cao + 1.5, z0);
    const [dinh, cs] = luoiTuMoHinh(o);
    expect(dinh.length).toBe(24 * 3);
    const vl = await taoVatLy(d, { x: x0, z: z0, cao });
    vl.themLuoi(dinh, cs);
    for (let i = 0; i < 240; i += 1) vl.buoc(1 / 60, { x: 1, z: 0 }, false, false);
    expect(vl.viTri().x).toBeLessThan(x0 + 4.5);
  });
});

describe('Đợt 9 Q3 - cầu thang trên sườn núi', () => {
  // Sườn đổ xuống phía trước cổng (dốc 1:2): sân cao hơn chân cổng 2 m nhưng đất tiếp tục thấp xuống.
  const suon = (x: number, z: number) => (z < 0 ? 0 : -z * 0.5) + 0 * x;
  it('bậc chạy tới khi CHẠM ĐẤT thật (không lơ lửng), có thành hai bên quay ra ngoài, không dốc xe khi chênh lớn', () => {
    // Hướng PI: trước cổng = +z. Mép sân ở z = 5.
    const b = dungBacCong({ x: 0, z: 0, huong: Math.PI, sau: 10, rong: 10, ySan: 2 }, (x, z) => suon(x, z - 5));
    expect(b.soBac).toBeGreaterThan(Math.ceil((2 - suon(0, 1.5)) / 0.15));
    // Bậc cuối nằm sát đất.
    let yThap = Infinity; let zXa = 0;
    for (let i = 1; i < b.vt.length; i += 3) if (b.vt[i] < yThap + 1e-9 && b.vt[i + 1] > zXa - 1e-9) { yThap = Math.min(yThap, b.vt[i]); zXa = Math.max(zXa, b.vt[i + 1]); }
    const ganDat = b.vt.some((_, i) => i % 3 === 1 && Math.abs(b.vt[i] - suon(0, b.vt[i + 1] - 5)) < 0.2 && b.vt[i + 1] > 6);
    expect(ganDat).toBe(true);
    let thanh = 0;
    for (let i = 0; i < b.vt.length; i += 9) {
      const n = phapTuyen(b.vt, i);
      if (Math.abs(n.ny) > 1e-6 || Math.abs(n.nz) > 1e-6) continue;
      thanh += 1;
      expect(Math.sign(n.nx), `thành ở x=${n.cx.toFixed(2)}`).toBe(Math.sign(n.cx));
    }
    expect(thanh).toBeGreaterThan(4);
    const lon = dungBacCong({ x: 0, z: 0, huong: Math.PI, sau: 10, rong: 10, ySan: 4 }, () => 0);
    expect(lon.vt.length / 9).toBeLessThan(lon.soBac * 8 + 4);
  });
});
