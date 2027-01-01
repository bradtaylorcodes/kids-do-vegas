'use client'

import { useRowLabel } from '@payloadcms/ui'

import { ruleNote } from '../../batches/display'

/** Names a row of a researched Listing's evidence, like "Hours: 7 a.m. – 11 p.m.". */
export const EvidenceLabel = () => {
  const { data } = useRowLabel<{ fact?: string; value?: string; rule?: string }>()
  return (
    <span>
      {data?.fact}: {data?.value}
      {ruleNote(data?.rule)}
    </span>
  )
}
