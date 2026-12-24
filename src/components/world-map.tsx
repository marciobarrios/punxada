"use client";

import { useEffect, useRef, useState } from "react";
import map from "@/data/map.json";
import type { Level } from "@/lib/layers";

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
  region: Region;
  countries: Record<string, { name: string; level: Level }>;
  selected: string;
  onSelect: (iso: string) => void;
};

/** The radius of the ring around the chosen country, in units of the drawing. */
const RING = 42;

/** Where the name of the chosen country goes: over its ring, and always inside the drawing. */
function tagAt({ x, y }: { x: number; y: number }) {
  if (x < 0 || x > WIDTH || y < 0 || y > HEIGHT) {
    return null;
  }
  const below = y < RING * 3;
  const side = x < WIDTH * 0.15 ? "0%" : x > WIDTH * 0.85 ? "-100%" : "-50%";
  return {
    left: `${(x / WIDTH) * 100}%`,
    top: `${((y + (below ? RING + 8 : -RING - 8)) / HEIGHT) * 100}%`,
    translate: `${side} ${below ? "0%" : "-100%"}`,
  };
}

/** A drawing for the mouse and the finger. Everything it says is also in the search box and in the table of countries. */
export function WorldMap({ region, countries, selected, onSelect }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const { zoom, left, top } = zoomOn(region);
  const place = (iso: string) => {
    const { x, y } = shapeOf.get(iso) ?? { x: 0, y: 0 };
    return { x: x * zoom + left, y: y * zoom + top };
  };
  const target = place(selected);
  const tag = tagAt(target);
  const label =
    hovered === null || (hovered === selected && tag) ? null : { name: countries[hovered]?.name, ...place(hovered) };

  // On a phone the map is wider than the screen, so it moves to the chosen country.
  useEffect(() => {
    const box = scroller.current;
    if (box && box.scrollWidth > box.clientWidth) {
      box.scrollTo({ left: (target.x / WIDTH) * box.scrollWidth - box.clientWidth / 2, behavior: "smooth" });
    }
  }, [target.x]);

  return (
    <div ref={scroller} aria-hidden className="overflow-x-auto overflow-y-clip lg:overflow-clip">
      <div className="relative min-w-225 lg:min-w-0">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block w-full">
          <defs>
            {(["high", "mid"] as const).map((level) => (
              <pattern
                key={level}
                id={`hatch-${level}`}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform={`scale(${1 / zoom}) rotate(45)`}
              >
                <rect width="6" height="6" fill={level === "high" ? "#f0a63a" : "var(--color-sheet)"} />
                <rect width={level === "high" ? 3.8 : 1.4} height="6" fill="var(--color-stamp-red)" />
              </pattern>
            ))}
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
          <g className="map-ring pointer-events-none" style={{ transform: `translate(${target.x}px, ${target.y}px)` }}>
            <circle r={RING} />
          </g>
        </svg>
        {tag && (
          <span
            className="map-tag pointer-events-none absolute bg-ink px-3 py-1 text-lg font-bold whitespace-nowrap text-paper"
            style={tag}
          >
            {countries[selected]?.name}
          </span>
        )}
        {label?.name && (
          <span
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full bg-ink px-3 py-1 text-lg font-bold whitespace-nowrap text-paper"
            style={{ left: `${(label.x / WIDTH) * 100}%`, top: `${(label.y / HEIGHT) * 100 - 2}%` }}
          >
            {label.name}
          </span>
        )}
      </div>
    </div>
  );
}
