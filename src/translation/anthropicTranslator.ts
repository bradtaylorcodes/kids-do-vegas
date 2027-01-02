import Anthropic from '@anthropic-ai/sdk'

import { referenceAmenities, referenceCategories } from '../seed/reference'
import type { ListingText, Translator } from './translator'

const siteTerms = [...referenceAmenities, ...referenceCategories]
  .map(({ name }) => `- ${name.en} → ${name.es}`)
  .join('\n')

export const translationInstructions = `You translate listings for Kids Do Vegas, a directory of things for kids and families to do across the Las Vegas Valley, from English into Spanish.

- Write Spanish as Las Vegas families speak it: clear, warm, everyday Spanish that Mexican and Central American families in Las Vegas use. Avoid Spain-only words and overly formal phrasing.
- Keep the names of organizations, places, parks, venues, schools and library branches exactly as they are in English. Translate only the words around them.
- Keep prices, times, dates, phone numbers, addresses and web addresses exactly as written, but translate the words around them.
- Use the site's Spanish terms for these features and categories instead of leaving them in English or choosing different wording. Adjust capitalization, singular/plural and surrounding words so they fit naturally in the sentence (for example, "a big skate park" → "un parque de patinetas grande", not "un Parque de patinetas grande"):
${siteTerms}
- Translate each field on its own, keeping its meaning and length. Add nothing and leave nothing out.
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
