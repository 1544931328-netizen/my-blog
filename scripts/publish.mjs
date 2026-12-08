#!/usr/bin/env node
/**
 * 博客文章发布工具 —— 基于 GitHub Contents API
 *
 * 用法：
 *   node scripts/publish.mjs --file 文章.md           发布一篇 Markdown 文件
 *   node scripts/publish.mjs --file 文章.md --update  同路径已存在时覆盖更新
 *   node scripts/publish.mjs --file 文章.md --slug my-post   指定 URL 片段
 *   echo "# 标题" | node scripts/publish.mjs --stdin   从标准输入读取内容
 *   node scripts/publish.mjs --list                   列出线上已有文章
 *   node scripts/publish.mjs --delete --slug my-post  删除一篇文章
 *   node scripts/publish.mjs --image 照片.jpg         上传图片到 docs/public/photos/
 *   node scripts/publish.mjs --image 照片.jpg --name 西湖.jpg --update
 *   node scripts/publish.mjs --check                  检查 Token 与仓库是否可用
 *
 * 配置来源：环境变量或项目根目录 .env
 *   BLOG_GITHUB_TOKEN / BLOG_GITHUB_REPO / BLOG_GITHUB_BRANCH / BLOG_POSTS_DIR
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// ---------- 读取 .env ----------
function loadEnv() {
  const envPath = path.join(root, '.env')
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (!m) continue
      const val = m[2].replace(/^["']|["']$/g, '')
      if (!process.env[m[1]]) process.env[m[1]] = val
    }
  }
}
loadEnv()

const TOKEN = process.env.BLOG_GITHUB_TOKEN || ''
const REPO = process.env.BLOG_GITHUB_REPO || ''
const BRANCH = process.env.BLOG_GITHUB_BRANCH || 'main'
const POSTS_DIR = (process.env.BLOG_POSTS_DIR || 'docs/journal').replace(/^\/|\/$/g, '')

// ---------- 参数解析 ----------
const argv = process.argv.slice(2)
const flags = new Set(argv.filter((a) => a.startsWith('--')))
const opt = (name) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 ? argv[i + 1] : undefined
}

function die(msg) {
  console.error(`\n✖ ${msg}\n`)
  process.exit(1)
}

function requireConfig() {
  if (!TOKEN) die('缺少 BLOG_GITHUB_TOKEN，请在项目根目录 .env 中配置')
  if (!/^[\w.-]+\/[\w.-]+$/.test(REPO)) die('缺少或格式错误的 BLOG_GITHUB_REPO，应形如 用户名/仓库名')
}

// ---------- GitHub API ----------
const API = 'https://api.github.com'

async function gh(method, apiPath, body) {
  const res = await fetch(`${API}${apiPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'personal-blog-publisher'
    },
    body: body ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = { raw: text }
  }
  return { ok: res.ok, status: res.status, data }
}

async function getFileSha(filePath) {
  const r = await gh('GET', `/repos/${REPO}/contents/${filePath}?ref=${BRANCH}`)
  if (r.ok && r.data?.sha) return r.data.sha
  return null
}

function slugify(input) {
  return String(input)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!m) return {}
  const data = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/)
    if (!kv) continue
    let v = kv[2].trim().replace(/^["']|["']$/g, '')
    if (v.startsWith('[') && v.endsWith(']')) {
      v = v.slice(1, -1).split(/[,，]/).map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean)
    }
    data[kv[1]] = v
  }
  return data
}

function today() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// ---------- 动作 ----------
async function check() {
  requireConfig()
  const r = await gh('GET', `/repos/${REPO}`)
  if (!r.ok) {
    if (r.status === 401) die('Token 无效或已过期，请重新生成')
    if (r.status === 404) die(`仓库 ${REPO} 不存在，或 Token 没有该仓库的访问权限`)
    die(`检查失败：HTTP ${r.status} ${JSON.stringify(r.data)}`)
  }
  const l = await gh('GET', `/repos/${REPO}/contents/${POSTS_DIR}?ref=${BRANCH}`)
  console.log(`✔ 连接正常`)
  console.log(`  仓库：${r.data.full_name}（${r.data.private ? '私有' : '公开'}）`)
  console.log(`  分支：${BRANCH}`)
  console.log(`  文章目录：${POSTS_DIR}（当前 ${Array.isArray(l.data) ? l.data.length : 0} 个文件）`)
}

async function list() {
  requireConfig()
  const r = await gh('GET', `/repos/${REPO}/contents/${POSTS_DIR}?ref=${BRANCH}`)
  if (!r.ok) die(`读取目录失败：HTTP ${r.status}`)
  const files = (Array.isArray(r.data) ? r.data : []).filter((f) => f.name.endsWith('.md') && f.name !== 'index.md')
  if (!files.length) {
    console.log('（线上还没有文章）')
    return
  }
  console.log(`共 ${files.length} 篇：\n`)
  for (const f of files) {
    console.log(`  ${f.name.replace(/\.md$/, '')}    ${(f.size / 1024).toFixed(1)} KB`)
  }
}

async function publish() {
  requireConfig()

  let raw
  let sourceName
  if (flags.has('--stdin')) {
    raw = fs.readFileSync(0, 'utf-8')
    sourceName = ''
  } else if (opt('file')) {
    const p = path.resolve(opt('file'))
    if (!fs.existsSync(p)) die(`找不到文件：${p}`)
    raw = fs.readFileSync(p, 'utf-8')
    sourceName = path.basename(p).replace(/\.md$/i, '')
  } else {
    die('请用 --file <路径> 指定 Markdown 文件，或用 --stdin 从标准输入读取')
  }

  raw = raw.replace(/\r\n/g, '\n').trimEnd() + '\n'
  if (!raw.trim()) die('内容为空')

  const fm = parseFrontmatter(raw)
  const date = (fm.date || '').match(/^\d{4}-\d{2}-\d{2}/)?.[0] || today()

  let slug = opt('slug')
  if (!slug) {
    const fromTitle = slugify(fm.title || '')
    const fromName = slugify(sourceName || '')
    if (fromName) slug = fromName.startsWith(date) ? fromName : `${date}-${fromName}`
    else if (fromTitle) slug = `${date}-${fromTitle}`
    else slug = `post-${Date.now()}`
  }
  slug = slugify(slug) || `post-${Date.now()}`

  const filePath = `${POSTS_DIR}/${slug}.md`
  const sha = await getFileSha(filePath)

  if (sha && !flags.has('--update')) {
    die(`线上已存在 ${filePath}\n  如需覆盖请加 --update，或换一个 --slug`)
  }

  const body = {
    message: `${sha ? '更新' : '新增'}文章：${fm.title || slug}`,
    content: Buffer.from(raw, 'utf-8').toString('base64'),
    branch: BRANCH
  }
  if (sha) body.sha = sha

  const r = await gh('PUT', `/repos/${REPO}/contents/${filePath}`, body)
  if (!r.ok) {
    if (r.status === 401) die('Token 无效或已过期')
    if (r.status === 403) die('Token 权限不足，需要 repo（或 public_repo）权限')
    die(`发布失败：HTTP ${r.status} ${JSON.stringify(r.data)}`)
  }

  console.log(`✔ ${sha ? '已更新' : '已发布'}：${filePath}`)
  console.log(`  提交：${r.data.commit?.html_url || ''}`)
  console.log(`  线上地址（构建约 30-60 秒后生效）：/journal/${slug}`)
}

async function compress(buffer, ext) {
  if (flags.has('--raw')) return { buffer, note: '原图直传（--raw）' }
  if (ext === '.gif') return { buffer, note: 'GIF 不压缩' }
  let sharp
  try {
    sharp = (await import('sharp')).default
  } catch {
    return { buffer, note: '未安装 sharp，原图直传' }
  }
  const MAX_W = 1600
  let img = sharp(buffer).rotate()
  const meta = await img.metadata()
  if (meta.width && meta.width > MAX_W) img = img.resize({ width: MAX_W })
  if (ext === '.png') img = img.png({ quality: 82, compressionLevel: 9, palette: true })
  else img = img.jpeg({ quality: 82, mozjpeg: true })
  const out = await img.toBuffer()
  return { buffer: out, note: `${meta.width}px → ${Math.min(meta.width || MAX_W, MAX_W)}px` }
}

async function publishImage() {
  requireConfig()
  const src = opt('image')
  if (!src) die('请用 --image <图片路径> 指定要上传的文件')
  const abs = path.resolve(src)
  if (!fs.existsSync(abs)) die(`找不到文件：${abs}`)

  const rawName = opt('name') || path.basename(abs)
  const ext = (path.extname(rawName) || '.jpg').toLowerCase()
  const stem = path
    .basename(rawName, path.extname(rawName))
    .replace(/[^\w\u4e00-\u9fa5.-]+/g, '-')
    .replace(/^-|-$/g, '')
  const fileName = `${stem}${ext}`

  const original = fs.readFileSync(abs)
  const { buffer: buf, note } = await compress(original, ext)
  if (buf.length > 20 * 1024 * 1024) die('压缩后仍超过 20MB，请先手动处理')
  const filePath = `docs/public/photos/${fileName}`
  const sha = await getFileSha(filePath)

  if (sha && !flags.has('--update')) {
    die(`线上已存在 ${filePath}\n  如需覆盖请加 --update，或换一个 --name`)
  }

  const body = {
    message: `${sha ? '更新' : '新增'}图片：${fileName}`,
    content: buf.toString('base64'),
    branch: BRANCH
  }
  if (sha) body.sha = sha

  const r = await gh('PUT', `/repos/${REPO}/contents/${encodeURIComponent(filePath).replace(/%2F/g, '/')}`, body)
  if (!r.ok) {
    if (r.status === 401) die('Token 无效或已过期')
    if (r.status === 403) die('Token 权限不足，需要 repo（或 public_repo）权限')
    die(`上传失败：HTTP ${r.status} ${JSON.stringify(r.data)}`)
  }

  const urlPath = `/photos/${fileName}`
  const kb = (n) => `${(n / 1024).toFixed(0)} KB`
  console.log(`✔ ${sha ? '已更新' : '已上传'}：${filePath}`)
  console.log(`  体积：${kb(original.length)} → ${kb(buf.length)}（${note}）`)
  console.log(`  线上地址（构建后生效）：https://ballonecuan.com${urlPath}`)
  console.log(`\n  把这条加进 data/photography.json（或 data/gallery.json）即可出现：`)
  console.log(
    `  { "file": "${urlPath}", "title": "", "date": "${today()}", "place": "", "note": "" }`
  )
}

async function remove() {
  requireConfig()
  const slug = opt('slug')
  if (!slug) die('删除需要指定 --slug')
  const filePath = `${POSTS_DIR}/${slugify(slug)}.md`
  const sha = await getFileSha(filePath)
  if (!sha) die(`线上不存在 ${filePath}`)
  const r = await gh('DELETE', `/repos/${REPO}/contents/${filePath}`, {
    message: `删除文章：${slug}`,
    sha,
    branch: BRANCH
  })
  if (!r.ok) die(`删除失败：HTTP ${r.status} ${JSON.stringify(r.data)}`)
  console.log(`✔ 已删除 ${filePath}`)
}

const main = flags.has('--check')
  ? check
  : flags.has('--list')
    ? list
    : flags.has('--delete')
      ? remove
      : flags.has('--image')
        ? publishImage
        : publish

main().catch((e) => die(e?.message || String(e)))
