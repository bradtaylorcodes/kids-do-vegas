import { anthropicTranslator } from './anthropicTranslator'
import { fakeTranslator } from './fakeTranslator'

/** A Listing's text fields, by field name: English going in, Spanish coming out. */
export type ListingText = Record<string, string>

/** Turns a Listing's English text into Spanish, field by field. */
export type Translator = {
  /** Which model translates. Part of the translation cache key. */
  model: string
  /**
   * The translator's instructions and site terms. Part of the translation cache key, so changing
   * either one invalidates cached translations for unchanged English.
   */
  instructions?: string
  translate: (english: ListingText) => Promise<ListingText>
}

/** Claude Haiku 5.5, unless `TRANSLATION_MODEL` names another. */
const defaultTranslationModel = 'claude-haiku-5-5'

const missingKey = 'Not translated: ANTHROPIC_API_KEY is not set'

/** Production without a key: every translation fails, so the job fails visibly. */
const unconfiguredTranslator: Translator = {
  model: 'none',
  translate: async () => {
    throw new Error(missingKey)
  },
}

/**
 * The Translator automatic translation uses, or undefined when there is none:
 *
 * - `FAKE_TRANSLATOR=1` (set by the test runners, never in production) uses the fake one.
 * - With `ANTHROPIC_API_KEY`, the Anthropic API translates, with `TRANSLATION_MODEL`.
 * - In production without a key, every translation fails, so the failure shows in Job Runs.
 * - Elsewhere without a key (local development), there is none: nothing is translated and
 *   no API call is made.
 */
export const translatorFor = (
  env: Record<string, string | undefined> = process.env,
): Translator | undefined => {
  if (env.FAKE_TRANSLATOR) return fakeTranslator
  if (env.ANTHROPIC_API_KEY) {
    return anthropicTranslator({
      apiKey: env.ANTHROPIC_API_KEY,
      model: env.TRANSLATION_MODEL || defaultTranslationModel,
    })
  }
  if (env.NODE_ENV === 'production') return unconfiguredTranslator
  return undefined
}
