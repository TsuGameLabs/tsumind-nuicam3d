/**
 * NGƯỜI QUA LẠI (NPC; Giai đoạn 3 mục 8.6, làm lại đợt 13/10/2026 Phase 5): người tự động lang thang quanh các địa danh, gặp nhau
 * thì dừng chào / trò chuyện, thấy xe người chơi lao tới thì giật mình rồi bước vội tránh (`loi/dam-dong.ts`). Không vật lý: bám
 * độ cao địa hình, chỉ cập nhật người trong tầm 180 m quanh người chơi.
 *
 * HAI MỨC CHI TIẾT cho mỗi người: hình khối (rẻ, dựng lần đầu vào tầm) và mô hình thật có khung xương (~11 nghìn tam giác) - chỉ
 * `soThat` người GẦN NHẤT được đổi sang mô hình thật, ra xa thì trả lại hình khối. Cùng một cấu hình (trang phục, màu) cho cả hai
 * mức nên lúc đổi không thành người khác.
 */
import * as THREE from 'three';
import { yBamMat } from '../loi/bam-mat';
import { bam } from '../loi/cay';
import { SO_NGUOI_THEO_LOAI, TAM_THAT, buocNguoi, xuLyGapNhau, type NguoiChoi, type NguoiTuDong } from '../loi/dam-dong';
import type { VatCan } from '../loi/giao-thong';
import type { CauHinhNhanVat } from '../loi/nhan-vat';
import { hoSoNpc } from '../loi/nhan-vat-npc';
import { buocGoiNhau, goiNhau, tachNhau, tuHop, type NguoiDoiSong } from '../loi/doi-song';
import type { TrangThaiNv } from '../loi/nhan-vat-that';
import type { Poi } from '../loi/poi';
import { dungNhanVat, type NhanVat } from './nhan-vat';
import { timChoTrong } from '../loi/cho-tha';

/** Nhân vật thật (có khung xương) nếu bản đồ nạp được. */
export interface HinhThat { nhom: THREE.Group; capNhat: (dt: number, trangThai: TrangThaiNv) => void; huy: () => void }

interface Nguoi extends NguoiDoiSong { daDat?: boolean; y?: number; cauHinh: CauHinhNhanVat; goc: THREE.Group; khoi: NhanVat | null; that: HinhThat | null; pha: number; kc: number; huongVe?: number }

export interface LopNguoi {
  nhom: THREE.Group;
  soNguoi: number;
  /** `toiDa` / `soThat`: ngân sách theo mức đồ họa (`NGAN_SACH_NGUOI`). `nc` = người chơi (null khi đang tham quan tự động). */
  capNhat: (
    dt: number, tam: THREE.Vector3, caoTai: (x: number, z: number) => number, trongNuoc: (x: number, z: number, tuX?: number, tuZ?: number) => boolean,
    nc: NguoiChoi | null, toiDa: number, soThat: number,
    /** Đợt 9 Q3: mặt trên cùng dưới độ cao `y` (Rapier) - bám bậc / sân / mô hình thay cho chỉ mặt đường. */
    matDuoi?: (x: number, z: number, y: number) => number,
  ) => void;
  /** Người đang hoạt động (trong tầm) dưới dạng vật cản cho xe. */
  vatCan: () => VatCan[];
  /** Số đo cho phép thử: đang hiện bao nhiêu người, bao nhiêu mô hình thật, trạng thái từng người gần. */
  soDo: () => { hien: number; that: number; trangThai: string[]; giatMinh: number; gapNhau: number; gan: Array<{ x: number; z: number; trangThai: string; that: boolean; nghi: number }> };
}

/** Người ở xa hơn ngần này mét không được cập nhật / vẽ (ở 180 m một người cao chưa tới 10 điểm ảnh). */
const TAM_HOAT_DONG = 180;

