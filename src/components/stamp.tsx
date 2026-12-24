import { cn } from "@/lib/utils";

const TONES = { red: "text-stamp-red", blue: "text-stamp-blue", violet: "text-stamp-violet" };
export type Tone = keyof typeof TONES;
const TILTS = ["-rotate-5", "rotate-3", "-rotate-3", "rotate-4", "-rotate-2"];

/** An ink stamp, like the ones of the yellow vaccination booklet. Each one lands a bit crooked. */
export function Stamp({ tone, index, children }: { tone: Tone; index: number; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "stamp inline-block px-5 py-2.5 text-xl leading-none font-extrabold max-sm:whitespace-nowrap print:px-3 print:py-1.5 print:text-base",
        TONES[tone],
        TILTS[index % TILTS.length],
      )}
    >
      {children}
    </span>
  );
}

/** Worn ink: some of it does not reach the paper, and the edges wobble. */
export function StampInk() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id="ink">
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4 3.5" result="holes" />
        <feComposite in="SourceGraphic" in2="holes" operator="in" result="worn" />
        <feTurbulence baseFrequency=".04" numOctaves="2" result="wave" />
        <feDisplacementMap in="worn" in2="wave" scale="2" />
      </filter>
    </svg>
  );
}
