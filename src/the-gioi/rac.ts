/**
 * RÁC + THÙNG RÁC dọc vỉa hè (Phase 8; tách khỏi `duoi-nuoc.ts` ở đợt 9 Q11 để lớp cá / đáy hồ nạp trễ - lớp rác cần ngay vì va chạm
 * phá hủy dùng thùng rác).
 */
import * as THREE from 'three';
import { raiRac, type LoaiRac } from '../loi/duoi-nuoc';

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
  // VL1: tư thế thùng đọc từ thế giới vật lý (một đối tượng dùng lại).
  const tuThe = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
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
     * VL1 (11/11/2026): tư thế thùng rác lấy THẲNG từ thế giới vật lý (`vl.doVatDong`) - thùng là VẬT ĐỘNG có CCD nên va với
     * người, xe, tường và thùng khác đều dội thật, thay cho quỹ đạo gõ tay của `datThung`.
     */
    datThungTuThe(i: number, x: number, y: number, z: number, qx: number, qy: number, qz: number, qw: number, an = false) {
      if (!thung[i]) return;
      q.set(qx, qy, qz, qw);
      thungs.setMatrixAt(i, mt.compose(p.set(x, y, z), q, an ? one.set(0, 0, 0) : one));
      one.set(1, 1, 1);
      thungs.instanceMatrix.needsUpdate = true;
    },
    /**
     * VL1: đồng bộ MỌI thùng trong 90 m với thế giới vật lý (xa hơn thì người chơi không thấy). `doc(ma, ra)` đọc tư thế vật động
     * vào `ra`; `vo` = thùng đã vỡ (ẩn hình). Dùng một đối tượng tạm chung - không cấp phát trong vòng lặp khung.
     */
    dongBoVatLy(ma: readonly number[], x0: number, z0: number, doc: (m: number, ra: typeof tuThe) => boolean, vo: ReadonlySet<number>) {
      for (let i = 0; i < ma.length; i += 1) {
        const t = thung[i];
        if (!t || Math.abs(t.x - x0) > 90 || Math.abs(t.z - z0) > 90) continue;
        if (doc(ma[i], tuThe)) this.datThungTuThe(i, tuThe.x, tuThe.y - 0.43, tuThe.z, tuThe.qx, tuThe.qy, tuThe.qz, tuThe.qw, vo.has(i));
      }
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
