import type { Block } from "@/lib/types";

/** Words of an official source, as they were published, folded under what they are. */
export function OfficialText({
  title,
  lang,
  children,
}: {
  title: string;
  lang: "es" | "en";
  children: React.ReactNode;
}) {
  return (
    <details className="mt-3">
      <summary className="inline-block font-bold underline decoration-2 underline-offset-4">{title}</summary>
      <blockquote lang={lang} className="mt-3 max-w-prose border-l-6 border-risk pl-4">
        {children}
      </blockquote>
    </details>
  );
}

export function Blocks({ blocks }: { blocks: Array<Block> }) {
  return (
    <div lang="es" className="flex max-w-prose flex-col gap-3 text-lg">
      {blocks.map((block, index) => {
        const key = `${index}-${block.text.slice(0, 20)}`;
        if (block.kind === "heading") {
          return (
            <h4 key={key} className="pt-2 font-extrabold">
              {block.text}
            </h4>
          );
        }
        return (
          <p key={key} className={block.kind === "item" ? "border-l-4 border-ink pl-4" : undefined}>
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
