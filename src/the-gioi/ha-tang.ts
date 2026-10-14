/**
 * HẠ TẦNG trong cảnh (đợt 3 ngày 14/10/2026, Phase 13): cáp treo (ga, trụ, hai sợi cáp võng, cabin chạy vòng), đèn đường + cột
 * điện + dây điện dọc đường lớn, bảng tên địa danh khi tới gần, lan can quanh Hồ Thuỷ Liêm (kèm lưới va chạm).
 */
import * as THREE from 'three';
import { CAO_TRU, diemTrenCap, dungDiemTua, nhip, viTriCabin, datDoc, type DiemTua } from '../loi/cap-treo';

export const SO_CABIN = 18;

export const dungCapTreo = (ds: Array<{ x: number; z: number; loai: string; ten: string | null }>, caoTai: (x: number, z: number) => number) => {
  const nhom = new THREE.Group();
  nhom.name = 'cap-treo';
  const td: DiemTua[] = dungDiemTua(ds, caoTai);
  const thep = new THREE.MeshLambertMaterial({ color: '#7d858c' });
  const son = new THREE.MeshLambertMaterial({ color: '#d84315' });
  // Ga: nhà mái vòm thấp + bệ.
  for (const p of td.filter((q) => q.loai === 'ga')) {
    const y0 = caoTai(p.x, p.z);
    const g = new THREE.Group();
    const than = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 12).translate(0, 3, 0), new THREE.MeshLambertMaterial({ color: '#e7e2d6' }));
    const mai = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 18, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.32, 1).translate(0, 6, 0), new THREE.MeshLambertMaterial({ color: '#1565c0', side: THREE.DoubleSide }));
    g.add(than, mai);
    g.position.set(p.x, y0, p.z);
    nhom.add(g);
  }
  // Trụ: thân thép thuôn + xà ngang đỡ hai sợi cáp.
  const hTru = new THREE.CylinderGeometry(0.45, 1.1, CAO_TRU, 8).translate(0, CAO_TRU / 2, 0);
  const hXa = new THREE.BoxGeometry(6.4, 0.5, 0.5);
  for (let i = 0; i < td.length; i += 1) {
    const p = td[i];
    if (p.loai !== 'tru') continue;
    const a = td[Math.max(0, i - 1)];
    const b = td[Math.min(td.length - 1, i + 1)];
    const huong = Math.atan2(b.x - a.x, b.z - a.z);
    const tru = new THREE.Mesh(hTru, thep);
    tru.position.set(p.x, caoTai(p.x, p.z), p.z);
    const xa = new THREE.Mesh(hXa, son);
    xa.position.set(p.x, p.y + 0.3, p.z);
    xa.rotation.y = huong;
    nhom.add(tru, xa);
  }
  // Hai sợi cáp: mỗi nhịp 12 đoạn (võng).
  const L = nhip(td).reduce((x, y) => x + y, 0);
  for (const ben of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= L; s += 6) { const q = diemTrenCap(td, s, ben); pts.push(new THREE.Vector3(q.x, q.y, q.z)); }
    nhom.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2b2b2b' })));
  }
  // Cabin: thân bo tròn (khối 8 cạnh kéo dài) + kính + móc treo.
  const hCabin = new THREE.CylinderGeometry(1.0, 1.0, 2.0, 8).rotateY(Math.PI / 8).scale(1, 1.05, 1).translate(0, -3.0, 0);
  const hMoc = new THREE.CylinderGeometry(0.06, 0.06, 2.0, 5).translate(0, -1.0, 0);
  const vlCabin = new THREE.MeshLambertMaterial({ color: '#fbc02d' });
  const cabins = Array.from({ length: SO_CABIN }, () => {
    const g = new THREE.Group();
    const than = new THREE.Mesh(hCabin, vlCabin);
    const kinh = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.03, 0.75, 8).rotateY(Math.PI / 8).translate(0, -2.6, 0), new THREE.MeshLambertMaterial({ color: '#263238' }));
    g.add(than, kinh, new THREE.Mesh(hMoc, thep));
    nhom.add(g);
    return g;
  });
  return {
    nhom,
    diemTua: td,
    ga: td.filter((q) => q.loai === 'ga'),
    capNhat(t: number) {
      cabins.forEach((g, k) => {
        const p = viTriCabin(td, k, SO_CABIN, t);
        g.position.set(p.x, p.y, p.z);
        g.rotation.y = p.huong;
      });
    },
    /** Vị trí SÀN cabin thứ k (người chơi đứng ở đây khi đi cáp treo). */
    sanCabin(k: number, t: number) { const p = viTriCabin(td, k, SO_CABIN, t); return { x: p.x, y: p.y - 4.0, z: p.z, huong: p.huong, s: p.s, chieu: p.chieu, tong: L }; },
  };
};

