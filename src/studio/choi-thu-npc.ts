/**
 * ST6 (13/11/2026) - "CHƠI THỬ NPC" trong studio (trang quản trị NPC + World Editor). Dùng CHÍNH hộp hội thoại của trò chơi
 * (`src/giao-dien/hoi-thoai.ts`, nạp trễ) với gói tạm dựng từ BẢN NHÁP (`goiChoiThu`) - thấy đúng như người chơi sẽ thấy, kể cả câu
 * hỏi chưa duyệt. Không ghi điểm, không gửi sự kiện (kho = null).
 */
import { goiChoiThu, type NpcNhap } from '../loi/npc-studio';
import type { CauHoi, VanBanLuat } from '../loi/noi-dung';

let hop: HTMLDialogElement | null = null;
const dungHop = (): HTMLDialogElement => {
  if (hop) return hop;
  hop = document.createElement('dialog');
  hop.id = 'choi-thu-npc';
  hop.className = 'choi-thu-npc';
  hop.setAttribute('aria-labelledby', 'choi-thu-npc-td');
  const ten = document.createElement('h2'); ten.id = 'choi-thu-npc-td'; ten.className = 'ht-ten';
  const than = document.createElement('div'); than.className = 'ht-than';
  const ghi = document.createElement('p'); ghi.className = 'tam'; ghi.textContent = 'Chơi thử bản nháp - không tính điểm, người chơi chưa thấy.';
  const dong = document.createElement('button'); dong.type = 'button'; dong.textContent = 'Đóng'; dong.addEventListener('click', () => hop!.close());
  hop.append(ten, ghi, than, dong);
  document.body.append(hop);
  return hop;
};

export const moChoiThu = async (npc: NpcNhap & { id: string }, cauHoi: readonly CauHoi[], luat: readonly VanBanLuat[], bao: (s: string) => void = () => {}): Promise<void> => {
  const { moHoiThoai } = await import('../giao-dien/hoi-thoai');
  const { goi, npc: n } = goiChoiThu(npc, cauHoi, luat);
  const h = dungHop();
  moHoiThoai(h, n, goi, (s) => s, null, (d) => bao(d > 0 ? `Chơi thử xong: trả lời đúng được +${d} điểm tạm.` : 'Chơi thử xong.'));
};
