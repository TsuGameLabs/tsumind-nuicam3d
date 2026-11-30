/**
 * HẠ TẦNG trong cảnh (đợt 3 ngày 14/10/2026, Phase 13): cáp treo (ga, trụ, hai sợi cáp võng, cabin chạy vòng), đèn đường + cột
 * điện + dây điện dọc đường lớn, bảng tên địa danh khi tới gần, lan can quanh Hồ Thủy Liêm (kèm lưới va chạm).
 */
import { viTriVenDuong } from '../loi/tai-nguyen-sinh';
import { venDuongDaSua, type BanTheGoi } from '../loi/ban-the-goi';
import type { CotDoc } from '../loi/bien-bao';
import * as THREE from 'three';
import { LOP_XE_MINH } from '../loi/anh-sang';
import { CAO_KEP, CAO_TRU, diemTrenCap, dungDiemTua, nhip, viTriCabin, type DiemTua } from '../loi/cap-treo';
import { chonDenGan, type ThongSoDenDuong } from '../loi/den-duong';
import { noiVao } from '../loi/mang';

export const SO_CABIN = 18;

/** CT1: ba màu sơn của đoàn cabin thật (khảo sát video - `docs/tham-khao/CAP_TREO.md` mục 2). */
export const MAU_CABIN = ['#1faa4b', '#c62828', '#f4b400'] as const;

/** Hình đã gộp của ba mô hình CT1m; `son` của cabin tách riêng để nhân màu từng cabin (lưới sơn màu đỉnh TRẮNG). */
interface BoCapTreo { cabinSon: THREE.BufferGeometry; cabinKhac: THREE.BufferGeometry; tru: THREE.BufferGeometry; ga: THREE.BufferGeometry }

/**
 * Nạp ba tệp `.glb` của CT1m (`cap-treo-cabin` / `cap-treo-tru` / `cap-treo-ga`). Tệp hỏng hoặc thiếu lưới theo hợp đồng
 * (`docs/tham-khao/CAP_TREO.md` mục 5) -> `null`: cảnh giữ hình khối tạm, không sập.
 */
const napBoCapTreo = async (): Promise<BoCapTreo | null> => {
  // Bộ nạp .glb + bộ gộp hình NẠP TRỄ: `ha-tang.ts` nằm trong gói khởi động (sát trần 300 kB gzip), `tai-nguyen/quan-ly` kéo theo
  // GLTFLoader + Meshopt nên KHÔNG được nhập tĩnh ở đây.
  const [qly, bgu] = await Promise.all([import('../tai-nguyen/quan-ly'), import('three/examples/jsm/utils/BufferGeometryUtils.js')]).catch(() => [null, null] as const);
  if (!qly || !bgu) return null;
  const { hinhTheGioi, lay } = qly;
  const { mergeGeometries } = bgu;
  const [cabin, tru, ga] = await Promise.all(['cap-treo-cabin', 'cap-treo-tru', 'cap-treo-ga'].map((m) => lay(m, 4).catch(() => null)));
  if (!cabin || !tru || !ga) return null;
  const luoi = (g: { scene: THREE.Group }, ten?: string): THREE.BufferGeometry | null => {
    const ds: THREE.Mesh[] = [];
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (!ten || o.name === ten)) ds.push(m); });
    return ds.length ? mergeGeometries(ds.map((m) => hinhTheGioi(m)), false) : null;
  };
  const cabinSon = luoi(cabin, 'son');
  const cabinKhac = luoi(cabin, 'khac');
  const hTru = luoi(tru);
  const hGa = luoi(ga);
  return cabinSon && cabinKhac && hTru && hGa ? { cabinSon, cabinKhac, tru: hTru, ga: hGa } : null;
};

/**
 * CÁP TREO: hai ga, các trụ, hai sợi cáp võng và `SO_CABIN` cabin chạy vòng.
 *
 * CT1 (30/11/2026): ga / trụ / cabin là MÔ HÌNH THẬT của CT1m (`tools/blender/cap-treo.py`) - nạp TRỄ qua `napMoHinh()` rồi thay
 * vào chỗ hình khối tạm (tệp hỏng / `?mau-moi=0` thì giữ hình khối). Quy ước mô hình: gốc ở chân (cabin: tâm SÀN), mặt trước +Z =
 * HƯỚNG CHẠY của tuyến nên chỉ xoay quanh trục đứng; cabin treo dưới trục cáp đúng `CAO_KEP` mét.
 */
