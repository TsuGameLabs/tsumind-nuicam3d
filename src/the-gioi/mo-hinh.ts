/**
 * MÔ HÌNH THẬT (.glb) dựng bằng Blender chạy ngầm (`tools/blender/*.py`, `npm run mo-hinh`): cây, nhà mẫu, nhân vật có khung
 * xương từ MPFB2. Mô-đun này nạp ĐỘNG (bộ nạp .glb ~47 kB); nạp hỏng tệp nào thì bản đồ dùng lại hình khối của thứ đó.
 *
 * NHÂN VẬT: mỗi giới tính một tệp chứa sẵn mọi lựa chọn của màn tạo nhân vật (4 kiểu tóc, áo ngắn tay, áo dài tay, tà áo dài,
 * quần, xà rông, khăn krama). Đổi lựa chọn = bật / tắt lưới và nhân màu - không tải thêm gì. Hoạt ảnh: dung, di, chay, boi, ngoi,
 * voi và năm cử chỉ (`CU_CHI`).
 */
import * as THREE from 'three';
import { trongSoTay, xuongTay } from '../loi/chi-tay';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hinhTheGioi, lay } from '../tai-nguyen/quan-ly';
import { KENH_MAT, type BieuCam, type HoaVan, type HoSoV2 } from '../loi/nhan-vat-v2';
import { GIAY_LUOI } from '../loi/nhan-vat-that';
import { noiVao } from '../loi/mang';
import type { DangBay } from '../loi/dong-tac';

/**
 * THẦN THÁI (đợt 4 Phase B2): biểu cảm không chỉ ở mặt - tư thế đầu đi kèm. [ngẩng (+) / cúi (-), nghiêng sang trái (+)] rad.
 */
export const THAN_THAI: Record<BieuCam, [number, number]> = {
  'binh-thuong': [0, 0], 'vui-ve': [0.04, 0.03], 'tuc-gian': [-0.06, 0], 'ham-huc': [-0.08, -0.06], buon: [-0.16, 0.04], 'ngac-nhien': [0.06, 0],
  'cuon-hut': [0.03, 0.08], 'xinh-dep': [0.05, 0.06], 'thong-minh': [0.02, -0.07], 'tri-tue': [-0.03, 0.03], 'cao-quy': [0.12, 0],
};
const MA_HOA_VAN: Record<HoaVan, number> = { tron: 0, soc: 1, caro: 2, 'ke-o': 3, 'cham-bi': 4, hoa: 5, ran: 6 };
/**
 * HOA VĂN VẢI (đợt 4 Phase B3): vẽ theo tọa độ TƯ THẾ NGHỈ của đỉnh (`position` trước khi có xương) - họa tiết dính vào vải khi
 * nhân vật cử động, không trôi. Màu phụ = màu chính pha trắng (hoặc sẫm với rằn). Đơn vị: mét của mô hình.
 */
/** Lưới mũ / nón co theo đầu + kiểu tóc (đợt 4 Phase B4). */
const MU_CO_DUOC = ['non-la', 'non-coi', 'mu-luoi-trai', 'mu-tai-beo', 'mu-bao-hiem', 'mu-kepi'];

