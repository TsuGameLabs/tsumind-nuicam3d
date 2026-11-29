/** CHẾ ĐỘ THÀNH PHẦN (E2b, đỉnh / cạnh / mặt) + bảng trái theo loại đối tượng: thao tác qua hàm THUẦN bien-doi-hinh.ts, một bước hoàn tác mỗi lần. Tách từ closure `khoiDong` của main.ts (phase T1) - biến dùng chung qua `nc` (ngu-canh.ts). */
import { catmullRom, doDocTuyen, NHAN_HT, THONG_SO_HT } from '../loi/ha-tang-tuyen';
import { MAC_DINH_HH, NHAN_HH } from '../loi/hu-hong';
import { NHAN_BIEN } from '../loi/bien-bao';
import { TOC_MIN_CAP } from '../loi/loai-mat';
import { RONG_MAC_DINH, type CapDuong, type SuaDuong, type ThaoTac } from '../loi/the-gioi-patch';
import type { KhiNgu, LenhSua, LenhTP } from './ribbon-ds';
import * as CN from '../loi/chon-nhieu';
import * as BD from '../loi/bien-doi-hinh';
import { chuViCoLo, demVung, dienTichCoLo, diemTuCat, NHAN_PHEP, phepVung, type PhepVung } from '../loi/vung-hinh';
import { dinhDai, dinhDienTich, doDiem, tietDien } from '../loi/do-dac';
import { NHAN_LOP_DAT } from '../loi/son-dat';
import { NHAN_CO, NHAN_FALLOFF } from '../loi/co-dia-hinh';
import { KIEU_MAI, KIEU_THANG, mauNha, type CongTrinhTs } from '../loi/dung-cong-trinh';
import { chuToaDo } from '../loi/toa-do';
import { chieuDai, chieuLenDoan, vuongGoc, type Diem } from '../loi/kiem-the-gioi';
import { matCatCua } from '../loi/mat-duong';
import { chenDiemChia } from '../loi/hinh-hoc-cad';
import * as TS from './trinh-sua';
import { hoi, nut, oChon, oChu, oSo, oTich, oTruot, tao } from './dom';
import { chuoiNhiPhan, lonNhat, nhoNhat, noiVao } from '../loi/mang';
import { api, kho, NHAN_CAP, NHAN_CAP_CHON, NHAN_MAT, NHAN_MAT_NEN, NHAN_VUNG, type CongCu, type DiaDanhMay, type DuongHien } from './chung';
import type { NguCanh } from './ngu-canh';
import { thuGonKhoi } from './khoi-thu';
import { dungFormDong } from './form-dong';
import { dmCua, ldCua, nhanMuc } from '../loi/luoc-do-form';
import { khoiTrongVung } from './trong-vung';
import * as L from '../loi/loc-chon-studio';
import { KICH_CONG_TRINH } from '../loi/cong-trinh';
import { NHAN_CHE_DO_DAT } from '../loi/dung-3d-studio';
import { GIOI_HAN_MB, NHAN_VL_MB, type VatLieuMb } from '../loi/mat-bang';
import { GOI_Y_DIEM_VK, MAC_DINH_VK, NHAN_MAU_VK, NHAN_MUI_TEN_VK, NHAN_NET_VK, NHAN_VK, SO_DIEM_VK, soODo, type GocODo } from '../loi/vach-ke-mat';
import { dienTich } from '../loi/kiem-the-gioi';
import { boTriThang, BAC_DI_DUOC, GIOI_HAN_THANG, NHAN_VL_THANG, type DoanThang, type VatLieuThang } from '../loi/cau-thang';
import { CACH_COT, GIOI_HAN_NM, KHE_VAN, mucSan, NANG_NM, NHAN_KIEU_NM, NHAN_SAN_NM, NHAN_VL_COT, viTriCot, type KieuNm, type SanNm, type VlCot } from '../loi/nen-mong';
import { canhO, GIOI_HAN_CO, NHAN_KIEU_CO, type KieuCo as KieuCoRai } from '../loi/co-rai';
import { khoiBoCucCvn } from './bo-cuc-cvn';

