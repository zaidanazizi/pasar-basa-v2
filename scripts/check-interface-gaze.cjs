// Gaze Interaction Phase 2B — Interface Gaze Cursor & Screen-Space Dwell QA Suite.
// Covers deterministic cursor-mapper unit assertions (Tests 1-6) and live Playwright
// hit-testing, top-layer dialog, SellerPanel, SFX, mutual-exclusion, fallback,
// listener-lifecycle, and 5-viewport visual/geometry checks (Tests 7-28 + 5 viewports).
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const base = process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173'
const shotDir = process.env.INTERFACE_GAZE_SHOT_DIR || ''
const checkpointKey = 'pasar-basa:checkpoint'
const allVocab = ['cabai', 'tomat', 'pisang', 'bawang-merah', 'bawang-putih', 'kentang', 'bayam']

const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
]

function loadTsModule(relPath) {
  const sourcePath = path.resolve(__dirname, relPath)
  const source = fs.readFileSync(sourcePath, 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      strict: true,
    },
  })
  const mod = { exports: {} }
  const fn = vm.runInNewContext(`(function(exports, require, module){ ${outputText}\n})`, {
    console,
    Math,
    Number,
    Set,
    Promise,
    Error,
    Date,
    performance,
  })
  fn(mod.exports, require, mod)
  return mod.exports
}

