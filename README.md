# Punxada

A guide for travellers from Spain: which vaccines and medication to ask about before going to each country, according to official sources, and which public centre can see you. In Catalan, Spanish and English. _Punxada_ is Catalan for a jab.

It gives directions, not medical advice: it does not replace the visit to an international vaccination centre.

## What it does

- **Map.** Malaria, dengue and yellow fever (from mosquitoes), rabies (from animals), hepatitis A and typhoid (from food and water). Pick a country on the map, in the search box or in the table, which says the same as the map.
- **Country.** Vaccines, malaria, yellow fever and the health notices of the Foreign Ministry. Every claim keeps the official text and its date next to it.
- **Route.** Several countries in order. Some only ask for the yellow fever certificate if you come from a country that has it, so the order matters.
- **List.** One page to print and take to the appointment.
- **Centres.** All the public centres in Spain. The ones in Catalonia were checked one by one against their own websites.
- **When to call.** The Ministry of Health asks to book 4 to 8 weeks before leaving.

It keeps nothing about anyone: no accounts, no cookies of its own, no health questions. A route lives in the address of its page.

## Where the data comes from

| Source                                             | What for                                                              |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| Ministry of Health, advice for travellers (SISAEX) | Vaccines and other diseases. Some texts are more than ten years old   |
| WHO country list 2023, published by the Ministry   | Malaria and yellow fever: risk, border requirement and recommendation |
| Foreign Ministry, travel recommendations           | Notices and health advice, quoted as they are                         |
| Ministry of Health, vaccination centres            | Every centre outside Catalonia                                        |
| Canal Salut and the website of each centre         | The centres in Catalonia, in `data/catalan-centres.json`              |
| WHO malaria data, CDC                              | Only shown apart, to contrast malaria                                 |

Rules the code follows:

- Structured data is translated; official paragraphs are quoted in their language.
- A gap is shown as a gap. When the Ministry of Health leaves out a vaccine that the Foreign Ministry names, the page says so.
- When sources disagree, both are shown and nobody is declared right.

This project is **not commercial**, and the licence of the WHO list does not allow it to be: see [Licence of the data](#licence-of-the-data).

## Updating the data

```sh
pnpm data:download            # only what is missing; needs pdftotext (poppler)
pnpm data:download --refresh  # everything again
pnpm data:build               # writes src/data
pnpm data:map                 # only when a country is added
```

You can name the sources: `pnpm data:download maec`. The Foreign Ministry blocks anything faster than a page every few seconds and the CDC asks for 20 seconds between pages, so a full download takes a couple of hours. Read the difference in git before committing: these pages change shape without notice. The checks in `tests/data.test.ts` compare some countries with what a person read in the documents.

## Stack

Next.js 16 (App Router, React Compiler), React 19, TypeScript, Tailwind CSS 4, Base UI, next-intl. The map is drawn once with d3-geo and served as plain SVG paths. No database: the data is JSON in the repository and every country page is static.

## Getting started

```sh
pnpm install
pnpm dev
```

Then open http://localhost:3000.

## Checks

Types, lint, format and unit tests run on [Bun](https://bun.com) 1.5, which has to be installed; pnpm and Node do the rest.

```sh
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm build && pnpm test:e2e   # browser and accessibility
```

## Licence of the data

- **Malaria and yellow fever** in `src/data` are adapted and translated from the country list of the World Health Organization (2023), published in Spanish by the Ministry of Health. The list is under [CC BY-NC-SA 3.0 IGO](https://creativecommons.org/licenses/by-nc-sa/3.0/igo/), and so is this adaptation: give credit, no commercial use, share under the same licence. WHO did not make this adaptation, does not endorse it and is not responsible for its content or accuracy.
- **Everything else** belongs to the source named in the table above and follows its own terms.

This is an independent project. No public body takes part in it or endorses it.
