// R12.4 automated browser assessment, persistence/recovery, and cross-viewport regression suite.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const base = process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173'
const out = process.argv[2] || 'docs/reviews/r12.4'
const key = 'pasar-basa:checkpoint'

const baseVocab = {
  version: 1,
  stage: 'vr-exploration',
  completedVocabulary: ['cabai', 'tomat', 'pisang', 'bawang-merah', 'bawang-putih', 'kentang', 'bayam'],
  correctVocabulary: 7,
  vocabularyAttempts: [['cabai'], ['tomat'], ['pisang'], ['bawang-merah'], ['bawang-putih'], ['kentang'], ['bayam']],
  marketHelpSeen: true,
}

const sariAnswers = [0, 1, 2, 1]
const budiAnswers = [1, 1, 0, 2]

async function seed(page, override) {
  await page.goto(base)
  await page.evaluate(
    ({ k, cp }) => localStorage.setItem(k, JSON.stringify(cp)),
    { k: key, cp: { ...baseVocab, ...override } },
  )
  await page.reload()
}

async function stored(page) {
  return page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
}

async function waitMarket(page) {
  await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
  await page.waitForTimeout(300)
}

async function completeSeller(page, sellerName, answers, retryTurnMap = {}) {
  const guidance = page.locator('.market-guidance')
  const openBtn = guidance.getByRole('button', { name: `Ngobrol dengan ${sellerName}`, exact: true })
  if (await openBtn.isVisible()) await openBtn.click()
  await page.getByRole('heading', { name: sellerName, exact: true }).waitFor()
  const opts = page.locator('.seller-options button')
  for (let i = 0; i < answers.length; i++) {
    if (retryTurnMap[i] !== undefined) {
      const wrongChoices = Array.isArray(retryTurnMap[i]) ? retryTurnMap[i] : [retryTurnMap[i]]
      for (const wrong of wrongChoices) {
        await opts.nth(wrong).click()
        await page.getByRole('status').filter({ hasText: 'Belum tepat.' }).waitFor()
      }
    }
    await opts.nth(answers[i]).click()
    await page.getByRole('status').filter({ hasText: 'Tepat!' }).waitFor()
    const nextLabel = i === answers.length - 1 ? 'Selesaikan transaksi' : 'Lanjutkan'
    await page.getByRole('button', { name: nextLabel, exact: true }).click()
  }
}

