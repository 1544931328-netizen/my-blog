/**
 * 生成多尺寸 webp + avif + 尺寸/占位清单，供列表与首页按需加载
 * - opt/<名>-480/960/1440.webp：WebP 回退
 * - opt/<名>-480/960/1440.avif：支持 AVIF 的浏览器优先使用，体积约再小 35%-45%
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
const versionPath = path.join(root, 'data', '.images-version')

const WIDTHS = [480, 960, 1440]
// 改动编码参数时递增这个版本，构建时会重新生成全部派生图
const VERSION = 'webp74-eff5_avif50-eff3_v1'
const WEBP = { quality: 74, effort: 5 }
const AVIF = { quality: 50, effort: 3 }

fs.mkdirSync(outDir, { recursive: true })

const files = fs.readdirSync(srcDir).filter((f) => /\.(jpe?g|png)$/i.test(f))

const cached =
  fs.existsSync(versionPath) && fs.readFileSync(versionPath, 'utf-8').trim() === VERSION

let made = 0
let madeAvif = 0
let webpBytes = 0
let avifBytes = 0
const manifest = {}

const fresh = (out, srcStat) => {
  if (!fs.existsSync(out)) return false
  return fs.statSync(out).mtimeMs >= srcStat.mtimeMs
}

for (const file of files) {
  const full = path.join(srcDir, file)
  const srcStat = fs.statSync(full)
  const base = file.replace(/\.(jpe?g|png)$/i, '')
  const srcSize = srcStat.size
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
    const outWebp = path.join(outDir, `${base}-${w}.webp`)
    const outAvif = path.join(outDir, `${base}-${w}.avif`)
    const resize = { width: Math.min(w, maxW), withoutEnlargement: true }
    if (!cached || !fresh(outWebp, srcStat)) {
      await sharp(full).resize(resize).webp(WEBP).toFile(outWebp)
      made += 1
    }
    if (!cached || !fresh(outAvif, srcStat)) {
      await sharp(full).resize(resize).avif(AVIF).toFile(outAvif)
      madeAvif += 1
    }
    manifest[`/photos/${file}`].widths.push(w)
    webpBytes += fs.statSync(outWebp).size
    avifBytes += fs.statSync(outAvif).size
  }
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8')
fs.writeFileSync(versionPath, `${VERSION}\n`, 'utf-8')

console.log(
  `[images] ${files.length} 张原图 → 新增 ${made} 个 webp + ${madeAvif} 个 avif（webp 共 ${(
    webpBytes / 1048576
  ).toFixed(1)}MB，avif 共 ${(avifBytes / 1048576).toFixed(1)}MB），清单 ${Object.keys(manifest).length} 条`
)
