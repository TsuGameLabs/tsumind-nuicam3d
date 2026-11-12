/**
 * ĐÈN XE (đợt 3 ngày 14/10/2026, Phase 2): mọi xe có người lái bật đèn từ 18:00 tới 06:00 (`laGioBatDenXe`). Mô hình xe hiện chưa
 * có lưới đèn riêng (xe dáng mới ở Phase 6 sẽ có) nên đèn được GẮN THÊM theo hộp bao của xe: hai đèn pha trắng ấm ở mũi (xe hai
 * bánh: một đèn), hai đèn hậu đỏ ở đuôi, quầng sáng cộng màu khi bật. Riêng xe của NGƯỜI CHƠI có thêm một đèn chiếu (SpotLight)
 * soi mặt đường phía trước - MỘT đèn thật cho cả cảnh (`taoDenChieu`), luôn nằm trong cảnh và chỉ đổi cường độ: thêm / bớt đèn
 * làm three.js biên dịch lại mọi shader (giật hình lúc lên xe).
 * Hướng mũi xe là -Z, gốc ở mặt đất (quy ước của `mo-hinh-xe.ts` / `nhan-vat.ts`).
 */
import { DEN_CHIEU, TI_LE_DEN_HAU, TI_LE_DEN_PHA } from '../loi/anh-sang';
import * as THREE from 'three';

export interface DenXe { dat: (bat: boolean, phanh?: boolean) => void; /** AS1 (b): độ chói 0..1 theo góc nhìn + đang bật pha. */ choi: (muc: number, phaXa: boolean) => void; /** Giữa mũi xe, hệ riêng của xe - chỗ đặt đèn chiếu. */ mui: THREE.Vector3 }

const anhQuang = (() => {
  let tx: THREE.Texture | null = null;
  return () => {
    if (tx) return tx;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const b = c.getContext('2d') as CanvasRenderingContext2D;
    const g = b.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    b.fillStyle = g;
    b.fillRect(0, 0, 64, 64);
    tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  };
})();

const HINH_DEN = new THREE.CircleGeometry(1, 16);
const VL = {
  phaBat: new THREE.MeshBasicMaterial({ color: '#fff4d6', toneMapped: false }),
  phaTat: new THREE.MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.2, metalness: 0.3 }),
  hauBat: new THREE.MeshBasicMaterial({ color: '#ff2a1a', toneMapped: false }),
  hauTat: new THREE.MeshStandardMaterial({ color: '#7a1410', roughness: 0.3 }),
  // Đèn PHANH (đợt 4 Phase A5): đỏ chói hơn đèn hậu thường, sáng cả ban ngày.
  hauPhanh: new THREE.MeshBasicMaterial({ color: '#ff5a4a', toneMapped: false }),
};
const quang = (mau: string, co: number): THREE.Sprite => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: anhQuang(), color: mau, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  s.scale.setScalar(co);
  s.visible = false;
  return s;
};

/**
 * Hộp bao của xe trong hệ RIÊNG của xe (xe chưa đặt vị trí thì hệ riêng trùng thế giới). Đèn đặt ở 45% chiều cao (ô tô) hoặc
 * 60% (hai bánh), sát mặt trước / sau thêm 1 cm cho khỏi chập hình với thân xe.
 */
export const viTriDen = (hop: { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } }, haiBanh: boolean) => {
  const rong = hop.max.x - hop.min.x;
  const cao = hop.max.y - hop.min.y;
  const cx = (hop.min.x + hop.max.x) / 2;
  // AS1 (b): ô tô hạ đèn pha xuống 0,3 chiều cao - đèn thật nằm thấp sát gầm, dưới nắp ca-pô (trước đây 0,42 trông như đèn xe tải).
  const yPha = hop.min.y + cao * (haiBanh ? TI_LE_DEN_PHA.haiBanh : TI_LE_DEN_PHA.oTo);
  const yHau = hop.min.y + cao * (haiBanh ? TI_LE_DEN_HAU.haiBanh : TI_LE_DEN_HAU.oTo);
  const xs = haiBanh ? [cx] : [cx - rong * 0.34, cx + rong * 0.34];
  return {
    pha: xs.map((x) => ({ x, y: yPha, z: hop.min.z - 0.01 })),
    hau: xs.map((x) => ({ x, y: yHau, z: hop.max.z + 0.01 })),
    banKinh: haiBanh ? 0.065 : 0.09,
  };
};

