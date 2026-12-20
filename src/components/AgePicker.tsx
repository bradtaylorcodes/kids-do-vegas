'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ageGroups, type Filters } from './browseFilters'

export function AgePicker({ initial, directory }: { initial: Filters['age']; directory: boolean }) {
  const t = useTranslations('Browse')
  const [selected, setSelected] = useState(initial)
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
            {selected.map((key) => t(key)).join(', ') || t('anyAge')}
          </span>
          <span aria-hidden="true" className="group-open:rotate-180">
            ⌄
          </span>
        </span>
      </summary>
      <div
        className={`mt-1 grid gap-2 rounded-tag border-2 border-ink bg-white p-3 shadow-menu sm:grid-cols-2 lg:absolute lg:top-full lg:z-10 lg:w-max ${directory ? 'lg:right-0' : 'lg:left-0'}`}
      >
        {ageGroups.map(({ key }) => (
          <label
            key={key}
            className="chip cursor-pointer has-checked:bg-ink has-checked:text-paper"
          >
            <input
              type="checkbox"
              name="age"
              value={key}
              checked={selected.includes(key)}
              className="size-4 accent-ink"
              onChange={(event) =>
                setSelected(
                  event.target.checked ? [...selected, key] : selected.filter((age) => age !== key),
                )
              }
            />
            {t(key)}
          </label>
        ))}
      </div>
    </details>
  )
}
