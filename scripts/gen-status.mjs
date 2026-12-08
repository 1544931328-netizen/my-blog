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
for (const m of modules) {
  if (!m.data) continue
  const file = path.join(root, 'data', `${m.data}.json`)
  if (!fs.existsSync(file)) continue
  const items = JSON.parse(fs.readFileSync(file, 'utf-8'))
  counts[m.key] = items.length
  for (const it of items) if (it.date) dates.push(it.date)
}

const latest = dates.filter(Boolean).sort().pop() || ''

const status = {
  updated: latest,
  counts: {
    posts: counts.journal || 0,
    images: counts.images || 0,
    videos: counts.videos || 0,
    picks: counts.picks || 0
  },
  writing: manual.writing || '',
  reading: manual.reading || '',
  rhythm: manual.rhythm || ''
}

const out = path.join(root, 'docs', '.vitepress', 'status.json')
fs.writeFileSync(out, JSON.stringify(status, null, 2), 'utf-8')
console.log(`[status] 更新 ${status.updated} / 日志 ${status.counts.posts} / 图片 ${status.counts.images} / 品推 ${status.counts.picks}`)
