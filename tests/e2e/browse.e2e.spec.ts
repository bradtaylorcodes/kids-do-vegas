import { expect, test } from '@playwright/test'

test('a homepage search opens matching resources and a working detail link', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('searchbox').fill('Cornerstone')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/\/resources\?q=Cornerstone#results$/)
  await expect(page.getByRole('article')).toHaveCount(1)
  await page.getByRole('article').getByRole('link').click()
  await expect(page).toHaveURL(/\/resources\/cornerstone-park$/)
})

test('category tiles combine with filters and keep the selection across languages', async ({
  page,
}) => {
  await page.goto('/resources')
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
  await expect(page).toHaveURL(/\/es\/recursos\?/)
  await expect(page.getByRole('article')).toContainText('Green Valley Library')
  expect(new URL(page.url()).searchParams.getAll('age')).toEqual(['baby', 'teen'])
  await page.getByRole('link', { name: 'Borrar todo' }).click()
  await expect(page.getByRole('article')).toHaveCount(8)
  await page.getByRole('navigation', { name: 'Páginas de resultados' }).getByText('2').click()
  await expect(page.getByRole('article')).toHaveCount(2)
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

test('on a phone the age labels toggle without losing the open choices', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/resources')
  await page.locator('summary').click()
  await page.getByText('Toddler', { exact: true }).click()
  await expect(page.locator('summary')).toContainText('Toddler')
  await page.getByText('Teen', { exact: true }).click()
  await page.getByRole('button', { name: 'Apply filters' }).click()
  await expect(page).toHaveURL(/age=toddler&age=teen/)
})
