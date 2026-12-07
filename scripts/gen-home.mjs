/**
 * 构建前生成首页（园图式布局）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts } from './posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))
const modules = JSON.parse(fs.readFileSync(path.join(root, 'data/modules.json'), 'utf-8'))
const posts = readPosts(path.join(root, 'docs/posts')).filter((p) => !p.draft)

const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')
const url = (p) => (BASE === '/' ? p : BASE.replace(/\/$/, '') + p)

const countOf = (m) => {
  if (m.kind === 'posts') return posts.length
  try {
    const arr = JSON.parse(fs.readFileSync(path.join(root, 'data', `${m.data}.json`), 'utf-8'))
    return Array.isArray(arr) ? arr.length : 0
  } catch {
    return 0
  }
}

const cells = modules
  .map((m) => {
    const n = countOf(m)
    return `<a class="yuan-cell" href="${url(m.route)}"><span class="yuan-group">${m.group}</span><span class="yuan-num">${n > 0 ? n : ''}</span><span class="yuan-name">${m.name}</span><span class="yuan-sub">${m.subtitle}</span></a>`
  })
  .join('\n      ')

const latest = posts.slice(0, 4)
const latestHtml = latest.length
  ? latest
      .map(
        (p) => `<li>
        <a href="${url(p.link)}">${p.title}</a>
        <time>${p.date || ''}</time>
      </li>`
      )
      .join('\n      ')
  : '<li class="is-empty">尚无一字。</li>'

const home = `---
layout: page
sidebar: false
aside: false
outline: false
lastUpdated: false
---

<div class="home">
  <header class="home-hero">
    <span class="home-seal" aria-hidden="true">川</span>
    <h1 class="home-title">${site.title}</h1>
    <p class="home-sub">${site.tagline}</p>
    <p class="home-desc">${site.description}</p>
  </header>

  <section class="home-section home-yuan" id="yuan">
    <div class="home-label">园图</div>
    <div class="yuan-grid">
      ${cells}
    </div>
  </section>

  <section class="home-section home-latest">
    <div class="home-label">近作</div>
    <ol class="home-latest-list">
      ${latestHtml}
    </ol>
  </section>

  <div class="home-quiet">
    <span></span>
    <p>慢一点，但东西都留得住。</p>
  </div>
</div>
`

fs.writeFileSync(path.join(root, 'docs/index.md'), home, 'utf-8')
console.log(`[home] 园图 ${modules.length} 处 / 近作 ${latest.length} 篇`)
