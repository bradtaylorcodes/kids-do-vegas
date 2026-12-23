import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { localEditor } from '../../src/seed/localEditor'
import { findOne } from '../helpers/records'

for (const javaScriptEnabled of [true, false]) {
  test.describe(`Problem reports with JavaScript ${javaScriptEnabled ? 'on' : 'off'}`, () => {
    test.use({ javaScriptEnabled })
    for (const spanish of [false, true]) {
      test(spanish ? 'Spanish' : 'English', async ({ page, request }) => {
        const { slug } = await findOne(request, 'listings', 'title', 'Teen Open Mic Night')
        const path = spanish
          ? '/es/servicios/nevada-211'
          : javaScriptEnabled
            ? '/places/cornerstone-park'
            : `/events/${slug}`
        await page.goto(path)
        await page
          .getByText(spanish ? 'Informar de un problema' : 'Report a problem', { exact: true })
          .click()
        await expect(
          page.getByRole('combobox', { name: spanish ? 'Motivo' : 'Reason' }),
        ).toBeVisible()
        if (javaScriptEnabled)
          expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        const message = `New hours ${Date.now()}`
        await page
          .getByRole('combobox', { name: spanish ? 'Motivo' : 'Reason' })
          .selectOption('wrong-time')
        await page.getByLabel(spanish ? 'Mensaje' : 'Message', { exact: true }).fill(message)
        // Exercise the real timestamp check before submitting.
        await page.waitForTimeout(3100)
        await page.getByRole('button', { name: spanish ? 'Enviar informe' : 'Send report' }).click()
        await expect(
          page.getByText(spanish ? '¡Gracias por avisarnos!' : 'Thanks for your report!'),
        ).toBeVisible()
        await request.post('/api/users/login', { data: localEditor })
        expect(await findOne(request, 'problem-reports', 'message', message)).toMatchObject({
          status: 'open',
        })
      })
    }
  })
}

test('invalid input shows a Spanish error and preserves the message', async ({ page }) => {
  await page.goto('/es/lugares/cornerstone-park')
  await page.getByText('Informar de un problema', { exact: true }).click()
  await page.getByLabel('Mensaje', { exact: true }).fill('Cierra temprano')
  await page.waitForTimeout(3100)
  await page.getByRole('button', { name: 'Enviar informe' }).click()
  await expect(page.getByText('Elige un motivo.', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Mensaje', { exact: true })).toHaveValue('Cierra temprano')
})
