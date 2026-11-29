/** CÔNG CỤ VẼ: bắt điểm (đầu đường > đỉnh > trên cạnh > góc 15 độ), vẽ điểm / đường / vùng / nhà / hạ tầng, xong vẽ = một thao tác. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { NHAN_HT } from '../loi/ha-tang-tuyen';
import { NHAN_HH } from '../loi/hu-hong';
import { GOI_Y_DIEM_VK, NHAN_VK, SO_DIEM_VK } from '../loi/vach-ke-mat';
import { NHAN_VL_MB } from '../loi/mat-bang';
import { NHAN_KIEU_NM, NHAN_SAN_NM } from '../loi/nen-mong';
import { NHAN_KIEU_CO } from '../loi/co-rai';
import * as THREE from 'three';
import { type ThaoTac } from '../loi/the-gioi-patch';
import { tachVung } from '../loi/vung-hinh';
import { chieuDai, dienTich, vuongGoc, type Diem } from '../loi/kiem-the-gioi';
import { type LoaiBam, batDiem, huongDo, type KetQuaBam } from '../loi/hinh-hoc-duong';
import { chenDinh } from '../loi/the-gioi-patch';
import { matCatCua } from '../loi/mat-duong';
import * as TS from './trinh-sua';
import { tao } from './dom';
import { metMoiDiemAnh } from '../ban-do/khung-nhin';
import { kho, type CongCu } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiCongCuVe = (nc: NguCanh) => {
  // ================================================================ vẽ
  // ---- BẮT ĐIỂM (đợt 7): đầu đường > đỉnh > trên cạnh (sẽ chèn đỉnh vào đường đó = nút giao thật) > góc 15 độ (Shift). Alt = không bắt.
  const nhomBat = new THREE.Group();
  nc.canh.add(nhomBat);
  const MAU_BAT: Record<KetQuaBam['kieu'], string> = { dau: '#22c55e', dinh: '#38bdf8', canh: '#f59e0b', goc: '#e879f9', giua: '#a3e635', giao: '#f43f5e', vuong: '#fb923c', truc: '#60a5fa', luoi: '#cbd5e1' };
  const NHAN_BAT: Record<KetQuaBam['kieu'], string> = { dau: 'đầu đường', dinh: 'đỉnh', canh: 'trên đường', goc: 'góc 15 độ', giua: 'giữa đoạn', giao: 'giao điểm', vuong: 'vuông góc', truc: 'thẳng trục X / Z', luoi: 'lưới' };
  // Đợt 9 Q16 (W4.2): bật / tắt TỪNG loại bắt điểm (bảng Lớp), nhớ trên máy.
  const loaiBam: LoaiBam = (() => { try { return { dau: true, dinh: true, canh: true, ...JSON.parse(kho?.getItem('ban-do-3d.studio-loai-bam') ?? '{}') }; } catch { return { dau: true, dinh: true, canh: true }; } })();
  const luuLoaiBam = () => { try { kho?.setItem('ban-do-3d.studio-loai-bam', JSON.stringify(loaiBam)); } catch { /* riêng tư */ } };
  const veBat = (k: KetQuaBam | null) => {
    nc.huy(nhomBat);
    if (!k) return;
    const [x, z] = k.diem;
    const r0 = Math.max(0.8, metMoiDiemAnh(nc.may, nc.dk.target, nc.khung.clientHeight) * 7);
    const v: Diem[] = Array.from({ length: 24 }, (_, i) => [x + Math.cos((i / 24) * Math.PI * 2) * r0, z + Math.sin((i / 24) * Math.PI * 2) * r0]);
    nhomBat.add(nc.net(v, MAU_BAT[k.kieu], true, 2.5));
  };
  const moTaBat = (k: KetQuaBam | null) => (k ? ` · Bắt: ${NHAN_BAT[k.kieu]}${k.ten ? ` "${k.ten}"` : ''}` : '');
  const bam = (p: Diem, e: { altKey: boolean; shiftKey: boolean }, truoc?: Diem, bo?: string): Diem => {
    nc.batCuoi = null;
    if (!nc.tuyChon.bam || e.altKey) return p;
    const kcBam = Math.max(1.5, metMoiDiemAnh(nc.may, nc.dk.target, nc.khung.clientHeight) * 10);
    const laDuong = nc.cc === 'duong' || nc.cc === 'ha-tang' || nc.cc === 'vach-ke' || nc.cc === 'cau-thang' || (nc.chon?.kieu === 'tao' && (nc.opCua(nc.chon.id)?.loai === 'them-duong' || nc.opCua(nc.chon.id)?.loai === 'ha-tang'));
    const nguon = laDuong
      ? nc.duongHien.map((x) => ({ id: x.id, ten: x.d.ten, diem: x.d.diem }))
      : nc.nhaHien.map((x) => ({ id: x.id, diem: [...x.n.vong, x.n.vong[0]] as Diem[] }));
    if (!laDuong && nc.dangVe.length >= 3) nguon.push({ id: '_dang-ve', diem: [nc.dangVe[0]] });
    // ST4: bắt vào đỉnh / cạnh của mặt bằng và điểm của vạch kẻ đã có (ô đỗ nối tiếp, vạch dừng sát mép bãi...).
    if (nc.cc === 'mat-bang' || nc.cc === 'vach-ke' || nc.cc === 'cau-thang' || nc.cc === 'nen-mong' || nc.chon?.kieu === 'tao') {
      for (const t of nc.ds) {
        // ST5: cầu thang bắt vào mép nền móng / mặt bằng; nền móng bắt vào nhau.
        if (t.loai === 'nen-mong') nguon.push({ id: t.id, diem: [...t.vong, t.vong[0]] });
        else if (t.loai === 'cau-thang') nguon.push({ id: t.id, diem: t.diem });
        else if (t.loai === 'mat-bang') nguon.push({ id: t.id, diem: [...t.vong, t.vong[0]] });
        else if (t.loai === 'vach-ke') nguon.push({ id: t.id, diem: t.kieu === 'dao' ? [...t.diem, t.diem[0]] : t.diem });
      }
    }
    nc.batCuoi = batDiem(p, nguon, kcBam, { truoc, goc: e.shiftKey, bo, loai: loaiBam });
    return nc.batCuoi?.diem ?? p;
  };
  const capNhatGoiY = () => {
    if (nc.kn.cheDo() === 'mat-dat') return;
    const g: Record<CongCu, string | null> = {
      chon: null,
      diem: 'Bấm lên bản đồ để đặt địa danh mới.',
      duong: nc.dangVe.length
        ? `${nc.dangVe.length} điểm · ${chieuDai(nc.dangVe).toFixed(0)} m${nc.conTro ? ` · đoạn ${Math.hypot(nc.conTro.x - nc.dangVe[nc.dangVe.length - 1][0], nc.conTro.z - nc.dangVe[nc.dangVe.length - 1][1]).toFixed(1)} m hướng ${huongDo(nc.dangVe[nc.dangVe.length - 1], [nc.conTro.x, nc.conTro.z]).toFixed(0)}°` : ''}${moTaBat(nc.batCuoi)} - Enter / nhấp đúp để xong; Backspace bỏ điểm; Esc hủy; Shift: góc 15°; Alt: không bắt.`
        : `Bấm điểm đầu (bắt vào đầu / đỉnh / thân đường có sẵn để nối thành nút giao)${moTaBat(nc.batCuoi)}.`,
      vung: nc.dangVe.length ? `${nc.dangVe.length} đỉnh - bấm lại đỉnh đầu hoặc Enter để khép; Esc hủy.` : 'Bấm từng đỉnh của vùng.',
      nha: nc.dangVe.length ? `${nc.dangVe.length} đỉnh - bấm lại đỉnh đầu hoặc Enter để xong${nc.tuyChon.tuVuong ? ' (tự vuông góc)' : ''}; Esc hủy.` : 'Bấm từng góc nhà theo ảnh nền.',
      'mo-hinh': nc.moDangChon ? `Bấm lên mặt đất để đặt "${nc.thuVien.tenCua(nc.moDangChon)}" (Esc: thôi).` : 'Chọn mẫu trong hộp "Đặt mô hình 3D" (nút Chọn mô hình... ở bảng thuộc tính).',
      'ha-tang': nc.dangVe.length ? `${NHAN_HT[nc.tuyChon.kieuHt]}: ${nc.dangVe.length} điểm · ${chieuDai(nc.dangVe).toFixed(0)} m - Enter / nhấp đúp để xong; Esc hủy.` : `Bấm điểm đầu của ${NHAN_HT[nc.tuyChon.kieuHt].toLowerCase()} (cầu: bắt hai đầu vào đường hai bên bờ).`,
      'cong-trinh': `Bấm lên mặt đất để đặt nhà ${nc.tuyChon.ct.soTang} tầng ${nc.tuyChon.ct.rong} x ${nc.tuyChon.ct.sau} m.`,
      rai: nc.tuyChon.rai.cheDo === 'net' ? 'Kéo giữ chuột để rải theo nét cọ.' : nc.dangVe.length ? `${nc.dangVe.length} đỉnh - bấm lại đỉnh đầu hoặc Enter để rải trong vùng.` : 'Bấm từng đỉnh của vùng rải.',
      do: nc.diemDo.length ? `${nc.diemDo.length} điểm - xem số đo ở bảng trái; Backspace bỏ điểm cuối, Esc xóa đo.` : 'Bấm các điểm cần đo (khoảng cách, góc, diện tích, tiết diện).',
      'mat-bang': nc.dangVe.length ? `Mặt bằng ${NHAN_VL_MB[nc.tuyChon.mb.vl].toLowerCase()}: ${nc.dangVe.length} đỉnh${nc.dangVe.length >= 3 ? ` · ${dienTich(nc.dangVe).toFixed(0)} m²` : ''}${moTaBat(nc.batCuoi)} - bấm lại đỉnh đầu hoặc Enter để khép; Esc hủy; Shift: góc 15°.` : `Bấm từng đỉnh mặt bằng ${NHAN_VL_MB[nc.tuyChon.mb.vl].toLowerCase()} (bắt vào mép đường / nhà / mặt bằng khác).`,
      'vach-ke': `${NHAN_VK[nc.tuyChon.vk.kieu]}: ${GOI_Y_DIEM_VK[nc.tuyChon.vk.kieu]}${nc.dangVe.length ? ` (${nc.dangVe.length}${SO_DIEM_VK[nc.tuyChon.vk.kieu] ? `/${SO_DIEM_VK[nc.tuyChon.vk.kieu]}` : ''} điểm${nc.conTro ? ` · ${Math.hypot(nc.conTro.x - nc.dangVe[nc.dangVe.length - 1][0], nc.conTro.z - nc.dangVe[nc.dangVe.length - 1][1]).toFixed(1)} m` : ''})` : ''}${moTaBat(nc.batCuoi)}; Esc hủy; Shift: góc 15°; Alt: không bắt.`,
      'cau-thang': nc.dangVe.length ? `Cầu thang: ${nc.dangVe.length} điểm${nc.conTro ? ` · đoạn ${Math.hypot(nc.conTro.x - nc.dangVe[nc.dangVe.length - 1][0], nc.conTro.z - nc.dangVe[nc.dangVe.length - 1][1]).toFixed(1)} m, chênh ${(nc.cao(nc.conTro.x, nc.conTro.z) - nc.cao(...nc.dangVe[nc.dangVe.length - 1])).toFixed(1)} m` : ''}${moTaBat(nc.batCuoi)} - bấm lại điểm cuối hoặc Enter để xong; Esc hủy.` : 'Bấm điểm chân thang rồi từng điểm gấp khúc (lên / xuống theo địa hình, mỗi đoạn chỉnh riêng sau khi vẽ).',
      'nen-mong': nc.dangVe.length ? `Nền ${NHAN_KIEU_NM[nc.tuyChon.nm.kieu].toLowerCase()}: ${nc.dangVe.length} đỉnh${nc.dangVe.length >= 3 ? ` · ${dienTich(nc.dangVe).toFixed(0)} m²` : ''}${moTaBat(nc.batCuoi)} - bấm lại đỉnh đầu hoặc Enter để khép.` : `Bấm từng đỉnh nền móng (sàn ${NHAN_SAN_NM[nc.tuyChon.nm.san].toLowerCase()}).`,
      'co-rai': `Kéo giữ chuột để rải ${NHAN_KIEU_CO[nc.tuyChon.coRai.kieu].toLowerCase()} (bán kính ${nc.tuyChon.coRai.banKinh} m) - tự né nhà, đường, mô hình, mặt bằng.`,
      'hu-hong': `Bấm lên mặt đường để đặt ${NHAN_HH[nc.tuyChon.kieuHh].toLowerCase()}.`,
      'dia-hinh': `Bấm để ${nc.tuyChon.doi >= 0 ? 'nâng' : 'hạ'} ${Math.abs(nc.tuyChon.doi)} m, bán kính ${nc.tuyChon.banKinh} m.`,
    };
    nc.goiY(g[nc.cc]);
  };
  const huyVe = () => { nc.nhapSo.dong(); nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); capNhatGoiY(); };
  const datCongCu = (m: CongCu) => {
    nc.nhapSo.dong();   // E6: đổi công cụ thì đóng ô nhập số động
    if (nc.datDan) nc.thoatDatDan();
    if (nc.layDiem) nc.thoiLayDiem();
    if (nc.ganCho) nc.thoiGan();
    if (nc.dangVe.length && m !== nc.cc) { nc.dangVe = []; nc.veDangVe(); }
    nc.cc = m;
    for (const b of document.querySelectorAll<HTMLButtonElement>('#cong-cu button[data-cc]')) b.setAttribute('aria-pressed', String(b.dataset.cc === m));
    nc.khung.classList.toggle('dang-ve', m !== 'chon');
    nc.khung.dataset.cc = m; // X1: con trỏ theo công cụ (cọ ở Địa hình / Rải) - `studio.css`
    if (m !== 'chon' && m !== 'mo-hinh' && nc.chon) { nc.chon = null; nc.dinhChon = -1; nc.cheDoTP = null; nc.veChon(); }
    if (m !== 'mo-hinh') nc.moDangChon = null;
    capNhatGoiY(); nc.veBangTrai();
    // ST1 (e): vào công cụ Mô hình chưa có mẫu (ribbon / phím 5) = mở hộp "Đặt mô hình 3D".
    if (m === 'mo-hinh' && !nc.moDangChon && !nc.chon) nc.thuVien.moHopDat();
  };
  for (const b of document.querySelectorAll<HTMLButtonElement>('#cong-cu button[data-cc]')) b.addEventListener('click', () => datCongCu(b.dataset.cc as CongCu));
  const taoRai = (o: { vong?: Diem[]; diem?: Diem[] }) => {
    const r = nc.tuyChon.rai;
    if (!r.mau.length) { nc.bao('Chọn ít nhất một mẫu để rải.'); return; }
    const id = `rai-${nc.ds.reduce((n, t) => { const m = /^rai-(\d+)$/.exec(t.id); return m ? Math.max(n, Number(m[1])) : n; }, 0) + 1}`;
    const tron = (v: Diem[]) => v.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as Diem);
    nc.apLenh([...nc.ds, { loai: 'rai', id, mau: [...r.mau], ...(o.vong ? { vong: tron(o.vong) } : { diem: tron(o.diem!), banKinh: r.banKinh }), matDo: r.matDo, hat: Math.floor(Math.random() * 2 ** 30), coMin: r.coMin, coMax: r.coMax, docToiDa: r.docToiDa, cachToiThieu: r.cachToiThieu, tranhDuong: r.tranhDuong, tranhNha: r.tranhNha } as ThaoTac]);
    nc.bao('Đã rải - mỗi lần rải là một thao tác hoàn tác được.');
  };
  const xongVe = () => {
    nc.nhapSo.dong();   // E6: xong hình thì đóng ô nhập số động
    // Đợt 9 Q17: vẽ LỖ cho vùng / đường TÁCH vùng (bấm từ bảng vùng).
    const cho = nc.tuyChon.veCho;
    if (cho && cho.kieu === 'lo' && nc.cc === 'vung' && nc.dangVe.length >= 3) {
      const v = nc.opCua(cho.id); const vong = nc.dangVe.map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10] as Diem);
      nc.tuyChon.veCho = null;
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe();
      if (v?.loai === 'vung') nc.apLenh(nc.ds.map((t) => (t.id === v.id && t.loai === 'vung' ? { ...t, lo: [...(t.lo ?? []), vong] } : t)));
      datCongCu('chon'); nc.datChon({ kieu: 'tao', id: cho.id }); return;
    }
    if (cho && cho.kieu === 'tach' && nc.cc === 'duong' && nc.dangVe.length >= 2) {
      const v = nc.opCua(cho.id); const duongCat = [...nc.dangVe];
      nc.tuyChon.veCho = null; nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); datCongCu('chon');
      if (v?.loai !== 'vung') return;
      let manh: ReturnType<typeof tachVung>;
      try { manh = tachVung({ vong: v.vong, lo: v.lo ?? [] }, duongCat); } catch { nc.bao('Không tách được (viền vùng tự cắt?).'); return; }
      if (manh.length < 2) { nc.bao('Đường không cắt ngang vùng - chưa tách được.'); nc.datChon({ kieu: 'tao', id: v.id }); return; }
      let r: ThaoTac[] = nc.ds.map((t) => (t.id === v.id ? { ...v, vong: manh[0].vong, ...(manh[0].lo.length ? { lo: manh[0].lo } : { lo: undefined }) } : t));
      for (const m of manh.slice(1)) { r = TS.themVung(r, v.kieu, m.vong); if (m.lo.length) { const id2 = r[r.length - 1].id; r = r.map((t) => (t.id === id2 && t.loai === 'vung' ? { ...t, lo: m.lo } : t)); } }
      nc.apLenh(r); nc.datChon({ kieu: 'tao', id: v.id }); nc.bao(`Đã tách thành ${manh.length} vùng.`); return;
    }
    if (nc.cc === 'rai' && nc.tuyChon.rai.cheDo === 'vung' && nc.dangVe.length >= 3) { const v = [...nc.dangVe]; nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); taoRai({ vong: v }); return; }
    if (nc.cc === 'duong' && nc.dangVe.length >= 2) {
      const r = TS.themDuongMoi(nc.ds, nc.dangVe, nc.tuyChon.cap);
      // Nối vào GIỮA đường có sẵn = chèn đỉnh vào đường đó (nút giao thật); mặt cắt lấy theo đường được nối đầu tiên.
      let ds2 = TS.noiVaoDuong(r.ds, nc.dangVeBat, nc.dangVe, (d0, q) => chenDinh(d0, q, 0.5));
      const goc = nc.tuyChon.matCatTheoGoc ? nc.dangVeBat.map((b) => (b?.id ? nc.duongHien.find((x) => x.id === b.id) : undefined)).find(Boolean) : undefined;
      if (goc) ds2 = TS.suaThuocTinh(ds2, r.id, matCatCua(goc.d));
      const soNoi = nc.dangVeBat.filter((b) => b?.id).length;
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); nc.apLenh(ds2); datCongCu('chon'); nc.datChon({ kieu: 'tao', id: r.id });
      if (soNoi) nc.bao(`Đường mới nối ${soNoi} điểm vào đường có sẵn${goc ? `, mặt cắt lấy theo "${goc.d.ten ?? 'đường gốc'}"` : ''}.`);
      return;
    }
    if (nc.cc === 'nha' && nc.dangVe.length >= 3) {
      const v = nc.tuyChon.tuVuong ? vuongGoc(nc.dangVe) ?? nc.dangVe : nc.dangVe;
      const r = TS.themNhaMoi(nc.ds, v, nc.tuyChon.caoNha, nc.tuyChon.kieuNha);
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); nc.apLenh(r.ds); capNhatGoiY();
      nc.bao(`Đã thêm nhà ${dienTich(v).toFixed(0)} m² - vẽ tiếp nhà kế bên, hoặc V để sửa.`);
      return; // ở lại công cụ Nhà: vẽ dãy nhà liên tiếp như trong video
    }
    if (nc.cc === 'ha-tang' && nc.dangVe.length >= 2) {
      const r = TS.themHaTang(nc.ds, nc.tuyChon.kieuHt, nc.dangVe);
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); nc.apLenh(r.ds); datCongCu('chon'); nc.datChon({ kieu: 'tao', id: r.id }); return;
    }
    if (nc.cc === 'mat-bang' && nc.dangVe.length >= 3) {
      const o = nc.tuyChon.mb;
      const r = TS.themMatBang(nc.ds, nc.dangVe, { vl: o.vl, ...(o.boVia > 0 ? { boVia: o.boVia } : {}), ...(o.doc > 0 ? { doc: o.doc, huongDoc: 0 } : {}) });
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); nc.apLenh(r.ds); datCongCu('chon'); nc.datChon({ kieu: 'tao', id: r.id }); return;
    }
    if (nc.cc === 'vach-ke' && nc.dangVe.length >= (nc.tuyChon.vk.kieu === 'dao' ? 3 : 2)) {
      const o = nc.tuyChon.vk; const can = SO_DIEM_VK[o.kieu];
      if (can && nc.dangVe.length < can) { nc.bao(`${NHAN_VK[o.kieu]} cần ${can} điểm: ${GOI_Y_DIEM_VK[o.kieu]}.`); return; }
      const diem = can ? nc.dangVe.slice(0, can) : [...nc.dangVe];
      const coNet = o.kieu === 'net' || o.kieu === 'cung' || o.kieu === 'tron' || o.kieu === 'chu-nhat';
      const r = TS.themVachKe(nc.ds, diem, {
        kieu: o.kieu, ...(o.mau !== 'trang' ? { mau: o.mau } : {}), ...(coNet && o.net !== 'lien' ? { net: o.net } : {}),
        ...(o.kieu === 'o-do' && o.goc !== 90 ? { goc: o.goc } : {}), ...(o.kieu === 'mui-ten' ? { muiTen: o.muiTen } : {}), ...(o.kieu === 'chu' ? { chu: o.chu } : {}),
      });
      // Ở lại công cụ: kẻ liên tiếp (dãy ô, mũi tên từng làn) - mỗi vạch một thao tác hoàn tác được.
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); nc.apLenh(r.ds); capNhatGoiY();
      nc.bao(`Đã kẻ ${NHAN_VK[o.kieu].toLowerCase()} - kẻ tiếp, hoặc V để chọn / sửa.`);
      return;
    }
    if (nc.cc === 'cau-thang' && nc.dangVe.length >= 2) {
      const o = nc.tuyChon.thang;
      const r = TS.themCauThang(nc.ds, nc.dangVe, { rong: o.rong, vl: o.vl, ...(o.lanCan ? { lanCan: true } : {}), doan: [{ caoBac: o.caoBac, sauBac: o.sauBac, nghi: o.nghi }] });
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); nc.apLenh(r.ds); datCongCu('chon'); nc.datChon({ kieu: 'tao', id: r.id }); return;
    }
    if (nc.cc === 'nen-mong' && nc.dangVe.length >= 3) {
      const o = nc.tuyChon.nm;
      const r = TS.themNenMong(nc.ds, nc.dangVe, { kieu: o.kieu, san: o.san, ...(o.kieu === 'cot' ? { vlCot: o.vlCot, cachCot: o.cachCot } : {}), ...(o.nang !== 0.45 ? { nang: o.nang } : {}) });
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); nc.apLenh(r.ds); datCongCu('chon'); nc.datChon({ kieu: 'tao', id: r.id }); return;
    }
    if (nc.cc === 'vung' && nc.dangVe.length >= 3) {
      const moi = TS.themVung(nc.ds, nc.tuyChon.kieuVung, nc.dangVe);
      const id = moi[moi.length - 1].id;
      nc.dangVe = []; nc.dangVeBat = []; veBat(null); nc.veDangVe(); nc.apLenh(moi); datCongCu('chon'); nc.datChon({ kieu: 'tao', id }); return;
    }
    nc.bao(nc.cc === 'duong' || nc.cc === 'ha-tang' || nc.cc === 'cau-thang' || (nc.cc === 'vach-ke' && nc.tuyChon.vk.kieu !== 'dao') ? 'Cần ít nhất 2 điểm.' : 'Cần ít nhất 3 đỉnh.');
  };
  return { loaiBam, luuLoaiBam, veBat, bam, capNhatGoiY, huyVe, datCongCu, taoRai, xongVe };
};
