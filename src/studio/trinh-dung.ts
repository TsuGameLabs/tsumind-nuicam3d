/**
 * TRÌNH DỰNG MÔ HÌNH 3D (ST11 - gộp E7) - modal "Dựng mô hình" của World Editor, NẠP TRỄ (`import()` khi mở; three-bvh-csg chỉ nạp khi
 * có khối khoét / giao). Lõi thuần: `src/loi/dung-mo-hinh.ts` (tài liệu, đẩy / kéo, nhóm, LED, mài mòn); tệp này chỉ dựng hình + nhập liệu.
 *
 *   - Khung 3D riêng (renderer + OrbitControls riêng, trả ngữ cảnh WebGL khi đóng), lưới 1 m, mặt đất.
 *   - Công cụ: Chọn / dời (V; Shift chọn thêm; chọn một khối trong nhóm = cả nhóm; kéo khối = dời trên mặt phẳng ngang, bắt lưới),
 *     Đẩy / kéo (P; bấm một mặt rồi kéo theo pháp tuyến - mặt đối diện đứng yên), Vẽ LED (L; bấm lên bề mặt / mặt đất thêm điểm).
 *   - Khoét / giao (CSG) tác động lên khối ĐỨNG TRƯỚC chạm hộp bao (`keHoachCsg`); khối khoét hiện bán trong suốt, không xuất.
 *   - Vật liệu PBR: màu, nhám, kim loại, độ cũ (bản đồ mài mòn thủ tục -> map + roughnessMap), phát sáng. Dây LED: InstancedMesh, màu
 *     chạy theo hiệu ứng trong khung (không cấp phát mỗi khung); bản xuất là bóng phát sáng tĩnh theo bảng màu + tài liệu trong extras.
 *   - Lưu: đường ống tối ưu của Nhập mô hình (`toiUuDoiTuong`: LOD + meshopt + ảnh) -> R2 qua tuyến thư viện sẵn có (mục mới, hoặc
 *     PHIÊN BẢN MỚI của mục đang sửa = "Đổi kiểu dáng": mọi bản đặt dùng phiên bản đó). Tài liệu dựng đi trong extras `dungMoHinh`.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as D from '../loi/dung-mo-hinh';
import type { NhomTn } from '../loi/thu-vien';
import { nut, oChon, oChu, oSo, oTruot, tao } from './dom';

export interface KetQuaLuuDung { glb: Uint8Array; anh: Uint8Array | null; tamGiac: number; ten: string; nhom: NhomTn; the: string[]; nguon: string }
export interface NguCanhDung {
  /** Bản sao mẫu thư viện (`tep` = khóa R2 bất biến của một phiên bản; null = bản hiện hành / mẫu dựng sẵn). */
  layMau: (ma: string, tep: string | null) => Promise<THREE.Object3D | null>;
  dsMau: () => Array<{ ma: string; ten: string; tep: string | null }>;
  /** Tải lên: `goc` = mục đang đổi kiểu dáng (phiên bản mới), null = mục mới. Trả thông báo lỗi hoặc null khi xong. */
  luu: (kq: KetQuaLuuDung, goc: { ma: string } | null) => Promise<string | null>;
  coLuu: () => boolean;
  bao: (s: string) => void;
}
export interface MoTrinhDung { tl?: D.TaiLieuDung; goc?: { ma: string; ten: string } | null }

/** Đọc tài liệu dựng trong extras của một mô hình đã nạp (userData.dungMoHinh ở bất kỳ nút nào). */
export const docTaiLieuTuMoHinh = (o: THREE.Object3D): D.TaiLieuDung | null => {
  let ra: D.TaiLieuDung | null = null;
  o.traverse((x) => { if (!ra && x.userData?.dungMoHinh) ra = D.docTaiLieuDung(x.userData.dungMoHinh); });
  return ra;
};

type CheDo = 'chon' | 'day' | 'led';
const MAU_CHON = new THREE.Color('#f5b301');

