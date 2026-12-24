import type { CountrySummary } from "./types";

const DAY = 86_400_000;
export const MAX_STOPS = 12;

const parse = (date: string) => Date.parse(`${date}T00:00:00Z`);
const shift = (date: string, days: number) => new Date(parse(date) + days * DAY).toISOString().slice(0, 10);

export const isDate = (value: string | undefined): value is string =>
  value !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parse(value)) && shift(value, 0) === value;

/** Today where the trip starts, whatever the clock of the server says. */
export const today = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(now);

export type Appointment = {
  state: "early" | "now" | "late" | "past";
  /** Days left until departure. */
  days: number;
  from: string;
  to: string;
};

/** The Ministry of Health asks to book the appointment in the 4 to 8 weeks before the trip. */
export function appointment(now: string, departure: string): Appointment {
  const days = Math.round((parse(departure) - parse(now)) / DAY);
  const state = days < 0 ? "past" : days < 28 ? "late" : days <= 56 ? "now" : "early";
  return { state, days, from: shift(departure, -56), to: shift(departure, -28) };
}

export type Trip = { stops: Array<string>; date: string | null; long: boolean };
type Params = Record<string, string | Array<string> | undefined>;

/** Reads a trip from the address of the page, the only place where it is kept. */
export function readTrip(params: Params, known: (iso: string) => boolean): Trip {
  const first = (key: string) => [params[key]].flat()[0];
  const stops = (first("p") ?? "").toUpperCase().split(",").filter(known);
  const date = first("d");
  return {
    stops: [...new Set(stops)].slice(0, MAX_STOPS),
    date: isDate(date) ? date : null,
    long: first("l") === "1",
  };
}

export function tripQuery({ stops, date, long }: Trip) {
  return {
    ...(stops.length > 0 && { p: stops.join(",") }),
    ...(date !== null && { d: date }),
    ...(long && { l: "1" }),
  };
}

export type YellowFeverCheck = {
  iso: string;
  /** all: asked of everyone. after: asked because of an earlier stop. none: not asked with this order. */
  certificate: "all" | "after" | "none" | "unclear";
  /** Earlier stops with yellow fever, which are the reason. */
  because: Array<string>;
  /** Visiting this country before those stops would avoid it. */
  avoidable: boolean;
};

type Stop = Pick<CountrySummary, "iso" | "yellowFever">;

/** Who asks for the yellow fever certificate depends on the countries visited before, so the order matters. */
export function yellowFeverChecks(stops: Array<Stop>): Array<YellowFeverCheck> {
  return stops.map(({ iso, yellowFever }, index) => {
    const because = stops
      .slice(0, index)
      .filter((stop) => stop.yellowFever.atRisk)
      .map((stop) => stop.iso);
    if (yellowFever.entry === "all") {
      return { iso, certificate: "all", because: [], avoidable: false };
    }
    if (yellowFever.entry === "unclear") {
      return { iso, certificate: "unclear", because, avoidable: false };
    }
    if (yellowFever.entry === "none" || because.length === 0) {
      return { iso, certificate: "none", because: [], avoidable: false };
    }
    return { iso, certificate: "after", because, avoidable: !yellowFever.atRisk };
  });
}
