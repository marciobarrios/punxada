import { cn } from "@/lib/utils";

type Props = {
  id?: string;
  title: string;
  intro?: string;
  /** Goes under the title: the short answer, before reading anything. */
  stamp?: React.ReactNode;
  /** A loose sheet inside the booklet, for the words of others. */
  loose?: boolean;
  children: React.ReactNode;
};

/** Two facing pages: the title on the left and what it says on the right. */
export function Section({ id, title, intro, stamp, loose, children }: Props) {
  return (
    <section id={id} className={cn("leaf scroll-mt-4 lg:grid lg:grid-cols-5", loose && "bg-paper")}>
      <div className="px-5 pt-8 pb-6 sm:px-10 lg:col-span-2 lg:py-12">
        <div className="lg:sticky lg:top-8">
          <h2 className="type-display text-headline text-balance">{title}</h2>
          {intro && <p className="mt-4 max-w-prose text-lg">{intro}</p>}
          {stamp && <p className="mt-8">{stamp}</p>}
        </div>
      </div>
      <div className="fold min-w-0 px-5 pb-8 sm:px-10 lg:col-span-3 lg:py-12">{children}</div>
    </section>
  );
}
