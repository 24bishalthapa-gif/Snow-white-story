import fs from 'fs';
import * as topo from 'topojson-client';
import * as d3 from 'd3-geo';
const load = (n) => { const T = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-' + n + '.json')); return topo.feature(T, T.objects.countries); };
const C10 = load('10m'), C50 = load('50m');
function region(lon0, lon1, lat0, lat1, W, minArea, C, clip = true) {
  const box = {type: 'Polygon', coordinates: [[[lon0, lat0], [lon1, lat0], [lon1, lat1], [lon0, lat1], [lon0, lat0]]]};
  const proj = d3.geoMercator().fitWidth(W, {type: 'MultiPoint', coordinates: [[lon0, lat0], [lon1, lat1]]});
  const [[x0, y0], [x1, y1]] = d3.geoPath(proj).bounds({type: 'MultiPoint', coordinates: [[lon0, lat0], [lon1, lat1]]});
  proj.translate([proj.translate()[0] - x0, proj.translate()[1] - y0]);
  const H = Math.round(y1 - y0);
  if (clip) proj.clipExtent([[-5, -5], [W + 5, H + 5]]);
  const path = d3.geoPath(proj).digits(1);
  const out = [];
  for (const f of C.features) {
    if (f.properties.name === 'Maldives') continue;
    const b = d3.geoBounds(f);
    if (!(b[0][0] > b[1][0]) && (b[1][0] < lon0 - 2 || b[0][0] > lon1 + 2 || b[1][1] < lat0 - 2 || b[0][1] > lat1 + 2)) continue;
    // split multipolygons, drop specks
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const keep = polys.filter((p) => { const g = {type: 'Polygon', coordinates: p}; const a = d3.geoPath(proj).area(g); const bb = d3.geoPath(proj).bounds(g); return a > minArea && bb[1][0] > 0 && bb[0][0] < W && bb[1][1] > 0 && bb[0][1] < H; });
    if (!keep.length) continue;
    out.push({name: f.properties.name, d: path({type: 'MultiPolygon', coordinates: keep})});
  }
  const pt = (lon, lat) => proj([lon, lat]).map((v) => Math.round(v * 10) / 10);
  const grat = d3.geoGraticule().step([5, 5]).extent([[lon0 - 5, lat0 - 5], [lon1 + 5, lat1 + 5]]);
  return {W, H, countries: out, grat: path(grat()), pt};
}
const big = region(103, 147, 2, 45, 1000, 3, C50);
const det = region(119.55, 120.95, 12.95, 14.75, 1000, 4, C10.filter ? C10 : C10, false);
const P = {tokyo: [139.69, 35.69], manila: [120.98, 14.6], lubang: [120.12, 13.82], wakayama: [135.17, 34.23], taipei: [121.56, 25.03]};
const pts = (r) => Object.fromEntries(Object.entries(P).map(([k, v]) => [k, r.pt(...v)]));
const L = (r, arr) => arr.map(([t, lon, lat, s, it]) => ({t, p: r.pt(lon, lat), s, it: !!it}));
const lbBig = L(big, [['JAPAN', 136.2, 39.6, 34], ['CHINA', 112.5, 31.5, 44], ['KOREA', 126.4, 40.3, 22], ['TAIWAN', 124.9, 23.4, 20], ['PHILIPPINES', 127.6, 15.6, 26], ['VIETNAM', 105.6, 17.9, 18], ['PACIFIC OCEAN', 137.5, 24, 28, 1], ['SOUTH CHINA SEA', 114.2, 14.5, 22, 1], ['EAST CHINA SEA', 125.6, 29.5, 18, 1]]);
const lbDet = L(det, [['LUBANG', 120.1, 13.99, 56], ['MINDORO', 120.72, 13.14, 44], ['LUZON', 120.83, 14.42, 44], ['SOUTH CHINA SEA', 119.95, 14.6, 30, 1], ['VERDE ISLAND PASSAGE', 120.55, 13.68, 20, 1]]);
const res = {big: {W: big.W, H: big.H, countries: big.countries, grat: big.grat, pts: pts(big), labels: lbBig}, det: {W: det.W, H: det.H, countries: det.countries, grat: det.grat, pts: pts(det), labels: lbDet}};
fs.writeFileSync('map.json', JSON.stringify(res));
console.log('big', big.H, big.countries.map((c) => c.name + ':' + c.d.length).join(' '));
console.log('det', det.H, det.countries.map((c) => c.name + ':' + c.d.length).join(' '));
console.log(fs.statSync('map.json').size, JSON.stringify(res.big.pts), JSON.stringify(res.det.pts));
