import { expect, test, type Page } from '@playwright/test'

const nav = (page: Page) => page.getByRole('navigation', { name: /main|principal/i })

test.describe('Bilingual public shell', () => {
  for (const path of ['/apiary', '/missing.html']) {
    test(`unknown public URL ${path} shows the English 404`, async ({ page }) => {
      const response = await page.goto(path)
      expect(response?.status()).toBe(404)
      await expect(page.getByRole('heading', { level: 1 })).toContainText('We lost the trail')
    })
  }

  test('the public favicon stays out of the admin', async ({ page }) => {
    await page.goto('/')
    const icons = page.locator('link[rel="icon"]')
    const favicon = await icons.first().getAttribute('href')
    expect(favicon).toBeTruthy()

    await page.goto('/admin/login')
    await expect(icons.first()).toBeAttached()
    expect(
      await icons.evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
    ).not.toContain(favicon)
  })

  test('the home page renders in English at the root', async ({ page }) => {
    await page.goto('/')

    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Big fun for little locals.' }),
    ).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Resources' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Events' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Areas' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toContainText('Always confirm with the provider.')
  })

  test('the home page renders in Spanish under /es', async ({ page }) => {
    await page.goto('/es')

    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Grandes planes para los peques.' }),
    ).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Recursos' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Eventos' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Áreas' })).toBeVisible()
    await expect(page.getByRole('contentinfo')).toContainText(
      'Confirma siempre los detalles con el proveedor.',
    )
  })

  test('Spanish pages use translated path segments', async ({ page }) => {
    for (const [path, heading] of [
      ['/es/recursos', 'Recursos familiares'],
      ['/es/que-hacer', 'Qué hacer'],
      ['/es/buscar', 'Resultados de búsqueda'],
      ['/es/eventos', 'Eventos'],
      ['/es/areas', 'Áreas'],
    ]) {
      const response = await page.goto(path)

      expect(response?.status(), path).toBe(200)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    }
  })

  test('the navigation links to each section in the page language', async ({ page }) => {
    await page.goto('/es')
    await nav(page).getByRole('link', { name: 'Eventos' }).click()

    await expect(page).toHaveURL(/\/es\/eventos$/)

    await page.goto('/')
    await nav(page).getByRole('link', { name: 'Events' }).click()

    await expect(page).toHaveURL(/\/events$/)
  })

  test('the language switch moves to the same page in the other language', async ({ page }) => {
    await page.goto('/resources')
    await page.getByRole('link', { name: 'Español' }).click()

    await expect(page).toHaveURL(/\/es\/recursos$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Recursos' })).toBeVisible()

    await page.getByRole('link', { name: 'English' }).click()

    await expect(page).toHaveURL(/\/resources$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Resources' })).toBeVisible()

    await page.goto('/')
    await page.getByRole('link', { name: 'Español' }).click()

    await expect(page).toHaveURL(/\/es$/)
  })

  test('hreflang links pair the English and Spanish pages', async ({ page }) => {
    for (const path of ['/areas', '/es/areas']) {
      await page.goto(path)

      const hreflang = (lang: string) =>
        page.locator(`head link[rel="alternate"][hreflang="${lang}"]`)

      await expect(hreflang('en')).toHaveAttribute('href', /^https?:\/\/[^/]+\/areas$/)
      await expect(hreflang('es')).toHaveAttribute('href', /^https?:\/\/[^/]+\/es\/areas$/)
      await expect(hreflang('x-default')).toHaveAttribute('href', /^https?:\/\/[^/]+\/areas$/)
    }

    await page.goto('/es/eventos')

    await expect(page.locator('head link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      'href',
      /\/events$/,
    )
  })

  test('responses carry noindex until launch', async ({ request }) => {
    for (const path of ['/', '/es', '/es/recursos', '/admin/login']) {
      const response = await request.get(path)

      expect(response.headers()['x-robots-tag'], path).toContain('noindex')
    }
  })

  test('browsing sets no cookies until the visitor switches language', async ({
    page,
    context,
  }) => {
    for (const path of ['/', '/es', '/es/recursos', '/events']) await page.goto(path)
    await nav(page).getByRole('link', { name: 'Resources' }).click()
    await expect(page).toHaveURL(/\/resources$/)

    expect(await context.cookies()).toEqual([])

    await page.getByRole('link', { name: 'Español' }).click()
    await expect(page).toHaveURL(/\/es\/recursos$/)

    const cookies = await context.cookies()
    expect(cookies.map(({ name, value }) => ({ name, value }))).toEqual([
      { name: 'language', value: 'es' },
    ])
  })

  test('the home page remembers a switch to Spanish on a later visit', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Español' }).click()
    await expect(page).toHaveURL(/\/es$/)

    // Coming back another day by typing the address or following an outside link.
    await page.goto('/')
    await expect(page).toHaveURL(/\/es$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')

    // Only the home page redirects: an English link elsewhere stays English.
    await page.goto('/events')
    await expect(page).toHaveURL(/\/events$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    // And the home link within the site isn't redirected.
    await page.getByRole('link', { name: 'Kids Do Vegas home' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('switching back to English is remembered too', async ({ page }) => {
    await page.goto('/es')
    await page.getByRole('link', { name: 'English' }).click()
    await expect(page).toHaveURL(/\/$/)

    await page.goto('/')
    await expect(page).toHaveURL(/\/$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })

  test('a remembered Spanish choice never redirects responses that caches could keep', async ({
    request,
  }) => {
    const response = await request.get('/', {
      headers: { cookie: 'language=es' },
      maxRedirects: 0,
    })

    expect(response.status()).toBe(307)
    expect(response.headers()['location']).toMatch(/\/es$/)
    expect(response.headers()['cache-control']).toContain('no-store')
  })
})

test('the footer links to the localized About page and offers email contact', async ({ page }) => {
  for (const [path, about, contact, destination, contactHeading] of [
    ['/', 'About', 'Contact', '/about', 'Questions or corrections?'],
    ['/es', 'Acerca de', 'Contacto', '/es/acerca-de', '¿Tienes preguntas o correcciones?'],
  ]) {
    await page.goto(path)
    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: contact })).toHaveAttribute(
      'href',
      'mailto:hello@kidsdovegas.com',
    )
    await footer.getByRole('link', { name: about }).click()
    await expect(page).toHaveURL(destination)
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1 })).toHaveText(`${about} Kids Do Vegas`)
    await expect(main).toContainText(path === '/' ? 'Las Vegas Valley' : 'Valle de Las Vegas')
    await expect(main.getByRole('heading', { name: contactHeading })).toBeVisible()
    await expect(main.getByRole('link', { name: 'hello@kidsdovegas.com' })).toHaveAttribute(
      'href',
      'mailto:hello@kidsdovegas.com',
    )
    // During client navigation the home and About links can briefly coexist.
    // Retry the complete set so a persistent duplicate still fails the test.
    await expect
      .poll(() =>
        page
          .locator('head link[hreflang="en"], head link[hreflang="es"]')
          .evaluateAll((links) =>
            links.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]).sort(),
          ),
      )
      .toEqual([
        ['en', expect.stringMatching(/\/about$/)],
        ['es', expect.stringMatching(/\/es\/acerca-de$/)],
      ])
  }
})

