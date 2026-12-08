import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'

/** 去掉 Markdown 标记，取第一段正文作为摘要 */
function firstParagraph(content) {
  const text = content
    .replace(/^---[\s\S]*?---/, '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<[^>]+>/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && !l.startsWith('|') && !l.startsWith('---'))
    .join(' ')
    .replace(/[*_`>~\[\]()!]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > 110 ? text.slice(0, 110) + '…' : text
}

function normalizeDate(value, file, stat) {
  let d = value
  if (d instanceof Date && !isNaN(d)) return d.toISOString().slice(0, 10)
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10)
  const fromName = file.match(/(\d{4}-\d{2}-\d{2})/)
  if (fromName) return fromName[1]
  return stat.mtime.toISOString().slice(0, 10)
}

function normalizeTags(value) {
  if (!value) return []
  const arr = Array.isArray(value) ? value : String(value).split(/[,，、\s]+/)
  return arr.map((t) => String(t).trim()).filter(Boolean)
}

/**
 * 读取文章目录下所有 Markdown 文章
 * 只依赖 frontmatter，缺字段时自动兜底，保证智能体怎么写都不会把站点写崩
 */
export function readPosts(postsDir) {
  if (!fs.existsSync(postsDir)) return []
  const files = fs
    .readdirSync(postsDir)
    .filter((f) => f.toLowerCase().endsWith('.md') && f.toLowerCase() !== 'index.md')

  const posts = files.map((file) => {
    const full = path.join(postsDir, file)
    const stat = fs.statSync(full)
    const raw = fs.readFileSync(full, 'utf-8')
    let data = {}
    let content = raw
    try {
      const parsed = matter(raw)
      data = parsed.data || {}
      content = parsed.content || ''
    } catch {
      // frontmatter 写坏时不影响整个站点
    }
    const slug = file.replace(/\.md$/i, '')
    const date = normalizeDate(data.date, file, stat)
    return {
      file,
      slug,
      link: `/journal/${slug}`,
      title: String(data.title || slug),
      date,
      year: date.slice(0, 4),
      tags: normalizeTags(data.tags),
      summary: String(data.summary || data.description || firstParagraph(content)),
      draft: data.draft === true,
      mtime: stat.mtime
    }
  })

  return posts.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date)
    return byDate !== 0 ? byDate : b.mtime - a.mtime
  })
}

/** 按年份分组，返回 [{ year, posts }]，年份从新到旧 */
export function groupByYear(posts) {
  const map = new Map()
  for (const p of posts) {
    if (!map.has(p.year)) map.set(p.year, [])
    map.get(p.year).push(p)
  }
  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, list]) => ({ year, posts: list }))
}

/** 标签聚合，返回 [{ tag, slug, posts }]，按文章数从多到少 */
export function collectTags(posts) {
  const map = new Map()
  for (const p of posts) {
    for (const tag of p.tags) {
      if (!map.has(tag)) map.set(tag, [])
      map.get(tag).push(p)
    }
  }
  return [...map.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([tag, list]) => ({ tag, slug: tagSlug(tag), posts: list }))
}

/** 标签转 URL 片段，中文标签直接保留，非法字符替换为 - */
export function tagSlug(tag) {
  return String(tag)
    .trim()
    .replace(/[\\/:*?"<>|#%\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 渲染一条文章卡片；base 用于 GitHub Pages 子路径部署 */
export function renderPostItem(p, base = '/') {
  const tags = p.tags
    .map((t) => `<span class="post-tag">${escapeHtml(t)}</span>`)
    .join('')
  return `<div class="post-item">
  <a class="post-item-title" style="color:#1d1d1f" href="${base}${p.link.replace(/^\//, '')}">${escapeHtml(p.title)}</a>
  <div class="post-item-meta"><time>${p.date}</time>${tags}</div>
  <p class="post-item-summary">${escapeHtml(p.summary)}</p>
</div>`
}