/** Đèn đường dọc đường có vỉa hè (mỗi 32 m, so le hai bên) + cột điện mỗi 45 m kèm dây. */
export const dungVenDuong = (ds: Array<{ rong: number; viaHe?: number; diem: Array<[number, number]> }>, caoMat: (x: number, z: number) => number) => {
  const nhom = new THREE.Group();
  nhom.name = 'ven-duong';
  const den: Array<{ x: number; z: number; huong: number }> = [];
  const cot: Array<{ x: number; z: number; huong: number }> = [];
  for (const d of ds) {
    if (!d.viaHe) continue;
    den.push(...datDoc(d.diem, 32, d.rong / 2 + 0.6, true));
    cot.push(...datDoc(d.diem, 45, d.rong / 2 + d.viaHe - 0.3));
  }
  const thep = new THREE.MeshLambertMaterial({ color: '#8a9297' });
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  const len = new THREE.Vector3(0, 1, 0);
  // Đèn: cột 8 m + cần vươn ra lòng đường + chụp đèn.
  const hCot = new THREE.CylinderGeometry(0.07, 0.11, 8, 6).translate(0, 4, 0);
  const hCan = new THREE.BoxGeometry(0.06, 0.06, 1.6).translate(0, 7.9, -0.8);
  const hChup = new THREE.BoxGeometry(0.3, 0.12, 0.55).translate(0, 7.85, -1.55);
  const iCot = new THREE.InstancedMesh(hCot, thep, Math.max(1, den.length));
  const iCan = new THREE.InstancedMesh(hCan, thep, Math.max(1, den.length));
  const vlChup = new THREE.MeshBasicMaterial({ color: '#4b5156' });
  const iChup = new THREE.InstancedMesh(hChup, vlChup, Math.max(1, den.length));
  const mtDen = den.map((d) => { q.setFromAxisAngle(len, d.huong); return mt.compose(p.set(d.x, caoMat(d.x, d.z), d.z), q, one).clone(); });
  for (const m of [iCot, iCan, iChup]) { m.count = 0; m.castShadow = true; m.frustumCulled = false; nhom.add(m); }
  // Cột điện bê tông 10 m + xà, dây nối liền các cột cùng tuyến.
  const hCd = new THREE.BoxGeometry(0.28, 10, 0.28).translate(0, 5, 0);
  const hXa = new THREE.BoxGeometry(1.8, 0.12, 0.12).translate(0, 9.4, 0);
  const vlBt = new THREE.MeshLambertMaterial({ color: '#b5b1a7' });
  const iCd = new THREE.InstancedMesh(hCd, vlBt, Math.max(1, cot.length));
  const iXa = new THREE.InstancedMesh(hXa, vlBt, Math.max(1, cot.length));
  const dayCua: number[][] = [];
  const mtCot: THREE.Matrix4[] = [];
  cot.forEach((c, i) => {
    q.setFromAxisAngle(len, c.huong);
    const y = caoMat(c.x, c.z);
    mtCot.push(mt.compose(p.set(c.x, y, c.z), q, one).clone());
    const day: number[] = [];
    dayCua.push(day);
    const n = cot[i + 1];
    if (n && Math.hypot(n.x - c.x, n.z - c.z) < 60) {
      const yn = caoMat(n.x, n.z);
      for (const lx of [-0.8, 0.8]) {
        const [ax, az] = [c.x + Math.cos(c.huong) * lx, c.z - Math.sin(c.huong) * lx];
        const [bx, bz] = [n.x + Math.cos(n.huong) * lx, n.z - Math.sin(n.huong) * lx];
        for (let k = 0; k < 8; k += 1) {
          const [f0, f1] = [k / 8, (k + 1) / 8];
          const yv = (f: number) => y + 9.5 + (yn - y) * f - 4 * 0.6 * f * (1 - f);
          day.push(ax + (bx - ax) * f0, yv(f0), az + (bz - az) * f0, ax + (bx - ax) * f1, yv(f1), az + (bz - az) * f1);
        }
      }
    }
  });
  for (const m of [iCd, iXa]) { m.count = 0; m.castShadow = true; m.frustumCulled = false; nhom.add(m); }
  const dayDien = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#222' }));
  dayDien.frustumCulled = false;
  nhom.add(dayDien);
  // Quầng sáng đèn đường (bật từ 18:00): sprite cộng màu dưới chụp đèn.
  const anh = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const b = c.getContext('2d') as CanvasRenderingContext2D; const g = b.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(1, 'rgba(255,236,190,0)'); b.fillStyle = g; b.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const quang = den.map((d) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: anh, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
    s.position.set(d.x - Math.sin(d.huong) * 1.55, caoMat(d.x, d.z) + 7.7, d.z - Math.cos(d.huong) * 1.55);
    s.scale.setScalar(2.4);
    s.visible = false;
    nhom.add(s);
    return s;
  });
  let batCu: boolean | null = null;
  // CHỈ VẼ TRONG BÁN KÍNH quanh người chơi (Phase 17 đo: toàn xã 596 đèn + 423 cột = 38.760 tam giác ở mức Thấp, gấp đôi cả địa hình).
  // Dựng lại danh sách thể hiện khi người chơi đã đi quá 1/4 bán kính - không phải mỗi khung.
  let tamCu: { x: number; z: number; r: number } | null = null;
  const hienDen: boolean[] = den.map(() => false);
  return {
    nhom, soDen: den.length, soCot: cot.length,
    dangVe: () => iCot.count + iCd.count,
    ganCho(x: number, z: number, r: number) {
      if (tamCu && tamCu.r === r && Math.hypot(x - tamCu.x, z - tamCu.z) < r / 4) return;
      tamCu = { x, z, r };
      let n = 0;
      den.forEach((d, i) => {
        hienDen[i] = Math.hypot(d.x - x, d.z - z) < r;
        if (!hienDen[i]) return;
        iCot.setMatrixAt(n, mtDen[i]); iCan.setMatrixAt(n, mtDen[i]); iChup.setMatrixAt(n, mtDen[i]); n += 1;
      });
      for (const m of [iCot, iCan, iChup]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
      let k = 0;
      cot.forEach((c, i) => { if (Math.hypot(c.x - x, c.z - z) < r) { iCd.setMatrixAt(k, mtCot[i]); iXa.setMatrixAt(k, mtCot[i]); k += 1; } });
      for (const m of [iCd, iXa]) { m.count = k; m.instanceMatrix.needsUpdate = true; }
      const day: number[] = [];
      // Một nhịp dây nối cột i với cột i + 1: chỉ vẽ khi CẢ HAI cột đang hiện (không có dây treo lơ lửng ngoài bán kính).
      const trong = (c: { x: number; z: number } | undefined) => Boolean(c) && Math.hypot((c as { x: number }).x - x, (c as { z: number }).z - z) < r;
      cot.forEach((c, i) => { if (trong(c) && trong(cot[i + 1])) for (const v of dayCua[i]) day.push(v); });
      dayDien.geometry.dispose();
      dayDien.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(day, 3));
      quang.forEach((s, i) => { s.visible = Boolean(batCu) && hienDen[i]; });
    },
    datDen(bat: boolean) {
      if (bat === batCu) return;
      batCu = bat;
      vlChup.color.set(bat ? '#fff1c4' : '#4b5156');
      quang.forEach((s, i) => { s.visible = bat && hienDen[i]; });
    },
  };
};