export const dungCapTreo = (ds: Array<{ x: number; z: number; loai: string; ten: string | null }>, caoTai: (x: number, z: number) => number) => {
  const nhom = new THREE.Group();
  nhom.name = 'cap-treo';
  const td: DiemTua[] = dungDiemTua(ds, caoTai);
  const thep = new THREE.MeshLambertMaterial({ color: '#7d858c' });
  const son = new THREE.MeshLambertMaterial({ color: '#d84315' });
  /** Hướng tuyến tại điểm tựa `i` (dùng hai điểm kề) - mặt trước của mô hình quay theo hướng này. */
  const huongTai = (i: number): number => {
    const a = td[Math.max(0, i - 1)];
    const b = td[Math.min(td.length - 1, i + 1)];
    return Math.atan2(b.x - a.x, b.z - a.z);
  };
  // Ga: mỗi ga một nhóm đặt ở MẶT ĐẤT, xoay theo hướng tuyến. Hình tạm = nhà mái vòm thấp + bệ.
  const gaNhom: THREE.Group[] = [];
  td.forEach((p, i) => {
    if (p.loai !== 'ga') return;
    const g = new THREE.Group();
    const than = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 12).translate(0, 3, 0), new THREE.MeshLambertMaterial({ color: '#e7e2d6' }));
    const mai = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 18, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 0.32, 1).translate(0, 6, 0), new THREE.MeshLambertMaterial({ color: '#1565c0', side: THREE.DoubleSide }));
    g.add(than, mai);
    g.position.set(p.x, caoTai(p.x, p.z), p.z);
    g.rotation.y = huongTai(i);
    nhom.add(g);
    gaNhom.push(g);
  });
  // Trụ: mỗi trụ một nhóm ở mặt đất, xoay theo hướng tuyến (xà nằm ngang tuyến). Hình tạm = thân thuôn + xà ngang.
  const hTruTam = new THREE.CylinderGeometry(0.45, 1.1, CAO_TRU, 8).translate(0, CAO_TRU / 2, 0);
  const hXaTam = new THREE.BoxGeometry(6.4, 0.5, 0.5).translate(0, CAO_TRU + 0.3, 0);
  const truNhom: THREE.Group[] = [];
  td.forEach((p, i) => {
    if (p.loai !== 'tru') return;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(hTruTam, thep), new THREE.Mesh(hXaTam, son));
    g.position.set(p.x, caoTai(p.x, p.z), p.z);
    g.rotation.y = huongTai(i);
    nhom.add(g);
    truNhom.push(g);
  });
  // Hai sợi cáp: mỗi 6 m một điểm (võng theo nhịp).
  const L = nhip(td).reduce((x, y) => x + y, 0);
  for (const ben of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= L; s += 6) { const q = diemTrenCap(td, s, ben); pts.push(new THREE.Vector3(q.x, q.y, q.z)); }
    nhom.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2b2b2b' })));
  }
  // Cabin: nhóm NGOÀI đặt tại điểm trên cáp (xoay theo hướng chạy), nhóm TRONG hạ xuống `CAO_KEP` nên gốc mô hình = SÀN cabin.
  // Hình tạm = khối 8 cạnh + băng kính + móc treo.
  const hCabinTam = new THREE.CylinderGeometry(1.0, 1.0, 2.0, 8).rotateY(Math.PI / 8).scale(1, 1.05, 1).translate(0, 1.0, 0);
  const hKinhTam = new THREE.CylinderGeometry(1.03, 1.03, 0.75, 8).rotateY(Math.PI / 8).translate(0, 1.4, 0);
  const hMocTam = new THREE.CylinderGeometry(0.06, 0.06, 2.0, 5).translate(0, 2.9, 0);
  const vlCabinTam = new THREE.MeshLambertMaterial({ color: '#fbc02d' });
  const cabins = Array.from({ length: SO_CABIN }, () => {
    const ngoai = new THREE.Group();
    const trong = new THREE.Group();
    trong.position.y = -CAO_KEP;
    trong.add(new THREE.Mesh(hCabinTam, vlCabinTam), new THREE.Mesh(hKinhTam, new THREE.MeshLambertMaterial({ color: '#263238' })), new THREE.Mesh(hMocTam, thep));
    ngoai.add(trong);
    nhom.add(ngoai);
    return { ngoai, trong };
  });
  /** Thay hình khối tạm bằng mô hình thật (giữ nguyên vị trí / phép xoay của từng nhóm). */
  const thayHinh = (bo: BoCapTreo): void => {
    const vlKhac = new THREE.MeshLambertMaterial({ vertexColors: true });
    const thoi = (g: THREE.Group) => { for (const o of [...g.children]) { if ((o as THREE.Mesh).isMesh) { o.removeFromParent(); } } };
    for (const g of gaNhom) { thoi(g); g.add(new THREE.Mesh(bo.ga, vlKhac)); }
    for (const g of truNhom) { thoi(g); g.add(new THREE.Mesh(bo.tru, vlKhac)); }
    const vlSon = MAU_CABIN.map((m) => new THREE.MeshLambertMaterial({ vertexColors: true, color: m }));
    cabins.forEach((c, k) => { thoi(c.trong); c.trong.add(new THREE.Mesh(bo.cabinSon, vlSon[k % vlSon.length]), new THREE.Mesh(bo.cabinKhac, vlKhac)); });
  };
  let coMoHinh = false;
  return {
    nhom,
    diemTua: td,
    ga: td.filter((q) => q.loai === 'ga'),
    /** CT1: đã thay được mô hình thật của CT1m hay còn hình khối tạm (bài thử `dot-ct1.mjs`). */
    coMoHinh: () => coMoHinh,
    /** CT1: nạp mô hình thật rồi thay vào. Gọi một lần sau khi thêm nhóm vào cảnh; `false` = không nạp được (giữ hình khối). */
    async napMoHinh(): Promise<boolean> {
      const bo = await napBoCapTreo();
      if (!bo) return false;
      thayHinh(bo);
      coMoHinh = true;
      return true;
    },
    capNhat(t: number) {
      cabins.forEach((c, k) => {
        const p = viTriCabin(td, k, SO_CABIN, t);
        c.ngoai.position.set(p.x, p.y, p.z);
        // `huong` của lõi quay mặt +Z về PHÍA SAU chiều chạy; mặt trước mô hình là hướng chạy nên cộng nửa vòng.
        c.ngoai.rotation.y = p.huong + Math.PI;
      });
    },
    /** Vị trí SÀN cabin thứ k (người chơi đứng ở đây khi đi cáp treo). */
    sanCabin(k: number, t: number) { const p = viTriCabin(td, k, SO_CABIN, t); return { x: p.x, y: p.y - CAO_KEP, z: p.z, huong: p.huong, s: p.s, chieu: p.chieu, tong: L }; },
    /** CT1: vị trí + chiều của MỌI cabin lúc `t` (lõi `chonCabinRoiGa` chọn cabin để khách lên). */
    moiCabin(t: number) { return cabins.map((_c, k) => viTriCabin(td, k, SO_CABIN, t)); },
  };
};

