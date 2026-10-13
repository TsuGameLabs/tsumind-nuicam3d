/**
 * ĐƯỜNG và NHÀ trong cảnh (Giai đoạn 1-2, mục 8.5) - khối đơn giản từ dữ liệu OpenStreetMap (`npm run duong`).
 * Đường: dải bám địa hình ở TỪNG mép, chia nhỏ 10 m, nhô `NANG_DUONG` (xem `loi/mat-duong.ts` - gốc rễ bánh xe chìm), có vạch sơn. Nhà: hộp đùn từ điểm móng thấp
 * nhất, mái phẳng; cơ sở tín ngưỡng tô màu ngói. Mỗi lớp gộp thành MỘT hình (một lượt vẽ).
 */
import * as THREE from 'three';
import { caoTai, type DiaHinh } from '../loi/dia-hinh';
import { NANG_DUONG, cotMatCat } from '../loi/mat-duong';

export interface Duong { cap: string; rong: number; ten: string | null; diem: Array<[number, number]> }
export interface Nha { cao: number; loai: 'nha' | 'chua'; vong: Array<[number, number]> }

/** Bước chia dọc tuyến (mét). Địa hình là lưới 30 m nội suy song tuyến: trên 10 m mặt đất gần như phẳng, dải đường bám sát. */
const BUOC_DOC = 10;

export const dungDuong = (ds: Duong[], d: DiaHinh): THREE.Mesh => {
  const vt: number[] = [];
  const mau: number[] = [];
  const vtVach: number[] = [];
  const nhua = new THREE.Color('#4f5258');
  const beTong = new THREE.Color('#8a8b88');
  const dat = new THREE.Color('#9a8566');
  type Dinh = [number, number, number];
  const tamGiac = (kho: number[], a: Dinh, b: Dinh, c: Dinh) => { kho.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
  for (const du of ds) {
    const m = du.rong >= 6.5 ? nhua : du.rong >= 4 ? beTong : dat;
    // Chia nhỏ để bám địa hình.
    const p: Array<[number, number]> = [];
    for (let i = 0; i < du.diem.length - 1; i += 1) {
      const [x0, z0] = du.diem[i];
      const [x1, z1] = du.diem[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / BUOC_DOC));
      for (let k = 0; k < n; k += 1) p.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n]);
    }
    p.push(du.diem[du.diem.length - 1]);
    // CHIA MỊN THEO ĐỊA HÌNH: giữa hai điểm liên tiếp, nếu mặt đất ở GIỮA (tại tim hoặc hai mép) lệch khỏi đường thẳng nối hai đầu
    // quá 6 cm thì chèn điểm giữa (tối đa 3 lần, tới 1,25 m). Đồng bằng giữ bước 10 m; sườn núi gập ghềnh mới tốn thêm tam giác.
    const nua = du.rong / 2;
    const lechGiua = (a: [number, number], b: [number, number]): number => {
      const dx = b[0] - a[0]; const dz = b[1] - a[1];
      const dl = Math.hypot(dx, dz) || 1;
      const [nx, nz] = [(-dz / dl) * nua, (dx / dl) * nua];
      let lech = 0;
      for (const k of [-1, 0, 1]) {
        const [ox, oz] = [nx * k, nz * k];
        const giua = caoTai(d, (a[0] + b[0]) / 2 + ox, (a[1] + b[1]) / 2 + oz);
        lech = Math.max(lech, Math.abs(giua - (caoTai(d, a[0] + ox, a[1] + oz) + caoTai(d, b[0] + ox, b[1] + oz)) / 2));
      }
      return lech;
    };
    for (let luot = 0; luot < 3; luot += 1) {
      for (let i = p.length - 2; i >= 0; i -= 1) {
        if (lechGiua(p[i], p[i + 1]) > 0.06) p.splice(i + 1, 0, [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]);
      }
    }
    const cot = cotMatCat(du.rong);
    // Lưới đỉnh [mặt cắt][cột]: mỗi đỉnh lấy độ cao địa hình CỦA CHÍNH NÓ + NANG_DUONG.
    const luoi: Dinh[][] = p.map((q, i) => {
      const a = p[Math.max(0, i - 1)];
      const b = p[Math.min(p.length - 1, i + 1)];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const dl = Math.hypot(dx, dz) || 1;
      return cot.map((l): Dinh => { const x = q[0] - (dz / dl) * l; const z = q[1] + (dx / dl) * l; return [x, caoTai(d, x, z) + NANG_DUONG, z]; });
    });
    // CHỐNG ĐẤT ĐÂM XUYÊN: mặt đất gồ lên ở GIỮA một ô (sống đất chạy chéo, bờ kênh trùng một đường lưới 30 m) thì tam giác phẳng
    // nối bốn đỉnh bị đất trồi qua (đo trên dữ liệu thật: tới 39 cm). Đo độ hụt ở tâm ô + tâm hai tam giác, nâng bốn đỉnh của ô lên
    // đúng ngần đó. Chỉ NÂNG, không hạ - mặt đường không bao giờ chìm.
    const nang: number[][] = luoi.map((h) => h.map(() => 0));
    for (let i = 0; i < luoi.length - 1; i += 1) {
      for (let c = 0; c < cot.length - 1; c += 1) {
        const [a, b, e, f] = [luoi[i][c], luoi[i][c + 1], luoi[i + 1][c], luoi[i + 1][c + 1]];
        const mau3 = (u: Dinh, v: Dinh, w: Dinh, ku: number, kv: number, kw: number) => caoTai(d, u[0] * ku + v[0] * kv + w[0] * kw, u[2] * ku + v[2] * kv + w[2] * kw) + NANG_DUONG - (u[1] * ku + v[1] * kv + w[1] * kw);
        let hut = 0;
        // Hai tam giác của ô là (a, e, b) và (b, e, f): tâm từng tam giác + trung điểm ba cạnh.
        for (const [u, v, w] of [[a, e, b], [b, e, f]] as Array<[Dinh, Dinh, Dinh]>) {
          hut = Math.max(hut, mau3(u, v, w, 1 / 3, 1 / 3, 1 / 3), mau3(u, v, w, 0.5, 0.5, 0), mau3(u, v, w, 0, 0.5, 0.5), mau3(u, v, w, 0.5, 0, 0.5));
        }
        if (hut > 0.01) for (const [ii, cc] of [[i, c], [i, c + 1], [i + 1, c], [i + 1, c + 1]]) nang[ii][cc] = Math.max(nang[ii][cc], hut);
      }
    }
    luoi.forEach((h, i) => h.forEach((q, c) => { q[1] += nang[i][c]; }));
    /** Điểm trên mặt cắt `i` ở độ lệch `l` so với tim - nội suy giữa hai cột kề. */
    const tren = (i: number, l: number, them: number): Dinh => {
      let c = 0;
      while (c < cot.length - 2 && l > cot[c + 1]) c += 1;
      const t = Math.max(0, Math.min(1, (l - cot[c]) / (cot[c + 1] - cot[c])));
      const [u, v] = [luoi[i][c], luoi[i][c + 1]];
      return [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t + them, u[2] + (v[2] - u[2]) * t];
    };
    const vach = (i: number, l0: number, l1: number) => {
      const [a, b, e, f] = [tren(i, l0, 0.03), tren(i, l1, 0.03), tren(i + 1, l0, 0.03), tren(i + 1, l1, 0.03)];
      tamGiac(vtVach, a, e, b);
      tamGiac(vtVach, b, e, f);
    };
    let quang = 0;
    for (let i = 0; i < luoi.length - 1; i += 1) {
      for (let c = 0; c < cot.length - 1; c += 1) {
        tamGiac(vt, luoi[i][c], luoi[i + 1][c], luoi[i][c + 1]);
        tamGiac(vt, luoi[i][c + 1], luoi[i + 1][c], luoi[i + 1][c + 1]);
        for (let k = 0; k < 6; k += 1) mau.push(m.r, m.g, m.b);
      }
      // Vạch sơn: đường từ 7 m có vạch tim NÉT ĐỨT (vẽ 10 m, nghỉ 10 m); đường từ 10 m có thêm hai vạch mép liền.
      if (du.rong >= 7 && Math.floor(quang / BUOC_DOC) % 2 === 0) vach(i, -0.09, 0.09);
      if (du.rong >= 10) { vach(i, -nua + 0.35, -nua + 0.5); vach(i, nua - 0.5, nua - 0.35); }
      quang += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
    }
  }
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  hinh.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  hinh.computeVertexNormals();
  const luoiDuong = new THREE.Mesh(hinh, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  luoiDuong.name = 'duong';
  // Vạch sơn là lưới CON riêng (đẩy độ sâu mạnh hơn mặt đường) - `geometry` của lưới cha chỉ chứa mặt đường (dùng cho `taoMatDi`).
  const hinhVach = new THREE.BufferGeometry();
  hinhVach.setAttribute('position', new THREE.Float32BufferAttribute(vtVach, 3));
  hinhVach.computeVertexNormals();
  const luoiVach = new THREE.Mesh(hinhVach, new THREE.MeshLambertMaterial({ color: '#e8e6dc', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }));
  luoiVach.name = 'vach-son';
  luoiDuong.add(luoiVach);
  return luoiDuong;
};

