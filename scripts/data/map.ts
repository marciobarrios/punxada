/** Draws the world map, and each country on its own, as SVG paths into src/data. Usage: pnpm data:map */
import { readFileSync, writeFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { geoAzimuthalEqualArea, geoCentroid, geoPath } from "d3-geo";
import { geoRobinson } from "d3-geo-projection";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { feature } from "topojson-client";
import { topology } from "topojson-server";
import { presimplify, simplify } from "topojson-simplify";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { CountrySummary } from "../../src/lib/types.ts";
import { countries } from "./names.ts";

type Shape = Feature<Polygon | MultiPolygon, { iso: string }>;
const require = createRequire(import.meta.url);
const DATA = path.resolve(import.meta.dirname, "../../src/data");
const known = new Set(
  (JSON.parse(readFileSync(path.join(DATA, "index.json"), "utf8")) as CountrySummary[]).map((c) => c.iso),
);
const atlas = JSON.parse(readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8")) as Topology<{
  countries: GeometryCollection<{ name: string }>;
}>;
const byNumber = new Map(countries.map((country) => [country.ccn3, country.cca2]));
const byName: Record<string, string> = { Kosovo: "XK", Somaliland: "SO", "N. Cyprus": "CY" };
/** France is drawn with its overseas departments, which have their own advice. */
const OVERSEAS: [string, number, number][] = [
  ["GF", -53, 4],
  ["GP", -61.5, 16.2],
  ["MQ", -61, 14.6],
  ["RE", 55.5, -21.1],
  ["YT", 45.1, -12.8],
];

const polygons = new Map<string, Polygon["coordinates"][]>();
for (const shape of feature(atlas, atlas.objects.countries).features) {
  const iso = byNumber.get(String(shape.id)) ?? byName[shape.properties.name];
  if (iso === undefined || iso === "AQ") continue;
  const { geometry } = shape;
  const parts =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
  for (const part of parts) {
    const [lng, lat] = geoCentroid({ type: "Polygon", coordinates: part });
    const overseas = iso === "FR" ? OVERSEAS.find(([, x, y]) => Math.hypot(lng - x, lat - y) < 4)?.[0] : undefined;
    const owner = overseas ?? iso;
    polygons.set(owner, [...(polygons.get(owner) ?? []), part]);
  }
}

const WIDTH = 1600;
const shapes: Shape[] = [...polygons].map(([iso, coordinates]) => ({
  type: "Feature",
  properties: { iso },
  geometry: { type: "MultiPolygon", coordinates },
}));
const world: FeatureCollection = { type: "FeatureCollection", features: shapes };
const projection = geoRobinson().rotate([-11, 0]).fitWidth(WIDTH, world);
const bounds = geoPath(projection).bounds(world);
const project = geoPath(projection);

// Project first, then simplify in pixels, so borders stay shared and detail matches what the eye sees.
const flat = shapes.map((shape): Shape => {
  const rings: Polygon["coordinates"][] = [];
  let ring: number[][] = [];
  const drawn = project(shape)!;
  for (const [, command, x, y] of drawn.matchAll(/([MLZ])(?:(-?[\d.]+),(-?[\d.]+))?/g)) {
    if (command === "M") ring = [];
    if (command === "Z") {
      if (ring.length > 2) rings.push([[...ring, ring[0]]]);
      continue;
    }
    ring.push([Number(x), Number(y)]);
  }
  return { ...shape, geometry: { type: "MultiPolygon", coordinates: rings } };
});
const topo = topology(
  { world: { type: "FeatureCollection", features: flat } as FeatureCollection },
  1e5,
) as unknown as Topology<{ world: GeometryCollection<{ iso: string }> }>;
const light = simplify(presimplify(topo), 0.9);
const draw = geoPath().digits(1);

const map = feature(light, light.objects.world).features.flatMap((shape) => {
  const { iso } = shape.properties;
  const original = flat.find((candidate) => candidate.properties.iso === iso)!;
  const [[left, top], [right, bottom]] = draw.bounds(original);
  const [x, y] = draw.centroid(original);
  // Compact path: relative moves with one decimal.
  const d = (draw(shape) ?? "").replaceAll(/M[^MZ]*Z/g, (part) => (part.split("L").length < 3 ? "" : part));
  const small = Math.max(right - left, bottom - top) < 9 || draw.area(original) < 14;
  return [{ iso, d, x: Math.round(x), y: Math.round(y), box: [left, top, right, bottom].map(Math.round), small }];
});
const missing = [...known].filter((iso) => !map.some((shape) => shape.iso === iso));
for (const iso of missing) {
  const [lat, lng] = countries.find((country) => country.cca2 === iso)!.latlng;
  const [x, y] = projection([lng, lat])!;
  map.push({ iso, d: "", x: Math.round(x), y: Math.round(y), box: [x, y, x, y].map(Math.round), small: true });
}
map.sort((a, b) => a.iso.localeCompare(b.iso));
const output = `${JSON.stringify({ width: WIDTH, height: Math.ceil(bounds[1][1]), shapes: map }).replaceAll('{"iso"', '\n{"iso"')}\n`;
writeFileSync(path.join(DATA, "map.json"), output);
console.log(
  `${map.length} shapes, ${(output.length / 1024).toFixed(0)} KB, ${map.filter((s) => s.small).length} as dots, height ${bounds[1][1].toFixed(0)}, no shape: ${missing.join(" ")}`,
);

/** Each country on its own, in a 600 by 600 square, for its page. The far islands of large countries are left out. */
const outlines: Record<string, string> = {};
for (const shape of shapes) {
  const parts = (shape.geometry as MultiPolygon).coordinates;
  const area = geoPath();
  const size = (part: Polygon["coordinates"]) => area.area({ type: "Polygon", coordinates: part });
  const largest = parts.reduce((a, b) => (size(a) > size(b) ? a : b));
  const [lng, lat] = geoCentroid({ type: "Polygon", coordinates: largest });
  const near = parts.filter((part) => {
    const [x, y] = geoCentroid({ type: "Polygon", coordinates: part });
    return (
      size(part) > size(largest) / 4 ||
      Math.hypot(((x - lng + 540) % 360) - 180, y - lat) < Math.max(4, Math.sqrt(size(largest)))
    );
  });
  const country: Feature<MultiPolygon> = {
    type: "Feature",
    properties: {},
    geometry: { type: "MultiPolygon", coordinates: near },
  };
  const own = geoAzimuthalEqualArea().rotate([-lng, -lat]).fitSize([600, 600], country);
  outlines[shape.properties.iso] = (geoPath(own).digits(0)(country) ?? "").replaceAll(/L(-?\d+,-?\d+)(?:L\1)+/g, "L$1");
}
await mkdir(path.join(DATA, "outlines"), { recursive: true });
await Promise.all(
  Object.entries(outlines)
    .filter(([, d]) => d !== "")
    .map(([iso, d]) => writeFile(path.join(DATA, "outlines", `${iso}.json`), `${JSON.stringify({ d })}\n`)),
);
console.log(
  `${Object.keys(outlines).length} outlines, largest ${(Math.max(...Object.values(outlines).map((d) => d.length)) / 1024).toFixed(0)} KB`,
);
