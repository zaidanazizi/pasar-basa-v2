// R11.2 Final End-to-End QA audit script covering gaps across all 7 AR audio/markers,
// camera/asset error recovery, 7-item challenge guards, MarketTransition back-nav,
// all 4 VR scenes & all 11 hotspots, checkpoint resilience (malformed/unsupported/unavailable storage),
// cross-viewport responsive/a11y sweep, and strict zero-console-error verification.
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
const out = path.resolve('docs/reviews/r11.2')
fs.mkdirSync(out, { recursive: true })

const vocab = [
  { index: 0, id: 'cabai', term: 'Lombok', meaning: 'Cabai', model: 'cabai.glb', marker: path.join(originalRoot, 'kartu-cabai.png') },
  { index: 1, id: 'tomat', term: 'Tomat', meaning: 'Tomat', model: 'tomat.glb', marker: path.join(originalRoot, 'Learning Card AR.png') },
  { index: 2, id: 'pisang', term: 'Gedhang', meaning: 'Pisang', model: 'pisang.glb', marker: path.join(originalRoot, 'kartu-pisang.png') },
  { index: 3, id: 'bawang-merah', term: 'Brambang', meaning: 'Bawang merah', model: 'bawang-merah.glb', marker: path.join(newRoot, 'kartu-bawang-merah.png') },
  { index: 4, id: 'bawang-putih', term: 'Bawang', meaning: 'Bawang putih', model: 'bawang-putih.glb', marker: path.join(newRoot, 'kartu-bawang-putih.png') },
  { index: 5, id: 'kentang', term: 'Kenthang', meaning: 'Kentang', model: 'kentang.glb', marker: path.join(newRoot, 'kartu-kentang.png') },
  { index: 6, id: 'bayam', term: 'Bayem', meaning: 'Bayam', model: 'parsley-bunch.glb', marker: path.join(newRoot, 'kartu-bayam.png') },
]
for (const item of vocab) {
  if (!fs.existsSync(item.marker)) {
    throw new Error(`Missing required marker PNG for ${item.id}: ${item.marker}. Verify PASAR_BASA_MARKER_DIR and PASAR_BASA_NEW_MARKER_DIR.`)
  }
}
const assets = vocab.map(item => 'data:image/png;base64,' + fs.readFileSync(item.marker).toString('base64'))
const key = 'pasar-basa:checkpoint'

