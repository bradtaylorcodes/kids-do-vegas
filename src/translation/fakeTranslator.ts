import type { ListingText, Translator } from './translator'

type FakeTranslatorState = { requests: ListingText[]; failure?: Error }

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
 * Stands in for the Anthropic API in tests: "[es] " before each field's English text. Never
 * calls anything. Chosen with `FAKE_TRANSLATOR=1` (`translatorFor`).
 */
export const fakeTranslator: Translator = {
  model: 'fake',
  translate: async (english) => {
    const { failure, requests } = state()
    requests.push(english)
    if (failure) throw failure
    return Object.fromEntries(Object.entries(english).map(([name, text]) => [name, `[es] ${text}`]))
  },
}
