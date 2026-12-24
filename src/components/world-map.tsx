"use client";

import { useEffect, useRef, useState } from "react";
import map from "@/data/map.json";
import type { Layer, Level } from "@/lib/layers";
import { ANCHORS, Creature } from "./creatures";

export const REGIONS = {
  world: [0, 0, 1600, 707],
  africa: [600, 205, 420, 450],
  americas: [180, 60, 460, 640],
  caribbean: [320, 245, 160, 120],
  asia: [880, 110, 520, 370],
  europe: [650, 50, 270, 185],
  oceania: [1190, 390, 410, 300],
} as const;
export type Region = keyof typeof REGIONS;
export const REGION_NAMES = ["world", "africa", "americas", "caribbean", "asia", "europe", "oceania"] as const;

const { width: WIDTH, height: HEIGHT, shapes } = map;
const shapeOf = new Map(shapes.map((shape) => [shape.iso, shape]));

const isoAt = ({ target }: React.SyntheticEvent) =>
  target instanceof SVGElement ? (target.dataset.iso ?? null) : null;

function zoomOn(region: Region) {
  const [x, y, w, h] = REGIONS[region];
  const zoom = Math.min(WIDTH / w, HEIGHT / h);
  return { zoom, left: WIDTH / 2 - (x + w / 2) * zoom, top: HEIGHT / 2 - (y + h / 2) * zoom };
}

type Props = {
  layer: Layer;
  region: Region;
  countries: Record<string, { name: string; level: Level }>;
  selected: string;
  onSelect: (iso: string) => void;
};

/** A drawing for the mouse and the finger. Everything it says is also in the search box and in the table of countries. */
export function WorldMap({ layer, region, countries, selected, onSelect }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const { zoom, left, top } = zoomOn(region);
  const place = (iso: string) => {
    const { x, y } = shapeOf.get(iso) ?? { x: 0, y: 0 };
    return { x: x * zoom + left, y: y * zoom + top };
  };
  const target = place(selected);
  // Near the right edge the creature turns around to stay on the map.
  const flip = target.x > WIDTH * 0.68;
  const [anchorX, anchorY] = ANCHORS[layer];
  const label = hovered === null ? null : { name: countries[hovered]?.name, ...place(hovered) };

  // On a phone the map is wider than the screen, so it moves to the chosen country.
  useEffect(() => {
    const box = scroller.current;
    if (box && box.scrollWidth > box.clientWidth) {
      box.scrollTo({ left: (target.x / WIDTH) * box.scrollWidth - box.clientWidth / 2, behavior: "smooth" });
    }
  }, [target.x]);

  return (
    <div ref={scroller} aria-hidden className="overflow-x-auto lg:overflow-visible">
      <div className="relative min-w-225">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full overflow-visible">
          <defs>
            <pattern
              id="stripes"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform={`scale(${1 / zoom}) rotate(45)`}
            >
              <rect width="7" height="7" fill="#fff" />
              <rect width="4" height="7" fill="var(--risk)" />
            </pattern>
          </defs>
          <g
            className="map-zoom"
            style={
              { transform: `translate(${left}px, ${top}px) scale(${zoom})`, "--zoom": zoom } as React.CSSProperties
            }
            onClick={(event) => {
              const iso = isoAt(event);
              if (iso !== null) {
                onSelect(iso);
              }
            }}
            onPointerOver={(event) => setHovered(event.pointerType === "mouse" ? isoAt(event) : null)}
            onPointerLeave={() => setHovered(null)}
          >
            {shapes.map((shape) => {
              const country = countries[shape.iso];
              // Spain, where the trip starts, and the few places no source talks about.
              if (shape.small && !country) {
                return null;
              }
              const props = {
                className: "map-country",
                "data-iso": country && shape.iso,
                "data-level": country?.level ?? (shape.iso === "ES" ? "none" : "unknown"),
                "data-selected": shape.iso === selected ? "" : undefined,
              };
              return shape.small ? (
                <circle key={shape.iso} cx={shape.x} cy={shape.y} {...props} />
              ) : (
                <path key={shape.iso} d={shape.d} {...props} />
              );
            })}
          </g>
          <g
            className="map-creature pointer-events-none"
            style={{ transform: `translate(${target.x}px, ${target.y}px) scale(${flip ? -0.62 : 0.62}, 0.62)` }}
          >
            <g transform={`translate(${-anchorX} ${-anchorY})`}>
              <Creature layer={layer} />
            </g>
          </g>
        </svg>
        {label && (
          <span
            className="map-label pointer-events-none absolute -translate-x-1/2 -translate-y-full bg-ink px-3 py-1 text-lg font-bold whitespace-nowrap text-paper"
            style={{ left: `${(label.x / WIDTH) * 100}%`, top: `${(label.y / HEIGHT) * 100 - 2}%` }}
          >
            {label.name}
          </span>
        )}
      </div>
    </div>
  );
}
