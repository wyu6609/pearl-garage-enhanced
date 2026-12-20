import { test, expect } from '@playwright/test'

test('all dashboard routes render from the production build', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/#maintenance')
  await expect(page).toHaveTitle(/Pearl Garage Enhanced/)
  for (const route of ['maintenance', 'health', 'recall', 'overview']) {
    const link = page.locator(`nav a[href="#${route}"]`)
    await link.click()
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(page.locator('main h1').first()).toBeVisible()
  }
  expect(errors).toEqual([])
})

test('personal log survives reload, exports, and removes without touching built-in entries', async ({ page }) => {
  const title = 'Synthetic fixture oil change'
  await page.goto('/#maintenance')
  await page.getByRole('button', { name: 'Log service' }).click()
  const dialog = page.getByRole('dialog', { name: 'Log service' })
  await dialog.getByLabel('Service title').fill(title)
  await dialog.getByLabel('Shop or dealership').fill('Fixture Garage')
  await dialog.getByLabel('Cost ($)').fill('42.50')
  await dialog.getByLabel('Work completed').fill('Synthetic note only')
  await dialog.getByRole('button', { name: 'Save record' }).click()
  await expect(page.locator('.toast')).toContainText('Service saved')
  await page.reload()
  const search = page.getByRole('searchbox', { name: 'Search records' })
  await search.fill(title)
  const record = page.getByRole('button', { name: title })
  await record.click()
  await expect(page.getByText('Synthetic note only', { exact: true })).toBeVisible()
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export log' }).click()
  const download = await downloaded
  expect(download.suggestedFilename()).toBe('pearl-maintenance.json')
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  const exported = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  expect(exported.records).toEqual(expect.arrayContaining([
    expect.objectContaining({ title, amount: 42.5, custom: true }),
  ]))
  await page.getByRole('button', { name: 'Remove personal entry' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Remove entry' }).click()
  await expect(page.locator('.toast')).toContainText('Personal entry removed')
  await expect(record).toHaveCount(0)
  await page.reload()
  await expect(record).toHaveCount(0)
  await expect(page.getByRole('row').nth(1)).toBeVisible()
})

test('damaged browser data does not blank the dashboard or overwrite the original on load', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pearl-enhanced-records-v1', '{"unexpected":"shape"}')
    localStorage.setItem('pearl-enhanced-odo-v1', '{"miles":"bad"}')
  })
  await page.goto('/#maintenance')
  await expect(page.getByRole('heading', { name: 'Service log' })).toBeVisible()
  await expect(page.getByText('Some data saved in this browser', { exact: false })).toBeVisible()
  await expect(page.getByRole('row').nth(1)).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('pearl-enhanced-records-v1'))).toBe('{"unexpected":"shape"}')
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect(page.getByText('Some data saved in this browser', { exact: false })).toHaveCount(0)
})

test('enhanced uses separate browser storage from the original site', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pearl-records-v1', 'original-fixture')
    localStorage.setItem('pearl-odo-v1', 'original-odometer')
  })
  await page.goto('/#maintenance')
  await expect(page.getByText('Some data saved in this browser', { exact: false })).toHaveCount(0)
  await page.getByRole('button', { name: 'Log service' }).click()
  const dialog = page.getByRole('dialog', { name: 'Log service' })
  await dialog.getByLabel('Service title').fill('Enhanced only fixture')
  await dialog.getByLabel('Shop or dealership').fill('Fixture Garage')
  await dialog.getByRole('button', { name: 'Save record' }).click()
  const keys = await page.evaluate(() => ({
    original: localStorage.getItem('pearl-records-v1'),
    enhanced: JSON.parse(localStorage.getItem('pearl-enhanced-records-v1')),
  }))
  expect(keys.original).toBe('original-fixture')
  expect(keys.enhanced).toEqual([expect.objectContaining({ title: 'Enhanced only fixture' })])
})

test('keyboard users can bypass navigation without changing the current section', async ({ page }) => {
  await page.goto('/#maintenance')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to main content' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page).toHaveURL(/#maintenance$/)
  await expect(page.getByRole('heading', { name: 'Service log' })).toBeVisible()
})

