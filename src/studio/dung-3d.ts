/**
 * ST3 (12/11/2026): DỰNG 3D ĐÚNG NHƯ TRÒ CHƠI cho phần đã vẽ ở studio - gọi CHÍNH các bộ dựng của trò chơi (bảng đầy đủ:
 * `BANG_DUNG_3D` ở `src/loi/dung-3d-studio.ts`). Trước ST3 các lớp này chỉ là nét (`lop-phu.ts`): sông / kênh, vùng (ruộng, hàng
 * rào, vườn, khu dân cư, bãi đỗ, khu cấm, mặt nước), hư hỏng mặt đường, biển báo, mực hồ, dải phân cách.
 *
 * Cập nhật TRỄ 150 ms sau thao tác cuối (`hen`) - kéo đỉnh / bấm liền nhiều lần không dựng lại từng bước. Mỗi lớp có khóa riêng: chỉ
 * dựng lại lớp có dữ liệu đổi. Lớp nét của `lop-phu.ts` giữ lại làm viền chọn / tay cầm.
 */
import * as THREE from 'three';
import type { ThaoTac } from '../loi/the-gioi-patch';
import { dungMatNuoc } from '../the-gioi/canh';
import { dungBienBao } from '../the-gioi/bien-bao';
import { luoiHuHong } from '../loi/hu-hong';
import { dungDaiPhanCach, type PhanCach } from '../loi/dai-phan-cach';
import { noiVao } from '../loi/mang';
import { caoCoMatBang, luoiMatBang } from '../loi/mat-bang';
import { gopVachTheoO } from '../loi/vach-ke-mat';
import { khoaO } from '../loi/the-gioi-patch';
import { luoiCauThang } from '../loi/cau-thang';
import { caoCoNenMong, luoiNenMong } from '../loi/nen-mong';
import { CAO_CO, gopCoTheoO, MAU_CO, MAU_HOA, taoCamTai, type KieuCo } from '../loi/co-rai';
import type { NguCanh } from './ngu-canh';

export const TRE_DUNG_3D = 150;

type Vung = Extract<ThaoTac, { loai: 'vung' }>;

/** Lưới màu theo đỉnh (màu sRGB của lõi -> tuyến tính của three.js), như `dung-the-gioi.ts`. */
const luoiMau = (vt: number[], mau: number[], vl: THREE.Material, ten: string): THREE.Mesh => {
  const cl = new THREE.Color();
  for (let i = 0; i < mau.length; i += 3) { cl.setRGB(mau[i], mau[i + 1], mau[i + 2], THREE.SRGBColorSpace); mau[i] = cl.r; mau[i + 1] = cl.g; mau[i + 2] = cl.b; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, vl);
  m.name = ten;
  return m;
};

