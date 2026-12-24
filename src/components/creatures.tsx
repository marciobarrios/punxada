import type { Layer } from "@/lib/layers";

/** How each disease reaches you. Drawn in a 600 by 450 box; the anchor is the point that touches the country. */
export const ANCHORS: Record<Layer, [number, number]> = {
  malaria: [92, 330],
  yellowFever: [92, 330],
  dengue: [92, 330],
  rabies: [62, 160],
  hepatitisA: [212, 420],
  typhoid: [96, 360],
};

function Mosquito({ striped }: { striped: boolean }) {
  const legs = [
    "M232 208 L150 120 L70 250",
    "M250 215 L205 330 L120 372",
    "M262 218 L262 345 L205 430",
    "M285 215 L345 330 L330 440",
    "M296 205 L400 300 L430 410",
    "M300 190 L440 130 L545 215",
  ];
  return (
    <>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="9" stroke="var(--ink)">
        {legs.map((leg) => (
          <path key={leg} d={leg} />
        ))}
        <path d="M186 226 L92 330" strokeWidth="7" />
      </g>
      {/* Aedes, the one of dengue and yellow fever, has white bands on its legs. */}
      {striped && (
        <g fill="none" stroke="#fff" strokeWidth="9" strokeDasharray="13 30">
          {legs.map((leg) => (
            <path key={leg} d={leg} />
          ))}
        </g>
      )}
      <path d="M285 170 C340 40 470 -20 590 8 C560 110 430 190 300 200 Z" fill="var(--pop)" />
      <path d="M270 168 C290 60 370 -40 480 -70 C480 30 400 130 290 190 Z" fill="var(--pop)" opacity=".75" />
      <path d="M285 182 C360 175 470 215 560 318 C460 300 350 262 280 226 Z" fill="var(--ink)" />
      <g stroke={striped ? "#fff" : "var(--page)"} strokeWidth="10">
        <path d="M352 188 L334 246" />
        <path d="M400 204 L380 264" />
        <path d="M448 228 L430 282" />
        <path d="M494 258 L480 298" />
      </g>
      <ellipse cx="255" cy="192" rx="52" ry="42" fill="var(--ink)" transform="rotate(-18 255 192)" />
      <circle cx="198" cy="216" r="25" fill="var(--ink)" />
      <circle cx="191" cy="211" r="7" fill={striped ? "#fff" : "var(--page)"} />
    </>
  );
}

function Dog() {
  return (
    <>
      <path
        d="M512 190 C560 170 575 130 560 82"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="24"
        strokeLinecap="round"
      />
      <path
        d="M236 172 L470 160 Q530 162 536 220 L528 290 L556 352 L548 436 L508 436 L510 366 L462 296 L340 296 L322 330 L330 436 L288 436 L274 330 L232 262 Z"
        fill="var(--ink)"
      />
      <path
        d="M262 250 L236 340 L186 384 L212 408 L282 352 Z M440 280 L436 350 L396 436 L440 436 L486 350 Z"
        fill="var(--ink)"
      />
      <path
        d="M300 172 L286 96 L246 22 L218 66 L186 72 L74 104 L62 128 L70 146 L170 156 L104 204 L112 226 L204 224 L250 268 L330 230 Z"
        fill="var(--ink)"
      />
      <path d="M170 156 L104 204 L150 206 L196 176 Z" fill="var(--pop)" />
      <path d="M80 146 L92 172 L102 148 Z M112 150 L122 170 L132 151 Z M112 200 L120 182 L130 192 Z" fill="#fff" />
      <circle cx="196" cy="104" r="9" fill="var(--page)" />
      <path d="M276 150 L312 226" stroke="var(--risk)" strokeWidth="20" />
    </>
  );
}

function Bacterium() {
  const tails = [
    "M196 296 C150 280 160 340 120 320 S110 372 96 360",
    "M236 330 C210 350 240 380 206 392 S200 440 170 430",
    "M300 330 C300 370 330 370 318 408 S350 440 336 462",
    "M380 290 C410 320 400 350 440 352 S450 400 486 392",
    "M430 220 C470 230 480 200 512 222 S550 200 574 220",
    "M330 130 C330 90 360 96 356 56 S390 30 384 0",
    "M240 180 C210 160 214 130 176 128 S160 90 128 96",
  ];
  return (
    <>
      <g fill="none" stroke="var(--ink)" strokeWidth="9" strokeLinecap="round">
        {tails.map((tail) => (
          <path key={tail} d={tail} />
        ))}
      </g>
      <g transform="rotate(-24 320 235)">
        <rect x="170" y="160" width="300" height="150" rx="75" fill="var(--ink)" />
        <rect x="200" y="186" width="150" height="24" rx="12" fill="var(--pop)" />
        <circle cx="386" cy="198" r="12" fill="var(--pop)" />
        <circle cx="262" cy="262" r="14" fill="var(--page)" />
        <circle cx="330" cy="250" r="20" fill="var(--page)" />
        <circle cx="404" cy="262" r="12" fill="var(--page)" />
      </g>
    </>
  );
}

/** A glass of tap water with ice: hepatitis A travels in it. */
function Glass() {
  return (
    <>
      <path d="M318 190 L392 -40 L486 -62" fill="none" stroke="var(--ink)" strokeWidth="20" strokeLinejoin="round" />
      <path d="M168 60 H452 L408 420 H212 Z" fill="var(--ink)" />
      <path d="M194 128 Q252 104 310 128 T426 128 L394 396 H226 Z" fill="var(--pop)" />
      <g fill="#fff" stroke="var(--ink)" strokeWidth="9" strokeLinejoin="round">
        <rect x="222" y="112" width="84" height="84" rx="10" transform="rotate(-14 264 154)" />
        <rect x="318" y="136" width="78" height="78" rx="10" transform="rotate(18 357 175)" />
      </g>
      <g fill="var(--ink)">
        <circle cx="270" cy="262" r="13" />
        <circle cx="336" cy="290" r="19" />
        <circle cx="286" cy="340" r="17" />
        <circle cx="356" cy="356" r="10" />
      </g>
    </>
  );
}

export function Creature({ layer }: { layer: Layer }) {
  if (layer === "rabies") {
    return <Dog />;
  }
  if (layer === "hepatitisA") {
    return <Glass />;
  }
  if (layer === "typhoid") {
    return <Bacterium />;
  }
  return <Mosquito striped={layer !== "malaria"} />;
}