export const dungNha = (ds: Nha[], d: DiaHinh): THREE.Mesh => {
  const vt: number[] = [];
  const mau: number[] = [];
  const tuong = { nha: new THREE.Color('#d9d2c3'), chua: new THREE.Color('#e7c873') };
  const mai = { nha: new THREE.Color('#8c5a44'), chua: new THREE.Color('#b0452f') };
  const day = (x: number, y: number, z: number, m: THREE.Color) => { vt.push(x, y, z); mau.push(m.r, m.g, m.b); };
  for (const n of ds) {
    const v = n.vong;
    const mong = Math.min(...v.map(([x, z]) => caoTai(d, x, z))) - 0.5;
    const dinh = Math.max(...v.map(([x, z]) => caoTai(d, x, z))) + n.cao;
    const mt = tuong[n.loai];
    for (let i = 0; i < v.length; i += 1) {
      const [x0, z0] = v[i];
      const [x1, z1] = v[(i + 1) % v.length];
      day(x0, mong, z0, mt); day(x1, mong, z1, mt); day(x0, dinh, z0, mt);
      day(x0, dinh, z0, mt); day(x1, mong, z1, mt); day(x1, dinh, z1, mt);
    }
    // Mái phẳng: tam giác hoá bằng ShapeUtils (chịu được đa giác lõm).
    const diem = v.map(([x, z]) => new THREE.Vector2(x, z));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(diem, [])) {
      for (const k of [a, b, c]) day(v[k][0], dinh, v[k][1], mai[n.loai]);
    }
  }
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  hinh.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  hinh.computeVertexNormals();
  const luoi = new THREE.Mesh(hinh, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  luoi.name = 'nha';
  return luoi;
};
