import assert from 'node:assert/strict'

// Use a fresh browser context with WebGL2 available.
export async function checkGlassLight(page, url) {
  await page.addInitScript(() => {
    localStorage.setItem('still-focus:v2', JSON.stringify({
      v: 2, prefs: { splash: false, autoHide: false, advancedGlass: true },
    }))
  })
  await page.goto(url)
  await page.waitForSelector('main[data-liquid=true]')
  await page.locator('button[aria-label="設定"]').click()
  const panel = page.locator('dialog[open] .glass.panel')
  await panel.locator('.option-nav').getByText('畫面', { exact: true }).first().click()
  const material = panel.locator('.material-choice')
  const move = () => panel.hover({ position: { x: 22, y: 44 } })
  await move()
  await panel.locator(':scope > .surface[data-lit] .rim-flare').waitFor()
  assert.ok(await panel.evaluate(el => parseFloat(el.style.translate) < 0))
  await material.getByText('高斯模糊', { exact: true }).first().click()
  await page.waitForSelector('main[data-liquid=false]')
  await move()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
  assert.equal(await panel.locator('.rim-flare, .surface[data-lit]').count(), 0)
  assert.equal(await panel.evaluate(el => el.style.translate), '')
  await material.getByText('WebGL2 Liquid Glass', { exact: true }).first().click()
  await page.waitForSelector('main[data-liquid=true]')
  await move()
  await panel.locator(':scope > .surface[data-lit] .rim-flare').waitFor()
  await page.mouse.move(20, 20)
  assert.equal(await panel.locator('.surface[data-lit]').count(), 0)
  assert.equal(await panel.evaluate(el => el.style.translate), '')
}