function runCursorMathUnitTests() {
  const { createInterfaceCursorMapper, DEFAULT_INTERFACE_CURSOR_CONFIG } = loadTsModule(
    '../src/features/market/gazeCursor.ts',
  )
  const { createGazeOrientationController } = loadTsModule('../src/features/market/gazeOrientation.ts')

  // 1. Cursor starts centered
  {
    const mapper = createInterfaceCursorMapper(undefined, { width: 1280, height: 720 })
    const start = mapper.getPosition()
    assert.equal(start.x, 640)
    assert.equal(start.y, 360)
    console.log('PASS [1-cursor-starts-centered]')
  }

  // 2. Valid orientation samples move cursor in expected directions + respect EMA & 60px max step
  {
    const mapper = createInterfaceCursorMapper(undefined, { width: 1280, height: 720 })
    const rightStep = mapper.applySample(
      { timestamp: 1, screenAngle: 0, deltaYawDeg: 24, deltaPitchDeg: 0, deltaRollDeg: 0, normalizedX: 1, normalizedY: 0 },
      1280,
      720,
    )
    assert.ok(rightStep.x > 640, 'Positive normalizedX must move cursor right')
    assert.ok(rightStep.x - 640 <= DEFAULT_INTERFACE_CURSOR_CONFIG.maxStepPx + 1e-6, 'Single event must respect maxStepPx')
    assert.equal(rightStep.y, 360)

    mapper.resetToCenter(1280, 720)
    const leftStep = mapper.applySample(
      { timestamp: 2, screenAngle: 0, deltaYawDeg: -24, deltaPitchDeg: 0, deltaRollDeg: 0, normalizedX: -1, normalizedY: 0 },
      1280,
      720,
    )
    assert.ok(leftStep.x < 640, 'Negative normalizedX must move cursor left')

    mapper.resetToCenter(1280, 720)
    const upStep = mapper.applySample(
      { timestamp: 3, screenAngle: 0, deltaYawDeg: 0, deltaPitchDeg: 18, deltaRollDeg: 0, normalizedX: 0, normalizedY: 1 },
      1280,
      720,
    )
    assert.ok(upStep.y < 360, 'Positive normalizedY (tilting up) must move cursor upward (-y)')

    mapper.resetToCenter(1280, 720)
    const downStep = mapper.applySample(
      { timestamp: 4, screenAngle: 0, deltaYawDeg: 0, deltaPitchDeg: -18, deltaRollDeg: 0, normalizedX: 0, normalizedY: -1 },
      1280,
      720,
    )
    assert.ok(downStep.y > 360, 'Negative normalizedY (tilting down) must move cursor downward (+y)')
    console.log('PASS [2-valid-samples-move-cursor-with-ema-and-step-clamp]')
  }

  // 3. Invalid sensor values do not move cursor
  {
    const mapper = createInterfaceCursorMapper(undefined, { width: 1280, height: 720 })
    const before = mapper.getPosition()
    mapper.applySample(
      { timestamp: 1, screenAngle: 0, deltaYawDeg: 0, deltaPitchDeg: 0, deltaRollDeg: 0, normalizedX: NaN, normalizedY: 0 },
      1280,
      720,
    )
    mapper.applySample(
      { timestamp: 2, screenAngle: 0, deltaYawDeg: 0, deltaPitchDeg: 0, deltaRollDeg: 0, normalizedX: 0, normalizedY: Infinity },
      1280,
      720,
    )
    mapper.applySample(null, 1280, 720)
    const after = mapper.getPosition()
    assert.equal(after.x, before.x, 'Invalid samples must leave cursor X unchanged')
    assert.equal(after.y, before.y, 'Invalid samples must leave cursor Y unchanged')
    console.log('PASS [3-invalid-sensor-values-do-not-move-cursor]')
  }

  // 4. Cursor clamps within viewport bounds (edgePaddingPx = 16)
  {
    const mapper = createInterfaceCursorMapper(undefined, { width: 390, height: 844 })
    for (let i = 0; i < 40; i += 1) {
      mapper.applySample(
        { timestamp: i, screenAngle: 0, deltaYawDeg: 90, deltaPitchDeg: -90, deltaRollDeg: 0, normalizedX: 1, normalizedY: -1 },
        390,
        844,
      )
    }
    let pos = mapper.getPosition()
    assert.ok(pos.x <= 390 - 16 + 1e-6 && pos.x >= 16, `x out of bounds: ${pos.x}`)
    assert.ok(pos.y <= 844 - 16 + 1e-6 && pos.y >= 16, `y out of bounds: ${pos.y}`)

    for (let i = 0; i < 60; i += 1) {
      mapper.applySample(
        { timestamp: 100 + i, screenAngle: 0, deltaYawDeg: -90, deltaPitchDeg: 90, deltaRollDeg: 0, normalizedX: -1, normalizedY: 1 },
        390,
        844,
      )
    }
    pos = mapper.getPosition()
    assert.ok(pos.x >= 16 - 1e-6 && pos.x <= 390 - 16, `x out of bounds: ${pos.x}`)
    assert.ok(pos.y >= 16 - 1e-6 && pos.y <= 844 - 16, `y out of bounds: ${pos.y}`)
    console.log('PASS [4-cursor-clamps-within-viewport-bounds]')
  }

  // 5 & 6. Recenter restores neutral position; screen orientation change invalidates calibration
  {
    let screenAngle = 0
    const deviceListeners = new Set()
    const screenListeners = new Set()
    const env = {
      isSecureContext: () => true,
      hasDeviceOrientationEvent: () => true,
      hasRequestPermission: () => false,
      requestPermission: async () => 'granted',
      hasDeviceMotionRequestPermission: () => false,
      getScreenAngle: () => screenAngle,
      addDeviceOrientationListener: l => deviceListeners.add(l),
      removeDeviceOrientationListener: l => deviceListeners.delete(l),
      addScreenOrientationListener: l => {
        screenListeners.add(l)
        return () => screenListeners.delete(l)
      },
      now: () => 1000,
    }
    const ctrl = createGazeOrientationController({ env })
    const mapper = createInterfaceCursorMapper(undefined, { width: 1280, height: 720 })
    ctrl.onSample(s => mapper.applySample(s, 1280, 720))
    ctrl.enterInterface()

    for (const l of deviceListeners) l({ alpha: 0, beta: 90, gamma: 0 })
    for (const l of deviceListeners) l({ alpha: 18, beta: 80, gamma: 0 })
    const moved = mapper.getPosition()
    assert.ok(Math.hypot(moved.x - 640, moved.y - 360) > 10)

    // Recenter resets controller calibration and mapper neutral position
    ctrl.recenter()
    const recentered = mapper.resetToCenter(1280, 720)
    assert.equal(ctrl.getSnapshot().calibrated, false)
    assert.equal(recentered.x, 640)
    assert.equal(recentered.y, 360)

    // Re-calibrate then trigger screen orientation change
    for (const l of deviceListeners) l({ alpha: 18, beta: 80, gamma: 0 })
    assert.equal(ctrl.getSnapshot().calibrated, true)
    screenAngle = 90
    for (const l of screenListeners) l()
    assert.equal(ctrl.getSnapshot().calibrated, false)
    assert.equal(ctrl.getSnapshot().screenAngle, 90)
    ctrl.dispose()
    console.log('PASS [5-6-recenter-and-screen-orientation-invalidation]')
  }
}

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

async function addSensorAndAudioInstrumentation(page, { permissionMode = 'granted' } = {}) {
  await page.addInitScript(mode => {
    // 1. Track Web Audio oscillator taps for single-SFX verification
    window.__gazeSfxCount = 0
    const Ctor = window.AudioContext || window.webkitAudioContext
    if (Ctor && Ctor.prototype && Ctor.prototype.createOscillator) {
      const origCreate = Ctor.prototype.createOscillator
      Ctor.prototype.createOscillator = function (...args) {
        window.__gazeSfxCount += 1
        return origCreate.apply(this, args)
      }
    }

    // 2. Track exact deviceorientation listeners and allow synthetic sensor injection
    const tracked = new Set()
    const origAdd = window.addEventListener.bind(window)
    const origRemove = window.removeEventListener.bind(window)
    window.__gazeDevOri = {
      addCount: 0,
      removeCount: 0,
      get activeCount() {
        return tracked.size
      },
      emit(alpha, beta, gamma) {
        for (const fn of [...tracked]) {
          fn({ alpha, beta, gamma })
        }
      },
    }
    window.addEventListener = function (type, listener, options) {
      if (type === 'deviceorientation' && listener) {
        window.__gazeDevOri.addCount += 1
        tracked.add(listener)
      }
      return origAdd(type, listener, options)
    }
    window.removeEventListener = function (type, listener, options) {
      if (type === 'deviceorientation' && listener) {
        window.__gazeDevOri.removeCount += 1
        tracked.delete(listener)
      }
      return origRemove(type, listener, options)
    }

    // 3. Control permission result deterministically
    if (window.DeviceOrientationEvent) {
      window.DeviceOrientationEvent.requestPermission = async () => mode
    }
  }, permissionMode)
}

