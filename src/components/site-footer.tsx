import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations();
  return (
    <footer className="on-ink desk grid gap-6 py-10 text-paper lg:grid-cols-2 print:hidden">
      <p className="max-w-prose text-lead">{t("footer.disclaimer")}</p>
      <p className="self-end lg:text-right">
        {t("footer.independent")}{" "}
        <Link href="/fonts" className="text-sheet underline underline-offset-4">
          {t("sources.title")}
        </Link>
      </p>
    </footer>
  );
}
