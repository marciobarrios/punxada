"use client";

import { Combobox } from "@base-ui/react/combobox";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { cn } from "@/lib/utils";

export type SearchItem = { iso: string; label: string; slug: string; aliases: string };

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .toLowerCase();

const matches = (item: SearchItem, query: string) =>
  ` ${fold(`${item.label} ${item.aliases}`)}`.includes(` ${fold(query).trim()}`);

type Props = {
  items: Array<SearchItem>;
  label: string;
  placeholder: string;
  /** Where picking a country adds it to a list, the box empties itself and is ready for the next one. */
  value?: SearchItem | null;
  onPick: (item: SearchItem) => void;
  className?: string;
};

export function CountrySearch({ items, label, placeholder, value, onPick, className }: Props) {
  const t = useTranslations("home");
  const id = useId();
  return (
    <Combobox.Root
      items={items}
      value={value ?? null}
      onValueChange={(item) => item && onPick(item)}
      filter={matches}
      isItemEqualToValue={(item, other) => item.iso === other.iso}
      autoHighlight
    >
      <div className={cn("relative", className)}>
        <label htmlFor={id} className="sr-only">
          {label}
        </label>
        <Combobox.Input
          id={id}
          placeholder={placeholder}
          className="h-16 w-full bg-paper px-5 text-2xl font-bold text-ink placeholder:font-semibold placeholder:text-ink/70"
        />
      </div>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={6} className="z-50">
          <Combobox.Popup className="on-ink max-h-80 w-(--anchor-width) overflow-y-auto overscroll-contain border-6 border-ink bg-ink text-xl font-semibold text-paper">
            <Combobox.Empty>
              <p className="px-4.5 py-4 text-lg">{t("searchEmpty")}</p>
            </Combobox.Empty>
            <Combobox.List>
              {(item: SearchItem) => (
                <Combobox.Item
                  key={item.iso}
                  value={item}
                  className="cursor-pointer px-4.5 py-2.5 outline-none data-highlighted:bg-sheet data-highlighted:text-ink"
                >
                  {item.label}
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
