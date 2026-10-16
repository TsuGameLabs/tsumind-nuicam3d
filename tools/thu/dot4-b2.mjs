/**
 * ĐỢT 4 - PHASE B2, ảnh khuôn mặt để người dùng duyệt (mặt người Việt, biểu cảm, thanh trượt). Cách chạy: đầu tệp `chung.mjs`.
 * Kiểm thêm: khoá hình thật sự có trọng số trên lưới (đọc morphTargetInfluences của nhân vật trong cảnh).
 */
import { chay, kiem, moi, doLai, ANH } from './chung.mjs';

const HO_SO = [
  ['nu-goc', { gioiTinh: 'nu', toc: 'dai' }],
  ['nu-vui-ve', { gioiTinh: 'nu', toc: 'dai', bieuCam: 'vui-ve' }],
  ['nu-ngac-nhien', { gioiTinh: 'nu', toc: 'duoi-ngua', bieuCam: 'ngac-nhien' }],
  ['nam-goc', { gioiTinh: 'nam', toc: 'ngan' }],
  ['nam-tuc-gian', { gioiTinh: 'nam', toc: 'ngan', bieuCam: 'tuc-gian' }],
  ['nam-thanh-truot', { gioiTinh: 'nam', toc: 'cat-cao', mat: { matTo: 0.8, songMui: 0.8, cam: 0.8, goMa: 0.6 } }],
];

await chay({
  async mat() {
    console.log('KHUÔN MẶT + BIỂU CẢM');
    for (const [ten, hs] of HO_SO) {
      const p = await moi('/tham-quan.html?gio=10&x=-1812&z=-679&dong=0', { kho: { 'ban-do-3d.da-xem-huong-dan': '1', 'ban-do-3d.do-hoa': 'cao', 'ban-do-3d.nhan-vat': JSON.stringify(hs) } });
      await p.evaluate(() => window.__nhinMat());
      await doLai(p); await doLai(p);
      const ts = await p.evaluate(() => { const ra = {}; window.__canh.traverse((o) => { if (o.isMesh && o.morphTargetDictionary && o.visible) for (const [k, i] of Object.entries(o.morphTargetDictionary)) if (o.morphTargetInfluences[i] > 0.01 && k !== 'chop-mat') ra[k] = Math.round(o.morphTargetInfluences[i] * 100) / 100; }); return ra; });
      const mongDoi = hs.bieuCam ? `bc-${hs.bieuCam}` : hs.mat ? 'mat-matTo+' : null;
      kiem(mongDoi ? ts[mongDoi] > 0 : Object.keys(ts).length === 0, `${ten}: trọng số khoá hình đúng`, JSON.stringify(ts));
      const c = await p.evaluate(() => window.__chieuDau());
      if (ANH && c) await p.screenshot({ path: `${ANH}/dot4-b2-${ten}.png`, clip: { x: Math.max(0, c.x - 150), y: Math.max(0, c.y - 140), width: 300, height: 300 } });
      await p.context().close();
    }
  },
});
