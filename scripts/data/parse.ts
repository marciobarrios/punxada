import type { Block, CdcMalaria, Malaria, Mention, YellowFever } from "../../src/lib/types.ts";

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  aacute: "á",
  eacute: "é",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  ntilde: "ñ",
  uuml: "ü",
  Aacute: "Á",
  Eacute: "É",
  Iacute: "Í",
  Oacute: "Ó",
  Uacute: "Ú",
  Ntilde: "Ñ",
  ccedil: "ç",
  ordm: "º",
  ordf: "ª",
  deg: "°",
};

export function decode(html: string) {
  return html.replaceAll(/&(#x?[\da-f]+|[a-z]+);/gi, (whole, name: string) => {
    if (name.startsWith("#x")) return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
    if (name.startsWith("#")) return String.fromCodePoint(Number(name.slice(1)));
    return ENTITIES[name] ?? whole;
  });
}

export const text = (html: string) =>
  decode(html.replaceAll(/<[^>]+>/g, " "))
    .replaceAll(/[\u200b\u200e\ufeff\u00ad]/g, "")
    .replaceAll(/\s+/g, " ")
    .trim();

const same = (a: Block, b: Block | undefined) => a.kind === b?.kind && a.text === b.text;

/** Turns the page's rich text into plain headings, paragraphs and list items. No markup of theirs is ever rendered. */
export function blocks(html: string): Block[] {
  const marked = html
    .replaceAll(/<(script|style|table)[\s\S]*?<\/\1>/gi, " ")
    .replaceAll(/<img[^>]*>/gi, "")
    .replaceAll(/<li[^>]*>/gi, "\n\u0001")
    .replaceAll(/<h[1-6][^>]*>/gi, "\n\u0002")
    .replaceAll(/<(?:strong|b)(?:\s[^>]*)?>/gi, "\u0003")
    .replaceAll(/<\/(?:strong|b)>/gi, "\u0004")
    .replaceAll(/<br\s*\/?>|<\/?(?:p|div|ul|ol|li|h[1-6])[^>]*>/gi, "\n");
  const result: Block[] = [];
  for (const line of marked.replaceAll(/<[^>]+>/g, "").split("\n")) {
    const raw = decode(line)
      .replaceAll(/[\u200b\u200e\ufeff\u00ad]/g, "")
      .replaceAll(/\s+/g, " ")
      .trim();
    const plain = raw
      .replaceAll(/[\u0001-\u0004]/g, "")
      .replaceAll(/\s+/g, " ")
      .replaceAll(/ ([.,;:])/g, "$1")
      .trim();
    if (!/[\p{L}\d]/u.test(plain)) continue;
    const outsideBold = raw.replaceAll(/\u0003[^\u0004]*\u0004/g, "").replaceAll(/[\u0001-\u0004]/g, "");
    const shouting = plain === plain.toUpperCase() && plain.length < 160;
    const heading = raw.includes("\u0002") || shouting || (plain.length < 90 && !/[\p{L}\d]/u.test(outsideBold));
    const block: Block = { kind: heading ? "heading" : raw.includes("\u0001") ? "item" : "text", text: plain };
    if (!same(block, result.at(-1))) result.push(block);
  }
  while (result.at(-1)?.kind === "heading" && result.length > 1) result.pop();
  return result;
}

const MONTHS = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");

