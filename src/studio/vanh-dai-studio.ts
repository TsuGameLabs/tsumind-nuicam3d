/** VÀNH ĐAI 5 KM + XÃ LÂN CẬN (kế hoạch R4): nạp trễ, xem làm ngữ cảnh + sửa nhẹ. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { apSuaDat, type SuaDat } from '../loi/the-gioi-patch';
import { caoTai } from '../loi/dia-hinh';
import { khoetLongHo } from '../loi/nuoc';
import { hoNuocTuPatch, khoaNuoc } from '../loi/dung-3d-studio';
import type { NguCanh } from './ngu-canh';

export const khoiVanhDaiStudio = (nc: NguCanh) => {
  // ---- VÀNH ĐAI 5 KM + XÃ LÂN CẬN (kế hoạch R4): xem làm ngữ cảnh + sửa nhẹ (độ cao / vùng / rải / sơn đất); nạp trễ sau khi studio
  // mở. Nhà / đường / công trình ngoài xã bị chặn ở `apLenh` (`src/loi/vung-sua.ts`).
  window.setTimeout(() => {
    void import('../ban-do/vanh-dai').then(async (m) => {
      const dc = nc.ds.filter((t): t is SuaDat => t.loai === 'do-cao' || t.loai === 'net-co' || t.loai === 'san-nen' || t.loai === 'luoi-cao');
      const v = await m.napVanhDai(nc.d, false, dc);
      if (!v) return;
      nc.vanhStudio = v; nc.caoVanh = v.cao;
      nc.canh.add(v.diaHinh);
      if (v.lanCan) {
        nc.canh.add(m.dungRanhLanCan(v.lanCan, v.hop, nc.cao, nc.ranh?.vong[0] ?? null));
        const lop = document.createElement('div'); lop.className = 'lop-nhan-lan-can'; nc.khung.append(lop);
        nc.nhanLcStudio = m.taoNhanLanCan(lop, nc.may, nc.ve.domElement, nc.cao, v.lanCan);
      }
      nc.khung.dataset.vanh = String(v.lanCan?.xa.length ?? 0);
    }).catch(() => undefined);
  }, 1500);
  const veDat = () => {
    const dc = nc.ds.filter((t): t is SuaDat => t.loai === 'do-cao' || t.loai === 'net-co' || t.loai === 'san-nen' || t.loai === 'luoi-cao');
    // ST3: lớp nước (mực hồ sửa, vùng mặt nước, sông / kênh) cũng đổi địa hình - khoét lòng như trò chơi (`chuanBiTheGioi`).
    const k = JSON.stringify(dc) + khoaNuoc(nc.ds);
    if (k === nc.khoaDat) return;
    nc.khoaDat = k;
    nc.d.cao.set(nc.caoGoc);
    apSuaDat(nc.d, dc);
    // Mực nước tính trên đất ĐÃ sửa, TRƯỚC khi khoét - cùng thứ tự với trò chơi (main.ts: apSuaDat -> chuanBiTheGioi -> khoetLongHo).
    nc.hoNuoc = hoNuocTuPatch(nc.dlHo.ho, nc.ds, (x, z) => caoTai(nc.d, x, z));
    khoetLongHo(nc.d, nc.hoNuoc);
    nc.dungLaiDat();
    void nc.vanhStudio?.apSua(dc);
    nc.khoaDuong = ''; // đường bám địa hình - dựng lại
  };
  return { veDat };
};
