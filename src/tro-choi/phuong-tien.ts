/** PHƯƠNG TIỆN: hoạt cảnh lên xe, menu xe, xuống xe, menu góc nhìn, lời nhắc bay khi lái. Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { NHAN_PT, THU_TU_PT, keTiep, type PhuongTien } from '../loi/phuong-tien';
import { taoMenu } from '../giao-dien/menu';
import { NHAN_CAMERA, THU_TU_GOC, bayToi, type GocNhin } from '../loi/camera';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiPhuongTien = (nc: NguCanh) => {
  const { kho, hoi, vl, xuongDiCung, dk, bao, sanTai, viTriBay, batChuyenCanh, nutXe, khongLenXe, chonXe, oHoatCanhXe } = nc;
  try { oHoatCanhXe.checked = kho?.getItem('ban-do-3d.hoat-canh-xe') !== '0'; } catch { /* riêng tư */ }
  oHoatCanhXe.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.hoat-canh-xe', oHoatCanhXe.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  const menuXe = taoMenu<PhuongTien>(nutXe, THU_TU_PT.map((ma) => ({ ma, nhan: t(NHAN_PT[ma]) })), () => nc.goiXe?.loai ?? nc.phuongTien, chonXe, t('Chọn phương tiện'),
    { khoa: (ma) => ma !== 'di-bo' && khongLenXe(), nhanNut: (gt) => (gt === 'di-bo' ? t('Chọn phương tiện') : null) });
  // Phím X: đổi NHANH (không hoạt cảnh); đang gọi xe thì lên luôn xe đang tới.
  const doiXe = () => { if (khongLenXe()) return; if (nc.goiXe) { nc.phuongTien = nc.goiXe.loai; nc.goiXe = null; } else nc.phuongTien = keTiep(nc.phuongTien); menuXe.dongBo(); };
  const xuongXe = () => { nc.goiXe = null; if (nc.diCung) { xuongDiCung(); return; } if (nc.phuongTien === 'di-bo') return; nc.phuongTien = 'di-bo'; menuXe.dongBo(); };
  hoi('#xuong-xe').addEventListener('click', xuongXe);

  const nutCamera = hoi('#doi-camera');
  // Lần trước rời trang lúc đang bay: camera bay bắt đầu ngay sau lưng nhân vật.
  { const q = vl.viTri(); const c = bayToi({ x: q.x, y: sanTai(q.x, q.z), z: q.z }, dk.xoay, dk.ngang90, sanTai); viTriBay.set(c.x, c.y, c.z); }
  // Đổi góc nhìn: camera bay mượt giữa hai góc (đợt 5 P2), không nhảy cắt cảnh.
  const menuCamera = taoMenu<GocNhin>(nutCamera, THU_TU_GOC.map((ma) => ({ ma, nhan: t(NHAN_CAMERA[ma]) })), () => nc.gocNhin, (ma) => { if (ma !== nc.gocNhin) batChuyenCanh(dk.khoangCach, 0.3); nc.gocNhin = ma; }, t('Chọn góc nhìn'));
  const doiCamera = () => { batChuyenCanh(dk.khoangCach, 0.3); nc.gocNhin = nc.gocNhin === 'thu-ba' ? 'thu-nhat' : 'thu-ba'; menuCamera.dongBo(); };
  // Bắt đầu bay: xuống xe, đầu người bay ở ngay trên đầu nhân vật đang đứng.
  // U3 (23/10/2026): đang TRÊN XE (lái hoặc đi nhờ) thì KHÔNG tự xuống xe và bay - nhắc chuyển sang Đi bộ (nút, menu, phím B).
  const loiBayXe = hoi('#loi-bay-xe');
  const dongBayXe = () => { loiBayXe.hidden = true; clearTimeout(nc.henBayXe); };
  hoi('#bay-xe-dong').addEventListener('click', dongBayXe);
  hoi('#bay-xe-di-bo').addEventListener('click', () => { dongBayXe(); xuongXe(); nc.menuCheDo.dongBo(); bao(t('Đã chuyển sang Đi bộ - bấm Bay tự do (phím B) để bay.')); });
  return { menuXe, doiXe, xuongXe, menuCamera, doiCamera, loiBayXe, dongBayXe };
};
