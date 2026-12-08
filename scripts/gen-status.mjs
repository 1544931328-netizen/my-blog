import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts } from './posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const modules = JSON.parse(fs.readFileSync(path.join(root, 'data', 'modules.json'), 'utf-8'))
const manualPath = path.join(root, 'data', 'status.json')
const manual = fs.existsSync(manualPath) ? JSON.parse(fs.readFileSync(manualPath, 'utf-8')) : {}

const posts = readPosts(path.join(root, 'docs', 'journal')).filter((p) => !p.draft)

const counts = { journal: posts.length }
const dates = posts.map((p) => p.date)
const bits = posts.map((p) => ({ date: p.date, title: p.title, href: p.link, kind: '日志' }))

for (const m of modules) {
  if (!m.data) continue
  const file = path.join(root, 'data', `${m.data}.json`)
  if (!fs.existsSync(file)) continue
  const items = JSON.parse(fs.readFileSync(file, 'utf-8'))
  counts[m.key] = items.length
  for (const it of items) {
    if (!it.date) continue
    dates.push(it.date)
    if (it.title) {
      const href = it.slug ? `${m.route}${it.slug}` : m.route
      bits.push({ date: it.date, title: it.title, href, kind: m.name })
    }
  }
}

const updated = dates.filter(Boolean).sort().pop() || ''
const latest = bits.sort((a, b) => b.date.localeCompare(a.date))[0] || null

// 近 7 天新增条数（以构建当天为基准）
const today = new Date().toISOString().slice(0, 10)
const weekAgo = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)
const week = bits.filter((x) => x.date >= weekAgo && x.date <= today).length

const clampPct = (v) => Math.max(0, Math.min(100, Number(v) || 0))

const volumes = Array.isArray(manual.writingVolumes)
  ? manual.writingVolumes
      .filter((v) => v && v.name)
      .map((v) => ({ name: String(v.name), pct: clampPct(v.pct) }))
  : []

const status = {
  updated,
  week,
  counts: {
    posts: counts.journal || 0,
    images: counts.images || 0,
    videos: counts.videos || 0,
    picks: counts.picks || 0
  },
  latest,
  writing: manual.writing || '',
  writingPct: clampPct(manual.writingPct),
  writingVolumes: volumes,
  reading: manual.reading || '',
  readingPct: clampPct(manual.readingPct),
  rhythm: manual.rhythm || ''
}

const out = path.join(root, 'docs', '.vitepress', 'status.json')
fs.writeFileSync(out, JSON.stringify(status, null, 2), 'utf-8')
console.log(`[status] 更新 ${status.updated} / 本周 ${week} / 日志 ${status.counts.posts} / 图片 ${status.counts.images}`)
