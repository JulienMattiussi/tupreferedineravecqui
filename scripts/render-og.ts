// Renders design/og.html into public/og.png, the social sharing image (1200x630)
import { chromium } from '@playwright/test'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.goto(new URL('../design/og.html', import.meta.url).href)
// A string: the scripts are type-checked without the DOM library
await page.evaluate('document.fonts.ready')
await page.screenshot({ path: new URL('../public/og.png', import.meta.url).pathname })
await browser.close()
console.log('public/og.png written')
