/**
 * HỘI THOẠI NPC + TRẮC NGHIỆM (đợt 4, Phase D6). Nạp TRỄ - chỉ khi có gói nội dung đã xuất bản (`GoiNoiDung`, `src/loi/noi-dung.ts`).
 * Chấm TẠM ngay trên máy (chơi offline được) bằng `chamTam`; điểm chỉ là TẠM TÍNH (lưu `ban-do-3d.diem-tam`), máy chủ chấm lại ở E2.
 * Trích luật chỉ hiện khi văn bản có trong gói - gói chỉ chứa nội dung đã qua thẩm định pháp lý (Q6), nên không có trích dẫn chưa duyệt.
 */
import { chamTam, type GoiNoiDung, type Npc } from '../loi/noi-dung';

type T = (s: string) => string;
const tao = <K extends keyof HTMLElementTagNameMap>(the: K, chu?: string, lop?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(the);
  if (chu !== undefined) e.textContent = chu;
  if (lop) e.className = lop;
  return e;
};

export const diemTam = (kho: Pick<Storage, 'getItem'> | null): number => { try { return Number(kho?.getItem('ban-do-3d.diem-tam')) || 0; } catch { return 0; } };

/**
 * Mở hộp hội thoại với một NPC. `xong` nhận số điểm tạm cộng thêm trong lượt. `mo` = cách mở hộp: trò chơi truyền `moHop` của ngăn
 * xếp lớp nổi (NPC1: hộp GIỮA màn, đóng các hộp khác, không chồng); studio để mặc định `showModal`.
 */
export const moHoiThoai = (hop: HTMLDialogElement, npc: Npc, goi: GoiNoiDung, t: T, kho: Storage | null, xong: (diem: number) => void, ghiTraLoi: (cauHoi: string, chon: number) => void = () => {}, mo: (h: HTMLDialogElement) => void = (h) => { if (!h.open) h.showModal(); }): void => {
  const than = hop.querySelector('.ht-than') as HTMLElement;
  // NPC1 (c): khung tên có đuôi bong bóng (SVG con) - chỉ đổi phần chữ, không xóa đuôi.
  (hop.querySelector('.ht-ten-chu') ?? hop.querySelector('.ht-ten'))!.textContent = npc.ten;
  let cong = 0;
  const cauTheoId = new Map(goi.cauHoi.map((c) => [c.id, c]));
  const luatTheoId = new Map(goi.luat.map((l) => [l.id, l]));
  const ket = () => {
    try { kho?.setItem('ban-do-3d.diem-tam', String(diemTam(kho) + cong)); } catch { /* riêng tư */ }
    hop.close();
    xong(cong);
  };
  const nut = (chu: string, f: () => void) => { const b = tao('button', chu); b.type = 'button'; b.addEventListener('click', f); return b; };

  const hoi = (ds: string[], i: number, sau: () => void) => {
    const c = cauTheoId.get(ds[i]);
    if (!c) { sau(); return; }
    than.replaceChildren(tao('p', `${t('Câu hỏi')} ${i + 1}/${ds.length}`, 'tam'), tao('p', c.cauHoi, 'ht-cau'));
    const hang = tao('div', undefined, 'ht-chon');
    c.luaChon.forEach((lc, k) => hang.append(nut(lc, () => {
      const dung = chamTam(goi, c, k);
      ghiTraLoi(c.id, k); // máy chủ chấm lại từ bản gốc (E2) - điểm ở đây chỉ là tạm tính
      if (dung) cong += c.doKho * 10;
      const luat = c.luatIds.map((id) => luatTheoId.get(id)).filter(Boolean);
      than.replaceChildren(
        tao('p', dung ? t('Chính xác!') : t('Chưa đúng.'), dung ? 'ht-dung' : 'ht-sai'),
        tao('p', c.giaiThich),
        ...luat.map((l) => tao('p', `${l!.soHieu}, ${l!.dieuKhoan}: "${l!.trich}"`, 'tam')),
        nut(i + 1 < ds.length ? t('Câu tiếp') : t('Tiếp tục'), () => hoi(ds, i + 1, sau)),
      );
    })));
    than.append(hang);
  };

  const nutThoai = (id: string) => {
    const n = npc.thoai.find((x) => x.id === id);
    if (!n) { ket(); return; }
    const veLuaChon = () => {
      than.replaceChildren(tao('p', n.chu));
      const hang = tao('div', undefined, 'ht-chon');
      for (const tp of n.tiep) hang.append(nut(tp.nhan, () => nutThoai(tp.den)));
      if (!n.tiep.length) hang.append(nut(t('Tạm biệt'), ket));
      than.append(hang);
    };
    if (n.cauHoiIds?.length) { than.replaceChildren(tao('p', n.chu)); than.append(nut(t('Trả lời câu hỏi'), () => hoi(n.cauHoiIds!, 0, veLuaChon))); }
    else veLuaChon();
  };
  nutThoai(npc.thoai[0]?.id ?? '');
  mo(hop);
};