export function maecUpdated(html: string) {
  const match = /ltima actualizaci[^<]*?(\d{1,2}) de (\p{L}+) de (\d{4})/u.exec(decode(html));
  const month = MONTHS.indexOf(match?.[2]?.toLowerCase() ?? "") + 1;
  if (!match || month === 0) return null;
  return `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
}

export function maecSection(html: string, title: string) {
  const parts = html.split(/<h3 class=["']?accordion__main["']?>/);
  const part = parts.find((candidate) => fold(text(candidate.slice(0, 200))).startsWith(fold(title)));
  if (part === undefined) return [];
  return blocks(part.slice(part.indexOf("</h3>") + 5).split(/<footer|<!--\s*end/i)[0]);
}

const fold = (value: string) =>
  value
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** The Foreign Ministry says so in its first lines when a country has no specific restrictions. */
export function hasNotice(notes: Block[]) {
  return !fold(
    notes
      .slice(0, 3)
      .map((block) => block.text)
      .join(" "),
  ).includes("no hay restricciones especificas");
}

const YEAR = /\((?:prior to )?(\d{4})\)/;

export type ListEntry = { heading: string; yellowFever: YellowFever; malaria: Malaria; other: string | null };

/** Reads the WHO country list the Ministry of Health publishes as a PDF. */
export function parseCountryList(source: string, atRisk: (heading: string) => boolean): ListEntry[] {
  const body = source.slice(source.indexOf("Country List 23, 24"), source.lastIndexOf("==="));
  const lines = body
    .split("\n")
    .map((line) => line.replaceAll("\f", "").trim())
    // Page numbers and footnotes land in the middle of the entries.
    .filter(
      (line) =>
        !/^\d{1,2}$/.test(line) && !/^\d{2} \p{Lu}/u.test(line) && !/^https?:|accessed \d+ \w+ 20\d\d\)/.test(line),
    );
  const starts = lines.flatMap((line, index) => (/^Yellow fever\s*\(/.test(line) ? [index] : []));
  return starts.map((start, position) => {
    let headingAt = start - 1;
    while (lines[headingAt] === "" || lines[headingAt].startsWith("(")) headingAt -= 1;
    const heading = lines.slice(headingAt, start).join(" ").trim();
    const next = starts[position + 1] ?? lines.length;
    const entry = lines.slice(start, next);
    // The next entry's heading is the last line with text before it starts.
    if (position + 1 < starts.length) {
      while (entry.at(-1) === "" || entry.at(-1)!.startsWith("(")) entry.pop();
      entry.pop();
    }
    const cut = (from: RegExp, to: RegExp[]) => {
      const first = entry.findIndex((line) => from.test(line));
      if (first === -1) return null;
      const last = entry.findIndex((line, index) => index > first && to.some((pattern) => pattern.test(line)));
      const chosen = entry.slice(first + 1, last === -1 ? undefined : last);
      const stop = chosen.findIndex((line) => /^\p{Lu}[\p{Lu} ()’'-]+ see \p{Lu}/u.test(line));
      return {
        title: entry[first],
        body: chosen
          .slice(0, stop === -1 ? undefined : stop)
          .join(" ")
          .replaceAll(/\s+/g, " ")
          .trim(),
      };
    };
    const yellow = cut(/^Yellow fever/, [/^Malaria\b(?! risk)/, /^Other country requirement/])!;
    const malaria = cut(/^Malaria\s*(\(|$)/, [/^Other country requirement/]);
    const other = cut(/^Other country requirement/, [/^Malaria\s*\(/]);
    return {
      heading,
      yellowFever: yellowFever(yellow.title, yellow.body, atRisk(heading)),
      malaria: malariaRisk(malaria?.title ?? "", malaria?.body ?? ""),
      other: other?.body ?? null,
    };
  });
}

export function yellowFever(title: string, body: string, atRisk: boolean): YellowFever {
  const [requirement = "", advice = ""] = body.split(/W?HO vaccination recommendation:/);
  const age = /age(?:d| of) (\d+)\s+(month|year)/.exec(requirement);
  const transit = /transited[^.]*?more than (\d+) hours/.exec(requirement);
  const entry = /arrives within \d+ days of departure from an area with risk/.test(requirement)
    ? "fromRisk"
    : /required for (all )?travellers/.test(requirement)
      ? /arriving from/.test(requirement)
        ? "fromRisk"
        : "all"
      : /entry: no\b/.test(requirement)
        ? "none"
        : "unclear";
  const answer = advice.trim().toLowerCase();
  return {
    entry,
    ageMonths: age ? Number(age[1]) * (age[2] === "year" ? 12 : 1) : null,
    transitHours: transit ? Number(transit[1]) : /transited/.test(requirement) ? 0 : null,
    advice: answer.startsWith("yes")
      ? /not recommended/.test(answer)
        ? "someAreas"
        : "yes"
      : answer.startsWith("in general, no")
        ? "rarely"
        : answer.startsWith("no")
          ? "no"
          : "unclear",
    atRisk,
    year: Number(YEAR.exec(title)?.[1]) || null,
    before: /prior to/.test(title),
    quote: body,
  };
}

export function malariaRisk(title: string, body: string): Malaria {
  const base = {
    year: Number((YEAR.exec(title) ?? YEAR.exec(body.slice(0, 20)))?.[1]) || null,
    before: /prior to/.test(title),
    quote: body.replace(/^\(\d{4}\)\s*/, "") || null,
  };
  if (body === "") return { ...base, level: "none", types: [], everywhere: false };
  const advice = body.split(/recommended prevention/i)[1] ?? "";
  const types = [
    ...new Set([...advice.matchAll(/(?<![A-Za-z])([ABC])(?![A-Za-z])/g)].map((match) => match[1] as "A" | "B" | "C")),
  ].sort();
  const level = types.some((type) => type !== "A")
    ? "medication"
    : types.length > 0
      ? "bites"
      : /certified malaria-free/.test(body)
        ? "free"
        : /recommended prevention[^:]*: none/i.test(body) || /no (?:indigenous|local)/i.test(body)
          ? "none"
          : "unclear";
  return { ...base, level, types, everywhere: /exists throughout the year in the entire country\./.test(body) };
}

/** Countries with yellow fever: the ones with "Yes" in the first column, right after the name. */
export function parseAnnex(source: string) {
  return [...source.matchAll(/^\s*(\p{Lu}\S*(?: \S+)*)\s{2,}Yes(?=\d|\s)/gmu)].map((match) =>
    match[1].replace(/ \((?:Misiones).*$/, ""),
  );
}

export function parseCdcMalaria(html: string): Omit<CdcMalaria, "url"> | null {
  const cell = />Malaria<\/a>\s*<\/td>\s*<td class="clinician-recomendations">([\s\S]*?)<\/td>/.exec(html)?.[1];
  if (cell === undefined) return null;
  const list = (title: string) => {
    const part = new RegExp(`<strong>${title}[\\s\\S]*?<ul[^>]*>([\\s\\S]*?)</ul>`).exec(cell)?.[1] ?? "";
    return [...part.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((match) =>
      text(match[1].replaceAll(/<sup>[\s\S]*?<\/sup>/g, "")),
    );
  };
  const updated = /Updated ([A-Z][a-z]+ \d{1,2}, \d{4})/.exec(text(cell))?.[1];
  const prophylaxis = list("Recommended chemoprophylaxis");
  return {
    areas: list("Transmission areas"),
    prophylaxis,
    medication: prophylaxis.some((line) =>
      /proguanil|doxycycline|mefloquine|tafenoquine|chloroquine|primaquine/i.test(line),
    ),
    updated: updated ? new Date(`${updated} UTC`).toISOString().slice(0, 10) : null,
  };
}

const MENTIONS: [Mention, RegExp][] = [
  ["hepatitisA", /hepatitis(?: tipo)? ["“']?A\b/i],
  ["hepatitisB", /hepatitis[^.;]{0,14}\bB\b/],
  ["typhoid", /tifoid|\btifus\b/i],
  ["polio", /\bpolio/i],
  ["meningitis", /mening/i],
  ["cholera", /\bc[oó]lera\b/i],
  ["rabies", /\brabia\b|antirr[aá]bica/i],
  ["japaneseEncephalitis", /encefalitis (?:B )?japonesa/i],
  ["tickEncephalitis", /encefalitis[^.]{0,40}garrapata/i],
  ["flu", /\b(?:anti)?gripal\b|\bgripe\b(?! aviar)/i],
];

/** Vaccines the Foreign Ministry names when it talks about vaccines, and dengue anywhere in its health advice. */
export function mentionsOf(blocks: Block[]): Mention[] {
  const about: string[] = [];
  let heading = "";
  for (const block of blocks) {
    if (block.kind === "heading") heading = block.text;
    else if (/vacun/i.test(heading)) about.push(block.text);
    else about.push(...block.text.split(/(?<=[.;])\s+/).filter((sentence) => /vacun|inmuniz/i.test(sentence)));
  }
  const vaccines = MENTIONS.filter(([, pattern]) => about.some((sentence) => pattern.test(sentence))).map(([id]) => id);
  return blocks.some((block) => /\bdengue\b/i.test(block.text)) ? [...vaccines, "dengue"] : vaccines;
}
