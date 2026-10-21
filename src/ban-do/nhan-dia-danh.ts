/**
 * NHÃN + CỘT SÁNG ĐỊA DANH cho bản đồ nhúng 2D + 3D (kế hoạch P3, 22/10/2026 - người dùng chốt "như trò chơi; bấm mở THẺ thông tin").
 * Nhãn DOM kiểu nhãn trò chơi (`the-gioi/dia-danh.ts`: nền tối chuyển màu, viền vàng, hình thoi màu LOẠI trước tên) đứng trên một cột sáng
 * cắm xuống đúng điểm; cỡ CỐ ĐỊNH trên màn (sprite của trò chơi tính theo mét - nhìn từ vài km thì biến mất). Nhãn ưu tiên thấp bị nhãn ưu
 * tiên cao đè thì ẩn (`nhanKhongChong`), NPC chỉ là dấu "?". Một hàm `chieu` (2D: MapLibre `project`, 3D: camera) - cùng mã cho hai chế độ.
 * Chỉ đặt lại vị trí khi người gọi báo khung nhìn đổi (mảng / điểm chiếu dùng lại; không chạy trong vòng vẽ khi camera đứng yên).
 */
import { nhanKhongChong, type DiemMH } from '../loi/gom-cum';

export interface DiemNhanDd {
  ma: string; ten: string; x: number; z: number;
  /** Màu hình thoi (màu loại địa danh) - NPC: không dùng. */
  mau: string;
  /** Lớn hơn = ưu tiên giữ khi chồng nhau. */
  uuTien: number;
  /** `npc` = dấu "?" nhỏ (không có tên trên bản đồ). */
  npc?: boolean;
}
export interface DiemChieu { x: number; y: number; hien: boolean }
export interface NhanDiaDanh {
  datDs: (ds: readonly DiemNhanDd[]) => void;
  /** Đặt lại vị trí; `rong` / `cao` = cỡ khung (điểm ảnh). */
  capNhat: (rong: number, cao: number) => void;
  datHien: (b: boolean) => void;
  /** Nháy một điểm (kết quả tìm kiếm). */
  nhay: (x: number, z: number) => void;
}

export const taoNhanDiaDanh = (lop: HTMLElement, chieu: (x: number, z: number, ra: DiemChieu) => void, bam: (ma: string) => void): NhanDiaDanh => {
  let ds: Array<{ d: DiemNhanDd; el: HTMLButtonElement; rong: number; do: boolean }> = [];
  const ra: DiemChieu = { x: 0, y: 0, hien: false };
  let hien = true;
  const tren: DiemMH[] = [];
  const theoMa = new Map<string, (typeof ds)[number]>();
  let nhayDiem: { x: number; z: number; het: number; el: HTMLDivElement } | null = null;
  return {
    datDs: (moi) => {
      for (const n of ds) n.el.remove();
      theoMa.clear();
      ds = moi.map((d) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = d.npc ? 'nhan-dd nhan-npc' : 'nhan-dd';
        el.dataset.ma = d.ma;
        el.style.setProperty('--mau', d.mau);
        if (d.npc) { el.title = d.ten; /* dấu "?" vẽ bằng ::before - không chữ trong nút (hộp gọn, không đè) */ el.setAttribute('aria-label', `Nhân vật ${d.ten}`); } else { const s = document.createElement('span'); s.textContent = d.ten; el.append(s); el.setAttribute('aria-label', `${d.ten} - xem thông tin`); }
        el.addEventListener('click', (e) => { e.stopPropagation(); bam(d.ma); });
        // Nhãn không bắt cử chỉ kéo / lăn của bản đồ ngoài cú bấm.
        el.addEventListener('pointerdown', (e) => e.stopPropagation());
        el.hidden = !hien;
        lop.append(el);
        const n = { d, el, rong: d.npc ? 26 : Math.min(260, 40 + d.ten.length * 7.6), do: false };
        theoMa.set(d.ma, n);
        return n;
      });
    },
    capNhat: (rong, cao) => {
      if (!hien) return;
      tren.length = 0;
      for (const n of ds) {
        chieu(n.d.x, n.d.z, ra);
        const vao = ra.hien && ra.x > -40 && ra.x < rong + 40 && ra.y > 0 && ra.y < cao + 60;
        if (!vao) { n.el.style.visibility = 'hidden'; continue; }
        n.el.style.transform = `translate(${ra.x}px, ${ra.y}px) translate(-50%, -100%)`;
        // Bề rộng THẬT của hộp tên (đo một lần khi đã có bố cục; ước theo số chữ trước đó).
        if (!n.do) { const w = (n.el.firstElementChild as HTMLElement | null)?.offsetWidth ?? n.el.offsetWidth; if (w > 0) { n.rong = w + 6; n.do = true; } }
        tren.push({ ma: n.d.ma, x: ra.x, y: ra.y - (n.d.npc ? 8 : 40), uuTien: n.d.uuTien });
      }
      // Hộp nhãn (cao ~27 px) nằm TRÊN cột sáng (44 px): `nhanKhongChong` lấy hộp [y - cao - 4, y - 4] -> y = gốc - 40, cao 28.
      const giu = nhanKhongChong(tren, (ma) => theoMa.get(ma)?.rong ?? 80, 28);
      for (const p of tren) theoMa.get(p.ma)!.el.style.visibility = giu.has(p.ma) ? 'visible' : 'hidden';
      if (nhayDiem) {
        if (performance.now() > nhayDiem.het) { nhayDiem.el.remove(); nhayDiem = null; } else {
          chieu(nhayDiem.x, nhayDiem.z, ra);
          nhayDiem.el.style.visibility = ra.hien ? 'visible' : 'hidden';
          nhayDiem.el.style.transform = `translate(${ra.x}px, ${ra.y}px) translate(-50%, -50%)`;
        }
      }
    },
    datHien: (b) => { hien = b; for (const n of ds) n.el.hidden = !b; },
    nhay: (x, z) => {
      nhayDiem?.el.remove();
      const el = document.createElement('div'); el.className = 'nhay-diem'; el.setAttribute('aria-hidden', 'true');
      lop.append(el);
      nhayDiem = { x, z, het: performance.now() + 4000, el };
    },
  };
};