export const ganDenXe = (xe: THREE.Object3D, haiBanh: boolean): DenXe => {
  xe.updateMatrixWorld(true);
  const hop = new THREE.Box3().setFromObject(xe);
  hop.applyMatrix4(new THREE.Matrix4().copy(xe.matrixWorld).invert());
  const vt = viTriDen(hop, haiBanh);
  const nhom = new THREE.Group();
  nhom.name = 'den-xe';
  const pha: THREE.Mesh[] = [];
  const hau: THREE.Mesh[] = [];
  const quangs: THREE.Sprite[] = [];
  for (const [ds, mang, mau, quay] of [[vt.pha, pha, '#ffe9b8', Math.PI], [vt.hau, hau, '#ff3020', 0]] as const) {
    for (const p of ds) {
      const m = new THREE.Mesh(HINH_DEN, mang === pha ? VL.phaTat : VL.hauTat);
      m.scale.setScalar(vt.banKinh);
      m.position.set(p.x, p.y, p.z);
      m.rotation.y = quay;
      nhom.add(m);
      (mang as THREE.Mesh[]).push(m);
      const q = quang(mau, mang === pha ? 0.9 : 0.45);
      q.position.set(p.x, p.y, p.z + (mang === pha ? -0.05 : 0.05));
      nhom.add(q);
      quangs.push(q);
    }
  }
  xe.add(nhom);
  let dang = '';
  let choiDang = -1;
  let quangPhaBat = false;
  const quangHau = quangs.slice(pha.length);
  const quangPha = quangs.slice(0, pha.length);
  return {
    dat(bat, phanh = false) {
      const khoa = `${bat}|${phanh}`;
      if (khoa === dang) return;
      dang = khoa;
      for (const m of pha) m.material = bat ? VL.phaBat : VL.phaTat;
      for (const m of hau) m.material = phanh ? VL.hauPhanh : bat ? VL.hauBat : VL.hauTat;
      quangPhaBat = bat;
      // `dat` đặt lại `visible` nên phải cho `choi` tính lại ở khung sau, không thì chói kẹt ở trạng thái cũ.
      choiDang = -1;
      for (const q of quangPha) q.visible = bat;
      for (const q of quangHau) { q.visible = bat || phanh; q.scale.setScalar(phanh ? 0.95 : 0.45); }
    },
    /**
     * AS1 (b) (c): độ CHÓI của đèn pha theo GÓC NHÌN (`loi/anh-sang.ts doChoi`) - nhìn thẳng vào đèn mới lóa, đứng chéo thì không;
     * pha lóa hơn cos. `0` tắt hẳn (ngôi thứ nhất trên CHÍNH xe này: không tự lóa vào mắt mình).
     */
    choi(muc: number, phaXa: boolean) {
      if (muc === choiDang) return;
      choiDang = muc;
      for (const q of quangPha) {
        q.visible = muc > 0.001 && quangPhaBat;
        q.scale.setScalar((phaXa ? 1.15 : 0.9) * (0.45 + 0.9 * muc));
        (q.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.25 + muc);
      }
    },
    mui: new THREE.Vector3((hop.min.x + hop.max.x) / 2, vt.pha[0].y, vt.pha[0].z),
  };
};

/**
 * Đèn chiếu duy nhất của cảnh: soi trước mũi xe người chơi. Gọi `dat` mỗi khung (null = tắt). Đợt 4 Phase A5: cos / pha đổi tầm,
 * góc, cường độ; `bong` = đèn ĐỔ BÓNG (mức Vừa / Cao): vật cản trước đèn tạo vùng tối dài ngắn theo khoảng cách. `castShadow` đặt
 * MỘT lần lúc tạo (bật / tắt giữa chừng làm three.js biên dịch lại mọi shader).
 */
export const taoDenChieu = (canh: THREE.Scene, bong = false) => {
  const den = new THREE.SpotLight('#fff1d0', 0, 48, 0.5, 0.5, 1.3);
  den.castShadow = bong;
  if (bong) {
    den.shadow.mapSize.set(1024, 1024);
    den.shadow.camera.near = 0.5;
    den.shadow.camera.far = 120;
    den.shadow.bias = -0.0004;
    den.shadow.normalBias = 0.02;
  }
  canh.add(den, den.target);
  const v = new THREE.Vector3();
  return {
    den,
    dat(xe: THREE.Object3D | null, mui: THREE.Vector3 | null, ts: { cuongDo: number; tam: number; goc: number; nhinXa: number; chuc: number } = DEN_CHIEU.cos) {
      if (!xe || !mui) { den.intensity = 0; return; }
      den.intensity = ts.cuongDo;
      den.distance = ts.tam;
      den.angle = ts.goc;
      // Mép chùm mềm hơn khi chùm rộng (pha) - vệt sáng không có viền cứng.
      den.penumbra = ts.goc > 0.55 ? 0.65 : 0.5;
      den.position.copy(xe.localToWorld(v.copy(mui)));
      // AS1 (b): cos CHÚC XUỐNG mặt đường (đích thấp hơn đèn `chuc` m ở cuối tầm nhìn); pha chúc ít hơn nên soi xa.
      den.target.position.copy(xe.localToWorld(v.set(mui.x, mui.y - ts.chuc, mui.z - ts.nhinXa)));
    },
  };
};
