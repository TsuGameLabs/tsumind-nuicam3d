/**
 * CÁP TREO - LUỒNG KHÁCH (CT1, 30/11/2026): tới gần ga -> nút nổi giữa phía trên "Đi cáp treo?" -> hộp thoại mô tả + chọn loại vé
 * (giá + thời điểm giá của studio, ST8) -> lên cabin (khoá điều khiển, trạng thái `cap-treo`) -> thanh tiến độ + thời gian còn lại
 * -> tới ga đích thì bước ra.
 *
 * Lõi thuần: `loi/ve-cap-treo.ts` (lựa chọn vé, lượt về của vé khứ hồi) + `loi/cap-treo.ts` (`chonCabinRoiGa`, `tienDoCap`).
 * Giá: gói công khai `/api/gia-dich-vu` nạp MỘT lần lúc người chơi tới ga đầu tiên (`gia-dich-vu` + `ve-cap-treo` nạp TRỄ - gói
 * khởi động sát trần 300 kB); máy chủ lỗi / ngoại tuyến thì dùng giá tham khảo trong mã (`goiDichVuGoc`).
 * Trò chơi KHÔNG thu tiền: vé là thông tin niêm yết, chọn vé là lên cabin.
 */
import { chonCabinRoiGa, chuConLai, gaChanNui, tienDoCap, type DiemTua } from '../loi/cap-treo';
import { t } from '../loi/ngon-ngu';
import type { GoiDichVu } from '../loi/gia-dich-vu';
import type { LoaiVe, LuaChonVe, ViTriGa } from '../loi/ve-cap-treo';
import type { NguCanh } from './ngu-canh';

/** Bán kính quanh ga mà nút "Đi cáp treo?" hiện ra (m). */
const GAN_GA = 16;
/** Khoảng cách cabin - ga coi là ĐÃ TỚI (m) và quãng còn lại tối đa của chuyến khi đó. */
const [TOI_GA, SAP_HET] = [10, 12];
/** Khách bước ra khỏi nhà ga: lệch NGANG tuyến chừng này mét (nhà ga rộng 15 m). */
const RA_GA = 13;

