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

const UNIT = { posts: '篇', gallery: '张', cards: '件', grid: '件', timeline: '张', music: '首' }

const TILE_IMG = {
  journal: 'tile-journal',
  images: 'autumn-pond', // 用自己拍的秋日池塘当封面，影像页本来就是这些照片
  picks: 'tile-picks',
  recipes: 'tile-recipes',
  aesthetics: 'tile-aesthetics',
  music: 'tile-music'
}

const opt = (base, ext, w) => url(`/photos/opt/${base}-${w}.${ext}`)
const srcSet = (base, ext, widths) =>
  widths.map((w) => `${opt(base, ext, w)} ${w}w`).join(', ')
const WIDTHS = [480, 960, 1440]

// 优先 AVIF，不支持时回退 WebP；图片尺寸 / 懒加载 / 优先级由调用方指定
const picture = ({ base, sizes, alt = '', cls = '', loading = 'lazy', priority = '', widths = WIDTHS, srcW = 960 }) => {
  const img = `<img${cls ? ` class="${cls}"` : ''} src="${opt(base, 'webp', srcW)}" srcset="${srcSet(base, 'webp', widths)}" sizes="${sizes}" alt="${alt}" loading="${loading}"${priority ? ` fetchpriority="${priority}"` : ''} decoding="async">`
  return `<picture><source type="image/avif" srcset="${srcSet(base, 'avif', widths)}" sizes="${sizes}">${img}</picture>`
}

const countOf = (m) => {
  if (m.kind === 'posts') return posts.length
  try {
    const arr = JSON.parse(fs.readFileSync(path.join(root, 'data', `${m.data}.json`), 'utf-8'))
    return Array.isArray(arr) ? arr.length : 0
  } catch {
    return 0
  }
}

const homeModules = modules.filter((m) => m.kind !== 'page')
const primaryKeys = new Set(['journal', 'images', 'picks'])
const primaryModules = homeModules.filter((m) => primaryKeys.has(m.key))
const secondaryModules = homeModules.filter((m) => !primaryKeys.has(m.key))

const renderCard = (m, sizes, extra = '') => {
  const n = countOf(m)
  const unit = m.unit || UNIT[m.kind] || '项'
  const base = TILE_IMG[m.key]
  const media = base
    ? `<figure class="tile-media">${picture({ base, sizes, alt: m.name, cls: 'tile-img' })}</figure>`
    : ''
  const countText = n > 0 ? `${n} ${unit}` : '进入'
  return `<a class="tile reveal${extra}" href="${url(m.route)}">
        ${media}
        <div class="tile-body">
          <div class="tile-meta">
            <span class="tile-en">${m.en}</span>
            <span class="tile-count">${countText}</span>
          </div>
          <h3 class="tile-title">${m.name}</h3>
          <p class="tile-desc">${m.desc}</p>
        </div>
      </a>`
}

const primaryCards = primaryModules
  .map((m) => renderCard(m, '(max-width: 860px) 92vw, 30vw'))
  .join('\n      ')

// 次级卡片数量为奇数时，最后一张横跨整行，避免留一个孤零零的空格
const secondaryCards = secondaryModules
  .map((m, i) => {
    const isLastOdd = secondaryModules.length % 2 === 1 && i === secondaryModules.length - 1
    return renderCard(
      m,
      isLastOdd ? '(max-width: 860px) 92vw, 56vw' : '(max-width: 860px) 92vw, 46vw',
      isLastOdd ? ' is-wide' : ''
    )
  })
  .join('\n      ')

