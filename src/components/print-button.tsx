"use client";

import { button } from "./button";

export function PrintButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={button({ tone: "sheet", className: "cursor-pointer" })}
    >
      {children}
    </button>
  );
}
