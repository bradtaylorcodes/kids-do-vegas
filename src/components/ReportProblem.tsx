import { problemReportReasons } from '@/collections/ProblemReports'
import { payload } from '@/data/relations'
import { reportToken, submitProblemReport, type ReportState } from '@/problemReports'
import { ReportForm } from './ReportForm'

export function ReportProblem({ listing }: { listing: number }) {
  async function submit(_: ReportState | null, form: FormData) {
    'use server'
    // Listing HTML is cached. Start the timer only when the visitor opens the form.
    if (form.get('intent') === 'open') return { token: reportToken(listing) }
    return submitProblemReport(await payload(), listing, form)
  }
  return <ReportForm submit={submit} reasons={problemReportReasons.map((r) => r.value)} />
}
