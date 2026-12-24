import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StampInk } from "@/components/stamp";
import { routing } from "@/i18n/routing";
import "../globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-bricolage" });

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: { default: t("title"), template: `%s | ${t("name")}` },
    description: t("description"),
    // The name and the address are not decided yet, so search engines stay out.
    robots: { index: false },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const t = await getTranslations("nav");
  return (
    <html lang={locale} className={bricolage.variable}>
      <body className="flex flex-col font-sans antialiased">
        <NextIntlClientProvider>
          <a
            href="#main"
            className="absolute top-2 left-2 z-50 -translate-y-24 bg-ink px-4 py-2 text-sheet focus:translate-y-0"
          >
            {t("skip")}
          </a>
          <StampInk />
          <SiteHeader />
          <main id="main" className="desk flex grow flex-col gap-2 overflow-x-clip pb-4">
            {children}
          </main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
