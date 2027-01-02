// ĐO TRÊN ĐIỆN THOẠI THẬT QUA ADB (phiếu LO-0130 mục 6). Cần artifact `nuicam3d-apk-choi-duoc` của workflow `App Android`, vì chỉ bản
// debug mới cho nối vào WebView. Mở khoá máy, mở app, bấm Chơi, rồi chạy:
//   ADB=<đường dẫn adb> MAY=<số sê-ri> GIAY=60 node tools/thu/app-may-that.mjs     # GIAY=1800 cho bài chơi 30 phút, MUA=1 để bật mưa
// Chỉ đọc số đo và đi bộ tới trước; không ghi tiến độ. CONG=<cổng> để nối thẳng một Chromium đang mở cổng gỡ lỗi (thử chính công cụ này).
import { execFileSync } from 'node:child_process';

const GOI_APP = 'com.tsumind.nuicam3d';
const GIAY = Number(process.env.GIAY ?? 60);
const adb = (...d) => execFileSync(process.env.ADB ?? 'adb', [...(process.env.MAY ? ['-s', process.env.MAY] : []), ...d], { encoding: 'utf8' });
const ngu = (ms) => new Promise((ok) => setTimeout(ok, ms));

let cong = process.env.CONG;
const quaAdb = !cong;
const pid = quaAdb ? adb('shell', `pidof ${GOI_APP} || true`).trim() : '';
if (quaAdb) {
  if (!pid) throw new Error('App chưa chạy: mở app và bấm Chơi trước');
  cong = adb('forward', 'tcp:0', `localabstract:webview_devtools_remote_${pid}`).trim();
}
// Cộng cả tiến trình VẼ của WebView (tên riêng, `dumpsys meminfo <gói>` không thấy): bỏ sót nó thì số chỉ còn khoảng một nửa. Máy có
// nhiều tiến trình vẽ của app khác thì lấy tiến trình lớn nhất - trò chơi đang mở trước mặt luôn là tiến trình lớn nhất.
/* `dumpsys meminfo` có lượt hết giờ giữa chừng và thiếu tiến trình: thử lại, không báo số thiếu tiến trình vẽ. */
const boNho = (lan = 3) => {
  if (!quaAdb) return null;
  const pss = adb('shell', 'dumpsys meminfo').split('Total PSS by process:')[1]?.split('Total PSS by OOM')[0] ?? '';
  const lon = (ten) => Math.max(0, ...pss.split('\n').filter((d) => d.includes(ten)).map((d) => Number(d.trim().split('K')[0].replaceAll(',', ''))));
  const chinh = lon(`K: ${GOI_APP} `);
  const ve = lon('webview:sandboxed_process');
  if (!chinh || !ve) return lan > 1 ? boNho(lan - 1) : null;
  return Math.round((chinh + ve) / 1024);
};

