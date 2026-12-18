import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { feature } from "topojson-client";
import { geoContains, geoGraticule, geoMercator, geoNaturalEarth1, geoPath } from "d3-geo";

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const homePath = resolve(root, "public/george-seamless.html");

const land110 = feature(require("world-atlas/land-110m.json"), require("world-atlas/land-110m.json").objects.land).features[0];
const countries110 = feature(require("world-atlas/countries-110m.json"), require("world-atlas/countries-110m.json").objects.countries);
const countries50 = feature(require("world-atlas/countries-50m.json"), require("world-atlas/countries-50m.json").objects.countries);
const nz110 = countries110.features.find((item) => String(item.id) === "554");
const nz50 = countries50.features.find((item) => String(item.id) === "554");
if (!nz110 || !nz50) throw new Error("New Zealand (ISO 554) was not found in world-atlas");

function polygonCenter(polygon) {
  const ring = polygon[0];
  let longitude = 0;
  let latitude = 0;
  for (const point of ring) {
    longitude += point[0];
    latitude += point[1];
  }
  return [longitude / ring.length, latitude / ring.length];
}

function withoutAntarctica(source) {
  const polygons = source.geometry.coordinates.filter((polygon) => polygonCenter(polygon)[1] > -58);
  return { type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: polygons } };
}

function mainIslands(source) {
  const polygons = source.geometry.coordinates.filter((polygon) => {
    const [longitude, latitude] = polygonCenter(polygon);
    return longitude > 165 && longitude < 179.5 && latitude < -34 && latitude > -48;
  });
  return { type: "Feature", properties: { name: "New Zealand" }, geometry: { type: "MultiPolygon", coordinates: polygons } };
}

function fmt(point) {
  return `${point[0].toFixed(1)} ${point[1].toFixed(1)}`;
}

function projectRing(points, projection) {
  const projected = [];
  for (const point of points) {
    const next = projection(point);
    if (!next || Number.isNaN(next[0]) || Number.isNaN(next[1])) continue;
    const last = projected[projected.length - 1];
    if (last && Math.hypot(next[0] - last[0], next[1] - last[1]) > 180) continue;
    projected.push(next);
  }
  return projected;
}

function smooth(points) {
  if (points.length < 2) return "";
  let d = `M ${fmt(points[0])}`;
  if (points.length === 2) return `${d} L ${fmt(points[1])}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${fmt(c1)} ${fmt(c2)} ${fmt(p2)}`;
  }
  return d;
}

function snapToLand(shape, point) {
  if (geoContains(shape, point)) return point;
  for (let radius = 0.35; radius <= 6; radius += 0.35) {
    for (let angle = 0; angle < 360; angle += 12) {
      const radians = (angle * Math.PI) / 180;
      const candidate = [point[0] + Math.cos(radians) * radius, point[1] + Math.sin(radians) * radius * 0.75];
      if (geoContains(shape, candidate)) return candidate;
    }
  }
  return point;
}

function coastToward(shape, projection, destination) {
  const origin = projection(snapToLand(shape, [174.5, -40.8]));
  const target = projection(destination);
  const dx = target[0] - origin[0];
  const dy = target[1] - origin[1];
  const length = Math.hypot(dx, dy) || 1;
  let best = origin;
  let bestDot = -Infinity;
  for (const polygon of shape.geometry.coordinates) {
    for (const point of polygon[0]) {
      const projected = projection(point);
      if (!projected) continue;
      const dot = ((projected[0] - origin[0]) * dx + (projected[1] - origin[1]) * dy) / length;
      if (dot > bestDot) {
        bestDot = dot;
        best = projected;
      }
    }
  }
  return best;
}

function pulse(path, duration, begin, glow, dot) {
  return `<g class="pulse"><animateMotion dur="${duration}" begin="${begin}" repeatCount="indefinite" path="${path}"/><circle class="pulse-glow" r="${glow}"/><circle class="pulse-dot" r="${dot}"/></g>`;
}

const worldLand = withoutAntarctica(land110);
const exportWidth = 800;
const exportHeight = 430;
const exportProjection = geoNaturalEarth1().rotate([-165, 0]).fitExtent([[18, 16], [exportWidth - 18, exportHeight - 16]], worldLand);
const exportPath = geoPath(exportProjection);
exportPath.digits(1);
const graticule = geoGraticule().step([30, 30]);

const exportRoutes = [
  { end: [151.21, -33.87], via: [[168, -38.2], [159.5, -36.4]], duration: "16s", begin: "0s" },
  { end: [178.0, -17.8], via: [[176.4, -29.5], [177.2, -23]], duration: "15s", begin: "-4s" },
  { end: [121.5, 31.2], via: [[176, -24], [168, -6], [155, 8], [140, 20], [129, 27]], duration: "20s", begin: "-6s" },
  { end: [4.4, 51.9], via: [[150, -49], [110, -47], [70, -44], [34, -47], [-17.5, -23], [-14.4, -7], [-14.8, 9.5], [-17.8, 25.6], [-21.2, 37.7], [-6.2, 50]], duration: "24s", begin: "-9s" },
  { end: [-118.4, 33.9], via: [[-165, -8], [-145, 18], [-130, 30]], duration: "21s", begin: "-3s" },
  { end: [-71.6, -33.05], via: [[-165, -28], [-135, -18], [-105, -24], [-88, -30]], duration: "19s", begin: "-11s" },
];

