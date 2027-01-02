import Anthropic from '@anthropic-ai/sdk'

import { referenceAmenities, referenceCategories } from '../seed/reference'
import type { ListingText, Translator } from './translator'

const siteTerms = [...referenceAmenities, ...referenceCategories]
  .map(({ name }) => `  - ${name.en} → ${name.es}`)
  .join('\n')

/**
 * System instructions sent to the Anthropic translator. Built from `src/seed/reference.ts` so
 * listing text matches the site's Amenity and Category names, and included in the translation
 * cache key so any change here invalidates older cached Spanish.
 */
export const translationInstructions = `You translate listings for Kids Do Vegas, a directory of things for kids and families to do across the Las Vegas Valley, from English into Spanish.

- Write clear, warm, everyday Spanish that Mexican and Central American families in Las Vegas use. Address the reader as "tú" (informal singular), never "usted". Avoid Spain-only words (for example, use "quiosco" for gazebo, not "cenador") and overly formal phrasing.
- Use the site's Spanish terms below whenever a listing mentions these features or variations of them (such as "picnic spots" or "splash pad"). Adapt capitalization, articles, singular/plural and word order to fit the sentence naturally (for example, "a big skate park" → "un parque de patinetas grande", "covered picnic spots" → "áreas de picnic cubiertas"). Never leave terms like "skate park" or "splash pad" in English:
${siteTerms}
- For "playground", use "juegos infantiles" or "área de juegos", never "parque infantil" or "parques infantiles".
- Keep the names of organizations, government agencies and divisions, places, parks, venues, schools and library branches exactly as they are in English. Translate only the words around them (for example, "la Boulder City Library", "la Division of Social Services").
- Keep prices, times, dates, phone numbers, addresses and web addresses exactly as written, translating only the words around them.
- Preserve exact meaning, numbers and thresholds: for example, "within 250%" includes 250% ("hasta el 250%", not "por debajo del 250%").
- Use natural, accurate everyday equivalents instead of misleading literal translations: for example, "drive-thru" → "sin bajarse del carro" or "desde el carro" (not "en autoservicio"), "spray jets" → "chorros de agua" (not "chorros de rociado"), "pump track" → "el pump track" (not "la pista de pump track"). Watch grammatical gender ("los 20 acres", not "las 20 acres") and avoid repeating the same noun twice in a phrase (for example, "exhibits and hands-on displays" → "muestras y exhibiciones interactivas").
- Translate each field on its own, keeping its meaning and length. Never add facts or details that aren't in the English (for example, don't name specific sports when the English just says "ball fields" — use "campos de pelota"), and leave nothing out.
- Return every field you were given, with the same name.`

/** Structured output: exactly the given fields, each a string. */
const schemaFor = (english: ListingText) => ({
  type: 'object',
  properties: Object.fromEntries(Object.keys(english).map((name) => [name, { type: 'string' }])),
  required: Object.keys(english),
  additionalProperties: false,
})

/** Translates through the Anthropic API, with the model `TRANSLATION_MODEL` names. */
export const anthropicTranslator = ({
  apiKey,
  model,
}: {
  apiKey: string
  model: string
}): Translator => {
  // Fail well within a serverless function's time limit, so the job records the failure and
  // is retried, rather than being stopped mid-run.
  const client = new Anthropic({ apiKey, timeout: 60_000, maxRetries: 2 })
  return {
    model,
    instructions: translationInstructions,
    translate: async (english) => {
      const response = await client.messages.create({
        model,
        max_tokens: 16000,
        system: translationInstructions,
        messages: [
          {
            role: 'user',
            content: `Translate these fields into Spanish:\n\n${JSON.stringify(english, null, 2)}`,
          },
        ],
        output_config: { format: { type: 'json_schema', schema: schemaFor(english) } },
      })
      if (response.stop_reason !== 'end_turn') {
        throw new Error(`Translation stopped early: ${response.stop_reason}`)
      }
      const text = response.content.find((block) => block.type === 'text')?.text
      if (!text) throw new Error('Translation returned no text')
      return JSON.parse(text) as ListingText
    },
  }
}