/** Gắn chế độ "chỉ thấy tay" vào một lưới có xương: thuộc tính `laTay` (tính một lần cho hình dùng chung) + nối thêm vào shader. */
const ganChiTay = (m: THREE.SkinnedMesh, u: { value: number }, uMo: { value: number }): void => {
  const h = m.geometry;
  if (!h.getAttribute('laTay')) {
    const ci = h.getAttribute('skinIndex'); const cw = h.getAttribute('skinWeight');
    if (!ci || !cw) return;
    const xs = m.skeleton.bones;
    const tay = xuongTay(xs.map((b) => b.name), xs.map((b) => xs.indexOf(b.parent as THREE.Bone)));
    h.setAttribute('laTay', new THREE.BufferAttribute(trongSoTay(ci.array, cw.array, tay), 1));
  }
  const vl = m.material as THREE.Material;
  const cu = vl.onBeforeCompile;
  const khoaCu = vl.customProgramCacheKey;
  vl.onBeforeCompile = (sh, r) => {
    cu.call(vl, sh, r);
    sh.uniforms.uChiTay = u;
    sh.uniforms.uMoThan = uMo;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float laTay;\nvarying float vLaTay;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLaTay = laTay;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLaTay;\nuniform float uChiTay;\nuniform float uMoThan;').replace('void main() {', 'void main() {\n  if (uChiTay > 0.5 && vLaTay < 0.5) discard;\n  if (uMoThan < 0.999) { vec2 q = mod(floor(gl_FragCoord.xy), 4.0); float b = mod(q.x * 2.0 + q.y * 3.0 + floor(q.x * 0.5) * 5.0, 8.0) / 8.0 + 0.0625; if (b > uMoThan) discard; }');
  };
  vl.customProgramCacheKey = () => `${khoaCu.call(vl)}|chi-tay`;
};

export const ganHoaVan = (vl: THREE.MeshStandardMaterial, kieu: HoaVan): void => {
  const ma = MA_HOA_VAN[kieu] ?? 0;
  if (!ma) return;
  vl.userData.hoaVan = kieu; // móc kiểm (tools/thu/dot4-b3.mjs)
  vl.onBeforeCompile = (sh) => {
    sh.uniforms.uKieuHv = { value: ma };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosNghi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPosNghi = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPosNghi;\nuniform int uKieuHv;').replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 p = vec2(vPosNghi.x + vPosNghi.z * 0.7, vPosNghi.y);
  vec3 phu = mix(diffuseColor.rgb, vec3(1.0), 0.72);
  float k = 0.0;
  if (uKieuHv == 1) k = step(0.5, fract(p.y * 9.0));
  else if (uKieuHv == 2) k = (step(0.5, fract(p.x * 8.0)) + step(0.5, fract(p.y * 8.0))) * 0.5;
  else if (uKieuHv == 3) k = 1.0 - step(0.06, fract(p.x * 10.0)) * step(0.06, fract(p.y * 10.0));
  else if (uKieuHv == 4) k = 1.0 - step(0.22, length(fract(p * 14.0) - 0.5));
  else if (uKieuHv == 5) { vec2 c = fract(p * 7.0) - 0.5; float a = atan(c.y, c.x); float r = length(c); k = (1.0 - step(0.16 + 0.11 * abs(cos(a * 2.5)), r)) * step(0.04, r); }
  else if (uKieuHv == 6) { float g = (step(0.5, fract(p.x * 6.0)) + step(0.5, fract(p.y * 6.0))); k = g * 0.5; phu = mix(diffuseColor.rgb, vec3(0.06), 0.65); k = max(k, 1.0 - step(0.08, fract(p.x * 12.0)) * step(0.08, fract(p.y * 12.0))) ; }
  diffuseColor.rgb = mix(diffuseColor.rgb, phu, clamp(k, 0.0, 1.0));
}`);
  };
  vl.customProgramCacheKey = () => `hoa-van-${ma}`;
};

/** Trọng số các khóa hình từ hồ sơ: kênh dương -> khóa `+`, âm -> khóa `-`; biểu cảm -> khóa `bc-...`. THUẦN. */
export const trongSoKhoa = (h: Partial<Pick<HoSoV2, 'mat' | 'bieuCam'>>): Record<string, number> => {
  const ra: Record<string, number> = {};
  for (const k of KENH_MAT) { const v = h.mat?.[k] ?? 0; if (v > 0) ra[`mat-${k}+`] = v; else if (v < 0) ra[`mat-${k}-`] = -v; }
  if (h.bieuCam && h.bieuCam !== 'binh-thuong') ra[`bc-${h.bieuCam}`] = 1;
  return ra;
};
import { clone as nhanBan } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MAU_AO, MAU_DA, MAU_TOC, type CauHinhNhanVat, type GioiTinh } from '../loi/nhan-vat';
import { ikHaiXuong, xoayQuanhTruc, xoayTheGioi } from '../loi/ik';
import { KHOANG_CHAN_MAC_DINH, doiMoiChan, dungTrenHaiChan, khoangChanDich, manhNoiYHien } from '../loi/noi-y';
import { doBanKinhMatCa, dungNoiY } from './noi-y';
import { coDich, coMuTheoToc, dinhNghi, ganCoMu, ganEpToc, maTranNghi, soDoDau, tinhVuaMu } from './vua-mu';
import { LUOI_DONG, MAU_AO_CSKV, MAU_AO_KHMER, MAU_PHU_KIEN, laLuoiDau, luoiHien, mauQuan, mauXaRong, phaTrang, type TrangThaiNv } from '../loi/nhan-vat-that';

/**
 * Đổi mỗi khi tên lưới / hoạt ảnh trong tệp nhân vật đổi. Bộ đệm ngoại tuyến (`public/sw.js`) trả bản CŨ của `/models/*` ngay rồi mới
 * tải bản mới cho lần sau: mã mới gặp tệp cũ thì gọi tên lưới không tồn tại (áo dài không có thân áo). Tham số này đổi khóa bộ đệm.
 */
// Đổi khi lưới / hoạt ảnh trong tệp nhân vật đổi (sw.js trả bản cũ của /models/* trước). d3p4: dáng gọn, nón cối, ba lô mới, tay nắm.
export const PHIEN_BAN_NHAN_VAT = 'd3p4';
// Mọi tệp đi qua AssetManager (đợt 4 Phase R2-R3): manifest có hash, Meshopt + KTX2, hàng đợi, thử lại, gộp yêu cầu trùng.
const nap = (duong: string): Promise<GLTF | null> => lay(duong).catch(() => null);

/**
 * Đợt 7: các BỘ PHẬN của một tệp (mỗi lưới một bộ phận, tên nút `<mẫu>|<bộ phận>` - `tools/blender/cong-trinh.py`), đã áp phép biến đổi
 * của nút. Tệp một lưới (cây, nhà mẫu) cho đúng một bộ phận.
 */
export interface PhanMoHinh { ten: string; hinh: THREE.BufferGeometry }
export const napPhan = async (duong: string): Promise<PhanMoHinh[] | null> => {
  const g = await nap(duong);
  if (!g) return null;
  g.scene.updateMatrixWorld(true);
  const ra: PhanMoHinh[] = [];
  g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) ra.push({ ten: o.name.split('|')[1] ?? o.name, hinh: hinhTheGioi(o as THREE.Mesh) }); });
  return ra.length ? ra : null;
};
/** Gộp các bộ phận thành MỘT hình (một lượt vẽ, như trước đợt 7). */
export const gopPhan = (ds: readonly PhanMoHinh[]): THREE.BufferGeometry | null =>
  !ds.length ? null : ds.length === 1 ? ds[0].hinh : mergeGeometries(ds.map((p) => p.hinh), false);

/** Cả tệp thành MỘT hình đã áp phép biến đổi nút (cho InstancedMesh / công trình). Đợt 7: gộp MỌI lưới - trước chỉ lấy lưới đầu. */
export const napHinh = async (duong: string): Promise<THREE.BufferGeometry | null> => {
  const p = await napPhan(duong);
  return p ? gopPhan(p) : null;
};

/**
 * Tư thế NGỒI XE (Phase 4): tọa độ THẾ GIỚI của yên (đặt xương chậu vào đó), hai tay nắm và hai chỗ để chân; `truoc` / `trai` là
 * hướng đầu xe và bên trái xe (đơn vị) để chọn phía khuỷu tay, đầu gối chĩa ra. Thiếu `tay` / `chan` thì giữ tư thế của hoạt ảnh.
 */
export interface TuTheNgoi {
  yen: THREE.Vector3;
  tay?: { trai: THREE.Vector3; phai: THREE.Vector3 };
  chan?: { trai: THREE.Vector3; phai: THREE.Vector3 };
  truoc: THREE.Vector3;
  trai: THREE.Vector3;
  /** Hướng LÊN của xe (xe hai bánh nghiêng vào cua thì không còn thẳng đứng). Thiếu = thẳng đứng. */
  len?: THREE.Vector3;
  /** Quay đầu (rad, dương = sang PHẢI) quanh trục lên - lùi xe thì ngoái nhìn ra sau (đợt 4 Phase A5). */
  quayDau?: number;
}

/** U5: đích IK hai tay khi ĐỨNG (tọa độ THẾ GIỚI) + độ bám 0..1 từng tay - hoạt cảnh lắp chong chóng. */
export interface TayDung { trai: THREE.Vector3; phai: THREE.Vector3; bamTrai: number; bamPhai: number }

