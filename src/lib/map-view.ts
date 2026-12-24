/** The size of the drawing in src/data/map.json. */
export const WIDTH = 1600;
export const HEIGHT = 707;
export const MAX_ZOOM = 14;

/** Each region as x, y, width and height in the drawing. */
export const REGIONS = {
  world: [0, 0, WIDTH, HEIGHT],
  africa: [600, 205, 420, 450],
  americas: [180, 60, 460, 640],
  caribbean: [320, 245, 160, 120],
  asia: [880, 110, 520, 370],
  europe: [650, 50, 270, 185],
  oceania: [1190, 390, 410, 300],
} as const;
export type Region = keyof typeof REGIONS;
export const REGION_NAMES = ["world", "africa", "americas", "caribbean", "asia", "europe", "oceania"] as const;

export type Point = { x: number; y: number };
/** Where the drawing is: its scale and its top left corner. */
export type Camera = { zoom: number; left: number; top: number };
/** The part of the drawing that fits on the screen, always around its middle. On a phone it is not all of it. */
export type Frame = { width: number; height: number };
/** A region from the list, or wherever the reader has moved the map to. */
export type MapView = Region | (Camera & { glide: boolean });

export const FULL: Frame = { width: WIDTH, height: HEIGHT };

/** The zoom that shows the whole world: less than 1 when the frame cuts the drawing. */
export const minZoom = ({ width, height }: Frame) => Math.min(width / WIDTH, height / HEIGHT);

/** Keeps the map covering the frame, or in the middle when it is smaller. */
function clampSide(start: number, size: number, full: number, visible: number) {
  if (size <= visible) {
    return (full - size) / 2;
  }
  const from = (full - visible) / 2;
  return Math.min(from, Math.max(from + visible - size, start));
}

function clamp({ zoom, left, top }: Camera, frame: Frame): Camera {
  return {
    zoom,
    left: clampSide(left, WIDTH * zoom, WIDTH, frame.width),
    top: clampSide(top, HEIGHT * zoom, HEIGHT, frame.height),
  };
}

/** The world is shown as big as it fits, around the chosen country when there is no room for all of it. */
export function cameraOf(view: MapView, frame: Frame, chosen: Point): Camera {
  if (typeof view !== "string") {
    return clamp(view, frame);
  }
  if (view === "world") {
    return clamp({ zoom: 1, left: WIDTH / 2 - chosen.x, top: HEIGHT / 2 - chosen.y }, frame);
  }
  const [x, y, w, h] = REGIONS[view];
  const zoom = Math.min(frame.width / w, frame.height / h);
  return clamp({ zoom, left: WIDTH / 2 - (x + w / 2) * zoom, top: HEIGHT / 2 - (y + h / 2) * zoom }, frame);
}

/** Zooms by a factor and takes what was at one point of the screen to another one. */
export function moveCamera(camera: Camera, frame: Frame, factor: number, from: Point, to: Point = from): Camera {
  const zoom = Math.min(MAX_ZOOM, Math.max(minZoom(frame), camera.zoom * factor));
  const scale = zoom / camera.zoom;
  return clamp({ zoom, left: to.x - (from.x - camera.left) * scale, top: to.y - (from.y - camera.top) * scale }, frame);
}
