"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

/** The same page in the other language. A country keeps its address and the server corrects it. */
export function LanguageLink({ children, className }: { children: React.ReactNode; className: string }) {
  const other = useLocale() === "ca" ? "es" : "ca";
  const pathname = usePathname();
  const { slug } = useParams<{ slug?: string }>();
  const query = Object.fromEntries(useSearchParams());
  const href = pathname === "/pais/[slug]" ? { pathname, params: { slug: slug ?? "" }, query } : { pathname, query };
  return (
    <Link href={href} locale={other} lang={other} className={className}>
      {children}
    </Link>
  );
}