export const khoiThanhPhan = (nc: NguCanh) => {
  /**
   * E6: CHIA ĐỀU một tuyến (đường / hạ tầng) thành N đoạn bằng nhau - chèn điểm chia vào tuyến, giữ nguyên hình.
   * Chia theo mỗi d mét cũng dùng chung ô này (đổi đơn vị bằng ô chọn).
   */
  const khoiChiaDeu = (id: string, diem: ReadonlyArray<[number, number]>) => {
    const o = { kieu: 'phan' as 'phan' | 'moi', gt: 4 };
    return tao('div', { lop: 'hang' },
      oChon('Chia theo', o.kieu, { phan: 'Số phần bằng nhau', moi: 'Mỗi ... mét' }, (v) => { o.kieu = v; o.gt = v === 'phan' ? 4 : 20; nc.veBangTrai(); }),
      oSo(o.kieu === 'phan' ? 'Số phần' : 'Mỗi (m)', o.gt, (v) => { o.gt = o.kieu === 'phan' ? Math.max(2, Math.min(200, Math.round(v))) : Math.max(0.5, v); }, { min: 0.5, buoc: o.kieu === 'phan' ? 1 : 1 }),
      nut('Chia đều', () => {
        const moi = chenDiemChia(diem, o.kieu === 'phan' ? { phan: o.gt } : { moi: o.gt });
        if (moi.length <= diem.length) { nc.bao('Không chèn được điểm chia nào (số phần / khoảng cách không hợp lệ hoặc trùng đỉnh có sẵn).'); return; }
        nc.apLenh(TS.thayHinh(nc.ds, id, moi));
        nc.bao(`Đã chia đều: ${moi.length - diem.length} điểm chia mới, tuyến còn nguyên hình.`);
      }, 'nho', 'Chèn các điểm chia vào tuyến (hình không đổi) - để đặt cột / cây / biển đúng khoảng cách'));
  };

  // ---- E2b: CHẾ ĐỘ THÀNH PHẦN (đỉnh / cạnh / mặt) - các thao tác đều qua hàm THUẦN `bien-doi-hinh.ts`, một bước hoàn tác mỗi lần.
  const datTP = (m: BD.CheDoTP | null) => {
    if (m && !nc.coTP()) { nc.bao('Chọn MỘT đường / hạ tầng / nhà / vùng vẽ mới (công cụ Chọn) rồi bấm 1 / 2 / 3.'); return; }
    if (m === 'mat' && !nc.khepChon()) { nc.bao('Chế độ Mặt chỉ cho nhà / vùng (hình khép kín) - tuyến dùng Đỉnh (1) / Cạnh (2).'); return; }
    const cu = nc.cheDoTP;
    nc.cheDoTP = m; nc.dinhChon = -1; nc.doanChon = -1;
    // Đổi Đỉnh <-> Cạnh giữ phần đã chọn khi đổi được (cạnh -> hai đầu; đỉnh -> cạnh có cả hai đầu chọn).
    const h = nc.hinhChon(); const n = h?.length ?? 0; const khep = nc.khepChon();
    if (m === 'dinh' && cu === 'canh') nc.tpDinh = BD.dinhCuaCanh(nc.tpCanh, n, khep);
    else if (m === 'canh' && cu === 'dinh') { const s2 = new Set(nc.tpDinh); nc.tpCanh = Array.from({ length: BD.soCanh(n, khep) }, (_, i) => i).filter((i) => s2.has(i) && s2.has((i + 1) % n)); }
    else if (m === 'mat') nc.tpDinh = Array.from({ length: n }, (_, i) => i);
    else if (m !== cu) { nc.tpDinh = []; nc.tpCanh = []; }
    nc.bao(m ? `Chế độ ${BD.NHAN_TP[m].toUpperCase()}: ${m === 'mat' ? 'cả mặt đang chọn - kéo tay cầm để dời / xoay' : `bấm ${m === 'dinh' ? 'đỉnh' : 'chấm giữa cạnh'}, Shift + bấm / kéo khung chọn nhiều, Ctrl + bấm bỏ, Ctrl+A tất cả`}; Esc thoát.` : 'Đã thoát chế độ thành phần.');
    nc.veChon(); nc.veBangTrai();
  };
  /** Áp một phép thuần lên các đỉnh chọn của hình đang chọn. */
  const bienDoiTP = (f: (h: Diem[], idx: number[], khep: boolean) => BD.KetQuaTP, viec: string) => {
    const h = nc.hinhChon(); const idx = nc.dinhTP();
    if (!h || !nc.tpBat() || !idx.length) { nc.bao(nc.tpBat() ? `Chọn đỉnh / cạnh trước để ${viec}.` : `Bấm 1 / 2 / 3 (chế độ thành phần) rồi chọn đỉnh để ${viec}.`); return; }
    const r = f(h, idx, nc.khepChon());
    if (!r.hinh) { nc.bao(`Không ${viec} được: ${r.loi}.`); return; }
    if (nc.apLenh(TS.thayHinh(nc.ds, nc.chon!.id, r.hinh))) nc.bao(`Đã ${viec} ${idx.length} đỉnh.`);
  };
  const chenTP = () => {
    const h = nc.hinhChon();
    if (!h || !nc.tpBat()) { nc.bao('Bấm 2 (chế độ Cạnh) rồi chọn cạnh để chèn đỉnh.'); return; }
    const n = h.length; const khep = nc.khepChon(); const s2 = new Set(nc.tpDinh);
    const canh = nc.cheDoTP === 'canh' ? nc.tpCanh : Array.from({ length: BD.soCanh(n, khep) }, (_, i) => i).filter((i) => s2.has(i) && s2.has((i + 1) % n));
    const r = BD.chenGiuaCanh(h, canh, khep);
    if ('loi' in r) { nc.bao('Chọn cạnh (phím 2) hoặc hai đỉnh liền nhau để chèn đỉnh giữa.'); return; }
    if (!nc.apLenh(TS.thayHinh(nc.ds, nc.chon!.id, r.hinh))) return;
    nc.cheDoTP = 'dinh'; nc.tpDinh = r.moi; nc.tpCanh = [];
    nc.veChon(); nc.veBangTrai();
    nc.bao(`Đã chèn ${r.moi.length} đỉnh (đang chọn các đỉnh mới - chế độ Đỉnh).`);
  };
  const xoaTP = () => {
    const h = nc.hinhChon(); const idx = nc.dinhTP();
    if (!h || !nc.tpBat() || !idx.length) { nc.bao('Chọn đỉnh / cạnh trước để xóa.'); return; }
    if (nc.cheDoTP === 'mat') { nc.apLenh(TS.xoaDoiTuong(nc.ds, nc.chon!.id)); nc.datChon(null); nc.bao('Đã xóa cả mặt (đối tượng).'); return; }
    // Một cạnh của TUYẾN = xóa đoạn (tách thành hai tuyến, như E0).
    if (nc.cheDoTP === 'canh' && !nc.khepChon() && nc.tpCanh.length === 1) { nc.doanChon = nc.tpCanh[0]; xoaDoanChon(); return; }
    const r = BD.xoaCacDinh(h, idx, nc.khepChon());
    if (!r.hinh) { nc.bao(`Không xóa được: ${r.loi}.`); return; }
    if (!nc.apLenh(TS.thayHinh(nc.ds, nc.chon!.id, r.hinh))) return;
    nc.tpDinh = []; nc.tpCanh = [];
    nc.veChon(); nc.veBangTrai();
    nc.bao(`Đã xóa ${idx.length} đỉnh.`);
  };
  const lenhTP = (l: LenhTP) => {
    if (l === 'tp-chen') chenTP();
    else if (l === 'tp-xoa') xoaTP();
    else datTP(({ 'tp-dinh': 'dinh', 'tp-canh': 'canh', 'tp-mat': 'mat' } as const)[l]);
  };
  /** Khối "Thành phần" ở bảng một đối tượng có hình. */
  const khoiTP = (): HTMLElement => {
    const o = { dx: 0, dz: 0, goc: 15, ti: 100 };
    const n = nc.dinhTP().length;
    const dang = nc.tpBat();
    const nutCd = (m: BD.CheDoTP, phim: string) => { const b = nut(`${BD.NHAN_TP[m]} (${phim})`, () => datTP(nc.cheDoTP === m ? null : m), 'nho'); b.setAttribute('aria-pressed', String(dang && nc.cheDoTP === m)); return b; };
    return tao('details', { lop: 'thanh-phan', open: dang },
      tao('summary', { textContent: dang ? `Thành phần: ${BD.NHAN_TP[nc.cheDoTP!]} · ${n} đỉnh chọn${nc.cheDoTP === 'canh' ? ` (${nc.tpCanh.length} cạnh)` : ''}` : 'Thành phần (đỉnh / cạnh / mặt)' }),
      tao('div', { lop: 'hang' }, nutCd('dinh', '1'), nutCd('canh', '2'), nc.khepChon() ? nutCd('mat', '3') : '', dang ? nut('Thoát (Esc)', () => datTP(null), 'nho') : ''),
      dang ? tao('div', { lop: 'luoi-2' },
        oSo('Dời đông (m)', o.dx, (v) => { o.dx = v; }, { buoc: 1 }), oSo('Dời nam (m)', o.dz, (v) => { o.dz = v; }, { buoc: 1 }),
        oSo('Xoay (độ)', o.goc, (v) => { o.goc = v; }, { buoc: 15 }), oSo('Tỉ lệ (%)', o.ti, (v) => { o.ti = v; }, { min: 1, max: 1000, buoc: 5 })) : '',
      dang ? tao('div', { lop: 'hang' },
        nut('Dời', () => bienDoiTP((h, i, k) => BD.dichDinh(h, i, o.dx, o.dz, k), 'dời'), 'nho'),
        nut('Xoay', () => bienDoiTP((h, i, k) => BD.xoayDinh(h, i, (o.goc * Math.PI) / 180, k), 'xoay'), 'nho'),
        nut('Co giãn', () => bienDoiTP((h, i, k) => BD.coGianDinh(h, i, o.ti / 100, o.ti / 100, k), 'co giãn'), 'nho'),
        nut('Lật đông-tây', () => bienDoiTP((h, i, k) => BD.latDinh(h, i, 'dong-tay', k), 'lật đông-tây'), 'nho'),
        nut('Lật bắc-nam', () => bienDoiTP((h, i, k) => BD.latDinh(h, i, 'bac-nam', k), 'lật bắc-nam'), 'nho')) : '',
      dang ? tao('div', { lop: 'hang' }, nut('Chèn đỉnh giữa', chenTP, 'nho'), nut('Xóa đỉnh chọn', xoaTP, 'nho nguy'),
        nc.cheDoTP === 'dinh' ? nut('Chọn hết (Ctrl+A)', () => { nc.tpDinh = nc.hinhChon()!.map((_, i) => i); nc.veChon(); nc.veBangTrai(); }, 'nho') : '') : '',
      tao('p', { lop: 'tam', textContent: dang ? 'Shift + bấm: thêm / bỏ; Ctrl + bấm: bỏ; Ctrl+A: mọi nút; kéo khung: chọn trong khung (Shift thêm, Ctrl bỏ); kéo đỉnh chọn hoặc ô vuông = dời, kéo vòng = xoay quanh tâm (X bắt lưới). Hình khép bị tự cắt thì bị chặn.' : 'Công cụ Chọn + một hình: phím 1 / 2 / 3 = đỉnh / cạnh / mặt (ngoài đó vẫn là công cụ vẽ).' }));
  };
  /** E2a: lệnh thẻ Sửa của ribbon. */
  const suaRibbon = (l: LenhSua) => {
    // E2b: đang ở chế độ thành phần thì lật / co giãn áp lên CÁC ĐỈNH CHỌN.
    if (nc.tpBat() && (l === 'sua-lat-dong-tay' || l === 'sua-lat-bac-nam')) { const kieu = l === 'sua-lat-dong-tay' ? 'dong-tay' : 'bac-nam'; bienDoiTP((h, i, k) => BD.latDinh(h, i, kieu, k), kieu === 'dong-tay' ? 'lật đông-tây' : 'lật bắc-nam'); return; }
    if (nc.tpBat() && l === 'sua-co-gian') { nc.moKhoi('thanh-phan', 'co giãn'); return; }
    if (l === 'sua-lat-duong' || l === 'sua-xoay-diem') { nc.batDauLayDiem(l === 'sua-lat-duong' ? 'lat' : 'xoay'); return; }
    if (l === 'sua-day-mat') { nc.moKhoi('day-mat', 'đẩy mặt (chọn một nhà mới / vùng / công trình tham số)'); return; }
    const ids = nc.idDangChon();
    if (!ids.length) { nc.bao('Chọn đối tượng trước (bấm; Shift + bấm / kéo khung để chọn nhiều).'); return; }
    if (l === 'sua-lat-dong-tay') nc.latChon('dong-tay');
    else if (l === 'sua-lat-bac-nam') nc.latChon('bac-nam');
    else if (l === 'sua-co-gian') nc.moKhoi('bien-doi', 'co giãn');
    else if (l === 'sua-mang') { if (ids.length > 1) nc.bao('Mảng áp cho MỘT đối tượng - bấm chọn một.'); else nc.moKhoi('mang', 'tạo mảng'); }
    else if (l === 'sua-phan-bo-x' || l === 'sua-phan-bo-z') { if (ids.length < 3) nc.bao('Phân bố đều cần từ 3 đối tượng.'); else nc.apLenh(CN.phanBoDeu(nc.ds, ids, l === 'sua-phan-bo-x' ? 'x' : 'z')); }
    else if (ids.length < 2) nc.bao('Căn cần từ 2 đối tượng (Shift + bấm để chọn thêm).');
    else nc.apLenh(CN.canChinh(nc.ds, ids, ({ 'sua-can-tay': 'trai', 'sua-can-dong': 'phai', 'sua-can-bac': 'bac', 'sua-can-nam': 'nam' } as const)[l]));
  };
  /** Bảng khi chọn NHIỀU đối tượng: xóa, nhân bản, dời, xoay quanh tâm, căn / phân bố, nhóm. */
  const bangNhieu = (): Array<Node | string | null | false> => {
    const ids = nc.idDangChon();
    const o = { dx: 0, dz: 0, goc: 0, nhom: '' };
    const tam = (() => { const v = ids.map((id) => nc.opCua(id)).filter((t): t is ThaoTac => Boolean(t)).map(CN.viTriOp).filter((x): x is [number, number] => Boolean(x)); return v.length ? [v.reduce((a, p) => a + p[0], 0) / v.length, v.reduce((a, p) => a + p[1], 0) / v.length] as Diem : null; })();
    const apMoi = (f: (t: ThaoTac) => ThaoTac) => nc.apLenh(nc.ds.map((t) => (ids.includes(t.id) ? f(t) : t)));
    return [
      tao('h2', { textContent: `Đang chọn ${ids.length} đối tượng` }),
      tao('ul', { lop: 'ds' }, ...ids.slice(0, 30).map((id) => { const t = nc.opCua(id); return tao('li', { textContent: t ? `${nc.tenOp(t)} · ${TS.NHAN_LOAI[t.loai]}` : id }); })),
      tao('div', { lop: 'hang' },
        nut('Nhân bản (Ctrl+D)', () => { const r = CN.nhanBan(nc.ds, ids); nc.apLenh(r.ds); nc.chonNhieu(r.moi); }),
        nut('Xóa tất cả', () => { let r = nc.ds; for (const id of ids) r = TS.xoaDoiTuong(r, id); nc.apLenh(r); nc.datChon(null); }, 'nguy')),
      ...(() => {
        // Đợt 9 Q17: HAI vùng -> phép hợp / giao / trừ / phần không chung (kết quả thay vùng A; mảnh thừa thành vùng mới cùng loại).
        const v2 = ids.map((id) => nc.opCua(id)).filter((t): t is Extract<ThaoTac, { loai: 'vung' }> => t?.loai === 'vung');
        if (v2.length !== 2) return [];
        const [A, B] = v2;
        const ap = (k: PhepVung) => {
          let r: ReturnType<typeof phepVung>;
          try { r = phepVung(k, { vong: A.vong, lo: A.lo ?? [] }, { vong: B.vong, lo: B.lo ?? [] }); } catch { nc.bao('Không tính được (viền vùng tự cắt?) - sửa vùng rồi thử lại.'); return; }
          if (!r.length) { nc.bao('Kết quả rỗng (hai vùng không có phần chung?).'); return; }
          let moi: ThaoTac[] = nc.ds.map((t) => (t.id === A.id ? { ...A, vong: r[0].vong, lo: r[0].lo.length ? r[0].lo : undefined } : t));
          if (k === 'hop' || k === 'cat') moi = TS.xoaDoiTuong(moi, B.id);
          for (const m of r.slice(1)) { moi = TS.themVung(moi, A.kieu, m.vong); if (m.lo.length) { const id2 = moi[moi.length - 1].id; moi = moi.map((t) => (t.id === id2 && t.loai === 'vung' ? { ...t, lo: m.lo } : t)); } }
          nc.apLenh(moi); nc.datChon({ kieu: 'tao', id: A.id }); nc.bao(`${NHAN_PHEP[k]}: ${r.length} vùng.`);
        };
        return [tao('h3', { textContent: `Phép vùng (A = "${nc.tenOp(A)}", B = "${nc.tenOp(B)}")` }), tao('div', { lop: 'hang' }, ...(Object.keys(NHAN_PHEP) as PhepVung[]).map((k) => nut(NHAN_PHEP[k], () => ap(k), 'nho')))];
      })(),
      tao('h3', { textContent: 'Dời / xoay cả nhóm' }),
      tao('div', { lop: 'luoi-2' }, oSo('Dời đông (m)', 0, (v) => { o.dx = v; }, { buoc: 1 }), oSo('Dời nam (m)', 0, (v) => { o.dz = v; }, { buoc: 1 }), oSo('Xoay quanh tâm (độ)', 0, (v) => { o.goc = v; }, { buoc: 15 })),
      tao('div', { lop: 'hang' },
        nut('Dời', () => apMoi((t) => CN.dichOp(t, o.dx, o.dz))),
        tam ? nut('Xoay', () => apMoi((t) => CN.xoayOp(t, tam[0], tam[1], (o.goc * Math.PI) / 180))) : ''),
      nc.khoiLatCoGian(),
      tao('h3', { textContent: 'Căn / phân bố đều (theo tâm)' }),
      tao('div', { lop: 'hang' }, ...([['trai', 'Căn tây'], ['phai', 'Căn đông'], ['bac', 'Căn bắc'], ['nam', 'Căn nam'], ['giua-x', 'Giữa (đông-tây)'], ['giua-z', 'Giữa (bắc-nam)']] as const).map(([k, n]) => nut(n, () => nc.apLenh(CN.canChinh(nc.ds, ids, k)), 'nho')),
        nut('Phân bố đều đông-tây', () => nc.apLenh(CN.phanBoDeu(nc.ds, ids, 'x')), 'nho'), nut('Phân bố đều bắc-nam', () => nc.apLenh(CN.phanBoDeu(nc.ds, ids, 'z')), 'nho')),
      tao('h3', { textContent: 'Nhóm (thư mục ở Cây đối tượng)' }),
      oChu('Tên nhóm', '', (v) => { o.nhom = v; }, 60),
      tao('div', { lop: 'hang' }, nut('Nhóm lại', () => { if (o.nhom) nc.apLenh(CN.datNhom(nc.ds, ids, o.nhom)); else nc.bao('Nhập tên nhóm.'); }), nut('Rã nhóm', () => nc.apLenh(CN.datNhom(nc.ds, ids, null)))),
      tao('div', { lop: 'hang' },
        nut('Ẩn các đối tượng này', () => { for (const id of ids) nc.anDT.add(id); nc.luuBo(); nc.datChon(null); nc.apDs(nc.ds); }),
        nut('Khóa', () => { for (const id of ids) nc.khoaDT.add(id); nc.luuBo(); nc.datChon(null); }),
        nut('Bỏ chọn tất cả', () => { nc.chonThem = []; nc.datChon(null); })),
      tao('p', { lop: 'tam', textContent: 'Shift + bấm: chọn thêm; kéo trên nền: chọn khung (Shift thêm, Ctrl bỏ); Ctrl + bấm: bỏ chọn một; Delete: xóa cả nhóm.' }),
    ];
  };
  /** Khối THUỘC TÍNH CHUNG (Inspector) cho một thao tác tạo: tên, nhóm, thẻ, thanh trượt dời / xoay / cao / tỉ lệ (bóng mờ bản gốc khi kéo), mảng. */
  const khoiChung = (t: ThaoTac): HTMLElement => {
    const o = t as ThaoTac & { ten?: string | null; nhom?: string; the?: string[]; y?: number; co?: number };
    const v = CN.viTriOp(t);
    const tt = { dx: 0, dz: 0, goc: 0, y: 0, co: 1 };
    const bienDoi = (): ThaoTac => {
      let r = CN.dichOp(t, tt.dx, tt.dz);
      if (tt.goc && v) r = CN.xoayOp(r, v[0] + tt.dx, v[1] + tt.dz, (tt.goc * Math.PI) / 180);
      if (r.loai === 'them') { if (tt.y) r = { ...r, y: Math.round(((r.y ?? nc.cao(r.x, r.z)) + tt.y) * 100) / 100 }; if (tt.co !== 1) r = { ...r, co: Math.round(r.co * tt.co * 1000) / 1000 }; }
      return r;
    };
    const hinh = (x: ThaoTac): Diem[] => { const h = TS.hinhCua(x); if (h) return h; const p = CN.viTriOp(x)!; return Array.from({ length: 20 }, (_, i): Diem => [p[0] + Math.cos((i / 20) * Math.PI * 2) * 3, p[1] + Math.sin((i / 20) * Math.PI * 2) * 3]); };
    const xemTruoc = () => { nc.huy(nc.nhomVe); if (!v) return; nc.nhomVe.add(nc.net(hinh(t), '#64748b', t.loai !== 'them-duong', 1.5)); nc.nhomVe.add(nc.net(hinh(bienDoi()), '#f8fafc', t.loai !== 'them-duong', 2.5)); };
    const truot = (nhan: string, k: keyof typeof tt, min: number, max: number, buoc: number, md: number) => {
      const i = tao('input', { type: 'range', min: String(min), max: String(max), step: String(buoc), value: String(md) });
      const so = tao('span', { lop: 'tam', textContent: String(md) });
      i.addEventListener('input', () => { tt[k] = Number(i.value); so.textContent = i.value; xemTruoc(); });
      // Nhấp đúp về giá trị gốc; thả = MỘT bước hoàn tác.
      i.addEventListener('dblclick', () => { i.value = String(md); tt[k] = md; so.textContent = String(md); xemTruoc(); });
      i.addEventListener('change', () => { const r = bienDoi(); nc.huy(nc.nhomVe); if (JSON.stringify(r) !== JSON.stringify(t)) nc.apLenh(nc.ds.map((x) => (x.id === t.id ? r : x))); });
      return tao('label', { lop: 'truot' }, nhan, i, so);
    };
    const m = { n: 5, dx: 10, dz: 0, nv: 6, r: 20 };
    return tao('div', { lop: 'o chung' },
      tao('h3', { textContent: 'Thuộc tính chung' }),
      tao('p', { lop: 'tam', textContent: `${TS.NHAN_LOAI[t.loai]} · mã ${t.id}${v ? ` · tâm (${v[0].toFixed(1)}, ${v[1].toFixed(1)})` : ''}${TS.hinhCua(t) ? ` · ${TS.hinhCua(t)!.length} đỉnh` : ''}` }),
      !('ten' in o) || t.loai === 'them' ? oChu('Tên', o.ten ?? '', (x) => nc.apLenh(TS.suaThuocTinh(nc.ds, t.id, { ten: x || undefined })), 120) : '',
      oChu('Nhóm (thư mục)', o.nhom ?? '', (x) => nc.apLenh(CN.datNhom(nc.ds, [t.id], x || null)), 60),
      oChu('Thẻ (cách nhau dấu phẩy)', (o.the ?? []).join(', '), (x) => nc.apLenh(TS.suaThuocTinh(nc.ds, t.id, { the: x.split(',').map((q) => q.trim().toLowerCase()).filter(Boolean).slice(0, 12) })), 400),
      v ? tao('div', { lop: 'khoi-truot' },
        truot('Dời đông (m)', 'dx', -50, 50, 0.5, 0), truot('Dời nam (m)', 'dz', -50, 50, 0.5, 0), truot('Xoay thêm (độ)', 'goc', -180, 180, 5, 0),
        t.loai === 'them' ? truot('Nâng cao độ (m)', 'y', -20, 20, 0.1, 0) : '', t.loai === 'them' ? truot('Tỉ lệ (lần)', 'co', 0.1, 5, 0.05, 1) : '') : '',
      tao('p', { lop: 'tam', textContent: 'Kéo thanh trượt: bản gốc hiện MỜ để so; thả = một bước hoàn tác; nhấp đúp = về 0.' }),
      v && !BD.lyDoKhongBienDoi(t) ? nc.khoiLatCoGian() : '',
      v ? tao('details', { lop: 'mang' }, tao('summary', { textContent: 'Mảng / nhân bản' }),
        tao('div', { lop: 'luoi-2' }, oSo('Số bản (kể cả gốc)', m.n, (x) => { m.n = Math.max(2, Math.min(100, Math.round(x))); }, { min: 2, max: 100, buoc: 1 }), oSo('Cách đông (m)', m.dx, (x) => { m.dx = x; }, { buoc: 1 }), oSo('Cách nam (m)', m.dz, (x) => { m.dz = x; }, { buoc: 1 })),
        nut('Mảng thẳng', () => nc.apLenh(CN.mangThang(nc.ds, t.id, m.n, m.dx, m.dz))),
        tao('div', { lop: 'luoi-2' }, oSo('Số bản vòng', m.nv, (x) => { m.nv = Math.max(2, Math.min(100, Math.round(x))); }, { min: 2, max: 100, buoc: 1 }), oSo('Bán kính vòng (m)', m.r, (x) => { m.r = Math.max(1, x); }, { min: 1, buoc: 1 })),
        nut('Mảng vòng (tâm ở phía bắc bán kính)', () => nc.apLenh(CN.mangVong(nc.ds, t.id, m.nv, v[0], v[1] - m.r))),
        nut('Nhân bản (Ctrl+D)', () => { const r = CN.nhanBan(nc.ds, [t.id]); nc.apLenh(r.ds); nc.chonNhieu(r.moi); })) : '',
      tao('div', { lop: 'hang' },
        nc.quyen.coMay ? nut('Lịch sử đối tượng', async () => {
          const r = await api<Array<{ so: number | null; kieu: string; nguoi: string; luc: string; truoc: string | null; sau: string | null }>>(`/api/studio/nhat-ky-doi-tuong?ma=${encodeURIComponent(t.id)}`);
          const dsN = r.data ?? [];
          const k2 = tao('details', { open: true }, tao('summary', { textContent: `Lịch sử xuất bản của ${t.id} (${dsN.length})` }), ...dsN.map((x) => tao('details', {}, tao('summary', { textContent: `#${x.so ?? '?'} · ${x.kieu} · ${x.nguoi} · ${x.luc}` }), tao('pre', { lop: 'truoc-sau', textContent: `TRƯỚC: ${x.truoc ?? '(chưa có)'}\nSAU: ${x.sau ?? '(đã xóa)'}` }))));
          document.querySelector('#bang-trai .chung')?.append(k2);
        }, 'nho') : '',
        nut('Chọn tất cả cùng loại', () => nc.chonNhieu(nc.ds.filter((x) => x.loai === t.loai && (t.loai !== 'them' || (x as { mo?: string }).mo === (t as { mo?: string }).mo)).map((x) => x.id))),
        nut('Ẩn', () => { nc.anDT.add(t.id); nc.luuBo(); nc.datChon(null); nc.apDs(nc.ds); }), nut('Khóa', () => { nc.khoaDT.add(t.id); nc.luuBo(); nc.datChon(null); nc.bao('Đã khóa - mở khóa ở Cây đối tượng.'); }),
        t.loai === 'them' ? oTich('Bám mặt (mái, sàn, cầu) khi thả tay cầm', nc.bamMat, (x) => { nc.bamMat = x; try { kho?.setItem('ban-do-3d.studio-bam-mat', x ? '1' : '0'); } catch { /* riêng tư */ } }) : '',
        t.loai === 'them' ? oChon('Trục tay cầm', nc.gizmo.space, { world: 'Thế giới', local: 'Cục bộ (theo vật)' }, (x) => { nc.gizmo.setSpace(x); }) : ''),
    );
  };
  // ST1 (b): khối công cụ ít dùng thành accordion đóng mặc định (nhớ trạng thái) - `khoi-thu.ts`.
  const ghiBang = (ra: Array<Node | string | null | false>) => { const b = hoi('#bang-trai'); b.replaceChildren(...ra.filter((x): x is Node | string => x !== null && x !== false)); thuGonKhoi(b); };
  const vuongGocChon = () => {
    const t = nc.chon?.kieu === 'tao' ? nc.opCua(nc.chon.id) : undefined;
    if (!t || (t.loai !== 'them-nha' && t.loai !== 'vung')) { nc.bao('Chọn một nhà mới hoặc vùng để vuông góc.'); return; }
    const v = vuongGoc(t.vong);
    if (!v) { nc.bao('Hình này không vuông góc được (góc quá lệch khỏi 90 độ).'); return; }
    nc.apLenh(TS.thayHinh(nc.ds, t.id, v));
  };
  /** E0: xóa ĐOẠN đang chọn của tuyến -> tối đa hai tuyến (phần < 2 điểm bị bỏ). Không có đoạn chọn -> false. */
  const xoaDoanChon = (): boolean => {
    if (nc.chon?.kieu !== 'tao' || nc.doanChon < 0) return false;
    const r = TS.xoaDoan(nc.ds, nc.chon.id, nc.doanChon);
    nc.doanChon = -1;
    if (!r) return false;
    if (!nc.apLenh(r.ds)) return true;
    nc.datChon(r.ids.length ? { kieu: 'tao', id: r.ids[0] } : null);
    nc.bao(r.ids.length === 2 ? 'Đã xóa đoạn - tuyến tách thành hai.' : r.ids.length ? 'Đã xóa đoạn đầu / cuối.' : 'Đã xóa đoạn - tuyến còn quá ngắn nên bị bỏ.');
    return true;
  };
  const xoaDinhChon = (): boolean => {
    const h = nc.hinhChon();
    if (!h || nc.dinhChon < 0) return false;
    const tuyen = nc.chon?.kieu === 'tao' ? nc.opCua(nc.chon.id) : undefined;
    if (tuyen?.loai === 'them-duong' || tuyen?.loai === 'ha-tang') {
      // E0: xóa đỉnh của tuyến giữ MỘT tuyến; còn < 2 điểm thì bỏ tuyến.
      const r = TS.xoaDinhTuyen(nc.ds, tuyen.id, nc.dinhChon);
      nc.dinhChon = -1;
      if (r && nc.apLenh(r.ds) && !r.ids.length) { nc.datChon(null); nc.bao('Tuyến còn dưới 2 điểm nên đã bỏ.'); }
      return true;
    }
    if (h.length <= (nc.khepChon() ? 3 : 2)) { nc.bao('Không xóa được: đối tượng còn quá ít đỉnh.'); return true; }
    const i = nc.dinhChon;
    nc.dinhChon = -1;
    nc.apLenh(TS.thayHinh(nc.ds, nc.chon!.id, h.filter((_, k) => k !== i)));
    return true;
  };
  nc.veBangTrai = () => {
    // E1b: thẻ ngữ cảnh theo phần chọn (Định dạng nhà / Thành phần / Mô hình).
    const opC = nc.chon?.kieu === 'tao' ? nc.opCua(nc.chon.id) : undefined;
    const khi = new Set<KhiNgu>();
    if (opC?.loai === 'them-nha' || opC?.loai === 'cong-trinh-ts') khi.add('nha');
    if (nc.coTP()) khi.add('thanh-phan');
    if (opC?.loai === 'them' || nc.chon?.kieu === 'cong-trinh') khi.add('mo-hinh');
    nc.ribbon.datNguCanh(khi);
    if (nc.cc === 'chon' && nc.chon && nc.chonThem.length && !(nc.laTuyen(nc.chon) && nc.chonThem.every(nc.laTuyen))) { ghiBang(bangNhieu()); return; }
    if (nc.cc === 'chon' && nc.chon && nc.chonThem.length) {
      const ds2 = [nc.chon, ...nc.chonThem].map(nc.thongTinTuyen).filter((x): x is NonNullable<ReturnType<typeof nc.thongTinTuyen>> => Boolean(x));
      const ra: Array<Node | string | null | false> = [
        tao('h2', { textContent: `Đang chọn ${ds2.length} tuyến` }),
        tao('ul', { lop: 'ds' }, ...ds2.map((x, i) => tao('li', { textContent: `${i === 0 ? '(đầu) ' : ''}${x.ten ?? 'Đường chưa có tên'} · ${NHAN_CAP[x.cap as CapDuong] ?? x.cap}` }))),
        tao('p', { lop: 'tam', textContent: 'Shift + bấm: chọn thêm. Ctrl + bấm tuyến đang chọn: bỏ chọn. Gộp: hai tuyến liền nhau (đầu cách đầu tối đa 3 m), tuyến mới theo kiểu tuyến chọn ĐẦU.' }),
      ];
      if (ds2.length === 2 && nc.quyen.sua) {
        const g = TS.gopHaiTuyen(nc.ds, ds2[0], ds2[1]);
        ra.push(g ? nut('Gộp hai tuyến', () => { nc.apLenh(g.ds); nc.chonThem = []; nc.datChon({ kieu: 'tao', id: g.id }); nc.bao('Đã gộp thành một tuyến (theo kiểu tuyến chọn đầu).'); }, 'chinh') : tao('p', { lop: 'canh-bao', textContent: `Hai tuyến không liền nhau (đầu cách đầu quá ${TS.KHOANG_GOP} m) - chưa gộp được.` }));
      }
      ra.push(nut('Bỏ chọn tất cả', () => { nc.chonThem = []; nc.datChon(null); }));
      ghiBang(ra);
      return;
    }
    if (nc.cc !== 'chon' && !(nc.cc === 'mo-hinh' && nc.chon)) {
      const tieuDe: Record<CongCu, string> = { chon: '', diem: 'Điểm - địa danh mới', duong: 'Vẽ đường mới', vung: 'Vẽ vùng', nha: 'Vẽ nhà mới', 'mo-hinh': 'Đặt mô hình 3D', 'dia-hinh': 'Bút địa hình', 'ha-tang': 'Hạ tầng theo tuyến', 'hu-hong': 'Hư hỏng mặt đường', 'cong-trinh': 'Công trình tham số', rai: 'Rải cây / đá', do: 'Đo đạc', 'mat-bang': 'Mặt bằng', 'vach-ke': 'Vạch kẻ mặt đường', 'cau-thang': 'Cầu thang', 'nen-mong': 'Nền móng + sàn', 'co-rai': 'Rải thảm cỏ' };
      const ra: Array<Node | string | null | false> = [tao('h2', { textContent: tieuDe[nc.cc] })];
      if (nc.cc === 'duong') ra.push(oChon('Loại đường', nc.tuyChon.cap, NHAN_CAP_CHON, (v) => { nc.tuyChon.cap = v; }), oTich('Bám vào đường có sẵn (giữ Alt để tắt tạm)', nc.tuyChon.bam, (v) => { nc.tuyChon.bam = v; }), tao('p', { lop: 'tam', textContent: 'Đầu và cuối đường nên bám vào đường khác - nếu không, bộ kiểm báo "đường cụt".' }));
      if (nc.cc === 'nha') ra.push(oChon('Loại công trình', nc.tuyChon.kieuNha, { nha: 'Nhà', chua: 'Chùa / đình' }, (v) => { nc.tuyChon.kieuNha = v; }), oSo('Chiều cao (m)', nc.tuyChon.caoNha, (v) => { nc.tuyChon.caoNha = Math.max(2, Math.min(120, v)); }, { min: 2, max: 120, buoc: 0.5 }), tao('p', { lop: 'tam', textContent: 'Gợi ý: nhà 1 tầng 4,5 m; mỗi tầng thêm 3,3 m.' }), oTich('Tự vuông góc khi vẽ xong (Q)', nc.tuyChon.tuVuong, (v) => { nc.tuyChon.tuVuong = v; nc.capNhatGoiY(); }));
      if (nc.cc === 'vung') ra.push(oChon('Loại vùng', nc.tuyChon.kieuVung, NHAN_VUNG, (v) => { nc.tuyChon.kieuVung = v; }));
      if (nc.cc === 'ha-tang') ra.push(oChon('Loại', nc.tuyChon.kieuHt, NHAN_HT, (v) => { nc.tuyChon.kieuHt = v; nc.capNhatGoiY(); nc.veDangVe(); }), tao('p', { lop: 'tam', textContent: 'Cầu: hai đầu đặt lên đường / bờ hai bên, mặt cầu tự nối hai đầu và có trụ. Mương / sông: vẽ theo tim dòng nước.' }));
      if (nc.cc === 'cong-trinh') {
        const o = nc.tuyChon.ct;
        ra.push(oChon('Mẫu', nc.tuyChon.mauNhanh, { nha: 'Nhà tham số', 'vong-xoay': 'Vòng xoay (đường một chiều + đảo cây)', 'cong-vien': 'Công viên (vườn + lối đi gạch + cỏ)', 'pin-mat-troi': 'Cụm pin mặt trời (4 hàng)', 'cong-chao': 'Cổng chào' }, (v) => { nc.tuyChon.mauNhanh = v; nc.veBangTrai(); }));
        if (nc.tuyChon.mauNhanh === 'nha') ra.push(tao('div', { lop: 'luoi-2' },
          oSo('Rộng mặt tiền (m)', o.rong, (v) => { o.rong = Math.max(3, Math.min(60, v)); nc.capNhatGoiY(); }, { min: 3, max: 60, buoc: 0.5 }),
          oSo('Sâu (m)', o.sau, (v) => { o.sau = Math.max(3, Math.min(80, v)); nc.capNhatGoiY(); }, { min: 3, max: 80, buoc: 0.5 }),
          oSo('Số tầng', o.soTang, (v) => { o.soTang = Math.max(1, Math.min(10, Math.round(v))); nc.capNhatGoiY(); }, { min: 1, max: 10, buoc: 1 })),
          oChon('Mái', o.mai, KIEU_MAI, (v) => { o.mai = v; }), oChon('Cầu thang', o.thang, KIEU_THANG, (v) => { o.thang = v; }),
          tao('p', { lop: 'tam', textContent: 'Nhà mẫu: cửa chính + cửa sổ mỗi tầng, cầu thang tự tính bậc (2h + b = 600-630 mm), lỗ thông tầng tự khoét. Sửa từng phần ở bảng sau khi đặt.' }));
      }
      if (nc.cc === 'rai') {
        const r = nc.tuyChon.rai;
        const mauTv = Object.keys(nc.mf.tep).filter((k) => !k.startsWith('nhan-vat') && !k.startsWith('xe-') && k !== 'o-to');
        ra.push(oChon('Cách rải', r.cheDo, { net: 'Theo nét cọ (kéo chuột)', vung: 'Trong vùng (vẽ đa giác)' }, (v) => { r.cheDo = v; nc.veBangTrai(); nc.capNhatGoiY(); }),
          tao('div', { lop: 'luoi-2' },
            oSo('Mật độ (bản / ha)', r.matDo, (v) => { r.matDo = Math.max(1, Math.min(2000, v)); }, { min: 1, max: 2000, buoc: 10 }),
            r.cheDo === 'net' ? oSo('Bán kính cọ (m)', r.banKinh, (v) => { r.banKinh = Math.max(1, Math.min(300, v)); }, { min: 1, max: 300, buoc: 1 }) : '',
            oSo('Cỡ nhỏ nhất (lần)', r.coMin, (v) => { r.coMin = Math.max(0.1, v); }, { min: 0.1, buoc: 0.05 }), oSo('Cỡ lớn nhất (lần)', r.coMax, (v) => { r.coMax = Math.max(0.1, v); }, { min: 0.1, buoc: 0.05 }),
            oSo('Dốc tối đa (độ)', r.docToiDa, (v) => { r.docToiDa = Math.max(0, Math.min(90, v)); }, { min: 0, max: 90, buoc: 1 }), oSo('Cách nhau tối thiểu (m)', r.cachToiThieu, (v) => { r.cachToiThieu = Math.max(0, v); }, { min: 0, buoc: 0.5 })),
          oTich('Tránh đường', r.tranhDuong, (v) => { r.tranhDuong = v; }), oTich('Tránh nhà / công trình', r.tranhNha, (v) => { r.tranhNha = v; }),
          tao('h3', { textContent: 'Mẫu (biến thể ngẫu nhiên)' }),
          tao('div', { lop: 'luoi-mo' }, ...mauTv.map((k) => oTich(nc.thuVien.tenCua(k), r.mau.includes(k), (v) => { r.mau = v ? [...new Set([...r.mau, k])] : r.mau.filter((x) => x !== k); }))),
          tao('p', { lop: 'tam', textContent: 'Vị trí sinh TẤT ĐỊNH từ tham số (trò chơi tạo lại đúng chỗ); vẽ bằng instancing - hàng nghìn cây một lượt vẽ.' }));
      }
      if (nc.cc === 'do') {
        const kq = doDiem(nc.diemDo, nc.cao, nc.khepDo);
        const td = nc.diemDo.length >= 2 ? tietDien(nc.khepDo ? [...nc.diemDo, nc.diemDo[0]] : nc.diemDo, nc.cao) : [];
        const svg = (() => {
          if (td.length < 2) return '';
          const w = 280; const h = 90; const ys = td.map((q) => q[1]); const [a, b] = [nhoNhat(ys), lonNhat(ys)]; const L = td[td.length - 1][0] || 1;
          const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('viewBox', `0 0 ${w} ${h}`); e.setAttribute('class', 'tiet-dien'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `Tiết diện: cao ${a.toFixed(1)}-${b.toFixed(1)} m trên ${dinhDai(L)}`);
          const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
          pl.setAttribute('points', td.map(([x, y]) => `${(x / L) * (w - 10) + 5},${h - 8 - ((y - a) / ((b - a) || 1)) * (h - 20)}`).join(' '));
          pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', '#38bdf8'); pl.setAttribute('stroke-width', '2'); e.append(pl);
          const t0 = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t0.setAttribute('x', '4'); t0.setAttribute('y', '10'); t0.setAttribute('font-size', '9'); t0.setAttribute('fill', '#cbd5e1'); t0.textContent = `${b.toFixed(1)} m`; e.append(t0);
          const t1 = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t1.setAttribute('x', '4'); t1.setAttribute('y', String(h - 1)); t1.setAttribute('font-size', '9'); t1.setAttribute('fill', '#cbd5e1'); t1.textContent = `${a.toFixed(1)} m`; e.append(t1);
          return e;
        })();
        ra.push(oTich('Khép thành vùng (đo diện tích)', nc.khepDo, (v) => { nc.khepDo = v; nc.veDo(); nc.veBangTrai(); }),
          tao('table', { lop: 'bang ket-qua-do' },
            tao('tr', {}, tao('td', { textContent: 'Tổng chiều dài' }), tao('td', { textContent: dinhDai(kq.tong) })),
            kq.dienTich !== null ? tao('tr', {}, tao('td', { textContent: 'Diện tích / chu vi' }), tao('td', { textContent: `${dinhDienTich(kq.dienTich)} / ${dinhDai(kq.chuVi!)}` })) : '',
            tao('tr', {}, tao('td', { textContent: 'Chênh cao' }), tao('td', { textContent: `${kq.chenh.toFixed(1)} m` }))),
          tao('ol', { lop: 'ds-ban' }, ...nc.diemDo.map((_, i) => tao('li', { textContent: `cao ${kq.cao[i].toFixed(1)} m${i > 0 ? ` · đoạn ${dinhDai(kq.doan[i - 1])}` : ''}${Number.isFinite(kq.goc[i]) ? ` · góc ${kq.goc[i].toFixed(0)}°` : ''}` }))),
          svg, nut('Xóa đo', () => { nc.diemDo = []; nc.veDo(); nc.veBangTrai(); nc.capNhatGoiY(); }));
      }
      if (nc.cc === 'mat-bang') {
        const o = nc.tuyChon.mb;
        ra.push(oChon('Vật liệu', o.vl, NHAN_VL_MB, (v) => { o.vl = v as VatLieuMb; nc.capNhatGoiY(); }),
          tao('div', { lop: 'luoi-2' },
            oSo('Bó vỉa cao (m, 0 = không)', o.boVia, (v) => { o.boVia = Math.max(0, Math.min(GIOI_HAN_MB.boVia[1], v)); }, { min: 0, max: GIOI_HAN_MB.boVia[1], buoc: 0.05 }),
            oSo('Độ dốc thoát nước (%)', o.doc, (v) => { o.doc = Math.max(0, Math.min(GIOI_HAN_MB.doc[1], v)); }, { min: 0, max: GIOI_HAN_MB.doc[1], buoc: 0.5 })),
          tao('p', { lop: 'tam', textContent: 'Không dốc = mặt bám theo địa hình. Có dốc = mặt phẳng nghiêng (chỉnh hướng / cao độ ở bảng thuộc tính sau khi vẽ). Bãi xe: vẽ mặt bằng Nhựa rồi dùng Vạch kẻ > Dãy ô đỗ xe.' }));
      }
      if (nc.cc === 'vach-ke') {
        const o = nc.tuyChon.vk;
        const doiKieu = (v: string) => { o.kieu = v as typeof o.kieu; if (nc.dangVe.length) { nc.dangVe = []; nc.dangVeBat = []; nc.veDangVe(); } nc.capNhatGoiY(); nc.veBangTrai(); };
        ra.push(oChon('Kiểu vạch', o.kieu, NHAN_VK, doiKieu),
          tao('p', { lop: 'tam', textContent: `Cách vẽ: ${GOI_Y_DIEM_VK[o.kieu]}${SO_DIEM_VK[o.kieu] ? ` - đủ ${SO_DIEM_VK[o.kieu]} điểm tự xong` : ''}. Điểm bắt vào đầu / đỉnh / mép đường, mặt bằng và vạch đã có (Alt: tắt bắt).` }),
          oChon('Màu', o.mau, NHAN_MAU_VK, (v) => { o.mau = v as typeof o.mau; }));
        if (o.kieu === 'net' || o.kieu === 'cung' || o.kieu === 'tron' || o.kieu === 'chu-nhat') ra.push(oChon('Nét', o.net, NHAN_NET_VK, (v) => { o.net = v as typeof o.net; }));
        if (o.kieu === 'o-do') ra.push(oChon('Góc ô đỗ', String(o.goc), { 90: '90° (vuông góc)', 60: '60°', 45: '45°' }, (v) => { o.goc = Number(v) as GocODo; }));
        if (o.kieu === 'mui-ten') ra.push(oChon('Mũi tên', o.muiTen, NHAN_MUI_TEN_VK, (v) => { o.muiTen = v as typeof o.muiTen; }));
        if (o.kieu === 'chu') ra.push(oChon('Chữ', o.chu, { STOP: 'STOP', BUS: 'BUS' }, (v) => { o.chu = v as typeof o.chu; }));
      }
      // ST5: cầu thang / nền móng / cọ cỏ - tùy chọn trước khi vẽ (sửa từng đoạn / từng nền ở bảng thuộc tính sau khi vẽ).
      if (nc.cc === 'cau-thang') {
        const o = nc.tuyChon.thang;
        ra.push(tao('div', { lop: 'luoi-2' },
          oSo('Bề rộng (m)', o.rong, (v) => { o.rong = Math.max(GIOI_HAN_THANG.rong[0], Math.min(GIOI_HAN_THANG.rong[1], v)); }, { min: GIOI_HAN_THANG.rong[0], max: GIOI_HAN_THANG.rong[1], buoc: 0.1 }),
          oChon('Vật liệu', o.vl, NHAN_VL_THANG, (v) => { o.vl = v as VatLieuThang; }),
          oSo('Cao bậc (m)', o.caoBac, (v) => { o.caoBac = Math.max(GIOI_HAN_THANG.caoBac[0], Math.min(GIOI_HAN_THANG.caoBac[1], v)); }, { min: GIOI_HAN_THANG.caoBac[0], max: GIOI_HAN_THANG.caoBac[1], buoc: 0.01 }),
          oSo('Sâu bậc tối thiểu (m)', o.sauBac, (v) => { o.sauBac = Math.max(GIOI_HAN_THANG.sauBac[0], Math.min(GIOI_HAN_THANG.sauBac[1], v)); }, { min: GIOI_HAN_THANG.sauBac[0], max: GIOI_HAN_THANG.sauBac[1], buoc: 0.05 }),
          oSo('Chiếu nghỉ cuối đoạn (m)', o.nghi, (v) => { o.nghi = Math.max(0, Math.min(GIOI_HAN_THANG.nghi[1], v)); }, { min: 0, max: GIOI_HAN_THANG.nghi[1], buoc: 0.5 })),
          oTich('Lan can hai bên', o.lanCan, (v) => { o.lanCan = v; }),
          tao('p', { lop: 'tam', textContent: 'Thang lên / xuống theo địa hình: dốc thoải tự ra bậc dài thưa, dốc đứng ra bậc ngắn dày. Mỗi đoạn chỉnh cao bậc / sâu bậc / chiếu nghỉ / chênh cao riêng sau khi vẽ.' }));
      }
      if (nc.cc === 'nen-mong') {
        const o = nc.tuyChon.nm;
        ra.push(oChon('Kiểu móng', o.kieu, NHAN_KIEU_NM, (v) => { o.kieu = v as KieuNm; nc.capNhatGoiY(); nc.veBangTrai(); }),
          o.kieu === 'cot' ? oChon('Vật liệu cột', o.vlCot, NHAN_VL_COT, (v) => { o.vlCot = v as VlCot; }) : '',
          o.kieu === 'cot' ? oTruot('Độ thưa cột (m giữa hai cột)', o.cachCot, (v) => { o.cachCot = v; }, { min: GIOI_HAN_NM.cachCot[0], max: GIOI_HAN_NM.cachCot[1], buoc: 0.5, donVi: ' m' }) : '',
          oChon('Sàn', o.san, NHAN_SAN_NM, (v) => { o.san = v as SanNm; nc.capNhatGoiY(); }),
          oSo('Cao hơn điểm đất cao nhất (m)', o.nang, (v) => { o.nang = Math.max(0, Math.min(GIOI_HAN_NM.nang[1], v)); }, { min: 0, max: GIOI_HAN_NM.nang[1], buoc: 0.05 }),
          tao('p', { lop: 'tam', textContent: 'Mặt sàn phẳng; móng tự cao lên ở phía đất thấp. Số cột nhập chính xác ở bảng thuộc tính sau khi vẽ.' }));
      }
      if (nc.cc === 'co-rai') {
        const o = nc.tuyChon.coRai;
        ra.push(oChon('Dạng cỏ', o.kieu, NHAN_KIEU_CO, (v) => { o.kieu = v as KieuCoRai; nc.capNhatGoiY(); }),
          oTruot('Bán kính cọ', o.banKinh, (v) => { o.banKinh = v; nc.capNhatGoiY(); }, { min: GIOI_HAN_CO.banKinh[0], max: GIOI_HAN_CO.banKinh[1], buoc: 0.5, donVi: ' m' }),
          oTruot('Mật độ', o.matDo, (v) => { o.matDo = v; }, { min: GIOI_HAN_CO.matDo[0], max: GIOI_HAN_CO.matDo[1], buoc: 0.1, donVi: ' bụi/m²' }),
          tao('p', { lop: 'tam', textContent: 'Kéo giữ chuột để rải. Cỏ bám mặt đất, tự né nhà, đường, mặt bằng, nền móng, cầu thang và chân mô hình; tô lại chỗ cũ cùng mật độ không dày thêm.' }));
      }
      if (nc.cc === 'hu-hong') ra.push(oChon('Loại', nc.tuyChon.kieuHh, NHAN_HH, (v) => { nc.tuyChon.kieuHh = v; nc.capNhatGoiY(); }), tao('p', { lop: 'tam', textContent: 'Xe đi qua bị xóc và chậm lại; sạt lở có đống đất đá chắn một phần đường.' }));
      if (nc.cc === 'dia-hinh') {
        const o = nc.tuyChon.co;
        ra.push(oChon('Công cụ', o.kieu, { cham: 'Nét tròn (bấm một lần)', ...NHAN_CO, son: 'Sơn mặt đất' } as Record<string, string>, (v) => { o.kieu = v as typeof o.kieu; nc.veBangTrai(); nc.capNhatGoiY(); }));
        if (o.kieu === 'cham') ra.push(oSo('Bán kính (m)', nc.tuyChon.banKinh, (v) => { nc.tuyChon.banKinh = Math.max(10, Math.min(200, v)); nc.capNhatGoiY(); }, { min: 10, max: 200, buoc: 10 }), oSo('Độ đổi (m, âm = hạ)', nc.tuyChon.doi, (v) => { nc.tuyChon.doi = Math.max(-50, Math.min(50, v)); nc.capNhatGoiY(); }, { min: -50, max: 50, buoc: 1 }));
        else if (o.kieu === 'son') ra.push(oChon('Lớp', o.lop, NHAN_LOP_DAT, (v) => { o.lop = v; }), oSo('Bán kính cọ (m)', o.banKinhSon, (v) => { o.banKinhSon = Math.max(0.5, Math.min(100, v)); }, { min: 0.5, max: 100, buoc: 0.5 }), oTich('Tự động theo dốc (dốc thành Đá, phẳng thành Cỏ)', o.tuDong, (v) => { o.tuDong = v; }));
        else ra.push(tao('div', { lop: 'luoi-2' },
          oSo('Bán kính (m)', o.banKinh, (v) => { o.banKinh = Math.max(5, Math.min(400, v)); }, { min: 5, max: 400, buoc: 5 }),
          oSo(o.kieu === 'nang' || o.kieu === 'ha' ? 'Cường độ (m mỗi chấm)' : 'Cường độ (0-1)', o.cuong, (v) => { o.cuong = Math.max(0, Math.min(30, v)); }, { min: 0, max: 30, buoc: 0.1 }),
          oChon('Mờ biên', o.falloff, NHAN_FALLOFF, (v) => { o.falloff = v; }),
          o.kieu === 'phang' ? oSo('Cao độ san (m, 0 = điểm bấm đầu)', o.muc ?? 0, (v) => { o.muc = v || null; }, { buoc: 0.5 }) : ''),
          oTich('Bút cảm ứng: theo áp lực', o.apLuc, (v) => { o.apLuc = v; }));
        ra.push(tao('p', { lop: 'tam', textContent: o.kieu === 'cham' ? 'Lưới độ cao 30 m mỗi ô. Mỗi nét là một thao tác hoàn tác được.' : 'Kéo giữ chuột trên bản đồ để vẽ nét; thả ra = một thao tác (Ctrl+Z hoàn tác). Lưới độ cao 30 m mỗi ô.' }), nc.khoiHeightmap(), nc.khoiThaNuoc());
      }
      if (nc.cc === 'diem') ra.push(tao('p', { lop: 'tam', textContent: nc.quyen.sua ? 'Địa danh lưu thẳng vào máy chủ trò chơi (không qua bản nháp). Chọn một ghim rồi kéo để dời.' : 'Cần vai trò Biên tập.' }));
      if (nc.cc === 'mo-hinh') {
        // ST3 (b): bấm nhiều lần cùng chỗ -> xếp chồng (đỉnh bao mô hình dưới) hoặc luôn bám mặt đất.
        ra.push(oChon('Khi đặt', nc.cheDoDat, NHAN_CHE_DO_DAT, (v) => { nc.cheDoDat = v; try { kho?.setItem('ban-do-3d.studio-che-do-dat', v); } catch { /* riêng tư */ } }));
        noiVao(ra, nc.thuVien.bang());
      }
      ghiBang(ra);
      return;
    }
    if (!nc.chon) {
      const td = TS.soSanhGoi(nc.gocHt.ds, nc.ds);
      ghiBang([
        tao('h2', { textContent: 'Chưa chọn đối tượng' }),
        tao('p', { lop: 'tam', textContent: 'Bấm vào đường, nhà, vùng, mô hình hoặc ghim địa danh để sửa. Kéo chuột trái để chọn khung (bắt đầu trên mô hình = dời mô hình); kéo chuột giữa (hoặc Space + kéo trái) để dời bản đồ, chuột phải để xoay, cuộn để phóng.' }),
        tao('table', { lop: 'bang' }, ...[
          ['Đường', `${nc.duongHien.length} (${nc.duongHien.filter((x) => x.moi).length} vẽ mới)`],
          ['Nhà', `${nc.nhaHien.length} (${nc.nhaHien.filter((x) => x.moi).length} vẽ mới)`],
          ['Vùng', String(nc.ds.filter((t) => t.loai === 'vung').length)],
          ['Mô hình đặt thêm', String(nc.ds.filter((t) => t.loai === 'them').length)],
          ['Địa danh / đơn vị', `${nc.diaDanh.length} / ${nc.donVi.length}`],
          ['Thay đổi chưa xuất bản', String(td.length)],
          ['Vấn đề', `${nc.vanDe.filter((v) => v.muc === 'loi').length} lỗi, ${nc.vanDe.filter((v) => v.muc === 'canh-bao').length} cảnh báo`],
        ].map(([a, c]) => { const r = tao('tr', { title: 'Bấm để xem danh sách (Cây đối tượng)' }, tao('td', { textContent: a }), tao('td', { textContent: c })); r.classList.add('bam-duoc'); r.addEventListener('click', () => { nc.locCay = ({ 'Đường': 'them-duong', 'Nhà': 'them-nha', 'Vùng': 'vung', 'Mô hình đặt thêm': 'them' } as Record<string, string>)[a] ?? ''; if (a === 'Vấn đề') nc.moBangPhai('van-de'); else if (a === 'Thay đổi chưa xuất bản') nc.moBangPhai('thay-doi'); else { nc.bangPhai = null; nc.moBangPhai('cay'); } }); return r; })),
        tao('p', { lop: 'tam', textContent: nc.quyen.coMay ? `Vai trò: ${nc.vaiTro.join(', ') || '(chưa có)'}` : 'Chưa nối máy chủ studio: chỉ soạn nháp trên máy này.' }),
      ]);
      return;
    }
    const c = nc.chon;
    if (c.kieu === 'npc') { ghiBang([...nc.npcWe.banChon(c.id), nc.nutChung()]); return; }
    if (c.kieu === 'dia-danh' || c.kieu === 'don-vi') {
      const g = c.kieu === 'dia-danh' ? nc.diaDanh.find((x) => x.ma === c.id) : nc.donVi.find((x) => x.ma === c.id);
      if (!g) { ghiBang([tao('p', { lop: 'tam', textContent: 'Không còn đối tượng này.' })]); return; }
      const ra: Array<Node | string | null | false> = [tao('h2', { textContent: g.ten }), tao('p', { lop: 'tam', textContent: `${c.kieu === 'dia-danh' ? `Địa danh · ${nhanMuc(nc.luocDo, 'loai-dia-danh', (g as DiaDanhMay).loai)}` : 'Cơ quan, đơn vị'} · ${chuToaDo(g.kinhDo, g.viDo)}${g.hienThi ? '' : ' · ĐANG ẨN'}` })];
      if (c.kieu === 'dia-danh' && nc.quyen.sua) {
        const dd = { ...(g as DiaDanhMay) };
        const loi = tao('p', { lop: 'loi', role: 'alert' } as Partial<HTMLParagraphElement>);
        // ST7: form ĐỘNG theo lược đồ Địa danh hiện hành (trường lõi + tùy biến, nhóm, thứ tự, danh mục) - một bộ dựng với trang quản trị.
        const fd = dungFormDong(ldCua(nc.luocDo, 'dia-danh'), dmCua(nc.luocDo), dd as unknown as Record<string, unknown>, { motCot: true, tienTo: 'we-dd', dacBiet: {
          nhan: (t, gt, doi) => oChu(t.nhan, Array.isArray(gt) ? gt.join(', ') : '', (v) => doi(v.split(',').map((x) => x.trim()).filter(Boolean)), 400),
          anh: (t, gt, doi) => {
            const i = tao('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' });
            const xem = tao('img', { alt: '', width: 120, hidden: !gt, ...(typeof gt === 'string' && gt ? { src: `/api/tep/${gt}` } : {}) });
            i.addEventListener('change', async () => {
              const f = i.files?.[0]; if (!f) return;
              const b = new Uint8Array(await f.arrayBuffer()); let s2 = ''; for (let k = 0; k < b.length; k += 0x8000) s2 += chuoiNhiPhan(b.subarray(k, k + 0x8000));
              const r = await api<{ khoa: string }>('/api/studio/tep', 'POST', { loai: f.type, duLieu: btoa(s2) });
              if (!r.ok || !r.data) { loi.textContent = r.message ?? 'Không tải được ảnh.'; return; }
              doi(r.data.khoa); xem.src = `/api/tep/${r.data.khoa}`; xem.hidden = false;
            });
            return tao('div', {}, tao('label', {}, `${t.nhan} <= 300 kB`, i), xem, gt ? nut('Bỏ ảnh', () => { doi(null); xem.hidden = true; }, 'nho') : '');
          },
        } });
        ra.push(
          fd.el,
          nc.vaiTro.includes('quan-tri') ? nut('Sửa lược đồ & danh mục', () => nc.moBangPhai('luoc-do'), 'nho') : '',
          loi,
          tao('div', { lop: 'hang' },
            nut('Lưu', async () => { const l = fd.kiem(); if (l) { loi.textContent = l; return; } const r = await api(`/api/studio/dia-danh/${encodeURIComponent(dd.ma)}`, 'PUT', fd.lay()); if (!r.ok) { loi.textContent = r.message ?? 'Không lưu được.'; return; } await nc.napGhim(); nc.bao('Đã lưu địa danh.'); nc.veBangTrai(); }, 'chinh'),
            nut('Xóa', async () => { if (!window.confirm(`Xóa địa danh "${dd.ten}"?`)) return; const r = await api(`/api/studio/dia-danh/${encodeURIComponent(dd.ma)}`, 'DELETE', {}); if (!r.ok) { loi.textContent = r.message ?? 'Không xóa được.'; return; } await nc.napGhim(); nc.datChon(null); }, 'nguy')),
          tao('p', { lop: 'tam', textContent: 'Kéo ghim trên bản đồ để dời vị trí. Lưu thẳng vào máy chủ (không qua bản nháp).' }),
          // CT2a: bố cục mẫu Công viên nước Thanh Long (chỉ hiện ở địa danh khu Núi Cấm / công viên nước).
          khoiBoCucCvn(nc, g as DiaDanhMay),
        );
      } else ra.push(tao('p', { lop: 'tam', textContent: c.kieu === 'don-vi' ? (nc.quyen.sua ? 'Kéo ghim để dời. Sửa thông tin, số điện thoại, nhân sự ở trang quản trị - mục Cơ quan, đơn vị.' : 'Sửa ở trang quản trị.') : 'Cần vai trò Biên tập để sửa.' }));
      noiVao(ra, nc.khoiToaGhim(c.kieu === 'don-vi' ? 'dv' : 'dd', g.ma)); ra.push(nc.nutChung());
      ghiBang(ra);
      return;
    }
    if (c.kieu === 'cong-trinh') {
      // ST2 (d): khuôn viên -> đối tượng tạo đặt bên trong.
      const vt = nc.kv?.vtCua(c.id);
      const trong = vt && !nc.kv?.dangSua() ? khoiTrongVung(nc, L.vongKhuonVien(vt, KICH_CONG_TRINH[vt.mau].rong, KICH_CONG_TRINH[vt.mau].sau)) : null;
      ghiBang([nc.kv ? nc.kv.bang(c.id) : tao('p', { lop: 'tam', textContent: 'Đang nạp mô hình công trình...' }), trong, nc.kv?.dangSua() ? null : nc.nutChung()]);
      return;
    }
    if (c.kieu === 'duong-sinh') {
      const x = nc.duongHien.find((q) => q.id === c.id);
      if (!x) { ghiBang([tao('p', { lop: 'tam', textContent: 'Đường đã ẩn.' }), nut('Hiện lại', () => nc.apLenh(TS.hienLai(nc.ds, c.id)))]); return; }
      const sua = nc.ds.find((t): t is Extract<ThaoTac, { loai: 'sua-duong' }> => t.loai === 'sua-duong' && t.id === c.id)?.gt ?? {};
      const ghi = (gt: SuaDuong) => nc.apLenh(TS.suaDuong(nc.ds, c.id, gt));
      ghiBang([
        tao('h2', { textContent: x.d.ten ?? 'Đường chưa có tên' }),
        tao('p', { lop: 'tam', textContent: `Đường từ OpenStreetMap · ${NHAN_CAP[x.d.cap as CapDuong] ?? x.d.cap}` }),
        nc.doDac(x.d.diem, false),
        oChu('Tên đường', x.d.ten ?? '', (v) => ghi({ ten: v || null })),
        oSo('Bề rộng (m)', x.d.rong, (v) => ghi({ rong: Math.max(1.5, Math.min(40, v)) }), { min: 1.5, max: 40, buoc: 0.5 }),
        oChon('Mặt đường', (sua.mat ?? '') as string, NHAN_MAT, (v) => { if (v) ghi({ mat: v as SuaDuong['mat'] }); }),
        sua.mat === 'thi-cong' ? oChon('Mặt nền đang làm', (sua.matNen ?? 'cap-phoi') as string, NHAN_MAT_NEN, (v) => ghi({ matNen: v as SuaDuong['matNen'] })) : '',
        nc.khoiTocDo(sua.tocDo, sua.tocMin, (gt) => ghi(gt)),
        oTich('Đường một chiều', Boolean(sua.motChieu), (v) => ghi({ motChieu: v })),
        nc.khoiCotDoc(sua.cotDoc, (gt) => ghi(gt)), nc.khoiVachGach({ ...sua, diem: x.d.diem }, (gt) => ghi(gt)), nc.khoiDatBien(x.d.diem, x.d.rong),
        nc.khoiMatCat(c.id, x.d, (gt) => ghi(gt), () => nc.apLenh(nc.ds.map((t) => (t.loai === 'sua-duong' && t.id === c.id ? { ...t, gt: Object.fromEntries(Object.entries(t.gt).filter(([k]) => !['viaHe', 'ranh', 'sauRanh', 'cachCong'].includes(k))) } : t)))),
        nc.khoiSongSong({ diem: x.d.diem, rong: x.d.rong, viaHe: matCatCua(x.d).viaHe, ten: x.d.ten }),
        tao('p', { lop: 'tam', textContent: 'Nhấp đúp lên đường để sửa hình dạng; Shift + nhấp đúp để thêm một điểm nối (cho đường mới nối vào).' }),
        tao('div', { lop: 'hang' },
          nut('Sửa hình dạng', () => { const r = TS.saoDuongSinh(nc.ds, { id: c.id, ...x.d }); nc.apLenh(r.ds); nc.datChon({ kieu: 'tao', id: r.id }); nc.bao('Đã tạo bản sao sửa được (bản gốc ẩn). Kéo đỉnh để sửa.'); }, '', 'Ẩn bản gốc + tạo bản sao kéo đỉnh được'),
          nut('Ẩn đường', () => { nc.apLenh(TS.xoaDoiTuong(nc.ds, c.id)); nc.datChon(null); }, 'nguy')),
        nc.nutChung(), nc.xemVanBan({ id: c.id, ...x.d, diem: `${x.d.diem.length} điểm` }),
      ]);
      return;
    }
    if (c.kieu === 'ho') {
      const h = nc.dlHo.ho.find((x) => `ho:${x.osm}` === c.id);
      if (!h) { nc.datChon(null); return; }
      const sua = nc.ds.find((t): t is Extract<ThaoTac, { loai: 'sua-ho' }> => t.loai === 'sua-ho' && t.id === c.id);
      ghiBang([
        tao('h2', { textContent: h.ten ?? 'Hồ chưa có tên' }),
        tao('p', { lop: 'tam', textContent: `Hồ từ OpenStreetMap · ${(h.dienTich / 10000).toFixed(2)} ha · mực nước gốc ${h.muc} m` }),
        oSo('Mực nước (m)', sua?.muc ?? h.muc, (v) => nc.apLenh(TS.datMucHo(nc.ds, c.id, Math.max(h.muc - 10, Math.min(h.muc + 5, v)))), { buoc: 0.1 }),
        tao('p', { lop: 'tam', textContent: 'Nâng / hạ mặt nước trong trò chơi (lòng hồ khoét theo mực mới). Hồ nhỏ hơn 2 ha là ao nông lội được.' }),
        tao('div', { lop: 'hang' }, sua ? nut('Về mực nước gốc', () => nc.apLenh(TS.datMucHo(nc.ds, c.id, null))) : ''),
        nc.nutChung(),
      ]);
      return;
    }
    if (c.kieu === 'ban-the') { ghiBang([...nc.banThe.bang(c.id), nc.nutChung()]); return; }
    if (c.kieu === 'nha-sinh') {
      const x = nc.nhaHien.find((q) => q.id === c.id);
      if (!x) { ghiBang([tao('p', { lop: 'tam', textContent: 'Nhà đã ẩn.' }), nut('Hiện lại', () => nc.apLenh(TS.hienLai(nc.ds, c.id)))]); return; }
      ghiBang([
        tao('h2', { textContent: x.n.loai === 'chua' ? 'Chùa / đình (OpenStreetMap)' : 'Nhà (OpenStreetMap)' }), nc.doDac(x.n.vong, true),
        oSo('Chiều cao (m)', x.n.cao, (v) => nc.apLenh([...nc.ds.filter((t) => !(t.loai === 'sua-nha' && t.id === c.id)), { loai: 'sua-nha', id: c.id, gt: { cao: Math.max(2, Math.min(120, v)) } }]), { min: 2, max: 120, buoc: 0.5 }),
        tao('div', { lop: 'hang' }, nut('Ẩn nhà', () => { nc.apLenh(TS.xoaDoiTuong(nc.ds, c.id)); nc.datChon(null); }, 'nguy')),
        nc.nutChung(),
      ]);
      return;
    }
    const t = nc.opCua(c.id);
    if (!t) { nc.datChon(null); return; }
    const ghi = (gt: Record<string, unknown>) => nc.apLenh(TS.suaThuocTinh(nc.ds, c.id, gt));
    const xoaNut = nut('Xóa', () => { nc.apLenh(TS.xoaDoiTuong(nc.ds, c.id)); nc.datChon(null); }, 'nguy', 'Delete');
    const ra: Array<Node | string | null | false> = [tao('h2', { textContent: TS.NHAN_LOAI[t.loai] })];
    if (t.loai === 'them-duong') {
      const doc = doDocTuyen(t.diem, nc.cao);
      ra.push(nc.doDac(t.diem, false),
        tao('p', { lop: doc.lonNhat > nc.docToiDa() ? 'canh-bao' : 'tam', textContent: `Dốc trung bình ${doc.trungBinh.toFixed(1)}% · lớn nhất ${doc.lonNhat.toFixed(1)}% · chênh cao ${doc.chenh.toFixed(1)} m` }),
        oSo('Ngưỡng cảnh báo dốc (%)', nc.docToiDa(), (v) => { try { kho?.setItem('ban-do-3d.studio-doc-toi-da', String(Math.max(2, Math.min(40, v)))); } catch { /* bỏ qua */ } nc.apLenh([...nc.ds]); }, { min: 2, max: 40, buoc: 1 }),
        oChon('Loại đường', t.cap, t.cap === 'track' ? NHAN_CAP : NHAN_CAP_CHON, (v) => ghi({ cap: v, rong: RONG_MAC_DINH[v], ...(TOC_MIN_CAP[v] && !t.tocMin ? { tocMin: TOC_MIN_CAP[v] } : {}) })),
        oChu('Tên đường', t.ten ?? '', (v) => ghi({ ten: v || null })),
        oSo('Bề rộng (m)', t.rong, (v) => ghi({ rong: Math.max(1.5, Math.min(40, v)) }), { min: 1.5, max: 40, buoc: 0.5 }),
        oChon('Mặt đường', (t.mat ?? '') as string, NHAN_MAT, (v) => ghi({ mat: v || undefined })),
        t.mat === 'thi-cong' ? oChon('Mặt nền đang làm', (t.matNen ?? 'cap-phoi') as string, NHAN_MAT_NEN, (v) => ghi({ matNen: v })) : '',
        nc.khoiTocDo(t.tocDo, t.tocMin, (gt) => ghi(gt)),
        oTich('Đường một chiều', Boolean(t.motChieu), (v) => ghi({ motChieu: v })),
        nc.khoiCotDoc(t.cotDoc, (gt) => ghi(gt)), nc.khoiVachGach(t, (gt) => ghi(gt)), nc.khoiDatBien(t.diem, t.rong),
        nc.khoiMatCat(c.id, { ...t, diem: t.diem }, (gt) => ghi(gt), () => ghi({ viaHe: undefined, ranh: undefined, sauRanh: undefined, cachCong: undefined })),
        nc.khoiCongCu(t),
        nc.khoiSongSong({ diem: t.diem, rong: t.rong, viaHe: matCatCua(t).viaHe, ten: t.ten }),
        khoiChiaDeu(c.id, t.diem),
        tao('div', { lop: 'hang' }, nut('Đảo chiều', () => nc.apLenh(TS.thayHinh(nc.ds, c.id, [...t.diem].reverse()))), xoaNut));
    } else if (t.loai === 'them-nha') {
      ra.push(nc.doDac(t.vong, true),
        oChon('Loại công trình', t.kieuNha, { nha: 'Nhà', chua: 'Chùa / đình' }, (v) => ghi({ kieuNha: v })),
        oSo('Chiều cao (m)', t.cao, (v) => ghi({ cao: Math.max(2, Math.min(120, v)) }), { min: 2, max: 120, buoc: 0.5 }),
        oSo('Số tầng (đổi nhanh chiều cao)', Math.max(1, Math.round((t.cao - 1.2) / 3.3)), (v) => ghi({ cao: Math.round((1.2 + Math.max(1, v) * 3.3) * 10) / 10 }), { min: 1, max: 30, buoc: 1 }),
        nc.khoiCongCu(t),
        tao('div', { lop: 'hang' }, nut('Vuông góc (Q)', () => vuongGocChon()), nc.nutSanNen(t.vong), xoaNut));
    } else if (t.loai === 'vung') {
      const g0 = { vong: t.vong, lo: t.lo ?? [] };
      const dem = { d: 5 };
      const tuCat = diemTuCat(t.vong);
      ra.push(nc.doDac(t.vong, true),
        // Đợt 9 Q17 (W4.2 Vùng): diện tích TRỪ lỗ, lỗ, tách, đệm.
        tao('p', { lop: tuCat.length ? 'canh-bao' : 'tam', textContent: `Trừ lỗ: ${dinhDienTich(dienTichCoLo(g0))} · chu vi ${dinhDai(chuViCoLo(g0))}${g0.lo.length ? ` · ${g0.lo.length} lỗ` : ''}${tuCat.length ? ` · TỰ CẮT ${tuCat.length} chỗ` : ''}` }),
        tao('div', { lop: 'hang' },
          nut('Vẽ lỗ', () => { nc.tuyChon.veCho = { kieu: 'lo', id: t.id }; nc.tuyChon.kieuVung = t.kieu; nc.datCongCu('vung'); nc.bao('Vẽ đa giác LỖ bên trong vùng; Enter để xong, Esc hủy.'); }, 'nho'),
          g0.lo.length ? nut('Bỏ các lỗ', () => ghi({ lo: undefined }), 'nho') : '',
          nut('Tách bằng đường vẽ', () => { nc.tuyChon.veCho = { kieu: 'tach', id: t.id }; nc.datCongCu('duong'); nc.bao('Vẽ đường cắt ngang vùng; Enter để tách, Esc hủy.'); }, 'nho')),
        tao('div', { lop: 'hang' }, oSo('Đệm (m, âm = co vào)', dem.d, (v) => { dem.d = v; }, { buoc: 1 }),
          nut('Đệm', () => { const r = demVung(g0, dem.d); if (!r.length) { nc.bao('Co quá - vùng biến mất.'); return; } ghi({ vong: r[0].vong, lo: r[0].lo.length ? r[0].lo : undefined }); }, 'nho')),
        oChon('Loại vùng', t.kieu, NHAN_VUNG, (v) => ghi({ kieu: v })),
        nc.vaiTro.includes('quan-tri') && nc.quyen.coMay ? (() => {
          // Đợt 9 Q18 (RBAC theo khu vực): giao vùng này làm PHẠM VI cho một biên tập viên.
          const o = { email: '' };
          return tao('div', { lop: 'hang' }, oChu('Giao làm phạm vi cho (email)', '', (v) => { o.email = v.trim().toLowerCase(); }, 200),
            nut('Giao phạm vi', async () => { if (!o.email) { nc.bao('Nhập email biên tập viên.'); return; } const r = await api(`/api/studio/pham-vi/${encodeURIComponent(o.email)}`, 'PUT', { vong: t.vong, ghiChu: nc.tenOp(t) }); nc.bao(r.ok ? `${o.email} chỉ sửa được trong vùng này.` : r.message ?? 'Không lưu được.'); }, 'nho'));
        })() : '',
        // Đợt 9 Q11 (Z10 / TER-09): ruộng có nước ruộng (sâu, m); mặt nước có mực tuyệt đối (0 = tự động theo đất cao nhất của bờ).
        t.kieu === 'ruong-lua' ? oSo('Nước ruộng sâu (m)', t.mucNuoc ?? 0.06, (v) => ghi({ mucNuoc: Math.max(0, Math.min(0.4, v)) }), { min: 0, max: 0.4, buoc: 0.01 }) : '',
        t.kieu === 'mat-nuoc' ? oSo('Mực nước (m, 0 = tự động)', t.muc ?? 0, (v) => ghi({ muc: v || undefined }), { buoc: 0.1 }) : '',
        t.kieu === 'ruong-lua' ? tao('p', { lop: 'tam', textContent: 'Trong ruộng không mọc cây, không có nhà mẫu / mô hình tự sinh.' }) : '',
        nc.khoiCongCu(t), tao('div', { lop: 'hang' }, nut('Vuông góc (Q)', () => vuongGocChon()), nc.nutSanNen(t.vong), xoaNut));
    } else if (t.loai === 'them') {
      const mau = nc.thuVien.dsMau();
      ra.push(tao('p', { lop: 'tam', textContent: `Mô hình "${nc.thuVien.tenCua(t.mo)}"` }),
        oChon('Đổi mẫu', t.mo, Object.fromEntries(mau.map((m) => [m.ma, m.ten])) as Record<string, string>, (v) => nc.apLenh(TS.suaThuocTinh(nc.ds, c.id, { mo: v }))),
        // Đợt 9 Q12 (W4.3): phương tiện TĨNH hoặc CHẠY THEO TUYẾN - lấy hình tuyến đường gần nhất lúc bật.
        oTich('Chạy theo tuyến đường gần nhất (trong trò chơi)', Boolean(t.tuyen), (v) => {
          if (!v) { ghi({ tuyen: undefined, toc: undefined }); return; }
          let tot: DuongHien | null = null; let kc = Infinity;
          for (const x of nc.duongHien) for (let i = 1; i < x.d.diem.length; i += 1) { const q = chieuLenDoan([t.x, t.z], x.d.diem[i - 1], x.d.diem[i]).diem; const l = Math.hypot(q[0] - t.x, q[1] - t.z); if (l < kc) { kc = l; tot = x; } }
          if (!tot || kc > 60) { nc.bao('Không có đường nào trong 60 m quanh mô hình.'); nc.veBangTrai(); return; }
          ghi({ tuyen: tot.d.diem.slice(0, 200).map(([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10]), toc: t.toc ?? 30 });
          nc.bao(`Mô hình sẽ chạy theo "${tot.d.ten ?? 'đường gần nhất'}" (${chieuDai(tot.d.diem).toFixed(0)} m).`);
        }),
        t.tuyen ? oSo('Tốc độ chạy (km/h)', t.toc ?? 30, (v) => ghi({ toc: Math.max(1, Math.min(120, v)) }), { min: 1, max: 120, buoc: 5 }) : '',
        tao('div', { lop: 'hang' }, ...(['translate', 'rotate', 'scale'] as const).map((m, i) => { const n = nut(['Di chuyển (W)', 'Xoay (E)', 'Co giãn (R)'][i], () => { nc.datGizmo(m); nc.veBangTrai(); }); n.setAttribute('aria-pressed', String(nc.gizmo.getMode() === m)); return n; })),
        tao('div', { lop: 'luoi-2' },
          oSo('Xoay (độ)', Math.round((t.xoay * 180) / Math.PI), (v) => nc.apLenh(TS.doiMoHinh(nc.ds, c.id, { xoay: (v * Math.PI) / 180 })), { buoc: 5 }),
          oSo('Cỡ (lần)', t.co, (v) => nc.apLenh(TS.doiMoHinh(nc.ds, c.id, { co: Math.max(0.05, Math.min(20, v)) })), { min: 0.05, max: 20, buoc: 0.1 })),
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'ha-tang') {
      const ts = THONG_SO_HT[t.kieu];
      const doc = doDocTuyen(t.diem, nc.cao);
      ra.push(nc.doDac(t.diem, false),
        oChon('Loại', t.kieu, NHAN_HT, (v) => ghi({ kieu: v, rong: undefined, cao: undefined, muc: undefined })),
        oChu('Tên (tùy chọn)', t.ten ?? '', (v) => ghi({ ten: v || undefined }), 120),
        tao('div', { lop: 'luoi-2' },
          ts.rong > 0 ? oSo(t.kieu === 'cong' ? 'Đường kính (m)' : t.kieu.startsWith('cau') || t.kieu === 'bo-dat' || t.kieu === 'duong-ruong' ? 'Bề rộng mặt (m)' : 'Bề rộng lòng (m)', t.rong ?? ts.rong, (v) => ghi({ rong: Math.max(0.2, Math.min(200, v)) }), { min: 0.2, max: 200, buoc: 0.1 }) : '',
          t.kieu !== 'song' && t.kieu !== 'cong' ? oSo(t.kieu === 'day-dien' ? 'Cao cột (m)' : t.kieu.startsWith('cau') ? 'Cao lan can (m)' : 'Cao bờ / thành (m)', t.cao ?? ts.cao, (v) => ghi({ cao: Math.max(0, Math.min(40, v)) }), { min: 0, max: 40, buoc: 0.05 }) : '',
          t.kieu === 'song' ? oSo('Mực nước (m, 0 = tự động)', t.muc ?? 0, (v) => ghi({ muc: v || undefined }), { buoc: 0.1 }) : ''),
        tao('p', { lop: 'tam', textContent: `Dốc trung bình ${doc.trungBinh.toFixed(1)}% · lớn nhất ${doc.lonNhat.toFixed(1)}% · chênh cao ${doc.chenh.toFixed(1)} m` }),
        nc.khoiCongCu(t),
        khoiChiaDeu(c.id, t.diem),
        tao('div', { lop: 'hang' }, nut('Uốn cong (spline)', () => nc.apLenh(TS.thayHinh(nc.ds, c.id, catmullRom(t.diem))), '', 'Chèn điểm theo đường cong Catmull-Rom qua các đỉnh'), nut('Đảo chiều', () => nc.apLenh(TS.thayHinh(nc.ds, c.id, [...t.diem].reverse()))), xoaNut));
    } else if (t.loai === 'cong-trinh-ts') {
      const ts = t.ts;
      const ghiTs = (f: (x: CongTrinhTs) => void) => { const moi = JSON.parse(JSON.stringify(ts)) as CongTrinhTs; f(moi); ghi({ ts: moi }); };
      const oMau = (nhan: string, gt: string | undefined, md: string, doi: (v: string) => void) => { const i = tao('input', { type: 'color', value: gt ?? md }); i.addEventListener('change', () => doi(i.value)); return tao('label', {}, nhan, i); };
      const cb = nc.canhBaoCtts.get(t.id) ?? [];
      const xt = nc.xemTang.get(t.id);
      ra.push(
        oChu('Tên (tùy chọn)', t.ten ?? '', (v) => ghi({ ten: v || undefined }), 120),
        tao('div', { lop: 'luoi-2' },
          oSo('X (m)', t.x, (v) => ghi({ x: v }), { buoc: 0.5 }), oSo('Z (m)', t.z, (v) => ghi({ z: v }), { buoc: 0.5 }),
          oSo('Hướng mặt trước (độ)', Math.round((t.huong * 180) / Math.PI), (v) => ghi({ huong: Math.round(Math.atan2(Math.sin((v * Math.PI) / 180), Math.cos((v * Math.PI) / 180)) * 1000) / 1000 }), { buoc: 15 }),
          oChon('Xem tới tầng', String(xt ?? ''), { '': 'Cả công trình', ...Object.fromEntries(ts.tang.map((_, i) => [String(i), `Tầng ${i + 1} (bỏ mái)`])) } as Record<string, string>, (v) => { if (v === '') nc.xemTang.delete(t.id); else nc.xemTang.set(t.id, Number(v)); nc.veCtts(); })),
        ...cb.map((x) => tao('p', { lop: 'canh-bao', textContent: x })),
        tao('h3', { textContent: `Tầng (${ts.tang.length})` }),
        tao('div', { lop: 'luoi-2' }, ...ts.tang.map((tg, i) => oSo(`Tầng ${i + 1} cao (m)`, tg.cao, (v) => ghiTs((m) => { m.tang[i].cao = Math.max(2, Math.min(12, v)); }), { min: 2, max: 12, buoc: 0.1 }))),
        tao('div', { lop: 'hang' },
          nut('Thêm tầng', () => ghiTs((m) => { m.tang.push({ cao: m.tang[m.tang.length - 1].cao }); })),
          ts.tang.length > 1 ? nut('Bớt tầng trên cùng', () => ghiTs((m) => { const n = m.tang.length - 1; m.tang.pop(); m.cua = (m.cua ?? []).filter((c) => c.tang < n); m.lo = (m.lo ?? []).filter((l) => l.tang < n); m.cauThang = (m.cauThang ?? []).filter((c) => c.tuTang < n - 1); m.lanCan = (m.lanCan ?? []).filter((l) => l.tang < n); })) : ''),
        tao('h3', { textContent: 'Mái + màu' }),
        tao('div', { lop: 'luoi-2' },
          oChon('Kiểu mái', ts.mai.kieu, KIEU_MAI, (v) => ghiTs((m) => { m.mai.kieu = v; })),
          oSo(ts.mai.kieu === 'bang' ? 'Cao tường chắn mái (m)' : 'Cao mái (m)', ts.mai.cao, (v) => ghiTs((m) => { m.mai.cao = Math.max(0, Math.min(20, v)); }), { min: 0, max: 20, buoc: 0.1 }),
          oMau('Màu tường', ts.mau?.tuong, '#dbd6c7', (v) => ghiTs((m) => { m.mau = { ...m.mau, tuong: v }; })),
          oMau('Màu mái', ts.mau?.mai, '#9e4533', (v) => ghiTs((m) => { m.mau = { ...m.mau, mai: v }; })),
          oMau('Màu sàn', ts.mau?.san, '#b8b3a8', (v) => ghiTs((m) => { m.mau = { ...m.mau, san: v }; }))),
        tao('h3', { textContent: `Cầu thang (${ts.cauThang?.length ?? 0})` }),
        ...(ts.cauThang ?? []).map((c, i) => tao('div', { lop: 'o' },
          tao('div', { lop: 'luoi-2' },
            oChon('Kiểu', c.kieu, KIEU_THANG, (v) => ghiTs((m) => { m.cauThang![i].kieu = v; })),
            oSo('Từ tầng', c.tuTang + 1, (v) => ghiTs((m) => { m.cauThang![i].tuTang = Math.max(0, Math.min(m.tang.length - 2, Math.round(v) - 1)); }), { min: 1, max: ts.tang.length - 1, buoc: 1 }),
            oSo('x (m)', c.x, (v) => ghiTs((m) => { m.cauThang![i].x = v; }), { buoc: 0.1 }), oSo('z (m)', c.z, (v) => ghiTs((m) => { m.cauThang![i].z = v; }), { buoc: 0.1 }),
            oSo('Hướng lên (độ)', Math.round((c.huong * 180) / Math.PI), (v) => ghiTs((m) => { m.cauThang![i].huong = Math.atan2(Math.sin((v * Math.PI) / 180), Math.cos((v * Math.PI) / 180)); }), { buoc: 90 }),
            oSo('Rộng vế (m)', c.rong, (v) => ghiTs((m) => { m.cauThang![i].rong = Math.max(0.6, Math.min(5, v)); }), { min: 0.6, max: 5, buoc: 0.1 })),
          nut('Xóa cầu thang', () => ghiTs((m) => { m.cauThang!.splice(i, 1); }), 'nguy nho'))),
        ts.tang.length > 1 ? nut('Thêm cầu thang', () => ghiTs((m) => { (m.cauThang ??= []).push({ kieu: 'thang', tuTang: 0, x: 0, z: 0, huong: 0, rong: 1.2 }); })) : '',
        tao('h3', { textContent: `Lỗ sàn / đục sàn (${ts.lo?.length ?? 0}) - lỗ cầu thang tự khoét` }),
        ...(ts.lo ?? []).map((l, i) => tao('div', { lop: 'o' },
          tao('div', { lop: 'luoi-2' },
            oChon('Hình', l.hinh === 'da-giac' ? 'chu-nhat' : l.hinh, { 'chu-nhat': 'Chữ nhật', tron: 'Tròn' }, (v) => ghiTs((m) => { m.lo![i].hinh = v; })),
            oSo('Sàn tầng', l.tang + 1, (v) => ghiTs((m) => { m.lo![i].tang = Math.max(1, Math.min(m.tang.length - 1, Math.round(v) - 1)); }), { min: 2, max: ts.tang.length, buoc: 1 }),
            oSo('x (m)', l.x, (v) => ghiTs((m) => { m.lo![i].x = v; }), { buoc: 0.1 }), oSo('z (m)', l.z, (v) => ghiTs((m) => { m.lo![i].z = v; }), { buoc: 0.1 }),
            l.hinh === 'tron' ? oSo('Bán kính (m)', l.r ?? 1, (v) => ghiTs((m) => { m.lo![i].r = Math.max(0.1, Math.min(50, v)); }), { min: 0.1, buoc: 0.1 })
              : oSo('Rộng x sâu (m)', l.rong ?? 2, (v) => ghiTs((m) => { m.lo![i].rong = Math.max(0.2, v); m.lo![i].sau = m.lo![i].sau ?? Math.max(0.2, v); }), { min: 0.2, buoc: 0.1 }),
            oTich('Lan can quanh lỗ', Boolean(l.lanCan), (v) => ghiTs((m) => { m.lo![i].lanCan = v || undefined; }))),
          nut('Xóa lỗ', () => ghiTs((m) => { m.lo!.splice(i, 1); }), 'nguy nho'))),
        ts.tang.length > 1 ? nut('Đục lỗ sàn', () => ghiTs((m) => { (m.lo ??= []).push({ tang: 1, hinh: 'chu-nhat', x: 0, z: 0, rong: 2, sau: 2, lanCan: true }); }), '', 'Lỗ thông tầng / giếng trời ở sàn tầng 2') : '',
        tao('h3', { textContent: `Cửa (${ts.cua?.length ?? 0})` }),
        ...(ts.cua ?? []).map((c, i) => tao('div', { lop: 'o' },
          tao('div', { lop: 'luoi-2' },
            oChon('Kiểu', c.kieu, { 'cua-di': 'Cửa đi', 'cua-so': 'Cửa sổ' }, (v) => ghiTs((m) => { m.cua![i].kieu = v; })),
            oSo('Cạnh', c.canh + 1, (v) => ghiTs((m) => { m.cua![i].canh = Math.max(0, Math.min(m.vien.length - 1, Math.round(v) - 1)); }), { min: 1, max: ts.vien.length, buoc: 1 }),
            oSo('Tầng', c.tang + 1, (v) => ghiTs((m) => { m.cua![i].tang = Math.max(0, Math.min(m.tang.length - 1, Math.round(v) - 1)); }), { min: 1, max: ts.tang.length, buoc: 1 }),
            oSo('Cách đầu cạnh (m)', c.u, (v) => ghiTs((m) => { m.cua![i].u = Math.max(0, v); }), { min: 0, buoc: 0.1 }),
            oSo('Rộng (m)', c.rong, (v) => ghiTs((m) => { m.cua![i].rong = Math.max(0.2, v); }), { min: 0.2, buoc: 0.1 }),
            oSo('Cao (m)', c.cao, (v) => ghiTs((m) => { m.cua![i].cao = Math.max(0.2, v); }), { min: 0.2, buoc: 0.1 })),
          nut('Xóa cửa', () => ghiTs((m) => { m.cua!.splice(i, 1); }), 'nguy nho'))),
        nut('Thêm cửa sổ', () => ghiTs((m) => { (m.cua ??= []).push({ canh: 0, tang: 0, u: 0.5, rong: 1.2, cao: 1.4, bauCua: 0.9, kieu: 'cua-so' }); })),
        nc.nutSanNen(nc.vienCtts.get(t.id)),
        t.mau ? nut('Dựng lại theo mẫu (mất sửa từng phần)', () => { const o = { ...t.mau!, mai: ts.mai.kieu, thang: ts.cauThang?.[0]?.kieu ?? 'U', mau: ts.mau }; ghi({ ts: mauNha(o) }); }) : '',
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'mat-bang') {
      const phang = t.muc !== undefined || (t.doc ?? 0) > 0;
      ra.push(oChon('Vật liệu', t.vl, NHAN_VL_MB, (v) => ghi({ vl: v })),
        tao('p', { lop: 'tam', textContent: `Diện tích ${dinhDienTich(dienTich(t.vong))} · ${t.vong.length} đỉnh · ${phang ? 'mặt phẳng' : 'bám địa hình'}` }),
        tao('div', { lop: 'luoi-2' },
          oSo('Bó vỉa cao (m)', t.boVia ?? 0, (v) => ghi({ boVia: v > 0 ? Math.min(GIOI_HAN_MB.boVia[1], v) : undefined }), { min: 0, max: GIOI_HAN_MB.boVia[1], buoc: 0.05 }),
          oSo('Nâng khỏi đất (m)', t.nang ?? 0.05, (v) => ghi({ nang: Math.max(0, Math.min(GIOI_HAN_MB.nang[1], v)) }), { min: 0, max: GIOI_HAN_MB.nang[1], buoc: 0.05 }),
          oSo('Độ dốc thoát nước (%)', t.doc ?? 0, (v) => ghi(v > 0 ? { doc: Math.min(GIOI_HAN_MB.doc[1], v), huongDoc: t.huongDoc ?? 0 } : { doc: undefined, huongDoc: undefined }), { min: 0, max: GIOI_HAN_MB.doc[1], buoc: 0.5 }),
          (t.doc ?? 0) > 0 ? oSo('Hướng nước chảy (độ, 0 = đông, 90 = nam)', Math.round(((t.huongDoc ?? 0) * 180) / Math.PI), (v) => ghi({ huongDoc: Math.round(((v * Math.PI) / 180) * 1000) / 1000 }), { buoc: 15 }) : '',
          oChu('Cao độ tại tâm (m, trống = theo địa hình)', t.muc === undefined ? '' : String(t.muc), (v) => { const so = Number(v.replace(',', '.')); ghi({ muc: v.trim() && Number.isFinite(so) ? Math.max(GIOI_HAN_MB.muc[0], Math.min(GIOI_HAN_MB.muc[1], so)) : undefined }); }, 12)),
        t.muc !== undefined ? nut('Bỏ cao độ cố định (bám địa hình)', () => ghi({ muc: undefined })) : '',
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'vach-ke') {
      const coNet = t.kieu === 'net' || t.kieu === 'cung' || t.kieu === 'tron' || t.kieu === 'chu-nhat';
      const dai = (MAC_DINH_VK.dai as Record<string, number>)[t.kieu]; const ngang = (MAC_DINH_VK.ngang as Record<string, number>)[t.kieu];
      const soO = t.kieu === 'o-do' ? soODo(chieuDai(t.diem), t.goc ?? 90, t.dai ?? MAC_DINH_VK.dai['o-do'], t.ngang ?? MAC_DINH_VK.ngang['o-do']) : 0;
      ra.push(tao('p', { lop: 'tam', textContent: `${NHAN_VK[t.kieu]} · ${t.diem.length} điểm · dài ${dinhDai(chieuDai(t.diem))}${soO ? ` · ${soO} ô` : ''} - kéo điểm (chế độ Đỉnh) để sửa hình.` }),
        oChon('Màu', t.mau ?? (t.kieu === 'o-bus' ? 'vang' : 'trang'), NHAN_MAU_VK, (v) => ghi({ mau: v })),
        coNet ? oChon('Nét', t.net ?? 'lien', NHAN_NET_VK, (v) => ghi({ net: v === 'lien' ? undefined : v })) : '',
        t.kieu === 'o-do' ? oChon('Góc ô đỗ', String(t.goc ?? 90), { 90: '90°', 60: '60°', 45: '45°' }, (v) => ghi({ goc: v === '90' ? undefined : Number(v) })) : '',
        t.kieu === 'mui-ten' ? oChon('Mũi tên', t.muiTen ?? 'thang', NHAN_MUI_TEN_VK, (v) => ghi({ muiTen: v })) : '',
        t.kieu === 'chu' ? oChon('Chữ', t.chu ?? 'STOP', { STOP: 'STOP', BUS: 'BUS' }, (v) => ghi({ chu: v })) : '',
        tao('div', { lop: 'luoi-2' },
          t.kieu !== 'nguoi-di-bo' && t.kieu !== 'chu' && t.kieu !== 'mui-ten' ? oSo('Bề rộng nét (m)', t.rong ?? (t.kieu === 'vach-dung' ? MAC_DINH_VK.rongDung : MAC_DINH_VK.rong), (v) => ghi({ rong: Math.max(0.05, Math.min(1, v)) }), { min: 0.05, max: 1, buoc: 0.05 }) : '',
          dai !== undefined ? oSo(t.kieu === 'chu' ? 'Cao chữ (m)' : 'Chiều dài (m)', t.dai ?? dai, (v) => ghi({ dai: Math.max(1, Math.min(20, v)) }), { min: 1, max: 20, buoc: 0.5 }) : '',
          ngang !== undefined ? oSo('Bề rộng (m)', t.ngang ?? ngang, (v) => ghi({ ngang: Math.max(0.5, Math.min(20, v)) }), { min: 0.5, max: 20, buoc: 0.1 }) : ''),
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'cau-thang') {
      const bt = boTriThang(t, nc.cao);
      const doiDoan = (i: number, gt: Partial<DoanThang>) => ghi({ doan: t.doan.map((d, j) => { if (j !== i) return d; const m = { ...d, ...gt }; if (m.chenh === undefined) delete m.chenh; return m; }) });
      const so = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));
      ra.push(tao('p', { lop: 'tam', textContent: `${t.diem.length - 1} đoạn · ${bt.tongBac} bậc · dài ${dinhDai(chieuDai(t.diem))}${Math.abs(bt.lech) >= 0.1 ? ` · cuối thang lệch đất ${bt.lech > 0 ? '+' : ''}${bt.lech.toFixed(2)} m (đoạn quá dốc: tăng cao bậc hoặc giảm sâu bậc)` : ' · khớp địa hình'}` }),
        tao('div', { lop: 'luoi-2' },
          oSo('Bề rộng (m)', t.rong, (v) => ghi({ rong: so(v, GIOI_HAN_THANG.rong) }), { min: GIOI_HAN_THANG.rong[0], max: GIOI_HAN_THANG.rong[1], buoc: 0.1 }),
          oChon('Vật liệu', t.vl ?? 'da', NHAN_VL_THANG, (v) => ghi({ vl: v })),
          oChu('Cao độ chân (m, trống = theo đất)', t.muc === undefined ? '' : String(t.muc), (v) => { const x = Number(v.replace(',', '.')); ghi({ muc: v.trim() && Number.isFinite(x) ? so(x, GIOI_HAN_THANG.muc) : undefined }); }, 12)),
        oTich('Lan can hai bên', Boolean(t.lanCan), (v) => ghi({ lanCan: v || undefined })),
        ...t.doan.map((d, i) => {
          const b = bt.doan[i];
          return tao('fieldset', { lop: 'doan-thang' },
            tao('legend', { textContent: `Đoạn ${i + 1}: ${b?.soBac ?? 0} bậc${b?.soBac ? ` sâu ${b.sauThuc.toFixed(2)} m` : ''}${d.caoBac > BAC_DI_DUOC ? ' - bậc quá cao để đi' : ''}` }),
            tao('div', { lop: 'luoi-2' },
              oSo('Cao bậc (m)', d.caoBac, (v) => doiDoan(i, { caoBac: so(v, GIOI_HAN_THANG.caoBac) }), { min: GIOI_HAN_THANG.caoBac[0], max: GIOI_HAN_THANG.caoBac[1], buoc: 0.01 }),
              oSo('Sâu bậc tối thiểu (m)', d.sauBac, (v) => doiDoan(i, { sauBac: so(v, GIOI_HAN_THANG.sauBac) }), { min: GIOI_HAN_THANG.sauBac[0], max: GIOI_HAN_THANG.sauBac[1], buoc: 0.05 }),
              oSo('Chiếu nghỉ (m)', d.nghi, (v) => doiDoan(i, { nghi: so(v, GIOI_HAN_THANG.nghi) }), { min: 0, max: GIOI_HAN_THANG.nghi[1], buoc: 0.5 }),
              oChu('Chênh cao (m, trống = theo đất)', d.chenh === undefined ? '' : String(d.chenh), (v) => { const x = Number(v.replace(',', '.')); doiDoan(i, { chenh: v.trim() && Number.isFinite(x) ? so(x, GIOI_HAN_THANG.chenh) : undefined }); }, 8)));
        }),
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'nen-mong') {
      const cot = viTriCot(t).length;
      ra.push(tao('p', { lop: 'tam', textContent: `Diện tích ${dinhDienTich(dienTich(t.vong))} · mặt sàn ${mucSan(t, nc.cao).toFixed(2)} m${t.kieu === 'cot' ? ` · ${cot} cột` : ''}` }),
        oChon('Kiểu móng', t.kieu, NHAN_KIEU_NM, (v) => ghi(v === 'cot' ? { kieu: v } : { kieu: v, vlCot: undefined, soCot: undefined, cachCot: undefined })),
        t.kieu === 'cot' ? oChon('Vật liệu cột', t.vlCot ?? 'be-tong', NHAN_VL_COT, (v) => ghi({ vlCot: v })) : '',
        t.kieu === 'cot' ? oSo('Số cột (trống = theo độ thưa)', t.soCot ?? '', (v) => ghi({ soCot: v > 0 ? Math.round(Math.min(GIOI_HAN_NM.soCot[1], v)) : undefined }), { min: 0, max: GIOI_HAN_NM.soCot[1], buoc: 1 }) : '',
        t.kieu === 'cot' ? oTruot('Độ thưa cột', t.cachCot ?? CACH_COT, (v) => ghi({ cachCot: v, soCot: undefined }), { min: GIOI_HAN_NM.cachCot[0], max: GIOI_HAN_NM.cachCot[1], buoc: 0.5, donVi: ' m' }) : '',
        oChon('Sàn', t.san, NHAN_SAN_NM, (v) => ghi({ san: v, ...(v !== 'go-van' ? { khe: undefined } : {}) })),
        t.san === 'go-van' ? oTruot('Khe ván', Math.round((t.khe ?? KHE_VAN) * 1000), (v) => ghi({ khe: v / 1000 }), { min: 0, max: GIOI_HAN_NM.khe[1] * 1000, buoc: 1, donVi: ' mm' }) : '',
        tao('div', { lop: 'luoi-2' },
          oSo('Cao hơn đất cao nhất (m)', t.nang ?? NANG_NM, (v) => ghi({ nang: Math.max(0, Math.min(GIOI_HAN_NM.nang[1], v)) }), { min: 0, max: GIOI_HAN_NM.nang[1], buoc: 0.05 }),
          oChu('Cao độ sàn (m, trống = tự)', t.muc === undefined ? '' : String(t.muc), (v) => { const x = Number(v.replace(',', '.')); ghi({ muc: v.trim() && Number.isFinite(x) ? Math.max(GIOI_HAN_NM.muc[0], Math.min(GIOI_HAN_NM.muc[1], x)) : undefined }); }, 12)),
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'co-rai') {
      const uoc = Math.round(t.diem.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - t.diem[i - 1][0], p[1] - t.diem[i - 1][1]) : 0), 0) * 2 * t.banKinh * t.matDo + Math.PI * t.banKinh ** 2 * t.matDo);
      ra.push(tao('p', { lop: 'tam', textContent: `${NHAN_KIEU_CO[t.kieu ?? 'co']} · ${t.diem.length} điểm nét · ~${uoc} bụi tối đa (trước khi né) · lưới ${canhO(t.matDo).toFixed(2)} m` }),
        oChon('Dạng cỏ', t.kieu ?? 'co', NHAN_KIEU_CO, (v) => ghi({ kieu: v === 'co' ? undefined : v })),
        oTruot('Bán kính cọ', t.banKinh, (v) => ghi({ banKinh: v }), { min: GIOI_HAN_CO.banKinh[0], max: GIOI_HAN_CO.banKinh[1], buoc: 0.5, donVi: ' m' }),
        oTruot('Mật độ', t.matDo, (v) => ghi({ matDo: v }), { min: GIOI_HAN_CO.matDo[0], max: GIOI_HAN_CO.matDo[1], buoc: 0.1, donVi: ' bụi/m²' }),
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'hu-hong') {
      ra.push(oChon('Loại', t.kieu, NHAN_HH, (v) => ghi({ kieu: v, r: MAC_DINH_HH[v].r, sau: MAC_DINH_HH[v].sau })),
        tao('div', { lop: 'luoi-2' },
          oSo('Bán kính (m)', t.r, (v) => ghi({ r: Math.max(0.15, Math.min(30, v)) }), { min: 0.15, max: 30, buoc: 0.05 }),
          oSo('Sâu (m)', t.sau, (v) => ghi({ sau: Math.max(0.01, Math.min(3, v)) }), { min: 0.01, max: 3, buoc: 0.01 }),
          oSo('X (m)', t.x, (v) => ghi({ x: v }), { buoc: 0.5 }), oSo('Z (m)', t.z, (v) => ghi({ z: v }), { buoc: 0.5 })),
        tao('p', { lop: 'tam', textContent: `Xe qua đây chậm còn ${Math.round(MAC_DINH_HH[t.kieu].heSo * 100)}% tốc độ tối đa và bị xóc theo độ sâu.` }),
        tao('div', { lop: 'hang' }, xoaNut));
    } else if (t.loai === 'bien-bao') {
      ra.push(oChon('Kiểu biển', t.kieu, NHAN_BIEN as Record<string, string>, (v) => ghi({ kieu: v })),
        t.kieu === 'toc-do' || t.kieu === 'toc-min' ? oSo('Số trên biển (km/h)', t.so ?? (t.kieu === 'toc-do' ? 40 : 30), (v) => ghi({ so: Math.max(5, Math.min(120, Math.round(v / 5) * 5)) }), { min: 5, max: 120, buoc: 5 }) : '',
        tao('div', { lop: 'luoi-2' },
          oSo('Hướng mặt biển (độ)', Math.round((t.huong * 180) / Math.PI), (v) => ghi({ huong: Math.round(Math.atan2(Math.sin((v * Math.PI) / 180), Math.cos((v * Math.PI) / 180)) * 1000) / 1000 }), { buoc: 15 }),
          oSo('X (m)', t.x, (v) => ghi({ x: v }), { buoc: 0.5 }), oSo('Z (m)', t.z, (v) => ghi({ z: v }), { buoc: 0.5 })),
        tao('div', { lop: 'hang' }, nut('Quay 180°', () => ghi({ huong: Math.round(Math.atan2(-Math.sin(t.huong), -Math.cos(t.huong)) * 1000) / 1000 })), xoaNut));
    } else if (t.loai === 'do-cao') {
      ra.push(tao('div', { lop: 'luoi-2' },
        oSo('Bán kính (m)', t.banKinh, (v) => ghi({ banKinh: Math.max(1, Math.min(200, v)) }), { min: 1, max: 200 }),
        oSo('Độ đổi (m)', t.doi, (v) => ghi({ doi: Math.max(-50, Math.min(50, v)) }), { min: -50, max: 50 })), tao('div', { lop: 'hang' }, xoaNut));
    }
    if (t.loai !== 'chen-dinh') ra.push(khoiChung(t));
    { const v = L.vongChua(t); if (v) ra.push(khoiTrongVung(nc, v, t.id)); } // ST2 (d)
    if (TS.hinhCua(t)) ra.push(khoiTP());
    { const m = nc.khoiMat(t); if (m) ra.push(m); }
    if (TS.hinhCua(t) && !nc.tpBat()) ra.push(tao('p', { lop: 'tam', textContent: nc.dinhChon >= 0 ? `Đỉnh ${nc.dinhChon + 1} đang chọn - Delete để xóa đỉnh.` : nc.doanChon >= 0 ? `Đoạn ${nc.doanChon + 1} đang chọn - Delete để xóa đoạn (tuyến tách thành hai).` : `Kéo đỉnh trắng để sửa; kéo chấm xám giữa cạnh để thêm đỉnh; bấm một đỉnh rồi Delete để xóa đỉnh${t.loai === 'them-duong' || t.loai === 'ha-tang' ? '; bấm chấm xám để chọn đoạn' : ''}.` }));
    const vd = nc.vanDe.filter((v) => v.id === c.id);
    if (vd.length) ra.push(tao('div', { lop: 'canh-bao' }, ...vd.map((v) => tao('div', { textContent: `${v.muc === 'loi' ? 'Lỗi' : 'Cảnh báo'}: ${v.tb}` }))));
    ra.push(nc.nutChung(), nc.xemVanBan(t));
    ghiBang(ra);
  };
  return { datTP, bienDoiTP, xoaTP, lenhTP, suaRibbon, vuongGocChon, xoaDoanChon, xoaDinhChon };
};
