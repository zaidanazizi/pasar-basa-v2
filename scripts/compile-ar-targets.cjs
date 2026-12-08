// Compiles all 7 AR marker cards into public/assets/ar/targets.mind using the locally installed mind-ar@1.2.5 Compiler.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const { chromium } = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright')

const originalRoot = process.env.PASAR_BASA_MARKER_DIR
if (!originalRoot) {
  throw new Error('Set PASAR_BASA_MARKER_DIR to the original project assets/markers directory.')
}

const newRoot = path.resolve('docs/reviews/r12.5/markers')
const mindarDist = path.resolve('node_modules/mind-ar/dist')
const outFile = path.resolve('public/assets/ar/targets.mind')

const targets = [
  { id: 'cabai', file: path.join(originalRoot, 'kartu-cabai.png') },
  { id: 'tomat', file: path.join(originalRoot, 'Learning Card AR.png') },
  { id: 'pisang', file: path.join(originalRoot, 'kartu-pisang.png') },
  { id: 'bawang-merah', file: path.join(newRoot, 'kartu-bawang-merah.png') },
  { id: 'bawang-putih', file: path.join(newRoot, 'kartu-bawang-putih.png') },
  { id: 'kentang', file: path.join(newRoot, 'kartu-kentang.png') },
  { id: 'bayam', file: path.join(newRoot, 'kartu-bayam.png') },
]

for (const t of targets) {
  if (!fs.existsSync(t.file)) throw new Error(`Missing marker image for ${t.id}: ${t.file}`)
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
}

;(async () => {
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0]
    if (urlPath === '/') {
      res.writeHead(200, { 'Content-Type': mime['.html'] })
      res.end('<!doctype html><html><body><p>MindAR Compiler</p></body></html>')
      return
    }
    if (urlPath.startsWith('/mindar/')) {
      const rel = path.basename(urlPath)
      const full = path.join(mindarDist, rel)
      if (!fs.existsSync(full)) {
        res.writeHead(404)
        res.end('Not found')
        return
      }
      res.writeHead(200, { 'Content-Type': mime[path.extname(full)] || 'application/octet-stream' })
      res.end(fs.readFileSync(full))
      return
    }
    if (urlPath.startsWith('/target/')) {
      const idx = Number(urlPath.slice('/target/'.length))
      const entry = targets[idx]
      if (!entry) {
        res.writeHead(404)
        res.end('Not found')
        return
      }
      res.writeHead(200, { 'Content-Type': mime['.png'] })
      res.end(fs.readFileSync(entry.file))
      return
    }
    res.writeHead(404)
    res.end('Not found')
  })

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const baseUrl = `http://127.0.0.1:${port}`

  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage()
    page.on('console', m => {
      if (m.type() === 'error') console.error('[browser error]', m.text())
    })
    page.on('pageerror', e => console.error('[pageerror]', e.message))
    await page.goto(baseUrl)

    const result = await page.evaluate(async count => {
      const { Compiler, Controller } = await import('/mindar/mindar-image.prod.js')
      const images = []
      for (let i = 0; i < count; i++) {
        const img = new Image()
        img.src = `/target/${i}`
        await img.decode()
        images.push(img)
      }
      const compiler = new Compiler()
      const dataList = await compiler.compileImageTargets(images, progress => {
        if (Math.round(progress) % 20 === 0) console.log('compile progress:', Math.round(progress))
      })
      const exported = await compiler.exportData()
      // Verify immediately with Controller.addImageTargetsFromBuffer
      const controller = new Controller({ inputWidth: 640, inputHeight: 480, onUpdate: () => {} })
      const { dimensions } = controller.addImageTargetsFromBuffer(exported.buffer.slice(exported.byteOffset, exported.byteOffset + exported.byteLength))
      controller.dispose()
      // Encode Uint8Array to base64 in chunks
      let binary = ''
      const chunk = 0x8000
      for (let i = 0; i < exported.length; i += chunk) {
        binary += String.fromCharCode(...exported.subarray(i, i + chunk))
      }
      return {
        b64: btoa(binary),
        byteLength: exported.byteLength,
        dimensions,
        featureCounts: dataList.map(d => ({
          trackingPoints: d.trackingData?.reduce((sum, lvl) => sum + (lvl.points?.length || 0), 0) || 0,
          matchingPoints: d.matchingData?.reduce((sum, lvl) => sum + (lvl.maximaPoints?.length || 0) + (lvl.minimaPoints?.length || 0), 0) || 0,
        })),
      }
    }, targets.length)

    const buffer = Buffer.from(result.b64, 'base64')
    assert.equal(buffer.byteLength, result.byteLength)
    assert.equal(result.dimensions.length, targets.length)
    fs.writeFileSync(outFile, buffer)

    console.log(`Compiled ${targets.length} targets -> ${outFile} (${buffer.byteLength} bytes)`)
    targets.forEach((t, i) => {
      const dim = result.dimensions[i]
      const feat = result.featureCounts[i]
      console.log(`  [${i}] ${t.id.padEnd(13)} ${dim[0]}x${dim[1]}  trackingPts=${feat.trackingPoints}  matchingPts=${feat.matchingPoints}`)
    })
  } finally {
    await browser.close()
    server.close()
  }
})().catch(e => {
  console.error(e)
  process.exit(1)
})
