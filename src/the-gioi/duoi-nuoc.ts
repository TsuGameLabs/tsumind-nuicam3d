/**
 * DƯỚI NƯỚC + RÁC trong cảnh (đợt 3 ngày 14/10/2026, Phase 8). Hình dựng bằng mã (ít tam giác), vẽ bằng `InstancedMesh`:
 *  - cá: thân hình thoi dẹt + đuôi + vây lưng; màu theo loài (instanceColor); đuôi quẫy bằng shader theo thời gian;
 *  - đá đáy hồ (khối 12 mặt chia một lần cho tròn), nằm trên đáy đã khoét;
 *  - nước văng: bể 48 mảnh sáng mờ dần, phun ở hai tay khi bơi;
 *  - rác (giấy, bọc ni lông, lon) quanh người chơi + thùng rác dọc vỉa hè.
 * Hồ ở xa hơn `TAM_CA` mét: cá và đá của hồ đó không cập nhật / không vẽ.
 */
import * as THREE from 'three';
import { CA, dienTich, dungDanCa, rDaDay, raiRac, viTriCa, type Ca, type LoaiRac } from '../loi/duoi-nuoc';

export const TAM_CA = 220;
const dongHo = { value: 0 };

/** Một con cá dài 1 m (co giãn theo `dai`), đầu hướng -Z, bụng ở y = 0. */
export const hinhCa = (): THREE.BufferGeometry => {
  const vt: number[] = [];
  const tg = (a: number[], b: number[], c: number[]) => vt.push(...a, ...b, ...c);
  // Thân: 8 mặt cắt hình e-lip dọc trục z, mỗi mặt 8 đỉnh.
  const muc = [[-0.5, 0], [-0.42, 0.06], [-0.25, 0.11], [-0.05, 0.12], [0.15, 0.1], [0.3, 0.065], [0.4, 0.035], [0.45, 0.02]];
  const vong = muc.map(([z, r]) => Array.from({ length: 8 }, (_, k) => {
    const g = (k / 8) * Math.PI * 2;
    return [Math.cos(g) * r * 0.55, 0.12 + Math.sin(g) * r, z];
  }));
  for (let i = 0; i < vong.length - 1; i += 1) for (let k = 0; k < 8; k += 1) {
    const [a, b, c, d] = [vong[i][k], vong[i][(k + 1) % 8], vong[i + 1][k], vong[i + 1][(k + 1) % 8]];
    tg(a, c, b); tg(b, c, d);
  }
  // Đuôi (hai thùy) + vây lưng.
  tg([0, 0.12, 0.43], [0, 0.26, 0.6], [0, 0.15, 0.5]);
  tg([0, 0.12, 0.43], [0, 0.09, 0.5], [0, -0.02, 0.6]);
  tg([0, 0.23, -0.12], [0, 0.31, 0.05], [0, 0.22, 0.18]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  g.computeVertexNormals();
  return g;
};

const vatLieuCa = (): THREE.MeshLambertMaterial => {
  const vl = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  // Quẫy: phần sau thân (z > 0) uốn sang ngang theo sóng chạy dọc thân; mỗi con một pha (lấy từ ma trận bản sao).
  vl.onBeforeCompile = (sh) => {
    sh.uniforms.uDongHo = dongHo;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uDongHo;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float pha = 0.0;
#ifdef USE_INSTANCING
  pha = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.3;
#endif
float sau = max(0.0, position.z + 0.1);
transformed.x += sin(uDongHo * 9.0 + pha - position.z * 6.0) * 0.12 * sau * sau * 2.0;`);
  };
  vl.customProgramCacheKey = () => 'ca-quay';
  return vl;
};

interface HoCa { tam: { x: number; z: number }; banKinh: number; muc: number; ca: Ca[]; da: ReturnType<typeof rDaDay> }

export interface LopDuoiNuoc {
  nhom: THREE.Group;
  capNhat: (t: number, tam: THREE.Vector3, caoTai: (x: number, z: number) => number) => void;
  phunNuoc: (x: number, y: number, z: number) => void;
  soCa: () => number;
}

export const dungDuoiNuoc = (ho: Array<{ ten?: string | null; muc: number; tam: [number, number]; vong: Array<[number, number]> }>): LopDuoiNuoc => {
  const nhom = new THREE.Group();
  nhom.name = 'duoi-nuoc';
  const dsHo: HoCa[] = ho.map((h, i) => {
    let r = 0;
    for (const [x, z] of h.vong) r = Math.max(r, Math.hypot(x - h.tam[0], z - h.tam[1]));
    const thuyLiem = /thu[ỷy] li[êe]m/i.test(h.ten ?? '');
    return { tam: { x: h.tam[0], z: h.tam[1] }, banKinh: r * 0.7, muc: h.muc, ca: dungDanCa(i + 1, dienTich(h.vong), thuyLiem), da: rDaDay(i + 1, h.vong) };
  });
  const TOI_DA_CA = 400;
  const ca = new THREE.InstancedMesh(hinhCa(), vatLieuCa(), TOI_DA_CA);
  ca.frustumCulled = false;
  ca.count = 0;
  const da = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ color: '#6f6a5e' }), 1200);
  da.frustumCulled = false;
  da.count = 0;
  nhom.add(ca, da);
  // Nước văng: bể sprite cộng sáng.
  const anh = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const b = c.getContext('2d') as CanvasRenderingContext2D; const g = b.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); b.fillStyle = g; b.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const giot = Array.from({ length: 48 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: anh, color: '#e6f4ff', transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false;
    nhom.add(s);
    return { s, tuoi: 99, vy: 0, vx: 0, vz: 0 };
  });
  let giotKe = 0;
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const p = new THREE.Vector3();
  const c = new THREE.Color();
  const len = new THREE.Vector3(0, 1, 0);
  let tCu = 0;
  let tamDa = '';
  return {
    nhom,
    soCa: () => ca.count,
    phunNuoc(x, y, z) {
      for (let k = 0; k < 3; k += 1) {
        const g = giot[giotKe];
        giotKe = (giotKe + 1) % giot.length;
        g.tuoi = 0;
        g.s.position.set(x + (Math.random() - 0.5) * 0.2, y, z + (Math.random() - 0.5) * 0.2);
        g.vy = 1.2 + Math.random() * 1.2;
        g.vx = (Math.random() - 0.5) * 1.4;
        g.vz = (Math.random() - 0.5) * 1.4;
        g.s.visible = true;
      }
    },
    capNhat(t, tam, caoTai) {
      const dt = Math.min(0.1, Math.max(0, t - tCu));
      tCu = t;
      dongHo.value = t;
      for (const g of giot) {
        if (!g.s.visible) continue;
        g.tuoi += dt;
        g.vy -= 9 * dt;
        g.s.position.x += g.vx * dt; g.s.position.y += g.vy * dt; g.s.position.z += g.vz * dt;
        const m = g.s.material as THREE.SpriteMaterial;
        m.opacity = Math.max(0, 0.85 - g.tuoi * 1.6);
        g.s.scale.setScalar(0.12 + g.tuoi * 0.35);
        if (m.opacity <= 0) g.s.visible = false;
      }
      let n = 0;
      const gan = dsHo.filter((h) => Math.hypot(h.tam.x - tam.x, h.tam.z - tam.z) < TAM_CA + h.banKinh);
      for (const h of gan) {
        const vt: Array<{ x: number; z: number }> = [];
        h.ca.forEach((x, i) => {
          if (n >= TOI_DA_CA) return;
          const v = viTriCa(x, x.theo >= 0 ? vt[x.theo] ?? null : null, h.tam, h.banKinh, t, i);
          vt[i] = v;
          // Độ sâu: cá to bơi sâu hơn, nhưng luôn trên đáy 15 cm và dưới mặt nước 25 cm.
          const day = caoTai(v.x, v.z);
          const y = Math.max(day + 0.15, Math.min(h.muc - 0.25 - x.dai * 0.6, day + 0.3 + (h.muc - day) * 0.45));
          q.setFromAxisAngle(len, v.huong);
          sc.setScalar(x.dai);
          p.set(v.x, y, v.z);
          ca.setMatrixAt(n, mt.compose(p, q, sc));
          ca.setColorAt(n, c.set(CA[x.loai].mau));
          n += 1;
        });
      }
      ca.count = n;
      ca.instanceMatrix.needsUpdate = true;
      if (ca.instanceColor) ca.instanceColor.needsUpdate = true;
      // Đá: chỉ dựng lại khi tập hồ gần đổi.
      const khoa = gan.map((h) => dsHo.indexOf(h)).join(',');
      if (khoa !== tamDa) {
        tamDa = khoa;
        let k = 0;
        for (const h of gan) for (const r of h.da) {
          if (k >= 1200) break;
          q.setFromAxisAngle(len, r.xoay);
          sc.set(r.co, r.co * 0.6, r.co * 0.9);
          p.set(r.x, caoTai(r.x, r.z) + r.co * 0.12, r.z);
          da.setMatrixAt(k, mt.compose(p, q, sc));
          k += 1;
        }
        da.count = k;
        da.instanceMatrix.needsUpdate = true;
      }
    },
  };
};

/** Rác quanh người chơi + thùng rác cố định. */
export const dungRac = (thung: Array<{ x: number; z: number; huong: number }>, caoMat: (x: number, z: number) => number) => {
  const nhom = new THREE.Group();
  nhom.name = 'rac';
  const mau: Record<LoaiRac, string[]> = { giay: ['#f1efe6', '#e7e2d3'], 'bao-ni-lon': ['#2f6fd0', '#e5e7eb', '#d23c3c', '#1f2937'], lon: ['#c62828', '#9aa3a8'] };
  const hinh: Record<LoaiRac, THREE.BufferGeometry> = {
    giay: new THREE.PlaneGeometry(0.22, 0.16).rotateX(-Math.PI / 2).translate(0, 0.01, 0),
    'bao-ni-lon': new THREE.IcosahedronGeometry(0.14, 0).scale(1, 0.45, 0.8).translate(0, 0.05, 0),
    lon: new THREE.CylinderGeometry(0.033, 0.033, 0.12, 8).rotateZ(Math.PI / 2).translate(0, 0.033, 0),
  };
  const luoi = Object.fromEntries((Object.keys(hinh) as LoaiRac[]).map((l) => {
    const m = new THREE.InstancedMesh(hinh[l], new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 220);
    m.frustumCulled = false; m.count = 0; nhom.add(m);
    return [l, m];
  })) as unknown as Record<LoaiRac, THREE.InstancedMesh>;
  // Thùng rác: thân trụ xanh + nắp tối (một hình gộp, màu theo đỉnh).
  const th = new THREE.CylinderGeometry(0.26, 0.22, 0.8, 12).translate(0, 0.4, 0);
  const nap = new THREE.CylinderGeometry(0.29, 0.29, 0.06, 12).translate(0, 0.83, 0);
  const tron = (g: THREE.BufferGeometry, m: string) => { const n = g.toNonIndexed(); const col = new THREE.Color(m); n.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n.attributes.position.count }, () => [col.r, col.g, col.b]).flat(), 3)); return n; };
  const hinhThung = (() => { const a = tron(th, '#2e7d32'); const b = tron(nap, '#1b3d1d'); const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.Float32BufferAttribute([...(a.attributes[k].array as Float32Array), ...(b.attributes[k].array as Float32Array)], 3)); return g; })();
  const thungs = new THREE.InstancedMesh(hinhThung, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, thung.length));
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  thung.forEach((t, i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.huong); thungs.setMatrixAt(i, mt.compose(p.set(t.x, caoMat(t.x, t.z), t.z), q, one)); });
  // Đợt 9 Q6 (Z24): rác đang bay (xe cán / đi sát) - bể cố định, không cấp phát mỗi khung.
  const bay: Array<{ l: LoaiRac; i: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; xoay: number; song: boolean }> = [];
  const viTriRac: Record<LoaiRac, Array<[number, number, number]>> = { giay: [], 'bao-ni-lon': [], lon: [] };
  const [qLat, vTruc] = [new THREE.Quaternion(), new THREE.Vector3()];
  thungs.count = thung.length;
  thungs.castShadow = true;
  nhom.add(thungs);
  let [tx, tz] = [Number.NaN, Number.NaN];
  const c = new THREE.Color();
  return {
    nhom,
    soThung: thung.length,
    capNhat(tam: THREE.Vector3, banKinh: number, cam: (x: number, z: number) => boolean) {
      nhom.visible = banKinh > 0;
      if (banKinh <= 0 || Math.hypot(tam.x - tx, tam.z - tz) < 8) return;
      [tx, tz] = [tam.x, tam.z];
      const dem: Record<LoaiRac, number> = { giay: 0, 'bao-ni-lon': 0, lon: 0 };
      for (const r of raiRac(tam.x, tam.z, banKinh, cam)) {
        const m = luoi[r.loai];
        const i = dem[r.loai]++;
        if (i >= 220) continue;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r.xoay);
        m.setMatrixAt(i, mt.compose(p.set(r.x, caoMat(r.x, r.z), r.z), q, one));
        (viTriRac[r.loai][i] ??= [0, 0, 0]).splice(0, 3, r.x, r.z, r.xoay);
        const ds = mau[r.loai];
        m.setColorAt(i, c.set(ds[Math.floor(r.xoay * 10) % ds.length]));
      }
      for (const l of Object.keys(luoi) as LoaiRac[]) { luoi[l].count = Math.min(220, dem[l]); luoi[l].instanceMatrix.needsUpdate = true; if (luoi[l].instanceColor) luoi[l].instanceColor.needsUpdate = true; }
      bay.length = 0;
    },
    /**
     * Đợt 9 Q6 (Z24): thùng rác thứ `i` - đặt tư thế (dời / nhấc / lật / quay so với chỗ cũ) hoặc `null` = về như cũ. `an` = vỡ (ẩn).
     */
    datThung(i: number, tt: { dx: number; dz: number; y: number; lat: number; quay: number; an: boolean } | null) {
      const t = thung[i];
      if (!t) return;
      const [x, z] = tt ? [t.x + tt.dx, t.z + tt.dz] : [t.x, t.z];
      q.setFromAxisAngle(vTruc.set(0, 1, 0), t.huong + (tt?.quay ?? 0));
      if (tt && tt.lat) { const tocX = tt.dx; const tocZ = tt.dz; const L = Math.hypot(tocX, tocZ) || 1; qLat.setFromAxisAngle(vTruc.set(tocZ / L, 0, -tocX / L), tt.lat); q.premultiply(qLat); }
      // Nằm nghiêng: tâm thùng hạ xuống còn bán kính thân (0,25 m) - chân thùng không chui xuống đất.
      const y = caoMat(x, z) + (tt?.y ?? 0) + (tt ? Math.sin(tt.lat) * 0.25 : 0);
      thungs.setMatrixAt(i, mt.compose(p.set(x, y, z), q, tt?.an ? one.set(0, 0, 0) : one));
      one.set(1, 1, 1);
      thungs.instanceMatrix.needsUpdate = true;
    },
    /** Xe chạy qua: rác trong 1,3 m trước mũi xe bị hất bay theo hướng xe (tốc độ > 3 m/giây). */
    daXe(x: number, z: number, fx: number, fz: number, toc: number) {
      if (toc < 3) return;
      for (const l of Object.keys(luoi) as LoaiRac[]) {
        const n = luoi[l].count;
        for (let i = 0; i < n && bay.length < 24; i += 1) {
          const v = viTriRac[l][i];
          if (!v || Math.hypot(v[0] - x, v[1] - z) > 1.3 || bay.some((b) => b.l === l && b.i === i)) continue;
          const k = 0.35 + 0.25 * ((i * 7) % 5) / 5;
          bay.push({ l, i, x: v[0], y: caoMat(v[0], v[1]), z: v[1], vx: fx * toc * k + (((i * 13) % 7) - 3) * 0.3, vy: 1.2 + toc * 0.15, vz: fz * toc * k + (((i * 11) % 7) - 3) * 0.3, xoay: v[2], song: true });
        }
      }
    },
    /** Mỗi khung: rác đang bay rơi xuống, nằm lại chỗ mới. */
    capNhatBay(dt: number) {
      for (const b of bay) {
        if (!b.song) continue;
        b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.xoay += dt * 6;
        b.vx *= 1 - Math.min(1, dt * 1.2); b.vz *= 1 - Math.min(1, dt * 1.2);
        const dat = caoMat(b.x, b.z);
        if (b.y <= dat && b.vy < 0) { b.y = dat; b.song = false; const v = viTriRac[b.l][b.i]; if (v) v.splice(0, 3, b.x, b.z, b.xoay); }
        q.setFromAxisAngle(vTruc.set(0, 1, 0), b.xoay);
        luoi[b.l].setMatrixAt(b.i, mt.compose(p.set(b.x, b.y, b.z), q, one));
        luoi[b.l].instanceMatrix.needsUpdate = true;
      }
      for (let k = bay.length - 1; k >= 0; k -= 1) if (!bay[k].song) bay.splice(k, 1);
    },
  };
};
