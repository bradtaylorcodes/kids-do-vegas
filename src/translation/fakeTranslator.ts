import type { ListingText, Translator } from './translator'

type FakeTranslatorState = {
  requests: ListingText[]
  failure?: Error
  whileTranslating?: (english: ListingText) => Promise<void>
}

// Kept on globalThis so tests and the dev server see one state across module reloads.
const store = globalThis as typeof globalThis & { __fakeTranslator?: FakeTranslatorState }
const state = (): FakeTranslatorState => (store.__fakeTranslator ??= { requests: [] })

/** The English text the fake Translator has been asked to translate since the last clear. */
export const fakeTranslations = (): ListingText[] => state().requests

/** Forgets the recorded requests and any failure set with `failFakeTranslations`. */
export const clearFakeTranslations = (): void => {
  store.__fakeTranslator = { requests: [] }
}

/** Makes every translation fail with this error, until the next clear. */
export const failFakeTranslations = (error: Error): void => {
  state().failure = error
}

/**
 * Runs this while the next translation is under way, before it returns, as when the Editor
 * saves during a slow API call. Runs once.
 */
export const whileFakeTranslating = (action: (english: ListingText) => Promise<void>): void => {
  state().whileTranslating = action
}

/**
 * Stands in for the Anthropic API in tests: "[es] " before each field's English text. Never
 * calls anything. Chosen with `FAKE_TRANSLATOR=1` (`translatorFor`).
 */
export const fakeTranslator: Translator = {
  model: 'fake',
  instructions: 'fake',
  translate: async (english) => {
    const current = state()
    current.requests.push(english)
    const action = current.whileTranslating
    current.whileTranslating = undefined
    await action?.(english)
    if (current.failure) throw current.failure
    return Object.fromEntries(Object.entries(english).map(([name, text]) => [name, `[es] ${text}`]))
  },
}