/**
 * Đèn đường dọc đường có vỉa hè (mỗi 32 m, so le hai bên) + cột điện mỗi 45 m kèm dây.
 *
 * ĐỢT 5 P5 - ĐÈN ĐƯỜNG THẬT HƠN (`loi/den-duong.ts`):
 *  - cần chữ L quay RA lòng đường (bản cũ quay vào vỉa hè - xem đầu `den-duong.ts`);
 *  - cột cao theo bề rộng đường (8 / 10 / 12 m), chụp đèn và cần to theo cột;
 *  - ban đêm: VÙNG SÁNG trên mặt đường (đĩa cộng màu, tâm sáng mờ dần ra mép, bán kính ~1,55 lần chiều cao cột) + CHÓP SÁNG mờ
 *    dưới chụp đèn (thấy rõ khi mưa / sương) + quầng ở chụp đèn - rẻ, cho MỌI cột trong tầm;
 *  - `soThat` đèn GẦN người chơi nhất là SpotLight thật (chiếu sáng nhân vật / xe / nhà theo đúng hướng đèn), đèn gần nhất ĐỔ BÓNG ở
 *    mức Cao. Số đèn và cờ đổ bóng CỐ ĐỊNH lúc tạo - tắt đèn là đặt cường độ 0, không bật / tắt `visible` (đổi số đèn = biên dịch lại
 *    mọi shader, khựng hình).
 */
