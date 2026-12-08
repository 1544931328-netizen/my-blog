/**
 * 构建前生成 RSS（docs/public/feed.xml）
 * 文章是仓库里的 Markdown，RSS 每次构建按最新内容重算，不需要手动维护
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts, escapeHtml } from './posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))
const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')

const origin = (site.url || 'https://ballonecuan.com').replace(/\/+$/, '')
const posts = readPosts(path.join(root, 'docs/journal')).filter((p) => !p.draft)

const linkOf = (p) => `${origin}${BASE}${p.link.replace(/^\//, '')}`

const items = posts
  .map(
    (p) => `    <item>
      <title>${escapeHtml(p.title)}</title>
      <link>${linkOf(p)}</link>
      <guid isPermaLink="true">${linkOf(p)}</guid>
      <pubDate>${new Date(`${p.date}T09:00:00+08:00`).toUTCString()}</pubDate>
      <description>${escapeHtml(p.summary)}</description>
${p.tags.map((t) => `      <category>${escapeHtml(t)}</category>`).join('\n')}
    </item>`
  )
  .join('\n')

const lastBuild = posts[0]
  ? new Date(`${posts[0].date}T09:00:00+08:00`).toUTCString()
  : new Date().toUTCString()

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(site.title)}</title>
    <link>${origin}${BASE}</link>
    <description>${escapeHtml(site.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${origin}${BASE}feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`

const out = path.join(root, 'docs/public/feed.xml')
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, xml, 'utf-8')
console.log(`[rss] ${posts.length} 篇 → docs/public/feed.xml`)
