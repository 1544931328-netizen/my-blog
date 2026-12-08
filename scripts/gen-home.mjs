/**
 * 构建前生成：入口海报（/）与模块页（/home）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts } from './posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))
const modules = JSON.parse(fs.readFileSync(path.join(root, 'data', 'modules.json'), 'utf-8'))
const posts = readPosts(path.join(root, 'docs/journal')).filter((p) => !p.draft)

const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')
const url = (p) => (BASE === '/' ? p : BASE.replace(/\/$/, '') + p)

const UNIT = { posts: '篇', gallery: '张', media: '段', cards: '件' }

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
    const unit = UNIT[m.kind] || '项'
    return `<a class="tile reveal" href="${url(m.route)}">
        <span class="tile-en">${m.en}</span>
        <h2 class="tile-title">${m.name}</h2>
        <p class="tile-desc">${m.desc}</p>
        <span class="tile-foot">${n > 0 ? `${n} ${unit}` : '看看'} <i aria-hidden="true">›</i></span>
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

const imageBase = '/photos/opt/hero'

const home = `---
layout: page
sidebar: false
aside: false
outline: false
lastUpdated: false
---

<div class="home">

  <section class="hero">
    <figure class="hero-media reveal">
      <img
        src="${url(`${imageBase}-1440.webp`)}"
        srcset="${url(`${imageBase}-480.webp`)} 480w, ${url(`${imageBase}-960.webp`)} 960w, ${url(`${imageBase}-1440.webp`)} 1440w"
        sizes="(max-width: 900px) 100vw, 52vw"
        alt="清晨光线下的木桌、白瓷杯与摊开的笔记本"
        loading="eager"
        fetchpriority="high"
        decoding="async"
      />
    </figure>
    <div class="hero-copy">
      <p class="hero-eyebrow reveal">${site.tagline || ''}</p>
      <h1 class="hero-title reveal">把喜欢的东西，<br>一件一件放好。</h1>
      <p class="hero-sub reveal">${site.description}</p>
      <div class="hero-actions reveal">
        <a class="btn btn-solid" href="${url('/journal/')}">读日志</a>
        <a class="btn btn-text" href="#modules">看看全部 <i aria-hidden="true">›</i></a>
      </div>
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

const splash = `---
layout: false
---

<a class="splash" href="${url('/home/')}" aria-label="进入 ${site.title}">
  <img
    class="splash-bg"
    src="${url('/photos/opt/poster-1440.webp')}"
    srcset="${url('/photos/opt/poster-960.webp')} 960w, ${url('/photos/opt/poster-1440.webp')} 1440w"
    sizes="100vw"
    alt=""
    fetchpriority="high"
    decoding="async"
  />
  <span class="splash-veil" aria-hidden="true"></span>
  <span class="splash-copy">
    <span class="splash-mark">${site.title}</span>
    <span class="splash-tag">${site.tagline}</span>
  </span>
  <span class="splash-enter">点击进入 <i aria-hidden="true">›</i></span>
</a>
`

fs.writeFileSync(path.join(root, 'docs/home.md'), home, 'utf-8')
fs.writeFileSync(path.join(root, 'docs/index.md'), splash, 'utf-8')
console.log(`[home] 卡片 ${modules.length} 张 / 最新日志 ${latest.length} 篇 / 入口海报已生成`)
