/**
 * THỜI TIẾT (Giai đoạn 2-3, mục 7.5; nâng cấp đợt 4 Phase A7): trời quang / NẮNG GẮT / sương mù / mưa.
 *  - Mưa: hạt rơi trong hệ THẾ GIỚI quanh camera; độ cao chạm (mặt đất, mặt đường, mái nhà, mặt nước, người chơi) tính MỘT lần lúc
 *    sinh hạt - không dò tia từng hạt mỗi khung. Chạm thì bắn TIA NƯỚC kiểu theo bề mặt (đường: tia trắng thấp; đất: tia đục; mái /
 *    người: văng tung tóe) + GỢN TRÒN trên mặt nước / vũng. Vũng nước ở chỗ trũng + lề đường hiện dần theo độ ướt.
 *  - Nắng gắt: nắng mạnh, trời trắng gắt, chân trời hơi vàng; giọt mồ hôi rơi từ đầu nhân vật khi phơi nắng lâu.
 * Mức Thấp: ít hạt, không tia / vũng. Áp SAU bầu trời theo giờ mỗi khung hình.
 */
import * as THREE from 'three';
import { KIEU_TIA, MAU_TIA, type BeMat, type VungNuoc } from '../loi/thoi-tiet-loi';

export type ThoiTiet = 'quang' | 'nang-gat' | 'suong-mu' | 'mua';
export const NHAN_THOI_TIET: Record<ThoiTiet, string> = { quang: 'Trời quang', 'nang-gat': 'Nắng gắt', 'suong-mu': 'Sương mù', mua: 'Mưa' };

/** Bề mặt dưới một điểm: độ cao + loại (để chọn kiểu tia). */
export type DoBeMat = (x: number, z: number) => { y: number; loai: BeMat };

export interface LopThoiTiet {
  dat: (t: ThoiTiet) => void;
  /** Gọi mỗi khung hình SAU `bauTroi.dat`. `nguoi` = vị trí + chiều cao người chơi (hạt rơi trúng người thì văng ở đầu / vai). */
  capNhat: (dt: number, may: THREE.Vector3, tamNhin: number, nguoi: { x: number; y: number; z: number; cao: number }, uot: number) => void;
  dang: () => ThoiTiet;
  /** Nước bắn dưới chân / bánh xe (mạnh 0..1 theo tốc độ). */
  ban: (x: number, y: number, z: number, manh: number) => void;
  /** Giọt mồ hôi rơi từ (x, y, z). */
  moHoi: (x: number, y: number, z: number) => void;
  /** Bật / tắt tia nước + vũng (mức đồ họa). */
  chiTiet: (bat: boolean) => void;
}

const SO_HAT = 1500;
const BAN_KINH = 45;
const CAO = 40;
const TOC_ROI = 28;
const SO_TIA_TOI_DA = 260; // số "vụ bắn" cùng lúc
const TIA_MOI_VU = 5;
const SONG_TIA = 0.32; // giây
const SO_GON = 160;
const SO_MO_HOI = 24;

/** Ảnh giọt nước tròn mờ (tâm sáng, mép tan) cho nước văng. */
const anhGiot = (): THREE.Texture => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const b = c.getContext('2d') as CanvasRenderingContext2D;
  const g = b.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  b.fillStyle = g;
  b.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
};

