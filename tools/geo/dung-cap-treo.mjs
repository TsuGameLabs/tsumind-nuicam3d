/**
 * CAP TREO NUI CAM (dot 3 ngay 14/10/2026, Phase 13): tai way 1189688529 "Cap treo Nui Cam" tu API chinh cua OpenStreetMap (ODbL),
 * doi sang toa do canh bang `reproject.mjs`, ghi `public/data/cap-treo.json`: hai GA (dau / cuoi) + cac TRU theo dung thu tu tuyen.
 * Chay: node tools/geo/dung-cap-treo.mjs   (can mang; KHONG chay trong cong / phep thu)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { taoCanh } from './reproject.mjs';

const mt = JSON.parse(readFileSync('public/data/dia-hinh.json', 'utf8'));
const canh = taoCanh(mt.gocUtm.e, mt.gocUtm.n);
const tl = await fetch('https://api.openstreetmap.org/api/0.6/way/1189688529/full.json', { headers: { 'User-Agent': 'tsumind-nuicam3d/0.1 (+https://tsumind.com)' } });
if (!tl.ok) throw new Error(`OSM tra ${tl.status}`);
const d = await tl.json();
const way = d.elements.find((e) => e.type === 'way');
const nut = new Map(d.elements.filter((e) => e.type === 'node').map((e) => [e.id, e]));
const diem = way.nodes.map((id) => {
  const n = nut.get(id);
  const [x, z] = canh.tuLonLat(n.lon, n.lat);
  const loai = n.tags?.aerialway === 'station' ? 'ga' : n.tags?.aerialway === 'pylon' ? 'tru' : 'diem';
  return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, loai, ten: n.tags?.name ?? null };
});
writeFileSync('public/data/cap-treo.json', JSON.stringify({
  nguon: 'OpenStreetMap way 1189688529', giayPhep: 'ODbL 1.0 - © những người đóng góp OpenStreetMap', ngayLay: new Date().toISOString().slice(0, 10),
  ten: way.tags.name, loai: way.tags.aerialway, diem,
}, null, 1));
console.log('CAP TREO', diem.length, 'diem', diem.filter((p) => p.loai === 'ga').map((p) => p.ten));
