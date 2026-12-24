"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useOptimistic, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { MAX_STOPS, tripQuery } from "@/lib/trip";
import type { Trip } from "@/lib/trip";
import { CountrySearch } from "./country-search";
import type { SearchItem } from "./country-search";
import { DateField } from "./date-field";

/** Writes the trip in the address of the page, and the server answers with what it needs. */
export function RoutePlanner({ trip: saved, items }: { trip: Trip; items: Array<SearchItem> }) {
  const t = useTranslations("route");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // The controls answer at once and the server follows, so quick changes add up instead of getting lost.
  const [trip, setTrip] = useOptimistic(saved);
  const { stops } = trip;
  const names = new Map(items.map((item) => [item.iso, item.label]));

  const update = (change: Partial<Trip>) =>
    startTransition(() => {
      const next = { ...trip, ...change };
      setTrip(next);
      router.replace({ pathname: "/ruta", query: tripQuery(next) }, { scroll: false });
    });
  const swap = (index: number, other: number) => {
    const next = [...stops];
    [next[index], next[other]] = [next[other], next[index]];
    update({ stops: next });
  };

  return (
    <div className="flex flex-col gap-8" aria-busy={pending}>
      {stops.length === 0 ? (
        <p className="text-lead font-semibold">{t("empty")}</p>
      ) : (
        <ol aria-label={t("stops")} className="border-2 border-ink">
          {stops.map((iso, index) => {
            const country = names.get(iso) ?? iso;
            const actions = [
              { label: t("up", { country }), icon: ArrowUp, run: () => swap(index, index - 1), off: index === 0 },
              {
                label: t("down", { country }),
                icon: ArrowDown,
                run: () => swap(index, index + 1),
                off: index === stops.length - 1,
              },
              {
                label: t("remove", { country }),
                icon: X,
                run: () => update({ stops: stops.filter((stop) => stop !== iso) }),
                off: false,
              },
            ];
            return (
              <li key={iso} className="flex items-stretch border-ink not-last:border-b-2">
                <span className="grid w-14 shrink-0 place-items-center border-r-2 border-ink type-display text-3xl">
                  {index + 1}
                </span>
                <span className="min-w-0 grow self-center px-4 py-3 type-display text-2xl sm:text-4xl">{country}</span>
                {actions.map(({ label, icon: Icon, run, off }) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={label}
                    title={label}
                    disabled={off}
                    onClick={run}
                    className="grid w-11 shrink-0 cursor-pointer place-items-center hover:bg-ink hover:text-sheet disabled:cursor-default disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-ink sm:w-14"
                  >
                    <Icon aria-hidden strokeWidth={3} />
                  </button>
                ))}
              </li>
            );
          })}
        </ol>
      )}
      {stops.length < MAX_STOPS ? (
        <div className="border-3 border-ink">
          <CountrySearch
            key={stops.join()}
            items={items.filter((item) => !stops.includes(item.iso))}
            label={t("add")}
            placeholder={t(stops.length === 0 ? "placeholder" : "add")}
            onPick={(item) => update({ stops: [...stops, item.iso] })}
          />
        </div>
      ) : (
        <p className="text-lg font-bold">{t("full", { max: MAX_STOPS })}</p>
      )}
      <div className="flex flex-wrap items-end gap-x-10 gap-y-6">
        <DateField label={t("date")} value={trip.date ?? ""} onChange={(date) => update({ date: date || null })} />
        <label className="flex min-h-18 cursor-pointer items-center gap-3 text-xl font-bold">
          <input
            type="checkbox"
            checked={trip.long}
            onChange={(event) => update({ long: event.target.checked })}
            className="tick"
          />
          {t("long")}
        </label>
      </div>
    </div>
  );
}