export const dungNguoiQuaLai = (poi: Poi[], moiDiem = 6, toiDa = 110, taoThat?: (c: CauHinhNhanVat) => HinhThat | null): LopNguoi => {
  const nhom = new THREE.Group();
  nhom.name = 'nguoi-qua-lai';
  const ds: Nguoi[] = [];
  // Xếp XEN KẼ theo địa danh (người thứ nhất của mọi điểm, rồi người thứ hai...) để khi ngân sách thấp mọi điểm vẫn có người.
  // Chỗ đông người thật thì nhiều người hơn: chợ, trụ sở, trường học; đỉnh núi chỉ một người.
  for (let k = 0; k < moiDiem; k += 1) {
    poi.forEach((p, i) => {
      if (ds.length >= toiDa || k >= (SO_NGUOI_THEO_LOAI[p.loai] ?? 2)) return;
      const h = (n: number) => bam(i, k, n);
      // Đợt 4 Phase B5: hồ sơ v2 từ seed (áo / quần / giày, hoa văn, biểu cảm, khuôn mặt, đủ kiểu tóc theo giới).
      const cauHinh = hoSoNpc(i, k);
      const goc = new THREE.Group();
      goc.visible = false;
      goc.position.set(p.x + (h(9) - 0.5) * 30, p.cao, p.z + (h(10) - 0.5) * 30);
      nhom.add(goc);
      ds.push({
        cauHinh, goc, khoi: null, that: null, pha: h(13) * 6, kc: Infinity,
        x: goc.position.x, z: goc.position.z, nhaX: p.x, nhaZ: p.z, huong: h(11) * Math.PI * 2, trangThai: 'di', con: 1 + h(12) * 4, nghi: h(14) * 10,
      });
    });
  }
  let ganDay: Nguoi[] = [];
  let demGiat = 0;
  let demGap = 0;
  const boThat = (n: Nguoi) => {
    if (!n.that) return;
    n.goc.remove(n.that.nhom);
    n.that.huy();
    n.that = null;
  };
  return {
    nhom,
    soNguoi: ds.length,
    capNhat(dt, tam, caoTai, trongNuoc, nc, nganSach, soThat, matDuoi) {
      ganDay = [];
      ds.forEach((n, i) => {
        n.kc = Math.hypot(n.x - tam.x, n.z - tam.z);
        const hd = i < nganSach && n.kc < TAM_HOAT_DONG;
        n.goc.visible = hd;
        if (hd) ganDay.push(n); else { boThat(n); n.y = undefined; }
        // Đợt 8 P3 (Y18): lần đầu vào tầm mà chỗ sinh (rải quanh cột mốc - hay nằm giữa nhà) là chỗ cấm thì dời ra chỗ trống gần nhất;
        // bản cũ cho người "thoát ra" bằng cách đi xuyên tường.
        if (hd && !n.daDat) { n.daDat = true; if (trongNuoc(n.x, n.z)) [n.x, n.z] = timChoTrong(n.x, n.z, (a, b) => trongNuoc(a, b), undefined, 1.5, 45); }
      });
      demGap += xuLyGapNhau(ganDay, Math.random);
      // Đợt 3 Phase 10: tụ họp thành vòng, gọi nhau từ xa rồi rảo bước tới, không xuyên nhau / xuyên người chơi.
      demGap += tuHop(ganDay, Math.random) + goiNhau(ganDay, Math.random);
      const diDuoc = (x: number, z: number, tx?: number, tz?: number) => !trongNuoc(x, z, tx, tz);
      buocGoiNhau(ganDay, dt, Math.random, diDuoc);
      tachNhau(ganDay, nc ? [{ x: nc.x, z: nc.z, r: nc.laiXe ? 1.2 : 0.4 }] : [], diDuoc);
      // Mô hình thật cho `soThat` người gần nhất; mỗi khung hình dựng tối đa MỘT cái mới (nhân bản khung xương tốn vài mili giây).
      ganDay.sort((a, b) => a.kc - b.kc);
      let daDung = false;
      ganDay.forEach((n, hang) => {
        if (n.that && (hang >= soThat + 2 || n.kc > TAM_THAT.ra)) boThat(n);
        if (!n.that && taoThat && !daDung && hang < soThat && n.kc < TAM_THAT.vao) {
          n.that = taoThat(n.cauHinh);
          if (n.that) { n.goc.add(n.that.nhom); daDung = true; }
        }
        if (!n.that && !n.khoi) { n.khoi = dungNhanVat(n.cauHinh); n.goc.add(n.khoi.nhom); }
        if (n.khoi) n.khoi.nhom.visible = !n.that;
        if (buocNguoi(n, dt, Math.random, trongNuoc, nc)) demGiat += 1;
        const mat = caoTai(n.x, n.z);
        n.y = matDuoi ? yBamMat(n.y, mat, (y) => matDuoi(n.x, n.z, y), dt) : mat;
        n.goc.position.set(n.x, n.y, n.z);
        // Mặt hướng -Z của mô hình: hướng đi (sin, cos) ứng với góc quay y = huong + PI.
        // Đợt 5 P4 - HẾT GIẬT KHI NÉ: hướng đi đổi theo từng khung (lái né tường thử lần lượt các góc lệch) - quay thân THEO lò xo góc
        // thay vì đặt thẳng; quay mặt nhìn người (chào, giật mình) vẫn nhanh nhưng không gập trong một khung.
        n.huongVe = n.huongVe === undefined ? n.huong : n.huongVe + Math.atan2(Math.sin(n.huong - n.huongVe), Math.cos(n.huong - n.huongVe)) * Math.min(1, dt * 7);
        n.goc.rotation.y = n.huongVe + Math.PI;
        const dangDi = n.trangThai === 'di' || n.trangThai === 'voi';
        if (dangDi) n.pha += dt * (n.trangThai === 'voi' ? 11 : 7);
        if (n.that) n.that.capNhat(dt, n.trangThai as never); else n.khoi?.hoatAnh(n.pha, dangDi ? (n.trangThai === 'voi' ? 0.8 : 0.5) : 0, false);
      });
    },
    vatCan: () => ganDay.map((n) => ({ x: n.x, z: n.z, r: 0.35, la: 'nguoi' as const })),
    soDo: () => ({
      hien: ganDay.length, that: ganDay.filter((n) => n.that).length, trangThai: ganDay.slice(0, 12).map((n) => n.trangThai), giatMinh: demGiat, gapNhau: demGap,
      gan: ganDay.slice(0, 12).map((n) => ({ x: n.x, z: n.z, trangThai: n.trangThai, that: Boolean(n.that), nghi: Math.ceil(n.nghi) })),
    }),
  };
};