/** Bảng tên địa danh: bảng gỗ hai cột, chữ vẽ bằng canvas; chỉ dựng cho `toiDa` địa danh gần nhất (trong 45 m). */
export const dungBangTen = (toiDa = 5) => {
  const nhom = new THREE.Group();
  nhom.name = 'bang-ten';
  const bang = Array.from({ length: toiDa }, () => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group();
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide }));
    mat.position.y = 1.9;
    const go = new THREE.MeshLambertMaterial({ color: '#5d4037' });
    for (const x of [-1.45, 1.45]) { const cot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.1).translate(0, 1.15, 0), go); cot.position.x = x; g.add(cot); }
    g.add(mat);
    g.visible = false;
    nhom.add(g);
    return { g, c, tx, ten: '' };
  });
  const ve = (b: (typeof bang)[number], ten: string) => {
    const x = b.c.getContext('2d') as CanvasRenderingContext2D;
    x.fillStyle = '#6d4c41'; x.fillRect(0, 0, 512, 128);
    x.strokeStyle = '#f1e3c6'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 112);
    x.fillStyle = '#fff8e1'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let co = 52;
    do { x.font = `700 ${co}px system-ui, sans-serif`; co -= 2; } while (x.measureText(ten).width > 470 && co > 18);
    x.fillText(ten, 256, 66);
    b.tx.needsUpdate = true;
    b.ten = ten;
  };
  return {
    nhom,
    capNhat(tam: THREE.Vector3, poi: Array<{ ten: string; x: number; z: number }>, caoMat: (x: number, z: number) => number) {
      const gan = poi.map((q) => ({ q, d: Math.hypot(q.x - tam.x, q.z - tam.z) })).filter((o) => o.d < 45).sort((a, b) => a.d - b.d).slice(0, toiDa);
      bang.forEach((b, i) => {
        const o = gan[i];
        b.g.visible = Boolean(o);
        if (!o) return;
        if (b.ten !== o.q.ten) ve(b, o.q.ten);
        // Đặt cạnh cột mốc 3 m, quay về phía người chơi.
        const [x, z] = [o.q.x + 3, o.q.z];
        b.g.position.set(x, caoMat(x, z), z);
        b.g.rotation.y = Math.atan2(tam.x - x, tam.z - z);
      });
    },
  };
};