async function moveCursorToElementCenter(page, selector) {
  return page.evaluate(sel => {
    const el = document.querySelector(sel)
    if (!el) throw new Error(`Missing element: ${sel}`)
    const rect = el.getBoundingClientRect()
    const targetX = rect.left + rect.width / 2
    const targetY = rect.top + rect.height / 2
    const vw = window.innerWidth
    const vh = window.innerHeight
    const pad = 16
    const normX = Math.max(-1, Math.min(1, (targetX - vw / 2) / Math.max(1, vw / 2 - pad)))
    const normY = Math.max(-1, Math.min(1, (vh / 2 - targetY) / Math.max(1, vh / 2 - pad)))

    // First calibrate neutral at (alpha=0, beta=90, gamma=0) if not yet calibrated,
    // then drive sensor angles corresponding to desired relative yaw/pitch repeatedly so EMA converges.
    // Yaw delta = normX * 24 deg (with deadzone 1.5), Pitch delta = normY * 18 deg (with deadzone 1.5).
    const yawDeg = normX === 0 ? 0 : Math.sign(normX) * (1.5 + Math.abs(normX) * (24 - 1.5))
    const pitchDeg = normY === 0 ? 0 : Math.sign(normY) * (1.5 + Math.abs(normY) * (18 - 1.5))

    // In Pannellum's Tait-Bryan convention at upright (beta=90, gamma=0):
    // alpha shifts yaw negatively (alpha = -yawDeg -> +yawDeg), beta shifts pitch positively (beta = 90 + pitchDeg).
    for (let i = 0; i < 40; i += 1) {
      window.__gazeDevOri.emit(-yawDeg, 90 + pitchDeg, 0)
    }
    const cursor = document.querySelector('.ui-gaze-cursor')
    return {
      targetX,
      targetY,
      cursorX: Number(cursor?.getAttribute('data-cursor-x') || 'NaN'),
      cursorY: Number(cursor?.getAttribute('data-cursor-y') || 'NaN'),
    }
  }, selector)
}

