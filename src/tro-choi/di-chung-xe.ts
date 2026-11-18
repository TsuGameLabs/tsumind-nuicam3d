/**
 * MP2 (18/11/2026) - ĐI CHUNG XE: lớp GIAO DIỆN + mạng của máy trạng thái thuần `src/loi/di-cung.ts`.
 *
 * Sáu thao tác người dùng yêu cầu: mời đi cùng, xin lên xe, đổi tay lái, đổi ghế, đề nghị dừng, rời xe ngay. Mọi thao tác
 * đi qua MỘT đường: `buocDiCung(trạng thái, sự kiện)` -> danh sách VIỆC, module này chỉ dịch việc thành DOM / tin phòng /
 * thay đổi trò chơi. Không có cờ rời rạc nào ở đây - thêm luật thì sửa máy trạng thái (có vitest), không sửa chỗ này.
 *
 * QUYỀN VẬT LÝ: chỉ tài xế chạy vật lý xe; khách ngồi theo gói vị trí của tài xế (`vong-lap.ts` đọc `nc.diCung`). Đổi tay lái
 * = bàn giao đúng quyền đó: người nhận lái tiếp TỪ chỗ / hướng / tốc độ cuối của xe (`nc.nhanLai`), người nhường thành khách.
 */
import {
  CHO_HOI, aiChoXin, aiDeMoi, buocDiCung, cauHoi, choTrongPt, choXe, diemRoiXe, giayConLai, laXe, maChuXe, nhanYeuCau,
  quyenVatLy, soChoKhach, TT_DI_CUNG,
  type MaYeuCau, type SuKienDiCung, type TrangThaiDiCung, type ViecDiCung,
} from '../loi/di-cung';
import { vanTocCuoi } from '../loi/dong-bo';
import { NHAN_PT, type LoaiXe } from '../loi/phuong-tien';
import { nenKhach, type TinDiCungNhan } from '../giao-dien/nhieu-nguoi';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiDiChungXe = (nc: NguCanh) => {
  const { hoi, kho, nhieuNguoi } = nc;
  // `timChuXe` / `tenKhac` do `khoiNhieuNguoi` trả về (main.ts gắn vào nc) - đọc qua nc để module này chỉ nhận MỘT tham số.
  const phu = { timChuXe: (id: number) => nc.timChuXe(id), tenKhac: (id: number) => nc.tenKhac(id) };
  const hopBao = hoi('#loi-xin-di');
  const hopBaoChu = hoi('#loi-xin-di-chu');
  const hopBaoDem = hoi('#loi-xin-di-dem');
  const hop = hoi<HTMLDialogElement>('#hop-di-chung');
  const nutMo = hoi<HTMLButtonElement>('#mo-di-chung');
  const nutXin = hoi<HTMLButtonElement>('#xin-di');
  // Đóng QUA NGĂN LỚP (xem `su-co.ts`): `dialog.close()` trực tiếp để lại mã hộp trong ngăn tới khi sự kiện `close` async tới -
  // mở lại hộp đó ngay sau đó sẽ bị sự kiện cũ đóng mất.
  const dongHop = () => { if (hop.open) nc.quanLop.dong(hop); };
  const oVai = hoi('#dcx-vai');
  const oCho = hoi('#dcx-cho');
  const oNut = hoi('#dcx-nut');
  let tt: TrangThaiDiCung = TT_DI_CUNG;
  let demKhoa = '';
  let veLuc = 0;
  /** Mã người gửi lời xin bằng đường tin CŨ `xin-di` (đợt 9 Q5) - trả lời phải đi đúng đường đó. */
  const xinCu = new Set<number>();
  /** Khách sắp bị bỏ khỏi danh sách: gói `pt` của họ chưa kịp đổi sau khi đồng ý - chờ 2 giây rồi mới bỏ. */
  const choRa = new Map<number, number>();

  /**
   * Tốc độ xe của người `id` (m/s) - từ gói MP1 của chính họ. Nhận theo MÃ (không theo `tt.chu`): lúc gọi trong `lamViec` thì
   * trạng thái đã đổi vai xong (`chu` về null), lấy theo `tt.chu` sẽ luôn ra 0 - xe bàn giao đứng sững, nhảy xuống sai chỗ.
   */
  const tocCuaXe = (id: number | null): number => {
    const k = id === null ? null : nhieuNguoi.khac.get(id);
    if (!k?.bd) return 0;
    const v = vanTocCuoi(k.bd);
    return Math.hypot(v.vx, v.vz);
  };
  const tocChuXe = (): number => tocCuaXe(tt.chu);

  const bao = (chu: string, ten?: number) => nc.bao(ten === undefined ? t(chu) : `${phu.tenKhac(ten)} ${t(chu)}`);

  const lamViec = (ds: ViecDiCung[]) => {
    for (const v of ds) {
      if (v.v === 'gui') nhieuNguoi.guiDiCung(v.den, { ma: v.ma, cho: v.cho, ...(v.loai ? { loai: v.loai } : {}) } as TinDiCungNhan);
      else if (v.v === 'dap') {
        // Lời xin tới bằng đường tin CŨ (`xin-di` của đợt 9 Q5) thì trả lời cũng bằng đường đó - máy khách bản trước không hiểu `dc`.
        if (xinCu.has(v.den)) { xinCu.delete(v.den); nhieuNguoi.traLoiDi(v.den, v.ok); }
        else nhieuNguoi.guiDiCung(v.den, { ma: v.ma, ok: v.ok, cho: v.cho, ...(v.loai ? { loai: v.loai } : {}), ...(v.ds ? { ds: nenKhach(v.ds) } : {}) });
      }
      else if (v.v === 'bao') bao(v.chu, v.ten);
      else if (v.v === 'len-xe') {
        // Lên xe người khác: thôi lái xe của mình / thôi bay rồi ngồi vào ghế (vòng lặp đặt chỗ theo gói của tài xế).
        if (nc.phuongTien !== 'di-bo') nc.xuongXe();
        if (nc.cheDoDC === 'bay') nc.roiBay(false);
        nc.diCung = { id: v.chu, ten: phu.tenKhac(v.chu), cho: v.cho, loai: v.loai };
        nc.bao(`${t('Đang đi cùng')} ${nc.diCung.ten} - ${choXe(v.loai)[v.cho] ? t(choXe(v.loai)[v.cho].nhan) : ''}`);
      } else if (v.v === 'roi-xe') {
        const cu = nc.diCung;
        const k = cu ? phu.timChuXe(cu.id) : null;
        nc.diCung = null;
        if (cu && k && Number.isFinite(k.x)) {
          const d = diemRoiXe(k, cu.loai, v.nhay ? tocCuaXe(cu.id) : 0);
          nc.denNoi(d.x, d.z);
          if (d.lan) nc.bao(t('Đã nhảy xuống lề phải - xe đang chạy nhanh.'));
        }
      } else if (v.v === 'nhan-lai') {
        // Nhận tay lái: xe giữ nguyên chỗ / hướng / tốc độ (vòng lặp đọc `nc.nhanLai` ở lượt chuyển sang lái).
        const k = phu.timChuXe(v.chu);
        nc.diCung = null;
        const toc = tocCuaXe(v.chu);
        if (k) { nc.denNoi(k.x, k.z); nc.nv.rotation.y = k.h; nc.nhanLai = { huong: k.h, toc }; }
        nc.phuongTien = v.loai;
        nc.menuXe.dongBo();
        nc.bao(`${t('Bạn đang lái')} ${t(NHAN_PT[v.loai])}`);
      } else if (v.v === 'nhuong-lai') {
        // Nhường tay lái: mình thành khách ở ghế người kia vừa rời, xe thuộc quyền vật lý của họ.
        const loai = nc.phuongTien === 'di-bo' ? null : (nc.phuongTien as LoaiXe);
        nc.phuongTien = 'di-bo';
        nc.menuXe.dongBo();
        if (loai) nc.diCung = { id: v.chu, ten: phu.tenKhac(v.chu), cho: v.cho, loai };
        nc.bao(`${phu.tenKhac(v.chu)} ${t('đang lái - bạn ngồi ghế khách')}`);
      } else if (v.v === 'dung-xe') {
        nc.dungTheoKhach = true;
        bao('đề nghị dừng - đang dừng xe', v.id);
      }
    }
    // Chỗ ngồi của mình là HÌNH CHIẾU của máy trạng thái: đổi ghế (tự ngồi vào ghế trống hoặc đổi với người khác) phải vào
    // `nc.diCung.cho` ngay - vòng lặp vẽ người và gói `pt` gửi đi đều đọc trường này.
    if (nc.diCung && tt.vai === 'khach' && nc.diCung.cho !== tt.cho) nc.diCung = { ...nc.diCung, cho: tt.cho };
    veHop();
    veHopBao();
  };

  const buoc = (sk: SuKienDiCung) => { const kq = buocDiCung(tt, sk); tt = kq.tt; lamViec(kq.viec); };

  // ---- Hộp Chấp nhận / Từ chối (đếm ngược CHO_HOI giây, chung cho cả sáu loại yêu cầu).
  const veHopBao = () => {
    const d = tt.den;
    hopBao.hidden = d === null;
    if (!d) { demKhoa = ''; return; }
    hopBaoChu.textContent = `${phu.tenKhac(d.id)} ${t(cauHoi(d.ma))}`;
  };
  const veDem = (luc: number) => {
    const d = tt.den;
    if (!d) return;
    const con = giayConLai(d, luc);
    const khoa = `${d.luc}:${con}`;
    if (khoa === demKhoa) return;
    demKhoa = khoa;
    hopBaoDem.textContent = `${con} ${t('giây')}`;
    hopBaoDem.style.setProperty('--phan', String(con / CHO_HOI));
  };
  // Công tắc "Cho người khác tự lên xe của tôi" (đợt 9 Q5): lời XIN được nhận ngay, không hiện hộp hỏi.
  const oChoTuLen = hoi<HTMLInputElement>('#cho-di-cung');
  try { oChoTuLen.checked = kho?.getItem('ban-do-3d.cho-di-cung') === '1'; } catch { /* riêng tư */ }
  tt = { ...tt, choTuLen: oChoTuLen.checked };
  oChoTuLen.addEventListener('change', () => {
    buoc({ k: 'cho-tu-len', bat: oChoTuLen.checked });
    try { kho?.setItem('ban-do-3d.cho-di-cung', oChoTuLen.checked ? '1' : '0'); } catch { /* riêng tư */ }
  });
  hoi('#xin-di-co').addEventListener('click', () => buoc({ k: 'dap', ok: true }));
  hoi('#xin-di-khong').addEventListener('click', () => buoc({ k: 'dap', ok: false }));

  // ---- Hộp "Đi chung xe": vai, sơ đồ chỗ, nút thao tác.
  const nut = (nhan: string, khi: () => void, tat = false): HTMLButtonElement => {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', textContent: nhan, disabled: tat });
    b.addEventListener('click', khi);
    return b;
  };
  /** Ai đang ngồi chỗ `i` của xe mình đang đi (tài xế thấy khách, khách thấy tài xế + khách khác). */
  const aiOCho = (i: number): { id: number; ten: string } | null => {
    if (i === 0) return tt.vai === 'lai' ? { id: nhieuNguoi.id(), ten: t('Bạn') } : tt.chu === null ? null : { id: tt.chu, ten: phu.tenKhac(tt.chu) };
    if (tt.vai === 'khach' && i === tt.cho) return { id: nhieuNguoi.id(), ten: t('Bạn') };
    const k = tt.vai === 'lai' ? tt.khach.find((x) => x.cho === i) : dsKhachKhac().find((x) => x.cho === i);
    return k ? { id: k.id, ten: phu.tenKhac(k.id) } : null;
  };
  /** Khách khác trên CÙNG xe (suy từ gói `pt` của phòng - không ai gửi riêng danh sách cho khách). */
  const dsKhachKhac = (): Array<{ id: number; cho: number }> => {
    if (tt.vai !== 'khach' || tt.chu === null) return [];
    const ra: Array<{ id: number; cho: number }> = [];
    for (const k of nhieuNguoi.khac.values()) if (maChuXe(k.pt) === tt.chu) ra.push({ id: k.id, cho: choTrongPt(k.pt) });
    return ra;
  };

  const veHop = () => {
    const tren = tt.vai !== 'ngoai';
    nutMo.hidden = !tren;
    if (!hop.open) return;
    if (!tren) { dongHop(); return; }
    const loai = tt.loai;
    if (!loai) return;
    oVai.textContent = tt.vai === 'lai'
      ? `${t('Bạn đang lái')} ${t(NHAN_PT[loai])} - ${tt.khach.length} ${t('khách trên xe')}`
      : `${t('Bạn đi cùng')} ${phu.tenKhac(tt.chu ?? 0)} (${t(NHAN_PT[loai])}) - ${t(choXe(loai)[tt.cho]?.nhan ?? '')}`;
    const khachKhac = dsKhachKhac();
    oCho.replaceChildren(...choXe(loai).map((c) => {
      const o = document.createElement('li');
      const ai = aiOCho(c.i);
      const toi = ai?.id === nhieuNguoi.id();
      o.className = `dcx-o${toi ? ' toi' : ''}${c.lai ? ' lai' : ''}`;
      const ten = document.createElement('span');
      ten.textContent = `${t(c.nhan)}: ${ai ? ai.ten : t('trống')}`;
      o.append(ten);
      // Khách: ghế TRỐNG đổi ngay; ghế có người khác thì xin đổi (họ phải đồng ý); ghế lái thì xin đổi tay lái.
      if (tt.vai === 'khach' && !toi) {
        if (!ai) o.append(nut(t('Ngồi vào'), () => buoc({ k: 'doi-cho', cho: c.i, dsKhach: khachKhac })));
        else if (c.lai) o.append(nut(t(nhanYeuCau('doi-lai')), () => buoc({ k: 'gui', ma: 'doi-lai', id: ai.id, luc: performance.now() })));
        else o.append(nut(t(nhanYeuCau('doi-cho')), () => buoc({ k: 'gui', ma: 'doi-cho', id: ai.id, luc: performance.now() })));
      }
      // Tài xế: mời khách trên xe lái thay.
      if (tt.vai === 'lai' && ai && !toi) o.append(nut(t(nhanYeuCau('doi-lai')), () => buoc({ k: 'gui', ma: 'doi-lai', id: ai.id, luc: performance.now() })));
      return o;
    }));
    const nuts: HTMLButtonElement[] = [];
    if (tt.vai === 'khach') {
      nuts.push(nut(t(nhanYeuCau('dung')), () => { if (tt.chu !== null) buoc({ k: 'gui', ma: 'dung', id: tt.chu, luc: performance.now() }); }, tt.gui !== null));
      nuts.push(nut(t('Rời xe ngay'), () => { buoc({ k: 'xuong', dangChay: tocChuXe() > 1 }); dongHop(); }));
    } else {
      nuts.push(nut(t('Xuống xe'), () => { nc.xuongXe(); dongHop(); }));
    }
    oNut.replaceChildren(...nuts);
  };
  nutMo.addEventListener('click', () => { nc.moHop(hop); veHop(); });
  hoi('#dong-di-chung').addEventListener('click', () => dongHop());

  // ---- Tin từ phòng chơi.
  nhieuNguoi.nghe.diCung = (tuId, m) => {
    const loai = m.loai !== undefined && laXe(m.loai) ? m.loai : null;
    if (m.ok === undefined) buoc({ k: 'nhan', ma: m.ma, id: tuId, cho: m.cho, loai, luc: performance.now() });
    else buoc({ k: 'tra-loi', ma: m.ma, id: tuId, ok: m.ok, cho: m.cho, loai, ...(m.ds ? { ds: m.ds.map(([id, cho]) => ({ id, cho })) } : {}) });
  };
  // Đợt 9 Q5 giữ nguyên đường tin cũ: máy khách bản trước chỉ biết `xin-di` / `tra-loi-di`.
  nhieuNguoi.nghe.xinDi = (tuId) => { xinCu.add(tuId); buoc({ k: 'nhan', ma: 'xin', id: tuId, luc: performance.now() }); };
  nhieuNguoi.nghe.traLoiDi = (tuId, ok) => {
    const pt = phu.timChuXe(tuId)?.pt;
    buoc({ k: 'tra-loi', ma: 'xin', id: tuId, ok, cho: 1, loai: pt !== undefined && laXe(pt) ? pt : null });
  };
  nhieuNguoi.nghe.raPhong = (id) => { xinCu.delete(id); choRa.delete(id); buoc({ k: 'mat', id }); };

  /**
   * Khách trên xe MÌNH lái: suy từ gói `pt` của phòng (một nguồn - không ai gửi riêng danh sách). Vừa đồng ý thì gói `pt` mới của
   * khách cần một nhịp mạng mới tới - chờ 2 giây rồi mới bỏ khỏi danh sách.
   */
  const dongBoKhach = (luc: number) => {
    if (tt.vai !== 'lai') { if (choRa.size) choRa.clear(); return; }
    const toi = nhieuNguoi.id();
    for (const k of nhieuNguoi.khac.values()) {
      if (maChuXe(k.pt) !== toi) continue;
      choRa.delete(k.id);
      const cho = choTrongPt(k.pt);
      if (!tt.khach.some((x) => x.id === k.id && x.cho === cho)) buoc({ k: 'khach-len', id: k.id, cho });
    }
    for (const x of tt.khach) {
      const n = nhieuNguoi.khac.get(x.id);
      if (n && maChuXe(n.pt) === toi) continue;
      const t0 = choRa.get(x.id) ?? luc;
      choRa.set(x.id, t0);
      if (luc - t0 > 2000) { choRa.delete(x.id); buoc({ k: 'khach-ra', id: x.id }); }
    }
  };

  return {
    /** Trạng thái đi chung xe (vòng lặp đọc để biết quyền vật lý / chỗ ngồi). */
    tt: () => tt,
    quyenVatLy: () => quyenVatLy(tt),
    /**
     * Mỗi khung (vòng lặp gọi MỘT dòng): hết hạn 15 giây, đếm ngược trên hộp, nút "Xin / Mời đi cùng", nút mở hộp.
     * Trả mã người ở gần để xin / mời (vòng lặp giữ ở `nc.ganXin` cho nút bấm và phép thử), hoặc `null`.
     */
    nhip: (luc: number, o: { x: number; z: number; loai: LoaiXe | null; diBo: boolean }): number | null => {
      if (tt.gui !== null || tt.den !== null) buoc({ k: 'nhip', luc });
      dongBoKhach(luc);
      veDem(luc);
      // Hộp đang mở: vẽ lại mỗi giây - người khác đổi ghế / lên xe không sinh sự kiện ở máy này.
      if (nutMo.hidden !== (tt.vai === 'ngoai') || (hop.open && luc - veLuc > 1000)) { veLuc = luc; veHop(); }
      const gan = tt.gui !== null ? null : o.loai
        ? aiDeMoi({ x: o.x, z: o.z, dangLai: true, conCho: tt.vai === 'lai' && tt.khach.length < soChoKhach(o.loai) }, nhieuNguoi.khac.values())
        : aiChoXin({ x: o.x, z: o.z, diBo: o.diBo, dangCung: tt.vai === 'khach' }, nhieuNguoi.khac.values());
      nutXin.hidden = gan === null;
      if (gan !== null) nutXin.textContent = `${t(nhanYeuCau(o.loai ? 'moi' : 'xin'))} ${phu.tenKhac(gan)}`;
      return gan;
    },
    /**
     * Tài xế đã nhận "đề nghị dừng": vòng lặp nhả ga + phanh tới khi xe đứng. Tài xế đạp ga lại là hủy lệnh. THUẦN theo `nc`.
     */
    lenhDung: (toc: number, ga: number): boolean => {
      if (!nc.dungTheoKhach) return false;
      if (Math.abs(toc) >= 0.3 && ga <= 0.25) return true;
      nc.dungTheoKhach = false;
      nc.bao(t(Math.abs(toc) < 0.3 ? 'Đã dừng xe theo đề nghị của khách.' : 'Đi tiếp - thôi dừng theo đề nghị.'));
      return false;
    },
    /** Người chơi gửi một yêu cầu (nút "Xin đi cùng" / "Mời đi cùng" / bảng Người đang chơi). */
    gui: (ma: MaYeuCau, id: number) => buoc({ k: 'gui', ma, id, luc: performance.now() }),
    /**
     * Vòng lặp (lượt ĐỔI phương tiện): đồng bộ vai "đang lái xe CỦA MÌNH". Chỉ chạm khi LỆCH - lượt bàn giao tay lái vừa xong
     * đã đặt đúng vai rồi, gọi `lai` lần nữa sẽ xóa sạch danh sách khách vừa nhận.
     */
    dongBoLai: (loai: LoaiXe | null) => {
      if (loai !== null) { if (tt.vai !== 'lai' || tt.loai !== loai) buoc({ k: 'lai', loai }); }
      else if (tt.vai === 'lai') buoc({ k: 'xuong' });
    },
    /** Người chơi rời xe (nút "Rời xe ngay" / chuyển sang Đi bộ) - xe đang chạy thì NHẢY xuống lề phải. */
    roiXe: (dangChay = tocChuXe() > 1) => buoc({ k: 'xuong', dangChay }),
    /** Khách trên xe MÌNH lái (`nhip` đã gọi mỗi khung; xuất ra cho phép thử). */
    dongBoKhach,
    veHop,
  };
};
