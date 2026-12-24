import "server-only";
import centresJson from "@/data/centres.json";
import countriesJson from "@/data/index.json";
import metaJson from "@/data/meta.json";
import type { Locale } from "@/i18n/routing";
import type { Centre, Country, CountrySummary } from "./types";

export const countries = countriesJson as Array<CountrySummary>;
export const centres = centresJson as Array<Centre>;
export const meta = metaJson;

const byIso = new Map(countries.map((country) => [country.iso, country]));

export const isCountry = (iso: string) => byIso.has(iso);
/** Only for codes that have gone through isCountry. */
export function summaryOf(iso: string) {
  const country = byIso.get(iso);
  if (country === undefined) {
    throw new Error(`Unknown country: ${iso}`);
  }
  return country;
}

/** Finds the country by its address in this language, or in the other one when the language has just been changed. */
export function findBySlug(slug: string, locale: Locale) {
  return (
    countries.find((country) => country.slug[locale] === slug) ??
    countries.find((country) => country.slug.ca === slug || country.slug.es === slug)
  );
}

export async function countryOf(iso: string) {
  const file = (await import(`@/data/countries/${iso}.json`)) as { default: Country };
  return file.default;
}

/** The outline of the country, or null for the few territories the atlas does not draw. */
export async function outlineOf(iso: string) {
  try {
    const file = (await import(`@/data/outlines/${iso}.json`)) as { default: { d: string } };
    return file.default.d;
  } catch {
    return null;
  }
}

export const byName = (locale: Locale) => (a: CountrySummary, b: CountrySummary) =>
  a.name[locale].localeCompare(b.name[locale], locale);