export interface NhanVatThat {
  nhom: THREE.Group;
  /** `ngoi`: đang ngồi xe có mốc - sau hoạt ảnh `ngoi`, dời cả người cho xương chậu vào yên rồi đặt tay, chân bằng IK. */
  /**
   * `bayDung` (đợt 5 P3, 0..1): dáng BAY TỰ DO thẳng đứng - chân trái co lên (đùi gần ngang, cẳng chân buông), chân phải duỗi hơi lùi,
   * hai tay dang nhẹ giữ thăng bằng; chong chóng trên đầu kéo người lên. Áp SAU bộ trộn, ghi vào `daChinh` (không cộng dồn).
   * `dangToc` (H2): góc từng xương theo vận tốc (`loi/dong-tac.ts` `dangBay` - chong chóng / động cơ đeo lưng) thay bộ góc cố định.
   * `phaClip` (đợt 9 Q2, 0..1): TUA hoạt ảnh tới đúng pha đó (chuyển tiếp nằm / ngồi xuống - đứng dậy là tua ngược) thay cho tự chạy.
   */
  capNhat: (dt: number, trangThai: TrangThaiNv, ngoi?: TuTheNgoi | null, bayDung?: number, phaClip?: number, tayDung?: TayDung | null, dangToc?: DangBay | null) => void;
  /** Vị trí THẾ GIỚI của vài khớp - cho phép thử trình duyệt đo tay có trên tay lái, xương chậu có trên yên không. */
  soDo: () => Record<'vai' | 'dau' | 'chau' | 'tayTrai' | 'tayPhai' | 'chanTrai' | 'chanPhai', THREE.Vector3 | null>;
  /** Vị trí THẾ GIỚI của xương đầu vào `ra` (không cấp phát - gọi mỗi khung được); `false` nếu tệp không có xương đầu. */
  viTriDau: (ra: THREE.Vector3) => boolean;
  /**
   * TƯ THẾ so với tư thế nghỉ, trong hệ của THÂN nhân vật (đợt 2 ngày 13/10/2026, Phase 4 - dò lỗi đầu ngước / quay ngược / thân cong):
   * `gocDau`, `gocLung` = góc (độ) xương đầu / cột sống đã quay khỏi tư thế nghỉ; `dauLech` = đầu lệch NGANG so với xương chậu
   * (mét, dương = sang trái); `dauTruoc` = đầu chúi ra trước; `tay` = vị trí hai bàn tay trong hệ thân (đo độ rung giữa các khung hình).
   */
  tuThe: () => { gocDau: number; gocLung: number; dauLech: number; dauTruoc: number; dauCao: number; tay: [number, number, number, number, number, number] } | null;
  /** Bật / tắt một lưới ĐỘNG lúc chạy: `mu-bao-hiem` (lên xe máy - mũ đang đội được cất đi), `may-anh` (đang Checkin). */
  datLuoiDong: (ten: (typeof LUOI_DONG)[number], co: boolean) => void;
  /** Góc nhìn thứ nhất / bay: thu xương đầu về một điểm + ẩn tóc, mũ, mắt - camera nằm trong đầu mà không thấy mặt trong của đầu. */
  anDau: (co: boolean) => void;
  /** Đợt 8 P3 (Y4): góc nhìn thứ nhất khi LÁI - chỉ vẽ cẳng tay + bàn tay (shader bỏ phần còn lại), ẩn lưới không xương. */
  chiTay: (co: boolean) => void;
  /** Đợt 8 P3 (Y1): độ hiện của thân 0..1 (lưới chấm - không cần vật liệu trong suốt) khi camera quá sát nhân vật. */
  doMo: (k: number) => void;
  huy: () => void;
}
export interface BoNhanVat {
  /** Dựng một nhân vật theo cấu hình. `null` nếu tệp của giới tính đó chưa nạp được (nơi gọi dùng hình khối). */
  tao: (c: CauHinhNhanVat) => NhanVatThat | null;
  /** Nạp (một lần) tệp của một giới tính. */
  nap: (g: GioiTinh) => Promise<boolean>;
}

/** Màu da gốc của ảnh chất liệu ứng với tông thứ hai của bảng; các tông khác nhân theo tỉ lệ. */
const heSoDa = (i: number): THREE.Color => {
  const goc = new THREE.Color(MAU_DA[1]);
  const c = new THREE.Color(MAU_DA[i] ?? MAU_DA[1]);
  return new THREE.Color(Math.min(1.25, c.r / goc.r), Math.min(1.25, c.g / goc.g), Math.min(1.25, c.b / goc.b));
};

