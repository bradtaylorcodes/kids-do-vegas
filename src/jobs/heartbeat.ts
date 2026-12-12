import type { TaskConfig } from 'payload'

/**
 * A no-op job that proves the scheduler reaches Payload's job runner before any Collector
 * exists. Its completed job is the record of the run, listed in the admin under Job Runs.
 */
export const heartbeat: TaskConfig = {
  slug: 'heartbeat',
  label: 'Heartbeat',
  handler: () => ({ output: {} }),
  // Queue a heartbeat each time the runner is called, so every scheduled call leaves a record.
  // The scheduler that calls the runner (Vercel Cron in production) sets how often that is.
  schedule: [
    {
      cron: '* * * * *',
      queue: 'default',
      hooks: {
        // Payload would hold the job until the cron's next minute, so it would only run on the
        // following call. Run it now instead. The default check still skips queuing a second
        // heartbeat while one is waiting or running.
        beforeSchedule: async (args) => ({
          ...(await args.defaultBeforeSchedule(args)),
          waitUntil: undefined,
        }),
      },
    },
  ],
}
