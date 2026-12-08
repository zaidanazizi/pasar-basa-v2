// Stage 3 browser verification suite for CelebrationBurst triggers, layering, reduced-motion, and no-replay guarantees.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const base = process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173'
const shotDir = process.env.CELEBRATION_SHOT_DIR || ''
const checkpointKey = 'pasar-basa:checkpoint'

const allVocab = ['cabai', 'tomat', 'pisang', 'bawang-merah', 'bawang-putih', 'kentang', 'bayam']
const sariAnswers = [0, 1, 2, 1]
const budiAnswers = [1, 1, 0, 2]

// Attach a MutationObserver inside the page to record EVERY celebration event rendered (even brief ones).
function installCelebrationRecorder(page) {
  return page.addInitScript(() => {
    window.__celebrations = []
    const seen = new Set()
    const recordNode = node => {
      if (!(node instanceof Element)) return
      const el = node.matches('[data-celebration-id]') ? node : node.querySelector?.('[data-celebration-id]')
      if (!el) return
      const id = el.getAttribute('data-celebration-id')
      if (!id || seen.has(id)) return
      seen.add(id)
      const cs = getComputedStyle(el)
      window.__celebrations.push({
        id: Number(id),
        tier: el.getAttribute('data-celebration-tier'),
        reducedMotion: el.getAttribute('data-reduced-motion'),
        hasCanvas: Boolean(el.querySelector('canvas')),
        hasBadge: Boolean(el.querySelector('.ui-celebration-badge')),
        zIndex: Number(cs.zIndex) || 0,
        pointerEvents: cs.pointerEvents,
        ariaHidden: el.getAttribute('aria-hidden'),
      })
    }
    const observer = new MutationObserver(mutations => {
      for (const m of mutations) {
        for (const node of m.addedNodes) recordNode(node)
        if (m.type === 'attributes' && m.target instanceof Element) recordNode(m.target)
      }
    })
    const start = () => {
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-celebration-id'],
      })
    }
    if (document.documentElement) start()
    else document.addEventListener('DOMContentLoaded', start, { once: true })
  })
}

function installFakeCamera(page, markerDataUrls) {
  return page.addInitScript(({ markerDataUrls }) => {
    const c = document.createElement('canvas')
    c.width = 640
    c.height = 480
    const ctx = c.getContext('2d')
    window.markerImage = null
    window.drawMarker = async name => {
      ctx.fillStyle = '#b4a89a'
      ctx.fillRect(0, 0, 640, 480)
      if (!name) {
        window.markerImage = null
        return
      }
      const img = new Image()
      img.src = markerDataUrls[name]
      await img.decode()
      window.markerImage = img
      ctx.drawImage(img, 128, 0, 384, 480)
    }
    setInterval(() => {
      ctx.fillStyle = '#b4a89a'
      ctx.fillRect(0, 0, 640, 480)
      if (window.markerImage) {
        const h = 340 + Math.round((1 + Math.sin(performance.now() / 1800)) * 66)
        ctx.drawImage(window.markerImage, (640 - h * 0.8) / 2, (480 - h) / 2, h * 0.8, h)
      }
    }, 80)
    navigator.mediaDevices.getUserMedia = async () => {
      await window.drawMarker(null)
      return c.captureStream(20)
    }
  }, { markerDataUrls })
}

async function seed(page, checkpoint) {
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.evaluate(
    ({ k, cp }) => localStorage.setItem(k, JSON.stringify(cp)),
    { k: checkpointKey, cp: checkpoint },
  )
  await page.reload({ waitUntil: 'networkidle' })
}

async function getEvents(page) {
  return page.evaluate(() => window.__celebrations || [])
}

async function completeSellerTurns(page, sellerName, answers, expectedBeforeFinal) {
  const heading = page.getByRole('heading', { name: sellerName, exact: true })
  await heading.waitFor({ timeout: 10000 })
  for (let i = 0; i < answers.length; i++) {
    const choices = page.locator('.seller-choice')
    await choices.nth(answers[i]).click()
    const isLast = i === answers.length - 1
    await page.getByRole('button', { name: isLast ? 'Selesaikan transaksi' : 'Lanjutkan', exact: true }).click()
    if (!isLast) {
      assert.equal((await getEvents(page)).length, expectedBeforeFinal, `Mid-dialogue turn ${i} must not trigger celebration`)
    }
  }
}