try {
  const ds = await (await fetch(`http://127.0.0.1:${cong}/json`)).json();
  const trang = ds.find((t) => t.type === 'page');
  if (!trang) throw new Error('Không thấy trang trò chơi trong WebView');
  const ws = new WebSocket(trang.webSocketDebuggerUrl);
  await new Promise((ok, hong) => { ws.onopen = ok; ws.onerror = () => hong(new Error('Không nối được WebView')); });
  const cho = new Map();
  let so = 0;
  ws.onmessage = (e) => { const g = JSON.parse(e.data); cho.get(g.id)?.(g); cho.delete(g.id); };
  ws.onclose = () => { for (const f of cho.values()) f({ error: { message: 'WebView đóng giữa chừng (app sập?)' } }); cho.clear(); };
  const goi = (method, params) => new Promise((ok, hong) => {
    if (ws.readyState !== WebSocket.OPEN) { hong(new Error('WebView đã đóng (app sập?)')); return; }
    const id = ++so;
    cho.set(id, (g) => (g.error ? hong(new Error(g.error.message)) : ok(g.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const tinh = async (expression) => {
    const k = await goi('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (k.exceptionDetails) throw new Error(k.exceptionDetails.exception?.description ?? k.exceptionDetails.text);
    return k.result.value;
  };

  const han = Date.now() + 240_000;
  while (!(await tinh("window.__khoiDong?.().giaiDoan === 'chay' && window.__tg > 0.2"))) {
    if (Date.now() > han) throw new Error('Quá 240 giây chưa vào cảnh');
    await ngu(200);
  }
  // Mốc 0 là lúc trang bắt đầu nạp. Số này là CHẶN TRÊN: nối muộn thì cảnh có thể đã hiện từ trước.
  console.log('vào cảnh, chặn trên (giây):', await tinh('(performance.now() / 1000).toFixed(1)'), '; đã chơi (giây):', await tinh('window.__tg.toFixed(1)'));
  console.log('GPU:', await tinh("(() => { const g = document.createElement('canvas').getContext('webgl2'); const e = g?.getExtension('WEBGL_debug_renderer_info'); const r = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'không rõ'; g?.getExtension('WEBGL_lose_context')?.loseContext(); return r; })()"));
  // Hộp hướng dẫn lần đầu phủ lớp mờ toàn màn hình: để mở thì đo sai.
  await tinh("document.querySelector('#dong-huong-dan')?.click()");
  // Sau đó lần đầu chơi còn hộp "Nhân vật của bạn": che HUD và giữ nhân vật đứng yên, để mở thì số đo đẹp giả.
  await ngu(1500);
  await tinh("document.querySelectorAll('dialog[open]').forEach((h) => h.close())");
  const noiDau = await tinh('window.__viTriNv?.()');
  if (process.env.MUA) await tinh("(() => { const c = document.querySelector('#thoi-tiet'); if (c) { c.value = 'mua'; c.dispatchEvent(new Event('change')); } })()");
  await tinh("(() => { window.__doKhung = []; let t = performance.now(); const f = (n) => { window.__doKhung.push(n - t); t = n; window.__doMa = requestAnimationFrame(f); }; window.__doMa = requestAnimationFrame((n) => { t = n; window.__doMa = requestAnimationFrame(f); }); })()");
  await goi('Input.dispatchKeyEvent', { type: 'keyDown', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
  const BUOC = Math.min(60, GIAY);
  try {
    for (let qua = 0; qua < GIAY; qua += BUOC) {
      await ngu(BUOC * 1000);
      const k = await tinh('window.__doKhung.splice(0)');
      const tong = k.reduce((a, b) => a + b, 0);
      k.sort((a, b) => a - b);
      const phanVi = (p) => (k.length ? k[Math.min(k.length - 1, Math.floor(k.length * p))].toFixed(0) : '-');
      console.log(`${qua + BUOC} giây: ${tong ? ((k.length * 1000) / tong).toFixed(1) : '0'} khung/giây, p50 ${phanVi(0.5)} ms, p95 ${phanVi(0.95)} ms, dài nhất ${phanVi(1)} ms, bộ nhớ ${boNho() ?? '-'} MB`);
      const noi = await tinh('window.__viTriNv?.()');
      console.log('  cách chỗ xuất phát (m):', noi && noiDau ? Math.hypot(noi.x - noiDau.x, noi.z - noiDau.z).toFixed(0) : 'không rõ', '; hộp đang mở:', await tinh("document.querySelectorAll('dialog[open]').length"));
      console.log('  chất lượng:', JSON.stringify(await tinh('window.__chatLuong?.trangThai()')));
      // Chọn tay (`cao`...) thì trò chơi bỏ qua hạng máy lúc dựng cảnh: số đo đó không đại diện cho người chơi để "Tự động".
      console.log('  lựa chọn đã lưu:', JSON.stringify(await tinh("({ doHoa: localStorage.getItem('ban-do-3d.do-hoa') ?? 'tu-dong', hang: window.__chatLuong?.hang, doi: window.__chatLuong?.doi })")));
    }
  } finally {
    if (ws.readyState === WebSocket.OPEN) {
      await goi('Input.dispatchKeyEvent', { type: 'keyUp', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
      await tinh('cancelAnimationFrame(window.__doMa)');
      ws.close();
    }
  }
} finally {
  if (quaAdb) {
    adb('forward', '--remove', `tcp:${cong}`);
    console.log('logcat NuiCam3D:\n' + (adb('logcat', '-d', '-s', 'NuiCam3D:*').trim().split('\n').slice(-20).join('\n') || '(trống)'));
  }
}
