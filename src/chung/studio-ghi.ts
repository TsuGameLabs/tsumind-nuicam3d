/**
 * Phase AN1 (27/10/2026): GỌI GHI tới `/api/studio/*` phía trình duyệt. Worker đòi `x-studio: 1` + JSON + header `X-Studio-Csrf`
 * (mã của phiên Access hiện tại, cấp ở `GET /api/studio/toi`) + Origin đúng studio (trình duyệt tự gửi). Mã lấy MỘT lần mỗi trang;
 * phiên Access đổi giữa chừng -> Worker trả 403 `code: 'csrf'` -> lấy mã mới rồi thử lại ĐÚNG một lần.
 */
let ma: Promise<string> | null = null;

const layMa = (moi = false): Promise<string> => {
  if (!ma || moi) {
    ma = fetch('/api/studio/toi', { credentials: 'same-origin' })
      .then((r) => r.json())
      .then((b: { data?: { csrf?: unknown } }) => (typeof b?.data?.csrf === 'string' ? b.data.csrf : ''))
      .catch(() => '');
  }
  return ma;
};

/** `fetch` cho tuyến GHI của studio (thân đã là chuỗi JSON hoặc không có). GET thì gọi `fetch` thường. */
export const ghiStudio = async (duong: string, phuongThuc: string, than?: string): Promise<Response> => {
  const goi = async (moi: boolean) => fetch(duong, {
    method: phuongThuc, credentials: 'same-origin', body: than,
    headers: { 'content-type': 'application/json', 'x-studio': '1', 'x-studio-csrf': await layMa(moi) },
  });
  const r = await goi(false);
  if (r.status !== 403) return r;
  const b = await r.clone().json().catch(() => null) as { code?: string } | null;
  return b?.code === 'csrf' ? goi(true) : r;
};