export const khoiDung3d = (nc: NguCanh) => {
  const nhomNuoc = new THREE.Group(); nhomNuoc.name = 'st3-nuoc';
  const nhomVung3d = new THREE.Group(); nhomVung3d.name = 'st3-vung';
  const nhomHh = new THREE.Group(); nhomHh.name = 'st3-hu-hong';
  const nhomBien = new THREE.Group(); nhomBien.name = 'st3-bien-bao';
  const nhomPc = new THREE.Group(); nhomPc.name = 'st3-phan-cach';
  const nhomMb = new THREE.Group(); nhomMb.name = 'st4-mat-bang';
  const nhomVk = new THREE.Group(); nhomVk.name = 'st4-vach-ke';
  const nhomCt = new THREE.Group(); nhomCt.name = 'st5-cau-thang';
  const nhomNm = new THREE.Group(); nhomNm.name = 'st5-nen-mong';
  const nhomCo = new THREE.Group(); nhomCo.name = 'st5-co-rai';
  nc.canh.add(nhomNuoc, nhomVung3d, nhomHh, nhomBien, nhomPc, nhomMb, nhomVk, nhomCt, nhomNm, nhomCo);
  const khoa = { nuoc: '', vung: '', hh: '', bien: '', pc: '', mb: '', vk: '', ct: '', nm: '', co: '' };
  // ST5: vật liệu khối (cầu thang / nền móng) + hình bụi cỏ (chóp 5 cạnh cao 1 m, co theo dạng) dùng chung.
  const vlKhoi = new THREE.MeshLambertMaterial({ vertexColors: true });
  const hinhCo = new THREE.ConeGeometry(0.13, 1, 5).translate(0, 0.5, 0);
  const vlCo = new THREE.MeshLambertMaterial({ color: 0xffffff });
  // ST4: vật liệu dùng chung, tạo một lần (dựng lại chỉ thay hình).
  const vlMb = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const vlVk = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -24 });
  const don = (g: THREE.Group) => {
    for (const o of [...g.children]) {
      g.remove(o);
      // Lưới / vật liệu của mô hình thư viện (vườn, khu dân cư) là bản dùng chung của AssetManager - chỉ hủy cái tự dựng.
      // ST5: bụi cỏ dùng CHUNG hình `hinhCo` - chỉ nhả bộ đệm instance.
      o.traverse((x) => { if (x.userData.giuHinh) (x as THREE.InstancedMesh).dispose(); else if (x.userData.st3) { (x as THREE.Mesh).geometry?.dispose(); } });
    }
  };
  const tuDung = (o: THREE.Object3D) => { o.traverse((x) => { x.userData.st3 = true; }); return o; };
  let theVung = 0;
  /** Danh sách ĐÃ lọc ẩn (Outliner / cây loại) chụp lúc hẹn - sau 150 ms `nc.ds` đã là danh sách thật. */
  let dsDung: readonly ThaoTac[] = [];

  const dungNuoc = () => {
    const k = JSON.stringify(nc.hoNuoc.map((h) => [h.muc, h.vong.length, h.vong[0]]));
    if (k === khoa.nuoc) return;
    khoa.nuoc = k;
    don(nhomNuoc);
    nhomNuoc.add(tuDung(dungMatNuoc(nc.hoNuoc)));
  };
  const dungVung3d = () => {
    const ds = dsDung.filter((t): t is Vung => t.loai === 'vung' && t.kieu !== 'mat-nuoc');
    const k = JSON.stringify(ds) + nc.khoaDat + nc.khoaDuong.length;
    if (k === khoa.vung) return;
    khoa.vung = k;
    const the = ++theVung;
    if (!ds.length) { don(nhomVung3d); return; }
    void import('../the-gioi/vung').then(({ dungVung }) => {
      if (the !== theVung) return;
      const v = dungVung(ds, { caoMat: nc.cao, trenDuong: (x, z, le) => nc.chiMuc.tren(x, z, le), nha: nc.nhaHien.map((x) => x.n) });
      // Mặt phủ / cọc / thanh là hình tự dựng; mô hình rải (vườn, nhà mẫu) thêm sau, khi `xong`, là bản sao mẫu dùng chung.
      v.nhom.traverse((x) => { x.userData.st3 = true; });
      don(nhomVung3d);
      nhomVung3d.add(v.nhom);
      nhomVung3d.visible = nc.lop.vung;
      ghiSo();
    }).catch(() => { khoa.vung = ''; nc.bao('Không dựng được 3D của vùng - xem lớp nét.'); });
  };
  const dungHh = () => {
    const ds = dsDung.filter((t): t is Extract<ThaoTac, { loai: 'hu-hong' }> => t.loai === 'hu-hong');
    const k = JSON.stringify(ds) + nc.khoaDat + nc.khoaDuong.length;
    if (k === khoa.hh) return;
    khoa.hh = k;
    don(nhomHh);
    if (!ds.length) return;
    const vt: number[] = []; const mau: number[] = [];
    for (const h of ds) { const l = luoiHuHong(h, nc.cao, nc.chiMuc.tren(h.x, h.z, 0) ? [0.31, 0.32, 0.345] : [0.5, 0.42, 0.3]); noiVao(vt, l.vt); noiVao(mau, l.mau); }
    if (vt.length) nhomHh.add(tuDung(luoiMau(vt, mau, new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -20 }), 'hu-hong')));
  };
  const dungBien = () => {
    const ds = dsDung.filter((t): t is Extract<ThaoTac, { loai: 'bien-bao' }> => t.loai === 'bien-bao');
    const k = JSON.stringify(ds) + nc.khoaDat;
    if (k === khoa.bien) return;
    khoa.bien = k;
    don(nhomBien);
    if (ds.length) nhomBien.add(tuDung(dungBienBao(ds.map((b) => ({ x: b.x, y: nc.cao(b.x, b.z), z: b.z, huong: b.huong, kieu: b.kieu, so: b.so }))).nhom));
  };
  const dungPc = () => {
    const ds = nc.duongHien.filter((x) => (x.d as { phanCach?: PhanCach | null }).phanCach);
    const k = JSON.stringify(ds.map((x) => [x.id, x.d.diem, x.d.rong, (x.d as { phanCach?: PhanCach }).phanCach])) + nc.khoaDat;
    if (k === khoa.pc) return;
    khoa.pc = k;
    don(nhomPc);
    const vt: number[] = []; const mau: number[] = [];
    for (const x of ds) { const r = dungDaiPhanCach(x.d.diem, (x.d as { phanCach: PhanCach }).phanCach, x.d.rong, nc.cao); noiVao(vt, r.vt); noiVao(mau, r.mau); }
    if (vt.length) nhomPc.add(tuDung(luoiMau(vt, mau, new THREE.MeshLambertMaterial({ vertexColors: true }), 'dai-phan-cach')));
  };

  // ST4: MẶT BẰNG (lưới bám địa hình / mặt phẳng dốc + bó vỉa) và VẠCH KẺ (một lưới mỗi ô 256 m, nằm trên mặt bằng) - cùng hàm
  // thuần trò chơi ST4g dùng (`loi/mat-bang.ts`, `loi/vach-ke-mat.ts`).
  const dsMbDung = () => dsDung.filter((t): t is Extract<ThaoTac, { loai: 'mat-bang' }> => t.loai === 'mat-bang');
  const dungMb = () => {
    const ds = dsMbDung();
    const k = JSON.stringify(ds) + nc.khoaDat;
    if (k === khoa.mb) return;
    khoa.mb = k;
    don(nhomMb);
    for (const m of ds) {
      const l = luoiMatBang(m, nc.cao);
      if (!l.vt.length) continue;
      const g = luoiMau(l.vt, l.mau, vlMb, `mat-bang:${m.id}`);
      g.userData.idMb = m.id;
      nhomMb.add(tuDung(g));
    }
  };
  const dungVk = () => {
    const ds = dsDung.filter((t): t is Extract<ThaoTac, { loai: 'vach-ke' }> => t.loai === 'vach-ke');
    const k = JSON.stringify(ds) + JSON.stringify(dsMbDung()) + nc.khoaDat;
    if (k === khoa.vk) return;
    khoa.vk = k;
    don(nhomVk);
    if (!ds.length) return;
    for (const [o, l] of gopVachTheoO(ds, caoCoMatBang(dsMbDung(), nc.cao), khoaO)) if (l.vt.length) nhomVk.add(tuDung(luoiMau(l.vt, l.mau, vlVk, `vach-ke:${o}`)));
  };

  // ST5: NỀN MÓNG trước (cầu thang đặt lên sàn nền), CẦU THANG, rồi CỎ RẢI né mọi thứ đã có.
  type Op<L extends ThaoTac['loai']> = Extract<ThaoTac, { loai: L }>;
  const dsNm = () => dsDung.filter((t): t is Op<'nen-mong'> => t.loai === 'nen-mong');
  const dungNm = () => {
    const ds = dsNm();
    const k = JSON.stringify(ds) + nc.khoaDat;
    if (k === khoa.nm) return;
    khoa.nm = k; don(nhomNm);
    for (const m of ds) { const l = luoiNenMong(m, nc.cao); if (l.vt.length) { const g = luoiMau(l.vt, l.mau, vlKhoi, `nen-mong:${m.id}`); g.userData.idNm = m.id; g.userData.soCot = l.hop.length; nhomNm.add(tuDung(g)); } }
  };
  const dungCt = () => {
    const ds = dsDung.filter((t): t is Op<'cau-thang'> => t.loai === 'cau-thang');
    const k = JSON.stringify(ds) + JSON.stringify(dsNm()) + nc.khoaDat;
    if (k === khoa.ct) return;
    khoa.ct = k; don(nhomCt);
    const cao = caoCoNenMong(dsNm(), nc.cao);
    for (const t of ds) { const l = luoiCauThang(t, cao); if (l.vt.length) { const g = luoiMau(l.vt, l.mau, vlKhoi, `cau-thang:${t.id}`); g.userData.idCt = t.id; g.userData.soHop = l.hop.length; nhomCt.add(tuDung(g)); } }
  };
  const dungCo = () => {
    const ds = dsDung.filter((t): t is Op<'co-rai'> => t.loai === 'co-rai');
    const vatCan = dsDung.filter((t) => t.loai !== 'co-rai');
    const k = JSON.stringify(ds) + (ds.length ? JSON.stringify(vatCan) + nc.duongHien.length + nc.nhaHien.length : '') + nc.khoaDat;
    if (k === khoa.co) return;
    khoa.co = k; don(nhomCo);
    if (!ds.length) return;
    // Ô cấm: đường đang hiện (nửa bề rộng + 0,3 m), nhà, mặt bằng, nền móng, cầu thang, chân mô hình (bán kính ~1,2 m x cỡ).
    const cam = taoCamTai({
      tuyen: [...nc.duongHien.map((x) => ({ diem: x.d.diem, rong: (x.d.rong ?? 6) + 0.6 })), ...vatCan.flatMap((t) => (t.loai === 'cau-thang' ? [{ diem: t.diem, rong: t.rong + 0.4 }] : t.loai === 'ha-tang' ? [{ diem: t.diem, rong: 3 }] : []))],
      daGiac: [...nc.nhaHien.map((x) => x.n.vong), ...vatCan.flatMap((t) => (t.loai === 'mat-bang' || t.loai === 'nen-mong' ? [t.vong] : []))],
      tron: vatCan.flatMap((t) => (t.loai === 'them' ? [{ x: t.x, z: t.z, r: 1.2 * (t.co || 1) }] : [])),
    });
    const mt = new THREE.Matrix4(); const q = new THREE.Quaternion(); const truc = new THREE.Vector3(0, 1, 0); const vt = new THREE.Vector3(); const tl = new THREE.Vector3(); const cl = new THREE.Color();
    for (const [o, ds2] of gopCoTheoO(ds, cam, khoaO)) {
      const kieu = o.split('|')[1] as KieuCo;
      const m = new THREE.InstancedMesh(hinhCo, vlCo, ds2.length);
      m.name = `co-rai:${o}`;
      ds2.forEach((b, i) => {
        q.setFromAxisAngle(truc, b.xoay);
        m.setMatrixAt(i, mt.compose(vt.set(b.x, nc.cao(b.x, b.z) - 0.03, b.z), q, tl.set(b.tiLe, CAO_CO[kieu] * b.tiLe, b.tiLe)));
        const c = b.hoa ? MAU_HOA[b.hoa - 1] : MAU_CO[kieu];
        const k2 = 0.85 + (b.tiLe - 0.7) * 0.5;
        m.setColorAt(i, cl.setRGB(c[0] * k2, c[1] * k2, c[2] * k2, THREE.SRGBColorSpace));
      });
      m.computeBoundingSphere(); m.userData.giuHinh = true;
      nhomCo.add(tuDung(m));
    }
  };

  /** Số vật thể từng lớp cho bài thử (`__studio.st3()`); lớp vùng nạp trễ nên ghi lại cả khi nó xong. */
  const ghiSo = () => {
    (window as unknown as { __st3?: unknown }).__st3 = {
      nuoc: nhomNuoc.children[0]?.children.length ?? 0, vung: nhomVung3d.children.length ? nhomVung3d.children[0].children.length : 0,
      huHong: nhomHh.children.length, bienBao: nhomBien.children[0]?.children.length ?? 0, phanCach: nhomPc.children.length,
      matBang: nhomMb.children.length, vachKeO: nhomVk.children.length,
      cauThang: nhomCt.children.length, nenMong: nhomNm.children.length, coO: nhomCo.children.length,
      buiCo: nhomCo.children.reduce((n, o) => n + (o as THREE.InstancedMesh).count, 0),
      hopThang: nhomCt.children.reduce((n, o) => n + (o.userData.soHop as number), 0), cotNm: nhomNm.children.reduce((n, o) => n + (o.userData.soCot as number), 0),
      tamGiacVk: nhomVk.children.reduce((n, o) => n + ((o as THREE.Mesh).geometry.getAttribute('position').count / 3), 0),
    };
  };
  const apHien = () => {
    nhomNuoc.visible = nc.lop.nuoc;
    nhomVung3d.visible = nc.lop.vung;
    nhomHh.visible = nc.lop.haTang;
    nhomBien.visible = nc.lop.haTang;
    nhomPc.visible = nc.lop.duong;
    nhomMb.visible = nc.lop.vung;
    nhomVk.visible = nc.lop.duong;
    nhomCt.visible = nc.lop.haTang;
    nhomNm.visible = nc.lop.nha;
    nhomCo.visible = nc.lop.vung;
  };
  const dungNgay = () => {
    clearTimeout(hen);
    // Một lớp hỏng không kéo theo lớp khác; xóa khóa để lần sau thử lại.
    for (const [ten, f] of [['nuoc', dungNuoc], ['vung', dungVung3d], ['hh', dungHh], ['bien', dungBien], ['pc', dungPc], ['mb', dungMb], ['vk', dungVk], ['nm', dungNm], ['ct', dungCt], ['co', dungCo]] as const) {
      try { f(); } catch { khoa[ten] = ''; }
    }
    apHien();
    ghiSo();
  };
  let hen = 0;
  /** Gọi sau mỗi lần áp danh sách thao tác: dựng lại sau 150 ms yên lặng. */
  const henDung = (ds: readonly ThaoTac[] = nc.ds) => { dsDung = ds; clearTimeout(hen); hen = window.setTimeout(dungNgay, TRE_DUNG_3D); };
  return { henDung, dungNgay, apHien, nhomNuoc, nhomVung3d, nhomHh, nhomBien, nhomPc, nhomMb, nhomVk, nhomCt, nhomNm, nhomCo };
};