test('Car Library filters sourced profiles and opens the stationary Pearl model', async ({ page }) => {
  await page.goto('/#library')
  await expect(page.getByRole('heading', { name: 'Car Library' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveText('8 cars')
  await page.getByLabel('Body style').selectOption('SUV')
  await expect(page.getByRole('status')).toHaveText('4 cars')
  await page.getByRole('searchbox', { name: 'Search cars' }).fill('2025 Honda crv')
  await expect(page.getByRole('status')).toHaveText('1 car')
  await expect(page.getByRole('article', { name: '2025 Honda CR-V' })).toContainText('106.3 in')
  await expect(page.getByRole('link', { name: 'Factory specs for 2025 Honda CR-V' })).toHaveAttribute('href', /^https:\/\/hondanews\.com\//)
  await expect(page.getByRole('button', { name: 'Open 2022 Toyota RAV4 3D preview' })).toHaveCount(0)
  await page.getByRole('searchbox', { name: 'Search cars' }).fill('missing')
  await expect(page.getByText('No cars match those filters.')).toBeVisible()
  await page.getByRole('button', { name: 'Clear search and filters' }).click()
  await expect(page.getByRole('status')).toHaveText('8 cars')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth))
  await page.getByRole('button', { name: 'Open 2022 Toyota RAV4 3D preview' }).click()
  await expect(page.getByText(/Pearl’s original 3D reconstruction/)).toBeVisible()
  await expect(page.getByRole('button', { name: /^(Drive|Park)$/ })).toHaveCount(0)
  await expect(page).toHaveURL(/#library$/)
})

test('CR-V preview discloses approximate styling and closes without losing the catalog', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/#library')
  const open = page.getByRole('article', { name: '2025 Honda CR-V' }).getByRole('button', { name: 'View CR-V in 3D' })
  await page.getByRole('button', { name: 'Open 2025 Honda CR-V 3D preview' }).click()
  await expect(page.getByText(/Body details are approximations/)).toBeVisible()
  const controls = page.getByRole('button', { name: 'Rotate left' })
  const fallback = page.getByText(/3D graphics aren’t available/)
  await expect(controls.or(fallback)).toBeVisible()
  if (await controls.isVisible()) {
    await controls.click()
    await page.getByRole('button', { name: 'Reset view' }).click()
  }
  await page.getByRole('button', { name: 'Close 3D preview' }).click()
  await expect(open).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('heading', { name: 'Car Library' })).toBeVisible()
  expect(errors).toEqual([])
})

test('an unavailable 3D asset cannot take down the library', async ({ page }) => {
  await page.route('**/assets/ProfileViewer-*.js', (route) => route.abort())
  await page.goto('/#library')
  await page.getByRole('article', { name: '2025 Honda CR-V' }).getByRole('button', { name: 'View CR-V in 3D' }).click()
  await expect(page.getByText('The 3D preview couldn’t load.', { exact: false })).toBeVisible()
  await expect(page.getByRole('article', { name: '2025 Honda CR-V' })).toContainText('106.3 in')
  await page.getByRole('button', { name: 'Close 3D preview' }).click()
  await expect(page.getByRole('heading', { name: 'Car Library' })).toBeVisible()
})

test('make, dependent model, and year filters can isolate the exact trim year', async ({ page }) => {
  await page.goto('/#library')
  await page.getByRole('combobox', { name: 'Make', exact: true }).selectOption('Toyota')
  await page.getByRole('combobox', { name: 'Model', exact: true }).selectOption('RAV4')
  await expect(page.getByRole('status')).toHaveText('2 cars')
  await page.getByRole('combobox', { name: 'Model year', exact: true }).selectOption('2026')
  await expect(page.getByRole('status')).toHaveText('1 car')
  const row = page.getByRole('article', { name: '2026 Toyota RAV4' })
  await expect(row).toContainText('236 hp')
  await expect(row).toContainText('42 mpg')
  await row.getByText('Powertrain details').click()
  await expect(row.getByRole('link', { name: 'EPA fuel-economy record' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Make', exact: true }).selectOption('Honda')
  await expect(page.getByRole('combobox', { name: 'Model', exact: true })).toHaveValue('')
  await expect(page.getByRole('status')).toHaveText('0 cars')
  await page.getByRole('button', { name: 'Clear search and filters' }).click()
  await page.getByRole('button', { name: 'Open 2022 Toyota RAV4 3D preview' }).click()
  await expect(page.getByText(/Pearl’s original 3D reconstruction/)).toBeVisible()
})

test('every car has a clickable preview and only one WebGL viewer stays open', async ({ page }) => {
  await page.goto('/#library')
  await expect(page.getByRole('button', { name: /^Open .* 3D preview$/ })).toHaveCount(8)
  const cards = [
    ['2022 Toyota RAV4', /axle spacing is modeled at 105.9 in/],
    ['2026 Toyota RAV4', /235\/60R18.*62.8 \/ 63.4 in/],
    ['2025 Honda CR-V', /235\/60R18.*63.3 \/ 63.9 in/],
    ['2027 Honda CR-V', /235\/60R18.*63.3 \/ 63.9 in/],
    ['2025 Honda Civic', /235\/40R18.*60.5 \/ 61.6 in/],
    ['2025 Toyota Camry', /205\/65R16.*63 \/ 63.7 in/],
    ['2024 Toyota Prius', /195\/60R17.*Front overhang: 38.3 in/],
    ['2025 Ford Mustang', /235\/55R17.*62 \/ 64.7 in/],
  ]
  for (const [name, expected] of cards) {
    const card = page.getByRole('article', { name, exact: true })
    await card.getByRole('button', { name: `Open ${name} 3D preview` }).click()
    await expect(card.getByText(expected)).toBeVisible()
    await expect(card.locator('canvas').or(card.getByText(/3D graphics aren’t available/))).toBeVisible()
    await expect(page.getByRole('button', { name: 'Close 3D preview', exact: true })).toHaveCount(1)
  }
})

test('compare keeps model-year selections across filters and provides verified spec differences', async ({ page }) => {
  await page.goto('/#library')
  await page.getByRole('button', { name: 'Compare 2022 Toyota RAV4' }).click()
  await expect(page.getByRole('button', { name: 'Compare selected' })).toBeDisabled()
  await page.getByRole('combobox', { name: 'Model year' }).selectOption('2026')
  await page.getByRole('button', { name: 'Compare 2026 Toyota RAV4' }).click()
  await page.getByRole('button', { name: 'Compare selected' }).click()
  const dialog = page.getByRole('dialog', { name: 'Compare cars' })
  await expect(dialog.getByRole('row', { name: /Power/ })).toContainText('+17 hp')
  await expect(dialog.getByRole('row', { name: /EPA combined/ })).toContainText('+2 mpg')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Compare 2026 Toyota RAV4' })).toHaveAttribute('aria-pressed', 'true')
})

test('Overview keeps service tools and does not load the old driving feature', async ({ page, request }) => {
  await page.goto('/#overview')
  await expect(page.getByRole('heading', { name: 'Pearl', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Vehicle details' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Update mileage/ })).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^(Drive|Park)$/ })).toHaveCount(0)
  const oldAudio = await request.get('/audio/idle.mp3')
  expect(oldAudio.headers()['content-type'] || '').not.toContain('audio')
  await page.getByRole('link', { name: 'Open Car Library' }).click()
  await expect(page.getByRole('heading', { name: 'Car Library' })).toBeVisible()
})

test('the angle presets are keyboard accessible and reset after manual rotation', async ({ page }) => {
  await page.goto('/#library')
  await page.getByRole('button', { name: 'Open 2027 Honda CR-V 3D preview', exact: true }).click()
  const presets = page.getByRole('group', { name: 'Preset viewing angles' })
  const unavailable = page.getByText(/3D graphics aren’t available/)
  await expect(presets.or(unavailable)).toBeVisible()
  if (await unavailable.isVisible()) return
  const front = presets.getByRole('button', { name: 'Front angle' })
  const side = presets.getByRole('button', { name: 'Side profile' })
  const rear = presets.getByRole('button', { name: 'Rear angle' })
  await expect(front).toHaveAttribute('aria-pressed', 'true')
  await side.focus()
  await page.keyboard.press('Enter')
  await expect(side).toHaveAttribute('aria-pressed', 'true')
  await rear.click()
  await expect(rear).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Rotate left' }).click()
  await expect(presets.getByRole('button', { pressed: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Reset view' }).click()
  await expect(front).toHaveAttribute('aria-pressed', 'true')
})
