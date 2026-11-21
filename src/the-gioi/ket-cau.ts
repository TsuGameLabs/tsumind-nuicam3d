/**
 * LỚP KẾT CẤU của TRÒ CHƠI (ST5g, 21/11/2026) - NẠP TRỄ, chỉ khi gói thế giới có thao tác `nen-mong` / `cau-thang` / `co-rai`.
 *
 * Hình học dùng ĐÚNG lõi thuần của ST5 (`loi/nen-mong.ts`, `loi/cau-thang.ts`, `loi/co-rai.ts`) - cùng một nguồn với bản xem
 * trước của studio, nên studio thấy sao thì trò chơi ra vậy. Thứ tự dựng y như studio: NỀN MÓNG trước (sàn phẳng trên điểm đất
 * cao nhất), CẦU THANG đặt lên sàn nền qua `caoCoNenMong`, rồi CỎ RẢI né mọi thứ đã có.
 *
 * Trò chơi thêm bốn thứ studio không có:
 *   - VA CHẠM: tam giác sàn liền (`soTgSan`) thành lưới Rapier; mỗi bậc / chiếu nghỉ / ô đệm góc / thanh lan can / cột chống
 *     thành hộp tĩnh (`hopVatLy` của `loi/ket-cau-goi.ts`). Bậc cao <= `BAC_DI_DUOC` nên nhân vật tự bước lên.
 *   - MẶT ĐI: `caoSan` (= `caoCoNenMong`) đưa sàn nền móng vào `caoMat` của trò chơi - xe lấy cao độ bốn điểm tiếp đất từ đó.
 *   - GIÓ LẮC NGỌN: vật liệu cỏ đi qua `ganGio` (lau sậy lắc mạnh hơn cỏ thấp) - cùng bộ chèn shader với lúa, tán cây, thảm cỏ sinh.
 *   - Ô CẤM THEO VẬT LÝ: cỏ lọc theo HÌNH (như studio) + ô cấm rẻ của trò chơi, rồi dò `vl.camTai` cho điểm còn sót, nên cỏ không
 *     mọc trong mô hình studio đặt / nhà mà hình vẽ không biết. Cỏ dựng SAU khi có thế giới vật lý (`dungCo`) - cỏ không có va
 *     chạm nên không cần có ngay khung đầu.
 *
 * Bản ghi SAI trong gói bị bỏ ở đây (`locNenMong` / `locCauThang` / `locCoRai`) mà không làm hỏng cả gói.
 */
import * as THREE from 'three';
import { BAC_DI_DUOC, boTriThang, luoiCauThang } from '../loi/cau-thang';
import { CAO_CO, MAU_CO, MAU_HOA, gopCoTheoO, taoCamTai, type KieuCo } from '../loi/co-rai';
import {
  camTaiGop, conBuiCo, docTai, hopVatLy, locCauThang, locCoRai, locNenMong, vatCanCoGoi,
  type CauThangId, type CoRaiId, type HopVl, type NenMongId,
} from '../loi/ket-cau-goi';
import { caoCoNenMong, luoiNenMong } from '../loi/nen-mong';
import type { RanhGioi } from '../loi/ranh-gioi';
import { khoaO } from '../loi/the-gioi-patch';
import { ganGio } from './gio-nuoc';

type Diem = [number, number];

/** Màu sRGB của lõi -> tuyến tính của three.js. */
const doiMau = (mau: readonly number[]): Float32Array => {
  const ra = new Float32Array(mau.length);
  const cl = new THREE.Color();
  for (let i = 0; i < mau.length; i += 3) {
    cl.setRGB(mau[i], mau[i + 1], mau[i + 2], THREE.SRGBColorSpace);
    ra[i] = cl.r; ra[i + 1] = cl.g; ra[i + 2] = cl.b;
  }
  return ra;
};

const luoiTuLoi = (vt: readonly number[], mau: readonly number[], vl: THREE.Material, ten: string): THREE.Mesh => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vt, 3));
  g.setAttribute('color', new THREE.BufferAttribute(doiMau(mau), 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, vl);
  m.name = ten;
  return m;
};

export interface SoKetCau {
  /** Số bản ghi của gói / số đã dựng từng loại. */
  nm: number; ct: number; co: number;
  nenMong: number; cauThang: number;
  tgSan: number; hopBac: number; hopLanCan: number; cotNm: number;
  coO: number; buiCo: number; doVatLy: number;
  /** Cao độ cuối thang lệch mặt đất xa nhất (m) - đoạn quá dốc thì studio phải sửa. */
  lechXa: number;
  /** Bậc cao nhất của gói (m) - trên `BAC_DI_DUOC` thì nhân vật không tự bước lên. */
  bacCao: number;
}

