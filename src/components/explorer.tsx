"use client";

import { useLocale, useTranslations } from "next-intl";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { ROUTE_NAMES, ROUTES } from "@/lib/layers";
import type { Layer, Level } from "@/lib/layers";
import { cn } from "@/lib/utils";
import { button } from "./button";
import { CountrySearch } from "./country-search";
import type { SearchItem } from "./country-search";
import { REGION_NAMES, WorldMap } from "./world-map";
import type { Region } from "./world-map";

export type MapCountry = SearchItem & {
  levels: Record<Layer, Level>;
  malaria: "everywhere" | "medication" | "bites" | "free" | "none" | "unclear";
  yellowFever: "yes" | "someAreas" | "rarely" | "all" | "no" | "unclear";
  vaccines: number;
};

const LEVELS: Array<Level> = ["high", "mid", "none", "unknown"];

/** One disease for each way of catching them, so the poster does not look like it is only about mosquitoes. */
const TOUR: Array<Layer> = ["malaria", "rabies", "typhoid"];
const TOUR_STEP = 4500;

const REDUCED = "(prefers-reduced-motion: reduce)";
const useReducedMotion = () =>
  useSyncExternalStore(
    (onChange) => {
      const query = matchMedia(REDUCED);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => matchMedia(REDUCED).matches,
    () => true,
  );

/** Goes through the layers on its own until the person touches or types anything. It waits while the poster is out of sight. */
function useTour(onStep: (next: (layer: Layer) => Layer) => void) {
  const [stopped, setStopped] = useState(false);
  const poster = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const playing = !useReducedMotion() && !stopped;

  useEffect(() => {
    if (!playing) {
      return;
    }
    const timer = setInterval(() => {
      const bottom = poster.current?.getBoundingClientRect().bottom ?? 0;
      if (!document.hidden && bottom > innerHeight / 3) {
        onStep((layer) => TOUR[(TOUR.indexOf(layer) + 1) % TOUR.length]);
      }
    }, TOUR_STEP);
    const stop = (event: Event) => {
      // The button stops it by itself.
      if (!(event.target instanceof Node && toggle.current?.contains(event.target))) {
        setStopped(true);
      }
    };
    const events = ["pointerdown", "keydown"] as const;
    for (const name of events) {
      addEventListener(name, stop, { passive: true });
    }
    return () => {
      clearInterval(timer);
      for (const name of events) {
        removeEventListener(name, stop);
      }
    };
  }, [playing, onStep]);

  return { playing, poster, toggle, onToggle: () => setStopped(playing) };
}

export function Explorer({ countries }: { countries: Array<MapCountry> }) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [layer, setLayer] = useState<Layer>("malaria");
  const { playing, poster, toggle, onToggle } = useTour(setLayer);
  const [region, setRegion] = useState<Region>("world");
  const [selected, setSelected] = useState("KE");
  const [picked, setPicked] = useState<MapCountry | null>(null);
  const country = countries.find(({ iso }) => iso === selected) ?? countries[0];
  const href = { pathname: "/pais/[slug]", params: { slug: country.slug } } as const;

  const select = (iso: string) => {
    setSelected(iso);
    setPicked(countries.find((candidate) => candidate.iso === iso) ?? null);
  };

  return (
    <section
      ref={poster}
      data-palette={layer}
      className="poster-height relative flex flex-col overflow-x-clip lg:block"
    >
      <h1
        className={cn(
          "pointer-events-none relative z-10 px-5 font-display tracking-tight sm:px-9",
          // "¿Dónde vas?" is longer: it goes on two lines.
          locale === "es" ? "max-w-min text-title" : "text-poster",
        )}
      >
        {t("home.title")}
      </h1>

      <div className="z-20 mt-6 flex flex-col gap-5 px-5 sm:px-10 lg:absolute lg:top-3 lg:right-10 lg:mt-0 lg:w-96 xl:w-110 lg:px-0">
        <p className="bg-page text-lead font-semibold">{t("home.intro")}</p>
        <form
          className="flex"
          onSubmit={(event) => {
            event.preventDefault();
            router.push(href);
          }}
        >
          <CountrySearch
            items={countries}
            label={t("home.searchLabel")}
            placeholder={t("home.searchPlaceholder")}
            value={picked}
            onPick={(item) => {
              setRegion("world");
              select(item.iso);
            }}
            className="min-w-0 grow"
          />
          <button type="submit" className={cn(button(), "on-ink shrink-0 text-xl")}>
            {t("home.searchGo")}
          </button>
        </form>
      </div>

      <p className="sr-only">{t("home.map")}</p>
      <div className="mt-6 lg:absolute lg:inset-x-0 lg:bottom-0 lg:mt-0">
        <WorldMap
          layer={layer}
          region={region}
          countries={Object.fromEntries(
            countries.map(({ iso, label, levels }) => [iso, { name: label, level: levels[layer] }]),
          )}
          selected={selected}
          onSelect={select}
        />
      </div>

      <div className="z-10 flex items-center px-5 pt-4 sm:px-10 lg:absolute lg:bottom-5 lg:left-1/2 lg:-translate-x-1/2 lg:p-0">
        <button
          ref={toggle}
          type="button"
          onClick={onToggle}
          aria-label={t(playing ? "home.pause" : "home.play")}
          className="grid size-11 shrink-0 cursor-pointer place-items-center bg-ink text-pop motion-reduce:hidden"
        >
          {playing ? <Pause aria-hidden fill="currentColor" /> : <Play aria-hidden fill="currentColor" />}
        </button>
        <fieldset className="hidden gap-x-4 bg-page px-4 xl:flex 2xl:gap-x-5">
          <legend className="sr-only">{t("regions.label")}</legend>
          {REGION_NAMES.map((name) => (
            <label
              key={name}
              className="cursor-pointer py-1 text-base font-bold decoration-4 2xl:text-lg underline-offset-8 hover:underline has-checked:underline has-focus-visible:outline-4 has-focus-visible:outline-ink"
            >
              <input
                type="radio"
                name="region"
                value={name}
                checked={name === region}
                onChange={() => setRegion(name)}
                className="sr-only"
              />
              {t(`regions.${name}`)}
            </label>
          ))}
        </fieldset>
      </div>

      <div className="z-10 flex flex-col gap-4 px-5 py-6 sm:px-10 lg:pointer-events-none lg:absolute lg:bottom-0 lg:left-0 lg:py-10">
        <fieldset className="flex flex-col gap-3 lg:pointer-events-auto">
          <legend className="sr-only">{t("layers.label")}</legend>
          {ROUTE_NAMES.map((route) => (
            <fieldset key={route} className="flex max-w-84 flex-wrap items-start gap-1.5">
              <legend className="mb-1 bg-page pr-2 text-lg leading-snug font-bold">{t(`routes.${route}`)}</legend>
              {ROUTES[route].map((name) => (
                <label
                  key={name}
                  className="cursor-pointer bg-paper px-3 pt-1 pb-1.5 font-display text-2xl leading-tight has-checked:bg-pop has-focus-visible:outline-4 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
                >
                  <input
                    type="radio"
                    name="layer"
                    value={name}
                    checked={name === layer}
                    onChange={() => setLayer(name)}
                    className="sr-only"
                  />
                  {t(`layers.${name}`)}
                </label>
              ))}
            </fieldset>
          ))}
        </fieldset>
        <ul className="flex max-w-72 flex-col self-start bg-page py-2 pr-3 gap-1.5 text-base leading-snug font-semibold">
          {LEVELS.map((level) => {
            const text = t(`levels.${layer}.${level}`);
            return (
              text !== "" && (
                <li key={level} className="flex gap-2">
                  <span className="swatch mt-0.5" data-level={level} />
                  {text}
                </li>
              )
            );
          })}
        </ul>
      </div>

      <div
        aria-live="polite"
        className="z-20 mx-5 mb-8 bg-pop p-6 sm:mx-10 lg:absolute lg:right-10 lg:bottom-0 lg:mx-0 lg:mb-0 lg:w-84 lg:translate-y-1/4"
      >
        <h2 className={cn("font-display", country.label.length > 11 ? "text-4xl" : "text-6xl")}>{country.label}</h2>
        <ul className="mt-3 flex flex-col gap-1 text-lg leading-snug font-semibold">
          <li>{t(`card.malaria.${country.malaria}`)}</li>
          <li>{t(`card.yellowFever.${country.yellowFever}`)}</li>
          <li>{t("card.vaccines", { count: country.vaccines })}</li>
        </ul>
        <Link href={href} className={cn(button(), "on-ink mt-5 w-full")}>
          {country.label.length > 18 ? t("card.openShort") : t("card.open", { country: country.label })}
        </Link>
      </div>
    </section>
  );
}
