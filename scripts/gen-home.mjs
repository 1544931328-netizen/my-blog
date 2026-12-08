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

const manualStatusPath = path.join(root, 'data', 'status.json')
const manualStatus = fs.existsSync(manualStatusPath)
  ? JSON.parse(fs.readFileSync(manualStatusPath, 'utf-8'))
  : {}

const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')
const url = (p) => (BASE === '/' ? p : BASE.replace(/\/$/, '') + p)

const UNIT = { posts: '篇', gallery: '张', media: '段', cards: '件', grid: '件' }

const TILE_IMG = {
  journal: 'tile-journal',
  images: 'tile-images',
  videos: 'tile-videos',
  picks: 'tile-picks',
  recipes: 'tile-recipes',
  aesthetics: 'tile-aesthetics',
  wiki: 'tile-wiki'
}

const optSet = (base, sizes) => {
  const p = (w) => url(`/photos/opt/${base}-${w}.webp`)
  return `src="${p(960)}" srcset="${p(480)} 480w, ${p(960)} 960w, ${p(1440)} 1440w" sizes="${sizes}"`
}

const allDates = posts.map((p) => p.date).filter(Boolean)

const countOf = (m) => {
  if (m.kind === 'posts') return posts.length
  try {
    const arr = JSON.parse(fs.readFileSync(path.join(root, 'data', `${m.data}.json`), 'utf-8'))
    if (Array.isArray(arr)) {
      for (const it of arr) {
        if (it && it.date) allDates.push(it.date)
      }
      return arr.length
    }
    return 0
  } catch {
    return 0
  }
}

// 模块页只放内容板块，联系方式不进这个页面
const homeModules = modules.filter((m) => m.key !== 'contact')
const primaryKeys = new Set(['journal', 'images', 'videos', 'picks'])
const primaryModules = homeModules.filter((m) => primaryKeys.has(m.key))
const secondaryModules = homeModules.filter((m) => !primaryKeys.has(m.key))

const renderCard = (m, sizes) => {
  const n = countOf(m)
  const unit = m.unit || UNIT[m.kind] || '项'
  const base = TILE_IMG[m.key]
  const media = base
    ? `<figure class="tile-media"><img class="tile-img" ${optSet(base, sizes)} alt="${m.name}" loading="lazy" decoding="async"></figure>`
    : ''
  const countText = n > 0 ? `${n} ${unit}` : '进入'
  return `<a class="tile reveal" href="${url(m.route)}">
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
  .map((m) => renderCard(m, '(max-width: 860px) 92vw, 46vw'))
  .join('\n      ')

const secondaryCards = secondaryModules
  .map((m) => renderCard(m, '(max-width: 860px) 92vw, 30vw'))
  .join('\n      ')

const latestDate = allDates.sort().pop() || ''
const mmdd = latestDate ? latestDate.slice(5).replace('-', '.') : ''

const nowParts = []
if (manualStatus.writing) {
  const activeVol = Array.isArray(manualStatus.writingVolumes)
    ? manualStatus.writingVolumes[manualStatus.writingVolumes.length - 1]
    : null
  const volNote = activeVol && activeVol.name ? ` ${activeVol.name}` : ''
  nowParts.push(`在写《${manualStatus.writing}》${volNote}`)
}
if (manualStatus.reading) {
  nowParts.push(`在读${manualStatus.reading}`)
}
const nowSummary = nowParts.join(' · ') || '静默写作与影像归档中'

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
      <img
        src="${url(`${imageBase}-1440.webp`)}"
        srcset="${url(`${imageBase}-480.webp`)} 480w, ${url(`${imageBase}-960.webp`)} 960w, ${url(`${imageBase}-1440.webp`)} 1440w"
        sizes="(max-width: 900px) 100vw, 680px"
        alt="山间日式民宿里，坐在沙发上看书的女性"
        loading="eager"
        fetchpriority="high"
        decoding="async"
      />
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

  <a class="now-strip reveal" href="${url('/now')}">
    <span class="now-label">此刻</span>
    <span class="now-text">${nowSummary}</span>
    <span class="now-meta">${mmdd ? `更新于 ${mmdd}` : '现在'} <i aria-hidden="true">→</i></span>
  </a>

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
        <a class="btn btn-solid" href="${url('/now')}">现在在做什么</a>
        <a class="btn btn-text" href="${url('/archive/')}">看全部归档 <i aria-hidden="true">→</i></a>
      </div>
    </div>
    <figure class="statement-media">
      <img
        src="${url('/photos/opt/statement-960.webp')}"
        srcset="${url('/photos/opt/statement-480.webp')} 480w, ${url('/photos/opt/statement-960.webp')} 960w, ${url('/photos/opt/statement-1440.webp')} 1440w"
        sizes="(max-width: 900px) 92vw, 560px"
        alt="秋日木桌与枝叶光影"
        loading="lazy"
        decoding="async"
      />
    </figure>
  </section>

</div>
`

const splash = `---
layout: false
---

<div class="splash">
  <a class="splash-stage" href="${url('/home/')}" aria-label="进入 ${site.title}">
    <img
      class="splash-bg"
      src="${url('/photos/opt/splash-1440.webp')}"
      srcset="${url('/photos/opt/splash-960.webp')} 960w, ${url('/photos/opt/splash-1440.webp')} 1440w"
      sizes="100vw"
      alt=""
      fetchpriority="high"
      decoding="async"
    />
    <span class="splash-veil" aria-hidden="true"></span>
  </a>

  <header class="splash-nav" aria-label="快捷导航">
    <a class="splash-brand" href="${url('/home/')}">
      <img src="${url('/favicon.svg')}" alt="" width="20" height="20" />
      <span>川屹</span>
    </a>
    <nav class="splash-links">
      <a href="${url('/journal/')}">日志</a>
      <a href="${url('/images/')}">影像</a>
      <a href="${url('/works')}">作品</a>
      <a href="${url('/about')}">关于</a>
    </nav>
  </header>

  <div class="splash-copy">
    <h1 class="splash-mark">川屹<span class="splash-seal">C/Y</span></h1>
    <p class="splash-tag">裘维瀚的影像、文字与器物档案</p>
    <a class="splash-enter" href="${url('/home/')}">寻迹进入 <i aria-hidden="true">→</i></a>
  </div>
</div>
`

fs.writeFileSync(path.join(root, 'docs/home.md'), home, 'utf-8')
fs.writeFileSync(path.join(root, 'docs/index.md'), splash, 'utf-8')
console.log(`[home] 卡片 ${homeModules.length} 张 / 最新日志 ${latest.length} 篇 / 入口海报已生成`)
