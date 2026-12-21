'use client'

import { useField } from '@payloadcms/ui'
import { useState } from 'react'
import { monthsAt } from '../../fields/ages'

export function AgeInput({ path }: { path: string }) {
  const { value, setValue, showError, errorMessage } = useField<number | null>({ path })
  const end = path.endsWith('.max') ? 'max' : 'min'
  const [unit, setUnit] = useState('years')
  const exact = value == null || value % 12 === monthsAt(0, end)
  const years = unit === 'years' && exact
  const id = 'field-' + path.replaceAll('.', '__')
  const label = end === 'min' ? 'Youngest age' : 'Oldest age'
  return (
    <div className="field-type number">
      <label htmlFor={id}>{label}</label>
      <select
        aria-label={label + ' unit'}
        value={years ? 'years' : 'months'}
        onChange={(e) => setUnit(e.target.value)}
      >
        <option value="years" disabled={!exact}>
          Years
        </option>
        <option value="months">Months</option>
      </select>
      <input
        id={id}
        type="number"
        min={0}
        max={years ? 18 : 227}
        step={1}
        value={value == null ? '' : years ? Math.floor(value / 12) : value}
        onChange={(e) =>
          setValue(
            e.target.value === ''
              ? null
              : years
                ? monthsAt(e.target.valueAsNumber, end)
                : e.target.valueAsNumber,
          )
        }
      />
      {showError && <div role="alert">{errorMessage}</div>}
    </div>
  )
}