/** Lan can quanh một hồ: trụ mỗi 2,5 m + hai thanh ngang; trả cả lưới va chạm (mặt đứng) để không đi xuyên. */
export const dungLanCan = (vong: Array<[number, number]>, caoTai: (x: number, z: number) => number, lui = 1.2) => {
  const nhom = new THREE.Group();
  nhom.name = 'lan-can';
  // Lùi ra ngoài mép nước `lui` mét (theo hướng từ tâm).
  const [cx, cz] = [vong.reduce((t, p) => t + p[0], 0) / vong.length, vong.reduce((t, p) => t + p[1], 0) / vong.length];
  const ngoai = vong.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return [x + ((x - cx) / d) * lui, z + ((z - cz) / d) * lui] as [number, number]; });
  const vlSat = new THREE.MeshLambertMaterial({ color: '#2f3b45' });
  const tru: number[] = [];
  const vt: number[] = [];
  for (let i = 0; i < ngoai.length; i += 1) {
    const [x0, z0] = ngoai[i];
    const [x1, z1] = ngoai[(i + 1) % ngoai.length];
    const L = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(L / 2.5));
    for (let k = 0; k < n; k += 1) {
      const [xa, za] = [x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n];
      const [xb, zb] = [x0 + ((x1 - x0) * (k + 1)) / n, z0 + ((z1 - z0) * (k + 1)) / n];
      const [ya, yb] = [caoTai(xa, za), caoTai(xb, zb)];
      tru.push(xa, ya, za);
      // Mặt đứng cao 1,05 m (va chạm + thanh ngang vẽ bằng hai dải mỏng).
      vt.push(xa, ya, za, xb, yb, zb, xa, ya + 1.05, za, xb, yb, zb, xb, yb + 1.05, zb, xa, ya + 1.05, za);
    }
  }
  const iTru = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 6).translate(0, 0.525, 0), vlSat, Math.max(1, tru.length / 3));
  const mt = new THREE.Matrix4();
  for (let i = 0; i < tru.length; i += 3) iTru.setMatrixAt(i / 3, mt.makeTranslation(tru[i], tru[i + 1], tru[i + 2]));
  iTru.count = tru.length / 3;
  nhom.add(iTru);
  // Hai thanh ngang (ở 0,5 m và 1,0 m) vẽ bằng đường.
  const thanh: number[] = [];
  for (let i = 0; i < tru.length; i += 3) {
    const j = (i + 3) % tru.length;
    for (const h of [0.5, 1.0]) thanh.push(tru[i], tru[i + 1] + h, tru[i + 2], tru[j], tru[j + 1] + h, tru[j + 2]);
  }
  nhom.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(thanh, 3)), new THREE.LineBasicMaterial({ color: '#2f3b45' })));
  return { nhom, vaCham: new Float32Array(vt) };
};
