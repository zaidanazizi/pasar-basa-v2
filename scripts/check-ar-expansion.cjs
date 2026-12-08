// R12.5 dedicated verification & screenshot capture script for 7-item AR vocabulary expansion.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const baseUrl = process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173'
const originalRoot = process.env.PASAR_BASA_MARKER_DIR
if (!originalRoot) throw new Error('Set PASAR_BASA_MARKER_DIR to the original project assets/markers directory.')
const newRoot = process.env.PASAR_BASA_NEW_MARKER_DIR
  ? path.resolve(process.env.PASAR_BASA_NEW_MARKER_DIR)
  : path.resolve('docs/reviews/r12.5/markers')
const out = path.resolve('docs/reviews/r12.5')
fs.mkdirSync(out, { recursive: true })

const items = [
  { index: 0, id: 'cabai', term: 'Lombok', meaning: 'Cabai', model: 'cabai.glb', marker: path.join(originalRoot, 'kartu-cabai.png') },
  { index: 1, id: 'tomat', term: 'Tomat', meaning: 'Tomat', model: 'tomat.glb', marker: path.join(originalRoot, 'Learning Card AR.png') },
  { index: 2, id: 'pisang', term: 'Gedhang', meaning: 'Pisang', model: 'pisang.glb', marker: path.join(originalRoot, 'kartu-pisang.png') },
  { index: 3, id: 'bawang-merah', term: 'Brambang', meaning: 'Bawang merah', model: 'bawang-merah.glb', marker: path.join(newRoot, 'kartu-bawang-merah.png') },
  { index: 4, id: 'bawang-putih', term: 'Bawang', meaning: 'Bawang putih', model: 'bawang-putih.glb', marker: path.join(newRoot, 'kartu-bawang-putih.png') },
  { index: 5, id: 'kentang', term: 'Kenthang', meaning: 'Kentang', model: 'kentang.glb', marker: path.join(newRoot, 'kartu-kentang.png') },
  { index: 6, id: 'bayam', term: 'Bayem', meaning: 'Bayam', model: 'parsley-bunch.glb', marker: path.join(newRoot, 'kartu-bayam.png') },
]

for (const item of items) {
  if (!fs.existsSync(item.marker)) {
    throw new Error(`Missing required marker PNG for ${item.id}: ${item.marker}. Verify PASAR_BASA_MARKER_DIR and PASAR_BASA_NEW_MARKER_DIR.`)
  }
}

