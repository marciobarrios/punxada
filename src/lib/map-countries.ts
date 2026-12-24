import "server-only";
import type { MapCountry } from "@/components/explorer";
import type { SearchItem } from "@/components/country-search";
import type { Locale } from "@/i18n/routing";
import { byName, countries } from "./data";
import { levelOf } from "./layers";
import type { CountrySummary } from "./types";
import { reviewCount } from "./vaccines";

/** The other name is there so that "Kenia" finds Kenya whatever the language of the page. */
export const searchItem = (country: CountrySummary, locale: Locale): SearchItem => ({
  iso: country.iso,
  label: country.name[locale],
  slug: country.slug[locale],
  aliases: country.name[locale === "ca" ? "es" : "ca"],
});

export const searchItems = (locale: Locale) =>
  countries.toSorted(byName(locale)).map((country) => searchItem(country, locale));

/** Only what the poster shows: the rest of the data stays on the server. */
export const mapCountries = (locale: Locale): Array<MapCountry> =>
  countries.toSorted(byName(locale)).map((country) => {
    const { malaria, yellowFever } = country;
    return {
      ...searchItem(country, locale),
      levels: {
        malaria: levelOf(country, "malaria"),
        yellowFever: levelOf(country, "yellowFever"),
        dengue: levelOf(country, "dengue"),
        rabies: levelOf(country, "rabies"),
        hepatitisA: levelOf(country, "hepatitisA"),
        typhoid: levelOf(country, "typhoid"),
      },
      malaria: malaria.level === "medication" && malaria.everywhere ? "everywhere" : malaria.level,
      yellowFever: yellowFever.entry === "all" && yellowFever.advice === "no" ? "all" : yellowFever.advice,
      vaccines: reviewCount(country),
    };
  });
