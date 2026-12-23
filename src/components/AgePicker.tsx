'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { ageGroups, ageLabel, exactAges, type AgeChoice, type Filters } from './browseFilters'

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
  const picker = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const closeOutside = (event: Event) => {
      const panel = picker.current
      if (panel?.open && event.target instanceof Node && !panel.contains(event.target))
        panel.open = false
    }
    // Closing on pointer down would move the Apply button before the tap completes.
    document.addEventListener('click', closeOutside)
    return () => {
      document.removeEventListener('click', closeOutside)
    }
  }, [])

  function close() {
    if (!picker.current) return
    picker.current.open = false
    picker.current.querySelector('summary')?.focus()
  }

  const checkbox = (age: AgeChoice) => (
    <input
      type="checkbox"
      name="age"
      value={age.key}
      checked={selected.some((a) => a.key === age.key)}
      className={
        'years' in age
          ? 'absolute inset-0 size-full cursor-pointer opacity-0'
          : 'size-4 shrink-0 accent-ink'
      }
      onChange={(event) =>
        setSelected(
          event.target.checked ? [...selected, age] : selected.filter((a) => a.key !== age.key),
        )
      }
    />
  )
  return (
    <details
      ref={picker}
      className="relative min-w-0 max-lg:open:col-span-full"
      onBlur={(event) => {
        // Only the floating panel covers other controls as focus leaves it.
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget) &&
          window.matchMedia('(min-width: 1001px)').matches
        )
          event.currentTarget.open = false
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') close()
      }}
    >
      <summary className="age-trigger list-none text-label">
        {t('age')}
        <span className="filter-field filter-dropdown flex items-center">
          <span className="truncate">
            {selected.length > 1
              ? t('ageCount', { count: selected.length })
              : selected[0]
                ? ageLabel(t, selected[0])
                : t('anyAge')}
          </span>
        </span>
      </summary>
      <div
        className={`mt-2 space-y-3 rounded-field border-2 border-ink bg-white p-3 shadow-menu sm:p-4 lg:absolute lg:top-full lg:z-10 lg:w-[25rem] ${directory ? 'lg:right-0' : 'lg:left-0'}`}
      >
        <fieldset className="grid grid-cols-2 gap-1.5">
          <legend className="mb-2 text-label font-heavy">{t('ageGroups')}</legend>
          {ageGroups.map((age) => (
            <label
              key={age.key}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-paper px-2 text-sm hover:bg-sand has-checked:bg-gold"
            >
              {checkbox(age)}
              {ageLabel(t, age)}
            </label>
          ))}
        </fieldset>
        <details open={initial.some((age) => 'years' in age)} className="border-t border-line">
          <summary className="filter-dropdown flex min-h-11 list-none items-center text-label">
            {t('exactAges')}
          </summary>
          <fieldset className="grid grid-cols-5 gap-1.5 sm:grid-cols-7">
            <legend className="sr-only">{t('exactAges')}</legend>
            {exactAges.map((age) => (
              <label
                key={age.key}
                className="relative grid min-h-11 place-items-center rounded-xl border border-line font-heavy hover:bg-sand has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-focus"
              >
                {checkbox(age)}
                <span aria-hidden="true">{age.years === 0 ? '<1' : age.years}</span>
                <span className="sr-only">{ageLabel(t, age)}</span>
              </label>
            ))}
          </fieldset>
        </details>
        <fieldset className={selected.length < 2 ? '[@media(scripting:enabled)]:hidden' : ''}>
          <legend className="mb-2 text-label font-heavy">{t('matchLegend')}</legend>
          <div className="grid grid-cols-2 gap-1 rounded-field bg-paper p-1">
            {(['all', 'any'] as const).map((value) => (
              <label
                key={value}
                className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-1 text-sm has-checked:bg-gold"
              >
                <input
                  type="radio"
                  name="match"
                  value={value}
                  defaultChecked={match === value}
                  className="size-4 shrink-0 accent-ink"
                />
                {t(value === 'all' ? 'matchAll' : 'matchAny')}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center justify-between [@media(scripting:none)]:hidden">
          <button
            type="button"
            className="min-h-11 text-sm underline disabled:invisible"
            disabled={!selected.length}
            onClick={() => {
              setSelected([])
              picker.current?.querySelector('summary')?.focus()
            }}
          >
            {t('clearAges')}
          </button>
          <button type="button" className="chip bg-ink text-paper" onClick={close}>
            {t('done')}
          </button>
        </div>
      </div>
    </details>
  )
}
