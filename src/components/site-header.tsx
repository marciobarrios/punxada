import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { Link } from "@/i18n/navigation";
import { LanguageLink } from "./language-link";

export function SiteHeader() {
  const t = useTranslations();
  const link = "underline-offset-4 decoration-3 hover:underline";
  return (
    <header className="on-ink desk flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 py-5 text-lg font-bold text-paper print:hidden">
      <Link href="/" className="type-display text-3xl text-sheet">
        {t("meta.name")}
      </Link>
      <nav aria-label={t("nav.label")} className="flex flex-wrap gap-x-6 gap-y-1 sm:gap-x-8">
        <Link href="/ruta" className={link}>
          {t("nav.route")}
        </Link>
        <Link href="/centres" className={link}>
          {t("nav.centres")}
        </Link>
        <Link href="/fonts" className={link}>
          {t("nav.sources")}
        </Link>
        <Suspense>
          <LanguageLink className={link}>{t("nav.language")}</LanguageLink>
        </Suspense>
      </nav>
    </header>
  );
}
