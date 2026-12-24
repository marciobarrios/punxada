import type { Tone } from "@/lib/stamps";
import { cn } from "@/lib/utils";

const TONES = { red: "text-stamp-red", blue: "text-stamp-blue", violet: "text-stamp-violet" };
const TILTS = ["-rotate-5", "rotate-3", "-rotate-3", "rotate-4", "-rotate-2"];
const SIZES = {
  sm: "px-3 py-2 text-base",
  md: "px-5 py-2.5 text-xl max-sm:whitespace-nowrap print:px-3 print:py-1.5 print:text-base",
  lg: "px-7 py-5 text-3xl sm:text-4xl",
};

type Props = {
  tone: Tone;
  /** Its place among the others: each one lands a bit crooked, and after the one before. */
  index: number;
  size?: keyof typeof SIZES;
  /** Comes down on the paper when it appears. */
  press?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** An ink stamp, like the ones of the yellow vaccination booklet. */
export function Stamp({ tone, index, size = "md", press, className, children }: Props) {
  return (
    <span
      className={cn(
        "stamp inline-block leading-none font-extrabold",
        SIZES[size],
        TONES[tone],
        TILTS[index % TILTS.length],
        press && "animate-press",
        className,
      )}
      style={press ? { animationDelay: `${index * 45}ms` } : undefined}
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
