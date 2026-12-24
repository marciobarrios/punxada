"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import map from "@/data/map.json";
import type { Level } from "@/lib/layers";
import { cameraOf, FULL, HEIGHT, MAX_ZOOM, minZoom, moveCamera, WIDTH } from "@/lib/map-view";
import type { Camera, Frame, MapView, Point } from "@/lib/map-view";

const { shapes } = map;
const shapeOf = new Map(shapes.map((shape) => [shape.iso, shape]));

const isoAt = ({ target }: React.SyntheticEvent) =>
  target instanceof SVGElement ? (target.dataset.iso ?? null) : null;

type Props = {
  view: MapView;
  onView: React.Dispatch<React.SetStateAction<MapView>>;
  countries: Record<string, { name: string; level: Level }>;
  selected: string;
  onSelect: (iso: string) => void;
};

/** Only in Safari, so TypeScript does not know it. */
type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };
declare global {
  interface HTMLElementEventMap {
    gesturestart: GestureEvent;
    gesturechange: GestureEvent;
  }
}

/** The radius of the ring around the chosen country, in units of the drawing. */
const RING = 42;

/** How far a finger or the mouse goes, in pixels, before it is dragging the map and not choosing a country. */
const DRAG = 6;
const MIDDLE = { x: WIDTH / 2, y: HEIGHT / 2 };

/** Where the name of the chosen country goes: over its ring, and always inside the frame. */
function tagAt({ x, y }: Point, { width, height }: Frame) {
  const fromLeft = (x - (WIDTH - width) / 2) / width;
  const fromTop = y - (HEIGHT - height) / 2;
  if (fromLeft < 0 || fromLeft > 1 || fromTop < 0 || fromTop > height) {
    return null;
  }
  const below = fromTop < RING * 3;
  const side = fromLeft < 0.15 ? "0%" : fromLeft > 0.85 ? "-100%" : "-50%";
  return {
    left: `${(x / WIDTH) * 100}%`,
    top: `${((y + (below ? RING + 8 : -RING - 8)) / HEIGHT) * 100}%`,
    translate: `${side} ${below ? "0%" : "-100%"}`,
  };
}

const sameCamera = (a: Camera, b: Camera) => a.zoom === b.zoom && a.left === b.left && a.top === b.top;

/** The middle of the fingers on the map and how far apart they are. */
function gripOf(points: Array<Point>) {
  const [a, b = a] = points;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
}

