import { describe, expect, it } from 'vitest'

import en from '../../messages/en.json'
import es from '../../messages/es.json'

type Messages = { [key: string]: string | Messages }

function entries(messages: Messages, prefix = ''): [string, string][] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'string' ? [[prefix + key, value]] : entries(value, `${prefix}${key}.`),
  )
}

describe('Site text', () => {
  it('has a hand-written Spanish message for every English one', () => {
    const english = entries(en)
    const spanish = new Map(entries(es))

    expect([...spanish.keys()].sort()).toEqual(english.map(([key]) => key).sort())
    for (const [key] of english) expect(spanish.get(key)?.trim(), key).toBeTruthy()
  })
})
