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

// 每个模块的空态提示，顺便当字段说明
const HINTS = {
  images: '图片的字段：`file`（路径）、`title`、`date`、`place`、`note`。图片放 `docs/public/photos/`，数据在 `data/images.json`。',
  videos: '视频的字段：`title`、`date`、`type`（`bilibili`/`youtube`/`local`）、`id` 或 `src`、`poster`、`summary`。数据在 `data/videos.json`。',
  picks: '品推的字段：`name`、`date`、`image`、`url`、`price`、`comment`、`tags`。数据在 `data/picks.json`。',
  aesthetics: '美学笔记的字段：`title`、`date`、`summary`、`tags`。数据在 `data/aesthetics.json`。',
  wiki: '知识库的字段：`title`、`date`、`summary`、`tags`、`link`（可指向站内文章）。数据在 `data/wiki.json`。',
  recipes: '菜艺的字段：`file`（路径）、`title`、`date`、`place`、`note`（一句话做法）、`tags`。图片放 `docs/public/photos/`，数据在 `data/recipes.json`。'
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
