import { hasLocale } from "next-intl";
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ca", "es", "en"],
  defaultLocale: "ca",
  pathnames: {
    "/": "/",
    "/pais/[slug]": { ca: "/pais/[slug]", es: "/pais/[slug]", en: "/country/[slug]" },
    "/ruta": { ca: "/ruta", es: "/ruta", en: "/route" },
    "/llista": { ca: "/llista", es: "/lista", en: "/list" },
    "/centres": { ca: "/centres", es: "/centros", en: "/centres" },
    "/fonts": { ca: "/fonts", es: "/fuentes", en: "/sources" },
  },
});

/** Every language in its own words, so its readers find it whatever the page is in. */
export const LANGUAGES: Record<Locale, string> = { ca: "Català", es: "Castellano", en: "English" };

export type Locale = (typeof routing.locales)[number];

/** The language in the address, which the layout has already checked. */
export const toLocale = (value: string): Locale => (hasLocale(routing.locales, value) ? value : routing.defaultLocale);
