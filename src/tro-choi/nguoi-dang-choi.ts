/**
 * NV1 (16/11/2026) - HỘP "NGƯỜI ĐANG CHƠI": người cùng phòng (ô 600 m) với tên, giới tính, tuổi, loại hình, quê quán (tự khai) và
 * khoảng cách; nút "Bay tới" dịch chuyển tới cạnh người đó (qua `denNoi` - kẹp trong xã, tránh nhà). MP2 (18/11/2026): thêm
 * nút "Mời đi cùng" - chỉ hiện khi MÌNH đang lái và còn chỗ trống (máy trạng thái `loi/di-cung.ts` quyết, không phải chỗ này).
 * Không hiện IP / mã thiết bị (phòng không gửi các trường đó). Phần thuần: `loi/ho-so-cong-khai.ts`.
 */
import { diemBayToi, dongNguoiDangChoi } from '../loi/ho-so-cong-khai';
import { duocGui, nhanYeuCau } from '../loi/di-cung';
import { t } from '../loi/ngon-ngu';
import type { NguCanh } from './ngu-canh';

export const khoiNguoiDangChoi = (nc: NguCanh) => {
  const { hoi, nhieuNguoi, moHop } = nc;
  const hop = hoi<HTMLDialogElement>('#nguoi-dang-choi');
  const than = hoi<HTMLTableElement>('#ndc-bang').tBodies[0];
  const bao = hoi('#ndc-bao');
  let hen: number | null = null;
  const o = (chu: string, lop?: string) => { const td = document.createElement('td'); td.textContent = chu; if (lop) td.className = lop; return td; };
  const ve = () => {
    const toi = nc.nv.position;
    const ds = dongNguoiDangChoi(nhieuNguoi.khac.values(), { x: toi.x, z: toi.z }, nhieuNguoi.id());
    bao.textContent = !nhieuNguoi.dangKetNoi() ? t('Chưa kết nối phòng chơi nhiều người - bạn đang chơi một mình.')
      : ds.length ? `${ds.length} ${t('người cùng khu vực')}` : t('Chưa có ai khác trong khu vực này.');
    than.replaceChildren(...ds.map((d) => {
      const tr = document.createElement('tr');
      const nut = document.createElement('button');
      Object.assign(nut, { type: 'button', textContent: t('Bay tới'), disabled: !d.biet });
      nut.dataset.id = String(d.id);
      nut.setAttribute('aria-label', `${t('Bay tới')} ${d.ten}`);
      nut.addEventListener('click', () => {
        const k = nhieuNguoi.khac.get(d.id);
        if (!k || !Number.isFinite(k.x)) return;
        const p = diemBayToi({ x: nc.nv.position.x, z: nc.nv.position.z }, k);
        hop.close();
        nc.denNoi(p.x, p.z);
        nc.bao(`${t('Đã tới cạnh')} ${k.ten}`);
      });
      const hd = o('', 'hanh-dong');
      hd.append(nut);
      // MP2: mời người này lên xe mình đang lái (họ thấy hộp Chấp nhận / Từ chối đếm ngược 15 giây).
      if (duocGui(nc.diChung.tt(), 'moi')) {
        const moi = document.createElement('button');
        Object.assign(moi, { type: 'button', textContent: t(nhanYeuCau('moi')) });
        moi.setAttribute('aria-label', `${t(nhanYeuCau('moi'))} ${d.ten}`);
        moi.addEventListener('click', () => { nc.diChung.gui('moi', d.id); hop.close(); });
        hd.append(moi);
      }
      tr.append(o(d.ten), o(t(d.gioi)), o(d.tuoi), o(d.loai ? t(d.loai) : ''), o(d.que, 'que'), o(d.chuXa), hd);
      return tr;
    }));
  };
  hoi('#mo-nguoi-dang-choi').addEventListener('click', () => {
    ve();
    moHop(hop);
    // Khoảng cách đổi theo thời gian: vẽ lại mỗi 2 giây khi hộp mở (danh sách nhỏ - <= 40 người một phòng).
    // Đang đặt tiêu điểm trên một nút trong bảng thì KHÔNG vẽ lại (mất tiêu điểm bàn phím / trình đọc màn hình).
    if (hen === null) hen = window.setInterval(() => { if (hop.open && !than.contains(document.activeElement)) ve(); }, 2000);
  });
  hop.addEventListener('close', () => { if (hen !== null) { clearInterval(hen); hen = null; } });
  hoi('#dong-nguoi-dang-choi').addEventListener('click', () => hop.close());
  return {};
};
