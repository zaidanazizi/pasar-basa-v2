// R12.6 Phase 2 real-app hotspot geometry, overlap, dialog-interaction, and screenshot verification.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const baseUrl = process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173'
const outDir = path.resolve('docs/reviews/r12.6/phase2')
const mode = process.argv[2] || 'verify' // 'measure' skips overlap assertions so we can inspect raw geometry
fs.mkdirSync(outDir, { recursive: true })

const key = 'pasar-basa:checkpoint'
const seedPayload = {
  version: 1,
  stage: 'vr-exploration',
  marketScene: 'kios-sayur',
  marketHelpSeen: true,
  completedVocabulary: ['cabai', 'tomat', 'pisang', 'bawang-merah', 'bawang-putih', 'kentang', 'bayam'],
  correctVocabulary: 7,
  vocabularyAttempts: [['cabai'], ['tomat'], ['pisang'], ['bawang-merah'], ['bawang-putih'], ['kentang'], ['bayam']],
}

function boxesOverlap(a, b) {
  return a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))

    await page.goto(baseUrl)
    await page.evaluate(({ k, cp }) => localStorage.setItem(k, JSON.stringify(cp)), { k: key, cp: seedPayload })
    await page.reload()
    await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    await page.waitForTimeout(350)

    // Verify all 9 hotspots exist in kios-sayur DOM and all 6 vocabulary badges render their mapped produce SVG (zero book icons)
    assert.equal(await page.locator('.market-panorama .market-hotspot').count(), 9)

    async function assertWordIllustrations(expectedMap) {
      const result = await page.evaluate(() => {
        const wordButtons = [...document.querySelectorAll('.market-panorama .market-hotspot-word')]
        return wordButtons.map(btn => {
          const badge = btn.querySelector('.market-hotspot-badge')
          const img = badge ? badge.querySelector('img.market-hotspot-art') : null
          const svgs = badge ? badge.querySelectorAll('svg').length : -1
          return {
            word: btn.getAttribute('data-word'),
            ariaHidden: badge ? badge.getAttribute('aria-hidden') : null,
            alt: img ? img.getAttribute('alt') : null,
            src: img ? img.getAttribute('src') : null,
            complete: img ? img.complete : false,
            naturalWidth: img ? img.naturalWidth : 0,
            svgCount: svgs,
          }
        })
      })
      assert.equal(result.length, Object.keys(expectedMap).length, `Expected ${Object.keys(expectedMap).length} word hotspots, got ${result.length}`)
      for (const entry of result) {
        const expectedAsset = expectedMap[entry.word]
        assert.ok(expectedAsset, `Unexpected vocabulary hotspot: ${entry.word}`)
        assert.equal(entry.ariaHidden, 'true', `Badge for ${entry.word} must remain aria-hidden="true"`)
        assert.equal(entry.alt, '', `Illustration for ${entry.word} must have alt=""`)
        assert.equal(entry.svgCount, 0, `Generic SVG icon still present for ${entry.word}`)
        assert.ok(entry.src && entry.src.endsWith(`/assets/produce/${expectedAsset}`), `Wrong illustration src for ${entry.word}: ${entry.src}`)
        assert.ok(entry.complete && entry.naturalWidth > 0, `Illustration failed to load for ${entry.word}: ${entry.src}`)
      }
    }

    await assertWordIllustrations({
      Lombok: 'cabai.svg',
      Tomat: 'tomat.svg',
      Brambang: 'bawang-merah.svg',
      Bawang: 'bawang-putih.svg',
      Kenthang: 'kentang.svg',
      Bayem: 'bayam.svg',
    })
    console.log('All 6 Kios Sayur produce SVG illustrations verified (0 generic book icons).')

    async function panTo(pitch, yaw) {
      // Pan cleanly using keyboard arrows or inspect current view; for exact verification views,
      // read/pan via Pannellum viewer? Since viewer is encapsulated in React ref, we test real initial views
      // plus realistic keyboard panning left/right/down!
      await page.evaluate(() => {
        const p = document.querySelector('.market-panorama')
        if (p) p.focus()
      })
    }

    async function measureView(label, fileName) {
      const data = await page.evaluate(() => {
        const vp = { w: window.innerWidth, h: window.innerHeight }
        const rect = el => {
          const r = el.getBoundingClientRect()
          return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), bottom: Math.round(r.bottom) }
        }
        const guidance = rect(document.querySelector('.market-guidance'))
        const toolbarItems = [...document.querySelectorAll('.market-toolbar > *')]
          .filter(el => !el.hidden)
          .map(el => ({ name: el.getAttribute('aria-label') || el.textContent?.trim() || 'toolbar', ...rect(el) }))
        const spots = [...document.querySelectorAll('.market-hotspot-control')].map(el => {
          const r = rect(el)
          const vis = getComputedStyle(el.parentElement).visibility !== 'hidden'
          const inVp = vis && r.right > 0 && r.x < vp.w && r.bottom > 0 && r.y < vp.h
          return {
            label: el.getAttribute('aria-label'),
            word: el.getAttribute('data-word'),
            kind: el.getAttribute('data-hotspot-kind'),
            vis,
            inVp,
            ...r,
          }
        })
        return { vp, guidance, toolbarItems, spots }
      })
      const overlaps = []
      const visible = data.spots.filter(s => s.inVp)
      for (let i = 0; i < visible.length; i++) {
        const a = visible[i]
        if (boxesOverlap(a, data.guidance)) overlaps.push(`${a.label} <-> .market-guidance`)
        for (const tb of data.toolbarItems) {
          if (boxesOverlap(a, tb)) overlaps.push(`${a.label} <-> toolbar(${tb.name})`)
        }
        for (let j = i + 1; j < visible.length; j++) {
          const b = visible[j]
          if (boxesOverlap(a, b)) overlaps.push(`${a.label} <-> ${b.label}`)
        }
      }
      if (fileName) await page.screenshot({ path: path.join(outDir, fileName) })
      console.log(`[${label}] visible=${visible.length} overlaps=${overlaps.length ? JSON.stringify(overlaps) : 'NONE'}`)
      for (const s of visible) {
        console.log(`   ${(s.word || s.label).padEnd(24)} x=${s.x}..${s.right} y=${s.y}..${s.bottom} (${s.w}x${s.h})`)
      }
      return { label, fileName, overlaps, visible }
    }

    const report = []
    // 1. Desktop 1440x900 initial + pitched down to table + left + right
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.waitForTimeout(300)
    report.push(await measureView('1440x900-initial', 'phase2-kios-sayur-initial-1440x900.png'))

    // Pitch down cleanly to view the produce table (~pitch -16)
    await page.locator('.market-panorama').focus()
    await page.keyboard.down('ArrowDown'); await page.waitForTimeout(550); await page.keyboard.up('ArrowDown')
    await page.waitForTimeout(600)
    report.push(await measureView('1440x900-table-center', 'phase2-kios-sayur-table-1440x900.png'))

    // Pan left to frame Kenthang + Lombok + Tomat
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(750); await page.keyboard.up('ArrowLeft')
    await page.waitForTimeout(600)
    report.push(await measureView('1440x900-left-kenthang', 'phase2-kios-sayur-left-1440x900.png'))

    // Pan right past center to frame Bawang + Bayem
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1600); await page.keyboard.up('ArrowRight')
    await page.waitForTimeout(600)
    report.push(await measureView('1440x900-right-bawang-bayem', 'phase2-kios-sayur-right-1440x900.png'))

    // 2. Desktop 1280x720 fresh reload (initial + table center)
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.reload()
    await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    await page.waitForTimeout(350)
    report.push(await measureView('1280x720-initial', 'phase2-kios-sayur-initial-1280x720.png'))
    await page.locator('.market-panorama').focus()
    await page.keyboard.down('ArrowDown'); await page.waitForTimeout(550); await page.keyboard.up('ArrowDown')
    await page.waitForTimeout(600)
    report.push(await measureView('1280x720-table-center', 'phase2-kios-sayur-table-1280x720.png'))

    // 3. Mobile 390x844 fresh reload (initial + left + right)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    await page.waitForTimeout(350)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    report.push(await measureView('390x844-initial', 'phase2-kios-sayur-initial-390x844.png'))

    await page.locator('.market-panorama').focus()
    await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(950); await page.keyboard.up('ArrowLeft')
    await page.waitForTimeout(600)
    report.push(await measureView('390x844-left', 'phase2-kios-sayur-left-390x844.png'))

    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1750); await page.keyboard.up('ArrowRight')
    await page.waitForTimeout(600)
    report.push(await measureView('390x844-right', 'phase2-kios-sayur-right-390x844.png'))

    // 4. Verify clicking ALL 6 Kios Sayur vocabulary hotspots opens exact Javanese/Indonesian dialog copy!
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.reload()
    await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    await page.waitForTimeout(350)
    const expectedDialogs = [
      { word: 'Lombok', text: 'Lombok berarti cabai.' },
      { word: 'Tomat', text: 'Tomat berarti tomat.' },
      { word: 'Kenthang', text: 'Kenthang berarti kentang.' },
      { word: 'Brambang', text: 'Brambang berarti bawang merah.' },
      { word: 'Bawang', text: 'Bawang berarti bawang putih.' },
      { word: 'Bayem', text: 'Bayem berarti bayam.' },
    ]
    for (const item of expectedDialogs) {
      const btn = page.locator(`.market-panorama button[data-word="${item.word}"]`)
      await btn.focus()
      await page.waitForTimeout(200)
      await page.keyboard.press('Enter')
      const dlg = page.getByRole('dialog')
      await dlg.waitFor()
      const dlgText = await dlg.innerText()
      assert.ok(dlgText.includes(item.word) && dlgText.includes(item.text), `Unexpected dialog for ${item.word}: ${dlgText}`)
      await page.keyboard.press('Escape')
      await dlg.waitFor({ state: 'hidden' })
    }
    console.log('All 6 Kios Sayur vocabulary hotspot dialogs verified cleanly!')

    // 5. Verify Kios Buah still has exact 3 hotspots, Gedhang uses pisang.svg, dialog opens, and desktop+mobile views have 0 overlaps
    await page.locator('.market-guidance').getByRole('button', { name: 'Kios Buah', exact: true }).click()
    await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    await page.waitForTimeout(350)
    assert.equal(await page.locator('.market-panorama .market-hotspot').count(), 3)
    await assertWordIllustrations({ Gedhang: 'pisang.svg' })
    console.log('Kios Buah Gedhang pisang.svg illustration verified (0 generic book icons).')
    report.push(await measureView('kios-buah-1440x900', 'phase2-kios-buah-1440x900.png'))

    const gedhangBtn = page.locator('.market-panorama button[data-word="Gedhang"]')
    await gedhangBtn.focus()
    await page.waitForTimeout(200)
    await page.keyboard.press('Enter')
    const gedhangDlg = page.getByRole('dialog')
    await gedhangDlg.waitFor()
    const gedhangText = await gedhangDlg.innerText()
    assert.ok(gedhangText.includes('Gedhang') && gedhangText.includes('Gedhang berarti pisang.'), `Unexpected Gedhang dialog: ${gedhangText}`)
    await page.keyboard.press('Escape')
    await gedhangDlg.waitFor({ state: 'hidden' })
    console.log('Kios Buah Gedhang dialog verified cleanly!')

    // Mobile Kios Buah screenshot & overlap check
    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
    await page.waitForTimeout(350)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
    await assertWordIllustrations({ Gedhang: 'pisang.svg' })
    report.push(await measureView('kios-buah-390x844', 'phase2-kios-buah-390x844.png'))

    assert.deepEqual(errors, [], `Page errors: ${errors}`)
    fs.writeFileSync(path.join(outDir, 'phase2-geometry-report.json'), JSON.stringify(report, null, 2))
    if (mode !== 'measure') {
      const allOverlaps = report.filter(r => r.overlaps.length > 0)
      assert.equal(allOverlaps.length, 0, `Detected hotspot overlaps: ${JSON.stringify(allOverlaps, null, 2)}`)
    }
    console.log('R12.6 Phase 2 hotspot geometry & interaction check complete!')
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exit(1) })
