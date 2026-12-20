import { expect, test } from '@playwright/test'

test('a homepage search opens matching resources and a working detail link', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox').fill('Cornerstone')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/\/search\?q=Cornerstone$/)
  await expect(page.getByRole('heading', { name: 'Winter Lights Walk' })).toBeVisible()
  await page.getByRole('heading', { name: 'Cornerstone Park' }).click()
  await expect(page).toHaveURL(/\/resources\/cornerstone-park$/)
})

test('category tiles combine with filters and keep the selection across languages', async ({
  page,
}) => {
  // Count rather than hard-code: a running dev server may still cache Listings from earlier
  // runs, separately in each language, so count the Spanish page the filters are cleared on.
  await page.goto('/es/que-hacer')
  await expect(page.getByRole('article').first()).toBeVisible()
  const allThingsToDo = await page.getByRole('article').count()
  await page.goto('/things-to-do')
  await page.getByRole('link', { name: 'Libraries', exact: true }).click()
  await expect(page).toHaveURL(/category=libraries#results$/)
  await expect(page.getByRole('article')).toHaveCount(3)
  await page.locator('select[name=area]').selectOption('henderson')
  await page.locator('summary').click()
  await page.getByRole('checkbox', { name: 'Baby' }).check()
  await page.getByRole('checkbox', { name: 'Teen' }).check()
  await page.getByRole('checkbox', { name: 'Free only' }).check()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page.getByRole('article')).toHaveCount(1)
  await page.getByRole('link', { name: 'Español' }).click()
  await expect(page).toHaveURL(/\/es\/que-hacer\?/)
  await expect(page.getByRole('article')).toContainText('Green Valley Library')
  expect(new URL(page.url()).searchParams.getAll('age')).toEqual(['baby', 'teen'])
  await page.getByRole('link', { name: 'Borrar todo' }).click()
  await expect(page.getByRole('article')).toHaveCount(allThingsToDo)
  await page.goto('/es/eventos')
  await page.getByRole('navigation', { name: 'Páginas de resultados' }).getByText('2').click()
  await expect(page.getByRole('article').first()).toBeVisible()
  await expect(page).toHaveURL(/page=2/)
})

test('the week shows upcoming events with links and supports free-only filtering', async ({
  page,
}) => {
  await page.goto('/?day=week')
  await page.getByRole('checkbox', { name: 'Free only' }).check()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/free=1/)
  const cards = page.getByRole('article')
  await expect(cards.first()).toBeVisible()
  await expect(cards.filter({ hasNotText: 'Free' })).toHaveCount(0)
  await cards.first().getByRole('link').click()
  await expect(page).toHaveURL(/\/events\//)
})

test('filtering Events keeps the day out of the URL until a visitor picks one', async ({
  page,
}) => {
  await page.goto('/events')
  await page.getByRole('checkbox', { name: 'Free only' }).check()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/free=1/)
  expect(new URL(page.url()).searchParams.has('day')).toBe(false)
  await page.getByRole('link', { name: 'All week', exact: true }).click()
  await expect(page).toHaveURL(/day=week/)
  await page.getByRole('checkbox', { name: 'Free only' }).uncheck()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).not.toHaveURL(/free=1/)
  expect(new URL(page.url()).searchParams.get('day')).toBe('week')
})

test('on a phone the age labels toggle without losing the open choices', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/things-to-do')
  await page.locator('summary').click()
  await page.getByText('Toddler', { exact: true }).click()
  await expect(page.locator('summary')).toContainText('Toddler')
  await page.getByText('Teen', { exact: true }).click()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/age=toddler&age=teen/)
})

test('swimming finds upcoming Events and Things to Do, and related listings share a Location', async ({
  page,
}) => {
  await page.goto('/search?q=swimming')
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Places to go' })).toBeVisible()
  await page
    .getByRole('link', { name: /Family Swim Night/ })
    .first()
    .click()
  await page.getByRole('link', { name: /Pavilion Center Pool Open Swim/ }).click()
  await expect(page.getByRole('heading', { name: 'Upcoming events here' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Family Swim Night/ }).first()).toBeVisible()
})

test('family assistance is in Family Resources and area searches retain Valley-wide help', async ({
  page,
}) => {
  await page.goto('/resources')
  await expect(page.getByRole('article')).toHaveCount(3)
  await expect(page.getByRole('main')).toContainText('Nevada 211')
  await expect(page.getByRole('main')).not.toContainText('Cornerstone Park')
  await page.goto('/areas')
  await page.getByRole('link', { name: 'Henderson', exact: true }).click()
  await expect(page.getByRole('main')).toContainText('Cornerstone Park')
  await expect(page.getByRole('main')).toContainText('Nevada 211')
})
