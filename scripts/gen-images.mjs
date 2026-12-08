/**
 * 生成多尺寸 webp，供列表与首页按需加载（体积约为原图 1/5）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = path.join(root, 'docs', 'public', 'photos')
const outDir = path.join(srcDir, 'opt')

const WIDTHS = [480, 960, 1440]

fs.mkdirSync(outDir, { recursive: true })

const files = fs
  .readdirSync(srcDir)
  .filter((f) => /\.(jpe?g|png)$/i.test(f))

let made = 0
let inBytes = 0
let outBytes = 0

for (const file of files) {
  const full = path.join(srcDir, file)
  const base = file.replace(/\.(jpe?g|png)$/i, '')
  const srcSize = fs.statSync(full).size
  const meta = await sharp(full).metadata()
  const maxW = meta.width || 0

  for (const w of WIDTHS) {
    if (maxW && maxW < w * 0.8) continue
    const out = path.join(outDir, `${base}-${w}.webp`)
    await sharp(full)
      .resize({ width: Math.min(w, maxW), withoutEnlargement: true })
      .webp({ quality: 74, effort: 5 })
      .toFile(out)
    made += 1
    inBytes += srcSize
    outBytes += fs.statSync(out).size
  }
}

console.log(
  `[images] ${files.length} 张原图 → ${made} 个 webp，平均 ${Math.round(outBytes / 1024)} KB（原图 ${Math.round(inBytes / 1024)} KB）`
)
