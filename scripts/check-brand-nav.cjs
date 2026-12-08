// Focused test suite for Pasar Basa header branding homepage navigation,
// keyboard accessibility, progress preservation, and VR/gaze isolation.
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const base = process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173'
const checkpointKey = 'pasar-basa:checkpoint'
const allVocab = ['cabai', 'tomat', 'pisang', 'bawang-merah', 'bawang-putih', 'kentang', 'bayam']

function makeCheckpoint(stage) {
  return {
    version: 1,
    stage,
    completedVocabulary: allVocab,
    correctVocabulary: 7,
    vocabularyAttempts: allVocab.map(id => [id]),
    marketHelpSeen: true,
    marketScene: 'kios-sayur',
    mission: {
      sellers: {
        'bu-sari': { step: 4, attempts: [[0], [1], [2], [1]] },
        'pak-budi': { step: 4, attempts: [[1], [1], [0], [2]] },
      },
    },
  }
}

async function seedStage(page, stage) {
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.evaluate(
    ({ k, cp }) => localStorage.setItem(k, JSON.stringify(cp)),
    { k: checkpointKey, cp: makeCheckpoint(stage) },
  )
  await page.reload({ waitUntil: 'networkidle' })
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const errors = []

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
    })

    // 1. Clickable branding from multiple journey stages navigates to WelcomeScreen & preserves progress
    for (const stage of ['briefing', 'vocabulary-challenge', 'market-transition', 'learning-results']) {
      await seedStage(page, stage)
      const brand = page.locator('.journey-brand')
      await brand.waitFor({ timeout: 5000 })

      const meta = await brand.evaluate(el => ({
        tag: el.tagName,
        cursor: getComputedStyle(el).cursor,
        ariaLabel: el.getAttribute('aria-label'),
        ariaCurrent: el.getAttribute('aria-current'),
        gazeTarget: el.getAttribute('data-gaze-target'),
      }))
      assert.equal(meta.tag, 'BUTTON')
      assert.equal(meta.cursor, 'pointer')
      assert.ok(meta.ariaLabel && meta.ariaLabel.includes('Pasar Basa'))
      assert.equal(meta.ariaCurrent, null, `aria-current should be null on ${stage}`)
      assert.equal(meta.gazeTarget, null, 'Brand control must never be a gaze target')

      await brand.click()
      await page.locator('#welcome-title').waitFor({ timeout: 5000 })

      const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), checkpointKey)
      assert.equal(saved?.stage, 'welcome', `Clicking brand on ${stage} should navigate to welcome`)
      assert.equal(saved?.completedVocabulary?.length, 7, `Progress must be preserved from ${stage}`)
      assert.equal(saved?.correctVocabulary, 7, `Vocabulary score must be preserved from ${stage}`)
      assert.equal(await brand.getAttribute('aria-current'), 'page', 'aria-current="page" on welcome')
      console.log(`PASS [click-from-${stage}-preserves-progress]`)
    }

    // 2. Clicking brand while already on welcome is a clean no-op
    await page.locator('.journey-brand').click()
    await page.locator('#welcome-title').waitFor({ timeout: 3000 })
    console.log('PASS [click-on-welcome-noop]')

    // 3. Keyboard accessibility: Enter (from briefing) and Space (from market-transition)
    await seedStage(page, 'briefing')
    await page.locator('.journey-brand').focus()
    await page.keyboard.press('Enter')
    await page.locator('#welcome-title').waitFor({ timeout: 5000 })
    console.log('PASS [keyboard-enter-navigates-home]')

    await seedStage(page, 'market-transition')
    await page.locator('.journey-brand').focus()
    await page.keyboard.press('Space')
    await page.locator('#welcome-title').waitFor({ timeout: 5000 })
    console.log('PASS [keyboard-space-navigates-home]')

    // 4. VR/MarketExplorer isolation: brand is behind fullscreen VR, cannot be hit by gaze/panorama
    await seedStage(page, 'vr-exploration')
    await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    const vrCheck = await page.evaluate(() => {
      const brand = document.querySelector('.journey-brand')
      const rect = brand.getBoundingClientRect()
      const hitAtBrand = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
      return {
        brandCoveredByVr: Boolean(hitAtBrand && hitAtBrand.closest('.market-explorer') && hitAtBrand !== brand),
        brandGazeAttr: brand.getAttribute('data-gaze-target'),
        toolbarHasNoBrand: !document.querySelector('.market-toolbar .journey-brand'),
      }
    })
    assert.equal(vrCheck.brandCoveredByVr, true, 'VR fullscreen overlay must cover header brand')
    assert.equal(vrCheck.brandGazeAttr, null)
    assert.equal(vrCheck.toolbarHasNoBrand, true)
    console.log('PASS [vr-isolation-no-unintended-gaze-or-panorama-activation]')

    // 5. Responsive layout preservation (1440x900 and 390x844)
    for (const vp of [
      { name: '1440x900', width: 1440, height: 900 },
      { name: '390x844', width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height })
      await seedStage(page, 'briefing')
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      assert.equal(overflow, false, `[${vp.name}] horizontal overflow detected`)
      await page.locator('.journey-brand').click()
      await page.locator('#welcome-title').waitFor({ timeout: 5000 })
      const welcomeOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      assert.equal(welcomeOverflow, false, `[${vp.name}] welcome horizontal overflow detected`)
      console.log(`PASS [viewport-${vp.name}]`)
    }

    assert.equal(errors.length, 0, `Browser errors:\n${errors.join('\n')}`)
    await context.close()
    console.log('ALL BRAND NAVIGATION CHECKS PASSED')
  } finally {
    await browser.close()
  }
})().catch(err => {
  console.error(err)
  process.exit(1)
})
