/**
 * 构建前自动生成：首页、文章归档页、标签页
 * 由 npm run build / npm run dev 自动触发，无需手动运行
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts, groupByYear, collectTags, renderPostItem, escapeHtml } from './posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = path.join(root, 'docs')
const postsDir = path.join(docsDir, 'posts')
const tagsDir = path.join(docsDir, 'tags')

const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))
const yamlStr = (s) => JSON.stringify(String(s))

// 部署在子路径时（如 GitHub Pages 的 /my-blog/）通过 BLOG_BASE 指定，默认根路径
const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')

const posts = readPosts(postsDir).filter((p) => !p.draft)
const years = groupByYear(posts)
const tags = collectTags(posts)

fs.mkdirSync(tagsDir, { recursive: true })

// ---------- 首页 ----------
const latest = posts.slice(0, 8)
const homeMd = `---
layout: home
hero:
  name: ${yamlStr(site.title)}
  text: ${yamlStr(site.tagline)}
  tagline: ${yamlStr(site.description)}
  actions:
    - theme: brand
      text: 全部文章
      link: /posts/
    - theme: alt
      text: 关于我
      link: /about
---

<div class="home-section">
  <div class="home-section-head">
    <span class="home-section-title">最新文章</span>
    <a class="home-section-more" href="${BASE}posts/">全部 ${posts.length} 篇 →</a>
  </div>
  <div class="post-list">
${latest.map((p) => renderPostItem(p, BASE)).join('\n')}
  </div>
</div>
`
fs.writeFileSync(path.join(docsDir, 'index.md'), homeMd, 'utf-8')

// ---------- 归档页 ----------
const archiveSections = years
  .map(
    (y) => `<h2 class="year-title" id="y${y.year}">${y.year} 年<span class="year-count">${y.posts.length} 篇</span></h2>
<div class="post-list">
${y.posts.map((p) => renderPostItem(p, BASE)).join('\n')}
</div>`
  )
  .join('\n\n')

const archiveMd = `---
title: 全部文章
outline: false
sidebar: false
---

<div class="archive-head">
  <p>共 <strong>${posts.length}</strong> 篇文章，按时间倒序排列。也可以直接按 <kbd>Ctrl</kbd> + <kbd>K</kbd> 全文搜索。</p>
</div>

${archiveSections || '<p>还没有文章，发布第一篇吧。</p>'}
`
fs.writeFileSync(path.join(postsDir, 'index.md'), archiveMd, 'utf-8')

// ---------- 标签总览 ----------
const tagCloud = tags
  .map(
    (t) =>
      `<a class="tag-pill" href="${BASE}tags/${encodeURI(t.slug)}">${escapeHtml(t.tag)}<span class="tag-count">${t.posts.length}</span></a>`
  )
  .join('\n')

const tagsIndexMd = `---
title: 标签
outline: false
sidebar: false
---

<div class="tag-cloud">
${tagCloud || '<p>还没有标签。</p>'}
</div>
`
fs.writeFileSync(path.join(tagsDir, 'index.md'), tagsIndexMd, 'utf-8')

// ---------- 每个标签一页 ----------
const keep = new Set(['index.md'])
for (const t of tags) {
  const fileName = `${t.slug}.md`
  keep.add(fileName)
  const md = `---
title: ${yamlStr('标签：' + t.tag)}
outline: false
sidebar: false
---

<div class="archive-head">
  <p>标签「<strong>${escapeHtml(t.tag)}</strong>」下共 ${t.posts.length} 篇，<a href="${BASE}tags/">返回全部标签</a>。</p>
</div>

<div class="post-list">
${t.posts.map((p) => renderPostItem(p, BASE)).join('\n')}
</div>
`
  fs.writeFileSync(path.join(tagsDir, fileName), md, 'utf-8')
}

// 清掉已不存在的标签页
for (const f of fs.readdirSync(tagsDir)) {
  if (!keep.has(f)) fs.rmSync(path.join(tagsDir, f))
}

console.log(`[gen] 文章 ${posts.length} 篇 / 标签 ${tags.length} 个 / 归档页与标签页已更新`)
