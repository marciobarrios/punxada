import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

export const RAW = path.resolve(import.meta.dirname, "../../data/raw");
export const refresh = process.argv.includes("--refresh");

const headers = { "User-Agent": "Mozilla/5.0 (compatible; travel-health-guide/0.1)" };

/** Runs the tasks with a fixed number of workers, so an official site never gets more than that at once. */
export async function pool<T>(items: T[], workers: number, task: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: workers }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await task(item);
    }),
  );
}

async function request(url: string, init: RequestInit = {}, attempt = 1): Promise<Response> {
  try {
    const response = await fetch(url, {
      ...init,
      headers: { ...headers, ...init.headers },
      signal: AbortSignal.timeout(60_000),
    });
    if (response.status === 429 && attempt < 4) {
      const wait = Number(response.headers.get("retry-after")) || 60;
      console.log(`${new URL(url).host} asks to slow down, waiting ${wait} s`);
      await sleep(wait * 1000);
      return await request(url, init, attempt + 1);
    }
    if (response.status >= 500 && attempt < 4) throw new Error(String(response.status));
    return response;
  } catch (error) {
    if (attempt >= 4) throw error;
    await sleep(2000 * attempt);
    return request(url, init, attempt + 1);
  }
}

/** Downloads a page once. Later runs read it from disk unless --refresh is passed. */
export async function saved(file: string, load: () => Promise<string>) {
  const target = path.join(RAW, file);
  if (!refresh && existsSync(target)) return readFile(target, "utf8");
  const body = await load();
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, body);
  return body;
}

export async function page(url: string) {
  const response = await request(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

/** A browser-like session for the Ministry of Health's form, which keeps its state in a cookie. */
export function session(base: string) {
  const cookies = new Map<string, string>();
  return async (route: string, body?: [string, string][]) => {
    let url = new URL(route, base).href;
    let init: RequestInit = body ? { method: "POST", body: new URLSearchParams(body) } : {};
    for (let hop = 0; hop < 6; hop += 1) {
      const response = await request(url, {
        ...init,
        redirect: "manual",
        headers: { Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; ") },
      });
      for (const cookie of response.headers.getSetCookie()) {
        const [pair = ""] = cookie.split(";");
        cookies.set(pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1));
      }
      const location = response.headers.get("location");
      if (location === null) {
        if (!response.ok) throw new Error(`${response.status} ${url}`);
        return new TextDecoder("windows-1252").decode(await response.arrayBuffer());
      }
      url = new URL(location, url).href;
      init = {};
    }
    throw new Error(`Too many redirects: ${route}`);
  };
}
