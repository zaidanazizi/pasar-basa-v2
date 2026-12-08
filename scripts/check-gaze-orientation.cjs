// Gaze Interaction Phase 2A (with iOS Permission-Safe Correction) —
// Deterministic dual-strategy (Strategy A app-owned vs Strategy B Pannellum-builtin),
// listener-count, operation-order, live browser lifecycle, and 5-viewport QA suite.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const base = process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173'
const shotDir = process.env.GAZE_ORIENTATION_SHOT_DIR || ''
const checkpointKey = 'pasar-basa:checkpoint'
const allVocab = ['cabai', 'tomat', 'pisang', 'bawang-merah', 'bawang-putih', 'kentang', 'bayam']

const viewports = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '390x844', width: 390, height: 844 },
]

function loadGazeOrientationModule() {
  const sourcePath = path.resolve(__dirname, '../src/features/market/gazeOrientation.ts')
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

function createMockHarness(overrides = {}) {
  const ops = []
  const deviceListeners = new Set()
  const screenListeners = new Set()
  let secureContext = overrides.secureContext ?? true
  let hasDeviceOrientationEvent = overrides.hasDeviceOrientationEvent ?? true
  let hasRequestPermission = overrides.hasRequestPermission ?? false
  let hasDeviceMotionRequestPermission = overrides.hasDeviceMotionRequestPermission ?? false
  let permissionResponse = overrides.permissionResponse ?? 'granted'
  let permissionError = overrides.permissionError ?? null
  let permissionDeferred = null
  let permissionCallCount = 0
  let screenAngle = overrides.screenAngle ?? 0
  let nowMs = 1000

  const env = {
    isSecureContext: () => secureContext,
    hasDeviceOrientationEvent: () => hasDeviceOrientationEvent,
    hasRequestPermission: () => hasRequestPermission,
    hasDeviceMotionRequestPermission: () => hasDeviceMotionRequestPermission,
    requestPermission: async () => {
      permissionCallCount += 1
      ops.push('env.requestPermission')
      if (permissionDeferred) {
        return permissionDeferred.promise
      }
      if (permissionError) throw permissionError
      return permissionResponse
    },
    getScreenAngle: () => screenAngle,
    addDeviceOrientationListener: listener => {
      ops.push('env.addDeviceOrientationListener')
      deviceListeners.add(listener)
    },
    removeDeviceOrientationListener: listener => {
      ops.push('env.removeDeviceOrientationListener')
      deviceListeners.delete(listener)
    },
    addScreenOrientationListener: listener => {
      ops.push('env.addScreenOrientationListener')
      screenListeners.add(listener)
      return () => {
        ops.push('env.removeScreenOrientationListener')
        screenListeners.delete(listener)
      }
    },
    now: () => {
      nowMs += 16
      return nowMs
    },
  }

  function createMockViewer(id = 'v1', viewerOpts = {}) {
    let supported = viewerOpts.supported ?? true
    let active = false
    let yaw = viewerOpts.initialYaw ?? 0
    let pitch = viewerOpts.initialPitch ?? 0
    const throwOnStart = viewerOpts.throwOnStart ?? false
    const refuseStop = viewerOpts.refuseStop ?? false
    const failActivation = viewerOpts.failActivation ?? false
    const lookAtCalls = []
    let startOrientationCalls = 0

    return {
      id,
      lookAtCalls,
      get startOrientationCalls() {
        return startOrientationCalls
      },
      isOrientationSupported: () => {
        ops.push(`${id}.isOrientationSupported`)
        return supported
      },
      startOrientation: () => {
        startOrientationCalls += 1
        ops.push(`${id}.startOrientation`)
        if (throwOnStart) throw new Error('startOrientation exploded')
        if (!supported || failActivation) return
        active = true
      },
      stopOrientation: () => {
        ops.push(`${id}.stopOrientation`)
        if (!refuseStop) active = false
      },
      isOrientationActive: () => {
        ops.push(`${id}.isOrientationActive`)
        return active
      },
      getYaw: () => yaw,
      getPitch: () => pitch,
      lookAt: (nextPitch, nextYaw, hfov, animated) => {
        ops.push(`${id}.lookAt`)
        pitch = nextPitch
        yaw = nextYaw
        lookAtCalls.push({ pitch: nextPitch, yaw: nextYaw, hfov, animated })
      },
      getActiveRaw: () => active,
    }
  }

  function dispatchOrientation(alpha, beta, gamma) {
    const event = { alpha, beta, gamma }
    for (const listener of [...deviceListeners]) {
      listener(event)
    }
  }

  function setScreenAngle(nextAngle) {
    screenAngle = nextAngle
    for (const listener of [...screenListeners]) {
      listener()
    }
  }

  function deferPermission() {
    let resolve
    let reject
    const promise = new Promise((res, rej) => {
      resolve = res
      reject = rej
    })
    permissionDeferred = { promise, resolve, reject }
    return permissionDeferred
  }

  return {
    ops,
    env,
    deviceListeners,
    screenListeners,
    get permissionCallCount() {
      return permissionCallCount
    },
    createMockViewer,
    dispatchOrientation,
    setScreenAngle,
    deferPermission,
  }
}

async function runUnitTests() {
  const { createGazeOrientationController } = loadGazeOrientationModule()
  let unhandledRejections = 0
  const onUnhandled = () => {
    unhandledRejections += 1
  }
  process.on('unhandledRejection', onUnhandled)

  try {
    // 1. iOS permission requested exactly once & Strategy A selected
    {
      const h = createMockHarness({
        hasRequestPermission: true,
        hasDeviceMotionRequestPermission: true,
        permissionResponse: 'granted',
      })
      const v1 = h.createMockViewer('v1')
      const ctrl = createGazeOrientationController({ env: h.env })
      ctrl.attachViewer(v1)

      assert.equal(ctrl.getSnapshot().strategy, 'app-owned')
      assert.equal(ctrl.getSnapshot().availability, 'permission-required')
      assert.equal(ctrl.getSnapshot().ownership, 'inactive')

      assert.equal(await ctrl.requestPermission(), 'granted')
      // Subsequent calls must NOT trigger a second browser permission prompt.
      assert.equal(await ctrl.requestPermission(), 'granted')
      assert.equal(h.permissionCallCount, 1, 'Permission must be requested at most once')
      assert.equal(ctrl.getSnapshot().permissionGranted, true)
      assert.equal(ctrl.getSnapshot().availability, 'ready')
      ctrl.dispose()
      console.log('PASS [1-ios-permission-requested-exactly-once]')
    }

    // 2 & 3 & 4. Pannellum startOrientation NEVER called on Strategy A; 1 app listener serves panorama & drives lookAt
    {
      const h = createMockHarness({
        hasRequestPermission: true,
        hasDeviceMotionRequestPermission: true,
        permissionResponse: 'granted',
      })
      const v1 = h.createMockViewer('v1', { initialYaw: 15, initialPitch: 5 })
      const ctrl = createGazeOrientationController({ env: h.env })
      ctrl.attachViewer(v1)
      await ctrl.requestPermission()

      const ok = await ctrl.enterPanorama()
      assert.equal(ok, true)
      assert.equal(ctrl.getSnapshot().ownership, 'panorama')
      assert.equal(v1.startOrientationCalls, 0, 'Pannellum startOrientation MUST NEVER be called on Strategy A')
      assert.equal(h.deviceListeners.size, 1, 'Exactly one app deviceorientation listener in panorama mode')
      assert.equal(h.screenListeners.size, 1)

      // Reject null/non-finite readings
      h.dispatchOrientation(null, 80, 0)
      h.dispatchOrientation(10, NaN, 0)
      assert.equal(v1.lookAtCalls.length, 0)

      // Valid finite samples drive lookAt(pitch, yaw, undefined, false)
      h.dispatchOrientation(0, 90, 0)
      h.dispatchOrientation(20, 85, 0)
      assert.equal(v1.lookAtCalls.length, 2)
      assert.equal(v1.lookAtCalls[0].hfov, undefined)
      assert.equal(v1.lookAtCalls[0].animated, false)
      // Initial sample anchors smoothly to initialYaw = 15
      assert.ok(Math.abs(v1.lookAtCalls[0].yaw - 15) < 1e-4, `Expected initial yaw ~15, got ${v1.lookAtCalls[0].yaw}`)
      assert.ok(Math.abs(v1.lookAtCalls[1].yaw - v1.lookAtCalls[0].yaw) > 5, 'Expected yaw movement on head turn')
      ctrl.dispose()
      console.log('PASS [2-3-4-strategy-a-never-calls-startOrientation-and-drives-lookAt]')
    }

    // 5 & 6. Interface mode stops panorama camera updates; returning to panorama resumes without duplicating listener
    {
      const h = createMockHarness({
        hasRequestPermission: true,
        hasDeviceMotionRequestPermission: true,
        permissionResponse: 'granted',
      })
      const v1 = h.createMockViewer('v1')
      const ctrl = createGazeOrientationController({ env: h.env })
      const samples = []
      ctrl.onSample(s => samples.push(s))
      ctrl.attachViewer(v1)
      await ctrl.requestPermission()
      await ctrl.enterPanorama()

      const addCountBefore = h.ops.filter(o => o === 'env.addDeviceOrientationListener').length
      assert.equal(addCountBefore, 1)
      h.dispatchOrientation(0, 90, 0)
      assert.equal(v1.lookAtCalls.length, 1)

      // Enter interface mode: reuses the exact same 1 listener, stops lookAt updates, emits normalized samples
      assert.equal(ctrl.enterInterface(), true)
      assert.equal(ctrl.getSnapshot().ownership, 'interface')
      assert.equal(h.deviceListeners.size, 1)
      assert.equal(h.ops.filter(o => o === 'env.addDeviceOrientationListener').length, 1, 'No duplicate listener')

      h.dispatchOrientation(10, 90, 0)
      h.dispatchOrientation(22, 85, 0)
      assert.equal(v1.lookAtCalls.length, 1, 'Interface mode must stop panorama camera updates')
      assert.equal(samples.length, 2, 'Interface mode must emit normalized samples')

      // Screen orientation change and recenter still invalidate calibration cleanly
      h.setScreenAngle(90)
      assert.equal(ctrl.getSnapshot().calibrated, false)
      h.dispatchOrientation(22, 85, 0)
      assert.equal(ctrl.getSnapshot().calibrated, true)
      ctrl.recenter()
      assert.equal(ctrl.getSnapshot().calibrated, false)

      // Return to panorama mode: resumes lookAt without attaching a second listener
      assert.equal(await ctrl.enterPanorama(), true)
      assert.equal(ctrl.getSnapshot().ownership, 'panorama')
      assert.equal(h.deviceListeners.size, 1)
      assert.equal(h.ops.filter(o => o === 'env.addDeviceOrientationListener').length, 1, 'Still single listener')
      assert.equal(v1.startOrientationCalls, 0)

      h.dispatchOrientation(30, 80, 0)
      assert.equal(v1.lookAtCalls.length, 2, 'Panorama lookAt updates should resume')
      ctrl.dispose()
      console.log('PASS [5-6-interface-pauses-lookAt-and-return-reuses-single-listener]')
    }

    // 7. Scene recreation redirects samples to the new viewer without duplicating listeners
    {
      const h = createMockHarness({
        hasRequestPermission: true,
        hasDeviceMotionRequestPermission: true,
        permissionResponse: 'granted',
      })
      const v1 = h.createMockViewer('v1', { initialYaw: 0 })
      const v2 = h.createMockViewer('v2', { initialYaw: 24 })
      const ctrl = createGazeOrientationController({ env: h.env })
      ctrl.attachViewer(v1)
      await ctrl.requestPermission()
      await ctrl.enterPanorama()

      h.dispatchOrientation(0, 90, 0)
      assert.equal(v1.lookAtCalls.length, 1)

      // Detach v1 before destruction -> no further lookAt calls on v1
      ctrl.detachViewer(v1)
      h.dispatchOrientation(10, 90, 0)
      assert.equal(v1.lookAtCalls.length, 1, 'Detached viewer must receive zero further lookAt calls')

      // Attach v2 -> samples redirect cleanly to v2 with single listener
      ctrl.attachViewer(v2)
      h.dispatchOrientation(10, 90, 0)
      assert.equal(v2.lookAtCalls.length, 1, 'New viewer must receive lookAt updates')
      assert.ok(Math.abs(v2.lookAtCalls[0].yaw - 24) < 1e-4, 'New viewer should anchor to its own initialYaw')
      assert.equal(h.deviceListeners.size, 1)
      assert.equal(v1.startOrientationCalls, 0)
      assert.equal(v2.startOrientationCalls, 0)
      ctrl.dispose()
      console.log('PASS [7-scene-recreation-redirects-samples-to-new-viewer]')
    }

    // 8 & 9. Stale permission result cannot activate obsolete viewer, AND grant persists across transitions during dialog
    {
      const h = createMockHarness({
        hasRequestPermission: true,
        hasDeviceMotionRequestPermission: true,
      })
      const deferred = h.deferPermission()
      const oldViewer = h.createMockViewer('oldViewer')
      const newViewer = h.createMockViewer('newViewer')
      const ctrl = createGazeOrientationController({ env: h.env })
      ctrl.attachViewer(oldViewer)

      const permPromise = ctrl.requestPermission()
      // While the permission dialog is open: deactivate and destroy oldViewer
      ctrl.deactivate()
      ctrl.detachViewer(oldViewer)

      deferred.resolve('granted')
      const outcome = await permPromise

      assert.equal(outcome, 'granted')
      assert.equal(ctrl.getSnapshot().permissionGranted, true, 'Permission grant must persist across transitions')
      assert.equal(ctrl.getSnapshot().availability, 'ready')
      assert.equal(ctrl.getSnapshot().ownership, 'inactive', 'Must NOT auto-activate obsolete viewer or mode')
      assert.equal(h.deviceListeners.size, 0)
      assert.equal(oldViewer.lookAtCalls.length, 0)
      assert.equal(oldViewer.startOrientationCalls, 0)

      // Later reconciliation with newViewer works without re-requesting permission
      ctrl.attachViewer(newViewer)
      assert.equal(await ctrl.enterPanorama(), true)
      assert.equal(h.permissionCallCount, 1)
      assert.equal(ctrl.getSnapshot().ownership, 'panorama')
      ctrl.dispose()
      console.log('PASS [8-9-stale-permission-persists-grant-without-activating-obsolete-viewer]')
    }

    // 10 & 11. Permission denial leaves usable fallback; permission rejection creates zero unhandled rejections
    {
      const hDenied = createMockHarness({
        hasRequestPermission: true,
        hasDeviceMotionRequestPermission: true,
        permissionResponse: 'denied',
      })
      const v1 = hDenied.createMockViewer('v1')
      const ctrlDenied = createGazeOrientationController({ env: hDenied.env })
      ctrlDenied.attachViewer(v1)
      assert.equal(await ctrlDenied.requestPermission(), 'denied')
      assert.equal(ctrlDenied.getSnapshot().availability, 'permission-denied')
      assert.equal(ctrlDenied.getSnapshot().ownership, 'inactive')
      assert.equal(await ctrlDenied.enterPanorama(), false)
      assert.equal(ctrlDenied.enterInterface(), false)
      assert.equal(hDenied.deviceListeners.size, 0)
      assert.equal(v1.startOrientationCalls, 0)
      ctrlDenied.dispose()

      const hReject = createMockHarness({
        hasRequestPermission: true,
        hasDeviceMotionRequestPermission: true,
        permissionError: new Error('NotAllowedError'),
      })
      const ctrlReject = createGazeOrientationController({ env: hReject.env })
      assert.equal(await ctrlReject.requestPermission(), 'error')
      assert.equal(ctrlReject.getSnapshot().availability, 'permission-denied')
      assert.equal(ctrlReject.getSnapshot().ownership, 'inactive')
      assert.equal(hReject.deviceListeners.size, 0)
      assert.equal(unhandledRejections, 0)
      ctrlReject.dispose()
      console.log('PASS [10-11-permission-denial-and-rejection-safe]')
    }

    // 12 & 13. Disable, VR exit, and viewer destruction leave zero leaked listeners
    {
      const h = createMockHarness({
        hasRequestPermission: true,
        hasDeviceMotionRequestPermission: true,
        permissionResponse: 'granted',
      })
      const v1 = h.createMockViewer('v1')
      const ctrl = createGazeOrientationController({ env: h.env })
      ctrl.attachViewer(v1)
      await ctrl.requestPermission()
      await ctrl.enterPanorama()
      assert.equal(h.deviceListeners.size, 1)

      ctrl.deactivate()
      assert.equal(h.deviceListeners.size, 0)
      assert.equal(h.screenListeners.size, 0)
      assert.equal(ctrl.getSnapshot().ownership, 'inactive')

      await ctrl.enterPanorama()
      assert.equal(h.deviceListeners.size, 1)
      ctrl.detachViewer(v1)
      ctrl.dispose()
      assert.equal(h.deviceListeners.size, 0)
      assert.equal(h.screenListeners.size, 0)
      // Dispatching after dispose must not throw or call lookAt
      h.dispatchOrientation(45, 70, 0)
      assert.equal(v1.lookAtCalls.length, 0)
      console.log('PASS [12-13-disable-exit-and-destroy-zero-listener-leaks]')
    }

    // 14 & 15. Strategy B (non-permission browsers) retains Pannellum built-in behavior and strict transition ordering
    {
      const h = createMockHarness({
        hasRequestPermission: false,
        hasDeviceMotionRequestPermission: false,
      })
      const v1 = h.createMockViewer('v1')
      const ctrl = createGazeOrientationController({ env: h.env })
      ctrl.attachViewer(v1)
      assert.equal(ctrl.getSnapshot().strategy, 'pannellum-builtin')

      // Enter panorama -> Pannellum owns orientation, 0 app listeners
      assert.equal(await ctrl.enterPanorama(), true)
      assert.equal(ctrl.getSnapshot().ownership, 'panorama')
      assert.equal(v1.startOrientationCalls, 1)
      assert.equal(v1.getActiveRaw(), true)
      assert.equal(h.deviceListeners.size, 0)

      // Enter interface -> stops Pannellum, verifies inactive, THEN attaches 1 app listener
      h.ops.length = 0
      assert.equal(ctrl.enterInterface(), true)
      assert.equal(ctrl.getSnapshot().ownership, 'interface')
      assert.equal(v1.getActiveRaw(), false)
      assert.equal(h.deviceListeners.size, 1)
      const stopIdx = h.ops.indexOf('v1.stopOrientation')
      const activeIdx = h.ops.indexOf('v1.isOrientationActive')
      const addIdx = h.ops.indexOf('env.addDeviceOrientationListener')
      assert.ok(stopIdx >= 0 && activeIdx > stopIdx && addIdx > activeIdx, `Bad interface order: ${h.ops.join(' -> ')}`)

      // Return to panorama -> removes app listener BEFORE starting Pannellum
      h.ops.length = 0
      assert.equal(await ctrl.enterPanorama(), true)
      assert.equal(ctrl.getSnapshot().ownership, 'panorama')
      assert.equal(h.deviceListeners.size, 0)
      assert.equal(v1.getActiveRaw(), true)
      const removeIdx = h.ops.indexOf('env.removeDeviceOrientationListener')
      const startIdx = h.ops.indexOf('v1.startOrientation')
      assert.ok(removeIdx >= 0 && startIdx > removeIdx, `Bad panorama order: ${h.ops.join(' -> ')}`)

      // Failed Pannellum stop blocks attaching app listener
      const stuck = h.createMockViewer('stuck', { refuseStop: true })
      ctrl.detachViewer(v1)
      assert.equal(v1.getActiveRaw(), false)
      ctrl.attachViewer(stuck)
      await ctrl.enterPanorama()
      assert.equal(ctrl.enterInterface(), false)
      assert.equal(h.deviceListeners.size, 0)

      // Unsupported / insecure context fallbacks
      const hUnsupported = createMockHarness({ hasDeviceOrientationEvent: false })
      const ctrlUnsupported = createGazeOrientationController({ env: hUnsupported.env })
      assert.equal(ctrlUnsupported.getSnapshot().availability, 'unsupported')
      ctrlUnsupported.dispose()

      const hInsecure = createMockHarness({ secureContext: false })
      const ctrlInsecure = createGazeOrientationController({ env: hInsecure.env })
      assert.equal(ctrlInsecure.getSnapshot().availability, 'insecure-context')
      ctrlInsecure.dispose()

      ctrl.dispose()
      console.log('PASS [14-15-non-permission-browser-pannellum-ownership-and-order]')
    }

    assert.equal(unhandledRejections, 0, 'Expected zero unhandled promise rejections')
  } finally {
    process.off('unhandledRejection', onUnhandled)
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

async function runBrowserTests() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  const errors = []

  try {
    // Live iOS Strategy A browser check: permission asked once, panorama + seller reuse 1 listener, exit leaves 0
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
      const page = await context.newPage()
      page.on('pageerror', e => errors.push(`[ios-live] pageerror: ${e.message}`))
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(`[ios-live] console.error: ${msg.text()}`)
      })

      await page.addInitScript(() => {
        const tracked = new Set()
        const origAdd = window.addEventListener.bind(window)
        const origRemove = window.removeEventListener.bind(window)
        window.__gazeDevOriStats = {
          addCount: 0,
          removeCount: 0,
          permCount: 0,
          get activeCount() {
            return tracked.size
          },
        }
        window.addEventListener = function (type, listener, options) {
          if (type === 'deviceorientation' && listener) {
            window.__gazeDevOriStats.addCount += 1
            tracked.add(listener)
          }
          return origAdd(type, listener, options)
        }
        window.removeEventListener = function (type, listener, options) {
          if (type === 'deviceorientation' && listener) {
            window.__gazeDevOriStats.removeCount += 1
            tracked.delete(listener)
          }
          return origRemove(type, listener, options)
        }

        if (window.DeviceOrientationEvent) {
          window.DeviceOrientationEvent.requestPermission = async () => {
            window.__gazeDevOriStats.permCount += 1
            return 'granted'
          }
        }
      })

      await seedVr(page, 'kios-sayur')

      // Enable Gaze Mode: requests permission once and enters Strategy A panorama mode with 1 listener
      await page.locator('.market-gaze-toggle').click()
      await page.waitForTimeout(150)

      const inPanorama = await page.evaluate(() => {
        const el = document.querySelector('.market-explorer')
        return {
          ownership: el?.getAttribute('data-orientation-ownership'),
          availability: el?.getAttribute('data-orientation-availability'),
          activeListeners: window.__gazeDevOriStats.activeCount,
          addCount: window.__gazeDevOriStats.addCount,
          permCount: window.__gazeDevOriStats.permCount,
        }
      })
      assert.equal(inPanorama.ownership, 'panorama')
      assert.equal(inPanorama.availability, 'ready')
      assert.equal(inPanorama.permCount, 1, 'Permission must be requested exactly once')
      assert.equal(inPanorama.activeListeners, 1, 'Exactly 1 app listener in Strategy A panorama mode')

      // Open SellerPanel -> switches to interface mode reusing the exact same 1 listener
      await page.locator('button[data-seller="bu-sari"]').click()
      await page.locator('.seller-panel').waitFor({ timeout: 5000 })
      await page.waitForTimeout(100)

      const inSeller = await page.evaluate(() => {
        const el = document.querySelector('.market-explorer')
        return {
          ownership: el?.getAttribute('data-orientation-ownership'),
          activeListeners: window.__gazeDevOriStats.activeCount,
          addCount: window.__gazeDevOriStats.addCount,
          permCount: window.__gazeDevOriStats.permCount,
          hasRecenter: Boolean(document.querySelector('.market-gaze-recenter')),
        }
      })
      assert.equal(inSeller.ownership, 'interface')
      assert.equal(inSeller.activeListeners, 1)
      assert.equal(inSeller.addCount, 1, 'Must reuse single listener across panorama -> interface')
      assert.equal(inSeller.permCount, 1)
      assert.equal(inSeller.hasRecenter, true)

      // Close SellerPanel -> returns to panorama reusing the exact same 1 listener, still 1 permission request
      await page.locator('.market-toolbar button').first().click()
      await page.locator('.seller-panel').waitFor({ state: 'detached', timeout: 5000 })
      await page.waitForTimeout(100)

      const backInPanorama = await page.evaluate(() => {
        const el = document.querySelector('.market-explorer')
        return {
          ownership: el?.getAttribute('data-orientation-ownership'),
          activeListeners: window.__gazeDevOriStats.activeCount,
          addCount: window.__gazeDevOriStats.addCount,
          permCount: window.__gazeDevOriStats.permCount,
        }
      })
      assert.equal(backInPanorama.ownership, 'panorama')
      assert.equal(backInPanorama.activeListeners, 1)
      assert.equal(backInPanorama.addCount, 1, 'Must reuse single listener across interface -> panorama')
      assert.equal(backInPanorama.permCount, 1)

      // Exit VR -> 0 active listeners remain
      await page.locator('.market-toolbar button').first().click()
      await page.locator('.market-explorer').waitFor({ state: 'detached', timeout: 5000 })
      const afterExit = await page.evaluate(() => window.__gazeDevOriStats.activeCount)
      assert.equal(afterExit, 0, 'Zero deviceorientation listeners may remain after exiting VR')
      await context.close()
    }

    // 16. Phase 1 1200ms panorama dwell still passes
    {
      const dwellCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
      const dwellPage = await dwellCtx.newPage()
      dwellPage.on('pageerror', e => errors.push(`[dwell] pageerror: ${e.message}`))
      dwellPage.on('console', msg => {
        if (msg.type() === 'error') errors.push(`[dwell] console.error: ${msg.text()}`)
      })
      await dwellPage.clock.install()
      await seedVr(dwellPage, 'kios-sayur')
      const browserNow = await dwellPage.evaluate(() => Date.now())
      await dwellPage.clock.pauseAt(browserNow + 100)

      await dwellPage.locator('.market-gaze-toggle').click()
      await dwellPage.clock.runFor(500)

      await dwellPage.evaluate(() => {
        const target = document.querySelector('button[data-word="Lombok"]')
        window.__origEfp = document.elementFromPoint.bind(document)
        document.elementFromPoint = () => target
      })
      await dwellPage.clock.runFor(1250)
      const dialogOpen = await dwellPage.evaluate(() => {
        document.elementFromPoint = window.__origEfp
        return Boolean(document.querySelector('dialog[open]'))
      })
      assert.equal(dialogOpen, true, 'Phase 1 1200ms panorama dwell must still activate hotspot')
      await dwellCtx.close()
      console.log('PASS [16-live-ios-strategy-a-lifecycle-and-phase1-dwell]')
    }

    // Five-viewport QA checks
    for (const vp of viewports) {
      const vpContext = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
      const vpPage = await vpContext.newPage()
      vpPage.on('pageerror', e => errors.push(`[${vp.name}] pageerror: ${e.message}`))
      vpPage.on('console', msg => {
        if (msg.type() === 'error') errors.push(`[${vp.name}] console.error: ${msg.text()}`)
      })

      await vpPage.addInitScript(() => {
        const tracked = new Set()
        const origAdd = window.addEventListener.bind(window)
        const origRemove = window.removeEventListener.bind(window)
        window.__activeDevOri = () => tracked.size
        window.addEventListener = function (type, listener, options) {
          if (type === 'deviceorientation' && listener) tracked.add(listener)
          return origAdd(type, listener, options)
        }
        window.removeEventListener = function (type, listener, options) {
          if (type === 'deviceorientation' && listener) tracked.delete(listener)
          return origRemove(type, listener, options)
        }
      })

      await seedVr(vpPage, 'kios-sayur')
      await vpPage.locator('.market-gaze-toggle').click()
      await vpPage.waitForTimeout(150)

      if (shotDir) {
        await vpPage.screenshot({ path: path.join(shotDir, `orientation-fix-${vp.name}.png`) })
      }

      const geometry = await vpPage.evaluate(() => {
        const toolbarButtons = [...document.querySelectorAll('.market-toolbar button, .market-toolbar .market-location')]
          .filter(el => {
            const s = getComputedStyle(el)
            return s.display !== 'none' && s.visibility !== 'hidden' && !el.hasAttribute('hidden')
          })
          .map(el => el.getBoundingClientRect())

        let toolbarOverlap = false
        for (let i = 0; i < toolbarButtons.length; i += 1) {
          for (let j = i + 1; j < toolbarButtons.length; j += 1) {
            const a = toolbarButtons[i]
            const b = toolbarButtons[j]
            if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) {
              toolbarOverlap = true
            }
          }
        }

        const guidance = document.querySelector('.market-guidance')?.getBoundingClientRect()
        const status = document.querySelector('.market-orientation-status')?.getBoundingClientRect()
        const reticle = document.querySelector('.ui-gaze-reticle')?.getBoundingClientRect()
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1

        const explorer = document.querySelector('.market-explorer')
        return {
          ownership: explorer?.getAttribute('data-orientation-ownership'),
          toolbarOverlap,
          overflow,
          hasStatus: Boolean(status && status.width > 0 && status.height > 0),
          guidanceFits: Boolean(guidance && guidance.left >= -1 && guidance.right <= window.innerWidth + 1),
          reticleCentered: Boolean(
            reticle &&
              Math.abs(reticle.left + reticle.width / 2 - window.innerWidth / 2) <= 1 &&
              Math.abs(reticle.top + reticle.height / 2 - window.innerHeight / 2) <= 1,
          ),
          activeListeners: window.__activeDevOri(),
        }
      })

      assert.equal(geometry.toolbarOverlap, false, `[${vp.name}] toolbar overlap detected`)
      assert.equal(geometry.overflow, false, `[${vp.name}] horizontal overflow detected`)
      assert.equal(geometry.hasStatus, true, `[${vp.name}] orientation status should be visible`)
      assert.equal(geometry.guidanceFits, true, `[${vp.name}] guidance panel should fit within viewport`)
      assert.equal(geometry.reticleCentered, true, `[${vp.name}] reticle should remain centered`)
      const expectedActive = geometry.ownership === 'panorama' ? 1 : 0
      assert.equal(geometry.activeListeners, expectedActive, `[${vp.name}] expected ${expectedActive} orientation listener while active`)

      // Mouse drag panorama still works
      const beforeDrag = await vpPage.locator('button[data-seller="bu-sari"]').boundingBox()
      await vpPage.mouse.move(vp.width * 0.5, vp.height * 0.45)
      await vpPage.mouse.down()
      await vpPage.mouse.move(vp.width * 0.5 - 80, vp.height * 0.45, { steps: 6 })
      await vpPage.mouse.up()
      await vpPage.waitForTimeout(100)
      const afterDrag = await vpPage.locator('button[data-seller="bu-sari"]').boundingBox()
      assert.ok(beforeDrag && afterDrag && Math.abs(afterDrag.x - beforeDrag.x) > 5, `[${vp.name}] mouse drag should pan panorama`)

      // Disable Gaze Mode cleanly -> 0 active listeners
      await vpPage.locator('.market-gaze-toggle').click()
      await vpPage.waitForTimeout(80)
      assert.equal(await vpPage.locator('.ui-gaze-reticle').count(), 0)
      assert.equal(await vpPage.locator('.market-orientation-status').count(), 0)
      assert.equal(await vpPage.evaluate(() => window.__activeDevOri()), 0, `[${vp.name}] listener must be removed on disable`)

      // Exit VR and confirm 0 active listeners
      await vpPage.locator('.market-toolbar button').first().click()
      await vpPage.locator('.market-explorer').waitFor({ state: 'detached', timeout: 5000 })
      const leaked = await vpPage.evaluate(() => window.__activeDevOri())
      assert.equal(leaked, 0, `[${vp.name}] orientation listener leaked after exit`)

      await vpContext.close()
      console.log(`PASS [viewport-${vp.name}]`)
    }

    assert.equal(errors.length, 0, `Browser errors:\n${errors.join('\n')}`)
  } finally {
    await browser.close()
  }
}

;(async () => {
  await runUnitTests()
  await runBrowserTests()
  console.log('ALL GAZE ORIENTATION PHASE 2A CORRECTION CHECKS PASSED')
})().catch(err => {
  console.error(err)
  process.exit(1)
})
