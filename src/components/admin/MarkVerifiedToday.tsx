'use client'

import { Button, toast, useConfig, useDocumentInfo, useField } from '@payloadcms/ui'
import { useState } from 'react'

/**
 * The "Mark verified today" admin action, shown under a Listing's Last Verified. It sets the
 * date through the Listing's mark-verified endpoint, without saving anything else in the form.
 */
export const MarkVerifiedToday = () => {
  const { id, collectionSlug, data, setData, incrementVersionCount } = useDocumentInfo()
  const {
    config: { serverURL, routes },
  } = useConfig()
  const { setValue } = useField<string>({ path: 'lastVerified' })
  const [saving, setSaving] = useState(false)

  if (!id || !collectionSlug) return null

  const markVerified = async () => {
    setSaving(true)
    try {
      const response = await fetch(
        `${serverURL}${routes.api}/${collectionSlug}/${id}/mark-verified`,
        { method: 'POST', credentials: 'include' },
      )
      const body = (await response.json().catch(() => ({}))) as {
        lastVerified?: string
        updatedAt?: string
        errors?: { message?: string }[]
      }
      if (!response.ok || !body.lastVerified) {
        toast.error(body.errors?.[0]?.message ?? 'Couldn’t mark this verified. Try again.')
        return
      }
      // Show the new date without marking the form changed: it's already saved.
      setValue(body.lastVerified, true)
      // Record the save as the admin's own, so the next edit isn't flagged as stale.
      setData({ ...data, lastVerified: body.lastVerified, updatedAt: body.updatedAt })
      incrementVersionCount()
      toast.success('Marked verified today.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Button buttonStyle="secondary" size="small" onClick={markVerified} disabled={saving}>
      Mark verified today
    </Button>
  )
}