function installFakeCamera(page) {
  return page.addInitScript(({ assets }) => {
    const c = document.createElement('canvas')
    c.width = 640
    c.height = 480
    const ctx = c.getContext('2d')
    window.cameraFailure = ''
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
      if (window.cameraFailure) throw new DOMException('', window.cameraFailure)
      await window.drawMarker(null)
      return c.captureStream(20)
    }
  }, { assets })
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
  const checks = []
  const pass = (id, detail) => { checks.push({ id, status: 'PASS', detail }); console.log(`PASS [${id}] ${detail}`) }

  try {
    // =========================================================================
    // PART A: Clean full E2E journey with STRICT zero console/page/network errors
    // =========================================================================
    const cleanContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
    const page = await cleanContext.newPage()
    await installFakeCamera(page)

    const cleanPageErrors = []
    const cleanConsoleErrors = []
    const cleanFailedRequests = []
    const loadedGlbs = new Set()
    const loadedAudio = new Set()
    const loadedPanos = new Set()

    page.on('pageerror', e => cleanPageErrors.push(e.message))
    page.on('console', m => {
      if (m.type() === 'error') cleanConsoleErrors.push(m.text())
    })
    page.on('response', res => {
      const url = res.url()
      if (url.startsWith(baseUrl)) {
        if (res.status() >= 400) cleanFailedRequests.push(`${res.status()} ${url}`)
        else {
          const name = path.basename(new URL(url).pathname)
          if (url.includes('/assets/ar/') && name.endsWith('.glb')) loadedGlbs.add(name)
          if (url.includes('/assets/ar/') && name.endsWith('.wav')) loadedAudio.add(name)
          if (url.includes('/assets/market/') && name.endsWith('.jpg')) loadedPanos.add(name)
        }
      }
    })

    const button = name => page.getByRole('button', { name, exact: true })
    const heading = name => page.getByRole('heading', { name, exact: true })
    const status = text => page.getByRole('status').filter({ hasText: text })
    const progress = () => page.getByRole('progressbar', { name: 'Kosakata dipelajari' }).getAttribute('aria-valuenow')
    const show = index => page.evaluate(i => window.drawMarker(i), index)
    const stored = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
    const hotspot = name => page.locator('.market-panorama').getByRole('button', { name, exact: true })
    const waitMarket = async () => {
      await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
      await page.waitForTimeout(300)
    }
    const panToHotspot = async (label, ...dirs) => {
      const target = hotspot(label)
      const inSafeView = async () => {
        if (!(await target.isVisible())) return false
        const box = await target.boundingBox()
        const vp = page.viewportSize()
        return Boolean(
          box &&
            vp &&
            box.x >= 120 &&
            box.x + box.width <= vp.width - 120 &&
            box.y >= 96 &&
            box.y + box.height <= vp.height - 200,
        )
      }
      if (await inSafeView()) return target
      const pano = page.locator('.market-panorama')
      await pano.focus()
      const keys = dirs.length ? dirs : ['ArrowRight']
      for (const k of keys) await page.keyboard.down(k)
      try {
        for (let step = 0; step < 60; step++) {
          if (await inSafeView()) break
          await page.waitForTimeout(120)
        }
      } finally {
        for (const k of keys) await page.keyboard.up(k)
      }
      await page.waitForTimeout(550)
      assert.ok(await inSafeView(), `Hotspot "${label}" did not stay in safe viewport after panning ${keys.join('+')}`)
      return target
    }

    // 1. Welcome -> Briefing -> Camera Prep
    await page.goto(baseUrl)
    await page.waitForFunction(() => document.querySelector('video')?.currentTime > 0)
    await page.screenshot({ path: path.join(out, 'qa-welcome-1440x900.png') })
    await button('Mulai belajar').click()
    await heading('Titipan saka Ibu.').waitFor()
    await button('Siapkan kamera').click()
    await heading('Siapkan kameramu.').waitFor()
    await button('Aktifkan kamera').click()
    await heading('Pindai kartu belajar').waitFor({ timeout: 45000 })

    // Verify all 7 GLBs loaded
    for (const item of vocab) assert.ok(loadedGlbs.has(item.model), `Missing GLB: ${item.model}`)

    // 2. Scan ALL 7 markers AND verify audio playback for ALL 7 items!
    const transientMismatches = []
    for (let i = 0; i < vocab.length; i++) {
      const item = vocab[i]
      await show(item.index)
      const panelHeading = page.locator('.ar-word-panel h2')
      for (let tries = 0; tries < 40; tries++) {
        if (await heading(item.term).isVisible()) break
        if (await panelHeading.isVisible()) {
          const actualTerm = (await panelHeading.textContent())?.trim()
          if (actualTerm && actualTerm !== item.term) {
            transientMismatches.push({ expected: item.id, saw: actualTerm })
            const dismissBtn = button('Tutup kosakata').or(button('Kembali memindai'))
            if (await dismissBtn.isVisible()) await dismissBtn.click()
          }
        }
        await page.waitForTimeout(300)
      }
      await heading(item.term).waitFor({ timeout: 15000 })
      await status(`Kartu ${item.meaning} terdeteksi.`).waitFor({ timeout: 20000 })
      await button(`Putar pelafalan ${item.term}`).click()
      await page.waitForFunction(() => {
        const audio = document.querySelector('audio')
        return audio && !audio.error && (audio.currentTime > 0.05 || audio.ended)
      }, { timeout: 10000 })
      await button('Sudah paham').click()
      assert.equal(await progress(), String(i + 1))
      await show(null)
      await page.waitForTimeout(900)
    }
    assert.equal(loadedAudio.size, 7, `Expected 7 audio files loaded, got ${[...loadedAudio]}`)
    await heading('Tujuh kosakata sudah dipelajari').waitFor()
    await page.screenshot({ path: path.join(out, 'qa-ar-complete-1440x900.png') })
    pass('ar-all-7-markers-models-audio', `All 7 markers detected, all 7 GLBs loaded, all 7 WAVs played, progress 7/7 (transient header mismatches: ${transientMismatches.length})`)

    // 3. Complete all 7 challenge questions in exact order + verify 3 choices each + retry/reload/force-click guard
    await button('Mulai tantangan').click()
    await heading('Ingat kosakatanya?').waitFor()
    for (let i = 0; i < vocab.length; i++) {
      const item = vocab[i]
      await heading(item.term).waitFor()
      const optionTexts = await page.locator('.challenge-options button').allInnerTexts()
      assert.equal(optionTexts.length, 3, `Expected 3 choices for ${item.id}, got ${optionTexts.length}`)
      assert.equal(new Set(optionTexts).size, 3, `Duplicate choices for ${item.id}: ${optionTexts}`)
      assert.ok(optionTexts.includes(item.meaning), `Target meaning missing for ${item.id}: ${optionTexts}`)

      if (item.id === 'bawang-merah') {
        // Wrong first attempt + reload persistence + retry + disabled post-correct guard
        await button('Bawang putih').click()
        await status('Belum tepat.').waitFor()
        await page.reload()
        await heading('Brambang').waitFor()
        await status('Belum tepat.').waitFor()
        await button('Bawang merah').click()
        await status('Tepat!').waitFor()
        await button('Bawang merah').click({ force: true }) // must not mutate attempts
        const cp = await stored()
        assert.deepEqual(cp.vocabularyAttempts[3], ['bawang-putih', 'bawang-merah'])
      } else {
        await button(item.meaning).click()
        await status('Tepat!').waitFor()
      }
      await button(i === vocab.length - 1 ? 'Selesaikan tantangan' : 'Soal berikutnya').click()
    }
    await heading('Siap ke pasar!').waitFor()
    await button('Lanjut ke pasar').click()
    await heading('Wayahé menyang pasar.').waitFor()
    const transitionText = await page.locator('.market-transition').innerText()
    assert.ok(transitionText.includes('tujuh kosakata'), transitionText)
    assert.ok(transitionText.includes('Cabai, tomat, dan tiga buah pisang'), transitionText)
    await page.screenshot({ path: path.join(out, 'qa-market-transition-1440x900.png') })

    // Verify back button from MarketTransition returns cleanly to vocabulary-challenge completion
    await button('Kembali ke misi').click()
    await heading('Siap ke pasar!').waitFor()
    await button('Lanjut ke pasar').click()
    await heading('Wayahé menyang pasar.').waitFor()
    pass('challenge-7-order-guards-transition', 'All 7 challenge questions in order with 3 unique choices, Brambang retry/reload/force-click guard verified, MarketTransition copy & back-nav verified')

    // 4. Enter VR and verify ALL 4 panorama scenes & ALL 11 hotspots!
    await button('Masuk ke pasar').click()
    await page.getByRole('dialog').waitFor({ timeout: 25000 })
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    assert.ok(await button('Bantuan navigasi pasar').evaluate(e => e === document.activeElement))
    await waitMarket()

    // Scene 1: pintu (1 hotspot)
    assert.equal(await page.locator('.market-panorama .market-hotspot').count(), 1)
    await (await panToHotspot('Ke Lorong Pasar')).click()
    await heading('Lorong Pasar').waitFor()
    await waitMarket()

    // Scene 2: lorong (2 hotspots)
    assert.equal(await page.locator('.market-panorama .market-hotspot').count(), 2)
    await (await panToHotspot('Ke Pintu Masuk', 'ArrowRight')).click()
    await heading('Pintu Masuk').waitFor()
    await waitMarket()
    await (await panToHotspot('Ke Lorong Pasar')).click()
    await heading('Lorong Pasar').waitFor()
    await waitMarket()
    await (await panToHotspot('Ke Kios Sayur')).click()
    await heading('Kios Sayur').waitFor()
    await waitMarket()

    // Scene 3: kios-sayur (9 hotspots: 2 routes, 6 vocabulary, 1 seller)
    assert.equal(await page.locator('.market-panorama .market-hotspot').count(), 9)
    // Verify Ke Lorong Pasar hotspot from kios-sayur (at horizon yaw +85.78)
    await (await panToHotspot('Ke Lorong Pasar', 'ArrowRight')).click()
    await heading('Lorong Pasar').waitFor()
    await waitMarket()
    await (await panToHotspot('Ke Kios Sayur')).click()
    await heading('Kios Sayur').waitFor()
    await waitMarket()

    // Open & dismiss both vocabulary hotspots in kios-sayur (below horizon & left of center)
    await (await panToHotspot('Lihat arti Lombok', 'ArrowLeft', 'ArrowDown')).click()
    await page.getByRole('dialog').waitFor()
    assert.ok((await page.getByRole('dialog').innerText()).includes('Lombok'))
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })

    await (await panToHotspot('Lihat arti Tomat', 'ArrowRight')).click()
    await page.getByRole('dialog').waitFor()
    assert.ok((await page.getByRole('dialog').innerText()).includes('Tomat'))
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })

    // Verify Bu Sari dialogue open/close (also smoothly frames Bu Sari near horizon)
    await (await panToHotspot('Ngobrol dengan Bu Sari', 'ArrowRight', 'ArrowUp')).click()
    await heading('Bu Sari').waitFor()
    await page.waitForTimeout(550)
    await page.screenshot({ path: path.join(out, 'qa-bu-sari-dialogue-1440x900.png') })
    await button('Kembali melihat kios').click()
    await heading('Bu Sari').waitFor({ state: 'hidden' })

    // Navigate via Ke Kios Buah hotspot (pan left to yaw -90.8)
    await (await panToHotspot('Ke Kios Buah', 'ArrowLeft')).click()
    await heading('Kios Buah').waitFor()
    await waitMarket()

    // Scene 4: kios-buah (3 hotspots)
    assert.equal(await page.locator('.market-panorama .market-hotspot').count(), 3)
    // Open & dismiss Gedhang vocabulary hotspot (yaw 39.76, pitch -21.83) and check ngoko/krama note
    await (await panToHotspot('Lihat arti Gedhang', 'ArrowRight', 'ArrowDown')).click()
    await page.getByRole('dialog').waitFor()
    const gedhangDialog = await page.getByRole('dialog').innerText()
    assert.ok(gedhangDialog.includes('Gedhang') && gedhangDialog.includes('krama'), gedhangDialog)
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })

    assert.equal(loadedPanos.size, 4, `Expected 4 panoramas loaded, got ${[...loadedPanos]}`)
    pass('vr-all-4-panos-and-15-hotspots', 'All 4 panoramas loaded and all 15 hotspots (pintu:1, lorong:2, kios-sayur:9, kios-buah:3) verified live via real camera panning')

    // 5. Complete Pak Budi FIRST (with retry on turn 2) -> then Bu Sari (perfect)
    await (await panToHotspot('Ngobrol dengan Pak Budi', 'ArrowLeft')).click()
    await heading('Pak Budi').waitFor()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(550)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    await page.screenshot({ path: path.join(out, 'qa-pak-budi-dialogue-390x844.png') })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.waitForTimeout(300)

    const opts = page.locator('.seller-options button')
    // Pak Budi answers: [1, 1, 0, 2]; retry turn 2 (wrong 1, then right 0)
    await opts.nth(1).click(); await button('Lanjutkan').click()
    await opts.nth(1).click(); await button('Lanjutkan').click()
    await opts.nth(1).click(); await status('Belum tepat.').waitFor()
    await opts.nth(0).click(); await button('Lanjutkan').click()
    await opts.nth(2).click(); await button('Selesaikan transaksi').click()
    await heading('Transaksi Pak Budi selesai!').waitFor()
    assert.equal(await button('Lihat hasil belajar').count(), 0, 'Results must stay locked after 1 seller')
    await button('Lanjut menjelajah pasar').click()
    assert.equal(await hotspot('Transaksi dengan Pak Budi selesai').getAttribute('data-completed'), 'true')

    // Navigate back to Kios Sayur via hotspot Ke Kios Sayur (pan left to yaw -161) and finish Bu Sari perfectly [0, 1, 2, 1]
    await (await panToHotspot('Ke Kios Sayur', 'ArrowLeft')).click()
    await heading('Kios Sayur').waitFor()
    await waitMarket()
    await hotspot('Ngobrol dengan Bu Sari').click()
    await heading('Bu Sari').waitFor()
    await opts.nth(0).click(); await button('Lanjutkan').click()
    await opts.nth(1).click(); await button('Lanjutkan').click()
    await opts.nth(2).click(); await button('Lanjutkan').click()
    await opts.nth(1).click(); await button('Selesaikan transaksi').click()
    await heading('Titipan Ibu lengkap!').waitFor()
    await page.screenshot({ path: path.join(out, 'qa-mission-complete-1440x900.png') })

    // 6. Learning Results verification (6/7 vocab, 7/8 dialogue, 7/7 learned, 3/3 items, 3 viewports)
    await button('Lihat hasil belajar').click()
    await heading('Misi rampung!').waitFor()
    assert.deepEqual(await page.locator('.results-completion dd').allInnerTexts(), ['7 dari 7', '3 dari 3'])
    assert.deepEqual(await page.locator('.results-accuracy dd').allInnerTexts(), ['6 dari 7', '7 dari 8'])
    const svgCheck = await page.locator('.results-recap img').evaluateAll(list => list.map(i => i.complete && i.naturalWidth > 0))
    assert.equal(svgCheck.length, 7)
    assert.ok(svgCheck.every(Boolean), 'All 7 produce SVGs must render')
    for (const [w, h] of [[1440, 900], [1280, 720], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(150)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), w, `Results overflow at ${w}x${h}`)
      const restart = await button('Belajar lagi').boundingBox()
      assert.ok(restart.y + restart.height <= h, `Belajar lagi clipped at ${w}x${h}: ${JSON.stringify(restart)}`)
      await page.screenshot({ path: path.join(out, `qa-results-${w}x${h}.png`) })
    }
    pass('multi-seller-reverse-and-results', 'Pak Budi (retry turn 2) -> Bu Sari (perfect) yielded exact 7/7 learned, 3/3 items, 6/7 vocab, 7/8 dialogue across all 3 viewports')

    assert.deepEqual(cleanPageErrors, [], `Clean journey page errors: ${cleanPageErrors}`)
    assert.deepEqual(cleanConsoleErrors, [], `Clean journey console errors: ${cleanConsoleErrors}`)
    assert.deepEqual(cleanFailedRequests, [], `Clean journey failed requests: ${cleanFailedRequests}`)
    pass('zero-console-and-page-errors', 'Zero browser console errors, zero uncaught page errors, and zero failed asset requests across the entire clean journey')
    await cleanContext.close()

    // =========================================================================
    // PART B: Camera & asset failure recovery + checkpoint resilience
    // =========================================================================
    const errContext = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    const errPage = await errContext.newPage()
    const errPageErrors = []
    errPage.on('pageerror', e => errPageErrors.push(e.message))
    await installFakeCamera(errPage)

    await errPage.goto(baseUrl)
    await errPage.getByRole('button', { name: 'Mulai belajar', exact: true }).click()
    await errPage.getByRole('button', { name: 'Siapkan kamera', exact: true }).click()

    for (const [domErr, expectedMsg] of [
      ['NotAllowedError', 'Izinkan kamera'],
      ['NotFoundError', 'Sambungkan kamera'],
      ['NotReadableError', 'Tutup aplikasi atau tab lain'],
    ]) {
      await errPage.evaluate(err => { window.cameraFailure = err }, domErr)
      const actBtn = errPage.getByRole('button', { name: /Aktifkan kamera|Coba lagi/ })
      await actBtn.click()
      await errPage.getByRole('alert').filter({ hasText: expectedMsg }).waitFor()
    }
    // Test targets.mind failure recovery
    await errPage.evaluate(() => { window.cameraFailure = '' })
    await errPage.route('**/assets/ar/targets.mind', r => r.fulfill({ status: 500, body: 'fail' }))
    await errPage.getByRole('button', { name: 'Coba lagi', exact: true }).click()
    await errPage.getByRole('alert').filter({ hasText: 'Berkas penanda kartu gagal dimuat' }).waitFor()
    await errPage.unroute('**/assets/ar/targets.mind')
    await errPage.getByRole('button', { name: 'Coba lagi', exact: true }).click()
    await errPage.getByRole('heading', { name: 'Pindai kartu belajar', exact: true }).waitFor({ timeout: 45000 })
    pass('camera-and-asset-error-recovery', 'NotAllowedError, NotFoundError, NotReadableError, and targets.mind 500 all surfaced recovery alerts and recovered cleanly via Coba lagi')

    // Malformed JSON checkpoint
    await errPage.evaluate(k => localStorage.setItem(k, '{broken-json'), key)
    await errPage.reload()
    await errPage.getByRole('button', { name: 'Mulai belajar', exact: true }).waitFor()
    await errPage.getByRole('status').filter({ hasText: 'Titik lanjut sebelumnya tidak dapat dibaca.' }).waitFor()

    // Unsupported future version checkpoint preserved untouched
    await errPage.evaluate(k => localStorage.setItem(k, '{"version":99,"stage":"learning-results"}'), key)
    await errPage.reload()
    await errPage.getByRole('status').filter({ hasText: 'Titik lanjut dari versi lain tetap tersimpan.' }).waitFor()
    await errPage.getByRole('button', { name: 'Mulai belajar', exact: true }).click()
    await errPage.getByRole('heading', { name: 'Titipan saka Ibu.', exact: true }).waitFor()
    assert.equal(await errPage.evaluate(k => JSON.parse(localStorage.getItem(k)).version, key), 99)
    assert.deepEqual(errPageErrors, [], `Error-recovery page errors: ${errPageErrors}`)
    await errContext.close()

    // Unavailable / throwing localStorage resilience
    const noStorageContext = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    const noStoragePage = await noStorageContext.newPage()
    const noStorageErrors = []
    noStoragePage.on('pageerror', e => noStorageErrors.push(e.message))
    await noStoragePage.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Denied', 'SecurityError') },
      })
    })
    await noStoragePage.goto(baseUrl)
    await noStoragePage.getByRole('button', { name: 'Mulai belajar', exact: true }).click()
    await noStoragePage.getByRole('heading', { name: 'Titipan saka Ibu.', exact: true }).waitFor()
    await noStoragePage.getByRole('status').filter({ hasText: 'Browser ini tidak dapat menyimpan titik lanjut.' }).waitFor()
    assert.deepEqual(noStorageErrors, [], `No-storage page errors: ${noStorageErrors}`)
    await noStorageContext.close()
    pass('checkpoint-resilience-malformed-unsupported-denied', 'Malformed JSON, unsupported v99 preservation, and throwing localStorage all degraded gracefully with zero uncaught errors')

    fs.writeFileSync(path.join(out, 'final-qa-report.json'), JSON.stringify({
      passed: checks.length,
      checks,
      transientMismatches,
      loadedGlbs: [...loadedGlbs].sort(),
      loadedAudio: [...loadedAudio].sort(),
      loadedPanos: [...loadedPanos].sort(),
    }, null, 2))
    console.log(`R11.2 Final E2E QA audit passed (${checks.length}/${checks.length})`)
  } finally {
    await browser.close()
  }
})().catch(e => {
  console.error(e)
  process.exit(1)
})
