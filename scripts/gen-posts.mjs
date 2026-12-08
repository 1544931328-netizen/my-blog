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
const postsDir = path.join(docsDir, 'journal')
const tagsDir = path.join(docsDir, 'tags')

const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))
const yamlStr = (s) => JSON.stringify(String(s))

// 部署在子路径时（如 GitHub Pages 的 /my-blog/）通过 BLOG_BASE 指定，默认根路径
const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')

const posts = readPosts(postsDir).filter((p) => !p.draft)
const years = groupByYear(posts)
const tags = collectTags(posts)

fs.mkdirSync(tagsDir, { recursive: true })

// ---------- 首页由 gen-home.mjs 生成 ----------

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
title: 日志
aside: false
outline: false
sidebar: false
prev: false
next: false
---

<h1 class="page-title">日志</h1>
<p class="page-lead">共 ${posts.length} 篇，按时间倒序。按 <kbd>Ctrl</kbd> + <kbd>K</kbd> 可全文搜索。</p>
<p class="page-chips"><a class="chip" href="${BASE}archive/">归档</a><a class="chip" href="${BASE}tags/">标签</a></p>

${archiveSections || '<p>还没有日志，发布第一篇吧。</p>'}
`
fs.writeFileSync(path.join(postsDir, 'index.md'), archiveMd, 'utf-8')

// ---------- 归档（按年月的时间线） ----------
const archiveDir = path.join(docsDir, 'archive')
fs.mkdirSync(archiveDir, { recursive: true })

const timeline = years
  .map(
    (y) => `<section class="tl-year-block">
<div class="tl-year">${y.year}<span class="tl-year-count">${y.posts.length}</span></div>
<div class="tl-rows">
${y.posts
  .map(
    (p) => `<a class="tl-row" href="${BASE}${p.link.replace(/^\//, '')}"><time>${String(p.date || '').slice(5)}</time><span>${escapeHtml(p.title)}</span></a>`
  )
  .join('\n')}
</div>
</section>`
  )
  .join('\n')

const archivePageMd = `---
title: 归档
aside: false
outline: false
prev: false
next: false
---

<h1 class="page-title">归档</h1>
<p class="page-lead">共 ${posts.length} 篇，按年份倒序列出，点标题进原文。</p>

${timeline || '<p>还没有日志。</p>'}

<p class="page-chips"><a class="chip" href="${BASE}journal/">按时间读</a><a class="chip" href="${BASE}tags/">按标签读</a></p>
`
fs.writeFileSync(path.join(archiveDir, 'index.md'), archivePageMd, 'utf-8')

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
prev: false
next: false
---

<h1 class="page-title">标签</h1>
<p class="page-lead">按主题翻。</p>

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
prev: false
next: false
---

<h1 class="page-title">${escapeHtml(t.tag)}</h1>
<p class="page-lead">同类文章。</p>

<div class="archive-head">
  <p>共 ${t.posts.length} 篇，<a href="${BASE}tags/">返回全部标签</a>。</p>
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
