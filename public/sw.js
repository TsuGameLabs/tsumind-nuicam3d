/*
 * BO DEM NGOAI TUYEN (muc 10.1 "lan vao thu hai nhanh ro ret, chay duoc khi mang yeu").
 *  - /assets/* (ten tep co ma bam, bat bien): lay tu bo dem truoc.
 *  - /data/* va /models/* (dia hinh, anh ve tinh, mo hinh .glb): tra ban trong bo dem NGAY, dong thoi tai ban moi cho lan sau.
 *  - Trang HTML va /api/*: LUON hoi mang truoc, mat mang moi dung ban da luu - khong bao gio de HTML cu troi ve ban JS da go.
 * Doi PHIEN_BAN la bo dem cu bi xoa o lan kich hoat ke tiep.
 */
const PHIEN_BAN = 'ban-do-3d-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ds) => Promise.all(ds.filter((k) => k !== PHIEN_BAN).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const luu = async (yeuCau, traLoi) => {
  if (traLoi && traLoi.ok && traLoi.type === 'basic') (await caches.open(PHIEN_BAN)).put(yeuCau, traLoi.clone());
  return traLoi;
};

self.addEventListener('fetch', (e) => {
  const yc = e.request;
  const url = new URL(yc.url);
  if (yc.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/assets/')) {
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
  e.respondWith(fetch(yc).then((r) => luu(yc, r)).catch(() => caches.match(yc).then((co) => co || Response.error())));
});
