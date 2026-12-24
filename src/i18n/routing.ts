import { hasLocale } from "next-intl";
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["ca", "es"],
  defaultLocale: "ca",
  pathnames: {
    "/": "/",
    "/pais/[slug]": "/pais/[slug]",
    "/ruta": "/ruta",
    "/llista": { ca: "/llista", es: "/lista" },
    "/centres": { ca: "/centres", es: "/centros" },
    "/fonts": { ca: "/fonts", es: "/fuentes" },
  },
});

export type Locale = (typeof routing.locales)[number];

/** The language in the address, which the layout has already checked. */
export const toLocale = (value: string): Locale => (hasLocale(routing.locales, value) ? value : routing.defaultLocale);