const latest = posts.slice(0, 4)
const latestHtml = latest.length
  ? latest
      .map(
        (p) => `<li class="post-row reveal">
        <time class="post-row-date">${p.date || ''}</time>
        <a class="post-row-main" href="${url(p.link)}">
          <span class="post-row-title">${p.title}</span>
          <span class="post-row-sum">${p.summary || ''}</span>
        </a>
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
      ${picture({
        base: 'hero',
        sizes: '(max-width: 900px) 100vw, 680px',
        alt: '山间日式民宿里，坐在沙发上看书的女性',
        loading: 'eager',
        priority: 'high',
        srcW: 1440
      })}
    </figure>
    <div class="hero-copy">
      <p class="hero-eyebrow reveal">${site.tagline || ''}</p>
      <h1 class="hero-title reveal">把喜欢的，<br>放在看得见的地方。</h1>
      <p class="hero-sub reveal">我拍的照片、写过的长文，和用得久才敢推荐的几样东西。</p>
      <div class="hero-actions reveal">
        <a class="btn btn-solid" href="${url('/journal/')}">读日志</a>
        <a class="btn btn-text" href="#modules">浏览板块 <i aria-hidden="true">›</i></a>
      </div>
    </div>
  </section>

  <section class="module-section" id="modules">
    <div class="section-head reveal">
      <p class="section-eyebrow">Index</p>
      <h2>分门别类</h2>
    </div>
    <div class="tile-grid tile-grid-primary">
      ${primaryCards}
    </div>
    <div class="tile-grid tile-grid-secondary">
      ${secondaryCards}
    </div>
  </section>

  <section class="latest-section">
    <div class="section-head section-head-row reveal">
      <div>
        <p class="section-eyebrow">Journal</p>
        <h2>最新日志</h2>
      </div>
      <a class="btn btn-text" href="${url('/journal/')}">全部日志 <i aria-hidden="true">→</i></a>
    </div>
    <ol class="post-list">
      ${latestHtml}
    </ol>
  </section>

  <section class="statement reveal">
    <div class="statement-copy">
      <p class="section-eyebrow">Colophon</p>
      <p class="statement-quote">不追热点，不迎合算法。<br>只放真正想留下来的东西。</p>
      <div class="statement-actions">
        <a class="btn btn-solid" href="${url('/works')}">看我的作品</a>
        <a class="btn btn-text" href="${url('/about')}">关于我 <i aria-hidden="true">→</i></a>
      </div>
    </div>
    <figure class="statement-media">
      ${picture({
        base: 'statement',
        sizes: '(max-width: 900px) 92vw, 560px',
        alt: '秋日木桌与枝叶光影'
      })}
    </figure>
  </section>

</div>
`

const splash = `---
layout: false
---

<div class="splash">
  <a class="splash-stage" href="${url('/home')}" aria-label="进入 ${site.title}">
    ${picture({
      base: 'splash',
      sizes: '100vw',
      loading: 'eager',
      priority: 'high',
      widths: [960, 1440],
      srcW: 1440,
      cls: 'splash-bg'
    })}
    <span class="splash-veil" aria-hidden="true"></span>
  </a>

  <header class="splash-nav" aria-label="快捷导航">
    <a class="splash-brand" href="${url('/home')}">
      <img src="${url('/favicon.svg')}" alt="" width="20" height="20" />
      <span>川屹</span>
    </a>
    <nav class="splash-links">
      <a href="${url('/journal/')}">日志</a>
      <a href="${url('/images/')}">影像</a>
      <a href="${url('/works')}">作品</a>
      <a href="${url('/music/')}">音乐</a>
      <a href="${url('/about')}">简介</a>
    </nav>
  </header>

  <div class="splash-copy">
    <h1 class="splash-mark">川屹<span class="splash-seal">C/Y</span></h1>
    <p class="splash-tag">川流不息 · 屹立不倒</p>
    <a class="splash-enter" href="${url('/home')}">寻迹进入 <i aria-hidden="true">→</i></a>
  </div>
</div>
`

fs.writeFileSync(path.join(root, 'docs/home.md'), home, 'utf-8')
fs.writeFileSync(path.join(root, 'docs/index.md'), splash, 'utf-8')
console.log(`[home] 卡片 ${homeModules.length} 张 / 最新日志 ${latest.length} 篇 / 入口海报已生成`)
