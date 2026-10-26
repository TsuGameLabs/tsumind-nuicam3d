/**
 * KHUÔN VIÊN CÔNG TRÌNH trong World Editor (đợt 7). Lớp "Công trình" dựng mọi trụ sở / trường / chợ / chùa / cổng chào bằng CHÍNH
 * hàm của trò chơi (`datCongTrinh` + `dungCongTrinh` + `dungHinhSua`), nên thứ biên tập viên thấy đúng là thứ người chơi thấy.
 * Bấm vào một khuôn viên -> "Biên tập khuôn viên": mô hình tách thành BỘ PHẬN (nhà chính, nhà phụ, hàng rào, cổng, cột cờ, từng cây,
 * nội thất...) - chọn, kéo / xoay / co giãn bằng tay cầm, ẩn, đổi màu từng mảng, cắt ngang để xem bên trong. Mọi sửa đổi là MỘT thao
 * tác `cong-trinh` trong bản nháp (hoàn tác / xuất bản như mọi thứ khác).
 */
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { CAC_MAU_CONG_TRINH, KICH_CONG_TRINH, datCongTrinh, trongKhuonVien, type MauCongTrinh, type ViTriCongTrinh } from '../loi/cong-trinh';
import type { SuaPhan, ThaoTac } from '../loi/the-gioi-patch';
import type { Poi } from '../loi/poi';
import { dungCongTrinh, type LopCongTrinh } from '../the-gioi/cong-trinh';
import { bangMau, doiMauHinh, dungHinhSua, tamDay, type PhanHinh } from '../the-gioi/sua-cong-trinh';
import { nut, oChon, oChu, oSo, tao } from './dom';
import { NHAN_KIEU_BIEN, MAT_BIEN, type KieuBien } from '../loi/bien-cong';

type OpCongTrinh = Extract<ThaoTac, { loai: 'cong-trinh' }>;
export interface NguCanhKhuonVien {
  canh: THREE.Scene; may: THREE.PerspectiveCamera; ve: THREE.WebGLRenderer;
  dkBat: (bat: boolean) => void;
  cao: (x: number, z: number) => number;
  layDs: () => ThaoTac[]; apLenh: (ds: ThaoTac[]) => void;
  bao: (s: string) => void; veBangTrai: () => void; bayToi: (x: number, z: number, kc?: number) => void;
}

const NHAN_MAU: Record<MauCongTrinh, string> = {
  'tru-so': 'Trụ sở', 'van-phong-ap': 'Văn phòng ấp', 'cong-an': 'Công an', 'tram-y-te': 'Trạm y tế', 'truong-hoc': 'Trường học', cho: 'Chợ',
  'chua-khmer': 'Chùa Khmer', chua: 'Chùa', 'cong-chao': 'Cổng chào',
};
const NHAN_PHAN: Record<string, string> = {
  nen: 'Nền sân', 'nha-chinh': 'Nhà chính', 'cau-thang': 'Cầu thang', 'noi-that-tang-1': 'Nội thất tầng 1', 'noi-that-tang-2': 'Nội thất tầng 2',
  'cua-so': 'Cửa sổ, gờ chỉ', 'mai-chinh': 'Mái nhà chính', sanh: 'Sảnh, bậc tam cấp', 'huy-hieu': 'Huy hiệu', 'nha-phu-trai': 'Nhà phụ bên trái',
  'nha-phu-phai': 'Nhà phụ bên phải', 'hang-rao': 'Hàng rào', 'tru-cong': 'Trụ cổng', 'bien-cong': 'Biển cổng', bien: 'Biển tên', 'cot-co': 'Cột cờ',
  'chot-gac': 'Chốt gác', 'bai-xe': 'Bãi xe', 'chu-thap': 'Chữ thập', 'nha-xe': 'Nhà xe / kho', 'day-lop-hoc': 'Dãy lớp học', 'nha-hieu-bo': 'Nhà hiệu bộ',
  'san-truong': 'Sân trường', 'nha-long': 'Nhà lồng chợ', 'sap-hang': 'Sạp hàng', 'quan-ngoai-troi': 'Quán ngoài trời', 'cong-cho': 'Cổng chợ',
  'nen-chanh-dien': 'Nền chánh điện', 'chanh-dien': 'Chánh điện', 'mai-chanh-dien': 'Mái chánh điện', 'cong-thap': 'Cổng tháp', 'cong-tam-quan': 'Cổng tam quan',
  'lu-huong': 'Lư hương', 'tru-trai': 'Trụ trái', 'tru-phai': 'Trụ phải', 'xa-ngang': 'Xà ngang',
};
export const nhanPhan = (ten: string): string => NHAN_PHAN[ten] ?? (/^cay-(\d+)$/.test(ten) ? `Cây ${ten.slice(4)}` : ten);

