import { useTranslations } from "next-intl";
import { stampKey, titleKey, toneOf } from "@/lib/stamps";
import type { Row } from "@/lib/stamps";
import { Stamp } from "./stamp";

type Props = { rows: Array<Row>; label: string; href?: (row: Row) => string; children?: (row: Row) => React.ReactNode };

/** The page of a country in the booklet: a box for each disease and its stamp. */
export function StampRows({ rows, label, href, children }: Props) {
  const t = useTranslations();
  return (
    <ul aria-label={label} className="border-2 border-ink">
      {rows.map((row, index) => (
        <li key={`${row.id}-${row.stamp}`} className="flex border-ink not-last:border-b-2">
          <div className="min-w-0 grow self-center px-3 py-2.5 sm:px-4">
            <p className="text-lg leading-tight sm:text-xl font-bold">
              {href ? (
                <a href={href(row)} className="decoration-2 underline-offset-4 hover:underline">
                  {t(titleKey(row))}
                </a>
              ) : (
                t(titleKey(row))
              )}
            </p>
            {children?.(row)}
          </div>
          <p className="flex w-40 shrink-0 items-center border-l-2 border-ink px-2 py-1.5 sm:w-44">
            <Stamp tone={toneOf(row)} index={index} size="sm" press>
              {t(stampKey(row))}
            </Stamp>
          </p>
        </li>
      ))}
    </ul>
  );
}