export const khoiCapTreoVe = (nc: NguCanh) => {
  // `bao` / `denNoi` của ngữ cảnh được định nghĩa SAU chỗ gọi hàm này trong `main.ts` (TDZ: lấy ra lúc khởi tạo là lỗi
  // "Cannot access 'bao' before initialization") - gọi qua `nc` đúng lúc dùng.
  const { hoi, capTreo, quanLop, vl } = nc;
  const nut = hoi<HTMLButtonElement>('#len-cap');
  const hop = hoi<HTMLDialogElement>('#hop-cap-treo');
  const oChu = hoi('#hcp-chu');
  const oMoTa = hoi('#hcp-mo-ta');
  const oNut = hoi('#hcp-nut');
  const oGhiChu = hoi('#hcp-ghi-chu');
  const oTienDo = hoi('#cap-tien-do');
  const oTienDoChu = hoi('#cap-tien-do-chu');
  const oTienDoThanh = hoi('#cap-tien-do-thanh');
  /** Vé khứ hồi đã mua: còn MỘT lượt về, dùng ở ga trên núi. */
  let conLuotVe = false;
  let goi: GoiDichVu | null = null;
  let choGoi: Promise<void> | null = null;
  /** `ve-cap-treo` + `gia-dich-vu` chỉ cần khi người chơi thật sự tới ga. */
  let mod: typeof import('../loi/ve-cap-treo') | null = null;
  let gaDangMo: { ga: DiemTua; tuDau: boolean; viTri: ViTriGa } | null = null;
  /** Số giây còn lại đã ghi lên thanh tiến độ - chữ chỉ dựng lại khi số này đổi (không ghi DOM mỗi khung hình). */
  let giayTienDo = -1;

  /** Giá dịch vụ của studio (một lượt cho cả phiên); lỗi mạng -> giá tham khảo trong mã. */
  const napGoi = (): Promise<void> => (choGoi ??= (async () => {
    const [m, gdv] = await Promise.all([import('../loi/ve-cap-treo'), import('../loi/gia-dich-vu')]);
    mod = m;
    try {
      const r = await fetch('/api/gia-dich-vu', { credentials: 'same-origin' });
      const j = await r.json() as { data?: unknown };
      goi = gdv.docGoiDichVu(j?.data ?? j);
    } catch { goi = null; }
    goi ??= gdv.goiDichVuGoc(gdv.ngayVN(Date.now()));
  })().catch(() => undefined));

  const dsGa = (): DiemTua[] => capTreo?.ga ?? [];
  /** Ga người chơi đang đứng cạnh (null = không ở ga nào). `tuDau` = ga ĐẦU tuyến theo dữ liệu OSM (chiều cabin đi là +1). */
  const gaGan = (x: number, z: number): { ga: DiemTua; tuDau: boolean; viTri: ViTriGa } | null => {
    const ds = dsGa();
    if (!capTreo || ds.length < 2) return null;
    const chan = gaChanNui(ds);
    for (const [i, g] of ds.entries()) {
      if (Math.hypot(g.x - x, g.z - z) > GAN_GA) continue;
      // Ga đầu tuyến = ga đầu danh sách điểm tựa (cabin chiều +1 chạy từ đó).
      const tuDau = capTreo.diemTua.findIndex((q) => q === g) === 0;
      return { ga: g, tuDau, viTri: i === chan ? 'chan' : 'nui' };
    }
    return null;
  };

  /** Chỗ khách bước ra: lệch NGANG tuyến khỏi tâm nhà ga (đi thẳng theo tuyến là vào trong nhà ga). */
  const choRaGa = (ga: DiemTua): { x: number; z: number } => {
    const khac = dsGa().find((g) => g !== ga) ?? ga;
    const L = Math.max(1e-3, Math.hypot(khac.x - ga.x, khac.z - ga.z));
    const [ux, uz] = [(khac.x - ga.x) / L, (khac.z - ga.z) / L];
    return { x: ga.x - uz * RA_GA, z: ga.z + ux * RA_GA };
  };

  const anTienDo = () => { if (!oTienDo.hidden) oTienDo.hidden = true; giayTienDo = -1; };

  /** Bước ra khỏi cabin ở ga `ga`. */
  const xuongGa = (ga: DiemTua) => {
    nc.diCap = null;
    anTienDo();
    const q = choRaGa(ga);
    nc.denNoi(q.x, q.z);
    nc.bao(ga.ten ? `${t('Đã tới')} ${ga.ten}` : t('Đã tới ga'));
  };

  /** Lên cabin đúng chiều vừa rời ga (`chonCabinRoiGa`) với loại vé đã chọn. */
  const lenCabin = (chon: LuaChonVe, g: { ga: DiemTua; tuDau: boolean }) => {
    if (!capTreo || !mod) return;
    const tg = (window as any).__tg as number;
    const ds = capTreo.moiCabin(tg);
    const tong = capTreo.sanCabin(0, tg).tong;
    const k = chonCabinRoiGa(ds, g.tuDau, tong);
    if (k === null) { nc.bao(t('Chưa có cabin nào đi chiều này - chờ một chút')); return; }
    conLuotVe = mod.conLuotVeSau(chon.loai, conLuotVe);
    nc.diCap = { k, ve: chon.loai, tuDau: g.tuDau };
    nc.xuongXe();
    nut.hidden = true;
    nc.bao(`${t('Đang đi cáp treo')} - ${t(chon.ten)}`);
  };

  /** Dựng và mở hộp thoại vé của ga đang đứng. */
  const moHop = async () => {
    const q = vl.viTri();
    const g = gaGan(q.x, q.z);
    if (!g || nc.diCap) return;
    await napGoi();
    if (!mod || nc.diCap) return;
    // Người chơi đã rời ga trong lúc chờ mạng.
    const q2 = vl.viTri();
    const g2 = gaGan(q2.x, q2.z);
    if (!g2) return;
    gaDangMo = g2;
    oChu.textContent = g2.viTri === 'chan' ? t('Đi cáp treo lên núi?') : t('Đi cáp treo xuống núi?');
    oMoTa.textContent = t('Cabin chỉ để NGẮM CẢNH: lên cabin là khoá điều khiển, nhân vật không tự di chuyển. Tới ga đích mới bước ra và đi tiếp.');
    oNut.textContent = '';
    const ds = mod.luaChonVe(g2.viTri, conLuotVe, goi);
    for (const c of ds) {
      const o = document.createElement('div');
      o.className = 'hcp-muc';
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.ve = c.loai;
      b.textContent = c.giaChu ? `${t(c.ten)} ${c.giaChu}` : t(c.ten);
      b.addEventListener('click', () => { if (gaDangMo) lenCabin(c, gaDangMo); if (hop.open) quanLop.dong(hop); });
      o.append(b);
      if (c.chuGia) {
        const s = document.createElement('small');
        s.className = 'hcp-chu-gia';
        s.textContent = c.chuGia;
        o.append(s);
      }
      oNut.append(o);
    }
    oGhiChu.textContent = ds.some((c) => c.gia !== null)
      ? t('Giá do xã niêm yết, trò chơi không thu tiền. Tới ga đích cabin mới mở cửa.')
      : t('Mục giá chưa niêm yết ở studio - vẫn đi được, không thu tiền.');
    quanLop.mo(hop);
  };

  nut.addEventListener('click', () => { void moHop(); });
  hoi('#dong-cap-treo').addEventListener('click', () => { if (hop.open) quanLop.dong(hop); });

  return {
    /** Mỗi khung hình: nút nổi khi tới gần ga, thanh tiến độ khi đang trong cabin, bước ra ở ga đích. */
    capNhat() {
      if (!capTreo) { nut.hidden = true; anTienDo(); return; }
      const tg = (window as any).__tg as number;
      if (nc.diCap) {
        nut.hidden = true;
        const c = capTreo.sanCabin(nc.diCap.k, tg);
        // Tới ga đích (đúng chiều, gần hết tuyến) thì bước ra.
        const den = dsGa().find((g) => Math.hypot(g.x - c.x, g.z - c.z) < TOI_GA
          && ((c.chieu === 1 && c.s > c.tong - SAP_HET) || (c.chieu === -1 && c.s < SAP_HET)));
        if (den) { xuongGa(den); return; }
        const td = tienDoCap(c.s, c.tong, c.chieu);
        if (oTienDo.hidden) oTienDo.hidden = false;
        oTienDoThanh.style.setProperty('--phan', td.phan.toFixed(3));
        // Chữ chỉ đổi mỗi GIÂY - không dựng chuỗi / ghi DOM mỗi khung hình.
        const giay = Math.round(td.giay);
        if (giay !== giayTienDo) {
          giayTienDo = giay;
          oTienDoChu.textContent = `${t('Đang đi cáp treo')} - ${t('còn')} ${chuConLai(giay)}`;
        }
        return;
      }
      anTienDo();
      // Chỉ hiện nút khi ĐI BỘ (đang lái / bay thì không lên cabin được) và hộp vé chưa mở.
      const q = nc.nv.position;
      nut.hidden = hop.open || nc.phuongTien !== 'di-bo' || Boolean(nc.du) || !gaGan(q.x, q.z);
    },
    /** Bài thử trình duyệt (`tools/thu/dot-ct1.mjs`). */
    soDo() {
      const tg = (window as any).__tg as number;
      const c = nc.diCap && capTreo ? capTreo.sanCabin(nc.diCap.k, tg) : null;
      const q = nc.nv.position;
      const g = gaGan(q.x, q.z);
      return {
        nut: nut.hidden ? null : (nut.textContent ?? '').trim(),
        hop: hop.open,
        chu: oChu.textContent,
        ve: [...oNut.querySelectorAll('button')].map((b) => (b.textContent ?? '').trim()),
        chuGia: [...oNut.querySelectorAll('.hcp-chu-gia')].map((s) => (s.textContent ?? '').trim()),
        ghiChu: oGhiChu.textContent,
        gaGan: g ? { ten: g.ga.ten, viTri: g.viTri, tuDau: g.tuDau } : null,
        diCap: nc.diCap ? { ...nc.diCap } : null,
        conLuotVe,
        tienDo: oTienDo.hidden ? null : { chu: oTienDoChu.textContent, phan: Number(oTienDoThanh.style.getPropertyValue('--phan')) },
        cabin: c ? { x: Math.round(c.x), z: Math.round(c.z), y: Math.round(c.y * 10) / 10, s: Math.round(c.s), chieu: c.chieu, tong: Math.round(c.tong) } : null,
        goi: goi ? goi.dichVu.filter((m) => m.nhom === 'cap-treo').map((m) => `${m.ma}:${m.gia}`) : null,
        moHinh: capTreo?.coMoHinh() ?? false,
        soCabin: capTreo ? capTreo.moiCabin((window as any).__tg as number).length : 0,
      };
    },
    /** Loại vé đang dùng (bài thử / gỡ lỗi). */
    ve(): LoaiVe | null { return nc.diCap?.ve ?? null; },
  };
};