const CHUAN: Record<keyof Pick<SuaPhan, 'dx' | 'dy' | 'dz' | 'xoay' | 'co'>, number> = { dx: 0, dy: 0, dz: 0, xoay: 0, co: 1 };
/** Bỏ trường bằng giá trị mặc định (gói gọn, "Thay đổi" không báo đổi khi đã trả về như cũ). */
const gon = (s: SuaPhan): SuaPhan | null => {
  const ra: SuaPhan = {};
  for (const [k, v] of Object.entries(CHUAN) as Array<[keyof typeof CHUAN, number]>) { const x = s[k]; if (x !== undefined && Math.abs(x - v) > 1e-4) ra[k] = Math.round(x * 1000) / 1000; }
  if (s.an) ra.an = true;
  const mau = s.mau?.filter(([a, b]) => a.toLowerCase() !== b.toLowerCase());
  if (mau?.length) ra.mau = mau;
  return Object.keys(ra).length ? ra : null;
};

/** Ghi sửa đổi của một khuôn viên vào danh sách thao tác (thay thao tác cũ cùng mã; rỗng thì bỏ hẳn). THUẦN. */
export const ghiCongTrinh = (ds: readonly ThaoTac[], ma: string, doi: (op: OpCongTrinh) => OpCongTrinh): ThaoTac[] => {
  const id = `ct:${ma}`;
  const cu = ds.find((t): t is OpCongTrinh => t.loai === 'cong-trinh' && t.id === id);
  const moi = doi(cu ? { ...cu, phan: { ...cu.phan } } : { loai: 'cong-trinh', id, ma, phan: {} });
  for (const k of Object.keys(moi.phan)) { const g = gon(moi.phan[k]); if (g) moi.phan[k] = g; else delete moi.phan[k]; }
  if (moi.dich && !moi.dich.dx && !moi.dich.dz && !moi.dich.xoay) delete moi.dich;
  const rong = !Object.keys(moi.phan).length && !moi.dich && !moi.diaDanh && !moi.tenCong && (!moi.kieuBien || moi.kieuBien === 'tu-dong');
  if (cu) return rong ? ds.filter((t) => t !== cu) : ds.map((t) => (t === cu ? moi : t));
  return rong ? [...ds] : [...ds, moi];
};

