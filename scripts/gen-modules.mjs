/**
 * 构建前生成模块页（日志以外的六个去处）
 * 由 npm run build / npm run dev 自动触发
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = path.join(root, 'docs')
const modules = JSON.parse(fs.readFileSync(path.join(root, 'data/modules.json'), 'utf-8'))

const BASE = (process.env.BLOG_BASE || '/').replace(/\/+$/, '/')

// 每个模块的空态提示（只说人话，不暴露字段说明）
const HINTS = {
  images: '还没有图片。',
  videos: '还没有视频。',
  picks: '还没有写品推。用得久了才会写。',
  aesthetics: '还没有笔记。看到好的会记一笔。',
  wiki: '还没有条目。踩过的坑会整理进来。',
  recipes: '还没有菜。'
}

let written = 0
for (const m of modules) {
  if (m.kind === 'posts' || m.kind === 'page') continue
  const dir = path.join(docsDir, m.key)
  fs.mkdirSync(dir, { recursive: true })
  const md = `---
title: ${m.name}
description: ${m.desc}
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">${m.name}</h1>
<p class="page-lead">${m.desc}</p>

<script setup>
import items from '../../data/${m.data}.json'
</script>

<ModuleList kind="${m.kind}" :items="items" base="/${m.key}" prefix="${BASE}" hint=${JSON.stringify(HINTS[m.data] || '')} />
`
  fs.writeFileSync(path.join(dir, 'index.md'), md, 'utf-8')
  written++
}

console.log(`[modules] 已生成 ${written} 个模块页`)
