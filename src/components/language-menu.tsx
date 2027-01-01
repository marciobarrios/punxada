"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronDown, Globe } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LANGUAGES, routing } from "@/i18n/routing";

export function LanguageMenu() {
  const t = useTranslations("nav");
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={t("language")}
        title={t("language")}
        className="group -my-2 -mr-2 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1 self-center p-2 hover:text-sheet data-popup-open:text-sheet"
      >
        <Globe aria-hidden className="size-6" />
        <ChevronDown
          aria-hidden
          strokeWidth={3}
          className="size-4 transition-transform group-data-popup-open:rotate-180"
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} collisionPadding={12} className="z-50">
          <Menu.Popup className="on-ink min-w-48 bg-ink p-1.5 text-lg font-semibold text-paper outline-none">
            <Languages />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/**
 * The same page in every language. A country keeps its address and the server corrects it.
 * Only drawn with the menu open, so reading the query does not keep the header out of the static pages.
 */
function Languages() {
  const current = useLocale();
  const pathname = usePathname();
  const { slug } = useParams<{ slug?: string }>();
  const query = Object.fromEntries(useSearchParams());
  const href = pathname === "/pais/[slug]" ? { pathname, params: { slug: slug ?? "" }, query } : { pathname, query };
  return routing.locales.map((locale) => (
    <Menu.LinkItem
      key={locale}
      closeOnClick
      render={<Link href={href} locale={locale} />}
      lang={locale}
      aria-current={locale === current ? "true" : undefined}
      className="flex min-h-11 items-center justify-between gap-6 px-3.5 py-2 outline-none data-highlighted:bg-sheet data-highlighted:text-ink"
    >
      {LANGUAGES[locale]}
      {locale === current && <Check aria-hidden strokeWidth={3} className="size-5" />}
    </Menu.LinkItem>
  ));
}
