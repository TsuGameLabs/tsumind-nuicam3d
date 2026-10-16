/**
 * Thẻ "Tài khoản" - điểm, danh hiệu, cửa hàng, xếp hạng (đợt 4 Phase E2), tách khỏi main.ts để nạp trễ.
 */
type Hoi = <T extends HTMLElement = HTMLElement>(s: string) => T;
export interface PhuThuocTk { hoi: Hoi; t: (s: string) => string; bao: (s: string) => void; goi: (duong: string, init?: RequestInit) => Promise<any> }

export const veDiem = async (pt: PhuThuocTk): Promise<void> => {
  const { hoi, t, bao, goi } = pt;
  const [d, ch, xh] = await Promise.all([goi('/api/diem'), goi('/api/cua-hang'), goi('/api/xep-hang')]);
  hoi('#tk-diem').textContent = d ? `${t('Điểm thưởng')}: ${d.thuong} · ${t('Ý thức giao thông')}: ${d.yThuc} · XP ${d.xp} (${t('cấp')} ${d.cap})` : t('Chưa tải được điểm (đang offline?) - điểm vẫn được giữ trên máy và gửi khi có mạng.');
  hoi('#tk-danh-hieu').textContent = d?.danhHieu?.length ? `${t('Danh hiệu')}: ${d.danhHieu.join(', ')}` : '';
  hoi('#tk-cua-hang').replaceChildren(...((ch?.vatPham ?? []) as Array<{ ma: string; ten: string; gia: number; co: boolean }>).map((v) => {
    const li = document.createElement('li');
    li.textContent = `${v.ten} - ${v.gia} ${t('điểm')}`;
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = v.co ? t('Đã có') : t('Đổi'); b.disabled = v.co || (ch?.soDu ?? 0) < v.gia || !navigator.onLine;
    b.addEventListener('click', async () => { const r = await goi('/api/mua', { method: 'POST', body: JSON.stringify({ ma: v.ma }) }); if (r) bao(`${t('Đã đổi')}: ${v.ten}`); void veDiem(pt); });
    li.append(b);
    return li;
  }));
  hoi('#tk-xep-hang').replaceChildren(...((xh ?? []) as Array<{ ten: string; diem: number }>).map((x) => { const li = document.createElement('li'); li.textContent = `${x.ten} - ${x.diem}`; return li; }));

};

// ---- Tố cáo / tạm khoá / kháng nghị (đợt 4 Phase G3).
export const LY_DO: Record<string, string> = { 'ten-xau': 'Tên không phù hợp', spam: 'Spam câu chào', 'quay-roi': 'Quấy rối / chặn đường người khác', khac: 'Khác' };
export interface PhuThuocToCao extends PhuThuocTk {
  danhSach: () => Array<{ id: number; ten: string; ma?: string }>;
  khoa: { den: string; lyDo: string | null } | null;
}
export const veToCao = (pt: PhuThuocToCao): void => {
  const { hoi, t, bao, goi } = pt;
  const hop = hoi('#tk-khoa');
  hop.hidden = !pt.khoa;
  if (pt.khoa) hoi('#tk-khoa-chu').textContent = `${t('Thiết bị đang bị tạm khoá chơi nhiều người đến')} ${pt.khoa.den} (UTC). ${t('Lý do')}: ${pt.khoa.lyDo ?? '-'}`;
  const nutGui = hoi<HTMLButtonElement>('#tk-gui-khang-nghi');
  nutGui.onclick = async () => {
    const r = await goi('/api/khang-nghi', { method: 'POST', body: JSON.stringify({ noiDung: hoi<HTMLTextAreaElement>('#tk-khang-nghi').value }) });
    bao(r ? t('Đã gửi giải trình - người kiểm duyệt sẽ xem xét.') : t('Chưa gửi được - viết ít nhất 10 chữ rồi thử lại.'));
  };
  const ds = pt.danhSach().filter((x) => x.ma);
  hoi('#tk-nguoi-choi').replaceChildren(...(ds.length ? ds.map((x) => {
    const li = document.createElement('li');
    li.textContent = x.ten;
    const chon = document.createElement('select');
    for (const [k, v] of Object.entries(LY_DO)) chon.add(new Option(t(v), k));
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = t('Tố cáo');
    b.addEventListener('click', async () => {
      const r = await goi('/api/to-cao', { method: 'POST', body: JSON.stringify({ ma: x.ma, lyDo: chon.value }) });
      bao(r ? t('Đã ghi nhận tố cáo. Cảm ơn bạn.') : t('Chưa gửi được tố cáo - thử lại sau.'));
      b.disabled = Boolean(r);
    });
    li.append(' ', chon, b);
    return li;
  }) : [Object.assign(document.createElement('li'), { textContent: t('Chưa có người chơi nào gần bạn.') })]));
};