export const napBoNhanVat = (): BoNhanVat => {
  const tep = new Map<GioiTinh, GLTF>();
  const dangNap = new Map<GioiTinh, Promise<boolean>>();
  return {
    nap(g) {
      if (!dangNap.has(g)) dangNap.set(g, lay(`nhan-vat-${g}`, 1).catch(() => null).then((x) => { if (x) tep.set(g, x); return Boolean(x); }));
      return dangNap.get(g)!;
    },
    tao(c) {
      const g = tep.get(c.gioiTinh);
      if (!g) return null;
      const canh = nhanBan(g.scene);
      // Blender: mặt trước hướng -Y -> glTF +Z; nhân vật của bản đồ nhìn về -Z nên quay nửa vòng.
      canh.rotation.y = Math.PI;
      const nhom = new THREE.Group();
      nhom.name = 'nhan-vat-that';
      nhom.add(canh);
      const hien = luoiHien(c);
      const rieng: THREE.Material[] = [];
      /** Lưới theo TÊN HỢP ĐỒNG (một tên có thể là nhiều lưới con sau khi xuất). */
      const theoTen = new Map<string, THREE.Mesh[]>();
      const mauChinh = MAU_AO[c.mauAo] ?? MAU_AO[0];
      const mauAo = c.trangPhuc === 'khmer' ? MAU_AO_KHMER : c.trangPhuc === 'cskv' ? MAU_AO_CSKV : mauChinh;
      const v2 = c as Partial<HoSoV2>;
      canh.traverse((o) => {
        const m = o as THREE.SkinnedMesh;
        if (!m.isMesh) return;
        // Tên lưới sau khi xuất có thể mang hậu tố "_1"... của bộ xuất: so theo phần đầu.
        const ten = [...hien.tatCa].find((t) => m.name === t || m.name.startsWith(`${t}_`) || m.parent?.name === t) ?? m.name;
        (theoTen.get(ten) ?? theoTen.set(ten, []).get(ten)!).push(m);
        m.visible = hien.bat.has(ten) || !hien.tatCa.has(ten);
        // Hộp bao của lưới có xương tính ở tư thế nghỉ -> bị loại nhầm khi nhân vật ở rìa khung hình.
        m.frustumCulled = false;
        // Lưới động (mũ bảo hiểm, máy ảnh) cũng phải có vật liệu sẵn dù lúc dựng đang ẩn.
        if (!m.visible && !(LUOI_DONG as readonly string[]).includes(ten)) return;
        const vl = (m.material as THREE.MeshStandardMaterial).clone();
        rieng.push(vl);
        m.material = vl;
        // Lông mày, lông mi là nét mảnh: ngưỡng cắt thấp hơn, không thì mất nét.
        if (vl.transparent) { vl.transparent = false; vl.alphaTest = ten.startsWith('long-') ? 0.2 : 0.4; vl.depthWrite = true; }
        vl.side = THREE.DoubleSide;
        if (ten === 'than') vl.color.copy(heSoDa(c.da));
        else if (ten.startsWith('toc-')) vl.color.set(MAU_TOC[c.mauToc] ?? MAU_TOC[0]).multiplyScalar(2.4);
        else if (ten === 'long-may') vl.color.set(MAU_TOC[Math.min(c.mauToc, 2)] ?? MAU_TOC[0]).multiplyScalar(1.6);
        else if (ten.startsWith('quan') && v2.quan && v2.quan !== 'theo-bo') vl.color.set(MAU_AO[v2.mauQuan ?? 7] ?? MAU_AO[7]);
        else if (ten === 'quan' || ten === 'quan-rong') vl.color.set(mauQuan(c.trangPhuc));
        // Dép / guốc: giày MPFB tô màu da, BỎ ảnh chất liệu (nhân màu lên ảnh giày vẫn ra giày xám + tất trắng) = bàn chân trần (mặt nạ giày đã xóa bàn chân của thân); giày v2 khác thì đổi màu giày.
        else if (ten === 'giay' && v2.giay && v2.giay !== 'theo-bo') { if (GIAY_LUOI[v2.giay].chanTran) { vl.map = null; vl.normalMap = null; vl.color.set(MAU_DA[c.da] ?? MAU_DA[1]).multiplyScalar(0.36); vl.roughness = 0.8; vl.metalness = 0; vl.needsUpdate = true; } else vl.color.set(MAU_AO[v2.mauGiay ?? 7] ?? MAU_AO[7]); }
        else if (ten === 'xa-rong') vl.color.set(mauXaRong(mauChinh));
        else if (ten.startsWith('ao-')) vl.color.set(mauAo);
        else if (ten === 'mu-bao-hiem') vl.color.set(phaTrang(mauChinh, 0.15));
        else if (ten === 'khan-che-mat') vl.color.set(phaTrang(mauChinh, 0.6));
        else if (MAU_PHU_KIEN[ten]) vl.color.set(MAU_PHU_KIEN[ten]);
        // Các lưới còn lại (nón lá, mũ tai bèo, kê-pi, cấp hiệu, ba lô, khăn krama, máy ảnh, bảng tên) giữ màu của tệp.
        if (ten.startsWith('ao-') && v2.hoaVanAo) ganHoaVan(vl, v2.hoaVanAo);
        if ((ten.startsWith('quan') || ten === 'xa-rong') && v2.hoaVanQuan) ganHoaVan(vl, v2.hoaVanQuan);
      });
      // NV1: NỘI Y lớp nền - chỉ dựng khi ô áo / quần là "Không ..." (lớp ngoài che hết thì không vẽ). Lưới sinh từ thân (`noi-y.ts`).
      {
        const than0 = (theoTen.get('than') ?? [])[0] as THREE.SkinnedMesh | undefined;
        const manh = manhNoiYHien({ gioiTinh: c.gioiTinh, ao: v2.ao, quan: v2.quan });
        if (than0?.isSkinnedMesh && manh.length) {
          for (const l of dungNoiY(than0, manh, c.gioiTinh)) { rieng.push(l.material as THREE.Material); theoTen.set(l.name, [l]); }
        }
      }
      // Mũ ôm đầu + ép tóc (đợt 4 Phase B4) - xem `vua-mu.ts`. Đo lúc xương còn ở tư thế nghỉ (trước bộ trộn hoạt ảnh).
      const epToc: Array<{ value: number }> = [];
      {
        let xDau: THREE.Bone | null = null;
        canh.traverse((o) => { if (!xDau && (o as THREE.Bone).isBone && o.name === 'head') xDau = o as THREE.Bone; });
        const than0 = (theoTen.get('than') ?? [])[0] as THREE.SkinnedMesh | undefined;
        const qThan = xDau && than0?.isSkinnedMesh ? maTranNghi(than0, xDau, canh) : null;
        const dau = xDau && than0 && qThan ? soDoDau(than0, xDau, qThan) : null;
        if (xDau && dau) {
          const dinhToc = (chiChon: boolean) => {
            const ra: THREE.Vector3[] = [];
            for (const [ten, ds] of theoTen) {
              if (!ten.startsWith('toc-') || (chiChon && !hien.bat.has(ten))) continue;
              for (const m of ds) { const q = (m as THREE.SkinnedMesh).isSkinnedMesh ? maTranNghi(m as THREE.SkinnedMesh, xDau!, canh) : null; if (q) noiVao(ra, dinhNghi(m, q)); }
            }
            return ra;
          };
          const dung = coMuTheoToc(dau, dinhToc(false));
          const vua = tinhVuaMu(dau, dung, coDich(dau, coMuTheoToc(dau, dinhToc(true))));
          for (const [ten, ds] of theoTen) {
            const laMu = MU_CO_DUOC.includes(ten);
            if (!laMu && !(ten.startsWith('toc-') && hien.bat.has(ten))) continue;
            for (const m of ds) {
              const sm = m as THREE.SkinnedMesh;
              if (!sm.isSkinnedMesh || !rieng.includes(sm.material as THREE.MeshStandardMaterial)) continue;
              const q = maTranNghi(sm, xDau, canh);
              if (!q) continue;
              if (laMu) ganCoMu(sm.material as THREE.Material, q, vua);
              else epToc.push(ganEpToc(sm.material as THREE.Material, q, vua));
            }
          }
          nhom.userData.vuaMu = vua; // móc kiểm (tools/thu/dot4-b4.mjs)
          const doiLucDung = MU_CO_DUOC.some((ten) => theoTen.get(ten)?.some((m) => m.visible));
          for (const u of epToc) u.value = doiLucDung ? 1 : 0;
        }
      }
      // Đợt 8 P3: chế độ chỉ thấy tay - gắn SAU mọi phép nối shader khác (hoa văn, ép tóc, mũ).
      const uChiTay = { value: 0 };
      const uMoThan = { value: 1 };
      let chiTayDang = false;
      for (const ds of theoTen.values()) for (const m of ds) if ((m as THREE.SkinnedMesh).isSkinnedMesh && rieng.includes(m.material as THREE.Material)) ganChiTay(m as THREE.SkinnedMesh, uChiTay, uMoThan);
      // Khuôn mặt + biểu cảm (đợt 4 Phase B2): khóa hình trên thân, lông mày, lông mi cùng một trọng số theo TÊN khóa.
      const tsKhoa = trongSoKhoa(c as Partial<HoSoV2>);
      const coKhoa: THREE.Mesh[] = [];
      canh.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || !m.morphTargetDictionary || !m.morphTargetInfluences) return;
        coKhoa.push(m);
        m.morphTargetInfluences.fill(0);
        for (const [ten, w] of Object.entries(tsKhoa)) { const i = m.morphTargetDictionary[ten]; if (i !== undefined) m.morphTargetInfluences[i] = w; }
      });
      const thanThai = THAN_THAI[(c as Partial<HoSoV2>).bieuCam ?? 'binh-thuong'] ?? [0, 0];
      // Chớp mắt: mỗi 2,5-5,5 giây một lần ~0,16 giây (nhịp người thật); tất định theo đồng hồ riêng của nhân vật.
      let dongHoChop = 0;
      let lanChop = 2 + Math.random() * 2;
      const datChop = (k: number) => { for (const m of coKhoa) { const i = m.morphTargetDictionary!['chop-mat']; if (i !== undefined) m.morphTargetInfluences![i] = k; } };
      // Co giãn: chiều cao theo lựa chọn; dáng gầy / đậm đổi bề ngang.
      // Chiều cao gốc đo trên lưới THÂN: đo cả cảnh thì nón lá, ba lô (đang ẩn vẫn được tính) làm người lùn đi.
      const hopThan = new THREE.Box3();
      for (const m of theoTen.get('than') ?? []) hopThan.expandByObject(m);
      const caoGoc = (hopThan.isEmpty() ? new THREE.Box3().setFromObject(canh) : hopThan).getSize(new THREE.Vector3()).y || 1.6;
      const k = c.cao / caoGoc;
      const ngang = c.dang === 'gay' ? 0.92 : c.dang === 'dam' ? 1.13 : 1;
      nhom.scale.set(k * ngang, k, k * ngang);
      const tron = new THREE.AnimationMixer(canh);
      const hd = new Map(g.animations.map((a) => [a.name, tron.clipAction(a)]));
      let dang: string | null = null;
      const xuong = new Map<string, THREE.Object3D>();
      canh.traverse((o) => { if ((o as THREE.Bone).isBone) xuong.set(o.name, o); });
      const chuoi = (a: string, b: string, c: string) => [xuong.get(a), xuong.get(b), xuong.get(c)] as const;
      const TAY = { trai: chuoi('upperarm_l', 'lowerarm_l', 'hand_l'), phai: chuoi('upperarm_r', 'lowerarm_r', 'hand_r') };
      const CHAN = { trai: chuoi('thigh_l', 'calf_l', 'foot_l'), phai: chuoi('thigh_r', 'calf_r', 'foot_r') };
      const chau = xuong.get('pelvis');
      const [lung, co] = [xuong.get('spine_01'), xuong.get('neck_01')];
      const [vVai, vVai2, vDich] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      const [vChau, cuc] = [new THREE.Vector3(), new THREE.Vector3()];
      const LEN = new THREE.Vector3(0, 1, 0);
      const [qThan, vTraiThan, vTruocThan] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
      /** Xương đã bị chỉnh tay ở khung trước + giá trị hoạt ảnh của nó (trả lại trước khi cập nhật bộ trộn). */
      const daChinh: Array<[THREE.Object3D, THREE.Quaternion]> = [];
      const xuongDau = xuong.get('head');
      let dauAn = false;
      /** Trạng thái hiện của các lưới động + mũ người chơi chọn (để cất đi khi đội mũ bảo hiểm). */
      const dong = new Map<string, boolean>();
      const muChon = [...hien.bat].find((t) => t === 'non-la' || t === 'non-coi' || (t.startsWith('mu-') && t !== 'mu-kepi')) ?? null;
      const apHien = () => {
        for (const [ten, ds] of theoTen) {
          let co = hien.bat.has(ten) || !hien.tatCa.has(ten);
          if ((LUOI_DONG as readonly string[]).includes(ten)) co = dong.get(ten) === true || (ten === 'mu-bao-hiem' && muChon === 'mu-bao-hiem');
          else if (ten === muChon && dong.get('mu-bao-hiem')) co = false;
          if (dauAn && laLuoiDau(ten)) co = false;
          for (const m of ds) m.visible = co && (!chiTayDang || Boolean(m.geometry.getAttribute('laTay')));
        }
        const doiMu = MU_CO_DUOC.some((ten) => theoTen.get(ten)?.some((m) => m.visible));
        for (const u of epToc) u.value = doiMu ? 1 : 0;
      };
      // Tư thế NGHỈ của đầu / cột sống so với thân (đo một lần lúc dựng, trước mọi hoạt ảnh).
      nhom.updateMatrixWorld(true);
      const qNhom = new THREE.Quaternion();
      const nghi = new Map<string, THREE.Quaternion>();
      const soVoiThan = (ten: string): THREE.Quaternion | null => {
        const x = xuong.get(ten);
        if (!x) return null;
        nhom.getWorldQuaternion(qNhom);
        return x.getWorldQuaternion(new THREE.Quaternion()).premultiply(qNhom.invert());
      };
      for (const ten of ['head', 'spine_03']) { const q0 = soVoiThan(ten); if (q0) nghi.set(ten, q0); }
      // NV1: KHOẢNG CÁCH HAI CHÂN. Đo (một lần) bán kính mắt cá trên lưới + khoảng cách hai mắt cá ở dáng ĐỨNG của hoạt ảnh (hệ của
      // nhóm, đã bỏ co giãn) -> khoảng đích theo thanh trượt; mỗi khung `capNhat` dời cả dáng đi (dich - dung), không cho mắt cá chồng.
      const [vChanT, vChanP, vHong, vTu, vDen] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
      const ngangChan = (): number | null => {
        const [bT, bP] = [CHAN.trai[2], CHAN.phai[2]];
        if (!bT || !bP) return null;
        nhom.updateMatrixWorld(true);
        nhom.worldToLocal(bT.getWorldPosition(vChanT));
        nhom.worldToLocal(bP.getWorldPosition(vChanP));
        // Hệ của nhóm: nhìn -Z, bên trái là -X -> dương khi chân trái ở bên trái.
        return vChanP.x - vChanT.x;
      };
      const than0 = (theoTen.get('than') ?? [])[0] as THREE.SkinnedMesh | undefined;
      const rMatCa = than0?.isSkinnedMesh ? doBanKinhMatCa(than0, ((theoTen.get('giay') ?? []) as THREE.SkinnedMesh[]).filter((m) => m.isSkinnedMesh)) : 0.04;
      let chanDung = ngangChan() ?? 0.2;
      {
        const a = hd.get('dung');
        if (a) { a.reset().play(); tron.update(0); chanDung = ngangChan() ?? chanDung; a.stop(); }
      }
      const chanDich = khoangChanDich((c as Partial<HoSoV2>).khoangChan ?? KHOANG_CHAN_MAC_DINH, rMatCa, chanDung);
      nhom.userData.khoangChan = { rMatCa, chanDung, chanDich }; // móc kiểm (tools/thu/dot-nv1.mjs)
      return {
        nhom,
        capNhat(dt, trangThai, ngoi, bayDung = 0, phaClip, tayDung, dangToc) {
          // ⚠️ GỐC RỄ "đầu ngước lên trời / quay ngược ra sau / thân bẻ cong / tay run khi ngồi xe" (tìm ra 13/10/2026, đợt 2 Phase 4):
          // bộ trộn hoạt ảnh của three.js CHỈ ghi lại một thuộc tính khi giá trị hoạt ảnh của nó ĐỔI so với khung trước. Hoạt ảnh `ngoi`
          // gần như đứng yên (cổ, đầu, tay là hằng số) nên các xương đó không được ghi lại - phép ngả lưng / ngửa cổ / IK của khung
          // trước vẫn còn nguyên và khung này lại cộng thêm lên: cổ ngửa thêm 0,05-0,3 rad MỖI KHUNG HÌNH. Sửa: trả mọi xương đã chỉnh
          // tay về giá trị của hoạt ảnh TRƯỚC khi cập nhật bộ trộn - phần chỉnh tay luôn bắt đầu từ cùng một tư thế, không cộng dồn.
          for (const [x, q0] of daChinh) x.quaternion.copy(q0);
          daChinh.length = 0;
          if (trangThai !== dang && hd.has(trangThai)) {
            hd.get(trangThai)!.reset().fadeIn(0.2).play();
            if (dang) hd.get(dang)?.fadeOut(0.2);
            dang = trangThai;
          }
          {
            const a = hd.get(trangThai);
            // Tua: đứng yên ở đúng pha (dưới mốc cuối một chút - hoạt ảnh lặp sẽ quay về khung 0 nếu chạm đúng độ dài).
            if (a) { a.timeScale = phaClip === undefined ? 1 : 0; if (phaClip !== undefined) a.time = Math.min(0.999, Math.max(0, phaClip)) * a.getClip().duration; }
          }
          tron.update(dt);
          // Chớp mắt + thần thái (đợt 4 Phase B2). Xương đầu vào `daChinh` để khung sau trả về tư thế hoạt ảnh trước khi xoay lại.
          dongHoChop += dt;
          if (dongHoChop > lanChop) { const k = (dongHoChop - lanChop) / 0.16; datChop(k < 1 ? Math.sin(k * Math.PI) : 0); if (k >= 1) { dongHoChop = 0; lanChop = 2.5 + Math.random() * 3; } }
          if (xuongDau && (thanThai[0] || thanThai[1]) && !ngoi) {
            daChinh.push([xuongDau, xuongDau.quaternion.clone()]);
            xuongDau.rotateX(-thanThai[0]);
            xuongDau.rotateZ(thanThai[1]);
          }
          // Đầu thu về một điểm ở góc nhìn thứ nhất: đặt lại MỖI khung hình (bộ trộn có thể ghi đè co giãn khi đổi hoạt ảnh).
          if (xuongDau) xuongDau.scale.setScalar(dauAn ? 0.001 : 1);
          if (bayDung > 0 && !ngoi) {
            // Trục của THÂN (nhân vật nhìn -Z, trái là -X): xoay quanh trục trái góc ÂM = đưa ra TRƯỚC, góc DƯƠNG = ra sau.
            nhom.updateMatrixWorld(true);
            nhom.getWorldQuaternion(qThan);
            vTraiThan.set(-1, 0, 0).applyQuaternion(qThan);
            vTruocThan.set(0, 0, -1).applyQuaternion(qThan);
            const [dT, cT] = CHAN.trai;
            const [dP, cP] = CHAN.phai;
            const [vT, kT] = TAY.trai;
            const [vP, kP] = TAY.phai;
            for (const x of [dT, cT, dP, cP, vT, vP, kT, kP]) if (x && !daChinh.some(([y]) => y === x)) daChinh.push([x, x.quaternion.clone()]);
            const k = Math.min(1, bayDung);
            if (dangToc) {
              // H2: dáng theo vận tốc. Dang tay: trái quay DƯƠNG quanh trục trước, phải quay ÂM (đối xứng như bộ góc cũ).
              if (dT) xoayQuanhTruc(dT, vTraiThan, dangToc.duiT * k);
              if (cT) xoayQuanhTruc(cT, vTraiThan, dangToc.goiT * k);
              if (dP) xoayQuanhTruc(dP, vTraiThan, dangToc.duiP * k);
              if (cP) xoayQuanhTruc(cP, vTraiThan, dangToc.goiP * k);
              if (vT) { xoayQuanhTruc(vT, vTruocThan, dangToc.dangT * k); xoayQuanhTruc(vT, vTraiThan, dangToc.vaiT * k); }
              if (vP) { xoayQuanhTruc(vP, vTruocThan, -dangToc.dangP * k); xoayQuanhTruc(vP, vTraiThan, dangToc.vaiP * k); }
              if (kT) xoayQuanhTruc(kT, vTraiThan, dangToc.khuyuT * k);
              if (kP) xoayQuanhTruc(kP, vTraiThan, dangToc.khuyuP * k);
            } else {
              if (dT) xoayQuanhTruc(dT, vTraiThan, -1.25 * k);
              if (cT) xoayQuanhTruc(cT, vTraiThan, 1.55 * k);
              if (dP) xoayQuanhTruc(dP, vTraiThan, 0.1 * k);
              if (cP) xoayQuanhTruc(cP, vTraiThan, 0.18 * k);
              if (vT) xoayQuanhTruc(vT, vTruocThan, 0.32 * k);
              if (vP) xoayQuanhTruc(vP, vTruocThan, -0.32 * k);
            }
          }
          // U5 (23/10/2026): TAY ĐỨNG theo đích IK (hoạt cảnh lắp chong chóng), trộn theo độ bám với tư thế hoạt ảnh; khuỷu chĩa xuống -
          // ra ngoài - hơi ra sau. Xương vào `daChinh` TRƯỚC khi xoay (khung sau trả về tư thế hoạt ảnh - không cộng dồn).
          if (tayDung && !ngoi && (tayDung.bamTrai > 0.001 || tayDung.bamPhai > 0.001)) {
            nhom.updateMatrixWorld(true);
            nhom.getWorldQuaternion(qThan);
            vTraiThan.set(-1, 0, 0).applyQuaternion(qThan);
            vTruocThan.set(0, 0, -1).applyQuaternion(qThan);
            for (const ben of ['trai', 'phai'] as const) {
              const bam = ben === 'trai' ? tayDung.bamTrai : tayDung.bamPhai;
              const [t1, t2, t3] = TAY[ben];
              if (bam <= 0.001 || !t1 || !t2 || !t3) continue;
              for (const x of [t1, t2, t3]) if (!daChinh.some(([y]) => y === x)) daChinh.push([x, x.quaternion.clone()]);
              t3.getWorldPosition(vDich).lerp(tayDung[ben], Math.min(1, bam));
              ikHaiXuong(t1, t2, t3, vDich, cuc.copy(LEN).multiplyScalar(-1).addScaledVector(vTraiThan, (ben === 'trai' ? 1 : -1) * 0.45).addScaledVector(vTruocThan, -0.25));
            }
          }
          // NV1: khoảng cách hai chân - xoay ĐÙI quanh khớp hông cho bàn chân dời ngang `s` (cả gối / bàn chân đi theo, dáng bước giữ).
          if (!ngoi && bayDung <= 0 && dungTrenHaiChan(trangThai)) {
            const d = ngangChan();
            const s = d === null ? 0 : doiMoiChan(d, chanDung, chanDich, rMatCa);
            if (Math.abs(s) > 1e-4) {
              for (const [dui, ban, dau] of [[CHAN.trai[0], CHAN.trai[2], -1], [CHAN.phai[0], CHAN.phai[2], 1]] as const) {
                if (!dui || !ban) continue;
                if (!daChinh.some(([y]) => y === dui)) daChinh.push([dui, dui.quaternion.clone()]);
                dui.getWorldPosition(vHong);
                ban.getWorldPosition(vTu);
                nhom.worldToLocal(vDen.copy(vTu)).x += dau * s;
                nhom.localToWorld(vDen);
                vTu.sub(vHong).normalize();
                vDen.sub(vHong).normalize();
                xoayTheGioi(dui, vTu, vDen);
              }
            }
          }
          if (!ngoi || !chau) return;
          for (const x of [lung, co, ...TAY.trai, ...TAY.phai, ...CHAN.trai, ...CHAN.phai]) if (x) daChinh.push([x, x.quaternion.clone()]);
          // Xương chậu vào yên: dời CẢ nhóm (vị trí nhóm được nơi gọi đặt lại mỗi khung hình nên không cộng dồn).
          // ⚠️ Đo vị trí xương chậu TRƯỚC rồi mới dời: viết gộp `position.add(yen).sub(chau.getWorldPosition())` thì vế đo chạy SAU
          // khi vị trí đã cộng `yen` (getWorldPosition tự cập nhật ma trận) - nhân vật văng về gốc tọa độ của cảnh.
          chau.getWorldPosition(vChau);
          nhom.position.add(ngoi.yen).sub(vChau);
          nhom.updateMatrixWorld(true);
          // Tay lái ngoài tầm với (xe đạp, xe máy: ghi-đông ở xa hơn một cánh tay) thì NGẢ LƯNG về trước tới khi vừa với tới - đúng tư
          // thế người đi xe hai bánh; cổ ngửa lại nửa góc đó để mắt vẫn nhìn đường. Tối đa ~34 độ. Góc ngả LIÊN TỤC (bước nhỏ rồi lùi
          // lại phần thừa) - trước đây ngả từng nấc 0,1 rad nên thân giật khi khoảng cách dao động quanh một nấc.
          const [vaiT, khuyuT, banT] = TAY.trai;
          const vaiP = TAY.phai[0];
          if (ngoi.tay && lung && vaiT && vaiP && khuyuT && banT) {
            const tamVoi = (vaiT.getWorldPosition(vVai).distanceTo(khuyuT.getWorldPosition(vVai2)) + vVai2.distanceTo(banT.getWorldPosition(vDich))) * 0.95 * 0.93;
            vDich.addVectors(ngoi.tay.trai, ngoi.tay.phai).multiplyScalar(0.5);
            // Khoảng cách vai -> tay lái trong mặt phẳng dọc thân xe: hai tay nắm cách nhau theo bề ngang, khoảng đó không rút ngắn được bằng cách ngả.
            const xa = () => { vVai.addVectors(vaiT.getWorldPosition(vVai), vaiP.getWorldPosition(vVai2)).multiplyScalar(0.5).sub(vDich); return Math.hypot(vVai.dot(ngoi.len ?? LEN), vVai.dot(ngoi.truoc)); };
            const BUOC = 0.05;
            let nga = 0;
            let truoc = xa();
            while (truoc > tamVoi && nga < 0.6 - 1e-6) {
              xoayQuanhTruc(lung, ngoi.trai, BUOC);
              nga += BUOC;
              const nay = xa();
              if (nay <= tamVoi) {
                // Vượt quá: lùi lại đúng phần thừa (nội suy tuyến tính trong bước cuối).
                const thua = truoc > nay ? (BUOC * (tamVoi - nay)) / (truoc - nay) : 0;
                xoayQuanhTruc(lung, ngoi.trai, -thua);
                nga -= thua;
                break;
              }
              // Ngả thêm mà vai không lại gần tay lái (tay lái ở cao): thôi, không ngả vô ích.
              if (nay >= truoc - 1e-5) { xoayQuanhTruc(lung, ngoi.trai, -BUOC); nga -= BUOC; break; }
              truoc = nay;
            }
            if (co && nga > 0) xoayQuanhTruc(co, ngoi.trai, -nga * 0.5);
          }
          for (const ben of ['trai', 'phai'] as const) {
            const dau = ben === 'trai' ? 1 : -1;
            const [t1, t2, t3] = TAY[ben];
            // Khuỷu tay chĩa xuống - ra ngoài - hơi lùi sau; đầu gối chĩa lên - ra trước - hơi mở.
            if (ngoi.tay && t1 && t2 && t3) ikHaiXuong(t1, t2, t3, ngoi.tay[ben], cuc.copy(ngoi.len ?? LEN).multiplyScalar(-1).addScaledVector(ngoi.trai, dau * 0.45).addScaledVector(ngoi.truoc, -0.25));
            const [c1, c2, c3] = CHAN[ben];
            if (ngoi.chan && c1 && c2 && c3) ikHaiXuong(c1, c2, c3, ngoi.chan[ben], cuc.copy(ngoi.len ?? LEN).multiplyScalar(0.7).addScaledVector(ngoi.truoc, 1).addScaledVector(ngoi.trai, dau * 0.3));
          }
          // Ngoái đầu: chia cho cổ và đầu (người thật xoay cổ trước), trục là hướng lên của xe.
          const dauX = xuong.get('head');
          if (ngoi.quayDau && dauX) {
            const coX = xuong.get('neck01') ?? xuong.get('neck_01') ?? xuong.get('neck');
            // ⚠️ Đợt 5 P2 - GỐC RỄ "lùi xe thì đầu xoay tròn": xương đầu (và cổ nếu khác `co`) bị xoay MỖI KHUNG nhưng không vào
            // `daChinh` nên không được trả về tư thế hoạt ảnh - góc ngoái cộng dồn 0,6 rad mỗi khung, đầu quay vòng. Cùng lớp lỗi đã sửa
            // 13/10 cho cổ / lưng: mọi xương chỉnh tay PHẢI ghi vào `daChinh` trước khi xoay.
            for (const x of [coX, dauX]) if (x && !daChinh.some(([y]) => y === x)) daChinh.push([x, x.quaternion.clone()]);
            if (coX) xoayQuanhTruc(coX, ngoi.len ?? LEN, -ngoi.quayDau * 0.45);
            xoayQuanhTruc(dauX, ngoi.len ?? LEN, -ngoi.quayDau * (coX ? 0.55 : 1));
          }
        },
        soDo() {
          nhom.updateMatrixWorld(true);
          const o = (ten: string) => xuong.get(ten)?.getWorldPosition(new THREE.Vector3()) ?? null;
          return { vai: o('upperarm_l'), dau: o('head'), chau: o('pelvis'), tayTrai: o('hand_l'), tayPhai: o('hand_r'), chanTrai: o('foot_l'), chanPhai: o('foot_r') };
        },
        viTriDau(ra) {
          if (!xuongDau) return false;
          xuongDau.updateWorldMatrix(true, false);
          ra.setFromMatrixPosition(xuongDau.matrixWorld);
          return true;
        },
        tuThe() {
          nhom.updateMatrixWorld(true);
          const [qd, ql] = [soVoiThan('head'), soVoiThan('spine_03')];
          const [d0, l0] = [nghi.get('head'), nghi.get('spine_03')];
          const [dau, ch, tt, tp] = [xuong.get('head'), xuong.get('pelvis'), xuong.get('hand_l'), xuong.get('hand_r')];
          if (!qd || !ql || !d0 || !l0 || !dau || !ch || !tt || !tp) return null;
          const trong = (o: THREE.Object3D) => nhom.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
          const [pd, pc, pt, pp] = [trong(dau), trong(ch), trong(tt), trong(tp)];
          const doGoc = (a: THREE.Quaternion, b: THREE.Quaternion) => (a.angleTo(b) * 180) / Math.PI;
          // Hệ riêng của nhóm: nhân vật nhìn về -Z, bên trái là -X.
          return { gocDau: doGoc(qd, d0), gocLung: doGoc(ql, l0), dauLech: -(pd.x - pc.x), dauTruoc: -(pd.z - pc.z), dauCao: pd.y - pc.y, tay: [pt.x, pt.y, pt.z, pp.x, pp.y, pp.z] };
        },
        datLuoiDong(ten, co) { if (dong.get(ten) === co) return; dong.set(ten, co); apHien(); },
        anDau(co) { if (dauAn === co) return; dauAn = co; apHien(); },
        doMo(k) { uMoThan.value = Math.max(0, Math.min(1, k)); },
        chiTay(co) { if (chiTayDang === co) return; chiTayDang = co; uChiTay.value = co ? 1 : 0; apHien(); },
        // Giải phóng ĐỦ (đợt 4 Phase R1 - đo được rò 8 texture GPU mỗi lần đổi tóc): mỗi SkinnedMesh nhân bản có Skeleton riêng và
        // renderer tạo cho nó một BONE TEXTURE; chỉ dispose vật liệu thì bone texture còn mãi. Thêm: bỏ bộ nhớ đệm của bộ trộn.
        huy() {
          tron.stopAllAction();
          tron.uncacheRoot(canh);
          canh.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) m.skeleton.dispose(); });
          for (const v of rieng) v.dispose();
        },
      };
    },
  };
};
