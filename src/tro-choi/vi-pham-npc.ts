/** NHẮC VI PHẠM giao thông (D6, chỉ nhắc) + NPC trắc nghiệm (gói nội dung đã xuất bản). Tách từ closure `khoiDong` của main.ts (phase T2) - biến dùng chung qua `nc` (ngu-canh.ts). */
import * as THREE from 'three';
import { nguoiDuocNhin } from '../loi/npc-tat-dinh';
import { CAO_DAU, TAM_BAM, TAM_DAU, TAM_GOI_Y, dauCuaNpc, goiYTroChuyen, nhunDau, npcGanNhat, phaTuMa, tiaTrungNpc, type DauNpc, type ViTriNpc } from '../loi/npc-cau-hoi';
import { ganDuoiBong } from '../giao-dien/duoi-bong';
import { dungNhanVat } from '../the-gioi/nhan-vat';
import { danhDauBong } from '../the-gioi/mat-troi';
import { BAN_KINH_NPC, CAO_NPC, huongNpc, locNpcGoi, mucHienNpc, type NpcDung } from '../loi/npc-goi';
import type { TrangThaiNv } from '../loi/nhan-vat-that';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiViPhamNpc = (nc: NguCanh) => {
  const { hoi, kho, layJson, matDuong, canh, caoMat, vl, coVaCham, boNv, ranh, nhieuNguoi, moHop, bao } = nc;
  // ---- Nhắc vi phạm giao thông (đợt 4 Phase D6). Chỉ nhắc, không phạt. Lời nhắc chỉ kèm trích luật khi gói nội dung có văn bản
  // ĐÃ THẨM ĐỊNH (Q6) - chưa có thì chỉ hướng dẫn cách làm đúng, không bịa trích dẫn.
  const oNhacVp = hoi<HTMLInputElement>('#nhac-vi-pham');
  try { oNhacVp.checked = kho?.getItem('ban-do-3d.nhac-vi-pham') !== '0'; } catch { /* riêng tư */ }
  oNhacVp.addEventListener('change', () => { try { kho?.setItem('ban-do-3d.nhac-vi-pham', oNhacVp.checked ? '1' : '0'); } catch { /* riêng tư */ } });
  let loiNhacVp: Record<string, { tieuDe: string; dung: string; muc: string }> = {};
  void import('../loi/vi-pham').then((m) => { nc.boViPham = m.taoBoPhatHien(matDuong); loiNhacVp = m.LOI_NHAC; });
  const theVp = hoi('#nhac-vp');
  let vpDang: { loai: string; t: number; ten: string | null } | null = null;
  let anVp: number | null = null;
  const ghiNhatKyVp = (khoa: string, ban: object) => {
    try { const ds = JSON.parse(kho?.getItem(khoa) ?? '[]') as object[]; ds.push(ban); kho?.setItem(khoa, JSON.stringify(ds.slice(-50))); } catch { /* riêng tư */ }
  };
  const hienViPham = (v: { loai: string; t: number; ten: string | null; tocDoKmh?: number; gioiHan?: number }) => {
    const l = loiNhacVp[v.loai];
    if (!l) return;
    vpDang = v;
    // U1 (d): thẻ nhắc không còn nền / viền - MÀU CHỮ nói mức (tin xanh dương / nhắc vàng / lỗi đỏ, bảng `LOI_NHAC`).
    theVp.dataset.muc = l.muc;
    hoi('#nhac-vp-td').textContent = t(l.tieuDe);
    hoi('#nhac-vp-chu').textContent = `${v.tocDoKmh !== undefined ? `${v.tocDoKmh} / ${v.gioiHan} km/h. ` : ''}${t(l.dung)}`;
    theVp.hidden = false;
    ghiNhatKyVp('ban-do-3d.vi-pham', { loai: v.loai, luc: Date.now(), ten: v.ten });
    nc.ghiSuKien({ loai: 'vi-pham', kieu: v.loai });
    if (anVp) clearTimeout(anVp);
    anVp = window.setTimeout(() => { theVp.hidden = true; }, 9000);
  };
  hoi('#nhac-vp-dong').addEventListener('click', () => { theVp.hidden = true; });
  // Đợt 8 P2 (Y15): "Góp ý" (U1: đổi chữ từ "Báo sai"; tuyến / bảng / id giữ tên cũ) -> hộp nhập lý do -> máy chủ (`/api/bao-sai`, D1) -> biên tập viên xử lý ở studio mục "Góp ý cảnh báo".
  // Chụp vị trí / tốc độ LÚC bị nhắc (người chơi có thể đã đi tiếp khi gõ lý do).
  const hopBs = hoi<HTMLDialogElement>('#hop-bao-sai');
  const oLyDo = hoi<HTMLTextAreaElement>('#bs-ly-do');
  const baoBs = hoi('#bs-bao');
  let bsDang: { loai: string; ten: string | null; x: number; z: number; tocDo?: number; gioiHan?: number } | null = null;
  for (const g of ['Tôi đang đi đúng làn đường', 'Chỗ này không có vỉa hè', 'Giới hạn tốc độ ở đây sai', 'Đường này hai chiều', 'Định vị bị lệch']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t(g);
    b.addEventListener('click', () => { oLyDo.value = oLyDo.value ? `${oLyDo.value.trim()}. ${b.textContent}` : b.textContent ?? ''; oLyDo.focus(); });
    hoi('#bs-goi-y').append(b);
  }
  hoi('#nhac-vp-sai').addEventListener('click', () => {
    if (!vpDang) return;
    const q = vl.viTri();
    const v = vpDang as typeof vpDang & { tocDoKmh?: number; gioiHan?: number };
    bsDang = { loai: v.loai, ten: v.ten, x: q.x, z: q.z, tocDo: v.tocDoKmh, gioiHan: v.gioiHan };
    theVp.hidden = true;
    if (anVp) clearTimeout(anVp);
    hoi('#bs-vp').textContent = `${hoi('#nhac-vp-td').textContent ?? ''}${v.ten ? ` - ${v.ten}` : ''}`;
    oLyDo.value = '';
    baoBs.textContent = '';
    hoi<HTMLButtonElement>('#bs-gui').disabled = false;
    moHop(hopBs);
    oLyDo.focus();
  });
  hoi('#bs-huy').addEventListener('click', () => hopBs.close());
  hoi<HTMLFormElement>('#bs-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!bsDang) return;
    const lyDo = oLyDo.value.trim();
    if (lyDo.length < 5) { baoBs.textContent = t('Hãy viết lý do ít nhất 5 chữ.'); return; }
    const nut = hoi<HTMLButtonElement>('#bs-gui');
    nut.disabled = true;
    ghiNhatKyVp('ban-do-3d.bao-sai', { ...bsDang, lyDo, luc: Date.now() });
    try {
      const r = await fetch('/api/bao-sai', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...bsDang, lyDo }) });
      if (!r.ok) {
        const b = await r.json().catch(() => null) as { message?: string } | null;
        baoBs.textContent = b?.message ?? t('Chưa gửi được - thử lại sau.');
        nut.disabled = false;
        return;
      }
    } catch { baoBs.textContent = t('Chưa gửi được (mất mạng?) - thử lại sau.'); nut.disabled = false; return; }
    hopBs.close();
    bsDang = null;
    bao(t('Cảm ơn góp ý của bạn - biên tập viên sẽ xem và điều chỉnh.'));
  });
  (window as any).__viPham = { hien: hienViPham, sanSang: () => Boolean(nc.boViPham) };
  // ---- NPC + trắc nghiệm (đợt 4 Phase D6): gói nội dung ĐÃ XUẤT BẢN (chưa có thì không có NPC nào). Nạp sau khởi động, không chặn.
  // NPC1 (11/11): dấu "?" trên đầu NPC có câu hỏi; tới gần CHỈ hiện gợi ý - mở hội thoại bằng bấm / chạm vào NPC hoặc phím E; hộp
  // mở qua ngăn xếp lớp nổi (giữa màn, không chồng hộp khác). Lõi thuần: `loi/npc-cau-hoi.ts`.
  const hopHt = hoi<HTMLDialogElement>('#hoi-dap-npc');
  const goiY = hoi('#npc-noi');
  ganDuoiBong(hoi('#hoi-dap-npc-td'));
  ganDuoiBong(hoi('#hoi-thoai .hoi-thoai-ten'));
  /**
   * ST6g: mỗi NPC của gói có MỘT gốc (`hinh`) chứa hình KHỐI (xa) và mô hình THẬT (gần, dựng khi người chơi tới trong
   * `TAM_THAT` m). `hoSo` là hồ sơ v2 do biên tập viên tạo ở studio (gói cũ: sinh tất định theo mã).
   */
  type MucNpc = {
    npc: import('../loi/noi-dung').Npc; hinh: THREE.Group; dau: THREE.Sprite | null; pha: number;
    hoSo: import('../loi/nhan-vat-v2').HoSoV2; huong: number;
    khoi: ReturnType<typeof dungNhanVat> | null; that: { nhom: THREE.Group; capNhat: (dt: number, tt: TrangThaiNv) => void } | null;
  };
  let dsNpc: MucNpc[] = [];
  let viTriNpc: ViTriNpc[] = [];
  let goiNd: import('../loi/noi-dung').GoiNoiDung | null = null;
  let npcGan: MucNpc | null = null;
  let demNpc = 0;
  let dongHoNpc = 0;
  hoi('#dong-hoi-dap-npc').addEventListener('click', () => hopHt.close());
  /** Vật liệu dấu "?" / "!" - vẽ MỘT lần mỗi dấu (canvas -> texture), mọi NPC dùng chung. */
  const vlDau = new Map<DauNpc, THREE.SpriteMaterial>();
  const layVlDau = (k: DauNpc): THREE.SpriteMaterial => {
    const co = vlDau.get(k);
    if (co) return co;
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const g = cv.getContext('2d')!;
    g.font = '900 104px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.shadowColor = 'rgba(242, 184, 75, 0.85)';
    g.shadowBlur = 14;
    g.lineWidth = 12;
    g.strokeStyle = '#1f1503';
    g.strokeText(k, 64, 70);
    g.shadowBlur = 0;
    const tr = g.createLinearGradient(0, 18, 0, 118);
    tr.addColorStop(0, '#fde68a');
    tr.addColorStop(1, '#e0a12c');
    g.fillStyle = tr;
    g.fillText(k, 64, 70);
    const tx = new THREE.CanvasTexture(cv);
    tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false });
    vlDau.set(k, m);
    return m;
  };
  void layJson<{ data?: unknown } | null>('/api/noi-dung', null).then((tho) => {
    const g = (tho?.data ?? null) as import('../loi/noi-dung').GoiNoiDung | null;
    if (!g || g.v !== 1 || !Array.isArray(g.npc) || !g.npc.length) return;
    goiNd = g;
    // ST6g: dựng theo HỒ SƠ của studio (`hoSo` trong gói, gói cũ sinh tất định theo mã) + `huong`; bản ghi sai bị bỏ.
    dsNpc = locNpcGoi(g.npc, ranh).map(({ npc, hoSo, huong }: NpcDung) => {
      const hinh = new THREE.Group();
      hinh.position.set(npc.x, caoMat(npc.x, npc.z), npc.z);
      hinh.rotation.y = huong + Math.PI;
      hinh.name = `npc:${npc.id}`;
      canh.add(hinh);
      // Va chạm: NPC là viên nang đứng - người chơi / xe không đi xuyên qua (ST6g).
      if (coVaCham) vl.themHop({ x: npc.x, y: caoMat(npc.x, npc.z) + CAO_NPC / 2, z: npc.z, nuaX: BAN_KINH_NPC, nuaY: CAO_NPC / 2, nuaZ: BAN_KINH_NPC, huong: 0 });
      const k = dauCuaNpc(npc);
      let dau: THREE.Sprite | null = null;
      if (k) {
        dau = new THREE.Sprite(layVlDau(k));
        dau.scale.set(0.5, 0.5, 1);
        dau.name = `npc-dau:${npc.id}`;
        dau.visible = false;
        dau.position.set(npc.x, hinh.position.y + CAO_DAU, npc.z);
        canh.add(dau);
      }
      return { npc, hinh, dau, pha: phaTuMa(npc.id), hoSo, huong, khoi: null, that: null };
    });
    viTriNpc = dsNpc.map((n) => n.hinh.position);
  });
  const moVoi = (n: MucNpc) => {
    if (!goiNd || hopHt.open) return;
    goiY.hidden = true;
    const g = goiNd;
    void import('../giao-dien/hoi-thoai').then(({ moHoiThoai }) => moHoiThoai(hopHt, n.npc, g, t, kho, (d) => { if (d > 0) bao(`${t('Điểm tạm tính')} +${d}`); }, (cauHoi, chon) => nc.ghiSuKien({ loai: 'tra-loi', cauHoi, chon }), moHop));
  };
  const diBoDuoc = () => nc.phuongTien === 'di-bo' && nc.cheDoDC !== 'bay' && !nc.du && !nc.tour && !nc.diCung;
  /** Phím E (đi bộ): trò chuyện với NPC gần nhất trong tầm gợi ý. `false` = không có ai -> phím E làm việc cũ (xuống xe). */
  nc.troChuyenNpc = () => {
    if (!npcGan || !goiNd || hopHt.open || !diBoDuoc()) return false;
    moVoi(npcGan);
    return true;
  };
  /** Bấm / chạm cảnh: tia trúng thân NPC (trước vật cản đầu tiên `toiDa`) và người chơi trong `TAM_BAM` m -> mở hội thoại. */
  nc.bamTrungNpc = (o, h, toiDa) => {
    if (!dsNpc.length || !goiNd || hopHt.open || nc.coHopMo() || !diBoDuoc()) return false;
    const i = tiaTrungNpc(o.x, o.y, o.z, h.x, h.y, h.z, viTriNpc, toiDa);
    if (i < 0) return false;
    const q = vl.viTri();
    const n = dsNpc[i];
    if (Math.hypot(n.npc.x - q.x, n.npc.z - q.z) > TAM_BAM) { bao(`${t('Lại gần hơn để trò chuyện với')} ${n.npc.ten}`); return true; }
    moVoi(n);
    return true;
  };
  /** ST6g: NPC của gói đã kiểm - `canh-sat.ts` đọc để BỎ các CSKV "cứng" bị NPC studio thay (không dựng hai người chồng nhau). */
  const npcGoi = (): NpcDung[] => dsNpc.map((n) => ({ npc: n.npc, hoSo: n.hoSo, huong: n.huong }));
  /** Gọi mỗi khung: dấu trên đầu nhún + ẩn ngoài tầm; gợi ý trò chuyện khi đứng gần NPC (đi bộ). */
  // Đợt 9 Q5 (Y16): NPC quay sang NGƯỜI ĐẾN SAU trong tầm 3,5 m (mình hoặc người cùng phòng); cuộc trò chuyện đang mở không bị đóng.
  const denNpc = new Map<string, Map<number, number>>();
  const nhinNpc = new Map<string, { x: number; z: number }>();
  const buocNpc = (dt: number, x: number, z: number, diBo: boolean) => {
    if (!dsNpc.length) return;
    dongHoNpc += dt;
    for (const n of dsNpc) {
      const kc = Math.hypot(n.npc.x - x, n.npc.z - z);
      if (n.dau) {
        const thay = kc < TAM_DAU;
        n.dau.visible = thay;
        if (thay) n.dau.position.y = n.hinh.position.y + CAO_DAU + nhunDau(dongHoNpc, n.pha);
      }
      // ST6g: mức dựng theo khoảng cách - mô hình THẬT (hồ sơ của studio) khi gần, hình khối ở xa, ẩn hẳn ngoài tầm.
      const muc = mucHienNpc(kc, Boolean(boNv));
      n.hinh.visible = muc !== 'an';
      if (muc !== 'an') {
        if (muc === 'that' && !n.that) { const h = boNv?.tao(n.hoSo); if (h) { n.that = h as never; n.hinh.add(h.nhom); danhDauBong(h.nhom, true, false); } }
        if (!n.that && !n.khoi) { n.khoi = dungNhanVat(n.hoSo); n.hinh.add(n.khoi.nhom); }
        if (n.khoi) n.khoi.nhom.visible = !n.that;
        // Người chơi đứng gần thì NPC kể chuyện (tay nói), không thì đứng nghiêm.
        n.that?.capNhat(dt, (kc < TAM_GOI_Y ? 'ke-chuyen' : 'nghiem') as TrangThaiNv);
      }
      // Hướng: quay sang người vừa tới (Y16) hoặc giữ `huong` của studio (ST6g).
      const d = nhinNpc.get(n.npc.id) ?? null;
      const dich = huongNpc(n.npc, n.huong, d) + Math.PI;
      n.hinh.rotation.y += Math.atan2(Math.sin(dich - n.hinh.rotation.y), Math.cos(dich - n.hinh.rotation.y)) * Math.min(1, dt * 4);
    }
    demNpc += dt;
    if (demNpc < 0.25) return;
    demNpc = 0;
    const bay = performance.now();
    for (const n of dsNpc) {
      if (Math.hypot(n.npc.x - x, n.npc.z - z) > 80) { nhinNpc.delete(n.npc.id); continue; }
      const gan: number[] = [];
      if (Math.hypot(n.npc.x - x, n.npc.z - z) < TAM_GOI_Y) gan.push(-1);
      for (const k of nhieuNguoi.khac.values()) if (Number.isFinite(k.x) && Math.hypot(n.npc.x - k.x, n.npc.z - k.z) < TAM_GOI_Y) gan.push(k.id);
      const den = denNpc.get(n.npc.id) ?? denNpc.set(n.npc.id, new Map()).get(n.npc.id)!;
      const ai = nguoiDuocNhin(den, gan, bay);
      const k = ai === null ? null : ai === -1 ? { x, z } : nhieuNguoi.khac.get(ai) ?? null;
      if (k) nhinNpc.set(n.npc.id, { x: k.x, z: k.z }); else nhinNpc.delete(n.npc.id);
    }
    const i = diBo && !hopHt.open ? npcGanNhat(viTriNpc, x, z, TAM_GOI_Y) : -1;
    const moi = i < 0 ? null : dsNpc[i];
    if (moi !== npcGan) {
      npcGan = moi;
      if (moi) {
        hoi('#npc-noi-ten').textContent = moi.npc.ten;
        hoi('#npc-noi-goi-y').textContent = t(goiYTroChuyen(window.matchMedia('(pointer: coarse)').matches));
      }
    }
    goiY.hidden = !npcGan;
  };
  (window as any).__npc = () => ({ so: dsNpc.length, gan: npcGan?.npc.id ?? null, dau: dsNpc.filter((n) => n.dau?.visible).length });
  return { oNhacVp, hienViPham, buocNpc, npcGoi };
};