export const taoKhuonVien = async (nc: NguCanhKhuonVien) => {
  const moHinh = await import('../the-gioi/mo-hinh');
  const phan: Partial<Record<MauCongTrinh, PhanHinh[]>> = {};
  const gop: Partial<Record<MauCongTrinh, THREE.BufferGeometry>> = {};
  await Promise.all(CAC_MAU_CONG_TRINH.map(async (m) => {
    const p = await moHinh.napPhan(`/models/${m}.glb`).catch(() => null);
    if (!p) return;
    for (const x of p) x.hinh.rotateY(Math.PI); // mặt trước -Z như trò chơi (`main.ts`)
    phan[m] = p;
    const h = moHinh.gopPhan(p);
    if (h) gop[m] = h;
  }));
  let goc: ViTriCongTrinh[] = [];
  let viTri: ViTriCongTrinh[] = [];
  const tenCua = new Map<string, string>();
  let lop: LopCongTrinh | null = null;
  let hien = true;
  const op = (ma: string) => nc.layDs().find((t): t is OpCongTrinh => t.loai === 'cong-trinh' && t.ma === ma);

  // ---- Chế độ biên tập một khuôn viên.
  let dangSua: string | null = null;
  let phanChon: string | null = null;
  let catNgang = 0; // 0 = không cắt; > 0 = cắt ở độ cao (m) trên sân
  const nhomPhan = new THREE.Group();
  nc.canh.add(nhomPhan);
  const matPhang = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const vl = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, clippingPlanes: [matPhang] });
  const vlChon = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, clippingPlanes: [matPhang], emissive: new THREE.Color('#1d4ed8'), emissiveIntensity: 0.45 });
  const tayCam = new TransformControls(nc.may, nc.ve.domElement);
  nc.canh.add(tayCam.getHelper());
  tayCam.setSpace('local');
  const datTayCam = (m: 'translate' | 'rotate' | 'scale') => { tayCam.setMode(m); tayCam.showX = m !== 'rotate'; tayCam.showZ = m !== 'rotate'; tayCam.showY = true; };
  datTayCam('translate');
  tayCam.addEventListener('dragging-changed', (e) => {
    const keo = (e as unknown as { value: boolean }).value;
    nc.dkBat(!keo);
    const o = tayCam.object;
    if (keo || !o || !dangSua) return;
    const { ten, tam } = o.userData as { ten: string; tam: THREE.Vector3 };
    const s = o.scale.x;
    suaPhan(ten, { dx: o.position.x - tam.x, dy: o.position.y - tam.y, dz: o.position.z - tam.z, xoay: o.rotation.y, co: s });
  });
  tayCam.addEventListener('objectChange', () => {
    const o = tayCam.object;
    if (!o) return;
    if (tayCam.getMode() === 'scale') { const s = o.scale.x; o.scale.set(s, s, s); }
    if (tayCam.getMode() === 'rotate') { o.rotation.x = 0; o.rotation.z = 0; }
  });

  const datViTri = (poi: ReadonlyArray<Poi>, duong: ReadonlyArray<{ diem: Array<[number, number]> }>, trongXa: (x: number, z: number) => boolean, lanDuong: Parameters<typeof datCongTrinh>[3]) => {
    goc = datCongTrinh(poi, duong, trongXa, lanDuong).ds;
    tenCua.clear();
    for (const p of poi) tenCua.set(p.ma, p.ten);
  };

  const veLai = () => {
    viTri = goc.map((c) => { const d = op(c.ma)?.dich; return d ? { ...c, x: c.x + d.dx, z: c.z + d.dz, huong: c.huong + d.xoay } : { ...c }; });
    if (lop) { nc.canh.remove(lop.nhom); for (const m of lop.nhom.children) if ((m as THREE.Mesh).geometry !== gop[(m.name.split(':')[0]) as MauCongTrinh]) (m as THREE.Mesh).geometry.dispose(); }
    const rieng = new Map<string, THREE.BufferGeometry>();
    for (const c of viTri) {
      const s = op(c.ma); const p = phan[c.mau];
      if (s && p && Object.keys(s.phan).length) { const h = dungHinhSua(p, s.phan); if (h) rieng.set(c.ma, h); }
    }
    lop = dungCongTrinh(viTri, gop, nc.cao, rieng);
    lop.nhom.visible = hien;
    for (const m of lop.nhom.children) if (m.name.endsWith(`:${dangSua}`)) m.visible = false;
    nc.canh.add(lop.nhom);
    if (dangSua) dungPhan();
  };

  const datCua = (ma: string) => {
    const i = viTri.findIndex((c) => c.ma === ma);
    return i >= 0 && lop ? { c: viTri[i], y: lop.dat[i]?.y ?? nc.cao(viTri[i].x, viTri[i].z) } : null;
  };

  /** Dựng các bộ phận RỜI của khuôn viên đang sửa (thay cho hình gộp). */
  const dungPhan = () => {
    tayCam.detach();
    for (const o of [...nhomPhan.children]) { nhomPhan.remove(o); (o as THREE.Mesh).geometry?.dispose(); }
    const d = dangSua ? datCua(dangSua) : null;
    if (!d) return;
    const p = phan[d.c.mau] ?? [];
    const s = op(d.c.ma)?.phan ?? {};
    nhomPhan.position.set(d.c.x, d.y, d.c.z);
    nhomPhan.rotation.set(0, d.c.huong, 0);
    nhomPhan.updateMatrixWorld(true);
    matPhang.constant = catNgang > 0 ? d.y + catNgang : 1e6;
    for (const x of p) {
      const sp = s[x.ten];
      const tam = tamDay(x.hinh);
      const g = doiMauHinh(x.hinh, sp?.mau).clone().translate(-tam.x, -tam.y, -tam.z);
      const m = new THREE.Mesh(g, x.ten === phanChon ? vlChon : vl);
      m.userData = { ten: x.ten, tam };
      m.position.set(tam.x + (sp?.dx ?? 0), tam.y + (sp?.dy ?? 0), tam.z + (sp?.dz ?? 0));
      m.rotation.y = sp?.xoay ?? 0;
      m.scale.setScalar(sp?.co ?? 1);
      m.visible = !sp?.an;
      nhomPhan.add(m);
      if (x.ten === phanChon && !sp?.an) tayCam.attach(m);
    }
  };

  const suaPhan = (ten: string, gt: Partial<SuaPhan>) => {
    if (!dangSua) return;
    const ma = dangSua;
    nc.apLenh(ghiCongTrinh(nc.layDs(), ma, (o) => ({ ...o, phan: { ...o.phan, [ten]: { ...o.phan[ten], ...gt } } })));
  };
  const suaDich = (gt: Partial<{ dx: number; dz: number; xoay: number }>, ma: string) => {
    nc.apLenh(ghiCongTrinh(nc.layDs(), ma, (o) => ({ ...o, dich: { dx: 0, dz: 0, xoay: 0, ...o.dich, ...gt } })));
  };

  const vaoSua = (ma: string) => {
    dangSua = ma; phanChon = null; catNgang = 0;
    const d = datCua(ma);
    if (d) nc.bayToi(d.c.x, d.c.z, Math.max(45, KICH_CONG_TRINH[d.c.mau].rong * 1.4));
    veLai();
    nc.veBangTrai();
  };
  const thoatSua = () => {
    dangSua = null; phanChon = null; catNgang = 0;
    tayCam.detach();
    for (const o of [...nhomPhan.children]) { nhomPhan.remove(o); (o as THREE.Mesh).geometry?.dispose(); }
    veLai();
    nc.veBangTrai();
  };

  const tia = new THREE.Raycaster();
  /** Bộ phận dưới con trỏ (chỉ khi đang sửa). */
  const nhatPhan = (ndc: THREE.Vector2): string | null => {
    if (!dangSua) return null;
    tia.setFromCamera(ndc, nc.may);
    const t = tia.intersectObjects(nhomPhan.children.filter((o) => o.visible), false).find((h) => catNgang <= 0 || h.point.y <= matPhang.constant);
    return t ? (t.object.userData.ten as string) : null;
  };
  const chonPhan = (ten: string | null) => { phanChon = ten; dungPhan(); nc.veBangTrai(); };
  /** Khuôn viên chứa điểm (x, z) - để chọn trên bản đồ. */
  const trung = (x: number, z: number): string | null => (hien ? viTri.find((c) => trongKhuonVien(c, x, z))?.ma ?? null : null);

  // ---- Bảng trái.
  const bang = (ma: string): HTMLElement => {
    const d = datCua(ma);
    const k = tao('div');
    if (!d) { k.append(tao('p', { lop: 'tam', textContent: 'Không còn khuôn viên này (địa danh đã ẩn hoặc đổi kiểu).' })); return k; }
    const o = op(ma);
    k.append(
      tao('h2', { textContent: tenCua.get(ma) ?? ma }),
      tao('p', { lop: 'tam', textContent: `${NHAN_MAU[d.c.mau]} · khuôn viên ${KICH_CONG_TRINH[d.c.mau].rong} x ${KICH_CONG_TRINH[d.c.mau].sau} m${o ? ' · ĐÃ SỬA' : ''}` }),
    );
    if (dangSua !== ma) {
      k.append(
        tao('div', { lop: 'hang' }, nut('Biên tập khuôn viên', () => vaoSua(ma), 'chinh', 'Tách bộ phận: nhà, hàng rào, cây, cột cờ, nội thất...')),
        tao('h3', { textContent: 'Dời / xoay cả khuôn viên' }),
        tao('div', { lop: 'luoi-2' },
          oSo('Dời đông (m)', o?.dich?.dx ?? 0, (v) => suaDich({ dx: v }, ma), { buoc: 0.5 }),
          oSo('Dời nam (m)', o?.dich?.dz ?? 0, (v) => suaDich({ dz: v }, ma), { buoc: 0.5 })),
        oSo('Xoay thêm (độ)', Math.round(((o?.dich?.xoay ?? 0) * 180) / Math.PI), (v) => suaDich({ xoay: (v * Math.PI) / 180 }, ma), { buoc: 5 }),
        // Đợt 9 Q8 (Y8, Y21): BIỂN CỔNG + gán địa danh. Biển in tên + logo (logo / "tên trên cổng" đặt ở quản trị - Cơ quan, đơn vị).
        tao('h3', { textContent: 'Biển cổng và địa danh' }),
        MAT_BIEN[d.c.mau]
          ? oChon<KieuBien | 'tu-dong'>('Kiểu biển', o?.kieuBien ?? 'tu-dong', NHAN_KIEU_BIEN, (v) => nc.apLenh(ghiCongTrinh(nc.layDs(), ma, (x) => ({ ...x, kieuBien: v === 'tu-dong' ? undefined : v }))))
          : tao('p', { lop: 'tam', textContent: 'Mẫu công trình này không có biển cổng.' }),
        MAT_BIEN[d.c.mau] ? oChu('Chữ riêng trên biển (trống = tên trên cổng của đơn vị / tên địa danh)', o?.tenCong ?? '', (v) => nc.apLenh(ghiCongTrinh(nc.layDs(), ma, (x) => ({ ...x, tenCong: v.trim() || undefined })))) : '',
        oChon('Gán địa danh cho công trình', o?.diaDanh ?? '', { '': '(địa danh tại chỗ)', ...Object.fromEntries([...tenCua].map(([m, t]) => [m, t])) } as Record<string, string>, (v) => nc.apLenh(ghiCongTrinh(nc.layDs(), ma, (x) => ({ ...x, diaDanh: v || undefined })))),
        o ? nut('Khôi phục như trò chơi tự dựng', () => nc.apLenh(nc.layDs().filter((t) => t !== o)), 'nguy') : '',
      );
      return k;
    }
    // Đang sửa: danh sách bộ phận + thuộc tính bộ phận chọn.
    const sp = o?.phan ?? {};
    const ul = tao('ul', { lop: 'ds' });
    for (const x of phan[d.c.mau] ?? []) {
      const an = Boolean(sp[x.ten]?.an);
      const hienNut = nut(an ? 'Hiện' : 'Ẩn', () => suaPhan(x.ten, { an: !an }), '', an ? 'Hiện bộ phận' : 'Ẩn bộ phận');
      const ten = nut(`${nhanPhan(x.ten)}${sp[x.ten] ? ' *' : ''}`, () => chonPhan(x.ten), 'lien');
      ten.setAttribute('aria-pressed', String(phanChon === x.ten));
      ul.append(tao('li', {}, ten, hienNut));
    }
    const cat = tao('input', { type: 'range', min: '0', max: '12', step: '0.25', value: String(catNgang) });
    cat.addEventListener('input', () => { catNgang = Number(cat.value); matPhang.constant = catNgang > 0 ? (datCua(ma)?.y ?? 0) + catNgang : 1e6; });
    k.append(
      tao('div', { lop: 'hang' }, nut('Xong', () => thoatSua(), 'chinh', 'Esc'), nut('Bay tới', () => vaoSua(ma))),
      tao('label', {}, `Cắt ngang để xem bên trong (0 = tắt)`, cat),
      tao('h3', { textContent: 'Bộ phận (bấm trên mô hình hoặc trong danh sách)' }), ul,
    );
    if (phanChon) {
      const p = (phan[d.c.mau] ?? []).find((x) => x.ten === phanChon);
      const s = sp[phanChon] ?? {};
      const ten = phanChon;
      k.append(
        tao('h3', { textContent: nhanPhan(ten) }),
        tao('div', { lop: 'hang' }, ...(['translate', 'rotate', 'scale'] as const).map((m, i) => { const n = nut(['Di chuyển (W)', 'Xoay (E)', 'Co giãn (R)'][i], () => { datTayCam(m); nc.veBangTrai(); }); n.setAttribute('aria-pressed', String(tayCam.getMode() === m)); return n; })),
        tao('div', { lop: 'luoi-2' },
          oSo('Dời ngang (m)', s.dx ?? 0, (v) => suaPhan(ten, { dx: v }), { buoc: 0.1 }),
          oSo('Dời dọc (m)', s.dz ?? 0, (v) => suaPhan(ten, { dz: v }), { buoc: 0.1 }),
          oSo('Nâng / hạ (m)', s.dy ?? 0, (v) => suaPhan(ten, { dy: v }), { buoc: 0.05 }),
          oSo('Xoay (độ)', Math.round(((s.xoay ?? 0) * 180) / Math.PI), (v) => suaPhan(ten, { xoay: (v * Math.PI) / 180 }), { buoc: 5 }),
          oSo('Co giãn (lần)', s.co ?? 1, (v) => suaPhan(ten, { co: Math.max(0.05, Math.min(20, v)) }), { min: 0.05, max: 20, buoc: 0.05 })),
      );
      if (p) {
        const doi = new Map(s.mau ?? []);
        const luoi = tao('div', { lop: 'luoi-mau' });
        for (const { mau, so } of bangMau(p.hinh).slice(0, 24)) {
          const i = tao('input', { type: 'color', value: doi.get(mau) ?? mau, title: `${mau} (${so} đỉnh)` });
          i.setAttribute('aria-label', `Đổi mảng màu ${mau}`);
          i.addEventListener('change', () => { const m2 = new Map(doi); m2.set(mau, i.value); suaPhan(ten, { mau: [...m2] }); });
          luoi.append(i);
        }
        k.append(tao('h3', { textContent: 'Mảng màu (bấm ô để đổi)' }), luoi);
      }
      k.append(tao('div', { lop: 'hang' }, nut('Khôi phục bộ phận', () => nc.apLenh(ghiCongTrinh(nc.layDs(), ma, (x) => { const ph = { ...x.phan }; delete ph[ten]; return { ...x, phan: ph }; })), 'nguy')));
    }
    return k;
  };

  return {
    datViTri, veLai, trung, nhatPhan, chonPhan, vaoSua, thoatSua, bang,
    dangSua: () => dangSua, phanChon: () => phanChon, dangKeo: () => tayCam.dragging, datTayCam,
    hien: (v: boolean) => { hien = v; if (lop) lop.nhom.visible = v; },
    viTri: (ma: string): [number, number] | null => { const c = viTri.find((x) => x.ma === ma); return c ? [c.x, c.z] : null; },
    /** E2d: vị trí đầy đủ (mẫu + hướng) để dựng khung khuôn viên khi gắn đơn vị vào tòa. */
    vtCua: (ma: string) => viTri.find((x) => x.ma === ma) ?? null,
    soCongTrinh: () => viTri.length,
  };
};
export type KhuonVien = Awaited<ReturnType<typeof taoKhuonVien>>;
