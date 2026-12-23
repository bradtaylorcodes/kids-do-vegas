/**
 * `pnpm compare:translations`: translates the sample Resources and some library-style Events
 * with two models, and writes them side by side for a Spanish reader to judge (#61).
 *
 *   ANTHROPIC_API_KEY=... pnpm compare:translations
 *
 * Run by hand, never in CI: it calls the paid Anthropic API. It needs no database. It writes
 * the file only once every translation has succeeded, replacing the last run's.
 */
import 'dotenv/config'
import { writeFile } from 'node:fs/promises'

import { dateInLasVegas } from '../fields/lasVegasTime'
import { translatableFields } from '../jobs/translateListing'
import { sampleResources } from '../seed/sample'
import { translatorFor, type ListingText, type Translator } from '../translation/translator'
import { libraryEventText } from './libraryEventText'

const outputPath = 'docs/research/translation-model-comparison.md'

/** Shown as versions A and B, and only named at the end, so the names don't sway the reader. */
const models = { A: 'claude-haiku-5-5', B: 'claude-sonnet-5-5' }

const fieldLabels: Record<(typeof translatableFields.listings)[number], string> = {
  title: 'Title',
  description: 'Description',
  priceNote: 'Price',
  schedule: 'Schedule',
  hours: 'Hours',
}

type Comparison = { english: ListingText; a: ListingText; b: ListingText }

/** A sample Resource's English text, as automatic translation would send it. */
const resourceText = (resource: (typeof sampleResources)[number]): ListingText =>
  Object.fromEntries(
    translatableFields.listings.flatMap((name) => {
      const english = resource[name]?.en
      return english ? [[name, english]] : []
    }),
  )

const cell = (text: string | undefined): string =>
  text?.trim()
    ? text
        .trim()
        .replace(/[\\|<>*_`$]/g, '\\$&')
        .replace(/\s*\n\s*/g, '<br>')
    : '_(left blank)_'

const section = ({ english, a, b }: Comparison, number: number): string => {
  const fields = translatableFields.listings.filter((name) => name in english)
  const row = (...cells: string[]) => `| ${cells.join(' | ')} |`
  const heading = `### ${number}. ${english.title}`

  if (fields.every((name) => a[name] === b[name])) {
    return [
      heading,
      '',
      'Both versions are the same. / Las dos versiones son iguales.',
      '',
      row('', 'English', 'Versions A and B'),
      row('---', '---', '---'),
      ...fields.map((name) => row(`**${fieldLabels[name]}**`, cell(english[name]), cell(a[name]))),
    ].join('\n')
  }
  return [
    heading,
    '',
    row('', 'English', 'Version A', 'Version B'),
    row('---', '---', '---', '---'),
    ...fields.map((name) =>
      row(`**${fieldLabels[name]}**`, cell(english[name]), cell(a[name]), cell(b[name])),
    ),
  ].join('\n')
}

const document = (
  resources: Comparison[],
  events: Comparison[],
): string => `# Which Spanish is better?

Kids Do Vegas is a website that helps families in Las Vegas find things to do and places to get help. A computer translates it from English into Spanish, and nobody checks the Spanish before it goes on the site. We're choosing between two translators, **Version A** and **Version B**, and would like your opinion.

**What to do**

1. For each numbered item below, read the English, then the two Spanish versions.
2. Note which is better, A or B, or that they're about the same. For example: "3: A. 4: same. 5: B, because A sounds stiff."
3. At the end, say which one you'd choose for the whole site.

**What to look for**

- Is anything wrong, missing or added? This matters most, especially for prices, times, ages, and what to bring.
- Does it sound natural and friendly to a Spanish-speaking family in Las Vegas?
- Names of places and organizations should stay in English.

Which translator is which is at the very bottom. Please choose before you look.

---

**En español**

Kids Do Vegas es un sitio web que ayuda a las familias de Las Vegas a encontrar actividades y lugares donde recibir ayuda. Una computadora lo traduce del inglés al español, y nadie revisa el español antes de publicarlo. Queremos elegir entre dos traductores, la **versión A** (Version A) y la **versión B** (Version B), y nos gustaría saber su opinión.

1. En cada número, lea el inglés y luego las dos versiones en español.
2. Anote cuál es mejor, A o B, o si son más o menos iguales. Por ejemplo: "3: A. 4: iguales. 5: B, porque A suena rara".
3. Al final, díganos cuál elegiría para todo el sitio.

Fíjese sobre todo en si hay algo incorrecto, si falta algo o si se agregó algo, en especial en precios, horarios, edades y lo que hay que llevar. También importa que suene natural y amable para una familia hispanohablante de Las Vegas. Los nombres de lugares y organizaciones deben quedarse en inglés.

Al final de la página se dice cuál traductor es cuál. Por favor, elija antes de mirar.

---

## Places and services / Lugares y servicios

${resources.map((resource, index) => section(resource, index + 1)).join('\n\n')}

## Library events / Eventos de la biblioteca

These events are made up, but written the way library calendars write them. / Estos eventos son inventados, pero están escritos como los de un calendario de biblioteca.

${events.map((event, index) => section(event, resources.length + index + 1)).join('\n\n')}

---

## Your choice / Su elección

For the whole site, would you choose Version A or Version B, or is there no real difference? Did either one make a mistake that could confuse a family?

Para todo el sitio, ¿elegiría la versión A o la versión B, o no hay mucha diferencia? ¿Alguna cometió un error que podría confundir a una familia?

<details>
<summary>Which is which? Open after choosing. / ¿Cuál es cuál? Abra esto después de elegir.</summary>

- Version A: \`${models.A}\`
- Version B: \`${models.B}\`

Generated ${dateInLasVegas(new Date())} by \`pnpm compare:translations\`. Every translation is shown exactly as the model returned it, from one request per item.

</details>
`

const fail = (message: string): never => {
  console.error(message)
  process.exit(1)
}

if (process.env.CI) fail('Refusing to run in CI: this calls the paid Anthropic API.')
const apiKey = process.env.ANTHROPIC_API_KEY || fail('Set ANTHROPIC_API_KEY.')

// Built from these settings alone, so FAKE_TRANSLATOR and TRANSLATION_MODEL can't change it.
const translatorNamed = (model: string): Translator =>
  translatorFor({ ANTHROPIC_API_KEY: apiKey, TRANSLATION_MODEL: model }) ??
  fail(`No Translator for ${model}`)
const translatorA = translatorNamed(models.A)
const translatorB = translatorNamed(models.B)

const compare = async (texts: ListingText[]): Promise<Comparison[]> => {
  const comparisons: Comparison[] = []
  for (const english of texts) {
    console.log(`Translating ${english.title}`)
    const [a, b] = await Promise.all([
      translatorA.translate(english),
      translatorB.translate(english),
    ])
    comparisons.push({ english, a, b })
  }
  return comparisons
}

const [resources, events] = await Promise.all([
  compare(sampleResources.map(resourceText)),
  compare(libraryEventText),
])
await writeFile(outputPath, document(resources, events))
console.log(`Wrote ${outputPath}`)
process.exit(0)