export interface LopKetCau {
  nhom: THREE.Group;
  /** Lưới tam giác SÀN nền móng (tọa độ thế giới) cho Rapier - `null` khi không có nền móng nào. */
  vc: THREE.BufferGeometry | null;
  /** Hộp tĩnh: bậc / chiếu nghỉ / ô đệm / lan can / cột chống. */
  hop: HopVl[];
  /** Mặt đi có tính sàn nền móng (trò chơi gán vào `caoMat`). */
  caoSan: (x: number, z: number) => number;
  /** Vật liệu khối (trò chơi đưa vào danh sách "ướt khi mưa"). */
  vatLieu: THREE.MeshStandardMaterial[];
  /**
   * Dựng CỎ RẢI. Gọi MỘT lần, sau khi có thế giới vật lý.
   *   - `camRe` = ô cấm RẺ của trò chơi (lòng đường, sát nhà, khuôn viên, cột / thùng ven đường, nước) - hỏi bao nhiêu cũng được;
   *   - `camDat` = dò VẬT LÝ `(x, z) => vl.camTai(x, z, caoMat(x, z))` - có ngân sách `NGAN_SACH_DO`; `null` khi `?va=0` / bản đồ.
   */
  dungCo: (camRe: ((x: number, z: number) => boolean) | null, camDat: ((x: number, z: number) => boolean) | null) => { coO: number; buiCo: number; doVatLy: number };
  so: () => SoKetCau;
}

/** Gói thế giới, phần kết cấu + những hình mà cỏ phải né. */
export interface GoiKetCau {
  nenMong: readonly NenMongId[];
  cauThang: readonly CauThangId[];
  coRai: readonly CoRaiId[];
  matBang: ReadonlyArray<{ vong: Diem[] }>;
  haTang: ReadonlyArray<{ diem: Diem[]; rong?: number }>;
}

/**
 * Dựng nền móng + cầu thang (ngay, có va chạm) và chuẩn bị cỏ rải (dựng sau khi có vật lý).
 * `cao` = mặt đi SẴN CÓ (địa hình + mặt đường + mặt bằng của ST4g); `caoDat` = mặt để cỏ bám (không gồm nền móng / mặt bằng).
 */
