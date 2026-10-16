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