/** A drawing for the mouse and the finger. Everything it says is also in the search box and in the table of countries. */
export function WorldMap({ view, onView, countries, selected, onSelect }: Props) {
  const t = useTranslations("zoom");
  const [hovered, setHovered] = useState<string | null>(null);
  const [frame, setFrame] = useState(FULL);
  const box = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const fingers = useRef(new Map<number, Point>());
  const dragged = useRef(false);

  const { x: chosenX, y: chosenY } = shapeOf.get(selected) ?? MIDDLE;
  const camera = cameraOf(view, frame, { x: chosenX, y: chosenY });
  const { zoom, left, top } = camera;
  const place = (iso: string) => {
    const { x, y } = shapeOf.get(iso) ?? MIDDLE;
    return { x: x * zoom + left, y: y * zoom + top };
  };
  const target = place(selected);
  const tag = tagAt(target, frame);
  const label =
    hovered === null || (hovered === selected && tag) ? null : { name: countries[hovered]?.name, ...place(hovered) };

  /** From the screen to the drawing. */
  const toDrawing = ({ x, y }: Point): Point => {
    const rect = sheet.current?.getBoundingClientRect();
    return rect ? { x: ((x - rect.left) / rect.width) * WIDTH, y: ((y - rect.top) / rect.height) * HEIGHT } : MIDDLE;
  };
  const move = (factor: number, from: Point, to = from, glide = false) =>
    onView((current) => {
      const chosen = { x: chosenX, y: chosenY };
      const before = cameraOf(current, frame, chosen);
      const after = moveCamera(before, frame, factor, from, to);
      if (sameCamera(after, before)) {
        return current;
      }
      return sameCamera(after, cameraOf("world", frame, chosen)) ? "world" : { ...after, glide };
    });

  useEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(() => {
      const scale = Math.max(element.clientWidth / WIDTH, element.clientHeight / HEIGHT);
      if (scale > 0) {
        setFrame({
          width: Math.min(WIDTH, element.clientWidth / scale),
          height: Math.min(HEIGHT, element.clientHeight / scale),
        });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const zoomAt = useEffectEvent((factor: number, point: Point) => move(factor, toDrawing(point)));
  // React listens to the wheel passively, and then the page would zoom too.
  useEffect(() => {
    const element = box.current;
    if (!element) {
      return;
    }
    // A pinch on a trackpad comes as a wheel with ctrl. Without it the wheel is for the page.
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16 : event.deltaY;
        zoomAt(Math.exp(-Math.max(-50, Math.min(50, pixels)) / 100), { x: event.clientX, y: event.clientY });
      }
    };
    // Safari on a Mac has its own events for that pinch. On an iPhone they come along with the fingers, already counted.
    let last = 1;
    const onGesture = (event: GestureEvent) => {
      event.preventDefault();
      const { scale, clientX: x, clientY: y } = event;
      if (event.type === "gesturechange" && fingers.current.size === 0) {
        zoomAt(scale / last, { x, y });
      }
      last = scale;
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("gesturestart", onGesture);
    element.addEventListener("gesturechange", onGesture);
    return () => {
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("gesturestart", onGesture);
      element.removeEventListener("gesturechange", onGesture);
    };
  }, []);

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    if (event.isPrimary) {
      fingers.current.clear();
      dragged.current = false;
    }
    if (fingers.current.size < 2) {
      fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
  };
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const before = fingers.current.get(event.pointerId);
    if (!before) {
      return;
    }
    // The button was released outside the map.
    if (event.buttons === 0) {
      fingers.current.delete(event.pointerId);
      return;
    }
    const now = { x: event.clientX, y: event.clientY };
    if (!dragged.current) {
      if (fingers.current.size === 1 && Math.hypot(now.x - before.x, now.y - before.y) < DRAG) {
        return;
      }
      dragged.current = true;
      setHovered(null);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const from = gripOf([...fingers.current.values()]);
    fingers.current.set(event.pointerId, now);
    const to = gripOf([...fingers.current.values()]);
    move(from.spread > 0 && to.spread > 0 ? to.spread / from.spread : 1, toDrawing(from), toDrawing(to));
  };
  const onPointerEnd = (event: React.PointerEvent) => {
    fingers.current.delete(event.pointerId);
  };

  const gliding = typeof view === "string" || view.glide;
  const smallest = minZoom(frame);
  const zoomButton =
    "grid size-11 cursor-pointer place-items-center bg-ink text-sheet hover:text-paper disabled:cursor-default disabled:opacity-50";

  return (
    <div className="relative">
      <div
        ref={box}
        aria-hidden
        className="map-frame"
        data-gliding={gliding ? "" : undefined}
        // Up and down is for the page until the map is bigger than its frame.
        data-zoomed={zoom > 1.01 ? "" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={(event) => {
          if (dragged.current) {
            event.stopPropagation();
          }
        }}
      >
        <div ref={sheet} className="map-sheet">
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
            <g
              className="map-ring pointer-events-none"
              style={{ transform: `translate(${target.x}px, ${target.y}px)` }}
            >
              <circle r={RING} />
            </g>
          </svg>
          {tag && (
            <span
              className="map-tag pointer-events-none absolute bg-stamp-blue px-3 py-1 text-lg font-bold whitespace-nowrap text-paper"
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
      <div className="absolute top-2 right-2 flex flex-col gap-0.5">
        <button
          type="button"
          aria-label={t("in")}
          disabled={zoom >= MAX_ZOOM}
          onClick={() => move(1.8, MIDDLE, MIDDLE, true)}
          className={zoomButton}
        >
          <Plus aria-hidden />
        </button>
        <button
          type="button"
          aria-label={t("out")}
          disabled={zoom <= smallest}
          onClick={() => move(1 / 1.8, MIDDLE, MIDDLE, true)}
          className={zoomButton}
        >
          <Minus aria-hidden />
        </button>
      </div>
    </div>
  );
}