export const dungVenDuong = (
  ds: Array<{ rong: number; viaHe?: number; diem: Array<[number, number]>; cotDoc?: CotDoc | null }>, caoMat: (x: number, z: number) => number,
  soThat = 0, coBong = false, hopLe?: (x: number, z: number, tx: number, tz: number) => boolean,
  /** ST10g: bản thể studio đã ẩn / dời / xoay / co (`anSinh`, `suaSinh` của gói). */
  bt?: BanTheGoi | null,
) => {
  const nhom = new THREE.Group();
  nhom.name = 'ven-duong';
  // ST10: vị trí đèn + cột điện = `viTriVenDuong` (lõi thuần, studio liệt kê CÙNG hàm thành bản thể ảo `sinh:den-duong:...`).
  // ST10g: rồi áp bản sửa của studio lên (ẩn / dời - tâm vùng sáng theo / xoay / co cả cột).
  const vt = venDuongDaSua(viTriVenDuong(ds, hopLe), bt);
  const den: Array<{ x: number; z: number; huong: number; ts: ThongSoDenDuong; tam: { x: number; z: number }; y: number }> = vt.den.map((q) => ({ ...q, y: caoMat(q.x, q.z) }));
  const cot: Array<{ x: number; z: number; huong: number }> = vt.cot;
  const thep = new THREE.MeshLambertMaterial({ color: '#8a9297' });
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  const len = new THREE.Vector3(0, 1, 0);
  // Đèn chuẩn 8 m: cột thuôn + cần vươn ra lòng đường (hơi chếch lên như cần đèn thật) + chụp đèn; cột cao hơn = phóng cả cụm.
  const hCot = new THREE.CylinderGeometry(0.07, 0.12, 8, 8).translate(0, 4, 0);
  const hCan = new THREE.BoxGeometry(0.06, 0.06, 1.7).rotateX(-0.08).translate(0, 7.95, -0.82);
  const hChup = new THREE.BoxGeometry(0.34, 0.12, 0.6).translate(0, 7.98, -1.55);
  const iCot = new THREE.InstancedMesh(hCot, thep, Math.max(1, den.length));
  const iCan = new THREE.InstancedMesh(hCan, thep, Math.max(1, den.length));
  const vlChup = new THREE.MeshBasicMaterial({ color: '#4b5156' });
  const iChup = new THREE.InstancedMesh(hChup, vlChup, Math.max(1, den.length));
  const mtDen = den.map((d) => { q.setFromAxisAngle(len, d.huong); return mt.compose(p.set(d.x, d.y, d.z), q, one.set(d.ts.ti, d.ts.ti, d.ts.ti)).clone(); });
  one.set(1, 1, 1);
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
  const banh = (ve: (b: CanvasRenderingContext2D) => void, w = 64, h = 64) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ve(c.getContext('2d') as CanvasRenderingContext2D); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  // Quầng ở chụp đèn.
  const anhQuang = banh((b) => { const g = b.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(1, 'rgba(255,236,190,0)'); b.fillStyle = g; b.fillRect(0, 0, 64, 64); });
  const quang = den.map((d) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: anhQuang, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
    s.position.set(d.x - Math.sin(d.huong) * 1.55 * d.ts.ti, d.y + 7.85 * d.ts.ti, d.z - Math.cos(d.huong) * 1.55 * d.ts.ti);
    s.scale.setScalar(2.4 * d.ts.ti);
    s.visible = false;
    nhom.add(s);
    return s;
  });
  // VÙNG SÁNG trên mặt đường: tâm sáng, mờ dần theo luật nghịch đảo bình phương (đã làm mềm) ra mép.
  const anhVung = banh((b) => {
    const g = b.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let k = 0; k <= 8; k += 1) { const r = k / 8; g.addColorStop(r, `rgba(255,214,150,${(Math.max(0, 1 - r * r) / (1 + 3 * r * r)).toFixed(3)})`); }
    b.fillStyle = g; b.fillRect(0, 0, 128, 128);
  }, 128, 128);
  const vlVung = new THREE.MeshBasicMaterial({ map: anhVung, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  // Đợt 9 Q7 (Z28, G2): vùng sáng ÔM MẶT ĐẤT. Bản cũ là đĩa PHẲNG ở độ cao tâm đèn: mặt đường dốc dọc tuyến thì nửa đĩa chìm dưới
  // mặt đường - vệt sáng bị cắt thẳng ngang đường ("đèn chia đôi mặt đường"). Nay mỗi đĩa là 6 vòng x 32 nan, độ cao từng đỉnh lấy
  // theo mặt đi (+ độ lệch decal bên dưới); một lưới gộp cho mọi đèn đang hiện, dựng lại khi đổi tập đèn (`ganCho`, đi 1/4 bán kính mới đổi).
  const [VONG_VS, NAN_VS] = [6, 32];
  const DINH_VS = 1 + VONG_VS * NAN_VS;
  const TOI_DA_VS = Math.max(1, Math.min(den.length, 64));
  const hVung = new THREE.BufferGeometry();
  hVung.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TOI_DA_VS * DINH_VS * 3), 3));
  hVung.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(TOI_DA_VS * DINH_VS * 2), 2));
  {
    const ix: number[] = [];
    for (let k = 0; k < TOI_DA_VS; k += 1) {
      const g = k * DINH_VS;
      for (let j = 0; j < NAN_VS; j += 1) {
        const j1 = (j + 1) % NAN_VS;
        ix.push(g, g + 1 + j1, g + 1 + j);
        for (let r = 0; r < VONG_VS - 1; r += 1) {
          const [a, b, c, e] = [g + 1 + r * NAN_VS + j, g + 1 + r * NAN_VS + j1, g + 1 + (r + 1) * NAN_VS + j, g + 1 + (r + 1) * NAN_VS + j1];
          ix.push(a, b, c, b, e, c);
        }
      }
    }
    hVung.setIndex(ix);
    hVung.setDrawRange(0, 0);
  }
  // Độ lệch DECAL: đỉnh đĩa đẩy về phía camera 0,8 m (trong hệ nhìn) - vùng sáng luôn nổi trên mặt đường / hè / bó vỉa dù mặt đi
  // đắp cao hơn đất (độ cao đỉnh lấy theo mặt đất có thể thấp hơn mặt đường), vẫn bị nhà / xe / người đứng xa hơn 0,8 m che như thường.
  vlVung.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz += normalize(-mvPosition.xyz) * 0.8;\ngl_Position = projectionMatrix * mvPosition;');
  };
  vlVung.customProgramCacheKey = () => 'vung-sang-decal';
  const iVung = new THREE.Mesh(hVung, vlVung);
  const gienVs: number[] = [];
  /** Đặt đĩa vùng sáng thứ `k` của lưới gộp cho đèn `d`. */
  const datDia = (k: number, d: (typeof den)[number]) => {
    const vt = hVung.attributes.position as THREE.BufferAttribute;
    const uv = hVung.attributes.uv as THREE.BufferAttribute;
    const g = k * DINH_VS;
    vt.setXYZ(g, d.tam.x, caoMat(d.tam.x, d.tam.z) + 0.05, d.tam.z); uv.setXY(g, 0.5, 0.5);
    for (let r = 0; r < VONG_VS; r += 1) {
      const f = (r + 1) / VONG_VS;
      for (let j = 0; j < NAN_VS; j += 1) {
        const a = (j / NAN_VS) * Math.PI * 2;
        const [x, z] = [d.tam.x + Math.cos(a) * d.ts.banKinh * f, d.tam.z + Math.sin(a) * d.ts.banKinh * f];
        vt.setXYZ(g + 1 + r * NAN_VS + j, x, caoMat(x, z) + 0.05, z);
        uv.setXY(g + 1 + r * NAN_VS + j, 0.5 + Math.cos(a) * 0.5 * f, 0.5 + Math.sin(a) * 0.5 * f);
      }
    }
  };
  // CHÓP SÁNG: nón hở đáy, đỉnh ở chụp đèn. Shader riêng: mờ dần xuống đất VÀ mờ ở MÉP hình (theo góc giữa pháp tuyến và hướng nhìn) -
  // không có viền cứng; chỉ thấy rõ khi mưa / sương (`datTanXa`).
  const vlNon = new THREE.ShaderMaterial({
    uniforms: { uMau: { value: new THREE.Color('#ffd9a0') }, uMo: { value: 0.035 } },
    vertexShader: `varying float vH; varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 w = modelMatrix * p;
        vH = -position.y; vN = normalize(mat3(modelMatrix) * n); vV = normalize(cameraPosition - w.xyz);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform vec3 uMau; uniform float uMo; varying float vH; varying vec3 vN; varying vec3 vV;
      void main() {
        float mep = pow(abs(dot(normalize(vN), normalize(vV))), 2.0);
        float a = uMo * mep * (1.0 - 0.9 * vH) * smoothstep(0.0, 0.06, vH);
        gl_FragColor = vec4(uMau * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const iNon = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 24, 1, true).translate(0, -0.5, 0), vlNon, Math.max(1, den.length));
  iNon.count = 0;
  for (const m of [iVung, iNon]) { m.frustumCulled = false; m.visible = false; nhom.add(m); }
  const mtVung = den.map((d) => mt.compose(p.set(d.tam.x, caoMat(d.tam.x, d.tam.z) + 0.05, d.tam.z), q.identity(), one.set(d.ts.banKinh, 1, d.ts.banKinh)).clone());
  const mtNon = den.map((d) => { const h = 7.85 * d.ts.ti; return mt.compose(p.set(d.tam.x, d.y + h, d.tam.z), q.identity(), one.set(d.ts.banKinh * 0.45, h, d.ts.banKinh * 0.45)).clone(); });
  one.set(1, 1, 1);
  // ĐÈN CHIẾU THẬT gần người chơi.
  const that = Array.from({ length: soThat }, (_, i) => {
    // Mép nón MỀM HẲN (penumbra 1) - không còn đường cắt sáng / tối gắt ngang mặt đường (Z28).
    const l = new THREE.SpotLight('#ffd7a0', 0, 30, 1.0, 1, 2);
    l.layers.enable(LOP_XE_MINH); // AS1 (c): đèn đường vẫn soi thân xe người chơi (xe nằm ở lớp riêng)
    l.castShadow = coBong && i === 0;
    if (l.castShadow) { l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.05; l.shadow.camera.near = 0.5; l.shadow.autoUpdate = false; }
    nhom.add(l, l.target);
    return { l, den: -1 };
  });
  let batCu: boolean | null = null;
  // CHỈ VẼ TRONG BÁN KÍNH quanh người chơi (Phase 17 đo: toàn xã 596 đèn + 423 cột = 38.760 tam giác ở mức Thấp, gấp đôi cả địa hình).
  // Dựng lại danh sách thể hiện khi người chơi đã đi quá 1/4 bán kính - không phải mỗi khung.
  let tamCu: { x: number; z: number; r: number } | null = null;
  const hienDen: boolean[] = den.map(() => false);
  // Đợt 9 Q6: ma trận GỐC (dựng thẳng) để cong / dựng lại; đèn đang tắt vì cột cong; bộ đệm tính toán (không cấp phát mỗi lần).
  const mtDenGoc = mtDen.map((m) => m.clone());
  const mtCotGoc = mtCot.map((m) => m.clone());
  const mtVungGoc = mtVung.map((m) => m.clone());
  const mtNonGoc = mtNon.map((m) => m.clone());
  const tatDen: boolean[] = den.map(() => false);
  const mAn = new THREE.Matrix4().makeScale(0, 0, 0);
  const [qCong, vTrucCong, vChan, mCong] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()];
  let tamThat: { x: number; z: number } | null = null;
  const datThat = (x: number, z: number) => {
    if (!that.length) return;
    tamThat = { x, z };
    const chon = batCu ? chonDenGan(den, x, z, that.length, 140) : [];
    that.forEach((t, k) => {
      const i = chon[k];
      t.den = i ?? -1;
      if (i === undefined) { t.l.intensity = 0; t.l.shadow.autoUpdate = false; return; }
      const d = den[i];
      const h = 7.85 * d.ts.ti;
      t.l.position.set(d.tam.x, d.y + h - 0.1, d.tam.z);
      t.l.target.position.set(d.tam.x, caoMat(d.tam.x, d.tam.z), d.tam.z);
      t.l.target.updateMatrixWorld();
      t.l.distance = h * 3.2;
      t.l.intensity = d.ts.cuongDo;
      if (t.l.castShadow) { t.l.shadow.camera.far = h * 3.4; t.l.shadow.camera.updateProjectionMatrix(); t.l.shadow.autoUpdate = true; t.l.shadow.needsUpdate = true; }
    });
  };
  return {
    nhom, soDen: den.length, soCot: cot.length,
    dangVe: () => iCot.count + iCd.count,
    /** Đợt 8 P3: chân cột đèn + cột điện là vật cản tròn (xe người chơi, người đi bộ tự động). */
    vatCan: () => [...den.map((d, i) => ({ x: d.x, z: d.z, r: 0.14 * d.ts.ti + 0.04, maVat: `den:${i}` })), ...cot.map((c, i) => ({ x: c.x, z: c.z, r: 0.22, maVat: `cot:${i}` }))],
    /** Chân + hướng (mặt cột quay ra lòng đường) của cột thứ `i` - xe công nhân đỗ dọc đường theo đó (đợt 9 Q6). */
    cotVat: (loai: 'den' | 'cot', i: number) => { const v = loai === 'den' ? den[i] : cot[i]; return v ? { x: v.x, z: v.z, huong: v.huong } : null; },
    /**
     * Đợt 9 Q6 (Z24): CONG cột thứ `i` quanh chân một góc `goc` (rad) nghiêng về hướng (ux, uz) - 0 là dựng thẳng lại. Đèn bị cong thì
     * TẮT (vùng sáng, chóp, quầng). Vẽ lại tập đang hiện ở lượt `ganCho` kế tiếp.
     */
    datCong(loai: 'den' | 'cot', i: number, goc: number, ux: number, uz: number) {
      const ds = loai === 'den' ? den : cot;
      const v = ds[i];
      if (!v) return;
      const goc0 = loai === 'den' ? mtDenGoc[i] : mtCotGoc[i];
      const mt0 = loai === 'den' ? mtDen[i] : mtCot[i];
      // Trục nghiêng: nằm ngang, vuông góc hướng tông (cột đổ VỀ phía xe đẩy tới).
      qCong.setFromAxisAngle(vTrucCong.set(uz, 0, -ux).normalize(), goc);
      vChan.setFromMatrixPosition(goc0);
      mt0.copy(goc0).setPosition(0, 0, 0).premultiply(mCong.makeRotationFromQuaternion(qCong)).setPosition(vChan);
      if (loai === 'den') { tatDen[i] = goc > 0.05; mtVung[i].copy(tatDen[i] ? mAn : mtVungGoc[i]); mtNon[i].copy(tatDen[i] ? mAn : mtNonGoc[i]); }
      tamCu = null;
    },
    /** Cho phép thử: chân cột, tâm vùng sáng (đầu cần), chiều cao từng đèn; đèn chiếu thật đang sáng. */
    soDo: () => ({ den: den.map((d) => ({ x: d.x, z: d.z, tx: d.tam.x, tz: d.tam.z, cao: d.ts.cao })), that: that.filter((t) => t.l.intensity > 0).length, bong: that.some((t) => t.l.castShadow) }),
    ganCho(x: number, z: number, r: number) {
      // Đèn chiếu thật bám theo người chơi chặt hơn (đi 8 m là chọn lại).
      if (!tamThat || Math.hypot(x - tamThat.x, z - tamThat.z) > 8) datThat(x, z);
      if (tamCu && tamCu.r === r && Math.hypot(x - tamCu.x, z - tamCu.z) < r / 4) return;
      tamCu = { x, z, r };
      let n = 0;
      let nVs = 0;
      gienVs.length = 0;
      den.forEach((d, i) => {
        hienDen[i] = Math.hypot(d.x - x, d.z - z) < r;
        if (!hienDen[i]) return;
        iCot.setMatrixAt(n, mtDen[i]); iCan.setMatrixAt(n, mtDen[i]); iChup.setMatrixAt(n, mtDen[i]); iNon.setMatrixAt(n, mtNon[i]); n += 1;
        if (!tatDen[i]) gienVs.push(i);
      });
      for (const m of [iCot, iCan, iChup, iNon]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
      // Vùng sáng cho `TOI_DA_VS` đèn GẦN NHẤT (không phải đèn đầu danh sách - bản đầu từng vẽ đĩa cách 300 m, đèn cạnh người không sáng).
      gienVs.sort((a, b) => Math.hypot(den[a].x - x, den[a].z - z) - Math.hypot(den[b].x - x, den[b].z - z));
      for (const i of gienVs) { if (nVs >= TOI_DA_VS) break; datDia(nVs, den[i]); nVs += 1; }
      hVung.setDrawRange(0, nVs * NAN_VS * (3 + (VONG_VS - 1) * 6));
      hVung.attributes.position.needsUpdate = true; hVung.attributes.uv.needsUpdate = true;
      let k = 0;
      cot.forEach((c, i) => { if (Math.hypot(c.x - x, c.z - z) < r) { iCd.setMatrixAt(k, mtCot[i]); iXa.setMatrixAt(k, mtCot[i]); k += 1; } });
      for (const m of [iCd, iXa]) { m.count = k; m.instanceMatrix.needsUpdate = true; }
      const day: number[] = [];
      // Một nhịp dây nối cột i với cột i + 1: chỉ vẽ khi CẢ HAI cột đang hiện (không có dây treo lơ lửng ngoài bán kính).
      const trong = (c: { x: number; z: number } | undefined) => Boolean(c) && Math.hypot((c as { x: number }).x - x, (c as { z: number }).z - z) < r;
      cot.forEach((c, i) => { if (trong(c) && trong(cot[i + 1])) for (const v of dayCua[i]) day.push(v); });
      dayDien.geometry.dispose();
      dayDien.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(day, 3));
      quang.forEach((s, i) => { s.visible = Boolean(batCu) && hienDen[i] && !tatDen[i]; });
    },
    datDen(bat: boolean) {
      if (bat === batCu) return;
      batCu = bat;
      vlChup.color.set(bat ? '#fff1c4' : '#4b5156');
      quang.forEach((s, i) => { s.visible = bat && hienDen[i] && !tatDen[i]; });
      iVung.visible = bat; iNon.visible = bat;
      if (tamThat) datThat(tamThat.x, tamThat.z);
    },
    /** Mưa / sương làm chóp sáng rõ hơn (hạt nước tán xạ ánh đèn). `k` 0..1. */
    datTanXa(k: number) { vlNon.uniforms.uMo.value = 0.035 + 0.09 * Math.max(0, Math.min(1, k)); },
  };
};

/** Bảng tên địa danh: bảng gỗ hai cột, chữ vẽ bằng canvas; chỉ dựng cho `toiDa` địa danh gần nhất (trong 45 m). */

/* VL1 (11/11/2026): `dungBangTen` (bảng gỗ nâu hai cột tự cắm ở mỗi địa danh) ĐÃ BỎ theo yêu cầu người dùng - địa danh
   nay chỉ còn cột màu + nhãn trên không (`the-gioi/dia-danh.ts`), cả hai thu nhỏ dần khi lại gần (`loi/gioi-han-nhin.ts`). */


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