const exportRouteMarkup = exportRoutes.map((route) => {
  const destination = snapToLand(worldLand, route.end);
  const chain = [coastToward(nz110, exportProjection, destination)];
  for (const stop of route.via) {
    const projected = exportProjection(stop);
    if (projected) chain.push(projected);
  }
  chain.push(exportProjection(destination));
  const d = smooth(chain);
  const dot = exportProjection(destination);
  return { d, dot, duration: route.duration, begin: route.begin, id: route.end.join(",") };
});

const exportSvg = `<svg viewBox="0 0 ${exportWidth} ${exportHeight}" role="img" aria-label="Pacific-centred map with export routes from New Zealand">
          <defs><clipPath id="export-globe"><path d="${exportPath(graticule.outline())}"/></clipPath></defs>
          <path class="sphere" d="${exportPath(graticule.outline())}"/>
          <g clip-path="url(#export-globe)">
            <path class="graticule" d="${exportPath(graticule())}"/>
            <path class="land" d="${exportPath(worldLand)}"/>
            <path class="nz-mark" d="${exportPath(nz110)}"/>
            ${exportRouteMarkup.map((route) => `<path class="route" d="${route.d}"/>`).join("\n            ")}
            ${exportRouteMarkup.map((route) => `<circle class="dest-glow" cx="${route.dot[0].toFixed(1)}" cy="${route.dot[1].toFixed(1)}" r="13"/><circle class="dest" cx="${route.dot[0].toFixed(1)}" cy="${route.dot[1].toFixed(1)}" r="5.2"/>`).join("\n            ")}
            ${exportRouteMarkup.map((route) => pulse(route.d, route.duration, route.begin, 8, 3.2)).join("\n            ")}
          </g>
        </svg>`;

const domesticWidth = 360;
const domesticHeight = 520;
const nzMain = mainIslands(nz50);
const domesticProjection = geoMercator().fitExtent([[22, 16], [domesticWidth - 22, domesticHeight - 16]], nzMain);
const domesticPath = geoPath(domesticProjection);
domesticPath.digits(1);

const domesticHubs = [
  [174.76, -36.85],
  [175.0, -41.12],
  [172.6, -43.53],
  [170.4, -45.87],
].map((point) => snapToLand(nzMain, point));

const domesticLegs = [
  { from: domesticHubs[0], control: snapToLand(nzMain, [175.45, -39.15]), to: domesticHubs[1], duration: "16s", begin: "0s" },
  { from: domesticHubs[1], control: [173.9, -42.15], to: domesticHubs[2], duration: "12s", begin: "-4s" },
  { from: domesticHubs[2], control: snapToLand(nzMain, [171.45, -44.75]), to: domesticHubs[3], duration: "15s", begin: "-7s" },
];

function geographicCurve(start, control, end) {
  const samples = [];
  for (let step = 0; step <= 18; step += 1) {
    const t = step / 18;
    const u = 1 - t;
    samples.push([
      u * u * start[0] + 2 * u * t * control[0] + t * t * end[0],
      u * u * start[1] + 2 * u * t * control[1] + t * t * end[1],
    ]);
  }
  return smooth(projectRing(samples, domesticProjection));
}

const domesticRouteMarkup = domesticLegs.map((leg) => ({
  d: geographicCurve(leg.from, leg.control, leg.to),
  duration: leg.duration,
  begin: leg.begin,
}));

const domesticDots = domesticHubs.map((hub) => {
  const point = domesticProjection(hub);
  return `<circle class="hub-glow" cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="10"/><circle class="hub" cx="${point[0].toFixed(1)}" cy="${point[1].toFixed(1)}" r="4"/>`;
});

const domesticSvg = `<svg viewBox="0 0 ${domesticWidth} ${domesticHeight}" role="img" aria-label="New Zealand, with supply routes and no place names">
          <path class="coast" d="${domesticPath(nzMain)}"/>
          ${domesticRouteMarkup.map((route) => `<path class="route" d="${route.d}"/>`).join("\n          ")}
          ${domesticDots.join("\n          ")}
          ${domesticRouteMarkup.map((route) => pulse(route.d, route.duration, route.begin, 8, 3)).join("\n          ")}
        </svg>`;

let html = readFileSync(homePath, "utf8");
html = html.replace(/<svg viewBox="[^"]*" role="img" aria-label="New Zealand, with supply routes and no place names">[\s\S]*?<\/svg>/, domesticSvg);
html = html.replace(/<svg viewBox="[^"]*" role="img" aria-label="Pacific-centred map with export routes from New Zealand">[\s\S]*?<\/svg>/, exportSvg);
if (!html.includes('class="coast"') || !html.includes('class="nz-mark"') || !html.includes('class="pulse"')) {
  throw new Error("Supply map markup was not replaced");
}
if (html.includes("<rect")) throw new Error("Supply map still contains a rectangle marker");
writeFileSync(homePath, html);

const bytes = Buffer.byteLength(domesticSvg) + Buffer.byteLength(exportSvg);
console.log(`Trade maps generated from Natural Earth. Inline SVG ${bytes} bytes. Atlas JSON stays in the generator.`);