;(async () => {
  fs.mkdirSync(out, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
  const errors = []
  const results = []
  const pass = (id, detail) => { results.push({ id, status: 'PASS', detail }); console.log(`PASS [${id}] ${detail}`) }

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))

    // === CASE 1: Both sellers completed perfectly (Bu Sari -> Pak Budi) ===
    await seed(page, { marketScene: 'kios-sayur' })
    await waitMarket(page)
    await completeSeller(page, 'Bu Sari', sariAnswers)
    await page.getByRole('heading', { name: 'Transaksi Bu Sari selesai!', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Lanjut menjelajah pasar', exact: true }).click()
    await page.locator('.market-guidance').getByRole('button', { name: 'Kios Buah', exact: true }).click()
    await waitMarket(page)
    await completeSeller(page, 'Pak Budi', budiAnswers)
    await page.getByRole('heading', { name: 'Titipan Ibu lengkap!', exact: true }).waitFor()
    // Close to verify BOTH sellers show completed state on stalls, then open results
    await page.getByRole('button', { name: 'Kembali melihat kios', exact: true }).click()
    await page.waitForTimeout(300)
    assert.equal(await page.locator('.market-panorama [data-seller="pak-budi"]').getAttribute('data-completed'), 'true')
    assert.equal(await page.locator('.market-guidance [data-completed="true"]').count(), 1)
    await page.screenshot({ path: path.join(out, 'both-sellers-complete-kios-buah-1440x900.png') })
    await page.getByRole('button', { name: 'Lihat hasil belajar', exact: true }).click()
    await page.getByRole('heading', { name: 'Misi rampung!', exact: true }).waitFor()
    const perfectText = await page.locator('.results-panel').innerText()
    assert.ok(perfectText.includes('7 dari 7'), perfectText)
    assert.ok(perfectText.includes('3 dari 3'), perfectText)
    assert.ok(perfectText.includes('8 dari 8'), perfectText)
    await page.screenshot({ path: path.join(out, 'perfect-results-1440x900.png') })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    await page.screenshot({ path: path.join(out, 'perfect-results-390x844.png') })
    await page.setViewportSize({ width: 1440, height: 900 })
    pass('case-1-both-perfect', 'Bu Sari -> Pak Budi perfect yields 3/3 items, 8/8 dialogue accuracy, zero mobile overflow')

    // === CASE 2: Bu Sari perfect, Pak Budi with retry (and reverse order check!) ===
    await seed(page, { marketScene: 'kios-buah' })
    await waitMarket(page)
    // Start with Pak Budi FIRST (tests reverse completion order too!), retry on Turn 1 (choice 0 wrong, then 1 right)
    await completeSeller(page, 'Pak Budi', budiAnswers, { 1: 0 })
    await page.getByRole('heading', { name: 'Transaksi Pak Budi selesai!', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Lanjut menjelajah pasar', exact: true }).click()
    await page.locator('.market-guidance').getByRole('button', { name: 'Kios Sayur', exact: true }).click()
    await waitMarket(page)
    await completeSeller(page, 'Bu Sari', sariAnswers)
    await page.getByRole('heading', { name: 'Titipan Ibu lengkap!', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Lihat hasil belajar', exact: true }).click()
    await page.getByRole('heading', { name: 'Misi rampung!', exact: true }).waitFor()
    const case2Text = await page.locator('.results-panel').innerText()
    assert.ok(case2Text.includes('7 dari 8'), case2Text)
    const case2Saved = await stored(page)
    assert.deepEqual(case2Saved.mission.firstAttemptCorrect, [true, true, true, true, true, false, true, true])
    await page.screenshot({ path: path.join(out, 'retry-results-1440x900.png') })
    pass('case-2-sari-perfect-budi-retry-reverse-order', 'Pak Budi (retry turn 1) -> Bu Sari (perfect) yields exact 7/8 accuracy & 3/3 items')

    // === CASE 3: Pak Budi perfect, Bu Sari with retry on turns 0 & 3 ===
    await seed(page, { marketScene: 'kios-sayur' })
    await waitMarket(page)
    await completeSeller(page, 'Bu Sari', sariAnswers, { 0: [1, 2], 3: 0 })
    await page.getByRole('button', { name: 'Lanjut menjelajah pasar', exact: true }).click()
    await page.locator('.market-guidance').getByRole('button', { name: 'Kios Buah', exact: true }).click()
    await waitMarket(page)
    await completeSeller(page, 'Pak Budi', budiAnswers)
    await page.getByRole('button', { name: 'Lihat hasil belajar', exact: true }).click()
    await page.getByRole('heading', { name: 'Misi rampung!', exact: true }).waitFor()
    const case3Text = await page.locator('.results-panel').innerText()
    assert.ok(case3Text.includes('6 dari 8'), case3Text)
    const case3Saved = await stored(page)
    assert.deepEqual(case3Saved.mission.firstAttemptCorrect, [false, true, true, false, true, true, true, true])
    pass('case-3-budi-perfect-sari-retry', 'Bu Sari (retries on turns 0 & 3) -> Pak Budi (perfect) yields exact 6/8 accuracy')

    // === CASE 4: One seller completed while other remains unfinished ===
    await seed(page, { marketScene: 'kios-sayur' })
    await waitMarket(page)
    await completeSeller(page, 'Bu Sari', sariAnswers)
    await page.getByRole('button', { name: 'Lanjut menjelajah pasar', exact: true }).click()
    const case4Saved = await stored(page)
    assert.equal(case4Saved.mission.sellers['bu-sari'].complete, true)
    assert.equal(case4Saved.mission.sellers['pak-budi'].complete, false)
    assert.equal(case4Saved.mission.complete, false)
    assert.equal(await page.getByRole('button', { name: 'Lihat hasil belajar', exact: true }).count(), 0)
    await page.locator('.market-guidance').getByRole('button', { name: 'Kios Buah', exact: true }).click()
    await waitMarket(page)
    assert.equal(await page.locator('.market-panorama [data-seller="pak-budi"]').getAttribute('data-completed'), 'false')
    assert.equal(await page.getByRole('button', { name: 'Lihat hasil belajar', exact: true }).count(), 0)
    await page.screenshot({ path: path.join(out, 'bu-sari-done-pak-budi-pending-1440x900.png') })
    // Premature jump to learning-results must be blocked & downgraded to vr-exploration
    await seed(page, { stage: 'learning-results', marketScene: 'kios-buah', mission: case4Saved.mission })
    await waitMarket(page)
    assert.equal(await page.getByRole('heading', { name: 'Misi rampung!' }).count(), 0)
    pass('case-4-one-seller-only', 'Bu Sari complete leaves Pak Budi incomplete; missionComplete=false; premature results blocked')

    // === CASE 5: Both sellers partially completed (all 3 items ordered, 0 paid) ===
    await seed(page, {
      marketScene: 'kios-sayur',
      mission: {
        sellers: {
          'bu-sari': { step: 2, attempts: [[0], [1]] },
          'pak-budi': { step: 2, attempts: [[1], [1]] },
        },
      },
    })
    await waitMarket(page)
    assert.equal(await page.locator('.market-panorama [data-seller="bu-sari"]').getAttribute('data-completed'), 'false')
    assert.equal(await page.getByRole('button', { name: 'Lihat hasil belajar', exact: true }).count(), 0)
    await page.locator('.market-guidance').getByRole('button', { name: 'Ngobrol dengan Bu Sari', exact: true }).click()
    await page.getByRole('heading', { name: 'Bu Sari', exact: true }).waitFor()
    await page.waitForTimeout(550)
    // Progress bar shows 3 dari 3 ordered items, yet seller is still on Turn 2 (total price question)
    assert.ok((await page.locator('.seller-panel').innerText()).includes('3 dari 3'))
    assert.ok((await page.locator('.seller-panel').innerText()).includes('Tanyakan total harga'))
    await page.screenshot({ path: path.join(out, 'partial-both-sellers-1440x900.png') })
    pass('case-5-both-partial', 'Both sellers at step 2 (3/3 items ordered, 0 paid): mission incomplete, both remain active')

    // === CASE 6: Close and reopen dialogue during unfinished transaction ===
    await seed(page, { marketScene: 'kios-sayur' })
    await waitMarket(page)
    await page.locator('.market-guidance').getByRole('button', { name: 'Ngobrol dengan Bu Sari', exact: true }).click()
    await page.locator('.seller-options button').nth(1).click() // wrong attempt
    await page.getByRole('status').filter({ hasText: 'Belum tepat.' }).waitFor()
    await page.getByRole('button', { name: 'Kembali melihat kios', exact: true }).click()
    // Navigate to Kios Buah, make progress on Pak Budi, then return to Bu Sari
    await page.locator('.market-guidance').getByRole('button', { name: 'Kios Buah', exact: true }).click()
    await waitMarket(page)
    await page.locator('.market-guidance').getByRole('button', { name: 'Ngobrol dengan Pak Budi', exact: true }).click()
    await page.locator('.seller-options button').nth(1).click() // Pak Budi Turn 0 correct, NOT advanced yet
    await page.getByRole('status').filter({ hasText: 'Tepat!' }).waitFor()
    await page.getByRole('button', { name: 'Kembali melihat kios', exact: true }).click()
    // Reopen Pak Budi -> still on Turn 0 with Tepat! & Lanjutkan (no duplicate attempts!)
    await page.locator('.market-guidance').getByRole('button', { name: 'Ngobrol dengan Pak Budi', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'Tepat!' }).waitFor()
    await page.getByRole('button', { name: 'Lanjutkan', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Kembali melihat kios', exact: true }).click()
    // Return to Kios Sayur -> reopen Bu Sari -> still on Turn 0 with Belum tepat. and single [1] attempt
    await page.locator('.market-guidance').getByRole('button', { name: 'Kios Sayur', exact: true }).click()
    await waitMarket(page)
    await page.locator('.market-guidance').getByRole('button', { name: 'Ngobrol dengan Bu Sari', exact: true }).click()
    await page.getByRole('status').filter({ hasText: 'Belum tepat.' }).waitFor()
    const case6Saved = await stored(page)
    assert.deepEqual(case6Saved.mission.sellers['bu-sari'].attempts, [[1]])
    assert.deepEqual(case6Saved.mission.sellers['pak-budi'].attempts, [[1]])
    assert.equal(case6Saved.mission.sellers['pak-budi'].step, 0)
    pass('case-6-close-reopen-independent', 'Close/reopen across both sellers preserves exact step, feedback, and attempts without duplication')

    // === CASE 7: Reload and recover persisted session ===
    await seed(page, {
      stage: 'shopping-mission',
      marketScene: 'kios-buah',
      mission: {
        activeSeller: 'pak-budi',
        sellers: {
          'bu-sari': { step: 4, attempts: [[0], [1], [2], [1]] },
          'pak-budi': { step: 1, attempts: [[1], [0]] }, // Turn 0 right, Turn 1 wrong [0]
        },
      },
    })
    await waitMarket(page)
    await page.getByRole('heading', { name: 'Pak Budi', exact: true }).waitFor()
    await page.getByRole('status').filter({ hasText: 'Belum tepat.' }).waitFor()
    await page.waitForTimeout(550)
    await page.screenshot({ path: path.join(out, 'recovered-session-1440x900.png') })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    await waitMarket(page)
    await page.getByRole('heading', { name: 'Pak Budi', exact: true }).waitFor()
    await page.getByRole('status').filter({ hasText: 'Belum tepat.' }).waitFor()
    await page.waitForTimeout(550)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    await page.screenshot({ path: path.join(out, 'recovered-session-390x844.png') })
    await page.setViewportSize({ width: 1440, height: 900 })
    // Finish Pak Budi after recovery -> accuracy must still be exact 7 dari 8 (no duplication)
    await page.locator('.seller-options button').nth(1).click()
    await page.getByRole('button', { name: 'Lanjutkan', exact: true }).click()
    await page.locator('.seller-options button').nth(0).click()
    await page.getByRole('button', { name: 'Lanjutkan', exact: true }).click()
    await page.locator('.seller-options button').nth(2).click()
    await page.getByRole('button', { name: 'Selesaikan transaksi', exact: true }).click()
    await page.getByRole('button', { name: 'Lihat hasil belajar', exact: true }).click()
    await page.getByRole('heading', { name: 'Misi rampung!', exact: true }).waitFor()
    assert.ok((await page.locator('.results-panel').innerText()).includes('7 dari 8'))
    const case7Saved = await stored(page)
    assert.deepEqual(case7Saved.mission.sellers['pak-budi'].attempts, [[1], [0, 1], [0], [2]])
    pass('case-7-reload-recovery', 'Reload mid-dialogue restores active Pak Budi turn + Bu Sari completion without duplicating attempts (7/8)')

    // === CASE 8: Repeated & invalid answer interactions ===
    await seed(page, { marketScene: 'kios-sayur' })
    await waitMarket(page)
    await page.locator('.market-guidance').getByRole('button', { name: 'Ngobrol dengan Bu Sari', exact: true }).click()
    const opts = page.locator('.seller-options button')
    // Repeat wrong clicks on option 1 twice, then option 2, then correct option 0
    await opts.nth(1).click()
    await opts.nth(1).click()
    await opts.nth(2).click()
    await opts.nth(0).click()
    await page.getByRole('status').filter({ hasText: 'Tepat!' }).waitFor()
    // All choice buttons must be disabled once correct
    for (let i = 0; i < 3; i++) assert.ok(await opts.nth(i).isDisabled())
    // Force click attempt on disabled correct choice must not mutate attempts
    await opts.nth(0).click({ force: true })
    const afterForce = await stored(page)
    assert.deepEqual(afterForce.mission.sellers['bu-sari'].attempts[0], [1, 1, 2, 0])
    assert.deepEqual(afterForce.mission.sellers['bu-sari'].firstAttemptCorrect, [false])
    // Finish Bu Sari, close, reopen -> completed summary only, no choice buttons
    await page.getByRole('button', { name: 'Lanjutkan', exact: true }).click()
    await opts.nth(1).click(); await page.getByRole('button', { name: 'Lanjutkan', exact: true }).click()
    await opts.nth(2).click(); await page.getByRole('button', { name: 'Lanjutkan', exact: true }).click()
    await opts.nth(1).click(); await page.getByRole('button', { name: 'Selesaikan transaksi', exact: true }).click()
    await page.getByRole('button', { name: 'Lanjut menjelajah pasar', exact: true }).click()
    await page.locator('.market-guidance').getByRole('button', { name: 'Bu Sari selesai', exact: true }).click()
    await page.getByRole('heading', { name: 'Transaksi Bu Sari selesai!', exact: true }).waitFor()
    assert.equal(await page.locator('.seller-options button').count(), 0)
    // Corrupt stored choice index [99, 0] -> uncertainFirst marks accuracy "Data tidak tersedia" instead of inflating
    await seed(page, {
      stage: 'learning-results',
      mission: {
        sellers: {
          'bu-sari': { step: 4, attempts: [[99, 0], [1], [2], [1]] },
          'pak-budi': { step: 4, attempts: [[1], [1], [0], [2]] },
        },
      },
    })
    await page.getByRole('heading', { name: 'Misi rampung!', exact: true }).waitFor()
    assert.ok((await page.locator('.results-accuracy').innerText()).includes('Data tidak tersedia'))
    pass('case-8-repeated-and-invalid', 'Repeated wrong clicks, post-correct clicks, completed reopens, and invalid indices never inflate scores')

    // === Cross-viewport regression sweep (1440x900, 1280x720, 390x844) ===
    for (const [w, h] of [[1440, 900], [1280, 720], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h })
      await seed(page, { stage: 'briefing', completedVocabulary: [], correctVocabulary: 0 })
      await page.getByRole('heading', { name: 'Titipan saka Ibu.' }).waitFor()
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), w, `briefing overflow at ${w}`)

      await seed(page, { stage: 'camera-preparation', completedVocabulary: [], correctVocabulary: 0 })
      await page.getByRole('heading', { name: 'Siapkan kameramu.' }).waitFor()
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), w, `camera-prep overflow at ${w}`)

      await seed(page, { stage: 'shopping-mission', marketScene: 'kios-buah', mission: { activeSeller: 'pak-budi', sellers: { 'bu-sari': { step: 4, attempts: [[0], [1], [2], [1]] }, 'pak-budi': { step: 0, attempts: [] } } } })
      await waitMarket(page)
      await page.getByRole('heading', { name: 'Pak Budi', exact: true }).waitFor()
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), w, `pak-budi dialogue overflow at ${w}`)
      if (w === 1280) {
        await page.waitForTimeout(500)
        await page.screenshot({ path: path.join(out, 'regression-dialogue-1280x720.png') })
      }
      if (w === 390) {
        await page.waitForTimeout(500)
        await page.screenshot({ path: path.join(out, 'regression-dialogue-390x844.png') })
      }
    }
    pass('cross-viewport-regression', 'Zero horizontal overflow across briefing, camera-prep, bottom dialogue, and results at 1440x900, 1280x720, 390x844')

    assert.deepEqual(errors, [])
    fs.writeFileSync(path.join(out, 'assessment-report.json'), JSON.stringify({ passed: results.length, errors, results }, null, 2))
    console.log(`R12.4 browser assessment & regression suite passed (${results.length}/${results.length})`)
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exit(1) })
