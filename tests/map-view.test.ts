import { expect, test } from "vitest";
import map from "@/data/map.json";
import { cameraOf, FULL, HEIGHT, minZoom, moveCamera, WIDTH } from "@/lib/map-view";

const phone = { width: 693, height: 707 };
const kenya = { x: 905, y: 400 };

test("knows the size of the drawing", () => {
  expect([map.width, map.height]).toEqual([WIDTH, HEIGHT]);
});

test("shows the whole world when it fits, and the chosen country when it does not", () => {
  expect(cameraOf("world", FULL, kenya)).toEqual({ zoom: 1, left: 0, top: 0 });
  const { left } = cameraOf("world", phone, kenya);
  expect(kenya.x + left).toBe(WIDTH / 2);
});

test("keeps what is under the fingers in its place", () => {
  const start = cameraOf("africa", FULL, kenya);
  const from = { x: 800, y: 350 };
  const to = { x: 820, y: 340 };
  const end = moveCamera(start, FULL, 1.5, from, to);
  expect((to.x - end.left) / end.zoom).toBeCloseTo((from.x - start.left) / start.zoom);
  expect((to.y - end.top) / end.zoom).toBeCloseTo((from.y - start.top) / start.zoom);
});

test("does not lose the map outside the frame", () => {
  const start = cameraOf("world", phone, kenya);
  const pulled = moveCamera(start, phone, 1, { x: 0, y: 0 }, { x: 9999, y: 0 });
  expect(pulled.left).toBe((WIDTH - phone.width) / 2);
  const whole = moveCamera(start, phone, 0.01, kenya);
  expect(whole.zoom).toBe(minZoom(phone));
  expect(whole.left).toBeCloseTo((WIDTH - phone.width) / 2);
  expect(moveCamera(start, phone, 1000, kenya).zoom).toBe(14);
});
