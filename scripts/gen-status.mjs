import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts, collectTags } from './posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const modules = JSON.parse(fs.readFileSync(path.join(root, 'data', 'modules.json'), 'utf-8'))
const sidebarPath = path.join(root, 'data', 'sidebar.json')
const sidebar = fs.existsSync(sidebarPath) ? JSON.parse(fs.readFileSync(sidebarPath, 'utf-8')) : {}
const worksPath = path.join(root, 'data', 'works.json')
const works = fs.existsSync(worksPath) ? JSON.parse(fs.readFileSync(worksPath, 'utf-8')) : []

const posts = readPosts(path.join(root, 'docs', 'journal')).filter((p) => !p.draft)
const tags = collectTags(posts).map((t) => ({
  tag: t.tag,
  slug: t.slug,
  count: t.posts.length
}))

const counts = { journal: posts.length, works: Array.isArray(works) ? works.length : 0 }
const dates = posts.map((p) => p.date)

for (const m of modules) {
  if (!m.data) continue
  const file = path.join(root, 'data', `${m.data}.json`)
  if (!fs.existsSync(file)) continue
  const items = JSON.parse(fs.readFileSync(file, 'utf-8'))
  counts[m.key] = Array.isArray(items) ? items.length : 0
  if (Array.isArray(items)) {
    for (const it of items) {
      if (it && it.date) dates.push(it.date)
    }
  }
}

const updated = dates.filter(Boolean).sort().pop() || ''

const recentPosts = posts.slice(0, 4).map((p) => ({
  title: p.title,
  date: p.date || '',
  link: p.link
}))

const data = {
  updated,
  counts: {
    posts: counts.journal || 0,
    images: counts.images || 0,
    picks: counts.picks || 0,
    works: counts.works || 0,
    aesthetics: counts.aesthetics || 0,
    recipes: counts.recipes || 0
  },
  recentPosts,
  tags,
  sidebar
}

const out = path.join(root, 'docs', '.vitepress', 'status.json')
fs.writeFileSync(out, JSON.stringify(data, null, 2), 'utf-8')
console.log(
  `[sidebar-data] 更新 ${data.updated} / 日志 ${data.counts.posts} / 影像 ${data.counts.images} / 品推 ${data.counts.picks}`
)
