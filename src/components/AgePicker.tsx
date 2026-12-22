'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ageGroups, ageLabel, exactAges, type AgeChoice, type Filters } from './browseFilters'

const chip = 'chip cursor-pointer has-checked:bg-ink has-checked:text-paper'

export function AgePicker({
  initial,
  match,
  directory,
}: {
  initial: Filters['age']
  match: 'all' | 'any'
  directory: boolean
}) {
  const t = useTranslations('Browse')
  const [selected, setSelected] = useState(initial)
  const checkbox = (age: AgeChoice) => (
    <input
      type="checkbox"
      name="age"
      value={age.key}
      checked={selected.some((a) => a.key === age.key)}
      className="size-4 accent-ink"
      onChange={(event) =>
        setSelected(
          event.target.checked ? [...selected, age] : selected.filter((a) => a.key !== age.key),
        )
      }
    />
  )
  return (
    <details
      className="group relative min-w-0 max-lg:open:col-span-full"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false
          event.currentTarget.querySelector('summary')?.focus()
        }
      }}
    >
      <summary className="list-none text-label">
        {t('age')}
        <span className="mt-1 flex min-h-12 items-center justify-between rounded-field border-2 border-ink bg-white px-3 text-base">
          <span className="truncate">
            {selected.map((age) => ageLabel(t, age)).join(', ') || t('anyAge')}
          </span>
          <span aria-hidden="true" className="group-open:rotate-180">
            ⌄
          </span>
        </span>
      </summary>
      <div
        className={`mt-1 space-y-3 rounded-tag border-2 border-ink bg-white p-3 shadow-menu lg:absolute lg:top-full lg:z-10 lg:w-[30rem] ${directory ? 'lg:right-0' : 'lg:left-0'}`}
      >
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-1 text-label font-heavy">{t('ageGroups')}</legend>
          {ageGroups.map((age) => (
            <label key={age.key} className={chip}>
              {checkbox(age)}
              {ageLabel(t, age)}
            </label>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap gap-1.5">
          <legend className="mb-1 text-label font-heavy">{t('exactAges')}</legend>
          {exactAges.map((age) => (
            <label key={age.key} className={`${chip} px-2.5`}>
              {checkbox(age)}
              <span aria-hidden="true">{age.years === 0 ? '<1' : age.years}</span>
              <span className="sr-only">{ageLabel(t, age)}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-1 text-label font-heavy">{t('matchLegend')}</legend>
          {(['all', 'any'] as const).map((value) => (
            <label key={value} className={chip}>
              <input
                type="radio"
                name="match"
                value={value}
                defaultChecked={match === value}
                className="size-4 accent-ink"
              />
              {t(value === 'all' ? 'matchAll' : 'matchAny')}
            </label>
          ))}
        </fieldset>
      </div>
    </details>
  )
}
