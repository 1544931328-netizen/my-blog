/**
 * 构建前生成首页（苹果式：大标题 + 卡片网格 + 最新日志）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts } from './posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))
const modules = JSON.parse(fs.readFileSync(path.join(root, 'data/modules.json'), 'utf-8'))
const posts = readPosts(path.join(root, 'docs/journal')).filter((p) => !p.draft)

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

const cards = modules
  .map((m) => {
    const n = countOf(m)
    return `<a class="tile reveal" href="${url(m.route)}">
        <span class="tile-en">${m.en}</span>
        <h2 class="tile-title">${m.name}</h2>
        <p class="tile-desc">${m.desc}</p>
        <span class="tile-foot">${n > 0 ? `${n} 篇` : '看看'} <i aria-hidden="true">›</i></span>
      </a>`
  })
  .join('\n      ')

const latest = posts.slice(0, 4)
const latestHtml = latest.length
  ? latest
      .map(
        (p) => `<li class="post-row reveal">
        <a class="post-row-main" href="${url(p.link)}">
          <span class="post-row-title">${p.title}</span>
          <span class="post-row-sum">${p.summary || ''}</span>
        </a>
        <time class="post-row-date">${p.date || ''}</time>
      </li>`
      )
      .join('\n      ')
  : '<li class="post-row is-empty">还没有日志，等第一篇。</li>'

const home = `---
layout: page
sidebar: false
aside: false
outline: false
lastUpdated: false
---

<div class="home">

  <section class="hero">
    <p class="hero-eyebrow reveal">${site.tagline || ''}</p>
    <h1 class="hero-title reveal">把喜欢的东西，<br>一件一件放好。</h1>
    <p class="hero-sub reveal">${site.description}</p>
    <div class="hero-actions reveal">
      <a class="btn btn-solid" href="${url('/journal/')}">读日志</a>
      <a class="btn btn-text" href="#modules">看看全部 <i aria-hidden="true">›</i></a>
    </div>
  </section>

  <section class="module-section" id="modules">
    <div class="section-head reveal">
      <h2>七个板块</h2>
      <p>写的、拍的、用的、想的，各放一处。</p>
    </div>
    <div class="tile-grid">
      ${cards}
    </div>
  </section>

  <section class="latest-section">
    <div class="section-head reveal">
      <h2>最新日志</h2>
      <p>想到什么写什么。</p>
    </div>
    <ol class="post-list">
      ${latestHtml}
    </ol>
    <a class="btn btn-text more-link reveal" href="${url('/journal/')}">全部日志 <i aria-hidden="true">›</i></a>
  </section>

  <section class="statement reveal">
    <p>不追热点，不迎合算法。<br>只放真正想留下来的东西。</p>
    <p class="statement-actions">
      <a class="btn btn-ghost" href="${url('/now')}">现在在做什么</a>
      <a class="btn btn-text" href="${url('/archive/')}">看归档 <i aria-hidden="true">›</i></a>
    </p>
  </section>

</div>
`

fs.writeFileSync(path.join(root, 'docs/index.md'), home, 'utf-8')
console.log(`[home] 卡片 ${modules.length} 张 / 最新日志 ${latest.length} 篇`)
