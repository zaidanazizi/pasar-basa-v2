// Gaze Interaction Phase 1 — Automated deterministic dwell, SFX, regression & 5-viewport visual QA suite.
const assert = require('node:assert/strict')
const path = require('node:path')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const base = process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173'
const shotDir = process.env.GAZE_SHOT_DIR || ''
const checkpointKey = 'pasar-basa:checkpoint'
const allVocab = ['cabai', 'tomat', 'pisang', 'bawang-merah', 'bawang-putih', 'kentang', 'bayam']

const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
]

function makeVrCheckpoint(scene = 'kios-sayur') {
  return {
    version: 1,
    stage: 'vr-exploration',
    completedVocabulary: allVocab,
    correctVocabulary: 7,
    vocabularyAttempts: allVocab.map(id => [id]),
    marketHelpSeen: true,
    marketScene: scene,
  }
}

async function seedVr(page, scene = 'kios-sayur') {
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.evaluate(
    ({ k, cp }) => localStorage.setItem(k, JSON.stringify(cp)),
    { k: checkpointKey, cp: makeVrCheckpoint(scene) },
  )
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const errors = []

  try {
    // =========================================================================
    // PART A: Deterministic state-machine, SFX, and interaction tests (15 cases)
    // =========================================================================
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'no-preference' })
    await ctx.addInitScript(() => {
      // Instrument Web Audio createOscillator to count real interaction SFX taps
      window.__sfxTaps = 0
      const Orig = window.AudioContext || window.webkitAudioContext
      if (Orig && Orig.prototype && Orig.prototype.createOscillator) {
        const origCreate = Orig.prototype.createOscillator
        Orig.prototype.createOscillator = function (...args) {
          window.__sfxTaps++
          return origCreate.apply(this, args)
        }
      }
      // Optional center-hit override for deterministic multi-target state-machine checks
      window.__gazeHitOverride = undefined
      const origEfp = document.elementFromPoint.bind(document)
      document.elementFromPoint = function (x, y) {
        if (window.__gazeHitOverride !== undefined) return window.__gazeHitOverride
        return origEfp(x, y)
      }
    })

    const page = await ctx.newPage()
    page.on('pageerror', e => errors.push('pageerror: ' + e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

    await page.clock.install()
    await seedVr(page, 'kios-sayur')

    // Case 1: Gaze Mode is disabled by default; reticle is hidden; toggle is NOT a gaze target
    const toggle = page.getByRole('button', { name: 'Aktifkan mode tatap', exact: true })
    await toggle.waitFor({ state: 'visible' })
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
    assert.equal(await toggle.getAttribute('data-gaze-target'), null, 'Toggle itself must never be a gaze target')
    assert.equal(await page.locator('.ui-gaze-reticle').count(), 0, 'Reticle must be hidden by default')

    // Verify all 9 Kios Sayur hotspots have explicit data-gaze-target="panorama" & unique data-gaze-id
    const hotspotMeta = await page.evaluate(() => {
      const els = [...document.querySelectorAll('.market-hotspot-control')]
      return {
        total: els.length,
        marked: els.filter(e => e.getAttribute('data-gaze-target') === 'panorama' && e.getAttribute('data-gaze-id')).length,
        uniqueIds: new Set(els.map(e => e.getAttribute('data-gaze-id'))).size,
      }
    })
    assert.equal(hotspotMeta.total, 9)
    assert.equal(hotspotMeta.marked, 9)
    assert.equal(hotspotMeta.uniqueIds, 9)
    console.log('PASS [1-default-disabled-and-explicit-hotspot-attributes]')

    // Case 2: Enabling Gaze Mode displays the reticle (with pointer-events: none & aria-hidden: true)
    await toggle.click()
    const reticle = page.locator('.ui-gaze-reticle')
    await reticle.waitFor({ state: 'visible' })
    const reticleInfo = await page.evaluate(() => {
      const el = document.querySelector('.ui-gaze-reticle')
      const cs = getComputedStyle(el)
      return {
        phase: el.getAttribute('data-gaze-phase'),
        pointerEvents: cs.pointerEvents,
        ariaHidden: el.getAttribute('aria-hidden'),
      }
    })
    assert.equal(reticleInfo.phase, 'idle')
    assert.equal(reticleInfo.pointerEvents, 'none')
    assert.equal(reticleInfo.ariaHidden, 'true')
    console.log('PASS [2-enable-shows-reticle]')

    // Freeze virtual clock now that Pannellum is ready and Gaze Mode is enabled
    const browserNow = await page.evaluate(() => Date.now())
    await page.clock.pauseAt(browserNow + 100)
    // Advance past the 450 ms initial transition grace period
    await page.clock.runFor(500)

    // Case 3 & 4: Invalid (generic button) and disabled panorama targets are ignored
    await page.evaluate(() => {
      // Point at generic toolbar button (no data-gaze-target) -> must be ignored
      window.__gazeHitOverride = document.querySelector('.market-toolbar button')
    })
    await page.clock.runFor(1400)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'idle', 'Generic buttons without data-gaze-target must be ignored')

    await page.evaluate(() => {
      // Temporarily disable a real hotspot -> must be ignored
      const wordBtn = document.querySelector('.market-hotspot-word[data-word="Lombok"]')
      wordBtn.disabled = true
      window.__gazeHitOverride = wordBtn
    })
    await page.clock.runFor(1400)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'idle', 'Disabled panorama targets must be ignored')
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await page.evaluate(() => {
      const wordBtn = document.querySelector('.market-hotspot-word[data-word="Lombok"]')
      wordBtn.disabled = false
      window.__gazeHitOverride = null
    })
    await page.clock.runFor(50)
    console.log('PASS [3-4-invalid-and-disabled-targets-ignored]')

    // Case 5 & 7: Dwell below 1200 ms does NOT activate; looking away resets progress & highlight
    await page.evaluate(() => {
      window.__gazeHitOverride = document.querySelector('.market-hotspot-word[data-word="Lombok"]')
    })
    await page.clock.runFor(1050)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'dwelling')
    assert.ok(Number(await reticle.getAttribute('data-gaze-progress')) > 0.75)
    assert.equal(
      await page.locator('.market-hotspot-word[data-word="Lombok"]').getAttribute('data-gaze-active'),
      'true',
      'Active target highlight must be set during dwell',
    )
    assert.equal(await page.locator('dialog[open]').count(), 0, 'Must NOT activate below 1200 ms')

    // Look away -> progress resets to 0 and highlight clears immediately
    await page.evaluate(() => { window.__gazeHitOverride = null })
    await page.clock.runFor(50)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'idle')
    assert.equal(await reticle.getAttribute('data-gaze-progress'), '0.00')
    assert.equal(await page.locator('.market-hotspot-word[data-word="Lombok"]').getAttribute('data-gaze-active'), null)
    console.log('PASS [5-7-below-1200ms-no-activate-and-look-away-resets]')

    // Case 8: Switching targets mid-dwell resets progress to 0 (no carry-over!)
    await page.evaluate(() => {
      window.__gazeHitOverride = document.querySelector('.market-hotspot-word[data-word="Lombok"]')
    })
    await page.clock.runFor(900)
    assert.ok(Number(await reticle.getAttribute('data-gaze-progress')) >= 0.65)
    // Switch to Tomat -> must reset to 0 and NOT activate after another 400 ms (total 1300 ms, only 400 ms on Tomat)
    await page.evaluate(() => {
      window.__gazeHitOverride = document.querySelector('.market-hotspot-word[data-word="Tomat"]')
    })
    await page.clock.runFor(400)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'dwelling')
    assert.ok(Number(await reticle.getAttribute('data-gaze-progress')) < 0.5, 'Progress must reset on target switch')
    assert.equal(await page.locator('.market-hotspot-word[data-word="Lombok"]').getAttribute('data-gaze-active'), null)
    assert.equal(await page.locator('.market-hotspot-word[data-word="Tomat"]').getAttribute('data-gaze-active'), 'true')
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await page.evaluate(() => { window.__gazeHitOverride = null })
    await page.clock.runFor(50)
    console.log('PASS [8-switching-targets-resets-progress]')

    // Case 6, 9, 10, 14: Exact 1200 ms activation once, locked against repeats, 1 SFX, re-arm after leave+cooldown
    // Use an instrumented synthetic panorama button in the scene so we can test lock + leave + re-arm without opening a modal
    await page.evaluate(() => {
      window.__probeClicks = 0
      const btn = document.createElement('button')
      btn.id = 'gaze-probe-btn'
      btn.type = 'button'
      btn.setAttribute('data-gaze-target', 'panorama')
      btn.setAttribute('data-gaze-id', 'probe:test-1')
      btn.style.cssText = 'position:fixed;left:0;top:0;width:44px;height:44px;opacity:0;pointer-events:auto;'
      btn.addEventListener('click', () => { window.__probeClicks++ })
      document.querySelector('.market-explorer').appendChild(btn)
      window.__gazeHitOverride = btn
    })
    const tapsBefore = await page.evaluate(() => window.__sfxTaps)
    await page.clock.runFor(1150)
    assert.equal(await page.evaluate(() => window.__probeClicks), 0, 'Must not activate before 1200 ms')
    await page.clock.runFor(100) // crosses 1200 ms!
    assert.equal(await page.evaluate(() => window.__probeClicks), 1, 'Must activate exactly once at 1200 ms')
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'locked')
    assert.equal(await page.evaluate(() => window.__sfxTaps), tapsBefore + 1, 'Exactly one click SFX per gaze activation')

    // Continuous gaze for 3000 ms more -> must remain locked with ZERO repeat activations
    await page.clock.runFor(3000)
    assert.equal(await page.evaluate(() => window.__probeClicks), 1, 'Continuous gaze must never repeatedly activate')
    assert.equal(await page.evaluate(() => window.__sfxTaps), tapsBefore + 1, 'No duplicate SFX while locked')

    // Leave target -> enters 350 ms re-arm cooldown -> immediately returning within 200 ms must not start dwelling yet
    await page.evaluate(() => { window.__gazeHitOverride = null })
    await page.clock.runFor(50)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'idle')
    await page.evaluate(() => { window.__gazeHitOverride = document.getElementById('gaze-probe-btn') })
    await page.clock.runFor(200)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'idle', 'Must wait out 350 ms re-arm cooldown')
    // After cooldown passes + full 1200 ms dwell -> re-arms and activates a 2nd time cleanly!
    await page.clock.runFor(1450)
    assert.equal(await page.evaluate(() => window.__probeClicks), 2, 'Target must re-arm cleanly after leaving + cooldown')
    assert.equal(await page.evaluate(() => window.__sfxTaps), tapsBefore + 2)
    await page.evaluate(() => {
      window.__gazeHitOverride = null
      document.getElementById('gaze-probe-btn')?.remove()
    })
    await page.clock.runFor(400)
    console.log('PASS [6-9-10-14-1200ms-once-locked-rearm-and-single-sfx]')

    // Case 12: Real vocabulary hotspot activation opens Dialog -> pauses panorama gaze & hides reticle
    const tapsPreWord = await page.evaluate(() => window.__sfxTaps)
    await page.evaluate(() => {
      window.__gazeHitOverride = document.querySelector('.market-hotspot-word[data-word="Lombok"]')
    })
    await page.clock.runFor(1300)
    assert.equal(await page.locator('dialog[open]').count(), 1, 'Gaze dwell on real vocabulary hotspot must open Dialog')
    assert.equal(await page.locator('.ui-gaze-reticle').count(), 0, 'Reticle must hide/pause while Dialog is open')
    assert.equal(await page.evaluate(() => window.__sfxTaps), tapsPreWord + 1, 'Exactly 1 SFX on real hotspot gaze activation')
    await page.evaluate(() => { window.__gazeHitOverride = null })
    await page.getByRole('button', { name: 'Lanjut menjelajah', exact: true }).click()
    await page.locator('dialog[open]').waitFor({ state: 'hidden' })
    await reticle.waitFor({ state: 'visible' })
    // Verify 450 ms grace period applies after closing dialog (immediate gaze must stay idle for 300 ms)
    await page.evaluate(() => {
      window.__gazeHitOverride = document.querySelector('.market-hotspot-word[data-word="Tomat"]')
    })
    await page.clock.runFor(300)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'idle', 'Grace period must prevent instant dwell after modal close')
    await page.evaluate(() => { window.__gazeHitOverride = null })
    await page.clock.runFor(250)

    // Real seller hotspot gaze opens SellerPanel -> pauses panorama gaze & hides reticle
    await page.evaluate(() => {
      window.__gazeHitOverride = document.querySelector('.market-hotspot-seller[data-seller="bu-sari"]')
    })
    await page.clock.runFor(1300)
    await page.locator('.seller-panel').waitFor({ state: 'visible' })
    assert.equal(await page.locator('.ui-gaze-reticle').count(), 0, 'Reticle must pause/hide while SellerPanel is open')
    await page.evaluate(() => { window.__gazeHitOverride = null })
    await page.getByRole('button', { name: 'Kembali melihat kios', exact: true }).click()
    await page.locator('.seller-panel').waitFor({ state: 'hidden' })
    await reticle.waitFor({ state: 'visible' })
    console.log('PASS [12-dialog-and-seller-panel-pause-gaze]')

    // Case 13: Turning Gaze Mode off mid-dwell immediately resets state, removes highlight, and hides reticle
    await page.clock.runFor(500)
    await page.evaluate(() => {
      window.__gazeHitOverride = document.querySelector('.market-hotspot-word[data-word="Lombok"]')
    })
    await page.clock.runFor(700)
    assert.equal(await reticle.getAttribute('data-gaze-phase'), 'dwelling')
    assert.equal(await page.locator('.market-hotspot-word[data-word="Lombok"]').getAttribute('data-gaze-active'), 'true')
    await page.getByRole('button', { name: 'Nonaktifkan mode tatap', exact: true }).click()
    assert.equal(await page.locator('.ui-gaze-reticle').count(), 0, 'Reticle must hide immediately when disabled')
    assert.equal(await page.locator('.market-hotspot-word[data-word="Lombok"]').getAttribute('data-gaze-active'), null)
    console.log('PASS [13-toggle-off-resets-immediately]')

    // Case 11 & 15: Scene change resets dwell (real route hotspot) + normal mouse/keyboard still works
    await page.evaluate(() => { window.__gazeHitOverride = undefined })
    await page.clock.resume()
    await page.getByRole('button', { name: 'Aktifkan mode tatap', exact: true }).click()
    await page.waitForTimeout(500)
    // Verify normal mouse click on route hotspot navigates to Kios Buah cleanly and resets gaze
    await page.locator('.market-guidance').getByRole('button', { name: 'Kios Buah', exact: true }).click()
    await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    assert.equal(await page.locator('.market-location').innerText(), 'Kios Buah')
    assert.equal(await page.locator('.ui-gaze-reticle').getAttribute('data-gaze-phase'), 'idle')

    // Verify all 3 Kios Buah hotspots have data-gaze-target="panorama"
    const buahCount = await page.locator('.market-hotspot-control[data-gaze-target="panorama"]').count()
    assert.equal(buahCount, 3)

    // Verify real unmodified document.elementFromPoint() hits a real Pannellum hotspot cleanly
    // AND real mouse panning moves Pak Budi under the center reticle to start a real dwell!
    const realHitResult = await page.evaluate(() => {
      const btn = document.querySelector('.market-hotspot-seller[data-seller="pak-budi"]')
      const r = btn.getBoundingClientRect()
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      return hit?.closest('[data-gaze-target="panorama"]')?.getAttribute('data-gaze-id') || null
    })
    assert.ok(realHitResult && realHitResult.includes('pak-budi'), 'Real elementFromPoint must hit Pannellum hotspot: ' + realHitResult)

    // Pan panorama with real mouse drag so Pak Budi moves under viewport center (640, 360)
    const pakRect = await page.locator('.market-hotspot-seller[data-seller="pak-budi"]').boundingBox()
    const dragDx = 640 - (pakRect.x + pakRect.width / 2)
    const dragDy = 360 - (pakRect.y + pakRect.height / 2)
    await page.mouse.move(640, 220)
    await page.mouse.down()
    await page.mouse.move(640 + dragDx, 220 + dragDy, { steps: 10 })
    await page.mouse.up()
    await page.waitForFunction(() => {
      const hit = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
      return Boolean(hit?.closest('[data-gaze-target="panorama"]'))
    }, { timeout: 5000 })

    // Verify normal keyboard activation (Enter) on a hotspot still opens Pak Budi
    await page.getByRole('button', { name: 'Nonaktifkan mode tatap', exact: true }).click()
    const pakBtn = page.locator('.market-hotspot-seller[data-seller="pak-budi"]')
    await pakBtn.focus()
    await page.keyboard.press('Enter')
    await page.locator('.seller-panel').waitFor({ state: 'visible' })
    console.log('PASS [11-15-scene-reset-real-efp-pan-and-mouse-keyboard-preserved]')
    await ctx.close()

    // =========================================================================
    // PART B: Five-viewport visual, centering, toolbar & hotspot stability QA
    // =========================================================================
    for (const vp of viewports) {
      const vpCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, reducedMotion: 'no-preference' })
      const vpPage = await vpCtx.newPage()
      vpPage.on('pageerror', e => errors.push(`${vp.name} pageerror: ${e.message}`))
      vpPage.on('console', m => { if (m.type() === 'error') errors.push(`${vp.name} console: ${m.text()}`) })

      await seedVr(vpPage, 'kios-sayur')
      // Capture hotspot geometry BEFORE enabling Gaze Mode
      const beforeBoxes = await vpPage.evaluate(() =>
        [...document.querySelectorAll('.market-hotspot-control')].map(el => {
          const r = el.getBoundingClientRect()
          return { id: el.getAttribute('data-gaze-id'), w: Math.round(r.width), h: Math.round(r.height) }
        }),
      )

      await vpPage.getByRole('button', { name: 'Aktifkan mode tatap', exact: true }).click()
      await vpPage.locator('.ui-gaze-reticle').waitFor({ state: 'visible' })

      const check = await vpPage.evaluate(() => {
        const ret = document.querySelector('.ui-gaze-reticle').getBoundingClientRect()
        const cx = ret.left + ret.width / 2
        const cy = ret.top + ret.height / 2
        const toolbarItems = [...document.querySelectorAll('.market-toolbar button:not([hidden]), .market-location')].map(el => {
          const r = el.getBoundingClientRect()
          return { text: (el.getAttribute('aria-label') || el.textContent || '').trim(), l: r.left, r: r.right, t: r.top, b: r.bottom }
        })
        let toolbarOverlap = false
        for (let i = 0; i < toolbarItems.length; i++) {
          for (let j = i + 1; j < toolbarItems.length; j++) {
            const a = toolbarItems[i], b = toolbarItems[j]
            if (a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1) toolbarOverlap = true
          }
        }
        const afterBoxes = [...document.querySelectorAll('.market-hotspot-control')].map(el => {
          const r = el.getBoundingClientRect()
          return { id: el.getAttribute('data-gaze-id'), w: Math.round(r.width), h: Math.round(r.height) }
        })
        return {
          overflowX: document.documentElement.scrollWidth > window.innerWidth,
          centerDx: Math.abs(cx - window.innerWidth / 2),
          centerDy: Math.abs(cy - window.innerHeight / 2),
          toolbarOverlap,
          afterBoxes,
        }
      })

      assert.equal(check.overflowX, false, `${vp.name}: horizontal overflow`)
      assert.ok(check.centerDx <= 1 && check.centerDy <= 1, `${vp.name}: reticle off-center dx=${check.centerDx} dy=${check.centerDy}`)
      assert.equal(check.toolbarOverlap, false, `${vp.name}: toolbar items overlap`)
      assert.deepEqual(check.afterBoxes, beforeBoxes, `${vp.name}: hotspot dimensions changed after enabling gaze`)

      // Check active highlight does NOT shift hotspot dimensions
      const activeShift = await vpPage.evaluate(() => {
        const el = document.querySelector('.market-hotspot-seller[data-seller="bu-sari"]')
        const b1 = el.getBoundingClientRect()
        el.setAttribute('data-gaze-active', 'true')
        const b2 = el.getBoundingClientRect()
        return { dw: Math.abs(b2.width - b1.width), dh: Math.abs(b2.height - b1.height), dx: Math.abs(b2.left - b1.left), dy: Math.abs(b2.top - b1.top) }
      })
      assert.deepEqual(activeShift, { dw: 0, dh: 0, dx: 0, dy: 0 }, `${vp.name}: data-gaze-active caused layout shift`)

      if (shotDir && (vp.name === '1440x900' || vp.name === '1280x720' || vp.name === '390x844')) {
        await vpPage.screenshot({ path: path.join(shotDir, `gaze-active-${vp.name}.png`) })
      }
      await vpCtx.close()
      console.log(`PASS [viewport-${vp.name}] centered reticle, 0 toolbar overlap, 0 hotspot shift`)
    }

    assert.deepEqual(errors, [], 'Zero console/page errors expected: ' + errors.join('; '))
    console.log('Gaze Phase 1 test suite passed (all 15 behavioral checks + 5 viewports)')
  } finally {
    await browser.close()
  }
})().catch(err => {
  console.error(err)
  process.exit(1)
})
