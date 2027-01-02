// A picture of a page, all of it, in a hidden browser that waits its turn: node german/review/shot.mjs <page under docs/> <file.png> [width] [zoom]
import { mkdirSync, rmdirSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { open } from '../../tests/browser.mjs'
const [page, out, width = 390, zoom = 1] = process.argv.slice(2), dir = path.join(tmpdir(), 'german-taps'), lock = path.join(dir, 'lock'); mkdirSync(dir, { recursive: true })
for (let n = 0; ; n++) { try { mkdirSync(lock); break } catch { try { if (Date.now() - statSync(lock).mtimeMs > 120000) { rmdirSync(lock); continue } } catch { continue } if (n > 600) throw new Error('somebody else has the browser'); await new Promise((r) => setTimeout(r, 300)) } }
process.on('exit', () => { try { rmdirSync(lock) } catch { /* gone */ } })
const b = await open()
try {
  await b.size(+width, 800, +zoom); await b.goto(page); await b.sleep(700)
  const h = await b.js('document.documentElement.scrollHeight'), wide = await b.js('document.documentElement.scrollWidth - innerWidth')
  writeFileSync(out, Buffer.from((await b.cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: +width, height: h, scale: 1 } })).data, 'base64'))
  console.log(`${h} high${wide > 0 ? `, and ${wide} px too wide` : ''}`, b.errors.join('\n'))
} finally { await b.close() }
process.exit(0)
