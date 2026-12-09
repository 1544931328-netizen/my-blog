/**
 * 生成多尺寸 webp + 尺寸/占位清单，供列表与首页按需加载
 * - opt/<名>-480/960/1440.webp：按需加载的多尺寸图
 * - data/photos-manifest.json：固有宽高（防布局抖动）+ 24px 模糊占位（先出画面再出细节）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = path.join(root, 'docs', 'public', 'photos')
const outDir = path.join(srcDir, 'opt')
const manifestPath = path.join(root, 'data', 'photos-manifest.json')

const WIDTHS = [480, 960, 1440]

fs.mkdirSync(outDir, { recursive: true })

const files = fs.readdirSync(srcDir).filter((f) => /\.(jpe?g|png)$/i.test(f))

let made = 0
let inBytes = 0
let outBytes = 0
const manifest = {}

for (const file of files) {
  const full = path.join(srcDir, file)
  const base = file.replace(/\.(jpe?g|png)$/i, '')
  const srcSize = fs.statSync(full).size
  const meta = await sharp(full).metadata()
  const maxW = meta.width || 0
  const maxH = meta.height || 0

  const blur = await sharp(full)
    .resize({ width: 24, withoutEnlargement: true })
    .blur(1.1)
    .webp({ quality: 42 })
    .toBuffer()

  manifest[`/photos/${file}`] = {
    w: maxW,
    h: maxH,
    widths: [],
    blur: `data:image/webp;base64,${blur.toString('base64')}`
  }

  for (const w of WIDTHS) {
    if (maxW && maxW < w * 0.8) continue
    const out = path.join(outDir, `${base}-${w}.webp`)
    await sharp(full)
      .resize({ width: Math.min(w, maxW), withoutEnlargement: true })
      .webp({ quality: 74, effort: 5 })
      .toFile(out)
    manifest[`/photos/${file}`].widths.push(w)
    made += 1
    inBytes += srcSize
    outBytes += fs.statSync(out).size
  }
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8')

console.log(
  `[images] ${files.length} 张原图 → ${made} 个 webp，平均 ${Math.round(outBytes / 1024)} KB（原图 ${Math.round(inBytes / 1024)} KB），清单 ${Object.keys(manifest).length} 条`
)