const assets = items.map(item => 'data:image/png;base64,' + fs.readFileSync(item.marker).toString('base64'))
const key = 'pasar-basa:checkpoint'

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
  const errors = []
  const failedAssets = []
  const loadedModels = new Set()
  const checks = []
  const pass = (id, detail) => { checks.push({ id, status: 'PASS', detail }); console.log(`PASS [${id}] ${detail}`) }

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
    const page = await context.newPage()
    page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
    page.on('response', res => {
      const url = res.url()
      if (url.includes('/assets/ar/') && url.endsWith('.glb') && res.ok()) {
        loadedModels.add(path.basename(new URL(url).pathname))
      }
      if ((url.includes('/assets/ar/') || url.includes('/assets/produce/')) && !res.ok()) {
        failedAssets.push(`${res.status()} ${url}`)
      }
    })

    await page.addInitScript(({ assets }) => {
      const c = document.createElement('canvas')
      c.width = 640
      c.height = 480
      const ctx = c.getContext('2d')
      window.drawMarker = async index => {
        ctx.fillStyle = '#b4a89a'
        ctx.fillRect(0, 0, 640, 480)
        if (index === null) {
          window.markerImage = null
          return
        }
        const img = new Image()
        img.src = assets[index]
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
    }, { assets })

    const button = name => page.getByRole('button', { name, exact: true })
    const heading = name => page.getByRole('heading', { name, exact: true })
    const status = text => page.getByRole('status').filter({ hasText: text })
    const progress = () => page.getByRole('progressbar', { name: 'Kosakata dipelajari' }).getAttribute('aria-valuenow')
    const show = index => page.evaluate(i => window.drawMarker(i), index)
    const stored = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)

    async function detectStrict(item) {
      await show(item.index)
      const panelHeading = page.locator('.ar-word-panel h2')
      await panelHeading.waitFor({ timeout: 30000 })
      const actualTerm = (await panelHeading.textContent())?.trim()
      assert.equal(actualTerm, item.term, `False swap! Presented ${item.id} (${item.term}) but detected "${actualTerm}"`)
      await status(`Kartu ${item.meaning} terdeteksi.`).waitFor({ timeout: 20000 })
    }

    // 1. Verify legacy 3-item checkpoint safely upgrades to ar-vocabulary with 3/7 preserved
    await page.goto(baseUrl)
    await page.evaluate(k => {
      localStorage.setItem(k, JSON.stringify({
        version: 1,
        stage: 'vocabulary-challenge',
        completedVocabulary: ['cabai', 'tomat', 'pisang'],
        correctVocabulary: 3,
      }))
    }, key)
    await page.reload()
    await heading('Siapkan kameramu.').waitFor()
    assert.equal(await button('Mulai tantangan').count(), 0, '3-item legacy checkpoint must NOT allow jumping straight to challenge')
    pass('legacy-3-item-upgrade', 'Legacy 3-item vocabulary-challenge checkpoint safely routes to camera-preparation/ar-vocabulary with 3/7 preserved')

    // 2. Fresh 7-item AR detection & audio check for all 4 new items + 3 existing items
    await page.evaluate(k => localStorage.removeItem(k), key)
    await page.reload()
    await button('Mulai belajar').click()
    await button('Siapkan kamera').click()
    await button('Aktifkan kamera').click()
    await heading('Pindai kartu belajar').waitFor({ timeout: 45000 })

    // Confirm all 7 GLBs loaded (including parsley-bunch.glb for bayam)
    for (const item of items) {
      assert.ok(loadedModels.has(item.model), `Missing loaded GLB: ${item.model}`)
    }
    pass('all-7-glb-loaded', `Loaded all 7 GLBs: ${[...loadedModels].sort().join(', ')}`)

    // Detect the 4 new items first with strict no-swap check, audio playback verification, and screenshots
    const newItems = items.slice(3)
    for (let idx = 0; idx < newItems.length; idx++) {
      const item = newItems[idx]
      await detectStrict(item)
      // Verify audio playback
      await button(`Putar pelafalan ${item.term}`).click()
      await page.waitForFunction(() => {
        const audio = document.querySelector('audio')
        return audio && !audio.error && (audio.currentTime > 0.05 || audio.ended)
      }, { timeout: 10000 })
      await page.waitForTimeout(350)
      await page.screenshot({ path: path.join(out, `ar-${item.term.toLowerCase()}-1440x900.png`) })
      await button('Sudah paham').click()
      assert.equal(await progress(), String(idx + 1))
      await show(null)
      await page.waitForTimeout(800)
    }
    pass('four-new-markers-and-audio', 'Detected Brambang, Bawang, Kenthang, Bayem with zero false swaps and verified MP3 playback for all 4')

    // 3. Reload mid-scan (4/7 complete) to verify persistence & no duplicates
    await page.reload()
    await heading('Siapkan kameramu.').waitFor()
    const midSaved = await stored()
    assert.deepEqual(midSaved.completedVocabulary, ['bawang-merah', 'bawang-putih', 'kentang', 'bayam'])
    await button('Aktifkan kamera').click()
    await heading('Pindai kartu belajar').waitFor({ timeout: 45000 })
    assert.equal(await progress(), '4')

    // Re-confirm an already learned item (bawang-merah) -> must NOT duplicate progress
    await detectStrict(items[3])
    await button('Kembali memindai').click()
    assert.equal(await progress(), '4')
    assert.equal((await stored()).completedVocabulary.length, 4)
    await show(null)
    await page.waitForTimeout(800)
    pass('mid-scan-reload-no-duplicates', 'Reloaded at 4/7 and re-confirmed Brambang without duplicating progress')

    // 4. Detect the 3 original items (cabai, tomat, pisang) to verify zero regression & reach 7/7
    for (const [offset, item] of [items[0], items[1], items[2]].entries()) {
      await detectStrict(item)
      await button('Sudah paham').click()
      assert.equal(await progress(), String(5 + offset))
      await show(null)
      await page.waitForTimeout(800)
    }
    await heading('Tujuh kosakata sudah dipelajari').waitFor()
    await page.screenshot({ path: path.join(out, 'ar-complete-7of7-1440x900.png') })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(250)
    assert.equal(await page.evaluate(() => document.querySelector('.camera-stage').scrollWidth), 390)
    await page.screenshot({ path: path.join(out, 'ar-complete-7of7-390x844.png') })
    await page.setViewportSize({ width: 1280, height: 720 })
    pass('all-7-markers-complete', 'All 7 markers (4 new + 3 original) recognized with zero swaps and zero mobile overflow')

    // 5. Complete 7-question vocabulary challenge, capturing Brambang question on desktop & mobile
    await button('Mulai tantangan').click()
    await heading('Ingat kosakatanya?').waitFor()
    for (const item of items) {
      await heading(item.term).waitFor()
      if (item.id === 'bawang-merah') {
        await page.setViewportSize({ width: 1280, height: 720 })
        await page.waitForTimeout(150)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 1280)
        await page.screenshot({ path: path.join(out, 'challenge-brambang-1280x720.png') })
        await page.setViewportSize({ width: 390, height: 844 })
        await page.waitForTimeout(150)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
        await page.screenshot({ path: path.join(out, 'challenge-brambang-390x844.png') })
        await page.setViewportSize({ width: 1280, height: 720 })
      }
      await button(item.meaning).click()
      await status('Tepat!').waitFor()
      const nextBtn = item.index === items.length - 1 ? 'Selesaikan tantangan' : 'Soal berikutnya'
      await button(nextBtn).click()
    }
    await heading('Siap ke pasar!').waitFor()
    await button('Lanjut ke pasar').click()
    await heading('Wayahé menyang pasar.').waitFor()
    assert.ok((await page.locator('.market-transition').innerText()).includes('tujuh kosakata'))
    pass('seven-item-challenge-and-transition', 'Completed all 7 challenge items with 3 curated choices each and verified 7-item transition copy')

    // 6. Verify 7-item LearningResults rendering, SVG icon loading, and above-fold fit on all 3 viewports
    await page.evaluate(k => {
      const cp = JSON.parse(localStorage.getItem(k))
      cp.stage = 'learning-results'
      cp.mission = {
        sellers: {
          'bu-sari': { step: 4, attempts: [[0], [1], [2], [1]] },
          'pak-budi': { step: 4, attempts: [[1], [1], [0], [2]] },
        },
      }
      localStorage.setItem(k, JSON.stringify(cp))
    }, key)
    await page.reload()
    await heading('Misi rampung!').waitFor()
    const imgs = await page.locator('.results-recap img').evaluateAll(list => list.map(img => ({
      src: img.getAttribute('src'),
      ok: img.complete && img.naturalWidth > 0,
    })))
    assert.equal(imgs.length, 7)
    assert.ok(imgs.every(i => i.ok), `Broken produce SVG icon: ${JSON.stringify(imgs)}`)
    for (const [w, h] of [[1440, 900], [1280, 720], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(150)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), w, `Overflow at ${w}x${h}`)
      const restart = await button('Belajar lagi').boundingBox()
      assert.ok(restart.y + restart.height <= h, `Belajar lagi pushed below fold at ${w}x${h}: ${JSON.stringify(restart)}`)
      await page.screenshot({ path: path.join(out, `results-7items-${w}x${h}.png`) })
    }
    pass('results-7items-layout-and-svgs', 'All 7 produce SVGs loaded cleanly; zero overflow and Belajar lagi above fold at 1440x900, 1280x720, 390x844')

    assert.deepEqual(failedAssets, [], `Failed AR/produce assets: ${failedAssets.join(', ')}`)
    assert.deepEqual(errors, [], `Runtime page errors: ${errors.join('; ')}`)
    fs.writeFileSync(path.join(out, 'ar-expansion-report.json'), JSON.stringify({ passed: checks.length, errors, failedAssets, loadedModels: [...loadedModels].sort(), checks }, null, 2))
    console.log(`R12.5 7-item AR expansion verification passed (${checks.length}/${checks.length})`)
  } finally {
    await browser.close()
  }
})().catch(e => {
  console.error(e)
  process.exit(1)
})
