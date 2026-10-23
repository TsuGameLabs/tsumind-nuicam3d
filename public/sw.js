/*
 * BO DEM NGOAI TUYEN (muc 10.1 "lan vao thu hai nhanh ro ret, chay duoc khi mang yeu").
 *  - /assets/* (ten tep co ma bam, bat bien): lay tu bo dem truoc.
 *  - /models/<ten>.<hash>.glb + /basis/* (dot 4 Phase R2-R3: ten co HASH, bat bien): lay tu bo dem truoc, khong hoi lai.
 *  - /models/manifest.json: hoi MANG TRUOC (manifest cu tro toi tep da xoa = nhan vat / xe thanh hinh khoi), mat mang moi dung ban luu.
 *  - /data/*: tra ban trong bo dem NGAY, dong thoi tai ban moi cho lan sau.
 *  - Trang HTML va /api/*: LUON hoi mang truoc, mat mang moi dung ban da luu - khong bao gio de HTML cu troi ve ban JS da go.
 *  - Goi offline (dot 4 Phase E3, src/giao-dien/goi-offline.ts) nam o bo dem RIENG `ban-do-3d-goi`; caches.match quet moi bo dem nen
 *    cac nhanh "mat mang dung ban luu" o duoi tu tim thay.
 * Doi PHIEN_BAN la bo dem cu bi xoa o lan kich hoat ke tiep.
 */
// v2 (dot 4 Phase R2-R3): bo ban .glb ten tran cua v1 khoi bo dem.
const PHIEN_BAN = 'ban-do-3d-v3';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  // Bo dem `ban-do-3d-goi` = goi offline nguoi choi tu tai (dot 4 Phase E3) - KHONG xoa khi doi phien ban.
  e.waitUntil(caches.keys().then((ds) => Promise.all(ds.filter((k) => k !== PHIEN_BAN && k !== 'ban-do-3d-goi').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const luu = async (yeuCau, traLoi) => {
  if (traLoi && traLoi.ok && traLoi.type === 'basic') (await caches.open(PHIEN_BAN)).put(yeuCau, traLoi.clone());
  return traLoi;
};

self.addEventListener('fetch', (e) => {
  const yc = e.request;
  const url = new URL(yc.url);
  if (yc.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname === '/models/manifest.json') {
    e.respondWith(fetch(yc).then((r) => luu(yc, r)).catch(() => caches.match(yc).then((co) => co || Response.error())));
    return;
  }
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/basis/') || /^\/models\/[a-z0-9-]+\.[0-9a-f]{8}\.glb$/.test(url.pathname)) {
    e.respondWith(caches.match(yc).then((co) => co || fetch(yc).then((r) => luu(yc, r))));
    return;
  }
  if (url.pathname.startsWith('/data/') || url.pathname.startsWith('/models/')) {
    e.respondWith(caches.match(yc).then((co) => {
      const moi = fetch(yc).then((r) => luu(yc, r)).catch(() => co);
      return co || moi;
    }));
    return;
  }
  // Trang (dieu huong): mat mang thi dung ban da luu, BO QUA tham so (?x=..&z=.. cua lien ket vi tri) - goi offline (dot 4 Phase E3)
  // luu trang theo duong dan khong tham so.
  const boQs = yc.mode === 'navigate';
  e.respondWith(fetch(yc).then((r) => luu(yc, r)).catch(() => caches.match(yc, { ignoreSearch: boQs }).then((co) => co || Response.error())));
});
