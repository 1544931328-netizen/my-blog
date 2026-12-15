/**
 * 构建前生成条目详情页（三级页）：品推、美学等
 * 一个 JSON 条目 = 一个 md 页面，路由 /<key>/<slug>
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = path.join(root, 'docs')
const modules = JSON.parse(fs.readFileSync(path.join(root, 'data/modules.json'), 'utf-8'))
let photoManifest = {}
try {
  photoManifest = JSON.parse(
    fs.readFileSync(path.join(root, 'data/photos-manifest.json'), 'utf-8')
  )
} catch {
  photoManifest = {}
}

const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')
const url = (p) => (BASE === '/' ? p : BASE.replace(/\/$/, '') + p)

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const titleOf = (it) => it.title || it.name || '无题'
const sortByDate = (arr) =>
  [...arr].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))

const mediaSrc = (v) => {
  if (v.type === 'bilibili') return `https://player.bilibili.com/player.html?bvid=${v.id}&page=1&high_quality=1&autoplay=0`
  if (v.type === 'youtube') return `https://www.youtube.com/embed/${v.id}`
  return v.src || ''
}

const isAudio = (v) => v.type === 'audio' || /\.(mp3|wav|m4a|ogg|flac)$/i.test(v.src || '')

const inline = (s = '') => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>')

/** 本地照片：AVIF 优先 + WebP 回退，按清单里的实际宽度生成 srcset */
const photoTag = (file, { alt = '', sizes = '(max-width: 900px) 92vw, 820px', loading = 'eager', priority = 'high' } = {}) => {
  if (typeof file !== 'string' || !file.startsWith('/photos/')) {
    return `<img src="${url(file)}" alt="${esc(alt)}" loading="${loading}"${priority ? ` fetchpriority="${priority}"` : ''} decoding="async" />`
  }
  const base = file.replace(/^\/photos\//, '').replace(/\.(jpe?g|png)$/i, '')
  const widths = photoManifest[file]?.widths?.length ? photoManifest[file].widths : [480, 960, 1440]
  const p = (ext, w) => url(`/photos/opt/${base}-${w}.${ext}`)
  const set = (ext) => widths.map((w) => `${p(ext, w)} ${w}w`).join(', ')
  const srcW = widths.includes(960) ? 960 : widths[widths.length - 1]
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><img src="${p('webp', srcW)}" srcset="${set('webp')}" sizes="${sizes}" alt="${esc(alt)}" loading="${loading}"${priority ? ` fetchpriority="${priority}"` : ''} decoding="async" /></picture>`
}

/** 段落区 */
const bodyBlock = (it) => {
  const paras = it.body || (it.comment ? [it.comment] : [])
  if (!paras.length) return ''
  return `<div class="detail-body">\n${paras.map((p) => `<p>${inline(p)}</p>`).join('\n')}\n</div>`
}

/** 参数表 */
const specBlock = (it) => {
  const rows = Object.entries(it.spec || {})
  if (!rows.length) return ''
  const inner = rows
    .map(([k, v]) => `  <div class="spec-row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join('\n')
  return `<dl class="detail-spec">\n${inner}\n</dl>`
}

/** 标签 */
const tagBlock = (it) => {
  if (!it.tags || !it.tags.length) return ''
  return `<p class="detail-tags">${it.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</p>`
}

/** 主媒体 */
const heroMedia = (it, kind) => {
  if (kind === 'grid' && it.image) {
    return `<figure class="detail-media is-${it.imageRatio || 'wide'}">\n  ${photoTag(it.image, { alt: titleOf(it) })}\n</figure>`
  }
  if (kind === 'media') {
    if (isAudio(it)) {
      return `<div class="detail-media is-audio">\n  <audio src="${url(mediaSrc(it))}" controls preload="metadata"></audio>\n</div>`
    }
    if (it.type === 'local') {
      return `<div class="detail-media is-video">\n  <video src="${url(mediaSrc(it))}"${it.poster ? ` poster="${url(it.poster)}"` : ''} controls playsinline preload="none"></video>\n</div>`
    }
    // 外链视频（B 站 / YouTube）：先显示封面按钮，点击后才加载第三方播放器 iframe
    return `<div class="detail-media is-video is-facade" data-embed="${esc(mediaSrc(it))}">\n  <button type="button" class="video-facade" aria-label="播放视频：${esc(titleOf(it))}">${it.poster ? `<img src="${url(it.poster)}" alt="" loading="lazy" decoding="async" />` : ''}<span class="video-facade-play" aria-hidden="true">▶</span><span class="video-facade-text">播放视频</span></button>\n</div>`
  }
  return ''
}

/** 底部导航（编辑部文字链风格） */
const navBlock = (m, prev, next) => {
  const home = `/${m.key}/`
  const up = prev
    ? `<a class="detail-nav-link" href="${url('/' + m.key + '/' + prev.slug)}" aria-label="上一条">← 上一条</a>`
    : '<span class="detail-nav-link is-disabled" aria-hidden="true">← 上一条</span>'
  const down = next
    ? `<a class="detail-nav-link" href="${url('/' + m.key + '/' + next.slug)}" aria-label="下一条">下一条 →</a>`
    : '<span class="detail-nav-link is-disabled" aria-hidden="true">下一条 →</span>'
  return `<nav class="detail-nav" aria-label="条目导航">
  ${up}
  <a class="detail-nav-link detail-nav-index" href="${url(home)}">回到${esc(m.name)}</a>
  ${down}
</nav>`
}

const written = []
let count = 0

for (const m of modules) {
  if (m.kind === 'posts' || m.kind === 'page') continue
  const dataPath = path.join(root, 'data', `${m.data}.json`)
  if (!fs.existsSync(dataPath)) continue
  const items = JSON.parse(fs.readFileSync(dataPath, 'utf-8'))
  const rows = sortByDate(items.filter((it) => it.slug))

  const dir = path.join(docsDir, m.key)
  fs.mkdirSync(dir, { recursive: true })

  rows.forEach((it, i) => {
    const prev = rows[i - 1]
    const next = rows[i + 1]
    const lead = it.summary || it.comment || ''
    const md = `---
title: ${JSON.stringify(titleOf(it))}
description: ${JSON.stringify(lead)}
aside: false
outline: false
lastUpdated: false
prev: false
next: false
---

<div class="detail">

<p class="detail-eyebrow"><a href="${url('/' + m.key + '/')}">${esc(m.name)}</a><span>·</span>${esc(it.date || '')}</p>

<h1 class="detail-title">${esc(titleOf(it))}</h1>

${lead ? `<p class="detail-lead">${esc(lead)}</p>` : ''}

${heroMedia(it, m.kind)}

${bodyBlock(it)}

${specBlock(it)}

${it.verdict ? `<p class="detail-verdict">${esc(it.verdict)}</p>` : ''}

${tagBlock(it)}

${it.url ? `<p class="detail-link"><a class="btn btn-solid" href="${esc(it.url)}" target="_blank" rel="noopener">去看看 <i aria-hidden="true">↗</i></a></p>` : ''}

${it.link ? `<p class="detail-link"><a class="btn btn-solid" href="${url(it.link)}">读全文 <i aria-hidden="true">›</i></a></p>` : ''}

${navBlock(m, prev, next)}

</div>
`
    fs.writeFileSync(path.join(dir, `${it.slug}.md`), md, 'utf-8')
    written.push(path.join(m.key, `${it.slug}.md`))
    count++
  })

  // 清掉已不存在的详情页（保留 index.md）
  const keep = new Set(rows.map((it) => `${it.slug}.md`))
  for (const f of fs.readdirSync(dir)) {
    if (f === 'index.md') continue
    if (!f.endsWith('.md')) continue
    if (!keep.has(f)) fs.rmSync(path.join(dir, f))
  }
}

console.log(`[details] 已生成 ${count} 个条目页`)