;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const errors = []

  try {
    // =========================================================================
    // 1. AR Vocabulary Completion: 5 -> 6 does NOT trigger; 6 -> 7 triggers 1 milestone
    // =========================================================================
    const markerDir = process.env.PASAR_BASA_NEW_MARKER_DIR
      ? path.resolve(process.env.PASAR_BASA_NEW_MARKER_DIR)
      : path.resolve('docs/reviews/r12.5/markers')
    const requiredMarkers = ['kartu-kentang.png', 'kartu-bayam.png']
    for (const file of requiredMarkers) {
      const fullPath = path.join(markerDir, file)
      if (!fs.existsSync(fullPath)) {
        throw new Error(`Missing required R12.5 marker PNG: ${fullPath}. Set PASAR_BASA_NEW_MARKER_DIR to the directory containing the 4 R12.5 marker PNGs.`)
      }
    }
    const markerDataUrls = {
      kentang: 'data:image/png;base64,' + fs.readFileSync(path.join(markerDir, 'kartu-kentang.png')).toString('base64'),
      bayam: 'data:image/png;base64,' + fs.readFileSync(path.join(markerDir, 'kartu-bayam.png')).toString('base64'),
    }

    const arCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' })
    const arPage = await arCtx.newPage()
    arPage.on('pageerror', e => errors.push('ar pageerror: ' + e.message))
    arPage.on('console', m => { if (m.type() === 'error') errors.push('ar console: ' + m.text()) })
    await installCelebrationRecorder(arPage)
    await installFakeCamera(arPage, markerDataUrls)

    await seed(arPage, {
      version: 1,
      stage: 'ar-vocabulary',
      completedVocabulary: allVocab.slice(0, 5), // 5/7 learned
      correctVocabulary: 0,
    })
    assert.equal((await getEvents(arPage)).length, 0, 'Restoring 5/7 AR checkpoint must not trigger celebration')

    await arPage.getByRole('button', { name: 'Aktifkan kamera', exact: true }).click()
    await arPage.getByRole('heading', { name: 'Pindai kartu belajar', exact: true }).waitFor({ timeout: 45000 })

    // 5 -> 6 (kentang): MUST NOT trigger celebration
    await arPage.evaluate(() => window.drawMarker('kentang'))
    await arPage.getByRole('heading', { name: 'Kenthang', exact: true }).waitFor({ timeout: 25000 })
    await arPage.getByRole('button', { name: 'Sudah paham', exact: true }).click()
    await arPage.waitForTimeout(250)
    assert.equal((await getEvents(arPage)).length, 0, 'AR 5 -> 6 must NOT trigger celebration')

    // Clear marker, then 6 -> 7 (bayam): MUST trigger strictly 1 milestone above AR overlay
    await arPage.evaluate(() => window.drawMarker(null))
    await arPage.waitForTimeout(300)
    await arPage.evaluate(() => window.drawMarker('bayam'))
    await arPage.getByRole('heading', { name: 'Bayem', exact: true }).waitFor({ timeout: 25000 })
    await arPage.getByRole('button', { name: 'Sudah paham', exact: true }).click()

    await arPage.locator('[data-celebration-id]').waitFor({ state: 'visible', timeout: 3000 })
    const arEvents = await getEvents(arPage)
    assert.equal(arEvents.length, 1, 'AR 6 -> 7 must trigger strictly 1 celebration')
    assert.equal(arEvents[0].tier, 'milestone')
    assert.equal(arEvents[0].hasCanvas, true)
    assert.equal(arEvents[0].pointerEvents, 'none')
    assert.equal(arEvents[0].ariaHidden, 'true')
    const arLayerZ = await arPage.evaluate(() => Number(getComputedStyle(document.querySelector('.camera-stage')).zIndex) || 0)
    assert.ok(arEvents[0].zIndex > arLayerZ, `Celebration z-index (${arEvents[0].zIndex}) must exceed AR overlay (${arLayerZ})`)

    // Confirm pointer interactions are NOT blocked while celebration is active
    await arPage.getByRole('button', { name: 'Mulai tantangan', exact: true }).click()
    await arPage.getByRole('heading', { name: 'Ingat kosakatanya?', exact: true }).waitFor({ timeout: 5000 })
    console.log('PASS [ar-6-to-7-only-milestone-and-above-ar-overlay]')

    // =========================================================================
    // 2. Vocabulary Assessment Completion: questions 1..6 = 0; completion = 1 milestone; reload = 0
    // =========================================================================
    const meanings = ['Cabai', 'Tomat', 'Pisang', 'Bawang merah', 'Bawang putih', 'Kentang', 'Bayam']
    // Wait for previous AR celebration to finish clearing
    await arPage.locator('[data-celebration-id]').waitFor({ state: 'hidden', timeout: 3500 })

    for (let i = 0; i < meanings.length; i++) {
      await arPage.getByRole('button', { name: meanings[i], exact: true }).click()
      const isLast = i === meanings.length - 1
      if (!isLast) {
        assert.equal((await getEvents(arPage)).length, 1, `Individual answer ${i} must not trigger celebration`)
        await arPage.getByRole('button', { name: 'Soal berikutnya', exact: true }).click()
        assert.equal((await getEvents(arPage)).length, 1)
      } else {
        // Answering question 7 alone doesn't trigger until "Selesaikan tantangan" advances to completion screen
        assert.equal((await getEvents(arPage)).length, 1)
        await arPage.getByRole('button', { name: 'Selesaikan tantangan', exact: true }).click()
      }
    }

    await arPage.getByRole('heading', { name: 'Siap ke pasar!', exact: true }).waitFor({ timeout: 5000 })
    await arPage.locator('[data-celebration-id]').waitFor({ state: 'visible', timeout: 3000 })
    if (shotDir) {
      await arPage.waitForTimeout(350)
      await arPage.screenshot({ path: path.join(shotDir, 'milestone-assessment-1280x720.png') })
    }
    const assessEvents = await getEvents(arPage)
    assert.equal(assessEvents.length, 2, 'Assessment completion must add strictly 1 milestone')
    assert.equal(assessEvents[1].tier, 'milestone')

    // Reloading completed assessment checkpoint must NOT replay celebration
    await arPage.reload({ waitUntil: 'networkidle' })
    await arPage.getByRole('heading', { name: 'Siap ke pasar!', exact: true }).waitFor({ timeout: 5000 })
    await arPage.waitForTimeout(300)
    assert.equal((await getEvents(arPage)).length, 0, 'Reloading completed assessment must not replay celebration')
    console.log('PASS [assessment-completion-single-milestone-and-no-replay]')
    await arCtx.close()

    // =========================================================================
    // 3. VR Market: First Seller = 1 milestone, Second Seller = 1 finale ONLY, Reload = 0
    // =========================================================================
    const vrCtx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' })
    const vrPage = await vrCtx.newPage()
    vrPage.on('pageerror', e => errors.push('vr pageerror: ' + e.message))
    vrPage.on('console', m => { if (m.type() === 'error') errors.push('vr console: ' + m.text()) })
    await installCelebrationRecorder(vrPage)

    await seed(vrPage, {
      version: 1,
      stage: 'vr-exploration',
      completedVocabulary: allVocab,
      correctVocabulary: 7,
      vocabularyAttempts: allVocab.map(id => [id]),
      marketHelpSeen: true,
      marketScene: 'kios-sayur',
    })
    await vrPage.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    assert.equal((await getEvents(vrPage)).length, 0)

    // Complete first seller (Bu Sari) -> strictly 1 milestone above VR overlay
    await vrPage.locator('.market-panorama [data-seller="bu-sari"]').click()
    await completeSellerTurns(vrPage, 'Bu Sari', sariAnswers, 0)
    await vrPage.getByRole('heading', { name: 'Transaksi Bu Sari selesai!', exact: true }).waitFor({ timeout: 5000 })
    await vrPage.locator('[data-celebration-id]').waitFor({ state: 'visible', timeout: 3000 })
    const firstSellerEvents = await getEvents(vrPage)
    assert.equal(firstSellerEvents.length, 1, 'First seller completion must trigger strictly 1 celebration')
    assert.equal(firstSellerEvents[0].tier, 'milestone')
    const vrLayerZ = await vrPage.evaluate(() => Number(getComputedStyle(document.querySelector('.market-explorer')).zIndex) || 0)
    assert.ok(firstSellerEvents[0].zIndex > vrLayerZ, `Celebration z-index (${firstSellerEvents[0].zIndex}) must exceed VR overlay (${vrLayerZ})`)

    // Click next action IMMEDIATELY while celebration is active (proves non-blocking)
    await vrPage.getByRole('button', { name: 'Lanjut menjelajah pasar', exact: true }).click()
    await vrPage.locator('.market-guidance').getByRole('button', { name: 'Kios Buah', exact: true }).click()
    await vrPage.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })

    // Complete second seller (Pak Budi) -> strictly 1 FINALE only (no duplicate milestone!)
    await vrPage.locator('.market-panorama [data-seller="pak-budi"]').click()
    await completeSellerTurns(vrPage, 'Pak Budi', budiAnswers, 1)
    await vrPage.getByRole('heading', { name: 'Titipan Ibu lengkap!', exact: true }).waitFor({ timeout: 5000 })
    await vrPage.locator('[data-celebration-id]').waitFor({ state: 'visible', timeout: 3000 })
    if (shotDir) {
      await vrPage.waitForTimeout(380)
      await vrPage.screenshot({ path: path.join(shotDir, 'finale-vr-mission-1280x720.png') })
    }
    const secondSellerEvents = await getEvents(vrPage)
    assert.equal(secondSellerEvents.length, 2, 'Second seller must fire strictly 1 finale (total 2 events, no extra milestone)')
    assert.equal(secondSellerEvents[1].tier, 'finale')
    assert.equal(secondSellerEvents[1].hasCanvas, true)
    assert.equal(await vrPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false)

    // Wait for finale to self-clear cleanly
    await vrPage.locator('[data-celebration-id]').waitFor({ state: 'hidden', timeout: 3500 })

    // Reload completed mission checkpoint -> ZERO replayed celebrations
    await vrPage.reload({ waitUntil: 'networkidle' })
    await vrPage.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    await vrPage.waitForTimeout(300)
    assert.equal((await getEvents(vrPage)).length, 0, 'Reloading completed VR mission must not replay celebrations')
    console.log('PASS [vr-first-seller-milestone-second-seller-finale-and-no-replay]')
    await vrCtx.close()

    // =========================================================================
    // 4. Reduced Motion + Mobile 390x844 Layout Verification
    // =========================================================================
    const rmCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const rmPage = await rmCtx.newPage()
    rmPage.on('pageerror', e => errors.push('rm pageerror: ' + e.message))
    rmPage.on('console', m => { if (m.type() === 'error') errors.push('rm console: ' + m.text()) })
    await installCelebrationRecorder(rmPage)

    await seed(rmPage, {
      version: 1,
      stage: 'vr-exploration',
      completedVocabulary: allVocab,
      correctVocabulary: 7,
      vocabularyAttempts: allVocab.map(id => [id]),
      marketHelpSeen: true,
      marketScene: 'kios-buah',
      mission: {
        sellers: {
          'bu-sari': { step: 4, attempts: [[0], [1], [2], [1]] },
          'pak-budi': { step: 0, attempts: [] },
        },
      },
    })
    await rmPage.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    await rmPage.locator('.market-panorama [data-seller="pak-budi"]').click()
    await completeSellerTurns(rmPage, 'Pak Budi', budiAnswers, 0)

    await rmPage.locator('[data-celebration-id]').waitFor({ state: 'visible', timeout: 3000 })
    if (shotDir) {
      await rmPage.screenshot({ path: path.join(shotDir, 'reduced-motion-mobile-390x844.png') })
    }
    const rmEvents = await getEvents(rmPage)
    assert.equal(rmEvents.length, 1)
    assert.equal(rmEvents[0].tier, 'finale')
    assert.equal(rmEvents[0].reducedMotion, 'true')
    assert.equal(rmEvents[0].hasCanvas, false, 'Reduced motion must NOT render flying canvas particles')
    assert.equal(rmEvents[0].hasBadge, true, 'Reduced motion must render restrained static badge')
    assert.equal(rmEvents[0].pointerEvents, 'none')
    assert.equal(await rmPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, 'Mobile 390x844 must not overflow')
    await rmPage.locator('[data-celebration-id]').waitFor({ state: 'hidden', timeout: 3500 })
    console.log('PASS [reduced-motion-static-badge-and-mobile-390x844]')
    await rmCtx.close()

    assert.deepEqual(errors, [], 'Zero console/page errors expected: ' + errors.join('; '))
    console.log('Stage 3 celebration browser suite passed (4/4 groups, 12/12 criteria)')
  } finally {
    await browser.close()
  }
})().catch(err => {
  console.error(err)
  process.exit(1)
})
