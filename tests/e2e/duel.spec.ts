import { expect, test, type Page } from '@playwright/test'

/** A 1x1 PNG: Wikimedia is never hit, so the tests run offline and stay fast. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)

async function mockWikimedia(page: Page) {
  await page.route('https://fr.wikipedia.org/**', (route) =>
    route.fulfill({ json: { extract: 'Résumé simulé pour le test.' } }),
  )
  await page.route('https://commons.wikimedia.org/w/api.php**', (route) =>
    route.fulfill({
      json: {
        query: {
          pages: [
            {
              imageinfo: [
                {
                  url: 'https://upload.wikimedia.org/test.png',
                  thumburl: 'https://upload.wikimedia.org/test.png',
                  descriptionurl: 'https://commons.wikimedia.org/wiki/File:Test.png',
                  extmetadata: {
                    Artist: { value: 'Photographe Test' },
                    LicenseShortName: { value: 'CC BY-SA 4.0' },
                  },
                },
              ],
            },
          ],
        },
      },
    }),
  )
  await page.route('https://upload.wikimedia.org/**', (route) =>
    route.fulfill({ body: PIXEL, contentType: 'image/png' }),
  )
}

const cards = (page: Page) => page.getByRole('article')
const names = (page: Page) => page.getByRole('heading', { level: 2 }).allTextContents()

/** Layout is measured once the cards have slid in */
const settled = (page: Page) =>
  page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'))

test.beforeEach(async ({ page }) => {
  await mockWikimedia(page)
  await page.goto('/')
  await expect(cards(page)).toHaveCount(2)
})

test('two people side by side, with summary, photo and credits', async ({ page }) => {
  const first = cards(page).first()
  await expect(first.getByText('Résumé simulé pour le test.')).toBeVisible()
  await expect(first.getByRole('img')).toBeVisible()
  await expect(first.getByText('Photographe Test, CC BY-SA 4.0')).toBeVisible()

  await settled(page)
  const [left, right] = await Promise.all([
    cards(page).nth(0).boundingBox(),
    cards(page).nth(1).boundingBox(),
  ])
  expect(right!.x).toBeGreaterThan(left!.x + left!.width)
})

test('choosing someone books the dinner and brings a new pair', async ({ page }) => {
  const [first] = await names(page)
  await page.getByRole('button', { name: `Dîner avec ${first}` }).click()
  await page.getByRole('button', { name: 'Confirmer' }).click()

  await expect(
    page.getByText(new RegExp(`^Ce soir, tu dînes avec ${first}\\. .+ 1 dîner réservé\\.$`)),
  ).toBeVisible()
  await expect.poll(() => names(page)).not.toContain(first)

  const [, second] = await names(page)
  await page.getByRole('button', { name: `Dîner avec ${second}` }).click()
  await page.getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.getByText(/2 dîners réservés/)).toBeVisible()
})

test('clicking the chosen card again keeps it in the middle', async ({ page }) => {
  await settled(page)
  const [first] = await names(page)
  const card = page.getByRole('button', { name: `Dîner avec ${first}` })
  const middle = async () => {
    const box = await card.boundingBox()
    return box ? Math.round(box.x + box.width / 2) : 0
  }
  await card.click()
  await settled(page)
  const centred = await middle()
  await card.click()
  await settled(page)

  expect(await middle()).toBe(centred)
  expect(centred).toBe(Math.round((page.viewportSize()?.width ?? 0) / 2))
  await expect(page.getByRole('button', { name: 'Confirmer' })).toBeVisible()
})

test('the domain filter only shows up with ?withfilter=true', async ({ page }) => {
  await expect(page.getByRole('navigation', { name: 'Domaine' })).toHaveCount(0)
  await page.goto('/?withfilter=true')
  await page.getByRole('button', { name: 'Médias', exact: true }).click()
  await expect(cards(page).getByText('Médias', { exact: true })).toHaveCount(2)
})

test('both cards fit side by side on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await settled(page)
  const [left, right] = await Promise.all([
    cards(page).nth(0).boundingBox(),
    cards(page).nth(1).boundingBox(),
  ])
  expect(right!.x).toBeGreaterThan(left!.x + left!.width)
  expect(right!.x + right!.width).toBeLessThanOrEqual(390)
  expect(left!.y + left!.height).toBeLessThanOrEqual(844)
})

test('the stats count the dinners played in this browser', async ({ page }) => {
  const [first] = await names(page)
  await page.getByRole('button', { name: `Dîner avec ${first}` }).click()
  await page.getByRole('button', { name: 'Confirmer' }).click()
  await expect(page.getByText(/1 dîner réservé/)).toBeVisible()

  await page.getByRole('link', { name: 'Mes stats' }).click()
  await expect(page.getByRole('heading', { name: 'Tes stats' })).toBeVisible()
  await expect(page.getByText('dîner réservé', { exact: true })).toBeVisible()
  await expect(page.getByText(/Encore 4 dîners/)).toBeVisible()

  await page.reload()
  await expect(page.getByText(/Encore 4 dîners/)).toBeVisible()
  await page.getByRole('link', { name: 'Retour au jeu' }).click()
  await expect(cards(page)).toHaveCount(2)
})
