"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { ROUTE_NAMES, ROUTES } from "@/lib/layers";
import type { Layer, Level } from "@/lib/layers";
import { REGION_NAMES } from "@/lib/map-view";
import type { MapView } from "@/lib/map-view";
import type { Row } from "@/lib/stamps";
import { cn } from "@/lib/utils";
import { button } from "./button";
import { CountrySearch } from "./country-search";
import type { SearchItem } from "./country-search";
import { Stamp } from "./stamp";
import { StampRows } from "./stamp-rows";
import { WorldMap } from "./world-map";

export type MapCountry = SearchItem & { levels: Record<Layer, Level>; rows: Array<Row> };

const LEVELS: Array<Level> = ["high", "mid", "none", "unknown"];

/** The booklet open on the desk: the map on one page and the chosen country on the other. */
export function Explorer({ countries }: { countries: Array<MapCountry> }) {
  const t = useTranslations();
  const router = useRouter();
  const [layer, setLayer] = useState<Layer>("malaria");
  const [view, setView] = useState<MapView>("world");
  const [selected, setSelected] = useState("KE");
  const [picked, setPicked] = useState<MapCountry | null>(null);
  const country = countries.find(({ iso }) => iso === selected) ?? countries[0];
  const href = { pathname: "/pais/[slug]", params: { slug: country.slug } } as const;

  const select = (iso: string) => {
    setSelected(iso);
    setPicked(countries.find((candidate) => candidate.iso === iso) ?? null);
  };

  return (
    <section className="leaf lg:grid lg:grid-cols-5">
      <div className="flex min-w-0 flex-col gap-6 px-5 py-8 sm:px-10 lg:col-span-3">
        <div>
          <h1 className="type-display text-title">{t("home.title")}</h1>
          <p className="mt-3 max-w-prose text-lead">{t("home.intro")}</p>
        </div>
        <form
          className="flex border-3 border-ink"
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
              setView("world");
              select(item.iso);
            }}
            className="min-w-0 grow"
          />
          <button type="submit" className={cn(button(), "on-ink shrink-0 cursor-pointer text-xl")}>
            {t("home.searchGo")}
          </button>
        </form>

        <p className="sr-only">{t("home.map")}</p>
        <div className="relative -mx-5 sm:mx-0">
          <WorldMap
            view={view}
            onView={setView}
            countries={Object.fromEntries(
              countries.map(({ iso, label, levels }) => [iso, { name: label, level: levels[layer] }]),
            )}
            selected={selected}
            onSelect={select}
          />
          {/* Zoomed in, there would be countries under it. */}
          <p
            aria-hidden
            className={cn(
              "pointer-events-none px-5 pt-2 sm:px-0 xl:absolute xl:bottom-0 xl:left-0",
              view !== "world" && "xl:hidden",
            )}
          >
            <Stamp key={layer} tone="red" index={0} press className="px-7 py-5 text-2xl sm:text-3xl">
              {t(`layers.${layer}`)}
              <span className="mt-1.5 block text-base font-bold">
                {t("home.stamp", { count: countries.filter(({ levels }) => levels[layer] === "high").length })}
              </span>
            </Stamp>
          </p>
        </div>
        <fieldset className="hidden flex-wrap gap-x-5 self-end lg:flex">
          <legend className="sr-only">{t("regions.label")}</legend>
          {REGION_NAMES.map((name) => (
            <label
              key={name}
              className="cursor-pointer py-1 font-bold decoration-3 underline-offset-6 hover:underline has-checked:underline has-focus-visible:outline-4 has-focus-visible:outline-ink"
            >
              <input
                type="radio"
                name="region"
                value={name}
                checked={name === view}
                onChange={() => setView(name)}
                className="sr-only"
              />
              {t(`regions.${name}`)}
            </label>
          ))}
        </fieldset>

        <div>
          <fieldset className="grid border-2 border-ink sm:grid-cols-3">
            <legend className="sr-only">{t("layers.label")}</legend>
            {ROUTE_NAMES.map((route) => (
              <fieldset
                key={route}
                className="border-ink px-4 py-3 not-last:border-b-2 sm:not-last:border-r-2 sm:not-last:border-b-0"
              >
                <legend className="sr-only">{t(`routes.${route}`)}</legend>
                <p aria-hidden className="mb-1">
                  {t(`routes.${route}`)}
                </p>
                {ROUTES[route].map((name) => (
                  <label key={name} className="flex min-h-10 cursor-pointer items-center gap-2.5 text-xl font-bold">
                    <input
                      type="radio"
                      name="layer"
                      value={name}
                      checked={name === layer}
                      onChange={() => setLayer(name)}
                      className="tick"
                    />
                    {t(`layers.${name}`)}
                  </label>
                ))}
              </fieldset>
            ))}
          </fieldset>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1.5">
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
      </div>

      <div className="fold flex flex-col gap-6 border-t-3 border-dashed border-ink/45 px-5 py-8 sm:px-10 lg:col-span-2 lg:border-t-0">
        <h2
          aria-live="polite"
          className={cn("type-display text-balance", country.label.length > 11 ? "text-headline" : "text-title")}
        >
          {country.label}
        </h2>
        {country.rows.length > 0 ? (
          <StampRows key={country.iso} rows={country.rows} label={t("country.facts")} />
        ) : (
          <p className="text-lead">{t("country.noVaccines")}</p>
        )}
        <Link href={href} className={cn(button(), "on-ink self-start")}>
          {country.label.length > 18 ? t("card.openShort") : t("card.open", { country: country.label })}
        </Link>
      </div>
    </section>
  );
}