export const moTrinhDung = (ng: NguCanhDung, mo: MoTrinhDung = {}): void => {
  const goc = mo.goc ?? null;
  const lichSu = D.taoLichSu(mo.tl ?? D.taiLieuMoi(goc?.ten ?? 'Mô hình mới'));
  let tl = lichSu.hien();
  let chon = new Set<string>();
  let cheDo: CheDo = 'chon';
  let buocLuoi = 0.1;
  let ban = false; // đã sửa từ lúc mở / lưu
  let dong = false;

  // ---------------------------------------------------------------- Khung DOM
  const hop = tao('dialog', { lop: 'hop hop-dung', id: 'hop-dung-mo-hinh' });
  hop.setAttribute('aria-labelledby', 'hop-dung-tieu-de');
  const khung = tao('div', { lop: 'dung-khung' });
  const trai = tao('div', { lop: 'dung-trai' });
  const phai = tao('div', { lop: 'dung-phai' });
  const thongTin = tao('span', { lop: 'tam dung-tt', 'aria-live': 'polite' } as Partial<HTMLSpanElement>);
  const nutLui = nut('Hoàn tác', () => hoanTac(), '', 'Ctrl+Z');
  const nutToi = nut('Làm lại', () => lamLai(), '', 'Ctrl+Shift+Z / Ctrl+Y');
  const nutLuu = nut(goc ? 'Lưu phiên bản mới...' : 'Lưu vào thư viện...', () => moHopLuu(), 'chinh', goc ? `Đổi kiểu dáng "${goc.ten}": mọi bản đặt dùng phiên bản mới` : 'Tối ưu + tải lên thư viện (hiện trong "Đặt mô hình 3D")');
  hop.append(
    tao('div', { lop: 'hop-dat-dau' }, tao('h2', { id: 'hop-dung-tieu-de', textContent: goc ? `Đổi kiểu dáng: ${goc.ten}` : 'Dựng mô hình 3D' }), nut('×', () => thuDong(), 'dong-hop', 'Đóng (Esc)')),
    tao('div', { lop: 'dung-than' }, trai, khung, phai),
    tao('div', { lop: 'hang hop-dat-chan' }, nutLui, nutToi, thongTin,
      nut('Tải .glb', () => void taiGlb(), '', 'Tải tệp .glb đã tối ưu về máy (không cần máy chủ)'), nutLuu),
  );
  document.body.append(hop);

  // ---------------------------------------------------------------- Cảnh three.js
  const ve = new THREE.WebGLRenderer({ antialias: true });
  ve.setPixelRatio(Math.min(2, devicePixelRatio));
  ve.outputColorSpace = THREE.SRGBColorSpace;
  ve.toneMapping = THREE.ACESFilmicToneMapping;
  khung.append(ve.domElement);
  ve.domElement.tabIndex = 0;
  ve.domElement.setAttribute('aria-label', 'Khung dựng 3D: kéo để xoay, cuộn để thu phóng, bấm để chọn');
  const canh = new THREE.Scene();
  canh.background = new THREE.Color('#c9d3dc');
  canh.add(new THREE.HemisphereLight('#ffffff', '#7a7f87', 1.6));
  const mt = new THREE.DirectionalLight('#ffffff', 2.2); mt.position.set(8, 14, 6); canh.add(mt);
  const luoiNen = new THREE.GridHelper(40, 40, '#6b7280', '#9aa3ad'); canh.add(luoiNen);
  const matDat = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false }));
  canh.add(matDat);
  const may = new THREE.PerspectiveCamera(45, 1, 0.05, 2000);
  may.position.set(9, 7, 11);
  const nhomMoHinh = new THREE.Group(); canh.add(nhomMoHinh);
  const nhomChon = new THREE.Group(); canh.add(nhomChon);
  const nhomLed = new THREE.Group(); canh.add(nhomLed);

  // Bộ nghe chuột của trình dựng đăng ký TRƯỚC OrbitControls: kéo trên khối thì tắt xoay camera ngay trong cùng sự kiện.
  const tia = new THREE.Raycaster();
  const chuot = new THREE.Vector2();
  ve.domElement.addEventListener('pointerdown', (e) => batDauKeo(e));
  const dk = new OrbitControls(may, ve.domElement);
  dk.target.set(0, 1, 0);
  dk.enableDamping = true;

  const coLai = () => {
    const w = Math.max(50, khung.clientWidth); const h = Math.max(50, khung.clientHeight);
    ve.setSize(w, h, false); may.aspect = w / h; may.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(coLai); ro.observe(khung);

  // ---------------------------------------------------------------- Mẫu thư viện (cỡ + bản gốc)
  const mauDaNap = new Map<string, { o: THREE.Object3D; co: D.Vec3 } | null>();
  const khoaMau = (m: { ma: string; tep: string | null }) => `${m.ma}|${m.tep ?? ''}`;
  const napMau = (m: { ma: string; tep: string | null }) => {
    const k = khoaMau(m);
    if (mauDaNap.has(k)) return;
    mauDaNap.set(k, null);
    void ng.layMau(m.ma, m.tep).then((o) => {
      if (!o || dong) return;
      for (const ten of ['lod1', 'lod2']) o.getObjectByName(ten)?.removeFromParent();
      const bao = new THREE.Box3().setFromObject(o); const co = bao.getSize(new THREE.Vector3());
      const boc = new THREE.Group();
      o.position.sub(new THREE.Vector3((bao.min.x + bao.max.x) / 2, bao.min.y, (bao.min.z + bao.max.z) / 2));
      boc.add(o);
      mauDaNap.set(k, { o: boc, co: [Math.max(0.01, co.x), Math.max(0.01, co.y), Math.max(0.01, co.z)] });
      dungLai();
    }).catch(() => ng.bao(`Không nạp được mẫu "${m.ma}".`));
  };
  const coMau = (k: D.KhoiDung): D.Vec3 | undefined => (k.mau ? mauDaNap.get(khoaMau(k.mau))?.co : undefined);

  // ---------------------------------------------------------------- Vật liệu (+ mài mòn)
  const banDoMonCache = new Map<string, { map: THREE.CanvasTexture; nham: THREE.CanvasTexture }>();
  const hatCua = (id: string) => [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const monCua = (cu: number, nham: number, hat: number) => {
    const k = `${cu.toFixed(2)}|${nham.toFixed(2)}|${hat}`;
    let x = banDoMonCache.get(k);
    if (!x) {
      const CO = 256;
      const bd = D.banDoMon(CO, cu, hat);
      const veAnh = (f: (i: number) => number) => {
        const c = document.createElement('canvas'); c.width = CO; c.height = CO;
        const g = c.getContext('2d')!; const anh = g.createImageData(CO, CO);
        for (let i = 0; i < CO * CO; i += 1) { const v = f(i); anh.data[i * 4] = v; anh.data[i * 4 + 1] = v; anh.data[i * 4 + 2] = v; anh.data[i * 4 + 3] = 255; }
        g.putImageData(anh, 0, 0);
        const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
        return t;
      };
      const map = veAnh((i) => bd.mau[i]); map.colorSpace = THREE.SRGBColorSpace;
      // roughnessMap nhân với roughness = 1: kênh G = nhám gốc + phần mòn.
      const nhamT = veAnh((i) => Math.round(255 * Math.min(1, nham + (bd.nham[i] / 255) * (1 - nham))));
      x = { map, nham: nhamT };
      banDoMonCache.set(k, x);
    }
    return x;
  };
  const vatLieu = (k: D.KhoiDung): THREE.MeshStandardMaterial => {
    const v = k.vatLieu;
    const m = new THREE.MeshStandardMaterial({ name: `${k.ten}`, color: new THREE.Color(v.mau), roughness: v.nham, metalness: v.kimLoai });
    if (v.phatSang > 0) { m.emissive = new THREE.Color(v.mau); m.emissiveIntensity = v.phatSang; }
    if (v.cu > 0) { const t = monCua(v.cu, v.nham, hatCua(k.id)); m.map = t.map; m.roughnessMap = t.nham; m.roughness = 1; }
    return m;
  };

  // ---------------------------------------------------------------- Dựng hình
  const hinhKhoi = (k: D.KhoiDung): THREE.BufferGeometry | null => {
    const [a, b, c] = k.kich;
    if (k.loai === 'hop') return new THREE.BoxGeometry(a, b, c).translate(0, b / 2, 0);
    if (k.loai === 'tru') return new THREE.CylinderGeometry(a, a, b, k.canh).translate(0, b / 2, 0);
    if (k.loai === 'non') return new THREE.ConeGeometry(a, b, k.canh).translate(0, b / 2, 0);
    if (k.loai === 'cau') return new THREE.SphereGeometry(a, 32, 16).translate(0, a, 0);
    if (k.loai === 'da-giac') {
      // Hình trong mặt XY rồi xoay -90° quanh X: (x, y) -> (x, 0, -y), chiều đùn z -> y.
      const s = new THREE.Shape(k.diem.map(([x, z]) => new THREE.Vector2(x, -z)));
      return new THREE.ExtrudeGeometry(s, { depth: b, bevelEnabled: false }).rotateX(-Math.PI / 2);
    }
    return null;
  };
  const datBienDoi = (o: THREE.Object3D, k: D.KhoiDung) => {
    o.position.set(...k.viTri);
    o.rotation.set(...(k.xoay.map((d) => (d * Math.PI) / 180) as D.Vec3), 'XYZ');
    o.updateMatrixWorld(true);
  };
  const giaiPhong = (g: THREE.Object3D) => g.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.isMesh && !m.userData.mauGoc) { m.geometry?.dispose(); [m.material].flat().forEach((v) => v?.dispose()); }
  });

  let csg: typeof import('three-bvh-csg') | null = null;
  let dangDung = 0;
  /** Dựng lại toàn bộ khối từ tài liệu (khối có khoét / giao qua CSG). */
  const dungLai = () => {
    const luot = ++dangDung;
    const keHoach = D.keHoachCsg(tl, coMau);
    const canCsg = keHoach.some((x) => x.phep.length && tl.khoi.find((k) => k.id === x.id)?.loai !== 'mau');
    if (canCsg && !csg) { void import('three-bvh-csg').then((m) => { csg = m; if (luot === dangDung) dungLai(); }); }
    for (const c of [...nhomMoHinh.children]) { giaiPhong(c); c.removeFromParent(); }
    const theoMa = new Map(tl.khoi.map((k) => [k.id, k]));
    for (const k of tl.khoi) {
      if (k.loai === 'mau' && k.mau) napMau(k.mau);
      if (k.phep === 'cong') continue;
      // Khối khoét / giao: hiện bán trong suốt để thấy, không xuất.
      const g = hinhKhoi(k); if (!g) continue;
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: k.phep === 'tru' ? '#e5484d' : '#3b82f6', transparent: true, opacity: 0.25, depthWrite: false }));
      datBienDoi(m, k); m.userData = { id: k.id, phu: true };
      nhomMoHinh.add(m);
    }
    for (const kh of keHoach) {
      const k = theoMa.get(kh.id)!;
      if (k.loai === 'mau') {
        const mau = k.mau ? mauDaNap.get(khoaMau(k.mau)) : null;
        if (!mau) continue;
        const o = mau.o.clone(true);
        o.traverse((x) => { x.userData = { ...x.userData, id: k.id, mauGoc: true }; });
        const boc = new THREE.Group(); boc.add(o); boc.scale.set(...k.kich); boc.userData = { id: k.id };
        datBienDoi(boc, k);
        nhomMoHinh.add(boc);
        continue;
      }
      const g = hinhKhoi(k); if (!g) continue;
      const vl = vatLieu(k);
      let luoi: THREE.Mesh = new THREE.Mesh(g, vl);
      datBienDoi(luoi, k);
      if (kh.phep.length && csg) {
        const ev = new csg.Evaluator(); ev.attributes = ['position', 'uv', 'normal']; ev.useGroups = false;
        let a = new csg.Brush(g, vl); datBienDoi(a, k);
        for (const p of kh.phep) {
          const kd = theoMa.get(p.id)!; const gd = hinhKhoi(kd); if (!gd) continue;
          const b = new csg.Brush(gd); datBienDoi(b, kd);
          a = ev.evaluate(a, b, p.phep === 'tru' ? csg.SUBTRACTION : csg.INTERSECTION);
          gd.dispose();
        }
        luoi = new THREE.Mesh(a.geometry, vl);
        luoi.position.copy(a.position); luoi.quaternion.copy(a.quaternion); luoi.scale.copy(a.scale); luoi.updateMatrixWorld(true);
      }
      luoi.userData = { id: k.id };
      nhomMoHinh.add(luoi);
    }
    dungLed();
    veChon();
    capNhatThongTin();
  };

  // ---- Dây LED (InstancedMesh, màu cập nhật mỗi khung - không cấp phát).
  const hinhBong = new THREE.IcosahedronGeometry(1, 1);
  let led: Array<{ l: D.DayLed; im: THREE.InstancedMesh; n: number }> = [];
  const tam = new THREE.Object3D();
  const mauTam: D.Vec3 = [0, 0, 0];
  const mauT = new THREE.Color();
  const dungLed = () => {
    for (const x of led) { x.im.dispose(); (x.im.material as THREE.Material).dispose(); }
    for (const c of [...nhomLed.children]) { giaiPhong(c); c.removeFromParent(); }
    led = tl.led.map((l) => {
      const ds = D.diemDen(l);
      const im = new THREE.InstancedMesh(hinhBong, new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, ds.length));
      im.count = ds.length;
      ds.forEach((p, i) => { tam.position.set(...p); tam.scale.setScalar(l.co); tam.updateMatrix(); im.setMatrixAt(i, tam.matrix); im.setColorAt(i, mauT.set('#ffffff')); });
      im.userData = { id: l.id };
      nhomLed.add(im);
      // Dây dẫn mảnh nối các điểm.
      if (l.diem.length >= 2) {
        const duong = new THREE.CurvePath<THREE.Vector3>();
        for (let i = 0; i + 1 < l.diem.length; i += 1) duong.add(new THREE.LineCurve3(new THREE.Vector3(...l.diem[i]), new THREE.Vector3(...l.diem[i + 1])));
        const day = new THREE.Mesh(new THREE.TubeGeometry(duong, Math.max(2, (l.diem.length - 1) * 4), l.co * 0.25, 5, false), new THREE.MeshStandardMaterial({ color: '#222222', roughness: 0.6 }));
        day.userData = { id: l.id };
        nhomLed.add(day);
      }
      return { l, im, n: ds.length };
    });
  };
  const toMauLed = (t: number) => {
    for (const x of led) {
      for (let i = 0; i < x.n; i += 1) { D.mauDen(x.l, i, x.n, t, mauTam); mauT.setRGB(mauTam[0] * 1.6, mauTam[1] * 1.6, mauTam[2] * 1.6); x.im.setColorAt(i, mauT); }
      if (x.im.instanceColor) x.im.instanceColor.needsUpdate = true;
    }
  };

  // ---- Viền chọn.
  const veChon = () => {
    for (const c of [...nhomChon.children]) { (c as THREE.BoxHelper).geometry.dispose(); c.removeFromParent(); }
    for (const o of [...nhomMoHinh.children, ...nhomLed.children]) {
      if (!chon.has(o.userData.id) || (o instanceof THREE.Mesh && o.geometry instanceof THREE.TubeGeometry)) continue;
      const bh = new THREE.BoxHelper(o, MAU_CHON); (bh.material as THREE.LineBasicMaterial).depthTest = false; bh.renderOrder = 10;
      nhomChon.add(bh);
    }
  };

  // ---------------------------------------------------------------- Thay đổi tài liệu
  const dat = (moi: D.TaiLieuDung, ghi = true) => {
    if (moi === tl) return;
    if (ghi) { lichSu.dat(moi); ban = true; }
    tl = moi;
    chon = new Set([...chon].filter((id) => tl.khoi.some((k) => k.id === id) || tl.led.some((l) => l.id === id)));
    dungLai(); veBang();
  };
  const hoanTac = () => { tl = lichSu.hoanTac(); ban = true; dungLai(); veBang(); };
  const lamLai = () => { tl = lichSu.lamLai(); ban = true; dungLai(); veBang(); };
  const capNhatThongTin = () => {
    nutLui.disabled = !lichSu.coLui(); nutToi.disabled = !lichSu.coToi();
    let tg = 0; nhomMoHinh.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && !m.userData.phu) tg += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    const h = D.hopTaiLieu(tl, coMau);
    const bong = led.reduce((s, x) => s + x.n, 0);
    thongTin.textContent = `${tl.khoi.length} khối · ${Math.round(tg).toLocaleString('vi-VN')} tam giác${bong ? ` · ${bong} bóng LED` : ''}${h ? ` · ${(h[3] - h[0]).toFixed(2)} x ${(h[4] - h[1]).toFixed(2)} x ${(h[5] - h[2]).toFixed(2)} m` : ''}`;
    nutLuu.disabled = !ng.coLuu() || !tl.khoi.some((k) => k.phep === 'cong') && !tl.led.length;
  };
  const tamManHinh = (): D.Vec3 => [D.batLuoi(dk.target.x, 0.5), 0, D.batLuoi(dk.target.z, 0.5)];
  const themKhoi = (loai: D.LoaiKhoi, mau: { ma: string; tep: string | null } | null = null) => {
    const k = D.khoiMoi(tl, loai, tamManHinh(), mau);
    chon = new Set([k.id]);
    dat({ ...tl, khoi: [...tl.khoi, k] });
  };
  const themLed = () => {
    const c = tamManHinh();
    const l = D.ledMoi(tl, [[c[0] - 2, 3, c[2]], [c[0] + 2, 3, c[2]]]);
    chon = new Set([l.id]);
    dat({ ...tl, led: [...tl.led, l] });
  };

  // ---------------------------------------------------------------- Chuột: chọn / dời / đẩy kéo / vẽ LED
  let keo: null | { kieu: 'doi'; goc: D.TaiLieuDung; mp: THREE.Plane; dau: THREE.Vector3; ids: Set<string> }
    | { kieu: 'day'; goc: D.TaiLieuDung; id: string; mat: D.MatKhoi; diem: D.Vec3; huong: D.Vec3; t0: number; heSo: number } = null;
  const datTia = (e: PointerEvent) => {
    const r = ve.domElement.getBoundingClientRect();
    chuot.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tia.setFromCamera(chuot, may);
  };
  const trungKhoi = () => tia.intersectObjects([...nhomMoHinh.children, ...nhomLed.children], true).find((h) => {
    let o: THREE.Object3D | null = h.object;
    while (o && !o.userData.id) o = o.parent;
    return Boolean(o);
  });
  const maCua = (o: THREE.Object3D) => { let x: THREE.Object3D | null = o; while (x && !x.userData.id) x = x.parent; return x?.userData.id as string | undefined; };
  const tiaVec = (): [D.Vec3, D.Vec3] => [tia.ray.origin.toArray() as D.Vec3, tia.ray.direction.toArray() as D.Vec3];

  const batDauKeo = (e: PointerEvent) => {
    if (e.button !== 0) return;
    datTia(e);
    const h = trungKhoi();
    const id = h ? maCua(h.object) : undefined;
    if (cheDo === 'led') {
      const p = h?.point ?? tia.intersectObject(matDat)[0]?.point;
      if (!p) return;
      dk.enabled = false;
      const n = h?.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld).multiplyScalar(0.03) : new THREE.Vector3();
      const diem: D.Vec3 = [D.batLuoi(p.x + n.x, buocLuoi / 2), D.batLuoi(p.y + n.y, buocLuoi / 2), D.batLuoi(p.z + n.z, buocLuoi / 2)];
      const ma = [...chon].find((x) => tl.led.some((l) => l.id === x));
      if (ma) dat({ ...tl, led: tl.led.map((l) => (l.id === ma && l.diem.length < D.GIOI_HAN_DUNG.diemLed ? { ...l, diem: [...l.diem, diem] } : l)) });
      else { const l = { ...D.ledMoi(tl, [diem]), diem: [diem] }; chon = new Set([l.id]); tl = { ...tl, led: [...tl.led, l] }; ng.bao('Bấm thêm điểm để kéo dây LED (dây cần >= 2 điểm). Esc: xong.'); veBang(); }
      return;
    }
    if (!id) { if (!e.shiftKey) { chon = new Set(); veChon(); veBang(); } return; }
    const laLed = tl.led.some((l) => l.id === id);
    if (cheDo === 'day' && !laLed && h) {
      const k = tl.khoi.find((x) => x.id === id)!;
      // Pháp tuyến + điểm bấm trong hệ CỤC BỘ của khối (lưới CSG ở hệ mô hình - đổi qua ma trận khối, không qua ma trận lưới).
      const mk = new THREE.Matrix4().compose(new THREE.Vector3(...k.viTri), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(k.xoay.map((d) => (d * Math.PI) / 180) as D.Vec3), 'XYZ')), new THREE.Vector3(1, 1, 1));
      const nghich = mk.clone().invert();
      const nThe = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
      const nCuc = nThe.clone().transformDirection(nghich);
      const pCuc = h.point.clone().applyMatrix4(nghich);
      const mat = D.matTheoPhapTuyen(k, nCuc.toArray() as D.Vec3, pCuc.toArray() as D.Vec3);
      if (!mat) return;
      // Hướng kéo (thế giới): trục mặt cục bộ đã xoay; trụ / nón / cầu mặt bên = hướng bán kính tại điểm bấm.
      let huong: THREE.Vector3;
      if (mat.startsWith('canh-') || ((k.loai === 'tru' || k.loai === 'non' || k.loai === 'cau') && mat === 'x+')) huong = nThe.clone().setY(k.loai === 'cau' ? nThe.y : 0).normalize();
      else { const v = new THREE.Vector3(); v.setComponent('xyz'.indexOf(mat[0]), mat[1] === '+' ? 1 : -1); huong = v.transformDirection(mk); }
      if (huong.lengthSq() < 0.5) huong = nThe.clone();
      const [o, d] = tiaVec();
      const t0 = D.thamSoTrenTruc(h.point.toArray() as D.Vec3, huong.toArray() as D.Vec3, o, d) ?? 0;
      const truc = 'xyz'.indexOf(mat[0]);
      const heSo = k.loai === 'mau' && truc >= 0 ? 1 / (coMau(k)?.[truc] ?? 1) : 1;
      keo = { kieu: 'day', goc: tl, id, mat, diem: h.point.toArray() as D.Vec3, huong: huong.toArray() as D.Vec3, t0, heSo };
      chon = D.moRongNhom(tl, [id]); veChon(); veBang();
      dk.enabled = false; ve.domElement.setPointerCapture(e.pointerId);
      return;
    }
    // Chọn (Shift: thêm / bớt) rồi kéo = dời trên mặt ngang qua điểm bấm.
    const nhom = laLed ? new Set([id]) : D.moRongNhom(tl, [id]);
    if (e.shiftKey) { const co = [...nhom].every((x) => chon.has(x)); for (const x of nhom) { if (co) chon.delete(x); else chon.add(x); } }
    else if (!chon.has(id)) chon = nhom;
    veChon(); veBang();
    if (!chon.has(id) || !h) return;
    keo = { kieu: 'doi', goc: tl, mp: new THREE.Plane(new THREE.Vector3(0, 1, 0), -h.point.y), dau: h.point.clone(), ids: new Set(chon) };
    dk.enabled = false; ve.domElement.setPointerCapture(e.pointerId);
  };
  const p3 = new THREE.Vector3();
  ve.domElement.addEventListener('pointermove', (e) => {
    if (!keo) return;
    datTia(e);
    if (keo.kieu === 'doi') {
      if (!tia.ray.intersectPlane(keo.mp, p3)) return;
      const d: D.Vec3 = [D.batLuoi(p3.x - keo.dau.x, buocLuoi), 0, D.batLuoi(p3.z - keo.dau.z, buocLuoi)];
      dat(D.diChuyen(keo.goc, keo.ids, d), false);
    } else {
      const [o, d] = tiaVec();
      const t = D.thamSoTrenTruc(keo.diem, keo.huong, o, d);
      if (t === null) return;
      dat(D.dayMat(keo.goc, keo.id, keo.mat, D.batLuoi(t - keo.t0, buocLuoi) * keo.heSo), false);
      thongTin.textContent = `Đẩy / kéo ${(t - keo.t0 >= 0 ? '+' : '')}${D.batLuoi(t - keo.t0, buocLuoi).toFixed(2)} m`;
    }
  });
  const ketThucKeo = () => {
    if (!keo) return;
    if (tl !== keo.goc) { const moi = tl; tl = keo.goc; lichSu.dat(moi); tl = moi; ban = true; }
    keo = null; dk.enabled = true; capNhatThongTin(); veBang();
  };
  ve.domElement.addEventListener('pointerup', ketThucKeo);
  ve.domElement.addEventListener('pointercancel', () => { if (keo) { dat(keo.goc, false); keo = null; dk.enabled = true; } });
  ve.domElement.addEventListener('pointerup', () => { if (cheDo === 'led') dk.enabled = true; });

  // ---------------------------------------------------------------- Bảng trái: thêm, công cụ, danh sách
  const nutCheDo = (ma: CheDo, nhan: string, phim: string, mo: string) => {
    const b = nut(`${nhan} (${phim})`, () => datCheDo(ma), 'nho', mo);
    b.setAttribute('aria-pressed', String(cheDo === ma));
    return b;
  };
  const datCheDo = (c: CheDo) => {
    cheDo = c; veBang();
    ve.domElement.style.cursor = c === 'day' ? 'ns-resize' : c === 'led' ? 'crosshair' : '';
    ng.bao(c === 'day' ? 'Đẩy / kéo: bấm một mặt rồi kéo theo pháp tuyến (mặt đối diện đứng yên).' : c === 'led' ? 'Vẽ LED: bấm lên bề mặt / mặt đất để thêm điểm cho dây đang chọn (chưa chọn dây = dây mới). Esc: xong.' : 'Chọn / dời: bấm khối (Shift: thêm), kéo để dời.');
  };
  const veTrai = () => {
    const ds = D.LOAI_KHOI.filter((l) => l !== 'mau').map((l) => nut(D.NHAN_LOAI_KHOI[l], () => themKhoi(l), 'nho', `Thêm ${D.NHAN_LOAI_KHOI[l].toLowerCase()} ở tâm màn hình`));
    const mauDs = ng.dsMau();
    const chonMau = tao('select', { lop: 'dung-chon-mau' });
    chonMau.setAttribute('aria-label', 'Thêm mẫu thư viện');
    chonMau.append(tao('option', { value: '', textContent: '+ Mẫu thư viện...' }), ...mauDs.map((m) => tao('option', { value: m.ma, textContent: m.ten })));
    chonMau.addEventListener('change', () => { const m = mauDs.find((x) => x.ma === chonMau.value); if (m) themKhoi('mau', { ma: m.ma, tep: m.tep }); });
    const dong1 = (id: string, ten: string, phu: string, nhom: string | null) => {
      const b = tao('button', { type: 'button', lop: `dung-muc${chon.has(id) ? ' dang-chon' : ''}` } as Partial<HTMLButtonElement>, tao('span', { textContent: ten }), tao('span', { lop: 'tam', textContent: `${phu}${nhom ? ` · ${nhom}` : ''}` }));
      b.setAttribute('aria-pressed', String(chon.has(id)));
      b.addEventListener('click', (e) => {
        const ids = tl.khoi.some((k) => k.id === id) ? D.moRongNhom(tl, [id]) : new Set([id]);
        if (e.shiftKey) for (const x of ids) { if (chon.has(x)) chon.delete(x); else chon.add(x); } else chon = ids;
        veChon(); veBang();
      });
      return b;
    };
    const motKhoi = chon.size === 1 ? tl.khoi.find((k) => chon.has(k.id)) : undefined;
    trai.replaceChildren(
      tao('h3', { textContent: 'Thêm' }), tao('div', { lop: 'hang' }, ...ds, nut('Dây LED', () => themLed(), 'nho', 'Dây LED nhiều màu')), chonMau,
      tao('h3', { textContent: 'Công cụ' }),
      tao('div', { lop: 'hang' }, nutCheDo('chon', 'Chọn / dời', 'V', 'Bấm chọn, Shift chọn thêm, kéo để dời'), nutCheDo('day', 'Đẩy / kéo', 'P', 'Bấm một mặt rồi kéo'), nutCheDo('led', 'Vẽ LED', 'L', 'Bấm thêm điểm cho dây LED')),
      oChon<string>('Bắt lưới', String(buocLuoi), { 0: 'Tắt', 0.05: '5 cm', 0.1: '10 cm', 0.25: '25 cm', 0.5: '50 cm', 1: '1 m' }, (v) => { buocLuoi = Number(v); }),
      tao('div', { lop: 'hang' },
        nut('Nhân bản', () => nhanBanChon(), 'nho', 'Ctrl+D'),
        nut('Nhóm', () => dat(D.nhomLai(tl, chon)), 'nho', 'G - gộp các khối đang chọn thành một nhóm'),
        nut('Tách nhóm', () => dat(D.tachNhom(tl, chon)), 'nho', 'Shift+G'),
        nut('Xóa', () => xoa(), 'nho nguy', 'Delete')),
      motKhoi ? tao('div', { lop: 'hang' }, nut('Lên', () => dat(D.doiThuTu(tl, motKhoi.id, -1)), 'nho', 'Đổi thứ tự (khoét tác động lên khối đứng TRƯỚC)'), nut('Xuống', () => dat(D.doiThuTu(tl, motKhoi.id, 1)), 'nho')) : '',
      tao('h3', { textContent: `Khối (${tl.khoi.length})` }),
      tao('div', { lop: 'dung-ds' }, ...tl.khoi.map((k) => dong1(k.id, k.ten, `${D.NHAN_LOAI_KHOI[k.loai]}${k.phep !== 'cong' ? ` · ${k.phep === 'tru' ? 'khoét' : 'giao'}` : ''}`, k.nhom)),
        ...tl.led.map((l) => dong1(l.id, l.ten, `LED · ${D.diemDen(l).length} bóng`, null)),
        tl.khoi.length || tl.led.length ? '' : tao('p', { lop: 'tam', textContent: 'Chưa có khối. Bấm Hộp / Trụ / ... ở trên.' })),
    );
  };

  // ---------------------------------------------------------------- Bảng phải: thuộc tính
  const so3 = (nhan: string, v: D.Vec3, doi: (v: D.Vec3) => void, o: { min?: number; max?: number; buoc?: number } = {}) => tao('fieldset', { lop: 'dung-so3' },
    tao('legend', { textContent: nhan }),
    ...(['x', 'y', 'z'] as const).map((t, i) => oSo(t, v[i], (x) => { const m = [...v] as D.Vec3; m[i] = x; doi(m); }, o)));
  const veKhoi = (k: D.KhoiDung) => {
    const sua = (s: Partial<D.KhoiDung>) => dat(D.suaKhoi(tl, k.id, s));
    const kich = k.loai === 'hop' ? so3('Kích thước (m): rộng / cao / sâu', k.kich, (v) => sua({ kich: v }), { min: 0.01, max: 200, buoc: 0.05 })
      : k.loai === 'mau' ? so3('Tỉ lệ (lần)', k.kich, (v) => sua({ kich: v }), { min: 0.01, max: 100, buoc: 0.05 })
      : tao('div', {},
        k.loai !== 'da-giac' ? oSo('Bán kính (m)', k.kich[0], (v) => sua({ kich: [v, k.kich[1], v] }), { min: 0.01, max: 200, buoc: 0.05 }) : '',
        k.loai !== 'cau' ? oSo('Chiều cao (m)', k.kich[1], (v) => sua({ kich: [k.kich[0], v, k.kich[2]] }), { min: 0.01, max: 200, buoc: 0.05 }) : '',
        k.loai === 'tru' || k.loai === 'non' ? oSo('Số cạnh (3 = tam giác, 48 = tròn)', k.canh, (v) => sua({ canh: Math.round(Math.min(64, Math.max(3, v))) }), { min: 3, max: 64, buoc: 1 }) : '');
    const daGiac = (() => {
      if (k.loai !== 'da-giac') return '';
      const o = tao('textarea', { rows: 4, value: k.diem.map((d) => `${d[0]}, ${d[1]}`).join('\n') });
      o.setAttribute('aria-label', 'Đỉnh đáy (x, z mỗi dòng)');
      o.addEventListener('change', () => {
        const diem = o.value.split(/\n|;/).map((s) => s.split(',').map(Number)).filter((p) => p.length === 2 && p.every(Number.isFinite)) as Array<[number, number]>;
        if (diem.length >= 3 && diem.length <= D.GIOI_HAN_DUNG.diemDaGiac) sua({ diem }); else ng.bao('Đáy đa giác cần 3-64 đỉnh "x, z" mỗi dòng.');
      });
      return tao('label', {}, 'Đỉnh đáy (x, z mỗi dòng - mét)', o);
    })();
    const vl = k.vatLieu;
    const suaVl = (s: Partial<D.VatLieuDung>) => sua({ vatLieu: { ...vl, ...s } });
    const mau = tao('input', { type: 'color', value: vl.mau });
    mau.addEventListener('change', () => suaVl({ mau: mau.value }));
    const mauSan = tao('select');
    mauSan.append(tao('option', { value: '', textContent: 'Chọn vật liệu mẫu...' }), ...Object.entries(D.VAT_LIEU_MAU).map(([m, x]) => tao('option', { value: m, textContent: x.nhan })));
    mauSan.addEventListener('change', () => { const x = D.VAT_LIEU_MAU[mauSan.value as keyof typeof D.VAT_LIEU_MAU]; if (x) suaVl({ ...x.vl }); });
    return [
      oChu('Tên', k.ten, (v) => sua({ ten: v || k.ten }), 60),
      tao('p', { lop: 'tam', textContent: `${D.NHAN_LOAI_KHOI[k.loai]}${k.mau ? ` "${k.mau.ma}"` : ''}${k.nhom ? ` · nhóm ${k.nhom}` : ''}` }),
      k.loai !== 'mau' ? oChon('Phép', k.phep, D.NHAN_PHEP_KHOI, (v) => sua({ phep: v })) : '',
      kich, daGiac,
      so3('Vị trí tâm đáy (m)', k.viTri, (v) => sua({ viTri: v }), { buoc: 0.1 }),
      so3('Xoay (độ)', k.xoay, (v) => sua({ xoay: v }), { min: -360, max: 360, buoc: 5 }),
      k.phep === 'cong' && k.loai !== 'mau' ? tao('div', { lop: 'o' },
        tao('h3', { textContent: 'Sơn / vật liệu' }),
        tao('label', {}, 'Vật liệu mẫu', mauSan),
        tao('label', {}, 'Màu sơn', mau),
        oTruot('Độ nhám (0 bóng - 1 nhám)', vl.nham, (v) => suaVl({ nham: v }), { min: 0, max: 1, buoc: 0.05 }),
        oTruot('Kim loại', vl.kimLoai, (v) => suaVl({ kimLoai: v }), { min: 0, max: 1, buoc: 0.05 }),
        oTruot('Độ cũ / mài mòn', vl.cu, (v) => suaVl({ cu: v }), { min: 0, max: 1, buoc: 0.05 }),
        oTruot('Phát sáng', vl.phatSang, (v) => suaVl({ phatSang: v }), { min: 0, max: 5, buoc: 0.1 })) : '',
    ];
  };
  const veLedBang = (l: D.DayLed) => {
    const sua = (s: Partial<D.DayLed>) => dat({ ...tl, led: tl.led.map((x) => (x.id === l.id ? { ...x, ...s } : x)) });
    const mauO = l.mau.map((m, i) => {
      const o = tao('input', { type: 'color', value: m }); o.setAttribute('aria-label', `Màu ${i + 1}`);
      o.addEventListener('change', () => sua({ mau: l.mau.map((x, j) => (j === i ? o.value : x)) }));
      return o;
    });
    const diem = tao('textarea', { rows: 4, value: l.diem.map((d) => d.join(', ')).join('\n') });
    diem.setAttribute('aria-label', 'Điểm dây (x, y, z mỗi dòng)');
    diem.addEventListener('change', () => {
      const ds = diem.value.split(/\n|;/).map((s) => s.split(',').map(Number)).filter((p) => p.length === 3 && p.every(Number.isFinite)) as D.Vec3[];
      if (ds.length >= 2) sua({ diem: ds.slice(0, D.GIOI_HAN_DUNG.diemLed) }); else ng.bao('Dây LED cần ít nhất 2 điểm "x, y, z".');
    });
    return [
      oChu('Tên', l.ten, (v) => sua({ ten: v || l.ten }), 60),
      oChon('Hiệu ứng', l.kieu, D.NHAN_KIEU_LED, (v) => sua({ kieu: v })),
      tao('div', { lop: 'hang dung-mau-led' }, ...mauO,
        l.mau.length < 8 ? nut('+', () => sua({ mau: [...l.mau, '#ffffff'] }), 'nho', 'Thêm màu') : '',
        l.mau.length > 1 ? nut('-', () => sua({ mau: l.mau.slice(0, -1) }), 'nho', 'Bớt màu cuối') : ''),
      oTruot('Khoảng cách bóng (m)', l.buoc, (v) => sua({ buoc: v }), { min: 0.05, max: 2, buoc: 0.05 }),
      oTruot('Cỡ bóng (m)', l.co, (v) => sua({ co: v }), { min: 0.01, max: 0.3, buoc: 0.01 }),
      oTruot('Chu kỳ (giây)', l.nhip, (v) => sua({ nhip: v }), { min: 0.2, max: 10, buoc: 0.1 }),
      tao('label', {}, 'Điểm dây (x, y, z mỗi dòng - mét)', diem),
      nut('Vẽ thêm điểm (L)', () => datCheDo('led'), 'nho'),
      tao('p', { lop: 'tam', textContent: 'Trò chơi hiện bóng phát sáng theo bảng màu; hiệu ứng chạy xem trước ở đây.' }),
    ];
  };
  const veBang = () => {
    veTrai();
    const ids = [...chon];
    const k = ids.length === 1 ? tl.khoi.find((x) => x.id === ids[0]) : undefined;
    const l = ids.length === 1 ? tl.led.find((x) => x.id === ids[0]) : undefined;
    phai.replaceChildren(
      tao('h3', { textContent: 'Mô hình' }),
      oChu('Tên mô hình', tl.ten, (v) => dat({ ...tl, ten: v || tl.ten }), 120),
      tao('h3', { textContent: k ? 'Khối đang chọn' : l ? 'Dây LED đang chọn' : ids.length ? `${ids.length} mục đang chọn` : 'Chưa chọn' }),
      ...(k ? veKhoi(k) : l ? veLedBang(l) : [tao('p', { lop: 'tam', textContent: ids.length ? 'Kéo trong khung để dời cả nhóm; G: nhóm, Ctrl+D: nhân bản.' : 'Bấm một khối trong khung hoặc danh sách bên trái.' })]),
    );
    capNhatThongTin();
  };

  // ---------------------------------------------------------------- Lệnh
  const nhanBanChon = () => { if (!chon.size) return; const r = D.nhanBan(tl, chon); chon = r.moi; dat(r.tl); };
  const xoa = () => { if (!chon.size) return; const ids = chon; chon = new Set(); dat(D.xoaChon(tl, ids)); };

  // ---------------------------------------------------------------- Xuất (.glb tối ưu)
  const doiTuongXuat = (): THREE.Group => {
    const g = new THREE.Group();
    for (const o of nhomMoHinh.children) if (!o.userData.phu) g.add(o.clone(true));
    // LED: bóng tĩnh theo bảng màu (màu thứ i % số màu), gom theo màu -> một lưới / màu, vật liệu phát sáng.
    for (const l of tl.led) {
      const ds = D.diemDen(l);
      l.mau.forEach((m, c) => {
        const cua = ds.filter((_, i) => i % l.mau.length === c);
        if (!cua.length) return;
        // Đường ống nhập gom lưới theo ma trận thế giới (cùng vật liệu -> một lưới) - mỗi bóng một lưới thường dùng chung hình + vật liệu.
        const hinh = new THREE.IcosahedronGeometry(l.co, 1);
        const vl = new THREE.MeshStandardMaterial({ name: `led-${m}`, color: m, emissive: new THREE.Color(m), emissiveIntensity: 2, roughness: 0.4 });
        for (const p of cua) { const b = new THREE.Mesh(hinh, vl); b.position.set(...p); g.add(b); }
      });
    }
    for (const o of nhomLed.children) if ((o as THREE.Mesh).geometry instanceof THREE.TubeGeometry) g.add(o.clone());
    g.updateMatrixWorld(true);
    return g;
  };
  const xuat = async () => {
    const { toiUuDoiTuong } = await import('./nhap-mo-hinh');
    return toiUuDoiTuong(doiTuongXuat(), { donVi: 'm', zLen: false, tenGoc: `trinh-dung:${tl.ten}`.slice(0, 200), coTruoc: 0, extras: { dungMoHinh: tl } });
  };
  const taiGlb = async () => {
    try {
      const kq = await xuat();
      const a = tao('a', { href: URL.createObjectURL(new Blob([kq.glb], { type: 'model/gltf-binary' })), download: `${tl.ten.replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 60) || 'mo-hinh'}.glb` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) { ng.bao((e as Error).message || 'Không xuất được.'); }
  };
  const moHopLuu = () => {
    if (!ng.coLuu()) { ng.bao('Cần nối máy chủ studio + vai trò Biên tập để lưu vào thư viện (dùng "Tải .glb" để lấy tệp).'); return; }
    const gt = { ten: tl.ten, the: 'nha' as D.TheDung, them: '' };
    const h2 = tao('dialog', { lop: 'hop', id: 'hop-luu-dung' });
    const bao = tao('div', { 'aria-live': 'polite' } as Partial<HTMLDivElement>);
    const nutOk = nut(goc ? 'Tải phiên bản mới' : 'Tải lên thư viện', async () => {
      nutOk.disabled = true;
      bao.replaceChildren(tao('p', { lop: 'tam', textContent: 'Đang tối ưu (LOD + meshopt) và tải lên...' }));
      try {
        const kq = await xuat();
        if (kq.glb.length > 8 * 1024 * 1024) throw new Error('Mô hình quá 8 MB sau tối ưu - giảm số khối / cạnh.');
        const loi = await ng.luu({ glb: kq.glb, anh: kq.anh, tamGiac: kq.tamGiac, ten: gt.ten || tl.ten, nhom: D.NHOM_THEO_THE[gt.the], the: D.theGuiLen(gt.the, gt.them), nguon: kq.tenGoc }, goc);
        if (loi) throw new Error(loi);
        ban = false; h2.close(); h2.remove();
        ng.bao(goc ? `Đã lên phiên bản mới của "${goc.ten}" - mọi bản đặt dùng phiên bản này.` : `Đã thêm "${gt.ten || tl.ten}" vào thư viện (tab ${D.THE_THU_VIEN_DUNG[gt.the]}).`);
      } catch (e) { nutOk.disabled = false; bao.replaceChildren(tao('p', { lop: 'loi', role: 'alert', textContent: (e as Error).message || 'Không lưu được.' } as Partial<HTMLParagraphElement>)); }
    }, 'chinh');
    h2.append(
      tao('h2', { textContent: goc ? `Phiên bản mới: ${goc.ten}` : 'Lưu vào thư viện' }),
      goc ? tao('p', { lop: 'tam', textContent: 'Mọi bản đã đặt của mẫu này (studio + trò chơi sau khi xuất bản) sẽ dùng phiên bản mới. Phiên bản cũ vẫn còn trên kho tệp.' }) : '',
      goc ? '' : oChu('Tên', gt.ten, (v) => { gt.ten = v; }, 120),
      goc ? '' : oChon('Thư mục', gt.the, D.THE_THU_VIEN_DUNG, (v) => { gt.the = v; }),
      goc ? '' : oChu('Thẻ thêm (cách nhau dấu phẩy)', gt.them, (v) => { gt.them = v; }, 300),
      bao,
      tao('div', { lop: 'hang' }, nutOk, nut('Thôi', () => { h2.close(); h2.remove(); })),
    );
    document.body.append(h2);
    h2.showModal();
  };

  // ---------------------------------------------------------------- Phím + đóng
  hop.addEventListener('keydown', (e) => {
    const dich = e.target as HTMLElement;
    if (dich.closest('input, textarea, select')) return;
    const k = e.key.toLowerCase(); const ctrl = e.ctrlKey || e.metaKey;
    let xong = true;
    if (ctrl && k === 'z' && !e.shiftKey) hoanTac();
    else if (ctrl && (k === 'y' || (k === 'z' && e.shiftKey))) lamLai();
    else if (ctrl && k === 'd') nhanBanChon();
    else if (ctrl && k === 'a') { chon = new Set([...tl.khoi.map((x) => x.id), ...tl.led.map((x) => x.id)]); veChon(); veBang(); }
    else if (ctrl) xong = false;
    else if (k === 'delete' || k === 'backspace') xoa();
    else if (k === 'g') dat(e.shiftKey ? D.tachNhom(tl, chon) : D.nhomLai(tl, chon));
    else if (k === 'v') datCheDo('chon');
    else if (k === 'p') datCheDo('day');
    else if (k === 'l') datCheDo('led');
    else xong = false;
    if (xong) { e.preventDefault(); e.stopPropagation(); }
  });
  // Esc: đang kéo -> hủy; đang ở công cụ khác -> về Chọn; còn lại -> đóng (hỏi nếu chưa lưu).
  hop.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (keo) { dat(keo.goc, false); keo = null; dk.enabled = true; return; }
    if (cheDo !== 'chon') { datCheDo('chon'); return; }
    thuDong();
  });
  const thuDong = () => {
    if (ban && !window.confirm('Mô hình chưa lưu vào thư viện. Đóng và bỏ thay đổi?')) return;
    hop.close();
  };
  hop.addEventListener('close', () => {
    dong = true;
    cancelAnimationFrame(khungHinh);
    ro.disconnect(); dk.dispose();
    for (const c of [...nhomMoHinh.children, ...nhomLed.children]) giaiPhong(c);
    for (const x of banDoMonCache.values()) { x.map.dispose(); x.nham.dispose(); }
    hinhBong.dispose();
    ve.dispose(); ve.forceContextLoss();
    hop.remove();
    if ((window as unknown as { __trinhDung?: unknown }).__trinhDung) delete (window as unknown as { __trinhDung?: unknown }).__trinhDung;
  });

  // ---------------------------------------------------------------- Vòng vẽ
  let khungHinh = 0;
  const dongHo = new THREE.Clock();
  const vongVe = () => {
    khungHinh = requestAnimationFrame(vongVe);
    dk.update();
    toMauLed(dongHo.getElapsedTime());
    ve.render(canh, may);
  };

  hop.showModal();
  coLai();
  dungLai(); veBang();
  // Khung camera theo mô hình đang mở.
  const h0 = D.hopTaiLieu(tl, coMau);
  if (h0) { const r = Math.max(2, Math.hypot(h0[3] - h0[0], h0[4] - h0[1], h0[5] - h0[2])); dk.target.set((h0[0] + h0[3]) / 2, (h0[1] + h0[4]) / 2, (h0[2] + h0[5]) / 2); may.position.copy(dk.target).add(new THREE.Vector3(0.8, 0.6, 1).multiplyScalar(r)); }
  vongVe();
  ve.domElement.focus();

  // Móc cho bài thử trình duyệt (`tools/thu/dot-st11.mjs`) - chỉ bản dev.
  if (import.meta.env?.DEV) {
    (window as unknown as { __trinhDung: unknown }).__trinhDung = {
      tl: () => tl, dat: (x: D.TaiLieuDung) => dat(x), them: (l: D.LoaiKhoi) => themKhoi(l), led: () => themLed(),
      day: (id: string, mat: D.MatKhoi, d: number) => dat(D.dayMat(tl, id, mat, d)),
      soLuoi: () => { let n = 0; nhomMoHinh.traverse((x) => { if ((x as THREE.Mesh).isMesh && !x.userData.phu) n += 1; }); return n; },
      tamGiac: () => { let n = 0; nhomMoHinh.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && !m.userData.phu) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return Math.round(n); },
      coCsg: () => Boolean(csg),
      xuat: async () => { const kq = await xuat(); return { co: kq.glb.length, tamGiac: kq.tamGiac, coAnh: Boolean(kq.anh), glb: Array.from(kq.glb.subarray(0, 4)) }; },
      khuHoi: async () => {
        const kq = await xuat();
        const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js')]);
        const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(kq.glb.buffer.slice(kq.glb.byteOffset, kq.glb.byteOffset + kq.glb.byteLength) as ArrayBuffer, '');
        // So sau khi chuẩn hóa cả hai phía (thứ tự khóa JSON khác nhau là bình thường).
        return JSON.stringify(docTaiLieuTuMoHinh(g.scene)) === JSON.stringify(D.docTaiLieuDung(tl));
      },
    };
  }
};