export const taoThoiTiet = (
  canh: THREE.Scene, matTroi: THREE.DirectionalLight, moiTruong: THREE.HemisphereLight, doBeMat: DoBeMat, vungNuoc: VungNuoc[], caoVung: (x: number, z: number) => number,
): LopThoiTiet => {
  let tt: ThoiTiet = 'quang';
  let coChiTiet = true;
  // ---- Hạt mưa (đợt 8 P5, Y19): mỗi hạt MỘT điểm vẽ bằng shader thành VỆT MỀM (tâm sáng, mép mờ dần theo phân bố chuông), gần
  // camera vệt to và nhòe hơn, xa thì nhỏ và nhạt dần - thay cho đoạn thẳng 1 điểm ảnh sắc cứng của bản cũ.
  const vt = new Float32Array(SO_HAT * 3);
  const dich = new Float32Array(SO_HAT); // độ cao chạm
  const loai = new Uint8Array(SO_HAT);
  const DS_BE_MAT: BeMat[] = ['duong', 'dat', 'nuoc', 'mai', 'nguoi'];
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.BufferAttribute(vt, 3));
  const vlMua = new THREE.ShaderMaterial({
    uniforms: { uMau: { value: new THREE.Color(0xc8d6e5) }, uCo: { value: 260 } },
    vertexShader: `uniform float uCo; varying float vXa;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vXa = -mv.z; gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uCo / max(vXa, 0.5), 3.0, 90.0); }`,
    fragmentShader: `uniform vec3 uMau; varying float vXa;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float rong = mix(0.11, 0.035, clamp(vXa / 12.0, 0.0, 1.0));
  float a = exp(-(q.x * q.x) / (rong * rong)) * smoothstep(0.5, 0.15, abs(q.y)) * (0.55 + 0.45 * (0.5 - q.y));
  a *= mix(0.55, 0.12, clamp(vXa / 45.0, 0.0, 1.0)) * smoothstep(0.3, 1.2, vXa);
  if (a < 0.01) discard;
  gl_FragColor = vec4(uMau, a);
  #include <colorspace_fragment>
}`,
    transparent: true, depthWrite: false, fog: false,
  });
  const mua = new THREE.Points(hinh, vlMua);
  mua.frustumCulled = false;
  mua.visible = false;
  canh.add(mua);
  // LO-0130: gieo một hạt có thể dò va chạm vài lần (`doBeMat`) nên mỗi khung chỉ gieo tối đa chừng này hạt; hạt chưa gieo nằm khuất.
  const GIEO_MOI_KHUNG = 120;
  const chuaGieo = new Uint8Array(SO_HAT).fill(1);
  const giauHat = () => { chuaGieo.fill(1); for (let i = 0; i < SO_HAT; i += 1) vt[i * 3 + 1] = -1e5; };
  giauHat();
  const nguoiDang = { x: 0, y: 0, z: 0, cao: 1.6 };
  const gieo = (i: number, cx: number, cy: number, cz: number, caoBatDau: number) => {
    const x = cx + (Math.random() * 2 - 1) * BAN_KINH;
    const z = cz + (Math.random() * 2 - 1) * BAN_KINH;
    let bm = doBeMat(x, z);
    if (Math.hypot(x - nguoiDang.x, z - nguoiDang.z) < 0.3) bm = { y: nguoiDang.y + nguoiDang.cao * (0.8 + Math.random() * 0.2), loai: 'nguoi' };
    dich[i] = bm.y;
    loai[i] = DS_BE_MAT.indexOf(bm.loai);
    const y = Math.max(bm.y + 0.5, cy + caoBatDau);
    vt[i * 3] = x; vt[i * 3 + 1] = y; vt[i * 3 + 2] = z;
  };

  // ---- Gợn tròn trên mặt nước / vũng.
  const gon = new THREE.InstancedMesh(new THREE.RingGeometry(0.8, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dbe7f0', transparent: true, opacity: 0.45, depthWrite: false }), SO_GON);
  gon.frustumCulled = false;
  gon.count = 0;
  canh.add(gon);
  const gonDs = Array.from({ length: SO_GON }, () => ({ song: 0, x: 0, y: 0, z: 0, r: 0 }));
  let gonKe = 0;
  const batGon = (x: number, y: number, z: number, r: number) => { const g = gonDs[gonKe]; gonKe = (gonKe + 1) % SO_GON; Object.assign(g, { song: 0.6, x, y: y + 0.02, z, r }); };

  // ---- Nước văng (đợt 8 P5): mỗi vụ bắn vài GIỌT TRÒN MỀM (ảnh tròn mờ, cộng sáng) bay theo cung đạn đạo rồi tan dần - thay cho
  // các đoạn thẳng sắc của bản cũ.
  const tiaVt = new Float32Array(SO_TIA_TOI_DA * TIA_MOI_VU * 3).fill(-1e5);
  const tiaMau = new Float32Array(SO_TIA_TOI_DA * TIA_MOI_VU * 3);
  const tia = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(tiaVt, 3)).setAttribute('color', new THREE.BufferAttribute(tiaMau, 3)),
    new THREE.PointsMaterial({ vertexColors: true, map: anhGiot(), size: 0.07, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  tia.frustumCulled = false;
  canh.add(tia);
  const vu = Array.from({ length: SO_TIA_TOI_DA }, () => ({ song: 0, x: 0, y: 0, z: 0, cao: 0, xa: 0, so: 0, goc: 0, mau: new THREE.Color() }));
  let vuKe = 0;
  const batVu = (x: number, y: number, z: number, bm: BeMat, heSo = 1) => {
    const v = vu[vuKe];
    vuKe = (vuKe + 1) % SO_TIA_TOI_DA;
    const k = KIEU_TIA[bm];
    Object.assign(v, { song: SONG_TIA, x, y, z, cao: k.cao * heSo, xa: k.xa * heSo, so: Math.min(TIA_MOI_VU, k.so + (heSo > 1.5 ? 1 : 0)), goc: Math.random() * Math.PI * 2 });
    v.mau.set(MAU_TIA[bm]).convertSRGBToLinear();
    if (bm === 'nuoc') batGon(x, y, z, 0.35);
  };

  // ---- Vũng nước: đĩa phẳng bóng, hiện dần theo độ ướt.
  const vatVung = new THREE.MeshStandardMaterial({ color: '#3a4652', roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const vung = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2), vatVung, Math.max(1, vungNuoc.length));
  {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const truc = new THREE.Vector3(0, 1, 0);
    vungNuoc.forEach((v, i) => {
      m.compose(new THREE.Vector3(v.x, caoVung(v.x, v.z) + 0.035, v.z), q.setFromAxisAngle(truc, (i * 1.7) % Math.PI), new THREE.Vector3(v.r, 1, v.r * (0.6 + (i % 4) * 0.12)));
      vung.setMatrixAt(i, m);
    });
    vung.count = vungNuoc.length;
    vung.instanceMatrix.needsUpdate = true;
  }
  vung.visible = false;
  canh.add(vung);

  // ---- Giọt mồ hôi (nắng gắt).
  const mhVt = new Float32Array(SO_MO_HOI * 3).fill(-1e5);
  const mhV = new Float32Array(SO_MO_HOI);
  const mhSong = new Float32Array(SO_MO_HOI);
  const moHoiDiem = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mhVt, 3)), new THREE.PointsMaterial({ color: '#d6ecff', size: 0.035, transparent: true, opacity: 0.9, depthWrite: false }));
  moHoiDiem.frustumCulled = false;
  canh.add(moHoiDiem);
  let mhKe = 0;

  const xam = new THREE.Color('#9aa5ad');
  const vangGat = new THREE.Color('#f3e6c4');
  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  return {
    dang: () => tt,
    dat(t) { tt = t; mua.visible = t === 'mua'; if (t !== 'mua') giauHat(); },
    chiTiet(bat) { coChiTiet = bat; },
    ban(x, y, z, manh) {
      if (!coChiTiet || manh <= 0.02) return;
      const n = manh > 0.6 ? 2 : 1;
      for (let i = 0; i < n; i += 1) batVu(x + (Math.random() - 0.5) * 0.3, y + 0.02, z + (Math.random() - 0.5) * 0.3, 'duong', 1 + manh * 2.2);
    },
    moHoi(x, y, z) {
      mhVt.set([x + (Math.random() - 0.5) * 0.12, y, z + (Math.random() - 0.5) * 0.12], mhKe * 3);
      mhV[mhKe] = 0;
      mhSong[mhKe] = 1.2;
      mhKe = (mhKe + 1) % SO_MO_HOI;
    },
    capNhat(dt, may, tamNhin, nguoi, uot) {
      Object.assign(nguoiDang, nguoi);
      // Vũng nước + tia / gợn / mồ hôi chạy ở MỌI thời tiết (tạnh mưa vẫn còn vũng, tia đang bay vẫn rơi nốt).
      vatVung.opacity = uot * 0.78;
      vung.visible = coChiTiet && uot > 0.03;
      let coTia = false;
      for (let i = 0; i < SO_TIA_TOI_DA; i += 1) {
        const v = vu[i];
        if (v.song <= 0) continue;
        coTia = true;
        v.song -= dt;
        const o = i * TIA_MOI_VU * 3;
        if (v.song <= 0) { for (let j = 0; j < TIA_MOI_VU * 3; j += 3) tiaVt[o + j + 1] = -1e5; continue; }
        const k = 1 - v.song / SONG_TIA; // 0 -> 1
        for (let j = 0; j < TIA_MOI_VU; j += 1) {
          const p = o + j * 3;
          if (j >= v.so) { tiaVt[p + 1] = -1e5; continue; }
          const g = v.goc + (j / v.so) * Math.PI * 2;
          const r = v.xa * k;
          const yv = v.cao * 4 * k * (1 - k); // cung đạn đạo
          tiaVt[p] = v.x + Math.cos(g) * r; tiaVt[p + 1] = v.y + yv; tiaVt[p + 2] = v.z + Math.sin(g) * r;
          // Cộng sáng: màu tối dần = giọt tan dần (không cần độ mờ riêng từng điểm).
          const m = (1 - k) * 0.55;
          tiaMau[p] = v.mau.r * m; tiaMau[p + 1] = v.mau.g * m; tiaMau[p + 2] = v.mau.b * m;
        }
      }
      if (coTia) { tia.geometry.attributes.position.needsUpdate = true; tia.geometry.attributes.color.needsUpdate = true; }
      let n = 0;
      for (const g of gonDs) {
        if (g.song <= 0) continue;
        g.song -= dt;
        const r = g.r * (1 + (0.6 - g.song) * 3);
        m4.compose(v3.set(g.x, g.y, g.z), q4, s3.set(r, 1, r));
        gon.setMatrixAt(n, m4);
        n += 1;
      }
      gon.count = n;
      if (n) gon.instanceMatrix.needsUpdate = true;
      let coMh = false;
      for (let i = 0; i < SO_MO_HOI; i += 1) {
        if (mhSong[i] <= 0) continue;
        coMh = true;
        mhSong[i] -= dt;
        mhV[i] += 9.8 * dt;
        mhVt[i * 3 + 1] -= mhV[i] * dt;
        if (mhSong[i] <= 0) mhVt[i * 3 + 1] = -1e5;
      }
      if (coMh) moHoiDiem.geometry.attributes.position.needsUpdate = true;

      if (!(canh.fog instanceof THREE.Fog) || tt === 'quang') return;
      if (tt === 'nang-gat') {
        // Nắng gắt: mặt trời mạnh hơn 40%, trời trắng gắt, chân trời ngả vàng hơi nóng.
        matTroi.intensity *= 1.4;
        moiTruong.intensity *= 1.12;
        canh.fog.color.lerp(vangGat, 0.18);
        if (canh.background instanceof THREE.Color) canh.background.lerp(vangGat, 0.12);
        return;
      }
      const dam = tt === 'suong-mu' ? 0.75 : 0.45;
      canh.fog.near = 8;
      canh.fog.far = Math.min(tamNhin, tt === 'suong-mu' ? 420 : 1600);
      canh.fog.color.lerp(xam, dam);
      if (canh.background instanceof THREE.Color) canh.background.lerp(xam, dam);
      matTroi.intensity *= tt === 'mua' ? 0.45 : 0.6;
      moiTruong.intensity *= tt === 'mua' ? 0.75 : 0.85;
      if (tt !== 'mua') return;
      let conGieo = GIEO_MOI_KHUNG;
      const soHat = coChiTiet ? SO_HAT : SO_HAT / 3;
      for (let i = 0; i < SO_HAT; i += 1) {
        const o = i * 3;
        if (i >= soHat) { vt[o + 1] = -1e5; chuaGieo[i] = 1; continue; }
        if (chuaGieo[i]) {
          if (conGieo > 0) { conGieo -= 1; chuaGieo[i] = 0; gieo(i, may.x, may.y, may.z, Math.random() * CAO - 10); }
          continue;
        }
        // Ra khỏi vùng quanh camera (người chơi đi xa) -> gieo lại phía trên.
        if (Math.abs(vt[o] - may.x) > BAN_KINH * 1.2 || Math.abs(vt[o + 2] - may.z) > BAN_KINH * 1.2) { vt[o + 1] = -1e5; chuaGieo[i] = 1; continue; }
        const y = vt[o + 1] - TOC_ROI * dt;
        if (y <= dich[i]) {
          // Chạm: chỉ bắn tia cho hạt GẦN camera (xa quá không thấy, đỡ tốn).
          if (coChiTiet && Math.abs(vt[o] - may.x) < 22 && Math.abs(vt[o + 2] - may.z) < 22) batVu(vt[o], dich[i] + 0.01, vt[o + 2], DS_BE_MAT[loai[i]]);
          if (conGieo > 0) { conGieo -= 1; gieo(i, may.x, may.y, may.z, 18 + Math.random() * CAO * 0.6); } else { vt[o + 1] = -1e5; chuaGieo[i] = 1; }
          continue;
        }
        vt[o + 1] = y;
        vt[o] += 0.12 * dt; // gió xiên nhẹ
      }
      hinh.attributes.position.needsUpdate = true;
    },
  };
};