test('public styles stay out of the admin', async ({ page }) => {
  const ink = () =>
    page.locator('body').evaluate((body) => getComputedStyle(body).getPropertyValue('--color-ink'))
  await page.goto('/')
  expect(await ink()).toBeTruthy()
  await page.goto('/admin/login')
  expect(await ink()).toBe('')
})

test('the bilingual header keeps all four links together without crowding the logo or language switch', async ({
  page,
}) => {
  for (const path of ['/things-to-do', '/es/recursos']) {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    const header = page.getByRole('banner')
    for (const width of [320, 390, 640, 820, 821, 1001, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      const menu = header.getByRole('button', { name: /Menu|Menú/ })
      if (width < 821) {
        await expect(nav(page)).toBeHidden()
        await menu.click()
        await expect(menu).toHaveAttribute('aria-expanded', 'true')
      } else {
        await expect(menu).toBeHidden()
      }
      await expect(nav(page)).toBeVisible()
      const layout = await header.evaluate((element) => {
        const boxes = Array.from(element.querySelectorAll('a'), (link) =>
          link.getBoundingClientRect(),
        )
        const [logo, ...links] = boxes
        const language = links.pop()!
        const row = links[0]
        const toggle = element.querySelector('button')!
        if (toggle.offsetWidth) boxes.push(toggle.getBoundingClientRect())
        return {
          fits:
            document.documentElement.scrollWidth <= window.innerWidth &&
            element.getBoundingClientRect().right <= window.innerWidth,
          separated: boxes.every((box, i) =>
            boxes
              .slice(i + 1)
              .every(
                (other) =>
                  box.right <= other.left ||
                  other.right <= box.left ||
                  box.bottom <= other.top ||
                  other.bottom <= box.top,
              ),
          ),
          linksTogether:
            links.length === 4 &&
            links.every(
              (link) => (link.top === row.top || link.left === row.left) && link.height >= 44,
            ),
          logoAndLanguageAligned:
            Math.abs(logo.top + logo.height / 2 - language.top - language.height / 2) < 1,
          singleRow: row.top < logo.bottom,
        }
      })
      expect(layout, `${path} at ${width}px`).toEqual({
        fits: true,
        separated: true,
        linksTogether: true,
        logoAndLanguageAligned: true,
        singleRow: width >= 821,
      })
      if (width < 821) {
        await page.keyboard.press('Escape')
        await expect(menu).toBeFocused()
        await expect(nav(page)).toBeHidden()
      }
    }
  }
})

test('the mobile menu dismisses outside and closes on navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto('/es/recursos')
  const menu = page.getByRole('button', { name: 'Menú' })
  await expect(page.getByRole('link', { name: 'English' })).toBeVisible()
  await menu.click()
  await page.mouse.click(100, 500)
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await nav(page).getByRole('link', { name: 'Eventos' }).click()
  await expect(page).toHaveURL(/\/es\/eventos$/)
  await expect(nav(page)).toBeHidden()
  await menu.click()
  await expect(nav(page).getByRole('link', { name: 'Eventos' })).toHaveAttribute(
    'aria-current',
    'page',
  )
})
