'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import type { ProblemReport } from '@/payload-types'
import type { ReportState } from '@/problemReports'

const control = 'mt-1 block w-full rounded-lg border border-ink bg-white p-3'

export function ReportForm({
  submit,
  reasons,
}: {
  submit: (state: ReportState | null, form: FormData) => Promise<ReportState>
  reasons: ProblemReport['reason'][]
}) {
  const t = useTranslations('ReportProblem')
  const [state, action, pending] = useActionState(submit, null)
  if (typeof state === 'string')
    return (
      <p role="status" className="col-span-full">
        {t(state)}
      </p>
    )
  if (!state)
    return (
      <form action={action} className="col-span-full border-t border-line pt-5">
        <input type="hidden" name="intent" value="open" />
        <button disabled={pending} className="min-h-11 cursor-pointer font-bold underline">
          {t('title')}
        </button>
      </form>
    )
  return (
    <section className="col-span-full border-t border-line pt-5">
      <h2>{t('title')}</h2>
      <form action={action} noValidate className="mt-4 max-w-xl space-y-4">
        <input type="hidden" name="token" value={state.token} />
        <input hidden name="company" autoComplete="off" tabIndex={-1} />
        {state.error && (
          <p role="alert" className="font-bold">
            {t(state.error)}
          </p>
        )}
        <label className="block">
          {t('reason')}
          <select className={control} name="reason" required defaultValue={state.reason ?? ''}>
            <option value="">{t('choose')}</option>
            {reasons.map((reason) => (
              <option key={reason} value={reason}>
                {t(reason)}
              </option>
            ))}
          </select>
        </label>
        <div>
          <label htmlFor="report-message">{t('message')}</label>
          <textarea
            className={control}
            id="report-message"
            name="message"
            rows={4}
            required
            defaultValue={state.message}
          />
        </div>
        <label className="block">
          {t('email')}
          <input
            className={control}
            name="email"
            type="email"
            autoComplete="email"
            aria-describedby="report-privacy"
            defaultValue={state.email}
          />
        </label>
        <p id="report-privacy">{t('privacy')}</p>
        <button
          disabled={pending}
          className="min-h-11 rounded-pill border-2 border-ink bg-gold px-5 py-2 font-bold shadow-press hover:bg-tile-orange"
        >
          {t('send')}
        </button>
      </form>
    </section>
  )
}
