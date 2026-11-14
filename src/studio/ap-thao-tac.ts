/** ÁP DANH SÁCH THAO TÁC: dựng lại thế giới từ danh sách ThaoTac bất biến (+ lịch sử hoàn tác). Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { doDocTuyen } from '../loi/ha-tang-tuyen';
import { type ThaoTac } from '../loi/the-gioi-patch';
import { ngoaiPhamVi } from '../loi/phien-ban';
import * as CN from '../loi/chon-nhieu';
import { anTheoLoai } from '../loi/loc-chon-studio';
import * as GT from '../loi/gan-toa';
import { dienTichChong, diemTuCat } from '../loi/vung-hinh';
import { dinhDienTich } from '../loi/do-dac';
import { dungCongTrinhTs } from '../loi/dung-cong-trinh';
import { sangCanh } from '../loi/toa-do';
import { trongVungChoi } from '../loi/ranh-gioi';
import { kiemTheGioi } from '../loi/kiem-the-gioi';
import { chuLoiVung, kiemVungSua } from '../loi/vung-sua';
import * as TS from './trinh-sua';
import { hoi, nut, tao } from './dom';
import { noiVao } from '../loi/mang';
import { kho } from './chung';
import type { NguCanh } from './ngu-canh';

export const khoiApThaoTac = (nc: NguCanh) => {
  // ================================================================ áp danh sách thao tác
  const docToiDa = () => { try { return Number(kho?.getItem('ban-do-3d.studio-doc-toi-da')) || 12; } catch { return 12; } };
  let henKiem = 0;
  const kiemLai = () => {
    clearTimeout(henKiem);
    henKiem = window.setTimeout(() => {
      const coThat = new Set([...nc.dlDuong.duong.map((x) => nc.maGoc.get(x)!), ...nc.dlNha.nha.map((x) => nc.maNhaGoc.get(x)!), ...nc.ds.filter((t) => t.loai === 'them' || t.loai === 'them-duong' || t.loai === 'them-nha').map((t) => t.id)]);
      nc.vanDe = kiemTheGioi(nc.ds, {
        duong: nc.duongHien.map((x) => ({ id: x.id, diem: x.d.diem })), nha: nc.nhaHien.map((x) => ({ id: x.id, vong: x.n.vong })),
        trenDuong: (x, z, le) => nc.chiMuc.tren(x, z, le),
        trongVungChoi: nc.ranh ? (x, z) => trongVungChoi(nc.ranh!, x, z) : undefined,
        boQua: nc.ds.filter((t) => (t.loai === 'an' || t.loai === 'sua-duong' || t.loai === 'sua-nha') && !coThat.has(t.id)).map((t) => t.id),
      });
      for (const id of nc.daChuyenDat) {
        const t = nc.ds.find((x): x is Extract<ThaoTac, { loai: 'them-duong' }> => x.loai === 'them-duong' && x.id === id);
        if (t && t.cap === 'tertiary') nc.vanDe.push({ muc: 'canh-bao', ma: 'chuyen-duong-dat', id, x: t.diem[0][0], z: t.diem[0][1], tb: `"${t.ten ?? 'Đường chưa có tên'}": đã tự chuyển "Đường đất" -> Đường xã + mặt Đường đất cứng - rà lại loại đường / mặt đường.` });
      }
      // Đợt 9 Q13: cảnh báo của công trình tham số (bậc thang ngoài 600-630 mm, cửa không vừa, cầu thang / lỗ sàn lòi ra ngoài...).
      for (const t of nc.ds) if (t.loai === 'cong-trinh-ts') for (const tb of dungCongTrinhTs(t.ts).canhBao) nc.vanDe.push({ muc: 'canh-bao', ma: 'cong-trinh-ts', id: t.id, x: t.x, z: t.z, tb: `${t.ten ?? 'Công trình tham số'}: ${tb}` });
      // Đợt 9 Q18: thay đổi NGOÀI phạm vi khu vực được giao (máy chủ sẽ chặn gửi duyệt / xuất bản).
      if (nc.phamVi && nc.banPhat) for (const id of ngoaiPhamVi(nc.banPhat.ds, nc.ds, nc.phamVi).slice(0, 50)) { const t = nc.opCua(id) ?? nc.banPhat.ds.find((x) => x.id === id); const v = t ? CN.viTriOp(t) : null; nc.vanDe.push({ muc: 'loi', ma: 'ngoai-pham-vi', id, x: v?.[0] ?? 0, z: v?.[1] ?? 0, tb: `${t ? nc.tenOp(t) : id}: ngoài khu vực bạn được giao - máy chủ sẽ từ chối.` }); }
      // Đợt 9 Q17 (W4.2): vùng TỰ CẮT + CHỒNG LẤN giữa các vùng (> 1 m2).
      const dsV = nc.ds.filter((t): t is Extract<ThaoTac, { loai: 'vung' }> => t.loai === 'vung');
      for (const v of dsV) if (diemTuCat(v.vong).length) nc.vanDe.push({ muc: 'loi', ma: 'vung-tu-cat', id: v.id, x: v.vong[0][0], z: v.vong[0][1], tb: `Vùng "${nc.tenOp(v)}" tự cắt - sửa đỉnh để viền không vắt chéo.` });
      for (let i = 0; i < dsV.length; i += 1) for (let j = i + 1; j < dsV.length; j += 1) {
        try { const a = dienTichChong({ vong: dsV[i].vong, lo: dsV[i].lo ?? [] }, { vong: dsV[j].vong, lo: dsV[j].lo ?? [] }); if (a > 1) nc.vanDe.push({ muc: 'canh-bao', ma: 'vung-chong', id: dsV[i].id, x: dsV[i].vong[0][0], z: dsV[i].vong[0][1], tb: `Vùng "${nc.tenOp(dsV[i])}" chồng lên "${nc.tenOp(dsV[j])}" ${dinhDienTich(a)}.` }); } catch { /* đa giác hỏng: đã báo tự cắt */ }
      }
      // Đợt 9 Q11 (W4.2): đường vẽ mới DỐC quá ngưỡng (cấu hình ở bảng đường, mặc định 12%).
      for (const t of nc.ds) if (t.loai === 'them-duong') {
        const doc = doDocTuyen(t.diem, nc.cao);
        if (doc.lonNhat > docToiDa()) nc.vanDe.push({ muc: 'canh-bao', ma: 'doc-qua', id: t.id, x: t.diem[0][0], z: t.diem[0][1], tb: `"${t.ten ?? 'Đường chưa có tên'}": dốc ${doc.lonNhat.toFixed(1)}% (> ${docToiDa()}%) - xe khó lên, cân nhắc đường vòng hoặc san nền.` });
      }
      // E2d: đơn vị chưa gắn tòa, liên kết trỏ tòa đã xóa / đã dời, liên kết thừa.
      const viTriGhim = (g: { kinhDo: number; viDo: number }) => { const [x, z] = sangCanh(g.kinhDo, g.viDo, nc.gocUtm); return { x, z }; };
      noiVao(nc.vanDe, GT.kiemGan(nc.ds, { donVi: nc.donVi.map((g) => ({ ma: g.ma, ten: g.ten, ...viTriGhim(g) })), diaDanh: nc.diaDanh.map((g) => ({ ma: g.ma, ten: g.ten, ...viTriGhim(g) })) }, (toa) => (toa.startsWith('ct:') && !nc.kv ? undefined : nc.khungTheo(toa))));
      const soLoi = nc.vanDe.filter((v) => v.muc === 'loi').length;
      const dem = hoi('#dem-van-de');
      dem.textContent = nc.vanDe.length ? String(nc.vanDe.length) : '';
      dem.style.background = soLoi ? '#b91c1c' : '';
      if (nc.bangPhai === 'van-de') nc.veBangPhai();
    }, 250);
  };
  const capNhatDem = () => {
    const td = TS.soSanhGoi(nc.gocHt.ds, nc.ds);
    hoi('#so-thay-doi').textContent = String(td.length);
    hoi<HTMLButtonElement>('#hoan-tac').disabled = !nc.lichSu.coHoanTac;
    hoi<HTMLButtonElement>('#lam-lai').disabled = !nc.lichSu.coLamLai;
    return td;
  };
  const apDs = (moi: ThaoTac[]) => {
    nc.ds = nc.anDT.size || nc.anLoai.size ? moi.filter((t) => !nc.anDT.has(t.id) && !anTheoLoai(t, nc.anLoai)) : moi;
    TS.luuNhap(kho, moi);
    // Đối tượng ẨN (Outliner) không vẽ / không chọn được - vẽ từ danh sách đã lọc rồi trả lại danh sách thật.
    nc.veDat(); nc.tinhHien(); nc.veDuong(); nc.veNha(); nc.veVung(); nc.veNetDat(); nc.veBienBao(); nc.veHaTang(); nc.veCtts(); nc.veSon(); nc.veRai(); void nc.veThem(); nc.veTrangThai();
    // ST3: lớp 3D dựng bằng bộ dựng trò chơi (nước, vùng, hư hỏng, biển báo, dải phân cách) - trễ 150 ms, đọc danh sách ĐÃ lọc ẩn.
    nc.dung3d.henDung(nc.ds);
    nc.banThe.hen();
    nc.ds = moi;
    // Khuôn viên đặt theo đường (dời khỏi lòng đường như trò chơi) - đường đổi thì đặt lại; không thì chỉ dựng lại phần sửa.
    if (nc.kv) { if (nc.duongVuaDoi) nc.datKhuonVien(); else nc.kv.veLai(); }
    nc.duongVuaDoi = false;
    if (nc.chon?.kieu === 'tao' && !nc.opCua(nc.chon.id)) { nc.chon = null; nc.dinhChon = -1; }
    if (nc.chon?.kieu === 'duong-sinh' && !nc.duongHien.some((x) => x.id === nc.chon!.id)) nc.chon = null;
    nc.veChon(); capNhatDem(); kiemLai();
    if (nc.bangPhai === 'thay-doi' || nc.bangPhai === 'lich-su') nc.veBangPhai();
    nc.veBangTrai();
  };
  // Kế hoạch R4 (22/10/2026): ngoài xã (trong vành đai 5 km) chỉ sửa độ cao / vùng / rải / sơn đất - chặn NGAY khi đặt (Worker chặn lại lần
  // nữa lúc gửi duyệt / xuất bản). Chỉ xét thao tác vừa thêm / đổi.
  // Hộp vành = lõi + 147 ô x 30 m (tools/geo/dung-vanh-dai.mjs, vanh-dai.json `loi`).
  const hopVanhSua = { x0: nc.mt.x0 - 4410, z0: nc.mt.z0 - 4410, x1: nc.mt.x0 + (nc.mt.cot - 1) * nc.mt.buoc + 4410, z1: nc.mt.z0 + (nc.mt.hang - 1) * nc.mt.buoc + 4410 };
  const apLenh = (moi: ThaoTac[]): boolean => {
    if (nc.ranh) {
      const cu = new Map(nc.ds.map((t) => [t.id, JSON.stringify(t)]));
      const loiVung = kiemVungSua(moi.filter((t) => cu.get(t.id) !== JSON.stringify(t)), nc.ranh.vong[0], hopVanhSua);
      if (loiVung.length) { nc.bao(chuLoiVung(loiVung[0])); return false; }
    }
    nc.lichSu.them(moi); apDs(moi);
    return true;
  };

  const veCanhGoc = () => {
    const p = hoi('#canh-goc');
    const lech = Boolean(nc.banPhat && nc.banPhat.bam !== nc.gocHt.bam);
    p.hidden = !lech;
    if (!lech) return;
    p.replaceChildren('Bản đang phát hành đã đổi từ khi bạn bắt đầu bản nháp (có người vừa xuất bản). ', nut('Tải bản mới vào nháp', () => napBanPhat()), ' ', nut('Giữ nháp', () => { p.hidden = true; }));
  };
  const napBanPhat = () => {
    if (!nc.banPhat) { nc.bao('Không đọc được bản đang phát hành.'); return; }
    if (TS.soSanhGoi(nc.gocHt.ds, nc.ds).length && !window.confirm('Bỏ các thay đổi chưa xuất bản trong nháp và nạp bản đang phát hành?')) return;
    nc.gocHt = { bam: nc.banPhat.bam, ds: nc.banPhat.ds };
    TS.luuGoc(kho, nc.gocHt.bam, nc.gocHt.ds);
    apLenh([...nc.banPhat.ds]);
    veCanhGoc();
    nc.bao('Đã nạp bản đang phát hành vào nháp.');
  };
  return { docToiDa, capNhatDem, apDs, apLenh, veCanhGoc, napBanPhat };
};