export const dungLopKetCau = (
  goi: GoiKetCau,
  ranh: RanhGioi | null,
  cao: (x: number, z: number) => number,
  caoDat: (x: number, z: number) => number,
): LopKetCau => {
  const dsNm = locNenMong(goi.nenMong, ranh);
  const dsCt = locCauThang(goi.cauThang, ranh);
  const dsCo = locCoRai(goi.coRai, ranh);

  const nhom = new THREE.Group();
  nhom.name = 'ket-cau';
  const nhomCo = new THREE.Group();
  nhomCo.name = 'co-rai';

  // Một vật liệu cho cả nền móng + cầu thang: màu nằm ở màu đỉnh của lõi nên mỗi lưới vẫn chỉ một lượt vẽ.
  const vlKhoi = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
  vlKhoi.name = 'ket-cau:khoi';

  const hop: HopVl[] = [];
  const vcVt: number[] = [];
  let tgSan = 0; let cotNm = 0; let soNm = 0;
  for (const m of dsNm) {
    const l = luoiNenMong(m, cao);
    if (!l.vt.length) continue;
    const o = luoiTuLoi(l.vt, l.mau, vlKhoi, `nen-mong:${m.id}`);
    o.userData.idNm = m.id;
    nhom.add(o);
    soNm += 1;
    // Va chạm: tam giác SÀN liền (đứng đầu `vt`) + hộp cột chống.
    for (let i = 0; i < l.soTgSan * 9; i += 1) vcVt.push(l.vt[i]);
    tgSan += l.soTgSan;
    cotNm += l.hop.length;
    for (const h of hopVatLy(l.hop)) hop.push(h);
  }

  // Cầu thang đặt LÊN sàn nền móng (cùng cách studio xem trước).
  const caoSan = caoCoNenMong(dsNm, cao);
  let soCt = 0; let hopBac = 0; let hopLanCan = 0; let lechXa = 0; let bacCao = 0;
  for (const t of dsCt) {
    const l = luoiCauThang(t, caoSan);
    if (!l.vt.length) continue;
    const o = luoiTuLoi(l.vt, l.mau, vlKhoi, `cau-thang:${t.id}`);
    o.userData.idCt = t.id;
    nhom.add(o);
    soCt += 1;
    for (const h of hopVatLy(l.hop)) { hop.push(h); hopBac += 1; }
    for (const h of hopVatLy(l.hopLanCan)) { hop.push(h); hopLanCan += 1; }
    lechXa = Math.max(lechXa, Math.abs(boTriThang(t, caoSan).lech));
    for (const d of t.doan) bacCao = Math.max(bacCao, d.caoBac);
  }
  nhom.add(nhomCo);

  let vc: THREE.BufferGeometry | null = null;
  if (vcVt.length) {
    vc = new THREE.BufferGeometry();
    vc.setAttribute('position', new THREE.Float32BufferAttribute(vcVt, 3));
  }

  // ---- CỎ RẢI: hình cỏ dùng chung, một vật liệu mỗi dạng (gió lắc mạnh dần theo dạng cỏ).
  const hinhCo = new THREE.ConeGeometry(0.13, 1, 5).translate(0, 0.5, 0);
  const DEO: Record<KieuCo, number> = { co: 1, 'co-hoa': 1.1, 'co-cao': 1.9 };
  const vlCo = new Map<KieuCo, THREE.Material>();
  const vlCoCua = (k: KieuCo): THREE.Material => {
    let m = vlCo.get(k);
    if (m) return m;
    m = ganGio(new THREE.MeshLambertMaterial({ color: 0xffffff }), 1, DEO[k]);
    m.name = `co-rai:${k}`;
    vlCo.set(k, m);
    return m;
  };

  let daCo = false;
  let coO = 0; let buiCo = 0; let doVatLy = 0;
  const dungCo: LopKetCau['dungCo'] = (camRe, camDat) => {
    if (daCo || !dsCo.length) return { coO, buiCo, doVatLy };
    daCo = true;
    // Ô cấm: HÌNH của studio + ô cấm rẻ của trò chơi trước, rồi mới dò VẬT LÝ cho điểm còn sót (ngân sách `NGAN_SACH_DO`).
    const theoHinh = taoCamTai(vatCanCoGoi({
      matBang: goi.matBang.map((m) => m.vong),
      nenMong: dsNm.map((m) => m.vong),
      cauThang: dsCt.map((t) => ({ diem: t.diem, rong: t.rong })),
      haTang: goi.haTang.map((t) => ({ diem: t.diem, rong: t.rong })),
    }));
    const gop = camTaiGop((x, z) => theoHinh(x, z) || (camRe ? camRe(x, z) : false), camDat);
    const doc = (x: number, z: number) => docTai(caoDat, x, z);
    const mt = new THREE.Matrix4(); const q = new THREE.Quaternion(); const truc = new THREE.Vector3(0, 1, 0);
    const vt = new THREE.Vector3(); const tl = new THREE.Vector3(); const cl = new THREE.Color();
    for (const [o, ds] of gopCoTheoO(dsCo, gop.cam, khoaO, doc)) {
      const con = conBuiCo(buiCo);
      if (!con) break;
      const kieu = (o.split('|')[1] ?? 'co') as KieuCo;
      const n = Math.min(ds.length, con);
      const m = new THREE.InstancedMesh(hinhCo, vlCoCua(kieu), n);
      m.name = `co-rai:${o}`;
      for (let i = 0; i < n; i += 1) {
        const b = ds[i];
        q.setFromAxisAngle(truc, b.xoay);
        m.setMatrixAt(i, mt.compose(vt.set(b.x, caoDat(b.x, b.z) - 0.03, b.z), q, tl.set(b.tiLe, CAO_CO[kieu] * b.tiLe, b.tiLe)));
        const c = b.hoa ? MAU_HOA[b.hoa - 1] : MAU_CO[kieu];
        const k = 0.85 + (b.tiLe - 0.7) * 0.5;
        m.setColorAt(i, cl.setRGB(c[0] * k, c[1] * k, c[2] * k, THREE.SRGBColorSpace));
      }
      m.computeBoundingSphere();
      nhomCo.add(m);
      coO += 1;
      buiCo += n;
    }
    doVatLy = gop.dam().do;
    return { coO, buiCo, doVatLy };
  };

  return {
    nhom, vc, hop, caoSan,
    vatLieu: [vlKhoi],
    dungCo,
    so: () => ({
      nm: dsNm.length, ct: dsCt.length, co: dsCo.length,
      nenMong: soNm, cauThang: soCt, tgSan, hopBac, hopLanCan, cotNm, coO, buiCo, doVatLy,
      lechXa: Math.round(lechXa * 100) / 100, bacCao,
    }),
  };
};

export { BAC_DI_DUOC };