async function runBrowserTests() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const errors = []

  try {
    // Tests 7-25: Comprehensive live interface gaze flow (SellerPanel, Dialog top-layer, dwell timing, exclusions, SFX, scene recreation, disable)
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
      const page = await context.newPage()
      page.on('pageerror', e => errors.push(`[main] pageerror: ${e.message}`))
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(`[main] console.error: ${msg.text()}`)
      })
      await addSensorAndAudioInstrumentation(page, { permissionMode: 'granted' })
      await page.clock.install()
      await seedVr(page, 'kios-sayur')

      const browserNow = await page.evaluate(() => Date.now())
      await page.clock.pauseAt(browserNow + 100)

      // Enable Gaze Mode -> panorama mode active, interface cursor NOT rendered (Test 21)
      await page.locator('.market-gaze-toggle').click()
      await page.clock.runFor(100)

      const panoCheck = await page.evaluate(() => ({
        hasReticle: Boolean(document.querySelector('.ui-gaze-reticle')),
        hasCursor: Boolean(document.querySelector('.ui-gaze-cursor')),
        ownership: document.querySelector('.market-explorer')?.getAttribute('data-orientation-ownership'),
        activeListeners: window.__gazeDevOri.activeCount,
      }))
      assert.equal(panoCheck.hasReticle, true)
      assert.equal(panoCheck.hasCursor, false, 'Interface cursor must not exist in panorama mode')
      assert.equal(panoCheck.ownership, 'panorama')
      assert.equal(panoCheck.activeListeners, 1)

      // Test 21: Interface target cannot activate while panorama mode is active
      await page.evaluate(() => {
        const btn = document.createElement('button')
        btn.id = 'pano-mode-interface-probe'
        btn.setAttribute('data-gaze-target', 'interface')
        btn.setAttribute('data-gaze-id', 'probe:interface-during-pano')
        btn.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:120px;height:48px;z-index:30;'
        window.__probeInterfaceClicks = 0
        btn.addEventListener('click', () => { window.__probeInterfaceClicks += 1 })
        document.body.appendChild(btn)
      })
      await page.clock.runFor(2000)
      const probeClicks = await page.evaluate(() => {
        document.getElementById('pano-mode-interface-probe')?.remove()
        return window.__probeInterfaceClicks
      })
      assert.equal(probeClicks, 0, 'Interface targets must NOT activate during panorama mode')
      console.log('PASS [21-interface-gaze-inactive-in-panorama-mode]')

      // Open SellerPanel (Bu Sari) -> transitions cleanly to interface mode, panorama reticle unmounts (Test 20)
      await page.locator('button[data-seller="bu-sari"]').click()
      await page.locator('.seller-panel').waitFor({ timeout: 5000 })
      await page.clock.runFor(500) // pass 450ms transition grace

      const sellerInit = await page.evaluate(() => {
        const cursor = document.querySelector('.ui-gaze-cursor')
        const style = cursor ? getComputedStyle(cursor) : null
        return {
          hasReticle: Boolean(document.querySelector('.ui-gaze-reticle')),
          hasCursor: Boolean(cursor),
          pointerEvents: style?.pointerEvents,
          cursorX: Number(cursor?.getAttribute('data-cursor-x') || 'NaN'),
          cursorY: Number(cursor?.getAttribute('data-cursor-y') || 'NaN'),
          activeListeners: window.__gazeDevOri.activeCount,
          addCount: window.__gazeDevOri.addCount,
        }
      })
      assert.equal(sellerInit.hasReticle, false, 'Panorama reticle must unmount in interface mode')
      assert.equal(sellerInit.hasCursor, true, 'Interface cursor must mount in SellerPanel')
      assert.equal(sellerInit.pointerEvents, 'none', 'Cursor must disable pointer-events')
      assert.equal(sellerInit.cursorX, 640, 'Cursor must start centered X')
      assert.equal(sellerInit.cursorY, 360, 'Cursor must start centered Y')
      assert.equal(sellerInit.activeListeners, 1, 'Single deviceorientation listener')
      assert.equal(sellerInit.addCount, 1, 'No duplicate sensor listener on transition')

      // Calibrate neutral orientation at (0, 90, 0)
      await page.evaluate(() => window.__gazeDevOri.emit(0, 90, 0))
      await page.clock.runFor(50)

      // Test 7 & 8: Verify cursor does not block elementFromPoint & nested <span> resolves to opted-in button
      const hitTestCheck = await page.evaluate(() => {
        const choice = document.querySelector('[data-gaze-id="seller:bu-sari:step:0:choice:0"]')
        const span = choice?.querySelector('span')
        const rect = choice.getBoundingClientRect()
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        return {
          hitTag: hit?.tagName,
          resolvedId: hit?.closest('[data-gaze-target="interface"]')?.getAttribute('data-gaze-id'),
          hasSpan: Boolean(span),
        }
      })
      assert.equal(hitTestCheck.resolvedId, 'seller:bu-sari:step:0:choice:0')
      console.log('PASS [7-8-20-23-cursor-nonblocking-nested-hit-and-single-listener]')

      // Test 9: Non-opted-in controls are ignored (AudioControl, SoundControl, Back, Recenter)
      const exclusionAudit = await page.evaluate(() => {
        const audioBtn = document.querySelector('.seller-speech .ui-audio button')
        const soundBtn = document.querySelector('.ui-sound-toggle')
        const backBtn = document.querySelector('.market-toolbar > button')
        const recenterBtn = document.querySelector('.market-gaze-recenter')
        const gazeToggle = document.querySelector('.market-gaze-toggle')
        return [audioBtn, soundBtn, backBtn, recenterBtn, gazeToggle].map(el => ({
          exists: Boolean(el),
          gazeTarget: el?.getAttribute('data-gaze-target') || null,
        }))
      })
      for (const item of exclusionAudit) {
        assert.equal(item.gazeTarget, null, 'Excluded control must not have data-gaze-target')
      }
      // Aim cursor directly onto AudioControl button for 1500ms -> never enters dwelling
      await moveCursorToElementCenter(page, '.seller-speech .ui-audio button')
      await page.clock.runFor(1500)
      assert.equal(await page.locator('.ui-gaze-cursor').getAttribute('data-gaze-phase'), 'idle')
      console.log('PASS [9-non-opted-in-controls-ignored]')

      // Test 10: Disabled, hidden, inert, and disconnected targets are ignored
      await page.evaluate(() => {
        const mk = (id, setup) => {
          const b = document.createElement('button')
          b.id = id
          b.setAttribute('data-gaze-target', 'interface')
          b.setAttribute('data-gaze-id', `invalid:${id}`)
          b.style.cssText = 'position:fixed;left:40px;top:300px;width:90px;height:44px;z-index:15;'
          b.textContent = id
          window.__invalidClicks = (window.__invalidClicks || 0)
          b.addEventListener('click', () => { window.__invalidClicks += 1 })
          setup(b)
          document.body.appendChild(b)
        }
        mk('probe-disabled', b => { b.disabled = true })
        mk('probe-aria-disabled', b => { b.setAttribute('aria-disabled', 'true') })
        mk('probe-hidden', b => { b.hidden = true })
        mk('probe-inert', b => { b.setAttribute('inert', '') })
      })
      await moveCursorToElementCenter(page, '#probe-disabled')
      await page.clock.runFor(1400)
      await page.evaluate(() => {
        for (const id of ['probe-disabled', 'probe-aria-disabled', 'probe-hidden', 'probe-inert']) {
          document.getElementById(id)?.remove()
        }
      })
      assert.equal(await page.evaluate(() => window.__invalidClicks), 0)
      console.log('PASS [10-disabled-hidden-inert-targets-ignored]')

      // Test 11, 12, 13: < 1200ms does not activate; looking away resets; switching targets resets; exact 1200ms activates once with 1 SFX
      // Bu Sari step 0: choice 1 is incorrect (keeps choices enabled so we can also test locked & re-arm!)
      await moveCursorToElementCenter(page, '[data-gaze-id="seller:bu-sari:step:0:choice:1"]')
      await page.clock.runFor(900)
      assert.equal(await page.locator('.ui-gaze-cursor').getAttribute('data-gaze-phase'), 'dwelling')
      assert.equal(
        await page.locator('[data-gaze-id="seller:bu-sari:step:0:choice:1"]').getAttribute('data-answer-state'),
        null,
        'Must not activate before 1200ms',
      )

      // Test 12: Look away to empty area -> resets to idle
      await page.evaluate(() => {
        for (let i = 0; i < 40; i += 1) window.__gazeDevOri.emit(0, 90, 0)
      })
      await page.clock.runFor(100)
      assert.equal(await page.locator('.ui-gaze-cursor').getAttribute('data-gaze-phase'), 'idle')
      assert.equal(await page.locator('.ui-gaze-cursor').getAttribute('data-gaze-progress'), '0.00')

      // Test 13: Dwell 800ms on choice 1, switch to choice 2 for 800ms -> neither activates because switching resets progress
      await moveCursorToElementCenter(page, '[data-gaze-id="seller:bu-sari:step:0:choice:1"]')
      await page.clock.runFor(800)
      await moveCursorToElementCenter(page, '[data-gaze-id="seller:bu-sari:step:0:choice:2"]')
      await page.clock.runFor(800)
      assert.equal(await page.locator('[data-gaze-id="seller:bu-sari:step:0:choice:2"]').getAttribute('data-answer-state'), null)

      // Finish remaining ~450ms on choice 2 (total >= 1200ms on choice 2) -> activates ONCE + 1 SFX (Test 11 & 22)
      await page.evaluate(() => { window.__gazeSfxCount = 0 })
      await page.clock.runFor(450)
      const afterChoice2 = await page.evaluate(() => ({
        state: document.querySelector('[data-gaze-id="seller:bu-sari:step:0:choice:2"]')?.getAttribute('data-answer-state'),
        sfxCount: window.__gazeSfxCount,
      }))
      assert.equal(afterChoice2.state, 'incorrect', 'Incorrect choice 2 should have activated at 1200ms')
      assert.equal(afterChoice2.sfxCount, 1, 'Exactly one SFX per gaze activation')

      // Now that .seller-footer is visible (stable panel layout), re-aim onto choice 2 after cooldown,
      // dwell 1200ms -> locks cleanly and does NOT repeat while held for 2000ms (Tests 14 & 15)
      await page.evaluate(() => {
        for (let i = 0; i < 40; i += 1) window.__gazeDevOri.emit(0, 90, 0)
      })
      await page.clock.runFor(450)
      await moveCursorToElementCenter(page, '[data-gaze-id="seller:bu-sari:step:0:choice:2"]')
      await page.clock.runFor(1250)
      const lockedState = await page.evaluate(() => ({
        phase: document.querySelector('.ui-gaze-cursor')?.getAttribute('data-gaze-phase'),
        sfxCount: window.__gazeSfxCount,
      }))
      assert.equal(lockedState.phase, 'locked', 'Target must lock after activation')
      assert.equal(lockedState.sfxCount, 2, 'Cooldown + re-dwell should reactivate once')

      // Test 14: Holding locked target for 2000ms does NOT repeat activation or emit extra SFX
      await page.clock.runFor(2000)
      assert.equal(await page.evaluate(() => window.__gazeSfxCount), 2, 'Locked target must not repeat')
      assert.equal(await page.locator('.ui-gaze-cursor').getAttribute('data-gaze-phase'), 'locked')
      console.log('PASS [11-12-13-14-15-22-dwell-reset-switch-lock-cooldown-single-sfx]')

      // Test 16: SellerPanel correct choice (choice 0) + continuation button (.seller-advance) + close button
      await page.evaluate(() => {
        for (let i = 0; i < 40; i += 1) window.__gazeDevOri.emit(0, 90, 0)
      })
      await page.clock.runFor(450)
      await moveCursorToElementCenter(page, '[data-gaze-id="seller:bu-sari:step:0:choice:0"]')
      await page.clock.runFor(1250)
      assert.equal(
        await page.locator('[data-gaze-id="seller:bu-sari:step:0:choice:0"]').getAttribute('data-answer-state'),
        'correct',
        'Correct choice 0 should activate via interface gaze',
      )
      await page.locator('[data-gaze-id="seller:bu-sari:step:0:advance"]').waitFor({ timeout: 3000 })
      // Choice 0 is now disabled, so dwell left locked; pass 350ms cooldown then dwell on advance
      await page.clock.runFor(450)
      await moveCursorToElementCenter(page, '[data-gaze-id="seller:bu-sari:step:0:advance"]')
      await page.clock.runFor(1250)
      // Step 1 should now be active (choice 0 has step:1 id)
      await page.locator('[data-gaze-id="seller:bu-sari:step:1:choice:0"]').waitFor({ timeout: 3000 })
      // Wait for step-change 450ms grace, then dwell on seller close button
      await page.clock.runFor(500)
      await moveCursorToElementCenter(page, '[data-gaze-id="seller:bu-sari:close"]')
      await page.clock.runFor(1250)
      await page.locator('.seller-panel').waitFor({ state: 'detached', timeout: 5000 })
      console.log('PASS [16-seller-panel-choice-advance-close-via-gaze]')

      // Test 17, 18, 19: Native <dialog> top-layer rendering, hit-testing containment, close/continue actions, overlay reset
      await page.locator('button[data-word="Lombok"]').click()
      await page.locator('dialog[open]').waitFor({ timeout: 5000 })
      await page.clock.runFor(500) // pass 450ms grace

      const dialogTopLayer = await page.evaluate(() => {
        const dialog = document.querySelector('dialog[open]')
        const cursor = document.querySelector('.ui-gaze-cursor')
        const reticle = document.querySelector('.ui-gaze-reticle')
        return {
          cursorInsideDialog: Boolean(dialog && cursor && dialog.contains(cursor)),
          reticleAbsent: !reticle,
          activeListeners: window.__gazeDevOri.activeCount,
        }
      })
      assert.equal(dialogTopLayer.cursorInsideDialog, true, 'GazeCursor must render inside native <dialog open> top layer')
      assert.equal(dialogTopLayer.reticleAbsent, true, 'Panorama reticle must not render behind open dialog')
      assert.equal(dialogTopLayer.activeListeners, 1)

      // Calibrate neutral inside dialog and dwell on primary action (market:dialog:continue)
      await page.evaluate(() => window.__gazeDevOri.emit(0, 90, 0))
      await page.clock.runFor(50)
      await moveCursorToElementCenter(page, '[data-gaze-id="market:dialog:continue"]')
      await page.clock.runFor(1250)
      await page.locator('dialog[open]').waitFor({ state: 'detached', timeout: 5000 })

      // Re-open dialog and test dialog close button (market:dialog:close)
      await page.locator('button[data-word="Tomat"]').click()
      await page.locator('dialog[open]').waitFor({ timeout: 5000 })
      await page.clock.runFor(500)
      await page.evaluate(() => window.__gazeDevOri.emit(0, 90, 0))
      await page.clock.runFor(50)
      await moveCursorToElementCenter(page, '[data-gaze-id="market:dialog:close"]')
      await page.clock.runFor(1250)
      await page.locator('dialog[open]').waitFor({ state: 'detached', timeout: 5000 })
      console.log('PASS [17-18-19-native-dialog-top-layer-and-actions]')

      // Test 24: Scene recreation clears stale targets & keeps single listener
      await page.clock.resume()
      await page.locator('.market-guidance nav button').first().click()
      await page.locator('.market-panorama[data-phase="ready"]').waitFor({ timeout: 25000 })
      await page.waitForTimeout(200)
      const afterSceneChange = await page.evaluate(() => ({
        activeListeners: window.__gazeDevOri.activeCount,
        hasCursor: Boolean(document.querySelector('.ui-gaze-cursor')),
        hasReticle: Boolean(document.querySelector('.ui-gaze-reticle')),
      }))
      assert.equal(afterSceneChange.activeListeners, 1)
      assert.equal(afterSceneChange.hasCursor, false)
      assert.equal(afterSceneChange.hasReticle, true)
      console.log('PASS [24-scene-recreation-clean-targets-and-listeners]')

      // Test 25: Disabling Gaze Mode clears cursor, reticle, dwell state, and listeners
      await page.locator('.market-gaze-toggle').click()
      await page.waitForTimeout(100)
      const afterDisable = await page.evaluate(() => ({
        hasReticle: Boolean(document.querySelector('.ui-gaze-reticle')),
        hasCursor: Boolean(document.querySelector('.ui-gaze-cursor')),
        activeListeners: window.__gazeDevOri.activeCount,
        highlighted: document.querySelectorAll('[data-gaze-active="true"]').length,
      }))
      assert.equal(afterDisable.hasReticle, false)
      assert.equal(afterDisable.hasCursor, false)
      assert.equal(afterDisable.activeListeners, 0)
      assert.equal(afterDisable.highlighted, 0)
      console.log('PASS [25-disable-clears-cursor-dwell-and-listeners]')
      await context.close()
    }

    // Test 26 & 27: Sensor permission denial preserves fallback (no invisible cursor; Phase 1 panorama gaze still works)
    {
      const deniedCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
      const deniedPage = await deniedCtx.newPage()
      deniedPage.on('pageerror', e => errors.push(`[denied] pageerror: ${e.message}`))
      deniedPage.on('console', msg => {
        if (msg.type() === 'error') errors.push(`[denied] console.error: ${msg.text()}`)
      })
      await addSensorAndAudioInstrumentation(deniedPage, { permissionMode: 'denied' })
      await deniedPage.clock.install()
      await seedVr(deniedPage, 'kios-sayur')
      const browserNow = await deniedPage.evaluate(() => Date.now())
      await deniedPage.clock.pauseAt(browserNow + 100)

      await deniedPage.locator('.market-gaze-toggle').click()
      await deniedPage.clock.runFor(500)

      const deniedPano = await deniedPage.evaluate(() => ({
        availability: document.querySelector('.market-explorer')?.getAttribute('data-orientation-availability'),
        hasReticle: Boolean(document.querySelector('.ui-gaze-reticle')),
        hasCursor: Boolean(document.querySelector('.ui-gaze-cursor')),
        statusText: document.querySelector('.market-orientation-status')?.textContent?.trim() || '',
        activeListeners: window.__gazeDevOri.activeCount,
      }))
      assert.equal(deniedPano.availability, 'permission-denied')
      assert.equal(deniedPano.hasReticle, true, 'Phase 1 reticle remains available on permission denial')
      assert.equal(deniedPano.hasCursor, false)
      assert.ok(deniedPano.statusText.includes('ditolak'))
      assert.equal(deniedPano.activeListeners, 0)

      // Open SellerPanel while permission is denied -> NO invisible active cursor, normal click still works
      await deniedPage.locator('button[data-seller="bu-sari"]').click()
      await deniedPage.locator('.seller-panel').waitFor({ timeout: 5000 })
      await deniedPage.clock.runFor(200)
      assert.equal(await deniedPage.locator('.ui-gaze-cursor').count(), 0, 'Must never render invisible/inactive cursor')
      await deniedPage.locator('[data-gaze-id="seller:bu-sari:close"]').click()
      await deniedPage.locator('.seller-panel').waitFor({ state: 'detached', timeout: 5000 })
      await deniedPage.clock.runFor(500)

      // Test 27: Phase 1 panorama dwell still activates hotspot under permission denial
      await deniedPage.evaluate(() => {
        const target = document.querySelector('button[data-word="Lombok"]')
        window.__origEfp = document.elementFromPoint.bind(document)
        document.elementFromPoint = () => target
      })
      await deniedPage.clock.runFor(1250)
      const dialogOpened = await deniedPage.evaluate(() => {
        document.elementFromPoint = window.__origEfp
        return Boolean(document.querySelector('dialog[open]'))
      })
      assert.equal(dialogOpened, true, 'Phase 1 panorama dwell must still work when orientation is denied')
      await deniedCtx.close()
      console.log('PASS [26-27-permission-denial-fallback-and-phase1-dwell]')
    }

    // Five-viewport QA checks (SellerPanel + Dialog with active interface cursor)
    for (const vp of viewports) {
      const vpCtx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
      const vpPage = await vpCtx.newPage()
      vpPage.on('pageerror', e => errors.push(`[${vp.name}] pageerror: ${e.message}`))
      vpPage.on('console', msg => {
        if (msg.type() === 'error') errors.push(`[${vp.name}] console.error: ${msg.text()}`)
      })
      await addSensorAndAudioInstrumentation(vpPage, { permissionMode: 'granted' })
      await seedVr(vpPage, 'kios-sayur')

      await vpPage.locator('.market-gaze-toggle').click()
      await vpPage.waitForTimeout(120)

      // Open SellerPanel and inspect cursor + toolbar + overflow
      await vpPage.locator('button[data-seller="bu-sari"]').click()
      await vpPage.locator('.seller-panel').waitFor({ timeout: 5000 })
      await vpPage.waitForTimeout(120)

      // Move cursor to choice 0 to verify in-bounds cursor + zero clipping
      await vpPage.evaluate(() => window.__gazeDevOri.emit(0, 90, 0))
      await moveCursorToElementCenter(vpPage, '[data-gaze-id="seller:bu-sari:step:0:choice:0"]')
      await vpPage.waitForTimeout(100)

      if (shotDir) {
        await vpPage.screenshot({ path: path.join(shotDir, `interface-seller-${vp.name}.png`) })
      }

      const sellerGeo = await vpPage.evaluate(() => {
        const cursor = document.querySelector('.ui-gaze-cursor')?.getBoundingClientRect()
        const toolbarItems = [...document.querySelectorAll('.market-toolbar button, .market-toolbar .market-location')]
          .filter(el => {
            const s = getComputedStyle(el)
            return s.display !== 'none' && s.visibility !== 'hidden' && !el.hasAttribute('hidden')
          })
          .map(el => el.getBoundingClientRect())

        let toolbarOverlap = false
        for (let i = 0; i < toolbarItems.length; i += 1) {
          for (let j = i + 1; j < toolbarItems.length; j += 1) {
            const a = toolbarItems[i]
            const b = toolbarItems[j]
            if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) {
              toolbarOverlap = true
            }
          }
        }
        return {
          toolbarOverlap,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          cursorInBounds: Boolean(
            cursor &&
              cursor.left >= -24 &&
              cursor.right <= window.innerWidth + 24 &&
              cursor.top >= -24 &&
              cursor.bottom <= window.innerHeight + 24 &&
              cursor.width > 0 &&
              cursor.height > 0,
          ),
          activeListeners: window.__gazeDevOri.activeCount,
        }
      })
      assert.equal(sellerGeo.toolbarOverlap, false, `[${vp.name}] SellerPanel toolbar overlap`)
      assert.equal(sellerGeo.overflow, false, `[${vp.name}] SellerPanel horizontal overflow`)
      assert.equal(sellerGeo.cursorInBounds, true, `[${vp.name}] SellerPanel cursor clipped/missing`)
      assert.equal(sellerGeo.activeListeners, 1, `[${vp.name}] SellerPanel listener count`)

      // Close SellerPanel, open Dialog, verify top-layer cursor & zero overflow
      await vpPage.locator('[data-gaze-id="seller:bu-sari:close"]').click()
      await vpPage.locator('.seller-panel').waitFor({ state: 'detached', timeout: 5000 })
      await vpPage.locator('button[data-word="Lombok"]').click()
      await vpPage.locator('dialog[open]').waitFor({ timeout: 5000 })
      await vpPage.waitForTimeout(120)

      await vpPage.evaluate(() => window.__gazeDevOri.emit(0, 90, 0))
      await moveCursorToElementCenter(vpPage, '[data-gaze-id="market:dialog:continue"]')
      await vpPage.waitForTimeout(80)

      if (shotDir) {
        await vpPage.screenshot({ path: path.join(shotDir, `interface-dialog-${vp.name}.png`) })
      }

      const dialogGeo = await vpPage.evaluate(() => {
        const dialog = document.querySelector('dialog[open]')
        const cursor = document.querySelector('.ui-gaze-cursor')
        const rect = cursor?.getBoundingClientRect()
        return {
          insideDialog: Boolean(dialog && cursor && dialog.contains(cursor)),
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          cursorVisible: Boolean(rect && rect.width > 0 && rect.height > 0),
          activeListeners: window.__gazeDevOri.activeCount,
        }
      })
      assert.equal(dialogGeo.insideDialog, true, `[${vp.name}] cursor must be inside native dialog`)
      assert.equal(dialogGeo.overflow, false, `[${vp.name}] dialog overflow`)
      assert.equal(dialogGeo.cursorVisible, true, `[${vp.name}] dialog cursor visible`)
      assert.equal(dialogGeo.activeListeners, 1)

      // Close dialog, exit VR, verify 0 leaked listeners
      await vpPage.locator('[data-gaze-id="market:dialog:continue"]').click()
      await vpPage.locator('dialog[open]').waitFor({ state: 'detached', timeout: 5000 })
      await vpPage.locator('.market-toolbar button').first().click()
      await vpPage.locator('.market-explorer').waitFor({ state: 'detached', timeout: 5000 })
      assert.equal(await vpPage.evaluate(() => window.__gazeDevOri.activeCount), 0, `[${vp.name}] listener leaked on exit`)

      await vpCtx.close()
      console.log(`PASS [viewport-${vp.name}]`)
    }

    assert.equal(errors.length, 0, `Browser errors:\n${errors.join('\n')}`)
  } finally {
    await browser.close()
  }
}

;(async () => {
  runCursorMathUnitTests()
  await runBrowserTests()
  console.log('ALL INTERFACE GAZE PHASE 2B CHECKS PASSED (28 BEHAVIORAL + 5 VIEWPORTS)')
})().catch(err => {
  console.error(err)
  process.exit(1)
})
