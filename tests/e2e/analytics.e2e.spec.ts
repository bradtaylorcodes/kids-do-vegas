import { expect, test, type Page, type Request } from '@playwright/test'
import { gunzipSync } from 'node:zlib'

import { ingestPath, posthogScriptPath } from '../../src/analytics'

/**
 * Runs with analytics enabled: Playwright's web server and CI's build set
 * ENABLE_ANALYTICS=1 with a placeholder project key (playwright.config.ts).
 * The script really loads through the `/ingest` rewrite. Events are answered here, so
 * these tests never send any to PostHog. Other tests send none either: PostHog drops
 * events from automated browsers, which these tests get around below.
 */
const isScript = (url: URL) => url.pathname.startsWith(`${ingestPath}/static/`)
const isEvent = (url: URL) => url.pathname.startsWith(`${ingestPath}/`) && !isScript(url)

type CapturedEvent = { event: string; properties: Record<string, unknown> }

/** Reads the events in a request to PostHog's API, which sends them gzipped or as plain JSON. */
function eventsIn(request: Request): CapturedEvent[] {
  const body = request.postDataBuffer()
  if (!body) return []
  const gzipped = body[0] === 0x1f && body[1] === 0x8b
  const parsed = JSON.parse((gzipped ? gunzipSync(body) : body).toString()) as
    CapturedEvent | CapturedEvent[] | { batch: CapturedEvent[] }
  if (Array.isArray(parsed)) return parsed
  return 'batch' in parsed ? parsed.batch : [parsed]
}

async function recordAnalytics(page: Page) {
  const requests: URL[] = []
  const events: CapturedEvent[] = []

  page.on('request', (request) => requests.push(new URL(request.url())))
  await page.route(
    (url) => isEvent(url),
    async (route) => {
      events.push(...eventsIn(route.request()))
      await route.fulfill({ status: 200, json: { status: 1 } })
    },
  )

  const pageviews = () => events.filter((e) => e.event === '$pageview')
  return { requests, events, pageviews }
}

// PostHog drops events from browsers that look automated: headless Chromium's user agent,
// or `navigator.webdriver`. Look like an ordinary visitor's Chrome.
test.use({
  userAgent:
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  launchOptions: { args: ['--disable-blink-features=AutomationControlled'] },
})

test.describe('Analytics', () => {
  test.beforeEach(async ({ request }) => {
    const html = await (await request.get('/')).text()
    expect(
      html.includes(posthogScriptPath),
      'The server is not loading analytics. If `pnpm test:e2e` reused your `pnpm dev`, stop it ' +
        'or start it with ENABLE_ANALYTICS=1 NEXT_PUBLIC_POSTHOG_KEY=phc_e2e_placeholder.',
    ).toBe(true)
  })

  test('/ingest reaches PostHog, not the public pages', async ({ request }) => {
    // Feature flags are read-only and record nothing. Without `ingest` in the proxy's
    // matcher, next-intl would treat this as an English page and answer with a 404.
    const response = await request.get(`${ingestPath}/flags`)

    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('application/json')
  })

  test('the PostHog script and events go through /ingest on the site', async ({ page }) => {
    const { requests, events, pageviews } = await recordAnalytics(page)

    const script = page.waitForResponse((response) => isScript(new URL(response.url())))
    await page.goto('/es', { referer: 'https://example.org/somewhere' })

    const scriptResponse = await script
    expect(scriptResponse.status()).toBe(200)
    expect(new URL(scriptResponse.url()).pathname).toBe(posthogScriptPath)

    await expect.poll(() => pageviews().length).toBe(1)
    expect(pageviews()[0].properties).toMatchObject({
      $current_url: expect.stringMatching(/\/es$/),
      $referrer: 'https://example.org/somewhere',
    })

    // A client-side navigation records another page view.
    await page
      .getByRole('navigation', { name: /principal/i })
      .getByRole('link', { name: 'Eventos' })
      .click()
    await expect(page).toHaveURL(/\/es\/eventos$/)
    await expect.poll(() => pageviews().length).toBe(2)
    expect(pageviews()[1].properties.$current_url).toMatch(/\/es\/eventos$/)

    // Only page views: no autocapture, page leave or recording events.
    expect(events.map((e) => e.event).filter((e) => e !== '$pageview')).toEqual([])

    const offSite = requests.filter((url) => url.origin !== new URL(page.url()).origin)
    expect(offSite.map(String)).toEqual([])
  })

  test('sets no cookies and stores nothing in the browser', async ({ page, context }) => {
    const { pageviews } = await recordAnalytics(page)

    await page.goto('/')
    await expect.poll(() => pageviews().length).toBe(1)
    await page
      .getByRole('navigation', { name: /main/i })
      .getByRole('link', { name: 'Resources' })
      .click()
    await expect.poll(() => pageviews().length).toBe(2)

    expect(await context.cookies()).toEqual([])
    const storage = await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
    }))
    expect(storage).toEqual({ local: [], session: [] })
  })

  test('autocapture and session recording are off', async ({ page }) => {
    const { pageviews } = await recordAnalytics(page)

    await page.goto('/')
    await expect.poll(() => pageviews().length).toBe(1)

    const config = await page.evaluate(() => {
      const { config } = (window as unknown as { posthog: { config: Record<string, unknown> } })
        .posthog
      return {
        autocapture: config.autocapture,
        disable_session_recording: config.disable_session_recording,
        persistence: config.persistence,
      }
    })
    expect(config).toEqual({
      autocapture: false,
      disable_session_recording: true,
      persistence: 'memory',
    })
  })
})
