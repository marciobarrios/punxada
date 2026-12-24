import { cn } from "@/lib/utils";

type Props = { id?: string; title: string; intro?: string; className?: string; children: React.ReactNode };

/** A band of flat colour with its title on the left and what it says on the right. */
export function Section({ id, title, intro, className, children }: Props) {
  return (
    <section
      id={id}
      className={cn("scroll-mt-4 gap-x-16 gap-y-8 px-5 py-14 sm:px-10 lg:grid lg:grid-cols-3 lg:py-20", className)}
    >
      <div className="mb-8 lg:mb-0">
        <h2 className="font-display text-headline text-balance">{title}</h2>
        {intro && <p className="mt-4 max-w-prose text-lead">{intro}</p>}
      </div>
      <div className="min-w-0 lg:col-span-2">{children}</div>
    </section>
  );
}
